// wisps.js — the ember wisps: four kinds, their movement, fire and drawing.
const TAU = Math.PI * 2;

export const WISP_STATS = {
  drift: { hp: 1, r: 14, score: 50, color: '#ffb347' },
  dart: { hp: 1, r: 12, score: 80, color: '#ff5d7a' },
  weaver: { hp: 3, r: 16, score: 120, color: '#b98cff' },
  mother: { hp: 42, r: 42, score: 1500, color: '#ff7847' },
};

export class Wisp {
  constructor(kind, x, y, wave, viewW) {
    const s = WISP_STATS[kind];
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.viewW = viewW;
    this.hp = s.hp + (kind === 'weaver' ? Math.floor(wave / 6) : 0);
    this.maxHp = this.hp;
    this.r = s.r;
    this.score = s.score;
    this.color = s.color;
    this.phase = Math.random() * TAU;
    this.age = 0;
    this.baseX = x;
    this.vy = kind === 'mother' ? 30 : 44 + Math.random() * 22 + wave * 1.6;
    this.state = 'enter';
    this.stateT = 0;
    this.dvx = 0;
    this.dvy = 0;
    this.fireT = 1.3 + Math.random() * 1.5;
    this.dead = false;
    this.escaped = false;
    this.flash = 0;
  }

  update(dt, player, hooks) {
    this.age += dt;
    this.stateT += dt;
    this.flash = Math.max(0, this.flash - dt * 6);

    switch (this.kind) {
      case 'drift':
        this.y += this.vy * dt;
        this.x = this.baseX + Math.sin(this.age * 1.7 + this.phase) * 46;
        break;

      case 'dart':
        if (this.state === 'enter') {
          this.y += this.vy * dt;
          if (this.stateT > 0.9) { this.state = 'aim'; this.stateT = 0; }
        } else if (this.state === 'aim') {
          this.y += 11 * dt;
          if (this.stateT > 0.45) {
            const dx = player.x - this.x;
            const dy = player.y - this.y;
            const d = Math.hypot(dx, dy) || 1;
            this.dvx = (dx / d) * 335;
            this.dvy = (dy / d) * 335;
            this.state = 'dive';
            this.stateT = 0;
          }
        } else {
          this.x += this.dvx * dt;
          this.y += this.dvy * dt;
        }
        break;

      case 'weaver':
        this.y += this.vy * 0.8 * dt;
        this.x = this.baseX + Math.sin(this.age * 2.3 + this.phase) * 92;
        this.fireT -= dt;
        if (this.fireT <= 0 && this.y > 26 && this.y < 430 && !player.dead) {
          this.fireT = 2.1 + Math.random() * 0.9;
          hooks.fire(this, 1);
        }
        break;

      case 'mother':
        if (this.y < 116) {
          this.y += this.vy * dt;
        } else {
          this.x = this.viewW / 2 + Math.sin(this.age * 0.45 + this.phase) * 165;
        }
        this.fireT -= dt;
        if (this.fireT <= 0 && !player.dead) {
          this.fireT = 2.5;
          hooks.fire(this, 3); // a fan of three bolts
        }
        break;
    }

    if (this.y > 745 + this.r || this.x < -70 || this.x > this.viewW + 70) {
      this.dead = true;
      this.escaped = true;
    }
  }

  hit(dmg) {
    this.hp -= dmg;
    this.flash = 1;
    if (this.hp <= 0) this.dead = true;
    return this.dead;
  }

  draw(ctx, t) {
    const pulse = 1 + 0.07 * Math.sin(t * 5 + this.phase);
    const R = this.r * pulse;

    // telegraph: a dart about to dive flashes a warning glint
    if (this.kind === 'dart' && this.state === 'aim') {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 26);
      ctx.strokeStyle = '#ff5d7a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(this.x, this.y, R + 7, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, R * 2.1);
    g.addColorStop(0, this.color);
    g.addColorStop(0.4, this.color + 'aa');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(this.x, this.y, R * 2.1, 0, TAU);
    ctx.fill();
    ctx.restore();

    // body: a teardrop flame, point up
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.moveTo(0, -R * 1.25);
    ctx.quadraticCurveTo(R * 0.95, -R * 0.1, R * 0.8, R * 0.45);
    ctx.quadraticCurveTo(R * 0.55, R, 0, R);
    ctx.quadraticCurveTo(-R * 0.55, R, -R * 0.8, R * 0.45);
    ctx.quadraticCurveTo(-R * 0.95, -R * 0.1, 0, -R * 1.25);
    ctx.fill();
    // white-hot core
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.ellipse(0, R * 0.28, R * 0.34, R * 0.44, 0, 0, TAU);
    ctx.fill();
    // eyes: two dark slits, angrier on the mother
    ctx.fillStyle = '#241430';
    const eyeY = -R * 0.05;
    ctx.beginPath();
    ctx.ellipse(-R * 0.32, eyeY, R * 0.1, R * 0.17, 0.25, 0, TAU);
    ctx.ellipse(R * 0.32, eyeY, R * 0.1, R * 0.17, -0.25, 0, TAU);
    ctx.fill();
    ctx.restore();

    if (this.flash > 0) {
      ctx.save();
      ctx.globalAlpha = this.flash * 0.75;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(this.x, this.y, R, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    if (this.kind === 'mother') {
      // four minis orbit their mother
      for (let i = 0; i < 4; i++) {
        const a = t * 1.6 + (i * TAU) / 4;
        const mx = this.x + Math.cos(a) * (R + 20);
        const my = this.y + Math.sin(a) * (R * 0.62 + 12);
        const mg = ctx.createRadialGradient(mx, my, 0, mx, my, 15);
        mg.addColorStop(0, 'rgba(255, 150, 80, 0.9)');
        mg.addColorStop(1, 'rgba(255, 120, 60, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, 15, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffd9a8';
        ctx.beginPath();
        ctx.arc(mx, my, 4.4, 0, TAU);
        ctx.fill();
      }
      // her health, an arc that empties as she burns down
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 190, 120, 0.9)';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(this.x, this.y, R + 10, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, this.hp / this.maxHp));
      ctx.stroke();
      ctx.restore();
    }
  }
}
