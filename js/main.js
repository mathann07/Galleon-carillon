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
    engine.setPaused(true);
    engine.start();
    GC.instance = engine;

    const menuOverlay = document.getElementById("menu-overlay");
    const instructionsOverlay = document.getElementById("instructions-overlay");
    const pauseOverlay = document.getElementById("pause-overlay");
    const quickControls = document.getElementById("quick-controls");

    function showOnly(overlay) {
      menuOverlay.classList.add("hidden");
      instructionsOverlay.classList.add("hidden");
      pauseOverlay.classList.add("hidden");
      if (overlay) {
        overlay.classList.remove("hidden");
      }
    }

    function launchLevel(levelNumber) {
      engine.resetGame(levelNumber);
      engine.setPaused(false);
      showOnly(null);
      quickControls.classList.remove("hidden");
    }

    function openMenu() {
      engine.setPaused(true);
      quickControls.classList.add("hidden");
      showOnly(menuOverlay);
    }

    function handleTogglePause() {
      if (!menuOverlay.classList.contains("hidden") || !instructionsOverlay.classList.contains("hidden")) {
        return;
      }
      const paused = engine.togglePause();
      showOnly(paused ? pauseOverlay : null);
    }

    document.getElementById("btn-play-l1").addEventListener("click", function () {
      launchLevel(1);
    });
    document.getElementById("btn-play-l2").addEventListener("click", function () {
      launchLevel(2);
    });
    document.getElementById("btn-instructions").addEventListener("click", function () {
      showOnly(instructionsOverlay);
    });
    document.getElementById("btn-close-instructions").addEventListener("click", function () {
      showOnly(menuOverlay);
    });

    document.getElementById("btn-pause").addEventListener("click", handleTogglePause);
    document.getElementById("btn-resume").addEventListener("click", function () {
      engine.setPaused(false);
      showOnly(null);
    });
    document.getElementById("btn-restart").addEventListener("click", function () {
      launchLevel(engine.state.currentLevel || 1);
    });
    document.getElementById("btn-pause-restart").addEventListener("click", function () {
      launchLevel(engine.state.currentLevel || 1);
    });
    document.getElementById("btn-menu").addEventListener("click", openMenu);
    document.getElementById("btn-pause-menu").addEventListener("click", openMenu);

    global.addEventListener("keydown", function (e) {
      if ((e.code === "KeyP" || e.code === "Escape") && !e.repeat) {
        handleTogglePause();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})(window);
