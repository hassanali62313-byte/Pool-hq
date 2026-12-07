import React from 'react';
import { TableConfig, FeltColor, MetalTrim, CueStyle, AtmospherePreset } from '../types';
import { X, Check } from 'lucide-react';

interface TableCustomizerProps {
  config: TableConfig;
  onUpdateConfig: (newConfig: Partial<TableConfig>) => void;
  onClose: () => void;
}

export const TableCustomizer: React.FC<TableCustomizerProps> = ({
  config,
  onUpdateConfig,
  onClose,
}) => {
  const feltOptions: { id: FeltColor; name: string; colorClass: string }[] = [
    { id: 'obsidian', name: 'Obsidian Black', colorClass: 'bg-neutral-900 border-neutral-700' },
    { id: 'slate', name: 'Slate Grey', colorClass: 'bg-slate-700 border-slate-500' },
    { id: 'midnight', name: 'Midnight Blue', colorClass: 'bg-blue-950 border-blue-800' },
    { id: 'emerald', name: 'Emerald Velvet', colorClass: 'bg-emerald-900 border-emerald-700' },
  ];

  const trimOptions: { id: MetalTrim; name: string; desc: string }[] = [
    { id: 'brass', name: 'Brushed Brass', desc: 'Warm executive luxury' },
    { id: 'chrome', name: 'Polished Chrome', desc: 'Sleek noir silver' },
    { id: 'rosegold', name: 'Rose Gold', desc: 'Modern high-roller accent' },
    { id: 'bronze', name: 'Antique Bronze', desc: 'Classic club heritage' },
  ];

  const cueOptions: { id: CueStyle; name: string }[] = [
    { id: 'mahogany', name: 'Dark Walnut & Mahogany' },
    { id: 'ebony', name: 'Obsidian Ebony' },
    { id: 'carbon', name: 'Matte Carbon Fiber' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none">
      <div className="relative w-full max-w-2xl p-8 rounded-2xl border border-neutral-800 bg-neutral-950 text-neutral-100 shadow-2xl space-y-8 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
          <div>
            <h2 className="text-xl font-serif font-semibold text-amber-400">Executive Table Customizer</h2>
            <p className="text-xs text-neutral-400">Tailor your pool table surface, metal trims, and lounge atmosphere.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full border border-neutral-800 hover:bg-neutral-900 text-neutral-400 hover:text-neutral-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
          {/* Felt Selection */}
          <div className="space-y-3">
            <label className="text-xs font-mono uppercase text-neutral-400 tracking-wider">Table Felt Surface</label>
            <div className="grid grid-cols-2 gap-3">
              {feltOptions.map((f) => (
                <button
                  key={f.id}
                  onClick={() => onUpdateConfig({ felt: f.id })}
                  className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all ${config.felt === f.id ? 'border-amber-400 bg-amber-500/10 text-neutral-100' : 'border-neutral-800 bg-neutral-900/50 text-neutral-400 hover:border-neutral-700'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border ${f.colorClass}`} />
                    <span className="text-sm font-medium">{f.name}</span>
                  </div>
                  {config.felt === f.id && <Check className="w-4 h-4 text-amber-400" />}
                </button>
              ))}
            </div>
          </div>

          {/* Metal Trim */}
          <div className="space-y-3">
            <label className="text-xs font-mono uppercase text-neutral-400 tracking-wider">Rail Accents & Hardware</label>
            <div className="grid grid-cols-2 gap-3">
              {trimOptions.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onUpdateConfig({ trim: t.id })}
                  className={`p-4 rounded-xl border text-left transition-all ${config.trim === t.id ? 'border-amber-400 bg-amber-500/10 text-neutral-100' : 'border-neutral-800 bg-neutral-900/50 text-neutral-400 hover:border-neutral-700'}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">{t.name}</span>
                    {config.trim === t.id && <Check className="w-4 h-4 text-amber-400" />}
                  </div>
                  <p className="text-xs text-neutral-500">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Cue Style */}
          <div className="space-y-3">
            <label className="text-xs font-mono uppercase text-neutral-400 tracking-wider">Cue Stick Craftsmanship</label>
            <div className="grid grid-cols-3 gap-3">
              {cueOptions.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onUpdateConfig({ cue: c.id })}
                  className={`p-3 rounded-xl border text-center transition-all ${config.cue === c.id ? 'border-amber-400 bg-amber-500/10 text-neutral-100' : 'border-neutral-800 bg-neutral-900/50 text-neutral-400 hover:border-neutral-700'}`}
                >
                  <span className="text-xs font-medium">{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-neutral-800">
          <button
            onClick={onClose}
            className="px-6 py-2.5 text-xs font-medium tracking-wider uppercase text-neutral-900 bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors shadow-lg shadow-amber-400/10"
          >
            Apply & Return
          </button>
        </div>
      </div>
    </div>
  );
};
