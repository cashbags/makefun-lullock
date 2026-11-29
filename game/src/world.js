// The game's rules and state, with no drawing and no browser in it: four lantern
// rings that turn, moths that settle into their glow-windows, five phases of
// evening, and the closing breathing cue. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react without the world
// knowing about screens or sound. Nothing here allocates after createWorld
// returns, and nothing here keeps a score, a timer or a fail state.

import { BREATH, DIAL, DIM_RATE, FIELD, PHASES, RINGS, SETTLE_EASE, SETTLE_TOLERANCE, SKY, STEP, TURN_SPEED } from './config.js';

export const EVENT_RING_SETTLED = 1;
export const EVENT_PHASE = 2;
export const EVENT_BREATH_DONE = 4;

const TAU = Math.PI * 2;

/** Shortest signed distance from angle a to angle b, in (-PI, PI]. */
function angleDelta(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d <= -Math.PI) d += TAU;
  return d;
}

/** Wrap an angle into [0, TAU). */
function wrap(angle) {
  let a = angle % TAU;
  if (a < 0) a += TAU;
  return a;
}

export function createWorld(random) {
  const rings = [];
  for (let index = 0; index < RINGS.length; index += 1) {
    rings.push({
      angle: random() * TAU,
      target: RINGS[index].target,
      radius: RINGS[index].radius,
      settled: false,
      settleGlow: 0,
    });
  }
  // The rings must not start settled: nudge any that landed within tolerance away.
  for (const ring of rings) {
    if (Math.abs(angleDelta(ring.angle, ring.target)) < SETTLE_TOLERANCE + 0.15) {
      ring.angle = wrap(ring.target + 0.9);
    }
  }

  const stars = [];
  for (let index = 0; index < SKY.stars; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * 420,
      size: 0.6 + random() * 1.6,
      twinkle: random() * TAU,
    });
  }
  const fireflies = [];
  for (let index = 0; index < SKY.fireflies; index += 1) {
    fireflies.push({
      x: 80 + random() * (FIELD.width - 160),
      y: 380 + random() * 260,
      drift: random() * TAU,
      speed: 0.12 + random() * 0.25,
      glow: random() * TAU,
    });
  }
  const hills = [];
  for (let index = 0; index < SKY.hills; index += 1) {
    hills.push({ base: 560 + index * 40, amp: 26 + random() * 30, phase: random() * TAU });
  }

  const state = {
    rings,
    stars,
    fireflies,
    hills,
    /** The ring the player is turning (0 = outer). */
    selected: 0,
    /** Phases completed: 0 at dusk, 4 when the last ring settles. */
    phase: 0,
    /** 0 = full evening light, 1 = last light: eases toward the phase's dim. */
    dim: 0,
    /** Seconds since the session began (drives twinkle and drift only). */
    elapsed: 0,
    /** 'play' | 'breath' | 'done' */
    mode: 'play',
    /** Breathing cue progress, in seconds within the current round. */
    breathTime: 0,
    breathRound: 0,
  };

  function reset() {
    for (let index = 0; index < rings.length; index += 1) {
      rings[index].angle = random() * TAU;
      rings[index].settled = false;
      rings[index].settleGlow = 0;
      if (Math.abs(angleDelta(rings[index].angle, rings[index].target)) < SETTLE_TOLERANCE + 0.15) {
        rings[index].angle = wrap(rings[index].target + 0.9);
      }
    }
    state.selected = 0;
    state.phase = 0;
    state.dim = 0;
    state.elapsed = 0;
    state.mode = 'play';
    state.breathTime = 0;
    state.breathRound = 0;
  }

  /** Turn the selected ring by `direction` (-1, 0, 1) for one fixed step. */
  function turn(direction) {
    if (state.mode !== 'play' || direction === 0) return;
    const ring = rings[state.selected];
    if (ring.settled) return;
    ring.angle = wrap(ring.angle + direction * TURN_SPEED * STEP);
  }

  /** Turn the selected ring by an exact drag amount, in radians. */
  function applyDrag(radians) {
    if (state.mode !== 'play' || radians === 0) return;
    const ring = rings[state.selected];
    if (ring.settled) return;
    ring.angle = wrap(ring.angle + radians);
  }

  /** Settle any ring that has drifted inside tolerance of its target angle. */
  function settle() {
    let events = 0;
    for (const ring of rings) {
      if (ring.settled) continue;
      const delta = angleDelta(ring.angle, ring.target);
      if (Math.abs(delta) <= SETTLE_TOLERANCE) {
        ring.angle = wrap(ring.angle + delta * Math.min(1, SETTLE_EASE * STEP));
        if (Math.abs(angleDelta(ring.angle, ring.target)) < 0.004) {
          ring.angle = ring.target;
          ring.settled = true;
          ring.settleGlow = 1;
          state.phase = Math.min(PHASES.length - 1, state.phase + 1);
          events |= EVENT_RING_SETTLED | EVENT_PHASE;
        }
      }
    }
    return events;
  }

  /** The breath cue: which part of the 4-7-8 cycle we are in, and how far through it. */
  function breathPart() {
    const total = BREATH.inhale + BREATH.hold + BREATH.exhale;
    const t = state.breathTime % total;
    if (t < BREATH.inhale) return { part: 'inhale', at: t / BREATH.inhale };
    if (t < BREATH.inhale + BREATH.hold) return { part: 'hold', at: (t - BREATH.inhale) / BREATH.hold };
    return { part: 'exhale', at: (t - BREATH.inhale - BREATH.hold) / BREATH.exhale };
  }

  function step(dt, direction) {
    state.elapsed += dt;
    let events = 0;
    if (state.mode === 'play') {
      turn(direction);
      events |= settle();
      // The light eases toward the current phase's dim — never a jump.
      const target = PHASES[state.phase].dim;
      state.dim += (target - state.dim) * Math.min(1, DIM_RATE * dt);
      if (Math.abs(target - state.dim) < 0.0004) state.dim = target;
      for (const ring of rings) {
        if (ring.settleGlow > 0) ring.settleGlow = Math.max(0, ring.settleGlow - dt * 0.25);
      }
    } else if (state.mode === 'breath') {
      state.breathTime += dt;
      const total = BREATH.inhale + BREATH.hold + BREATH.exhale;
      if (state.breathTime >= total) {
        state.breathTime -= total;
        state.breathRound += 1;
        if (state.breathRound >= BREATH.rounds) {
          state.mode = 'done';
          events |= EVENT_BREATH_DONE;
        }
      }
      state.dim += (1 - state.dim) * Math.min(1, DIM_RATE * dt);
    }
    return events;
  }

  return {
    state,
    reset,
    turn,
    applyDrag,
    step,
    breathPart,
    /** Move the selection to the next ring that is not settled yet. */
    selectNext() {
      for (let hop = 1; hop <= rings.length; hop += 1) {
        const next = (state.selected + hop) % rings.length;
        if (!rings[next].settled) {
          state.selected = next;
          return;
        }
      }
    },
    /** Begin the closing breathing cue (only once every ring has settled). */
    beginBreath() {
      if (state.mode !== 'play') return false;
      for (const ring of rings) if (!ring.settled) return false;
      state.mode = 'breath';
      state.breathTime = 0;
      state.breathRound = 0;
      return true;
    },
    /** The phase the scene is in, for copy and for the dim target. */
    phase() {
      return PHASES[state.phase];
    },
    settledCount() {
      let count = 0;
      for (const ring of rings) if (ring.settled) count += 1;
      return count;
    },
    /** Where the dial sits, so input can tell which ring a pointer touches. */
    dial() {
      return DIAL;
    },
    /** Which ring, if any, a point on the playfield is over (nearest ring within 26 px). */
    ringAt(x, y) {
      const dx = x - DIAL.x;
      const dy = y - DIAL.y;
      const dist = Math.hypot(dx, dy);
      let best = -1;
      let bestGap = 26;
      for (let index = 0; index < rings.length; index += 1) {
        const gap = Math.abs(dist - rings[index].radius);
        if (gap < bestGap) {
          bestGap = gap;
          best = index;
        }
      }
      return best;
    },
  };
}
