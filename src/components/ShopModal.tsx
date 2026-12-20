import React, { useState } from 'react';
import {
  AdminConfig,
  BallSetStyle,
  CheckoutPlaceholderRequest,
  CueStyle,
  DiceSkin,
  FeltColor,
  LudoBoardTheme,
  PlayerProfile,
  TableConfig,
} from '../types';
import {
  BALL_SET_CATALOG,
  CREDIT_PACKS,
  CUE_CATALOG,
  DICE_SKIN_CATALOG,
  LUDO_BOARD_CATALOG,
  TABLE_CATALOG,
} from '../utils/progression';
import { soundSystem } from '../utils/audio';
import {
  X,
  AlertCircle,
  Coins,
  Building2,
  Smartphone,
  CheckCircle2,
  Clock,
  Infinity as InfinityIcon,
} from 'lucide-react';

interface ShopModalProps {
  profile: PlayerProfile;
  tableConfig: TableConfig;
  adminConfig: AdminConfig;
  isSuperAdmin: boolean;
  onUnlockAndEquip: (item: {
    type: 'table' | 'cue' | 'ballSet' | 'ludoBoard' | 'diceSkin';
    id: string;
    price: number;
  }) => boolean;
  onSubmitCheckoutPlaceholder: (
    req: Omit<CheckoutPlaceholderRequest, 'id' | 'status' | 'timestamp'>
  ) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  profile,
  tableConfig,
  adminConfig,
  isSuperAdmin,
  onUnlockAndEquip,
  onSubmitCheckoutPlaceholder,
  onClose,
}) => {
  const [tab, setTab] = useState<'credits' | 'ludo' | 'cues' | 'tables'>('credits');
  const [selectedPackId, setSelectedPackId] = useState<string>(CREDIT_PACKS[0].id);
  const [selectedMethod, setSelectedMethod] = useState<'easypaisa' | 'jazzcash' | 'bank'>(() => {
    if (adminConfig.paymentMethods.easypaisa) return 'easypaisa';
    if (adminConfig.paymentMethods.jazzcash) return 'jazzcash';
    return 'bank';
  });
  const [referenceId, setReferenceId] = useState<string>('');
  const [checkoutSubmitted, setCheckoutSubmitted] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const showUnlimited = isSuperAdmin && adminConfig.unlimitedAdminCredits;
  const selectedPack = CREDIT_PACKS.find((p) => p.id === selectedPackId) || CREDIT_PACKS[0];
  const anyMethodEnabled =
    adminConfig.paymentMethods.easypaisa ||
    adminConfig.paymentMethods.jazzcash ||
    adminConfig.paymentMethods.bank;

  const handleAction = (
    type: 'table' | 'cue' | 'ballSet' | 'ludoBoard' | 'diceSkin',
    id: string,
    price: number,
    owned: boolean
  ) => {
    setWarning(null);
    if (!owned && !showUnlimited && profile.coins < price) {
      setWarning(`Not enough credits! Need ${price.toLocaleString()} Credits (you have ${profile.coins.toLocaleString()}).`);
      return;
    }
    const ok = onUnlockAndEquip({ type, id, price: owned || showUnlimited ? 0 : price });
    if (ok) {
      if (!owned && price > 0) soundSystem.playCoinJingle();
      else soundSystem.playUITap();
    }
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWarning(null);
    if (!referenceId.trim()) {
      setWarning('Enter your Transaction / Reference ID to submit a manual verification placeholder.');
      return;
    }
    const computedPkr = selectedPack.credits * (adminConfig.creditsPerPkrRate || 10);
    onSubmitCheckoutPlaceholder({
      email: profile.email || 'guest@cueclub.local',
      method: selectedMethod,
      packTitle: selectedPack.title,
      credits: selectedPack.credits,
      pkrAmount: computedPkr,
      referenceId: referenceId.trim(),
    });
    soundSystem.playCoinJingle();
    setCheckoutSubmitted(
      `Verification placeholder logged for ${selectedPack.credits} Credits via ${selectedMethod.toUpperCase()} (Ref: ${referenceId.trim()}). API integration pending — Admin can approve in Control Panel.`
    );
    setReferenceId('');
  };

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-3xl p-5 sm:p-7 rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] shadow-2xl space-y-5 text-[#1F1A17] dark:text-[#F5EFE6] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-red-200 dark:border-[#3A2D28] pb-3.5">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#9E1B24] dark:text-[#F0525B]">
              Credit Shop &amp; Locker Store
            </h2>
            <p className="text-xs text-neutral-600 dark:text-[#C4B5A7] flex items-center gap-1.5">
              <span>Wallet:</span>
              <strong className="text-[#9E1B24] dark:text-[#F3D078] font-mono inline-flex items-center gap-1">
                {showUnlimited ? (
                  <>
                    <InfinityIcon className="w-3.5 h-3.5" /> Unlimited Credits
                  </>
                ) : (
                  `${profile.coins.toLocaleString()} Credits`
                )}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onClose();
            }}
            aria-label="Close Shop"
            className="btn-emboss-surface btn-emboss-sm p-2 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {warning && (
          <div className="px-3.5 py-2.5 rounded-xl bg-red-100 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-red-900 dark:text-red-200 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#9E1B24] dark:text-[#F0525B] shrink-0" />
            <span>{warning}</span>
          </div>
        )}

        {checkoutSubmitted && (
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {checkoutSubmitted}
            </span>
            <button type="button" onClick={() => setCheckoutSubmitted(null)} className="font-bold px-1">
              ×
            </button>
          </div>
        )}

        {/* Store Category Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl bg-white dark:bg-[#0F0C0B] p-1.5 border border-red-200 dark:border-[#3A2D28]">
          {[
            { id: 'credits', label: 'Credit Packs' },
            { id: 'ludo', label: 'Ludo & Dice' },
            { id: 'cues', label: 'Cues & Balls' },
            { id: 'tables', label: 'Table Felts' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundSystem.playUITap();
                setTab(t.id as 'credits' | 'ludo' | 'cues' | 'tables');
              }}
              className={`py-2 text-xs font-bold rounded-xl ${
                tab === t.id ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="max-h-[55vh] overflow-y-auto pr-1 space-y-4">
          {tab === 'credits' && (
            <div className="space-y-4">
              {/* Exchange Rate Reference Banner */}
              <div className="p-3.5 rounded-2xl border border-amber-300/70 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200">
                  <Coins className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>{adminConfig.exchangeRateLabel}</span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-[#191412] border border-amber-300/60 dark:border-amber-700/60 text-[10px] font-mono font-bold uppercase text-amber-800 dark:text-amber-300">
                  Non-Cash Tournament Credits
                </span>
              </div>

              {/* Credit Packs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {CREDIT_PACKS.map((pack) => {
                  const active = selectedPackId === pack.id;
                  const pkrVal = pack.credits * (adminConfig.creditsPerPkrRate || 10);
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => {
                        soundSystem.playUITap();
                        setSelectedPackId(pack.id);
                      }}
                      className={`p-4 rounded-2xl text-left flex flex-col justify-between gap-2 transition-all ${
                        active ? 'btn-emboss-crimson' : 'btn-emboss-surface'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-black/15 dark:bg-white/10">
                          {pack.tag}
                        </span>
                        <span className="text-xs font-mono font-bold">{pkrVal.toLocaleString()} PKR</span>
                      </div>
                      <div>
                        <p className="text-lg font-serif font-bold">{pack.credits} Credits</p>
                        <p className="text-[11px] opacity-85">{pack.title}</p>
                      </div>
                      <p className="text-[10px] opacity-75 leading-snug">{pack.desc}</p>
                    </button>
                  );
                })}
              </div>

              {/* Dedicated Checkout Placeholder Flows (EasyPaisa / JazzCash / Bank Transfer) */}
              <div className="p-4 sm:p-5 rounded-2xl border border-red-200 dark:border-[#3A2D28] bg-white dark:bg-[#0F0C0B] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-serif font-bold text-[#9E1B24] dark:text-[#F0525B]">
                      Checkout Methods (API Integration Pending)
                    </h4>
                    <p className="text-[11px] text-neutral-500 dark:text-[#B8A89A]">
                      Select EasyPaisa, JazzCash, or Bank Transfer and log a transaction reference for Admin approval.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-mono font-bold uppercase">
                    <Clock className="w-3 h-3" /> Manual Verification
                  </span>
                </div>

                {!anyMethodEnabled ? (
                  <p className="text-xs text-neutral-500 dark:text-[#B8A89A]">
                    All checkout methods are currently hidden by Super-Admin.
                  </p>
                ) : (
                  <form onSubmit={handleCheckoutSubmit} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {adminConfig.paymentMethods.easypaisa && (
                        <button
                          type="button"
                          onClick={() => setSelectedMethod('easypaisa')}
                          className={`p-3 rounded-xl flex items-center gap-2 text-xs font-bold ${
                            selectedMethod === 'easypaisa' ? 'btn-emboss-gold btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                          }`}
                        >
                          <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>EasyPaisa</span>
                        </button>
                      )}
                      {adminConfig.paymentMethods.jazzcash && (
                        <button
                          type="button"
                          onClick={() => setSelectedMethod('jazzcash')}
                          className={`p-3 rounded-xl flex items-center gap-2 text-xs font-bold ${
                            selectedMethod === 'jazzcash' ? 'btn-emboss-gold btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                          }`}
                        >
                          <Smartphone className="w-4 h-4 text-[#9E1B24] shrink-0" />
                          <span>JazzCash</span>
                        </button>
                      )}
                      {adminConfig.paymentMethods.bank && (
                        <button
                          type="button"
                          onClick={() => setSelectedMethod('bank')}
                          className={`p-3 rounded-xl flex items-center gap-2 text-xs font-bold ${
                            selectedMethod === 'bank' ? 'btn-emboss-gold btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                          }`}
                        >
                          <Building2 className="w-4 h-4 text-sky-600 shrink-0" />
                          <span>Bank Transfer</span>
                        </button>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-[#FDF8F2] dark:bg-[#191412] border border-red-100 dark:border-[#3A2D28] text-xs space-y-1 font-mono">
                      <div className="flex justify-between">
                        <span>Selected Pack:</span>
                        <strong>{selectedPack.title} ({selectedPack.credits} Credits)</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Reference Amount:</span>
                        <strong>{(selectedPack.credits * (adminConfig.creditsPerPkrRate || 10)).toLocaleString()} PKR</strong>
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-[#B8A89A] pt-1">
                        {selectedMethod === 'easypaisa' && 'EasyPaisa Merchant Placeholder · Account: 03XX-XXXXXXX (API Integration Pending)'}
                        {selectedMethod === 'jazzcash' && 'JazzCash Till Placeholder · Account: 03XX-XXXXXXX (API Integration Pending)'}
                        {selectedMethod === 'bank' && 'Bank IBAN Placeholder · PK00 CUEC 0000 0000 0000 (API Integration Pending)'}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={referenceId}
                        onChange={(e) => setReferenceId(e.target.value)}
                        placeholder={`Enter ${selectedMethod.toUpperCase()} Transaction / Ref ID`}
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#191412] text-xs font-mono"
                      />
                      <button
                        type="submit"
                        className="btn-emboss-crimson px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap"
                      >
                        Submit Reference
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {tab === 'ludo' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {LUDO_BOARD_CATALOG.map((board) => {
                  const owned =
                    board.price === 0 ||
                    (profile.unlockedLudoBoards || ['modern_pastel']).includes(board.id as LudoBoardTheme);
                  const active = (tableConfig.ludoBoard || 'modern_pastel') === board.id;
                  return (
                    <div key={board.id} className="p-4 rounded-2xl border border-red-200 dark:border-[#3A2D28] bg-white dark:bg-[#0F0C0B] flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <div className="grid grid-cols-2 w-5 h-5 rounded overflow-hidden border border-black/25">
                            {board.swatches.map((s, i) => (
                              <span key={i} style={{ backgroundColor: s }} />
                            ))}
                          </div>
                          <h4 className="text-sm font-serif font-bold">{board.name}</h4>
                        </div>
                        <p className="text-xs text-neutral-600 dark:text-[#B8A89A]">{board.desc}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-red-100 dark:border-[#2C221E]">
                        <span className="text-xs font-mono font-bold text-[#9E1B24] dark:text-[#F3D078]">
                          {board.price === 0 ? 'Included' : `${board.price} Credits`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAction('ludoBoard', board.id, board.price, owned)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                            active ? 'btn-emboss-gold btn-emboss-sm' : owned ? 'btn-emboss-surface btn-emboss-sm' : 'btn-emboss-crimson btn-emboss-sm'
                          }`}
                        >
                          {active ? 'Equipped' : owned ? 'Equip' : 'Unlock'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {DICE_SKIN_CATALOG.map((skin) => {
                  const owned = (profile.unlockedDiceSkins || ['royal_obsidian_gold', 'pastel_classic']).includes(skin.id as DiceSkin);
                  const active = (tableConfig.diceSkin || 'royal_obsidian_gold') === skin.id;
                  return (
                    <div key={skin.id} className="p-4 rounded-2xl border border-red-200 dark:border-[#3A2D28] bg-white dark:bg-[#0F0C0B] flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <h4 className="text-sm font-serif font-bold">{skin.name}</h4>
                        <p className="text-xs text-neutral-600 dark:text-[#B8A89A]">{skin.desc}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-red-100 dark:border-[#2C221E]">
                        <span className="text-xs font-mono font-bold text-[#9E1B24] dark:text-[#F3D078]">
                          {skin.price === 0 ? 'Included' : `${skin.price} Credits`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAction('diceSkin', skin.id, skin.price, owned)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                            active ? 'btn-emboss-gold btn-emboss-sm' : owned ? 'btn-emboss-surface btn-emboss-sm' : 'btn-emboss-crimson btn-emboss-sm'
                          }`}
                        >
                          {active ? 'Equipped' : owned ? 'Equip' : 'Unlock'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'cues' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {CUE_CATALOG.map((cue) => {
                  const owned = profile.unlockedCues.includes(cue.id as CueStyle);
                  const active = tableConfig.cue === cue.id;
                  return (
                    <div key={cue.id} className="p-4 rounded-2xl border border-red-200 dark:border-[#3A2D28] bg-white dark:bg-[#0F0C0B] flex flex-col justify-between space-y-3 shadow-xs">
                      <div className="space-y-1">
                        <h4 className="text-sm font-serif font-bold">{cue.name}</h4>
                        <p className="text-xs text-neutral-600 dark:text-[#B8A89A]">{cue.desc}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-red-100 dark:border-[#2C221E]">
                        <span className="text-xs font-mono font-bold text-[#9E1B24] dark:text-[#F3D078]">
                          {cue.price === 0 ? 'Included' : `${cue.price} Credits`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAction('cue', cue.id, cue.price, owned)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                            active ? 'btn-emboss-gold btn-emboss-sm' : owned ? 'btn-emboss-surface btn-emboss-sm' : 'btn-emboss-crimson btn-emboss-sm'
                          }`}
                        >
                          {active ? 'Equipped' : owned ? 'Equip' : 'Unlock'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {BALL_SET_CATALOG.map((bs) => {
                  const owned = profile.unlockedBallSets.includes(bs.id as BallSetStyle);
                  const active = (tableConfig.ballSet || 'classic') === bs.id;
                  return (
                    <div key={bs.id} className="p-4 rounded-2xl border border-red-200 dark:border-[#3A2D28] bg-white dark:bg-[#0F0C0B] flex flex-col justify-between space-y-3 shadow-xs">
                      <div className="space-y-1">
                        <h4 className="text-sm font-serif font-bold">{bs.name}</h4>
                        <p className="text-xs text-neutral-600 dark:text-[#B8A89A]">{bs.desc}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-red-100 dark:border-[#2C221E]">
                        <span className="text-xs font-mono font-bold text-[#9E1B24] dark:text-[#F3D078]">
                          {bs.price === 0 ? 'Included' : `${bs.price} Credits`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAction('ballSet', bs.id, bs.price, owned)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                            active ? 'btn-emboss-gold btn-emboss-sm' : owned ? 'btn-emboss-surface btn-emboss-sm' : 'btn-emboss-crimson btn-emboss-sm'
                          }`}
                        >
                          {active ? 'Equipped' : owned ? 'Equip' : 'Unlock'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'tables' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {TABLE_CATALOG.map((tbl) => {
                const owned = profile.unlockedTables.includes(tbl.id as FeltColor);
                const active = tableConfig.felt === tbl.id;
                return (
                  <div key={tbl.id} className="p-4 rounded-2xl border border-red-200 dark:border-[#3A2D28] bg-white dark:bg-[#0F0C0B] flex flex-col justify-between space-y-3 shadow-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full border border-black/20 dark:border-white/25 shrink-0" style={{ backgroundColor: tbl.swatch }} />
                        <h4 className="text-sm font-serif font-bold">
                          {tbl.flag ? `${tbl.flag} ` : ''}
                          {tbl.name}
                        </h4>
                      </div>
                      <p className="text-xs text-neutral-600 dark:text-[#B8A89A]">{tbl.desc}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-red-100 dark:border-[#2C221E]">
                      <span className="text-xs font-mono font-bold text-[#9E1B24] dark:text-[#F3D078]">
                        {tbl.price === 0 ? 'Included' : `${tbl.price} Credits`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAction('table', tbl.id, tbl.price, owned)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                          active ? 'btn-emboss-gold btn-emboss-sm' : owned ? 'btn-emboss-surface btn-emboss-sm' : 'btn-emboss-crimson btn-emboss-sm'
                        }`}
                      >
                        {active ? 'Equipped' : owned ? 'Equip' : 'Unlock'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
