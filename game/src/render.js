// Star Courier renderer: everything the player sees, drawn on canvas.
// One job: turn the world into a bright, readable picture. The HUD is
// deliberately huge — score across the top centre, hearts in the
// top-left corner, wave in the top-right — so it reads at a glance.

import { COLORS, DRONE, FIELD } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world, time) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, COLORS.spaceTop);
  g.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Soft nebula blobs, far behind everything.
  const blobs = [
    [210, 150, 260, COLORS.nebulaPink, 0.10],
    [1080, 120, 220, COLORS.nebulaTeal, 0.10],
    [640, 620, 300, COLORS.nebulaGold, 0.07],
  ];
  for (const [x, y, r, color, alpha] of blobs) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;

  for (const s of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(time * 1.6 + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawShard(ctx, s, time) {
  const pulse = 1 + 0.12 * Math.sin(s.phase * 2);
  const r = 13 * pulse;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.sin(s.spin) * 0.25);
  ctx.shadowColor = COLORS.shard;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.shard;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(3, -3, r, 0);
  ctx.quadraticCurveTo(3, 3, 0, r);
  ctx.quadraticCurveTo(-3, 3, -r, 0);
  ctx.quadraticCurveTo(-3, -3, 0, -r);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shardCore;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.rot);
  ctx.fillStyle = COLORS.rock;
  ctx.strokeStyle = COLORS.rockDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < r.bumps; i += 1) {
    const a = (i / r.bumps) * Math.PI * 2;
    const rr = r.radius * (0.82 + 0.18 * Math.sin(i * 2.7 + r.radius));
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(-r.radius * 0.25, -r.radius * 0.2, r.radius * 0.28, 0, Math.PI * 2);
  ctx.arc(r.radius * 0.3, r.radius * 0.3, r.radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDrone(ctx, drone, time) {
  const blink = drone.invuln > 0 && Math.floor(time / DRONE.blinkSeconds) % 2 === 0;
  ctx.save();
  ctx.translate(drone.x, drone.y);
  ctx.rotate(drone.angle + Math.PI / 2);
  if (blink) ctx.globalAlpha = 0.35;
  // Thruster flame.
  const flame = 16 + 8 * Math.sin(time * 22);
  ctx.fillStyle = COLORS.flame;
  ctx.beginPath();
  ctx.moveTo(-7, 16);
  ctx.lineTo(0, 16 + flame);
  ctx.lineTo(7, 16);
  ctx.closePath();
  ctx.fill();
  // Courier hull: a dart with a cargo pod.
  ctx.shadowColor = COLORS.droneBody;
  ctx.shadowBlur = 14;
  ctx.fillStyle = COLORS.droneBody;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(15, 12);
  ctx.lineTo(6, 8);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-15, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.droneDark;
  ctx.beginPath();
  ctx.arc(0, -2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.droneTrim;
  ctx.fillRect(-9, 6, 18, 4);
  ctx.restore();
}

function drawHearts(ctx, lives, maxLives) {
  for (let i = 0; i < maxLives; i += 1) {
    const x = 44 + i * 44;
    const y = 44;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = i < lives ? '#fb7185' : 'rgba(148,163,184,0.35)';
    ctx.shadowColor = '#fb7185';
    ctx.shadowBlur = i < lives ? 10 : 0;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-14, -4, -8, -14, 0, -6);
    ctx.bezierCurveTo(8, -14, 14, -4, 0, 10);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVES', 36, 78);
}

export function drawHud(ctx, world) {
  // Top bar: lives left, score centre, wave right — all large.
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 16, 12, 1248, 84, 16);
  ctx.fill();

  drawHearts(ctx, world.lives, 3);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('SCORE', 640, 30);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(String(world.score), 640, 64);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('WAVE', 1228, 30);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(String(world.wave), 1228, 64);

  if (world.combo > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.nebulaTeal;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('COMBO x' + world.combo, 640, 116);
  }
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of world.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(56,225,255,0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 22);
  ctx.stroke();
}

export function drawTitle(ctx, world) {
  panel(ctx, 300, 150, 680, 420);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.droneBody;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('STAR COURIER', 640, 215);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Fly the drone. Grab star shards.', 640, 275);
  ctx.fillText('Dodge the rocks. Near misses pay extra.', 640, 310);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Move:  Arrow keys / WASD  or  mouse', 640, 360);
  ctx.fillText('Collect shards to raise your combo  •  3 lives', 640, 392);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Click or press ENTER to launch', 640, 455);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('R restarts any time  •  P pauses', 640, 505);
}

export function drawGameOver(ctx, world) {
  panel(ctx, 300, 130, 680, 460);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 60px system-ui, sans-serif';
  ctx.fillText('GAME OVER', 640, 195);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', 640, 265);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText(String(world.score), 640, 340);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('WAVE ' + world.wave + '  •  BEST ' + world.best, 640, 415);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('Press R or click to fly again', 640, 480);
}

export function drawPaused(ctx) {
  panel(ctx, 440, 280, 400, 140);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', 640, 330);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Press P to resume', 640, 378);
}

export function render(ctx, world, phase, time) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world, time);
  for (const s of world.shards) drawShard(ctx, s, time);
  for (const r of world.rocks) drawRock(ctx, r);
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (phase !== 'over') drawDrone(ctx, world.drone, time);
  drawPopups(ctx, world);
  ctx.restore();

  drawHud(ctx, world);
  if (phase === 'title') drawTitle(ctx, world);
  if (phase === 'over') drawGameOver(ctx, world);
  if (phase === 'paused') drawPaused(ctx);
}
