(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function createBubble(origin) {
    if (origin === "hull") {
      return {
        origin: "hull",
        x: randomRange(440, 860),
        y: randomRange(320, 560),
        radius: randomRange(1.5, 5.2),
        speedY: randomRange(22, 54),
        wobbleAmp: randomRange(5, 16),
        wobbleFreq: randomRange(1.2, 2.8),
        phase: randomRange(0, Math.PI * 2),
        alpha: randomRange(0.22, 0.58),
      };
    }

    return {
      origin: "ambient",
      x: randomRange(-180, 1460),
      y: randomRange(-60, 780),
      radius: randomRange(1.2, 4.4),
      speedY: randomRange(12, 34),
      wobbleAmp: randomRange(4, 14),
      wobbleFreq: randomRange(0.8, 2.1),
      phase: randomRange(0, Math.PI * 2),
      alpha: randomRange(0.14, 0.42),
    };
  }

  function createPlankton() {
    const isGold = Math.random() < 0.22;
    return {
      x: randomRange(-220, 1500),
      y: randomRange(-40, 740),
      radius: randomRange(0.8, 2.4),
      driftX: randomRange(-10, 10),
      driftY: randomRange(-8, 6),
      pulseFreq: randomRange(0.9, 2.6),
      phase: randomRange(0, Math.PI * 2),
      baseAlpha: randomRange(0.18, 0.62),
      tone: isGold ? "gold" : "teal",
    };
  }

  function createLightRay(index, total) {
    const spread = total > 1 ? index / (total - 1) : 0.5;
    return {
      xNorm: 0.1 + spread * 0.8 + randomRange(-0.04, 0.04),
      widthTop: randomRange(40, 95),
      widthBottom: randomRange(140, 290),
      angleOffset: randomRange(-0.1, 0.12),
      swaySpeed: randomRange(0.18, 0.36),
      phase: randomRange(0, Math.PI * 2),
      alpha: randomRange(0.035, 0.085),
    };
  }

  function createKelpCluster() {
    return [
      { x: 54, y: 745, height: 225, width: 15, segments: 7, layer: "back", phase: 0.2 },
      { x: 96, y: 750, height: 175, width: 13, segments: 6, layer: "back", phase: 1.5 },
      { x: 162, y: 742, height: 145, width: 11, segments: 6, layer: "back", phase: 2.7 },
      { x: 1126, y: 748, height: 165, width: 12, segments: 6, layer: "back", phase: 0.9 },
      { x: 1188, y: 752, height: 215, width: 15, segments: 7, layer: "back", phase: 2.1 },
      { x: 1236, y: 746, height: 185, width: 13, segments: 6, layer: "back", phase: 3.6 },
      { x: 18, y: 756, height: 270, width: 20, segments: 8, layer: "front", phase: 1.1 },
      { x: 132, y: 758, height: 205, width: 16, segments: 7, layer: "front", phase: 2.9 },
      { x: 1160, y: 760, height: 200, width: 16, segments: 7, layer: "front", phase: 0.6 },
      { x: 1258, y: 758, height: 280, width: 21, segments: 8, layer: "front", phase: 2.3 },
    ];
  }

  function createInitialState(config) {
    const bubbles = [];
    for (let i = 0; i < config.counts.ambientBubbles; i += 1) {
      bubbles.push(createBubble("ambient"));
    }
    for (let i = 0; i < config.counts.hullBubbles; i += 1) {
      bubbles.push(createBubble("hull"));
    }

    const plankton = [];
    for (let i = 0; i < config.counts.plankton; i += 1) {
      plankton.push(createPlankton());
    }

    const rays = [];
    for (let i = 0; i < config.counts.rays; i += 1) {
      rays.push(createLightRay(i, config.counts.rays));
    }

    return {
      elapsed: 0,
      bubbles: bubbles,
      plankton: plankton,
      rays: rays,
      kelp: createKelpCluster(),
    };
  }

  function updateState(state, dt, gravityDir) {
    state.elapsed += dt;
    const gx = gravityDir ? gravityDir.x : 0;
    const gy = gravityDir ? gravityDir.y : 1;

    for (let i = 0; i < state.bubbles.length; i += 1) {
      const bubble = state.bubbles[i];
      // Bubbles rise opposite to the active gravity direction
      bubble.x -= gx * bubble.speedY * 0.75 * dt;
      bubble.y -= gy * bubble.speedY * dt;

      if (bubble.x < -200) bubble.x = 1480;
      if (bubble.x > 1480) bubble.x = -200;
      if (bubble.y > 820) bubble.y = -40;

      if (bubble.y < -40) {
        if (bubble.origin === "hull") {
          bubble.x = randomRange(445, 860);
          bubble.y = randomRange(485, 575);
        } else {
          bubble.x = randomRange(-180, 1460);
          bubble.y = randomRange(740, 820);
        }
        bubble.radius = bubble.origin === "hull"
          ? randomRange(1.5, 5.2)
          : randomRange(1.2, 4.4);
      }
    }

    for (let i = 0; i < state.plankton.length; i += 1) {
      const mote = state.plankton[i];
      mote.x += mote.driftX * dt;
      mote.y += mote.driftY * dt;

      if (mote.x < -240) mote.x = 1520;
      if (mote.x > 1520) mote.x = -240;
      if (mote.y < -60) mote.y = 760;
      if (mote.y > 760) mote.y = -60;
    }
  }

  GC.Entities = {
    createInitialState: createInitialState,
    updateState: updateState,
  };
})(window);
