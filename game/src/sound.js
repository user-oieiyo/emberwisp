// sound.js — a tiny WebAudio synth: every sound is generated, no audio files.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuf = null;
    this.lastShootAt = 0;
  }

  // Browsers keep audio locked until a gesture; call this from input handlers.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const len = Math.floor(this.ctx.sampleRate * 0.4);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  tone(freq, dur, { type = 'square', gain = 0.06, slide = 0, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gain, delay = 0) {
    if (!this.ctx || this.muted || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, t0);
    filter.frequency.exponentialRampToValueAtTime(160, t0 + dur);
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  shoot(now) {
    if (now - this.lastShootAt < 0.055) return;
    this.lastShootAt = now;
    this.tone(920, 0.08, { type: 'square', gain: 0.03, slide: -430 });
  }

  foeShoot() {
    this.tone(300, 0.12, { type: 'sawtooth', gain: 0.016, slide: -120 });
  }

  pop() {
    this.tone(520, 0.06, { type: 'triangle', gain: 0.05, slide: 260 });
  }

  boom(big = false) {
    this.noise(big ? 0.5 : 0.26, big ? 0.22 : 0.12);
    this.tone(big ? 110 : 160, big ? 0.42 : 0.24, { type: 'sine', gain: 0.15, slide: -70 });
  }

  hurt() {
    this.tone(220, 0.3, { type: 'sawtooth', gain: 0.11, slide: -160 });
    this.noise(0.25, 0.11);
  }

  power() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', gain: 0.07, delay: i * 0.06 }));
  }

  graze() {
    this.tone(1560, 0.05, { type: 'sine', gain: 0.028 });
  }

  waveStart() {
    this.tone(392, 0.12, { type: 'triangle', gain: 0.07 });
    this.tone(587, 0.16, { type: 'triangle', gain: 0.07, delay: 0.09 });
  }

  gameOver() {
    [440, 349, 293, 220].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', gain: 0.08, delay: i * 0.16 }));
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
