import React, { useEffect, useState } from 'react';
import { AdminConfig, CheckoutPlaceholderRequest, CreditTransferLog, PlayerProfile } from '../types';
import {
  CUE_CATALOG,
  LUDO_BOARD_CATALOG,
  SUPER_ADMIN_EMAIL,
  TABLE_CATALOG,
} from '../utils/progression';
import {
  adminGrantCreditsInSupabase,
  approveCheckoutInSupabase,
  fetchAdminPlayersFromSupabase,
  fetchAdminTransfersFromSupabase,
  fetchPendingCheckoutsFromSupabase,
  isSupabaseConfigured,
  SupabaseAdminPlayerRow,
} from '../utils/supabase';
import { soundSystem } from '../utils/audio';
import {
  ShieldCheck,
  Users,
  Globe,
  Sliders,
  Lock,
  Check,
  X,
  Send,
  Infinity as InfinityIcon,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

interface SuperAdminDashboardProps {
  userEmail: string | null;
  profile: PlayerProfile;
  adminConfig: AdminConfig;
  onUpdateAdminConfig: (next: AdminConfig) => void;
  onUpdateCoins: (newCoins: number) => void;
  onClose: () => void;
}

const ALL_HUB_ROOMS: { id: string; label: string; category: string; flag: string }[] = [
  { id: 'pool_free', label: '8-Ball Pool · Tier 1 Free Room', category: 'Pool', flag: '🇵🇰' },
  { id: 'pool_standard', label: '8-Ball Pool · Tier 2 Standard (10–30 Cr)', category: 'Pool', flag: '🇬🇧' },
  { id: 'pool_tournament', label: '8-Ball Pool · Tier 3 Tournament Pass', category: 'Pool', flag: '🇦🇪' },
  { id: 'snooker_free', label: 'Full Snooker · Tier 1 Free Room', category: 'Snooker', flag: '🇬🇧' },
  { id: 'snooker_standard', label: 'Full Snooker · Tier 2 Standard (10–30 Cr)', category: 'Snooker', flag: '🇵🇰' },
  { id: 'snooker_tournament', label: 'Full Snooker · Tier 3 Tournament Pass', category: 'Snooker', flag: '🇯🇵' },
  { id: 'ludo_free', label: 'Luxury Ludo · Tier 1 Free Room', category: 'Ludo', flag: '🇵🇰' },
  { id: 'ludo_standard', label: 'Luxury Ludo · Tier 2 Standard (10–30 Cr)', category: 'Ludo', flag: '🇦🇪' },
  { id: 'ludo_tournament', label: 'Luxury Ludo · Tier 3 Tournament Pass', category: 'Ludo', flag: '🇬🇧' },
];

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  userEmail,
  profile,
  adminConfig,
  onUpdateAdminConfig,
  onUpdateCoins,
  onClose,
}) => {
  const isSuperEmail = (userEmail || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
  const [activeTab, setActiveTab] = useState<'rooms' | 'rewards' | 'transfers'>('rooms');
  const [coinAdjust, setCoinAdjust] = useState<string>(profile.coins.toString());
  const [transferEmail, setTransferEmail] = useState<string>('');
  const [transferAmount, setTransferAmount] = useState<string>('50');
  const [transferNote, setTransferNote] = useState<string>('Tournament Bonus Grant');
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [busy, setBusy] = useState<boolean>(false);

  const [players, setPlayers] = useState<SupabaseAdminPlayerRow[]>([]);
  const [transferLogs, setTransferLogs] = useState<CreditTransferLog[]>(adminConfig.transferLogs || []);
  const [pendingCheckouts, setPendingCheckouts] = useState<CheckoutPlaceholderRequest[]>(
    adminConfig.pendingCheckouts || []
  );

  const refreshAdminData = async () => {
    if (!isSupabaseConfigured || !isSuperEmail) return;
    setBusy(true);
    const [p, t, c] = await Promise.all([
      fetchAdminPlayersFromSupabase(),
      fetchAdminTransfersFromSupabase(),
      fetchPendingCheckoutsFromSupabase(),
    ]);
    setPlayers(p);
    setTransferLogs(t);
    setPendingCheckouts(c);
    setBusy(false);
  };

  useEffect(() => {
    if (isSuperEmail && isSupabaseConfigured) {
      void refreshAdminData();
    }
  }, [isSuperEmail]);

  const toggleRoom = (roomId: string) => {
    soundSystem.playUITap();
    const exists = adminConfig.enabledRoomIds.includes(roomId);
    const nextIds = exists
      ? adminConfig.enabledRoomIds.filter((id) => id !== roomId)
      : [...adminConfig.enabledRoomIds, roomId];
    onUpdateAdminConfig({ ...adminConfig, enabledRoomIds: nextIds });
  };

  const handleDirectTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseInt(transferAmount, 10) || 0;
    if (!isSupabaseConfigured) {
      setSaveToast('Connect Supabase keys to send credits.');
      return;
    }
    setBusy(true);
    const res = await adminGrantCreditsInSupabase({
      toEmail: transferEmail,
      amount: amt,
      note: transferNote,
    });
    setBusy(false);
    if (!res.ok || !res.log) {
      setSaveToast(res.error || 'Transfer failed.');
      return;
    }

    if (profile.email && profile.email.toLowerCase() === res.log.toEmail.toLowerCase()) {
      onUpdateCoins(profile.coins + amt);
    }

    setTransferLogs((prev) => [res.log!, ...prev].slice(0, 40));
    await refreshAdminData();
    soundSystem.playCoinJingle();
    setSaveToast(`Transferred +${amt} Credits to ${res.log.toEmail}.`);
    setTransferEmail('');
  };

  const handleApproveCheckout = async (checkoutId: string) => {
    const req = pendingCheckouts.find((c) => c.id === checkoutId);
    if (!req || req.status === 'approved') return;

    setBusy(true);
    const res = await approveCheckoutInSupabase(req);
    setBusy(false);
    if (!res.ok) {
      setSaveToast(res.error || 'Failed to approve checkout request.');
      return;
    }

    if (profile.email && profile.email.toLowerCase() === req.email.toLowerCase()) {
      onUpdateCoins(profile.coins + req.credits);
    }

    setPendingCheckouts((prev) =>
      prev.map((c) => (c.id === checkoutId ? { ...c, status: 'approved' as const } : c))
    );
    if (res.log) {
      setTransferLogs((prev) => [res.log!, ...prev].slice(0, 40));
    }
    await refreshAdminData();
    soundSystem.playCoinJingle();
    setSaveToast(`Approved +${req.credits} Credits for ${req.email}.`);
  };

  if (!isSuperEmail) {
    return (
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm select-none">
        <div className="relative w-full max-w-md p-6 sm:p-8 rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] shadow-2xl space-y-5 text-[#1F1A17] dark:text-[#F5EFE6]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="btn-emboss-surface btn-emboss-sm absolute top-4 right-4 p-2 rounded-full"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#9E1B24] text-white flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-serif font-bold text-[#9E1B24] dark:text-[#F0525B]">Super Admin Access</h3>
            <p className="text-xs text-neutral-600 dark:text-[#C4B5A7]">
              Sign in via Supabase Auth with <code className="font-mono text-[#9E1B24] dark:text-[#F3D078] font-bold">{SUPER_ADMIN_EMAIL}</code> to unlock the Super-Admin Control Panel.
            </p>
          </div>

          <button type="button" onClick={onClose} className="w-full py-3 btn-emboss-crimson text-xs font-bold uppercase tracking-wider rounded-xl">
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-4xl max-h-[92vh] rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] shadow-2xl flex flex-col overflow-hidden text-[#1F1A17] dark:text-[#F5EFE6]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-red-200 dark:border-[#3A2D28] bg-white dark:bg-[#14100E]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#9E1B24] text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-serif font-bold text-[#9E1B24] dark:text-[#F0525B]">
                Super-Admin Hub Control
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-[#B8A89A]">
                Unlimited Admin Credits, Direct Credit Transfers, Room Tier Limits &amp; Shop Config
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-emboss-crimson btn-emboss-sm px-4 py-2 text-xs font-bold rounded-xl"
          >
            Done
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2.5 px-5 py-3 bg-white/70 dark:bg-[#14100E]/70 border-b border-red-100 dark:border-[#3A2D28] overflow-x-auto">
          {[
            { id: 'rooms', label: 'Rooms, Events & Locker', icon: Globe },
            { id: 'rewards', label: 'Credits, Tiers & Shop', icon: Sliders },
            { id: 'transfers', label: 'Transfers & Players', icon: Users },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as 'rooms' | 'rewards' | 'transfers')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
                  activeTab === t.id ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {saveToast && (
            <div className="px-4 py-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 text-xs font-semibold flex items-center justify-between">
              <span>{saveToast}</span>
              <button type="button" onClick={() => setSaveToast(null)} className="font-bold">
                ×
              </button>
            </div>
          )}

          {activeTab === 'rooms' && (
            <div className="space-y-4">
              {/* Event Banner Text */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] space-y-2">
                <label className="text-xs font-serif font-bold">Hub Event Banner Copy</label>
                <input
                  type="text"
                  value={adminConfig.eventBannerText}
                  onChange={(e) => onUpdateAdminConfig({ ...adminConfig, eventBannerText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#191412] text-xs"
                />
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-serif font-bold">Default Aim-Assist Guideline</h4>
                  <p className="text-xs text-neutral-500 dark:text-[#B8A89A]">
                    Sets whether Pool/Snooker matches start with extended ghost-ball aim lines enabled.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateAdminConfig({ ...adminConfig, defaultAimAssist: !adminConfig.defaultAimAssist })}
                  className={`px-4 py-2 rounded-xl text-xs font-bold uppercase shrink-0 ${
                    adminConfig.defaultAimAssist ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                  }`}
                >
                  {adminConfig.defaultAimAssist ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              {/* 9 3-Tier Room Visibility Toggles */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-bold">
                  3-Tier Lobbies (Pool, Snooker &amp; Ludo)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ALL_HUB_ROOMS.map((room) => {
                    const enabled = adminConfig.enabledRoomIds.includes(room.id);
                    return (
                      <div key={room.id} className="p-3.5 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-serif font-bold truncate">
                            {room.flag} {room.label}
                          </div>
                          <div className="text-[10px] text-neutral-500 dark:text-[#B8A89A] font-mono">{room.category}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleRoom(room.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 ${
                            enabled ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                          }`}
                        >
                          {enabled && <Check className="w-3.5 h-3.5" />}
                          <span>{enabled ? 'Active' : 'Off'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Featured Locker Highlights */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] space-y-2.5">
                <h4 className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-bold">
                  Featured Locker Badges (Tables / Cues / Ludo)
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {TABLE_CATALOG.slice(0, 6).map((t) => {
                    const featured = adminConfig.featuredTables.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          onUpdateAdminConfig({
                            ...adminConfig,
                            featuredTables: featured
                              ? adminConfig.featuredTables.filter((x) => x !== t.id)
                              : [...adminConfig.featuredTables, t.id],
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                          featured ? 'btn-emboss-gold btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                        }`}
                      >
                        {t.name}
                      </button>
                    );
                  })}
                  {CUE_CATALOG.slice(0, 5).map((c) => {
                    const featured = adminConfig.featuredCues.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          onUpdateAdminConfig({
                            ...adminConfig,
                            featuredCues: featured
                              ? adminConfig.featuredCues.filter((x) => x !== c.id)
                              : [...adminConfig.featuredCues, c.id],
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                          featured ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                        }`}
                      >
                        Cue: {c.name}
                      </button>
                    );
                  })}
                  {LUDO_BOARD_CATALOG.map((b) => {
                    const featured = adminConfig.featuredLudoBoards.includes(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() =>
                          onUpdateAdminConfig({
                            ...adminConfig,
                            featuredLudoBoards: featured
                              ? adminConfig.featuredLudoBoards.filter((x) => x !== b.id)
                              : [...adminConfig.featuredLudoBoards, b.id],
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                          featured ? 'btn-emboss-gold btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                        }`}
                      >
                        Ludo: {b.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rewards' && (
            <div className="space-y-4">
              {/* Unlimited Super-Admin Credits Toggle */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-amber-400/60 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-serif font-bold flex items-center gap-1.5">
                    <InfinityIcon className="w-4 h-4 text-amber-500" />
                    <span>Super-Admin Unlimited Credits Mode</span>
                  </h4>
                  <p className="text-xs text-neutral-500 dark:text-[#B8A89A]">
                    Grants Super-Admin ({SUPER_ADMIN_EMAIL}) unlimited entry &amp; shop credits without deduction.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAdminConfig({ ...adminConfig, unlimitedAdminCredits: !adminConfig.unlimitedAdminCredits })
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-bold uppercase shrink-0 ${
                    adminConfig.unlimitedAdminCredits ? 'btn-emboss-gold btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                  }`}
                >
                  {adminConfig.unlimitedAdminCredits ? 'Unlimited ON' : 'Standard'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] space-y-2">
                  <label className="text-xs font-serif font-bold">Tier 2 Standard Room Min Credits</label>
                  <input
                    type="number"
                    min={1}
                    value={adminConfig.tier2MinEntry}
                    onChange={(e) =>
                      onUpdateAdminConfig({ ...adminConfig, tier2MinEntry: Math.max(1, parseInt(e.target.value) || 10) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#191412] font-mono text-sm"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] space-y-2">
                  <label className="text-xs font-serif font-bold">Tier 2 Standard Room Max Credits</label>
                  <input
                    type="number"
                    min={adminConfig.tier2MinEntry}
                    value={adminConfig.tier2MaxEntry}
                    onChange={(e) =>
                      onUpdateAdminConfig({
                        ...adminConfig,
                        tier2MaxEntry: Math.max(adminConfig.tier2MinEntry, parseInt(e.target.value) || 30),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#191412] font-mono text-sm"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] space-y-2">
                  <label className="text-xs font-serif font-bold">Credit-to-PKR Reference Rate</label>
                  <input
                    type="number"
                    min={1}
                    value={adminConfig.creditsPerPkrRate}
                    onChange={(e) => {
                      const rate = Math.max(1, parseInt(e.target.value) || 10);
                      onUpdateAdminConfig({
                        ...adminConfig,
                        creditsPerPkrRate: rate,
                        exchangeRateLabel: `1 Credit = ${rate} PKR (Tournament Reference)`,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#191412] font-mono text-sm"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] space-y-2">
                  <label className="text-xs font-serif font-bold">XP Multiplier</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    step={0.5}
                    value={adminConfig.xpMultiplier}
                    onChange={(e) =>
                      onUpdateAdminConfig({ ...adminConfig, xpMultiplier: Math.max(1, parseFloat(e.target.value) || 1) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#191412] font-mono text-sm"
                  />
                </div>
              </div>

              {/* Payment Method Placeholder Visibility */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] space-y-2.5">
                <h4 className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-bold">
                  Credit Shop Checkout Placeholder Visibility
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {(['easypaisa', 'jazzcash', 'bank'] as const).map((methodKey) => {
                    const active = adminConfig.paymentMethods[methodKey];
                    return (
                      <button
                        key={methodKey}
                        type="button"
                        onClick={() =>
                          onUpdateAdminConfig({
                            ...adminConfig,
                            paymentMethods: {
                              ...adminConfig.paymentMethods,
                              [methodKey]: !active,
                            },
                          })
                        }
                        className={`py-2 px-3 rounded-xl text-xs font-bold uppercase ${
                          active ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                        }`}
                      >
                        {methodKey === 'bank' ? 'Bank Transfer' : methodKey}: {active ? 'Visible' : 'Hidden'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pending Checkout Placeholders */}
              {pendingCheckouts.length > 0 && (
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] space-y-2">
                  <h4 className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-bold">
                    Submitted Checkout References ({pendingCheckouts.length})
                  </h4>
                  <div className="space-y-2">
                    {pendingCheckouts.map((chk) => (
                      <div key={chk.id} className="p-3 rounded-xl bg-[#FDF8F2] dark:bg-[#191412] border border-red-100 dark:border-[#3A2D28] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold">
                            {chk.email} · +{chk.credits} Credits ({chk.pkrAmount} PKR)
                          </div>
                          <div className="text-[10px] font-mono text-neutral-500">
                            {chk.method.toUpperCase()} · Ref: {chk.referenceId}
                          </div>
                        </div>
                        {chk.status === 'approved' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleApproveCheckout(chk.id)}
                            className="btn-emboss-gold btn-emboss-sm px-3 py-1 rounded-lg text-[11px] font-bold disabled:opacity-60"
                          >
                            Approve &amp; Grant
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'transfers' && (
            <div className="space-y-4">
              {/* Direct Credit Transfer Tool */}
              <form
                onSubmit={handleDirectTransfer}
                className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-serif font-bold text-[#9E1B24] dark:text-[#F0525B] flex items-center gap-1.5">
                    <Send className="w-4 h-4" />
                    <span>Direct Credit Transfer Tool</span>
                  </h4>
                  <span className="text-[10px] font-mono text-neutral-500">Logged with timestamp</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="email"
                    required
                    value={transferEmail}
                    onChange={(e) => setTransferEmail(e.target.value)}
                    placeholder="Recipient email"
                    className="px-3 py-2 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#191412] text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    required
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    placeholder="Credits amount"
                    className="px-3 py-2 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#191412] text-xs font-mono"
                  />
                  <input
                    type="text"
                    value={transferNote}
                    onChange={(e) => setTransferNote(e.target.value)}
                    placeholder="Reason / Note"
                    className="px-3 py-2 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#191412] text-xs"
                  />
                </div>

                <button type="submit" className="btn-emboss-crimson px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider">
                  Send Credits Now
                </button>
              </form>

              {/* Active Session Adjust */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-serif font-bold">Active Session: {profile.displayName}</h4>
                  <p className="text-xs text-neutral-500 dark:text-[#B8A89A] font-mono">
                    {profile.email || 'Guest'} · Pool {profile.poolWins || 0}W · Snooker {profile.snookerWins || 0}W · Ludo {profile.ludoWins || 0}W
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={coinAdjust}
                    onChange={(e) => setCoinAdjust(e.target.value)}
                    className="w-28 px-3 py-1.5 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#191412] font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = Math.max(0, parseInt(coinAdjust, 10) || 0);
                      onUpdateCoins(val);
                      setSaveToast(`Updated active wallet to ${val.toLocaleString()} Credits.`);
                    }}
                    className="btn-emboss-crimson btn-emboss-sm px-3 py-1.5 text-xs font-bold rounded-xl"
                  >
                    Set Credits
                  </button>
                </div>
              </div>

              {/* Transfer Audit Logs */}
              {transferLogs.length > 0 && (
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] space-y-2">
                  <h4 className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-bold">
                    Transfer Audit Log
                  </h4>
                  <div className="divide-y divide-red-100 dark:divide-[#2C221E] text-xs">
                    {transferLogs.slice(0, 10).map((log) => (
                      <div key={log.id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold">
                            +{log.amount} Credits &rarr; {log.toEmail}
                          </div>
                          <div className="text-[10px] font-mono text-neutral-500">
                            {log.note} · {new Date(log.timestamp).toLocaleString()}
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">Logged</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Registered Supabase Accounts Table */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-bold">
                    Registered Player Profiles ({players.length})
                  </h4>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void refreshAdminData()}
                    className="btn-emboss-surface btn-emboss-sm px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1"
                  >
                    <RefreshCw className={`w-3 h-3 ${busy ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>
                {players.length === 0 ? (
                  <p className="text-xs text-neutral-500 dark:text-[#B8A89A]">
                    No registered Supabase profiles loaded yet. Players appear automatically after signing in with Supabase Auth.
                  </p>
                ) : (
                  <div className="divide-y divide-red-100 dark:divide-[#2C221E] text-xs">
                    {players.map((u) => (
                      <div key={u.user_id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold">
                            {u.display_name}{' '}
                            {u.email && <span className="font-normal text-neutral-500">({u.email})</span>}
                          </div>
                          <div className="text-[11px] font-mono text-neutral-500">
                            Lv.{u.level} · {u.wins || 0} Wins
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#9E1B24] dark:text-[#F3D078]">
                            {(u.coins || 0).toLocaleString()} Cr
                          </span>
                          {u.email && (
                            <button
                              type="button"
                              onClick={() => setTransferEmail(u.email!)}
                              className="btn-emboss-surface btn-emboss-sm px-2.5 py-1 rounded-lg text-[10px] font-bold"
                            >
                              Select
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
