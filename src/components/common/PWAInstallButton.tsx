import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#A7F3C5]/35 bg-[#164B38] px-4 py-2.5 text-sm font-medium text-[#F7FAF8] hover:bg-[#1B5B44] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#A7F3C5]/30 bg-[#164B38] px-4 py-2.5 text-sm font-medium text-[#F7FAF8] hover:bg-[#1B5B44] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
        >
          <Share className="h-4 w-4" aria-hidden="true" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          >
            <div className="w-full max-w-sm perceva-surface-elevated rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <h3 id="ios-install-title" className="text-lg font-display font-semibold text-[#F7FAF8]">
                  Install PERCEVA on iPhone or iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close installation instructions"
                  className="p-2 rounded-lg hover:bg-white/10 text-[#A6B1AB] hover:text-[#F7FAF8] cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <ol className="list-decimal list-inside space-y-2 text-sm text-[#A6B1AB] leading-relaxed">
                <li>Tap the Share button in Safari.</li>
                <li>Scroll down and select Add to Home Screen.</li>
                <li>Tap Add to launch PERCEVA full screen.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-[#18A874] py-2.5 text-sm font-semibold text-[#0B1914] hover:bg-[#28C58B] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
