import React, { useState } from 'react';
import { Download, Share2, MoreVertical, ExternalLink } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  if (isInstalled) return null;

  const handleTap = async () => {
    if (isInstallable) {
      const result = await install();
      if (result === 'unavailable') {
        setShowInstallGuide(true);
      }
      return;
    }
    setShowInstallGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleTap()}
        aria-label="Install Web App"
        title={isInstallable ? 'One-Tap Install App' : 'Install Cue & Crown Hub'}
        className="flex btn-emboss-gold btn-emboss-sm items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold tracking-wider uppercase rounded-xl whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install</span>
      </button>

      {showInstallGuide && (
        <div
          className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          onClick={() => setShowInstallGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm p-6 rounded-3xl bg-[#FDF8F2] dark:bg-[#191412] border border-amber-300/70 dark:border-[#4A3A34] text-[#1F1A17] dark:text-[#F5EFE6] space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <img
                src="./pwa-192x192.png"
                alt="Cue & Crown Hub"
                className="w-12 h-12 rounded-2xl shadow-md shrink-0"
              />
              <div>
                <h3 className="text-lg font-serif font-bold text-[#9E1B24] dark:text-[#F3D078] leading-tight">
                  Install Cue &amp; Crown
                </h3>
                <p className="text-[11px] text-neutral-500 dark:text-[#B8A89A]">
                  Full-screen app on your home screen
                </p>
              </div>
            </div>

            {isIOS ? (
              <div className="space-y-2.5 text-xs text-neutral-700 dark:text-[#D9CCBE] leading-relaxed">
                <p className="flex items-start gap-2">
                  <Share2 className="w-4 h-4 text-[#9E1B24] dark:text-[#F3D078] shrink-0 mt-0.5" />
                  <span>
                    1. Tap the <strong>Share</strong> button in Safari&apos;s bottom toolbar.
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <Download className="w-4 h-4 text-[#9E1B24] dark:text-[#F3D078] shrink-0 mt-0.5" />
                  <span>
                    2. Scroll down and tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
                  </span>
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs text-neutral-700 dark:text-[#D9CCBE] leading-relaxed">
                {isInIframe && (
                  <p className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-100/80 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100">
                    <ExternalLink className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      You&apos;re viewing inside a preview frame. Open this app directly in Chrome/Edge to enable the instant one-tap install dialog.
                    </span>
                  </p>
                )}
                <p className="flex items-start gap-2">
                  <MoreVertical className="w-4 h-4 text-[#9E1B24] dark:text-[#F3D078] shrink-0 mt-0.5" />
                  <span>
                    1. Tap your browser menu (<strong>⋮</strong>) in the top-right corner.
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <Download className="w-4 h-4 text-[#9E1B24] dark:text-[#F3D078] shrink-0 mt-0.5" />
                  <span>
                    2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </span>
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="w-full py-2.5 btn-emboss-crimson text-xs font-bold rounded-xl uppercase tracking-wider"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
