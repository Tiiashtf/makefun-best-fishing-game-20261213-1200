// Synthesized sound: no audio files, everything is WebAudio oscillators and
// filtered noise made here — splash, nibble plips, reel clicks, the catch bell.
export class CoveAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Browsers only allow audio after a gesture; call from the first input.
  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, { gain = 0.1, from = 1200, to = 300, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, to), t0 + dur);
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t0);
  }

  castWhoosh() { this.noise(0.35, { gain: 0.05, from: 2400, to: 500 }); }
  splash(big = false) {
    this.noise(big ? 0.5 : 0.3, { gain: big ? 0.16 : 0.09, from: 1600, to: 240 });
    this.tone(big ? 220 : 320, 0.18, { type: 'sine', gain: 0.05, slideTo: 90 });
  }
  plip() { this.tone(740, 0.09, { gain: 0.06, slideTo: 380 }); }
  bite() {
    this.tone(1180, 0.12, { type: 'triangle', gain: 0.14 });
    this.tone(1560, 0.16, { type: 'triangle', gain: 0.12, delay: 0.07 });
  }
  hookSet() { this.noise(0.12, { gain: 0.08, from: 3000, to: 900 }); this.tone(520, 0.1, { gain: 0.07, slideTo: 880 }); }
  reelClick() { this.tone(1900, 0.03, { type: 'square', gain: 0.018 }); }
  strain() { this.tone(140, 0.16, { type: 'sawtooth', gain: 0.035, slideTo: 110 }); }
  snap() { this.noise(0.08, { gain: 0.14, from: 4200, to: 1200 }); this.tone(900, 0.2, { gain: 0.06, slideTo: 160 }); }
  escape() { this.splash(true); this.tone(420, 0.3, { gain: 0.06, slideTo: 180 }); }
  caught(rare = 0) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', gain: 0.1, delay: i * 0.09 }));
    if (rare >= 3) [1319, 1568].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', gain: 0.1, delay: 0.38 + i * 0.11 }));
    this.splash(true);
  }
  coin() { this.tone(1568, 0.09, { type: 'square', gain: 0.05 }); this.tone(2093, 0.16, { type: 'square', gain: 0.045, delay: 0.06 }); }
  uiClick() { this.tone(880, 0.05, { type: 'triangle', gain: 0.05 }); }
  gull() { this.tone(1320, 0.28, { type: 'sawtooth', gain: 0.016, slideTo: 940 }); }
  dayEnd() { [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', gain: 0.08, delay: i * 0.16 })); }
}
