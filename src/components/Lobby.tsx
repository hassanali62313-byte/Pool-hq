import React from 'react';
import { GameMode, TableConfig, AtmospherePreset } from '../types';
import { Play, Users, Sparkles, Timer, Shield, Sliders } from 'lucide-react';

interface LobbyProps {
  onStartGame: (mode: GameMode) => void;
  config: TableConfig;
  onUpdateConfig: (newConfig: Partial<TableConfig>) => void;
  onOpenCustomizer: () => void;
}

export const Lobby: React.FC<LobbyProps> = ({
  onStartGame,
  config,
  onUpdateConfig,
  onOpenCustomizer,
}) => {
  return (
    <div className="relative min-h-[calc(100vh-73px)] flex flex-col items-center justify-center p-6 bg-neutral-950 text-neutral-100 overflow-hidden select-none">
      {/* Cinematic ambient background glow & rain effect lines */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(217,119,6,0.08)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute inset-0 bg-neutral-950/40 pointer-events-none backdrop-blur-[2px]" />

      <div className="relative z-10 max-w-4xl w-full mx-auto text-center space-y-12">
        {/* Header Title */}
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400 text-xs tracking-widest uppercase font-mono">
            <span>Noir Edition</span>
            <span>·</span>
            <span>Executive Suite</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-serif font-bold tracking-tight text-neutral-100">
            Executive <span className="text-amber-400 italic">Pool</span>
          </h1>
          <p className="max-w-xl mx-auto text-sm md:text-base text-neutral-400 font-light leading-relaxed">
            Step into a dimly lit private noir lounge with rain-streaked windows, dark walnut paneling, and obsidian felt tables.
          </p>
        </div>

        {/* Game Mode Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
          {/* Mode 1: AI Opponent */}
          <div 
            onClick={() => onStartGame('AI')}
            className="group relative p-6 rounded-xl border border-neutral-800 bg-neutral-900/60 hover:border-amber-500/50 hover:bg-neutral-900 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-serif font-medium text-neutral-100">Classic 8-Ball vs AI</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Test your precision against an executive AI opponent with realistic shot calculation and tactical play.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-medium text-amber-400">
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Launch Match</span>
            </div>
          </div>

          {/* Mode 2: Local 2P */}
          <div 
            onClick={() => onStartGame('LOCAL_2P')}
            className="group relative p-6 rounded-xl border border-neutral-800 bg-neutral-900/60 hover:border-amber-500/50 hover:bg-neutral-900 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-serif font-medium text-neutral-100">Pass & Play (2 Player)</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Share the lounge with a rival cueist. Take alternate turns on the luxury obsidian felt table.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-medium text-amber-400">
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start 2-Player</span>
            </div>
          </div>

          {/* Mode 3: Trick Shots */}
          <div 
            onClick={() => onStartGame('TRICKS')}
            className="group relative p-6 rounded-xl border border-neutral-800 bg-neutral-900/60 hover:border-amber-500/50 hover:bg-neutral-900 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-serif font-medium text-neutral-100">Trick Shot Puzzles</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Solve intricate billiard geometries and bank shots crafted for masters of the cue.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-medium text-amber-400">
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Explore Puzzles</span>
            </div>
          </div>

          {/* Mode 4: Timed Practice */}
          <div 
            onClick={() => onStartGame('TIMED_PRACTICE')}
            className="group relative p-6 rounded-xl border border-neutral-800 bg-neutral-900/60 hover:border-amber-500/50 hover:bg-neutral-900 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
                <Timer className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-serif font-medium text-neutral-100">Timed Break & Score</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Break the rack against the clock. Rack up consecutive pots before the countdown expires.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-medium text-amber-400">
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Time Attack</span>
            </div>
          </div>
        </div>

        {/* Atmosphere Presets Quick Bar */}
        <div className="p-6 rounded-xl border border-neutral-800 bg-neutral-950/80 backdrop-blur space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs tracking-widest uppercase text-neutral-400 font-medium">Lounge Atmosphere Presets</h4>
            <button 
              onClick={onOpenCustomizer}
              className="text-xs text-amber-400 hover:underline flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Advanced Table Setup</span>
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { id: 'HEAVY_RAIN', label: 'Heavy Rain & Fog' },
              { id: 'AMBER_LOUNGE', label: 'Amber Lounge' },
              { id: 'OBSIDIAN_NIGHT', label: 'Obsidian Night' },
              { id: 'SMOKY_CLUB', label: 'Smoky Club' },
            ].map((preset) => (
              <button
                key={preset.id}
                onClick={() => onUpdateConfig({ atmosphere: preset.id as AtmospherePreset })}
                className={`px-4 py-2.5 rounded-lg text-xs font-medium border transition-all ${config.atmosphere === preset.id ? 'border-amber-400 bg-amber-500/10 text-amber-300' : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-neutral-200'}`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
