import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  addHistoryEntry,
  loadGuestPreferences,
  loadUserPreferences,
  saveGuestPreferences,
  saveUserPreferences,
} from '../services/firestoreService';
import {
  getLastSpokenText,
  pauseSpeech,
  resumeSpeech,
  speakText,
  stopSpeech,
  triggerHaptic,
} from '../services/speech';
import { AccessibilityPreferences, DEFAULT_PREFERENCES, HistoryEntry } from '../types/perceva';
import { useAuth } from './useAuth';

interface AccessibilityContextValue {
  prefs: AccessibilityPreferences;
  updatePrefs: (patch: Partial<AccessibilityPreferences>) => Promise<void>;
  isSpeaking: boolean;
  isPaused: boolean;
  speak: (text: string, options?: { rateOverride?: number }) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  repeatLast: (slow?: boolean) => void;
  announce: (message: string, priority?: 'polite' | 'assertive') => void;
  recordHistoryIfConsented: (
    module: HistoryEntry['module'],
    title: string,
    summary: string
  ) => Promise<void>;
  haptic: (pattern?: number | number[]) => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useAuth();
  const [prefs, setPrefs] = useState<AccessibilityPreferences>(() => loadGuestPreferences());
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [politeMsg, setPoliteMsg] = useState('');
  const [assertiveMsg, setAssertiveMsg] = useState('');

  // Load synced preferences when signed in
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setPrefs(loadGuestPreferences());
      return;
    }
    let cancelled = false;
    loadUserPreferences(user.uid, user.displayName || 'PERCEVA User', user.email || '')
      .then((loaded) => {
        if (!cancelled) setPrefs(loaded);
      })
      .catch(() => {
        if (!cancelled) setPrefs(loadGuestPreferences());
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Apply root accessibility classes
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('high-contrast', prefs.highContrast);
    root.classList.toggle('large-text', prefs.largeText);
    root.classList.toggle('reduced-motion', prefs.reducedMotion);
    root.lang = prefs.language;
  }, [prefs.highContrast, prefs.largeText, prefs.reducedMotion, prefs.language]);

  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    if (priority === 'assertive') {
      setAssertiveMsg('');
      window.setTimeout(() => setAssertiveMsg(message), 20);
    } else {
      setPoliteMsg('');
      window.setTimeout(() => setPoliteMsg(message), 20);
    }
  }, []);

  const updatePrefs = useCallback(
    async (patch: Partial<AccessibilityPreferences>) => {
      const next = { ...DEFAULT_PREFERENCES, ...prefs, ...patch };
      setPrefs(next);
      saveGuestPreferences(next);
      if (user) {
        try {
          await saveUserPreferences(user.uid, user.displayName || 'PERCEVA User', next);
        } catch {
          announce('Preferences updated locally, but could not sync to your cloud profile.', 'assertive');
        }
      }
    },
    [prefs, user, announce]
  );

  const speak = useCallback(
    (text: string, options?: { rateOverride?: number }) => {
      const clean = text.trim();
      if (!clean) return;
      setIsPaused(false);
      speakText(clean, {
        language: prefs.language,
        rate: options?.rateOverride ?? prefs.speechRate,
        volume: prefs.speechVolume,
        voiceURI: prefs.voiceURI,
        onStart: () => {
          setIsSpeaking(true);
          setIsPaused(false);
        },
        onEnd: () => {
          setIsSpeaking(false);
          setIsPaused(false);
        },
        onError: (msg) => {
          setIsSpeaking(false);
          setIsPaused(false);
          announce(msg, 'assertive');
        },
      });
    },
    [prefs.language, prefs.speechRate, prefs.speechVolume, prefs.voiceURI, announce]
  );

  const pause = useCallback(() => {
    pauseSpeech();
    setIsPaused(true);
  }, []);

  const resume = useCallback(() => {
    resumeSpeech();
    setIsPaused(false);
  }, []);

  const stop = useCallback(() => {
    stopSpeech();
    setIsSpeaking(false);
    setIsPaused(false);
  }, []);

  const repeatLast = useCallback(
    (slow = false) => {
      const last = getLastSpokenText();
      if (!last) {
        announce('Nothing has been spoken yet.');
        return;
      }
      speak(last, { rateOverride: slow ? Math.max(0.55, prefs.speechRate * 0.72) : prefs.speechRate });
    },
    [announce, prefs.speechRate, speak]
  );

  const recordHistoryIfConsented = useCallback(
    async (module: HistoryEntry['module'], title: string, summary: string) => {
      if (!prefs.saveHistory) return;
      try {
        await addHistoryEntry(user?.uid || null, {
          module,
          title,
          summary,
          language: prefs.language,
        });
      } catch {
        // non-blocking
      }
    },
    [prefs.saveHistory, prefs.language, user]
  );

  const haptic = useCallback(
    (pattern: number | number[] = 30) => triggerHaptic(pattern, prefs.haptics),
    [prefs.haptics]
  );

  return (
    <AccessibilityContext.Provider
      value={{
        prefs,
        updatePrefs,
        isSpeaking,
        isPaused,
        speak,
        pause,
        resume,
        stop,
        repeatLast,
        announce,
        recordHistoryIfConsented,
        haptic,
      }}
    >
      {children}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {politeMsg}
      </div>
      <div role="alert" aria-live="assertive" aria-atomic="true" className="sr-only">
        {assertiveMsg}
      </div>
    </AccessibilityContext.Provider>
  );
};

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error('useAccessibility must be used within AccessibilityProvider');
  return ctx;
}
