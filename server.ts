import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import {
  analyzeScene,
  askAboutScene,
  chatWithAssistant,
  extractDocumentText,
  GeminiServiceError,
  identifyObject,
  isGeminiConfigured,
  normalizeGeminiError,
  recognizeCurrency,
  summarizeOrTranslateText,
} from './server/gemini.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6MB decoded image

const imageSchema = z.object({
  imageBase64: z.string().min(64).max(MAX_BASE64_LENGTH),
  mimeType: z.string().refine((m) => ALLOWED_IMAGE_MIMES.has(m), {
    message: 'Unsupported image format. Please use JPEG, PNG, WebP, or HEIC.',
  }),
});

const visionAnalyzeSchema = imageSchema.extend({
  mode: z.enum(['full', 'main', 'find', 'live']).default('full'),
  target: z.string().max(120).optional(),
  language: z.enum(['en', 'ur']).default('en'),
});

const visionAskSchema = imageSchema.extend({
  question: z.string().min(1).max(400),
  previousDescription: z.string().max(1500).optional(),
  language: z.enum(['en', 'ur']).default('en'),
});

const readingExtractSchema = imageSchema.extend({
  language: z.enum(['en', 'ur']).default('en'),
  translateTo: z.enum(['none', 'en', 'ur']).default('none'),
});

const readingSummarizeSchema = z.object({
  text: z.string().min(1).max(12000),
  action: z.enum(['summarize', 'translate']).default('summarize'),
  targetLanguage: z.enum(['en', 'ur']).default('en'),
});

const identifyObjectSchema = imageSchema.extend({
  language: z.enum(['en', 'ur']).default('en'),
  question: z.string().max(300).optional(),
});

const currencySchema = imageSchema.extend({
  preferredCurrency: z.enum(['PKR', 'USD', 'EUR', 'GBP', 'AED', 'SAR', 'INR']).default('PKR'),
  language: z.enum(['en', 'ur']).default('en'),
});

const assistantChatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().min(1).max(2000),
      })
    )
    .min(1)
    .max(20),
  language: z.enum(['en', 'ur']).default('en'),
  memoryContext: z
    .array(
      z.object({
        label: z.string().max(120),
        description: z.string().max(1000),
        locationNote: z.string().max(240),
      })
    )
    .max(12)
    .optional(),
  imageBase64: z.string().min(64).max(MAX_BASE64_LENGTH).optional(),
  mimeType: z
    .string()
    .refine((m) => ALLOWED_IMAGE_MIMES.has(m), { message: 'Unsupported image format.' })
    .optional(),
}).refine((data) => !data.imageBase64 || Boolean(data.mimeType), {
  message: 'Image MIME type is required when attaching an image.',
});

// Simple sliding-window rate limiter per IP for AI endpoints
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 40;

function rateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    res.status(429).json({
      success: false,
      error: 'Too many requests in a short time. Please pause briefly before trying again.',
      code: 'RATE_LIMITED',
    });
    return;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  next();
}

function sendError(res: Response, err: unknown) {
  if (err instanceof z.ZodError) {
    res.status(400).json({
      success: false,
      error: err.issues[0]?.message || 'Invalid request data.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }
  const normalized = normalizeGeminiError(err);
  res.status(normalized.status).json({
    success: false,
    error: normalized.message,
    code: normalized.code,
  });
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '12mb' }));

  // Basic security headers for API and HTML
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        geminiConfigured: isGeminiConfigured(),
      },
    });
  });

  app.post('/api/vision/analyze', rateLimit, async (req, res) => {
    try {
      const parsed = visionAnalyzeSchema.parse(req.body);
      const data = await analyzeScene(parsed);
      res.json({ success: true, data });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/vision/ask', rateLimit, async (req, res) => {
    try {
      const parsed = visionAskSchema.parse(req.body);
      const data = await askAboutScene(parsed);
      res.json({ success: true, data });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/reading/extract', rateLimit, async (req, res) => {
    try {
      const parsed = readingExtractSchema.parse(req.body);
      const data = await extractDocumentText(parsed);
      res.json({ success: true, data });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/reading/summarize', rateLimit, async (req, res) => {
    try {
      const parsed = readingSummarizeSchema.parse(req.body);
      const data = await summarizeOrTranslateText(parsed);
      res.json({ success: true, data });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/identify/object', rateLimit, async (req, res) => {
    try {
      const parsed = identifyObjectSchema.parse(req.body);
      const data = await identifyObject(parsed);
      res.json({ success: true, data });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/identify/currency', rateLimit, async (req, res) => {
    try {
      const parsed = currencySchema.parse(req.body);
      const data = await recognizeCurrency(parsed);
      res.json({ success: true, data });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/assistant/chat', rateLimit, async (req, res) => {
    try {
      const parsed = assistantChatSchema.parse(req.body);
      const data = await chatWithAssistant(parsed);
      res.json({ success: true, data });
    } catch (err) {
      sendError(res, err);
    }
  });

  // Safe nearby landmark discovery proxy (OpenStreetMap Overpass) with strict coordinate bounds
  app.get('/api/navigate/nearby', rateLimit, async (req, res) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      res.status(400).json({
        success: false,
        error: 'Valid latitude and longitude coordinates are required.',
        code: 'INVALID_COORDS',
      });
      return;
    }

    const radius = 500;
    const overpassQuery = `[out:json][timeout:12];(node["amenity"](around:${radius},${lat},${lon});node["highway"="crossing"](around:${radius},${lat},${lon});node["entrance"](around:${radius},${lat},${lon});node["shop"](around:${radius},${lat},${lon});node["public_transport"](around:${radius},${lat},${lon}););out 25;`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(overpassQuery)}`,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        throw new GeminiServiceError('Nearby place lookup is temporarily unavailable.', 502, 'OVERPASS_ERROR');
      }
      const json = (await response.json()) as {
        elements?: Array<{
          id: number;
          lat: number;
          lon: number;
          tags?: Record<string, string>;
        }>;
      };

      const places = (json.elements || [])
        .map((el) => {
          const tags = el.tags || {};
          const name = tags.name || tags.amenity || tags.shop || tags.public_transport || (tags.highway === 'crossing' ? 'Mapped pedestrian crossing' : tags.entrance ? 'Mapped entrance' : 'Landmark');
          const kind = tags.amenity ? 'amenity' : tags.shop ? 'shop' : tags.public_transport ? 'transit' : tags.highway === 'crossing' ? 'crossing' : 'entrance';
          const dLat = ((el.lat - lat) * Math.PI) / 180;
          const dLon = ((el.lon - lon) * Math.PI) / 180;
          const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos((lat * Math.PI) / 180) * Math.cos((el.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
          const distanceMeters = Math.round(6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
          return {
            id: String(el.id),
            name,
            kind,
            lat: el.lat,
            lon: el.lon,
            distanceMeters,
            wheelchairNote: tags.wheelchair || null,
            tactilePaving: tags.tactile_paving || null,
          };
        })
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, 15);

      res.json({
        success: true,
        data: {
          source: 'OpenStreetMap (community-mapped data; unverified in real time)',
          places,
        },
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  // Return JSON 404 for unknown API routes
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ success: false, error: 'API route not found.', code: 'NOT_FOUND' });
  });

  // Global JSON error handler for malformed JSON bodies
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) => {
    if (err?.type === 'entity.too.large') {
      res.status(413).json({
        success: false,
        error: 'The uploaded image is too large. Please use an image smaller than 6 MB.',
        code: 'PAYLOAD_TOO_LARGE',
      });
      return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ success: false, error: 'Malformed JSON request body.', code: 'BAD_JSON' });
      return;
    }
    next(err);
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname);
    const staticRoot = path.basename(distDir) === 'dist' ? distDir : path.resolve(__dirname, 'dist');
    app.use(express.static(staticRoot));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(staticRoot, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`PERCEVA server running on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start PERCEVA server:', err);
  process.exit(1);
});
