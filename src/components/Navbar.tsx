import React from 'react';
import { Volume2, VolumeX, ShoppingBag, ShieldCheck, UserCheck, Sun, Moon, Sliders } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { GameCategory } from '../types';

interface NavbarProps {
  onOpenCustomizer: () => void;
  onOpenStats: () => void;
  onOpenFeed: () => void;
  onOpenShop: () => void;
  onOpenTournaments: () => void;
  onOpenAudioMixer: () => void;
  onOpenAdmin: () => void;
  onOpenAccount: () => void;
  loggedInEmail: string | null;
  displayName: string;
  isSuperAdmin: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onReturnToLobby: () => void;
  onSelectCategory?: (cat: GameCategory) => void;
  activeCategory?: GameCategory;
  activeView: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenCustomizer,
  onOpenStats,
  onOpenFeed,
  onOpenShop,
  onOpenTournaments,
  onOpenAudioMixer,
  onOpenAdmin,
  onOpenAccount,
  loggedInEmail,
  displayName,
  isSuperAdmin,
  soundEnabled,
  onToggleSound,
  theme,
  onToggleTheme,
  onReturnToLobby,
  onSelectCategory,
  activeCategory = 'pool_8ball',
  activeView,
}) => {
  return (
    <header className="flex items-center justify-between gap-2 sm:gap-6 px-2.5 sm:px-6 py-2.5 sm:py-3 border-b border-red-200 dark:border-[#3A2D28] bg-white/95 dark:bg-[#171210]/95 backdrop-blur-md text-[#1F1A17] dark:text-[#F5EFE6] select-none z-50 transition-colors duration-200 overflow-x-auto">
      <button
        type="button"
        onClick={onReturnToLobby}
        className="text-sm sm:text-lg font-serif tracking-wider sm:tracking-widest text-[#9E1B24] dark:text-[#F0525B] cursor-pointer whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity font-bold"
      >
        CUE &amp; CROWN<span className="hidden sm:inline"> HUB</span>
      </button>

      <nav className="hidden xl:flex items-center gap-4 text-xs tracking-wider uppercase font-medium text-neutral-600 dark:text-[#C4B5A7]">
        <button
          type="button"
          onClick={() => {
            onSelectCategory?.('pool_8ball');
          }}
          className={`hover:text-[#9E1B24] dark:hover:text-[#F0525B] transition-colors whitespace-nowrap shrink-0 ${
            activeView === 'LOBBY' && activeCategory === 'pool_8ball'
              ? 'text-[#9E1B24] dark:text-[#F0525B] font-semibold'
              : ''
          }`}
        >
          8-Ball Pool
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectCategory?.('snooker');
          }}
          className={`hover:text-[#9E1B24] dark:hover:text-[#F0525B] transition-colors whitespace-nowrap shrink-0 ${
            activeView === 'LOBBY' && activeCategory === 'snooker'
              ? 'text-[#9E1B24] dark:text-[#F0525B] font-semibold'
              : ''
          }`}
        >
          Full Snooker
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectCategory?.('ludo');
          }}
          className={`hover:text-[#9E1B24] dark:hover:text-[#F0525B] transition-colors whitespace-nowrap shrink-0 ${
            activeView === 'LOBBY' && activeCategory === 'ludo'
              ? 'text-[#9E1B24] dark:text-[#F0525B] font-semibold'
              : ''
          }`}
        >
          Luxury Ludo
        </button>
        <button
          type="button"
          onClick={onOpenShop}
          className="hover:text-[#9E1B24] dark:hover:text-[#F0525B] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1"
        >
          <ShoppingBag className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
          <span>Credit Shop</span>
        </button>
        <button
          type="button"
          onClick={onOpenTournaments}
          className="hover:text-[#9E1B24] dark:hover:text-[#F0525B] transition-colors whitespace-nowrap shrink-0"
        >
          Events
        </button>
        <button
          type="button"
          onClick={onOpenStats}
          className="hover:text-[#9E1B24] dark:hover:text-[#F0525B] transition-colors whitespace-nowrap shrink-0"
        >
          Rankings
        </button>
        <button
          type="button"
          onClick={onOpenFeed}
          className="hover:text-[#9E1B24] dark:hover:text-[#F0525B] transition-colors whitespace-nowrap shrink-0"
        >
          Club Feed
        </button>
        <button
          type="button"
          onClick={onOpenAdmin}
          className={`hover:text-[#9E1B24] dark:hover:text-[#F0525B] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
            isSuperAdmin ? 'text-[#9E1B24] dark:text-[#F0525B] font-bold' : ''
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Admin</span>
        </button>
      </nav>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <PWAInstallButton />

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
          title={theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
          className="btn-emboss-surface btn-emboss-sm px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold whitespace-nowrap"
        >
          {theme === 'light' ? (
            <>
              <Moon className="w-3.5 h-3.5 text-[#9E1B24]" />
              <span className="hidden sm:inline">Dark</span>
            </>
          ) : (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Light</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label="Toggle Sound"
          className="btn-emboss-surface btn-emboss-sm p-2 rounded-xl text-[#9E1B24] dark:text-[#F0525B]"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-neutral-400" />}
        </button>

        <button
          type="button"
          onClick={onOpenAudioMixer}
          aria-label="Audio Studio Mixer"
          title="Audio Studio Mixer"
          className="hidden sm:inline-flex btn-emboss-surface btn-emboss-sm p-2 rounded-xl text-[#9E1B24] dark:text-[#F0525B]"
        >
          <Sliders className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenAdmin}
          aria-label="Admin Settings"
          className="xl:hidden btn-emboss-surface btn-emboss-sm p-2 rounded-xl text-[#9E1B24] dark:text-[#F0525B]"
        >
          <ShieldCheck className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenAccount}
          title={loggedInEmail ? `Signed in as ${loggedInEmail}` : 'Sign in for +20 Welcome Credits'}
          className="btn-emboss-surface btn-emboss-sm text-xs font-bold px-2.5 sm:px-3 py-1.5 rounded-xl whitespace-nowrap flex items-center gap-1.5"
        >
          <UserCheck className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
          <span className="max-w-[80px] sm:max-w-[100px] truncate">{loggedInEmail ? displayName : 'Sign In'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCustomizer}
          className="btn-emboss-crimson btn-emboss-sm px-3 sm:px-3.5 py-1.5 text-xs font-bold tracking-wider uppercase rounded-xl whitespace-nowrap shrink-0"
        >
          Locker
        </button>
      </div>
    </header>
  );
};
