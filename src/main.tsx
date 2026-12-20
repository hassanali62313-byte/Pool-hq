import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface EarlyPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __pwaDeferredPrompt?: EarlyPromptEvent | null;
  }
}

// Capture beforeinstallprompt immediately before React mounts so we never miss it
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.__pwaDeferredPrompt = e as EarlyPromptEvent;
  });

  if ('serviceWorker' in navigator) {
    registerSW({
      immediate: true,
    });
  }
}

createRoot(document.getElementById('root')!).render(<App />);
