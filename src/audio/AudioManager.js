/**
 * Procedural Web Audio Horror Engine for Blackwood Manor.
 * 100% offline — synthesizes room tones, weather, ambient scares, surface-aware footsteps,
 * interactions, entity vocals, dynamic heartbeat, jumpscares, and victory chords.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.volume = 0.75;
    this.muted = false;
    this.paused = false;
    this.unlocked = false;

    this.zone = 'outdoor'; // 'outdoor' | 'indoor' | 'crypt'
    this.toneNodes = null;
    this.ambientEventTimer = 4.0;
    this.heartbeatTimer = 0.8;
    this.entityCueTimer = 7.0;
    this.boundVisChange = () => this.onVisibilityChange();

    document.addEventListener('visibilitychange', this.boundVisChange);
  }

  unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended' && !this.paused && !document.hidden) {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.ambientGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.ambientGain.gain.value = 0.55;
    this.sfxGain.gain.value = 0.95;

    this.ambientGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.noiseBuffer = this.createNoiseBuffer(3.0);
    this.unlocked = true;
    this.applyGain();
    this.startRoomBed();
  }

  createNoiseBuffer(seconds) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 3.2;
    }
    return buf;
  }

  applyGain() {
    if (!this.masterGain || !this.ctx) return;
    const target = this.muted || this.paused || document.hidden ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    this.applyGain();
  }

  setMuted(m) {
    this.muted = !!m;
    this.applyGain();
  }

  setPaused(p) {
    this.paused = !!p;
    this.applyGain();
  }

  onVisibilityChange() {
    this.applyGain();
  }

  startRoomBed() {
    if (!this.ctx || this.toneNodes) return;
    const now = this.ctx.currentTime;

    // Low eerie harmonic drone
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 46;
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 69.3;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 115;

    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.08;

    // Wind / noise bed
    const wind = this.ctx.createBufferSource();
    wind.buffer = this.noiseBuffer;
    wind.loop = true;

    const windBp = this.ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.value = 340;
    windBp.Q.value = 1.4;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 150;
    lfo.connect(lfoGain);
    lfoGain.connect(windBp.frequency);

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.22;

    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(droneGain);
    droneGain.connect(this.ambientGain);

    wind.connect(windBp);
    windBp.connect(windGain);
    windGain.connect(this.ambientGain);

    osc1.start(now);
    osc2.start(now);
    wind.start(now);
    lfo.start(now);

    this.toneNodes = { osc1, osc2, lp, droneGain, wind, windBp, windGain, lfo };
  }

  setZone(zone) {
    if (this.zone === zone) return;
    this.zone = zone;
    if (!this.toneNodes || !this.ctx) return;
    const t = this.ctx.currentTime;
    if (zone === 'outdoor') {
      this.toneNodes.windGain.gain.setTargetAtTime(0.24, t, 0.8);
      this.toneNodes.windBp.frequency.setTargetAtTime(360, t, 0.8);
      this.toneNodes.droneGain.gain.setTargetAtTime(0.05, t, 0.8);
      this.toneNodes.osc1.frequency.setTargetAtTime(48, t, 1.0);
    } else if (zone === 'crypt') {
      this.toneNodes.windGain.gain.setTargetAtTime(0.07, t, 0.8);
      this.toneNodes.droneGain.gain.setTargetAtTime(0.14, t, 0.8);
      this.toneNodes.osc1.frequency.setTargetAtTime(34, t, 1.0);
      this.toneNodes.lp.frequency.setTargetAtTime(95, t, 0.8);
    } else {
      this.toneNodes.windGain.gain.setTargetAtTime(0.09, t, 0.8);
      this.toneNodes.windBp.frequency.setTargetAtTime(190, t, 0.8);
      this.toneNodes.droneGain.gain.setTargetAtTime(0.10, t, 0.8);
      this.toneNodes.osc1.frequency.setTargetAtTime(42, t, 1.0);
    }
  }

  update(dt, { nearestDist = 999, isChasing = false, nearestType = 'matron' } = {}) {
    if (!this.unlocked || !this.ctx || this.paused || this.muted || document.hidden) return;

    // 1. Dynamic heartbeat scaling by proximity
    if (nearestDist < 22 || isChasing) {
      const threat = isChasing ? Math.min(1, Math.max(0.55, 1 - nearestDist / 20)) : Math.max(0, 1 - nearestDist / 22);
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.playHeartbeat(0.15 + threat * 0.55);
        this.heartbeatTimer = 1.05 - threat * 0.65;
      }
    }

    // 2. Occasional eerie ambient sounds
    this.ambientEventTimer -= dt;
    if (this.ambientEventTimer <= 0) {
      const r = Math.random();
      if (this.zone === 'outdoor') {
        if (r < 0.35) this.playOwlHoot();
        else if (r < 0.65) this.playCrowCaw();
        else this.playWindGust();
      } else if (this.zone === 'crypt') {
        if (r < 0.5) this.playStoneGrind();
        else this.playGhostlyWhisper();
      } else {
        if (r < 0.36) this.playWoodCreak();
        else if (r < 0.62) this.playOverheadFootstep();
        else if (r < 0.84) this.playDistantSlam();
        else this.playGhostlyWhisper();
      }
      this.ambientEventTimer = 7 + Math.random() * 11;
    }

    // 3. Entity proximity vocals
    if (nearestDist < 16) {
      this.entityCueTimer -= dt;
      if (this.entityCueTimer <= 0) {
        this.playEntityVoice(nearestType, Math.max(0.2, 1 - nearestDist / 16));
        this.entityCueTimer = 4.5 + Math.random() * 5.5;
      }
    }
  }

  playFootstep(mode = 'walk', surface = 'wood') {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const vol = mode === 'sprint' ? 0.34 : mode === 'crouch' ? 0.08 : 0.19;

    // Noise scrape
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = surface === 'stone' ? 1100 + Math.random() * 350 : surface === 'dirt' ? 480 + Math.random() * 160 : 280 + Math.random() * 100;
    filt.Q.value = surface === 'stone' ? 2.2 : 1.1;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + (surface === 'dirt' ? 0.14 : 0.09));

    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    src.start(t, Math.random() * 1.5, 0.2);

    // Low heel thump
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const base = surface === 'stone' ? 115 : surface === 'dirt' ? 68 : 88;
    osc.frequency.setValueAtTime(base + Math.random() * 14, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.08);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(vol * 0.55, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  playHeartbeat(intensity = 0.5) {
    if (!this.ctx || !this.unlocked) return;
    const beat = (delay, freq, gain) => {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.14);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.2);
    };
    beat(0, 62, intensity * 0.65);
    beat(0.19, 52, intensity * 0.45);
  }

  playFlashlightClick(on) {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(on ? 1400 : 980, t);
    osc.frequency.exponentialRampToValueAtTime(on ? 620 : 420, t + 0.035);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  playDoorCreak(open = true) {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(open ? 140 : 210, t);
    osc.frequency.linearRampToValueAtTime(open ? 235 : 112, t + 0.38);
    osc.frequency.linearRampToValueAtTime(open ? 190 : 88, t + 0.62);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 540;
    bp.Q.value = 7;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.66);

    osc.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.7);
  }

  playGateCreak() {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.linearRampToValueAtTime(148, t + 0.9);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 420;
    bp.Q.value = 11;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.24, t + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 1.05);
  }

  playKeyPickup() {
    if (!this.ctx || !this.unlocked) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = this.ctx.currentTime + i * 0.08;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.75);
    });
  }

  playItemPickup() {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  playThunder(intensity = 0.85) {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(180, t);
    lp.frequency.exponentialRampToValueAtTime(55, t + 2.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.55 * intensity, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + 3.2);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    src.start(t, 0, 3.3);
  }

  playStartSting() {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    for (const f of [55, 82.4, 116.5]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, t);
      lp.frequency.exponentialRampToValueAtTime(90, t + 2.2);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.14, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + 2.4);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 2.5);
    }
  }

  playOwlHoot() {
    if (!this.ctx || !this.unlocked) return;
    const hoot = (delay, dur, f1, f2) => {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f1, t);
      osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.ambientGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    };
    hoot(0, 0.34, 430, 390);
    hoot(0.42, 0.56, 400, 345);
  }

  playCrowCaw() {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.linearRampToValueAtTime(480, t + 0.28);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    bp.Q.value = 2.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.08, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.ambientGain);
    osc.start(t);
    osc.stop(t + 0.36);
  }

  playWindGust() {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(220, t);
    bp.frequency.exponentialRampToValueAtTime(580, t + 1.1);
    bp.frequency.exponentialRampToValueAtTime(190, t + 2.5);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.8);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ambientGain);
    src.start(t, 0, 2.7);
  }

  playWoodCreak() {
    this.playDoorCreak(Math.random() > 0.5);
  }

  playOverheadFootstep() {
    if (!this.ctx || !this.unlocked) return;
    for (let i = 0; i < 3; i++) {
      const t = this.ctx.currentTime + i * 0.55;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, t);
      osc.frequency.exponentialRampToValueAtTime(36, t + 0.14);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.ambientGain);
      osc.start(t);
      osc.stop(t + 0.2);
    }
  }

  playDistantSlam() {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(g);
    g.connect(this.ambientGain);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  playStoneGrind() {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 180;
    bp.Q.value = 3;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.19, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ambientGain);
    src.start(t, 0, 1.2);
  }

  playGhostlyWhisper() {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, t);
    bp.frequency.linearRampToValueAtTime(860, t + 0.9);
    bp.Q.value = 4.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ambientGain);
    src.start(t, 0.2, 1.2);
  }

  playEntityVoice(type, intensity = 0.6) {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (type === 'stag') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(125, t);
      osc.frequency.linearRampToValueAtTime(72, t + 0.9);
    } else if (type === 'mimic') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.linearRampToValueAtTime(760, t + 0.14);
      osc.frequency.linearRampToValueAtTime(340, t + 0.34);
    } else if (type === 'snatcher') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(210, t + 0.45);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(360, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.85);
    }
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 920;
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.18 * intensity, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 1.0);
  }

  playHitDamage() {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.45);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.55);
  }

  playJumpscare() {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    for (const f of [110, 155.6, 311.1, 698.5, 1180]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.linearRampToValueAtTime(f * 0.72, t + 0.85);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.24, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.1);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.65, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    src.connect(g);
    g.connect(this.sfxGain);
    src.start(t, 0, 0.75);
  }

  playVictoryChord() {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    for (const f of [261.63, 329.63, 392.0, 523.25]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, t + 3.0);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 3.1);
    }
  }

  dispose() {
    document.removeEventListener('visibilitychange', this.boundVisChange);
    if (this.ctx) {
      this.ctx.close().catch(() => {});
    }
  }
}
