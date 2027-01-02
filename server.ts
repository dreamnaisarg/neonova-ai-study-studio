import dotenv from 'dotenv';
dotenv.config();
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  checkRateLimit,
  getSecurityHeaders,
  isAllowedOrigin,
  logSecurityEvent,
  safeErrorMessage,
} from './src/server/security';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getPortFromArgs(): number {
  const portFlagIdx = process.argv.findIndex((arg) => arg === '--port' || arg.startsWith('--port='));
  if (portFlagIdx !== -1) {
    const arg = process.argv[portFlagIdx];
    const val = arg.includes('=') ? arg.split('=')[1] : process.argv[portFlagIdx + 1];
    const parsed = Number(val);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return Number(process.env.PORT) || 3000;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

const LARGE_BODY_PATHS = new Set([
  '/api/chat',
  '/api/solver/ocr-check',
  '/api/ocr/analyze-image',
  '/api/solver/solve',
  '/api/homework/scan-solve',
  '/api/solve',
]);

async function startServer() {
  const app = express();
  const port = getPortFromArgs();
  const isProd = process.env.NODE_ENV === 'production';

  // Hide Express framework signature
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers middleware
  app.use((_req, res, next) => {
    const headers = getSecurityHeaders();
    for (const [key, value] of Object.entries(headers)) {
      res.setHeader(key, value);
    }
    next();
  });

  // Strict CORS allowlist middleware for API routes
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && !isAllowedOrigin(origin)) {
      logSecurityEvent({
        severity: 'medium',
        category: 'cors',
        event: 'Blocked disallowed CORS origin',
        ip: getClientIp(req),
        details: origin,
      });
      if (req.method === 'OPTIONS') {
        res.status(403).end();
        return;
      }
      res.status(403).json({ error: 'Origin not allowed by CORS policy.' });
      return;
    }

    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Requested-With, X-Razorpay-Signature, X-PhonePe-Signature'
      );
      res.setHeader('Access-Control-Max-Age', '86400');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  });

  // Global & category-specific API rate limiting
  app.use('/api', (req, res, next) => {
    const ip = getClientIp(req);
    const reqPath = (req.originalUrl || req.path || '').split('?')[0];

    // Skip rate limit for health probe
    if (reqPath === '/api/health') {
      next();
      return;
    }

    let bucketKey = `global:${ip}`;
    let limit = 240;
    const windowMs = 60_000;

    if (reqPath.startsWith('/api/auth/')) {
      bucketKey = `auth:${ip}`;
      limit = 25;
    } else if (reqPath.startsWith('/api/admin/')) {
      bucketKey = `admin:${ip}`;
      limit = 15;
    } else if (reqPath.startsWith('/api/payment/') || reqPath === '/api/verify-payment' || reqPath === '/api/create-order') {
      bucketKey = `payment:${ip}`;
      limit = 35;
    } else if (reqPath === '/api/delete-account-request') {
      bucketKey = `delete:${ip}`;
      limit = 10;
    }

    const result = checkRateLimit(bucketKey, limit, windowMs);
    if (!result.allowed) {
      logSecurityEvent({
        severity: 'medium',
        category: 'rate_limit',
        event: 'Rate limit exceeded',
        ip,
        details: reqPath,
      });
      res.setHeader('Retry-After', String(result.retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please slow down and try again shortly.',
        retryAfterSec: result.retryAfterSec,
      });
      return;
    }

    next();
  });

  // Tiered body limits (capture rawBody for cryptographic webhook signature verification)
  const defaultJsonParser = express.json({
    limit: '2mb',
    verify: (req: any, _res, buf) => {
      if (req.originalUrl?.includes('/webhook') || req.originalUrl?.includes('provider-settlement')) {
        req.rawBody = buf.toString('utf8');
      }
    },
  });
  const largeJsonParser = express.json({ limit: '15mb' });

  app.use((req, res, next) => {
    const reqPath = (req.originalUrl || req.path || '').split('?')[0];
    if (LARGE_BODY_PATHS.has(reqPath)) {
      largeJsonParser(req, res, next);
      return;
    }
    defaultJsonParser(req, res, next);
  });
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // Fast health probe so server readiness checks succeed immediately (minimal info disclosure)
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      online: true,
      service: 'NeoNova Educational Backend',
      timestamp: new Date().toISOString(),
    });
  });

  // Preload heavy backend modules asynchronously so port 3000 binds immediately
  const sqlRouterPromise = import('./src/server/sqlRoutes.ts').then((m) => m.sqlRouter);
  const apiHandlerPromise = import('./src/server/api').then((m) => m.handleApiRoute);

  app.use('/api/sql', async (req, res, next) => {
    try {
      const router = await sqlRouterPromise;
      return router(req, res, next);
    } catch (err) {
      next(err);
    }
  });

  app.all('/api/*', async (req: any, res, next) => {
    try {
      const handleApiRoute = await apiHandlerPromise;
      const flatHeaders: Record<string, string | undefined> = {};
      for (const [k, v] of Object.entries(req.headers || {})) {
        flatHeaders[k.toLowerCase()] = Array.isArray(v) ? v[0] : v;
      }

      const result = await handleApiRoute(
        req.originalUrl || req.path,
        req.body,
        process.env,
        {
          authHeader: flatHeaders['authorization'],
          clientIp: getClientIp(req),
          origin: flatHeaders['origin'],
          headers: flatHeaders,
          rawBody: req.rawBody,
        }
      );
      res.status(result.status).json(result.data);
    } catch (err) {
      next(err);
    }
  });

  // Return 403/404 for attempts to access server data/config files directly
  app.use((req, res, next) => {
    const p = (req.path || '').toLowerCase();
    if (
      p.endsWith('.env') ||
      p.includes('/.env') ||
      p.endsWith('users_db.json') ||
      p.endsWith('users-db.json') ||
      p.endsWith('payment_ledger.json') ||
      p.endsWith('payment_admin_logs.json') ||
      p.endsWith('student_memory.json') ||
      p.endsWith('student-memory.json') ||
      p.endsWith('neoplanner_store.json') ||
      p.includes('/.git')
    ) {
      res.status(404).end();
      return;
    }
    next();
  });

  // Serve Android App Links verification file explicitly with application/json
  // (all other dotfiles remain strictly denied for security)
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    const candidates = [
      path.join(__dirname, 'dist', '.well-known', 'assetlinks.json'),
      path.join(__dirname, 'public', '.well-known', 'assetlinks.json'),
    ];
    const target = candidates.find((filePath) => fs.existsSync(filePath));
    if (!target) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).sendFile(target);
  });

  if (!isProd) {
    const vitePromise = import('vite').then(({ createServer }) =>
      createServer({
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false,
          watch: null,
        },
        appType: 'spa',
      })
    );

    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const vite = await vitePromise;
        const result = await vite.transformRequest('/@vite/client');
        if (result?.code) {
          const patched = result.code.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in preview */'
          );
          res.type('application/javascript').send(patched);
          return;
        }
      } catch {
        // Fall through to Vite middlewares
      }
      next();
    });

    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    // Serve static frontend in production with dotfiles denied
    app.use(express.static(path.join(__dirname, 'dist'), { dotfiles: 'deny' }));

    // Fallback to index.html for SPA
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  // Safe error handler: never expose stack traces or internal errors to clients
  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    const status = Number.isInteger(err?.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Request payload is too large.' });
      return;
    }
    if (err?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Malformed JSON payload.' });
      return;
    }
    if (status >= 500) {
      logSecurityEvent({
        severity: 'medium',
        category: 'input_validation',
        event: 'Unhandled server error',
        ip: getClientIp(req),
        details: err?.message || 'unknown',
      });
    }
    res.status(status).json({
      error: status >= 500 ? safeErrorMessage(err) : 'Request could not be processed.',
    });
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`NEONOVA server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NEONOVA server:', err);
  process.exit(1);
});
