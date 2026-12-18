import React, { useState } from 'react';
import { ScanSearch, Send } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { saveMemory } from '../../services/firestoreService';
import { PreparedImage } from '../../services/image';
import { ObjectIdentifyResult, SAMPLE_IMAGES } from '../../types/perceva';
import { AccessibleCamera } from '../common/AccessibleCamera';
import { ResultActionsBar } from '../common/ResultActionsBar';

export const IdentifyModule: React.FC = () => {
  const { prefs, speak, announce, recordHistoryIfConsented } = useAccessibility();
  const { user } = useAuth();

  const [image, setImage] = useState<PreparedImage | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ObjectIdentifyResult | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleIdentify = async (followUp?: string) => {
    if (!image) return;
    setLoading(true);
    setError(null);
    setSavedMsg(null);
    try {
      const data = await api.identifyObject({
        imageBase64: image.base64,
        mimeType: image.mimeType,
        language: prefs.language,
        question: followUp?.trim() || undefined,
      });
      setResult(data);
      speak(`${data.objectName}. ${data.description}`);
      await recordHistoryIfConsented('identify', data.objectName, data.description);
      if (followUp) setQuestion('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to identify this object.';
      setError(msg);
      announce(msg, 'assertive');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-[#A7F3C5] font-medium">PERCEVA Identify · Object &amp; Product Intelligence</p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">Identify everyday objects and packaging</h2>
        <p className="text-sm sm:text-base text-[#A6B1AB] max-w-3xl">
          Inspect household belongings, electronics, food items, clothing, or tools. Uncertainty is stated plainly whenever similar items cannot be distinguished.
        </p>
      </div>

      <AccessibleCamera
        image={image}
        onImageReady={(prepared, sample) => {
          setImage(prepared);
          setIsSample(sample);
          setResult(null);
          setError(null);
          setSavedMsg(null);
        }}
        onClearImage={() => {
          setImage(null);
          setResult(null);
          setError(null);
          setIsSample(false);
        }}
        sampleItem={SAMPLE_IMAGES.object}
        analyzing={loading}
      />

      <button
        type="button"
        disabled={!image || loading}
        onClick={() => void handleIdentify()}
        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] disabled:opacity-45 cursor-pointer min-h-[44px]"
      >
        <ScanSearch className="h-4 w-4" aria-hidden="true" />
        Identify Object
      </button>

      {error && (
        <div role="alert" className="rounded-2xl border border-amber-400/40 bg-amber-950/50 p-4 text-sm text-amber-100">
          {error}
        </div>
      )}

      {result && (
        <article className="perceva-surface rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#A7F3C5]">
              Confidence: {result.confidence} {isSample ? '· Sample Input' : ''}
            </p>
            <h3 className="font-display text-2xl font-semibold text-[#F7FAF8]">{result.objectName}</h3>
            <p className="text-base text-[#D7FAE5] leading-relaxed">{result.description}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm pt-2 border-t border-[#A7F3C5]/12">
            <div>
              <h4 className="font-semibold text-[#F7FAF8] mb-2">Visible Characteristics</h4>
              <ul className="space-y-1 text-[#A6B1AB] list-disc list-inside">
                {result.characteristics.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-[#F7FAF8] mb-2">Possible Uses</h4>
              <ul className="space-y-1 text-[#A6B1AB] list-disc list-inside">
                {result.possibleUses.map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-[#F7FAF8] mb-2">Distinguishing Details</h4>
              <ul className="space-y-1 text-[#A6B1AB] list-disc list-inside">
                {result.distinguishingDetails.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>
          </div>

          {result.cautions.length > 0 && (
            <p className="text-sm text-amber-200">Cautions: {result.cautions.join(' ')}</p>
          )}
          {result.uncertainty.length > 0 && (
            <p className="text-sm text-[#A6B1AB]">Uncertainty: {result.uncertainty.join(' ')}</p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (question.trim()) void handleIdentify(question);
            }}
            className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-[#A7F3C5]/12"
          >
            <label htmlFor="identify-followup" className="sr-only">
              Follow-up question about this object
            </label>
            <input
              id="identify-followup"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a follow-up question (e.g., Is the handle on the left or right?)"
              className="flex-1 rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-4 py-2.5 text-sm text-[#F7FAF8] placeholder:text-[#A6B1AB]/70 min-h-[44px]"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/28 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 disabled:opacity-45 cursor-pointer min-h-[44px]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Ask
            </button>
          </form>

          <ResultActionsBar
            textToSpeak={`${result.objectName}. ${result.description}`}
            onSaveMemory={() => {
              void saveMemory(user?.uid || null, {
                label: result.objectName,
                description: result.description,
                category: 'object',
                locationNote: '',
              })
                .then(() => {
                  setSavedMsg('Saved object to Saved Memory.');
                  announce('Object saved to Memory.');
                })
                .catch(() => setSavedMsg('Could not save right now.'));
            }}
            saveLabel="Save Object"
          />
          {savedMsg && <p className="text-sm text-[#A7F3C5]">{savedMsg}</p>}
        </article>
      )}
    </div>
  );
};
