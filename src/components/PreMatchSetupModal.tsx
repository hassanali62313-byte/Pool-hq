import React, { useState } from 'react';
import { X, Check, Target, Zap, RefreshCw, Trophy, Globe, ShoppingBag, ArrowRight, ArrowLeft } from 'lucide-react';
import { GameMode, TableConfig } from '../types';

interface PreMatchSetupModalProps {
  roomFee: number;
  prizePool: number;
  gameMode: GameMode;
  credits: number;
  onConfirmMatch: (setup: { cue: string; arena: string; table: TableConfig }) => void;
  onClose: () => void;
}

export const PreMatchSetupModal: React.FC<PreMatchSetupModalProps> = ({
  roomFee,
  prizePool,
  gameMode,
  credits,
  onConfirmMatch,
  onClose,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Load from localStorage or defaults
  const [cues, setCues] = useState(() => {
    try {
      const saved = localStorage.getItem('pool_cues_catalog');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'mahogany', name: 'Classic Walnut & Mahogany', price: 0, power: 5, aim: 5, spin: 5, available: true },
      { id: 'carbon', name: 'Matte Carbon-Fiber Elite', price: 15000, power: 8, aim: 7, spin: 7, available: true },
      { id: 'gold_ebony', name: 'Obsidian Gold-Inlaid Cue', price: 50000, power: 10, aim: 10, spin: 9, available: true },
    ];
  });

  const [arenas, setArenas] = useState(() => {
    try {
      const saved = localStorage.getItem('pool_arenas_catalog');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'pk', country: 'Pakistan', flag: '🇵🇰', name: 'Lahore Royal Billiards Club', entry: roomFee, prize: prizePool, active: true },
      { id: 'uae', country: 'United Arab Emirates', flag: '🇦🇪', name: 'Dubai Burj Al Arab Luxury Lounge', entry: roomFee * 2, prize: prizePool * 2, active: true },
      { id: 'uk', country: 'United Kingdom', flag: '🇬🇧', name: 'London Westminster Cue Club', entry: roomFee * 5, prize: prizePool * 5, active: true },
      { id: 'jp', country: 'Japan', flag: '🇯🇵', name: 'Tokyo Neon Neon Billiards Arena', entry: roomFee * 10, prize: prizePool * 10, active: true },
    ];
  });

  const [tables, setTables] = useState(() => {
    try {
      const saved = localStorage.getItem('pool_tables_catalog');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'crimson', name: 'Tournament Crimson Red Felt', price: 0, felt: 'crimson' },
      { id: 'emerald', name: 'Classic Emerald Green Baize', price: 10000, felt: 'emerald' },
      { id: 'midnight', name: 'Royal Midnight Blue Velvet', price: 25000, felt: 'midnight' },
    ];
  });

  const [selectedCue, setSelectedCue] = useState(cues[0]?.id || 'mahogany');
  const [selectedArena, setSelectedArena] = useState(arenas[0]?.id || 'pk');
  const [selectedTable, setSelectedTable] = useState(tables[0]?.id || 'crimson');

  const handleStart = () => {
    const tableObj = tables.find((t: any) => t.id === selectedTable);
    const tableConfig: TableConfig = {
      felt: tableObj ? tableObj.felt : 'crimson',
      trim: 'brass',
      cue: selectedCue,
      atmosphere: 'AMBER_LOUNGE',
    };
    onConfirmMatch({
      cue: selectedCue,
      arena: selectedArena,
      table: tableConfig,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-2xl p-8 rounded-3xl border border-emerald-500/30 bg-[#F0FDF4] shadow-2xl space-y-6 text-[#1F1A17] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-emerald-200 pb-4 bg-white -mx-8 -mt-8 p-8 rounded-t-3xl">
          <div>
            <div className="text-[10px] font-mono uppercase text-emerald-700 font-bold">Step {step} of 3 — Pre-Match Setup</div>
            <h2 className="text-xl font-serif font-bold text-red-600">
              {step === 1 && 'Select Your Cue Stick'}
              {step === 2 && 'Select Country & Arena'}
              {step === 3 && 'Select Pool Table Design'}
            </h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full border border-emerald-200 hover:bg-emerald-50 text-neutral-500 hover:text-[#1F1A17] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="flex gap-2">
          {[1, 2, 3].map((s) => (
            <div key={s} className={`flex-1 h-1.5 rounded-full transition-all ${s <= step ? 'bg-emerald-600' : 'bg-neutral-200'}`} />
          ))}
        </div>

        {/* Step 1: Cue Stick */}
        {step === 1 && (
          <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-3">
              {cues.map((cue: any) => {
                const isSelected = selectedCue === cue.id;
                return (
                  <div
                    key={cue.id}
                    onClick={() => setSelectedCue(cue.id)}
                    className={`p-5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${isSelected ? 'border-emerald-600 bg-white shadow-md ring-2 ring-emerald-500/20' : 'border-emerald-200 bg-white/70 hover:bg-white'}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <strong className="text-sm font-serif font-bold text-[#1F1A17]">{cue.name}</strong>
                        {isSelected && <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-mono">Equipped</span>}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-neutral-600 font-mono pt-1">
                        <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-red-600" /> Power: {cue.power}</span>
                        <span className="flex items-center gap-1"><Target className="w-3.5 h-3.5 text-emerald-600" /> Aim: {cue.aim}</span>
                        <span className="flex items-center gap-1"><RefreshCw className="w-3.5 h-3.5 text-amber-600" /> Spin: {cue.spin}</span>
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs font-bold text-red-600">
                      {cue.price === 0 ? 'Free' : `${cue.price.toLocaleString()} Cr`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Country / Arena */}
        {step === 2 && (
          <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-3">
              {arenas.map((arena: any) => {
                const isSelected = selectedArena === arena.id;
                return (
                  <div
                    key={arena.id}
                    onClick={() => setSelectedArena(arena.id)}
                    className={`p-5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${isSelected ? 'border-emerald-600 bg-white shadow-md ring-2 ring-emerald-500/20' : 'border-emerald-200 bg-white/70 hover:bg-white'}`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-3xl">{arena.flag}</span>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <strong className="text-sm font-serif font-bold text-[#1F1A17]">{arena.name}</strong>
                          <span className="text-xs text-neutral-500 font-mono">({arena.country})</span>
                        </div>
                        <div className="text-xs text-neutral-600 font-mono">
                          Entry: <strong className="text-red-600">{arena.entry.toLocaleString()} Cr</strong> · Prize: <strong className="text-emerald-700">{arena.prize.toLocaleString()} Cr</strong>
                        </div>
                      </div>
                    </div>
                    {isSelected && <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-mono font-bold">Selected</span>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Pool Table Design */}
        {step === 3 && (
          <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-3">
              {tables.map((t: any) => {
                const isSelected = selectedTable === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTable(t.id)}
                    className={`p-5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${isSelected ? 'border-emerald-600 bg-white shadow-md ring-2 ring-emerald-500/20' : 'border-emerald-200 bg-white/70 hover:bg-white'}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl shadow-inner flex items-center justify-center text-white font-bold text-xs ${t.felt === 'crimson' ? 'bg-red-700' : t.felt === 'emerald' ? 'bg-emerald-700' : 'bg-blue-900'}`}>
                        🎱
                      </div>
                      <div className="space-y-0.5">
                        <strong className="text-sm font-serif font-bold text-[#1F1A17]">{t.name}</strong>
                        <p className="text-xs text-neutral-500 font-mono">Felt Style: {t.felt.toUpperCase()}</p>
                      </div>
                    </div>
                    {isSelected && <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-mono font-bold">Selected</span>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="flex items-center justify-between pt-4 border-t border-emerald-200">
          {step > 1 ? (
            <button
              onClick={() => setStep((s) => (s - 1) as any)}
              className="px-5 py-2.5 border border-emerald-300 bg-white text-neutral-700 text-xs font-semibold rounded-xl hover:bg-emerald-50 flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          ) : <div />}

          {step < 3 ? (
            <button
              onClick={() => setStep((s) => (s + 1) as any)}
              className="px-6 py-2.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 shadow-md flex items-center gap-1.5"
            >
              <span>Next Step</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleStart}
              className="px-6 py-2.5 bg-red-600 text-white text-xs font-semibold uppercase tracking-wider rounded-xl hover:bg-red-700 shadow-lg flex items-center gap-2"
            >
              <Trophy className="w-4 h-4" />
              <span>Start Match Now</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
