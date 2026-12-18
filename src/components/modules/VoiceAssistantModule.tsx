import React, { useEffect, useRef, useState } from 'react';
import { Mic, RotateCcw, Send, Square, Trash2, Upload, Volume2, X } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { listMemories } from '../../services/firestoreService';
import { PreparedImage, prepareImageFile } from '../../services/image';
import {
  isSpeechRecognitionSupported,
  RecognitionController,
  startSpeechRecognition,
} from '../../services/speech';
import { ChatMessage, MemoryItem } from '../../types/perceva';
import { SoundWaveBars } from '../common/PerceptionRing';

interface VoiceAssistantModuleProps {
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
}

export const VoiceAssistantModule: React.FC<VoiceAssistantModuleProps> = ({
  initialPrompt,
  onConsumeInitialPrompt,
}) => {
  const { prefs, speak, stop, repeatLast, isSpeaking, announce, recordHistoryIfConsented, haptic } =
    useAccessibility();
  const { user } = useAuth();
  const recRef = useRef<RecognitionController | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [attachedImage, setAttachedImage] = useState<PreparedImage | null>(null);
  const [useMemoryContext, setUseMemoryContext] = useState(false);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [listening, setListening] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listMemories(user?.uid || null)
      .then(setMemories)
      .catch(() => {});
    return () => recRef.current?.stop();
  }, [user]);

  const sendMessage = async (textOverride?: string) => {
    const clean = (textOverride ?? input).trim();
    if (!clean || sending) return;
    setError(null);
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: new Date().toLocaleTimeString(),
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const memoryContext = useMemoryContext
        ? memories.slice(0, 10).map((m) => ({
            label: m.label,
            description: m.description,
            locationNote: m.locationNote,
          }))
        : undefined;

      const res = await api.chatAssistant({
        messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
        language: prefs.language,
        memoryContext,
        imageBase64: attachedImage?.base64,
        mimeType: attachedImage?.mimeType,
      });

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      speak(res.reply);
      await recordHistoryIfConsented('voice', clean.slice(0, 80), res.reply);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach PERCEVA assistant.';
      setError(msg);
      announce(msg, 'assertive');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      void sendMessage(initialPrompt);
      onConsumeInitialPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  const toggleMic = () => {
    setError(null);
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setError('Speech recognition is not supported in this browser. Please type your message below.');
      return;
    }
    setListening(true);
    haptic(25);
    recRef.current = startSpeechRecognition({
      language: prefs.language,
      onTranscript: (text, isFinal) => {
        setInput(text);
        if (isFinal) {
          setListening(false);
          recRef.current?.stop();
          void sendMessage(text);
        }
      },
      onError: (msg) => {
        setError(msg);
        setListening(false);
        announce(msg, 'assertive');
      },
      onEnd: () => setListening(false),
    });
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const prepared = await prepareImageFile(file);
      setAttachedImage(prepared);
      announce('Photo attached for your next question.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not attach image.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm text-[#A7F3C5] font-medium">PERCEVA Voice · Natural Conversation</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold">Speak or type naturally</h2>
          <p className="text-sm text-[#A6B1AB]">
            Language: {prefs.language === 'ur' ? 'Urdu (اردو)' : 'English'} · Attach an optional photo or include your saved memory notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => repeatLast(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#A7F3C5]/25 text-sm text-[#F7FAF8] hover:bg-white/5 cursor-pointer min-h-[40px]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Repeat Slowly
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                stop();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/15 text-sm text-[#A6B1AB] hover:text-[#F7FAF8] cursor-pointer min-h-[40px]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Clear Chat
            </button>
          )}
        </div>
      </div>

      {/* Conversation Transcript */}
      <section
        aria-label="Conversation history"
        aria-live="polite"
        className="perceva-surface rounded-2xl p-5 sm:p-6 min-h-[300px] max-h-[460px] overflow-y-auto space-y-4"
      >
        {messages.length === 0 ? (
          <div className="py-8 text-center space-y-4">
            <p className="text-base text-[#F7FAF8]">Try asking PERCEVA:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {[
                'Explain what I can do with PERCEVA.',
                'Explain this in Urdu: Meeting on Monday at 10 AM.',
                'Where did I save my notes?',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="px-4 py-2 rounded-xl border border-[#A7F3C5]/22 text-sm text-[#A7F3C5] hover:bg-[#164B38] transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl p-4 space-y-2 ${
                msg.role === 'user'
                  ? 'bg-[#164B38]/65 ml-auto max-w-[85%] border border-[#A7F3C5]/20'
                  : 'bg-[#0B1914] mr-auto max-w-[90%] border border-[#A7F3C5]/14'
              }`}
            >
              <div className="flex items-center justify-between gap-4 text-xs text-[#A6B1AB]">
                <span className="font-medium text-[#A7F3C5]">
                  {msg.role === 'user' ? 'You' : 'PERCEVA'}
                </span>
                <span className="tabular-nums">{msg.timestamp}</span>
              </div>
              <p dir="auto" className="text-base text-[#F7FAF8] leading-relaxed whitespace-pre-wrap">{msg.text}</p>
              {msg.role === 'assistant' && (
                <button
                  type="button"
                  onClick={() => speak(msg.text)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A7F3C5] hover:underline cursor-pointer pt-1"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Read aloud
                </button>
              )}
            </div>
          ))
        )}
      </section>

      {error && (
        <div role="alert" className="rounded-2xl border border-amber-400/40 bg-amber-950/50 p-4 text-sm text-amber-100">
          {error}
        </div>
      )}

      {/* Composer */}
      <section className="perceva-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2.5 text-sm text-[#A6B1AB] cursor-pointer">
            <input
              type="checkbox"
              checked={useMemoryContext}
              onChange={(e) => setUseMemoryContext(e.target.checked)}
              className="h-4 w-4 accent-[#18A874]"
            />
            Share my Saved Memory notes ({memories.length}) in this chat
          </label>
          <div className="flex items-center gap-2">
            <SoundWaveBars active={listening || isSpeaking} />
            <span className="text-xs text-[#A6B1AB]">
              {listening ? 'Listening...' : isSpeaking ? 'Speaking...' : sending ? 'Thinking...' : 'Ready'}
            </span>
          </div>
        </div>

        {attachedImage && (
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#0B1914] border border-[#A7F3C5]/20">
            <img
              src={attachedImage.previewUrl}
              alt="Attached image for assistant context"
              className="h-12 w-12 rounded-lg object-cover"
            />
            <span className="text-sm text-[#F7FAF8] flex-1 truncate">Image attached for context</span>
            <button
              type="button"
              onClick={() => setAttachedImage(null)}
              aria-label="Remove attached image"
              className="p-2 rounded-lg hover:bg-white/10 text-[#A6B1AB] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <button
            type="button"
            onClick={toggleMic}
            aria-pressed={listening}
            aria-label={listening ? 'Stop voice input' : 'Start voice input'}
            className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer min-h-[48px] ${
              listening
                ? 'bg-[#A7F3C5] text-[#0B1914]'
                : 'bg-[#164B38] border border-[#A7F3C5]/35 text-[#F7FAF8] hover:bg-[#1B5B44]'
            }`}
          >
            {listening ? <Square className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
            {listening ? 'Stop' : 'Speak'}
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label="Attach photo"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-3 rounded-xl border border-[#A7F3C5]/25 text-[#F7FAF8] hover:bg-white/5 cursor-pointer min-h-[48px]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic" className="sr-only" onChange={(e) => void handleImagePick(e)} />

          <label htmlFor="voice-text-input" className="sr-only">
            Type a message for PERCEVA
          </label>
          <input
            id="voice-text-input"
            type="text"
            dir="auto"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              prefs.language === 'ur'
                ? 'یہاں اپنا سوال لکھیں یا مائیک بٹن دبائیں...'
                : 'Type your question or press Speak...'
            }
            className="flex-1 rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-4 py-3 text-base text-[#F7FAF8] placeholder:text-[#A6B1AB]/70 min-h-[48px]"
          />

          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] disabled:opacity-45 cursor-pointer whitespace-nowrap min-h-[48px]"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      </section>
    </div>
  );
};
