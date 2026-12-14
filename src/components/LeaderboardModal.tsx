import React, { useState } from 'react';
import { X, Trophy, Award, Medal, Globe, Sparkles } from 'lucide-react';

interface LeaderboardModalProps {
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ onClose }) => {
  const [regionFilter, setRegionFilter] = useState<'all' | 'pk' | 'uae' | 'uk' | 'jp'>('all');

  const leaders = [
    { rank: 1, name: 'Alex "The Shark" Vance', country: 'United Kingdom', flag: '🇬🇧', region: 'uk', tier: 'Diamond 💎', wins: 142, credits: '1,250,000 Cr', streak: 18 },
    { rank: 2, name: 'Hassan Ali', country: 'Pakistan', flag: '🇵🇰', region: 'pk', tier: 'Platinum 👑', wins: 98, credits: '890,500 Cr', streak: 12 },
    { rank: 3, name: 'Viktor Rostov', country: 'Japan', flag: '🇯🇵', region: 'jp', tier: 'Gold 🥇', wins: 85, credits: '740,200 Cr', streak: 9 },
    { rank: 4, name: 'Elena Sterling', country: 'United Arab Emirates', flag: '🇦🇪', region: 'uae', tier: 'Silver 🥈', wins: 72, credits: '550,000 Cr', streak: 6 },
    { rank: 5, name: 'Tariq Mehmood', country: 'Pakistan', flag: '🇵🇰', region: 'pk', tier: 'Bronze 🥉', wins: 64, credits: '420,100 Cr', streak: 4 },
  ];

  const filteredLeaders = regionFilter === 'all' ? leaders : leaders.filter(l => l.region === regionFilter);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg p-8 rounded-3xl border border-emerald-500/30 bg-white shadow-2xl space-y-6 text-[#1F1A17] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-emerald-100 pb-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-red-600">Country Leaderboards & Regional Pride</h2>
            <p className="text-xs text-neutral-500">Top billiards sharks ranked by country and global earnings.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full border border-emerald-200 hover:bg-emerald-50 text-neutral-500 hover:text-[#1F1A17] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Region Filter */}
        <div className="flex rounded-xl bg-[#F0FDF4] p-1 border border-emerald-200 gap-1 overflow-x-auto">
          {[
            { id: 'all', label: 'Global' },
            { id: 'pk', label: '🇵🇰 Pakistan' },
            { id: 'uae', label: '🇦🇪 UAE' },
            { id: 'uk', label: '🇬🇧 UK' },
            { id: 'jp', label: '🇯🇵 Japan' },
          ].map((reg) => (
            <button
              key={reg.id}
              onClick={() => setRegionFilter(reg.id as any)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${regionFilter === reg.id ? 'bg-red-600 text-white shadow' : 'text-neutral-600 hover:text-[#1F1A17]'}`}
            >
              {reg.label}
            </button>
          ))}
        </div>

        <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
          {filteredLeaders.map((l) => (
            <div key={l.rank} className="flex items-center justify-between p-4 rounded-2xl bg-[#F0FDF4] border border-emerald-200 hover:border-emerald-400 transition-all shadow-sm">
              <div className="flex items-center gap-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-serif font-bold text-xs ${l.rank === 1 ? 'bg-amber-400 text-neutral-950 shadow-md' : l.rank === 2 ? 'bg-slate-300 text-neutral-900' : l.rank === 3 ? 'bg-amber-700 text-white' : 'bg-neutral-200 text-neutral-700'}`}>
                  {l.rank}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base">{l.flag}</span>
                    <h4 className="text-sm font-serif font-bold text-[#1F1A17]">{l.name}</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-600/10 text-emerald-700 font-semibold">{l.tier}</span>
                  </div>
                  <p className="text-[11px] text-neutral-500">{l.country} · {l.wins} Wins · Streak: {l.streak}</p>
                </div>
              </div>
              <div className="text-right font-mono text-xs font-bold text-emerald-700">
                {l.credits}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
