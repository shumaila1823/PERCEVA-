import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Eye,
  History,
  Mic,
  ScanSearch,
  Square,
  Volume2,
  Wallet,
} from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { useAuth } from '../../hooks/useAuth';
import { listHistory } from '../../services/firestoreService';
import {
  isSpeechRecognitionSupported,
  RecognitionController,
  startSpeechRecognition,
} from '../../services/speech';
import { AppRoute, HistoryEntry } from '../../types/perceva';
import { PerceptionRing, SoundWaveBars } from '../common/PerceptionRing';

interface DashboardViewProps {
  onNavigate: (route: AppRoute, initialPrompt?: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { prefs, speak, stop, isSpeaking, announce, haptic } = useAccessibility();
  const { user } = useAuth();
  const recRef = useRef<RecognitionController | null>(null);
  const stoppingRef = useRef(false);

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [recentHistory, setRecentHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    listHistory(user?.uid || null)
      .then((items) => {
        if (!cancelled) setRecentHistory(items.slice(0, 4));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      recRef.current?.stop();
    };
  }, [user]);

  const greeting =
    prefs.language === 'ur'
      ? 'السلام علیکم! میں پرسیوا ہوں۔ آج میں دنیا کو سمجھنے میں آپ کی کیا مدد کر سکتا ہوں؟'
      : "Hello! I'm PERCEVA. How can I help you experience the world today?";

  const routeFromTranscript = (text: string) => {
    const low = text.toLowerCase();
    if (/read|paper|document|book|menu|پڑھو|کاغذ/.test(low)) {
      onNavigate('reading');
      return;
    }
    if (/currency|money|note|rupee|pkr|نوٹ|پیسے|روپے/.test(low)) {
      onNavigate('currency');
      return;
    }
    if (/identify|what is this|mug|product|bottle|پہچان/.test(low)) {
      onNavigate('identify');
      return;
    }
    if (/live|around me|changing|لائیو/.test(low)) {
      onNavigate('live');
      return;
    }
    if (/front of me|surroundings|room|door|scene|سامنے|کمرہ/.test(low)) {
      onNavigate('vision');
      return;
    }
    if (/navigate|direction|nearby|location|راستہ/.test(low)) {
      onNavigate('navigate');
      return;
    }
    if (/remember|memory|save|یاد/.test(low)) {
      onNavigate('memory');
      return;
    }
    if (/setting|contrast|speed|voice|سیٹنگ/.test(low)) {
      onNavigate('settings');
      return;
    }
    onNavigate('voice', text);
  };

  const toggleMic = () => {
    setMicError(null);
    if (listening) {
      stoppingRef.current = true;
      recRef.current?.stop();
      recRef.current = null;
      setListening(false);
      haptic(20);
      if (transcript.trim()) {
        routeFromTranscript(transcript.trim());
      }
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setMicError('Voice recognition is not supported in this browser. Select "Type a Question Instead" below to chat with PERCEVA.');
      announce('Voice recognition unavailable. Use text input in Voice Assistant.', 'assertive');
      return;
    }
    stoppingRef.current = false;
    setTranscript('');
    setListening(true);
    haptic([25, 30, 25]);
    announce('Listening. Speak your request, then select Stop.');

    recRef.current = startSpeechRecognition({
      language: prefs.language,
      onTranscript: (text, isFinal) => {
        setTranscript(text);
        if (isFinal && !stoppingRef.current) {
          stoppingRef.current = true;
          recRef.current?.stop();
          recRef.current = null;
          setListening(false);
          routeFromTranscript(text);
        }
      },
      onError: (msg) => {
        if (!stoppingRef.current) {
          setMicError(msg);
          announce(msg, 'assertive');
        }
        recRef.current = null;
        setListening(false);
      },
      onEnd: () => {
        recRef.current = null;
        setListening(false);
      },
    });
  };

  const actions: Array<{
    title: string;
    subtitle: string;
    route: AppRoute;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  }> = [
    {
      title: 'Explore My Surroundings',
      subtitle: 'Capture a photo for a clear scene description',
      route: 'vision',
      icon: Eye,
    },
    {
      title: 'Read Something',
      subtitle: 'Extract text from pages, letters, signs, and labels',
      route: 'reading',
      icon: BookOpen,
    },
    {
      title: 'Identify an Object',
      subtitle: 'Recognize everyday items, products, and details',
      route: 'identify',
      icon: ScanSearch,
    },
    {
      title: 'Recognize Currency',
      subtitle: 'Check Pakistani Rupee (PKR) or other banknotes',
      route: 'currency',
      icon: Wallet,
    },
    {
      title: 'Describe an Environment',
      subtitle: 'Start controlled live snapshot updates',
      route: 'live',
      icon: Activity,
    },
    {
      title: 'Ask PERCEVA',
      subtitle: 'Open natural voice and text conversation',
      route: 'voice',
      icon: Mic,
    },
    {
      title: 'Navigation Support',
      subtitle: 'Explore nearby mapped landmarks with consent',
      route: 'navigate',
      icon: Compass,
    },
    {
      title: 'My Recent Activities',
      subtitle: 'Review saved summaries, profile, and privacy',
      route: 'profile',
      icon: History,
    },
  ];

  return (
    <div className="space-y-10">
      {/* Voice-First Hero Panel */}
      <section className="perceva-orb-stage rounded-3xl p-6 sm:p-10 flex flex-col items-center text-center space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-[#A7F3C5]">Voice-First Dashboard</p>
          <h2 dir="auto" className="font-display text-2xl sm:text-3xl font-semibold text-[#F7FAF8] leading-snug">
            {greeting}
          </h2>
        </div>

        <PerceptionRing active={listening || isSpeaking} mode={listening ? 'listening' : isSpeaking ? 'speaking' : 'idle'} size="lg">
          <button
            type="button"
            onClick={toggleMic}
            aria-pressed={listening}
            aria-label={listening ? 'Stop listening' : 'Start voice microphone'}
            className={`h-28 w-28 sm:h-32 sm:w-32 rounded-full flex flex-col items-center justify-center gap-1.5 font-semibold transition-colors cursor-pointer shadow-lg ${
              listening
                ? 'bg-[#A7F3C5] text-[#0B1914]'
                : 'bg-[#18A874] text-[#0B1914] hover:bg-[#28C58B]'
            }`}
          >
            {listening ? <Square className="h-8 w-8" aria-hidden="true" /> : <Mic className="h-9 w-9" aria-hidden="true" />}
            <span className="text-sm">{listening ? 'Stop' : 'Speak'}</span>
          </button>
        </PerceptionRing>

        <div className="space-y-2">
          <div className="flex items-center justify-center gap-3">
            <SoundWaveBars active={listening || isSpeaking} label={listening ? 'Listening for voice' : isSpeaking ? 'PERCEVA speaking' : 'Microphone ready'} />
            <span className="text-sm font-medium text-[#F7FAF8]">
              {listening ? 'Listening now...' : isSpeaking ? 'Speaking response...' : 'Microphone ready'}
            </span>
          </div>
          {transcript && (
            <p className="text-sm text-[#D7FAE5] max-w-lg">
              Heard: &ldquo;{transcript}&rdquo;
            </p>
          )}
          {micError && (
            <p role="alert" className="text-sm text-amber-200 max-w-lg">
              {micError}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => speak(greeting)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/25 text-sm font-medium text-[#F7FAF8] hover:bg-white/5 transition-colors cursor-pointer min-h-[44px]"
          >
            <Volume2 className="h-4 w-4 text-[#A7F3C5]" aria-hidden="true" />
            Hear Greeting
          </button>
          <button
            type="button"
            onClick={() => onNavigate('voice')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/25 text-sm font-medium text-[#A7F3C5] hover:bg-[#164B38] transition-colors cursor-pointer min-h-[44px]"
          >
            Type a Question Instead
          </button>
          {(listening || isSpeaking) && (
            <button
              type="button"
              onClick={() => {
                recRef.current?.stop();
                setListening(false);
                stop();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-400/50 text-sm font-medium text-amber-100 hover:bg-amber-950/50 transition-colors cursor-pointer min-h-[44px]"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              Stop Everything
            </button>
          )}
        </div>
      </section>

      {/* Large Functional Action Cards */}
      <section aria-label="Quick actions" className="space-y-4">
        <h3 className="font-display text-xl font-semibold text-[#F7FAF8]">Choose an assistive tool</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.title}
                type="button"
                onClick={() => onNavigate(action.route)}
                className="group perceva-surface rounded-2xl p-6 text-left hover:bg-[#182722] hover:border-[#A7F3C5]/40 transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-5 cursor-pointer min-h-[148px]"
              >
                <div className="h-11 w-11 rounded-xl bg-[#164B38] border border-[#A7F3C5]/25 flex items-center justify-center group-hover:bg-[#1B5B44] transition-colors">
                  <Icon className="h-5 w-5 text-[#A7F3C5]" aria-hidden />
                </div>
                <div className="space-y-1">
                  <p className="font-display text-base font-semibold text-[#F7FAF8] leading-snug">
                    {action.title}
                  </p>
                  <p className="text-sm text-[#A6B1AB] leading-snug">{action.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Activities Preview */}
      <section aria-label="Recent activities" className="perceva-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-lg font-semibold text-[#F7FAF8]">Recent Activities</h3>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="text-sm font-medium text-[#A7F3C5] hover:underline cursor-pointer"
          >
            View all &amp; privacy
          </button>
        </div>

        {recentHistory.length === 0 ? (
          <p className="text-sm text-[#A6B1AB] leading-relaxed">
            {prefs.saveHistory
              ? 'No saved activity summaries yet. Results you analyze will appear here as text-only summaries.'
              : 'History saving is currently off for your privacy. You can enable consent-based text summaries in Accessibility Settings.'}
          </p>
        ) : (
          <ul className="divide-y divide-[#A7F3C5]/12">
            {recentHistory.map((item) => (
              <li key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F7FAF8] truncate">{item.title}</p>
                  <p className="text-xs text-[#A6B1AB] line-clamp-1">{item.summary}</p>
                </div>
                <span className="text-xs text-[#A6B1AB] tabular-nums shrink-0">
                  {new Date(item.createdAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
