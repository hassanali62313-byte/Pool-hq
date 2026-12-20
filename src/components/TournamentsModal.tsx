import React, { useState } from 'react';
import { GameCategory } from '../types';
import { soundSystem } from '../utils/audio';
import { X, Trophy, CalendarDays, Crown, Dices, Sparkles } from 'lucide-react';

interface TournamentsModalProps {
  eventBannerText: string;
  onClose: () => void;
  onJoinTournament: (category: GameCategory) => void;
}

const TOURNAMENT_EVENTS: {
  id: string;
  category: GameCategory;
  badge: string;
  title: string;
  passFee: number;
  trophyReward: number;
  schedule: string;
  desc: string;
}[] = [
  {
    id: 'evt_pool',
    category: 'pool_8ball',
    badge: '8-Ball Pool Bracket',
    title: 'Grand Cue Masters Cup',
    passFee: 50,
    trophyReward: 110,
    schedule: 'Season Weekend Bracket · 32 Players',
    desc: 'Knockout 8-Ball skill series on Championship Crimson & Sapphire baize.',
  },
  {
    id: 'evt_snooker',
    category: 'snooker',
    badge: 'WPBSA Snooker Open',
    title: 'Crucible 15-Red Championship',
    passFee: 50,
    trophyReward: 120,
    schedule: 'Daily High-Break Qualifier',
    desc: 'Official 22-ball frames with century-break leaderboard milestones.',
  },
  {
    id: 'evt_ludo',
    category: 'ludo',
    badge: 'Luxury Ludo Crown',
    title: 'Obsidian & Gold Royal Board Open',
    passFee: 50,
    trophyReward: 125,
    schedule: 'Turbo & Classic Ludo Series',
    desc: '4-seat tactical board tournament with Capture MVP & Trophy Rewards.',
  },
];

export const TournamentsModal: React.FC<TournamentsModalProps> = ({
  eventBannerText,
  onClose,
  onJoinTournament,
}) => {
  const [selectedId, setSelectedId] = useState<string>(TOURNAMENT_EVENTS[0].id);
  const selected = TOURNAMENT_EVENTS.find((e) => e.id === selectedId) || TOURNAMENT_EVENTS[0];

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-2xl p-6 sm:p-7 rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] shadow-2xl space-y-5 text-[#1F1A17] dark:text-[#F5EFE6] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-red-200 dark:border-[#3A2D28] pb-3.5">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#9E1B24] dark:text-[#F0525B] flex items-center gap-2">
              <CalendarDays className="w-5 h-5" />
              Events &amp; Skill Tournaments
            </h2>
            <p className="text-xs text-neutral-600 dark:text-[#C4B5A7]">{eventBannerText}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onClose();
            }}
            aria-label="Close Events"
            className="btn-emboss-surface btn-emboss-sm p-2 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {TOURNAMENT_EVENTS.map((ev) => {
            const active = selectedId === ev.id;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  soundSystem.playUITap();
                  setSelectedId(ev.id);
                }}
                className={`p-4 rounded-2xl text-left flex flex-col justify-between gap-2 ${
                  active ? 'btn-emboss-crimson' : 'btn-emboss-surface'
                }`}
              >
                <span className="text-[10px] font-mono uppercase font-bold opacity-85">{ev.badge}</span>
                <div className="text-sm font-serif font-bold leading-snug">{ev.title}</div>
                <div className="text-[11px] font-mono font-bold">
                  Pass: {ev.passFee} Cr · Trophy: +{ev.trophyReward} Cr
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-5 rounded-2xl border border-red-200 dark:border-[#3A2D28] bg-white dark:bg-[#0F0C0B] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base font-serif font-bold flex items-center gap-2">
              {selected.category === 'ludo' ? (
                <Dices className="w-4 h-4 text-amber-500" />
              ) : (
                <Crown className="w-4 h-4 text-amber-500" />
              )}
              <span>{selected.title}</span>
            </h4>
            <span className="text-[11px] font-mono text-[#9E1B24] dark:text-[#F3D078] font-bold">
              {selected.schedule}
            </span>
          </div>
          <p className="text-xs text-neutral-600 dark:text-[#C4B5A7] leading-relaxed">{selected.desc}</p>

          <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs font-mono">
            <div className="p-2.5 rounded-xl bg-[#FDF8F2] dark:bg-[#191412] border border-red-100 dark:border-[#3A2D28]">
              <div className="text-[10px] text-neutral-500">Tournament Pass</div>
              <div className="font-bold text-[#9E1B24] dark:text-[#F0525B]">{selected.passFee} Credits</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#FDF8F2] dark:bg-[#191412] border border-red-100 dark:border-[#3A2D28]">
              <div className="text-[10px] text-neutral-500">Champion Reward</div>
              <div className="font-bold text-amber-700 dark:text-amber-400">+{selected.trophyReward} Credits</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#FDF8F2] dark:bg-[#191412] border border-red-100 dark:border-[#3A2D28]">
              <div className="text-[10px] text-neutral-500">Scoring</div>
              <div className="font-bold flex items-center justify-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" /> 100% Skill
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundSystem.playUITap();
            onJoinTournament(selected.category);
            onClose();
          }}
          className="w-full py-3.5 text-xs font-bold tracking-wider uppercase btn-emboss-gold rounded-xl flex items-center justify-center gap-2"
        >
          <Trophy className="w-4 h-4" />
          <span>Enter {selected.badge} Tournament Lobby</span>
        </button>
      </div>
    </div>
  );
};
