import React, { useEffect, useMemo, useState } from 'react';
import { PlayerProfile } from '../types';
import { soundSystem } from '../utils/audio';
import {
  fetchSupabaseLeaderboard,
  isSupabaseConfigured,
  SupabaseLeaderboardRow,
} from '../utils/supabase';
import { X, Trophy, Crown } from 'lucide-react';

interface LeaderboardModalProps {
  profile: PlayerProfile;
  onClose: () => void;
}

type Segment = 'overall' | 'ludo' | 'pool_8ball' | 'snooker';

const REGION_META: Record<string, { country: string; flag: string }> = {
  pk: { country: 'Pakistan', flag: '🇵🇰' },
  uae: { country: 'UAE', flag: '🇦🇪' },
  uk: { country: 'United Kingdom', flag: '🇬🇧' },
  jp: { country: 'Japan', flag: '🇯🇵' },
};

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ profile, onClose }) => {
  const [segment, setSegment] = useState<Segment>('overall');
  const [regionFilter, setRegionFilter] = useState<'all' | 'pk' | 'uae' | 'uk' | 'jp'>('all');
  const [remoteRows, setRemoteRows] = useState<SupabaseLeaderboardRow[]>([]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    fetchSupabaseLeaderboard(50).then((rows) => {
      if (!cancelled && rows.length > 0) setRemoteRows(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const leaders = useMemo(() => {
    const base =
      remoteRows.length > 0
        ? remoteRows.map((r) => {
            const meta = REGION_META[r.region] || REGION_META.pk;
            return {
              id: r.id,
              name: r.display_name,
              country: meta.country,
              flag: meta.flag,
              region: r.region || 'pk',
              tier: `Lv.${r.level}`,
              poolWins: r.pool_wins || 0,
              snookerWins: r.snooker_wins || 0,
              ludoWins: r.ludo_wins || 0,
              streak: r.win_streak || 0,
            };
          })
        : [
            { id: '1', name: 'Alex "The Cue" Vance', country: 'United Kingdom', flag: '🇬🇧', region: 'uk', tier: 'Grandmaster', poolWins: 68, snookerWins: 42, ludoWins: 32, streak: 14 },
            { id: '2', name: 'Hassan Ali', country: 'Pakistan', flag: '🇵🇰', region: 'pk', tier: 'Club Legend', poolWins: 54, snookerWins: 31, ludoWins: 48, streak: 11 },
            { id: '3', name: 'Kenji Takahashi', country: 'Japan', flag: '🇯🇵', region: 'jp', tier: 'Pro Tactician', poolWins: 41, snookerWins: 38, ludoWins: 25, streak: 9 },
            { id: '4', name: 'Amina Al-Mansoor', country: 'UAE', flag: '🇦🇪', region: 'uae', tier: 'Pro Tactician', poolWins: 29, snookerWins: 18, ludoWins: 61, streak: 8 },
            { id: '5', name: 'Tariq Mehmood', country: 'Pakistan', flag: '🇵🇰', region: 'pk', tier: 'Challenger', poolWins: 34, snookerWins: 14, ludoWins: 29, streak: 5 },
          ];

    const youEntry = {
      id: 'you',
      name: `${profile.displayName} (You)`,
      country: 'Pakistan',
      flag: '🇵🇰',
      region: 'pk',
      tier: `Lv.${profile.level}`,
      poolWins: profile.poolWins ?? profile.wins,
      snookerWins: profile.snookerWins ?? 0,
      ludoWins: profile.ludoWins ?? 0,
      streak: profile.winStreak,
    };

    const merged = remoteRows.length > 0 ? base : [...base, youEntry];

    const withMetric = merged.map((entry) => {
      const totalWins = entry.poolWins + entry.snookerWins + entry.ludoWins;
      const metricWins =
        segment === 'ludo'
          ? entry.ludoWins
          : segment === 'pool_8ball'
          ? entry.poolWins
          : segment === 'snooker'
          ? entry.snookerWins
          : totalWins;
      return { ...entry, totalWins, metricWins };
    });

    return withMetric
      .filter((l) => (regionFilter === 'all' ? true : l.region === regionFilter))
      .sort((a, b) => b.metricWins - a.metricWins)
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [profile, regionFilter, remoteRows, segment]);

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-2xl p-6 sm:p-7 rounded-3xl border border-[#D8C7B4] dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] shadow-2xl space-y-4 text-[#1F1A17] dark:text-[#F5EFE6] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-[#E7DCD0] dark:border-[#3A2D28] pb-3.5">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#9E1B24] dark:text-[#F0525B] flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Segmented Skill Leaderboards
            </h2>
            <p className="text-xs text-[#6B5B51] dark:text-[#B8A89A]">
              Rankings segmented across Overall, Luxury Ludo, 8-Ball Pool, and Full Snooker.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onClose();
            }}
            className="btn-emboss-surface btn-emboss-sm p-2 rounded-full"
            aria-label="Close leaderboard"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Discipline Segments */}
        <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-white dark:bg-[#0F0C0B] p-1.5 border border-[#E7DCD0] dark:border-[#3A2D28]">
          {[
            { id: 'overall', label: 'Overall' },
            { id: 'ludo', label: 'Ludo' },
            { id: 'pool_8ball', label: '8-Ball Pool' },
            { id: 'snooker', label: 'Snooker' },
          ].map((seg) => (
            <button
              key={seg.id}
              type="button"
              onClick={() => {
                soundSystem.playUITap();
                setSegment(seg.id as Segment);
              }}
              className={`py-1.5 text-[11px] font-bold rounded-lg ${
                segment === seg.id ? 'btn-emboss-gold btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
              }`}
            >
              {seg.label}
            </button>
          ))}
        </div>

        {/* Region Filter */}
        <div className="flex rounded-xl bg-[#FAF6F0] dark:bg-[#0F0C0B] p-1.5 border border-[#E7DCD0] dark:border-[#3A2D28] gap-1.5 overflow-x-auto">
          {[
            { id: 'all', label: 'Global' },
            { id: 'pk', label: '🇵🇰 Pakistan' },
            { id: 'uae', label: '🇦🇪 UAE' },
            { id: 'uk', label: '🇬🇧 UK' },
            { id: 'jp', label: '🇯🇵 Japan' },
          ].map((reg) => (
            <button
              key={reg.id}
              type="button"
              onClick={() => {
                soundSystem.playUITap();
                setRegionFilter(reg.id as 'all' | 'pk' | 'uae' | 'uk' | 'jp');
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap ${
                regionFilter === reg.id ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
              }`}
            >
              {reg.label}
            </button>
          ))}
        </div>

        <div className="space-y-2.5 max-h-[48vh] overflow-y-auto pr-1">
          {leaders.map((l) => (
            <div
              key={l.id}
              className={`flex items-center justify-between p-3.5 rounded-2xl border shadow-sm transition-all ${
                l.id === 'you'
                  ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-400/70'
                  : 'bg-white dark:bg-[#0F0C0B] border-[#E7DCD0] dark:border-[#3A2D28]'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-serif font-bold text-xs shrink-0 ${
                    l.rank === 1
                      ? 'bg-[#D99B26] text-[#1F1A17] shadow-md'
                      : l.rank === 2
                      ? 'bg-[#D8C7B4] text-[#1F1A17]'
                      : l.rank === 3
                      ? 'bg-[#9E1B24] text-white'
                      : 'bg-[#FAF6F0] dark:bg-[#241E1B] text-[#5C4E45] dark:text-[#C4B5A7] border border-[#E7DCD0] dark:border-[#3A2D28]'
                  }`}
                >
                  {l.rank === 1 ? <Crown className="w-4 h-4" /> : l.rank}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base">{l.flag}</span>
                    <h4 className="text-sm font-serif font-bold truncate">{l.name}</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FAF6F0] dark:bg-[#191412] border border-[#E7DCD0] dark:border-[#3A2D28] text-[#9E1B24] dark:text-[#F0525B] font-semibold">
                      {l.tier}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6B5B51] dark:text-[#B8A89A]">
                    {l.country} · Streak: {l.streak}
                  </p>
                </div>
              </div>
              <div className="text-right font-mono text-xs font-bold text-[#9E1B24] dark:text-[#F3D078] whitespace-nowrap shrink-0">
                {l.metricWins} Wins
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
