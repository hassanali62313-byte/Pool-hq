import { AudioSettings } from '../types';

const AUDIO_STORAGE_KEY = 'cue_arcade_audio_v1';

export type AudioEventHook =
  | 'cueStrike'
  | 'ballHit'
  | 'cushionHit'
  | 'pocketDrop'
  | 'foul'
  | 'turnChime'
  | 'win'
  | 'diceRoll'
  | 'tokenHop'
  | 'tokenCapture'
  | 'tokenHome';

class SoundSystem {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private settings: AudioSettings = {
    muted: false,
    sfxVolume: 0.85,
    ambienceVolume: 0.35,
    uiVolume: 0.75,
  };

  // Optional external audio asset URL hooks & decoded buffer cache
  private externalHooks: Partial<Record<AudioEventHook, string>> = {};
  private bufferCache: Map<string, AudioBuffer> = new Map();

  // Rolling felt texture audio nodes
  private rollSource: AudioBufferSourceNode | null = null;
  private rollFilter: BiquadFilterNode | null = null;
  private rollGain: GainNode | null = null;

  // Lounge ambience bed nodes
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private ambienceGain: GainNode | null = null;

  // Throttle polyphony slightly on massive breaks so Web Audio never clips
  private lastBallHitTime: number = 0;
  private hitsInWindow: number = 0;
  private lastTickTime: number = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.settings = {
            muted: Boolean(parsed.muted),
            sfxVolume: typeof parsed.sfxVolume === 'number' ? Math.max(0, Math.min(1, parsed.sfxVolume)) : 0.85,
            ambienceVolume: typeof parsed.ambienceVolume === 'number' ? Math.max(0, Math.min(1, parsed.ambienceVolume)) : 0.35,
            uiVolume: typeof parsed.uiVolume === 'number' ? Math.max(0, Math.min(1, parsed.uiVolume)) : 0.75,
          };
        }
      } catch {}

      const unlock = () => {
        this.unlock();
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('touchstart', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }
  }

  public unlock() {
    this.ensureContext();
  }

  public registerAudioHook(event: AudioEventHook, url: string) {
    this.externalHooks[event] = url;
    const ctx = this.ctx;
    if (ctx && typeof fetch !== 'undefined') {
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((buf) => ctx.decodeAudioData(buf))
        .then((decoded) => this.bufferCache.set(url, decoded))
        .catch(() => {});
    }
  }

  private playExternalHookIfLoaded(event: AudioEventHook, volume: number, rate = 1): boolean {
    const url = this.externalHooks[event];
    if (!url || !this.ctx) return false;
    const buf = this.bufferCache.get(url);
    if (!buf) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = Math.max(0.5, Math.min(2, rate));
    const g = this.ctx.createGain();
    g.gain.value = Math.max(0, Math.min(1, volume));
    src.connect(g);
    g.connect(this.ctx.destination);
    src.start();
    return true;
  }

  private persistSettings() {
    try {
      localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {}
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<AudioSettings>) {
    this.settings = { ...this.settings, ...partial };
    this.persistSettings();
    if (this.settings.muted) {
      this.stopRolling();
      this.stopAmbience();
    } else if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceVolume * 0.032, this.ctx.currentTime, 0.08);
    }
  }

  public setEnabled(val: boolean) {
    this.updateSettings({ muted: !val });
  }

  public isEnabled(): boolean {
    return !this.settings.muted;
  }

  private sfxVol(): number {
    return this.settings.muted ? 0 : this.settings.sfxVolume;
  }

  private uiVol(): number {
    return this.settings.muted ? 0 : this.settings.uiVolume;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.createNoiseBuffer();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.18));
    }
    this.noiseBuffer = buffer;
  }

  private triggerHaptic(pattern: number | number[]) {
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(pattern);
      }
    } catch {}
  }

  /**
   * Subtle acoustic hall/club room tone ambience
   */
  public startAmbience() {
    if (this.settings.muted || this.settings.ambienceVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || this.ambienceSource) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(190, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(this.settings.ambienceVolume * 0.032, ctx.currentTime);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.ambienceSource = src;
    this.ambienceFilter = filter;
    this.ambienceGain = gain;
  }

  public stopAmbience() {
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
        this.ambienceSource.disconnect();
      } catch {}
      this.ambienceSource = null;
      this.ambienceFilter = null;
      this.ambienceGain = null;
    }
  }

  /**
   * Cue Strike: Crisp leather/chalk tip transient + wooden shaft resonance scaled by power (1..10)
   */
  public playCueStrike(power: number, isBreak = false) {
    const clampedPower = Math.max(1, Math.min(10, power));
    this.triggerHaptic(isBreak ? [35, 20, 45] : Math.round(18 + clampedPower * 3.5));
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const intensity = clampedPower / 10;
    if (this.playExternalHookIfLoaded('cueStrike', sv * (0.3 + intensity * 0.7), 0.9 + intensity * 0.25)) {
      return;
    }

    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const tipNoise = ctx.createBufferSource();
      tipNoise.buffer = this.noiseBuffer;
      const tipFilter = ctx.createBiquadFilter();
      tipFilter.type = 'bandpass';
      tipFilter.frequency.setValueAtTime(1450 + intensity * 1650, now);
      tipFilter.Q.setValueAtTime(2.9, now);

      const tipGain = ctx.createGain();
      const tipVol = (0.12 + intensity * (isBreak ? 0.55 : 0.38)) * sv;
      tipGain.gain.setValueAtTime(Math.max(0.001, tipVol), now);
      tipGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);

      tipNoise.connect(tipFilter);
      tipFilter.connect(tipGain);
      tipGain.connect(ctx.destination);
      tipNoise.start(now);
      tipNoise.stop(now + 0.052);
    }

    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    const startFreq = (isBreak ? 270 : 195) + intensity * 185;
    bodyOsc.frequency.setValueAtTime(startFreq, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(52, now + (isBreak ? 0.13 : 0.085));

    bodyGain.gain.setValueAtTime(Math.max(0.001, (0.14 + intensity * (isBreak ? 0.52 : 0.34)) * sv), now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + (isBreak ? 0.14 : 0.09));

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.15);

    if (isBreak && intensity > 0.55) {
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(135, now);
      subOsc.frequency.exponentialRampToValueAtTime(36, now + 0.18);
      subGain.gain.setValueAtTime(Math.max(0.001, 0.35 * intensity * sv), now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      subOsc.connect(subGain);
      subGain.connect(ctx.destination);
      subOsc.start(now);
      subOsc.stop(now + 0.2);
    }
  }

  /**
   * Ball-to-Ball Collision: High-frequency phenolic resin clack with speed scaling & micro-pitch variance
   */
  public playBallHit(speed: number, ballSeed = 0) {
    if (speed > 7) this.triggerHaptic(14);
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (now - this.lastBallHitTime < 0.012) {
      this.hitsInWindow++;
      if (this.hitsInWindow > 4) return;
    } else {
      this.lastBallHitTime = now;
      this.hitsInWindow = 1;
    }

    const normSpeed = Math.min(1, Math.max(0.05, speed / 18));
    const microPitch = 1 + ((ballSeed % 7) - 3) * 0.025 + (Math.random() - 0.5) * 0.07;
    const vol = Math.min(0.45, 0.05 + normSpeed * 0.36) * sv;

    if (this.playExternalHookIfLoaded('ballHit', vol, microPitch)) return;

    const clackOsc = ctx.createOscillator();
    const clackGain = ctx.createGain();
    clackOsc.type = 'sine';
    const baseFreq = (1980 + normSpeed * 1280) * microPitch;
    clackOsc.frequency.setValueAtTime(baseFreq, now);
    clackOsc.frequency.exponentialRampToValueAtTime(490 * microPitch, now + 0.032);

    clackGain.gain.setValueAtTime(Math.max(0.001, vol), now);
    clackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

    clackOsc.connect(clackGain);
    clackGain.connect(ctx.destination);
    clackOsc.start(now);
    clackOsc.stop(now + 0.04);

    const overtone = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(3320 * microPitch, now);
    overtone.frequency.exponentialRampToValueAtTime(1620 * microPitch, now + 0.018);

    overtoneGain.gain.setValueAtTime(Math.max(0.001, vol * 0.42), now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    overtone.connect(overtoneGain);
    overtoneGain.connect(ctx.destination);
    overtone.start(now);
    overtone.stop(now + 0.025);

    if (this.noiseBuffer && normSpeed > 0.15) {
      const click = ctx.createBufferSource();
      click.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2200, now);
      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(Math.max(0.001, vol * 0.45), now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
      click.connect(hp);
      hp.connect(clickGain);
      clickGain.connect(ctx.destination);
      click.start(now);
      click.stop(now + 0.015);
    }
  }

  /**
   * Cushion Bounce: Deep, muffled rubber/wood rail thud scaled by impact speed
   */
  public playCushionHit(speed: number) {
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const normSpeed = Math.min(1, Math.max(0.08, speed / 16));
    const vol = Math.min(0.42, 0.06 + normSpeed * 0.34) * sv;
    if (this.playExternalHookIfLoaded('cushionHit', vol, 0.92 + normSpeed * 0.18)) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145 + normSpeed * 55, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.085);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340 + normSpeed * 260, now);

    gain.gain.setValueAtTime(Math.max(0.001, vol), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playPocketRattle() {
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [0, 0.045].forEach((offset, idx) => {
      const clink = ctx.createOscillator();
      const g = ctx.createGain();
      clink.type = 'sine';
      clink.frequency.setValueAtTime(idx === 0 ? 1180 : 940, now + offset);
      clink.frequency.exponentialRampToValueAtTime(380, now + offset + 0.04);
      g.gain.setValueAtTime(Math.max(0.001, (idx === 0 ? 0.16 : 0.11) * sv), now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.045);
      clink.connect(g);
      g.connect(ctx.destination);
      clink.start(now + offset);
      clink.stop(now + offset + 0.05);
    });
  }

  public playPocketDrop() {
    this.triggerHaptic(28);
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.playExternalHookIfLoaded('pocketDrop', 0.55 * sv, 1)) return;

    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    thud.type = 'sine';
    thud.frequency.setValueAtTime(210, now);
    thud.frequency.exponentialRampToValueAtTime(58, now + 0.19);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);

    gain.gain.setValueAtTime(Math.max(0.001, 0.42 * sv), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

    thud.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.22);

    // Subtle net swish texture
    if (this.noiseBuffer) {
      const puff = ctx.createBufferSource();
      puff.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.Q.setValueAtTime(1.2, now);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(Math.max(0.001, 0.2 * sv), now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      puff.connect(bp);
      bp.connect(pg);
      pg.connect(ctx.destination);
      puff.start(now);
      puff.stop(now + 0.18);
    }
  }

  public updateRollingAudio(maxBallSpeed: number) {
    const sv = this.sfxVol();
    if (sv <= 0.01 || maxBallSpeed < 0.85) {
      if (this.rollGain && this.ctx) {
        this.rollGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      }
      if (maxBallSpeed < 0.2) {
        this.stopRolling();
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    if (!this.rollSource) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(280, ctx.currentTime);
      filter.Q.setValueAtTime(0.9, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.rollSource = src;
      this.rollFilter = filter;
      this.rollGain = gain;
    }

    const intensity = Math.min(1, maxBallSpeed / 16);
    if (this.rollGain && this.rollFilter) {
      this.rollGain.gain.setTargetAtTime(intensity * 0.045 * sv, ctx.currentTime, 0.05);
      this.rollFilter.frequency.setTargetAtTime(220 + intensity * 480, ctx.currentTime, 0.05);
    }
  }

  public stopRolling() {
    if (this.rollSource) {
      try {
        this.rollSource.stop();
        this.rollSource.disconnect();
      } catch {}
      this.rollSource = null;
      this.rollFilter = null;
      this.rollGain = null;
    }
  }

  public playFoul() {
    this.triggerHaptic([50, 30, 50]);
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playExternalHookIfLoaded('foul', 0.45 * sv, 1)) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.28);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);

    gain.gain.setValueAtTime(Math.max(0.001, 0.18 * sv), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playTurnChime() {
    const uv = this.uiVol();
    if (uv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playExternalHookIfLoaded('turnChime', 0.35 * uv, 1)) return;

    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      g.gain.setValueAtTime(Math.max(0.001, 0.08 * uv), now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.2);
    });
  }

  public playComboChime(streak = 1) {
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const baseNotes = [523.25, 659.25, 783.99];
    const pitchShift = 1 + Math.min(4, streak - 1) * 0.06;

    baseNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * pitchShift, now + idx * 0.055);
      g.gain.setValueAtTime(Math.max(0.001, 0.11 * sv), now + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.24);
    });
  }

  public playWinSting() {
    this.triggerHaptic([40, 40, 90]);
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playExternalHookIfLoaded('win', 0.65 * sv, 1)) return;

    const now = ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      g.gain.setValueAtTime(Math.max(0.001, 0.14 * sv), now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.65);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.68);
    });
  }

  public playLossSting() {
    this.triggerHaptic([80, 40, 100]);
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [220, 185, 130.81];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + idx * 0.12 + 0.25);
      g.gain.setValueAtTime(Math.max(0.001, 0.18 * sv), now + idx * 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.32);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.34);
    });
  }

  public playCoinJingle() {
    this.triggerHaptic(20);
    const uv = this.uiVol();
    if (uv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [987.77, 1318.51].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.075);
      g.gain.setValueAtTime(Math.max(0.001, 0.13 * uv), now + idx * 0.075);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.075 + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.075);
      osc.stop(now + idx * 0.075 + 0.24);
    });
  }

  public playUITap(subtle = false) {
    const uv = this.uiVol();
    if (uv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (subtle && now - this.lastTickTime < 0.065) return;
    this.lastTickTime = now;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(subtle ? 680 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.025);
    g.gain.setValueAtTime(Math.max(0.001, (subtle ? 0.04 : 0.09) * uv), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  // --- LUXURY LUDO AUDIO SUITE ---
  public playDiceTumble(intensity = 1) {
    this.triggerHaptic([12, 22, 12, 22, 16]);
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playExternalHookIfLoaded('diceRoll', 0.45 * sv, 1)) return;

    const now = ctx.currentTime;
    const hits = [0, 0.065, 0.14, 0.23, 0.34];
    hits.forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const f = (460 - idx * 45) + (Math.random() - 0.5) * 90;
      osc.frequency.setValueAtTime(f, now + offset);
      osc.frequency.exponentialRampToValueAtTime(150, now + offset + 0.045);
      const gainVal = Math.max(0.001, (0.14 - idx * 0.018) * intensity * sv);
      g.gain.setValueAtTime(gainVal, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.055);
    });
  }

  public playDiceSixShimmer() {
    this.triggerHaptic([20, 20, 35]);
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [783.99, 987.77, 1318.51, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      g.gain.setValueAtTime(Math.max(0.001, 0.11 * sv), now + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.24);
    });
  }

  public playTokenHop(stepIndex = 0) {
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playExternalHookIfLoaded('tokenHop', 0.35 * sv, 0.95 + stepIndex * 0.04)) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const base = 360 + Math.min(6, stepIndex) * 32;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.055);
    g.gain.setValueAtTime(Math.max(0.001, 0.12 * sv), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playTokenCapture() {
    this.triggerHaptic([45, 25, 45]);
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playExternalHookIfLoaded('tokenCapture', 0.5 * sv, 1)) return;

    const now = ctx.currentTime;
    [520, 390, 260].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now + i * 0.05);
      osc.frequency.setValueAtTime(freq, now + i * 0.05);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + i * 0.05 + 0.09);
      g.gain.setValueAtTime(Math.max(0.001, 0.15 * sv), now + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.11);
      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.12);
    });
  }

  public playTokenHome() {
    this.triggerHaptic([25, 25, 50]);
    const sv = this.sfxVol();
    if (sv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playExternalHookIfLoaded('tokenHome', 0.5 * sv, 1)) return;

    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      g.gain.setValueAtTime(Math.max(0.001, 0.14 * sv), now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.25);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.27);
    });
  }

  public playReactionPop() {
    const uv = this.uiVol();
    if (uv <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.07);
    g.gain.setValueAtTime(Math.max(0.001, 0.1 * uv), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }
}

export const soundSystem = new SoundSystem();
