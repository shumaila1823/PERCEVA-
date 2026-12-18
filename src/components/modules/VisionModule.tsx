import React, { useState } from 'react';
import { AlertTriangle, Eye, Search, Send } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { saveMemory } from '../../services/firestoreService';
import { PreparedImage } from '../../services/image';
import { SAMPLE_IMAGES, SceneAnalysisResult, SceneAskResult } from '../../types/perceva';
import { AccessibleCamera } from '../common/AccessibleCamera';
import { ResultActionsBar } from '../common/ResultActionsBar';

export const VisionModule: React.FC = () => {
  const { prefs, speak, announce, recordHistoryIfConsented } = useAccessibility();
  const { user } = useAuth();

  const [image, setImage] = useState<PreparedImage | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [findTarget, setFindTarget] = useState('');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [askLoading, setAskLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SceneAnalysisResult | null>(null);
  const [answer, setAnswer] = useState<SceneAskResult | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const runAnalysis = async (mode: 'full' | 'main' | 'find') => {
    if (!image) {
      announce('Please capture or upload a photo first.', 'assertive');
      return;
    }
    if (mode === 'find' && !findTarget.trim()) {
      setError('Enter the name of the object you want PERCEVA to look for.');
      return;
    }
    setLoading(true);
    setError(null);
    setSavedNotice(null);
    setAnswer(null);
    try {
      const data = await api.analyzeScene({
        imageBase64: image.base64,
        mimeType: image.mimeType,
        mode,
        target: mode === 'find' ? findTarget.trim() : undefined,
        language: prefs.language,
      });
      setResult(data);
      const spoken = [
        data.description,
        data.warnings.length ? `Caution: ${data.warnings.join(' ')}` : '',
        data.uncertainty.length ? `Uncertainty note: ${data.uncertainty[0]}` : '',
      ]
        .filter(Boolean)
        .join(' ');
      speak(spoken);
      await recordHistoryIfConsented('vision', isSample ? 'Vision (Sample Image)' : 'Scene Description', data.description);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to analyze this image.';
      setError(msg);
      announce(msg, 'assertive');
    } finally {
      setLoading(false);
    }
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image || !question.trim()) return;
    setAskLoading(true);
    setError(null);
    try {
      const data = await api.askScene({
        imageBase64: image.base64,
        mimeType: image.mimeType,
        question: question.trim(),
        previousDescription: result?.description,
        language: prefs.language,
      });
      setAnswer(data);
      speak(data.answer);
      setQuestion('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not answer that question.';
      setError(msg);
      announce(msg, 'assertive');
    } finally {
      setAskLoading(false);
    }
  };

  const handleSaveToMemory = async () => {
    if (!result) return;
    try {
      await saveMemory(user?.uid || null, {
        label: result.environment || 'Saved Scene',
        description: result.description,
        category: 'location',
        locationNote: result.visibleObstacles.join('; '),
      });
      setSavedNotice('Saved as a text note in Saved Memory.');
      announce('Scene description saved to Memory.');
    } catch {
      setSavedNotice('Could not save this note right now.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-[#A7F3C5] font-medium">PERCEVA Vision · Scene Understanding</p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">Understand what is in front of you</h2>
        <p className="text-sm sm:text-base text-[#A6B1AB] max-w-3xl">
          Capture a photo or upload one to hear visible objects, positions, colors, signs, and edges. PERCEVA never claims a path is safe from a single image and does not identify unknown people.
        </p>
      </div>

      <AccessibleCamera
        image={image}
        onImageReady={(prepared, sample) => {
          setImage(prepared);
          setIsSample(sample);
          setResult(null);
          setAnswer(null);
          setError(null);
          setSavedNotice(null);
        }}
        onClearImage={() => {
          setImage(null);
          setResult(null);
          setAnswer(null);
          setError(null);
          setIsSample(false);
        }}
        sampleItem={SAMPLE_IMAGES.vision}
        analyzing={loading}
      />

      {isSample && (
        <p className="text-sm text-[#A7F3C5]">
          Demo Sample Image loaded. Clicking any analyze button below sends this sample image to Gemini for live analysis.
        </p>
      )}

      {/* Analysis Action Controls */}
      <div className="perceva-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!image || loading}
            onClick={() => void runAnalysis('full')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] disabled:opacity-45 transition-colors cursor-pointer min-h-[44px]"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            Describe Everything
          </button>
          <button
            type="button"
            disabled={!image || loading}
            onClick={() => void runAnalysis('main')}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#A7F3C5]/30 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 disabled:opacity-45 transition-colors cursor-pointer min-h-[44px]"
          >
            Describe Main Object
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runAnalysis('find');
          }}
          className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-[#A7F3C5]/12"
        >
          <label htmlFor="find-target" className="sr-only">
            Object to find in the image
          </label>
          <input
            id="find-target"
            type="text"
            value={findTarget}
            onChange={(e) => setFindTarget(e.target.value)}
            placeholder="Find a specific object (e.g., water glass, door, keys)"
            className="flex-1 rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-4 py-2.5 text-sm text-[#F7FAF8] placeholder:text-[#A6B1AB]/70 min-h-[44px]"
          />
          <button
            type="submit"
            disabled={!image || loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/30 text-[#A7F3C5] text-sm font-medium hover:bg-[#164B38] disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Find Object
          </button>
        </form>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-amber-400/40 bg-amber-950/50 p-4 text-sm text-amber-100">
          {error}
        </div>
      )}

      {result && (
        <article aria-label="Scene description result" className="perceva-surface rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#A7F3C5]">
              {result.environment} {isSample ? '· Sample Input' : ''}
            </p>
            <p className="text-lg sm:text-xl text-[#F7FAF8] leading-relaxed font-medium">
              {result.description}
            </p>
          </div>

          {result.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-400/35 bg-amber-950/40 p-4 space-y-1.5">
              <p className="text-sm font-semibold text-amber-200 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                Visible Cautions
              </p>
              <ul className="list-disc list-inside text-sm text-amber-100 space-y-1">
                {result.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {result.objects.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#F7FAF8]">Visible Objects &amp; Positions</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#A7F3C5]/15 text-[#A6B1AB]">
                      <th className="py-2 pr-4 font-medium">Object</th>
                      <th className="py-2 pr-4 font-medium">Position</th>
                      <th className="py-2 font-medium">Visible Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#A7F3C5]/10">
                    {result.objects.map((obj, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 pr-4 font-medium text-[#F7FAF8]">{obj.name}</td>
                        <td className="py-2.5 pr-4 text-[#A7F3C5]">{obj.position}</td>
                        <td className="py-2.5 text-[#A6B1AB]">{obj.colorOrDetail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-2">
            {result.doorsOrSigns.length > 0 && (
              <div>
                <h3 className="font-semibold text-[#F7FAF8] mb-1">Doors, Entrances &amp; Signs</h3>
                <p className="text-[#A6B1AB]">{result.doorsOrSigns.join(' · ')}</p>
              </div>
            )}
            {result.visibleObstacles.length > 0 && (
              <div>
                <h3 className="font-semibold text-[#F7FAF8] mb-1">Visible Edges or Obstacles</h3>
                <p className="text-[#A6B1AB]">{result.visibleObstacles.join(' · ')}</p>
              </div>
            )}
            {result.colors.length > 0 && (
              <div>
                <h3 className="font-semibold text-[#F7FAF8] mb-1">Visible Colors</h3>
                <p className="text-[#A6B1AB]">{result.colors.join(', ')}</p>
              </div>
            )}
            {result.uncertainty.length > 0 && (
              <div>
                <h3 className="font-semibold text-[#F7FAF8] mb-1">Uncertainty &amp; Limits</h3>
                <p className="text-[#A6B1AB]">{result.uncertainty.join(' ')}</p>
              </div>
            )}
          </div>

          <p className="text-xs text-[#A6B1AB]">
            Safety notice: Single-image descriptions cannot detect every hazard or confirm whether a path is safe. Continue using your primary mobility aid.
          </p>

          <ResultActionsBar
            textToSpeak={`${result.description} ${result.warnings.length ? 'Caution: ' + result.warnings.join(' ') : ''}`}
            onSaveMemory={() => void handleSaveToMemory()}
            saveLabel="Save to Memory"
          />

          {savedNotice && <p className="text-sm text-[#A7F3C5]">{savedNotice}</p>}
        </article>
      )}

      {/* Follow-up Question */}
      {image && (
        <section className="perceva-surface rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#F7FAF8]">
            Ask a follow-up question about this image
          </h3>
          <form onSubmit={(e) => void handleAsk(e)} className="flex flex-col sm:flex-row gap-2.5">
            <label htmlFor="vision-question" className="sr-only">
              Question about the image
            </label>
            <input
              id="vision-question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Is there anything near the edge I should be careful about?"
              className="flex-1 rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-4 py-2.5 text-sm text-[#F7FAF8] placeholder:text-[#A6B1AB]/70 min-h-[44px]"
            />
            <button
              type="submit"
              disabled={askLoading || !question.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] disabled:opacity-45 cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {askLoading ? 'Asking...' : 'Ask'}
            </button>
          </form>

          {answer && (
            <div className="pt-3 border-t border-[#A7F3C5]/12 space-y-3">
              <p className="text-base text-[#D7FAE5] leading-relaxed">{answer.answer}</p>
              {answer.uncertainty.length > 0 && (
                <p className="text-xs text-[#A6B1AB]">Note: {answer.uncertainty.join(' ')}</p>
              )}
              <ResultActionsBar textToSpeak={answer.answer} />
            </div>
          )}
        </section>
      )}
    </div>
  );
};
