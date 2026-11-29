// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), the sound follows
// the dim, and the renderer paints what is there. The game moves between four
// screens: title, play, breathing cue, and done. There is no game over — the
// session ends the way an evening ends, with the house dark and the moths home.
//
// ?seed=N fixes the sky and the rings' starting angles. ?shot=start|dusk|late|
// breath (with &seed=N) stages that scene instead of running the loop, paints
// it twice and sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREATH_DONE, EVENT_PHASE, EVENT_RING_SETTLED } from './world.js';
import { ACTION_CONFIRM, ACTION_NEXT_RING, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  const breath = world.breathPart();
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, breath);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let lastDim = -1;
  let lastBreathPart = '';

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function beginSession() {
    audio.start();
    world.reset();
    screen = SCREEN_PLAY;
    announce('Mothlight. Turn the outer ring until its moths find their light.');
  }

  function beginBreath() {
    if (!world.beginBreath()) return;
    screen = SCREEN_BREATH;
    announce('All four rings rest. Breathe in for four, hold for seven, out for eight.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) beginSession();
      else if (screen === SCREEN_PLAY && world.settledCount() === 4) beginBreath();
      else if (screen === SCREEN_DONE) beginSession();
    }
    if (actions & ACTION_NEXT_RING && screen === SCREEN_PLAY) world.selectNext();
  }

  function step() {
    const direction = screen === SCREEN_PLAY ? input.direction() : 0;
    const drag = screen === SCREEN_PLAY ? input.takeDrag() : 0;
    if (drag !== 0) world.applyDrag(drag);
    const events = world.step(STEP, direction);
    if (events & EVENT_RING_SETTLED) {
      audio.chime(world.settledCount());
      audio.tick();
    }
    if (events & EVENT_PHASE) {
      announce(`${world.phase().name}. ${world.phase().line}`);
    }
    if (events & EVENT_BREATH_DONE) {
      screen = SCREEN_DONE;
      audio.endBreath();
      announce('Sleep well. The house is dark, the moths are home.');
    }
    // The sound follows the light: quieter as the scene darkens.
    if (Math.abs(world.state.dim - lastDim) > 0.002) {
      lastDim = world.state.dim;
      audio.setDim(world.state.dim);
    }
    if (screen === SCREEN_BREATH) {
      const breath = world.breathPart();
      const key = `${breath.part}:${Math.floor(breath.at * 8)}`;
      if (key !== lastBreathPart) {
        lastBreathPart = key;
        audio.setBreath(breath.part, breath.at);
        announce(`${breath.part === 'inhale' ? 'Breathe in' : breath.part === 'hold' ? 'Hold, softly' : 'Breathe out'}.`);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      if (screen === SCREEN_TITLE) {
        // The title's own idle drift: stars breathe, fireflies wander, rings rest.
        world.step(STEP, 0);
      } else {
        step();
      }
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, world.breathPart());
  }

  // Leaving the tab pauses the session rather than letting the breath run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) accumulator = 0;
  });

  announce('Mothlight, a slow puzzle for the edge of sleep. Click or press Space to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
