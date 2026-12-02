// player.js — the lantern-keeper's skiff: movement, weapons, drawing.
export class Player {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.r = 13;      // drawn size
    this.hitR = 9;    // forgiving hitbox
    this.reset();
  }

  reset() {
    this.x = this.w / 2;
    this.y = this.h - 96;
    this.vx = 0;
    this.vy = 0;
    this.lives = 3;
    this.invuln = 0;
    this.fireTimer = 0;
    this.spreadT = 0;
    this.rapidT = 0;
    this.tilt = 0;
    this.dead = false;
    this.respawnT = 0;
  }

  respawn() {
    this.x = this.w / 2;
    this.y = this.h - 96;
    this.vx = 0;
    this.vy = 0;
    this.invuln = 2.2;
    this.spreadT = 0;
    this.rapidT = 0;
    this.dead = false;
  }

  get fireInterval() {
    return this.rapidT > 0 ? 0.085 : 0.155;
  }

  update(dt, input) {
    const ACC = 2700;
    const MAX = 360;
    let ax = 0;
    let ay = 0;
    if (input.left) ax -= 1;
    if (input.right) ax += 1;
    if (input.up) ay -= 1;
    if (input.down) ay += 1;

    if (ax !== 0 || ay !== 0) {
      this.vx += ax * ACC * dt;
      this.vy += ay * ACC * dt;
    } else if (input.mouse.active) {
      this.vx = (input.mouse.x - this.x) * 15;
      this.vy = (input.mouse.y - this.y) * 15;
    } else {
      const damp = Math.max(0, 1 - 7 * dt);
      this.vx *= damp;
      this.vy *= damp;
    }

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > MAX) {
      this.vx = (this.vx / speed) * MAX;
      this.vy = (this.vy / speed) * MAX;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = Math.max(24, Math.min(this.w - 24, this.x));
    this.y = Math.max(this.h * 0.34, Math.min(this.h - 26, this.y));

    const targetTilt = (this.vx / MAX) * 0.45;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 11);

    this.invuln = Math.max(0, this.invuln - dt);
    this.spreadT = Math.max(0, this.spreadT - dt);
    this.rapidT = Math.max(0, this.rapidT - dt);
    this.fireTimer -= dt;
  }

  draw(ctx, t) {
    ctx.save();
    if (this.invuln > 0 && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);

    // wake flame under the hull
    const flick = 0.8 + 0.25 * Math.sin(t * 31) + 0.12 * Math.sin(t * 47);
    const flame = ctx.createRadialGradient(0, 16, 0, 0, 16, 15 * flick);
    flame.addColorStop(0, 'rgba(255, 170, 60, 0.75)');
    flame.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.arc(0, 16, 15 * flick, 0, Math.PI * 2);
    ctx.fill();

    // crescent hull, dark brass
    ctx.fillStyle = '#2c2350';
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-17, 2);
    ctx.quadraticCurveTo(0, 15, 17, 2);
    ctx.quadraticCurveTo(10, 10, 0, 10);
    ctx.quadraticCurveTo(-10, 10, -17, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // mast
    ctx.strokeStyle = '#8d7740';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -9);
    ctx.stroke();

    // the lantern itself: a warm orb that never goes out (while you live)
    const glow = ctx.createRadialGradient(0, -13, 0, 0, -13, 17);
    glow.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 166, 66, 0.55)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -13, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(0, -13, 4.6 + Math.sin(t * 9) * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -13, 7.4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}
