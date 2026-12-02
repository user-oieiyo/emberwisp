// shots.js — bullets for both sides, falling power-up capsules, circle tests.
const TAU = Math.PI * 2;

export function overlaps(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const rr = ar + br;
  return dx * dx + dy * dy < rr * rr;
}

export class Shots {
  constructor() {
    this.player = [];
    this.foe = [];
  }

  firePlayer(x, y, spread) {
    this.player.push({ x, y: y - 16, vx: 0, vy: -580, r: 4 });
    if (spread) {
      this.player.push({ x: x - 9, y: y - 9, vx: -128, vy: -545, r: 4 });
      this.player.push({ x: x + 9, y: y - 9, vx: 128, vy: -545, r: 4 });
    }
  }

  fireFoe(x, y, vx, vy) {
    this.foe.push({ x, y, vx, vy, r: 5, grazed: false });
  }

  clearFoe() {
    this.foe.length = 0;
  }

  update(dt, w, h) {
    for (let i = this.player.length - 1; i >= 0; i--) {
      const b = this.player[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -14 || b.x < -14 || b.x > w + 14) this.player.splice(i, 1);
    }
    for (let i = this.foe.length - 1; i >= 0; i--) {
      const b = this.foe[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y > h + 14 || b.y < -20 || b.x < -14 || b.x > w + 14) this.foe.splice(i, 1);
    }
  }

  draw(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.player) {
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 10);
      g.addColorStop(0, 'rgba(255, 230, 160, 1)');
      g.addColorStop(0.4, 'rgba(255, 178, 84, 0.8)');
      g.addColorStop(1, 'rgba(255, 150, 50, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 10, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff6da';
      ctx.fillRect(b.x - 1.6, b.y - 6, 3.2, 10);
    }
    for (const b of this.foe) {
      const pulse = 1 + 0.18 * Math.sin(t * 11 + b.x);
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 12 * pulse);
      g.addColorStop(0, 'rgba(255, 120, 190, 0.95)');
      g.addColorStop(0.45, 'rgba(230, 60, 140, 0.65)');
      g.addColorStop(1, 'rgba(200, 40, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 12 * pulse, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffe3f2';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

const CAPSULE_STYLE = {
  spread: { color: '#57d7ff', letter: 'S', label: 'SPREAD SHOT' },
  rapid: { color: '#ffe066', letter: 'R', label: 'RAPID FIRE' },
  oil: { color: '#8dff7a', letter: 'O', label: 'LANTERN OIL +1' },
};

export class Capsule {
  constructor(x, y, kind) {
    this.x = x;
    this.y = y;
    this.kind = kind;
    this.r = 11;
    this.age = 0;
    this.dead = false;
  }

  get label() {
    return CAPSULE_STYLE[this.kind].label;
  }

  update(dt) {
    this.age += dt;
    this.y += 96 * dt;
    this.x += Math.sin(this.age * 2.4) * 14 * dt;
    if (this.y > 745) this.dead = true;
  }

  draw(ctx, t) {
    const s = CAPSULE_STYLE[this.kind];
    const bob = Math.sin(t * 4 + this.x) * 1.6;
    ctx.save();
    ctx.translate(this.x, this.y + bob);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 24);
    g.addColorStop(0, s.color + '66');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#141126';
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-10, -10, 20, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = s.color;
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.letter, 0, 1);
    ctx.restore();
  }
}
