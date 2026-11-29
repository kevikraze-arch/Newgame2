// Procedural Web Audio Dopamine Synthesizer + Dynamic Fever BGM
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bgmEnabled = true;
    this.feverActive = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    this.bgmArp = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0];
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.bgmEnabled && !this.bgmTimer) {
      this.startBgm();
    }
  }

  startBgm() {
    if (this.bgmTimer) clearInterval(this.bgmTimer);
    this.bgmTimer = setInterval(() => {
      if (!this.enabled || !this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const mul = this.feverActive ? 1.5 : 1.0;
      const n = this.bgmArp[this.bgmStep % this.bgmArp.length] * mul;
      this.playTone({ freq: n, type: 'sine', duration: 0.3, gain: this.feverActive ? 0.036 : 0.025 });
      this.playTone({ freq: n * 2, type: 'triangle', duration: 0.14, gain: 0.012, delay: 0.02 });
      if (this.bgmStep % 8 === 0) this.playTone({ freq: 130.81, type: 'triangle', duration: 1.2, gain: 0.032 });
      if (this.bgmStep % 8 === 4) this.playTone({ freq: 146.83, type: 'triangle', duration: 1.2, gain: 0.028 });
      this.bgmStep++;
    }, 280);
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.unlock();
    return this.enabled;
  }

  playTone({ freq = 440, type = 'sine', duration = 0.22, gain = 0.14, slideTo = null, delay = 0 }) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playLaunch(heavy = false) {
    if (heavy) {
      this.playTone({ freq: 150, slideTo: 580, type: 'sawtooth', duration: 0.22, gain: 0.13 });
    } else {
      this.playTone({ freq: 245, slideTo: 650, type: 'triangle', duration: 0.16, gain: 0.12 });
    }
  }

  playSwap() {
    this.playTone({ freq: 587.33, slideTo: 783.99, type: 'sine', duration: 0.09, gain: 0.09 });
  }

  playBounce() {
    this.playTone({ freq: 1180, slideTo: 880, type: 'sine', duration: 0.11, gain: 0.1 });
  }

  playPaddleBank() {
    this.playTone({ freq: 440, slideTo: 1320, type: 'triangle', duration: 0.18, gain: 0.15 });
    this.playTone({ freq: 880, slideTo: 1760, type: 'sine', duration: 0.15, gain: 0.09, delay: 0.02 });
  }

  playSmashThrough() {
    this.playTone({ freq: 220, slideTo: 65, type: 'sawtooth', duration: 0.16, gain: 0.16 });
    this.playTone({ freq: 1046.5, slideTo: 1567.98, type: 'triangle', duration: 0.14, gain: 0.11 });
  }

  playLifeLost() {
    this.playTone({ freq: 310, slideTo: 95, type: 'sawtooth', duration: 0.38, gain: 0.16 });
    this.playTone({ freq: 220, slideTo: 72, type: 'triangle', duration: 0.42, gain: 0.14, delay: 0.08 });
  }

  playJackpot() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    notes.forEach((f, i) => {
      this.playTone({ freq: f, type: 'sine', duration: 0.36, gain: 0.15, delay: i * 0.055 });
      this.playTone({ freq: f * 1.5, type: 'triangle', duration: 0.22, gain: 0.07, delay: i * 0.055 + 0.02 });
    });
    this.playTone({ freq: 110, slideTo: 42, type: 'sawtooth', duration: 0.45, gain: 0.16 });
  }

  playBooster() {
    [440, 660, 880, 1320].forEach((f, i) => {
      this.playTone({ freq: f, type: 'triangle', duration: 0.18, gain: 0.09, delay: i * 0.04 });
    });
  }

  playCombo(chainIndex = 0) {
    const idx = Math.min(this.scale.length - 1, Math.max(0, chainIndex));
    const root = this.scale[idx];
    this.playTone({ freq: root, type: 'sine', duration: 0.34, gain: 0.16 });
    this.playTone({ freq: root * 1.5, type: 'triangle', duration: 0.26, gain: 0.08, delay: 0.03 });
    this.playTone({ freq: root * 2.0, type: 'sine', duration: 0.18, gain: 0.05, delay: 0.05 });
    this.playTone({ freq: 110, slideTo: 44, type: 'sine', duration: 0.25, gain: 0.18 });
  }

  playExplosion() {
    this.playTone({ freq: 135, slideTo: 36, type: 'sawtooth', duration: 0.34, gain: 0.15 });
    this.playTone({ freq: 880, slideTo: 1760, type: 'triangle', duration: 0.22, gain: 0.09, delay: 0.02 });
  }

  playVictory() {
    this.playTone({ freq: 98, slideTo: 48, type: 'sawtooth', duration: 0.6, gain: 0.15 });
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, i) => {
      this.playTone({ freq: f, type: 'sine', duration: 0.5, gain: 0.15, delay: i * 0.08 });
      this.playTone({ freq: f * 0.5, type: 'triangle', duration: 0.45, gain: 0.07, delay: i * 0.08 });
    });
  }
}

export const sfx = new SoundEngine();
