// waves.js — the wave director: what arrives, when, and when a wave is spent.
import { Wisp } from './wisps.js';

function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class WaveDirector {
  constructor(viewW, viewH) {
    this.viewW = viewW;
    this.viewH = viewH;
    this.wave = 0;
    this.queue = [];
    this.spawnT = 0;
    this.bannerT = 0;
    this.phase = 'idle'; // idle | banner | spawning | clearing
  }

  begin(n) {
    this.wave = n;
    this.phase = 'banner';
    this.bannerT = 1.7;
    this.spawnT = 0.5;

    const list = [];
    const drifts = 6 + n * 2;
    for (let i = 0; i < drifts; i++) list.push('drift');
    if (n >= 2) for (let i = 0; i < 1 + n; i++) list.push('dart');
    if (n >= 3) for (let i = 0; i < 1 + Math.floor(n / 2); i++) list.push('weaver');
    const q = shuffled(list);
    if (n % 5 === 0) {
      // the Spark-Mother arrives partway through every fifth wave
      q.splice(Math.floor(q.length * 0.45), 0, 'mother');
    }
    this.queue = q;
  }

  update(dt, spawn) {
    if (this.phase === 'banner') {
      this.bannerT -= dt;
      if (this.bannerT <= 0) this.phase = 'spawning';
      return;
    }
    if (this.phase !== 'spawning') return;
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.queue.length > 0) {
      this.spawnT = Math.max(0.27, 0.62 - this.wave * 0.012);
      const kind = this.queue.shift();
      const x = kind === 'mother' ? this.viewW / 2 : 60 + Math.random() * (this.viewW - 120);
      spawn(new Wisp(kind, x, -26, this.wave, this.viewW));
    }
    if (this.queue.length === 0) this.phase = 'clearing';
  }

  get doneSpawning() {
    return this.phase === 'clearing';
  }
}
