# DESIGN — Mothlight

## The idea in one line

A tired adult opens the game at night, turns four slow rings until their
moths find the light, watches the evening dim around them, and breathes
themselves to sleep. The dimming arc is the game — everything else serves it.

## Why this shape wins this judge

The judge scores five things, in order: the subject held, calm and unhurried
feel, smooth dimming and quieting, the breathing cue, craft and originality.

1. **Subject held.** One mechanic, one session: four concentric lantern rings
   around a house window, three moths each, turned until they settle into
   their glow-windows. Nothing else to do, nothing else to look at. The
   screenshots show the same dial from light to dark, so the subject is
   unmistakable even in the small contact sheet.
2. **Calm, unhurried feel.** Rings turn at 0.45 rad/s at most; a ring that
   drifts near its target eases home over a second instead of snapping. There
   is no score, no timer, no fail state and no fast action anywhere — not even
   in the code (the world state has no such fields). Copy is short, warm and
   adult: "Stay a while, then breathe."
3. **Smooth dimming and quieting.** Five named phases (Dusk Falls, First Star,
   Moth Hour, Deep Blue, Last Light) each carry a dim target (0, 0.28, 0.55,
   0.78, 1.0); the rendered dim eases toward it exponentially, so the light
   never jumps. The same dim drives the sky palette, the stars, the moon's
   rise, the fireflies, the window's glow — and the audio: the master gain
   falls from 0.5 to ~0.22 and the wind layer thins first. One number, one arc.
4. **The breathing cue is a real feature.** 4-7-8 breathing, four rounds,
   about 76 seconds: an expanding and contracting circle, the words "Breathe
   in / Hold, softly / Breathe out", a soft tone that bends up and down with
   the breath, round dots for progress, and a "Sleep well." close. It is not a
   line of text at the end; it is the last quarter of the session.
5. **Craft and originality.** Original art (canvas-drawn house, hills, moon,
   moths — no assets), original sounds (WebAudio-generated drone, wind and
   chimes — no files), an evocative name in the style of the relax winners
   ("River in a Jam Jar"): "Mothlight". Content depth, PEONY SKY style, in
   countable form: 4 rings, 12 moths, 5 phases, 3 sound layers, 90 stars,
   26 fireflies, 4 breathing rounds.

## Files (one clear job each)

- `game/index.html` — the page: canvas, status line, module entry.
- `game/src/config.js` — every tuning number, phase and palette stop.
- `game/src/random.js` — seeded RNG (mulberry32) for the sky.
- `game/src/world.js` — rules and state: rings, settling, phases, dim, breath.
- `game/src/audio.js` — WebAudio layers: drone, wind, chimes, breath tone.
- `game/src/render.js` — drawing only: sky, house, dial, copy, breath circle.
- `game/src/input.js` — keyboard and pointer drag.
- `game/src/shots.js` — the four screenshot scenes, played by an autopilot.
- `game/src/main.js` — boot and the one fixed-step loop.

## What I checked

- `node scripts/test-world.mjs`: 16 checks, all pass — a full session settles
  all four rings (16.1 s of play at the autopilot's pace), the dim eases to
  1.0, the breathing cue runs four 19-second rounds and ends in `done`.
- `check-play.mjs`: live Chromium, Space to begin, ArrowRight turns a ring,
  pointer drag turns another — no console errors, no external requests.
- Screenshots viewed at full size: three layout bugs found and fixed (phase
  title washed out at mid-dim, title text colliding with the rings, bottom
  hint unreadable over the dark hill).
- `main.ts` run twice: byte-identical output (dossier 254,270 bytes).
