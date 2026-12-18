import React, { useState } from 'react';
import { BookOpen, FileText, Languages, Volume2 } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { saveMemory } from '../../services/firestoreService';
import { PreparedImage } from '../../services/image';
import { LanguageCode, ReadingExtractResult, ReadingTransformResult, SAMPLE_IMAGES } from '../../types/perceva';
import { AccessibleCamera } from '../common/AccessibleCamera';
import { ResultActionsBar } from '../common/ResultActionsBar';

export const ReadingModule: React.FC = () => {
  const { prefs, speak, announce, recordHistoryIfConsented } = useAccessibility();
  const { user } = useAuth();

  const [image, setImage] = useState<PreparedImage | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [loading, setLoading] = useState(false);
  const [transformLoading, setTransformLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReadingExtractResult | null>(null);
  const [transformed, setTransformed] = useState<{ label: string; data: ReadingTransformResult } | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleExtract = async () => {
    if (!image) return;
    setLoading(true);
    setError(null);
    setTransformed(null);
    setSavedMsg(null);
    try {
      const data = await api.extractReading({
        imageBase64: image.base64,
        mimeType: image.mimeType,
        language: prefs.language,
      });
      setResult(data);
      speak(data.fullText || data.summary);
      await recordHistoryIfConsented('reading', isSample ? 'Reading (Sample Card)' : data.documentType || 'Document Scan', data.summary || data.fullText);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not read text from this image.';
      setError(msg);
      announce(msg, 'assertive');
    } finally {
      setLoading(false);
    }
  };

  const handleTransform = async (action: 'summarize' | 'translate', targetLanguage: LanguageCode) => {
    if (!result?.fullText) return;
    setTransformLoading(true);
    setError(null);
    try {
      const data = await api.transformReading({
        text: result.fullText,
        action,
        targetLanguage,
      });
      const label =
        action === 'summarize'
          ? `Summary (${targetLanguage === 'ur' ? 'Urdu' : 'English'})`
          : `Translation (${targetLanguage === 'ur' ? 'Urdu' : 'English'})`;
      setTransformed({ label, data });
      speak(data.result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not process the extracted text.';
      setError(msg);
      announce(msg, 'assertive');
    } finally {
      setTransformLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-[#A7F3C5] font-medium">PERCEVA Read · Intelligent Reading &amp; OCR</p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">Read documents, signs, menus, and labels</h2>
        <p className="text-sm sm:text-base text-[#A6B1AB] max-w-3xl">
          Text is extracted in reading order without altering important numbers, dates, names, or instructions. Unclear characters are marked explicitly.
        </p>
      </div>

      <AccessibleCamera
        image={image}
        onImageReady={(prepared, sample) => {
          setImage(prepared);
          setIsSample(sample);
          setResult(null);
          setTransformed(null);
          setError(null);
          setSavedMsg(null);
        }}
        onClearImage={() => {
          setImage(null);
          setResult(null);
          setTransformed(null);
          setError(null);
          setIsSample(false);
        }}
        sampleItem={SAMPLE_IMAGES.reading}
        analyzing={loading}
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!image || loading}
          onClick={() => void handleExtract()}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] disabled:opacity-45 cursor-pointer min-h-[44px]"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Extract &amp; Read Text
        </button>

        {result && (
          <>
            <button
              type="button"
              disabled={transformLoading}
              onClick={() => void handleTransform('summarize', prefs.language)}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#A7F3C5]/28 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 disabled:opacity-45 cursor-pointer min-h-[44px]"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Summarize
            </button>
            <button
              type="button"
              disabled={transformLoading}
              onClick={() => void handleTransform('translate', prefs.language === 'en' ? 'ur' : 'en')}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#A7F3C5]/28 text-[#A7F3C5] text-sm font-medium hover:bg-[#164B38] disabled:opacity-45 cursor-pointer min-h-[44px]"
            >
              <Languages className="h-4 w-4" aria-hidden="true" />
              Translate to {prefs.language === 'en' ? 'Urdu' : 'English'}
            </button>
          </>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-amber-400/40 bg-amber-950/50 p-4 text-sm text-amber-100">
          {error}
        </div>
      )}

      {result && (
        <article aria-label="Extracted document text" className="perceva-surface rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#A7F3C5]">
              {result.documentType} {isSample ? '· Sample Input' : ''}
            </p>
            <h3 className="font-display text-xl font-semibold text-[#F7FAF8]">Extracted Reading View</h3>
          </div>

          {result.uncertainty.length > 0 && (
            <div className="rounded-xl border border-amber-400/35 bg-amber-950/40 p-4 text-sm text-amber-100">
              <strong className="font-semibold">OCR Uncertainty:</strong> {result.uncertainty.join(' ')}
            </div>
          )}

          {result.paragraphs.length > 0 ? (
            <div className="space-y-3">
              {result.paragraphs.map((p, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#0B1914] border border-[#A7F3C5]/14 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="space-y-1 flex-1">
                    {p.heading && <p className="text-sm font-semibold text-[#A7F3C5]">{p.heading}</p>}
                    <p dir="auto" className="text-base text-[#F7FAF8] leading-relaxed font-mono">{p.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speak(`${p.heading ? p.heading + '. ' : ''}${p.text}`)}
                    aria-label={`Read paragraph ${idx + 1} aloud`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#A7F3C5]/25 text-xs font-medium text-[#A7F3C5] hover:bg-[#164B38] whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Read
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-base text-[#F7FAF8] whitespace-pre-wrap font-mono leading-relaxed bg-[#0B1914] p-4 rounded-xl">
              {result.fullText || 'No legible text was detected in this image.'}
            </p>
          )}

          {result.warnings.length > 0 && (
            <p className="text-sm text-amber-200">Note: {result.warnings.join(' ')}</p>
          )}

          <ResultActionsBar
            textToSpeak={result.fullText || result.summary}
            onSaveMemory={() => {
              void saveMemory(user?.uid || null, {
                label: result.documentType || 'Saved Document',
                description: result.summary || result.fullText.slice(0, 900),
                category: 'document',
                locationNote: '',
              })
                .then(() => {
                  setSavedMsg('Saved document summary to Saved Memory.');
                  announce('Document summary saved.');
                })
                .catch(() => setSavedMsg('Could not save right now.'));
            }}
          />
          {savedMsg && <p className="text-sm text-[#A7F3C5]">{savedMsg}</p>}
        </article>
      )}

      {transformed && (
        <article className="perceva-surface rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-[#A7F3C5]">{transformed.label}</h3>
          <p dir="auto" className="text-base text-[#F7FAF8] leading-relaxed whitespace-pre-wrap">{transformed.data.result}</p>
          {transformed.data.keyFacts.length > 0 && (
            <ul className="list-disc list-inside text-sm text-[#A6B1AB] space-y-1">
              {transformed.data.keyFacts.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          )}
          <ResultActionsBar textToSpeak={transformed.data.result} />
        </article>
      )}
    </div>
  );
};
