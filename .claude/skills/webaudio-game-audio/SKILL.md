---
name: webaudio-game-audio
description: Synthesized sound effects, ambience and adaptive generative music for browser games with the Web Audio API and no audio files - bus and reverb setup, recipes for footsteps, pickups, ignition, portals, a lookahead music scheduler with layers that follow game progress, mixing levels and measuring them. Use when adding or changing sound or music in an HTML game, when something is too loud or quiet, or when audio does not start.
---

# Web Audio for games (no files)

Reference: `AUDIO` in `lyktbararen/index.html`.

## Graph

```
sources → sfx/amb/music gains → DynamicsCompressor (threshold -16, ratio 3.5) → master gain → destination
                     └─ send gains → ConvolverNode (generated impulse) → return gain → compressor
```

- Create the `AudioContext` on the first user gesture (start button, first tap) and `resume()` if suspended.
- Reverb impulse: stereo white noise × `(1 - i/len) ** decay`, 3 s, decay 2.5. One convolver for everything.
- One 2 s mono noise buffer, reused by every noise source (random start offset, `playbackRate` 0.8–1.2).
- Mute = master gain to 0 with `setTargetAtTime`. Before any `setTargetAtTime` on a param that may still hold a
  scheduled ramp (a fade-in), call `param.cancelScheduledValues(ctx.currentTime)`, or the old ramp wins.

## Effect recipes

| Effect | Recipe |
|---|---|
| Footstep, stone | bandpass noise 900–1500 Hz, Q 1.3, 60 ms + sine 95 Hz thump 60 ms |
| Footstep, water | bandpass noise 2.4–3.2 kHz, 120 ms + 3.6 kHz Q 2 tick |
| Ignite | lowpass noise sweep 250 → 3800 Hz over 0.6 s, then a 4-note chord (triangle + octave sine), 2.8 s release, heavy reverb |
| Portal / level open | sine 55 → 110 Hz swell, triangle 110 → 440 glide, rising arpeggio, bandpass noise sweep |
| Pressure plate | sine 70 → 50 Hz, 0.25 s + click noise + one high bell |
| Stone push | lowpass noise 500 → 260 Hz, 0.3 s + 70 Hz thump |
| Blocked | 120 Hz sine, 80 ms |

Envelope helper: `setValueAtTime(0.0001)` → `linearRamp(peak, attack)` → `exponentialRamp(0.0001, release)`.
Vary pitch and filter a little on every repeat so steps never sound identical.

## Ambience

Low drone (55, 82.4, 110 Hz, lowpassed 380 Hz) whose gain breathes with a 0.12 Hz LFO, wind (bandpass noise with
a 0.045 Hz LFO on frequency), proximity loops (waterfall hiss gain = closeness, updated every few frames).
Keep loops far under the music: waterfall at most about -42 dB on its own bus when music sits near -26 dB.

## Adaptive generative music

- Lookahead scheduler: `setInterval(schedule, 120)` queues eighth notes while `nextTime < currentTime + 0.5`;
  skip when the context is not running and jump `nextTime` forward if it fell behind.
- 4-chord loop in a minor key, 8 beats each (Lyktbäraren: Am9 – Fmaj7 – Cadd9 – Em7 at 63 bpm). Pentatonic
  scale for melody so random notes never clash.
- Layers by `intensity` 0–1 (set from game progress, eased inside the scheduler):
  pad (detuned saw pairs → lowpass that opens with intensity, 2.8 s attack) and sine bass always;
  harp plucks (triangle + octave sine, 2 s decay, into a 0.75-beat feedback delay) with probability
  `0.2 + 0.65 * intensity`; flute melody (sine + vibrato that grows, random walk ±2 scale steps) above 0.25;
  high shimmer above 0.9.
- Music gets its own gain (fade in over 6 s) and a toggle separate from mute.

## Checking levels without listening

Tap an `AnalyserNode` onto one bus at a time (music gain, water gain) and compute RMS dBFS over a few seconds in
Playwright (`--autoplay-policy=no-user-gesture-required`). Report numbers; say that you have not listened.
