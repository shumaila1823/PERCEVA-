import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Pause, Play, RefreshCw, ShieldAlert, Square } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { api } from '../../services/api';
import { captureVideoFrame, computeFrameSignature, frameDifferenceRatio } from '../../services/image';
import { CameraFacing } from '../../types/perceva';

interface UpdateLog {
  id: string;
  time: string;
  text: string;
  warnings: string[];
}

export const LiveAssistModule: React.FC = () => {
  const { prefs, speak, stop, announce } = useAccessibility();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastSigRef = useRef<Uint8Array | null>(null);
  const inFlightRef = useRef(false);

  const [cameraOn, setCameraOn] = useState(false);
  const [running, setRunning] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [facing, setFacing] = useState<CameraFacing>(prefs.preferredCamera);
  const [intervalSec, setIntervalSec] = useState(6);
  const [customFocus, setCustomFocus] = useState('');
  const [statusMsg, setStatusMsg] = useState('Camera is off. Start camera and begin snapshot updates when ready.');
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<UpdateLog[]>([]);

  const stopAll = useCallback(() => {
    setRunning(false);
    stop();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
    setStatusMsg('Live assistance stopped.');
  }, [stop]);

  useEffect(() => {
    return () => stopAll();
  }, [stopAll]);

  const startCamera = async (nextFacing: CameraFacing = facing) => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access is not supported in this browser.');
      return;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextFacing }, width: { ideal: 960 }, height: { ideal: 540 } },
        audio: false,
      });
      streamRef.current = stream;
      setFacing(nextFacing);
      setCameraOn(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      }, 40);
      setStatusMsg('Camera active. Press Start Updates to begin periodic snapshot descriptions.');
      announce('Camera active for live snapshot assistance.');
    } catch {
      setError('Could not access camera. Please check browser permissions.');
    }
  };

  const analyzeSnapshot = useCallback(
    async (force = false) => {
      if (!videoRef.current || inFlightRef.current) return;
      const sig = computeFrameSignature(videoRef.current);
      if (!force && lastSigRef.current && frameDifferenceRatio(sig, lastSigRef.current) < 0.04) {
        setStatusMsg('Frame unchanged — skipped duplicate analysis.');
        return;
      }
      const frame = captureVideoFrame(videoRef.current, 896);
      if (!frame) return;

      inFlightRef.current = true;
      setProcessing(true);
      setError(null);
      setStatusMsg('Analyzing current snapshot...');
      const startedAt = Date.now();
      try {
        const res = await api.analyzeScene({
          imageBase64: frame.base64,
          mimeType: frame.mimeType,
          mode: customFocus.trim() ? 'find' : 'live',
          target: customFocus.trim() || undefined,
          language: prefs.language,
        });
        lastSigRef.current = sig;
        const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
        setStatusMsg(`Last snapshot analyzed in ${elapsed}s. Next check in ~${intervalSec}s.`);
        const entry: UpdateLog = {
          id: `${Date.now()}`,
          time: new Date().toLocaleTimeString(),
          text: res.description,
          warnings: res.warnings,
        };
        setLogs((prev) => [entry, ...prev].slice(0, 12));
        speak(res.warnings.length ? `${res.description} Caution: ${res.warnings[0]}` : res.description);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Snapshot analysis failed.';
        setError(msg);
        setStatusMsg('Snapshot failed. Paused.');
        setRunning(false);
        announce(msg, 'assertive');
      } finally {
        inFlightRef.current = false;
        setProcessing(false);
      }
    },
    [customFocus, intervalSec, prefs.language, speak, announce]
  );

  useEffect(() => {
    if (!running || !cameraOn) return;
    void analyzeSnapshot(true);
    const id = window.setInterval(() => {
      void analyzeSnapshot(false);
    }, intervalSec * 1000);
    return () => window.clearInterval(id);
  }, [running, cameraOn, intervalSec, analyzeSnapshot]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-[#A7F3C5] font-medium">PERCEVA Live · Periodic Snapshot Assistance</p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">Ongoing snapshot descriptions</h2>
        <p className="text-sm sm:text-base text-[#A6B1AB] max-w-3xl">
          This mode captures individual camera frames at your selected interval (not continuous real-time video), skips unchanged frames, and speaks concise updates with clear delay feedback.
        </p>
      </div>

      <div className="rounded-2xl border border-amber-400/35 bg-amber-950/35 p-4 flex items-start gap-3 text-sm text-amber-100">
        <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
        <p>
          PERCEVA Live is supplementary only and cannot replace a white cane, guide dog, mobility training, or human assistance. Because snapshots have processing delays, never rely on it for road crossings or fast-moving hazards.
        </p>
      </div>

      <div className="perceva-surface rounded-2xl overflow-hidden">
        <div className="relative aspect-[16/9] bg-[#0B1914] flex items-center justify-center">
          {cameraOn ? (
            <video ref={videoRef} autoPlay playsInline muted aria-label="Live assistance camera view" className="w-full h-full object-cover" />
          ) : (
            <div className="text-center px-6 space-y-2">
              <Camera className="h-10 w-10 text-[#A7F3C5]/60 mx-auto" aria-hidden="true" />
              <p className="text-sm text-[#A6B1AB]">Turn on the camera to begin periodic updates</p>
            </div>
          )}
        </div>

        <div className="p-5 space-y-4 bg-[#121816]">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p role="status" className="text-[#D7FAE5]">
              {processing ? 'Processing snapshot...' : statusMsg}
            </p>
            <span className="text-[#A6B1AB] tabular-nums">
              Camera: {cameraOn ? 'On' : 'Off'} · Updates: {running ? 'Active' : 'Paused'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!cameraOn ? (
              <button
                type="button"
                onClick={() => void startCamera(facing)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] cursor-pointer min-h-[44px]"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                Open Camera
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] cursor-pointer min-h-[44px]"
                >
                  {running ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                  {running ? 'Pause Updates' : 'Start Updates'}
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => void analyzeSnapshot(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/25 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 cursor-pointer min-h-[44px] disabled:opacity-45"
                >
                  Check Now
                </button>
                <button
                  type="button"
                  onClick={() => void startCamera(facing === 'environment' ? 'user' : 'environment')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/25 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 cursor-pointer min-h-[44px]"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Switch Camera
                </button>
                <button
                  type="button"
                  onClick={stopAll}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-400/45 text-amber-100 text-sm font-medium hover:bg-amber-950/50 cursor-pointer min-h-[44px]"
                >
                  <Square className="h-4 w-4" aria-hidden="true" />
                  Stop Camera
                </button>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#A7F3C5]/12">
            <label className="space-y-1.5 text-sm">
              <span className="text-[#A6B1AB] block">Snapshot interval (seconds)</span>
              <select
                value={intervalSec}
                onChange={(e) => setIntervalSec(Number(e.target.value))}
                className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-[#F7FAF8] min-h-[44px]"
              >
                <option value={4}>Every 4 seconds</option>
                <option value={6}>Every 6 seconds</option>
                <option value={10}>Every 10 seconds</option>
                <option value={15}>Every 15 seconds</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="text-[#A6B1AB] block">Optional focus target</span>
              <input
                type="text"
                value={customFocus}
                onChange={(e) => setCustomFocus(e.target.value)}
                placeholder="e.g., look for the door or table"
                className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-[#F7FAF8] placeholder:text-[#A6B1AB]/70 min-h-[44px]"
              />
            </label>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-amber-400/40 bg-amber-950/50 p-4 text-sm text-amber-100">
          {error}
        </div>
      )}

      <section className="perceva-surface rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#F7FAF8]">Recent Snapshot Updates</h3>
        {logs.length === 0 ? (
          <p className="text-sm text-[#A6B1AB]">No updates yet. Snapshots stay in memory for this session only.</p>
        ) : (
          <ul className="divide-y divide-[#A7F3C5]/12">
            {logs.map((entry) => (
              <li key={entry.id} className="py-3.5 space-y-1">
                <p className="text-xs text-[#A7F3C5] tabular-nums">{entry.time}</p>
                <p className="text-base text-[#F7FAF8]">{entry.text}</p>
                {entry.warnings.length > 0 && (
                  <p className="text-sm text-amber-200">Caution: {entry.warnings.join(' ')}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
