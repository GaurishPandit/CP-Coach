import { GoogleGenAI } from '@google/genai';

const MODEL_NAME = "gemini-flash-lite-latest";

const getAIInstance = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Gemini API key is missing. Please add 'GEMINI_API_KEY=your_key' to your " +
      "backend/.env file. Get a free key at https://aistudio.google.com"
    );
  }
  return new GoogleGenAI({ apiKey });
};

/** Exponential-backoff retry wrapper for 429 rate-limit errors */
const withRetry = async (fn, maxRetries = 3) => {
  let lastError;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const isQuota =
        err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED');
      if (isQuota && attempt < maxRetries) {
        const retryMatch = err.message?.match(/retry[^0-9]*([0-9]+)s/i);
        const delay = retryMatch
          ? (parseInt(retryMatch[1]) + 1) * 1000
          : Math.pow(2, attempt) * 2000;
        console.warn(
          `[Gemini] 429 Rate Limited. Retrying in ${delay / 1000}s (attempt ${attempt}/${maxRetries})...`
        );
        await new Promise((r) => setTimeout(r, delay));
      } else {
        break;
      }
    }
  }
  throw lastError;
};

/** Convert a raw Gemini API error into a user-friendly string */
const parseGeminiError = (err) => {
  if (err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED'))
    return 'The AI Coach has hit its rate limit. Please wait a minute and try again.';
  if (err.message?.includes('API_KEY_INVALID') || err.message?.includes('400 Bad Request'))
    return 'Invalid Gemini API key. Please check GEMINI_API_KEY in backend/.env.';
  return `Gemini error: ${err.message}`;
};

// ─── JSON schemas embedded in prompts ────────────────────────────────────────

const HINTS_SCHEMA = `{
  "keyObservation": "Core insight needed to unlock the problem.",
  "hint1": "Subtle directional nudge. No code.",
  "hint2": "Algorithmic approach or data structure hint. No code.",
  "hint3": "Implementation detail or corner-case hint. No code.",
  "commonMistakes": ["Mistake 1", "Mistake 2"],
  "prerequisites": ["Topic 1", "Topic 2"],
  "learningRoadmap": ["Step 1", "Step 2"]
}`;

const EDITORIAL_SCHEMA = `{
  "keyObservation": "The key mathematical or logical insight.",
  "simplifiedApproach": ["Step 1", "Step 2", "Step 3"],
  "complexityAnalysis": "Time: O(...), Space: O(...)",
  "testCasesToWatch": ["Corner case 1", "Corner case 2"]
}`;

const ROADMAP_SCHEMA = `{
  "summary": "Evaluation of weak patterns and algorithmic gaps.",
  "weakTopics": ["Topic 1", "Topic 2"],
  "recommendedRoadmap": ["Stage 1: ...", "Stage 2: ..."],
  "practiceTips": ["Tip 1", "Tip 2"]
}`;

// ─── Exported service functions ───────────────────────────────────────────────

/**
 * Generate sequential, spoiler-free hints using the actual problem statement.
 * @param {object} problemInfo - metadata + problemStatement string
 */
export const generateHints = async (problemInfo) => {
  const ai = getAIInstance();

  const stmtBlock = problemInfo.problemStatement
    ? `\n\nFULL PROBLEM STATEMENT:\n${problemInfo.problemStatement}`
    : `\n\n(Problem statement unavailable — use tags and rating as context only.)`;

  const prompt = `You are a competitive programming coach. Give sequential hints for the following problem.
Do NOT include code or reveal the full solution algorithm.

Problem: ${problemInfo.name} (CF ${problemInfo.contestId}${problemInfo.problemIndex})
Rating: ${problemInfo.rating || 'N/A'} | Tags: ${problemInfo.tags?.join(', ') || 'N/A'}
User attempts so far: ${problemInfo.attempts || 0}
User's own notes: ${problemInfo.notes || 'None'}
${stmtBlock}

Respond ONLY in this exact JSON format:
${HINTS_SCHEMA}`;

  return withRetry(async () => {
    try {
      const result = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });
      return JSON.parse(result.text);
    } catch (err) {
      console.error('[Gemini Hint Error]', err);
      throw new Error(parseGeminiError(err));
    }
  });
};

/**
 * Generate a conceptual editorial (no code) using the actual problem statement.
 * @param {object} problemInfo - metadata + problemStatement string
 */
export const generateEditorialSimplification = async (problemInfo) => {
  const ai = getAIInstance();

  const stmtBlock = problemInfo.problemStatement
    ? `\n\nFULL PROBLEM STATEMENT:\n${problemInfo.problemStatement}`
    : `\n\n(Problem statement unavailable — use tags and rating as context only.)`;

  const prompt = `You are a competitive programming coach. Explain the conceptual approach to solve this problem.
Do NOT write code. Focus on math, observations, and algorithm design.

Problem: ${problemInfo.name} (CF ${problemInfo.contestId}${problemInfo.problemIndex})
Rating: ${problemInfo.rating || 'N/A'} | Tags: ${problemInfo.tags?.join(', ') || 'N/A'}
${stmtBlock}

Respond ONLY in this exact JSON format:
${EDITORIAL_SCHEMA}`;

  return withRetry(async () => {
    try {
      const result = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });
      return JSON.parse(result.text);
    } catch (err) {
      console.error('[Gemini Editorial Error]', err);
      throw new Error(parseGeminiError(err));
    }
  });
};

/**
 * Generate a personalised weakness roadmap from topic stats + mistake logs.
 * (Does not need a problem statement — uses historical data.)
 */
export const generateWeaknessRoadmap = async (userHandle, weakTopics, mistakeSummary) => {
  const ai = getAIInstance();

  const topicsStr =
    weakTopics
      .map((t) => `${t.tag} (${t.failRatio}% fail, ${t.attempts} attempts)`)
      .join(', ') || 'None';
  const mistakesStr =
    mistakeSummary.map((m) => `${m.contestId}${m.problemIndex} (${m.category})`).join(', ') ||
    'None';

  const prompt = `You are a world-class competitive programming coach. Analyse weaknesses for @${userHandle}.

Weak topics (from submission history): ${topicsStr}
Recent mistake patterns (from journal): ${mistakesStr}

Respond ONLY in this exact JSON format:
${ROADMAP_SCHEMA}`;

  return withRetry(async () => {
    try {
      const result = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });
      return JSON.parse(result.text);
    } catch (err) {
      console.error('[Gemini Roadmap Error]', err);
      throw new Error(parseGeminiError(err));
    }
  });
};
