import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, RefreshCw, RotateCcw, Sparkles, Upload, X } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { captureVideoFrame, PreparedImage, prepareImageFile, prepareSampleImageUrl } from '../../services/image';
import { CameraFacing, SampleImageItem } from '../../types/perceva';

interface AccessibleCameraProps {
  onImageReady: (image: PreparedImage, isSample: boolean) => void;
  image: PreparedImage | null;
  onClearImage: () => void;
  sampleItem?: SampleImageItem;
  analyzing?: boolean;
  label?: string;
}

export const AccessibleCamera: React.FC<AccessibleCameraProps> = ({
  onImageReady,
  image,
  onClearImage,
  sampleItem,
  analyzing = false,
  label = 'Camera capture or photo upload',
}) => {
  const { prefs, announce, haptic } = useAccessibility();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facing, setFacing] = useState<CameraFacing>(prefs.preferredCamera);
  const [error, setError] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const startCamera = async (nextFacing: CameraFacing = facing) => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Camera access is not available in this browser. Please upload a photo instead.');
      announce('Camera access is not available. Please upload a photo.', 'assertive');
      return;
    }
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setFacing(nextFacing);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      }, 40);
      announce('Camera activated. Point toward your subject and select Capture Photo.');
      haptic(25);
    } catch {
      setError(
        'Camera permission was denied or no camera was detected. You can allow camera access in browser settings or upload an image.'
      );
      announce('Camera unavailable or permission denied. You can upload an image instead.', 'assertive');
    }
  };

  const handleSwitchCamera = () => {
    const nextFacing: CameraFacing = facing === 'environment' ? 'user' : 'environment';
    void startCamera(nextFacing);
  };

  const handleCapture = () => {
    if (!videoRef.current) return;
    const captured = captureVideoFrame(videoRef.current);
    if (!captured) {
      setError('Camera frame is still warming up. Please try capturing again.');
      return;
    }
    stopCamera();
    onImageReady(captured, false);
    haptic([25, 35, 25]);
    announce('Photo captured. Ready for analysis.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    stopCamera();
    try {
      const prepared = await prepareImageFile(file);
      onImageReady(prepared, false);
      announce('Image uploaded. Ready for analysis.');
      haptic(25);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not load the selected image.';
      setError(msg);
      announce(msg, 'assertive');
    }
  };

  const handleLoadSample = async () => {
    if (!sampleItem) return;
    setLoadingSample(true);
    setError(null);
    stopCamera();
    try {
      const prepared = await prepareSampleImageUrl(sampleItem.url);
      onImageReady(prepared, true);
      announce(`Loaded sample image: ${sampleItem.label}.`);
    } catch {
      setError('Could not load the sample image.');
    } finally {
      setLoadingSample(false);
    }
  };

  return (
    <section aria-label={label} className="perceva-surface rounded-2xl overflow-hidden">
      <div className="relative aspect-[4/3] sm:aspect-[16/10] bg-[#0B1914] flex items-center justify-center overflow-hidden">
        {image ? (
          <img
            src={image.previewUrl}
            alt="Captured or selected image ready for PERCEVA analysis"
            className="w-full h-full object-contain"
          />
        ) : cameraActive ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            aria-label="Live camera preview"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-center px-6 py-10 max-w-md space-y-3">
            <div className="mx-auto h-14 w-14 rounded-full bg-[#164B38] border border-[#A7F3C5]/25 flex items-center justify-center">
              <Camera className="h-7 w-7 text-[#A7F3C5]" aria-hidden="true" />
            </div>
            <p className="text-base font-medium text-[#F7FAF8]">No image captured yet</p>
            <p className="text-sm text-[#A6B1AB] leading-relaxed">
              Open your device camera or upload a photo. Images are processed only when you request analysis.
            </p>
          </div>
        )}

        {analyzing && !prefs.reducedMotion && (
          <motion.div
            aria-hidden="true"
            className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#A7F3C5] to-transparent shadow-[0_0_20px_#18A874]"
            initial={{ top: '4%' }}
            animate={{ top: ['4%', '94%', '4%'] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {analyzing && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 bg-[#0B1914]/55 flex items-center justify-center"
          >
            <div className="px-5 py-3 rounded-xl bg-[#121816]/95 border border-[#A7F3C5]/35 text-sm font-medium text-[#F7FAF8]">
              Analyzing image with PERCEVA...
            </div>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="px-5 py-3 bg-amber-950/60 border-t border-amber-400/30 text-sm text-amber-100"
        >
          {error}
        </div>
      )}

      <div className="p-4 sm:p-5 flex flex-wrap items-center gap-2.5 bg-[#121816]">
        {!cameraActive && !image && (
          <button
            type="button"
            onClick={() => void startCamera(facing)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Open Camera
          </button>
        )}

        {cameraActive && (
          <>
            <button
              type="button"
              onClick={handleCapture}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Capture Photo
            </button>
            <button
              type="button"
              onClick={handleSwitchCamera}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/25 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Switch Camera
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/20 text-[#A6B1AB] hover:text-[#F7FAF8] text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Close Camera
            </button>
          </>
        )}

        {image && (
          <button
            type="button"
            onClick={() => {
              onClearImage();
              void startCamera(facing);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/30 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retake
          </button>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/25 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          Upload Photo
        </button>

        {sampleItem && (
          <button
            type="button"
            onClick={() => void handleLoadSample()}
            disabled={loadingSample}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/20 text-[#A7F3C5] text-sm font-medium hover:bg-[#164B38] transition-colors whitespace-nowrap cursor-pointer min-h-[44px] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {loadingSample ? 'Loading...' : 'Use Demo Sample'}
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          className="sr-only"
          onChange={(e) => void handleFileChange(e)}
        />
      </div>
    </section>
  );
};
