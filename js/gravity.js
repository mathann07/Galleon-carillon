(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  const DIRECTIONS = [
    { name: "DOWN", symbol: "\u2193", x: 0, y: 1, angle: 0 },
    { name: "LEFT", symbol: "\u2190", x: -1, y: 0, angle: Math.PI * 0.5 },
    { name: "UP", symbol: "\u2191", x: 0, y: -1, angle: Math.PI },
    { name: "RIGHT", symbol: "\u2192", x: 1, y: 0, angle: -Math.PI * 0.5 },
  ];

  function createGravitySystem() {
    return {
      dirIndex: 0,
      actionCount: 0,
      actionsPerShift: 5,
      shiftFlash: 0,
      bannerTimer: 0,
    };
  }

  function getDirection(gravity) {
    return DIRECTIONS[gravity.dirIndex] || DIRECTIONS[0];
  }

  function registerAction(gravity, audio) {
    gravity.actionCount += 1;
    if (gravity.actionCount >= gravity.actionsPerShift) {
      gravity.actionCount = 0;
      gravity.dirIndex = (gravity.dirIndex + 1) % DIRECTIONS.length;
      gravity.shiftFlash = 1.0;
      gravity.bannerTimer = 2.2;
      if (audio && audio.playGravityShift) {
        audio.playGravityShift();
      }
      return true;
    }
    return false;
  }

  function updateGravitySystem(gravity, dt) {
    if (gravity.shiftFlash > 0) {
      gravity.shiftFlash = Math.max(0, gravity.shiftFlash - dt * 1.4);
    }
    if (gravity.bannerTimer > 0) {
      gravity.bannerTimer = Math.max(0, gravity.bannerTimer - dt);
    }
  }

  function drawGravityHud(ctx, gravity, config) {
    const dir = getDirection(gravity);
    const w = 188;
    const h = 44;
    const x = (config.world.width - w) * 0.5;
    const y = config.world.height - h - 14;

    ctx.save();
    ctx.fillStyle = "rgba(3, 14, 24, 0.78)";
    ctx.strokeStyle = gravity.shiftFlash > 0
      ? "rgba(104, 226, 219, 0.9)"
      : "rgba(216, 165, 82, 0.4)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = "bold 11px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillStyle = gravity.shiftFlash > 0 ? "#68e2db" : "#efd49d";
    ctx.fillText("GRAVITY: " + dir.name + " " + dir.symbol, x + 12, y + 18);

    // 5 action pips showing progress to next 90° clockwise rotation
    for (let i = 0; i < gravity.actionsPerShift; i += 1) {
      const lit = i < gravity.actionCount;
      ctx.fillStyle = lit ? "#68e2db" : "rgba(216, 165, 82, 0.25)";
      ctx.beginPath();
      ctx.arc(x + 18 + i * 16, y + 32, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = "10px Georgia, serif";
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(132, 206, 212, 0.85)";
    ctx.fillText(gravity.actionCount + "/" + gravity.actionsPerShift, x + w - 12, y + 35);

    ctx.restore();

    if (gravity.bannerTimer > 0) {
      const alpha = Math.min(1, gravity.bannerTimer / 0.55);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = "bold 15px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f0c878";
      ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
      ctx.shadowBlur = 6;
      ctx.fillText("GRAVITY SHIFTED 90\u00B0 \u2192 " + dir.name + " " + dir.symbol, 640, 134);
      ctx.restore();
    }
  }

  GC.Gravity = {
    createGravitySystem: createGravitySystem,
    getDirection: getDirection,
    registerAction: registerAction,
    updateGravitySystem: updateGravitySystem,
    drawGravityHud: drawGravityHud,
  };
})(window);
