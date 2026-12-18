// Mirrors firebase-blueprint.json constraints verbatim for client-side payload hygiene
export const FIELD_LIMITS = {
  displayName: 120,
  email: 200,
  voiceURI: 200,
  memoryLabel: 120,
  memoryDescription: 1000,
  locationNote: 240,
  historyTitle: 140,
  historySummary: 2000,
  contactName: 100,
  contactRelationship: 80,
  contactPhone: 40,
} as const;

export const PHONE_REGEX = /^[0-9+()\-\s]+$/;
export const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  return cleaned || `item_${Date.now()}`;
}

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length >= 3 && trimmed.length <= FIELD_LIMITS.contactPhone && PHONE_REGEX.test(trimmed);
}

export function safeExternalHref(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildTelHref(phone: string): string | null {
  const cleaned = phone.trim().replace(/[^0-9+]/g, '');
  return cleaned.length >= 3 ? `tel:${cleaned}` : null;
}

export function buildSmsHref(phone: string, body: string): string | null {
  const cleaned = phone.trim().replace(/[^0-9+]/g, '');
  if (cleaned.length < 3) return null;
  return `sms:${cleaned}?body=${encodeURIComponent(body)}`;
}
