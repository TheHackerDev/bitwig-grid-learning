# bitwig-grid-learning

Learning materials for **The Grid** in Bitwig Studio, starting with industrial, evolving drone design.

## Contents

| File | What it is |
|---|---|
| [`docs/industrial-drone-grid-reference.md`](docs/industrial-drone-grid-reference.md) | The full reference document: how The Grid thinks, a module-by-module reference for drone work, the general patching architecture, six reference patch designs, evolution techniques, and finishing tips. Covers Bitwig Studio up to **6.1**, with version tags on newer modules. |
| [`docs/index.html`](docs/index.html) | The same material as a self-contained web page: visual patch diagrams for all six recipes (SVG, color-coded by signal type), scannable module cards, and a live Web Audio demo of the core drone architecture. Open it directly in a browser — no build step, no dependencies. |
| [`docs/lessons/`](docs/lessons/) | **110 standalone lesson pages** — one per concept, Grid device, and module card on the main page. Each lesson starts at beginner level and works up to advanced technique (What it is → First sound in 60 seconds → How it really works → In drone work → Advanced → Quick reference), so you can go deep only on the things you don't already know. Every concept/module card on the main page links to its lesson; [`docs/lessons/index.html`](docs/lessons/index.html) is the full directory. |

## Viewing the web page

- **Locally:** open `docs/index.html` in any browser.
- **GitHub Pages:** enable Pages for this repo (Settings → Pages → deploy from branch, folder `/docs`) and the guide will be served at your Pages URL.

## The six reference patches

1. **Foundry Bed** — first drone: detuned Swarm/Sub/Pulse layers with slow filter breathing
2. **Rust Choir** — ring-mod bell-metal with Vowels formant morphs
3. **Machine Room** — rectified-sine transformer hum, noise-fed Comb, probability-gated clanks
4. **Feedback Furnace** — self-evolving Long Delay feedback loop with Freq Shift+ smear
5. **Tectonic Drift** — generative in-key chord drift using the 6.0 Scale / Root Key modules
6. **Grain Static** — pseudo-granular cloud built from Phasor + Window + Wavetable phase reads
