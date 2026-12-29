(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  const CHORD_SPECS = [
    {
      id: "gate-forecastle",
      name: "Tide Triad",
      sequence: ["bell-c4", "bell-e4", "bell-g4"],
      notes: ["C4", "E4", "G4"],
      colors: ["#f0b35a", "#ff9b73", "#9fd8ff"],
      freqs: [261.63, 329.63, 392.0],
      gate: { x: 332, y: 342, width: 14, height: 104, orientation: "vertical" },
      glowRgb: "104, 226, 219",
    },
    {
      id: "gate-quarterdeck",
      name: "Abyssal Sixth",
      sequence: ["bell-d4", "bell-g4", "bell-a4"],
      notes: ["D4", "G4", "A4"],
      colors: ["#68e2db", "#9fd8ff", "#7be0a8"],
      freqs: [293.66, 392.0, 440.0],
      gate: { x: 922, y: 326, width: 14, height: 104, orientation: "vertical" },
      glowRgb: "123, 224, 168",
    },
    {
      id: "gate-sanctum",
      name: "Carillon Octave",
      sequence: ["bell-c4", "bell-g4", "bell-c5"],
      notes: ["C4", "G4", "C5"],
      colors: ["#f0b35a", "#9fd8ff", "#d48cff"],
      freqs: [261.63, 392.0, 523.25],
      gate: { x: 582, y: 202, width: 136, height: 12, orientation: "horizontal" },
      glowRgb: "212, 140, 255",
    },
  ];

  const LEVEL2_CHORD_SPECS = [
    {
      id: "l2-gate-port",
      name: "Split-Hull Triad",
      sequence: ["bell-c4", "bell-d4", "bell-e4", "bell-g4"],
      notes: ["C4", "D4", "E4", "G4"],
      colors: ["#f0b35a", "#68e2db", "#ff9b73", "#9fd8ff"],
      freqs: [261.63, 293.66, 329.63, 392.0],
      gate: { x: 332, y: 342, width: 14, height: 104, orientation: "vertical" },
      glowRgb: "104, 226, 219",
    },
    {
      id: "l2-gate-starboard",
      name: "Abyssal Seventh",
      sequence: ["bell-e4", "bell-g4", "bell-a4", "bell-c5"],
      notes: ["E4", "G4", "A4", "C5"],
      colors: ["#ff9b73", "#9fd8ff", "#7be0a8", "#d48cff"],
      freqs: [329.63, 392.0, 440.0, 523.25],
      gate: { x: 922, y: 326, width: 14, height: 104, orientation: "vertical" },
      glowRgb: "123, 224, 168",
    },
    {
      id: "l2-gate-sanctum",
      name: "Grand Carillon",
      sequence: ["bell-c4", "bell-e4", "bell-a4", "bell-c5"],
      notes: ["C4", "E4", "A4", "C5"],
      colors: ["#f0b35a", "#ff9b73", "#7be0a8", "#d48cff"],
      freqs: [261.63, 329.63, 440.0, 523.25],
      gate: { x: 582, y: 202, width: 136, height: 12, orientation: "horizontal" },
      glowRgb: "212, 140, 255",
    },
  ];

  function createChordSystem(levelNumber) {
    const specs = levelNumber === 2 ? LEVEL2_CHORD_SPECS : CHORD_SPECS;
    const chords = specs.map(function (spec) {
      return {
        id: spec.id,
        name: spec.name,
        sequence: spec.sequence.slice(),
        notes: spec.notes.slice(),
        colors: spec.colors.slice(),
        freqs: spec.freqs.slice(),
        gate: {
          x: spec.gate.x,
          y: spec.gate.y,
          width: spec.gate.width,
          height: spec.gate.height,
          orientation: spec.gate.orientation,
        },
        glowRgb: spec.glowRgb,
        unlocked: false,
        openProgress: 0,
        unlockRipples: [],
      };
    });

    return {
      level: levelNumber === 2 ? 2 : 1,
      chords: chords,
      activeIndex: 0,
      progress: 0,
      wrongFlash: 0,
      comboTimer: 0,
      comboLimit: levelNumber === 2 ? 6.5 : 0,
      unlockBannerTimer: 0,
      lastUnlockedName: "",
      allUnlocked: false,
    };
  }

  function advanceToNextLocked(system) {
    for (let i = 0; i < system.chords.length; i += 1) {
      if (!system.chords[i].unlocked) {
        system.activeIndex = i;
        system.progress = 0;
        return;
      }
    }
    system.allUnlocked = true;
    system.progress = 0;
  }

  function handleBellStrike(system, bell, mechanisms, audio) {
    if (!bell || system.allUnlocked) return;

    const current = system.chords[system.activeIndex];
    if (!current || current.unlocked) return;

    const expectedBellId = current.sequence[system.progress];

    if (bell.id === expectedBellId) {
      system.progress += 1;
      if (system.comboLimit > 0) {
        system.comboTimer = system.comboLimit;
      }

      if (system.progress >= current.sequence.length) {
        // Chord complete: unlock acoustic gate!
        current.unlocked = true;
        system.comboTimer = 0;
        system.lastUnlockedName = current.name;
        system.unlockBannerTimer = 2.6;

        // Spawn expanding unlock ripple at the gate center
        const gx = current.gate.x + current.gate.width * 0.5;
        const gy = current.gate.y + current.gate.height * 0.5;
        current.unlockRipples.push({
          x: gx,
          y: gy,
          radius: 10,
          maxRadius: 110,
          alpha: 0.95,
        });

        // Play the full harmonic chord + gate open SFX
        if (audio) {
          for (let f = 0; f < current.freqs.length; f += 1) {
            audio.playBellTone(current.freqs[f], { decay: 3.1, brightness: 1.05 });
          }
          if (audio.playGateOpen) {
            audio.playGateOpen();
          }
        }

        // Trigger linked rigging mechanisms for visual resonance
        if (mechanisms && GC.Mechanisms) {
          for (let s = 0; s < current.sequence.length; s += 1) {
            GC.Mechanisms.triggerMechanism(mechanisms, current.sequence[s]);
          }
        }

        advanceToNextLocked(system);
      }
    } else {
      // Wrong bell struck — flash feedback and reset sequence
      system.wrongFlash = 0.65;
      if (bell.id === current.sequence[0]) {
        system.progress = 1;
      } else {
        system.progress = 0;
      }
    }
  }

  function closeAllGates(system, audio) {
    let anyClosed = false;
    for (let i = 0; i < system.chords.length; i += 1) {
      const ch = system.chords[i];
      if (ch.unlocked) {
        ch.unlocked = false;
        anyClosed = true;
      }
    }
    system.allUnlocked = false;
    system.activeIndex = 0;
    system.progress = 0;
    if (anyClosed && audio && audio.playGateClose) {
      audio.playGateClose();
    }
  }

  function getLockedGateColliders(system) {
    const colliders = [];
    for (let i = 0; i < system.chords.length; i += 1) {
      const ch = system.chords[i];
      if (ch.openProgress < 0.75) {
        colliders.push({
          id: ch.id,
          x: ch.gate.x,
          y: ch.gate.y,
          width: ch.gate.width,
          height: ch.gate.height,
        });
      }
    }
    return colliders;
  }

  function updateChordSystem(system, dt) {
    if (system.wrongFlash > 0) {
      system.wrongFlash = Math.max(0, system.wrongFlash - dt);
    }
    if (system.unlockBannerTimer > 0) {
      system.unlockBannerTimer = Math.max(0, system.unlockBannerTimer - dt);
    }

    // Tighter chord timing window for Level 2
    if (system.comboLimit > 0 && system.progress > 0 && !system.allUnlocked) {
      system.comboTimer -= dt;
      if (system.comboTimer <= 0) {
        system.comboTimer = 0;
        system.progress = 0;
        system.wrongFlash = 0.7;
      }
    }

    for (let i = 0; i < system.chords.length; i += 1) {
      const ch = system.chords[i];
      if (ch.unlocked && ch.openProgress < 1) {
        ch.openProgress = Math.min(1, ch.openProgress + dt * 1.45);
      } else if (!ch.unlocked && ch.openProgress > 0) {
        ch.openProgress = Math.max(0, ch.openProgress - dt * 1.85);
      }

      for (let r = ch.unlockRipples.length - 1; r >= 0; r -= 1) {
        const rip = ch.unlockRipples[r];
        rip.radius += 120 * dt;
        rip.alpha = Math.max(0, 1 - rip.radius / rip.maxRadius);
        if (rip.radius >= rip.maxRadius) {
          ch.unlockRipples.splice(r, 1);
        }
      }
    }
  }

  function drawAcousticGate(ctx, chord, palette, elapsed) {
    const g = chord.gate;
    const closedAmount = 1 - chord.openProgress;

    // Brass emitter posts at gate endpoints
    ctx.fillStyle = chord.unlocked ? palette.brassLight : palette.brassDark;
    if (g.orientation === "vertical") {
      ctx.fillRect(g.x - 2, g.y - 6, g.width + 4, 8);
      ctx.fillRect(g.x - 2, g.y + g.height - 2, g.width + 4, 8);
    } else {
      ctx.fillRect(g.x - 6, g.y - 2, 8, g.height + 4);
      ctx.fillRect(g.x + g.width - 2, g.y - 2, 8, g.height + 4);
    }

    // Unlock ripples
    for (let r = 0; r < chord.unlockRipples.length; r += 1) {
      const rip = chord.unlockRipples[r];
      ctx.strokeStyle = "rgba(" + chord.glowRgb + ", " + rip.alpha.toFixed(3) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (closedAmount <= 0.02) return;

    // Shimmering harmonic barrier & sliding brass shutter doors
    ctx.save();
    ctx.globalAlpha = Math.max(0.15, closedAmount * 0.92);

    ctx.fillStyle = palette.brassDark;
    if (g.orientation === "vertical") {
      const panelH = g.height * 0.5 * closedAmount;
      ctx.fillRect(g.x, g.y, g.width, panelH);
      ctx.fillRect(g.x, g.y + g.height - panelH, g.width, panelH);
    } else {
      const panelW = g.width * 0.5 * closedAmount;
      ctx.fillRect(g.x, g.y, panelW, g.height);
      ctx.fillRect(g.x + g.width - panelW, g.y, panelW, g.height);
    }

    const grad = ctx.createLinearGradient(g.x, g.y, g.x + g.width, g.y + g.height);
    grad.addColorStop(0, "rgba(" + chord.glowRgb + ", 0.14)");
    grad.addColorStop(0.5, "rgba(" + chord.glowRgb + ", 0.36)");
    grad.addColorStop(1, "rgba(" + chord.glowRgb + ", 0.14)");
    ctx.fillStyle = grad;
    ctx.fillRect(g.x, g.y, g.width, g.height);

    // Three vibrating acoustic wave strings inside the gate
    ctx.strokeStyle = "rgba(" + chord.glowRgb + ", 0.88)";
    ctx.lineWidth = 1.6;
    for (let s = 0; s < 3; s += 1) {
      ctx.beginPath();
      const offset = (s - 1) * 3.5;
      if (g.orientation === "vertical") {
        const cx = g.x + g.width * 0.5 + offset;
        for (let y = g.y; y <= g.y + g.height; y += 8) {
          const wave = Math.sin(y * 0.14 + elapsed * 5 + s * 1.4) * 3.2;
          if (y === g.y) ctx.moveTo(cx + wave, y);
          else ctx.lineTo(cx + wave, y);
        }
      } else {
        const cy = g.y + g.height * 0.5 + offset;
        for (let x = g.x; x <= g.x + g.width; x += 8) {
          const wave = Math.sin(x * 0.14 + elapsed * 5 + s * 1.4) * 3.2;
          if (x === g.x) ctx.moveTo(x, cy + wave);
          else ctx.lineTo(x, cy + wave);
        }
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawChordHud(ctx, system) {
    const x = 18;
    const y = 18;
    const width = 228;
    const height = 56;

    const borderColor = system.wrongFlash > 0
      ? "rgba(255, 118, 102, 0.85)"
      : system.allUnlocked
        ? "rgba(104, 226, 219, 0.72)"
        : "rgba(216, 165, 82, 0.38)";

    ctx.save();
    ctx.fillStyle = "rgba(3, 14, 24, 0.76)";
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();

    const unlockedCount = system.chords.filter(function (c) { return c.unlocked; }).length;

    ctx.font = "bold 11px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillStyle = system.allUnlocked ? "#68e2db" : "#efd49d";

    if (system.allUnlocked) {
      ctx.fillText("ALL ACOUSTIC GATES OPEN", x + 12, y + 22);
      ctx.font = "11px Georgia, serif";
      ctx.fillStyle = "rgba(132, 206, 212, 0.88)";
      ctx.fillText("GATES: " + unlockedCount + " / " + system.chords.length, x + 12, y + 40);
    } else {
      const active = system.chords[system.activeIndex];
      ctx.fillText(
        "GATE " + (system.activeIndex + 1) + ": " + active.name.toUpperCase(),
        x + 12,
        y + 19
      );

      // Required note sequence pills
      for (let i = 0; i < active.notes.length; i += 1) {
        const px = x + 12 + i * 50;
        const py = y + 28;
        const done = i < system.progress;
        const next = i === system.progress;

        ctx.fillStyle = done
          ? active.colors[i]
          : next
            ? "rgba(255, 255, 255, 0.14)"
            : "rgba(255, 255, 255, 0.05)";
        ctx.strokeStyle = active.colors[i];
        ctx.lineWidth = next ? 1.8 : 1;
        ctx.beginPath();
        ctx.roundRect(px, py, 38, 19, 4);
        ctx.fill();
        ctx.stroke();

        ctx.font = "bold 11px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillStyle = done ? "#05141f" : active.colors[i];
        ctx.fillText(active.notes[i], px + 19, py + 13);

        if (i < active.notes.length - 1) {
          ctx.fillStyle = "rgba(239, 212, 157, 0.65)";
          ctx.fillText("\u2192", px + 44, py + 13);
        }
      }

      ctx.textAlign = "right";
      ctx.font = "bold 10px Georgia, serif";
      ctx.fillStyle = "rgba(132, 206, 212, 0.85)";
      ctx.fillText(unlockedCount + "/" + system.chords.length, x + width - 10, y + 41);
    }

    ctx.restore();

    // Brief banner when a gate unlocks
    if (system.unlockBannerTimer > 0) {
      const alpha = Math.min(1, system.unlockBannerTimer / 0.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = "bold 14px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#68e2db";
      ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
      ctx.shadowBlur = 6;
      ctx.fillText(
        "ACOUSTIC GATE UNLOCKED \u00B7 " + system.lastUnlockedName.toUpperCase(),
        640,
        104
      );
      ctx.restore();
    }
  }

  function drawChordSystem(ctx, system, config, elapsed) {
    const palette = config.palette;
    for (let i = 0; i < system.chords.length; i += 1) {
      drawAcousticGate(ctx, system.chords[i], palette, elapsed);
    }
    drawChordHud(ctx, system);
  }

  GC.Chords = {
    createChordSystem: createChordSystem,
    handleBellStrike: handleBellStrike,
    closeAllGates: closeAllGates,
    getLockedGateColliders: getLockedGateColliders,
    updateChordSystem: updateChordSystem,
    drawChordSystem: drawChordSystem,
  };
})(window);
