import type { TimeMoodId } from '../game/protocol';

interface ChordDef {
  root: number;
  pad: number[];
  arp: number[];
  melody: number[];
}

// Expressive romantic progressions tuned per time of day (MIDI Hz formulas)
const MOOD_SCORES: Record<TimeMoodId, { tempoMs: number; chords: ChordDef[] }> = {
  sunset: {
    // Tender golden F major / D minor ballad
    tempoMs: 3600,
    chords: [
      { root: 174.61, pad: [174.61, 220.0, 261.63, 329.63], arp: [261.63, 329.63, 349.23, 440.0, 523.25], melody: [659.25, 587.33, 523.25] },
      { root: 146.83, pad: [146.83, 220.0, 261.63, 349.23], arp: [220.0, 261.63, 329.63, 349.23, 440.0], melody: [587.33, 523.25, 440.0] },
      { root: 116.54, pad: [116.54, 174.61, 220.0, 293.66], arp: [233.08, 293.66, 349.23, 440.0, 523.25], melody: [523.25, 587.33, 659.25] },
      { root: 130.81, pad: [130.81, 196.0, 261.63, 329.63], arp: [261.63, 293.66, 329.63, 392.0, 440.0], melody: [523.25, 440.0, 392.0] },
    ],
  },
  twilight: {
    // Nostalgic dreamy lavender D minor 9 / Bb major 7
    tempoMs: 4100,
    chords: [
      { root: 146.83, pad: [146.83, 220.0, 261.63, 329.63], arp: [220.0, 261.63, 329.63, 349.23, 440.0], melody: [659.25, 698.46, 587.33] },
      { root: 116.54, pad: [116.54, 174.61, 220.0, 293.66], arp: [233.08, 293.66, 349.23, 440.0], melody: [523.25, 440.0, 466.16] },
      { root: 196.0, pad: [196.0, 233.08, 293.66, 349.23], arp: [196.0, 233.08, 293.66, 392.0], melody: [587.33, 523.25, 440.0] },
      { root: 110.0, pad: [110.0, 164.81, 220.0, 293.66], arp: [220.0, 261.63, 329.63, 392.0], melody: [523.25, 493.88, 440.0] },
    ],
  },
  night: {
    // Starry intimate Am9 / Fmaj7 / Cmaj7 lullaby
    tempoMs: 4600,
    chords: [
      { root: 110.0, pad: [110.0, 164.81, 246.94, 261.63], arp: [220.0, 261.63, 329.63, 392.0, 493.88], melody: [659.25, 587.33, 523.25] },
      { root: 174.61, pad: [174.61, 220.0, 261.63, 329.63], arp: [261.63, 329.63, 440.0, 523.25], melody: [587.33, 523.25, 493.88] },
      { root: 130.81, pad: [130.81, 196.0, 246.94, 329.63], arp: [261.63, 329.63, 392.0, 493.88], melody: [659.25, 523.25, 392.0] },
      { root: 164.81, pad: [164.81, 196.0, 246.94, 293.66], arp: [246.94, 293.66, 329.63, 392.0], melody: [493.88, 440.0, 392.0] },
    ],
  },
};

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

function createReverbImpulse(ctx: AudioContext, duration = 3.2, decay = 2.6): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * duration);
  const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      data[i] = (Math.random() * 2 - 1) * env * 0.6;
    }
  }
  return impulse;
}

export class LakeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private underwaterFilter: BiquadFilterNode | null = null;
  private musicBus: GainNode | null = null;
  private reverbSend: ConvolverNode | null = null;
  private ambienceGain: GainNode | null = null;
  private padOscs: Array<{ osc: OscillatorNode; gain: GainNode }> = [];
  private mood: TimeMoodId = 'sunset';
  private regionPitch = 1.0;
  private chordIndex = 0;
  private musicTimer = 0;
  private muted = false;
  private musicEnabled = true;
  private initialized = false;
  private lastFootstepAt = 0;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.56;
      this.underwaterFilter = this.ctx.createBiquadFilter();
      this.underwaterFilter.type = 'lowpass';
      this.underwaterFilter.frequency.value = 18000;
      this.underwaterFilter.Q.value = 0.7;
      this.masterGain.connect(this.underwaterFilter);
      this.underwaterFilter.connect(this.ctx.destination);

      // Lush stereo hall reverb for floating felt-piano, harp & chimes over water
      this.reverbSend = this.ctx.createConvolver();
      this.reverbSend.buffer = createReverbImpulse(this.ctx, 3.2, 2.5);
      const reverbWet = this.ctx.createGain();
      reverbWet.gain.value = 0.42;
      this.reverbSend.connect(reverbWet);
      reverbWet.connect(this.masterGain);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicEnabled ? 0.58 : 0;
      this.musicBus.connect(this.masterGain);
      this.musicBus.connect(this.reverbSend);

      this.startNatureAmbience();
      this.startRomanticScore();
      this.initialized = true;
    } catch {
      // Ignore audio failures on restricted devices
    }
  }

  private startNatureAmbience(): void {
    if (!this.ctx || !this.masterGain) return;
    // Layered gentle lapping lake water + soft breeze through willow/pine leaves
    const bufferSize = this.ctx.sampleRate * 4;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.022 * white) / 1.022;
      lastOut = output[i];
      output[i] *= 2.5;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const waterFilter = this.ctx.createBiquadFilter();
    waterFilter.type = 'lowpass';
    waterFilter.frequency.value = 320;
    waterFilter.Q.value = 0.65;

    const waveLfo = this.ctx.createOscillator();
    const waveLfoGain = this.ctx.createGain();
    waveLfo.frequency.value = 0.13;
    waveLfoGain.gain.value = 120;
    waveLfo.connect(waveLfoGain);
    waveLfoGain.connect(waterFilter.frequency);
    waveLfo.start();

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.1;
    noise.connect(waterFilter);
    waterFilter.connect(this.ambienceGain);
    this.ambienceGain.connect(this.masterGain);
    noise.start();

    // Soft airy breeze rustling high trees
    const breeze = this.ctx.createBufferSource();
    breeze.buffer = noiseBuffer;
    breeze.loop = true;
    const breezeFilter = this.ctx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.value = 880;
    breezeFilter.Q.value = 0.45;
    const breezeLfo = this.ctx.createOscillator();
    const breezeLfoGain = this.ctx.createGain();
    breezeLfo.frequency.value = 0.08;
    breezeLfoGain.gain.value = 260;
    breezeLfo.connect(breezeLfoGain);
    breezeLfoGain.connect(breezeFilter.frequency);
    breezeLfo.start();
    const breezeGain = this.ctx.createGain();
    breezeGain.gain.value = 0.032;
    breeze.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(this.masterGain);
    breeze.start();
  }

  private playPianoNote(freq: number, startTime: number, duration: number, volume = 0.14): void {
    if (!this.ctx || !this.musicBus) return;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), startTime + duration * 0.85);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.0005, startTime);
    g1.gain.linearRampToValueAtTime(volume, startTime + 0.025);
    g1.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.0005, startTime);
    g2.gain.linearRampToValueAtTime(volume * 0.24, startTime + 0.015);
    g2.gain.exponentialRampToValueAtTime(0.0006, startTime + duration * 0.52);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(filter);
    g2.connect(filter);
    filter.connect(this.musicBus);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.08);
    osc2.stop(startTime + duration + 0.08);
  }

  private playHarpNote(freq: number, startTime: number, volume = 0.075): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0005, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + 2.6);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + 2.7);
  }

  private swellStringPad(notes: number[], startTime: number, durationSec: number): void {
    if (!this.ctx || !this.musicBus) return;
    // Gently crossfade out previous voices
    for (const p of this.padOscs) {
      try {
        p.gain.gain.cancelScheduledValues(startTime);
        p.gain.gain.setTargetAtTime(0.0001, startTime, 0.6);
        p.osc.stop(startTime + 2.2);
      } catch {
        // Ignore stopped osc
      }
    }
    this.padOscs = [];

    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(580, startTime);
    padFilter.frequency.linearRampToValueAtTime(920, startTime + durationSec * 0.48);
    padFilter.frequency.linearRampToValueAtTime(520, startTime + durationSec);
    padFilter.connect(this.musicBus);

    for (const f of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, startTime);
      osc.detune.value = (Math.random() - 0.5) * 7;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0004, startTime);
      gain.gain.linearRampToValueAtTime(0.022, startTime + durationSec * 0.32);
      gain.gain.linearRampToValueAtTime(0.016, startTime + durationSec * 0.78);
      gain.gain.exponentialRampToValueAtTime(0.0004, startTime + durationSec + 1.2);

      osc.connect(gain);
      gain.connect(padFilter);
      osc.start(startTime);
      this.padOscs.push({ osc, gain });
    }
  }

  private scheduleNextChord = (): void => {
    if (!this.ctx || !this.musicBus) return;
    const score = MOOD_SCORES[this.mood];
    const chord = score.chords[this.chordIndex % score.chords.length];
    const barSec = score.tempoMs / 1000;
    const now = this.ctx.currentTime + 0.05;

    const rp = this.regionPitch;
    // 1. Lush warm string pad breathing underneath (region-shifted key color!)
    this.swellStringPad(chord.pad.map((f) => f * rp), now, barSec);

    // 2. Tender felt-piano bass & rolling arpeggio
    this.playPianoNote(chord.root * rp, now, barSec * 1.1, 0.14);
    chord.arp.forEach((freq, idx) => {
      const delay = 0.25 + idx * (barSec / (chord.arp.length + 1.3)) + (Math.random() - 0.5) * 0.035;
      this.playPianoNote(freq * rp, now + delay, 2.8, 0.085 + (idx === chord.arp.length - 1 ? 0.02 : 0));
    });

    // 3. Delicate lyrical harp / music-box melody singing gently over the chords
    const melodyPick = chord.melody[this.chordIndex % chord.melody.length] * rp;
    this.playHarpNote(melodyPick, now + barSec * 0.18, 0.072);
    if (this.chordIndex % 2 === 0) {
      const secondNote = chord.melody[(this.chordIndex + 1) % chord.melody.length] * rp;
      this.playHarpNote(secondNote, now + barSec * 0.62, 0.056);
    }

    this.chordIndex += 1;
    window.clearTimeout(this.musicTimer);
    this.musicTimer = window.setTimeout(this.scheduleNextChord, score.tempoMs);
  };

  private startRomanticScore(): void {
    window.clearTimeout(this.musicTimer);
    this.scheduleNextChord();
  }

  public setMood(mood: TimeMoodId): void {
    this.mood = mood;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(enabled ? 0.58 : 0, this.ctx.currentTime, 0.25);
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.56, this.ctx.currentTime, 0.08);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playOarSplash(intensity = 1): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const bufLen = Math.floor(this.ctx.sampleRate * 0.3);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.sin((i / bufLen) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const pitchJitter = 0.92 + Math.random() * 0.16;
    filter.frequency.setValueAtTime(480 * pitchJitter, now);
    filter.frequency.exponentialRampToValueAtTime(210 * pitchJitter, now + 0.28);
    filter.Q.value = 1.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12 * intensity, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playChime(noteIndex = 0, duration = 1.35): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freq = PENTATONIC[Math.abs(noteIndex) % PENTATONIC.length];

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(0.15, now + 0.02);
    g1.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.001, now);
    g2.gain.linearRampToValueAtTime(0.042, now + 0.015);
    g2.gain.exponentialRampToValueAtTime(0.0008, now + duration * 0.6);

    const out = this.reverbSend || this.masterGain;
    osc.connect(g1);
    osc2.connect(g2);
    g1.connect(out);
    g1.connect(this.masterGain);
    g2.connect(this.masterGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.06);
    osc2.stop(now + duration + 0.06);
  }

  public playSyncChord(): void {
    this.playChime(2, 1.8);
    window.setTimeout(() => this.playChime(4, 1.9), 110);
    window.setTimeout(() => this.playChime(5, 2.2), 220);
  }

  public playChapterUnlock(): void {
    // Expressive ascending romantic harp glissando!
    [0, 2, 4, 5, 7, 8].forEach((n, idx) => {
      window.setTimeout(() => this.playChime(n, 2.4), idx * 120);
    });
  }

  public playLanternRelease(): void {
    this.playChime(0, 1.5);
    window.setTimeout(() => this.playChime(3, 1.7), 120);
    window.setTimeout(() => this.playChime(5, 1.9), 240);
    window.setTimeout(() => this.playChime(7, 2.2), 360);
  }

  public playCastSplash(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Soft fishing line swish
    const swish = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    swish.type = 'sine';
    swish.frequency.setValueAtTime(580, now);
    swish.frequency.exponentialRampToValueAtTime(160, now + 0.16);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.08, now + 0.04);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    swish.connect(sg);
    sg.connect(this.masterGain);
    swish.start(now);
    swish.stop(now + 0.2);

    // Water plop drop
    window.setTimeout(() => {
      if (!this.ctx || !this.masterGain || this.muted) return;
      const t = this.ctx.currentTime;
      const plop = this.ctx.createOscillator();
      const pg = this.ctx.createGain();
      plop.type = 'sine';
      plop.frequency.setValueAtTime(240, t);
      plop.frequency.exponentialRampToValueAtTime(620, t + 0.11);
      pg.gain.setValueAtTime(0.001, t);
      pg.gain.linearRampToValueAtTime(0.11, t + 0.015);
      pg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      plop.connect(pg);
      pg.connect(this.masterGain);
      plop.start(t);
      plop.stop(t + 0.16);
    }, 170);
  }

  public playFishBite(): void {
    this.playOarSplash(1.1);
    this.playChime(6, 0.7);
    window.setTimeout(() => this.playChime(8, 0.9), 130);
  }

  public playCatchFanfare(): void {
    [2, 4, 5, 7, 8].forEach((n, idx) => {
      window.setTimeout(() => this.playChime(n, 2.0), idx * 95);
    });
  }

  public playTeaClink(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const out = this.reverbSend || this.masterGain;
    [1640, 2480].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.03);
      g.gain.setValueAtTime(0.001, now + i * 0.03);
      g.gain.linearRampToValueAtTime(0.065, now + i * 0.03 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.03 + 0.52);
      osc.connect(g);
      g.connect(out);
      g.connect(this.masterGain);
      osc.start(now + i * 0.03);
      osc.stop(now + i * 0.03 + 0.55);
    });
  }

  public playCameraShutter(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.08);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.value = 0.14;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playWarmMoment(): void {
    [0, 2, 4, 6].forEach((n, idx) => {
      window.setTimeout(() => this.playChime(n, 2.8), idx * 140);
    });
  }

  public playCookingSizzle(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.9);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * (Math.random() > 0.72 ? 1.0 : 0.35);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2400, now);
    hp.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    src.start(now);

    this.playChime(1, 1.4);
    window.setTimeout(() => this.playChime(3, 1.8), 160);
    window.setTimeout(() => this.playChime(4, 2.1), 320);
  }

  public playSleepLullaby(): void {
    [0, 2, 4, 7, 5].forEach((n, idx) => {
      window.setTimeout(() => this.playChime(n, 3.2), idx * 240);
    });
  }

  public playMusicNotes(): void {
    [0, 2, 4, 5, 7, 5, 4, 8].forEach((n, idx) => {
      window.setTimeout(() => this.playChime(n, 1.9), idx * 135);
    });
  }

  public playWishingBell(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const out = this.reverbSend || this.masterGain;
    [528, 1056, 1584].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.045, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 3.4 - i * 0.6);
      osc.connect(g);
      g.connect(out);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 3.5);
    });
  }

  public playFireworkBurst(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.55);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.52);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);

    [4, 6, 8].forEach((n, i) => {
      window.setTimeout(() => this.playChime(n, 1.5), 80 + i * 110);
    });
  }

  public playPetalBreeze(): void {
    [5, 7, 8, 6, 4].forEach((n, idx) => {
      window.setTimeout(() => this.playChime(n, 2.1), idx * 110);
    });
  }

  public playFishFeedSplash(): void {
    this.playCastSplash();
    window.setTimeout(() => this.playChime(3, 1.2), 180);
    window.setTimeout(() => this.playChime(5, 1.4), 310);
  }

  public setUnderwater(active: boolean): void {
    if (!this.ctx || !this.underwaterFilter) return;
    const now = this.ctx.currentTime;
    this.underwaterFilter.frequency.cancelScheduledValues(now);
    this.underwaterFilter.frequency.setTargetAtTime(active ? 440 : 18000, now, 0.25);
  }

  public playFootstep(surface: 'wood' | 'sand' = 'wood'): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastFootstepAt < 340) return;
    this.lastFootstepAt = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(surface === 'wood' ? 145 : 95, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.08);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playSwimStroke(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastFootstepAt < 520) return;
    this.lastFootstepAt = nowMs;
    this.playCastSplash();
  }

  public playDiveSplash(): void {
    this.playCastSplash();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [320, 480, 620].forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + idx * 0.07 + 0.12);
      g.gain.setValueAtTime(0.04, now + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.14);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.15);
    });
  }

  public playCreatureSound(reaction: 'love' | 'happy' | 'dislike'): void {
    if (reaction === 'love') {
      [5, 7, 8].forEach((n, i) => window.setTimeout(() => this.playChime(n, 1.5), i * 85));
    } else if (reaction === 'happy') {
      [3, 5].forEach((n, i) => window.setTimeout(() => this.playChime(n, 1.2), i * 95));
    } else {
      this.playChime(1, 0.8);
    }
  }

  public setRegion(regionId: string): void {
    const pitchMap: Record<string, number> = {
      bridge: 1.0, // F / Dm warm center
      sakura: 1.05946, // +1 semitone dreamy spring lift
      shrine: 0.94387, // -1 semitone serene ancient temple
      lighthouse: 1.12246, // +2 semitones open sea horizon
      moon: 0.89089, // -2 semitones intimate night lullaby
    };
    this.regionPitch = pitchMap[regionId] ?? 1.0;
    if (!this.ctx || !this.ambienceGain || this.muted) return;
    const regionGainMap: Record<string, number> = {
      bridge: 0.1,
      sakura: 0.085,
      shrine: 0.075,
      lighthouse: 0.145,
      moon: 0.12,
    };
    const nextGain = regionGainMap[regionId] ?? 0.1;
    this.ambienceGain.gain.setTargetAtTime(nextGain, this.ctx.currentTime, 0.8);
  }

  public playWadeSplash(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastFootstepAt < 420) return;
    this.lastFootstepAt = nowMs;
    this.playOarSplash(0.45);
  }

  public playFestivalChime(): void {
    [2, 4, 6, 8, 7].forEach((n, i) => window.setTimeout(() => this.playChime(n, 2.4), i * 115));
  }

  public dispose(): void {
    window.clearTimeout(this.musicTimer);
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.padOscs = [];
    this.masterGain = null;
    this.underwaterFilter = null;
    this.musicBus = null;
    this.reverbSend = null;
    this.ambienceGain = null;
    this.initialized = false;
  }
}
