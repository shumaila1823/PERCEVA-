import { GoogleGenAI } from '@google/genai';

export const GEMINI_MODEL = 'gemini-helium';

let cachedClient: GoogleGenAI | null = null;

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 10 && key !== 'MY_GEMINI_API_KEY');
}

export function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    throw new GeminiServiceError(
      'AI analysis is temporarily unavailable because the Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
      503,
      'API_KEY_MISSING'
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export class GeminiServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 502, code = 'GEMINI_ERROR') {
    super(message);
    this.name = 'GeminiServiceError';
    this.status = status;
    this.code = code;
  }
}

export function parseJsonSafe<T>(raw: string | undefined, fallbackDescription: string): T {
  if (!raw || !raw.trim()) {
    throw new GeminiServiceError('The model returned an empty response. Please try again.', 502, 'EMPTY_RESPONSE');
  }
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new GeminiServiceError(
      `${fallbackDescription} Please try capturing a clearer image or retrying.`,
      502,
      'INVALID_JSON_RESPONSE'
    );
  }
}

export function normalizeGeminiError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|403|PERMISSION_DENIED/i.test(msg)) {
    return new GeminiServiceError(
      'The configured Gemini API key could not be authorized. Please check your key in Settings > Secrets.',
      403,
      'API_KEY_INVALID'
    );
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
    return new GeminiServiceError(
      'The AI service has reached its rate limit or quota. Please wait a moment and try again.',
      429,
      'RATE_LIMITED'
    );
  }
  return new GeminiServiceError(
    'Unable to complete AI analysis right now. Check your connection and try again.',
    502,
    'UPSTREAM_ERROR'
  );
}

const BASE_SAFETY_RULES = `
You are PERCEVA, an assistive vision and reading companion for blind and visually impaired people.
Strict safety and truthfulness rules:
- Describe ONLY information directly supported by the provided image or user input. Never invent details, distances, hidden hazards, or text.
- Clearly distinguish visible facts from uncertainty or inference. State uncertainty plainly whenever lighting, blur, angle, or partial visibility limits confidence.
- NEVER claim that a path or environment is safe based on a single image, and NEVER claim to detect every obstacle.
- NEVER identify unknown people by name or guess personal identity.
- Do not tell users to cross streets, enter traffic, or replace a white cane, guide dog, or human assistance.
- Keep spoken descriptions calm, natural, concise, and clear for screen readers and speech synthesis.
`;

export function languageInstruction(lang: 'en' | 'ur'): string {
  return lang === 'ur'
    ? 'Respond in clear, natural Urdu (اردو) script. Keep proper nouns, numbers, and symbols accurate and unmodified.'
    : 'Respond in clear, natural English.';
}

export async function analyzeScene(params: {
  imageBase64: string;
  mimeType: string;
  mode: 'full' | 'main' | 'find' | 'live';
  target?: string;
  language: 'en' | 'ur';
}) {
  const ai = getGeminiClient();
  const modePrompt =
    params.mode === 'main'
      ? 'Focus primarily on the single most prominent visible object or area in front of the camera, plus its position and visible color/material.'
      : params.mode === 'find'
      ? `Search the image carefully for: "${params.target || 'the requested object'}". State clearly whether it appears visible, where it sits relative to the frame (left, center, right, near, further back), or clearly say it does not appear visible.`
      : params.mode === 'live'
      ? 'Provide a brief, immediate snapshot update of the most relevant visible objects, people, doors, or changes in front of the camera in 1-2 short sentences suitable for quick speech output.'
      : 'Provide a clear, grounded scene description including the environment type, main visible objects and relative positions, visible colors, furniture, doors/entrances, signs/labels, and any visible obstacles or edges to be mindful of.';

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    system_instruction: `${BASE_SAFETY_RULES}\n${languageInstruction(params.language)}`,
    generation_config: { thinking_level: 'minimal' },
    store: false,
    input: [
      {
        type: 'image',
        mime_type: params.mimeType,
        data: params.imageBase64,
      },
      {
        type: 'text',
        text: modePrompt,
      },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          description: { type: 'string', description: 'Concise natural spoken description of what is visible.' },
          environment: { type: 'string', description: 'Likely environment type (e.g., indoor room, desk workspace, outdoor walkway) with uncertainty noted if unclear.' },
          objects: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                position: { type: 'string', description: 'Position relative to the camera frame (e.g., center, slightly left, front edge).' },
                colorOrDetail: { type: 'string' },
              },
              required: ['name', 'position', 'colorOrDetail'],
            },
          },
          colors: { type: 'array', items: { type: 'string' } },
          doorsOrSigns: { type: 'array', items: { type: 'string' } },
          visibleObstacles: { type: 'array', items: { type: 'string' } },
          warnings: { type: 'array', items: { type: 'string' }, description: 'Cautions grounded strictly in what is visible (e.g., glass near edge).' },
          uncertainty: { type: 'array', items: { type: 'string' }, description: 'Specific visual uncertainties, lighting limits, or things outside frame.' },
        },
        required: ['description', 'environment', 'objects', 'colors', 'doorsOrSigns', 'visibleObstacles', 'warnings', 'uncertainty'],
      },
    },
  });

  return parseJsonSafe<{
    description: string;
    environment: string;
    objects: Array<{ name: string; position: string; colorOrDetail: string }>;
    colors: string[];
    doorsOrSigns: string[];
    visibleObstacles: string[];
    warnings: string[];
    uncertainty: string[];
  }>(interaction.output_text, 'Could not parse scene description.');
}

export async function askAboutScene(params: {
  imageBase64: string;
  mimeType: string;
  question: string;
  previousDescription?: string;
  language: 'en' | 'ur';
}) {
  const ai = getGeminiClient();
  const contextLine = params.previousDescription
    ? `Previous summary of this same image: ${params.previousDescription}\n\n`
    : '';

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    system_instruction: `${BASE_SAFETY_RULES}\n${languageInstruction(params.language)}`,
    generation_config: { thinking_level: 'minimal' },
    store: false,
    input: [
      {
        type: 'image',
        mime_type: params.mimeType,
        data: params.imageBase64,
      },
      {
        type: 'text',
        text: `${contextLine}User question about this image: ${params.question}`,
      },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          answer: { type: 'string' },
          warnings: { type: 'array', items: { type: 'string' } },
          uncertainty: { type: 'array', items: { type: 'string' } },
        },
        required: ['answer', 'warnings', 'uncertainty'],
      },
    },
  });

  return parseJsonSafe<{ answer: string; warnings: string[]; uncertainty: string[] }>(
    interaction.output_text,
    'Could not parse follow-up answer.'
  );
}

export async function extractDocumentText(params: {
  imageBase64: string;
  mimeType: string;
  language: 'en' | 'ur';
  translateTo?: 'none' | 'en' | 'ur';
}) {
  const ai = getGeminiClient();
  const translateRule =
    params.translateTo && params.translateTo !== 'none'
      ? `Also provide a faithful translation into ${params.translateTo === 'ur' ? 'Urdu (اردو)' : 'English'} without altering numbers, dates, prices, names, or medication instructions.`
      : 'Leave translatedText as an empty string since no translation was requested.';

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    system_instruction: `${BASE_SAFETY_RULES}
Additional OCR accuracy rules:
- Preserve exact reading order, headings, paragraphs, numbers, names, dates, and punctuation.
- NEVER silently alter or guess unclear numbers, dates, names, or medication dosages; mark unclear words as [unclear] and list them in uncertainty.
- ${languageInstruction(params.language)}`,
    generation_config: { thinking_level: 'minimal' },
    store: false,
    input: [
      {
        type: 'image',
        mime_type: params.mimeType,
        data: params.imageBase64,
      },
      {
        type: 'text',
        text: `Extract all visible printed or handwritten text from this image in reading order. Identify document type (e.g., schedule, menu, letter, label, sign, book page), headings, paragraphs, a concise summary, and any OCR uncertainties. ${translateRule}`,
      },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          documentType: { type: 'string' },
          fullText: { type: 'string' },
          paragraphs: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                heading: { type: 'string' },
                text: { type: 'string' },
              },
              required: ['heading', 'text'],
            },
          },
          summary: { type: 'string' },
          translatedText: { type: 'string' },
          uncertainty: { type: 'array', items: { type: 'string' } },
          warnings: { type: 'array', items: { type: 'string' } },
        },
        required: ['documentType', 'fullText', 'paragraphs', 'summary', 'translatedText', 'uncertainty', 'warnings'],
      },
    },
  });

  return parseJsonSafe<{
    documentType: string;
    fullText: string;
    paragraphs: Array<{ heading: string; text: string }>;
    summary: string;
    translatedText: string;
    uncertainty: string[];
    warnings: string[];
  }>(interaction.output_text, 'Could not parse extracted text.');
}

export async function summarizeOrTranslateText(params: {
  text: string;
  action: 'summarize' | 'translate';
  targetLanguage: 'en' | 'ur';
}) {
  const ai = getGeminiClient();
  const prompt =
    params.action === 'translate'
      ? `Translate the following extracted text accurately into ${params.targetLanguage === 'ur' ? 'Urdu (اردو)' : 'English'}. Never alter numbers, dates, names, amounts, or medication instructions.`
      : `Provide a brief, clear spoken summary of the following text in ${params.targetLanguage === 'ur' ? 'Urdu (اردو)' : 'English'}. Preserve key dates, times, numbers, names, and any important instructions exactly.`;

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    system_instruction: `${BASE_SAFETY_RULES}\n${languageInstruction(params.targetLanguage)}`,
    generation_config: { thinking_level: 'minimal' },
    store: false,
    input: `${prompt}\n\nTEXT:\n${params.text}`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          result: { type: 'string' },
          keyFacts: { type: 'array', items: { type: 'string' } },
          uncertainty: { type: 'array', items: { type: 'string' } },
        },
        required: ['result', 'keyFacts', 'uncertainty'],
      },
    },
  });

  return parseJsonSafe<{ result: string; keyFacts: string[]; uncertainty: string[] }>(
    interaction.output_text,
    'Could not parse text processing result.'
  );
}

export async function identifyObject(params: {
  imageBase64: string;
  mimeType: string;
  language: 'en' | 'ur';
  question?: string;
}) {
  const ai = getGeminiClient();
  const query = params.question
    ? `Identify the main visible object or product, and answer this user question: ${params.question}`
    : 'Identify the main visible object or product in this image. Describe visible characteristics, possible uses, distinguishing details, confidence level (high, medium, low), uncertainty, and any practical cautions visible (e.g., fragile glass, hot liquid possibility, expiration/label unclear).';

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    system_instruction: `${BASE_SAFETY_RULES}
Never claim certainty when multiple objects look similar or markings are not clearly legible.
${languageInstruction(params.language)}`,
    generation_config: { thinking_level: 'minimal' },
    store: false,
    input: [
      { type: 'image', mime_type: params.mimeType, data: params.imageBase64 },
      { type: 'text', text: query },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          objectName: { type: 'string' },
          description: { type: 'string' },
          characteristics: { type: 'array', items: { type: 'string' } },
          possibleUses: { type: 'array', items: { type: 'string' } },
          distinguishingDetails: { type: 'array', items: { type: 'string' } },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          uncertainty: { type: 'array', items: { type: 'string' } },
          cautions: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'objectName',
          'description',
          'characteristics',
          'possibleUses',
          'distinguishingDetails',
          'confidence',
          'uncertainty',
          'cautions',
        ],
      },
    },
  });

  return parseJsonSafe<{
    objectName: string;
    description: string;
    characteristics: string[];
    possibleUses: string[];
    distinguishingDetails: string[];
    confidence: 'high' | 'medium' | 'low';
    uncertainty: string[];
    cautions: string[];
  }>(interaction.output_text, 'Could not parse object identification.');
}

export async function recognizeCurrency(params: {
  imageBase64: string;
  mimeType: string;
  preferredCurrency: string;
  language: 'en' | 'ur';
}) {
  const ai = getGeminiClient();
  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    system_instruction: `${BASE_SAFETY_RULES}
Strict banknote recognition rules:
- Prioritize checking for ${params.preferredCurrency} (for example, Pakistani Rupee PKR banknotes: Rs. 10, 20, 50, 75, 100, 500, 1000, 5000), while recognizing other currencies if visibly shown.
- NEVER claim or verify banknote authenticity or detect counterfeits.
- NEVER guarantee a denomination from a blurry, dark, folded, or partially visible note. Set needsRecapture to true when unclear.
- If multiple notes appear, DO NOT sum them into an assumed total. Warn the user to inspect each note individually.
${languageInstruction(params.language)}`,
    generation_config: { thinking_level: 'minimal' },
    store: false,
    input: [
      { type: 'image', mime_type: params.mimeType, data: params.imageBase64 },
      {
        type: 'text',
        text: `Examine this image for banknotes or coins. Preferred currency context: ${params.preferredCurrency}. Return likely currency name/code, possible denomination, currency symbol, visible identifying features (color, numerals, motifs), confidence level, uncertainty notes, whether recapture is recommended, and a multi-note caution if more than one note appears.`,
      },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          likelyCurrency: { type: 'string' },
          possibleDenomination: { type: 'string' },
          symbol: { type: 'string' },
          spokenSummary: { type: 'string' },
          visibleCharacteristics: { type: 'array', items: { type: 'string' } },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          needsRecapture: { type: 'boolean' },
          multipleNotesDetected: { type: 'boolean' },
          uncertainty: { type: 'array', items: { type: 'string' } },
          authenticityNotice: { type: 'string' },
        },
        required: [
          'likelyCurrency',
          'possibleDenomination',
          'symbol',
          'spokenSummary',
          'visibleCharacteristics',
          'confidence',
          'needsRecapture',
          'multipleNotesDetected',
          'uncertainty',
          'authenticityNotice',
        ],
      },
    },
  });

  return parseJsonSafe<{
    likelyCurrency: string;
    possibleDenomination: string;
    symbol: string;
    spokenSummary: string;
    visibleCharacteristics: string[];
    confidence: 'high' | 'medium' | 'low';
    needsRecapture: boolean;
    multipleNotesDetected: boolean;
    uncertainty: string[];
    authenticityNotice: string;
  }>(interaction.output_text, 'Could not parse currency recognition.');
}

export async function chatWithAssistant(params: {
  messages: Array<{ role: 'user' | 'assistant'; text: string }>;
  language: 'en' | 'ur';
  memoryContext?: Array<{ label: string; description: string; locationNote: string }>;
  imageBase64?: string;
  mimeType?: string;
}) {
  const ai = getGeminiClient();
  const memoryBlock =
    params.memoryContext && params.memoryContext.length > 0
      ? `\nUser-saved personal memory notes (explicitly shared for this conversation):\n${params.memoryContext
          .slice(0, 12)
          .map((m) => `- ${m.label}: ${m.description}${m.locationNote ? ` (Location: ${m.locationNote})` : ''}`)
          .join('\n')}`
      : '';

  const historyLines = params.messages
    .slice(-12)
    .map((m) => `${m.role === 'user' ? 'User' : 'PERCEVA'}: ${m.text}`)
    .join('\n');

  const inputBlocks: Array<{ type: 'text'; text: string } | { type: 'image'; mime_type: string; data: string }> = [];
  if (params.imageBase64 && params.mimeType) {
    inputBlocks.push({
      type: 'image',
      mime_type: params.mimeType,
      data: params.imageBase64,
    });
  }
  inputBlocks.push({
    type: 'text',
    text: `Conversation:\n${historyLines}\n\nRespond directly as PERCEVA to the latest user message. Be warm, concise, and immediately useful for voice playback.`,
  });

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    system_instruction: `${BASE_SAFETY_RULES}${memoryBlock}\n${languageInstruction(params.language)}`,
    generation_config: { thinking_level: 'minimal' },
    store: false,
    input: inputBlocks,
  });

  const reply = interaction.output_text?.trim();
  if (!reply) {
    throw new GeminiServiceError('The assistant returned an empty response. Please try again.', 502, 'EMPTY_RESPONSE');
  }
  return { reply };
}
