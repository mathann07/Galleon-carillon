# Galleon Carillon

A 2D HTML5 Canvas game set on a dark sunken underwater pirate galleon deck.

## Project Structure

```text
Galleon carillon/
├── index.html          # Single-screen HTML shell and script loader
├── css/
│   └── styles.css      # Full-viewport layout and title overlay styling
└── js/
    ├── config.js       # World dimensions, palette, player & display settings
    ├── level.js        # Sunken galleon deck platforms, structures, ropes, chains, and props
    ├── audio.js        # Web Audio API underwater carillon bell synthesizer
    ├── bells.js        # Tuned deck bells with unique musical tones and visual styles
    ├── mechanisms.js   # Ropes, rotating pulleys, and reactive ballast counterweights
    ├── chords.js       # Harmonic chord sequences and acoustic gate unlocks
    ├── gravity.js      # 90-degree clockwise gravity rotation every 5 actions
    ├── hud.js          # Unified HUD (level, actions, gravity, bells, chord, gates)
    ├── tutorial.js     # Level 1 guided tutorial room objectives
    ├── ballast.js      # Movable cannon ballast physics, collisions, and lock plates
    ├── input.js        # Keyboard controls (Arrow keys, WASD, Space/E)
    ├── player.js       # Player diver character, animations, and AABB collision detection
    ├── entities.js     # Ambient bubbles, plankton, light rays, and kelp state
    ├── scene.js        # Procedural 2D underwater galleon deck renderer
    ├── engine.js       # HiDPI resize handler and requestAnimationFrame loop
    └── main.js         # Entry point that initializes the game engine
```

## Run Locally

Open `index.html` directly in any modern browser, or serve the folder with a local HTTP server (for example, `python -m http.server`).
