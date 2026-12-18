import React, { useState } from 'react';
import {
  Activity,
  Bookmark,
  BookOpen,
  Compass,
  Eye,
  Home,
  LayoutDashboard,
  Menu,
  Mic,
  ScanSearch,
  Settings,
  ShieldAlert,
  Square,
  User,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { useAuth } from '../../hooks/useAuth';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { AppRoute } from '../../types/perceva';
import { PercevaMark } from '../common/PercevaMark';
import { PWAInstallButton } from '../common/PWAInstallButton';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  children: React.ReactNode;
}

export const NAV_ITEMS: Array<{ id: AppRoute; label: string; icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'vision', label: 'Vision', icon: Eye },
  { id: 'live', label: 'Live Assistance', icon: Activity },
  { id: 'reading', label: 'Smart Reading', icon: BookOpen },
  { id: 'identify', label: 'Object Identification', icon: ScanSearch },
  { id: 'currency', label: 'Currency Recognition', icon: Wallet },
  { id: 'voice', label: 'Voice Assistant', icon: Mic },
  { id: 'navigate', label: 'Navigation Support', icon: Compass },
  { id: 'memory', label: 'Saved Memory', icon: Bookmark },
  { id: 'emergency', label: 'Emergency Assistance', icon: ShieldAlert },
  { id: 'settings', label: 'Accessibility Settings', icon: Settings },
  { id: 'profile', label: 'Profile', icon: User },
];

export const AppShell: React.FC<AppShellProps> = ({ activeRoute, onNavigate, children }) => {
  const { isSpeaking, stop, prefs, updatePrefs, announce } = useAccessibility();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentLabel = NAV_ITEMS.find((n) => n.id === activeRoute)?.label || 'Dashboard';

  const handleSelect = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
    const label = NAV_ITEMS.find((n) => n.id === route)?.label || route;
    announce(`Navigated to ${label}`);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#A7F3C5]/12 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#F7FAF8] whitespace-nowrap cursor-pointer"
        >
          <PercevaMark className="h-6 w-6 shrink-0" />
          <span>PERCEVA</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-lg hover:bg-white/10 text-[#A6B1AB] hover:text-[#F7FAF8] cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="PERCEVA modules" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeRoute;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[44px] text-left ${
                active
                  ? 'bg-[#164B38] text-[#F7FAF8] border border-[#A7F3C5]/30'
                  : 'text-[#A6B1AB] hover:text-[#F7FAF8] hover:bg-white/5 border border-transparent'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#A7F3C5]' : ''}`} aria-hidden />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#A7F3C5]/12 space-y-3 shrink-0">
        <PWAInstallButton className="w-full" />
        <button
          type="button"
          onClick={() => handleSelect('profile')}
          className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
        >
          <p className="text-sm font-medium text-[#F7FAF8] truncate">
            {user ? user.displayName || 'Signed in' : 'Guest Mode'}
          </p>
          <p className="text-xs text-[#A6B1AB] truncate">
            {user ? user.email : 'Local preferences · Sign in to sync'}
          </p>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#10251D] text-[#F7FAF8]">
      <a
        href="#workspace-main"
        className="sr-only-focusable fixed top-3 left-3 z-50 px-4 py-2 rounded-lg bg-[#A7F3C5] text-[#0B1914] font-semibold"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[270px] shrink-0 border-r border-[#A7F3C5]/12 bg-[#0B1914] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] bg-[#0B1914] border-r border-[#A7F3C5]/15 h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-[#A7F3C5]/12 bg-[#10251D]/92 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2.5 rounded-xl border border-[#A7F3C5]/20 text-[#F7FAF8] hover:bg-white/5 cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="font-display text-lg font-semibold text-[#F7FAF8] truncate">
              {currentLabel}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSpeaking && (
              <button
                type="button"
                onClick={stop}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-amber-400/50 bg-amber-950/50 text-amber-100 text-sm font-medium hover:bg-amber-900/60 transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                Stop Audio
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const next = prefs.language === 'en' ? 'ur' : 'en';
                void updatePrefs({ language: next });
                announce(`Language switched to ${next === 'ur' ? 'Urdu' : 'English'}`);
              }}
              className="px-3.5 py-2 rounded-xl border border-[#A7F3C5]/25 text-sm font-medium text-[#A7F3C5] hover:bg-[#164B38] transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
              aria-label={`Switch language. Current language is ${prefs.language === 'ur' ? 'Urdu' : 'English'}`}
            >
              {prefs.language === 'ur' ? 'اردو / EN' : 'EN / اردو'}
            </button>
          </div>
        </header>

        {!isOnline && (
          <div
            role="status"
            className="px-4 sm:px-6 lg:px-8 py-2.5 bg-amber-950/80 border-b border-amber-400/35 text-sm text-amber-100 flex items-center gap-2"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            Offline Mode — cached screens and saved local notes remain available. AI analysis needs an internet connection.
          </div>
        )}

        <main id="workspace-main" className="flex-1 w-full max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
};
