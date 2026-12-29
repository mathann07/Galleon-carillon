(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  const STEPS = [
    {
      id: "move",
      title: "1. BASIC MOVEMENT",
      hint: "Use WASD or Arrow Keys to swim and walk across the deck.",
    },
    {
      id: "strike",
      title: "2. BELL STRIKING",
      hint: "Press SPACE / E or Click a tuned bell to ring it.",
    },
    {
      id: "rigging",
      title: "3. RIGGING & BALLAST",
      hint: "Push a cannon ballast onto a glowing brass lock plate.",
    },
    {
      id: "chord",
      title: "4. HARMONIC CHORD",
      hint: "Strike C4 \u2192 E4 \u2192 G4 in order to unlock Gate 1.",
    },
    {
      id: "hazard",
      title: "5. BALLAST HAZARD",
      hint: "Avoid red-glowing cannons when gravity shifts every 5 actions!",
    },
  ];

  function createTutorialState() {
    return {
      stepIndex: 0,
      completed: false,
      startX: null,
      startY: null,
      movedEnough: false,
      bellStruck: false,
      hazardTimer: 0,
      completeBannerTimer: 0,
    };
  }

  function notifyBellStrike(tut) {
    if (!tut || tut.completed) return;
    tut.bellStruck = true;
  }

  function updateTutorial(tut, state, dt) {
    if (!tut || tut.completed) return;

    const player = state.player;
    if (player && tut.startX === null) {
      tut.startX = player.x;
      tut.startY = player.y;
    }

    if (tut.stepIndex === 0 && player && tut.startX !== null) {
      const dist = Math.hypot(player.x - tut.startX, player.y - tut.startY);
      if (dist >= 42) {
        tut.movedEnough = true;
        tut.stepIndex = 1;
      }
    } else if (tut.stepIndex === 1 && tut.bellStruck) {
      tut.stepIndex = 2;
    } else if (tut.stepIndex === 2 && state.ballast && state.ballast.engagedCount >= 1) {
      tut.stepIndex = 3;
    } else if (tut.stepIndex === 3 && state.chords && state.chords.chords[0].unlocked) {
      tut.stepIndex = 4;
      tut.hazardTimer = 0;
    } else if (tut.stepIndex === 4) {
      tut.hazardTimer += dt;
      if (tut.hazardTimer >= 6.0 || (state.gravity && state.gravity.shiftFlash > 0)) {
        tut.completed = true;
        tut.completeBannerTimer = 3.0;
      }
    }

    if (tut.completeBannerTimer > 0) {
      tut.completeBannerTimer = Math.max(0, tut.completeBannerTimer - dt);
    }
  }

  function drawTutorialCard(ctx, tut, config) {
    if (!tut) return;

    ctx.save();

    if (tut.completed) {
      if (tut.completeBannerTimer > 0) {
        const alpha = Math.min(1, tut.completeBannerTimer / 0.6);
        ctx.globalAlpha = alpha;
        ctx.textAlign = "center";
        ctx.font = "bold 14px Georgia, serif";
        ctx.fillStyle = "#68e2db";
        ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
        ctx.shadowBlur = 6;
        ctx.fillText("TUTORIAL COMPLETE \u00B7 LEVEL 1 MASTERED", config.world.centerX, 152);
      }
      ctx.restore();
      return;
    }

    const step = STEPS[tut.stepIndex];
    const x = 16;
    const y = config.world.height - 86;
    const w = 312;
    const h = 68;

    ctx.fillStyle = "rgba(3, 14, 24, 0.82)";
    ctx.strokeStyle = "rgba(104, 226, 219, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.font = "bold 10px Georgia, serif";
    ctx.fillStyle = "#68e2db";
    ctx.fillText("TUTORIAL " + (tut.stepIndex + 1) + "/" + STEPS.length + " \u00B7 " + step.title, x + 12, y + 19);

    ctx.font = "11px Georgia, serif";
    ctx.fillStyle = "#efd49d";
    ctx.fillText(step.hint, x + 12, y + 38);

    // Progress bar
    const progress = (tut.stepIndex + 1) / STEPS.length;
    ctx.fillStyle = "rgba(216, 165, 82, 0.2)";
    ctx.fillRect(x + 12, y + 50, w - 24, 6);
    ctx.fillStyle = "#68e2db";
    ctx.fillRect(x + 12, y + 50, (w - 24) * progress, 6);

    ctx.restore();
  }

  GC.Tutorial = {
    createTutorialState: createTutorialState,
    notifyBellStrike: notifyBellStrike,
    updateTutorial: updateTutorial,
    drawTutorialCard: drawTutorialCard,
  };
})(window);
