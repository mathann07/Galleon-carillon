(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  const CANNON_SPECS = [
    {
      id: "cannon-fore",
      x: 248,
      y: 418,
      width: 40,
      height: 28,
      mass: 2.2,
      facing: -1,
    },
    {
      id: "cannon-mid",
      x: 668,
      y: 528,
      width: 40,
      height: 28,
      mass: 2.4,
      facing: -1,
    },
    {
      id: "cannon-aft",
      x: 804,
      y: 528,
      width: 40,
      height: 28,
      mass: 2.4,
      facing: 1,
    },
  ];

  const PLATE_SPECS = [
    {
      id: "plate-fore",
      x: 112,
      y: 446,
      width: 46,
      linkedBellId: "bell-c4",
      glowRgb: "240, 179, 90",
    },
    {
      id: "plate-mid",
      x: 396,
      y: 556,
      width: 46,
      linkedBellId: "bell-e4",
      glowRgb: "255, 155, 115",
    },
    {
      id: "plate-aft",
      x: 938,
      y: 556,
      width: 46,
      linkedBellId: "bell-c5",
      glowRgb: "212, 140, 255",
    },
  ];

  const LEVEL2_CANNON_SPECS = [
    { id: "l2-cannon-1", x: 248, y: 418, width: 40, height: 28, mass: 2.0, facing: -1 },
    { id: "l2-cannon-2", x: 430, y: 528, width: 40, height: 28, mass: 2.3, facing: 1 },
    { id: "l2-cannon-3", x: 640, y: 528, width: 40, height: 28, mass: 2.5, facing: -1 },
    { id: "l2-cannon-4", x: 820, y: 528, width: 40, height: 28, mass: 2.2, facing: 1 },
  ];

  function createBallastSystem(levelNumber) {
    const cannonSpecs = levelNumber === 2 ? LEVEL2_CANNON_SPECS : CANNON_SPECS;
    const cannons = cannonSpecs.map(function (c) {
      return {
        id: c.id,
        x: c.x,
        y: c.y,
        width: c.width,
        height: c.height,
        vx: 0,
        vy: 0,
        mass: c.mass,
        facing: c.facing,
        grounded: true,
        wheelAngle: 0,
        pushedTimer: 0,
        siltPuffs: [],
      };
    });

    const plates = PLATE_SPECS.map(function (p) {
      return {
        id: p.id,
        x: p.x,
        y: p.y,
        width: p.width,
        linkedBellId: p.linkedBellId,
        glowRgb: p.glowRgb,
        engaged: false,
        pressDepth: 0,
      };
    });

    return {
      level: levelNumber === 2 ? 2 : 1,
      cannons: cannons,
      plates: plates,
      engagedCount: 0,
      puzzleSolved: false,
      solvePulse: 0,
    };
  }

  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  function getStaticColliders(layout, elapsed) {
    const colliders = [];
    for (let i = 0; i < layout.platforms.length; i += 1) {
      const plat = layout.platforms[i];
      let offsetY = 0;
      if (plat.type === "hanging") {
        offsetY = Math.sin(elapsed * plat.swayFreq) * plat.swayAmp;
      }
      colliders.push({
        x: plat.x,
        y: plat.y + offsetY,
        width: plat.width,
        height: plat.height,
      });
    }

    // Captain's cabin solid block
    colliders.push({
      x: 1038,
      y: 306,
      width: 154,
      height: 124,
    });
    return colliders;
  }

  function spawnSiltPuff(cannon) {
    if (cannon.siltPuffs.length > 10) return;
    cannon.siltPuffs.push({
      x: cannon.x + (cannon.vx > 0 ? 4 : cannon.width - 4),
      y: cannon.y + cannon.height - 2,
      vx: -cannon.vx * 0.2 + (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 14,
      radius: 2.5 + Math.random() * 2.5,
      life: 0.55,
      maxLife: 0.55,
    });
  }

  function triggerGravityImpulse(system, gravityDir) {
    if (!gravityDir) return;
    for (let i = 0; i < system.cannons.length; i += 1) {
      const c = system.cannons[i];
      // Forceful lurch in the new gravity direction when gravity shifts
      c.vx += gravityDir.x * 165;
      c.vy += gravityDir.y * 165;
      c.grounded = false;
      c.dangerous = true;
    }
  }

  function checkPlayerHazard(system, player) {
    if (!player) return false;
    const dangerSpeed = 72;
    for (let i = 0; i < system.cannons.length; i += 1) {
      const c = system.cannons[i];
      const speed = Math.hypot(c.vx, c.vy);
      c.dangerous = speed >= dangerSpeed;
      if (c.dangerous && aabbOverlap(player, c)) {
        return true;
      }
    }
    return false;
  }

  function updateBallastSystem(system, layout, mechanisms, config, audio, dt, elapsed, gravityDir) {
    const world = config.world;
    const floorY = config.player.seabedFloorY;
    const colliders = getStaticColliders(layout, elapsed);

    const gx = gravityDir ? gravityDir.x : 0;
    const gy = gravityDir ? gravityDir.y : 1;
    const gravityMag = 320;
    const waterDrag = 1.6;
    const deckFriction = 6.8;

    // 1. Physics & collision for each movable cannon ballast
    for (let i = 0; i < system.cannons.length; i += 1) {
      const c = system.cannons[i];

      // Level 2 moving cannon ballast surge from underwater currents
      if (system.level === 2 && gx === 0) {
        c.vx += Math.sin(elapsed * 1.3 + i * 1.7) * 58 * dt;
      }

      // Directional underwater gravity
      c.vx += gx * gravityMag * dt;
      c.vy += gy * gravityMag * dt;

      // Apply drag along gravity axis and friction along perpendicular surface axis
      if (gx === 0) {
        c.vy *= Math.exp(-waterDrag * dt);
        c.vx *= Math.exp(-(c.grounded ? deckFriction : waterDrag) * dt);
      } else {
        c.vx *= Math.exp(-waterDrag * dt);
        c.vy *= Math.exp(-(c.grounded ? deckFriction : waterDrag) * dt);
      }
      if (Math.abs(c.vx) < 1.2) c.vx = 0;
      if (Math.abs(c.vy) < 1.2) c.vy = 0;

      // X movement & collision
      c.x += c.vx * dt;
      if (c.x < 0) {
        c.x = 0;
        c.vx = 0;
        if (gx < 0) c.grounded = true;
      } else if (c.x + c.width > world.width) {
        c.x = world.width - c.width;
        c.vx = 0;
        if (gx > 0) c.grounded = true;
      }

      for (let k = 0; k < colliders.length; k += 1) {
        const box = colliders[k];
        if (aabbOverlap(c, box)) {
          if (c.vx > 0) c.x = box.x - c.width;
          else if (c.vx < 0) c.x = box.x + box.width;
          c.vx = 0;
        }
      }

      // Cannon-to-cannon horizontal collision with momentum transfer
      for (let j = 0; j < system.cannons.length; j += 1) {
        if (i === j) continue;
        const other = system.cannons[j];
        if (aabbOverlap(c, other)) {
          const overlapLeft = c.x + c.width - other.x;
          const overlapRight = other.x + other.width - c.x;
          if (overlapLeft < overlapRight) {
            c.x -= overlapLeft * 0.5;
            other.x += overlapLeft * 0.5;
          } else {
            c.x += overlapRight * 0.5;
            other.x -= overlapRight * 0.5;
          }
          const avgVx = (c.vx + other.vx) * 0.5;
          c.vx = avgVx * 0.6;
          other.vx = avgVx * 0.6;
        }
      }

      // Y movement & collision
      c.y += c.vy * dt;
      if (gx === 0) c.grounded = false;

      if (c.y < 0) {
        c.y = 0;
        c.vy = 0;
        if (gy < 0) c.grounded = true;
      } else if (c.y + c.height > floorY) {
        c.y = floorY - c.height;
        c.vy = 0;
        if (gy > 0) c.grounded = true;
      }

      for (let k = 0; k < colliders.length; k += 1) {
        const box = colliders[k];
        if (aabbOverlap(c, box)) {
          if (Math.abs(c.vy) > 65 && audio && audio.playCollision) {
            audio.playCollision(Math.abs(c.vy) / 200);
          }
          if (c.vy >= 0) {
            c.y = box.y - c.height;
            if (gy > 0) c.grounded = true;
          } else {
            c.y = box.y + box.height;
            if (gy < 0) c.grounded = true;
          }
          c.vy = 0;
        }
      }

      // Rolling wheel rotation & silt puffs
      if (Math.abs(c.vx) > 2) {
        c.wheelAngle += (c.vx * dt) / 6.5;
        c.facing = c.vx > 0 ? 1 : -1;
        c.pushedTimer -= dt;
        if (c.grounded && c.pushedTimer <= 0) {
          c.pushedTimer = 0.14;
          spawnSiltPuff(c);
        }
      }

      for (let s = c.siltPuffs.length - 1; s >= 0; s -= 1) {
        const sp = c.siltPuffs[s];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) {
          c.siltPuffs.splice(s, 1);
        }
      }
    }

    // 2. Puzzle anchor plates check
    let engagedCount = 0;
    for (let p = 0; p < system.plates.length; p += 1) {
      const plate = system.plates[p];
      let hasCannon = false;

      for (let cIdx = 0; cIdx < system.cannons.length; cIdx += 1) {
        const can = system.cannons[cIdx];
        const overlapX = Math.min(can.x + can.width, plate.x + plate.width) - Math.max(can.x, plate.x);
        const onDeck = Math.abs(can.y + can.height - plate.y) <= 4;
        if (overlapX >= plate.width * 0.4 && onDeck) {
          hasCannon = true;
          break;
        }
      }

      if (hasCannon && !plate.engaged) {
        plate.engaged = true;
        if (mechanisms && GC.Mechanisms) {
          GC.Mechanisms.triggerMechanism(mechanisms, plate.linkedBellId);
        }
        if (audio) {
          audio.playBellTone(196.0, { decay: 1.8, brightness: 0.7 });
        }
      } else if (!hasCannon && plate.engaged) {
        plate.engaged = false;
      }

      const targetPress = plate.engaged ? 4 : 0;
      plate.pressDepth += (targetPress - plate.pressDepth) * Math.min(1, dt * 10);
      if (plate.engaged) {
        engagedCount += 1;
      }
    }

    system.engagedCount = engagedCount;

    if (engagedCount === system.plates.length && !system.puzzleSolved) {
      system.puzzleSolved = true;
      system.solvePulse = 1.0;

      if (mechanisms && GC.Mechanisms) {
        for (let m = 0; m < mechanisms.length; m += 1) {
          GC.Mechanisms.triggerMechanism(mechanisms, mechanisms[m].bellId);
        }
      }
      if (audio) {
        audio.playBellTone(261.63, { decay: 3.0, brightness: 1.0 });
        audio.playBellTone(329.63, { decay: 3.0, brightness: 1.05 });
        audio.playBellTone(392.0, { decay: 3.0, brightness: 1.1 });
      }
    } else if (engagedCount < system.plates.length) {
      system.puzzleSolved = false;
    }

    if (system.solvePulse > 0) {
      system.solvePulse = Math.max(0, system.solvePulse - dt * 0.6);
    }
  }

  function drawAnchorPlate(ctx, plate, palette, elapsed) {
    const py = plate.y - 5 + plate.pressDepth;

    // Glow aura when engaged or pulsing
    const pulse = plate.engaged ? 0.55 + Math.sin(elapsed * 3.2) * 0.15 : 0.16;
    const aura = ctx.createRadialGradient(
      plate.x + plate.width * 0.5,
      plate.y - 4,
      2,
      plate.x + plate.width * 0.5,
      plate.y - 4,
      36
    );
    aura.addColorStop(0, "rgba(" + plate.glowRgb + ", " + pulse.toFixed(3) + ")");
    aura.addColorStop(1, "rgba(" + plate.glowRgb + ", 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(plate.x + plate.width * 0.5, plate.y - 4, 36, 0, Math.PI * 2);
    ctx.fill();

    // Brass pressure plate base
    ctx.fillStyle = plate.engaged ? palette.brassLight : palette.brassDark;
    ctx.fillRect(plate.x, py, plate.width, 6);
    ctx.strokeStyle = palette.ironDark;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(plate.x, py, plate.width, 6);

    // Center lock jewel
    ctx.fillStyle = plate.engaged ? "#e6ffff" : "rgba(" + plate.glowRgb + ", 0.55)";
    ctx.beginPath();
    ctx.arc(plate.x + plate.width * 0.5, py + 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCannonBallast(ctx, cannon, palette) {
    // Silt puffs behind wheels
    for (let s = 0; s < cannon.siltPuffs.length; s += 1) {
      const sp = cannon.siltPuffs[s];
      const alpha = Math.max(0, sp.life / sp.maxLife) * 0.45;
      ctx.fillStyle = "rgba(130, 195, 198, " + alpha.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    const cx = cannon.x + cannon.width * 0.5;
    const cy = cannon.y + cannon.height * 0.5;

    // Danger glow aura when cannon ballast is moving fast or falling
    if (cannon.dangerous) {
      const dangerAura = ctx.createRadialGradient(cx, cy, 4, cx, cy, 38);
      dangerAura.addColorStop(0, "rgba(255, 86, 72, 0.55)");
      dangerAura.addColorStop(1, "rgba(255, 86, 72, 0)");
      ctx.fillStyle = dangerAura;
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(cannon.facing, 1);

    // Wooden naval gun carriage
    ctx.fillStyle = palette.woodTop;
    ctx.fillRect(-16, 1, 30, 8);
    ctx.fillStyle = palette.woodMid;
    ctx.fillRect(-13, -4, 22, 6);

    // Heavy iron cannon barrel (angled slightly upward)
    ctx.save();
    ctx.translate(-2, -5);
    ctx.rotate(-0.14);
    const barrelGrad = ctx.createLinearGradient(0, -7, 0, 7);
    barrelGrad.addColorStop(0, palette.ironLight);
    barrelGrad.addColorStop(0.55, "#252f36");
    barrelGrad.addColorStop(1, "#101518");
    ctx.fillStyle = barrelGrad;
    ctx.beginPath();
    ctx.moveTo(-15, -7);
    ctx.lineTo(18, -5);
    ctx.lineTo(18, 5);
    ctx.lineTo(-15, 7);
    ctx.closePath();
    ctx.fill();

    // Brass reinforcing bands & breech knob
    ctx.fillStyle = palette.brassLight;
    ctx.fillRect(-8, -6.5, 3, 13);
    ctx.fillRect(6, -5.5, 2.5, 11);
    ctx.beginPath();
    ctx.arc(-17, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Two rotating iron-rimmed wooden wheels
    const wheelXs = [-10, 10];
    for (let w = 0; w < wheelXs.length; w += 1) {
      ctx.save();
      ctx.translate(wheelXs[w], 8);
      ctx.rotate(cannon.wheelAngle * cannon.facing);
      ctx.fillStyle = palette.woodDark;
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.ironLight;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.strokeStyle = palette.brassDark;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(5, 0);
      ctx.moveTo(0, -5);
      ctx.lineTo(0, 5);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawPuzzleHud(ctx, system, config) {
    const x = config.world.width - 210;
    const y = 18;

    ctx.save();
    ctx.fillStyle = "rgba(3, 14, 24, 0.72)";
    ctx.strokeStyle = system.puzzleSolved
      ? "rgba(104, 226, 219, 0.65)"
      : "rgba(216, 165, 82, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, 192, 42, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = "bold 11px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillStyle = system.puzzleSolved ? "#68e2db" : "#efd49d";
    const statusText = system.puzzleSolved
      ? "CARILLON UNLOCKED"
      : "BALLAST LOCKS: " + system.engagedCount + " / " + system.plates.length;
    ctx.fillText(statusText, x + 12, y + 18);

    // 3 lock pips
    for (let i = 0; i < system.plates.length; i += 1) {
      const lit = system.plates[i].engaged;
      ctx.fillStyle = lit ? "#68e2db" : "rgba(216, 165, 82, 0.25)";
      ctx.beginPath();
      ctx.arc(x + 18 + i * 16, y + 31, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawBallastSystem(ctx, system, config, elapsed) {
    const palette = config.palette;

    for (let p = 0; p < system.plates.length; p += 1) {
      drawAnchorPlate(ctx, system.plates[p], palette, elapsed);
    }

    for (let c = 0; c < system.cannons.length; c += 1) {
      drawCannonBallast(ctx, system.cannons[c], palette);
    }

    drawPuzzleHud(ctx, system, config);
  }

  GC.Ballast = {
    createBallastSystem: createBallastSystem,
    triggerGravityImpulse: triggerGravityImpulse,
    checkPlayerHazard: checkPlayerHazard,
    updateBallastSystem: updateBallastSystem,
    drawBallastSystem: drawBallastSystem,
  };
})(window);
