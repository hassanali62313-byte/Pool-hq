import React, { useState } from 'react';
import { X, Trophy, Flame, Award, Users, ShieldAlert } from 'lucide-react';

interface TournamentsModalProps {
  onClose: () => void;
  onJoinTournament: () => void;
}

export const TournamentsModal: React.FC<TournamentsModalProps> = ({
  onClose,
  onJoinTournament,
}) => {
  const [selectedTournament, setSelectedTournament] = useState<'saturday' | 'elite'>('saturday');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-xl p-8 rounded-3xl border border-emerald-500/30 bg-white shadow-2xl space-y-6 text-[#1F1A17] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-emerald-100 pb-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-red-600">Grand Billiards Tournaments & Brackets</h2>
            <p className="text-xs text-neutral-500">Compete in knockout elimination stages for massive credit prize pools.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full border border-emerald-200 hover:bg-emerald-50 text-neutral-500 hover:text-[#1F1A17] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setSelectedTournament('saturday')}
              className={`p-4 rounded-2xl border text-left space-y-1 transition-all ${selectedTournament === 'saturday' ? 'border-red-600 bg-red-600/5 shadow-md' : 'border-emerald-200 bg-[#F0FDF4]'}`}
            >
              <span className="text-[10px] font-mono font-bold text-red-600 uppercase">Saturday Masters</span>
              <div className="text-sm font-serif font-bold text-[#1F1A17]">100,000 Cr Pool</div>
              <p className="text-[11px] text-neutral-500">Entry: 5,000 Cr</p>
            </button>

            <button
              onClick={() => setSelectedTournament('elite')}
              className={`p-4 rounded-2xl border text-left space-y-1 transition-all ${selectedTournament === 'elite' ? 'border-red-600 bg-red-600/5 shadow-md' : 'border-emerald-200 bg-[#F0FDF4]'}`}
            >
              <span className="text-[10px] font-mono font-bold text-red-600 uppercase">VIP Grand Slam</span>
              <div className="text-sm font-serif font-bold text-[#1F1A17]">500,000 Cr Pool</div>
              <p className="text-[11px] text-neutral-500">Entry: 25,000 Cr</p>
            </button>
          </div>

          <div className="p-5 rounded-2xl bg-[#F0FDF4] border border-emerald-200 space-y-3">
            <h4 className="text-sm font-serif font-bold text-[#1F1A17]">Knockout Bracket Preview (Quarter-Finals)</h4>
            <div className="grid grid-cols-3 gap-2 text-[11px] font-mono text-center">
              <div className="p-2 rounded bg-white border border-emerald-200 shadow-sm">
                <div className="font-bold text-emerald-700">Match 1</div>
                <div>Alex Vance vs Hassan Ali</div>
              </div>
              <div className="p-2 rounded bg-white border border-emerald-200 shadow-sm">
                <div className="font-bold text-emerald-700">Match 2</div>
                <div>Viktor vs Elena</div>
              </div>
              <div className="p-2 rounded bg-white border border-emerald-200 shadow-sm">
                <div className="font-bold text-emerald-700">Finals</div>
                <div>TBD vs TBD</div>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs text-neutral-600">
            <div className="flex justify-between p-3 rounded-xl bg-[#F0FDF4] border border-emerald-200">
              <span>Participants Enrolled:</span>
              <strong className="text-[#1F1A17]">64 / 128 Players</strong>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-[#F0FDF4] border border-emerald-200">
              <span>Admin Fee:</span>
              <strong className="text-[#1F1A17]">5% (Winner Takes 95%)</strong>
            </div>
          </div>

          <button
            onClick={() => {
              onJoinTournament();
              onClose();
            }}
            className="w-full py-3.5 text-xs font-semibold tracking-wider uppercase text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-900/20"
          >
            Register & Join Tournament ({selectedTournament === 'saturday' ? '5,000 Cr' : '25,000 Cr'})
          </button>
        </div>
      </div>
    </div>
  );
};
