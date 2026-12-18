import React, { useState } from 'react';
import { AlertTriangle, Wallet } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { api } from '../../services/api';
import { PreparedImage } from '../../services/image';
import { CurrencyCode, CurrencyResult } from '../../types/perceva';
import { AccessibleCamera } from '../common/AccessibleCamera';
import { ResultActionsBar } from '../common/ResultActionsBar';

const CURRENCIES: Array<{ code: CurrencyCode; label: string }> = [
  { code: 'PKR', label: 'Pakistani Rupee (PKR)' },
  { code: 'USD', label: 'US Dollar (USD)' },
  { code: 'EUR', label: 'Euro (EUR)' },
  { code: 'GBP', label: 'British Pound (GBP)' },
  { code: 'AED', label: 'UAE Dirham (AED)' },
  { code: 'SAR', label: 'Saudi Riyal (SAR)' },
  { code: 'INR', label: 'Indian Rupee (INR)' },
];

export const CurrencyModule: React.FC = () => {
  const { prefs, speak, announce, recordHistoryIfConsented } = useAccessibility();
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [currency, setCurrency] = useState<CurrencyCode>(prefs.defaultCurrency);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CurrencyResult | null>(null);

  const handleRecognize = async () => {
    if (!image) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.recognizeCurrency({
        imageBase64: image.base64,
        mimeType: image.mimeType,
        preferredCurrency: currency,
        language: prefs.language,
      });
      setResult(data);
      const spoken = [
        data.spokenSummary,
        data.needsRecapture ? 'Please retake the photo under brighter light holding one flat note.' : '',
        data.multipleNotesDetected ? 'Multiple notes may be present. Please scan each note individually.' : '',
        data.authenticityNotice,
      ]
        .filter(Boolean)
        .join(' ');
      speak(spoken);
      await recordHistoryIfConsented('currency', `${data.likelyCurrency} ${data.possibleDenomination}`, data.spokenSummary);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to examine this banknote image.';
      setError(msg);
      announce(msg, 'assertive');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-[#A7F3C5] font-medium">PERCEVA Currency · Banknote Recognition</p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">Examine visible banknotes</h2>
        <p className="text-sm sm:text-base text-[#A6B1AB] max-w-3xl">
          Hold one flat banknote clearly in good lighting. Prioritizes Pakistani Rupee (PKR) by default and supports additional currencies. PERCEVA cannot verify banknote authenticity or guarantee totals across multiple notes.
        </p>
      </div>

      <AccessibleCamera
        image={image}
        onImageReady={(prepared) => {
          setImage(prepared);
          setResult(null);
          setError(null);
        }}
        onClearImage={() => {
          setImage(null);
          setResult(null);
          setError(null);
        }}
        analyzing={loading}
      />

      <div className="perceva-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-end gap-4">
        <label className="space-y-1.5 text-sm flex-1 max-w-xs">
          <span className="text-[#A6B1AB] block">Primary currency context</span>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-[#F7FAF8] min-h-[44px]"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={!image || loading}
          onClick={() => void handleRecognize()}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] disabled:opacity-45 cursor-pointer min-h-[44px]"
        >
          <Wallet className="h-4 w-4" aria-hidden="true" />
          Check Banknote
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-amber-400/40 bg-amber-950/50 p-4 text-sm text-amber-100">
          {error}
        </div>
      )}

      {result && (
        <article className="perceva-surface rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#A7F3C5]">
                {result.likelyCurrency} · Confidence: {result.confidence}
              </p>
              <h3 className="font-display text-3xl font-semibold text-[#F7FAF8] tabular-nums">
                {result.symbol} {result.possibleDenomination}
              </h3>
            </div>
          </div>

          <p className="text-base text-[#D7FAE5] leading-relaxed">{result.spokenSummary}</p>

          {(result.needsRecapture || result.multipleNotesDetected) && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-950/45 p-4 text-sm text-amber-100 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
              <div className="space-y-1">
                {result.needsRecapture && (
                  <p>Image clarity is limited. Please recapture a flat note under brighter, even light.</p>
                )}
                {result.multipleNotesDetected && (
                  <p>Multiple notes appear visible. PERCEVA will not assume a combined total — scan each note separately.</p>
                )}
              </div>
            </div>
          )}

          {result.visibleCharacteristics.length > 0 && (
            <div className="space-y-1.5 text-sm">
              <h4 className="font-semibold text-[#F7FAF8]">Visible Identifying Characteristics</h4>
              <ul className="list-disc list-inside text-[#A6B1AB] space-y-1">
                {result.visibleCharacteristics.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}

          {result.uncertainty.length > 0 && (
            <p className="text-sm text-[#A6B1AB]">Uncertainty: {result.uncertainty.join(' ')}</p>
          )}

          <p className="text-xs text-[#A6B1AB] border-t border-[#A7F3C5]/12 pt-3">
            {result.authenticityNotice || 'Note: Image analysis cannot verify whether a banknote is genuine or counterfeit.'}
          </p>

          <ResultActionsBar textToSpeak={`${result.spokenSummary} ${result.authenticityNotice}`} />
        </article>
      )}
    </div>
  );
};
