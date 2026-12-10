import React from 'react';
import { Volume2, VolumeX, Settings, Trophy, ShieldAlert } from 'lucide-react';
import { soundSystem } from '../utils/audio';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  onOpenCustomizer: () => void;
  onOpenStats: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onReturnToLobby: () => void;
  activeView: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenCustomizer,
  onOpenStats,
  soundEnabled,
  onToggleSound,
  onReturnToLobby,
  activeView,
}) => {
  return (
    <header className="flex items-center justify-between gap-8 px-8 py-5 border-b border-neutral-800/80 bg-neutral-950/90 backdrop-blur-md text-neutral-100 select-none z-50">
      {/* Zone 1: Single text element wordmark */}
      <div 
        onClick={onReturnToLobby}
        className="text-lg font-serif tracking-widest text-amber-400 cursor-pointer whitespace-nowrap shrink-0 hover:text-amber-300 transition-colors"
      >
        POOL
      </div>

      {/* Zone 2: 4-5 clean single-line text navigation links */}
      <nav className="hidden md:flex items-center gap-8 text-xs tracking-wider uppercase font-medium text-neutral-400">
        <button 
          onClick={onReturnToLobby} 
          className={`hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 ${activeView === 'lobby' ? 'text-amber-400 font-semibold' : ''}`}
        >
          Lounge
        </button>
        <button 
          onClick={onOpenCustomizer} 
          className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
        >
          Customizer
        </button>
        <button 
          onClick={onOpenStats} 
          className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
        >
          Statistics
        </button>
        <span className="text-neutral-700">·</span>
        <span className="text-neutral-500 italic lowercase tracking-normal font-serif">executive lounge</span>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center gap-4 shrink-0">
        <PWAInstallButton />

        <button
          onClick={onToggleSound}
          aria-label="Toggle Sound"
          className="p-2 rounded-full border border-neutral-800 bg-neutral-900/50 hover:bg-neutral-800 text-neutral-300 transition-colors"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-neutral-500" />}
        </button>

        <button
          onClick={onOpenCustomizer}
          className="px-4 py-2 text-xs font-medium tracking-wider uppercase text-neutral-900 bg-amber-400 rounded-md hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 shadow-lg shadow-amber-400/10"
        >
          Table Setup
        </button>
      </div>
    </header>
  );
};
