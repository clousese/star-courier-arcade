// Star Courier entry point: the loop, the phases, the screenshot seeds.
// Phases: title -> playing -> paused -> over -> playing again (R / click).
// ?shot=start|play|end stages one exact state for screenshots only;
// with no parameter the game plays normally from the title screen.

import { FIELD, STEP } from './config.js';
import { createInput } from './input.js';
import { createWorld, resetRun, spawnRock, spawnShard, updateWorld } from './world.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const world = createWorld(20261202);
let phase = 'title';
let lastTime = 0;
let accumulator = 0;
let audio = null;

function beep(freq, seconds, type, gainValue) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  } catch {
    // Sound is garnish: a game that cannot beep still plays.
  }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.floor(window.innerWidth * window.devicePixelRatio);
  canvas.height = Math.floor(window.innerHeight * window.devicePixelRatio);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  ctx.setTransform(
    scale * window.devicePixelRatio, 0, 0, scale * window.devicePixelRatio,
    ((window.innerWidth - FIELD.width * scale) / 2) * window.devicePixelRatio,
    ((window.innerHeight - FIELD.height * scale) / 2) * window.devicePixelRatio,
  );
}

function stageShot(mode) {
  resetRun(world);
  if (mode === 'start') {
    phase = 'title';
    spawnShard(world, 420, 300);
    spawnShard(world, 860, 260);
    spawnRock(world, 300, 480, 30);
    spawnRock(world, 980, 500, 38);
    return;
  }
  if (mode === 'play') {
    phase = 'playing';
    world.score = 340;
    world.lives = 2;
    world.wave = 3;
    world.combo = 3;
    world.comboTimer = 3.0;
    world.drone.x = 640;
    world.drone.y = 430;
    world.drone.vx = 120;
    world.drone.vy = -40;
    spawnShard(world, 700, 330);
    spawnShard(world, 820, 420);
    spawnShard(world, 520, 300);
    spawnShard(world, 940, 250);
    spawnRock(world, 420, 240, 34);
    spawnRock(world, 900, 300, 44);
    spawnRock(world, 760, 560, 26);
    spawnRock(world, 300, 560, 40);
    spawnRock(world, 1080, 470, 30);
    spawnRock(world, 560, 180, 24);
    world.popups.push({ x: 640, y: 200, text: 'GRAZE +15', color: '#22d3ee', life: 1.0 });
    return;
  }
  if (mode === 'end') {
    phase = 'over';
    world.score = 1250;
    world.best = 1250;
    world.lives = 0;
    world.wave = 5;
    return;
  }
}

function startRun() {
  resetRun(world);
  phase = 'playing';
}

function frame(time) {
  const dt = Math.min(0.1, (time - lastTime) / 1000 || 0);
  lastTime = time;
  const beforeLives = world.lives;
  const beforeScore = world.score;

  if (input.wasPressed('p') || input.wasPressed('P')) {
    if (phase === 'playing') phase = 'paused';
    else if (phase === 'paused') phase = 'playing';
  }
  if (input.wasPressed('r') || input.wasPressed('R')) {
    if (phase === 'playing' || phase === 'over' || phase === 'paused') startRun();
  }

  if (phase === 'title' && input.confirmPressed()) {
    startRun();
  } else if (phase === 'over' && input.restartPressed()) {
    startRun();
  } else if (phase === 'playing') {
    accumulator += dt;
    while (accumulator >= STEP) {
      const died = updateWorld(world, input, STEP);
      accumulator -= STEP;
      if (died) {
        world.best = Math.max(world.best, world.score);
        phase = 'over';
        beep(110, 0.5, 'sawtooth', 0.12);
        break;
      }
    }
    if (world.score > beforeScore) beep(660 + world.combo * 60, 0.09, 'sine', 0.06);
    if (world.lives < beforeLives) beep(160, 0.25, 'square', 0.08);
  }

  fitCanvas();
  ctx.fillStyle = '#04061a';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  fitCanvas();
  render(ctx, world, phase, time / 1000);
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shot === 'start' || shot === 'play' || shot === 'end') {
  stageShot(shot);
} else {
  resetRun(world);
  phase = 'title';
}
// Test handle for automated play-testing (read-only state, no cheats).
window.__starCourier = {
  get phase() {
    return phase;
  },
  world,
};
window.addEventListener('resize', fitCanvas);
fitCanvas();
requestAnimationFrame(frame);
