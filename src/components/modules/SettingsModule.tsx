import React, { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { useAuth } from '../../hooks/useAuth';
import { getAvailableVoices } from '../../services/speech';
import { CurrencyCode, LanguageCode } from '../../types/perceva';
import { PWAInstallButton } from '../common/PWAInstallButton';

export const SettingsModule: React.FC = () => {
  const { prefs, updatePrefs, speak } = useAccessibility();
  const { user } = useAuth();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const refresh = () => setVoices(getAvailableVoices());
    refresh();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refresh);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', refresh);
    }
  }, []);

  const ToggleRow: React.FC<{
    label: string;
    description: string;
    checked: boolean;
    onChange: (next: boolean) => void;
  }> = ({ label, description, checked, onChange }) => (
    <label className="py-4 flex items-start justify-between gap-6 cursor-pointer">
      <div className="space-y-0.5">
        <span className="text-base font-medium text-[#F7FAF8] block">{label}</span>
        <span className="text-sm text-[#A6B1AB] block">{description}</span>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-5 w-5 accent-[#18A874] shrink-0 cursor-pointer"
      />
    </label>
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-[#A7F3C5] font-medium">PERCEVA Assist · Accessibility Settings</p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">Personalize voice, contrast, and privacy</h2>
        <p className="text-sm text-[#A6B1AB]">
          {user ? 'Changes sync automatically to your signed-in account.' : 'Changes are stored on this device in Guest Mode.'}
        </p>
      </div>

      {/* Speech & Language */}
      <section className="perceva-surface rounded-2xl p-6 space-y-5">
        <h3 className="font-display text-lg font-semibold text-[#F7FAF8]">Speech &amp; Language</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-sm">
            <span className="text-[#A6B1AB] block">Preferred language</span>
            <select
              value={prefs.language}
              onChange={(e) => void updatePrefs({ language: e.target.value as LanguageCode })}
              className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-[#F7FAF8] min-h-[44px]"
            >
              <option value="en">English</option>
              <option value="ur">Urdu (اردو)</option>
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="text-[#A6B1AB] block">Default currency</span>
            <select
              value={prefs.defaultCurrency}
              onChange={(e) => void updatePrefs({ defaultCurrency: e.target.value as CurrencyCode })}
              className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-[#F7FAF8] min-h-[44px]"
            >
              <option value="PKR">Pakistani Rupee (PKR)</option>
              <option value="USD">US Dollar (USD)</option>
              <option value="EUR">Euro (EUR)</option>
              <option value="GBP">British Pound (GBP)</option>
              <option value="AED">UAE Dirham (AED)</option>
              <option value="SAR">Saudi Riyal (SAR)</option>
              <option value="INR">Indian Rupee (INR)</option>
            </select>
          </label>
        </div>

        <label className="space-y-1.5 text-sm block">
          <span className="text-[#A6B1AB] block">Preferred browser voice</span>
          <select
            value={prefs.voiceURI}
            onChange={(e) => void updatePrefs({ voiceURI: e.target.value })}
            className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-[#F7FAF8] min-h-[44px]"
          >
            <option value="">Automatic voice for selected language</option>
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <label className="space-y-2 text-sm block">
            <div className="flex items-center justify-between">
              <span className="text-[#A6B1AB]">Speech speed</span>
              <span className="text-[#F7FAF8] tabular-nums font-medium">{prefs.speechRate.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.8}
              step={0.05}
              value={prefs.speechRate}
              onChange={(e) => void updatePrefs({ speechRate: Number(e.target.value) })}
              className="w-full accent-[#18A874]"
            />
          </label>

          <label className="space-y-2 text-sm block">
            <div className="flex items-center justify-between">
              <span className="text-[#A6B1AB]">Speech volume</span>
              <span className="text-[#F7FAF8] tabular-nums font-medium">{Math.round(prefs.speechVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={prefs.speechVolume}
              onChange={(e) => void updatePrefs({ speechVolume: Number(e.target.value) })}
              className="w-full accent-[#18A874]"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={() =>
            speak(
              prefs.language === 'ur'
                ? 'پرسیوا کی آواز کی رفتار اور والیوم کا تجربہ کامیاب رہا۔'
                : 'This is a sample of your PERCEVA voice speed and volume settings.'
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] cursor-pointer min-h-[44px]"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          Test Voice Playback
        </button>
      </section>

      {/* Display, Motion & Privacy */}
      <section className="perceva-surface rounded-2xl p-6 divide-y divide-[#A7F3C5]/12">
        <h3 className="font-display text-lg font-semibold text-[#F7FAF8] pb-3">Display, Camera &amp; Privacy</h3>

        <ToggleRow
          label="High-contrast interface"
          description="Switches to pure black backgrounds with crisp white borders and stronger focus rings."
          checked={prefs.highContrast}
          onChange={(v) => void updatePrefs({ highContrast: v })}
        />
        <ToggleRow
          label="Large text scaling"
          description="Increases base typography across all screens for easier reading."
          checked={prefs.largeText}
          onChange={(v) => void updatePrefs({ largeText: v })}
        />
        <ToggleRow
          label="Reduced motion"
          description="Disables optical ring, wave, and scanning animations across the interface."
          checked={prefs.reducedMotion}
          onChange={(v) => void updatePrefs({ reducedMotion: v })}
        />
        <ToggleRow
          label="Haptic feedback"
          description="Triggers gentle vibration confirmations on supported mobile devices."
          checked={prefs.haptics}
          onChange={(v) => void updatePrefs({ haptics: v })}
        />
        <ToggleRow
          label="Save text activity history"
          description="Stores concise text summaries of analyses you run. Raw camera photos are never stored."
          checked={prefs.saveHistory}
          onChange={(v) => void updatePrefs({ saveHistory: v })}
        />

        <div className="pt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-base font-medium text-[#F7FAF8]">Default camera lens</p>
            <p className="text-sm text-[#A6B1AB]">Rear camera is recommended for reading and scene checks.</p>
          </div>
          <select
            aria-label="Default camera lens"
            value={prefs.preferredCamera}
            onChange={(e) => void updatePrefs({ preferredCamera: e.target.value as 'environment' | 'user' })}
            className="rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-sm text-[#F7FAF8] min-h-[44px]"
          >
            <option value="environment">Rear camera</option>
            <option value="user">Front camera</option>
          </select>
        </div>

        <div className="pt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-base font-medium text-[#F7FAF8]">Install PERCEVA app</p>
            <p className="text-sm text-[#A6B1AB]">Add PERCEVA to your home screen for quick standalone access.</p>
          </div>
          <PWAInstallButton />
        </div>
      </section>
    </div>
  );
};
