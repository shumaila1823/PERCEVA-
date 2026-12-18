import { LanguageCode } from '../types/perceva';

export interface SpeechOptions {
  language: LanguageCode;
  rate: number;
  volume: number;
  voiceURI?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (msg: string) => void;
}

let lastSpokenText = '';

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  return window.speechSynthesis.getVoices();
}

export function speakText(text: string, options: SpeechOptions): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    options.onError?.('Speech playback is not available in this browser.');
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.trim());
    lastSpokenText = text.trim();
    utterance.rate = Math.min(2, Math.max(0.5, options.rate));
    utterance.volume = Math.min(1, Math.max(0, options.volume));
    utterance.lang = options.language === 'ur' ? 'ur-PK' : 'en-US';

    const voices = window.speechSynthesis.getVoices();
    if (options.voiceURI) {
      const selected = voices.find((v) => v.voiceURI === options.voiceURI);
      if (selected) utterance.voice = selected;
    } else if (options.language === 'ur') {
      const urduVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ur'));
      if (urduVoice) utterance.voice = urduVoice;
    }

    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = (ev) => {
      if (ev.error !== 'interrupted' && ev.error !== 'canceled') {
        options.onError?.('Could not play spoken audio on this device.');
      }
      options.onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options.onError?.('Speech synthesis failed to start.');
    return false;
  }
}

export function getLastSpokenText(): string {
  return lastSpokenText;
}

export function pauseSpeech(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.pause();
  }
}

export function resumeSpeech(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.resume();
  }
}

export function stopSpeech(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

// Browser SpeechRecognition wrapper with explicit availability & error handling
interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
  resultIndex: number;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return Boolean(getRecognitionCtor());
}

export interface RecognitionController {
  stop: () => void;
}

export function startSpeechRecognition(params: {
  language: LanguageCode;
  continuous?: boolean;
  onTranscript: (text: string, isFinal: boolean) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): RecognitionController | null {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    params.onError(
      'Voice recognition is not supported in this browser. Please use the text input field instead.'
    );
    return null;
  }
  try {
    const rec = new Ctor();
    rec.lang = params.language === 'ur' ? 'ur-PK' : 'en-US';
    rec.continuous = Boolean(params.continuous);
    rec.interimResults = true;

    rec.onresult = (ev) => {
      let transcript = '';
      let isFinal = false;
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        transcript += ev.results[i][0].transcript;
        if (ev.results[i].isFinal) isFinal = true;
      }
      if (transcript.trim()) {
        params.onTranscript(transcript.trim(), isFinal);
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === 'no-speech') {
        params.onError('No speech was detected. Please speak again or type your request.');
      } else if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        params.onError(
          'Microphone permission was denied. Enable microphone access in your browser settings or type your message.'
        );
      } else if (ev.error === 'network') {
        params.onError('Voice recognition needs an internet connection. Please check your network or type.');
      } else if (ev.error !== 'aborted') {
        params.onError('Voice recognition could not complete. Please try again or use text input.');
      }
    };

    rec.onend = () => params.onEnd();
    rec.start();
    return {
      stop: () => {
        try {
          rec.stop();
        } catch {
          // ignore if already stopped
        }
      },
    };
  } catch {
    params.onError('Could not start voice recognition on this device. Please use text input.');
    return null;
  }
}

export function triggerHaptic(pattern: number | number[] = 30, enabled = true): void {
  if (!enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore unsupported vibration errors
  }
}
