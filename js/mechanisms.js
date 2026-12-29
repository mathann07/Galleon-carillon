(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  const MECHANISM_SPECS = [
    {
      bellId: "bell-c4",
      pulleys: [
        { x: 222, y: 372, radius: 7.5 },
        { x: 132, y: 372, radius: 8.5 },
      ],
      ballast: { x: 132, baseY: 422, width: 20, height: 24, style: "iron-weight" },
      ropeAnchorOffsetY: 2,
      pullDirection: -1,
    },
    {
      bellId: "bell-d4",
      pulleys: [
        { x: 372, y: 332, radius: 7 },
        { x: 432, y: 332, radius: 8 },
      ],
      ballast: { x: 432, baseY: 468, width: 18, height: 26, style: "sounding-lead" },
      ropeAnchorOffsetY: 2,
      pullDirection: -1,
    },
    {
      bellId: "bell-e4",
      pulleys: [
        { x: 562, y: 476, radius: 7 },
        { x: 504, y: 476, radius: 8 },
      ],
      ballast: { x: 504, baseY: 530, width: 22, height: 22, style: "stone-block" },
      ropeAnchorOffsetY: 2,
      pullDirection: -1,
    },
    {
      bellId: "bell-g4",
      pulleys: [
        { x: 650, y: 208, radius: 7 },
        { x: 708, y: 208, radius: 8 },
      ],
      ballast: { x: 708, baseY: 294, width: 18, height: 22, style: "brass-plumb" },
      ropeAnchorOffsetY: 2,
      pullDirection: -1,
    },
    {
      bellId: "bell-a4",
      pulleys: [
        { x: 856, y: 298, radius: 7 },
        { x: 912, y: 298, radius: 8 },
      ],
      ballast: { x: 912, baseY: 404, width: 20, height: 24, style: "stone-block" },
      ropeAnchorOffsetY: 2,
      pullDirection: -1,
    },
    {
      bellId: "bell-c5",
      pulleys: [
        { x: 1044, y: 334, radius: 7 },
        { x: 1098, y: 334, radius: 8 },
      ],
      ballast: { x: 1098, baseY: 400, width: 18, height: 24, style: "brass-plumb" },
      ropeAnchorOffsetY: 2,
      pullDirection: -1,
    },
  ];

  function createMechanisms(bells) {
    const bellMap = {};
    for (let i = 0; i < bells.length; i += 1) {
      bellMap[bells[i].id] = bells[i];
    }

    return MECHANISM_SPECS.map(function (spec) {
      const bell = bellMap[spec.bellId];
      return {
        bellId: spec.bellId,
        bell: bell || null,
        pulleys: spec.pulleys.map(function (p) {
          return { x: p.x, y: p.y, radius: p.radius, angle: 0 };
        }),
        ballast: {
          x: spec.ballast.x,
          baseY: spec.ballast.baseY,
          width: spec.ballast.width,
          height: spec.ballast.height,
          style: spec.ballast.style,
          offsetY: 0,
          velocityY: 0,
          swingAngle: 0,
        },
        pullDirection: spec.pullDirection,
        tensionGlow: 0,
        vibrationPhase: 0,
      };
    });
  }

  function triggerMechanism(mechanisms, bellId) {
    for (let i = 0; i < mechanisms.length; i += 1) {
      const mech = mechanisms[i];
      if (mech.bellId === bellId) {
        // Impulse lifts/jerks the ballast counterweight and energizes the rigging
        mech.ballast.velocityY = mech.pullDirection * 135;
        mech.tensionGlow = 1.0;
        mech.vibrationPhase = 0;
        break;
      }
    }
  }

  function updateMechanisms(mechanisms, dt) {
    for (let i = 0; i < mechanisms.length; i += 1) {
      const mech = mechanisms[i];
      const bal = mech.ballast;

      // Damped spring physics for the counterweight ballast
      const springForce = -38 * bal.offsetY;
      const damping = -4.2 * bal.velocityY;
      bal.velocityY += (springForce + damping) * dt;
      bal.offsetY += bal.velocityY * dt;

      // Clamp travel so ballast stays cleanly within rigging bounds
      if (bal.offsetY < -26) {
        bal.offsetY = -26;
        bal.velocityY *= -0.35;
      } else if (bal.offsetY > 18) {
        bal.offsetY = 18;
        bal.velocityY *= -0.35;
      }

      // Subtle lateral sway coupled to motion
      bal.swingAngle = Math.sin(mech.vibrationPhase * 0.4) * Math.min(0.14, Math.abs(bal.velocityY) * 0.002);

      // Rotate pulley sheaves proportionally to rope movement
      const deltaAngle = (bal.velocityY * dt) / 7.5;
      for (let p = 0; p < mech.pulleys.length; p += 1) {
        mech.pulleys[p].angle += deltaAngle;
      }

      mech.tensionGlow = Math.max(0, mech.tensionGlow - dt * 0.85);
      mech.vibrationPhase += dt * 36;
    }
  }

  function drawPulley(ctx, pulley, palette, glowRgb, glowStrength) {
    ctx.save();
    ctx.translate(pulley.x, pulley.y);

    // Subtle glow when active
    if (glowStrength > 0.05) {
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, pulley.radius * 2.4);
      g.addColorStop(0, "rgba(" + glowRgb + ", " + (glowStrength * 0.45).toFixed(3) + ")");
      g.addColorStop(1, "rgba(" + glowRgb + ", 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, pulley.radius * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden pulley block bracket
    ctx.fillStyle = palette.woodDark;
    ctx.fillRect(-pulley.radius * 0.6, -pulley.radius * 1.35, pulley.radius * 1.2, pulley.radius * 1.5);

    // Rotating sheave wheel
    ctx.rotate(pulley.angle);
    ctx.fillStyle = palette.ironDark;
    ctx.beginPath();
    ctx.arc(0, 0, pulley.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = palette.brassLight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, pulley.radius - 1, 0, Math.PI * 2);
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = palette.ironLight;
    ctx.lineWidth = 1.4;
    for (let s = 0; s < 4; s += 1) {
      const a = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (pulley.radius - 2), Math.sin(a) * (pulley.radius - 2));
      ctx.stroke();
    }

    // Axle pin
    ctx.fillStyle = palette.brassLight;
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawBallast(ctx, bal, palette, glowRgb, glowStrength) {
    const bx = bal.x;
    const by = bal.baseY + bal.offsetY;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(bal.swingAngle);

    if (glowStrength > 0.05) {
      const g = ctx.createRadialGradient(0, bal.height * 0.5, 2, 0, bal.height * 0.5, 28);
      g.addColorStop(0, "rgba(" + glowRgb + ", " + (glowStrength * 0.4).toFixed(3) + ")");
      g.addColorStop(1, "rgba(" + glowRgb + ", 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, bal.height * 0.5, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top suspension ring
    ctx.strokeStyle = palette.ironLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.stroke();

    const w = bal.width;
    const h = bal.height;

    if (bal.style === "stone-block") {
      ctx.fillStyle = "#2b373d";
      ctx.fillRect(-w * 0.5, 4, w, h);
      ctx.strokeStyle = palette.ropeBase;
      ctx.lineWidth = 2;
      ctx.strokeRect(-w * 0.5, 4, w, h);
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, 4 + h * 0.5);
      ctx.lineTo(w * 0.5, 4 + h * 0.5);
      ctx.stroke();
    } else if (bal.style === "brass-plumb") {
      const grad = ctx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
      grad.addColorStop(0, palette.brassDark);
      grad.addColorStop(0.5, palette.brassLight);
      grad.addColorStop(1, "#3f2a10");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-w * 0.35, 4);
      ctx.lineTo(w * 0.35, 4);
      ctx.lineTo(w * 0.5, 4 + h * 0.68);
      ctx.lineTo(0, 4 + h);
      ctx.lineTo(-w * 0.5, 4 + h * 0.68);
      ctx.closePath();
      ctx.fill();
    } else if (bal.style === "sounding-lead") {
      ctx.fillStyle = "#36454f";
      ctx.beginPath();
      ctx.roundRect(-w * 0.45, 4, w * 0.9, h, 5);
      ctx.fill();
      ctx.fillStyle = palette.brassDark;
      ctx.fillRect(-w * 0.48, 9, w * 0.96, 4);
      ctx.fillRect(-w * 0.48, 4 + h - 8, w * 0.96, 4);
    } else {
      // Heavy iron counterweight
      ctx.fillStyle = palette.ironDark;
      ctx.fillRect(-w * 0.5, 4, w, h);
      ctx.strokeStyle = palette.ironLight;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-w * 0.5, 4, w, h);
      ctx.fillStyle = palette.brassDark;
      ctx.fillRect(-w * 0.5, 4 + h * 0.35, w, 4);
    }

    ctx.restore();
  }

  function drawRiggingSegment(ctx, x1, y1, x2, y2, palette, glowRgb, glowStrength, vibPhase) {
    const midX = (x1 + x2) * 0.5;
    const midY = (y1 + y2) * 0.5;
    const vib = glowStrength > 0.02 ? Math.sin(vibPhase) * glowStrength * 2.4 : 0;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    ctx.strokeStyle = palette.ropeBase;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(midX + nx * vib, midY + ny * vib, x2, y2);
    ctx.stroke();

    if (glowStrength > 0.04) {
      ctx.strokeStyle = "rgba(" + glowRgb + ", " + (glowStrength * 0.65).toFixed(3) + ")";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(midX + nx * vib, midY + ny * vib, x2, y2);
      ctx.stroke();
    }
  }

  function drawMechanisms(ctx, mechanisms, elapsed, config) {
    const palette = config.palette;

    for (let i = 0; i < mechanisms.length; i += 1) {
      const mech = mechanisms[i];
      const bell = mech.bell;
      if (!bell) continue;

      const glowRgb = bell.glowRgb || "240, 179, 90";
      const glowStrength = Math.max(mech.tensionGlow, bell.ringIntensity * 0.6);
      const p0 = mech.pulleys[0];
      const p1 = mech.pulleys[1];
      const bal = mech.ballast;

      // Bell top attachment point moves slightly with bell swing
      const bellSwing = Math.sin(elapsed * 0.9 + bell.phase) * 0.06 + bell.ringAngle;
      const bellAttachX = bell.x - Math.sin(bellSwing) * 4;
      const bellAttachY = bell.y + 2;
      const balAttachX = bal.x + Math.sin(bal.swingAngle) * 2;
      const balAttachY = bal.baseY + bal.offsetY;

      // 1. Rope: Bell -> Pulley 0 -> Pulley 1 -> Ballast
      drawRiggingSegment(
        ctx,
        bellAttachX,
        bellAttachY,
        p0.x,
        p0.y,
        palette,
        glowRgb,
        glowStrength,
        mech.vibrationPhase
      );
      drawRiggingSegment(
        ctx,
        p0.x,
        p0.y - p0.radius * 0.6,
        p1.x,
        p1.y - p1.radius * 0.6,
        palette,
        glowRgb,
        glowStrength,
        mech.vibrationPhase + 1.1
      );
      drawRiggingSegment(
        ctx,
        p1.x,
        p1.y,
        balAttachX,
        balAttachY,
        palette,
        glowRgb,
        glowStrength,
        mech.vibrationPhase + 2.2
      );

      // 2. Pulleys
      for (let p = 0; p < mech.pulleys.length; p += 1) {
        drawPulley(ctx, mech.pulleys[p], palette, glowRgb, glowStrength);
      }

      // 3. Counterweight Ballast
      drawBallast(ctx, bal, palette, glowRgb, glowStrength);
    }
  }

  GC.Mechanisms = {
    createMechanisms: createMechanisms,
    triggerMechanism: triggerMechanism,
    updateMechanisms: updateMechanisms,
    drawMechanisms: drawMechanisms,
  };
})(window);
