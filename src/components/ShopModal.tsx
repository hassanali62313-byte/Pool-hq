import React, { useState } from 'react';
import { X, ShoppingBag, Check, Sparkles, ShieldCheck, Zap, Target, RefreshCw } from 'lucide-react';

interface ShopModalProps {
  credits: number;
  onUpdateCredits: (newCredits: number) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  credits,
  onUpdateCredits,
  onClose,
}) => {
  const [tab, setTab] = useState<'cues' | 'tables' | 'upgrades'>('cues');
  const [ownedCues, setOwnedCues] = useState<string[]>(['mahogany']);
  const [ownedTables, setOwnedTables] = useState<string[]>(['crimson']);
  const [activeCue, setActiveCue] = useState<string>('mahogany');
  const [activeTable, setActiveTable] = useState<string>('crimson');

  const [cueStats, setCueStats] = useState({
    powerLevel: 1,
    aimLevel: 1,
    spinLevel: 1,
  });

  const cues = [
    { id: 'mahogany', name: 'Classic Walnut & Mahogany', price: 0, desc: 'Standard professional club cue.' },
    { id: 'carbon', name: 'Matte Carbon-Fiber Elite', price: 15000, desc: '+15% break-shot power and stability.' },
    { id: 'gold_ebony', name: 'Obsidian Gold-Inlaid Cue', price: 50000, desc: 'Luxury prestige cue for high rollers.' },
  ];

  const tables = [
    { id: 'crimson', name: 'Tournament Crimson Red Felt', price: 0, desc: 'Luxurious velvet burgundy tournament surface.' },
    { id: 'emerald', name: 'Classic Emerald Green', price: 10000, desc: 'Traditional club baize surface.' },
    { id: 'midnight', name: 'Royal Midnight Blue', price: 25000, desc: 'Deep sapphire navy velvet for elite VIP rooms.' },
  ];

  const handleBuyCue = (id: string, price: number) => {
    if (ownedCues.includes(id)) {
      setActiveCue(id);
      return;
    }
    if (credits < price) {
      alert('Insufficient credits! Claim free credits from your wallet.');
      return;
    }
    onUpdateCredits(credits - price);
    setOwnedCues([...ownedCues, id]);
    setActiveCue(id);
  };

  const handleBuyTable = (id: string, price: number) => {
    if (ownedTables.includes(id)) {
      setActiveTable(id);
      return;
    }
    if (credits < price) {
      alert('Insufficient credits! Claim free credits from your wallet.');
      return;
    }
    onUpdateCredits(credits - price);
    setOwnedTables([...ownedTables, id]);
    setActiveTable(id);
  };

  const handleUpgradeStat = (stat: 'powerLevel' | 'aimLevel' | 'spinLevel') => {
    const cost = 5000 * (cueStats[stat]);
    if (credits < cost) {
      alert(`Insufficient credits! You need ${cost.toLocaleString()} credits to upgrade.`);
      return;
    }
    onUpdateCredits(credits - cost);
    setCueStats(prev => ({ ...prev, [stat]: prev[stat] + 1 }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-2xl p-8 rounded-3xl border border-emerald-500/30 bg-white shadow-2xl space-y-6 text-[#1F1A17] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-emerald-100 pb-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-red-600">Equipment Shop & Locker</h2>
            <p className="text-xs text-neutral-500">Instantly equip legendary cues, luxury tables, and upgrade shot stats.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full border border-emerald-200 hover:bg-emerald-50 text-neutral-500 hover:text-[#1F1A17] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex rounded-xl bg-[#F0FDF4] p-1 border border-emerald-200">
          <button
            onClick={() => setTab('cues')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${tab === 'cues' ? 'bg-red-600 text-white shadow' : 'text-neutral-600 hover:text-[#1F1A17]'}`}
          >
            Legendary Cues
          </button>
          <button
            onClick={() => setTab('tables')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${tab === 'tables' ? 'bg-red-600 text-white shadow' : 'text-neutral-600 hover:text-[#1F1A17]'}`}
          >
            Luxury Table Felts
          </button>
          <button
            onClick={() => setTab('upgrades')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${tab === 'upgrades' ? 'bg-red-600 text-white shadow' : 'text-neutral-600 hover:text-[#1F1A17]'}`}
          >
            Stat Upgrades
          </button>
        </div>

        <div className="max-h-[50vh] overflow-y-auto pr-1">
          {tab === 'cues' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cues.map((cue) => {
                const owned = ownedCues.includes(cue.id);
                const active = activeCue === cue.id;
                return (
                  <div key={cue.id} className="p-5 rounded-2xl border border-emerald-200 bg-[#F0FDF4] flex flex-col justify-between space-y-3">
                    <div className="space-y-1">
                      <h4 className="text-sm font-serif font-bold text-[#1F1A17]">{cue.name}</h4>
                      <p className="text-xs text-neutral-600 leading-relaxed">{cue.desc}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-emerald-200">
                      <span className="text-xs font-mono font-bold text-red-600">{cue.price === 0 ? 'Free' : `${cue.price.toLocaleString()} Cr`}</span>
                      <button
                        onClick={() => handleBuyCue(cue.id, cue.price)}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-sm ${active ? 'bg-emerald-600 text-white' : owned ? 'bg-neutral-800 text-white' : 'bg-red-600 text-white hover:bg-red-700'}`}
                      >
                        {active ? 'Equipped' : owned ? 'Equip' : 'Instant Buy'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'tables' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tables.map((t) => {
                const owned = ownedTables.includes(t.id);
                const active = activeTable === t.id;
                return (
                  <div key={t.id} className="p-5 rounded-2xl border border-emerald-200 bg-[#F0FDF4] flex flex-col justify-between space-y-3">
                    <div className="space-y-1">
                      <h4 className="text-sm font-serif font-bold text-[#1F1A17]">{t.name}</h4>
                      <p className="text-xs text-neutral-600 leading-relaxed">{t.desc}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-emerald-200">
                      <span className="text-xs font-mono font-bold text-red-600">{t.price === 0 ? 'Free' : `${t.price.toLocaleString()} Cr`}</span>
                      <button
                        onClick={() => handleBuyTable(t.id, t.price)}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-sm ${active ? 'bg-emerald-600 text-white' : owned ? 'bg-neutral-800 text-white' : 'bg-red-600 text-white hover:bg-red-700'}`}
                      >
                        {active ? 'Equipped' : owned ? 'Equip' : 'Instant Buy'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl border border-emerald-200 bg-[#F0FDF4] flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-serif font-bold text-[#1F1A17] flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-600" />
                    <span>Break Shot Power (Level {cueStats.powerLevel})</span>
                  </h4>
                  <p className="text-xs text-neutral-500">Increases maximum break speed and cue strike force.</p>
                </div>
                <button
                  onClick={() => handleUpgradeStat('powerLevel')}
                  className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 shadow-sm"
                >
                  Upgrade ({(cueStats.powerLevel * 5000).toLocaleString()} Cr)
                </button>
              </div>

              <div className="p-4 rounded-2xl border border-emerald-200 bg-[#F0FDF4] flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-serif font-bold text-[#1F1A17] flex items-center gap-2">
                    <Target className="w-4 h-4 text-emerald-600" />
                    <span>Aim Guide Precision (Level {cueStats.aimLevel})</span>
                  </h4>
                  <p className="text-xs text-neutral-500">Extends aiming line indicator and ghost ball accuracy.</p>
                </div>
                <button
                  onClick={() => handleUpgradeStat('aimLevel')}
                  className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 shadow-sm"
                >
                  Upgrade ({(cueStats.aimLevel * 5000).toLocaleString()} Cr)
                </button>
              </div>

              <div className="p-4 rounded-2xl border border-emerald-200 bg-[#F0FDF4] flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-serif font-bold text-[#1F1A17] flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-emerald-600" />
                    <span>English Spin Control (Level {cueStats.spinLevel})</span>
                  </h4>
                  <p className="text-xs text-neutral-500">Enhances cue ball draw, follow, and side-spin reactivity.</p>
                </div>
                <button
                  onClick={() => handleUpgradeStat('spinLevel')}
                  className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 shadow-sm"
                >
                  Upgrade ({(cueStats.spinLevel * 5000).toLocaleString()} Cr)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
