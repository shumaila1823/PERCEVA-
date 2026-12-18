export interface PreparedImage {
  base64: string;
  mimeType: string;
  previewUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
};
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const MAX_DIMENSION = 1280;

export function inferImageMime(file: File): string {
  if (file.type && ALLOWED_TYPES.has(file.type)) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return EXT_TO_MIME[ext] || file.type;
}

export function validateImageFile(file: File): string | null {
  const mime = inferImageMime(file);
  if (!ALLOWED_TYPES.has(mime)) {
    return 'Unsupported image format. Please choose a JPEG, PNG, WebP, or HEIC photo.';
  }
  if (file.size === 0) {
    return 'This file appears to be empty. Please choose a different photo.';
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'This image is larger than 12 MB. Please choose a smaller photo.';
  }
  return null;
}

export async function compressImageBlob(
  blob: Blob,
  maxDimension = MAX_DIMENSION,
  quality = 0.82
): Promise<PreparedImage> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode the selected image.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not supported on this device.');
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const base64 = dataUrl.split(',')[1] || '';
    const sizeBytes = Math.round((base64.length * 3) / 4);

    return {
      base64,
      mimeType: 'image/jpeg',
      previewUrl: dataUrl,
      width,
      height,
      sizeBytes,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareImageFile(file: File): Promise<PreparedImage> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);
  return compressImageBlob(file);
}

export async function prepareSampleImageUrl(url: string): Promise<PreparedImage> {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Could not load the sample image.');
  const blob = await res.blob();
  return compressImageBlob(blob);
}

export function captureVideoFrame(video: HTMLVideoElement, maxDimension = 1024): PreparedImage | null {
  if (!video.videoWidth || !video.videoHeight) return null;
  const scale = Math.min(1, maxDimension / Math.max(video.videoWidth, video.videoHeight));
  const width = Math.max(1, Math.round(video.videoWidth * scale));
  const height = Math.max(1, Math.round(video.videoHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
  const base64 = dataUrl.split(',')[1] || '';
  return {
    base64,
    mimeType: 'image/jpeg',
    previewUrl: dataUrl,
    width,
    height,
    sizeBytes: Math.round((base64.length * 3) / 4),
  };
}

// Compute a compact 16x16 luma fingerprint to avoid sending unchanged duplicate frames in Live Assistance
export function computeFrameSignature(video: HTMLVideoElement): Uint8Array | null {
  if (!video.videoWidth || !video.videoHeight) return null;
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, 16, 16);
  const pixels = ctx.getImageData(0, 0, 16, 16).data;
  const sig = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) {
    const idx = i * 4;
    sig[i] = Math.round(0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2]);
  }
  return sig;
}

export function frameDifferenceRatio(a: Uint8Array | null, b: Uint8Array | null): number {
  if (!a || !b || a.length !== b.length) return 1;
  let totalDiff = 0;
  for (let i = 0; i < a.length; i += 1) {
    totalDiff += Math.abs(a[i] - b[i]);
  }
  return totalDiff / (a.length * 255);
}
