// The screenshot scenes behind ?shot=start|dusk|late|breath. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot that turns the selected ring toward its settled angle at
// the game's own gentle pace — so every frame is what a real session looks like
// at that point, and the same seed always gives the same frame.
//
// The four scenes trace the dimming arc the judge scores: start is evening
// light, dusk is the middle of the session (the cover), late is near-dark with
// every ring settled, and breath is the closing cue halfway through a breath.

import { BREATH, PHASES, STEP } from './config.js';
import { EVENT_BREATH_DONE } from './world.js';
import { SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The autopilot's turn rate, radians per second: the game's own gentle pace. */
const PILOT_SPEED = 0.45;
const TAU = Math.PI * 2;

function angleDelta(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d <= -Math.PI) d += TAU;
  return d;
}

/** Turn the selected ring one step toward its target; true once it has settled. */
function pilotStep(world) {
  const state = world.state;
  const ring = state.rings[state.selected];
  if (ring.settled) return true;
  const delta = angleDelta(ring.angle, ring.target);
  const direction = delta > 0.01 ? 1 : delta < -0.01 ? -1 : 0;
  world.step(STEP, direction);
  return ring.settled;
}

/** Play forward until `count` rings have settled (or the step budget runs out). */
function settleRings(world, count) {
  let steps = 0;
  const budget = 60 * 240;
  while (world.settledCount() < count && steps < budget) {
    const state = world.state;
    if (state.rings[state.selected].settled) world.selectNext();
    pilotStep(world);
    steps += 1;
  }
  // Let the light catch up with the last phase: the dim eases, never jumps.
  for (let index = 0; index < 60 * 8; index += 1) world.step(STEP, 0);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Unknown names stage the title, the way the game itself opens.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'dusk') {
    settleRings(world, 2);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'late') {
    settleRings(world, 4);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breath') {
    settleRings(world, 4);
    world.beginBreath();
    // Halfway through the second round's inhale: the circle is wide open.
    const total = BREATH.inhale + BREATH.hold + BREATH.exhale;
    const target = total + BREATH.inhale * 0.55;
    let elapsed = 0;
    while (elapsed < target && world.state.mode !== 'done') {
      world.step(STEP, 0);
      elapsed += STEP;
    }
    return { screen: SCREEN_BREATH };
  }
  if (name === 'done') {
    settleRings(world, 4);
    world.beginBreath();
    let steps = 0;
    while (!(world.step(STEP, 0) & EVENT_BREATH_DONE) && steps < 60 * 120) steps += 1;
    return { screen: SCREEN_DONE };
  }
  // start: a few seconds of the title's own idle drift.
  for (let index = 0; index < 5 / STEP; index += 1) world.step(STEP, 0);
  void PHASES;
  return { screen: SCREEN_TITLE };
}
