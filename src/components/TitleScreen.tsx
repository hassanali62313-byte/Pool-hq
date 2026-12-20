import React from 'react';
import { AdminConfig, PlayerProfile } from '../types';
import { computeLevelFromTotalXp, getRankTitle } from '../utils/progression';
import { soundSystem } from '../utils/audio';
import {
  Play,
  Zap,
  BookOpen,
  Trophy,
  ShoppingBag,
  Coins,
  ArrowRight,
  Palette,
  Dices,
  CalendarDays,
  Infinity as InfinityIcon,
} from 'lucide-react';

interface TitleScreenProps {
  profile: PlayerProfile;
  adminConfig: AdminConfig;
  isSuperAdmin: boolean;
  onSelectPool: () => void;
  onQuickPlayPool: () => void;
  onSelectSnooker: () => void;
  onQuickPlaySnooker: () => void;
  onSelectLudo: () => void;
  onQuickPlayLudo: () => void;
  onOpenSnookerRules: () => void;
  onOpenShop: () => void;
  onOpenLocker: () => void;
  onOpenTournaments: () => void;
  onOpenLeaderboard: () => void;
}

const POOL_MINI_RACK: { x: number; y: number; color: string; stripe?: boolean; num: number }[] = [
  { x: 222, y: 90, color: '#EAB308', num: 1 },
  { x: 237, y: 81, color: '#2563EB', stripe: true, num: 10 },
  { x: 237, y: 99, color: '#DC2626', num: 3 },
  { x: 252, y: 72, color: '#7C3AED', num: 4 },
  { x: 252, y: 90, color: '#111827', num: 8 },
  { x: 252, y: 108, color: '#EA580C', stripe: true, num: 13 },
  { x: 267, y: 63, color: '#16A34A', stripe: true, num: 14 },
  { x: 267, y: 81, color: '#881337', num: 7 },
  { x: 267, y: 99, color: '#EAB308', stripe: true, num: 9 },
  { x: 267, y: 117, color: '#2563EB', num: 2 },
];

const SNOOKER_MINI_REDS: { x: number; y: number }[] = (() => {
  const pts: { x: number; y: number }[] = [];
  const apexX = 232;
  const centerY = 90;
  const dx = 9.2;
  const dy = 10.6;
  for (let row = 0; row < 5; row++) {
    const count = row + 1;
    const x = apexX + row * dx;
    const startY = centerY - ((count - 1) * dy) / 2;
    for (let i = 0; i < count; i++) {
      pts.push({ x, y: startY + i * dy });
    }
  }
  return pts;
})();

export const TitleScreen: React.FC<TitleScreenProps> = ({
  profile,
  adminConfig,
  isSuperAdmin,
  onSelectPool,
  onQuickPlayPool,
  onSelectSnooker,
  onQuickPlaySnooker,
  onSelectLudo,
  onQuickPlayLudo,
  onOpenSnookerRules,
  onOpenShop,
  onOpenLocker,
  onOpenTournaments,
  onOpenLeaderboard,
}) => {
  const levelInfo = computeLevelFromTotalXp(profile.xp);
  const rankTitle = getRankTitle(levelInfo.level);
  const showUnlimited = isSuperAdmin && adminConfig.unlimitedAdminCredits;

  return (
    <main className="relative min-h-[calc(100vh-73px)] bg-[#FDF8F2] dark:bg-[#0D0B0A] text-[#1F1A17] dark:text-[#F5EFE6] px-4 sm:px-8 py-6 sm:py-9 flex flex-col justify-between transition-colors duration-200 select-none overflow-x-hidden">
      <div className="max-w-7xl w-full mx-auto space-y-7 sm:space-y-9">
        {/* Editorial Hero Header + Admin Event Strip */}
        <section className="text-center max-w-4xl mx-auto space-y-3 pt-1">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 text-[11px] font-mono tracking-wider uppercase text-amber-800 dark:text-amber-300 font-bold">
            <Trophy className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>{adminConfig.eventBannerText}</span>
          </div>

          <h1
            className="text-3xl sm:text-5xl font-serif font-bold tracking-tight text-[#1F1A17] dark:text-[#F5EFE6] leading-[1.12]"
            style={{ textWrap: 'balance' }}
          >
            Competitive Skill &amp; Tournament Arcade Hub
          </h1>

          <p className="text-sm sm:text-base text-neutral-600 dark:text-[#C4B5A7] max-w-2xl mx-auto leading-relaxed">
            Master velocity-mapped 8-Ball Pool, official 22-ball WPBSA Snooker, or Luxury Board Ludo with Free, Standard Credit, and Tournament Pass rooms.
          </p>
        </section>

        {/* Three Championship Disciplines */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
          {/* Option 1: 8-Ball Pool */}
          <article className="group rounded-3xl border border-red-200/90 dark:border-[#3A2D28] bg-white dark:bg-[#191412] shadow-lg hover:shadow-2xl transition-all duration-200 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#9E1B24] dark:text-[#F0525B] font-bold">
                  01 · 8-Ball Billiards
                </span>
                <span className="text-[11px] font-mono text-neutral-500 dark:text-[#B8A89A] tabular-nums">
                  3 Room Tiers
                </span>
              </div>

              <div className="rounded-2xl overflow-hidden border border-red-200/70 dark:border-[#3A2D28] bg-[#2D1810] shadow-inner aspect-[16/9] w-full flex items-center justify-center">
                <svg viewBox="0 0 340 180" className="w-full h-full" aria-label="8-Ball Pool Table Illustration">
                  <defs>
                    <radialGradient id="poolFeltGrad" cx="45%" cy="45%" r="65%">
                      <stop offset="0%" stopColor="#B91C26" />
                      <stop offset="65%" stopColor="#8F161E" />
                      <stop offset="100%" stopColor="#5C0D12" />
                    </radialGradient>
                    <linearGradient id="woodRailPool" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4A2B1A" />
                      <stop offset="50%" stopColor="#2E1A0F" />
                      <stop offset="100%" stopColor="#1A0E08" />
                    </linearGradient>
                  </defs>
                  <rect x="0" y="0" width="340" height="180" rx="14" fill="url(#woodRailPool)" />
                  <rect x="16" y="16" width="308" height="148" rx="6" fill="url(#poolFeltGrad)" stroke="#D4AF37" strokeWidth="1.2" strokeOpacity="0.45" />
                  <line x1="94" y1="16" x2="94" y2="164" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
                  {[
                    [18, 18], [170, 14], [322, 18],
                    [18, 162], [170, 166], [322, 162],
                  ].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r="8.5" fill="#09090B" stroke="#E2B144" strokeWidth="1.3" />
                  ))}
                  <line x1="94" y1="90" x2="212" y2="90" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" strokeDasharray="4 4" />
                  <circle cx="94" cy="90" r="6.8" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.6" />
                  {POOL_MINI_RACK.map((b) => (
                    <g key={b.num}>
                      <circle cx={b.x} cy={b.y} r="6.8" fill={b.stripe ? '#F8FAFC' : b.color} stroke="rgba(0,0,0,0.4)" strokeWidth="0.5" />
                      {b.stripe && <rect x={b.x - 6.2} y={b.y - 3} width="12.4" height="6" rx="2" fill={b.color} />}
                      <circle cx={b.x} cy={b.y} r="2.7" fill="#FFFFFF" />
                      <text x={b.x} y={b.y + 1.5} textAnchor="middle" fontSize="4.2" fontWeight="bold" fill="#0F172A">
                        {b.num}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#1F1A17] dark:text-[#F5EFE6]">
                  8-Ball Pool
                </h2>
                <p className="text-xs text-neutral-600 dark:text-[#C4B5A7] leading-relaxed">
                  Custom country felts, 8 signature cues, realistic spin physics, and Free/Standard/Tournament rooms.
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundSystem.playUITap();
                  onSelectPool();
                }}
                className="flex-1 btn-emboss-crimson py-2.5 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <span>Pool Rooms</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playUITap();
                  onQuickPlayPool();
                }}
                className="btn-emboss-surface py-2.5 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1"
              >
                <Zap className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
                <span>Break</span>
              </button>
            </div>
          </article>

          {/* Option 2: Full Snooker */}
          <article className="group rounded-3xl border border-emerald-500/40 dark:border-emerald-700/50 bg-white dark:bg-[#191412] shadow-lg hover:shadow-2xl transition-all duration-200 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-bold">
                  02 · Full Snooker
                </span>
                <span className="text-[11px] font-mono text-neutral-500 dark:text-[#B8A89A] tabular-nums">
                  15 Reds + 6 Colors
                </span>
              </div>

              <div className="rounded-2xl overflow-hidden border border-emerald-600/35 dark:border-emerald-800/60 bg-[#23140D] shadow-inner aspect-[16/9] w-full flex items-center justify-center">
                <svg viewBox="0 0 340 180" className="w-full h-full" aria-label="Full Snooker 22-Ball Table Illustration">
                  <defs>
                    <radialGradient id="snookerBaizeGrad" cx="48%" cy="48%" r="65%">
                      <stop offset="0%" stopColor="#0B6B4E" />
                      <stop offset="70%" stopColor="#064E3B" />
                      <stop offset="100%" stopColor="#033125" />
                    </radialGradient>
                    <linearGradient id="woodRailSnooker" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4A2B1A" />
                      <stop offset="50%" stopColor="#2E1A0F" />
                      <stop offset="100%" stopColor="#1A0E08" />
                    </linearGradient>
                  </defs>
                  <rect x="0" y="0" width="340" height="180" rx="14" fill="url(#woodRailSnooker)" />
                  <rect x="16" y="16" width="308" height="148" rx="6" fill="url(#snookerBaizeGrad)" stroke="#E2B144" strokeWidth="1.2" strokeOpacity="0.45" />
                  <line x1="82" y1="16" x2="82" y2="164" stroke="rgba(255,255,255,0.28)" strokeWidth="1.1" />
                  <path d="M 82 64 A 26 26 0 0 0 82 116" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.32)" strokeWidth="1.1" />
                  {[
                    [18, 18], [170, 14], [322, 18],
                    [18, 162], [170, 166], [322, 162],
                  ].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r="8" fill="#09090B" stroke="#E2B144" strokeWidth="1.3" />
                  ))}
                  <circle cx="68" cy="96" r="5" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.6" />
                  <circle cx="82" cy="116" r="5" fill="#FACC15" stroke="rgba(0,0,0,0.45)" strokeWidth="0.6" />
                  <circle cx="82" cy="64" r="5" fill="#16A34A" stroke="rgba(0,0,0,0.45)" strokeWidth="0.6" />
                  <circle cx="82" cy="90" r="5" fill="#A16207" stroke="rgba(0,0,0,0.45)" strokeWidth="0.6" />
                  <circle cx="170" cy="90" r="5" fill="#2563EB" stroke="rgba(0,0,0,0.45)" strokeWidth="0.6" />
                  <circle cx="220" cy="90" r="5" fill="#F472B6" stroke="rgba(0,0,0,0.45)" strokeWidth="0.6" />
                  {SNOOKER_MINI_REDS.map((pt, i) => (
                    <g key={i}>
                      <circle cx={pt.x} cy={pt.y} r="4.9" fill="#D61F26" stroke="#450A0A" strokeWidth="0.5" />
                      <circle cx={pt.x - 1.5} cy={pt.y - 1.5} r="1.3" fill="rgba(255,255,255,0.55)" />
                    </g>
                  ))}
                  <circle cx="294" cy="90" r="5" fill="#111827" stroke="rgba(255,255,255,0.35)" strokeWidth="0.7" />
                </svg>
              </div>

              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#1F1A17] dark:text-[#F5EFE6]">
                  Full Snooker
                </h2>
                <p className="text-xs text-neutral-600 dark:text-[#C4B5A7] leading-relaxed">
                  Complete 22-ball WPBSA frame with automatic color re-spots, foul choice, and Re-Spotted Black tie-break.
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundSystem.playUITap();
                  onSelectSnooker();
                }}
                className="flex-1 btn-emboss-gold py-2.5 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <span>Snooker Rooms</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playUITap();
                  onQuickPlaySnooker();
                }}
                className="btn-emboss-surface py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1"
              >
                <Play className="w-3.5 h-3.5 fill-current text-emerald-700 dark:text-emerald-400" />
                <span>Play</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playUITap();
                  onOpenSnookerRules();
                }}
                aria-label="Snooker Rules"
                className="btn-emboss-surface py-2.5 px-2.5 rounded-xl text-xs font-bold"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
              </button>
            </div>
          </article>

          {/* Option 3: Luxury Ludo */}
          <article className="group rounded-3xl border border-amber-500/45 dark:border-amber-600/40 bg-white dark:bg-[#191412] shadow-lg hover:shadow-2xl transition-all duration-200 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-bold">
                  03 · Luxury Board Ludo
                </span>
                <span className="text-[11px] font-mono text-neutral-500 dark:text-[#B8A89A] tabular-nums">
                  Classic &amp; Turbo
                </span>
              </div>

              {/* Bespoke Modern Pastel & Matte Black Ludo SVG */}
              <div className="rounded-2xl overflow-hidden border border-neutral-800 bg-[#3B2113] shadow-inner aspect-[16/9] w-full flex items-center justify-center p-2">
                <svg viewBox="0 0 180 180" className="h-full aspect-square rounded-xl shadow-lg" aria-label="Luxury Ludo Board Illustration">
                  <rect x="0" y="0" width="180" height="180" rx="14" fill="#171717" />
                  <rect x="10" y="10" width="160" height="160" rx="8" fill="#FCFBF8" />
                  {/* Mint, Cream, Coral, Powder Blue Quadrants */}
                  <rect x="10" y="10" width="64" height="64" rx="4" fill="#A7F3D0" stroke="#171717" strokeWidth="1" />
                  <rect x="106" y="10" width="64" height="64" rx="4" fill="#FDE68A" stroke="#171717" strokeWidth="1" />
                  <rect x="10" y="106" width="64" height="64" rx="4" fill="#FECDD3" stroke="#171717" strokeWidth="1" />
                  <rect x="106" y="106" width="64" height="64" rx="4" fill="#BFDBFE" stroke="#171717" strokeWidth="1" />
                  {/* Home Lanes */}
                  <rect x="20" y="84" width="54" height="12" fill="#6EE7B7" />
                  <rect x="84" y="20" width="12" height="54" fill="#FCD34D" />
                  <rect x="106" y="84" width="54" height="12" fill="#93C5FD" />
                  <rect x="84" y="106" width="12" height="54" fill="#FDA4AF" />
                  {/* Center Rosette */}
                  <polygon points="74,74 90,90 74,106" fill="#6EE7B7" />
                  <polygon points="74,74 106,74 90,90" fill="#FCD34D" />
                  <polygon points="106,74 106,106 90,90" fill="#93C5FD" />
                  <polygon points="74,106 106,106 90,90" fill="#FDA4AF" />
                  <circle cx="90" cy="90" r="9" fill="#171717" stroke="#FBBF24" strokeWidth="1.5" />
                  {/* Luxury Obsidian Gold Die */}
                  <rect x="128" y="128" width="24" height="24" rx="6" fill="#18181B" stroke="#F59E0B" strokeWidth="1.5" />
                  <circle cx="135" cy="135" r="2" fill="#FBBF24" />
                  <circle cx="145" cy="135" r="2" fill="#FBBF24" />
                  <circle cx="135" cy="145" r="2" fill="#FBBF24" />
                  <circle cx="145" cy="145" r="2" fill="#FBBF24" />
                </svg>
              </div>

              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#1F1A17] dark:text-[#F5EFE6]">
                  Luxury Ludo
                </h2>
                <p className="text-xs text-neutral-600 dark:text-[#C4B5A7] leading-relaxed">
                  Modern Pastel &amp; Matte Black board, 3D dice skins, hopping glossy pawns, live emotes &amp; Turbo mode.
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundSystem.playUITap();
                  onSelectLudo();
                }}
                className="flex-1 btn-emboss-crimson py-2.5 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <span>Ludo Rooms</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playUITap();
                  onQuickPlayLudo();
                }}
                className="btn-emboss-surface py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1"
              >
                <Dices className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Roll</span>
              </button>
            </div>
          </article>
        </section>

        {/* Player Wallet Strip & Hub Quick Utilities */}
        <section className="rounded-3xl border border-red-200/80 dark:border-[#3A2D28] bg-white dark:bg-[#191412] p-4 sm:px-6 flex flex-col lg:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
            <span className="font-bold text-[#1F1A17] dark:text-[#F5EFE6]">{profile.displayName}</span>
            <span className="text-neutral-400" aria-hidden="true">·</span>
            <span className="text-[#9E1B24] dark:text-[#F0525B] font-semibold">
              Lv.{levelInfo.level} {rankTitle}
            </span>
            <span className="text-neutral-400" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400">
              <Coins className="w-3.5 h-3.5 text-amber-500" />
              {showUnlimited ? (
                <span className="inline-flex items-center gap-1">
                  <InfinityIcon className="w-4 h-4" /> Unlimited Credits
                </span>
              ) : (
                `${profile.coins.toLocaleString()} Credits`
              )}
            </span>
            <span className="text-neutral-400" aria-hidden="true">·</span>
            <span className="text-neutral-600 dark:text-[#C4B5A7]">{profile.wins} Tournament Wins</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundSystem.playUITap();
                onOpenLocker();
              }}
              className="btn-emboss-surface btn-emboss-sm px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Palette className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
              <span>Locker</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundSystem.playUITap();
                onOpenShop();
              }}
              className="btn-emboss-gold btn-emboss-sm px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Credit Shop</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundSystem.playUITap();
                onOpenTournaments();
              }}
              className="btn-emboss-surface btn-emboss-sm px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <CalendarDays className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Events</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundSystem.playUITap();
                onOpenLeaderboard();
              }}
              className="btn-emboss-surface btn-emboss-sm px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Rankings</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};
