import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWAInstallButton: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) {
      setShowInstallGuide(true);
      return;
    }
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }
  };

  if (isInstalled) return null;

  return (
    <>
      <button
        type="button"
        onClick={install}
        className="hidden sm:flex btn-emboss-gold btn-emboss-sm items-center gap-1.5 px-3 py-1.5 text-xs font-bold tracking-wider uppercase rounded-xl whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install</span>
      </button>

      {showInstallGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-sm p-6 rounded-3xl bg-[#FDF8F2] dark:bg-[#191412] border border-red-200 dark:border-[#3A2D28] text-[#1F1A17] dark:text-[#F5EFE6] space-y-4 shadow-2xl">
            <h3 className="text-lg font-serif font-bold text-[#9E1B24] dark:text-[#F0525B]">
              {isIOS ? 'Install on iPhone / iPad' : 'Install 8-Ball Club'}
            </h3>
            <p className="text-xs text-neutral-600 dark:text-[#C4B5A7] leading-relaxed">
              {isIOS
                ? 'Tap the Share button in Safari, scroll down, and tap "Add to Home Screen".'
                : 'Open your browser menu (three dots) and choose "Add to Home Screen" or "Install app".'}
            </p>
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
