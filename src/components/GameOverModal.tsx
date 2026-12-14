import React from 'react';
import { Trophy, RotateCcw, Home, Sparkles } from 'lucide-react';

interface GameOverModalProps {
  title: string;
  message: string;
  onRestart: () => void;
  onLobby: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  title,
  message,
  onRestart,
  onLobby,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none">
      <div className="relative w-full max-w-md p-8 rounded-3xl border border-emerald-500/30 bg-white shadow-2xl text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="w-16 h-16 mx-auto rounded-full bg-emerald-600/10 border border-emerald-600/30 flex items-center justify-center text-emerald-700">
          <Trophy className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-serif font-bold text-red-600">{title}</h2>
          <p className="text-xs text-neutral-600 leading-relaxed">{message}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <button
            onClick={onRestart}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold tracking-wider uppercase text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-900/10"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Quick Rematch</span>
          </button>
          <button
            onClick={onLobby}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold tracking-wider uppercase text-neutral-700 bg-neutral-100 border border-emerald-200 rounded-xl hover:bg-neutral-200 transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Rooms Hub</span>
          </button>
        </div>
      </div>
    </div>
  );
};
