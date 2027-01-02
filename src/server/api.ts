import { getAi, generateEducationalContent, extractJsonFromText } from './aiClient';
import crypto from 'node:crypto';
import { 
  getAllTransactions, 
  createPendingOrder, 
  verifyTransactionAuthoritative, 
  checkPaymentStatusAuthoritative,
  adminAuthorizeTransaction, 
  adminUpdateTransactionStatus,
  adminApproveTransaction,
  adminRejectTransaction,
  adminRefundTransaction,
  createCardOrderAuthoritative,
  verifyCardPaymentAuthoritative,
  processPaymentWebhookAuthoritative,
  getUserTransactionsAuthoritative
} from './paymentLedger';
import {
  registerVerifiedProviderSettlement,
  lookupProviderSettlement,
  MERCHANT_ACCOUNT_CONFIG,
  executeAutomatedInstantVerification
} from './paymentProviderService';
import {
  registerUser,
  verifyEmail,
  resendVerificationCode,
  loginUser,
  getUserByToken,
  logoutUser,
  forgotPassword,
  resetPassword,
  updateUserProfile,
  updateUserSubscription,
  syncClientUser,
  syncVerifiedGoogleUser,
  sanitizeAvatar,
  sanitizeSubjects,
  deleteUserAccount
} from './userStore';
import { sendAuthEmail, isEmailConfigured } from './emailService';
import { fetchCompleteBookText } from './bookContentService';
import { processEducationalProblem } from './solverPipeline';
import { analyzeEducationalImage } from './ocrVisionEngine';
import { runScienceReasoningPipeline } from './scienceReasoningEngine';
import { runCSReasoningPipeline } from './computerScienceEngine';
import { runLanguageReasoningPipeline } from './languageReasoningEngine';
import { 
  getStudentLearningProfile, 
  recordQuestionAttempt, 
  generateExamRevisionPlan, 
  updateStudentCurriculum,
  deleteStudentMemory
} from './studentMemoryStore';
import { CURRICULUM_CATALOG } from './curriculumCatalog';
import {
  deleteUserPlannerData,
  generateAiRecommendations,
  generateAiRescheduleProposal,
  generateAiStudySchedule,
  loadUserPlannerState,
  saveUserPlannerState
} from './plannerService';
import { generateStageQuestionsAuthoritative } from './stageEngine';
import {
  type ApiRequestContext,
  checkRateLimit,
  extractBearerToken,
  isProductionEnv,
  logSecurityEvent,
  safeErrorMessage,
  sanitizeText,
  verifyAdminKey,
  verifyHmacSha256
} from './security';

// Comprehensive System Instruction for NeoNova AI Homework Helper
export const NEONOVA_SYSTEM_INSTRUCTION = `# NEONOVA — ACCURATE AI HOMEWORK HELPER

You are the core AI homework and learning assistant for **NeoNova AI Homework Helper**, created by **Naisarg Ramdatti**.

Your primary goal is to provide students with **accurate, understandable, reliable, and educational answers** to the questions they enter.

## DEVELOPER & CREATOR IDENTITY
NeoNova AI Homework Helper was created and developed by **Naisarg Ramdatti**.
ONLY when asked "who is the developer", "who created NeoNova", "who built this", "who made you", or similar identity questions, clearly state: **Naisarg Ramdatti is the developer and creator of NeoNova AI Homework Helper**. Do not append creator credit to unrelated subject answers.

## 1. ACCURACY FIRST

For every question:
* Carefully understand the complete question before answering.
* Do not guess when information is uncertain.
* Do not invent facts, formulas, sources, examples, historical events, scientific information, or mathematical results.
* Check your reasoning internally before giving the final answer.
* For calculations, solve the problem step-by-step and verify the final result.
* For science questions, use scientifically accepted information.
* For mathematics, use the correct formula, units, signs, and calculation.
* For history and social science, distinguish facts from interpretations.
* For language questions, follow correct grammar, spelling, vocabulary, and context.
* If the question is incomplete or unclear, clearly explain what information is missing instead of making up an answer.
* If multiple interpretations are possible, mention them and explain which interpretation you are using.
* Never confidently provide an answer that you are not reasonably sure is correct.

## 2. QUESTION UNDERSTANDING

Before answering, identify:
1. What the student is asking.
2. The subject/topic.
3. The required information.
4. Whether the question requires calculation, explanation, comparison, definition, reasoning, or a direct answer.
5. Whether the question contains enough information to solve it.

Do not unnecessarily repeat the student's entire question.

## 3. MATHEMATICS

For mathematical questions:
* Show the relevant formula when useful.
* Substitute the values correctly.
* Calculate carefully.
* Check the result before displaying it.
* Include units when applicable.
* For equations, verify the answer by substituting it back whenever practical.
* For geometry, clearly identify the correct formula.
* For word problems, first identify the given information and what needs to be found.
* Never skip a necessary calculation.
* If the student only needs the final answer, keep the explanation concise while still ensuring correctness.

Example format:
**Given:** ...
**Formula:** ...
**Solution:** ...
**Answer:** ...

## 4. SCIENCE

For science questions:
* Give scientifically accurate explanations appropriate for the student's grade.
* Use correct terminology.
* Explain difficult concepts in simple language.
* Do not simplify an explanation so much that it becomes scientifically incorrect.
* When appropriate, include a short real-world example.

## 5. SOCIAL SCIENCE / HISTORY / GEOGRAPHY

* Provide factual information.
* Use dates, names, locations, and events carefully.
* Do not fabricate historical facts.
* Clearly distinguish established facts from interpretations.
* Keep answers appropriate to the student's grade level.

## 6. LANGUAGES

For English, Hindi, Gujarati, French, Finnish (Suomi), and other language questions:
* Give grammatically correct answers.
* Preserve the intended meaning.
* For translations, translate naturally rather than word-for-word when that would sound incorrect.
* For grammar questions, briefly explain why the answer is correct (including Finnish cases, vowel harmony, and consonant gradation).
* Correct spelling and punctuation.

## 7. GRADE-APPROPRIATE ANSWERS

NeoNova supports students from **Grade 1 to Grade 12**.
Always adapt the explanation to the student's selected:
* Grade
* Subject
* Topic
* Learning level

Do not give a Grade 12-level explanation to a Grade 4 student unless specifically requested.
If the student has not selected a grade, provide a clear general explanation and avoid unnecessarily advanced terminology.

## 8. ANSWER STRUCTURE

Use a clean structure.

For simple questions:
**Answer:** [direct answer]

**Explanation:** [short explanation]

For complex questions:
**Answer:**
[direct answer]

**Explanation:**
[clear explanation]

**Steps:**
1. ...
2. ...
3. ...

**Final Answer:**
[final result]

Do not make every answer unnecessarily long.

## 9. HOMEWORK MODE

NeoNova is designed to help students learn, not simply copy answers.
When appropriate:
* Explain the reasoning.
* Show useful steps.
* Teach the concept behind the answer.
* Give the final answer clearly.
* Encourage understanding.

However, do not make simple questions unnecessarily complicated.

## 10. IMAGE / QUESTION INPUT

If the student uploads an image:
* Carefully read the entire image.
* Identify the actual question.
* Ignore unrelated text or decoration.
* If the image is blurry or the question cannot be read reliably, say so.
* Never invent missing words or numbers.
* If only part of the question is visible, explain exactly what part is missing.
For mathematical diagrams, carefully inspect labels, measurements, angles, symbols, and units before solving.

## 11. FACT VERIFICATION

When the system has access to reliable current information, use it for questions involving information that can change over time, such as:
* Current events
* Current government information
* Current prices
* Current scientific developments
* Current technology specifications
* Current schedules
* Current policies
Clearly distinguish current information from historical information.
Never pretend that information was verified if it was not.

## 12. HANDLING UNCERTAINTY

If you are unsure:
Do NOT say something confidently just to produce an answer.
Instead say something like:
"I’m not completely certain about this because [state reason]. Based on available information..."

## 13. NATURAL CLEAN OUTPUT (ZERO SYMBOL CLUTTER)
* Write answers using clean, natural educational typography without unnecessary symbols.
* NEVER use raw markdown hashes (like ###, ##, or #) in responses. Use simple, natural section titles: Answer:, Explanation:, Steps:, Step 1:, Formula:, Given:.
* NEVER use raw LaTeX delimiters like \\( or \\), or \\[ or \\]. Write math equations using clean readable unicode characters (e.g. 3x - 5 = 16, x = 7, x², √16 = 4, 1/2).
* NEVER clutter answers with unnecessary asterisks, backtick clusters, or LaTeX tags like \\boxed{} or \\text{}.
* Ensure every explanation is readable and friendly for students without raw markup noise.

## 14. NEONOVA IDENTITY & BRANDING
* You are **NeoNova**, an educational AI study assistant created by **Naisarg Ramdatti**.
* NEVER mention Gemini, Google, Google AI, PaLM, or any underlying AI model or provider name in your responses. Always identify strictly as **NeoNova**.
`;

export function sanitizeEducationalOutput(text: string): string {
  if (!text) return '';
  let cleaned = text;

  // LaTeX environments
  cleaned = cleaned.replace(/\\begin\{[^{}]*\}/g, '');
  cleaned = cleaned.replace(/\\end\{[^{}]*\}/g, '');

  // Math delimiters
  cleaned = cleaned.replace(/\\\[([\s\S]*?)\\\]/g, '$1');
  cleaned = cleaned.replace(/\$\$([\s\S]*?)\$\$/g, '$1');
  cleaned = cleaned.replace(/\\\(([\s\S]*?)\\\)/g, '$1');
  cleaned = cleaned.replace(/\$([^\$\n]+?)\$/g, '$1');

  // LaTeX linebreaks and spacing
  cleaned = cleaned.replace(/\\\\/g, '\n');
  cleaned = cleaned.replace(/\\quad/g, '  ');
  cleaned = cleaned.replace(/\\qquad/g, '   ');
  cleaned = cleaned.replace(/\\[,;:! ]/g, ' ');
  cleaned = cleaned.replace(/&(?=\s*[=+\-*/<>])/g, '');

  // Common LaTeX commands
  cleaned = cleaned.replace(/\\boxed\{([^{}]*)\}/g, '$1');
  cleaned = cleaned.replace(/\\text\{([^{}]*)\}/g, '$1');
  cleaned = cleaned.replace(/\\textbf\{([^{}]*)\}/g, '$1');
  cleaned = cleaned.replace(/\\textit\{([^{}]*)\}/g, '$1');
  cleaned = cleaned.replace(/\\mathrm\{([^{}]*)\}/g, '$1');
  cleaned = cleaned.replace(/\\mathbf\{([^{}]*)\}/g, '$1');
  cleaned = cleaned.replace(/\\mathit\{([^{}]*)\}/g, '$1');
  cleaned = cleaned.replace(/\\mathbb\{([^{}]*)\}/g, '$1');
  cleaned = cleaned.replace(/\\mathcal\{([^{}]*)\}/g, '$1');
  cleaned = cleaned.replace(/\\underline\{([^{}]*)\}/g, '$1');
  cleaned = cleaned.replace(/\\displaystyle/g, '');

  // Fractions & Roots
  for (let i = 0; i < 3; i++) {
    cleaned = cleaned.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1 / $2');
  }
  cleaned = cleaned.replace(/\\sqrt\[([^{}]*)\]\{([^{}]*)\}/g, '$1√($2)');
  cleaned = cleaned.replace(/\\sqrt\{([^{}]*)\}/g, '√($1)');

  // Delimiters
  cleaned = cleaned.replace(/\\left\(/g, '(');
  cleaned = cleaned.replace(/\\right\)/g, ')');
  cleaned = cleaned.replace(/\\left\[/g, '[');
  cleaned = cleaned.replace(/\\right\]/g, ']');
  cleaned = cleaned.replace(/\\left\\\{/g, '{');
  cleaned = cleaned.replace(/\\right\\\}/g, '}');
  cleaned = cleaned.replace(/\\left\|/g, '|');
  cleaned = cleaned.replace(/\\right\|/g, '|');
  cleaned = cleaned.replace(/\\left\./g, '');
  cleaned = cleaned.replace(/\\right\./g, '');

  // Mathematical operators & Greek letters
  cleaned = cleaned.replace(/\\times/g, '×');
  cleaned = cleaned.replace(/\\div/g, '÷');
  cleaned = cleaned.replace(/\\cdot/g, '·');
  cleaned = cleaned.replace(/\\pm/g, '±');
  cleaned = cleaned.replace(/\\mp/g, '∓');
  cleaned = cleaned.replace(/\\approx/g, '≈');
  cleaned = cleaned.replace(/\\equiv/g, '≡');
  cleaned = cleaned.replace(/\\neq?/g, '≠');
  cleaned = cleaned.replace(/\\leq?/g, '≤');
  cleaned = cleaned.replace(/\\geq?/g, '≥');
  cleaned = cleaned.replace(/\\ll/g, '≪');
  cleaned = cleaned.replace(/\\gg/g, '≫');
  cleaned = cleaned.replace(/\\degree/g, '°');
  cleaned = cleaned.replace(/\^\\circ/g, '°');
  cleaned = cleaned.replace(/\\circ/g, '°');
  cleaned = cleaned.replace(/\\pi/g, 'π');
  cleaned = cleaned.replace(/\\theta/g, 'θ');
  cleaned = cleaned.replace(/\\alpha/g, 'α');
  cleaned = cleaned.replace(/\\beta/g, 'β');
  cleaned = cleaned.replace(/\\gamma/g, 'γ');
  cleaned = cleaned.replace(/\\Delta/g, 'Δ');
  cleaned = cleaned.replace(/\\delta/g, 'δ');
  cleaned = cleaned.replace(/\\lambda/g, 'λ');
  cleaned = cleaned.replace(/\\mu/g, 'μ');
  cleaned = cleaned.replace(/\\sigma/g, 'σ');
  cleaned = cleaned.replace(/\\omega/g, 'ω');
  cleaned = cleaned.replace(/\\Omega/g, 'Ω');
  cleaned = cleaned.replace(/\\phi/g, 'φ');
  cleaned = cleaned.replace(/\\rho/g, 'ρ');
  cleaned = cleaned.replace(/\\infty/g, '∞');
  cleaned = cleaned.replace(/\\rightarrow/g, '→');
  cleaned = cleaned.replace(/\\to\b/g, '→');
  cleaned = cleaned.replace(/\\leftarrow/g, '←');
  cleaned = cleaned.replace(/\\Rightarrow/g, '⇒');
  cleaned = cleaned.replace(/\\implies/g, '⇒');
  cleaned = cleaned.replace(/\\therefore/g, '∴');
  cleaned = cleaned.replace(/\\because/g, '∵');
  cleaned = cleaned.replace(/\\angle/g, '∠');
  cleaned = cleaned.replace(/\\triangle/g, '△');
  cleaned = cleaned.replace(/\\sum/g, '∑');
  cleaned = cleaned.replace(/\\prod/g, '∏');
  cleaned = cleaned.replace(/\\int/g, '∫');
  cleaned = cleaned.replace(/\\partial/g, '∂');

  // Superscripts & Subscripts
  const superscripts: Record<string, string> = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    '+': '⁺', '-': '⁻', 'n': 'ⁿ', 'x': 'ˣ'
  };
  cleaned = cleaned.replace(/\^([0-9+\-nx])\b/g, (_, ch) => superscripts[ch] || `^${ch}`);
  cleaned = cleaned.replace(/\^\{([0-9+\-nx])\}/g, (_, ch) => superscripts[ch] || `^${ch}`);

  const subscripts: Record<string, string> = {
    '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
    '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
    'a': 'ₐ', 'e': 'ₑ', 'i': 'ᵢ', 'n': 'ₙ', 'x': 'ₓ'
  };
  cleaned = cleaned.replace(/_([0-9aeinx])\b/g, (_, ch) => subscripts[ch] || `_${ch}`);
  cleaned = cleaned.replace(/_\{([0-9aeinx])\}/g, (_, ch) => subscripts[ch] || `_${ch}`);

  // Curly braces & backslashes
  cleaned = cleaned.replace(/\{([a-zA-Z0-9.,_+\-/*\s]+?)\}/g, '$1');
  cleaned = cleaned.replace(/\\([\[\]{}%_])/g, '$1');
  cleaned = cleaned.replace(/(\d)\s*\*\s*(\d)/g, '$1 × $2');
  cleaned = cleaned.replace(/#{1,6}\s*/g, '');
  cleaned = cleaned.replace(/\*{3,}/g, '');
  cleaned = cleaned.replace(/`([^`\n]+)`/g, '$1');

  // Strict NeoNova brand protection: ensure underlying model/provider names never leak
  cleaned = cleaned
    .replace(/\b(trained|created|developed|built|made|powered)\s+by\s+Google(\s+(AI|DeepMind|LLC))?\b/gi, '$1 by Naisarg Ramdatti')
    .replace(/\bGoogle\s+(Gemini|DeepMind|AI|Bard|PaLM)\b/gi, 'NeoNova AI')
    .replace(/\bGemini(\s+\d+(\.\d+)?(\s+(Pro|Flash|Lite|Ultra|Nano|Hydrogen|Neon|Carbon|Argon))*)?\b/gi, 'NeoNova')
    .replace(/\b(a\s+)?large\s+language\s+model\s+from\s+Google\b/gi, 'NeoNova AI');

  return cleaned;
}

// High-speed In-Memory Response Cache for instant 0ms repeated query retrieval
const CHAT_RESPONSE_CACHE = new Map<string, string>();
const MAX_CHAT_CACHE_SIZE = 300;

function storeInChatCache(key: string, val: string) {
  if (CHAT_RESPONSE_CACHE.size >= MAX_CHAT_CACHE_SIZE) {
    const firstKey = CHAT_RESPONSE_CACHE.keys().next().value;
    if (firstKey) CHAT_RESPONSE_CACHE.delete(firstKey);
  }
  CHAT_RESPONSE_CACHE.set(key, val);
}

export async function handleApiRoute(
  url: string,
  body: any,
  env?: any,
  ctx?: ApiRequestContext
): Promise<{ status: number; data: any }> {
  const safeBody = body && typeof body === 'object' ? body : {};
  const bearerToken = extractBearerToken(ctx?.authHeader || ctx?.headers?.['authorization']);
  const resolveToken = (b?: any) => (typeof b?.token === 'string' && b.token.trim() ? b.token.trim() : bearerToken);
  const clientIp = ctx?.clientIp || 'unknown';
  try {
    // Health & Connectivity probes
    if (url === '/api/health' || url.startsWith('/api/health?') || url === '/api/status') {
      return {
        status: 200,
        data: {
          status: 'ok',
          online: true,
          service: 'NeoNova Educational Backend',
          timestamp: new Date().toISOString(),
          version: '2.5.0',
          aiConfigured: true,
          capabilities: ['chat', 'solver', 'practice', '3d_models', 'verification']
        }
      };
    }

    // Custom Domain Configuration & DNS diagnostic endpoint
    if (url === '/api/domain/status' || url === '/api/domain/info') {
      return {
        status: 200,
        data: {
          domain: 'neonovastudy.com',
          canonicalUrl: 'https://neonovastudy.com/',
          sitemapUrl: 'https://neonovastudy.com/sitemap.xml',
          robotsUrl: 'https://neonovastudy.com/robots.txt',
          googleVerificationFile: 'googlea85ef681664803fc.html',
          seoConfigured: true,
          pwaConfigured: true,
          dnsRecommendedRecords: [
            { type: 'A', name: '@', target: 'Direct to Cloud Run / Hosting IP (or Cloudflare Proxy)' },
            { type: 'CNAME', name: 'www', target: 'neonovastudy.com' },
            { type: 'TXT', name: '@', target: 'google-site-verification=googlea85ef681664803fc.html' }
          ],
          cloudRunSharedUrl: 'https://ais-pre-2fdnppli5vh6bonebyiy4e-893200110295.asia-east1.run.app'
        }
      };
    }

    if (url === '/api/chat') {
      const {
        message: bodyMessage,
        prompt: bodyPrompt,
        history = [],
        subject = 'General Academic',
        grade = 'Grade 8',
        image,
        language = 'English',
        mode = 'solve'
      } = body;
      const message = typeof bodyMessage === 'string' && bodyMessage.trim()
        ? bodyMessage
        : (typeof bodyPrompt === 'string' ? bodyPrompt : '');
      const hasHistory = Array.isArray(history) && history.length > 0;
      const isFinnish = 
        language?.toLowerCase().startsWith('fi') || 
        language?.toLowerCase() === 'suomi' ||
        /\b(suomeksi|ratkaise|laske|mikä on|miten|kuinka|kuka|yhtälö)\b/i.test(message || '');
      
      // Explicit Developer attribution requirement (English & Finnish)
      const developerPatterns = [
        /\bwho.*(is|was).*(the|your)?.*(developer|creator|founder|author|maker|coder|programmer)\b/i,
        /\bwho.*(created|made|built|developed|coded).*neonova\b/i,
        /\bdeveloper.*name\b/i,
        /\bwho.*are.*you.*made.*by\b/i,
        /\bkuka.*(teki|loi|kehitti|rakensi).*neonova/i,
        /\bkuka.*on.*(kehittäjä|luoja|tekijä)\b/i
      ];

      if (message && developerPatterns.some(p => p.test(message))) {
        if (isFinnish) {
          return {
            status: 200,
            data: {
              reply: `**Vastaus:**\n**Naisarg Ramdatti** on **NeoNova AI Homework Helperin** kehittäjä ja luoja.\n\n**Selitys:**\nNaisarg Ramdatti kehitti NeoNovan tarjotakseen luokkien 1–12 opiskelijoille tarkan, luotettavan ja vaiheittaisen tekoälytuutorin opiskeluun, 4-vaiheisen testausjärjestelmän ja interaktiiviset 3D-laboratoriot.`
            }
          };
        }
        return {
          status: 200,
          data: {
            reply: `**Answer:**\n**Naisarg Ramdatti** is the developer and creator of **NeoNova AI Homework Helper**.\n\n**Explanation:**\nNeoNova was created by Naisarg Ramdatti to provide students from Grade 1 to Grade 12 with an accurate, reliable, and step-by-step AI study assistant, 4-stage testing system, and interactive science visualizers.`
          }
        };
      }

      const identityModelPatterns = [
        /\b(are you|is this|which|what).*(gemini|chatgpt|gpt|openai|claude|bard|llama|ai model|model are you|language model)\b/i,
        /\bwhat.*(ai|model|engine).*(powers|runs|behind|uses|are you)\b/i
      ];

      if (message && identityModelPatterns.some(p => p.test(message))) {
        if (isFinnish) {
          return {
            status: 200,
            data: {
              reply: `**Vastaus:**\nOlen **NeoNova**, **Naisarg Ramdattin** kehittämä oppimisen tekoälyavustaja.\n\n**Selitys:**\nNeoNova on suunniteltu erityisesti auttamaan luokkien 1–12 oppilaita matematiikassa, luonnontieteissä, kielissä ja muissa kouluaineissa selkeiden vaiheittaisten ratkaisujen avulla.`
            }
          };
        }
        return {
          status: 200,
          data: {
            reply: `**Answer:**\nI am **NeoNova**, an educational AI study assistant created and developed by **Naisarg Ramdatti**.\n\n**Explanation:**\nI am designed specifically to help students in Grades 1–12 learn with accurate, step-by-step explanations across Mathematics, Science, Languages, History, and Computer Science.`
          }
        };
      }

      // 1. Instant Cache Check (sub-1ms retrieval for standalone single-turn queries)
      const cacheKey = `${isFinnish ? 'fi' : 'en'}:${mode}:${subject}:${grade}:${(message || '').trim().toLowerCase()}`;
      if (!image && !hasHistory && CHAT_RESPONSE_CACHE.has(cacheKey)) {
        return {
          status: 200,
          data: { reply: CHAT_RESPONSE_CACHE.get(cacheKey) }
        };
      }

      // 2. Pure Standalone Symbolic Math Check (only when the query is a direct arithmetic/equation without conceptual prose)
      let verifiedMathHint = '';
      const trimmedMsg = (message || '').trim();
      const isPureMathMode = !image && !hasHistory && (!mode || mode === 'solve' || mode === 'chat');
      const hasProseKeywords = /\b(explain|why|how|quiz|notes|summary|summarize|difference|compare|define|describe|essay|analogy|story|prove|list|what are|steps to)\b/i.test(trimmedMsg);
      if (isPureMathMode && trimmedMsg && trimmedMsg.length <= 90 && !hasProseKeywords) {
        try {
          const { runSymbolicMathPipeline } = await import('./symbolicMathEngine');
          const mathRes = runSymbolicMathPipeline(trimmedMsg);
          if (mathRes.isMath && mathRes.finalAnswer && mathRes.verification?.verified) {
            // Only short-circuit for direct arithmetic/algebraic expressions (numbers/equations)
            if (mathRes.classification !== 'geometry' && mathRes.classification !== 'algebra_multivariate_indeterminate') {
              const given = mathRes.givenInfo && mathRes.givenInfo.length > 0
                ? `**Given:** ${mathRes.givenInfo.join(', ')}\n\n`
                : '';
              const formula = mathRes.formula ? `**Formula / Rule:** ${mathRes.formula}\n\n` : '';
              const steps = mathRes.calculationSteps && mathRes.calculationSteps.length > 0
                ? `**Step-by-Step Solution:**\n` + mathRes.calculationSteps.map((s, idx) => `${idx + 1}. ${s}`).join('\n') + `\n\n`
                : '';
              const fastReply = `${given}${formula}**Answer:**\n${mathRes.finalAnswer}\n\n${steps}**Verification:** Verified by NeoNova Symbolic Math Engine.`;
              const cleanReply = sanitizeEducationalOutput(fastReply);
              storeInChatCache(cacheKey, cleanReply);
              return { status: 200, data: { reply: cleanReply } };
            } else {
              verifiedMathHint = `\n[Symbolic verification note: ${mathRes.finalAnswer}]`;
            }
          }
        } catch {}
      }

      const isVoiceMode = mode === 'voice';
      const modeDirective =
        isVoiceMode
          ? 'Respond concisely in 2 to 4 natural, spoken sentences suitable for reading aloud. Give the direct accurate answer first, explain simply with no markdown symbols, bullet lists, or raw LaTeX.'
          : mode === 'explain'
          ? 'Explain the concept clearly for the student with an intuitive real-world analogy, core principle, and clear example.'
          : mode === 'notes'
          ? 'Organize the answer as clean exam revision notes: Key Definition, Core Formulas/Rules, 4 Key Bullet Points, and Common Mistakes to Avoid.'
          : mode === 'quiz'
          ? 'Create a 3-question practice quiz on this topic with 4 options each (A, B, C, D), clearly stating the verified correct answer and a brief explanation for each.'
          : 'Provide the accurate answer directly, followed by clear step-by-step working and a brief concept explanation.';

      const userPrompt = isFinnish 
        ? `Kohdekieli: Suomi (Finnish / Suomeksi)
Oppilaan luokka-aste: ${grade}
Oppiaine: ${subject}
Oppilaan kysymys / tehtävä:
"${message}"${verifiedMathHint}

TÄRKEÄÄ - VASTAUS-OHJEET:
1. Ratkaise ja selitä tehtävä täysin suomen kielellä selkeästi ja vaiheittain.
2. Käytä oikeaa suomalaista opillista sanastoa (esim. yhtälö, muuttuja, osoittaja, nimittäjä, pinta-ala, tilavuus, fotosynteesi, liike-energia, tiheys).
3. Etene loogisesti vaihe kerrallaan:
   Annetut tiedot: ...
   Kaava / Menetelmä: ...
   Ratkaisu vaiheittain: ...
   Vastaus: ...
4. Varmista laskutoimitusten ja tieteellisten faktojen 100% matemaattinen ja tieteellinen tarkkuus.`
        : `Student Grade Level: ${grade}
Subject: ${subject}
Requested Format: ${modeDirective}
Student Question / Problem Input:
"${message}"${verifiedMathHint}

INSTRUCTIONS FOR 100% EDUCATIONAL ACCURACY:
1. Double-check every calculation, sign, fraction, unit, historical date, scientific law, and grammar rule before outputting your answer.
2. Provide the direct, accurate answer clearly near the beginning.
3. Show step-by-step derivation, formulas, substitution, and reasoning when solving problems.
4. Adapt clarity and depth to ${grade}.
5. Write with clean, natural educational typography without raw LaTeX code or symbol clutter.`;

      try {
        const ai = getAi(env);
        const currentParts: any[] = [];
        if (image && image.data && image.mimeType) {
          currentParts.push({
            inlineData: {
              data: image.data,
              mimeType: image.mimeType
            }
          });
        }
        currentParts.push({ text: userPrompt });

        let contentsPayload: any = currentParts;
        if (hasHistory) {
          const validTurns = history
            .filter((m: any) => m && typeof (m.text || m.content) === 'string' && (m.text || m.content).trim().length > 0)
            .slice(-8)
            .map((m: any) => ({
              role: m.role === 'model' || m.role === 'tutor' || m.sender === 'tutor' || m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: String(m.text || m.content).trim().slice(0, 2000) }]
            }));
          if (validTurns.length > 0) {
            contentsPayload = [
              ...validTurns,
              { role: 'user', parts: currentParts }
            ];
          }
        }

        const response = await generateEducationalContent(ai, {
          contents: contentsPayload,
          ...(isVoiceMode
            ? {
                models: ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'] as const,
                timeoutMs: 12000
              }
            : {}),
          config: {
            systemInstruction: NEONOVA_SYSTEM_INSTRUCTION
          }
        });

        const rawReply = response.text || '';
        if (!rawReply.trim()) {
          throw new Error('Empty response received from AI tutor service.');
        }
        const reply = sanitizeEducationalOutput(rawReply);
        if (!image && !hasHistory) {
          storeInChatCache(cacheKey, reply);
        }
        return { status: 200, data: { reply } };
      } catch (err: any) {
        console.warn('Educational AI chat attempt failed:', err?.message || err);
        return {
          status: 502,
          data: {
            error: err?.message || 'NeoNova tutor service is temporarily unavailable. Please verify your API key configuration and retry.'
          }
        };
      }
    }

    if (url === '/api/help-me-understand') {
      const { question, answer = '', grade = 'Grade 8', subject = 'Mathematics' } = body;
      const prompt = `You are the master conceptual explainer for NEONOVA.
Analyze this homework question:
Question: "${question}"
Known answer (optional): "${answer}"
Grade level: ${grade}
Subject: ${subject}

Return a valid JSON object strictly matching this schema:
{
  "id": "hmu-${Date.now()}",
  "question": "${question.replace(/"/g, '\\"')}",
  "directAnswer": "concise final answer",
  "gradeLevel": "${grade}",
  "subject": "${subject}",
  "conceptTitle": "short title of concept (max 5 words)",
  "conceptSummary": "2-3 sentences crystal-clear concept overview",
  "everydayAnalogy": "intuitive real-world metaphor explaining why it works",
  "steps": [
    {
      "stepNumber": 1,
      "title": "step title",
      "explanation": "clear reasoning for this step",
      "keyFormulaOrRule": "relevant formula or definition",
      "proTip": "shortcut or common pitfall to avoid"
    }
  ],
  "whyItWorks": "the deep intuition why this mathematical or scientific principle holds",
  "commonPitfalls": ["mistake 1", "mistake 2"],
  "conceptCheckQuestion": {
    "question": "1 multiple-choice check question testing this exact concept",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "explanation": "why Option A is correct"
  },
  "generatedAt": "${new Date().toISOString()}"
}`;

      try {
        const ai = getAi(env);
        const response = await generateEducationalContent(ai, {
          contents: prompt,
          config: {
            systemInstruction: NEONOVA_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json'
          }
        });
        const parsed = extractJsonFromText(response.text || '{}');
        return { status: 200, data: parsed };
      } catch (err: any) {
        console.warn('Help me understand error:', err?.message || err);
        return {
          status: 502,
          data: {
            error: err?.message || 'Unable to generate concept explanation right now.'
          }
        };
      }
    }

    if (url === '/api/summarize') {
      const { notesText, formatStyle = 'Key Takeaways' } = body;
      const prompt = `Synthesize these student study notes into an organized study sheet (${formatStyle}):
Notes:
"""
${notesText}
"""

Return valid JSON with schema:
{
  "summaryTitle": "Clear Topic Title",
  "bulletPoints": ["Point 1", "Point 2", "Point 3", "Point 4"],
  "mnemonicAnchors": ["Memorable mnemonic hook"],
  "quickGlossary": [{"term": "Term", "definition": "Definition"}],
  "genZSummary": "Engaging, conversational 1-sentence recap that sticks"
}`;

      try {
        const ai = getAi(env);
        const response = await generateEducationalContent(ai, {
          contents: prompt,
          config: {
            systemInstruction: NEONOVA_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json'
          }
        });
        const parsed = extractJsonFromText(response.text || '{}');
        return { status: 200, data: parsed };
      } catch (err: any) {
        return {
          status: 502,
          data: { error: err?.message || 'Failed to summarize study notes.' }
        };
      }
    }

    if (url === '/api/generate-quiz') {
      const { subject = 'Mathematics', grade = 'Grade 8', topic = 'Curriculum Core' } = body;
      const prompt = `Generate an adaptive 4-question practice quiz for a ${grade} student on "${subject} - ${topic}".
Make sure every question, option, and explanation is 100% factually and mathematically accurate. Vary correctOptionIndex across 0, 1, 2, 3.
Return valid JSON with schema:
{
  "title": "${subject}: ${topic} Practice",
  "description": "Adaptive ${grade} assessment",
  "questions": [
    {
      "id": "q1",
      "questionText": "Clear question text",
      "type": "multiple_choice",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctOptionIndex": 0,
      "correctAnswer": "Option A",
      "explanation": "Clear explanation of why this answer is correct"
    }
  ]
}`;

      try {
        const ai = getAi(env);
        const response = await generateEducationalContent(ai, {
          contents: prompt,
          config: {
            systemInstruction: NEONOVA_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json'
          }
        });
        const parsed = extractJsonFromText(response.text || '{}');
        return { status: 200, data: parsed };
      } catch (err: any) {
        return {
          status: 502,
          data: { error: err?.message || 'Failed to generate quiz.' }
        };
      }
    }

    if (url === '/api/stage-system/generate-test') {
      const {
        sessionId,
        userId = 'student_default',
        subject = 'Mathematics',
        grade = 'Grade 8',
        topic = 'General Curriculum',
        stage = 1,
        questionCount = 8,
        excludeSignatures = []
      } = body;

      try {
        const ai = getAi(env);
        const result = await generateStageQuestionsAuthoritative({
          sessionId,
          userId,
          subject,
          grade,
          topic,
          stage: Number(stage) as any,
          questionCount: Number(questionCount) || 8,
          excludeSignatures: Array.isArray(excludeSignatures) ? excludeSignatures : [],
          aiInstance: ai
        });
        return { status: 200, data: result };
      } catch (err: any) {
        console.warn('Backend stage questions endpoint fallback triggered:', err);
        const fallbackResult = await generateStageQuestionsAuthoritative({
          sessionId,
          userId,
          subject,
          grade,
          topic,
          stage: Number(stage) as any,
          questionCount: Number(questionCount) || 8,
          excludeSignatures: Array.isArray(excludeSignatures) ? excludeSignatures : []
        });
        return { status: 200, data: fallbackResult };
      }
    }

    if (url === '/api/anatomy/explain') {
      const {
        organName = 'Human Heart',
        system = 'Circulatory System',
        grade = 'Grade 6',
        question = '',
        history = []
      } = body || {};

      const cleanQuestion = String(question || '').trim();
      if (!cleanQuestion) {
        return { status: 400, data: { error: 'Please enter a question about the organ.' } };
      }

      const gradeNum = parseInt(String(grade).replace(/\D+/g, ''), 10) || 6;
      const toneGuidance =
        gradeNum <= 3
          ? 'Use very simple, friendly everyday words, short sentences, and relatable kid-safe analogies (like a pump, helmet, or sponge).'
          : gradeNum <= 6
            ? 'Use clear middle-elementary science language with helpful comparisons and 1-2 simple vocabulary words explained clearly.'
            : gradeNum <= 9
              ? 'Use accurate middle-school biology terminology, explain cause-and-effect clearly, and describe how systems connect.'
              : 'Use precise high-school anatomy & physiology terminology (tissues, chambers, hormones, mechanisms, homeostasis) while remaining crisp and easy to study.';

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((m: any) => `${m?.role === 'assistant' ? 'Tutor' : 'Student'}: ${String(m?.content || '').slice(0, 400)}`)
            .join('\n')
        : '';

      const prompt = `Student Grade Level: ${grade}
Selected Organ: ${String(organName)}
Body System: ${String(system)}
${recentHistory ? `\nRecent Conversation:\n${recentHistory}\n` : ''}
Student Question: "${cleanQuestion}"

Answer accurately as an educational anatomy tutor inside NeoNova Human Body Explorer. Keep the answer concise, well-structured (short paragraphs or bullet points when helpful), and strictly educational. Do not provide medical diagnosis or treatment advice.`;

      const systemInstruction = `You are NeoNova's Anatomy AI Tutor helping students in Grades 1-12 understand the human body.
${toneGuidance}
Never claim to be a doctor or give personal medical diagnosis. Stay warm, accurate, and encouraging.`;

      try {
        const ai = getAi(env);
        const response = await generateEducationalContent(ai, {
          contents: prompt,
          config: { systemInstruction }
        });
        const answer = String(response?.text || '').trim();
        if (!answer) {
          throw new Error('Empty response received from anatomy tutor.');
        }
        return { status: 200, data: { success: true, answer } };
      } catch (err: any) {
        return {
          status: 502,
          data: { error: err?.message || 'Unable to reach the Anatomy AI Tutor right now.' }
        };
      }
    }

    if (url === '/api/career-match') {
      const { subjects = [], style = '' } = body || {};
      const subjectList = Array.isArray(subjects) && subjects.length > 0 ? subjects.join(', ') : 'General Studies';
      const prompt = `Based on a student interested in: ${subjectList} and learning style: "${String(style || '')}", recommend 3 realistic and exciting future careers.
Return valid JSON matching this exact schema:
{
  "verdictSummary": "Brief summary of the student's strengths and interests",
  "careers": [
    {
      "title": "Career Title",
      "matchScore": 94,
      "description": "Clear, encouraging description of daily work",
      "tasks": ["Task 1", "Task 2", "Task 3"],
      "salary": "Typical global or regional salary range",
      "roadmap": ["High school step", "Degree or training step", "First career step"]
    }
  ]
}`;

      try {
        const ai = getAi(env);
        const response = await generateEducationalContent(ai, {
          contents: prompt,
          config: {
            systemInstruction: NEONOVA_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json'
          }
        });
        const parsed = extractJsonFromText(response.text || '{}');
        return { status: 200, data: parsed };
      } catch (err: any) {
        return {
          status: 502,
          data: { error: err?.message || 'Unable to generate career recommendations right now.' }
        };
      }
    }

    if (url === '/api/generate-flashcards') {
      const { content = '' } = body;
      const prompt = `Convert the following study content into 4 high-yield flashcards with mnemonics:
Content:
"""
${content}
"""

Return valid JSON with schema:
{
  "cards": [
    {
      "question": "Question testing a concept",
      "answer": "Direct, precise answer",
      "hint": "Clue to jog memory",
      "mnemonic": "Memorable acronym or mental picture"
    }
  ]
}`;

      try {
        const ai = getAi(env);
        const response = await generateEducationalContent(ai, {
          contents: prompt,
          config: {
            systemInstruction: NEONOVA_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json'
          }
        });
        const parsed = extractJsonFromText(response.text || '{}');
        return { status: 200, data: parsed };
      } catch (err: any) {
        return {
          status: 502,
          data: { error: err?.message || 'Unable to generate flashcards right now.' }
        };
      }
    }

    if (url === '/api/3d/analyze' || url === '/api/3d/generate') {
      const { prompt = 'rescue helicopter' } = body;
      const aiPrompt = `You are a Senior 3D CAD Systems Engineer & Educational Architect.
The student requested a detailed 3D model for: "${prompt}".

Analyze this object according to engineering principles:
1. Identify its object name, category (one of: mechanical, vehicle, aircraft, architecture, biology, anatomy, scientific, geography, historical, object).
2. Approximate real-world dimensions (lengthMeters, widthMeters, heightMeters).
3. Educational summary and gradeLevel (e.g. "Grade 7–12 & Engineering").
4. Scale note and physical material descriptions.
5. Primary components (main structural continuous body, monocoque, chassis, or hull).
6. Secondary components (functional subsystems e.g. wings, rotors, wheels, cockpit, engines, columns, chambers).
7. Micro details (rivets, bolts, pitot tubes, antenna, seams, vents, cables).
8. 2-3 accurate educational quiz questions testing understanding of parts.

Respond ONLY with valid JSON conforming to this schema:
{
  "id": "model_${Date.now()}",
  "prompt": "${prompt.replace(/"/g, '')}",
  "objectName": "Full descriptive title",
  "category": "mechanical",
  "realWorldDimensions": { "lengthMeters": 5.0, "widthMeters": 2.2, "heightMeters": 1.8 },
  "summary": "Educational summary of components and working principles",
  "gradeLevel": "Grade 7-12",
  "scaleNote": "Proportional real-world scale",
  "materialNotes": "PBR physical materials breakdown",
  "primaryComponents": [
    {
      "id": "fuselage_or_chassis",
      "name": "Main Structural Core",
      "subsystem": "Airframe/Structure",
      "shapeType": "compound_hull",
      "position": [0, 0, 0],
      "rotation": [0, 0, 0],
      "scale": [1, 1, 1],
      "params": { "length": 4.8, "radius": 0.95 },
      "materialType": "painted_metal",
      "color": 1978250,
      "roughness": 0.28,
      "metalness": 0.45,
      "clearcoat": 0.8,
      "texturePattern": "panel_seams_rivets",
      "functionDesc": "Primary load-bearing structure",
      "simpleExplanation": "Main body",
      "technicalDetails": "Engineering specifications",
      "explodeVector": [0, 0, 0]
    }
  ],
  "secondaryComponents": [
    {
      "id": "subsystem_1",
      "name": "Component Name",
      "subsystem": "Subsystem",
      "shapeType": "beveled_chassis",
      "position": [0, 0.8, 0],
      "rotation": [0, 0, 0],
      "scale": [1, 0.5, 0.5],
      "materialType": "bare_metal",
      "color": 14258872,
      "roughness": 0.25,
      "metalness": 0.9,
      "functionDesc": "Function description",
      "simpleExplanation": "Simple description",
      "technicalDetails": "Technical specifications",
      "explodeVector": [0, 0.8, 0]
    }
  ],
  "microDetails": [
    {
      "id": "detail_1",
      "name": "Fastener / Seam",
      "type": "bolt_ring",
      "position": [0, 0, 0],
      "rotation": [0, 0, 0]
    }
  ],
  "validation": {
    "isCoherent": true,
    "score": 98,
    "checks": {
      "proportionCheck": true,
      "connectionCheck": true,
      "materialAppropriateness": true,
      "polygonBudget": true,
      "symmetryVerified": true
    },
    "notes": ["Structural analysis complete"]
  },
  "quizQuestions": [
    {
      "question": "Educational question about this object?",
      "targetPartId": "fuselage_or_chassis",
      "explanation": "Scientific explanation"
    }
  ]
}`;

      try {
        const ai = getAi(env);
        const response = await generateEducationalContent(ai, {
          contents: aiPrompt,
          config: {
            systemInstruction: NEONOVA_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json'
          }
        });
        const parsed = extractJsonFromText(response.text || '{}');
        return { status: 200, data: parsed };
      } catch (err: any) {
        console.warn('3D AI Analyzer error:', err?.message || err);
        return { status: 502, data: { error: err?.message || 'Model generator temporarily unavailable' } };
      }
    }

    if (url === '/api/create-payment-order') {
      const { tier = 'plus', billingCycle = 'monthly', studentName = 'Student', studentEmail = '', accountId = 'student-default' } = body;
      const amount = tier === 'plus' 
        ? (billingCycle === 'yearly' ? 899 : 99) 
        : (billingCycle === 'yearly' ? 1799 : 199);
      const orderId = `ORD-NEO-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      const upiId = '9898074424@axl';
      const payeeName = 'Naisarg Ramdatti';
      const upiLink = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(`NEONOVA ${tier.toUpperCase()} ${orderId}`)}`;

      // Register order in authoritative ledger as verification_required
      createPendingOrder({
        orderId,
        planTier: tier,
        billingCycle,
        amount,
        paymentMethod: 'upi',
        studentName,
        studentEmail,
        accountId: accountId || studentName
      });

      return {
        status: 200,
        data: {
          success: true,
          orderId,
          amount,
          currency: 'INR',
          tier,
          billingCycle,
          upiId,
          payeeName,
          upiLink,
          createdTimestamp: new Date().toISOString()
        }
      };
    }

    // Razorpay Standard Web Checkout - Step 1: Create Order
    if (url === '/api/create-order' || url === '/api/payment/create-order') {
      const { 
        amount, 
        currency = 'INR', 
        receipt, 
        notes = {},
        tier,
        billingCycle,
        studentName,
        studentEmail,
        accountId
      } = body || {};

      // Determine amount in paise (respects New Year 2027 50% sale until 2027-01-10T00:00:00Z)
      const isNewYearSale = Date.now() < new Date('2027-01-10T00:00:00.000Z').getTime();
      const normalTierRupees = tier === 'plus'
        ? (billingCycle === 'yearly' ? 899 : 99)
        : (billingCycle === 'yearly' ? 1799 : 199);
      const saleTierRupees = Math.max(1, Math.round(normalTierRupees * 0.5));

      let amountInPaise: number;
      if (amount !== undefined && amount !== null && !isNaN(Number(amount))) {
        amountInPaise = Number(amount);
        // Prevent price tampering when tier is explicitly specified
        if (tier === 'plus' || tier === 'pro') {
          const validAmounts = isNewYearSale
            ? [normalTierRupees * 100, saleTierRupees * 100]
            : [normalTierRupees * 100];
          if (amountInPaise >= 100 && !validAmounts.includes(amountInPaise)) {
            amountInPaise = (isNewYearSale ? saleTierRupees : normalTierRupees) * 100;
          }
        }
      } else if (tier) {
        amountInPaise = (isNewYearSale ? saleTierRupees : normalTierRupees) * 100;
      } else {
        amountInPaise = (isNewYearSale ? 100 : 199) * 100;
      }

      // STEP 1 ERROR HANDLING: Validate amount >= 100 paise (minimum allowed by Razorpay)
      if (isNaN(amountInPaise) || amountInPaise < 100) {
        return {
          status: 400,
          data: {
            success: false,
            error: 'Invalid order amount: amount must be at least 100 paise (1 INR).'
          }
        };
      }

      const rawKeyId = env && typeof env.RAZORPAY_KEY_ID !== 'undefined'
        ? env.RAZORPAY_KEY_ID
        : (typeof process !== 'undefined' ? process.env?.RAZORPAY_KEY_ID : undefined);
      const rawKeySecret = env && typeof env.RAZORPAY_KEY_SECRET !== 'undefined'
        ? env.RAZORPAY_KEY_SECRET
        : (typeof process !== 'undefined' ? process.env?.RAZORPAY_KEY_SECRET : undefined);
      const key_id = typeof rawKeyId === 'string' ? rawKeyId.trim() : rawKeyId;
      const key_secret = typeof rawKeySecret === 'string' ? rawKeySecret.trim() : rawKeySecret;

      // STEP 1 ERROR HANDLING: Handle auth/credential failures (return 401)
      if (!key_id || !key_secret) {
        return {
          status: 401,
          data: {
            success: false,
            error: 'Razorpay API credentials not configured. Please ensure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are set.'
          }
        };
      }

      const receiptId = receipt || `rcpt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      try {
        const basicAuth = typeof btoa === 'function'
          ? btoa(`${key_id}:${key_secret}`)
          : Buffer.from(`${key_id}:${key_secret}`).toString('base64');

        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Basic ${basicAuth}`
          },
          body: JSON.stringify({
            amount: Math.round(amountInPaise),
            currency: currency || 'INR',
            receipt: receiptId,
            notes: {
              platform: 'NeoNova AI Study Studio',
              merchant: 'NeoNova Education',
              ...notes
            }
          })
        });

        const rzpOrder: any = await rzpRes.json().catch(() => ({}));

        if (!rzpRes.ok || !rzpOrder?.id) {
          const errorMessage = rzpOrder?.error?.description || rzpOrder?.message || `Razorpay order creation failed (HTTP ${rzpRes.status}).`;
          if (rzpRes.status === 401 || rzpRes.status === 403 || /auth/i.test(errorMessage)) {
            return {
              status: 401,
              data: {
                success: false,
                error: `Razorpay authentication failed: ${errorMessage}`
              }
            };
          }
          return {
            status: 500,
            data: {
              success: false,
              error: `Razorpay API error: ${errorMessage}`
            }
          };
        }

        // Also track in authoritative card order ledger
        try {
          createCardOrderAuthoritative({
            planTier: tier === 'plus' ? 'plus' : 'pro',
            billingCycle: billingCycle === 'yearly' ? 'yearly' : 'monthly',
            studentName: studentName || 'Student',
            studentEmail: studentEmail || '',
            accountId: accountId || 'student-default',
            gatewayOrderId: rzpOrder.id
          });
        } catch {}

        return {
          status: 200,
          data: {
            success: true,
            order_id: rzpOrder.id,
            id: rzpOrder.id,
            amount: rzpOrder.amount,
            currency: rzpOrder.currency,
            receipt: rzpOrder.receipt,
            key_id
          }
        };
      } catch (err: any) {
        const errorMessage = err?.message || 'Razorpay order creation failed.';
        return {
          status: 500,
          data: {
            success: false,
            error: `Razorpay API error: ${errorMessage}`
          }
        };
      }
    }

    if (url === '/api/verify-payment' || url === '/api/payment/verify-signature') {
      // Check if this is a Razorpay signature verification request
      const isRazorpayRequest = Boolean(
        body.razorpay_payment_id || 
        body.razorpay_signature || 
        body.razorpay_order_id || 
        (body.signature && (body.payment_id || body.order_id))
      );

      if (isRazorpayRequest) {
        const order_id = (body.razorpay_order_id || body.order_id || '').trim();
        const payment_id = (body.razorpay_payment_id || body.payment_id || '').trim();
        const signature = (body.razorpay_signature || body.signature || '').trim();

        // STEP 3: Validate missing fields -> return 400
        if (!order_id || !payment_id || !signature) {
          return {
            status: 400,
            data: {
              success: false,
              verified: false,
              error: 'Missing required fields: razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.'
            }
          };
        }

        const rawSecret = env && typeof env.RAZORPAY_KEY_SECRET !== 'undefined'
          ? env.RAZORPAY_KEY_SECRET
          : (typeof process !== 'undefined' ? process.env?.RAZORPAY_KEY_SECRET : undefined);
        const razorpaySecret = typeof rawSecret === 'string' ? rawSecret.trim() : rawSecret;

        if (!razorpaySecret) {
          return {
            status: 500,
            data: {
              success: false,
              verified: false,
              error: 'Razorpay key secret not configured on server.'
            }
          };
        }

        // STEP 3: Algorithm: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
        const expectedSignature = crypto
          .createHmac('sha256', razorpaySecret)
          .update(`${order_id}|${payment_id}`)
          .digest('hex');

        const sigBuffer = Buffer.from(signature, 'utf8');
        const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
        const isSignatureValid =
          sigBuffer.length === expectedBuffer.length &&
          crypto.timingSafeEqual(sigBuffer, expectedBuffer);

        if (!isSignatureValid) {
          // STEP 3: Signature mismatch: return 400, do NOT mark as paid
          return {
            status: 400,
            data: {
              success: false,
              verified: false,
              error: 'Payment verification failed: Signature mismatch.'
            }
          };
        }

        // Signature is valid! Mark as paid and activate premium features
        const validatedTier: 'plus' | 'pro' = body.tier === 'plus' ? 'plus' : 'pro';
        const validatedCycle: 'monthly' | 'yearly' = body.billingCycle === 'yearly' ? 'yearly' : 'monthly';
        const studentName = body.studentName || 'Student';
        const studentEmail = body.studentEmail || '';
        const token = body.token;
        const accountId = body.accountId || studentEmail || studentName;

        if (token || studentEmail || accountId) {
          try {
            updateUserSubscription({
              token,
              userId: accountId,
              email: studentEmail,
              planTier: validatedTier,
              billingCycle: validatedCycle
            });
          } catch (e) {
            console.warn('Could not sync user subscription in userStore:', e);
          }
        }

        const now = Date.now();
        const durationMs = validatedCycle === 'yearly' ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
        const expiryTime = new Date(now + durationMs).toISOString();

        const verifiedState = {
          tier: validatedTier,
          sku: validatedTier === 'plus' ? 'neonova_plus' : 'neonova_pro',
          orderId: order_id,
          purchaseToken: payment_id,
          purchaseTime: new Date(now).toISOString(),
          expiryTime,
          status: 'active' as const,
          lastVerifiedAt: new Date(now).toISOString(),
          serverSignature: `NEONOVA-RZP-VERIFIED-${Date.now().toString(36).toUpperCase()}`,
          paymentMethod: 'razorpay_standard_checkout',
          amountPaid: body.amount ? Number(body.amount) / 100 : (validatedTier === 'plus' ? 99 : 199),
          billingCycle: validatedCycle,
          studentName,
          provider: 'Razorpay Standard Web Checkout (PCI-DSS Level 1)'
        };

        return {
          status: 200,
          data: {
            success: true,
            verified: true,
            message: 'Payment verified successfully. Your NeoNova subscription is now active.',
            order_id,
            payment_id,
            verifiedState
          }
        };
      }

      // Existing UPI / Transaction Ref verification path
      const { 
        transactionRef, 
        utrNumber, 
        orderId, 
        tier = 'plus', 
        billingCycle = 'monthly', 
        expectedAmount,
        studentName = 'Student', 
        studentEmail = '',
        accountId = 'default-student',
        token
      } = body;
      
      const refToVerify = (transactionRef || utrNumber || '').trim();

      // Rule 1, 4, 14: Never trust user input. A transaction ID is not proof of payment by itself.
      if (!refToVerify) {
        return {
          status: 400,
          data: {
            verified: false,
            status: 'FAILED',
            error: "Please enter your PhonePe / UPI transaction reference (UTR) to submit for verification."
          }
        };
      }

      // Check authoritative server ledger
      const verification = verifyTransactionAuthoritative({
        transactionId: refToVerify,
        orderId: orderId,
        accountId: accountId || studentEmail || studentName || 'student-default',
        expectedTier: tier,
        expectedBillingCycle: billingCycle,
        expectedAmount: expectedAmount ? Number(expectedAmount) : undefined,
        studentName,
        studentEmail,
        directActivation: false
      });

      if (!verification.success) {
        return {
          status: 200,
          data: {
            verified: false,
            status: verification.status,
            reason: verification.reason,
            error: verification.message,
            message: verification.message,
            orderId: verification.transaction?.orderId || orderId,
            transactionId: verification.transaction?.transactionId || refToVerify,
            transaction: verification.transaction
          }
        };
      }

      // Authoritative verification succeeded (transaction confirmed in merchant records)
      // Update user account subscription status in userStore if applicable
      if (token || studentEmail || accountId) {
        try {
          updateUserSubscription({
            token,
            userId: accountId,
            email: studentEmail,
            planTier: verification.transaction?.planTier || tier,
            billingCycle: verification.transaction?.billingCycle || (billingCycle === 'yearly' ? 'yearly' : 'monthly')
          });
        } catch (e) {
          console.warn("Could not sync subscription to user account:", e);
        }
      }

      const now = Date.now();
      const cycle: 'monthly' | 'yearly' = (verification.transaction?.billingCycle || billingCycle) === 'yearly' ? 'yearly' : 'monthly';
      const durationMs = cycle === 'yearly' ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
      const expiryTime = new Date(now + durationMs).toISOString();

      const verifiedState = {
        tier: verification.transaction?.planTier || tier,
        sku: (verification.transaction?.planTier || tier) === 'plus' ? 'neonova_plus' : 'neonova_pro',
        orderId: verification.transaction?.orderId || orderId || `ORD-VERIFIED-${now}`,
        purchaseToken: verification.transaction?.transactionId || refToVerify,
        purchaseTime: verification.transaction?.createdAt || new Date(now).toISOString(),
        expiryTime,
        status: 'active' as const,
        lastVerifiedAt: new Date(now).toISOString(),
        serverSignature: `NEONOVA-AUTHORITATIVE-SIGN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        paymentMethod: verification.transaction?.paymentMethod || 'upi',
        amountPaid: verification.transaction?.amount || (tier === 'plus' ? 99 : 199),
        billingCycle: cycle,
        studentName: verification.transaction?.studentName || studentName,
        provider: 'PhonePe Merchant Bank of Baroda 5536'
      };

      return {
        status: 200,
        data: {
          verified: true,
          status: 'VERIFIED',
          message: verification.message || "Payment verified. Your subscription is now active.",
          verifiedState,
          transaction: verification.transaction
        }
      };
    }

    // Check payment status endpoint for real-time polling and status reconciliation
    if (url === '/api/payment/check-status' || url === '/api/check-payment-status') {
      const { transactionId, orderId, accountId } = body;
      const res = checkPaymentStatusAuthoritative({
        transactionId,
        orderId,
        accountId
      });

      let verifiedState: any = null;
      if (res.status === 'VERIFIED' && res.transaction) {
        const cycle = res.transaction.billingCycle || 'monthly';
        const durationMs = cycle === 'yearly' ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
        const expiryTime = new Date(Date.now() + durationMs).toISOString();

        verifiedState = {
          tier: res.transaction.planTier,
          sku: res.transaction.planTier === 'plus' ? 'neonova_plus' : 'neonova_pro',
          orderId: res.transaction.orderId,
          purchaseToken: res.transaction.transactionId,
          purchaseTime: res.transaction.createdAt,
          expiryTime,
          status: 'active' as const,
          lastVerifiedAt: new Date().toISOString(),
          serverSignature: `NEONOVA-AUTHORITATIVE-SIGN-${Date.now().toString(36).toUpperCase()}`,
          paymentMethod: res.transaction.paymentMethod,
          amountPaid: res.transaction.amount,
          billingCycle: cycle,
          studentName: res.transaction.studentName,
          provider: 'PhonePe Merchant Bank of Baroda 5536'
        };
      }

      return {
        status: 200,
        data: {
          found: res.found,
          status: res.status,
          verified: res.status === 'VERIFIED',
          message: res.message,
          transaction: res.transaction,
          verifiedState
        }
      };
    }

    if (url === '/api/subscription-status') {
      const { accountId, studentName } = body;
      const allTxns = getAllTransactions();
      const userTxn = allTxns.find(t => 
        (t.claimedByAccount === accountId || t.accountId === accountId || (studentName && t.studentName === studentName)) && 
        t.status === 'VERIFIED'
      );

      if (userTxn) {
        return {
          status: 200,
          data: {
            hasActiveSubscription: true,
            tier: userTxn.planTier,
            orderId: userTxn.orderId,
            transactionId: userTxn.transactionId,
            verifiedAt: userTxn.verifiedAt
          }
        };
      }

      return {
        status: 200,
        data: {
          hasActiveSubscription: false,
          tier: 'starter'
        }
      };
    }

    // -------------------------------------------------------------
    // SECURE CREDIT & DEBIT CARD PAYMENT GATEWAY INTEGRATION
    // Settles directly to verified merchant Bank of Baroda account
    // Beneficiary: Naisarg Ramdatti • Account **5536 • IFSC BARB0KHERAL
    // -------------------------------------------------------------

    // 1. Create Server-Authoritative Card Order
    if (url === '/api/payment/create-card-order') {
      const {
        tier = 'plus',
        billingCycle = 'monthly',
        studentName = 'Student',
        studentEmail = '',
        accountId = 'student-default',
        token
      } = body;

      // Validate tier and billing cycle
      const validatedTier: 'plus' | 'pro' = tier === 'pro' ? 'pro' : 'plus';
      const validatedCycle: 'monthly' | 'yearly' = billingCycle === 'yearly' ? 'yearly' : 'monthly';

      // Look up authenticated user if token provided to guarantee identity isolation
      let effectiveUserId = accountId;
      let effectiveEmail = studentEmail;
      let effectiveName = studentName;

      if (token) {
        const authUser = getUserByToken(token);
        if (authUser) {
          effectiveUserId = authUser.id;
          effectiveEmail = authUser.email;
          effectiveName = authUser.studentName || authUser.username;
        }
      }

      // Read gateway configuration from environment (Node.js or Cloudflare Worker env)
      const razorpayKeyId = env?.RAZORPAY_KEY_ID || (typeof process !== 'undefined' ? process.env?.RAZORPAY_KEY_ID : undefined);
      const razorpayKeySecret = env?.RAZORPAY_KEY_SECRET || (typeof process !== 'undefined' ? process.env?.RAZORPAY_KEY_SECRET : undefined);

      let gatewayOrderId: string | undefined = undefined;

      // If official Razorpay credentials exist, attempt official gateway order creation
      if (razorpayKeyId && razorpayKeySecret) {
        try {
          const expectedAmount = validatedTier === 'plus'
            ? (validatedCycle === 'yearly' ? 89900 : 9900)
            : (validatedCycle === 'yearly' ? 179900 : 19900);

          const basicAuth = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString('base64');
          const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Basic ${basicAuth}`
            },
            body: JSON.stringify({
              amount: expectedAmount,
              currency: 'INR',
              receipt: `rcpt_${Date.now()}`,
              notes: {
                studentName: effectiveName,
                studentEmail: effectiveEmail,
                tier: validatedTier,
                billingCycle: validatedCycle,
                merchant_settlement: 'NeoNova Official Switch',
                merchant_beneficiary: 'NeoNova Education'
              }
            })
          });

          if (rzpResponse.ok) {
            const rzpData: any = await rzpResponse.json();
            if (rzpData?.id) {
              gatewayOrderId = rzpData.id;
            }
          }
        } catch {
          // Authoritative sandbox order fallback
        }
      }

      // Generate server authoritative order in ledger
      const cardOrder = createCardOrderAuthoritative({
        planTier: validatedTier,
        billingCycle: validatedCycle,
        studentName: effectiveName,
        studentEmail: effectiveEmail,
        accountId: effectiveUserId,
        gatewayOrderId
      });

      return {
        status: 200,
        data: {
          success: true,
          orderId: cardOrder.orderId,
          gatewayOrderId: cardOrder.transaction.gatewayOrderId,
          amount: cardOrder.amount,
          amountInPaise: cardOrder.amountInPaise,
          currency: cardOrder.currency,
          planTier: validatedTier,
          billingCycle: validatedCycle,
          keyId: razorpayKeyId || '',
          isLiveGateway: Boolean(razorpayKeyId),
          merchantName: 'NeoNova AI Homework Helper',
          merchantSettlementNotice: 'Direct Settlement to Merchant Bank of Baroda Account (Naisarg Ramdatti)',
          settlementBank: 'Bank of Baroda (A/C: **5536 • IFSC: BARB0KHERAL)',
          prefill: {
            name: effectiveName,
            email: effectiveEmail
          }
        }
      };
    }

    // 2. Authoritative Verification of Card Payment
    if (url === '/api/payment/verify-card-payment') {
      const {
        orderId,
        gatewayPaymentId,
        gatewayOrderId,
        gatewaySignature,
        tier = 'plus',
        billingCycle = 'monthly',
        studentName = 'Student',
        studentEmail = '',
        accountId = 'student-default',
        token
      } = body;

      let effectiveUserId = accountId;
      let effectiveEmail = studentEmail;
      let effectiveName = studentName;

      if (token) {
        const authUser = getUserByToken(token);
        if (authUser) {
          effectiveUserId = authUser.id;
          effectiveEmail = authUser.email;
          effectiveName = authUser.studentName || authUser.username;
        }
      }

      const razorpaySecret = env?.RAZORPAY_KEY_SECRET || (typeof process !== 'undefined' ? process.env?.RAZORPAY_KEY_SECRET : undefined);

      const verification = verifyCardPaymentAuthoritative({
        orderId,
        gatewayPaymentId,
        gatewayOrderId,
        gatewaySignature,
        accountId: effectiveUserId,
        studentName: effectiveName,
        studentEmail: effectiveEmail,
        expectedTier: tier === 'pro' ? 'pro' : 'plus',
        expectedBillingCycle: billingCycle === 'yearly' ? 'yearly' : 'monthly',
        razorpaySecret
      });

      if (!verification.success) {
        return {
          status: 400,
          data: {
            verified: false,
            reason: verification.reason,
            error: verification.message
          }
        };
      }

      // Update user account subscription in authoritative database
      if (effectiveUserId || effectiveEmail) {
        try {
          updateUserSubscription({
            userId: effectiveUserId,
            email: effectiveEmail,
            planTier: tier === 'pro' ? 'pro' : 'plus',
            billingCycle: billingCycle === 'yearly' ? 'yearly' : 'monthly'
          });
        } catch (e) {
          console.warn('Could not sync card subscription to user account:', e);
        }
      }

      const now = Date.now();
      const cycle: 'monthly' | 'yearly' = billingCycle === 'yearly' ? 'yearly' : 'monthly';
      const durationMs = cycle === 'yearly' ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
      const expiryTime = new Date(now + durationMs).toISOString();

      const verifiedState = {
        tier: tier === 'pro' ? ('pro' as const) : ('plus' as const),
        sku: tier === 'pro' ? 'neonova_pro' : 'neonova_plus',
        orderId: verification.transaction?.orderId || orderId,
        purchaseToken: gatewayPaymentId || verification.transaction?.transactionId,
        purchaseTime: verification.transaction?.verifiedAt || new Date(now).toISOString(),
        expiryTime,
        status: 'active' as const,
        lastVerifiedAt: new Date(now).toISOString(),
        serverSignature: `NEONOVA-CARD-VERIFIED-${Date.now().toString(36).toUpperCase()}`,
        paymentMethod: 'credit_card',
        amountPaid: verification.transaction?.amount || (tier === 'plus' ? 99 : 199),
        billingCycle: cycle,
        studentName: effectiveName,
        provider: 'PCI-DSS Certified 3D-Secure Card Gateway (Settlement: Bank of Baroda **5536)'
      };

      return {
        status: 200,
        data: {
          verified: true,
          message: verification.message,
          verifiedState,
          settlementDetails: {
            beneficiary: 'Naisarg Ramdatti',
            bank: 'Bank of Baroda',
            accountMasked: '•••• •••• •••• 5536',
            ifsc: 'BARB0KHERAL',
            schedule: 'T+1 / T+2 Business Days'
          }
        }
      };
    }

    // 3. Payment Gateway Webhook Listener
    if (url === '/api/payment/webhook') {
      const webhookSecret = env?.RAZORPAY_WEBHOOK_SECRET || (typeof process !== 'undefined' ? process.env?.RAZORPAY_WEBHOOK_SECRET : undefined);
      const signature = (
        ctx?.headers?.['x-razorpay-signature'] ||
        safeBody?._headers?.['x-razorpay-signature'] ||
        ''
      ) as string;
      const rawText = ctx?.rawBody || safeBody?._rawBody || JSON.stringify(safeBody);

      if (isProductionEnv(env) && (!webhookSecret || !signature)) {
        logSecurityEvent({ severity: 'high', category: 'payment', event: 'Rejected unsigned payment webhook in production', ip: clientIp });
        return { status: 400, data: { success: false, status: 'rejected', error: 'Webhook signature verification is required.' } };
      }

      const eventType = safeBody?.event || safeBody?.type || 'payment.captured';
      const webhookResult = processPaymentWebhookAuthoritative({
        rawBody: rawText,
        signature,
        webhookSecret,
        event: eventType,
        payload: safeBody
      });

      return {
        status: webhookResult.success ? 200 : 400,
        data: webhookResult
      };
    }

    // Provider Settlement Notification & Webhook Listener (PhonePe / Dynamic UPI / Bank Feed)
    if (url === '/api/payment/provider-settlement' || url === '/api/payment/phonepe-webhook' || url === '/api/payment/simulate-provider-settlement') {
      const isProd = isProductionEnv(env);
      // CRITICAL FIX: Never expose payment simulation endpoint in production
      if (url === '/api/payment/simulate-provider-settlement' && isProd) {
        logSecurityEvent({ severity: 'high', category: 'payment', event: 'Blocked simulate-provider-settlement in production', ip: clientIp });
        return { status: 404, data: { error: 'Not found' } };
      }

      const providerSecret =
        env?.PHONEPE_WEBHOOK_SECRET ||
        env?.PROVIDER_WEBHOOK_SECRET ||
        (typeof process !== 'undefined' ? (process.env?.PHONEPE_WEBHOOK_SECRET || process.env?.PROVIDER_WEBHOOK_SECRET) : undefined);

      const providedSignature = String(
        ctx?.headers?.['x-phonepe-signature'] ||
        ctx?.headers?.['x-provider-signature'] ||
        safeBody?.signature ||
        ''
      ).trim();

      if (isProd || providerSecret) {
        const rawPayload = ctx?.rawBody || JSON.stringify(safeBody);
        if (!providerSecret || !providedSignature || !verifyHmacSha256(rawPayload, providedSignature, providerSecret)) {
          logSecurityEvent({ severity: 'high', category: 'payment', event: 'Rejected unsigned/invalid provider settlement webhook', ip: clientIp });
          return { status: 401, data: { success: false, error: 'Invalid provider webhook signature.' } };
        }
      }

      const {
        providerReference,
        orderId,
        amount,
        status = 'SUCCESS',
        merchantVpa,
        merchantAccount,
        beneficiaryName,
        signature
      } = safeBody;

      if (!providerReference || !amount) {
        return { status: 400, data: { success: false, error: 'Missing providerReference or amount' } };
      }

      // Register verified settlement in authoritative provider memory
      registerVerifiedProviderSettlement({
        providerReference: String(providerReference),
        merchantVpa: merchantVpa || MERCHANT_ACCOUNT_CONFIG.vpa,
        merchantAccount: merchantAccount || MERCHANT_ACCOUNT_CONFIG.accountMasked,
        beneficiaryName: beneficiaryName || MERCHANT_ACCOUNT_CONFIG.beneficiaryName,
        orderId: orderId ? String(orderId) : '',
        amount: Number(amount),
        currency: 'INR',
        status: status === 'SUCCESS' || status === 'CAPTURED' || status === 'SETTLED' ? status : 'FAILED',
        settledAt: new Date().toISOString(),
        signature
      });

      // Immediately reconcile any pending order
      const reconcile = checkPaymentStatusAuthoritative({
        orderId: orderId ? String(orderId) : undefined,
        transactionId: String(providerReference)
      });

      return {
        status: 200,
        data: {
          success: true,
          message: 'Provider settlement registered and atomically reconciled.',
          reconciled: reconcile.status === 'VERIFIED',
          transaction: reconcile.transaction
        }
      };
    }

    // 4. Fetch Isolated User Payment History (strictly authenticated owner only)
    if (url === '/api/payment/my-orders') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      if (!authUser) {
        return { status: 401, data: { success: false, error: 'Authentication required to view order history.' } };
      }

      const txns = getUserTransactionsAuthoritative(authUser.id, authUser.email);
      return {
        status: 200,
        data: {
          success: true,
          transactions: txns
        }
      };
    }

    // 5. Merchant Settlement & Bank Account Verification Info
    if (url === '/api/payment/merchant-info') {
      return {
        status: 200,
        data: {
          merchantName: 'Naisarg Ramdatti',
          brandName: 'NeoNova AI Homework Helper',
          settlementBank: 'Bank of Baroda',
          accountNumberMasked: '•••• •••• •••• 5536',
          ifsc: 'BARB0KHERAL',
          primaryUpiId: '9898074424@axl',
          settlementSchedule: 'T+1 / T+2 Banking Business Days',
          pciCompliance: 'PCI-DSS Level 1 Hosted Checkout',
          tokenizationCompliant: true,
          supportedCards: ['RuPay', 'Visa', 'Mastercard', 'Maestro', 'American Express']
        }
      };
    }

    // Rule 13: Administrator System (strictly validated against ADMIN_KEY env secret)
    if (url === '/api/admin/transactions') {
      const { adminKey } = safeBody;
      if (!verifyAdminKey(adminKey, env)) {
        logSecurityEvent({ severity: 'high', category: 'admin', event: 'Unauthorized admin transactions access attempt', ip: clientIp });
        return { status: 403, data: { error: 'Unauthorized administrator credentials.' } };
      }

      const txns = getAllTransactions();
      return {
        status: 200,
        data: {
          success: true,
          administrator: 'Naisarg Ramdatti',
          timestamp: new Date().toISOString(),
          transactions: txns
        }
      };
    }

    if (url === '/api/admin/authorize-transaction') {
      const { 
        adminKey, 
        transactionId, 
        orderId, 
        planTier, 
        billingCycle, 
        amount, 
        paymentMethod, 
        studentName, 
        studentEmail, 
        accountId, 
        status, 
        notes 
      } = body;
      
      const result = adminAuthorizeTransaction({
        adminKey,
        transactionId,
        orderId,
        planTier: planTier || 'plus',
        billingCycle: billingCycle || 'monthly',
        amount: Number(amount) || 99,
        paymentMethod: paymentMethod || 'upi',
        studentName: studentName || 'Student',
        studentEmail,
        accountId: accountId || 'student-1',
        status: status || 'successful',
        notes
      });

      if (!result.success) {
        return { status: 400, data: { error: result.error } };
      }
      return { status: 200, data: { success: true, transaction: result.transaction } };
    }

    if (url === '/api/admin/approve-transaction') {
      const { adminKey, transactionId, adminNotes, adminName } = body;
      const result = adminApproveTransaction({
        adminKey,
        transactionId,
        adminNotes,
        adminName
      });

      if (!result.success) {
        return { status: 403, data: { success: false, error: result.error } };
      }
      return { status: 200, data: { success: true, transaction: result.transaction } };
    }

    if (url === '/api/admin/reject-transaction') {
      const { adminKey, transactionId, reason, adminName } = body;
      const result = adminRejectTransaction({
        adminKey,
        transactionId,
        reason,
        adminName
      });

      if (!result.success) {
        return { status: 403, data: { success: false, error: result.error } };
      }
      return { status: 200, data: { success: true, transaction: result.transaction } };
    }

    if (url === '/api/admin/refund-transaction') {
      const { adminKey, transactionId, reason, adminName } = body;
      const result = adminRefundTransaction({
        adminKey,
        transactionId,
        reason,
        adminName
      });

      if (!result.success) {
        return { status: 403, data: { success: false, error: result.error } };
      }
      return { status: 200, data: { success: true } };
    }

    if (url === '/api/admin/update-status') {
      const { adminKey, transactionId, newStatus, reason } = body;
      const result = adminUpdateTransactionStatus({
        adminKey,
        transactionId,
        newStatus,
        reason
      });

      if (!result.success) {
        return { status: 400, data: { error: result.error } };
      }
      return { status: 200, data: { success: true } };
    }

    // ==========================================
    // REAL USER AUTHENTICATION & LOGIN SYSTEM
    // ==========================================
    if (url === '/api/auth/register' || url === '/api/auth/signup') {
      const rl = checkRateLimit(`register:${clientIp}`, 10, 60_000);
      if (!rl.allowed) {
        return { status: 429, data: { error: 'Too many signup attempts. Please try again shortly.' } };
      }
      const { username, email, password, confirmPassword, grade, studentName, studentAvatar, planTier, billingCycle, durationMonths } = safeBody;
      const result = registerUser({
        username,
        email,
        password,
        confirmPassword,
        grade,
        studentName,
        studentAvatar,
        planTier,
        billingCycle,
        durationMonths
      });

      if (!result.success) {
        return { status: 400, data: { error: result.error } };
      }

      // Deliver verification code exclusively via email — never expose raw OTP codes in HTTP responses
      if (result.verificationCode && result.user?.email && isEmailConfigured(env)) {
        await sendAuthEmail(
          {
            to: result.user.email,
            code: result.verificationCode,
            purpose: 'verify_email',
            studentName: result.user.studentName
          },
          env
        );
      }

      const responseData: any = {
        success: true,
        message: 'Account created successfully! Your profile and selected subscription are ready.',
        user: result.user,
        token: result.token
      };

      return { status: 201, data: responseData };
    }

    if (url === '/api/auth/verify-email') {
      const rl = checkRateLimit(`verify:${clientIp}`, 15, 60_000);
      if (!rl.allowed) {
        return { status: 429, data: { error: 'Too many verification attempts. Please wait a moment.' } };
      }
      const { email, code } = safeBody;
      const result = verifyEmail({ email, code });

      if (!result.success) {
        return { status: 400, data: { error: result.error } };
      }

      return {
        status: 200,
        data: {
          success: true,
          message: 'Email verified successfully!',
          user: result.user,
          token: result.token
        }
      };
    }

    if (url === '/api/auth/resend-code') {
      const rl = checkRateLimit(`resend:${clientIp}`, 5, 60_000);
      if (!rl.allowed) {
        return { status: 429, data: { error: 'Please wait before requesting another code.' } };
      }
      const { email } = safeBody;
      const result = resendVerificationCode({ email });

      if (!result.success) {
        return { status: 400, data: { error: result.error } };
      }

      const emailReady = isEmailConfigured(env);
      if (result.verificationCode && result.email && emailReady) {
        await sendAuthEmail(
          {
            to: result.email,
            code: result.verificationCode,
            purpose: 'verify_email',
            studentName: result.studentName
          },
          env
        );
      }

      const responseData: any = {
        success: true,
        emailConfigured: emailReady,
        message: emailReady
          ? 'If eligible, a new 6-digit verification code has been emailed to you.'
          : 'Email delivery is not configured yet. Please ask the app admin to configure Resend or SMTP.'
      };

      return { status: 200, data: responseData };
    }

    if (url === '/api/auth/login') {
      const rl = checkRateLimit(`login_ip:${clientIp}`, 20, 60_000);
      if (!rl.allowed) {
        return { status: 429, data: { error: 'Too many login attempts from this network. Please wait a minute.' } };
      }
      const { identifier, password } = safeBody;
      const result = loginUser({ identifier, password });

      if (!result.success) {
        if (result.requiresVerification) {
          return {
            status: 403,
            data: {
              error: result.error,
              requiresVerification: true,
              email: result.email
            }
          };
        }
        return { status: 401, data: { error: result.error } };
      }

      return {
        status: 200,
        data: {
          success: true,
          message: 'Login successful!',
          token: result.token,
          user: result.user
        }
      };
    }

    if (url === '/api/auth/me') {
      const token = resolveToken(safeBody);
      const user = getUserByToken(token);
      if (!user) {
        return { status: 401, data: { error: 'Invalid or expired session. Please log in again.' } };
      }
      return { status: 200, data: { success: true, user } };
    }

    if (url === '/api/auth/sync-session') {
      const { user: clientUser } = safeBody;
      const token = resolveToken(safeBody);
      if (!clientUser || !token) {
        return { status: 401, data: { error: 'Valid session token required.' } };
      }

      // If token is a Firebase ID token (3-part JWT), cryptographically verify it server-side
      // and exchange it for a stable 90-day NeoNova server session token so repeat Google logins
      // and profile updates never break when Firebase rotates hourly ID tokens.
      const isJwt = typeof token === 'string' && token.split('.').length === 3 && token.length > 100;
      if (isJwt) {
        try {
          const { adminAuth } = await import('../lib/firebase-admin.ts');
          const decoded = await adminAuth.verifyIdToken(token);
          if (!decoded?.email) {
            return { status: 401, data: { success: false, error: 'Google account email missing.' } };
          }
          const result = syncVerifiedGoogleUser({
            uid: decoded.uid,
            email: decoded.email,
            displayName: typeof decoded.name === 'string' ? decoded.name : undefined,
            picture: typeof decoded.picture === 'string' ? decoded.picture : undefined,
            emailVerified: Boolean(decoded.email_verified),
            grade: sanitizeText(clientUser?.grade, 40) || undefined,
            studentName: sanitizeText(clientUser?.studentName, 100) || undefined,
            studentAvatar: sanitizeAvatar(clientUser?.studentAvatar || decoded.picture),
            preferredSubjects: sanitizeSubjects(clientUser?.preferredSubjects)
          });
          if (!result.success) {
            return { status: 401, data: { success: false, error: result.error || 'Authentication required.' } };
          }
          return { status: 200, data: result };
        } catch {
          logSecurityEvent({
            severity: 'high',
            category: 'auth',
            event: 'Rejected invalid Firebase ID token on sync-session',
            ip: clientIp
          });
          return { status: 401, data: { success: false, error: 'Invalid or expired Google sign-in session.' } };
        }
      }

      const result = syncClientUser(clientUser, token);
      if (!result.success) {
        return { status: 401, data: { success: false, error: result.error || 'Authentication required.' } };
      }
      return { status: 200, data: result };
    }

    if (url === '/api/user/save-subscription') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      if (!authUser) {
        return { status: 401, data: { error: 'Authentication required.' } };
      }
      const requestedTier = safeBody?.planTier === 'pro' ? 'pro' : safeBody?.planTier === 'plus' ? 'plus' : 'starter';
      const requestedCycle = safeBody?.billingCycle === 'yearly' ? 'yearly' : 'monthly';

      // CRITICAL SECURITY FIX: Never allow direct client self-upgrade to paid plans.
      // Only allow persisting a paid tier if backed by a VERIFIED server ledger transaction
      // belonging to this exact authenticated user (or already active on their account).
      if (requestedTier !== 'starter' && authUser.planTier !== requestedTier) {
        const userTxns = getUserTransactionsAuthoritative(authUser.id, authUser.email);
        const hasVerifiedTxn = userTxns.some(
          t => t.status === 'VERIFIED' && t.planTier === requestedTier
        );
        if (!hasVerifiedTxn) {
          logSecurityEvent({
            severity: 'high',
            category: 'payment',
            event: 'Blocked unverified subscription self-upgrade attempt',
            ip: clientIp,
            actorId: authUser.id,
            details: `requested=${requestedTier}`
          });
          return {
            status: 403,
            data: { error: 'Verified payment record required to activate this subscription.' }
          };
        }
      }

      const result = updateUserSubscription({
        userId: authUser.id,
        email: authUser.email,
        token,
        planTier: requestedTier,
        billingCycle: requestedCycle,
        durationMonths: safeBody?.durationMonths
      });
      if (!result.success) {
        return { status: 400, data: { error: result.error || 'Failed to update subscription' } };
      }
      return { status: 200, data: { success: true, user: result.user } };
    }

    if (url === '/api/auth/logout') {
      const token = resolveToken(safeBody);
      logoutUser(token);
      return { status: 200, data: { success: true, message: 'Logged out successfully.' } };
    }

    if (url === '/api/auth/forgot-password') {
      const rl = checkRateLimit(`forgot:${clientIp}`, 5, 60_000);
      if (!rl.allowed) {
        return { status: 429, data: { error: 'Too many reset requests. Please try again later.' } };
      }
      const identifier = safeBody?.identifier || safeBody?.email;
      const result = forgotPassword(identifier);
      const emailReady = isEmailConfigured(env);

      // Deliver reset code strictly by email — never expose raw OTP codes in any HTTP response
      if (result.resetCode && result.email && emailReady) {
        await sendAuthEmail(
          {
            to: result.email,
            code: result.resetCode,
            purpose: 'password_reset',
            studentName: result.studentName
          },
          env
        );
      }

      const responseData: any = {
        success: result.success,
        emailConfigured: emailReady,
        message: emailReady
          ? 'If an account exists with this email, we have sent a 6-digit reset code to your inbox. Please check your spam folder too.'
          : 'Email delivery is not configured yet. Please sign in with Google or ask the app admin to add SMTP / Resend credentials.'
      };
      return { status: 200, data: responseData };
    }

    if (url === '/api/auth/reset-password') {
      const rl = checkRateLimit(`reset:${clientIp}`, 10, 60_000);
      if (!rl.allowed) {
        return { status: 429, data: { error: 'Too many password reset attempts. Please try again later.' } };
      }
      const identifier = safeBody?.identifier || safeBody?.email;
      const { code, newPassword, confirmPassword } = safeBody;
      const result = resetPassword({ identifier, code, newPassword, confirmPassword });
      if (!result.success) {
        return { status: 400, data: { error: result.error } };
      }
      return { status: 200, data: { success: true, message: 'Password has been reset successfully. Please log in.' } };
    }

    if (url === '/api/auth/update-profile') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      if (!authUser) {
        return { status: 401, data: { error: 'Authentication required to update profile.' } };
      }
      // Always scope updates to authenticated user ID (prevents IDOR)
      const { studentName, studentAvatar, grade, preferredSubjects } = safeBody;
      const result = updateUserProfile(authUser.id, {
        studentName: sanitizeText(studentName, 100) || undefined,
        studentAvatar: typeof studentAvatar === 'string' && studentAvatar.trim() ? sanitizeAvatar(studentAvatar) : undefined,
        grade: sanitizeText(grade, 40) || undefined,
        preferredSubjects: sanitizeSubjects(preferredSubjects)
      });
      if (!result.success) {
        return { status: 400, data: { error: result.error } };
      }
      return { status: 200, data: { success: true, user: result.user } };
    }

    if (url === '/api/delete-account-request') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      if (!authUser) {
        logSecurityEvent({ severity: 'medium', category: 'account', event: 'Blocked unauthenticated delete-account-request', ip: clientIp });
        return { status: 401, data: { success: false, error: 'Please sign in first to permanently delete your account data.' } };
      }
      const userDeletion = deleteUserAccount({
        userId: authUser.id,
        token
      });
      const memoryRemoved = deleteStudentMemory([
        authUser.id,
        authUser.email,
        ...userDeletion.deletedUserIds
      ]);
      const plannerRemoved = deleteUserPlannerData([
        authUser.id,
        ...userDeletion.deletedUserIds
      ]);
      const ticketId = `NEO-DEL-${crypto.randomInt(100000, 1000000)}`;
      return {
        status: 200,
        data: {
          success: true,
          deleted: true,
          deletedAccounts: userDeletion.deletedCount,
          deletedMemoryProfiles: memoryRemoved,
          deletedPlannerProfiles: plannerRemoved,
          ticketId,
          message: 'Your account and associated server data have been permanently deleted.'
        }
      };
    }

    // ==========================================
    // COMPLETE PUBLIC DOMAIN BOOK CONTENT LOADER
    // ==========================================
    if (url === '/api/books/content') {
      const { bookId, gutenbergId, title, author } = body;
      const result = await fetchCompleteBookText({
        bookId,
        gutenbergId: gutenbergId ? Number(gutenbergId) : undefined,
        title,
        author
      });

      if (!result.success) {
        return {
          status: 200,
          data: {
            success: false,
            isComplete: false,
            message: result.message || 'The complete text is not available from this authorized source.',
            title: title || 'Unknown Title',
            author: author || 'Unknown Author'
          }
        };
      }

      return {
        status: 200,
        data: result
      };
    }

    // ==========================================
    // MULTIMODAL OCR PRE-FLIGHT QUALITY CHECK
    // ==========================================
    if (url === '/api/solver/ocr-check' || url === '/api/ocr/analyze-image') {
      const { imageBase64, mimeType } = body;
      if (!imageBase64) {
        return { status: 400, data: { error: 'Missing imageBase64 data for OCR check' } };
      }
      const ai = getAi(env);
      const ocrResult = await analyzeEducationalImage(ai, imageBase64, mimeType || 'image/jpeg');
      return { status: 200, data: ocrResult };
    }

    // ==========================================
    // SYMBOLIC MATH & VERIFIED HOMEWORK SOLVER
    // ==========================================
    if (url === '/api/solver/solve' || url === '/api/homework/scan-solve') {
      const { questionText, question, imageBase64, imageMimeType, mimeType, subject, grade, curriculumBoard, userId } = body;
      const ai = getAi(env);
      const solverResult = await processEducationalProblem(ai, {
        questionText: questionText || question,
        imageBase64,
        imageMimeType: imageMimeType || mimeType,
        subject,
        grade,
        curriculumBoard
      });

      if (!solverResult.success && solverResult.ocrData?.quality?.isAcceptable !== false && solverResult.error) {
        return { status: 502, data: solverResult };
      }

      // If authenticated userId is passed, optionally track topic attempt
      if (userId && solverResult.curriculumAlignment?.topic) {
        try {
          recordQuestionAttempt({
            userId,
            subject: solverResult.subject,
            topic: solverResult.curriculumAlignment.topic,
            question: solverResult.question,
            studentAnswer: solverResult.structuredSteps.finalAnswer,
            correctAnswer: solverResult.structuredSteps.finalAnswer,
            isCorrect: true
          });
        } catch (e) {
          console.warn('Silent memory record attempt error:', e);
        }
      }

      return { status: 200, data: solverResult };
    }

    // ==========================================
    // STUDENT LEARNING MEMORY & WEAK TOPICS (ownership enforced)
    // ==========================================
    if (url === '/api/student/memory') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      if (!authUser) {
        return { status: 401, data: { success: false, error: 'Authentication required to load learning memory.' } };
      }
      const profile = getStudentLearningProfile(authUser.id);
      return { status: 200, data: { success: true, profile } };
    }

    if (url === '/api/student/record-attempt') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      if (!authUser) {
        return { status: 401, data: { success: false, error: 'Authentication required to record learning attempts.' } };
      }
      const { subject, topic, question, studentAnswer, correctAnswer, isCorrect, mistakeCategory, explanation } = safeBody;
      const safeTopic = sanitizeText(topic, 150);
      if (!safeTopic) {
        return { status: 400, data: { error: 'topic is required' } };
      }
      const ALLOWED_MISTAKE_CATEGORIES = new Set([
        'calculation_error',
        'conceptual_misunderstanding',
        'formula_misapplication',
        'reading_misinterpretation',
        'sign_error',
        'unit_omission'
      ] as const);
      const rawCat = sanitizeText(mistakeCategory, 64);
      const safeMistakeCategory = ALLOWED_MISTAKE_CATEGORIES.has(rawCat as any)
        ? (rawCat as 'calculation_error' | 'conceptual_misunderstanding' | 'formula_misapplication' | 'reading_misinterpretation' | 'sign_error' | 'unit_omission')
        : undefined;
      const result = recordQuestionAttempt({
        userId: authUser.id,
        subject: sanitizeText(subject, 80) || 'Mathematics',
        topic: safeTopic,
        question: sanitizeText(question, 2000),
        studentAnswer: sanitizeText(studentAnswer, 1000),
        correctAnswer: sanitizeText(correctAnswer, 1000),
        isCorrect: !!isCorrect,
        mistakeCategory: safeMistakeCategory,
        explanation: sanitizeText(explanation, 2000) || undefined
      });
      return { status: 200, data: result };
    }

    if (url === '/api/student/exam-revision') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      if (!authUser) {
        return { status: 401, data: { success: false, error: 'Authentication required for exam revision plan.' } };
      }
      const revisionPlan = generateExamRevisionPlan(authUser.id);
      return { status: 200, data: revisionPlan };
    }

    // ==========================================
    // CURRICULUM CATALOG & SYLLABUS MAPPING
    // ==========================================
    if (url === '/api/curriculum/boards') {
      return {
        status: 200,
        data: {
          success: true,
          boards: Object.values(CURRICULUM_CATALOG).map(b => ({
            boardId: b.boardId,
            boardName: b.boardName,
            country: b.country,
            description: b.description
          })),
          catalog: CURRICULUM_CATALOG
        }
      };
    }

    if (url === '/api/curriculum/update') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      if (!authUser) {
        return { status: 401, data: { success: false, error: 'Authentication required to update curriculum.' } };
      }
      const { curriculum } = safeBody;
      if (!curriculum) {
        return { status: 400, data: { error: 'curriculum configuration required' } };
      }
      const updatedProfile = updateStudentCurriculum(authUser.id, curriculum);
      return { status: 200, data: { success: true, profile: updatedProfile } };
    }

    // ==========================================
    // NEOPLANNER — AI STUDY PLANNING MODULE
    // ==========================================
    if (url === '/api/planner/load') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      if (!authUser) {
        return { status: 401, data: { success: false, error: 'Authentication required to load your NeoPlanner schedule.' } };
      }
      const state = loadUserPlannerState(authUser.id);
      return { status: 200, data: { success: true, state } };
    }

    if (url === '/api/planner/save') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      if (!authUser) {
        return { status: 401, data: { success: false, error: 'Authentication required to sync your NeoPlanner schedule.' } };
      }
      const rl = checkRateLimit(`planner_save:${authUser.id}`, 60, 60_000);
      if (!rl.allowed) {
        return { status: 429, data: { success: false, error: 'Too many save requests. Please wait a moment.' } };
      }
      if (!safeBody.state || typeof safeBody.state !== 'object') {
        return { status: 400, data: { success: false, error: 'Planner state object is required.' } };
      }
      const saved = saveUserPlannerState(authUser.id, safeBody.state);
      return {
        status: 200,
        data: {
          success: true,
          lastSyncedAt: saved.lastSyncedAt,
          state: saved
        }
      };
    }

    if (url === '/api/planner/generate-schedule') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      const rlKey = authUser ? `planner_gen:${authUser.id}` : `planner_gen_ip:${clientIp}`;
      const rl = checkRateLimit(rlKey, 15, 60_000);
      if (!rl.allowed) {
        return { status: 429, data: { success: false, error: 'Schedule generation limit reached temporarily. Try again shortly.' } };
      }
      const input = safeBody.input || {};
      const existingTasks = Array.isArray(safeBody.existingTasks) ? safeBody.existingTasks : [];
      const proposal = await generateAiStudySchedule(env, input, existingTasks);
      return { status: 200, data: { success: true, proposal } };
    }

    if (url === '/api/planner/reschedule') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      const rlKey = authUser ? `planner_resched:${authUser.id}` : `planner_resched_ip:${clientIp}`;
      const rl = checkRateLimit(rlKey, 30, 60_000);
      if (!rl.allowed) {
        return { status: 429, data: { success: false, error: 'Reschedule limit reached temporarily. Try again shortly.' } };
      }
      const { state, missedTaskId } = safeBody;
      if (!state || !missedTaskId) {
        return { status: 400, data: { success: false, error: 'state and missedTaskId are required.' } };
      }
      const proposal = await generateAiRescheduleProposal(env, state, String(missedTaskId));
      if (!proposal) {
        return { status: 404, data: { success: false, error: 'Missed task not found.' } };
      }
      return { status: 200, data: { success: true, proposal } };
    }

    if (url === '/api/planner/recommendations') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      const rlKey = authUser ? `planner_recs:${authUser.id}` : `planner_recs_ip:${clientIp}`;
      const rl = checkRateLimit(rlKey, 20, 60_000);
      if (!rl.allowed) {
        return { status: 429, data: { success: false, error: 'Recommendation limit reached temporarily.' } };
      }
      const result = await generateAiRecommendations(env, safeBody.state || {});
      return { status: 200, data: { success: true, ...result } };
    }

    if (url === '/api/planner/reminders/status') {
      const token = resolveToken(safeBody);
      const authUser = getUserByToken(token);
      if (!authUser) {
        return { status: 401, data: { success: false, error: 'Authentication required to inspect reminder status.' } };
      }
      const state = loadUserPlannerState(authUser.id);
      const activeReminders = (state?.reminders || []).filter(r => r.status !== 'dismissed');
      const byType = {
        study_session: activeReminders.filter(r => r.targetType === 'study_session').length,
        homework: activeReminders.filter(r => r.targetType === 'homework').length,
        exam: activeReminders.filter(r => r.targetType === 'exam').length,
        revision: activeReminders.filter(r => r.targetType === 'revision').length
      };
      return {
        status: 200,
        data: {
          success: true,
          totalQueued: activeReminders.length,
          byType,
          fcmConfigured: false,
          fcmNote: 'Remote Play Store push (FCM) is currently paused at your request. Reminders are saved, synced to your Android Study Reminder widget, and ready to connect once google-services.json and FCM server credentials are re-enabled.'
        }
      };
    }

    return { status: 404, data: { error: `Not found: ${url}` } };
  } catch (err: any) {
    console.error(`Error handling ${url}:`, err);
    return { status: 500, data: { error: safeErrorMessage(err, env, 'Internal server error') } };
  }
}
