// Mothlight — every tuning number and colour in one place.
//
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size. The whole session
// is one slow puzzle: four lantern rings turn around the house window, each
// carrying three moths. Settle a ring and the evening deepens one phase.
// There is no score, no timer and no fail state anywhere in this file.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How fast a ring turns while a key is held, radians per second: deliberately slow. */
export const TURN_SPEED = 0.45;
/** How close a ring must be to its settled angle before it eases home, in radians. */
export const SETTLE_TOLERANCE = 0.09;
/** How fast a ring eases into its settled angle once inside tolerance, per second. */
export const SETTLE_EASE = 2.2;
/** How fast the light follows a phase change, per second: the dim is a slow fade, never a jump. */
export const DIM_RATE = 0.16;

/** The five phases of the evening, in order. A phase is a name, a short line of
 *  copy, and how dark the scene should be once the phase has fully arrived. */
export const PHASES = [
  {
    name: 'Dusk Falls',
    line: 'Evening settles over the house. Turn the outer ring until its moths find their light.',
    dim: 0.0,
  },
  {
    name: 'First Star',
    line: 'One star, then another. The second ring waits — turn it gently.',
    dim: 0.28,
  },
  {
    name: 'Moth Hour',
    line: 'The moths are out now, drifting in the warm air. Turn the third ring.',
    dim: 0.55,
  },
  {
    name: 'Deep Blue',
    line: 'The sky has gone deep blue and the moon is up. One ring left.',
    dim: 0.78,
  },
  {
    name: 'Last Light',
    line: 'All four rings rest. The lantern is lit. Stay a while, then breathe.',
    dim: 1.0,
  },
];

/** One ring: its radius, where its moths sit, and the angle that settles it. */
export const RINGS = [
  { radius: 218, moths: 3, target: 0.62, label: 'outer ring' },
  { radius: 172, moths: 3, target: 2.41, label: 'second ring' },
  { radius: 126, moths: 3, target: 4.15, label: 'third ring' },
  { radius: 80, moths: 3, target: 5.48, label: 'inner ring' },
];

/** Where the rings turn: the centre of the house window, just above the roofline. */
export const DIAL = { x: 640, y: 330 };

/** The closing breathing cue: 4-7-8 breathing, four rounds, about 76 seconds. */
export const BREATH = {
  inhale: 4,
  hold: 7,
  exhale: 8,
  rounds: 4,
  words: { inhale: 'Breathe in', hold: 'Hold, softly', exhale: 'Breathe out' },
};

/** Stars and fireflies, placed once from the seed so every run looks the same. */
export const SKY = { stars: 90, fireflies: 26, hills: 3 };

/** The sky palette at each end of the dim: the renderer blends between these stops. */
export const PALETTE = {
  top: ['#f6dfae', '#d9a06b', '#8a6a86', '#3a3560', '#171430'],
  horizon: ['#fbeecb', '#e8b98a', '#a87f92', '#514a75', '#232044'],
  hill: ['#7d6a58', '#5d4f4c', '#40364e', '#2a2440', '#191630'],
  house: ['#6b543d', '#574431', '#3e3040', '#2a2140', '#1b1732'],
  window: ['#ffe9b0', '#ffdf9e', '#ffd98c', '#ffce7d', '#ffc46b'],
  ring: ['#8a6a4a', '#7a5c42', '#6b5570', '#5a4f78', '#4e4670'],
  moth: ['#fff3d6', '#ffedb8', '#ffe6a0', '#ffdf8e', '#ffce7d'],
  text: ['#4a3423', '#4a3423', '#5a4632', '#efe6d4', '#f5ead9'],
  muted: ['#7a5c42', '#7a5c42', '#6b5a48', '#c2b49e', '#cbbda6'],
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
