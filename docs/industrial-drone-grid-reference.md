# Industrial Evolving Drones in The Grid
### A module reference & patch design guide for Bitwig Studio (up to 6.1)

This document is a working reference for building **industrial, evolving drone patches** in Bitwig Studio's Grid. It covers:

1. [How The Grid thinks](#1-how-the-grid-thinks) — the core concepts you need before patching
2. [Which Grid device to use](#2-which-grid-device-to-use) — Poly Grid vs FX Grid vs Note Grid
3. [The module reference](#3-module-reference) — every module relevant to drone work, grouped by function
4. [The general patching approach](#4-the-general-patching-approach-for-drones) — the architecture almost every drone patch shares
5. [Reference patch designs](#5-reference-patch-designs) — six recipes, from a first drone to a self-evolving feedback machine
6. [The evolution toolbox](#6-the-evolution-toolbox) — techniques that make a drone move on its own
7. [Finishing outside The Grid](#7-finishing-outside-the-grid) — modulators, FX chains, and arrangement

A companion web page with visual patch diagrams lives at [`docs/index.html`](index.html).

> **Version notes.** Everything here works in Bitwig Studio 6.1. Modules added in recent versions are tagged: **[5.1]** filters Fizz/Rasp/Ripple/Vowels + six waveshapers, **[5.2]** All-pass filter, Shift Register, Crossover-2/3, **[5.3]** Dome, Step Access, Accents, CV Pitch In, Freq Shift+, Pitch Shift, **[6.0]** Scale, Scale Steps, Root Key, Pitch Class (tied to the project key signature), **[6.1]** Tuner. If you're on an older 5.x, only those tagged entries are missing.

---

## 1. How The Grid thinks

The Grid rewards you for understanding five ideas. Everything else is just picking modules.

### 1.1 Everything is a stereo signal at audio rate
There is no distinction between "audio" and "CV" in The Grid. Every cable carries a full-bandwidth, sample-accurate **stereo** signal — audio, pitch, gates, triggers, phase, all of it. Consequences that matter for drones:

- Any modulator can run at audio rate: an LFO can become an oscillator; an envelope can waveshape.
- Any audio signal can modulate anything: an oscillator can wobble a filter cutoff (that's how you get FM-ish snarl).
- Because even *pitch* and *gate* cables are stereo pairs, you can decorrelate left and right for free (many level utilities have a **Stereo-ize** inspector option that inverts the value on the right channel — instant width).

### 1.2 The nominal range is ±1, and pitch is 0.1 per octave
Signals nominally span **−1 to +1** (audio full scale, bipolar modulation). Unipolar signals (envelopes, phase) run 0 to 1. **Pitch** is a calibrated signal: **0.1 = one octave**, centered so that 0 ≈ middle C (C3, MIDI note 60). You rarely do this math yourself — modules like Pitch, Transpose, and the oscillators' pitch inputs speak semitones/octaves for you — but knowing it explains why, say, a slow ±0.01 wobble added to a pitch cable gives ±1.2 semitones of drift.

### 1.3 Phase is time
A huge share of Grid power comes from **phase signals**: ramps from 0→1 (from a **Phasor** or an oscillator's phase input) that act as a read position. Warp the ramp, and you warp time/timbre: bend it (Ø Bend), fold it (Ø Mirror), compress it (Ø Formant), step it (Step Access), or use it to scan a **Data** lookup table (Pitches, Steps, Window…). For drones this is the gateway to formant movement, pseudo-granular clouds, and slow scanning textures.

### 1.4 Pre-cords: unconnected ports are already wired
Faded stubs on module inputs are **pre-cords** — sensible default connections that apply until you patch something real. Oscillator pitch inputs default to the played note; envelope gate inputs default to the note gate; a lone oscillator's output finds the device output. This is why a Poly Grid with just one oscillator already plays. When a patch behaves "psychically," check which pre-cords are active (hover the port).

### 1.5 Feedback needs a Long Delay
The Grid disallows zero-delay cycles. To patch feedback (the beating heart of industrial drones), route the loop **through a Long Delay module** — it's the module that legalizes a cycle. Discipline inside any feedback loop: **attenuate** (keep loop gain below 1 unless you want runaway), **DC-block** (a High-pass at 20–30 Hz), and **limit** (a Saturator or Hard Clip as the safety ceiling). Loud-noise warning applies: keep a limiter on your master while experimenting.

### 1.6 When, which, whether — a note is three converging signals
There is no "note" object in The Grid. A discrete note is *assembled* from three independent branches that happen to meet at a voice, and keeping them separate is what makes generative drones tractable — coming from a piano roll, the trap is hunting for the single setting that "plays a note sometimes," and there isn't one. There is only signal, split three ways:

- **When** — a clock emits the trigger that says *an event happens now*: a `Phasor` division, an `S/H LFO`, or a `Triggers` table read by a slow `Phasor`. On its own it makes no sound; it's a metronome, not a voice.
- **Which** — a pitch branch decides the note. A random source (`Dice`, `S/H LFO`) through `Scale` **[6.0]** snaps to the project key signature — and because that selector lets you switch scale degrees on and off, it *is* your custom scale; alternatively a hand-drawn `Pitches` table only ever offers the notes you drew (custom scale either way). `Root Key` **[6.0]** anchors the tonic for a never-moving sub.
- **Whether** — a probability gate passes the trigger only some of the time: `Chance` (one global %), a `Probabilities` table (per-step odds, read by the same `Phasor` as the sequence), or `logic gates` (`slow-clock AND Chance`). This is the "only sometimes," and it is a *separate* branch from timing.

They combine as `Phasor → Chance → Pluck`, with the pitch branch (`Dice → Scale`) cabled into that same `Pluck`'s pitch input: the trigger travels the main line and does double duty — choosing a fresh `Dice` value *and* striking the voice — while pitch arrives from the side. Because timing, pitch, and probability are three cables rather than three fields on one object, "play in a custom scale, but only sometimes" is three small jobs. Running the three branches on *unrelated* slow clocks (a 0.3 Hz pulse, an 0.05 Hz drift, an 0.008 Hz tide) is exactly what makes Recipe 5 (Tectonic Drift) and the clank engine in Recipe 3 (Machine Room) read as alive rather than looped. One gotcha: a pitch cable only sets what a voice *would* play — you still need a trigger into an envelope or `Pluck` to make it sound.

---

## 2. Which Grid device to use

| Device | What it is | When to use it for drones |
|---|---|---|
| **Poly Grid** | Instrument; builds voices from scratch, supports voice stacking | The default choice. Hold or latch one low note (or drive it from a clip) and build the whole drone inside. Voice stacking turns one voice into a detuned choir. |
| **FX Grid** | Audio effect; processes track audio, with optional per-note voicing | Drone *processing*: feed field recordings, machine noise, or another synth through comb banks, shapers and feedback networks. Also the natural home for resonator/feedback effects. |
| **Note Grid** | Note processor; consumes and produces notes/gates | Slow generative brains: emit evolving pitches/gates into a Poly Grid or any instrument downstream. |

Practical drone setup: a **Poly Grid** holding the core patch, driven by a looping 1-bar clip with a single held C1 note (or use the device's own latching — see Recipe 1). Put a **Peak Limiter** on the master while you experiment, especially with feedback patches.

**Voice stacking** (Poly Grid inspector): set Voices to 3–8 and use the **Voice Stack** modulator to spread per-voice detune, pan, or timbre. One knob → instant massive drone choir. Costs CPU linearly; 4 is usually plenty.

---

## 3. Module reference

Grouped by *function in a drone patch*, not strictly by browser category (the category is noted in parentheses). Skip nothing in **Sources**, **Filters**, **Shapers**, and **Movement** — those four groups are 90% of every recipe below.

### 3.1 Sources — where the tone comes from

| Module | Category | What it does / why you care |
|---|---|---|
| **Sine** | Oscillator | Pure tone. The building block for ring-mod/FM metal — two sines multiplied or FM'd at inharmonic ratios instantly sound like a power transformer. Has phase and sync inputs. |
| **Triangle** | Oscillator | Soft, hollow. Good "warm hum" layer under harsher content. |
| **Sawtooth** | Oscillator | Full harmonic series; the classic pad/drone bed, loves filters. |
| **Pulse** | Oscillator | Square/pulse with **pulse-width** input — slow PWM is the cheapest drone motion there is. |
| **Sub** | Oscillator | Companion sub-oscillator: six waveform options + octave offset. Pre-cords follow the note pitch; park it −1 or −2 octaves under the main stack for foundation. |
| **Union** | Oscillator | DC-drifting, analog-style oscillator blending **pulse + saw + triangle**, each with its own level. Its inherent drift is free "aged machine" instability — a superb main drone source. |
| **Swarm** | Oscillator | Unison swarm of detuned saws in one module. Instant thick bed without voice stacking. Detune amount is a prime evolution target. |
| **Phase-1** | Oscillator | Phase-distortion oscillator (Casio CZ style). Its distortion amount morphs timbre from mellow to snarling resonance — automate it slowly for evolving harmonic content. |
| **Bite** | Oscillator | Bright, aggressive character oscillator — a harsher alternative when Union/Swarm are too polite. |
| **Scrawl** | Oscillator | You **draw the waveform** (curve editor). Draw something jagged and asymmetric for a signature industrial tone no preset has. |
| **Wavetable** | Oscillator | Wavetable playback with unison modes, per-channel stereo table reads, and fundamental/DC removal. The **table position** input is the king of slow evolution: sweep it over minutes. Loads standard wavetable files. |
| **Noise** | Random | Noise generator (colors from dark rumble to white hiss). Air, steam, hiss — and the excitation source for comb/resonator "metal sheet" sounds. |

*No sample-playback module exists in The Grid (as of 6.1).* To drone-ify recordings, feed them through an **FX Grid** (see Recipe 4 variant), or granularize them upstream with the 6.1 **Sampler's Fragments mode** and process the result in FX Grid.

### 3.2 Pitch & the 6.0 key-signature modules

| Module | Category | What it does / why you care |
|---|---|---|
| **Pitch In** | I/O | The played note's pitch, explicitly (usually implicit via pre-cords). Patch it when you want to *bend or process* pitch before the oscillators. |
| **Pitch** | Pitch | A constant pitch value (a note picker). Use it to hard-set drone roots or offsets independent of the keyboard. |
| **Transpose** | Pitch | Shifts a pitch signal in semitones/octaves. Stack intervals (root, +7, +12, −12) from one pitch cable. |
| **Zero Crossings** | Pitch | Estimates pitch from an audio signal. Track a machine recording's pitch and tune your oscillators to it. |
| **Scale** **[6.0]** | Pitch | Quantizes any pitch signal to the **project key signature**. Random pitch drift stays musical. Change the project key; every patch follows. |
| **Scale Steps** **[6.0]** | Pitch | Like Scale, but addresses the scale **by step index** — feed it slow integers and walk the scale degree by degree. |
| **Root Key** **[6.0]** | Pitch | Outputs the current project root as a pitch signal — the "always in tune" drone anchor. |
| **Pitch Class** **[6.0]** | Pitch | Free pitch selection as a class (note name) signal, for building harmonic logic. |
| **Tuner** **[6.1]** | Display | Pitch-detection readout inside the patch. Handy when tuning resonators/combs to found-sound sources by ear+eye. |

### 3.3 Phase & data — time-warping and lookup

| Module | Category | What it does / why you care |
|---|---|---|
| **Phasor** | Phase | Free-running 0→1 ramp at any rate (Hz, tempo-synced, or pitch-tracked). The clock/read-head of the patch. A **very slow Phasor (0.01–0.05 Hz) is the master "evolution timeline"** in several recipes below. |
| **Ø Scaler** | Phase | Multiplies phase rate (×2, ×0.5, ×1.5…). One Phasor → several related read-heads. |
| **Ø Skew** | Phase | Warps the ramp's midpoint — turns linear time into accelerating/decelerating time. |
| **Ø Bend** | Phase | Curves the ramp continuously. Subtler cousin of Skew. |
| **Ø Mirror** | Phase | Folds the ramp into a triangle (forward-then-backward read). Ping-pong scanning. |
| **Ø Reverse** | Phase | Reads backward. |
| **Ø Wrap** | Phase | Shifts phase and wraps it into 0–1. Phase-offset copies for stereo decorrelation. |
| **Ø Formant** | Phase | Compresses the phase ramp so the waveform repeats within each cycle — classic **formant shifting**. Slow formant sweeps on a static oscillator = vowel-like industrial moan. |
| **Ø Sinemod** | Phase | Adds sinusoidal wiggle to a phase ramp — phase-modulation timbres without a second oscillator. |
| **Ø Counter** | Phase | Counts cycles, outputs stepped phase — slow staircases for sectional evolution. |
| **Ø Lag** | Phase | Smooths/slews a phase signal. |
| **Step Access** **[5.3]** | Phase | Jump a phase read-head to arbitrary steps — sequencer-style access into any Data table. |
| **Window** | Data | Reads a phase ramp and outputs an amplitude **window** (fade shapes). The grain envelope of pseudo-granular patches (Recipe 6) and a click-free gate for anything periodic. |
| **Pitches / Steps / Gates / Triggers / Probabilities / Accents [5.3]** | Data | Lookup tables read by phase: value sequences (Steps), note sequences (Pitches), gate/trigger patterns, per-step chance (Probabilities), per-step emphasis (Accents). Driven by a *very slow* Phasor these become **evolution scores** — a 4-minute automation lane living inside the patch. |

### 3.4 Filters & resonators — where "industrial" lives

| Module | Category | What it does / why you care |
|---|---|---|
| **SVF** | Filter | State-variable filter with morphable LP/BP/HP response. The clean, dependable workhorse. |
| **XP** | Filter | Multimode with many pole configurations — from gentle 6 dB shading to steep 24 dB carving. |
| **Low-pass LD** | Filter | Ladder-style LP; screams musically at high resonance. |
| **Low-pass MG** | Filter | Classic Moog-flavored ladder — thick, compressing lows. The "big warm drone" filter. |
| **Low-pass SK** | Filter | Sallen-Key (MS-20 flavor) — bites and distorts when pushed. Industrial favorite. |
| **Low-pass / High-pass** | Filter | Simple one-pole utility filters. The High-pass at ~20–30 Hz is your **DC-blocker inside every feedback loop**. |
| **Comb** | Filter | Short tuned delay with feedback — **the metallic resonator**. Key-track it and excite it with noise or clicks: struck girders, ringing pipes. Negative feedback = hollow square-ish combs. |
| **All-pass** **[5.2]** | Filter | Passes all frequencies, smears phase (adjustable slope). Chain several inside feedback loops for diffusion — the DIY route to reverb-like wash inside The Grid. |
| **Fizz** **[5.1]** | Filter | Sparkly/phasery resonant character filter with a second cutoff *inside its feedback circuit*. Shimmering corrosion. |
| **Rasp** **[5.1]** | Filter | Adds brightness and resonant nodes around cutoff; nasal→throaty. Turns a dull bed into a snarl. |
| **Ripple** **[5.1]** | Filter | Hyper-resonant, three modes (Earth/Wind/Fire), happily self-destructs — from playful feedback to elemental destruction. Ping it with triggers for alarm-like clangs. |
| **Vowels** **[5.1]** | Filter | Morphing formant filter (several vocal models, pitch/freq offsets). Slow vowel morphs = the "haunted PA system" drone. |
| **Dome** **[5.3]** | Filter | Hilbert transform: splits a signal into real/imaginary parts and magnitude/phase. Advanced tool behind frequency-shifting and re-synthesis tricks; pair with Freq Shift+ thinking. |

### 3.5 Shapers & distortion — the grit section

All of these are also available inside the **Filter+** and **Sweep** devices for post-Grid use.

| Module | Category | What it does / why you care |
|---|---|---|
| **Saturator** | Shaper | Waveshaper with loud/quiet drive settings and bipolar skews. The default "make it angrier" stage and the recommended **safety limiter inside feedback loops**. |
| **Distortion** | Shaper | Gentle, musical drive. |
| **Diode** **[5.1]** | Shaper | Classic diode-clipper circuit model (zero-delay math). Warm, vintage-console growl. |
| **Push** **[5.1]** | Shaper | Soft clipper with a detailed curve — for shaping without fizz. |
| **Heat** **[5.1]** | Shaper | S-shaped clipper, soft start but drives hard. All-purpose industrial warmth→aggression. |
| **Hard Clip** | Shaper | Brutal flat-top clipping. Digital hostility; also a hard safety ceiling. |
| **Wavefolder** | Shaper | Folds peaks back on themselves — adds clangorous upper harmonics that *move* as input level moves. Feed it a slowly swelling sine and it evolves by itself. **The** industrial shaper. |
| **Soar** **[5.1]** | Shaper | Soft wavefolder that lifts the quietest parts into focus — reveals ghostly detail in quiet drones. |
| **Howl** **[5.1]** | Shaper | Wavefolder variant that shoves different signal regions into loud focus — unstable, vocal, feral. |
| **Shred** **[5.1]** | Shaper | Non-linear folder for complex mangling. When Wavefolder is too polite. |
| **Cheby** | Shaper | Chebyshev shaper — dial specific harmonics in/out. Surgical overtone design for bell/metal tones. |
| **Rectifier** | Shaper | Independent positive/negative attenuation (half/full-wave rectification). Rectified sines sound like transformers and motors — see Recipe 3. |
| **Quantizer** | Shaper | Reduces amplitude resolution (bit-crush flavored steps). Digital decay. |
| **Bit-8** | Shaper | The dedicated bit-crusher. Grainy, degraded, broadcast-from-the-ruins texture. |
| **Transfer** | Shaper | Freely drawable transfer curve — draw your own distortion law. |

### 3.6 Movement — LFOs, envelopes, random

| Module | Category | What it does / why you care |
|---|---|---|
| **LFO** | LFO | Full-featured: shape morph, phase, polarity, tempo sync, fade-in, reset modes, mono/poly. For drones, run several **very slow, at unrelated rates** (see §6.1). |
| **S/H LFO** | Random | Clocked random generator — stepped or **slewed** output, unipolar/bipolar, syncable. Slewed mode at slow rates is *the* organic-drift source: wandering, never repeating. |
| **Chance** | Random | Probability gate — passes triggers by dice roll. Sparse random events: intermittent clanks, occasional filter pings. |
| **Dice** | Random | New random value on each trigger. Combine with Scale [6.0] for random-but-in-key pitch selection. |
| **ADSR** | Envelope | Four-stage envelope, three models (Analog/Relative/Digital), and a **Bias Out** that centers around zero during sustain — a ready-made bipolar mod source tied to note timing. For drones: Attack 2–8 s, full Sustain, Release 4–20 s. |
| **AD / AR** | Envelope | Minimal two-stage envelopes — perfect grain/ping shapes. |
| **Pluck** | Envelope | Plucked-string style decay envelope with built-in amplifier. Ping a Comb or Ripple through it: instant struck metal. |
| **Segments** | Envelope | Freely drawable multi-segment envelope (curve editor; One-shot/Hold/**Looping**/Ping-Pong modes). In Looping mode it's an arbitrary-shape LFO — draw a 2-minute evolution curve and set it looping. |
| **Follower** | Envelope | Envelope follower (with a normalled amplifier). Extracts loudness contours — let one layer's swells duck or excite another (§6.3, cross-coupling). |

### 3.7 Time & texture — Delay/FX inside The Grid

| Module | Category | What it does / why you care |
|---|---|---|
| **Delay** | Delay/FX | Simple delay line for echoes and short slapback textures. |
| **Mod Delay** | Delay/FX | Delay with a modulation-friendly time input — chorus, flange, tape-warble and pitch-smear effects when you wiggle time slowly. |
| **Long Delay** | Delay/FX | Long buffer **and the module that legalizes feedback loops** (§1.5). Every feedback recipe routes through one. |
| **All-pass Delay** | Delay/FX | All-pass in delay form — stack in series inside a feedback loop for diffusion/reverb-like smear. |
| **Blur** | Delay/FX | A bank of stereo comb filters (two per channel). Instant width, metallic ambience and diffusion — the closest thing to "reverb in a box" inside The Grid. |
| **Chorus+** | Delay/FX | The Chorus+ device as a module — ensemble width for the final drone bed. |
| **Flanger+** | Delay/FX | Flanger with four character modes — slow, deep flanging over a static drone is a whole genre. |
| **Pitch Shift** **[5.3]** | Delay/FX | Pitch shifter with phase control (can be phase-modulated). Parallel +7 or +12 semitone shimmer layers; micro-shift ±10 cents for width. |
| **Freq Shift+** **[5.3]** | Delay/FX | **Frequency** shifter (shifts all partials by fixed Hz → inharmonic). Small shifts (0.1–5 Hz) in a feedback loop create endless barber-pole smearing; larger shifts make anything bell-metallic. Signal-rate control input. |

### 3.8 Structure & utilities — mix, level, logic, I/O, meters

| Module | Category | What it does / why you care |
|---|---|---|
| **Blend** | Mix | Two-input crossfader. Morph between "calm" and "aggro" branches of a patch with one slow modulator — the simplest macro-evolution there is. |
| **Mixer** | Mix | Multi-input mixer with per-channel level. Sums your layers; the patch's mix bus. |
| **Select** | Mix | Switches between inputs by signal. Sectional changes driven by Ø Counter or gates. |
| **Toggle** | Mix | Flip-flop between two inputs on triggers. |
| **LR Mix** | Mix | Blend/adjust left-right balance. |
| **Stereo Split / Stereo Merge** | Mix | Break a stereo pair into L/R or M/S and rebuild it. Process mid and side *differently* (dark mid, hissy side) for huge drones. |
| **Crossover-2 / Crossover-3** **[5.2]** | Mix | 2-/3-band frequency splits. Multiband drone processing: keep lows clean, fold the mids, shred the highs. |
| **Value** | Level | A constant. Offsets, thresholds, manual "macro knobs" (right-click → add to remote controls). |
| **Attenuate** | Level | Scales a signal down (also inverts). Every modulation cable should usually pass through one — depth control is patch design. |
| **Bias** | Level | Adds an offset. With Attenuate, converts any modulator's range to any target range. |
| **Amplify** | Level | VCA — signal × control. Tremolo, gating, sidechain-style ducking inside the patch. |
| **Bend / Pinch** | Level | Curve-shapers for control signals (response curves). Make an LFO spend more time "low" than "high". |
| **Shift Register** **[5.2]** | Level | Serial sampler, up to 8 taps: each clock, values shuffle down the line. Turns one random source into 8 related, delayed copies — cascading evolution across layers (classic analog-shift-register melodies, drone-rate slow). |
| **Sum / Product** | Math | Add / multiply signals. **Product of two oscillators = ring modulation** — the fastest route to inharmonic industrial metal (Recipe 2). |
| **Quantize** | Math | Steps a continuous signal. Stepped filter sweeps, sample-and-hold flavors. |
| **Sample / Hold** | Random | Freezes a value on trigger — the classic S&H building block when you want your own clock (also see S/H LFO). |
| **Latch** | Logic | Turns momentary gates into held states. Latch a single played note into an infinite drone gate. |
| **Logic gates (AND/OR/NOT/XOR…)** | Logic | Combine gate streams — e.g., "clank only when slow-clock AND chance agree." |
| **Gate In / Gate Out** | I/O | Note gate into the patch / gates out of a Note Grid. |
| **Audio In** | I/O | Outside audio into the patch (an FX Grid's track input; Poly Grid can also pull audio in). Feed The Grid your machine-room recordings. |
| **Audio Out** | I/O | The device output. Everything funnels here — put your final Saturator/limiter right before it. |
| **Modulator Out** | I/O | Exposes any Grid signal as a **modulation source on the device** — your in-patch evolution brain can drive parameters of other devices in the chain (post-FX!). |
| **CV In / CV Out / CV Pitch In [5.3] / CV Pitch Out** | I/O | DC-coupled interface I/O for hardware modular integration. |
| **Oscilloscope / Spectrum / Meter** | Display | See what you're doing. With slow drones, the Spectrum module is your best friend: watch partials collide and beat. |
| **Tuner** **[6.1]** | Display | Pitch readout (see §3.2). |

---

## 4. The general patching approach for drones

Nearly every drone patch — including all six recipes — is this five-stage pipeline plus a modulation "brain" hovering above it:

```
   [ SOURCES ] → [ COLOR: filters/resonators ] → [ GRIT: shapers ] → [ SPACE: delay/width ] → [ OUTPUT: level + safety ]
        ▲                  ▲                          ▲                     ▲
        └──────────────────┴───────── THE BRAIN: slow LFOs · S/H LFO · Segments · Phasor+Data ─────────┘
```

1. **Sources (2–4 layers).** A foundation (Sub/Sine an octave down), a body (Swarm/Union/Wavetable at the root), and a "trouble" layer (ring-mod pair, noise-fed comb, or folded sine) that carries the industrial character. Detune layers by a few cents; tune trouble layers to *inharmonic* intervals.
2. **Color.** One musical filter on the body (Low-pass MG/SK, SVF), one character filter on the trouble layer (Comb, Rasp, Ripple, Vowels). Key-track combs so the metal follows the note.
3. **Grit.** One shaper where it matters (usually after the mix of body+trouble, before space): Wavefolder for clang, Heat/Diode for warmth, Bit-8 for decay. Drive *into* it with an Amplify so modulation can push intensity.
4. **Space.** Blur and/or 2–3 All-pass Delays for diffusion, Chorus+ for width, Mod Delay for slow smear. Keep the Sub layer out of the space stage (split with Crossover-2) so the low end stays solid.
5. **Output.** Mixer → gentle Saturator → Audio Out. The Saturator is your glue and your seatbelt.
6. **The brain.** 3–5 slow modulators at unrelated rates (§6.1), each patched through Attenuate to 2–4 destinations. Aim for every audible parameter to be moving *slightly*, and one or two parameters to be moving *a lot* over minutes.

**Tuning guidance for "industrial":** consonant foundation (root + fifth + octaves) with inharmonic trouble on top (ratios like 1:1.41, 1:2.76, 11 Hz offsets, or frequency-shifted partials). The tension between the two reads as "machine" — fully harmonic reads as "synth pad," fully inharmonic reads as "noise."

---

## 5. Reference patch designs

Settings are starting points, not law. Each recipe lists the signal flow, the why, and the evolution moves. Visual diagrams for all six are on the web page.

### Recipe 1 — FOUNDRY BED (first drone; ~10 modules)
*Massive detuned bed with slow filter breathing. Teaches: layering, pre-cords, slow modulation.*

**Flow:**
- `Swarm` (8 voices, detune ~30%) → `Low-pass MG` → `Mixer ch1`
- `Sub` (−1 oct, triangle-ish waveform) → `Mixer ch2` (bypasses the filter — keep lows solid)
- `Pulse` (+7 semitones via `Transpose`, width ~0.3) → `Low-pass MG` (same filter, summed in) — a quiet fifth adds size
- `Mixer` → `Saturator` (low drive) → `Audio Out`
- **Brain:** `LFO A` (sine, 0.05 Hz) → `Attenuate` (~15%) → MG **cutoff**; `LFO B` (triangle, 0.013 Hz) → `Attenuate` (~10%) → Swarm **detune**; `S/H LFO` (slewed, 0.2 Hz, ~3%) → Pulse **width**.
- Set cutoff base ~400 Hz, resonance ~15%. `ADSR` on output amp: A 4 s / S full / R 10 s.

**Why it works:** three octave-spread layers + one breathing filter is the minimum viable drone. The slow unrelated LFO rates mean the combined state never exactly repeats.
**Evolve it:** enable voice stacking (4 voices), spread detune/pan via the Voice Stack modulator. Swap Swarm→Union for vintage drift. Add Chorus+ before the output.

### Recipe 2 — RUST CHOIR (ring-mod metal; ~14 modules)
*Inharmonic bell-metal sustained by ring modulation and formant morphs. Teaches: Product-as-ring-mod, inharmonic tuning, Vowels.*

**Flow:**
- `Sine A` (root) and `Sine B` (root × ~2.76 — set via Transpose +17.6 semi, or just detune until it hurts nicely) → both into `Product` → ring-mod metal
- `Product` → `Vowels` (slow morph) → `Mixer`
- `Sawtooth` (root, −12) → `Low-pass SK` (dark, ~250 Hz) → `Mixer` (the body under the metal)
- `Mixer` → `Wavefolder` (fold ~20%) → `Blur` (subtle) → `Audio Out`
- **Brain:** `LFO` (0.02 Hz) → Vowels **morph**; `S/H LFO` (slewed 0.1 Hz, ±3 cents via Attenuate) → Sine B **pitch** (beating drifts); `Segments` (looping, 90 s, drawn ramp-plateau shape) → Wavefolder **drive** via `Amplify` on its input.

**Why it works:** ring modulation of inharmonic partners produces sum/difference partials no scale contains — instant foundry. Vowels imposes vocal formants on the clangor: the "haunted announcement" effect. The folder's drive rides a 90-second drawn curve, so intensity has a long arc.
**Evolve it:** route `Follower` (on the saw body) → Sine B pitch attenuator: the drone's own swells re-tune the metal. Add `Chance`-gated `Pluck` → `Ripple` pings on top (see Recipe 3's clank branch).

### Recipe 3 — MACHINE ROOM (electro-mechanical hum; ~16 modules)
*Mains-hum transformer drone with intermittent metallic clanks. Teaches: Rectifier harmonics, noise-excited Comb, probability events.*

**Flow (hum branch):**
- `Sine` fixed at ~50 Hz (use `Pitch` module, ignore keyboard) → `Rectifier` (full-wave) → adds the 100 Hz "transformer" harmonic → `Low-pass` (~800 Hz) → `Mixer`
- `Sub` an octave below, small level, → `Mixer`
- `Amplify` on the hum with `LFO` (0.3 Hz, depth ~10%) → the slow "load throb" of machinery
**Flow (air branch):**
- `Noise` (dark) → `Comb` (key-tracked to root, feedback ~85%) → `Attenuate` → `Mixer` — steam and ringing pipework
**Flow (clank branch):**
- `Phasor` (1/4 note) → `Triggers` (sparse pattern) → `Chance` (25%) → `Pluck` → `Amplify` (gating `Noise`) → `Ripple` (Fire mode, high res) → `Attenuate` → `Mixer` — occasional struck-metal events, never on a grid you can predict
- `Mixer` → `Bit-8` (mild) → `Saturator` → `Audio Out`
- **Brain:** `S/H LFO` (slewed, 0.05 Hz) → Comb **feedback** (85→95%); `LFO` (0.008 Hz!) → Low-pass **cutoff** on the hum — a 2-minute tide.

**Why it works:** rectified sine = motor/transformer spectrum; noise→resonant comb = the room's metal singing; probability-gated pings = a machine *doing things* rather than a loop. Three unrelated time scales (0.3 Hz throb, 0.05 Hz drift, 0.008 Hz tide) read as "alive."
**Evolve it:** replace the fixed `Pitch` with `Root Key` [6.0] so the hum follows your project key. Send the clank branch through `Long Delay` (dotted-8th, ~40% feedback) for factory echo.

### Recipe 4 — FEEDBACK FURNACE (self-evolving feedback machine; ~15 modules)
*A drone that plays itself: a Long Delay feedback loop with folding, shifting, and drift inside. Teaches: feedback discipline, Freq Shift+ smear. ⚠ Limiter on.*

**Flow:**
- Seed: `Union` (quiet, root) → `Sum` (loop input)
- **The loop:** `Sum` → `Long Delay` (~350 ms — the feedback path is the one we patch by hand) → `High-pass` (25 Hz, DC block) → `Freq Shift+` (+0.7 Hz) → `Wavefolder` (gentle) → `SVF` (BP, key-tracked, res ~30%) → `Attenuate` (**0.80 — this is the loop gain, your master risk knob**) → back into `Sum`
- Tap the loop after SVF → `Saturator` (safety) → `Blur` → `Audio Out`
- **Brain:** `S/H LFO` (slewed, 0.03 Hz, small) → Long Delay **time** (±20 ms — slow pitch-smear); `LFO` (0.01 Hz) → SVF **cutoff**; `Segments` (looping, 3 min) → loop-gain `Attenuate` (0.72→0.88 — the drone breathes between decaying and blooming).

**Why it works:** every pass through the loop gets folded (new harmonics), frequency-shifted (+0.7 Hz — partials spiral upward inharmonically, never settling), filtered (spectral focus), and attenuated (stability). The result continuously *becomes* rather than *is*. Freq Shift inside feedback is the single most "evolving industrial" trick in this document.
**Evolve it:** modulate Freq Shift amount through zero (−1…+1 Hz) — the spiral reverses direction. Feed `Audio In` (field recording) into `Sum` instead of Union: the furnace eats your recordings. Turn loop gain past 1.0 *only* with the Saturator engaged and monitor levels low — controlled runaway is glorious and dangerous.

### Recipe 5 — TECTONIC DRIFT (generative in-key evolution; ~15 modules)
*Wavetable bed whose chord voicing rewrites itself over minutes, always in the project key. Teaches: 6.0 Scale modules, Dice/S&H generative pitch, wavetable scanning.*

**Flow:**
- Three voices of one idea, built as: `Dice` → `Scale` [6.0] → oscillator pitch. Concretely:
  - `Phasor` (8 bars) → `Ø Counter` ÷3 taps → three slow trigger streams (or three `S/H LFO`s at 0.02/0.031/0.047 Hz)
  - Each trigger → `Dice` → `Attenuate`+`Bias` (confine to ±1 octave) → `Scale` → `Ø Lag`/slew → a `Wavetable` oscillator's **pitch**
- All three `Wavetable` oscs (same table, unison ×2) → `Mixer` → `Low-pass MG` → `Heat` → `Chorus+` → `Audio Out`
- `Root Key` [6.0] → `Transpose`(−24) → a fourth, static `Sub` voice: the anchor that never moves
- **Brain:** `LFO` (0.005 Hz — 3+ min) → all three Wavetable **table positions** (via one Attenuate each, slightly different depths); `S/H LFO` → filter cutoff.

**Why it works:** three voices re-choosing scale notes at different slow intervals = an ever-shifting chord that can't leave the key (Scale guarantees it). The static Root Key sub means "drift over bedrock" — evolution with an anchor is what makes long drones listenable.
**Evolve it:** change the **project key signature** mid-piece — every voice follows (6.0's whole point). Use `Scale Steps` instead of Scale and feed it a slow `Steps` data table: composed voice-leading instead of chance.

### Recipe 6 — GRAIN STATIC (pseudo-granular cloud; advanced; ~18 modules)
*Granular-style shimmer cloud without a sampler: windowed micro-reads of a wavetable at drifting rates. Teaches: phase-domain thinking, Window, stereo decorrelation.*

**Flow (one grain voice — build it, then duplicate 3×):**
- `Phasor` (~8 Hz, the grain rate) → `Ø Skew` (slight) → two branches:
  1. → `Window` (raised-cosine) → `Amplify` **control** (the grain envelope)
  2. → `Ø Scaler` (×0.5) → `Wavetable` **phase input** (the read head — so each grain scans a chunk of the table)
- `Wavetable` (audio out) → `Amplify` (windowed) → `Mixer`
- Duplicate the voice 3× with different Phasor rates (7.1 / 9.3 / 11.7 Hz) and `Ø Wrap` phase offsets; pan via per-voice `LR Mix`. Use the **Stereo-ize** option on the rate Attenuates for L/R decorrelation.
- `Mixer` → `Pitch Shift` [5.3] (+12, mix ~25%) → `Blur` → `All-pass Delay` ×2 → `Saturator` → `Audio Out`
- **Brain:** `S/H LFO` (slewed) → each Phasor **rate** attenuator (grain rates breathe); `LFO` (0.006 Hz) → shared Wavetable **table position** (the cloud's multi-minute timbral journey); `Segments` (looping) → Pitch Shift **mix** (shimmer swells).

**Why it works:** window × oscillator = a grain; several at inharmonic rates = a cloud. Because rates sit in the 7–12 Hz zone they read as *texture*, not rhythm. Everything then drifts.
**Evolve it:** this is the patch to feed real audio — recreate it in **FX Grid** with `Audio In` → `Mod Delay` micro-reads instead of Wavetable. Or skip ahead: Bitwig 6.1's **Sampler Fragments mode** (256 grains/voice) does industrial-strength granular before The Grid even starts — drone-ify its output through Recipe 4's furnace.

---

## 6. The evolution toolbox

Techniques that make a drone move on its own — mix and match into any recipe.

### 6.1 The slow-LFO lattice
Run 3–5 LFOs/S/H LFOs at **unrelated (mutually prime-ish) slow rates** — e.g. 0.05 / 0.031 / 0.013 / 0.008 Hz. Their combined state has an enormous repeat period: the patch is technically periodic, perceptually never. Patch each through `Attenuate` to 2–4 destinations with *different small depths*. Rule of thumb: **many shallow modulations beat one deep one.**

### 6.2 Drawn time: Segments & the Phasor+Data score
`Segments` in Looping mode is an arbitrary hand-drawn LFO — draw a 2–4 minute arc for your most dramatic parameter (fold drive, loop gain, vowel morph). For multi-parameter "scenes," run one very slow `Phasor` into several `Steps`/`Pitches` data tables: a score sequencer living inside the patch.

### 6.3 Cross-coupling with Follower
Patch `Follower` on layer A's audio → (Attenuate) → a parameter of layer B: swells in the bed open the trouble layer's filter; clanks duck the hum. Two cross-couplings make a patch feel *causal* — like machinery with interacting parts. (Keep depths small; cross-coupling loves to oscillate.)

### 6.4 Feedback as an evolution engine
Even without Recipe 4's full furnace, a small `Long Delay` loop (gain 0.6–0.75) around any resonant element accumulates history — the patch's past keeps influencing its present. Always: High-pass in loop, Attenuate as gain, Saturator as ceiling.

### 6.5 Random, but civilized
`S/H LFO` slewed = drift. `Dice`+`Scale` = in-key surprise. `Chance` on triggers = sparse events. `Shift Register` = one random stream echoed across 8 destinations in time — the same "decision" rippling through the machine.

### 6.6 Voice stacking as macro-thickness
Poly Grid inspector → Voices 4–8; **Voice Stack** modulator spreads detune/pan/timbre per stacked voice. One held note becomes a weather system. Modulate the spread slowly for size that breathes.

### 6.7 Stereo strategy
Stereo-ize on level utilities (invert right channel) · `Ø Wrap` phase offsets per side · `Stereo Split` → process M/S differently → `Stereo Merge`. Keep the Sub mono; let everything above ~300 Hz drift apart.

---

## 7. Finishing outside The Grid

- **Device-panel modulators** on the Grid device (Random, LFO, Curves/Segments/Slopes/Scrawl MSEGs, Steps, ParSeq-8) can drive any Grid parameter you exposed as a remote control — a second modulation layer with zero patch clutter. Conversely, `Modulator Out` sends Grid signals *outward* to the rest of the chain.
- **The classic industrial drone FX chain (after the Grid):** `Filter+` or `Sweep` (animated color; they host the same 5.1 filters/shapers) → `Delay+` (long, diffused) → `Convolution` (load unusual IRs: stairwells, pipes, metal tanks — *this* is your reverb) → `EQ+` (carve mud around 300 Hz, tame 2–4 kHz harshness) → `Peak Limiter`.
- **Resample ruthlessly.** Bounce 2–5 minute passes, then slice/stretch in the 6.1 **Sampler** (Spectral mode for extreme stretches, Fragments for granular re-clouds) and feed favorites back through an FX Grid. Industrial texture work is iterative by nature.
- **Arrangement:** drones read as music when *something* changes every 30–60 s. Automate one macro (loop gain, fold drive, vowel morph) per section; change the project key [6.0] for tectonic shifts.

---

## Appendix A — Starter shopping list (the 20-module core kit)

`Swarm · Sub · Union · Sine · Noise · Wavetable` — sources
`Low-pass MG · SVF · Comb · Vowels · Ripple · High-pass` — color
`Wavefolder · Saturator · Heat · Bit-8` — grit
`LFO · S/H LFO · Segments · ADSR` — movement
`Long Delay · Blur · Chorus+` — space
`Mixer · Blend · Attenuate · Bias · Amplify · Value · Product` — glue
*(Yes, that's more than 20. Nobody's counting in a foundry.)*

## Appendix B — Safety card for feedback patches

1. Peak Limiter on the master **before** you patch the loop.
2. Loop gain lives on a dedicated `Attenuate` — label it, map it to a remote control.
3. `High-pass` (≥20 Hz) inside every loop (DC kills speakers quietly).
4. `Saturator`/`Hard Clip` inside the loop as ceiling.
5. Start monitors low. Feedback jumps; ears don't grow back.
