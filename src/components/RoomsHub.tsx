import React, { useState } from 'react';
import { GameMode } from '../types';
import { Play, Shield, Users, Trophy, DollarSign, Wallet, ArrowUpRight, Award, Flame, Gift, Sparkles, Crown, Share2, Target } from 'lucide-react';

interface RoomsHubProps {
  credits: number;
  onUpdateCredits: (newCredits: number) => void;
  onStartGame: (mode: GameMode, roomFee: number, prizePool: number) => void;
  onOpenCashExchange: () => void;
  onOpenTournaments: () => void;
  onOpenLeaderboard: () => void;
  onOpenDailyReward: () => void;
  onOpenReferral: () => void;
  onOpenVipPass: () => void;
  onOpenChallenges: () => void;
}

export const RoomsHub: React.FC<RoomsHubProps> = ({
  credits,
  onUpdateCredits,
  onStartGame,
  onOpenCashExchange,
  onOpenTournaments,
  onOpenLeaderboard,
  onOpenDailyReward,
  onOpenReferral,
  onOpenVipPass,
  onOpenChallenges,
}) => {
  const rooms = [
    {
      id: 'training',
      name: 'Free Training Room',
      desc: 'Practice your cue angles and break shots with zero stakes.',
      fee: 0,
      prize: 0,
      badge: 'Free',
      mode: 'TIMED_PRACTICE' as GameMode,
    },
    {
      id: 'ai_bot',
      name: 'Computer AI Arena',
      desc: 'Test your tactical skills against our intelligent AI opponent.',
      fee: 100,
      prize: 190,
      badge: 'Mid Tier',
      mode: 'AI' as GameMode,
    },
    {
      id: 'mid_tier',
      name: 'Pro Lounge (2P Online)',
      desc: 'Wager 1,000 credits. Winner takes all (5% admin fee).',
      fee: 1000,
      prize: 1900,
      badge: 'Pro Tier',
      mode: 'LOCAL_2P' as GameMode,
    },
    {
      id: 'ultra_exclusive',
      name: 'Ultra Exclusive High-Roller Arena',
      desc: 'For elite cue masters only. Entry: 10,000 Credits | Stakes: 19,000 Credits.',
      fee: 10000,
      prize: 19000,
      badge: 'VIP Elite',
      mode: 'AI' as GameMode,
    },
  ];

  return (
    <div className="relative min-h-[calc(100vh-73px)] p-6 md:p-10 bg-[#F0FDF4] text-[#1F1A17] select-none space-y-8 max-w-7xl mx-auto">
      {/* Top Wallet & Quick Actions Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-6 rounded-3xl border border-emerald-500/30 bg-white shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600/10 border border-emerald-600/30 flex items-center justify-center text-emerald-700">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-mono uppercase text-neutral-500">Player Wallet Balance</div>
            <div className="text-2xl font-serif font-bold text-emerald-700">
              {credits.toLocaleString()} <span className="text-sm font-sans text-neutral-600">Credits</span>
            </div>
          </div>
          <button
            onClick={() => onUpdateCredits(credits + 50000)}
            className="ml-4 px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-md hover:bg-emerald-700 transition-all flex items-center gap-1.5"
          >
            <Gift className="w-4 h-4" />
            <span>+50k Free Credits</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onOpenDailyReward}
            className="px-4 py-2.5 bg-amber-500 text-neutral-950 text-xs font-bold rounded-xl shadow-md hover:bg-amber-400 transition-all flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>Spin Wheel & Streaks</span>
          </button>
          <button
            onClick={onOpenChallenges}
            className="px-4 py-2.5 bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center gap-1.5"
          >
            <Target className="w-4 h-4" />
            <span>Daily Challenges</span>
          </button>
          <button
            onClick={onOpenReferral}
            className="px-4 py-2.5 bg-purple-600 text-white text-xs font-semibold rounded-xl shadow-md hover:bg-purple-700 transition-all flex items-center gap-1.5"
          >
            <Share2 className="w-4 h-4" />
            <span>Invite & Earn</span>
          </button>
          <button
            onClick={onOpenVipPass}
            className="px-4 py-2.5 bg-red-600 text-white text-xs font-semibold rounded-xl shadow-md hover:bg-red-700 transition-all flex items-center gap-1.5"
          >
            <Crown className="w-4 h-4" />
            <span>VIP Pass</span>
          </button>
          <button
            onClick={onOpenCashExchange}
            className="px-4 py-2.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl shadow-md hover:bg-emerald-700 transition-all flex items-center gap-2"
          >
            <DollarSign className="w-4 h-4" />
            <span>Cash Out</span>
          </button>
          <button
            onClick={onOpenTournaments}
            className="px-4 py-2.5 bg-red-600 text-white text-xs font-semibold rounded-xl shadow-md hover:bg-red-700 transition-all flex items-center gap-2"
          >
            <Trophy className="w-4 h-4" />
            <span>Tournaments</span>
          </button>
          <button
            onClick={onOpenLeaderboard}
            className="px-4 py-2.5 border border-emerald-300 bg-white text-neutral-800 text-xs font-semibold rounded-xl hover:bg-emerald-50 transition-all flex items-center gap-2"
          >
            <Award className="w-4 h-4 text-emerald-600" />
            <span>Leaderboard</span>
          </button>
        </div>
      </div>

      {/* 4 Play Rooms Grid */}
      <div className="space-y-4">
        <h3 className="text-xl font-serif font-bold text-[#1F1A17] tracking-tight">Select Billiards Room</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {rooms.map((room) => (
            <div
              key={room.id}
              className="p-6 rounded-3xl border border-emerald-500/30 bg-white shadow-lg hover:shadow-xl transition-all space-y-5 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold ${room.badge === 'Free' ? 'bg-emerald-100 text-emerald-800' : room.badge === 'Mid Tier' ? 'bg-emerald-600/10 text-emerald-700' : 'bg-red-600/10 text-red-600'}`}>
                    {room.badge}
                  </span>
                  <div className="text-xs font-mono text-neutral-500">
                    Entry: <strong className="text-red-600 font-bold">{room.fee === 0 ? 'Free' : `${room.fee.toLocaleString()} Cr`}</strong>
                  </div>
                </div>

                <h4 className="text-lg font-serif font-bold text-[#1F1A17]">{room.name}</h4>
                <p className="text-xs text-neutral-600 leading-relaxed">{room.desc}</p>
              </div>

              <div className="pt-4 border-t border-emerald-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-neutral-400 uppercase">Prize Pool / Stake</span>
                  <div className="text-sm font-serif font-bold text-emerald-700">
                    {room.prize === 0 ? 'Practice Mode' : `${room.prize.toLocaleString()} Credits`}
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (credits < room.fee) {
                      alert(`Insufficient credits! You need at least ${room.fee.toLocaleString()} credits to enter this room.`);
                      return;
                    }
                    onStartGame(room.mode, room.fee, room.prize);
                  }}
                  className="px-6 py-3 bg-emerald-600 text-white text-xs font-semibold uppercase tracking-wider rounded-xl hover:bg-emerald-700 shadow-md shadow-emerald-900/10 transition-all flex items-center gap-2"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Enter Room</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
