// Juice: hit sparks, floating damage numbers, screen shake, drifting embers
// and the KO flash. Effects never touch the rules — they only watch events.
import { FIELD } from './config.js';

/** The ambient embers that always drift over the arena. */
export function createEmbers(random, count) {
  const embers = [];
  for (let i = 0; i < count; i += 1) {
    embers.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 1 + random() * 3,
      speed: 12 + random() * 30,
      sway: random() * Math.PI * 2,
      swaySpeed: 0.5 + random() * 1.5,
      alpha: 0.3 + random() * 0.6,
    });
  }
  return embers;
}

export function createEffects(random) {
  return {
    random,
    sparks: [],
    numbers: [],
    rings: [],
    shake: 0,
    flash: 0,
    flashColor: '#ffffff',
    embers: createEmbers(random, 46),
    slowmo: 0,
  };
}

/** A burst of sparks where a hit landed. */
export function addSparks(effects, x, y, color, count, power = 1) {
  for (let i = 0; i < count; i += 1) {
    const angle = effects.random() * Math.PI * 2;
    const speed = (120 + effects.random() * 320) * power;
    effects.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.25 + effects.random() * 0.3,
      age: 0,
      size: 2 + effects.random() * 4,
      color,
    });
  }
  effects.rings.push({ x, y, radius: 6, max: 46 * power, life: 0.28, age: 0, color });
}

/** A damage number that floats up and fades. */
export function addDamageNumber(effects, x, y, text, color, big = false) {
  effects.numbers.push({ x, y, text, color, life: 0.9, age: 0, big });
}

/** Shake the camera; stronger hits shake harder. */
export function addShake(effects, strength) {
  effects.shake = Math.max(effects.shake, strength);
}

/** A full-screen flash, e.g. white on KO. */
export function addFlash(effects, color, strength) {
  effects.flash = Math.max(effects.flash, strength);
  effects.flashColor = color;
}

/** The KO slow-motion beat: the world runs at a fraction of speed. */
export function addSlowmo(effects, seconds) {
  effects.slowmo = Math.max(effects.slowmo, seconds);
}

/** Advance every live effect one real second (or a fraction of one). */
export function stepEffects(effects, dt) {
  for (const spark of effects.sparks) {
    spark.age += dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vy += 500 * dt;
    spark.vx *= 0.96;
  }
  effects.sparks = effects.sparks.filter((s) => s.age < s.life);
  for (const number of effects.numbers) {
    number.age += dt;
    number.y -= 46 * dt;
  }
  effects.numbers = effects.numbers.filter((n) => n.age < n.life);
  for (const ring of effects.rings) {
    ring.age += dt;
    ring.radius = Math.min(ring.max, ring.radius + (ring.max - ring.radius) * dt * 14);
  }
  effects.rings = effects.rings.filter((r) => r.age < r.life);
  for (const ember of effects.embers) {
    ember.y -= ember.speed * dt;
    ember.sway += ember.swaySpeed * dt;
    ember.x += Math.sin(ember.sway) * 12 * dt;
    if (ember.y < -8) {
      ember.y = FIELD.height + 8;
      ember.x = effects.random() * FIELD.width;
    }
  }
  effects.shake = Math.max(0, effects.shake - dt * 26);
  effects.flash = Math.max(0, effects.flash - dt * 2.2);
  if (effects.slowmo > 0) effects.slowmo = Math.max(0, effects.slowmo - dt);
}

/** The camera offset this frame from the current shake. */
export function shakeOffset(effects) {
  if (effects.shake <= 0.1) return { x: 0, y: 0 };
  const s = effects.shake;
  return {
    x: (effects.random() * 2 - 1) * s,
    y: (effects.random() * 2 - 1) * s * 0.7,
  };
}
