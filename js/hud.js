(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  function createHudState(levelNumber) {
    const lvl = levelNumber === 2 ? 2 : 1;
    return {
      level: lvl,
      levelName: lvl === 2 ? "Split-Hull Depths" : "Sunken Deck",
      totalActions: 0,
      feedback: null, // { type: "success"|"error", text: string, timer: number, maxTimer: number }
      edgeFlashAlpha: 0,
      edgeFlashColor: "104, 226, 219",
    };
  }

  function showFeedback(hud, type, text) {
    hud.feedback = {
      type: type,
      text: text,
      timer: 1.8,
      maxTimer: 1.8,
    };
    hud.edgeFlashAlpha = 0.42;
    hud.edgeFlashColor = type === "error" ? "255, 102, 88" : "104, 226, 219";
  }

  function recordAction(hud) {
    hud.totalActions += 1;
  }

  function updateHud(hud, dt) {
    if (hud.feedback) {
      hud.feedback.timer -= dt;
      if (hud.feedback.timer <= 0) {
        hud.feedback = null;
      }
    }
    if (hud.edgeFlashAlpha > 0) {
      hud.edgeFlashAlpha = Math.max(0, hud.edgeFlashAlpha - dt * 1.6);
    }
  }

  function drawPanel(ctx, x, y, w, h, borderColor) {
    ctx.fillStyle = "rgba(3, 14, 24, 0.78)";
    ctx.strokeStyle = borderColor || "rgba(216, 165, 82, 0.4)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();
  }

  function drawHud(ctx, state, config) {
    const hud = state.hud;
    if (!hud) return;

    const world = config.world;
    const gravity = state.gravity;
    const chords = state.chords;
    const bells = state.bells || [];
    const ballast = state.ballast;

    ctx.save();

    // 1. Subtle screen-edge flash for success / error feedback
    if (hud.edgeFlashAlpha > 0.01) {
      ctx.strokeStyle = "rgba(" + hud.edgeFlashColor + ", " + hud.edgeFlashAlpha.toFixed(3) + ")";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, world.width - 10, world.height - 10);
    }

    // 2. Top-left panel: Level Info + Gate Status + Chord Progress
    const unlockedGates = chords ? chords.chords.filter(function (c) { return c.unlocked; }).length : 0;
    const totalGates = chords ? chords.chords.length : 0;
    drawPanel(
      ctx,
      16,
      16,
      250,
      92,
      chords && chords.wrongFlash > 0
        ? "rgba(255, 110, 94, 0.9)"
        : "rgba(216, 165, 82, 0.42)"
    );

    ctx.textAlign = "left";
    ctx.font = "bold 11px Georgia, serif";
    ctx.fillStyle = "#f0c878";
    ctx.fillText("LVL " + hud.level + " \u00B7 " + hud.levelName.toUpperCase(), 28, 34);

    ctx.font = "10px Georgia, serif";
    ctx.fillStyle = "rgba(132, 206, 212, 0.92)";
    ctx.fillText("GATES: " + unlockedGates + " / " + totalGates + " OPEN", 28, 50);

    if (chords && !chords.allUnlocked) {
      const active = chords.chords[chords.activeIndex];
      ctx.font = "bold 10px Georgia, serif";
      ctx.fillStyle = "#efd49d";
      const timerLabel =
        chords.comboLimit > 0 && chords.progress > 0
          ? "  (" + chords.comboTimer.toFixed(1) + "s)"
          : "";
      ctx.fillText("CHORD: " + active.name.toUpperCase() + timerLabel, 28, 68);

      for (let i = 0; i < active.notes.length; i += 1) {
        const px = 28 + i * 48;
        const py = 75;
        const done = i < chords.progress;
        const next = i === chords.progress;

        ctx.fillStyle = done
          ? active.colors[i]
          : next
            ? "rgba(255, 255, 255, 0.14)"
            : "rgba(255, 255, 255, 0.05)";
        ctx.strokeStyle = active.colors[i];
        ctx.lineWidth = next ? 1.8 : 1;
        ctx.beginPath();
        ctx.roundRect(px, py, 36, 20, 4);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.font = "bold 10px Georgia, serif";
        ctx.fillStyle = done ? "#05141f" : active.colors[i];
        ctx.fillText(active.notes[i], px + 18, py + 13);

        if (i < active.notes.length - 1) {
          ctx.fillStyle = "rgba(239, 212, 157, 0.7)";
          ctx.fillText("\u2192", px + 42, py + 13);
        }
      }
    } else {
      ctx.font = "bold 11px Georgia, serif";
      ctx.fillStyle = "#68e2db";
      ctx.fillText("ALL ACOUSTIC GATES UNLOCKED", 28, 82);
    }

    // 3. Top-right panel: Player Actions + Gravity Direction + Ballast Locks
    const dir = gravity && GC.Gravity ? GC.Gravity.getDirection(gravity) : { name: "DOWN", symbol: "\u2193" };
    const actionsUntilShift = gravity ? gravity.actionsPerShift - gravity.actionCount : 5;
    drawPanel(
      ctx,
      world.width - 236,
      16,
      220,
      74,
      gravity && gravity.shiftFlash > 0
        ? "rgba(104, 226, 219, 0.9)"
        : "rgba(216, 165, 82, 0.42)"
    );

    ctx.textAlign = "left";
    ctx.font = "bold 11px Georgia, serif";
    ctx.fillStyle = "#efd49d";
    ctx.fillText("ACTIONS: " + hud.totalActions, world.width - 224, 34);
    ctx.textAlign = "right";
    ctx.font = "10px Georgia, serif";
    ctx.fillStyle = "rgba(132, 206, 212, 0.9)";
    ctx.fillText("SHIFT IN: " + actionsUntilShift, world.width - 28, 34);

    ctx.textAlign = "left";
    ctx.font = "bold 11px Georgia, serif";
    ctx.fillStyle = gravity && gravity.shiftFlash > 0 ? "#68e2db" : "#f0c878";
    ctx.fillText("GRAVITY: " + dir.name + " " + dir.symbol, world.width - 224, 54);

    if (ballast) {
      ctx.font = "10px Georgia, serif";
      ctx.fillStyle = ballast.puzzleSolved ? "#68e2db" : "rgba(239, 212, 157, 0.85)";
      ctx.fillText(
        "BALLAST LOCKS: " + ballast.engagedCount + " / " + ballast.plates.length,
        world.width - 224,
        74
      );
    }

    // 4. Bottom-center compact Bell Status bar
    const barW = 316;
    const barH = 38;
    const barX = (world.width - barW) * 0.5;
    const barY = world.height - barH - 12;
    drawPanel(ctx, barX, barY, barW, barH);

    ctx.font = "bold 10px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(239, 212, 157, 0.8)";
    ctx.fillText("BELLS:", barX + 12, barY + 23);

    for (let b = 0; b < bells.length; b += 1) {
      const bell = bells[b];
      const bx = barX + 66 + b * 40;
      const by = barY + 19;
      const active = bell.ringIntensity > 0.12;

      ctx.fillStyle = active ? bell.glowColor : "rgba(" + bell.glowRgb + ", 0.18)";
      ctx.strokeStyle = bell.glowColor;
      ctx.lineWidth = active ? 1.8 : 1;
      ctx.beginPath();
      ctx.roundRect(bx, by - 10, 32, 20, 4);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.font = "bold 10px Georgia, serif";
      ctx.fillStyle = active ? "#05141f" : bell.glowColor;
      ctx.fillText(bell.note, bx + 16, by + 3.5);
    }

    // 5. Center action feedback toast (success / incorrect)
    if (hud.feedback) {
      const alpha = Math.min(1, hud.feedback.timer / 0.4);
      const isError = hud.feedback.type === "error";
      ctx.globalAlpha = alpha;
      ctx.textAlign = "center";
      ctx.font = "bold 14px Georgia, serif";
      ctx.fillStyle = isError ? "#ff7262" : "#68e2db";
      ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
      ctx.shadowBlur = 8;
      ctx.fillText(hud.feedback.text, world.centerX, 118);
    }

    ctx.restore();
  }

  GC.Hud = {
    createHudState: createHudState,
    showFeedback: showFeedback,
    recordAction: recordAction,
    updateHud: updateHud,
    drawHud: drawHud,
  };
})(window);
