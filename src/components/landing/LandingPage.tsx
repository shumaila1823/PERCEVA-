import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Play, ShieldCheck, Square, Volume2 } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { AppRoute, HERO_IRIS_IMAGE, SAMPLE_IMAGES } from '../../types/perceva';
import { PercevaMark } from '../common/PercevaMark';
import { SafeImage } from '../common/SafeImage';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
}

type DemoKey = 'vision' | 'reading' | 'object';

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const { speak, stop, isSpeaking, prefs } = useAccessibility();
  const [activeDemo, setActiveDemo] = useState<DemoKey>('vision');

  const demoEntries: Array<{ key: DemoKey; label: string; route: AppRoute; title: string; prompt: string }> = [
    {
      key: 'vision',
      label: 'Scene Understanding',
      route: 'vision',
      title: 'Surroundings described clearly',
      prompt: 'Perceva, what is in front of me?',
    },
    {
      key: 'reading',
      label: 'Smart Reading',
      route: 'reading',
      title: 'Printed schedules read aloud',
      prompt: 'Read the paper and tell me when the meeting is.',
    },
    {
      key: 'object',
      label: 'Object Identification',
      route: 'identify',
      title: 'Everyday items explained simply',
      prompt: 'What is this object and where is the handle?',
    },
  ];

  const currentDemo = demoEntries.find((d) => d.key === activeDemo) || demoEntries[0];
  const currentSample = SAMPLE_IMAGES[activeDemo];

  return (
    <div className="min-h-screen bg-[#10251D] text-[#F7FAF8]">
      <a
        href="#landing-main"
        className="sr-only-focusable fixed top-3 left-3 z-50 px-4 py-2 rounded-lg bg-[#A7F3C5] text-[#0B1914] font-semibold"
      >
        Skip to main content
      </a>

      {/* Strict 3-zone top bar contract */}
      <header className="sticky top-0 z-40 border-b border-[#A7F3C5]/12 bg-[#10251D]/92 backdrop-blur-md">
        <div className="mx-auto max-w-[1280px] flex items-center justify-between gap-8 px-6 h-16">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-display text-lg font-bold tracking-tight text-[#F7FAF8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            PERCEVA
          </button>

          <nav aria-label="Primary sections" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A6B1AB]">
            <a href="#about" className="hover:text-[#F7FAF8] transition-colors whitespace-nowrap shrink-0">
              About
            </a>
            <a href="#capabilities" className="hover:text-[#F7FAF8] transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#how-it-works" className="hover:text-[#F7FAF8] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#privacy" className="hover:text-[#F7FAF8] transition-colors whitespace-nowrap shrink-0">
              Privacy
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="px-4 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start Experiencing
          </button>
        </div>
      </header>

      <main id="landing-main">
        {/* Hero Section */}
        <section className="perceva-hero-grid relative overflow-hidden border-b border-[#A7F3C5]/10">
          <div className="mx-auto max-w-[1280px] px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-sm font-medium text-[#A7F3C5]">
                AI Accessibility &amp; Assistive Intelligence
              </p>
              <h1 className="font-display text-[clamp(2.4rem,4.4vw,4rem)] font-semibold leading-[1.06] tracking-tight text-[#F7FAF8]">
                Experience More Than You See.
              </h1>
              <p className="text-base sm:text-lg text-[#A6B1AB] leading-relaxed max-w-[54ch]">
                Meet PERCEVA, your intelligent accessibility companion. Understand your surroundings, read the world, recognize everyday objects, and interact naturally with AI.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#18A874] text-[#0B1914] text-base font-semibold hover:bg-[#28C58B] transition-colors whitespace-nowrap cursor-pointer min-h-[48px]"
                >
                  Start Experiencing
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href="#demonstration"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[#A7F3C5]/28 text-[#F7FAF8] text-base font-medium hover:bg-white/5 transition-colors whitespace-nowrap min-h-[48px]"
                >
                  Explore PERCEVA
                </a>
              </div>
              <p className="text-xs text-[#A6B1AB] pt-1">
                Voice-first interface · Keyboard &amp; screen reader ready · English &amp; Urdu · Guest mode available
              </p>
            </div>

            <div className="lg:col-span-6">
              <motion.div
                initial={prefs.reducedMotion ? false : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-[#A7F3C5]/25 bg-[#0B1914] shadow-[0_30px_80px_-30px_rgba(24,168,116,0.4)]"
              >
                <SafeImage
                  src={HERO_IRIS_IMAGE}
                  alt="Abstract concentric emerald glass optical aperture representing PERCEVA assistive perception"
                  fallbackLabel="PERCEVA optical perception visual"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B1914]/75 via-transparent to-transparent"
                />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                  <p className="text-sm text-[#F7FAF8]/92 max-w-[40ch] leading-snug">
                    Point your camera, speak naturally, and receive calm, grounded descriptions read aloud.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      isSpeaking
                        ? stop()
                        : speak(
                            'Welcome to PERCEVA. Experience more than you see. Select Start Experiencing to open the voice-first accessibility dashboard.'
                          )
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#121816]/90 border border-[#A7F3C5]/35 text-sm font-medium text-[#A7F3C5] hover:bg-[#164B38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isSpeaking ? (
                      <>
                        <Square className="h-3.5 w-3.5" aria-hidden="true" />
                        Stop
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Hear Intro
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Interactive Demonstration Section */}
        <section id="demonstration" className="mx-auto max-w-[1280px] px-6 py-20 lg:py-24 border-b border-[#A7F3C5]/10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="space-y-3 max-w-2xl">
              <p className="text-sm font-medium text-[#A7F3C5]">Interactive Sample Demonstration</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
                See and hear how PERCEVA responds
              </h2>
              <p className="text-[#A6B1AB] text-base">
                The examples below are clearly labeled sample previews. Open any module to analyze your own camera frame or uploaded photo live.
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Sample demonstrations"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#121816] border border-[#A7F3C5]/15"
            >
              {demoEntries.map((entry) => (
                <button
                  key={entry.key}
                  type="button"
                  role="tab"
                  aria-selected={activeDemo === entry.key}
                  onClick={() => setActiveDemo(entry.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    activeDemo === entry.key
                      ? 'bg-[#164B38] text-[#F7FAF8]'
                      : 'text-[#A6B1AB] hover:text-[#F7FAF8]'
                  }`}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeDemo}
              initial={prefs.reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefs.reducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
            >
              <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#A7F3C5]/22 bg-[#0B1914] aspect-[4/3] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.65)]">
                <SafeImage
                  src={currentSample.url}
                  alt={currentSample.alt}
                  fallbackLabel={currentSample.label}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-5 perceva-surface-elevated rounded-2xl p-7 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <p className="text-xs font-medium text-[#A7F3C5]">
                    Sample Preview · Not a live camera scan
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#F7FAF8]">
                    {currentDemo.title}
                  </h3>

                  <div className="space-y-2 pt-3 border-t border-[#A7F3C5]/14">
                    <p className="text-xs text-[#A6B1AB]">Example spoken question</p>
                    <p className="text-base text-[#F7FAF8] font-medium">
                      &ldquo;{currentDemo.prompt}&rdquo;
                    </p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[#A7F3C5]/14">
                    <p className="text-xs text-[#A6B1AB]">Sample spoken response</p>
                    <p className="text-base text-[#D7FAE5] leading-relaxed">
                      &ldquo;{currentSample.demoCaption}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#A7F3C5]/14">
                  <button
                    type="button"
                    onClick={() => speak(currentSample.demoCaption)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Listen to Sample
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(currentDemo.route)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/28 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
                  >
                    Try Live Module
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </section>

        {/* What is PERCEVA & Why Accessibility Matters */}
        <section id="about" className="mx-auto max-w-[1280px] px-6 py-20 lg:py-24 border-b border-[#A7F3C5]/10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-sm font-medium text-[#A7F3C5]">What is PERCEVA</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
                A calm visual companion built around voice and clarity
              </h2>
              <p className="text-[#A6B1AB] leading-relaxed text-base max-w-[60ch]">
                PERCEVA combines multimodal vision, structured document reading, everyday object and currency recognition, and conversational speech inside one accessible interface. It is designed so people who are blind or have low vision can inspect printed schedules, identify household items, or ask questions about a room at their own pace.
              </p>
            </div>

            <div className="lg:col-span-6 space-y-4 lg:pt-8">
              <p className="text-sm font-medium text-[#A7F3C5]">Why accessibility matters</p>
              <p className="text-[#F7FAF8] text-lg leading-relaxed">
                Everyday visual information—menus, medicine labels, meeting notices, room layouts, and banknotes—shapes independence.
              </p>
              <p className="text-[#A6B1AB] leading-relaxed text-base">
                Too many tools treat accessibility as an afterthought. PERCEVA prioritizes screen-reader semantics, full keyboard operation, high-contrast display options, adjustable Urdu and English speech output, and honest uncertainty reporting whenever an image is blurry or incomplete.
              </p>
            </div>
          </div>
        </section>

        {/* How PERCEVA Works */}
        <section id="how-it-works" className="mx-auto max-w-[1280px] px-6 py-20 lg:py-24 border-b border-[#A7F3C5]/10">
          <div className="space-y-3 mb-12 max-w-2xl">
            <p className="text-sm font-medium text-[#A7F3C5]">How It Works</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Three straightforward steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                num: '01. Capture or Ask',
                body: 'Open your device camera, upload a photo, or press the central microphone button to speak a question in English or Urdu.',
              },
              {
                num: '02. Grounded Analysis',
                body: 'PERCEVA processes the image through server-side multimodal AI, separating visible facts from uncertainty and avoiding invented details.',
              },
              {
                num: '03. Listen & Follow Up',
                body: 'Results appear in high-contrast reading layouts and are read aloud with pause, resume, slower repeat, and follow-up question controls.',
              },
            ].map((step) => (
              <div key={step.num} className="pt-6 border-t border-[#A7F3C5]/22 space-y-3">
                <h3 className="font-display text-xl font-semibold text-[#F7FAF8]">{step.num}</h3>
                <p className="text-[#A6B1AB] leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Core Capabilities Bento */}
        <section id="capabilities" className="mx-auto max-w-[1280px] px-6 py-20 lg:py-24 border-b border-[#A7F3C5]/10">
          <div className="space-y-3 mb-12 max-w-2xl">
            <p className="text-sm font-medium text-[#A7F3C5]">Core Capabilities</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Built for everyday moments
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                title: 'PERCEVA Vision',
                desc: 'Describe scenes, room layouts, relative positions, visible colors, doors, signs, and objects you ask to locate.',
                route: 'vision' as AppRoute,
                span: 'md:col-span-2',
              },
              {
                title: 'Smart Reading',
                desc: 'Extract text from books, letters, menus, and notices in reading order, then summarize, translate, or listen paragraph by paragraph.',
                route: 'reading' as AppRoute,
                span: '',
              },
              {
                title: 'Object Identification',
                desc: 'Understand household items, electronics, clothing, and packaging with visible details and practical cautions.',
                route: 'identify' as AppRoute,
                span: '',
              },
              {
                title: 'Currency Recognition',
                desc: 'Examine visible banknotes—prioritizing Pakistani Rupee (PKR) with multi-currency support—with explicit recapture and authenticity disclaimers.',
                route: 'currency' as AppRoute,
                span: '',
              },
              {
                title: 'Voice Assistant',
                desc: 'Speak or type naturally in English and Urdu with follow-up context and optional access to your saved notes.',
                route: 'voice' as AppRoute,
                span: '',
              },
              {
                title: 'Live Assistance',
                desc: 'Controlled snapshot updates every few seconds when you explicitly start a session, skipping duplicate frames and pausing instantly.',
                route: 'live' as AppRoute,
                span: '',
              },
              {
                title: 'Navigation Support & Personal Memory',
                desc: 'Optional location-based nearby landmark lookup from OpenStreetMap, plus private consent-based object and location notes.',
                route: 'navigate' as AppRoute,
                span: 'md:col-span-2',
              },
            ].map((cap) => (
              <button
                key={cap.title}
                type="button"
                onClick={() => onNavigate(cap.route)}
                className={`${cap.span} text-left perceva-surface rounded-2xl p-7 hover:border-[#A7F3C5]/38 hover:bg-[#172420] transition-colors flex flex-col justify-between gap-6 cursor-pointer`}
              >
                <div className="space-y-2.5">
                  <h3 className="font-display text-xl font-semibold text-[#F7FAF8]">{cap.title}</h3>
                  <p className="text-[#A6B1AB] text-sm sm:text-base leading-relaxed">{cap.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A7F3C5]">
                  Open module
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Real-World Use Cases & Privacy */}
        <section id="privacy" className="mx-auto max-w-[1280px] px-6 py-20 lg:py-24 border-b border-[#A7F3C5]/10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-[#A7F3C5]">Real-World Use Cases</p>
                <h2 className="font-display text-3xl font-semibold tracking-tight">
                  Practical help across home, work, and errands
                </h2>
              </div>
              <ul className="divide-y divide-[#A7F3C5]/12 text-[#A6B1AB]">
                <li className="py-4">
                  <span className="text-[#F7FAF8] font-medium block">Checking mail and printed schedules</span>
                  Read appointment dates, headings, and meeting notes in clear reading order without altering numbers.
                </li>
                <li className="py-4">
                  <span className="text-[#F7FAF8] font-medium block">Finding items on a desk or shelf</span>
                  Ask whether a notebook, charger, mug, or glass is visible near the edge before reaching.
                </li>
                <li className="py-4">
                  <span className="text-[#F7FAF8] font-medium block">Sorting everyday banknotes</span>
                  Hold a single clear banknote under good light to hear its likely currency and visible identifying details.
                </li>
                <li className="py-4">
                  <span className="text-[#F7FAF8] font-medium block">Remembering where belongings are kept</span>
                  Save private text notes such as where keys, medication organizers, or laptops are stored.
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6 perceva-surface rounded-2xl p-8 space-y-6">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 text-[#A7F3C5]" aria-hidden="true" />
                <h2 className="font-display text-2xl font-semibold text-[#F7FAF8]">
                  Privacy &amp; Responsible AI
                </h2>
              </div>
              <div className="space-y-4 text-sm sm:text-base text-[#A6B1AB] leading-relaxed">
                <p>
                  <strong className="text-[#F7FAF8]">Explicit permissions only:</strong> Camera, microphone, and location access activate strictly when you choose to start them.
                </p>
                <p>
                  <strong className="text-[#F7FAF8]">No automatic image storage:</strong> PERCEVA never stores raw camera photos in your cloud database. Activity history saves text summaries only when you turn it on.
                </p>
                <p>
                  <strong className="text-[#F7FAF8]">Honest safety boundaries:</strong> AI cannot verify banknote authenticity, confirm a street crossing is safe, identify unknown people, or replace a white cane, guide dog, mobility training, or human assistance.
                </p>
                <p>
                  <strong className="text-[#F7FAF8]">Accessibility-first design:</strong> Built with semantic landmarks, live screen-reader announcements, keyboard focus visibility, high-contrast colors, large text scaling, and reduced-motion compliance.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="mx-auto max-w-[1280px] px-6 py-20 lg:py-24 text-center space-y-6">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight mx-auto max-w-2xl">
            Ready to try PERCEVA with voice, camera, or keyboard?
          </h2>
          <p className="text-[#A6B1AB] max-w-xl mx-auto">
            Start right away in Guest Mode, or sign in with Google to sync your accessibility preferences, saved memories, and contacts across devices.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#18A874] text-[#0B1914] text-base font-semibold hover:bg-[#28C58B] transition-colors whitespace-nowrap cursor-pointer min-h-[48px]"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[#A7F3C5]/28 text-[#F7FAF8] text-base font-medium hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer min-h-[48px]"
            >
              Accessibility Settings
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#A7F3C5]/12 bg-[#0B1914]">
        <div className="mx-auto max-w-[1280px] px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-[#A6B1AB]">
          <div className="flex items-center gap-3">
            <PercevaMark className="h-8 w-8 shrink-0" />
            <div className="space-y-0.5">
              <p className="font-display font-semibold text-[#F7FAF8]">PERCEVA</p>
              <p className="text-xs text-[#A6B1AB]">Experience More Than You See.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-[#F7FAF8] cursor-pointer">
              Dashboard
            </button>
            <button type="button" onClick={() => onNavigate('settings')} className="hover:text-[#F7FAF8] cursor-pointer">
              Accessibility
            </button>
            <button type="button" onClick={() => onNavigate('emergency')} className="hover:text-[#F7FAF8] cursor-pointer">
              Emergency Info
            </button>
            <button type="button" onClick={() => onNavigate('profile')} className="hover:text-[#F7FAF8] cursor-pointer">
              Profile &amp; Privacy
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
