import React from 'react';
import { Volume2, VolumeX, Settings, Trophy, ShieldAlert, MessageSquare, ShoppingBag, Disc, ShieldCheck } from 'lucide-react';
import { soundSystem } from '../utils/audio';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  onOpenCustomizer: () => void;
  onOpenStats: () => void;
  onOpenFeed: () => void;
  onOpenShop: () => void;
  onOpenSnooker: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
  loggedInEmail: string;
  isSuperAdmin: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onReturnToLobby: () => void;
  activeView: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenCustomizer,
  onOpenStats,
  onOpenFeed,
  onOpenShop,
  onOpenSnooker,
  onOpenAdmin,
  onLogout,
  loggedInEmail,
  isSuperAdmin,
  soundEnabled,
  onToggleSound,
  onReturnToLobby,
  activeView,
}) => {
  return (
    <header className="flex items-center justify-between gap-8 px-8 py-5 border-b border-emerald-200 bg-white/95 backdrop-blur-md text-[#1F1A17] select-none z-50">
      {/* Zone 1: Single text element wordmark */}
      <div 
        onClick={onReturnToLobby}
        className="text-lg font-serif tracking-widest text-red-600 cursor-pointer whitespace-nowrap shrink-0 hover:text-red-700 transition-colors font-bold flex items-center gap-2"
      >
        <span>POOL</span>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 font-mono font-semibold">Red & Green Elite</span>
      </div>

      {/* Zone 2: 4-5 clean single-line text navigation links */}
      <nav className="hidden lg:flex items-center gap-6 text-xs tracking-wider uppercase font-medium text-neutral-600">
        <button 
          onClick={onReturnToLobby} 
          className={`hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 ${activeView === 'lobby' ? 'text-emerald-700 font-semibold' : ''}`}
        >
          Rooms Hub
        </button>
        <button 
          onClick={onOpenFeed} 
          className="hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
        >
          <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
          <span>Community Feed</span>
        </button>
        <button 
          onClick={onOpenShop} 
          className="hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
        >
          <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
          <span>Instant Shop</span>
        </button>
        <button 
          onClick={onOpenSnooker} 
          className="hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
        >
          <Disc className="w-3.5 h-3.5 text-amber-600" />
          <span>Snooker (Soon)</span>
        </button>
        <button 
          onClick={onOpenStats} 
          className="hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0"
        >
          Leaderboard
        </button>
        <button 
          onClick={onOpenAdmin} 
          className="text-red-600 hover:text-red-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 font-bold"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Super Admin</span>
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center gap-3 shrink-0">
        <PWAInstallButton />

        <button
          onClick={onToggleSound}
          aria-label="Toggle Sound"
          className="p-2 rounded-full border border-emerald-200 bg-[#F0FDF4] hover:bg-emerald-100 text-neutral-700 transition-colors"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-700" /> : <VolumeX className="w-4 h-4 text-neutral-400" />}
        </button>

        <button
          onClick={onLogout}
          title={`Logged in as ${loggedInEmail}. Click to logout.`}
          className="text-xs text-neutral-700 hover:text-red-600 font-medium px-3 py-1.5 rounded-lg border border-emerald-200 bg-[#F0FDF4] transition-colors whitespace-nowrap"
        >
          {loggedInEmail.split('@')[0]} {isSuperAdmin && '(Admin)'} / Logout
        </button>

        <button
          onClick={onOpenCustomizer}
          className="px-4 py-2 text-xs font-medium tracking-wider uppercase text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 shadow-md shadow-emerald-900/10"
        >
          Table Setup
        </button>
      </div>
    </header>
  );
};
