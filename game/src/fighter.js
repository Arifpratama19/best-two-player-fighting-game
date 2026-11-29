// One fighter: its body, its state machine and its moveset. A fighter is
// always in exactly one state — idle, walk, jump, attack, block, hit,
// blockstun, down (KO'd) or win — and the world asks it what it is doing.
import { FIELD, FIGHTERS, HEALTH, METER_MAX, MOVES, PHYSICS, SPECIAL_COST } from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_ATTACK = 'attack';
export const STATE_BLOCK = 'block';
export const STATE_HIT = 'hit';
export const STATE_BLOCKSTUN = 'blockstun';
export const STATE_DOWN = 'down';
export const STATE_WIN = 'win';

/** A fighter starts on its mark, facing the other fighter. */
export function createFighter(defId, x, facing) {
  const def = FIGHTERS[defId];
  return {
    defId,
    def,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing,
    state: STATE_IDLE,
    stateFrames: 0,
    attackKind: null,
    attackHasHit: false,
    health: HEALTH,
    meter: 0,
    roundsWon: 0,
    onGround: true,
    walkCycle: 0,
    combo: 0,
    comboTimer: 0,
  };
}

/** The fighter's body box, used for being hit and for stage bounds. */
export function hurtbox(fighter) {
  const half = fighter.def.width / 2;
  const height = fighter.state === STATE_DOWN ? fighter.def.height * 0.32 : fighter.def.height;
  return {
    x: fighter.x - half,
    y: fighter.y - height,
    width: fighter.def.width,
    height,
  };
}

/**
 * The live attack box, or null when this fighter is not in an active attack
 * frame. Reach is measured from the fighter's front edge.
 */
export function attackBox(fighter) {
  if (fighter.state !== STATE_ATTACK || !fighter.attackKind) return null;
  // A special looses a projectile instead of swinging: it has no melee box.
  if (fighter.attackKind === 'special') return null;
  const move = MOVES[fighter.attackKind];
  const frame = fighter.stateFrames;
  if (frame < move.startup || frame >= move.startup + move.active) return null;
  const reach = fighter.defId === 'bram' && fighter.attackKind === 'heavy'
    ? move.range + 26
    : move.range;
  const front = fighter.x + fighter.facing * (fighter.def.width / 2);
  return {
    x: fighter.facing === 1 ? front : front - reach,
    y: fighter.y - fighter.def.height * 0.82,
    width: reach,
    height: fighter.def.height * 0.62,
  };
}

/** True while the fighter cannot act: mid-attack, stunned, down or winning. */
export function isBusy(fighter) {
  return fighter.state === STATE_ATTACK
    || fighter.state === STATE_HIT
    || fighter.state === STATE_BLOCKSTUN
    || fighter.state === STATE_DOWN
    || fighter.state === STATE_WIN;
}

/** Frames left in the current attack, for the renderer to pose the limbs. */
export function attackPhase(fighter) {
  if (fighter.state !== STATE_ATTACK) return null;
  const move = MOVES[fighter.attackKind];
  const frame = fighter.stateFrames;
  if (frame < move.startup) return 'windup';
  if (frame < move.startup + move.active) return 'strike';
  return 'recover';
}

/** Put the fighter into a state, resetting its frame counter. */
export function setState(fighter, state) {
  fighter.state = state;
  fighter.stateFrames = 0;
  if (state !== STATE_ATTACK) fighter.attackKind = null;
}

/** Start an attack of the named kind, if the meter allows a special. */
export function startAttack(fighter, kind) {
  if (kind === 'special') {
    if (fighter.meter < SPECIAL_COST) return false;
    fighter.meter -= SPECIAL_COST;
  }
  fighter.attackKind = kind;
  fighter.attackHasHit = false;
  setState(fighter, STATE_ATTACK);
  return true;
}

/** Take a hit: lose health, fly back, and freeze in hitstun. */
export function takeHit(fighter, damage, knockback, hitstun, fromX) {
  fighter.health = Math.max(0, fighter.health - damage);
  const direction = fighter.x >= fromX ? 1 : -1;
  fighter.vx = direction * knockback;
  if (fighter.health <= 0) {
    fighter.vx = direction * knockback * 0.7;
    setState(fighter, STATE_DOWN);
  } else {
    fighter.hitstun = hitstun;
    fighter.state = STATE_HIT;
    fighter.stateFrames = 0;
  }
}

/** Take a blocked hit: chip damage and a short blockstun, no knockback. */
export function takeBlock(fighter, damage, blockstun, fromX) {
  fighter.health = Math.max(0, fighter.health - damage);
  const direction = fighter.x >= fromX ? 1 : -1;
  fighter.vx = direction * 60;
  fighter.state = STATE_BLOCKSTUN;
  fighter.stateFrames = 0;
  fighter.blockstun = blockstun;
  if (fighter.health <= 0) setState(fighter, STATE_DOWN);
}

/** Gain meter, capped at the max. */
export function gainMeter(fighter, amount) {
  fighter.meter = Math.min(METER_MAX, fighter.meter + amount);
}

/** Reset a fighter for a new round, keeping its rounds won. */
export function resetForRound(fighter, x, facing) {
  fighter.x = x;
  fighter.y = FIELD.groundY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.health = HEALTH;
  fighter.meter = Math.min(fighter.meter, 50);
  fighter.attackKind = null;
  fighter.attackHasHit = false;
  fighter.combo = 0;
  fighter.comboTimer = 0;
  setState(fighter, STATE_IDLE);
}

/**
 * Advance one fighter one fixed step from its input frame. The world calls
 * this before resolving hits, so an attack started here can land this step.
 */
export function stepFighter(fighter, input, opponent) {
  fighter.stateFrames += 1;

  // Face the opponent whenever free to turn.
  if (!isBusy(fighter)) {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  switch (fighter.state) {
    case STATE_DOWN:
    case STATE_WIN:
      break;
    case STATE_ATTACK: {
      const move = MOVES[fighter.attackKind];
      if (fighter.stateFrames >= move.startup + move.active + move.recovery) {
        setState(fighter, STATE_IDLE);
      }
      break;
    }
    case STATE_HIT: {
      if (fighter.stateFrames >= (fighter.hitstun ?? 14)) setState(fighter, STATE_IDLE);
      break;
    }
    case STATE_BLOCKSTUN: {
      if (fighter.stateFrames >= (fighter.blockstun ?? 10)) setState(fighter, STATE_IDLE);
      break;
    }
    case STATE_BLOCK: {
      if (!input.block || !fighter.onGround) setState(fighter, STATE_IDLE);
      break;
    }
    default: {
      // Idle, walk and jump: free to move and to start a move.
      if (input.block && fighter.onGround) {
        setState(fighter, STATE_BLOCK);
        break;
      }
      if (input.light) { startAttack(fighter, 'light'); break; }
      if (input.heavy) { startAttack(fighter, 'heavy'); break; }
      if (input.special) { startAttack(fighter, 'special'); break; }
      if (input.jump && fighter.onGround) {
        fighter.vy = -fighter.def.jumpSpeed;
        fighter.onGround = false;
        setState(fighter, STATE_JUMP);
        break;
      }
      const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (direction !== 0 && fighter.onGround) {
        fighter.vx = direction * fighter.def.walkSpeed;
        setState(fighter, STATE_WALK);
        fighter.walkCycle += 1;
      } else if (fighter.onGround) {
        fighter.vx = 0;
        if (fighter.state !== STATE_IDLE) setState(fighter, STATE_IDLE);
      }
      break;
    }
  }

  // Gravity and the ground.
  if (!fighter.onGround) {
    fighter.vy += PHYSICS.gravity * (1 / 60);
    if (fighter.state === STATE_JUMP && fighter.stateFrames > 4 && fighter.onGround) {
      setState(fighter, STATE_IDLE);
    }
  }

  // Air control: a jumping fighter steers a little.
  if (!fighter.onGround && !isBusy(fighter)) {
    const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    fighter.vx += direction * fighter.def.walkSpeed * PHYSICS.airControl * (1 / 60) * 8;
    fighter.vx = Math.max(-fighter.def.walkSpeed, Math.min(fighter.def.walkSpeed, fighter.vx));
  }

  fighter.x += fighter.vx * (1 / 60);
  fighter.y += fighter.vy * (1 / 60);
  if (fighter.y >= FIELD.groundY) {
    fighter.y = FIELD.groundY;
    fighter.vy = 0;
    if (!fighter.onGround) {
      fighter.onGround = true;
      if (fighter.state === STATE_JUMP) setState(fighter, STATE_IDLE);
    }
  }

  // Stay inside the arena and never overlap the opponent's body.
  const half = fighter.def.width / 2;
  fighter.x = Math.max(half + 24, Math.min(FIELD.width - half - 24, fighter.x));
  const other = hurtbox(opponent);
  const mine = hurtbox(fighter);
  if (mine.x < other.x + other.width && mine.x + mine.width > other.x
    && mine.y < other.y + other.height && mine.y + mine.height > other.y) {
    const push = fighter.x < opponent.x ? -1 : 1;
    fighter.x = opponent.x + push * (fighter.def.width / 2 + opponent.def.width / 2 + 2);
    fighter.x = Math.max(half + 24, Math.min(FIELD.width - half - 24, fighter.x));
  }

  // Friction on the ground when not walking.
  if (fighter.onGround && fighter.state !== STATE_WALK) {
    const drag = PHYSICS.groundFriction * (1 / 60);
    if (Math.abs(fighter.vx) <= drag) fighter.vx = 0;
    else fighter.vx -= Math.sign(fighter.vx) * drag;
  }

  if (fighter.comboTimer > 0) {
    fighter.comboTimer -= 1;
    if (fighter.comboTimer === 0) fighter.combo = 0;
  }
}
