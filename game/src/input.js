// Keyboard (and mouse) input for both fighters on one keyboard, plus the
// menu keys. P1 plays on WASD + F/G/H, P2 on the arrows + J/K/L, so neither
// hand ever reaches across the other.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MENU = 'menu';

/** The keys each fighter uses: [left, right, jump, block, light, heavy, special]. */
const PLAYER_KEYS = [
  {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
  },
  {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    light: 'KeyJ', heavy: 'KeyK', special: 'KeyL',
  },
];

const MENU_KEYS = {
  confirm: ['Enter', 'Space', 'NumpadEnter'],
  pause: ['KeyP', 'Escape'],
  menu: ['KeyM'],
};

/** A fresh input frame: held directions plus the attacks pressed this frame. */
export function emptyFrame() {
  return {
    left: false, right: false, jump: false, block: false,
    light: false, heavy: false, special: false,
  };
}

/**
 * Track the keyboard and answer, every frame, what each fighter is doing.
 * Attacks are edge-triggered (pressed this frame only); movement is level.
 */
export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const listeners = [];
  let confirmPressed = false;
  let pausePressed = false;
  let menuPressed = false;
  let anyKeyPressed = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault();
    held.add(code);
    pressed.add(code);
    anyKeyPressed = true;
    if (MENU_KEYS.confirm.includes(code)) confirmPressed = true;
    if (MENU_KEYS.pause.includes(code)) pausePressed = true;
    if (MENU_KEYS.menu.includes(code)) menuPressed = true;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onBlur() {
    held.clear();
  }

  function onMouseDown() {
    anyKeyPressed = true;
    confirmPressed = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('mousedown', onMouseDown);
  listeners.push(['keydown', onKeyDown], ['keyup', onKeyUp], ['blur', onBlur], ['mousedown', onMouseDown]);

  function frameFor(playerIndex) {
    const keys = PLAYER_KEYS[playerIndex];
    const frame = emptyFrame();
    frame.left = held.has(keys.left);
    frame.right = held.has(keys.right);
    frame.jump = held.has(keys.jump);
    frame.block = held.has(keys.block);
    frame.light = pressed.has(keys.light);
    frame.heavy = pressed.has(keys.heavy);
    frame.special = pressed.has(keys.special);
    return frame;
  }

  return {
    /** Both fighters' frames for this tick, plus the menu actions pressed. */
    poll() {
      const out = {
        players: [frameFor(0), frameFor(1)],
        confirm: confirmPressed,
        pause: pausePressed,
        menu: menuPressed,
        anyKey: anyKeyPressed,
      };
      pressed.clear();
      confirmPressed = false;
      pausePressed = false;
      menuPressed = false;
      anyKeyPressed = false;
      return out;
    },
    /** True while the named menu action's key is held down. */
    held(code) {
      return held.has(code);
    },
    destroy() {
      for (const [type, fn] of listeners) window.removeEventListener(type, fn);
    },
  };
}

/** Human-readable control lines for the title screen and the help panel. */
export const CONTROL_LINES = [
  { player: 0, keys: 'A / D move · W jump · S block · F jab · G spin kick · H fireball' },
  { player: 1, keys: '← / → move · ↑ jump · ↓ block · J fist · K sweep · L boulder' },
];
