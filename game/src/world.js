// The match itself: two fighters, a round clock, projectiles, and the rules
// that turn an attack box touching a body box into damage, knockback, meter
// and a round won. The world steps in fixed 1/60 s ticks and reports what
// happened as events the renderer, effects and sound can play.
import {
  CHIP_SHARE, COMBO_WINDOW, COUNTER_BONUS, FIELD, MOVES, PROJECTILE,
  ROUND_TIME, ROUNDS_TO_WIN, STEP,
} from './config.js';
import { emptyFrame } from './input.js';
import {
  attackBox, createFighter, hurtbox, isBusy, resetForRound, setState,
  STATE_ATTACK, STATE_BLOCK, STATE_DOWN, STATE_WIN, startAttack, stepFighter,
  takeBlock, takeHit,
} from './fighter.js';

export const EVENT_HIT = 'hit';
export const EVENT_BLOCK = 'block';
export const EVENT_COUNTER = 'counter';
export const EVENT_PROJECTILE = 'projectile';
export const EVENT_PROJECTILE_HIT = 'projectile-hit';
export const EVENT_ROUND_START = 'round-start';
export const EVENT_FIGHT = 'fight';
export const EVENT_KO = 'ko';
export const EVENT_TIMEOUT = 'timeout';
export const EVENT_ROUND_END = 'round-end';
export const EVENT_MATCH_END = 'match-end';
export const EVENT_JUMP = 'jump';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'round-end';
export const PHASE_MATCH_END = 'match-end';

/** A fresh match: Kira on the left, Bram on the right, round 1 about to start. */
export function createWorld(random) {
  const world = {
    random,
    fighters: [createFighter('kira', 420, 1), createFighter('bram', 860, -1)],
    projectiles: [],
    phase: PHASE_INTRO,
    phaseFrames: 0,
    round: 1,
    timeLeft: ROUND_TIME,
    timeFrames: 0,
    hitstop: 0,
    winner: null,
    matchWinner: null,
    announcements: [],
    frame: 0,
  };
  return world;
}

/** Both fighters back on their marks for the next round. */
export function resetRound(world) {
  resetForRound(world.fighters[0], 420, 1);
  resetForRound(world.fighters[1], 860, -1);
  world.projectiles = [];
  world.timeLeft = ROUND_TIME;
  world.timeFrames = 0;
  world.hitstop = 0;
  world.winner = null;
  world.phase = PHASE_INTRO;
  world.phaseFrames = 0;
}

/** Start a whole new match, keeping nothing but the fighters' identities. */
export function resetMatch(world) {
  world.fighters[0].roundsWon = 0;
  world.fighters[1].roundsWon = 0;
  world.round = 1;
  world.matchWinner = null;
  resetRound(world);
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x
    && a.y < b.y + b.height && a.y + a.height > b.y;
}

function spawnProjectile(world, owner, kind) {
  const fighter = world.fighters[owner];
  const def = fighter.def;
  world.projectiles.push({
    owner,
    kind,
    x: fighter.x + fighter.facing * (def.width / 2 + 26),
    y: fighter.y - def.height * 0.62,
    vx: fighter.facing * PROJECTILE.speed,
    radius: kind === 'bram' ? 20 : PROJECTILE.radius,
    life: PROJECTILE.life,
    dead: false,
  });
}

/**
 * Resolve one attack landing: block, counter or clean hit, with damage,
 * knockback, meter and combo bookkeeping. Returns the event to play.
 */
function resolveAttack(world, attackerIndex, defender, move, kind) {
  const attacker = world.fighters[attackerIndex];
  const defenderIndex = 1 - attackerIndex;
  const isCounter = defender.state === STATE_ATTACK;
  const damage = Math.round(move.damage * (isCounter ? COUNTER_BONUS : 1));
  const x = defender.x;
  const y = defender.y - defender.def.height * 0.6;
  if (defender.state === STATE_BLOCK && defender.onGround
    && Math.sign(defender.facing) === Math.sign(attacker.x - defender.x)) {
    const chip = Math.max(1, Math.round(damage * CHIP_SHARE));
    takeBlock(defender, chip, move.blockstun, attacker.x);
    attacker.combo = 0;
    return { type: EVENT_BLOCK, attacker: attackerIndex, x, y, damage: chip };
  }
  takeHit(defender, damage, move.knockback, move.hitstun, attacker.x);
  attacker.combo += 1;
  attacker.comboTimer = COMBO_WINDOW;
  // Meter: the attacker earns for landing, the defender a little for taking it.
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  defender.meter = Math.min(100, defender.meter + 5);
  return {
    type: isCounter ? EVENT_COUNTER : EVENT_HIT,
    attacker: attackerIndex,
    defender: defenderIndex,
    x, y, damage, combo: attacker.combo,
  };
}

/** Check a fighter's live attack box against the other fighter's body. */
function resolveMelee(world, attackerIndex, events) {
  const attacker = world.fighters[attackerIndex];
  const defender = world.fighters[1 - attackerIndex];
  if (attacker.attackHasHit || defender.state === STATE_DOWN) return;
  const box = attackBox(attacker);
  if (!box) return;
  const body = hurtbox(defender);
  if (!boxesOverlap(box, body)) return;
  attacker.attackHasHit = true;
  const move = MOVES[attacker.attackKind];
  const event = resolveAttack(world, attackerIndex, defender, move, attacker.attackKind);
  world.hitstop = Math.max(world.hitstop, move.hitstop);
  events.push(event);
  if (defender.health <= 0) events.push(endRound(world, attackerIndex, EVENT_KO));
}

/** Move projectiles and check them against the fighter they did not come from. */
function resolveProjectiles(world, events) {
  for (const shot of world.projectiles) {
    if (shot.dead) continue;
    shot.x += shot.vx * STEP;
    shot.life -= STEP;
    if (shot.life <= 0 || shot.x < -40 || shot.x > FIELD.width + 40) {
      shot.dead = true;
      continue;
    }
    const target = world.fighters[1 - shot.owner];
    if (target.state === STATE_DOWN) continue;
    const body = hurtbox(target);
    const box = { x: shot.x - shot.radius, y: shot.y - shot.radius, width: shot.radius * 2, height: shot.radius * 2 };
    if (!boxesOverlap(box, body)) continue;
    shot.dead = true;
    const move = MOVES.special;
    const event = resolveAttack(world, shot.owner, target, move, 'special');
    event.type = EVENT_PROJECTILE_HIT;
    world.hitstop = Math.max(world.hitstop, move.hitstop);
    events.push(event);
    if (target.health <= 0) events.push(endRound(world, shot.owner, EVENT_KO));
  }
  world.projectiles = world.projectiles.filter((shot) => !shot.dead);
}

/** A round is over: name the winner, count the round, and set the phase. */
function endRound(world, winnerIndex, reason) {
  const winner = world.fighters[winnerIndex];
  const loser = world.fighters[1 - winnerIndex];
  world.winner = winnerIndex;
  if (reason === EVENT_KO) {
    setState(loser, STATE_DOWN);
  }
  winner.roundsWon += 1;
  world.phase = PHASE_ROUND_END;
  world.phaseFrames = 0;
  const matchOver = winner.roundsWon >= ROUNDS_TO_WIN;
  return {
    type: reason,
    winner: winnerIndex,
    matchOver,
    rounds: [world.fighters[0].roundsWon, world.fighters[1].roundsWon],
  };
}

/**
 * Step the whole match one tick. `inputs` is [p1Frame, p2Frame] from input.js.
 * Returns the events of this tick, in order.
 */
export function stepWorld(world, inputs) {
  const events = [];
  world.frame += 1;

  // Hit-stop freezes the fighters but the clock keeps its own time.
  if (world.hitstop > 0) {
    world.hitstop -= STEP;
    return events;
  }

  switch (world.phase) {
    case PHASE_INTRO: {
      world.phaseFrames += 1;
      if (world.phaseFrames === 1) events.push({ type: EVENT_ROUND_START, round: world.round });
      // Fighters idle on their marks; the bell rings after a short beat.
      if (world.phaseFrames >= 90) {
        world.phase = PHASE_FIGHT;
        world.phaseFrames = 0;
        events.push({ type: EVENT_FIGHT, round: world.round });
      }
      return events;
    }
    case PHASE_ROUND_END: {
      // The fighters still settle: a body KO'd mid-jump falls to the ground.
      stepFighter(world.fighters[0], emptyFrame(), world.fighters[1]);
      stepFighter(world.fighters[1], emptyFrame(), world.fighters[0]);
      world.phaseFrames += 1;
      // A drawn round names no winner: it simply replays after the beat.
      if (world.winner !== null) {
        const winner = world.fighters[world.winner];
        if (world.phaseFrames === 1 && winner.roundsWon >= ROUNDS_TO_WIN) {
          world.phase = PHASE_MATCH_END;
          world.phaseFrames = 0;
          world.matchWinner = world.winner;
          setState(winner, STATE_WIN);
          events.push({ type: EVENT_MATCH_END, winner: world.winner });
          return events;
        }
      }
      if (world.phaseFrames >= 150) {
        world.round += 1;
        resetRound(world);
        events.push({ type: EVENT_ROUND_START, round: world.round });
      }
      return events;
    }
    case PHASE_MATCH_END: {
      stepFighter(world.fighters[0], emptyFrame(), world.fighters[1]);
      stepFighter(world.fighters[1], emptyFrame(), world.fighters[0]);
      world.phaseFrames += 1;
      return events;
    }
    default:
      break;
  }

  // PHASE_FIGHT: the clock runs and the fighters play.
  world.timeFrames += 1;
  const secondsLeft = ROUND_TIME - Math.floor(world.timeFrames / 60);
  if (secondsLeft !== world.timeLeft) {
    world.timeLeft = Math.max(0, secondsLeft);
    if (world.timeLeft === 0) {
      const [a, b] = world.fighters;
      if (a.health === b.health) {
        // A drawn round replays: nobody scores, the clock resets.
        events.push({ type: EVENT_TIMEOUT, winner: null, draw: true });
        world.phase = PHASE_ROUND_END;
        world.phaseFrames = 0;
        world.winner = null;
        return events;
      }
      const winnerIndex = a.health > b.health ? 0 : 1;
      events.push(endRound(world, winnerIndex, EVENT_TIMEOUT));
      return events;
    }
  }

  // Jump sound hook: a fighter that just left the ground.
  for (let i = 0; i < 2; i += 1) {
    if (inputs[i].jump && world.fighters[i].onGround && !isBusy(world.fighters[i])) {
      events.push({ type: EVENT_JUMP, player: i });
    }
  }

  stepFighter(world.fighters[0], inputs[0], world.fighters[1]);
  stepFighter(world.fighters[1], inputs[1], world.fighters[0]);

  // A special that just reached its active frames looses its projectile.
  for (let i = 0; i < 2; i += 1) {
    const fighter = world.fighters[i];
    if (fighter.state === STATE_ATTACK && fighter.attackKind === 'special'
      && fighter.stateFrames === MOVES.special.startup && !fighter.attackHasHit) {
      fighter.attackHasHit = true;
      spawnProjectile(world, i, fighter.defId);
      events.push({ type: EVENT_PROJECTILE, player: i, x: fighter.x, y: fighter.y - fighter.def.height * 0.6 });
    }
  }

  resolveMelee(world, 0, events);
  resolveMelee(world, 1, events);
  resolveProjectiles(world, events);
  return events;
}
