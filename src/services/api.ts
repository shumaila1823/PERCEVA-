import {
  CurrencyCode,
  CurrencyResult,
  LanguageCode,
  NearbyPlace,
  ObjectIdentifyResult,
  ReadingExtractResult,
  ReadingTransformResult,
  SceneAnalysisResult,
  SceneAskResult,
} from '../types/perceva';

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });
  } catch {
    throw new Error('Network connection failed. Please check your internet connection and try again.');
  }

  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new Error('Received an unexpected response from the server. Please try again.');
  }

  if (!response.ok || !body?.success || body.data === undefined) {
    throw new Error(body?.error || 'The request could not be completed. Please try again.');
  }
  return body.data;
}

export const api = {
  health: () => requestJson<{ status: string; geminiConfigured: boolean }>('/api/health'),

  analyzeScene: (payload: {
    imageBase64: string;
    mimeType: string;
    mode: 'full' | 'main' | 'find' | 'live';
    target?: string;
    language: LanguageCode;
  }) =>
    requestJson<SceneAnalysisResult>('/api/vision/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  askScene: (payload: {
    imageBase64: string;
    mimeType: string;
    question: string;
    previousDescription?: string;
    language: LanguageCode;
  }) =>
    requestJson<SceneAskResult>('/api/vision/ask', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  extractReading: (payload: {
    imageBase64: string;
    mimeType: string;
    language: LanguageCode;
    translateTo?: 'none' | 'en' | 'ur';
  }) =>
    requestJson<ReadingExtractResult>('/api/reading/extract', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  transformReading: (payload: {
    text: string;
    action: 'summarize' | 'translate';
    targetLanguage: LanguageCode;
  }) =>
    requestJson<ReadingTransformResult>('/api/reading/summarize', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  identifyObject: (payload: {
    imageBase64: string;
    mimeType: string;
    language: LanguageCode;
    question?: string;
  }) =>
    requestJson<ObjectIdentifyResult>('/api/identify/object', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  recognizeCurrency: (payload: {
    imageBase64: string;
    mimeType: string;
    preferredCurrency: CurrencyCode;
    language: LanguageCode;
  }) =>
    requestJson<CurrencyResult>('/api/identify/currency', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  chatAssistant: (payload: {
    messages: Array<{ role: 'user' | 'assistant'; text: string }>;
    language: LanguageCode;
    memoryContext?: Array<{ label: string; description: string; locationNote: string }>;
    imageBase64?: string;
    mimeType?: string;
  }) =>
    requestJson<{ reply: string }>('/api/assistant/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  nearbyPlaces: (lat: number, lon: number) =>
    requestJson<{ source: string; places: NearbyPlace[] }>(
      `/api/navigate/nearby?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
    ),
};
