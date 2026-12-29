(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  function bootstrap() {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) {
      console.error("Galleon Carillon: #game-canvas element not found.");
      return;
    }

    const engine = GC.Engine.createEngine(canvas, GC.CONFIG);
    engine.start();
    GC.instance = engine;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})(window);
