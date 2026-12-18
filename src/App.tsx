import { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LandingPage } from './components/landing/LandingPage';
import { AppShell } from './components/layout/AppShell';
import { CurrencyModule } from './components/modules/CurrencyModule';
import { DashboardView } from './components/modules/DashboardView';
import { EmergencyModule } from './components/modules/EmergencyModule';
import { IdentifyModule } from './components/modules/IdentifyModule';
import { LiveAssistModule } from './components/modules/LiveAssistModule';
import { MemoryModule } from './components/modules/MemoryModule';
import { NavigateModule } from './components/modules/NavigateModule';
import { ProfileModule } from './components/modules/ProfileModule';
import { ReadingModule } from './components/modules/ReadingModule';
import { SettingsModule } from './components/modules/SettingsModule';
import { VisionModule } from './components/modules/VisionModule';
import { VoiceAssistantModule } from './components/modules/VoiceAssistantModule';
import { AccessibilityProvider, useAccessibility } from './hooks/useAccessibility';
import { AuthProvider } from './hooks/useAuth';
import { AppRoute } from './types/perceva';

function PercevaRouter() {
  const { prefs, stop, repeatLast } = useAccessibility();
  const [route, setRoute] = useState<AppRoute>('home');
  const [voicePrompt, setVoicePrompt] = useState<string | undefined>(undefined);

  const navigate = (nextRoute: AppRoute, initialPrompt?: string) => {
    setVoicePrompt(initialPrompt);
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: prefs.reducedMotion ? 'auto' : 'smooth' });
  };

  // Global accessibility keyboard shortcuts: Alt+S stop audio, Alt+R repeat slowly, Alt+D dashboard
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 's') {
        e.preventDefault();
        stop();
      } else if (key === 'r') {
        e.preventDefault();
        repeatLast(true);
      } else if (key === 'd') {
        e.preventDefault();
        navigate('dashboard');
      } else if (key === 'h') {
        e.preventDefault();
        navigate('home');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stop, repeatLast, prefs.reducedMotion]);

  return (
    <MotionConfig reducedMotion={prefs.reducedMotion ? 'always' : 'user'}>
      {route === 'home' ? (
        <LandingPage onNavigate={navigate} />
      ) : (
        <AppShell activeRoute={route} onNavigate={navigate}>
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={prefs.reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefs.reducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {route === 'dashboard' && <DashboardView onNavigate={navigate} />}
              {route === 'vision' && <VisionModule />}
              {route === 'live' && <LiveAssistModule />}
              {route === 'reading' && <ReadingModule />}
              {route === 'identify' && <IdentifyModule />}
              {route === 'currency' && <CurrencyModule />}
              {route === 'voice' && (
                <VoiceAssistantModule
                  initialPrompt={voicePrompt}
                  onConsumeInitialPrompt={() => setVoicePrompt(undefined)}
                />
              )}
              {route === 'navigate' && <NavigateModule />}
              {route === 'memory' && <MemoryModule />}
              {route === 'emergency' && <EmergencyModule />}
              {route === 'settings' && <SettingsModule />}
              {route === 'profile' && <ProfileModule />}
            </motion.div>
          </AnimatePresence>
        </AppShell>
      )}
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AccessibilityProvider>
          <PercevaRouter />
        </AccessibilityProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
