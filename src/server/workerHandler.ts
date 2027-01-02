import { handleApiRoute } from './api';
import {
  getSecurityHeaders,
  isAllowedOrigin,
  isSafeExternalUrl,
  logSecurityEvent,
  safeErrorMessage,
} from './security';

export interface WorkerEnv {
  ASSETS?: { fetch: (request: Request) => Promise<Response> };
  BACKEND_URL?: string;
  GEMINI_API_KEY?: string;
  [key: string]: any;
}

function buildCorsHeaders(origin: string | null, env: WorkerEnv): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With, X-Razorpay-Signature, X-PhonePe-Signature',
    'Access-Control-Max-Age': '86400',
    ...getSecurityHeaders(env),
  };
  if (origin && isAllowedOrigin(origin, env)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Credentials'] = 'true';
  }
  return headers;
}

/**
 * Universal request handler for Cloudflare Workers & Cloudflare Pages Functions
 */
export async function handleWorkerRequest(request: Request, env: WorkerEnv = {}): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const origin = request.headers.get('origin');
  const corsHeaders = buildCorsHeaders(origin, env);

  // Reject disallowed cross-origin browser requests early
  if (origin && !isAllowedOrigin(origin, env) && path.startsWith('/api/')) {
    logSecurityEvent({
      severity: 'medium',
      category: 'cors',
      event: 'Worker blocked disallowed CORS origin',
      details: origin,
    });
    return new Response(JSON.stringify({ error: 'Origin not allowed by CORS policy.' }), {
      status: 403,
      headers: {
        'Content-Type': 'application/json',
        ...getSecurityHeaders(env),
      },
    });
  }

  // Handle CORS preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  // Handle Google AdSense & AdMob seller verification files
  if (path === '/ads.txt' || path === '/app-ads.txt') {
    return new Response('google.com, pub-2809682199317733, DIRECT, f08c47fec0942fa0\n', {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  // Handle API routes
  if (path.startsWith('/api/')) {
    // Option B: If an external authoritative backend URL is provided, validate before proxying (SSRF guard)
    if (env.BACKEND_URL) {
      try {
        const backendBase = env.BACKEND_URL.replace(/\/+$/, '');
        const backendHost = new URL(backendBase).hostname;
        const targetUrl = new URL(path + url.search, backendBase);

        if (!isSafeExternalUrl(targetUrl.toString(), [backendHost])) {
          throw new Error('Blocked unsafe backend proxy URL');
        }

        const headers = new Headers(request.headers);
        headers.set('Host', new URL(backendBase).host);

        let bodyInit: BodyInit | undefined = undefined;
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          bodyInit = await request.clone().arrayBuffer();
        }

        const backendRes = await fetch(targetUrl.toString(), {
          method: request.method,
          headers,
          body: bodyInit,
          redirect: 'manual',
        });

        const resHeaders = new Headers(backendRes.headers);
        for (const [k, v] of Object.entries(corsHeaders)) {
          resHeaders.set(k, v);
        }
        return new Response(backendRes.body, {
          status: backendRes.status,
          statusText: backendRes.statusText,
          headers: resHeaders,
        });
      } catch (proxyErr) {
        console.warn('Backend proxy failed, falling back to local edge execution:', proxyErr);
      }
    }

    // Option A: Execute locally on the edge runtime
    try {
      let body: any = {};
      let rawBody: string | undefined = undefined;
      if (request.method === 'POST' || request.method === 'PUT' || request.method === 'PATCH') {
        try {
          rawBody = await request.text();
          if (rawBody && rawBody.trim().length > 0) {
            body = JSON.parse(rawBody);
          }
        } catch {
          return new Response(JSON.stringify({ error: 'Malformed JSON payload' }), {
            status: 400,
            headers: {
              'Content-Type': 'application/json',
              ...corsHeaders,
            },
          });
        }
      }

      const flatHeaders: Record<string, string | undefined> = {};
      request.headers.forEach((value, key) => {
        flatHeaders[key.toLowerCase()] = value;
      });

      const result = await handleApiRoute(path, body, env, {
        authHeader: flatHeaders['authorization'],
        clientIp: flatHeaders['cf-connecting-ip'] || flatHeaders['x-forwarded-for']?.split(',')[0]?.trim() || 'edge',
        origin: origin || undefined,
        headers: flatHeaders,
        rawBody,
      });
      return new Response(JSON.stringify(result.data), {
        status: result.status,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      });
    } catch (err: any) {
      console.error(`Edge handler error for ${path}:`, err);
      return new Response(
        JSON.stringify({ error: safeErrorMessage(err, env, 'Internal server error') }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders,
          },
        }
      );
    }
  }

  // Non-API route: Serve static assets if ASSETS binding is available (Cloudflare Workers with assets)
  if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
    return env.ASSETS.fetch(request);
  }

  return new Response('Not found', { status: 404 });
}
