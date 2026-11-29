// Everything the eye sees: the volcano arena, the two fighters drawn as
// vector characters with a pose per state, the projectiles, the sparks, and
// the HUD — health bars, timer, round pips, meter and announcements.
import { FIELD, FIGHTERS, FONT, PALETTE, ROUND_TIME } from './config.js';
import { attackPhase, STATE_ATTACK, STATE_BLOCK, STATE_BLOCKSTUN, STATE_DOWN, STATE_HIT, STATE_JUMP, STATE_WALK, STATE_WIN } from './fighter.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';
import { shakeOffset } from './effects.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Round a rectangle path. */
function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawSky(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(0.55, PALETTE.skyMid);
  gradient.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // A huge low ember sun.
  const sunY = 190 + Math.sin(time * 0.1) * 4;
  const glow = ctx.createRadialGradient(640, sunY, 10, 640, sunY, 260);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.9)');
  glow.addColorStop(0.35, 'rgba(255, 120, 40, 0.45)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(340, sunY - 260, 600, 520);
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(640, sunY, 52, 0, Math.PI * 2);
  ctx.fill();
  // Far and near mountain ridges.
  ctx.fillStyle = PALETTE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(180, 300); ctx.lineTo(330, 470); ctx.lineTo(520, 260);
  ctx.lineTo(700, 480); ctx.lineTo(880, 310); ctx.lineTo(1040, 470);
  ctx.lineTo(1180, 340); ctx.lineTo(1280, 470); ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, 580);
  ctx.lineTo(240, 420); ctx.lineTo(430, 560); ctx.lineTo(640, 400);
  ctx.lineTo(860, 570); ctx.lineTo(1060, 430); ctx.lineTo(1280, 560);
  ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
}

function drawArena(ctx, time) {
  // The fighting platform and the lava river below it.
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 14);
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY + 14, FIELD.width, FIELD.height - FIELD.groundY - 14);
  ctx.strokeStyle = 'rgba(255, 120, 50, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY + 14);
  ctx.lineTo(FIELD.width, FIELD.groundY + 14);
  ctx.stroke();
  // Stone seams on the platform.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 90; x < FIELD.width; x += 170) {
    ctx.beginPath(); ctx.moveTo(x, FIELD.groundY + 16); ctx.lineTo(x - 14, FIELD.height); ctx.stroke();
  }
  // Lava glow pulsing under the platform edge.
  const pulse = 0.55 + Math.sin(time * 2.2) * 0.15;
  const lava = ctx.createLinearGradient(0, FIELD.groundY + 14, 0, FIELD.height);
  lava.addColorStop(0, `rgba(255, 90, 31, ${pulse})`);
  lava.addColorStop(1, 'rgba(120, 20, 5, 0.9)');
  ctx.fillStyle = lava;
  ctx.fillRect(0, FIELD.groundY + 14, FIELD.width, FIELD.height - FIELD.groundY - 14);
  ctx.fillStyle = '#ffb347';
  for (let x = 60; x < FIELD.width; x += 130) {
    const wobble = Math.sin(time * 1.4 + x) * 6;
    ctx.beginPath();
    ctx.ellipse(x + wobble, FIELD.height - 12, 26, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Torches at both ends of the platform.
  for (const x of [64, FIELD.width - 64]) drawTorch(ctx, x, FIELD.groundY, time);
}

function drawTorch(ctx, x, groundY, time) {
  ctx.fillStyle = '#4a2c1c';
  ctx.fillRect(x - 5, groundY - 74, 10, 74);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x - 8, groundY - 80, 16, 10);
  const flicker = Math.sin(time * 9 + x) * 4 + Math.sin(time * 13 + x * 2) * 3;
  const flame = ctx.createRadialGradient(x, groundY - 96, 2, x, groundY - 96, 30);
  flame.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
  flame.addColorStop(0.5, 'rgba(255, 140, 40, 0.6)');
  flame.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.arc(x, groundY - 96, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffcf7d';
  ctx.beginPath();
  ctx.moveTo(x, groundY - 118 + flicker);
  ctx.quadraticCurveTo(x + 9, groundY - 98, x, groundY - 86);
  ctx.quadraticCurveTo(x - 9, groundY - 98, x, groundY - 118 + flicker);
  ctx.fill();
}

/** Draw Kira, the ember fox: slim, orange, tailed, headband streaming. */
function drawKira(ctx, fighter, time) {
  const h = fighter.def.height;
  const bob = fighter.state === STATE_WALK ? Math.sin(fighter.walkCycle * 0.55) * 3 : Math.sin(time * 3) * 2;
  const flash = fighter.state === STATE_HIT && Math.floor(time * 24) % 2 === 0;
  const phase = attackPhase(fighter);
  ctx.save();
  ctx.translate(fighter.x, fighter.y + bob);
  ctx.scale(fighter.facing, 1);
  if (flash) ctx.filter = 'brightness(1.7)';

  // Tail, streaming behind.
  const tailSway = Math.sin(time * 4 + fighter.x * 0.01) * 8;
  ctx.fillStyle = '#e85d1f';
  ctx.beginPath();
  ctx.moveTo(-14, -h * 0.42);
  ctx.quadraticCurveTo(-58, -h * 0.5 + tailSway, -66, -h * 0.28 + tailSway);
  ctx.quadraticCurveTo(-48, -h * 0.18, -12, -h * 0.3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath();
  ctx.moveTo(-58, -h * 0.42 + tailSway * 0.5);
  ctx.quadraticCurveTo(-66, -h * 0.3 + tailSway, -60, -h * 0.24 + tailSway);
  ctx.quadraticCurveTo(-52, -h * 0.3, -50, -h * 0.4);
  ctx.closePath(); ctx.fill();

  // Legs.
  const step = fighter.state === STATE_WALK ? Math.sin(fighter.walkCycle * 0.55) * 12 : 0;
  const jumping = fighter.state === STATE_JUMP;
  ctx.fillStyle = '#b23c0e';
  roundRect(ctx, -12 + step * 0.4, -h * 0.34, 11, h * 0.34 - (jumping ? 14 : 0), 5); ctx.fill();
  roundRect(ctx, 2 - step * 0.4, -h * 0.34, 11, h * 0.34 - (jumping ? 8 : 0), 5); ctx.fill();

  // Body: slim gi top.
  ctx.fillStyle = '#ff7a2f';
  roundRect(ctx, -16, -h * 0.72, 34, h * 0.42, 12); ctx.fill();
  ctx.fillStyle = '#c94a12';
  ctx.fillRect(-16, -h * 0.44, 34, 6);
  // Belt.
  ctx.fillStyle = '#5b1f0e';
  ctx.fillRect(-16, -h * 0.36, 34, 8);

  // Head with fox ears and snout.
  ctx.fillStyle = '#ff7a2f';
  ctx.beginPath(); ctx.arc(4, -h * 0.84, 17, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-6, -h * 0.84 - 10); ctx.lineTo(-12, -h * 0.84 - 30); ctx.lineTo(2, -h * 0.84 - 18); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(8, -h * 0.84 - 12); ctx.lineTo(14, -h * 0.84 - 32); ctx.lineTo(20, -h * 0.84 - 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(-8, -h * 0.84 - 12); ctx.lineTo(-11, -h * 0.84 - 24); ctx.lineTo(-2, -h * 0.84 - 17); ctx.closePath(); ctx.fill();
  // Snout and eye.
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath(); ctx.ellipse(16, -h * 0.84 + 5, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b0f08';
  ctx.beginPath(); ctx.arc(24, -h * 0.84 + 4, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath(); ctx.arc(8, -h * 0.84 - 2, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c0a05';
  ctx.beginPath(); ctx.arc(9, -h * 0.84 - 2, 1.8, 0, Math.PI * 2); ctx.fill();
  // Headband streaming behind.
  ctx.strokeStyle = '#ff3b30';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-8, -h * 0.84 - 12);
  ctx.quadraticCurveTo(-30, -h * 0.84 - 16 + tailSway, -44, -h * 0.84 - 8 + tailSway);
  ctx.stroke();

  // Arms: pose by state.
  drawKiraArms(ctx, fighter, h, phase);
  ctx.restore();
}

function drawKiraArms(ctx, fighter, h, phase) {
  const guard = { x1: 2, y1: -h * 0.66, x2: 20, y2: -h * 0.56 };
  let front = guard;
  let back = { x1: -12, y1: -h * 0.66, x2: -4, y2: -h * 0.5 };
  if (fighter.state === STATE_ATTACK) {
    if (fighter.attackKind === 'light') {
      front = phase === 'strike'
        ? { x1: 6, y1: -h * 0.66, x2: 62, y2: -h * 0.62 }
        : phase === 'windup'
          ? { x1: 2, y1: -h * 0.66, x2: -6, y2: -h * 0.6 }
          : guard;
    } else if (fighter.attackKind === 'heavy') {
      // Spinning kick: the leg goes out, the arms tuck.
      front = { x1: 2, y1: -h * 0.62, x2: -14, y2: -h * 0.52 };
      back = { x1: -10, y1: -h * 0.62, x2: -24, y2: -h * 0.5 };
      if (phase === 'strike') {
        ctx.fillStyle = '#b23c0e';
        roundRect(ctx, 8, -h * 0.52, 74, 11, 5); ctx.fill();
        ctx.fillStyle = '#ffcf7d';
        ctx.beginPath(); ctx.arc(84, -h * 0.52 + 5, 7, 0, Math.PI * 2); ctx.fill();
      }
      drawArm(ctx, front, '#ff7a2f');
      drawArm(ctx, back, '#c94a12');
      return;
    } else {
      // Fireball cast: both hands forward, palms glowing.
      front = phase === 'strike'
        ? { x1: 4, y1: -h * 0.64, x2: 40, y2: -h * 0.64 }
        : { x1: 2, y1: -h * 0.66, x2: 22, y2: -h * 0.6 };
      back = { x1: -10, y1: -h * 0.66, x2: 30, y2: -h * 0.7 };
    }
  } else if (fighter.state === STATE_BLOCK || fighter.state === STATE_BLOCKSTUN) {
    front = { x1: 0, y1: -h * 0.64, x2: 22, y2: -h * 0.66 };
    back = { x1: -12, y1: -h * 0.64, x2: 18, y2: -h * 0.58 };
  } else if (fighter.state === STATE_WIN) {
    front = { x1: 4, y1: -h * 0.68, x2: 16, y2: -h * 0.98 };
    back = { x1: -10, y1: -h * 0.66, x2: -2, y2: -h * 0.5 };
  }
  drawArm(ctx, back, '#c94a12');
  drawArm(ctx, front, '#ff7a2f');
  if (fighter.state === STATE_ATTACK && fighter.attackKind === 'special' && phase !== 'recover') {
    ctx.fillStyle = 'rgba(255, 180, 80, 0.9)';
    ctx.beginPath(); ctx.arc(front.x2 + 6, front.y2, 10, 0, Math.PI * 2); ctx.fill();
  }
}

function drawArm(ctx, arm, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(arm.x1, arm.y1);
  ctx.lineTo(arm.x2, arm.y2);
  ctx.stroke();
  return true;
}

/** Draw Bram, the stone golem: broad, grey-blue, cracked with lava light. */
function drawBram(ctx, fighter, time) {
  const h = fighter.def.height;
  const bob = fighter.state === STATE_WALK ? Math.sin(fighter.walkCycle * 0.4) * 2 : 0;
  const flash = fighter.state === STATE_HIT && Math.floor(time * 24) % 2 === 0;
  const phase = attackPhase(fighter);
  ctx.save();
  ctx.translate(fighter.x, fighter.y + bob);
  ctx.scale(fighter.facing, 1);
  if (flash) ctx.filter = 'brightness(1.7)';

  // Legs: thick stone pillars.
  const step = fighter.state === STATE_WALK ? Math.sin(fighter.walkCycle * 0.4) * 9 : 0;
  ctx.fillStyle = '#3d5268';
  roundRect(ctx, -20 + step * 0.4, -h * 0.3, 17, h * 0.3, 6); ctx.fill();
  roundRect(ctx, 4 - step * 0.4, -h * 0.3, 17, h * 0.3, 6); ctx.fill();
  ctx.fillStyle = '#5d7a97';
  ctx.fillRect(-20 + step * 0.4, -h * 0.3, 17, 6);
  ctx.fillRect(4 - step * 0.4, -h * 0.3, 17, 6);

  // Body: a broad boulder torso with glowing cracks.
  ctx.fillStyle = '#6b9cc2';
  roundRect(ctx, -30, -h * 0.74, 62, h * 0.46, 16); ctx.fill();
  ctx.fillStyle = '#5d7a97';
  roundRect(ctx, -30, -h * 0.74, 62, 12, 10); ctx.fill();
  // Lava cracks.
  ctx.strokeStyle = '#ff8c2f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-8, -h * 0.7); ctx.lineTo(2, -h * 0.58); ctx.lineTo(-4, -h * 0.44);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16, -h * 0.68); ctx.lineTo(10, -h * 0.52); ctx.lineTo(20, -h * 0.4);
  ctx.stroke();

  // Head: a heavy brow sunk into the shoulders.
  ctx.fillStyle = '#6b9cc2';
  roundRect(ctx, -14, -h * 0.94, 34, 30, 9); ctx.fill();
  ctx.fillStyle = '#3d5a75';
  ctx.fillRect(-14, -h * 0.94, 34, 8);
  // Glowing eyes.
  ctx.fillStyle = '#bfe3ff';
  ctx.beginPath(); ctx.arc(4, -h * 0.94 + 15, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, -h * 0.94 + 15, 3.4, 0, Math.PI * 2); ctx.fill();
  // Stone jaw.
  ctx.fillStyle = '#5d7a97';
  ctx.fillRect(-6, -h * 0.94 + 22, 26, 7);

  drawBramArms(ctx, fighter, h, phase);
  ctx.restore();
}

function drawBramArms(ctx, fighter, h, phase) {
  let front = { x1: 10, y1: -h * 0.66, x2: 26, y2: -h * 0.5 };
  let back = { x1: -22, y1: -h * 0.66, x2: -10, y2: -h * 0.5 };
  if (fighter.state === STATE_ATTACK) {
    if (fighter.attackKind === 'light') {
      front = phase === 'strike'
        ? { x1: 10, y1: -h * 0.66, x2: 66, y2: -h * 0.6 }
        : phase === 'windup'
          ? { x1: 10, y1: -h * 0.66, x2: -8, y2: -h * 0.72 }
          : front;
    } else if (fighter.attackKind === 'heavy') {
      // Quake sweep: the whole arm sweeps low across the ground.
      if (phase === 'strike') {
        ctx.fillStyle = '#3d5268';
        roundRect(ctx, 6, -h * 0.2, 92, 14, 7); ctx.fill();
        ctx.fillStyle = '#6b9cc2';
        ctx.beginPath(); ctx.arc(100, -h * 0.2 + 7, 10, 0, Math.PI * 2); ctx.fill();
      }
      front = { x1: 10, y1: -h * 0.6, x2: 30, y2: -h * 0.3 };
      back = { x1: -22, y1: -h * 0.66, x2: -30, y2: -h * 0.4 };
    } else {
      // Boulder toss: both arms heave overhead, then throw.
      front = phase === 'strike'
        ? { x1: 10, y1: -h * 0.66, x2: 44, y2: -h * 0.78 }
        : { x1: 10, y1: -h * 0.66, x2: 20, y2: -h * 0.9 };
      back = { x1: -22, y1: -h * 0.66, x2: -6, y2: -h * 0.88 };
      if (phase === 'windup') {
        ctx.fillStyle = '#5d7a97';
        ctx.beginPath(); ctx.arc(14, -h * 0.98, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6b9cc2';
        ctx.beginPath(); ctx.arc(14, -h * 0.98, 10, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (fighter.state === STATE_BLOCK || fighter.state === STATE_BLOCKSTUN) {
    front = { x1: 8, y1: -h * 0.64, x2: 30, y2: -h * 0.66 };
    back = { x1: -22, y1: -h * 0.64, x2: 24, y2: -h * 0.56 };
  } else if (fighter.state === STATE_WIN) {
    front = { x1: 10, y1: -h * 0.68, x2: 24, y2: -h * 0.98 };
  }
  // Thick stone arms with big fists.
  ctx.strokeStyle = '#5d7a97';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(back.x1, back.y1); ctx.lineTo(back.x2, back.y2); ctx.stroke();
  ctx.strokeStyle = '#6b9cc2';
  ctx.beginPath(); ctx.moveTo(front.x1, front.y1); ctx.lineTo(front.x2, front.y2); ctx.stroke();
  ctx.fillStyle = '#6b9cc2';
  ctx.beginPath(); ctx.arc(front.x2, front.y2, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d7a97';
  ctx.beginPath(); ctx.arc(back.x2, back.y2, 9, 0, Math.PI * 2); ctx.fill();
}

/** A fighter lying flat after a KO. */
function drawDown(ctx, fighter) {
  const h = fighter.def.height;
  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(fighter.facing, 1);
  ctx.fillStyle = fighter.defId === 'kira' ? '#ff7a2f' : '#6b9cc2';
  roundRect(ctx, -h * 0.42, -26, h * 0.56, 26, 12); ctx.fill();
  ctx.fillStyle = fighter.defId === 'kira' ? '#e85d1f' : '#5d7a97';
  ctx.beginPath(); ctx.arc(h * 0.16, -14, 15, 0, Math.PI * 2); ctx.fill();
  // Dizzy stars.
  ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i < 3; i += 1) {
    const angle = i * 2.1 + 0.5;
    ctx.beginPath();
    ctx.arc(h * 0.16 + Math.cos(angle) * 26, -40 + Math.sin(angle) * 9, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFighter(ctx, fighter, time) {
  if (fighter.state === STATE_DOWN) {
    drawDown(ctx, fighter);
    return;
  }
  if (fighter.defId === 'kira') drawKira(ctx, fighter, time);
  else drawBram(ctx, fighter, time);
  // A soft shadow under the fighter.
  const airHeight = Math.max(0, FIELD.groundY - fighter.y);
  const shadowScale = Math.max(0.4, 1 - airHeight / 500);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.35 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(fighter.x, FIELD.groundY + 8, fighter.def.width * 0.7 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawProjectile(ctx, shot, time) {
  ctx.save();
  ctx.translate(shot.x, shot.y);
  if (shot.kind === 'kira') {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, 'rgba(255, 220, 140, 0.95)');
    glow.addColorStop(0.5, 'rgba(255, 110, 30, 0.7)');
    glow.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7a2f';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 26, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d7a97';
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b9cc2';
    ctx.beginPath(); ctx.arc(-4, -4, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff8c2f';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(4, 2); ctx.lineTo(-2, 10); ctx.stroke();
  }
  ctx.restore();
}

function drawHealthBar(ctx, fighter, x, y, width, alignRight) {
  const ratio = Math.max(0, fighter.health / 100);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, width + 6, 26, 6); ctx.fill();
  const gradient = ctx.createLinearGradient(x, y, x + width, y);
  if (alignRight) {
    gradient.addColorStop(0, '#c81e1e');
    gradient.addColorStop(0.5, '#ff5a2f');
    gradient.addColorStop(1, '#ffd23d');
  } else {
    gradient.addColorStop(0, '#ffd23d');
    gradient.addColorStop(0.5, '#ff5a2f');
    gradient.addColorStop(1, '#c81e1e');
  }
  ctx.fillStyle = '#2b1214';
  roundRect(ctx, x, y, width, 20, 4); ctx.fill();
  ctx.fillStyle = gradient;
  const filled = width * ratio;
  if (alignRight) roundRect(ctx, x + width - filled, y, filled, 20, 4);
  else roundRect(ctx, x, y, filled, 20, 4);
  ctx.fill();
  // Damage ghost: the pale bar shows where the health was a moment ago.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const ghost = width * ratio;
  if (alignRight) ctx.fillRect(x + width - ghost - 2, y, 2, 20);
  else ctx.fillRect(x + ghost, y, 2, 20);
  ctx.restore();
}

function drawMeterBar(ctx, fighter, x, y, width, alignRight) {
  const ratio = fighter.meter / 100;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, width + 4, 12, 5); ctx.fill();
  ctx.fillStyle = '#241a2e';
  roundRect(ctx, x, y, width, 8, 4); ctx.fill();
  if (ratio > 0) {
    const glow = ratio >= 0.5;
    ctx.fillStyle = glow ? '#ffb347' : '#8a6fd6';
    const filled = width * ratio;
    if (alignRight) roundRect(ctx, x + width - filled, y, filled, 8, 4);
    else roundRect(ctx, x, y, filled, 8, 4);
    ctx.fill();
  }
  // Special-ready tick at half meter.
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  const tickX = alignRight ? x + width / 2 : x + width / 2;
  ctx.fillRect(tickX - 1, y - 2, 2, 12);
}

function drawPips(ctx, count, x, y) {
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * 26, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < count ? '#ffd23d' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawHud(ctx, world) {
  const [p1, p2] = world.fighters;
  const barWidth = 460;
  // Names.
  ctx.font = `700 26px ${FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.fillText(`${p1.def.name} — ${p1.def.title}`, 40, 44);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.title} — ${p2.def.name}`, FIELD.width - 40, 44);
  // Health bars drain toward the centre.
  drawHealthBar(ctx, p1, 40, 56, barWidth, false);
  drawHealthBar(ctx, p2, FIELD.width - 40 - barWidth, 56, barWidth, true);
  // Round pips under the bars.
  drawPips(ctx, p1.roundsWon, 46, 100);
  drawPips(ctx, p2.roundsWon, FIELD.width - 46 - 26, 100);
  // Timer in the middle.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.arc(640, 66, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.timer;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 66, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = world.timeLeft <= 10 ? '#ff5a4d' : PALETTE.timer;
  ctx.font = `800 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(world.timeLeft), 640, 78);
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`ROUND ${world.round}`, 640, 116);
  // Meter bars at the bottom corners, with the special's name.
  ctx.textAlign = 'left';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = p1.meter >= 50 ? '#ffb347' : PALETTE.muted;
  ctx.fillText(`H — ${p1.def.specialName} ${p1.meter >= 50 ? 'READY' : ''}`, 40, FIELD.height - 34);
  drawMeterBar(ctx, p1, 40, FIELD.height - 26, 220, false);
  ctx.textAlign = 'right';
  ctx.fillStyle = p2.meter >= 50 ? '#ffb347' : PALETTE.muted;
  ctx.fillText(`${p2.meter >= 50 ? 'READY ' : ''}${p2.def.specialName} — L`, FIELD.width - 40, FIELD.height - 34);
  drawMeterBar(ctx, p2, FIELD.width - 40 - 220, FIELD.height - 26, 220, true);
}

function drawCombo(ctx, fighter, side) {
  if (fighter.combo < 2) return;
  const x = side === 0 ? 120 : FIELD.width - 120;
  const y = 190;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = `900 ${34 + Math.min(14, fighter.combo * 2)}px ${FONT}`;
  ctx.shadowColor = 'rgba(255, 120, 30, 0.8)';
  ctx.shadowBlur = 18;
  ctx.fillText(`${fighter.combo} HITS`, x, y);
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('COMBO', x, y + 26);
  ctx.restore();
}

function bigBanner(ctx, text, subtext, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = color;
  ctx.font = `900 92px ${FONT}`;
  ctx.fillText(text, 640, 330);
  if (subtext) {
    ctx.font = `700 28px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(subtext, 640, 378);
  }
  ctx.restore();
}

function drawTitle(ctx, world, record) {
  ctx.fillStyle = 'rgba(10, 6, 16, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('T W O   P L A Y E R S  ·  O N E   A R E N A', 640, 118);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `900 110px ${FONT}`;
  ctx.shadowColor = 'rgba(255, 90, 31, 0.9)';
  ctx.shadowBlur = 34;
  ctx.fillText('EMBER CLASH', 640, 218);
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `600 24px ${FONT}`;
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Kira the Ember Fox  vs  Bram the Stone Golem — first to 2 rounds', 640, 262);
  ctx.restore();
  // Fighter cards.
  for (const [index, fighter] of world.fighters.entries()) {
    const cardX = index === 0 ? 300 : 980;
    ctx.save();
    ctx.fillStyle = 'rgba(23, 16, 25, 0.85)';
    roundRect(ctx, cardX - 170, 300, 340, 150, 14); ctx.fill();
    ctx.strokeStyle = fighter.def.color;
    ctx.lineWidth = 3;
    roundRect(ctx, cardX - 170, 300, 340, 150, 14); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = fighter.def.color;
    ctx.font = `900 34px ${FONT}`;
    ctx.fillText(fighter.def.name, cardX, 344);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 17px ${FONT}`;
    ctx.fillText(fighter.def.title, cardX, 372);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 16px ${FONT}`;
    const moves = `${fighter.def.lightName} · ${fighter.def.heavyName} · ${fighter.def.specialName}`;
    ctx.fillText(moves, cardX, 402);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 15px ${FONT}`;
    ctx.fillText(index === 0 ? 'P1 — WASD + F / G / H' : 'P2 — Arrows + J / K / L', cardX, 428);
    ctx.restore();
  }
  // Blinking start prompt.
  const blink = Math.floor(performance.now() / 500) % 2 === 0;
  if (blink) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3e0';
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 640, 520);
    ctx.restore();
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `400 16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Block with S / ↓ — blocking eats only chip damage. Meter builds as you fight; H / L spends 50 on a special.', 640, 560);
  if (record && (record.p1Wins + record.p2Wins) > 0) {
    ctx.fillText(`Arena record — Kira ${record.p1Wins} : ${record.p2Wins} Bram`, 640, 588);
  }
  ctx.fillText('M — mute · P — pause', 640, 614);
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 6, 16, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  bigBanner(ctx, 'PAUSED', 'P or Esc to resume · M to mute', PALETTE.text);
}

function drawMatchEnd(ctx, world, record) {
  const winner = world.fighters[world.matchWinner];
  ctx.fillStyle = 'rgba(10, 6, 16, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  bigBanner(ctx, `${winner.def.name} WINS!`, `${winner.def.title} takes the arena ${world.fighters[0].roundsWon} — ${world.fighters[1].roundsWon}`, winner.def.color);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `600 22px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Press ENTER for a rematch', 640, 430);
  if (record) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 17px ${FONT}`;
    ctx.fillText(`Arena record — Kira ${record.p1Wins} : ${record.p2Wins} Bram`, 640, 464);
  }
  ctx.restore();
}

/** Paint one frame. `view` carries the world, effects, screen and record. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let time = 0;

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.floor(FIELD.width * scale * (window.devicePixelRatio || 1));
    canvas.height = Math.floor(FIELD.height * scale * (window.devicePixelRatio || 1));
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }

  function draw(view) {
    time += 1 / 60;
    const { world, effects, screen, record } = view;
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height) / dpr;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    const shake = shakeOffset(effects);
    ctx.save();
    ctx.translate(shake.x, shake.y);

    drawSky(ctx, time);
    drawArena(ctx, time);

    // Drifting embers behind the fighters.
    for (const ember of effects.embers) {
      ctx.fillStyle = `rgba(255, 190, 110, ${ember.alpha})`;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const fighter of world.fighters) drawFighter(ctx, fighter, time);
    for (const shot of world.projectiles) drawProjectile(ctx, shot, time);

    // Sparks, rings and damage numbers.
    for (const spark of effects.sparks) {
      ctx.globalAlpha = Math.max(0, 1 - spark.age / spark.life);
      ctx.fillStyle = spark.color;
      ctx.fillRect(spark.x - spark.size / 2, spark.y - spark.size / 2, spark.size, spark.size);
    }
    ctx.globalAlpha = 1;
    for (const ring of effects.rings) {
      ctx.globalAlpha = Math.max(0, 1 - ring.age / ring.life);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const number of effects.numbers) {
      ctx.globalAlpha = Math.max(0, 1 - number.age / number.life);
      ctx.font = number.big ? `900 34px ${FONT}` : `800 24px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(20, 5, 5, 0.9)';
      ctx.strokeText(number.text, number.x, number.y);
      ctx.fillStyle = number.color;
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 8;
      ctx.fillText(number.text, number.x, number.y);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHud(ctx, world);
      drawCombo(ctx, world.fighters[0], 0);
      drawCombo(ctx, world.fighters[1], 1);
      // Round announcements.
      if (world.phase === PHASE_INTRO) {
        const n = world.phaseFrames < 45 ? `ROUND ${world.round}` : 'FIGHT!';
        bigBanner(ctx, n, '', world.phaseFrames < 45 ? PALETTE.text : '#ffd23d');
      } else if (world.phase === PHASE_ROUND_END && world.winner !== null) {
        const winner = world.fighters[world.winner];
        const text = world.matchWinner !== null ? '' : (world.fighters[0].health <= 0 || world.fighters[1].health <= 0 ? 'K.O.!' : 'TIME UP');
        if (text) bigBanner(ctx, text, `${winner.def.name} takes round ${world.round}`, PALETTE.ko);
      } else if (world.phase === PHASE_ROUND_END && world.winner === null) {
        bigBanner(ctx, 'DRAW', 'The round replays', PALETTE.text);
      }
      if (screen === SCREEN_PAUSED) drawPaused(ctx);
    }
    if (screen === SCREEN_TITLE) drawTitle(ctx, world, record);
    if (screen === SCREEN_OVER) drawMatchEnd(ctx, world, record);

    ctx.restore();

    // KO flash over everything.
    if (effects.flash > 0.01) {
      ctx.fillStyle = effects.flashColor;
      ctx.globalAlpha = Math.min(0.85, effects.flash);
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    }
  }

  return { draw, resize };
}
