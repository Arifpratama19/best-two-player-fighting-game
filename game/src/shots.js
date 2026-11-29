// The screenshot scenes behind ?shot=start|play|clash|end. Each one plays
// the real rules forward from a fresh world, steered by a simple autopilot
// (close in, strike in range, block sometimes, throw a special when the
// meter is full), so the frame is what a real game looks like and the same
// seed always gives the same frame.
import { emptyFrame } from './input.js';
import { EVENT_COUNTER, EVENT_HIT, EVENT_KO, EVENT_PROJECTILE, PHASE_FIGHT, resetMatch, stepWorld } from './world.js';

const START_FRAMES = 40;
const PLAY_MAX_FRAMES = 60 * 14;
const CLASH_MAX_FRAMES = 60 * 20;
const END_MAX_FRAMES = 60 * 40;

/**
 * What one fighter does this tick: chase, strike in range, block sometimes,
 * jump rarely, and spend a full meter on a special from mid-range.
 */
export function autopilot(world, index) {
  const me = world.fighters[index];
  const foe = world.fighters[1 - index];
  const frame = emptyFrame();
  const random = world.random;
  const distance = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';

  // A projectile is coming and close: jump it, or block it.
  for (const shot of world.projectiles) {
    if (shot.owner !== index && Math.abs(shot.x - me.x) < 190 && me.onGround) {
      if (random() < 0.45) frame.jump = true;
      else frame.block = true;
      return frame;
    }
  }
  // The foe is winding up point-blank: sometimes hold block.
  if (foe.state === 'attack' && distance < 170 && random() < 0.3) {
    frame.block = true;
    return frame;
  }
  // Mid-range with a full meter: spend it on a special.
  if (me.meter >= 50 && distance > 220 && random() < 0.3) {
    frame.special = true;
    return frame;
  }
  // In range: strike — mostly jabs, sometimes the heavy — but not every
  // tick: step back, wait or block too, so clean hits happen as well as trades.
  // A foe left reeling gets pressed: that is how combos happen.
  if (foe.state === 'hit' || foe.state === 'blockstun') {
    frame.light = true;
    return frame;
  }
  if (distance < 150) {
    const roll = random();
    if (roll < 0.3) frame.light = true;
    else if (roll < 0.4) frame.heavy = true;
    else if (roll < 0.52) frame.block = true;
    else if (roll < 0.62) frame[foe.x > me.x ? 'left' : 'right'] = true;
    else if (roll < 0.78) { /* wait: a gap a whiffed attack can be punished in */ }
    else frame[toward] = true;
    return frame;
  }
  // Out of range: close in, with the odd hop.
  frame[toward] = true;
  if (random() < 0.012 && me.onGround) frame.jump = true;
  return frame;
}

/** Run the world forward until `stop` says the scene is staged. */
function runUntil(world, maxFrames, stop, collect) {
  for (let i = 0; i < maxFrames; i += 1) {
    const events = stepWorld(world, [autopilot(world, 0), autopilot(world, 1)]);
    if (collect) collect.push(...events);
    if (stop(world, events, i)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it, plus
 * the events of the final beat so the screenshot shows their sparks.
 * start: the title pose. play: mid-fight, just after a hit landed.
 * clash: both specials in the air at once. end: the KO banner over a
 * fallen fighter. Any other name is start.
 */
export function stageShot(name, world) {
  const staged = [];
  resetMatch(world);
  if (name !== 'play' && name !== 'clash' && name !== 'end') {
    for (let i = 0; i < START_FRAMES; i += 1) {
      stepWorld(world, [emptyFrame(), emptyFrame()]);
    }
    return { screen: 'title', events: staged };
  }
  // Every fight scene starts past the intro bell.
  runUntil(world, 60 * 3, (w) => w.phase === PHASE_FIGHT);
  if (name === 'play') {
    // Stop a few frames after the first clean hit, sparks still flying.
    let afterHit = -1;
    runUntil(world, PLAY_MAX_FRAMES, (w, events, i) => {
      if (afterHit < 0 && events.some((e) => e.type === EVENT_HIT)) afterHit = i;
      return afterHit >= 0 && i >= afterHit + 6;
    }, staged);
    // One decisive hit reads cleanly: replay only its last one.
    return { screen: 'play', events: staged.filter((e) => e.type === EVENT_HIT || e.type === EVENT_COUNTER).slice(-1) };
  }
  if (name === 'clash') {
    // Both fighters throw their special in the same beat.
    let thrown = 0;
    runUntil(world, CLASH_MAX_FRAMES, (w, events) => {
      thrown += events.filter((e) => e.type === EVENT_PROJECTILE).length;
      return thrown >= 2 && w.projectiles.length >= 2;
    }, staged);
    return { screen: 'play', events: staged.filter((e) => e.type === EVENT_PROJECTILE).slice(-2) };
  }
  // end: wear Bram down to a sliver, then let the KO land for real.
  world.fighters[1].health = 9;
  world.fighters[0].meter = 100;
  let koAt = -1;
  runUntil(world, END_MAX_FRAMES, (w, events, i) => {
    if (koAt < 0 && events.some((e) => e.type === EVENT_KO)) koAt = i;
    return koAt >= 0 && i >= koAt + 42;
  }, staged);
  return { screen: 'play', events: staged.filter((e) => e.type === EVENT_KO).slice(-1) };
}
