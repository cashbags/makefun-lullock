// Headless logic test for Mothlight's world rules (Node, no browser):
// a full session — settle all four rings with the autopilot, begin the
// breathing cue, run it to the end — must reach 'done' with no score, no
// timer and no fail state anywhere. Run: node scripts/test-world.mjs
import { createRandom } from '../game/src/random.js';
import { createWorld, EVENT_BREATH_DONE, EVENT_RING_SETTLED } from '../game/src/world.js';
import { BREATH, STEP } from '../game/src/config.js';

const TAU = Math.PI * 2;
function angleDelta(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d <= -Math.PI) d += TAU;
  return d;
}

const world = createWorld(createRandom(1));
const state = world.state;
let failures = 0;
function check(name, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failures += 1;
}

check('starts at phase 0, dim 0, mode play', state.phase === 0 && state.dim === 0 && state.mode === 'play');
check('starts with 4 unsettled rings', world.settledCount() === 0);
check('no score/timer/fail fields on state', !('score' in state) && !('timer' in state) && !('lives' in state));

// Settle every ring with the autopilot: turn the selected ring toward its target.
let steps = 0;
let settledEvents = 0;
while (world.settledCount() < 4 && steps < 60 * 300) {
  if (state.rings[state.selected].settled) world.selectNext();
  const ring = state.rings[state.selected];
  const delta = angleDelta(ring.angle, ring.target);
  const direction = delta > 0.01 ? 1 : delta < -0.01 ? -1 : 0;
  const events = world.step(STEP, direction);
  if (events & EVENT_RING_SETTLED) settledEvents += 1;
  steps += 1;
}
check('all 4 rings settle', world.settledCount() === 4);
check('4 settle events fired', settledEvents === 4);
check('phase reaches Last Light (4)', state.phase === 4);
check('settled in under 300 s of play', steps < 60 * 300);
console.log(`  settled in ${(steps / 60).toFixed(1)} s of play`);

// Let the dim ease to its target (40 s: the ease is exponential, never a jump).
for (let index = 0; index < 60 * 40; index += 1) world.step(STEP, 0);
check('dim eases to 1.0 at Last Light', Math.abs(state.dim - 1) < 0.02);
check('beginBreath refuses while a ring is unsettled (n/a here)', world.beginBreath() === true);
check('mode is breath after beginBreath', state.mode === 'breath');

// Run the breathing cue to the end: 4 rounds of 4-7-8.
const total = BREATH.inhale + BREATH.hold + BREATH.exhale;
check('breath cycle is 19 s per round', total === 19);
let done = false;
steps = 0;
while (steps < 60 * (total * BREATH.rounds + 5)) {
  const events = world.step(STEP, 0);
  if (events & EVENT_BREATH_DONE) {
    done = true;
    break;
  }
  steps += 1;
}
check('breathing cue completes 4 rounds', done && state.breathRound === 4);
check('mode is done after the cue', state.mode === 'done');
check('breath took ~76 s', Math.abs(steps / 60 - total * BREATH.rounds) < 1);

// A fresh world with a different seed also settles (no seed luck).
const world2 = createWorld(createRandom(99));
let steps2 = 0;
while (world2.settledCount() < 4 && steps2 < 60 * 300) {
  if (world2.state.rings[world2.state.selected].settled) world2.selectNext();
  const ring = world2.state.rings[world2.state.selected];
  const delta = angleDelta(ring.angle, ring.target);
  world2.step(STEP, delta > 0.01 ? 1 : delta < -0.01 ? -1 : 0);
  steps2 += 1;
}
check('seed 99 also settles all 4 rings', world2.settledCount() === 4);

if (failures > 0) {
  console.error(`${failures} FAILURES`);
  process.exit(1);
}
console.log('world test: all PASS');
