(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  function createEngine(canvas, config) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) {
      throw new Error("2D canvas context is not available.");
    }

    const state = GC.Entities.createInitialState(config);
    state.currentLevel = 1;
    state.player = GC.Player.createPlayer(config);
    state.bells = GC.Bells.createBells();
    state.mechanisms = GC.Mechanisms.createMechanisms(state.bells);
    state.ballast = GC.Ballast.createBallastSystem(state.currentLevel);
    state.chords = GC.Chords.createChordSystem(state.currentLevel);
    state.gravity = GC.Gravity.createGravitySystem();
    state.hud = GC.Hud.createHudState(state.currentLevel);
    state.tutorial = GC.Tutorial.createTutorialState();
    state.gameOver = false;
    state.levelComplete = false;
    state.paused = false;
    state.gameOverReason = "";
    const input = GC.Input.createInput();
    const audio = GC.Audio.createAudioEngine();

    function resetGame(levelNumber) {
      if (typeof levelNumber === "number") {
        state.currentLevel = levelNumber;
      }
      state.player = GC.Player.createPlayer(config);
      state.bells = GC.Bells.createBells();
      state.mechanisms = GC.Mechanisms.createMechanisms(state.bells);
      state.ballast = GC.Ballast.createBallastSystem(state.currentLevel);
      state.chords = GC.Chords.createChordSystem(state.currentLevel);
      state.gravity = GC.Gravity.createGravitySystem();
      state.hud = GC.Hud.createHudState(state.currentLevel);
      state.tutorial = state.currentLevel === 1 ? GC.Tutorial.createTutorialState() : null;
      state.gameOver = false;
      state.levelComplete = false;
      state.paused = false;
      state.gameOverReason = "";
    }

    function setPaused(paused) {
      state.paused = Boolean(paused);
      lastTimestamp = 0;
    }

    function togglePause() {
      if (state.gameOver || state.levelComplete) return state.paused;
      setPaused(!state.paused);
      return state.paused;
    }

    function handleBellStruck(bell) {
      if (state.gameOver || state.levelComplete) return;
      GC.Tutorial.notifyBellStrike(state.tutorial);
      GC.Mechanisms.triggerMechanism(state.mechanisms, bell.id);
      const prevUnlocked = state.chords.chords.filter(function (c) { return c.unlocked; }).length;
      const prevWrong = state.chords.wrongFlash;
      GC.Chords.handleBellStrike(state.chords, bell, state.mechanisms, audio);
      const newUnlocked = state.chords.chords.filter(function (c) { return c.unlocked; }).length;

      GC.Hud.recordAction(state.hud);
      if (state.chords.allUnlocked) {
        state.levelComplete = true;
        GC.Hud.showFeedback(state.hud, "success", "\u2713 LEVEL " + state.currentLevel + " COMPLETE!");
        if (audio.playLevelComplete) audio.playLevelComplete();
        return;
      } else if (newUnlocked > prevUnlocked) {
        GC.Hud.showFeedback(state.hud, "success", "\u2713 CHORD COMPLETE \u00B7 GATE UNLOCKED");
      } else if (state.chords.wrongFlash > prevWrong) {
        GC.Hud.showFeedback(state.hud, "error", "\u2715 INCORRECT BELL (" + bell.note + ") \u00B7 RESET");
      } else {
        GC.Hud.showFeedback(state.hud, "success", "\u266A STRUCK " + bell.note);
      }

      const shifted = GC.Gravity.registerAction(state.gravity, audio);
      if (shifted) {
        GC.Ballast.triggerGravityImpulse(state.ballast, GC.Gravity.getDirection(state.gravity));
      }
    }

    const world = config.world;
    const display = config.display;

    const viewport = {
      viewWidth: Math.max(display.minWidth, window.innerWidth),
      viewHeight: Math.max(display.minHeight, window.innerHeight),
      dpr: 1,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      gameplayWidth: world.width,
      gameplayHeight: world.height,
    };

    let lastTimestamp = 0;
    let rafId = null;
    let resizeObserver = null;
    let hoverWorldPos = null;

    function updateViewportMetrics() {
      const container = canvas.parentElement;
      const rect = container
        ? container.getBoundingClientRect()
        : { width: window.innerWidth, height: window.innerHeight };

      const viewW = Math.max(display.minWidth, Math.floor(rect.width || window.innerWidth));
      const viewH = Math.max(display.minHeight, Math.floor(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, display.maxDpr);

      const scale = Math.min(viewW / world.width, viewH / world.height);
      const offsetX = (viewW - world.width * scale) * 0.5;
      const offsetY = (viewH - world.height * scale) * 0.5;

      viewport.viewWidth = viewW;
      viewport.viewHeight = viewH;
      viewport.dpr = dpr;
      viewport.scale = scale;
      viewport.offsetX = offsetX;
      viewport.offsetY = offsetY;

      const targetW = Math.max(1, Math.round(viewW * dpr));
      const targetH = Math.max(1, Math.round(viewH * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      canvas.style.width = viewW + "px";
      canvas.style.height = viewH + "px";

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
    }

    function screenToWorld(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      return {
        x: (localX - viewport.offsetX) / viewport.scale,
        y: (localY - viewport.offsetY) / viewport.scale,
      };
    }

    function worldToScreen(worldX, worldY) {
      return {
        x: viewport.offsetX + worldX * viewport.scale,
        y: viewport.offsetY + worldY * viewport.scale,
      };
    }

    function handleVisibilityChange() {
      if (!document.hidden) {
        lastTimestamp = 0;
      }
    }

    function handlePointerMove(e) {
      hoverWorldPos = screenToWorld(e.clientX, e.clientY);
    }

    function handlePointerLeave() {
      hoverWorldPos = null;
      canvas.style.cursor = "default";
    }

    function handlePointerDown(e) {
      audio.unlock();
      if (state.levelComplete) {
        resetGame(state.currentLevel === 1 ? 2 : 1);
        return;
      }
      if (state.gameOver) {
        resetGame(state.currentLevel);
        return;
      }
      const worldPos = screenToWorld(e.clientX, e.clientY);
      hoverWorldPos = worldPos;
      GC.Bells.strikeBellAtPoint(
        state.bells,
        worldPos.x,
        worldPos.y,
        state.player,
        audio,
        handleBellStruck
      );
    }

    function handleFirstKeyDown(e) {
      audio.unlock();
      if (e && e.code === "Digit1" && !e.repeat) {
        resetGame(1);
        return;
      }
      if (e && e.code === "Digit2" && !e.repeat) {
        resetGame(2);
        return;
      }
      if (state.levelComplete) {
        if (e && (e.code === "KeyR" || e.code === "Enter" || e.code === "Space")) {
          resetGame(state.currentLevel === 1 ? 2 : 1);
        }
        return;
      }
      if (state.gameOver) {
        if (e && (e.code === "KeyR" || e.code === "Enter" || e.code === "Space")) {
          resetGame(state.currentLevel);
        }
        return;
      }
      if (e && e.code === "KeyR" && !e.repeat) {
        GC.Chords.closeAllGates(state.chords, audio);
        const shifted = GC.Gravity.registerAction(state.gravity, audio);
        if (shifted) {
          GC.Ballast.triggerGravityImpulse(state.ballast, GC.Gravity.getDirection(state.gravity));
        }
      }
    }

    function tick(timestamp) {
      if (document.hidden) {
        rafId = global.requestAnimationFrame(tick);
        return;
      }

      if (lastTimestamp === 0) {
        lastTimestamp = timestamp;
      }

      const rawDelta = (timestamp - lastTimestamp) / 1000;
      const dt = Math.min(Math.max(rawDelta, 0), config.timing.maxDeltaSeconds);
      lastTimestamp = timestamp;

      const gravityDir = GC.Gravity.getDirection(state.gravity);
      GC.Entities.updateState(state, dt, gravityDir);

      if (!state.gameOver && !state.levelComplete && !state.paused) {
        const gateColliders = GC.Chords.getLockedGateColliders(state.chords);
        GC.Player.updatePlayer(
          state.player,
          input,
          GC.Level.DECK_LAYOUT,
          config,
          dt,
          state.elapsed,
          state.ballast.cannons,
          gateColliders,
          gravityDir
        );
        GC.Ballast.updateBallastSystem(
          state.ballast,
          GC.Level.DECK_LAYOUT,
          state.mechanisms,
          config,
          audio,
          dt,
          state.elapsed,
          gravityDir
        );
        if (GC.Ballast.checkPlayerHazard(state.ballast, state.player)) {
          state.gameOver = true;
          state.gameOverReason = "Crushed by Shifting Cannon Ballast";
          if (audio.playGameOver) audio.playGameOver();
        }
        const hoveredBell = GC.Bells.updateBells(
          state.bells,
          state.player,
          input,
          audio,
          dt,
          hoverWorldPos,
          handleBellStruck
        );
        GC.Mechanisms.updateMechanisms(state.mechanisms, dt);
        GC.Chords.updateChordSystem(state.chords, dt);
        GC.Gravity.updateGravitySystem(state.gravity, dt);
        GC.Hud.updateHud(state.hud, dt);
        GC.Tutorial.updateTutorial(state.tutorial, state, dt);
        canvas.style.cursor = hoveredBell ? "pointer" : "default";
      } else {
        canvas.style.cursor = "pointer";
      }

      GC.Scene.render(ctx, viewport, state, config);

      rafId = global.requestAnimationFrame(tick);
    }

    function start() {
      updateViewportMetrics();
      input.attach();
      canvas.addEventListener("pointermove", handlePointerMove);
      canvas.addEventListener("pointerleave", handlePointerLeave);
      canvas.addEventListener("pointerdown", handlePointerDown);
      global.addEventListener("keydown", handleFirstKeyDown);
      global.addEventListener("resize", updateViewportMetrics);
      document.addEventListener("visibilitychange", handleVisibilityChange);

      if (typeof global.ResizeObserver === "function" && canvas.parentElement) {
        resizeObserver = new global.ResizeObserver(updateViewportMetrics);
        resizeObserver.observe(canvas.parentElement);
      }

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
      input.detach();
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      global.removeEventListener("keydown", handleFirstKeyDown);
      global.removeEventListener("resize", updateViewportMetrics);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
    }

    return {
      start: start,
      stop: stop,
      resetGame: resetGame,
      setPaused: setPaused,
      togglePause: togglePause,
      resize: updateViewportMetrics,
      screenToWorld: screenToWorld,
      worldToScreen: worldToScreen,
      viewport: viewport,
      state: state,
    };
  }

  GC.Engine = {
    createEngine: createEngine,
  };
})(window);
