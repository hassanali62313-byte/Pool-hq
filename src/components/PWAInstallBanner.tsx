import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallBannerProps {
  hidden?: boolean;
}

export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = ({ hidden = false }) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);

  // Only show prominent floating one-tap bar when install prompt is genuinely ready
  // (or iOS Safari outside an iframe where users can add to home screen immediately)
  if (hidden || isInstalled || dismissed || isInIframe || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-24px)] max-w-md px-3.5 py-2.5 rounded-2xl bg-[#191412]/95 text-[#F5EFE6] border border-amber-400/60 shadow-2xl backdrop-blur-md flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <img
          src="./pwa-192x192.png"
          alt="Cue & Crown Hub"
          className="w-10 h-10 rounded-xl shrink-0 shadow-sm"
        />
        <div className="min-w-0">
          <p className="text-xs font-bold truncate text-amber-200">Install Cue &amp; Crown</p>
          <p className="text-[11px] text-[#C4B5A7] truncate">
            {isInstallable ? 'One-tap install · Plays offline' : 'Tap Share → Add to Home Screen'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {isInstallable && (
          <button
            type="button"
            onClick={() => void install()}
            className="btn-emboss-gold btn-emboss-sm px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss install banner"
          className="p-1.5 rounded-lg text-[#C4B5A7] hover:text-white hover:bg-white/10 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
