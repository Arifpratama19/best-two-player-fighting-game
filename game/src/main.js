// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), effects
// and sound play off the world's events, and the renderer paints what is
// there. The game moves between four screens: title, play, paused and over.
//
// ?seed=N fixes the autopilot and ember pattern. ?shot=start|play|clash|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { RECORD_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createEffects, addDamageNumber, addFlash, addShake, addSlowmo, addSparks, stepEffects } from './effects.js';
import { createInput, emptyFrame } from './input.js';
import { createWorld, EVENT_BLOCK, EVENT_COUNTER, EVENT_FIGHT, EVENT_HIT, EVENT_JUMP, EVENT_KO, EVENT_MATCH_END, EVENT_PROJECTILE, EVENT_PROJECTILE_HIT, EVENT_ROUND_START, EVENT_TIMEOUT, PHASE_MATCH_END, resetMatch, stepWorld } from './world.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const effects = createEffects(createRandom(seed + 7919));
const renderer = createRenderer(canvas);
const input = createInput();
const audio = createAudio();

let screen = SCREEN_TITLE;
let overTimer = 0;
let lastTime = performance.now();
let accumulator = 0;

function readRecord() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECORD_KEY) ?? 'null');
    if (parsed && typeof parsed.p1Wins === 'number') return parsed;
  } catch {
    // Storage can be off: the record then lasts this visit only.
  }
  return { p1Wins: 0, p2Wins: 0 };
}

function saveRecord(record) {
  try {
    window.localStorage.setItem(RECORD_KEY, JSON.stringify(record));
  } catch {
    // Private windows: ignore.
  }
}

let record = readRecord();

function setStatus(text) {
  if (status) status.textContent = text;
}

/** Turn one world event into sparks, numbers, shake and sound. */
function playEvent(event) {
  const [p1, p2] = world.fighters;
  switch (event.type) {
    case EVENT_HIT: {
      const color = event.attacker === 0 ? '#ffb347' : '#bfe3ff';
      addSparks(effects, event.x, event.y, color, 16, 1);
      addDamageNumber(effects, event.x, event.y - 30, `-${event.damage}`, '#fff3e0');
      if (event.combo >= 2) {
        addDamageNumber(effects, event.x, event.y - 62, `${event.combo} HITS!`, '#ffd23d', true);
      }
      addShake(effects, event.damage >= 12 ? 9 : 5);
      if (event.damage >= 12) audio.heavy(); else audio.punch();
      break;
    }
    case EVENT_COUNTER: {
      addSparks(effects, event.x, event.y, '#ffd23d', 24, 1.4);
      addDamageNumber(effects, event.x, event.y - 30, `-${event.damage}`, '#ffd23d', true);
      addDamageNumber(effects, event.x, event.y - 64, 'COUNTER!', '#ffd23d', true);
      addShake(effects, 10);
      audio.counter();
      break;
    }
    case EVENT_BLOCK: {
      addSparks(effects, event.x, event.y, '#9fc4e8', 8, 0.6);
      addDamageNumber(effects, event.x, event.y - 30, `-${event.damage}`, '#9fc4e8');
      addShake(effects, 2);
      audio.block();
      break;
    }
    case EVENT_PROJECTILE: {
      audio.fireball();
      addSparks(effects, event.x, event.y - 20, '#ffb347', 6, 0.7);
      break;
    }
    case EVENT_PROJECTILE_HIT: {
      const color = event.attacker === 0 ? '#ffb347' : '#bfe3ff';
      addSparks(effects, event.x, event.y, color, 20, 1.2);
      addDamageNumber(effects, event.x, event.y - 30, `-${event.damage}`, '#fff3e0');
      addShake(effects, 8);
      audio.heavy();
      break;
    }
    case EVENT_JUMP:
      audio.jump();
      break;
    case EVENT_ROUND_START:
      setStatus(`Round ${event.round} — Kira ${p1.roundsWon}, Bram ${p2.roundsWon}`);
      break;
    case EVENT_FIGHT:
      audio.bell();
      setStatus(`Fight! Round ${event.round}`);
      break;
    case EVENT_TIMEOUT:
      audio.bell();
      break;
    case EVENT_KO: {
      const winner = world.fighters[event.winner];
      const loser = world.fighters[1 - event.winner];
      addSparks(effects, loser.x, loser.y - 90, '#ffd23d', 40, 2);
      addFlash(effects, '#ffffff', 0.9);
      addShake(effects, 16);
      addSlowmo(effects, 0.9);
      audio.ko();
      setStatus(`${winner.def.name} takes round ${world.round}`);
      break;
    }
    case EVENT_MATCH_END: {
      const winner = world.fighters[event.winner];
      if (event.winner === 0) record.p1Wins += 1; else record.p2Wins += 1;
      saveRecord(record);
      setStatus(`${winner.def.name} wins the match`);
      overTimer = 75;
      break;
    }
    default:
      break;
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  // Replay the staged beat's events so its sparks and damage numbers show,
  // then settle the frame: no flash, no shake, no slow-motion on a still.
  for (const event of scene.events ?? []) playEvent(event);
  effects.flash = 0;
  effects.shake = 0;
  effects.slowmo = 0;
  // Age the effects in real frame steps so rings and sparks land mid-flight.
  for (let i = 0; i < 7; i += 1) stepEffects(effects, 1 / 60);
  let painted = 0;
  function paint() {
    renderer.draw({ world, effects, screen, record });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function frame(now) {
  const elapsed = Math.min(MAX_FRAME, (now - lastTime) / 1000);
  lastTime = now;
  const polled = input.poll();
  if (polled.anyKey) audio.unlock();

  if (screen === SCREEN_TITLE) {
    if (polled.confirm) {
      audio.select();
      resetMatch(world);
      screen = SCREEN_PLAY;
      setStatus('Round 1 — fight!');
    }
  } else if (screen === SCREEN_PLAY) {
    if (polled.pause) {
      screen = SCREEN_PAUSED;
    } else if (polled.menu) {
      audio.toggleMute();
    } else {
      // KO slow-motion: the world runs at a third of its speed.
      const rate = effects.slowmo > 0 ? 0.33 : 1;
      accumulator += elapsed * rate;
      let steps = 0;
      while (accumulator >= STEP && steps < 5) {
        const events = stepWorld(world, polled.players);
        for (const event of events) playEvent(event);
        accumulator -= STEP;
        steps += 1;
      }
      if (steps === 5) accumulator = 0;
      if (world.phase === PHASE_MATCH_END) {
        if (overTimer > 0) overTimer -= 1;
        else screen = SCREEN_OVER;
      }
    }
  } else if (screen === SCREEN_PAUSED) {
    if (polled.pause || polled.confirm) screen = SCREEN_PLAY;
    if (polled.menu) audio.toggleMute();
  } else if (screen === SCREEN_OVER) {
    if (polled.confirm) {
      audio.select();
      resetMatch(world);
      screen = SCREEN_PLAY;
      setStatus('Round 1 — fight!');
    }
  }

  stepEffects(effects, elapsed);
  renderer.draw({ world, effects, screen, record });
  requestAnimationFrame(frame);
}

renderer.resize();
window.addEventListener('resize', () => renderer.resize());

if (shot) {
  runShot(shot);
} else {
  setStatus('Ember Clash — Kira versus Bram. Press Enter to fight.');
  requestAnimationFrame(frame);
}
