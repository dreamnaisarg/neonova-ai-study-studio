import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const PRIMARY_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;

export function getAi(env?: any): GoogleGenAI {
  const apiKey = env?.GEMINI_API_KEY || (typeof process !== 'undefined' ? process.env?.GEMINI_API_KEY : undefined);
  if (!apiKey || !String(apiKey).trim()) {
    throw new Error('AI service API key is not configured on the server. Please set GEMINI_API_KEY.');
  }
  return new GoogleGenAI({
    apiKey: String(apiKey).trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
      // Disable SDK-level 5-attempt exponential backoff (up to 31s+ silent stalls)
      // so aiClient can fail over immediately from primary to fallback models.
      retryOptions: {
        attempts: 1,
      },
    }
  });
}

export function extractJsonFromText(raw: string): any {
  const cleaned = (raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned || '{}');
}

function isTransientAiError(err: any): boolean {
  const msg = String(err?.message || err || '').toLowerCase();
  const status = Number(err?.status || err?.code || 0);
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  return (
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('high demand') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('resource_exhausted') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('aborted') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed') ||
    msg.includes('network')
  );
}

function sanitizeFriendlyAiError(err: any): Error {
  const msg = String(err?.message || err || '').toLowerCase();
  if (msg.includes('503') || msg.includes('high demand') || msg.includes('unavailable') || msg.includes('overloaded')) {
    return new Error('NeoNova study service is experiencing temporary high demand. Please try again in a few seconds.');
  }
  if (msg.includes('429') || msg.includes('resource_exhausted') || msg.includes('quota')) {
    return new Error('Study service rate limit reached temporarily. Please wait a moment and try again.');
  }
  if (msg.includes('api_key_invalid') || msg.includes('permission_denied') || msg.includes('api key')) {
    return new Error('AI service API key is missing or invalid in Settings > Secrets.');
  }
  if (msg.includes('timeout') || msg.includes('timed out') || msg.includes('aborted')) {
    return new Error('The study request took too long. Please try asking again.');
  }
  return new Error('NeoNova study service is temporarily unavailable. Please try again.');
}

async function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateEducationalContent(
  ai: GoogleGenAI,
  request: {
    contents: any;
    config?: any;
    models?: readonly string[];
    timeoutMs?: number;
  }
): Promise<any> {
  const models = request.models && request.models.length > 0 ? request.models : PRIMARY_MODELS;
  const formattedContents = typeof request.contents === 'string' ? [{ text: request.contents }] : request.contents;
  let lastError: any = null;

  // Strip deprecated sampling parameters / maxOutputTokens for Gemini 4 models
  const {
    temperature: _t,
    topP: _tp,
    topK: _tk,
    candidateCount: _cc,
    maxOutputTokens: _mot,
    ...safeConfig
  } = request.config || {};

  for (let mIdx = 0; mIdx < models.length; mIdx++) {
    const model = models[mIdx];
    const hasFallback = mIdx < models.length - 1;
    // Give primary model 12s to think & answer (failing over immediately on 503);
    // allow the fallback model two attempts of 15s each within the 45s client timeout.
    const modelTimeoutMs = request.timeoutMs ?? (hasFallback ? 12000 : 15000);
    const maxAttempts = hasFallback ? 1 : 2;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
      try {
        const shouldSetThinking =
          !safeConfig.thinkingConfig &&
          (model === 'gemini-4-hydrogen' || model === 'gemini-3.1-flash-lite');
        const baseConfig = shouldSetThinking
          ? { ...safeConfig, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : { ...safeConfig };

        if (controller) {
          baseConfig.abortSignal = controller.signal;
        }

        const generatePromise = ai.models.generateContent({
          model,
          contents: formattedContents,
          config: baseConfig
        });
        generatePromise.catch(() => {});

        const timeoutPromise = new Promise((_, reject) => {
          timer = setTimeout(() => {
            try {
              controller?.abort();
            } catch {}
            reject(new Error(`Timeout: ${model} took >${modelTimeoutMs}ms`));
          }, modelTimeoutMs);
        });

        const response: any = await Promise.race([generatePromise, timeoutPromise]);
        if (response && response.text && response.text.trim()) {
          return response;
        }
        lastError = new Error(`Empty response from ${model}`);
      } catch (e: any) {
        lastError = e;
        const errMsg = String(e?.message || e || '').toLowerCase();
        // If there's a fallback model next, jump to it immediately on timeout without sleeping
        if (hasFallback && (errMsg.includes('timeout') || errMsg.includes('timed out') || errMsg.includes('aborted'))) {
          break;
        }
        if (!isTransientAiError(e)) {
          break;
        }
        if (attempt < maxAttempts - 1) {
          const jitter = Math.floor(Math.random() * 150);
          await sleepMs(300 * Math.pow(2, attempt) + jitter);
        }
      } finally {
        if (timer !== undefined) clearTimeout(timer);
      }
    }
  }

  throw sanitizeFriendlyAiError(lastError);
}
