export type AppRoute =
  | 'home'
  | 'dashboard'
  | 'vision'
  | 'live'
  | 'reading'
  | 'identify'
  | 'currency'
  | 'voice'
  | 'navigate'
  | 'memory'
  | 'emergency'
  | 'settings'
  | 'profile';

export type LanguageCode = 'en' | 'ur';
export type CurrencyCode = 'PKR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SAR' | 'INR';
export type CameraFacing = 'environment' | 'user';

export interface AccessibilityPreferences {
  language: LanguageCode;
  speechRate: number;
  speechVolume: number;
  voiceURI: string;
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
  haptics: boolean;
  voiceFirst: boolean;
  saveHistory: boolean;
  preferredCamera: CameraFacing;
  defaultCurrency: CurrencyCode;
}

export const DEFAULT_PREFERENCES: AccessibilityPreferences = {
  language: 'en',
  speechRate: 1.0,
  speechVolume: 1.0,
  voiceURI: '',
  highContrast: false,
  largeText: false,
  reducedMotion: false,
  haptics: true,
  voiceFirst: false,
  saveHistory: false,
  preferredCamera: 'environment',
  defaultCurrency: 'PKR',
};

export interface MemoryItem {
  id: string;
  userId: string;
  label: string;
  description: string;
  category: 'object' | 'location' | 'document' | 'personal';
  locationNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface HistoryEntry {
  id: string;
  userId: string;
  module: 'vision' | 'live' | 'reading' | 'identify' | 'currency' | 'voice';
  title: string;
  summary: string;
  language: LanguageCode;
  createdAt: string;
}

export interface EmergencyContact {
  id: string;
  userId: string;
  name: string;
  relationship: string;
  phone: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface SceneAnalysisResult {
  description: string;
  environment: string;
  objects: Array<{ name: string; position: string; colorOrDetail: string }>;
  colors: string[];
  doorsOrSigns: string[];
  visibleObstacles: string[];
  warnings: string[];
  uncertainty: string[];
}

export interface SceneAskResult {
  answer: string;
  warnings: string[];
  uncertainty: string[];
}

export interface ReadingExtractResult {
  documentType: string;
  fullText: string;
  paragraphs: Array<{ heading: string; text: string }>;
  summary: string;
  translatedText: string;
  uncertainty: string[];
  warnings: string[];
}

export interface ReadingTransformResult {
  result: string;
  keyFacts: string[];
  uncertainty: string[];
}

export interface ObjectIdentifyResult {
  objectName: string;
  description: string;
  characteristics: string[];
  possibleUses: string[];
  distinguishingDetails: string[];
  confidence: 'high' | 'medium' | 'low';
  uncertainty: string[];
  cautions: string[];
}

export interface CurrencyResult {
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
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface NearbyPlace {
  id: string;
  name: string;
  kind: 'amenity' | 'shop' | 'transit' | 'crossing' | 'entrance';
  lat: number;
  lon: number;
  distanceMeters: number;
  wheelchairNote: string | null;
  tactilePaving: string | null;
}

export interface SampleImageItem {
  id: string;
  label: string;
  description: string;
  url: string;
  alt: string;
  demoCaption: string;
}

export const SAMPLE_IMAGES: Record<'vision' | 'reading' | 'object', SampleImageItem> = {
  vision: {
    id: 'sample-vision',
    label: 'Sample Desk Scene',
    description: 'Wooden desk with laptop, notebook, and water glass near the edge',
    url: '/src/assets/images/perceva_vision_scene_1797626548345.jpg',
    alt: 'Sample wooden desk showing an open black laptop, open notebook with pen on the right, and a water glass near the front corner edge.',
    demoCaption: 'I can see a sunlit wooden table. A black laptop sits near the center, an open cream notebook with a pen is to its right, and a clear glass of water sits near the front edge.',
  },
  reading: {
    id: 'sample-reading',
    label: 'Sample Schedule Card',
    description: 'Printed weekly schedule featuring Monday 10 AM team meeting',
    url: '/src/assets/images/perceva_read_document_1797626548367.jpg',
    alt: 'Sample printed weekly schedule card on a dark wooden desk showing Monday 10:00 AM Team Meeting.',
    demoCaption: 'Weekly Schedule, November 6 to 12. Monday 10:00 AM Team Meeting (Project Delta).',
  },
  object: {
    id: 'sample-object',
    label: 'Sample Ceramic Mug',
    description: 'Cobalt blue ceramic coffee mug with handle on the right side',
    url: '/src/assets/images/perceva_object_mug_1797626548162.jpg',
    alt: 'Sample cobalt blue ceramic coffee mug with rounded handle on the right side beside a folded charcoal napkin.',
    demoCaption: 'This appears to be a blue ceramic coffee mug with a rounded handle on its right side, sitting next to a dark grey folded napkin.',
  },
};

export const HERO_IRIS_IMAGE = '/src/assets/images/perceva_hero_iris_1797626547854.jpg';
