// sparks.js — particles, floating score text and the drifting starfield.
const TAU = Math.PI * 2;

export class Starfield {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.stars = [];
    for (let i = 0; i < 115; i++) {
      this.stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        z: 0.25 + Math.random() * 0.75,
        r: 0.4 + Math.random() * 1.6,
        tw: Math.random() * TAU,
      });
    }
    this.motes = [];
    for (let i = 0; i < 24; i++) this.motes.push(this.newMote(true));
  }

  newMote(anywhere = false) {
    return {
      x: Math.random() * this.w,
      y: anywhere ? Math.random() * this.h : this.h + 6,
      s: 6 + Math.random() * 15,
      r: 1 + Math.random() * 2.2,
      sway: Math.random() * TAU,
    };
  }

  update(dt) {
    for (const s of this.stars) {
      s.y += 11 * s.z * dt;
      if (s.y > this.h + 2) { s.y = -2; s.x = Math.random() * this.w; }
    }
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      m.y -= m.s * dt;
      m.x += Math.sin(m.sway + m.y * 0.02) * 9 * dt;
      if (m.y < -8) this.motes[i] = this.newMote(false);
    }
  }

  draw(ctx, t) {
    for (const s of this.stars) {
      const a = 0.25 + 0.55 * s.z * (0.7 + 0.3 * Math.sin(t * 1.7 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfd4ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const m of this.motes) {
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 4);
      g.addColorStop(0, 'rgba(255, 178, 84, 0.55)');
      g.addColorStop(1, 'rgba(255, 178, 84, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 4, 0, TAU);
      ctx.fill();
    }
  }
}

export class Sparks {
  constructor() {
    this.parts = [];
    this.texts = [];
  }

  burst(x, y, color, count = 14, speed = 190, life = 0.55, size = 3) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.parts.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 30,
        age: 0,
        life: life * (0.6 + Math.random() * 0.7),
        size: size * (0.5 + Math.random() * 0.9),
        color,
      });
    }
  }

  trail(x, y, color) {
    this.parts.push({
      x: x + (Math.random() - 0.5) * 6,
      y,
      vx: (Math.random() - 0.5) * 22,
      vy: 46 + Math.random() * 30,
      age: 0,
      life: 0.34,
      size: 2.2,
      color,
    });
  }

  addText(x, y, str, color = '#ffd98a') {
    this.texts.push({ x, y, str, color, age: 0, life: 0.95 });
  }

  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.age += dt;
      if (p.age >= p.life) { this.parts.splice(i, 1); continue; }
      p.vx *= (1 - 1.6 * dt);
      p.vy = p.vy * (1 - 1.6 * dt) - 26 * dt; // embers drift upward as they cool
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.age += dt;
      t.y -= 34 * dt;
      if (t.age >= t.life) this.texts.splice(i, 1);
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.parts) {
      const k = 1 - p.age / p.life;
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * k + 0.4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.globalAlpha = 1 - t.age / t.life;
      ctx.fillStyle = t.color;
      ctx.fillText(t.str, t.x, t.y);
    }
    ctx.restore();
  }
}
