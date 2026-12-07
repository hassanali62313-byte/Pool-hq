import React from 'react';
import { Trophy, RotateCcw, Home } from 'lucide-react';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none">
      <div className="relative w-full max-w-md p-8 rounded-2xl border border-neutral-800 bg-neutral-950 text-neutral-100 shadow-2xl text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <Trophy className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-serif font-bold text-neutral-100">{title}</h2>
          <p className="text-sm text-neutral-400 leading-relaxed">{message}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <button
            onClick={onRestart}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-xs font-medium tracking-wider uppercase text-neutral-900 bg-amber-400 rounded-xl hover:bg-amber-300 transition-colors shadow-lg shadow-amber-400/10"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
          <button
            onClick={onLobby}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-xs font-medium tracking-wider uppercase text-neutral-300 bg-neutral-900 border border-neutral-800 rounded-xl hover:bg-neutral-800 hover:text-neutral-100 transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Lounge Lobby</span>
          </button>
        </div>
      </div>
    </div>
  );
};
