// Keyboard and pointer input. Held keys turn the selected ring at the game's
// own gentle pace; one-shot presses (begin, breathe, restart, select a ring)
// are queued as bit flags and taken once by the loop, so a press between two
// frames is never lost and never counted twice. Dragging a ring turns it by
// the pointer's angle around the dial — the slowest, most direct way to play.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_NEXT_RING = 2;
export const ACTION_BREATH = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const NEXT_RING = new Set(['Tab', 'KeyR']);
const DIGITS = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4']);

export function createInput(target, world) {
  let left = false;
  let right = false;
  let actions = 0;
  let dragging = false;
  let dragAngle = 0;
  let dragDelta = 0;

  function angleOf(event) {
    const rect = target.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    const dial = world.dial();
    return { angle: Math.atan2(y - dial.y, x - dial.x), x, y };
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (NEXT_RING.has(event.code)) {
      if (!event.repeat) actions |= ACTION_NEXT_RING;
      event.preventDefault();
    } else if (DIGITS.has(event.code)) {
      const index = Number.parseInt(event.code.slice(-1), 10) - 1;
      world.state.selected = index;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
    dragDelta = 0;
  });

  target.addEventListener('pointerdown', (event) => {
    const { angle, x, y } = angleOf(event);
    const ring = world.ringAt(x, y);
    if (ring >= 0) {
      world.state.selected = ring;
      dragging = true;
      dragAngle = angle;
      dragDelta = 0;
      target.setPointerCapture(event.pointerId);
    } else {
      actions |= ACTION_CONFIRM;
    }
  });
  target.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const { angle } = angleOf(event);
    let delta = angle - dragAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    dragDelta += delta;
    dragAngle = angle;
  });
  target.addEventListener('pointerup', () => {
    dragging = false;
    dragDelta = 0;
  });
  target.addEventListener('pointercancel', () => {
    dragging = false;
    dragDelta = 0;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** Radians the pointer has dragged the selected ring since the last call. */
    takeDrag() {
      const taken = dragDelta;
      dragDelta = 0;
      return taken;
    },
    isDragging() {
      return dragging;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
