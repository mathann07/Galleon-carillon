# Galleon Carillon

A 2D HTML5 Canvas game set around a dark sunken underwater pirate galleon.

## Project Structure

```text
Galleon carillon/
├── index.html          # Single-screen HTML shell and script loader
├── css/
│   └── styles.css      # Full-viewport layout and title overlay styling
└── js/
    ├── config.js       # World dimensions, palette, and ambient entity counts
    ├── entities.js     # Ambient bubbles, plankton, light rays, and kelp state
    ├── scene.js        # Procedural dark underwater pirate galleon renderer
    ├── engine.js       # HiDPI resize handler and requestAnimationFrame loop
    └── main.js         # Entry point that initializes the game engine
```

## Run Locally

Open `index.html` directly in any modern browser, or serve the folder with a local HTTP server (for example, `python -m http.server`).
