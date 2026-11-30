// Multi-Channel Mobile Arcade Music Sequencer + Dopamine SFX Engine (0 KB Download, 60fps Phone-Friendly)
// Also supports optional drop-in Suno MP3 loops in ./music/<realm>.mp3!

const NOTE = {
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51
};

export const REALM_TRACKS = [
  {
    id: 'olympus',
    name: '🏛️ Olympus Lyre',
    bpm: 122,
    leadWave: 'triangle',
    arpWave: 'sine',
    // Heroic Lydian catchy hook (F#4 gives that magical Greek-Gods-in-the-clouds lift!)
    lead: [
      NOTE.C5, 0, NOTE.E5, NOTE.G5, NOTE.Fs5, 0, NOTE.E5, NOTE.D5,
      NOTE.E5, 0, NOTE.G5, NOTE.A5, NOTE.G5, 0, NOTE.E5, NOTE.D5,
      NOTE.C5, 0, NOTE.E5, NOTE.G5, NOTE.B5, 0, NOTE.A5, NOTE.G5,
      NOTE.Fs5, NOTE.G5, NOTE.A5, 0, NOTE.G5, 0, NOTE.E5, 0
    ],
    arp: [NOTE.C4, NOTE.G4, NOTE.E5, NOTE.G4, NOTE.D4, NOTE.A4, NOTE.Fs5, NOTE.A4],
    bass: [
      NOTE.C3, 0, 0, NOTE.C3, NOTE.G3, 0, NOTE.E3, 0,
      NOTE.D3, 0, 0, NOTE.D3, NOTE.A3, 0, NOTE.D3, 0,
      NOTE.A3, 0, 0, NOTE.A3, NOTE.E3, 0, NOTE.G3, 0,
      NOTE.D3, 0, NOTE.E3, 0, NOTE.G3, 0, NOTE.G3, 0
    ],
    drums: 'K.h.S.h.K.K.S.hh'
  },
  {
    id: 'undersea',
    name: '🌊 Atlantis Marimba',
    bpm: 116,
    leadWave: 'sine',
    arpWave: 'triangle',
    // Addictive tropical calypso steel-drum / marimba groove!
    lead: [
      NOTE.G5, 0, NOTE.E5, NOTE.C5, 0, NOTE.D5, NOTE.E5, 0,
      NOTE.G5, 0, NOTE.A5, NOTE.G5, 0, NOTE.E5, NOTE.D5, 0,
      NOTE.F5, 0, NOTE.D5, NOTE.B4, 0, NOTE.C5, NOTE.D5, 0,
      NOTE.E5, NOTE.G5, 0, NOTE.C6, 0, NOTE.A5, NOTE.G5, 0
    ],
    arp: [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5, NOTE.F4, NOTE.A4, NOTE.C5, NOTE.F5],
    bass: [
      NOTE.C3, 0, 0, NOTE.G3, 0, 0, NOTE.E3, 0,
      NOTE.F3, 0, 0, NOTE.C3, 0, 0, NOTE.F3, 0,
      NOTE.G3, 0, 0, NOTE.D3, 0, 0, NOTE.G3, 0,
      NOTE.C3, 0, NOTE.E3, 0, NOTE.G3, 0, NOTE.C3, 0
    ],
    drums: 'K..hS..hK..KS.h.'
  },
  {
    id: 'space',
    name: '🌌 Nebula Synth',
    bpm: 128,
    leadWave: 'sawtooth',
    arpWave: 'triangle',
    // Catchy cosmic arcade synthwave hook!
    lead: [
      NOTE.A4, 0, NOTE.E5, 0, NOTE.D5, NOTE.E5, NOTE.G5, 0,
      NOTE.E5, 0, NOTE.C5, 0, NOTE.D5, 0, NOTE.B4, 0,
      NOTE.A4, 0, NOTE.E5, 0, NOTE.G5, NOTE.A5, NOTE.C6, 0,
      NOTE.B5, 0, NOTE.G5, 0, NOTE.E5, 0, 0, 0
    ],
    arp: [NOTE.A4, NOTE.C5, NOTE.E5, NOTE.A5, NOTE.G4, NOTE.B4, NOTE.D5, NOTE.G5],
    bass: [
      NOTE.A3, NOTE.A3, NOTE.A3, NOTE.A3, NOTE.F3, NOTE.F3, NOTE.F3, NOTE.F3,
      NOTE.C3, NOTE.C3, NOTE.C3, NOTE.C3, NOTE.G3, NOTE.G3, NOTE.E3, NOTE.G3,
      NOTE.A3, NOTE.A3, NOTE.A3, NOTE.A3, NOTE.F3, NOTE.F3, NOTE.F3, NOTE.F3,
      NOTE.D3, NOTE.D3, NOTE.E3, NOTE.E3, NOTE.A3, 0, NOTE.E3, 0
    ],
    drums: 'K.h.S.h.K.h.S.hh'
  },
  {
    id: 'underworld',
    name: '🔥 Hades Groove',
    bpm: 130,
    leadWave: 'triangle',
    arpWave: 'sawtooth',
    // Playful mischievous Harmonic-Minor boss bounce (A - B - C - D - E - F - G#)!
    lead: [
      NOTE.A4, NOTE.C5, NOTE.E5, 0, NOTE.F5, NOTE.E5, NOTE.Eb5, NOTE.E5,
      0, NOTE.C5, NOTE.A4, 0, NOTE.Ab4, NOTE.A4, NOTE.B4, 0,
      NOTE.C5, NOTE.E5, NOTE.A5, 0, NOTE.Ab5, NOTE.A5, NOTE.C6, 0,
      NOTE.B5, NOTE.A5, NOTE.Ab5, NOTE.E5, NOTE.A5, 0, 0, 0
    ],
    arp: [NOTE.A4, NOTE.E4, NOTE.C5, NOTE.E4, NOTE.F4, NOTE.C4, NOTE.Ab4, NOTE.E4],
    bass: [
      NOTE.A3, 0, NOTE.E3, 0, NOTE.A3, 0, NOTE.E3, 0,
      NOTE.F3, 0, NOTE.C3, 0, NOTE.E3, 0, NOTE.Ab3, 0,
      NOTE.A3, 0, NOTE.E3, 0, NOTE.D3, 0, NOTE.F3, 0,
      NOTE.E3, 0, NOTE.E3, 0, NOTE.A3, 0, NOTE.E3, 0
    ],
    drums: 'K.hhS.h.K.K.S.hh'
  },
  {
    id: 'sky',
    name: '🌸 Sky Bounce',
    bpm: 120,
    leadWave: 'triangle',
    arpWave: 'sine',
    // Joyous Candy-Arcade pentatonic earworm!
    lead: [
      NOTE.E5, NOTE.G5, NOTE.A5, 0, NOTE.G5, NOTE.E5, NOTE.D5, 0,
      NOTE.C5, NOTE.D5, NOTE.E5, NOTE.G5, NOTE.A5, 0, 0, 0,
      NOTE.C6, 0, NOTE.A5, NOTE.G5, NOTE.E5, NOTE.G5, NOTE.D5, 0,
      NOTE.C5, NOTE.E5, NOTE.D5, 0, NOTE.C5, 0, 0, 0
    ],
    arp: [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.E5, NOTE.A4, NOTE.C5, NOTE.E5, NOTE.C5],
    bass: [
      NOTE.C3, 0, NOTE.G3, 0, NOTE.A3, 0, NOTE.E3, 0,
      NOTE.F3, 0, NOTE.C3, 0, NOTE.G3, 0, NOTE.D3, 0,
      NOTE.C3, 0, NOTE.G3, 0, NOTE.A3, 0, NOTE.G3, 0,
      NOTE.F3, 0, NOTE.G3, 0, NOTE.C3, 0, NOTE.G3, 0
    ],
    drums: 'K.h.S.h.K.h.S.h.'
  }
];

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bgmEnabled = true;
    this.feverActive = false;
    this.trackIdx = 0;
    this.step = 0;
    this.nextNoteTime = 0;
    this.lookaheadTimer = null;
    this.noiseBuffer = null;
    this.externalAudio = null;
    this.scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.visibilityState === 'hidden') {
          this.ctx.suspend().catch(() => {});
          this.externalAudio?.pause();
        } else if (this.enabled) {
          this.ctx.resume().catch(() => {});
          if (this.externalAudio && this.bgmEnabled) this.externalAudio.play().catch(() => {});
        }
      });
    }
  }

  getCurrentTrack() {
    return REALM_TRACKS[this.trackIdx % REALM_TRACKS.length];
  }

  setRealm(realmId) {
    const idx = REALM_TRACKS.findIndex((t) => t.id === realmId);
    if (idx >= 0 && idx !== this.trackIdx) {
      this.trackIdx = idx;
      this.step = 0;
    }
  }

  cycleTrack() {
    this.trackIdx = (this.trackIdx + 1) % REALM_TRACKS.length;
    this.step = 0;
    this.unlock();
    return this.getCurrentTrack();
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.buildNoiseBuffer();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.bgmEnabled && !this.lookaheadTimer && this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.05;
      this.startSequencer();
    }
  }

  buildNoiseBuffer() {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.08);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    }
    this.noiseBuffer = buf;
  }

  startSequencer() {
    if (this.lookaheadTimer) clearInterval(this.lookaheadTimer);
    this.lookaheadTimer = setInterval(() => {
      if (!this.enabled || !this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      if (this.externalAudio && !this.externalAudio.paused) return;

      while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
        this.scheduleStep(this.step, this.nextNoteTime);
        const track = this.getCurrentTrack();
        const tempoMul = this.feverActive ? 1.12 : 1.0;
        const sixteenth = 60 / (track.bpm * tempoMul) / 4;
        this.nextNoteTime += sixteenth;
        this.step = (this.step + 1) % 32;
      }
    }, 45);
  }

  scheduleStep(step, t) {
    const track = this.getCurrentTrack();

    // 1. Catchy Lead Melody
    const leadFreq = track.lead[step % track.lead.length];
    if (leadFreq > 0) {
      const isSaw = track.leadWave === 'sawtooth';
      this.scheduleNote({
        time: t,
        freq: leadFreq,
        type: track.leadWave,
        duration: 0.19,
        gain: isSaw ? 0.024 : 0.046,
        lowpass: isSaw ? 1850 : 0
      });
      // Sparkling upper octave chime during Fever Streak!
      if (this.feverActive) {
        this.scheduleNote({
          time: t + 0.01,
          freq: leadFreq * 2,
          type: 'sine',
          duration: 0.13,
          gain: 0.022
        });
      }
    }

    // 2. Shimmering Background Arpeggio (every 2nd 16th-note for clean mobile clarity)
    if (step % 2 === 0) {
      const arpFreq = track.arp[(step >> 1) % track.arp.length];
      if (arpFreq > 0) {
        this.scheduleNote({
          time: t,
          freq: arpFreq,
          type: track.arpWave === 'sawtooth' ? 'triangle' : track.arpWave,
          duration: 0.14,
          gain: 0.02
        });
      }
    }

    // 3. Warm Bouncy Bassline
    const bassFreq = track.bass[step % track.bass.length];
    if (bassFreq > 0) {
      this.scheduleNote({
        time: t,
        freq: bassFreq,
        type: 'triangle',
        duration: 0.22,
        gain: 0.048
      });
    }

    // 4. Crisp Light Arcade Percussion (Kick 'K', Snare 'S', Shaker 'h')
    const drm = track.drums[step % track.drums.length];
    if (drm === 'K') {
      this.scheduleNote({
        time: t,
        freq: 118,
        slideTo: 38,
        type: 'sine',
        duration: 0.11,
        gain: 0.065
      });
    } else if (drm === 'S') {
      this.scheduleNoise(t, 0.024, 1400);
      this.scheduleNote({ time: t, freq: 195, slideTo: 110, type: 'triangle', duration: 0.07, gain: 0.028 });
    } else if (drm === 'h') {
      this.scheduleNoise(t, 0.011, 5200);
    }
  }

  scheduleNote({ time, freq, type = 'sine', duration = 0.18, gain = 0.04, slideTo = null, lowpass = 0 }) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), time + duration);
    }

    amp.gain.setValueAtTime(0.0001, time);
    amp.gain.linearRampToValueAtTime(gain, time + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    if (lowpass > 0) {
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(lowpass, time);
      osc.connect(flt);
      flt.connect(amp);
    } else {
      osc.connect(amp);
    }
    amp.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  scheduleNoise(time, gain = 0.015, highpass = 3000) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.setValueAtTime(highpass, time);
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, time);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);
    src.connect(flt);
    flt.connect(amp);
    amp.connect(this.ctx.destination);
    src.start(time);
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      if (this.ctx) this.nextNoteTime = this.ctx.currentTime + 0.05;
    } else if (this.externalAudio) {
      this.externalAudio.pause();
    }
    return this.enabled;
  }

  playTone({ freq = 440, type = 'sine', duration = 0.22, gain = 0.14, slideTo = null, delay = 0 }) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    this.scheduleNote({
      time: this.ctx.currentTime + delay,
      freq,
      type,
      duration,
      gain,
      slideTo
    });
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

  playCatch() {
    this.playTone({ freq: 523.25, slideTo: 783.99, type: 'sine', duration: 0.14, gain: 0.14 });
    this.playTone({ freq: 783.99, slideTo: 1174.66, type: 'triangle', duration: 0.16, gain: 0.11, delay: 0.05 });
  }

  playWarp() {
    [392, 523.25, 659.25, 987.77, 1318.51].forEach((f, i) => {
      this.playTone({ freq: f, slideTo: f * 1.25, type: 'sine', duration: 0.12, gain: 0.1, delay: i * 0.032 });
    });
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
