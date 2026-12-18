import React, { useState } from 'react';
import { Bookmark, Check, Copy, Pause, Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';

interface ResultActionsBarProps {
  textToSpeak: string;
  onSaveMemory?: () => void;
  saveLabel?: string;
}

export const ResultActionsBar: React.FC<ResultActionsBarProps> = ({
  textToSpeak,
  onSaveMemory,
  saveLabel = 'Save Note',
}) => {
  const { isSpeaking, isPaused, speak, pause, resume, stop, prefs, announce } = useAccessibility();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(textToSpeak);
      setCopied(true);
      announce('Text copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      announce('Could not copy text automatically.', 'assertive');
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#A7F3C5]/15">
      <button
        type="button"
        onClick={() => speak(textToSpeak)}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
      >
        <Volume2 className="h-4 w-4" aria-hidden="true" />
        Read Aloud
      </button>

      <button
        type="button"
        onClick={() =>
          speak(textToSpeak, { rateOverride: Math.max(0.55, prefs.speechRate * 0.72) })
        }
        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#A7F3C5]/25 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Speak Slowly
      </button>

      {isSpeaking && !isPaused && (
        <button
          type="button"
          onClick={pause}
          className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#A7F3C5]/25 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
        >
          <Pause className="h-4 w-4" aria-hidden="true" />
          Pause
        </button>
      )}

      {isSpeaking && isPaused && (
        <button
          type="button"
          onClick={resume}
          className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#A7F3C5]/25 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          Resume
        </button>
      )}

      {isSpeaking && (
        <button
          type="button"
          onClick={stop}
          className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-amber-400/50 text-amber-200 text-sm font-medium hover:bg-amber-500/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
        >
          <Square className="h-4 w-4" aria-hidden="true" />
          Stop Audio
        </button>
      )}

      <button
        type="button"
        onClick={() => void handleCopy()}
        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#A7F3C5]/20 text-[#A6B1AB] hover:text-[#F7FAF8] text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
      >
        {copied ? <Check className="h-4 w-4 text-[#A7F3C5]" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy'}
      </button>

      {onSaveMemory && (
        <button
          type="button"
          onClick={onSaveMemory}
          className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#A7F3C5]/25 text-[#A7F3C5] text-sm font-medium hover:bg-[#164B38] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
        >
          <Bookmark className="h-4 w-4" aria-hidden="true" />
          {saveLabel}
        </button>
      )}
    </div>
  );
};
