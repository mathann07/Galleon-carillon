(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  // Sunken galleon deck layout: platforms, ship structures, rigging, chains, and decor.
  const DECK_LAYOUT = {
    // Walkable / structural wooden platforms in 1280x720 virtual world space
    platforms: [
      {
        id: "main-deck",
        type: "deck",
        x: 240,
        y: 556,
        width: 780,
        height: 28,
        plankCount: 9,
        moss: true,
      },
      {
        id: "forecastle",
        type: "forecastle",
        x: 92,
        y: 446,
        width: 242,
        height: 26,
        plankCount: 4,
        moss: true,
      },
      {
        id: "quarterdeck",
        type: "quarterdeck",
        x: 922,
        y: 430,
        width: 288,
        height: 26,
        plankCount: 5,
        moss: true,
      },
      {
        id: "fore-crosstree",
        type: "mast-platform",
        x: 342,
        y: 332,
        width: 146,
        height: 18,
        plankCount: 3,
        moss: false,
      },
      {
        id: "hanging-cargo",
        type: "hanging",
        x: 572,
        y: 376,
        width: 158,
        height: 20,
        plankCount: 3,
        swayAmp: 6,
        swayFreq: 0.9,
        moss: true,
      },
      {
        id: "crows-nest",
        type: "mast-platform",
        x: 584,
        y: 208,
        width: 132,
        height: 18,
        plankCount: 3,
        moss: false,
      },
      {
        id: "mizzen-platform",
        type: "mast-platform",
        x: 822,
        y: 298,
        width: 138,
        height: 18,
        plankCount: 3,
        moss: false,
      },
    ],

    // Wooden stairs connecting main deck to forecastle and quarterdeck
    stairs: [
      { x1: 314, y1: 458, x2: 392, y2: 556, steps: 5 },
      { x1: 938, y1: 442, x2: 862, y2: 556, steps: 6 },
    ],

    // Masts rising from the sunken deck
    masts: [
      { x: 415, topY: 132, bottomY: 562, width: 18, broken: false },
      { x: 650, topY: 82, bottomY: 562, width: 22, broken: false },
      { x: 891, topY: 162, bottomY: 562, width: 16, broken: true },
    ],

    // Hanging and draped iron chains
    chains: [
      { x1: 594, y1: 226, x2: 590, y2: 376, linkSize: 9, sway: 0.4 },
      { x1: 706, y1: 226, x2: 710, y2: 376, linkSize: 9, sway: 0.4 },
      { x1: 118, y1: 470, x2: 68, y2: 616, linkSize: 11, sag: 28, sway: 0.25 },
      { x1: 960, y1: 298, x2: 960, y2: 430, linkSize: 8, sway: 0.35 },
    ],

    // Draped hemp ropes & rigging lines
    ropes: [
      { x1: 120, y1: 446, x2: 415, y2: 170, sag: 26, thickness: 3, sway: 0.5 },
      { x1: 415, y1: 170, x2: 650, y2: 125, sag: 34, thickness: 3, sway: 0.6 },
      { x1: 650, y1: 125, x2: 891, y2: 190, sag: 30, thickness: 3, sway: 0.55 },
      { x1: 891, y1: 190, x2: 1175, y2: 430, sag: 36, thickness: 2.8, sway: 0.45 },
      { x1: 415, y1: 332, x2: 584, y2: 208, sag: 18, thickness: 2.4, sway: 0.4 },
      { x1: 716, y1: 208, x2: 822, y2: 298, sag: 18, thickness: 2.4, sway: 0.4 },
    ],

    // Rope ladders (ratlines)
    ropeLadders: [
      { topX: 415, topY: 348, bottomLeftX: 356, bottomRightX: 404, bottomY: 554, rungs: 9 },
      { topX: 891, topY: 316, bottomLeftX: 882, bottomRightX: 924, bottomY: 554, rungs: 10 },
    ],

    // Swaying brass lanterns
    lanterns: [
      { x: 242, y: 472, length: 24, radius: 7, phase: 0.3 },
      { x: 525, y: 492, length: 26, radius: 7.5, phase: 1.4 },
      { x: 778, y: 492, length: 26, radius: 7.5, phase: 2.5 },
      { x: 1170, y: 368, length: 22, radius: 8, phase: 0.9 },
    ],

    // Decorative props on platforms
    barrels: [
      { x: 462, y: 556, w: 28, h: 36, tilt: -0.06 },
      { x: 492, y: 556, w: 26, h: 34, tilt: 0.08 },
      { x: 178, y: 446, w: 26, h: 32, tilt: -0.04 },
    ],

    crates: [
      { x: 726, y: 524, w: 36, h: 32 },
      { x: 760, y: 530, w: 28, h: 26 },
      { x: 642, y: 352, w: 26, h: 24 },
    ],

    corals: [
      { x: 266, y: 556, scale: 1.0, tone: "teal", branches: 4 },
      { x: 558, y: 556, scale: 0.85, tone: "pink", branches: 3 },
      { x: 834, y: 556, scale: 1.1, tone: "amber", branches: 4 },
      { x: 1024, y: 430, scale: 0.9, tone: "teal", branches: 3 },
      { x: 146, y: 446, scale: 0.85, tone: "pink", branches: 3 },
    ],
  };

  GC.Level = {
    DECK_LAYOUT: DECK_LAYOUT,
  };
})(window);
