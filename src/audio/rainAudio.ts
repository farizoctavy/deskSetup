import { type RainIntensity } from '../engine/state';

/**
 * Self-contained procedural Web Audio engine with TWO independent channels:
 * 1. Rain & Forest River ambient soundscape
 * 2. Cozy Lo-Fi Felt/Rhodes Electric Piano music loop
 * Zero external audio assets; initializes cleanly on user gesture.
 */
export class CozyAudioEngine {
  private ctx: AudioContext | null = null;

  // Channel 1: Rain & River
  private rainMaster: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private rainEnabled = false;

  // Channel 2: Cozy Lo-Fi Music
  private musicMaster: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicEnabled = false;
  private musicStepTimer: number | null = null;
  private musicBar = 0;

  // SFX bus (follows whichever channel is active)
  private sfxGain: GainNode | null = null;

  // Gentle jazzy rainy-afternoon chords in C major / A minor (Hz)
  // Fmaj9 -> Em7 -> Dm9 -> Cmaj9 -> Fmaj7 -> G6 -> Am9 -> G13sus4
  private readonly chords: readonly (readonly number[])[] = [
    [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
    [164.81, 246.94, 293.66, 392.0, 493.88], // Em7
    [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
    [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
    [174.61, 220.0, 261.63, 329.63, 440.0], // Fmaj7
    [196.0, 246.94, 329.63, 392.0], // G6
    [110.0, 196.0, 246.94, 261.63, 329.63], // Am9
    [196.0, 261.63, 329.63, 349.23, 440.0], // G13sus4
  ];

  // Sparse soft Rhodes pentatonic top-notes over each bar
  private readonly melodyNotes: readonly (number | null)[][] = [
    [523.25, null, 659.25, 587.33],
    [493.88, null, 392.0, null],
    [523.25, 587.33, null, 659.25],
    [587.33, 523.25, null, 392.0],
    [659.25, null, 587.33, 523.25],
    [493.88, 523.25, null, 587.33],
    [659.25, null, 783.99, 659.25],
    [587.33, null, 523.25, null],
  ];

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();

    // --- Rain & River Chain ---
    const rainMaster = ctx.createGain();
    rainMaster.gain.value = 0;
    rainMaster.connect(ctx.destination);

    const len = ctx.sampleRate * 4;
    const noiseBuf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = noiseBuf.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }
    }

    const rainSource = ctx.createBufferSource();
    rainSource.buffer = noiseBuf;
    rainSource.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 1150;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.48;

    rainSource.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(rainMaster);
    rainSource.start();

    const riverSource = ctx.createBufferSource();
    riverSource.buffer = noiseBuf;
    riverSource.loop = true;
    riverSource.playbackRate.value = 0.65;

    const riverFilter = ctx.createBiquadFilter();
    riverFilter.type = 'lowpass';
    riverFilter.frequency.value = 340;

    const riverGain = ctx.createGain();
    riverGain.gain.value = 0.32;

    riverSource.connect(riverFilter);
    riverFilter.connect(riverGain);
    riverGain.connect(rainMaster);
    riverSource.start();

    // --- Cozy Lo-Fi Music Chain ---
    const musicMaster = ctx.createGain();
    musicMaster.gain.value = 0;

    // Warm low-pass + subtle delay echo for dreamy rainy cabin Rhodes feel
    const musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 1450;
    musicFilter.Q.value = 0.7;

    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.36;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.24;
    const delayWet = ctx.createGain();
    delayWet.gain.value = 0.22;

    musicFilter.connect(musicMaster);
    musicFilter.connect(delay);
    delay.connect(delayFeedback);
    delayFeedback.connect(delay);
    delay.connect(delayWet);
    delayWet.connect(musicMaster);
    musicMaster.connect(ctx.destination);

    // Subtle SFX bus
    const sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.45;
    sfxGain.connect(ctx.destination);

    this.ctx = ctx;
    this.rainMaster = rainMaster;
    this.rainFilter = rainFilter;
    this.rainGain = rainGain;
    this.musicMaster = musicMaster;
    this.musicFilter = musicFilter;
    this.sfxGain = sfxGain;
    return ctx;
  }

  setRainEnabled(enabled: boolean, intensity: RainIntensity): boolean {
    this.rainEnabled = enabled;
    const ctx = this.ensureContext();
    if (!ctx || !this.rainMaster) return false;

    if (enabled && ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    this.rainMaster.gain.cancelScheduledValues(now);
    this.rainMaster.gain.setTargetAtTime(enabled ? 0.85 : 0, now, 0.25);
    this.setRainIntensity(intensity);
    return enabled;
  }

  setMusicEnabled(enabled: boolean): boolean {
    this.musicEnabled = enabled;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicMaster) return false;

    if (enabled && ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    this.musicMaster.gain.cancelScheduledValues(now);
    this.musicMaster.gain.setTargetAtTime(enabled ? 0.58 : 0, now, 0.35);

    if (enabled) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
    return enabled;
  }

  private startMusicLoop(): void {
    if (this.musicStepTimer !== null) return;
    this.playMusicBar();
    // 1 bar every 3.6 seconds (~66 BPM slow rainy afternoon lo-fi pulse)
    this.musicStepTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      this.playMusicBar();
    }, 3600);
  }

  private stopMusicLoop(): void {
    if (this.musicStepTimer !== null) {
      window.clearInterval(this.musicStepTimer);
      this.musicStepTimer = null;
    }
  }

  private playMusicBar(): void {
    if (!this.ctx || !this.musicFilter) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.04;
    const barIdx = this.musicBar % this.chords.length;
    this.musicBar += 1;

    const chord = this.chords[barIdx];
    // Gently strummed warm Rhodes chord
    chord.forEach((freq, i) => {
      this.triggerRhodesNote(freq, now + i * 0.055, 3.3, i === 0 ? 0.14 : 0.085);
    });

    // Soft sparse top melody notes across the 4 beats
    const melody = this.melodyNotes[barIdx];
    melody.forEach((freq, beat) => {
      if (!freq) return;
      const start = now + beat * 0.88 + 0.12;
      this.triggerRhodesNote(freq, start, 1.5, 0.065);
    });
  }

  private triggerRhodesNote(freq: number, startTime: number, duration: number, peakGain: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const ctx = this.ctx;

    // Warm fundamental sine + gentle bell-tine overtone triangle
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    // Slight warm detune for vintage tape feel
    const wobble = (Math.random() - 0.5) * 1.2;
    osc1.frequency.setValueAtTime(freq + wobble * 0.4, startTime);
    osc2.frequency.setValueAtTime(freq * 2 + wobble, startTime);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();

    g1.gain.setValueAtTime(0.0001, startTime);
    g1.gain.linearRampToValueAtTime(peakGain, startTime + 0.04);
    g1.gain.exponentialRampToValueAtTime(peakGain * 0.35, startTime + duration * 0.45);
    g1.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    // Tine shimmer decays faster like a real felt/electric piano
    g2.gain.setValueAtTime(0.0001, startTime);
    g2.gain.linearRampToValueAtTime(peakGain * 0.22, startTime + 0.02);
    g2.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.min(0.65, duration * 0.4));

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(this.musicFilter);
    g2.connect(this.musicFilter);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.08);
    osc2.stop(startTime + duration + 0.08);
  }

  setRainIntensity(intensity: RainIntensity): void {
    if (!this.ctx || !this.rainFilter || !this.rainGain) return;
    const now = this.ctx.currentTime;
    const freq =
      intensity === 'off'
        ? 420
        : intensity === 'drizzle'
          ? 780
          : intensity === 'downpour'
            ? 1850
            : 1200;
    const gain =
      intensity === 'off'
        ? 0.0
        : intensity === 'drizzle'
          ? 0.3
          : intensity === 'downpour'
            ? 0.72
            : 0.48;
    this.rainFilter.frequency.setTargetAtTime(freq, now, 0.3);
    this.rainGain.gain.setTargetAtTime(gain, now, 0.3);
  }

  private hasAnyAudio(): boolean {
    return this.rainEnabled || this.musicEnabled;
  }

  playLampClick(): void {
    if (!this.hasAnyAudio() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.045);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playLidToggle(opening: boolean): void {
    if (!this.hasAnyAudio() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(opening ? 190 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 340 : 95, now + 0.08);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playIceClink(): void {
    if (!this.hasAnyAudio() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [1480, 1920].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      g.gain.setValueAtTime(0.09, now + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.12);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.14);
    });
  }
}
