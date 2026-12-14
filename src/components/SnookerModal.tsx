import React from 'react';
import { X, Sparkles, Clock } from 'lucide-react';

interface SnookerModalProps {
  onClose: () => void;
}

export const SnookerModal: React.FC<SnookerModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-md p-8 rounded-3xl border border-neutral-200 bg-white shadow-2xl space-y-6 text-center text-[#1F1A17] animate-in fade-in zoom-in-95 duration-200">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#9E1B24]/10 border border-[#9E1B24]/30 flex items-center justify-center text-[#9E1B24]">
          <Clock className="w-8 h-8 animate-pulse" />
        </div>

        <div className="space-y-2">
          <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-800 text-xs font-mono font-semibold uppercase">Coming Soon</span>
          <h2 className="text-2xl font-serif font-bold text-[#1F1A17]">Professional Snooker</h2>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Full 15-red English Snooker tables, professional rules, and international championship arenas are currently in development. Stay tuned!
          </p>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 text-xs font-semibold tracking-wider uppercase text-white bg-[#9E1B24] rounded-xl hover:bg-[#831818] transition-all"
        >
          Back to Lounge
        </button>
      </div>
    </div>
  );
};
