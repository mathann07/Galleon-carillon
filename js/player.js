(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  function createPlayer(config) {
    const pCfg = config.player;
    return {
      x: pCfg.spawnX,
      y: pCfg.spawnY,
      width: pCfg.width,
      height: pCfg.height,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      animState: "idle",
      animTime: 0,
      strikeTimer: 0,
      strikeDuration: 0.28,
      bubbleTimer: 0,
      trailBubbles: [],
    };
  }

  function triggerStrike(player, targetX) {
    if (typeof targetX === "number") {
      const cx = player.x + player.width * 0.5;
      if (Math.abs(targetX - cx) > 4) {
        player.facing = targetX >= cx ? 1 : -1;
      }
    }
    player.strikeTimer = player.strikeDuration;
  }

  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  function getSolidColliders(layout, elapsed) {
    const colliders = [];

    for (let i = 0; i < layout.platforms.length; i += 1) {
      const plat = layout.platforms[i];
      let offsetY = 0;
      if (plat.type === "hanging") {
        offsetY = Math.sin(elapsed * plat.swayFreq) * plat.swayAmp;
      }
      colliders.push({
        id: plat.id,
        x: plat.x,
        y: plat.y + offsetY,
        width: plat.width,
        height: plat.height,
      });
    }

    // Quarterdeck captain's cabin structure
    colliders.push({
      id: "cabin",
      x: 1038,
      y: 306,
      width: 154,
      height: 124,
    });

    return colliders;
  }

  function updateTrailBubbles(player, dt, isMoving) {
    if (isMoving) {
      player.bubbleTimer -= dt;
      if (player.bubbleTimer <= 0) {
        player.bubbleTimer = 0.14;
        player.trailBubbles.push({
          x: player.x + player.width * 0.5 - player.facing * 8,
          y: player.y + 12,
          radius: 1.8 + Math.random() * 2.2,
          vy: -24 - Math.random() * 18,
          life: 0.9,
          maxLife: 0.9,
        });
      }
    }

    for (let i = player.trailBubbles.length - 1; i >= 0; i -= 1) {
      const b = player.trailBubbles[i];
      b.y += b.vy * dt;
      b.x += Math.sin(b.life * 10) * 12 * dt;
      b.life -= dt;
      if (b.life <= 0) {
        player.trailBubbles.splice(i, 1);
      }
    }
  }

  function updatePlayer(player, input, layout, config, dt, elapsed, cannons, extraColliders, gravityDir) {
    const pCfg = config.player;
    const world = config.world;
    const move = input.getMoveVector();

    if (move.x !== 0) {
      player.facing = move.x > 0 ? 1 : -1;
    }

    // Smooth underwater acceleration & damping
    const targetVx = move.x * pCfg.maxSpeedX;
    const targetVy = move.y * pCfg.maxSpeedY;
    const accelFactor = 1 - Math.exp(-pCfg.acceleration * dt);
    const dragFactor = 1 - Math.exp(-pCfg.drag * dt);

    if (move.x !== 0) {
      player.vx += (targetVx - player.vx) * accelFactor;
    } else {
      player.vx += (0 - player.vx) * dragFactor;
    }

    if (move.y !== 0) {
      player.vy += (targetVy - player.vy) * accelFactor;
    } else {
      player.vy += (0 - player.vy) * dragFactor;
    }

    // Subtle directional underwater gravity pull
    if (gravityDir) {
      player.vx += gravityDir.x * 110 * dt;
      player.vy += gravityDir.y * 110 * dt;
    }

    if (Math.abs(player.vx) < 1) player.vx = 0;
    if (Math.abs(player.vy) < 1) player.vy = 0;

    const colliders = getSolidColliders(layout, elapsed);
    if (extraColliders && extraColliders.length) {
      for (let e = 0; e < extraColliders.length; e += 1) {
        colliders.push(extraColliders[e]);
      }
    }

    // Axis-separated collision resolution: X first
    player.x += player.vx * dt;
    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    } else if (player.x + player.width > world.width) {
      player.x = world.width - player.width;
      player.vx = 0;
    }

    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      if (aabbOverlap(player, box)) {
        if (player.vx > 0) {
          player.x = box.x - player.width;
        } else if (player.vx < 0) {
          player.x = box.x + box.width;
        }
        player.vx = 0;
      }
    }

    // Pushable cannon ballast horizontal interaction
    if (cannons) {
      for (let i = 0; i < cannons.length; i += 1) {
        const can = cannons[i];
        if (aabbOverlap(player, can)) {
          const pushPower = 1 / Math.max(1, can.mass);
          if (player.vx > 0) {
            player.x = can.x - player.width;
            can.vx = Math.max(can.vx, player.vx * 0.72 * pushPower + 45);
          } else if (player.vx < 0) {
            player.x = can.x + can.width;
            can.vx = Math.min(can.vx, player.vx * 0.72 * pushPower - 45);
          }
          player.vx *= 0.65;
        }
      }
    }

    // Axis-separated collision resolution: Y second
    player.y += player.vy * dt;
    player.grounded = false;

    const floorY = pCfg.seabedFloorY - player.height;
    if (player.y < 0) {
      player.y = 0;
      player.vy = 0;
    } else if (player.y > floorY) {
      player.y = floorY;
      player.vy = 0;
      player.grounded = true;
    }

    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      if (aabbOverlap(player, box)) {
        if (player.vy > 0) {
          player.y = box.y - player.height;
          player.grounded = true;
        } else if (player.vy < 0) {
          player.y = box.y + box.height;
        } else {
          // Resolve gentle overlap from moving platforms (e.g. hanging cargo)
          const overlapTop = player.y + player.height - box.y;
          const overlapBottom = box.y + box.height - player.y;
          if (overlapTop <= overlapBottom) {
            player.y = box.y - player.height;
            player.grounded = true;
          } else {
            player.y = box.y + box.height;
          }
        }
        player.vy = 0;
      }
    }

    // Stand on top of cannon ballasts vertically
    if (cannons) {
      for (let i = 0; i < cannons.length; i += 1) {
        const can = cannons[i];
        if (aabbOverlap(player, can)) {
          if (player.vy >= 0) {
            player.y = can.y - player.height;
            player.grounded = true;
          } else {
            player.y = can.y + can.height;
          }
          player.vy = 0;
        }
      }
    }

    // Determine animation state
    const speedSq = player.vx * player.vx + player.vy * player.vy;
    const isMoving = speedSq > 120;

    if (!player.grounded) {
      player.animState = "swim";
    } else if (Math.abs(player.vx) > 15) {
      player.animState = "walk";
    } else {
      player.animState = "idle";
    }

    if (player.strikeTimer > 0) {
      player.strikeTimer = Math.max(0, player.strikeTimer - dt);
    }

    player.animTime += dt * (isMoving ? 1.35 : 0.8);
    updateTrailBubbles(player, dt, isMoving);
  }

  function drawPlayer(ctx, player, config) {
    const palette = config.palette;

    // Draw trailing swim bubbles behind character
    for (let i = 0; i < player.trailBubbles.length; i += 1) {
      const b = player.trailBubbles[i];
      const alpha = Math.max(0, b.life / b.maxLife) * 0.65;
      ctx.strokeStyle = "rgba(170, 232, 240, " + alpha.toFixed(3) + ")";
      ctx.fillStyle = "rgba(130, 218, 228, " + (alpha * 0.25).toFixed(3) + ")";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const cx = player.x + player.width * 0.5;
    const cy = player.y + player.height * 0.5;
    const t = player.animTime;

    let bobY = 0;
    let bodyTilt = 0;
    let legSwing = 0;
    let armSwing = 0;

    if (player.animState === "idle") {
      bobY = Math.sin(t * 2.4) * 1.4;
      armSwing = Math.sin(t * 2.4) * 0.08;
    } else if (player.animState === "walk") {
      bobY = Math.abs(Math.sin(t * 7.2)) * -2.6;
      bodyTilt = 0.08;
      legSwing = Math.sin(t * 7.2) * 0.45;
      armSwing = -Math.sin(t * 7.2) * 0.38;
    } else {
      // Swim animation
      bobY = Math.sin(t * 4.5) * 2.2;
      bodyTilt = 0.22 + Math.max(-0.2, Math.min(0.2, player.vy * 0.001));
      legSwing = Math.sin(t * 8.5) * 0.55;
      armSwing = Math.cos(t * 6.5) * 0.48;
    }

    ctx.save();
    ctx.translate(cx, cy + bobY);
    ctx.scale(player.facing, 1);
    ctx.rotate(bodyTilt);

    // Subtle visor/lantern aura around diver
    const aura = ctx.createRadialGradient(4, -13, 2, 4, -13, 38);
    aura.addColorStop(0, "rgba(104, 226, 219, 0.22)");
    aura.addColorStop(1, "rgba(104, 226, 219, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(4, -13, 38, 0, Math.PI * 2);
    ctx.fill();

    // Brass air-pack on back
    ctx.fillStyle = palette.brassDark;
    ctx.fillRect(-13, -7, 7, 17);
    ctx.fillStyle = palette.brassLight;
    ctx.fillRect(-12, -5, 2, 13);

    // Back leg
    ctx.save();
    ctx.translate(-3, 9);
    ctx.rotate(-legSwing);
    ctx.fillStyle = "#162028";
    ctx.fillRect(-3, 0, 6, 14);
    ctx.fillStyle = palette.brassDark;
    ctx.fillRect(-3, 11, 8, 4);
    ctx.restore();

    // Front leg
    ctx.save();
    ctx.translate(3, 9);
    ctx.rotate(legSwing);
    ctx.fillStyle = "#1f2d38";
    ctx.fillRect(-3, 0, 6, 14);
    ctx.fillStyle = palette.brassDark;
    ctx.fillRect(-3, 11, 8, 4);
    ctx.restore();

    // Coat / Torso
    ctx.fillStyle = "#1d303d";
    ctx.beginPath();
    ctx.roundRect(-8, -8, 16, 20, 4);
    ctx.fill();

    // Belt & brass buckle
    ctx.fillStyle = palette.woodDark;
    ctx.fillRect(-8, 4, 16, 3);
    ctx.fillStyle = palette.brassLight;
    ctx.fillRect(1, 3.5, 4, 4);

    // Front arm (with brass striker swing during strike)
    const strikeProgress = player.strikeTimer > 0 ? 1 - player.strikeTimer / player.strikeDuration : 0;
    const strikeAngle = player.strikeTimer > 0 ? -1.8 + Math.sin(strikeProgress * Math.PI) * 1.65 : armSwing;

    ctx.save();
    ctx.translate(2, -4);
    ctx.rotate(strikeAngle);
    ctx.fillStyle = "#263d4d";
    ctx.fillRect(-2.5, 0, 5, 13);
    ctx.fillStyle = palette.brassDark;
    ctx.beginPath();
    ctx.arc(0, 14, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Brass carillon mallet & swing arc when striking
    if (player.strikeTimer > 0) {
      ctx.strokeStyle = palette.brassLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(10, 18);
      ctx.stroke();

      ctx.fillStyle = palette.lanternCore;
      ctx.beginPath();
      ctx.arc(11, 18.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (player.strikeTimer > 0) {
      const arcAlpha = Math.sin(strikeProgress * Math.PI) * 0.65;
      ctx.strokeStyle = "rgba(255, 224, 150, " + arcAlpha.toFixed(3) + ")";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(8, -2, 22, -0.9, 0.55);
      ctx.stroke();
    }

    // Brass diving helmet
    const helmGrad = ctx.createLinearGradient(-9, -24, 9, -6);
    helmGrad.addColorStop(0, palette.brassLight);
    helmGrad.addColorStop(0.6, palette.brassDark);
    helmGrad.addColorStop(1, "#3f2c12");
    ctx.fillStyle = helmGrad;
    ctx.beginPath();
    ctx.arc(0, -14, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Glowing cyan-teal visor porthole
    ctx.fillStyle = "#0b222a";
    ctx.beginPath();
    ctx.arc(4.2, -14, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.planktonTeal;
    ctx.beginPath();
    ctx.arc(4.6, -14.2, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e6ffff";
    ctx.beginPath();
    ctx.arc(5.4, -15.2, 1.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  GC.Player = {
    createPlayer: createPlayer,
    triggerStrike: triggerStrike,
    updatePlayer: updatePlayer,
    drawPlayer: drawPlayer,
  };
})(window);
