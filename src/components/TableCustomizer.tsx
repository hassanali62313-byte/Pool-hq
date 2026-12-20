import React, { useState } from 'react';
import {
  BallSetStyle,
  CueStyle,
  DiceSkin,
  FeltColor,
  LudoBoardTheme,
  LudoPieceTheme,
  MetalTrim,
  TableConfig,
} from '../types';
import {
  BALL_SET_CATALOG,
  CUE_CATALOG,
  DICE_SKIN_CATALOG,
  LUDO_BOARD_CATALOG,
  LUDO_PIECE_CATALOG,
  TABLE_CATALOG,
} from '../utils/progression';
import { soundSystem } from '../utils/audio';
import { LudoPieceSprite } from './LudoPieceSprite';
import { X, Check, Lock, Sparkles, Palette, Wand2, Crown, Dices } from 'lucide-react';

interface TableCustomizerProps {
  config: TableConfig;
  unlockedTables: FeltColor[];
  unlockedCues: CueStyle[];
  unlockedBallSets: BallSetStyle[];
  unlockedLudoBoards?: LudoBoardTheme[];
  unlockedDiceSkins?: DiceSkin[];
  featuredTables?: FeltColor[];
  featuredCues?: CueStyle[];
  featuredLudoBoards?: LudoBoardTheme[];
  featuredDiceSkins?: DiceSkin[];
  initialTab?: 'tables' | 'cues' | 'ludo';
  onUpdateConfig: (newConfig: Partial<TableConfig>) => void;
  onClose: () => void;
}

export const TableCustomizer: React.FC<TableCustomizerProps> = ({
  config,
  unlockedTables,
  unlockedCues,
  unlockedBallSets,
  unlockedLudoBoards = ['modern_pastel', 'royal_walnut', 'midnight_velvet', 'black_marble_gold', 'royal_castle'],
  unlockedDiceSkins = ['royal_obsidian_gold', 'tri_color_lacquer', 'pastel_classic'],
  featuredTables = [],
  featuredCues = [],
  featuredLudoBoards = [],
  featuredDiceSkins = [],
  initialTab = 'tables',
  onUpdateConfig,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'tables' | 'cues' | 'ludo'>(initialTab);

  const trimOptions: { id: MetalTrim; name: string; desc: string }[] = [
    { id: 'brass', name: 'Brushed Brass', desc: 'Warm gold club hardware' },
    { id: 'chrome', name: 'Polished Chrome', desc: 'Crisp mirror silver' },
    { id: 'rosegold', name: 'Rose Gold', desc: 'Warm copper trim' },
    { id: 'bronze', name: 'Antique Bronze', desc: 'Heritage club patina' },
  ];

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-3xl p-5 sm:p-7 rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] text-[#1F1A17] dark:text-[#F5EFE6] shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-red-200 dark:border-[#3A2D28] pb-3.5">
          <div>
            <h2 className="text-lg sm:text-xl font-serif font-bold text-[#9E1B24] dark:text-[#F0525B] flex items-center gap-2">
              <Palette className="w-5 h-5" />
              Player Customization Locker
            </h2>
            <p className="text-xs text-neutral-600 dark:text-[#C4B5A7]">
              Freely equip Pool &amp; Snooker felts, cues, Ludo boards, and luxury dice skins.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onClose();
            }}
            aria-label="Close Customization Locker"
            className="btn-emboss-surface btn-emboss-sm p-2 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Locker Section Tabs */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              setActiveTab('tables');
            }}
            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              activeTab === 'tables' ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Tables &amp; Felts</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              setActiveTab('cues');
            }}
            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              activeTab === 'cues' ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Cues &amp; Balls</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              setActiveTab('ludo');
            }}
            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              activeTab === 'ludo' ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
            }`}
          >
            <Dices className="w-3.5 h-3.5" />
            <span>Ludo &amp; Dice</span>
          </button>
        </div>

        <div className="space-y-5 max-h-[58vh] overflow-y-auto pr-1">
          {activeTab === 'tables' && (
            <>
              {/* Felt Surfaces */}
              <div className="space-y-2.5">
                <label className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-semibold tracking-wider">
                  Tournament &amp; Country Table Felts ({TABLE_CATALOG.length})
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-1">
                  {TABLE_CATALOG.map((f) => {
                    const unlocked = unlockedTables.includes(f.id);
                    const selected = config.felt === f.id;
                    const isFeatured = featuredTables.includes(f.id);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          soundSystem.playUITap();
                          onUpdateConfig({ felt: f.id });
                        }}
                        className={`flex items-center justify-between p-3 rounded-xl text-left ${
                          !unlocked
                            ? 'btn-emboss-disabled'
                            : selected
                            ? 'btn-emboss-crimson btn-emboss-sm'
                            : 'btn-emboss-surface btn-emboss-sm'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-6 h-6 rounded-lg border border-black/25 dark:border-white/30 shrink-0 flex items-center justify-center text-xs shadow-inner"
                            style={{ backgroundColor: f.swatch }}
                          >
                            {f.flag || ''}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs sm:text-sm font-bold truncate">{f.name}</span>
                              {isFeatured && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-600 dark:text-amber-300 text-[9px] font-mono uppercase">
                                  Featured
                                </span>
                              )}
                            </div>
                            <p className={`text-[10px] truncate ${selected ? 'text-red-100' : 'text-neutral-500 dark:text-[#B8A89A]'}`}>
                              {f.desc}
                            </p>
                          </div>
                        </div>
                        {!unlocked ? (
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                        ) : selected ? (
                          <Check className="w-4 h-4 shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rail Hardware Trim */}
              <div className="space-y-2.5">
                <label className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-semibold tracking-wider">
                  Rail &amp; Pocket Hardware
                </label>
                <div className="grid grid-cols-2 gap-2.5 pb-1">
                  {trimOptions.map((t) => {
                    const selected = config.trim === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          soundSystem.playUITap();
                          onUpdateConfig({ trim: t.id });
                        }}
                        className={`p-3 rounded-xl text-left ${
                          selected ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-xs sm:text-sm font-bold">{t.name}</span>
                          {selected && <Check className="w-4 h-4 shrink-0" />}
                        </div>
                        <p className={`text-[11px] ${selected ? 'text-red-100' : 'text-neutral-500 dark:text-[#B8A89A]'}`}>{t.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'cues' && (
            <>
              {/* Cue Sticks */}
              <div className="space-y-2.5">
                <label className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-semibold tracking-wider">
                  Signature Cue Sticks ({CUE_CATALOG.length})
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-1">
                  {CUE_CATALOG.map((c) => {
                    const unlocked = unlockedCues.includes(c.id);
                    const selected = config.cue === c.id;
                    const isFeatured = featuredCues.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          soundSystem.playUITap();
                          onUpdateConfig({ cue: c.id });
                        }}
                        className={`p-3 rounded-xl text-left flex items-center justify-between gap-2 ${
                          !unlocked
                            ? 'btn-emboss-disabled'
                            : selected
                            ? 'btn-emboss-crimson btn-emboss-sm'
                            : 'btn-emboss-surface btn-emboss-sm'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-8 h-2.5 rounded-full border border-black/25 dark:border-white/25 shrink-0"
                            style={{ background: `linear-gradient(90deg, #38BDF8 0%, #FDF8F2 18%, ${c.swatch} 40%, #D4AF37 100%)` }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs sm:text-sm font-bold truncate">{c.name}</span>
                              {isFeatured && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-600 dark:text-amber-300 text-[9px] font-mono uppercase">
                                  Pro
                                </span>
                              )}
                            </div>
                            <p className={`text-[10px] truncate ${selected ? 'text-red-100' : 'text-neutral-500 dark:text-[#B8A89A]'}`}>
                              {c.desc}
                            </p>
                          </div>
                        </div>
                        {!unlocked ? <Lock className="w-3.5 h-3.5 shrink-0" /> : selected ? <Check className="w-4 h-4 shrink-0" /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ball Sets */}
              <div className="space-y-2.5">
                <label className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-semibold tracking-wider">
                  Phenolic Ball Sets
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pb-1">
                  {BALL_SET_CATALOG.map((b) => {
                    const unlocked = unlockedBallSets.includes(b.id);
                    const active = (config.ballSet || 'classic') === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          soundSystem.playUITap();
                          onUpdateConfig({ ballSet: b.id });
                        }}
                        className={`p-3 rounded-xl text-left flex flex-col justify-between gap-1 ${
                          !unlocked
                            ? 'btn-emboss-disabled'
                            : active
                            ? 'btn-emboss-crimson btn-emboss-sm'
                            : 'btn-emboss-surface btn-emboss-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold">{b.name}</span>
                          {!unlocked ? <Lock className="w-3 h-3" /> : active ? <Check className="w-3.5 h-3.5" /> : null}
                        </div>
                        <p className={`text-[10px] ${active ? 'text-red-100' : 'text-neutral-500 dark:text-[#B8A89A]'}`}>{b.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'ludo' && (
            <>
              {/* Ludo Boards */}
              <div className="space-y-2.5">
                <label className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-semibold tracking-wider">
                  Luxury Ludo Board Themes
                </label>
                <div className="grid grid-cols-1 gap-2.5 pb-1">
                  {LUDO_BOARD_CATALOG.map((board) => {
                    const unlocked = board.price === 0 || unlockedLudoBoards.includes(board.id);
                    const selected = (config.ludoBoard || 'modern_pastel') === board.id;
                    const isFeatured = featuredLudoBoards.includes(board.id);
                    return (
                      <button
                        key={board.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          soundSystem.playUITap();
                          onUpdateConfig({ ludoBoard: board.id });
                        }}
                        className={`p-3.5 rounded-2xl text-left flex items-center justify-between gap-3 ${
                          !unlocked
                            ? 'btn-emboss-disabled'
                            : selected
                            ? 'btn-emboss-crimson btn-emboss-sm'
                            : 'btn-emboss-surface btn-emboss-sm'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="grid grid-cols-2 w-8 h-8 rounded-lg overflow-hidden border border-black/30 shrink-0 shadow-sm">
                            {board.swatches.map((sw, idx) => (
                              <span key={idx} style={{ backgroundColor: sw }} />
                            ))}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs sm:text-sm font-bold truncate">{board.name}</span>
                              {board.id === 'modern_pastel' && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[9px] font-mono uppercase">
                                  Default
                                </span>
                              )}
                              {board.id === 'black_marble_gold' && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-400/50 text-[9px] font-mono uppercase">
                                  Marble · Optional
                                </span>
                              )}
                              {board.id === 'royal_castle' && (
                                <span className="px-1.5 py-0.5 rounded bg-stone-500/20 text-stone-800 dark:text-amber-200 border border-amber-500/50 text-[9px] font-mono uppercase">
                                  Castle · Optional
                                </span>
                              )}
                              {isFeatured &&
                                board.id !== 'modern_pastel' &&
                                board.id !== 'black_marble_gold' &&
                                board.id !== 'royal_castle' && (
                                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                                )}
                            </div>
                            <p className={`text-[10px] ${selected ? 'text-red-100' : 'text-neutral-500 dark:text-[#B8A89A]'}`}>
                              {board.desc}
                            </p>
                          </div>
                        </div>
                        {!unlocked ? <Lock className="w-4 h-4 shrink-0" /> : selected ? <Check className="w-4 h-4 shrink-0" /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dice Skins */}
              <div className="space-y-2.5">
                <label className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-semibold tracking-wider">
                  3D Luxury Dice Skins
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pb-1">
                  {DICE_SKIN_CATALOG.map((skin) => {
                    const unlocked = unlockedDiceSkins.includes(skin.id);
                    const selected = (config.diceSkin || 'royal_obsidian_gold') === skin.id;
                    const isFeatured = featuredDiceSkins.includes(skin.id);
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          soundSystem.playUITap();
                          onUpdateConfig({ diceSkin: skin.id });
                        }}
                        className={`p-3 rounded-2xl text-left flex flex-col justify-between gap-2 ${
                          !unlocked
                            ? 'btn-emboss-disabled'
                            : selected
                            ? 'btn-emboss-crimson btn-emboss-sm'
                            : 'btn-emboss-surface btn-emboss-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="w-6 h-6 rounded-lg border border-black/25 flex items-center justify-center text-[11px] font-bold text-white shadow-sm"
                            style={{
                              background:
                                skin.id === 'royal_obsidian_gold'
                                  ? 'linear-gradient(135deg, #18181B, #09090B)'
                                  : skin.id === 'tri_color_lacquer'
                                  ? 'linear-gradient(135deg, #059669, #2563EB, #DC2626)'
                                  : 'linear-gradient(135deg, #FFFBF5, #FDE68A)',
                              color: skin.id === 'pastel_classic' ? '#1F1A17' : '#FBBF24',
                            }}
                          >
                            6
                          </span>
                          {isFeatured && <Sparkles className="w-3 h-3 text-amber-400" />}
                          {!unlocked ? <Lock className="w-3.5 h-3.5" /> : selected ? <Check className="w-4 h-4" /> : null}
                        </div>
                        <div>
                          <p className="text-xs font-bold">{skin.name}</p>
                          <p className={`text-[10px] leading-snug ${selected ? 'text-red-100' : 'text-neutral-500 dark:text-[#B8A89A]'}`}>
                            {skin.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2.5D Isometric Ludo Piece Silhouettes */}
              <div className="space-y-2.5">
                <label className="text-xs font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-semibold tracking-wider">
                  2.5D Isometric Piece Silhouettes
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pb-1">
                  {LUDO_PIECE_CATALOG.map((piece) => {
                    const selected = (config.ludoPiece || 'knight') === piece.id;
                    return (
                      <button
                        key={piece.id}
                        type="button"
                        onClick={() => {
                          soundSystem.playUITap();
                          onUpdateConfig({ ludoPiece: piece.id as LudoPieceTheme });
                        }}
                        className={`p-3 rounded-2xl text-left flex flex-col justify-between gap-2 ${
                          selected ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="w-10 h-10 rounded-xl bg-black/10 dark:bg-white/10 p-1 flex items-center justify-center">
                            <LudoPieceSprite
                              pieceTheme={piece.id}
                              fill="#E11D48"
                              highlight="#FDA4AF"
                              edge="#881337"
                              isMovable={selected}
                              className="w-full h-full"
                            />
                          </div>
                          {selected && <Check className="w-4 h-4 shrink-0" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold">{piece.name}</p>
                          <p className={`text-[10px] leading-snug ${selected ? 'text-red-100' : 'text-neutral-500 dark:text-[#B8A89A]'}`}>
                            {piece.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end pt-3 border-t border-red-200 dark:border-[#3A2D28]">
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onClose();
            }}
            className="btn-emboss-crimson px-6 py-2.5 text-xs font-bold tracking-wider uppercase rounded-xl"
          >
            Save &amp; Return
          </button>
        </div>
      </div>
    </div>
  );
};
