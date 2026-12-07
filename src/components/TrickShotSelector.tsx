import React from 'react';
import { X, Sparkles, ArrowRight } from 'lucide-react';
import { TrickShot } from '../types';

interface TrickShotSelectorProps {
  onSelectTrick: (trick: TrickShot) => void;
  onClose: () => void;
}

export const TRICK_SHOTS: TrickShot[] = [
  {
    id: 'double_bank',
    title: 'The Double Bank',
    description: 'Bank the 8-ball off two rails into the top-right corner pocket with precision cue power.',
    cueBall: { x: 250, y: 225 },
    balls: [
      { number: 8, x: 600, y: 225 },
      { number: 1, x: 450, y: 120 },
      { number: 2, x: 450, y: 330 },
    ],
  },
  {
    id: 'clover_spread',
    title: 'Cloverleaf Collision',
    description: 'Break the cluster of solid and stripe balls into four separate pockets with a clean stun shot.',
    cueBall: { x: 200, y: 225 },
    balls: [
      { number: 1, x: 500, y: 225 },
      { number: 2, x: 530, y: 205 },
      { number: 3, x: 530, y: 245 },
      { number: 8, x: 560, y: 225 },
    ],
  },
  {
    id: 'precision_cut',
    title: 'The Razor Cut',
    description: 'Execute a sharp 75-degree cut shot on the 9-ball into the side pocket.',
    cueBall: { x: 300, y: 225 },
    balls: [
      { number: 9, x: 480, y: 150 },
      { number: 8, x: 520, y: 250 },
    ],
  },
];

export const TrickShotSelector: React.FC<TrickShotSelectorProps> = ({
  onSelectTrick,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none">
      <div className="relative w-full max-w-2xl p-8 rounded-2xl border border-neutral-800 bg-neutral-950 text-neutral-100 shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
          <div>
            <h2 className="text-xl font-serif font-semibold text-amber-400">Trick Shot Puzzles</h2>
            <p className="text-xs text-neutral-400">Select an intricate billiard layout designed for master cueists.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full border border-neutral-800 hover:bg-neutral-900 text-neutral-400 hover:text-neutral-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 max-h-[60vh] overflow-y-auto pr-2">
          {TRICK_SHOTS.map((trick) => (
            <div
              key={trick.id}
              onClick={() => {
                onSelectTrick(trick);
                onClose();
              }}
              className="group p-5 rounded-xl border border-neutral-800 bg-neutral-900/60 hover:border-amber-500/50 hover:bg-neutral-900 transition-all cursor-pointer flex items-center justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <h3 className="text-base font-serif font-medium text-neutral-100">{trick.title}</h3>
                </div>
                <p className="text-xs text-neutral-400 max-w-lg leading-relaxed">{trick.description}</p>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-amber-400 group-hover:translate-x-1 transition-transform">
                <span>Play Puzzle</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
