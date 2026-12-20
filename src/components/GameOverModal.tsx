import React from 'react';
import { MatchSummaryData } from '../types';
import { Trophy, RotateCcw, Home, ArrowRight, Flame, Coins, Sparkles, ShieldAlert } from 'lucide-react';
import { computeLevelFromTotalXp, getRankTitle } from '../utils/progression';

interface GameOverModalProps {
  summary: MatchSummaryData;
  totalXp: number;
  hasNextTable: boolean;
  onRestart: () => void;
  onNextTable: () => void;
  onLobby: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  summary,
  totalXp,
  hasNextTable,
  onRestart,
  onNextTable,
  onLobby,
}) => {
  const levelInfo = computeLevelFromTotalXp(totalXp);
  const xpPct = Math.min(100, Math.round((levelInfo.currentXp / levelInfo.nextLevelXp) * 100));
  const isLudo = summary.category === 'ludo';

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md select-none">
      <div className="relative w-full max-w-md p-6 sm:p-8 rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] shadow-2xl space-y-5 text-[#1F1A17] dark:text-[#F5EFE6] animate-in fade-in zoom-in-95 duration-200">
        <div className="text-center space-y-2">
          <div
            className={`w-14 h-14 mx-auto rounded-2xl border flex items-center justify-center ${
              summary.won
                ? 'bg-amber-100 dark:bg-amber-900/30 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                : 'bg-red-100 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-[#9E1B24] dark:text-[#F0525B]'
            }`}
          >
            {summary.won ? <Trophy className="w-7 h-7" /> : <ShieldAlert className="w-7 h-7" />}
          </div>

          <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-[#B8A89A]">
            {summary.subtitle}
          </div>
          <h2 className="text-2xl font-serif font-bold text-[#9E1B24] dark:text-[#F0525B]">{summary.title}</h2>
          <p className="text-xs text-neutral-600 dark:text-[#C4B5A7] leading-relaxed">{summary.reason}</p>
        </div>

        {/* Match Stats Grid */}
        {summary.mvpStats && summary.mvpStats.length > 0 ? (
          <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-100 dark:border-[#3A2D28] font-mono tabular-nums">
            {summary.mvpStats.map((stat) => (
              <div key={stat.label} className="p-2 rounded-xl bg-[#FDF8F2] dark:bg-[#191412]">
                <div className="text-[10px] uppercase text-neutral-400 dark:text-[#9A8B7E]">{stat.label}</div>
                <div className="text-xs font-bold text-[#1F1A17] dark:text-[#F5EFE6] truncate">{stat.value}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-100 dark:border-[#3A2D28] text-center font-mono tabular-nums">
            <div>
              <div className="text-[10px] uppercase text-neutral-400 dark:text-[#9A8B7E]">Score</div>
              <div className="text-sm font-bold text-[#1F1A17] dark:text-[#F5EFE6]">{summary.score}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-neutral-400 dark:text-[#9A8B7E]">Potted</div>
              <div className="text-sm font-bold text-[#9E1B24] dark:text-[#F0525B]">{summary.ballsPotted}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-neutral-400 dark:text-[#9A8B7E]">Combos / Banks</div>
              <div className="text-sm font-bold text-amber-700 dark:text-amber-400">{summary.combos + summary.bankShots}</div>
            </div>
          </div>
        )}

        {/* Rewards & XP Progression */}
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-100 dark:border-[#3A2D28] space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-400">
              <Coins className="w-4 h-4 text-amber-500" />
              +{summary.coinsAwarded.toLocaleString()} Credits
            </span>
            <span className="flex items-center gap-1.5 font-bold text-[#9E1B24] dark:text-[#F0525B]">
              <Sparkles className="w-4 h-4" />
              +{summary.xpEarned} XP
            </span>
            <span className="flex items-center gap-1 text-neutral-600 dark:text-[#C4B5A7]">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              {summary.winStreak} Streak
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-mono text-neutral-500 dark:text-[#B8A89A] tabular-nums">
              <span>Level {levelInfo.level} · {getRankTitle(levelInfo.level)}</span>
              <span>{levelInfo.currentXp} / {levelInfo.nextLevelXp} XP</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#FDF8F2] dark:bg-[#191412] border border-red-100 dark:border-[#3A2D28] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#9E1B24] to-amber-500 rounded-full"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onRestart}
              className="flex-1 btn-emboss-crimson flex items-center justify-center gap-2 px-4 py-3 text-xs font-bold tracking-wider uppercase rounded-xl"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isLudo && !summary.won ? 'Rival Rematch' : 'Play Again'}</span>
            </button>

            {hasNextTable && (
              <button
                type="button"
                onClick={onNextTable}
                className="flex-1 btn-emboss-gold flex items-center justify-center gap-2 px-4 py-3 text-xs font-bold tracking-wider uppercase rounded-xl"
              >
                <span>Next Tier</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onLobby}
            className="w-full btn-emboss-surface flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold tracking-wider uppercase rounded-xl"
          >
            <Home className="w-4 h-4 text-[#9E1B24] dark:text-[#F0525B]" />
            <span>Hub Lobby</span>
          </button>
        </div>
      </div>
    </div>
  );
};
