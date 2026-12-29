(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  function createEngine(canvas, config) {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("2D canvas context is not available.");
    }

    const state = GC.Entities.createInitialState(config);
    let viewWidth = window.innerWidth;
    let viewHeight = window.innerHeight;
    let lastTimestamp = 0;
    let rafId = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewWidth = window.innerWidth;
      viewHeight = window.innerHeight;

      canvas.width = Math.round(viewWidth * dpr);
      canvas.height = Math.round(viewHeight * dpr);
      canvas.style.width = viewWidth + "px";
      canvas.style.height = viewHeight + "px";

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function tick(timestamp) {
      if (lastTimestamp === 0) {
        lastTimestamp = timestamp;
      }

      const rawDelta = (timestamp - lastTimestamp) / 1000;
      const dt = Math.min(Math.max(rawDelta, 0), config.timing.maxDeltaSeconds);
      lastTimestamp = timestamp;

      GC.Entities.updateState(state, dt);
      GC.Scene.render(ctx, viewWidth, viewHeight, state, config);

      rafId = global.requestAnimationFrame(tick);
    }

    function start() {
      resize();
      global.addEventListener("resize", resize);
      if (rafId === null) {
        lastTimestamp = 0;
        rafId = global.requestAnimationFrame(tick);
      }
    }

    function stop() {
      if (rafId !== null) {
        global.cancelAnimationFrame(rafId);
        rafId = null;
      }
      global.removeEventListener("resize", resize);
    }

    return {
      start: start,
      stop: stop,
      resize: resize,
      state: state,
    };
  }

  GC.Engine = {
    createEngine: createEngine,
  };
})(window);
