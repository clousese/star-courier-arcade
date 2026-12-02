// Star Courier world: the drone, the shards, the rocks, the waves.
// No DOM here, only numbers: spawn, move, collide, score. The renderer
// draws whatever this file holds, and main.js owns the game phases.

import { COMBO, DRONE, FIELD, LIVES_START, ROCK, SHARD, WAVE, shardPoints, waveSpeed, rockInterval } from './config.js';

/** Small deterministic generator so a screenshot state can be staged. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickSpawnEdge(rand) {
  // Rocks fly in from a random edge, shards drift in from the right.
  const side = Math.floor(rand() * 4);
  if (side === 0) return { x: -60, y: rand() * FIELD.height };
  if (side === 1) return { x: FIELD.width + 60, y: rand() * FIELD.height };
  if (side === 2) return { x: rand() * FIELD.width, y: -60 };
  return { x: rand() * FIELD.width, y: FIELD.height + 60 };
}

export function createWorld(seed) {
  const rand = mulberry32(seed);
  const world = {
    rand,
    score: 0,
    best: 0,
    lives: LIVES_START,
    wave: 1,
    combo: 1,
    comboTimer: 0,
    shardsBanked: 0,
    waveTimer: 0,
    elapsed: 0,
    shake: 0,
    drone: {
      x: FIELD.width / 2,
      y: FIELD.height * 0.62,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      invuln: 0,
    },
    shards: [],
    rocks: [],
    particles: [],
    popups: [],
    stars: [],
    rockTimer: 0.8,
    shardTimer: 0.4,
  };

  for (let i = 0; i < 90; i += 1) {
    world.stars.push({
      x: rand() * FIELD.width,
      y: rand() * FIELD.height,
      size: 0.6 + rand() * 1.9,
      twinkle: rand() * Math.PI * 2,
    });
  }
  return world;
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rand() * Math.PI * 2;
    const v = speed * (0.4 + world.rand() * 0.8);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.5 + world.rand() * 0.4,
      maxLife: 0.9,
      size: 2 + world.rand() * 3,
      color,
    });
  }
}

function popup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, life: 1.0 });
}

export function spawnShard(world, x, y) {
  world.shards.push({
    x: x ?? FIELD.width * (0.15 + world.rand() * 0.7),
    y: y ?? FIELD.height * (0.15 + world.rand() * 0.7),
    phase: world.rand() * Math.PI * 2,
    spin: 0,
  });
}

export function spawnRock(world, x, y, radius) {
  const edge = pickSpawnEdge(world.rand);
    const px = x ?? edge.x;
    const py = y ?? edge.y;
  const tx = FIELD.width / 2 + (world.rand() - 0.5) * 500;
  const ty = FIELD.height / 2 + (world.rand() - 0.5) * 300;
  const dx = tx - px;
  const dy = ty - py;
  const len = Math.hypot(dx, dy) || 1;
  const speed = waveSpeed(world.wave) * (0.75 + world.rand() * 0.6);
  const r = radius ?? ROCK.minRadius + world.rand() * (ROCK.maxRadius - ROCK.minRadius);
  world.rocks.push({
    x: px, y: py,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    radius: r,
    rot: world.rand() * Math.PI * 2,
    spin: (world.rand() - 0.5) * 1.6,
    grazed: false,
    bumps: 5 + Math.floor(world.rand() * 3),
  });
}

export function resetRun(world) {
  world.score = 0;
  world.lives = LIVES_START;
  world.wave = 1;
  world.combo = 1;
  world.comboTimer = 0;
  world.shardsBanked = 0;
  world.waveTimer = 0;
  world.elapsed = 0;
  world.shake = 0;
  world.shards = [];
  world.rocks = [];
  world.particles = [];
  world.popups = [];
  world.drone.x = FIELD.width / 2;
  world.drone.y = FIELD.height * 0.62;
  world.drone.vx = 0;
  world.drone.vy = 0;
  world.drone.invuln = 1.2;
  world.rockTimer = 1.0;
  world.shardTimer = 0.3;
  spawnShard(world);
  spawnShard(world);
  spawnRock(world);
}

function raiseWave(world) {
  if (world.wave >= WAVE.maxWave) return;
  world.wave += 1;
  world.waveTimer = 0;
  popup(world, FIELD.width / 2, 190, 'WAVE ' + world.wave, '#facc15');
}

export function updateWorld(world, input, dt) {
  const drone = world.drone;
  world.elapsed += dt;
  world.waveTimer += dt;
  if (world.waveTimer >= WAVE.seconds) raiseWave(world);

  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);

  // --- steer: keys push, pointer pulls, both in the same frame ---
  const axis = input.axis();
  drone.vx += axis.x * DRONE.accel * dt;
  drone.vy += axis.y * DRONE.accel * dt;
  if (input.pointer.active && input.pointer.down) {
    const dx = input.pointer.x - drone.x;
    const dy = input.pointer.y - drone.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      drone.vx += (dx / dist) * DRONE.accel * 0.9 * dt;
      drone.vy += (dy / dist) * DRONE.accel * 0.9 * dt;
    }
  }
  const drag = Math.max(0, 1 - DRONE.drag * dt);
  drone.vx *= drag;
  drone.vy *= drag;
  const speed = Math.hypot(drone.vx, drone.vy);
  if (speed > DRONE.maxSpeed) {
    drone.vx = (drone.vx / speed) * DRONE.maxSpeed;
    drone.vy = (drone.vy / speed) * DRONE.maxSpeed;
  }
  drone.x += drone.vx * dt;
  drone.y += drone.vy * dt;
  drone.x = Math.max(DRONE.radius, Math.min(FIELD.width - DRONE.radius, drone.x));
  drone.y = Math.max(DRONE.radius + 56, Math.min(FIELD.height - DRONE.radius, drone.y));
  if (speed > 24) drone.angle = Math.atan2(drone.vy, drone.vx);
  if (drone.invuln > 0) drone.invuln -= dt;

  // --- spawn: shards on a beat, rocks faster every wave ---
  world.shardTimer -= dt;
  if (world.shardTimer <= 0) {
    world.shardTimer = SHARD.spawnEvery;
    if (world.shards.length < SHARD.maxOnField) spawnShard(world);
  }
  world.rockTimer -= dt;
  if (world.rockTimer <= 0) {
    world.rockTimer = rockInterval(world.wave);
    if (world.rocks.length < ROCK.maxOnField) spawnRock(world);
  }

  // --- shards: drift, spin, collect ---
  for (let i = world.shards.length - 1; i >= 0; i -= 1) {
    const s = world.shards[i];
    s.phase += dt * 2.2;
    s.spin += dt;
    s.x -= SHARD.drift * dt;
    if (s.x < -30) {
      world.shards.splice(i, 1);
      continue;
    }
    const dx = s.x - drone.x;
    const dy = s.y - drone.y;
    if (Math.hypot(dx, dy) < SHARD.radius + DRONE.radius + 6) {
      const gained = shardPoints(world.combo);
      world.score += gained;
      world.shardsBanked += 1;
      world.combo = Math.min(COMBO.max, world.combo + COMBO.step);
      world.comboTimer = COMBO.windowSeconds;
      burst(world, s.x, s.y, '#ffd23f', 14, 190);
      popup(world, s.x, s.y - 18, '+' + gained, '#ffd23f');
      world.shards.splice(i, 1);
      if (world.shardsBanked % WAVE.shardsToRise === 0) raiseWave(world);
    }
  }

  // --- rocks: drift, spin, graze pays, hits cost a life ---
  for (let i = world.rocks.length - 1; i >= 0; i -= 1) {
    const r = world.rocks[i];
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.rot += r.spin * dt;
    const out = r.x < -90 || r.x > FIELD.width + 90 || r.y < -90 || r.y > FIELD.height + 90;
    const dx = r.x - drone.x;
    const dy = r.y - drone.y;
    const dist = Math.hypot(dx, dy);
    const touch = r.radius + DRONE.radius - 4;
    if (!r.grazed && dist < touch + 34 && dist > touch && drone.invuln <= 0) {
      // Near miss: the risk pays. Graze once per rock.
      r.grazed = true;
      const gained = ROCK.grazePoints * world.combo;
      world.score += gained;
      world.combo = Math.min(COMBO.max, world.combo + 1);
      world.comboTimer = COMBO.windowSeconds;
      popup(world, drone.x, drone.y - 34, 'GRAZE +' + gained, '#22d3ee');
    }
    if (dist < touch && drone.invuln <= 0) {
      world.lives -= 1;
      world.combo = 1;
      world.comboTimer = 0;
      world.shake = 14;
      burst(world, drone.x, drone.y, '#fb7185', 26, 300);
      burst(world, drone.x, drone.y, '#38e1ff', 16, 220);
      popup(world, drone.x, drone.y - 40, 'HIT!', '#fb7185');
      world.rocks.splice(i, 1);
      drone.invuln = DRONE.invulnerableSeconds;
      drone.vx = -drone.vx * 0.4;
      drone.vy = -drone.vy * 0.4;
      continue;
    }
    if (out) world.rocks.splice(i, 1);
  }

  // --- particles and popups fade ---
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 1.6 * dt;
    p.vy *= 1 - 1.6 * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.popups.length - 1; i >= 0; i -= 1) {
    const p = world.popups[i];
    p.life -= dt;
    p.y -= 34 * dt;
    if (p.life <= 0) world.popups.splice(i, 1);
  }
  return world.lives <= 0;
}
