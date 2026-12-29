(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  GC.CONFIG = {
    world: {
      width: 1280,
      height: 720,
      centerX: 640,
      centerY: 360,
    },
    timing: {
      maxDeltaSeconds: 0.05,
    },
    counts: {
      ambientBubbles: 42,
      hullBubbles: 24,
      plankton: 72,
      rays: 7,
    },
    palette: {
      abyssTop: "#0a3249",
      abyssUpperMid: "#062135",
      abyssLowerMid: "#031320",
      abyssBottom: "#01070e",
      surfaceGlow: "rgba(92, 198, 214, 0.2)",
      rayColor: "rgba(116, 214, 224, 0.08)",
      farReef: "#03111c",
      midReef: "#041624",
      seabedBack: "#061b26",
      seabedMid: "#08202c",
      seabedFront: "#04121b",
      seabedHighlight: "rgba(86, 168, 178, 0.14)",
      hullDark: "#120f0e",
      hullMid: "#1e1714",
      hullLight: "#2c211b",
      hullTrim: "#3f2e22",
      hullMoss: "rgba(28, 72, 66, 0.45)",
      rigging: "rgba(18, 24, 28, 0.85)",
      sailBase: "#1c2d35",
      sailShade: "#101e26",
      sailEdge: "rgba(120, 182, 188, 0.14)",
      brassDark: "#6a4c21",
      brassLight: "#d8a552",
      lanternCore: "#ffe4a3",
      lanternGlow: "rgba(245, 177, 78, 0.34)",
      planktonTeal: "#68e2db",
      planktonGold: "#f0c878",
      kelpBack: "#052024",
      kelpFront: "#04161a",
      kelpHighlight: "rgba(62, 152, 142, 0.22)",
    },
  };
})(window);
