import React, { useState } from 'react';
import { AudioSettings } from '../types';
import { soundSystem } from '../utils/audio';
import { Volume2, VolumeX, Sliders, X, Music, Sparkles, MousePointerClick } from 'lucide-react';

interface AudioMixerPopoverProps {
  onClose: () => void;
  onAudioChange?: (settings: AudioSettings) => void;
}

export const AudioMixerPopover: React.FC<AudioMixerPopoverProps> = ({ onClose, onAudioChange }) => {
  const [settings, setSettings] = useState<AudioSettings>(() => soundSystem.getSettings());

  const update = (partial: Partial<AudioSettings>) => {
    soundSystem.updateSettings(partial);
    const next = soundSystem.getSettings();
    setSettings(next);
    if (!next.muted && partial.ambienceVolume !== undefined && partial.ambienceVolume > 0.05) {
      soundSystem.startAmbience();
    }
    onAudioChange?.(next);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="w-full max-w-sm rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] text-[#1F1A17] dark:text-[#F5EFE6] p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-red-200 dark:border-[#3A2D28] pb-3.5">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#9E1B24] dark:text-[#F0525B]" />
            <div>
              <h3 className="text-base font-serif font-bold text-[#9E1B24] dark:text-[#F0525B]">Audio Studio Mixer</h3>
              <p className="text-[11px] text-neutral-500 dark:text-[#B8A89A]">Velocity-mapped acoustic channels</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onClose();
            }}
            aria-label="Close Audio Mixer"
            className="btn-emboss-surface btn-emboss-sm p-2 rounded-full"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Master Mute Switch */}
        <div className="flex items-center justify-between p-3 rounded-2xl border border-red-100 dark:border-[#3A2D28] bg-white dark:bg-[#120E0D]">
          <div className="flex items-center gap-2.5">
            {settings.muted ? (
              <VolumeX className="w-5 h-5 text-[#9E1B24] dark:text-[#F0525B]" />
            ) : (
              <Volume2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            )}
            <div>
              <p className="text-xs font-bold">Master Output</p>
              <p className="text-[10px] text-neutral-500 dark:text-[#B8A89A]">
                {settings.muted ? 'All channels muted' : 'Live Web Audio synthesis active'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              update({ muted: !settings.muted });
              if (settings.muted) soundSystem.playUITap();
            }}
            className={`px-3.5 py-1.5 rounded-xl text-[11px] font-mono font-bold uppercase ${
              settings.muted ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-gold btn-emboss-sm'
            }`}
          >
            {settings.muted ? 'Unmute' : 'Mute All'}
          </button>
        </div>

        {/* Channel Sliders */}
        <div className="space-y-4">
          {/* SFX Channel */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Match SFX (Collisions, Strikes, Dice)
              </span>
              <span className="font-mono text-[#9E1B24] dark:text-[#F3D078] tabular-nums">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.sfxVolume * 100)}
              onChange={(e) => update({ sfxVolume: Number(e.target.value) / 100, muted: false })}
              className="w-full accent-[#9E1B24] cursor-pointer"
            />
          </div>

          {/* Ambience Channel */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Club Hall Ambience
              </span>
              <span className="font-mono text-[#9E1B24] dark:text-[#F3D078] tabular-nums">
                {Math.round(settings.ambienceVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.ambienceVolume * 100)}
              onChange={(e) => update({ ambienceVolume: Number(e.target.value) / 100, muted: false })}
              className="w-full accent-[#9E1B24] cursor-pointer"
            />
          </div>

          {/* UI Channel */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <MousePointerClick className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                UI Taps, Chimes &amp; Emotes
              </span>
              <span className="font-mono text-[#9E1B24] dark:text-[#F3D078] tabular-nums">
                {Math.round(settings.uiVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.uiVolume * 100)}
              onChange={(e) => update({ uiVolume: Number(e.target.value) / 100, muted: false })}
              className="w-full accent-[#9E1B24] cursor-pointer"
            />
          </div>
        </div>

        <div className="flex gap-2 pt-2 border-t border-red-100 dark:border-[#3A2D28]">
          <button
            type="button"
            onClick={() => {
              soundSystem.playCueStrike(7, false);
              setTimeout(() => soundSystem.playBallHit(12, 3), 120);
            }}
            className="flex-1 btn-emboss-surface btn-emboss-sm py-2 rounded-xl text-xs font-bold"
          >
            Test Pool Strike
          </button>
          <button
            type="button"
            onClick={() => soundSystem.playDiceTumble(1)}
            className="flex-1 btn-emboss-surface btn-emboss-sm py-2 rounded-xl text-xs font-bold"
          >
            Test Ludo Dice
          </button>
        </div>
      </div>
    </div>
  );
};
