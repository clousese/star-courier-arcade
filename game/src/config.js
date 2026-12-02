// Star Courier: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const DRONE = {
  radius: 20,
  accel: 2600,
  maxSpeed: 460,
  drag: 2.4,
  invulnerableSeconds: 2.0,
  blinkSeconds: 0.12,
};

export const LIVES_START = 3;

export const SHARD = {
  radius: 13,
  points: 10,
  drift: 46,
  spawnEvery: 1.15,
  maxOnField: 7,
};

export const ROCK = {
  minRadius: 18,
  maxRadius: 46,
  baseSpeed: 130,
  speedPerWave: 26,
  baseEvery: 1.05,
  everyPerWave: 0.09,
  minEvery: 0.34,
  maxOnField: 26,
  grazePoints: 5,
};

/** A wave lasts this many seconds; waves also rise when enough shards are banked. */
export const WAVE = {
  seconds: 22,
  shardsToRise: 12,
  maxWave: 12,
};

export const COMBO = {
  windowSeconds: 4.0,
  step: 1,
  max: 8,
};

export const COLORS = {
  spaceTop: '#070b24',
  spaceBottom: '#140a33',
  nebulaPink: '#ff5fa2',
  nebulaTeal: '#22d3ee',
  nebulaGold: '#fbbf24',
  shard: '#ffd23f',
  shardCore: '#fff7cc',
  rock: '#8a7f72',
  rockDark: '#5d5348',
  droneBody: '#38e1ff',
  droneDark: '#0e7490',
  droneTrim: '#facc15',
  flame: '#fb923c',
  text: '#f8fafc',
  textDim: '#cbd5e1',
  danger: '#fb7185',
  panel: 'rgba(4, 8, 28, 0.72)',
};

export function waveSpeed(wave) {
  return ROCK.baseSpeed + ROCK.speedPerWave * (wave - 1);
}

export function rockInterval(wave) {
  return Math.max(ROCK.minEvery, ROCK.baseEvery - ROCK.everyPerWave * (wave - 1));
}

export function shardPoints(combo) {
  return SHARD.points * Math.max(1, combo);
}
