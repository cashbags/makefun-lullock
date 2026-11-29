// Sound, generated in the browser and nowhere else: no audio files, no network.
// Three slow layers — a low drone, night wind, and sparse chimes — sit under one
// master gain. As the evening deepens the master quiets and the wind thins out,
// so the session gets quieter exactly as it gets darker. Nothing here starts
// until the player first touches the game (browsers require a gesture), and
// every layer fades instead of stopping abruptly.

/** The pentatonic notes the chimes draw from, in Hz (C major pentatonic, low). */
const CHIME_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

export function createAudio() {
  let context = null;
  let master = null;
  let droneGain = null;
  let windGain = null;
  let windSource = null;
  let breathOsc = null;
  let breathGain = null;
  let started = false;

  function makeNoiseBuffer() {
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let index = 0; index < length; index += 1) {
      // Brown-ish noise: each sample leans on the last, so it sounds like wind, not static.
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[index] = last * 3.2;
    }
    return buffer;
  }

  /** Start the audio graph on the player's first gesture. Safe to call twice. */
  function start() {
    if (started) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.0;
      master.connect(context.destination);

      // The drone: two low sines a fifth apart, beating almost imperceptibly.
      droneGain = context.createGain();
      droneGain.gain.value = 0.16;
      droneGain.connect(master);
      for (const freq of [110, 164.81]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.connect(droneGain);
        osc.start();
      }

      // The wind: looped brown noise through a low pass that slowly opens and closes.
      windGain = context.createGain();
      windGain.gain.value = 0.1;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      windSource = context.createBufferSource();
      windSource.buffer = makeNoiseBuffer();
      windSource.loop = true;
      windSource.connect(filter);
      filter.connect(windGain);
      windGain.connect(master);
      windSource.start();
      const lfo = context.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      // The breath tone: a single soft sine the breathing cue bends up and down.
      breathGain = context.createGain();
      breathGain.gain.value = 0.0;
      breathOsc = context.createOscillator();
      breathOsc.type = 'sine';
      breathOsc.frequency.value = 220;
      breathOsc.connect(breathGain);
      breathGain.connect(master);
      breathOsc.start();

      // Fade the master in over four slow seconds — never a sudden sound.
      master.gain.linearRampToValueAtTime(0.5, context.currentTime + 4);
      started = true;
      return true;
    } catch {
      return false;
    }
  }

  /** A chime when a ring settles: one note, struck softly, allowed to ring out. */
  function chime(step) {
    if (!started) return;
    try {
      const note = CHIME_NOTES[step % CHIME_NOTES.length];
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = note;
      const gain = context.createGain();
      const now = context.currentTime;
      gain.gain.setValueAtTime(0.0, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 3.6);
      // A fifth above, quieter, a breath later — the sound of a lantern lighting.
      const fifth = context.createOscillator();
      fifth.type = 'sine';
      fifth.frequency.value = note * 1.5;
      const fifthGain = context.createGain();
      fifthGain.gain.setValueAtTime(0.0, now + 0.4);
      fifthGain.gain.linearRampToValueAtTime(0.08, now + 0.45);
      fifthGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      fifth.connect(fifthGain);
      fifthGain.connect(master);
      fifth.start(now + 0.4);
      fifth.stop(now + 3.3);
    } catch {
      // Sound is garnish: a failure here never breaks the game.
    }
  }

  /** A soft pluck when a moth slides into its glow-window. */
  function tick() {
    if (!started) return;
    try {
      const osc = context.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = 523.25;
      const gain = context.createGain();
      const now = context.currentTime;
      gain.gain.setValueAtTime(0.0, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 1.0);
    } catch {
      // Sound is garnish.
    }
  }

  /** Follow the dim: quieter as the scene darkens, the wind thinning first. */
  function setDim(dim) {
    if (!started) return;
    try {
      const now = context.currentTime;
      master.gain.setTargetAtTime(0.5 * (1 - 0.55 * dim), now, 1.5);
      windGain.gain.setTargetAtTime(0.1 * (1 - 0.7 * dim), now, 1.5);
      droneGain.gain.setTargetAtTime(0.16 * (1 - 0.3 * dim), now, 1.5);
    } catch {
      // Sound is garnish.
    }
  }

  /** Bend the breath tone with the breathing cue: up on inhale, down on exhale. */
  function setBreath(part, at) {
    if (!started) return;
    try {
      const now = context.currentTime;
      if (part === 'inhale') {
        breathGain.gain.setTargetAtTime(0.12, now, 0.4);
        breathOsc.frequency.setTargetAtTime(220 + 110 * at, now, 0.4);
      } else if (part === 'hold') {
        breathGain.gain.setTargetAtTime(0.06, now, 0.8);
        breathOsc.frequency.setTargetAtTime(330, now, 0.8);
      } else {
        breathGain.gain.setTargetAtTime(0.12, now, 0.4);
        breathOsc.frequency.setTargetAtTime(330 - 110 * at, now, 0.4);
      }
    } catch {
      // Sound is garnish.
    }
  }

  /** Let the breath tone die away once the cue is done. */
  function endBreath() {
    if (!started) return;
    try {
      breathGain.gain.setTargetAtTime(0.0, context.currentTime, 1.5);
    } catch {
      // Sound is garnish.
    }
  }

  return { start, chime, tick, setDim, setBreath, endBreath, isStarted: () => started };
}
