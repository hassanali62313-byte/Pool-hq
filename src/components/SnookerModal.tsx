import React from 'react';
import { X, Play, ShieldAlert, Sparkles, CircleDot } from 'lucide-react';
import { soundSystem } from '../utils/audio';

interface SnookerModalProps {
  onClose: () => void;
  onPlaySnooker?: () => void;
}

const COLOR_VALUES = [
  { name: 'Red', value: 1, bg: '#B91C1C', text: 'text-white' },
  { name: 'Yellow', value: 2, bg: '#FACC15', text: 'text-neutral-900' },
  { name: 'Green', value: 3, bg: '#15803D', text: 'text-white' },
  { name: 'Brown', value: 4, bg: '#92400E', text: 'text-white' },
  { name: 'Blue', value: 5, bg: '#1D4ED8', text: 'text-white' },
  { name: 'Pink', value: 6, bg: '#F472B6', text: 'text-neutral-900' },
  { name: 'Black', value: 7, bg: '#171717', text: 'text-white' },
];

export const SnookerModal: React.FC<SnookerModalProps> = ({ onClose, onPlaySnooker }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md select-none">
      <div className="relative w-full max-w-lg p-5 sm:p-7 rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] shadow-2xl space-y-5 text-[#1F1A17] dark:text-[#F5EFE6] max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              Latest WPBSA Rules
            </span>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#9E1B24] dark:text-[#F0525B] mt-1">
              Full Snooker (22 Balls)
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onClose();
            }}
            aria-label="Close"
            className="btn-emboss-surface btn-emboss-sm p-2 rounded-xl"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Ball Point Values */}
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-100 dark:border-[#3A2D28] space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-[#B8A89A] font-bold">
            Official Ball Values
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {COLOR_VALUES.map((b) => (
              <div key={b.name} className="flex flex-col items-center gap-1">
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-md border border-white/25 ${b.text}`}
                  style={{ backgroundColor: b.bg }}
                >
                  {b.value}
                </div>
                <span className="text-[10px] font-mono text-neutral-600 dark:text-[#C4B5A7] truncate max-w-full">
                  {b.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Rules List */}
        <div className="space-y-2.5 text-xs text-neutral-700 dark:text-[#D5C6B8] leading-relaxed">
          <div className="p-3 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-100 dark:border-[#3A2D28] flex gap-2.5">
            <CircleDot className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-[#1F1A17] dark:text-[#F5EFE6]">Alternating Red & Color:</span> Break from inside the Baulk <span className="font-bold">&ldquo;D&rdquo;</span> onto any Red (1 pt). After potting a Red, pot any nominated Color (2–7 pts); that Color is immediately <span className="font-bold">re-spotted</span> until all 15 Reds are down.
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-100 dark:border-[#3A2D28] flex gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-[#1F1A17] dark:text-[#F5EFE6]">Final Colors &amp; Re-Spotted Black:</span> Once Reds are cleared (and the free color after the 15th Red), clear Yellow (2) &rarr; Green (3) &rarr; Brown (4) &rarr; Blue (5) &rarr; Pink (6) &rarr; Black (7) in order. A tied frame on the final Black triggers a <span className="font-bold">Re-Spotted Black</span> decider.
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-100 dark:border-[#3A2D28] flex gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#9E1B24] dark:text-[#F0525B] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-[#1F1A17] dark:text-[#F5EFE6]">WPBSA Fouls &amp; Tactical Choice:</span> Missing the ball-on, potting the wrong ball, or scratching awards 4–7 penalty points (maximum of 4, ball-on, or ball fouled/potted). After a foul, the incoming player chooses <span className="font-bold">Play From Here</span> or <span className="font-bold">Put Opponent Back In</span>. In-offs place cue ball inside the &ldquo;D&rdquo;.
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          {onPlaySnooker && (
            <button
              type="button"
              onClick={() => {
                soundSystem.playUITap();
                onClose();
                onPlaySnooker();
              }}
              className="flex-1 btn-emboss-crimson py-3 px-4 text-xs font-bold tracking-wider uppercase rounded-xl flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Snooker Now</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onClose();
            }}
            className="flex-1 btn-emboss-surface py-3 px-4 text-xs font-bold tracking-wider uppercase rounded-xl"
          >
            Back to Lobby
          </button>
        </div>
      </div>
    </div>
  );
};
