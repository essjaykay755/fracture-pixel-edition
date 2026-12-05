// Procedural Web Audio Engine for FRACTURE — Between Two Worlds.
// Synthesizes dual-reality adaptive music (Verdant D Lydian <-> Hollow D Dorian/Phrygian),
// ambient soundscapes (wind, water, birds vs sub-drone, metallic cavern resonance, thunder),
// Fracture Wave synchronized transitions, and material-aware SFX purely via Web Audio API.

import { clamp } from '../math.js';

// Shared root D across both worlds so shifting realities stays musically cohesive!
const VERDANT_SCALE = [293.66, 329.63, 369.99, 415.30, 440.00, 493.88, 554.37, 587.33]; // D Lydian
const HOLLOW_SCALE  = [293.66, 311.13, 349.23, 392.00, 440.00, 466.16, 523.25, 587.33]; // D Phrygian/Dorian hybrid

export class ProceduralAudioEngine {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.verdantBus = null;
    this.hollowBus = null;
    this.noiseBuffer = null;

    this.settings = {
      master: 0.72,
      music: 0.58,
      sfx: 0.80,
      muted: false,
    };

    this.currentReality = 0;
    this.targetMix = 0; // 0 = Verdant, 1 = Hollow
    this.bossIntensity = 0;
    this.musicStep = 0;
    this.musicTimer = 0;
    this.ambientTimer = 0;
    this.stepDur = 60 / 84 / 2; // 84 BPM eighth notes (~0.357s)
  }

  unlock() {
    if (this.ready) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;

      this.masterGain = ctx.createGain();
      this.musicGain = ctx.createGain();
      this.sfxGain = ctx.createGain();
      this.verdantBus = ctx.createGain();
      this.hollowBus = ctx.createGain();

      this.verdantBus.connect(this.musicGain);
      this.hollowBus.connect(this.musicGain);
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(comp);
      comp.connect(ctx.destination);

      // Build reusable 2-second white/pink noise buffer
      const sr = ctx.sampleRate;
      const buf = ctx.createBuffer(1, sr * 2, sr);
      const d = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        d[i] = clamp((b0 + b1 + b2 + w * 0.12) * 1.4, -1, 1);
      }
      this.noiseBuffer = buf;

      // Start gentle continuous ambient wind/drone beds (routed into Verdant & Hollow buses)
      this._startAmbientBeds();
      this.applyVolumes();
      this.setReality(this.currentReality, 0.05);
      this.ready = true;
    } catch (_) {
      this.ready = false;
    }
  }

  _startAmbientBeds() {
    const ctx = this.ctx;
    // 1. Verdant warm breeze bed
    const vWind = ctx.createBufferSource();
    vWind.buffer = this.noiseBuffer;
    vWind.loop = true;
    const vFilter = ctx.createBiquadFilter();
    vFilter.type = 'bandpass';
    vFilter.frequency.value = 620;
    vFilter.Q.value = 1.4;
    const vGain = ctx.createGain();
    vGain.gain.value = 0.07;
    vWind.connect(vFilter);
    vFilter.connect(vGain);
    vGain.connect(this.verdantBus);
    vWind.start();

    // 2. Hollow cold cavern resonance & deep sub-drone
    const hWind = ctx.createBufferSource();
    hWind.buffer = this.noiseBuffer;
    hWind.loop = true;
    const hFilter = ctx.createBiquadFilter();
    hFilter.type = 'bandpass';
    hFilter.frequency.value = 260;
    hFilter.Q.value = 3.2;
    const hGain = ctx.createGain();
    hGain.gain.value = 0.09;
    hWind.connect(hFilter);
    hFilter.connect(hGain);
    hGain.connect(this.hollowBus);
    hWind.start();

    const drone = ctx.createOscillator();
    drone.type = 'triangle';
    drone.frequency.value = 73.42; // D2 sub-drone
    const droneFilt = ctx.createBiquadFilter();
    droneFilt.type = 'lowpass';
    droneFilt.frequency.value = 180;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.11;
    drone.connect(droneFilt);
    droneFilt.connect(droneGain);
    droneGain.connect(this.hollowBus);
    drone.start();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const m = this.settings.muted ? 0 : this.settings.master;
    this.masterGain.gain.setTargetAtTime(m, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.settings.music, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfx, now, 0.04);
  }

  setReality(reality, transitionSec = 0.42) {
    this.currentReality = reality;
    this.targetMix = reality === 1 ? 1 : 0;
    if (!this.ready || !this.ctx) return;
    const now = this.ctx.currentTime;
    const tc = Math.max(0.04, transitionSec * 0.35);
    this.verdantBus.gain.setTargetAtTime(reality === 0 ? 1.0 : 0.04, now, tc);
    this.hollowBus.gain.setTargetAtTime(reality === 1 ? 1.0 : 0.04, now, tc);
  }

  // Called once per frame to advance generative musical motifs & ambient events
  update(dt, bossActive = false, inWater = false) {
    if (!this.ready || !this.ctx || this.ctx.state !== 'running') return;
    this.bossIntensity = bossActive ? 1 : 0;
    const pace = bossActive ? this.stepDur * 0.72 : this.stepDur;

    this.musicTimer += dt;
    if (this.musicTimer >= pace) {
      this.musicTimer -= pace;
      this._playMusicStep(this.musicStep++, bossActive);
    }

    this.ambientTimer += dt;
    if (this.ambientTimer >= 2.8) {
      this.ambientTimer = 0;
      if (this.currentReality === 0 && Math.random() < 0.48) {
        this._playBirdChirp();
      } else if (this.currentReality === 1 && Math.random() < 0.35) {
        this._playMetallicEcho();
      }
      if (inWater) this._playWaterRipple();
    }
  }

  _playMusicStep(step, bossActive) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // 16-step hypnotic cycling arpeggio & bass pulse shared in tempo between both realities
    const pattern = [0, -1, 4, 2, 5, -1, 3, 4, 0, 2, 6, -1, 4, 3, 1, -1];
    const bossPat = [0, 0, 4, 3, 5, 0, 6, 4, 0, 1, 4, 5, 7, 4, 3, 1];
    const idx = (bossActive ? bossPat : pattern)[step % 16];

    // Verdant voice: warm harp/marimba sine+triangle pluck
    if (idx >= 0) {
      const freqV = VERDANT_SCALE[idx % VERDANT_SCALE.length] * (step % 32 >= 16 ? 1.0 : 0.5);
      const oscV = ctx.createOscillator();
      oscV.type = 'triangle';
      oscV.frequency.setValueAtTime(freqV, now);
      const gV = ctx.createGain();
      gV.gain.setValueAtTime(0.001, now);
      gV.gain.linearRampToValueAtTime(bossActive ? 0.13 : 0.085, now + 0.02);
      gV.gain.exponentialRampToValueAtTime(0.0008, now + (bossActive ? 0.42 : 0.95));
      oscV.connect(gV);
      gV.connect(this.verdantBus);
      oscV.start(now);
      oscV.stop(now + 1.0);

      // Hollow voice: haunting crystalline glass bell / detuned FM chime
      const freqH = HOLLOW_SCALE[idx % HOLLOW_SCALE.length] * (step % 32 >= 16 ? 1.0 : 0.5);
      const oscH = ctx.createOscillator();
      const modH = ctx.createOscillator();
      const modGain = ctx.createGain();
      oscH.type = 'sine';
      modH.type = 'sine';
      oscH.frequency.setValueAtTime(freqH, now);
      modH.frequency.setValueAtTime(freqH * 2.756, now); // metallic inharmonic ratio!
      modGain.gain.setValueAtTime(freqH * 0.45, now);
      modGain.gain.exponentialRampToValueAtTime(1.0, now + 0.35);
      modH.connect(modGain);
      modGain.connect(oscH.frequency);
      const gH = ctx.createGain();
      gH.gain.setValueAtTime(0.001, now);
      gH.gain.linearRampToValueAtTime(bossActive ? 0.12 : 0.075, now + 0.015);
      gH.gain.exponentialRampToValueAtTime(0.0008, now + (bossActive ? 0.45 : 1.15));
      oscH.connect(gH);
      gH.connect(this.hollowBus);
      oscH.start(now);
      modH.start(now);
      oscH.stop(now + 1.2);
      modH.stop(now + 1.2);
    }

    // Bass / Boss Pulse on beats 0, 4, 8, 12
    if (step % 4 === 0 || (bossActive && step % 2 === 0)) {
      const bassFreq = (step % 16 < 8) ? 73.42 : (step % 16 < 12 ? 87.31 : 82.41);
      const osc = ctx.createOscillator();
      osc.type = bossActive ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(bassFreq, now);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(bossActive ? 340 : 180, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(bossActive ? 0.14 : 0.09, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  }

  _playBirdChirp() {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const base = 1800 + Math.random() * 900;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.32, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(0.025, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
    osc.connect(g);
    g.connect(this.verdantBus);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  _playMetallicEcho() {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const base = 220 + Math.random() * 140;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.94, now + 1.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(0.03, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 1.2);
    osc.connect(g);
    g.connect(this.hollowBus);
    osc.start(now);
    osc.stop(now + 1.25);
  }

  _playWaterRipple() {
    this._noiseBurst(0.09, 1400, 4.0, 0.05);
  }

  _noiseBurst(dur, freq, q, vol, type = 'bandpass') {
    if (!this.ready || !this.ctx || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.setValueAtTime(freq, now);
    filt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    src.start(now, Math.random() * 1.2, dur + 0.02);
  }

  _tone(freq0, freq1, dur, vol, wave = 'triangle', delay = 0) {
    if (!this.ready || !this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq0, t0);
    if (freq1 !== freq0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq1), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // --- RESPONSIVE PROCEDURAL SFX LIBRARY ---

  playFractureWave(toReality) {
    if (!this.ready || !this.ctx) return;
    this.setReality(toReality, 0.42);
    // Synchronized dimensional tear sweep + crystalline harmonic swell!
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 2.6;
    filt.frequency.setValueAtTime(toReality === 1 ? 1800 : 280, now);
    filt.frequency.exponentialRampToValueAtTime(toReality === 1 ? 220 : 1950, now + 0.36);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    src.start(now, 0, 0.45);

    if (toReality === 1) {
      this._tone(587.33, 293.66, 0.34, 0.22, 'sawtooth');
      this._tone(880, 466.16, 0.28, 0.14, 'sine', 0.04);
    } else {
      this._tone(293.66, 587.33, 0.32, 0.20, 'triangle');
      this._tone(440, 739.99, 0.30, 0.14, 'sine', 0.05);
    }
  }

  playShiftRejected() {
    this._tone(155, 92, 0.16, 0.22, 'sawtooth');
    this._noiseBurst(0.08, 420, 3.0, 0.14);
  }

  playFootstep(surface = 'stone') {
    if (surface === 'water') {
      this._noiseBurst(0.09, 1300, 1.8, 0.12);
    } else if (surface === 'wood') {
      this._tone(160 + Math.random() * 25, 95, 0.05, 0.08, 'triangle');
    } else if (surface === 'moss') {
      this._noiseBurst(0.045, 780, 1.2, 0.06);
    } else if (surface === 'crystal') {
      this._tone(1100 + Math.random() * 250, 950, 0.06, 0.05, 'sine');
    } else {
      this._noiseBurst(0.04, 1050 + Math.random() * 250, 2.2, 0.07);
    }
  }

  playJump(isWallJump = false) {
    this._tone(isWallJump ? 260 : 210, isWallJump ? 520 : 420, 0.12, 0.14, 'triangle');
    this._noiseBurst(0.05, 900, 1.5, 0.06);
  }

  playLand(heavy = false) {
    this._tone(heavy ? 115 : 140, 52, heavy ? 0.12 : 0.07, heavy ? 0.18 : 0.10, 'sine');
    this._noiseBurst(0.06, 480, 1.2, heavy ? 0.12 : 0.06);
  }

  playDash() {
    this._noiseBurst(0.18, 1600, 1.8, 0.20);
    this._tone(640, 240, 0.16, 0.16, 'sawtooth');
  }

  playSlash(comboIdx = 0) {
    const pitch = [520, 620, 440][comboIdx % 3];
    this._noiseBurst(0.10, 2100 + comboIdx * 300, 1.5, 0.16);
    this._tone(pitch, pitch * 0.45, 0.10, 0.14, 'sawtooth');
  }

  playHit(heavy = false) {
    this._tone(heavy ? 180 : 240, 68, heavy ? 0.14 : 0.09, heavy ? 0.28 : 0.20, 'square');
    this._noiseBurst(0.08, 1500, 1.2, 0.22);
  }

  playHurt() {
    this._tone(210, 82, 0.22, 0.26, 'sawtooth');
    this._tone(160, 65, 0.24, 0.20, 'square', 0.03);
  }

  playEchoSight() {
    this._tone(440, 880, 0.28, 0.15, 'sine');
    this._tone(659.25, 1174.66, 0.34, 0.11, 'triangle', 0.06);
  }

  playAnchor() {
    this._tone(587.33, 587.33, 0.22, 0.16, 'triangle');
    this._tone(880, 1174.66, 0.26, 0.14, 'sine', 0.07);
  }

  playConvergence() {
    this._tone(293.66, 587.33, 0.50, 0.22, 'triangle');
    this._tone(440, 880, 0.50, 0.18, 'sine', 0.05);
    this._tone(659.25, 1318.5, 0.55, 0.15, 'sine', 0.10);
  }

  playMechanism() {
    this._tone(220, 330, 0.16, 0.18, 'triangle');
    this._tone(440, 660, 0.22, 0.14, 'sine', 0.08);
  }

  playAbilityUnlock() {
    const notes = [293.66, 369.99, 440, 587.33, 739.99, 880];
    notes.forEach((f, i) => this._tone(f, f * 1.01, 0.38, 0.16, 'triangle', i * 0.085));
  }

  playCheckpoint() {
    this._tone(369.99, 440, 0.35, 0.15, 'sine');
    this._tone(587.33, 739.99, 0.45, 0.14, 'triangle', 0.10);
  }

  playEnemyTelegraph() {
    this._tone(380, 720, 0.14, 0.11, 'sine');
  }

  playThunder() {
    this._noiseBurst(0.65, 180, 0.9, 0.22, 'lowpass');
  }
}
