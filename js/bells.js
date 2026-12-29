(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  const BELL_SPECS = [
    {
      id: "bell-c4",
      note: "C4",
      title: "Abyssal Bronze",
      frequency: 261.63,
      x: 222,
      y: 392,
      radius: 13.5,
      style: "wide-bronze",
      metalLight: "#d99b4e",
      metalMid: "#8f5b24",
      metalDark: "#45290d",
      glowColor: "#f0b35a",
      glowRgb: "240, 179, 90",
      timbre: { decay: 2.9, brightness: 0.85 },
    },
    {
      id: "bell-d4",
      note: "D4",
      title: "Verdigris Copper",
      frequency: 293.66,
      x: 372,
      y: 350,
      radius: 12,
      style: "tall-verdigris",
      metalLight: "#78cfc2",
      metalMid: "#397a73",
      metalDark: "#1a423f",
      glowColor: "#68e2db",
      glowRgb: "104, 226, 219",
      timbre: { decay: 2.6, brightness: 0.95 },
    },
    {
      id: "bell-e4",
      note: "E4",
      title: "Burnished Brass",
      frequency: 329.63,
      x: 562,
      y: 496,
      radius: 11.2,
      style: "flared-brass",
      metalLight: "#ffbe96",
      metalMid: "#b3623e",
      metalDark: "#572816",
      glowColor: "#ff9b73",
      glowRgb: "255, 155, 115",
      timbre: { decay: 2.4, brightness: 1.05 },
    },
    {
      id: "bell-g4",
      note: "G4",
      title: "Silvered Pewter",
      frequency: 392.0,
      x: 650,
      y: 226,
      radius: 10.4,
      style: "crown-pewter",
      metalLight: "#d8eefc",
      metalMid: "#7294ad",
      metalDark: "#314657",
      glowColor: "#9fd8ff",
      glowRgb: "159, 216, 255",
      timbre: { decay: 2.3, brightness: 1.15 },
    },
    {
      id: "bell-a4",
      note: "A4",
      title: "Coral Gold",
      frequency: 440.0,
      x: 856,
      y: 316,
      radius: 9.8,
      style: "coral-gold",
      metalLight: "#b4f2cf",
      metalMid: "#4d9e77",
      metalDark: "#214f3a",
      glowColor: "#7be0a8",
      glowRgb: "123, 224, 168",
      timbre: { decay: 2.1, brightness: 1.2 },
    },
    {
      id: "bell-c5",
      note: "C5",
      title: "Celestial Carillon",
      frequency: 523.25,
      x: 1044,
      y: 348,
      radius: 9.4,
      style: "ornate-amethyst",
      metalLight: "#ecd4ff",
      metalMid: "#9464ba",
      metalDark: "#452861",
      glowColor: "#d48cff",
      glowRgb: "212, 140, 255",
      timbre: { decay: 2.0, brightness: 1.3 },
    },
  ];

  function createBells() {
    return BELL_SPECS.map(function (spec, index) {
      return {
        id: spec.id,
        note: spec.note,
        title: spec.title,
        frequency: spec.frequency,
        x: spec.x,
        y: spec.y,
        radius: spec.radius,
        style: spec.style,
        metalLight: spec.metalLight,
        metalMid: spec.metalMid,
        metalDark: spec.metalDark,
        glowColor: spec.glowColor,
        glowRgb: spec.glowRgb,
        timbre: spec.timbre,
        phase: index * 0.75,
        ringAngle: 0,
        ringVelocity: 0,
        ringIntensity: 0,
        cooldown: 0,
        wasPlayerInside: false,
        nearPlayer: false,
        ripples: [],
      };
    });
  }

  function ringBell(bell, audioEngine) {
    if (bell.cooldown > 0) return false;

    bell.cooldown = 0.42;
    bell.ringVelocity = (bell.ringVelocity >= 0 ? 1 : -1) * 6.5;
    bell.ringIntensity = 1.0;

    bell.ripples.push({
      radius: bell.radius * 1.4,
      maxRadius: bell.radius * 7.2,
      alpha: 0.9,
    });

    if (audioEngine) {
      audioEngine.playBellTone(bell.frequency, bell.timbre);
    }
    return true;
  }

  function ringBellAtPoint(bells, worldX, worldY, audioEngine) {
    for (let i = 0; i < bells.length; i += 1) {
      const bell = bells[i];
      const cx = bell.x;
      const cy = bell.y + bell.radius * 1.1;
      const hitR = bell.radius * 2.4;
      const dx = worldX - cx;
      const dy = worldY - cy;
      if (dx * dx + dy * dy <= hitR * hitR) {
        bell.cooldown = 0;
        ringBell(bell, audioEngine);
        return bell;
      }
    }
    return null;
  }

  function updateBells(bells, player, input, audioEngine, dt) {
    const px = player ? player.x + player.width * 0.5 : -9999;
    const py = player ? player.y + player.height * 0.5 : -9999;
    const interactPressed = input && input.consumeInteract ? input.consumeInteract() : false;

    for (let i = 0; i < bells.length; i += 1) {
      const bell = bells[i];
      if (bell.cooldown > 0) {
        bell.cooldown = Math.max(0, bell.cooldown - dt);
      }

      // Damped harmonic pendulum motion when struck
      const spring = -42 * bell.ringAngle;
      const damping = -3.4 * bell.ringVelocity;
      bell.ringVelocity += (spring + damping) * dt;
      bell.ringAngle += bell.ringVelocity * dt;
      bell.ringIntensity = Math.max(0, bell.ringIntensity - dt * 0.55);

      // Update resonance ripples
      for (let r = bell.ripples.length - 1; r >= 0; r -= 1) {
        const rip = bell.ripples[r];
        rip.radius += 68 * dt;
        rip.alpha = Math.max(0, 1 - rip.radius / rip.maxRadius);
        if (rip.radius >= rip.maxRadius) {
          bell.ripples.splice(r, 1);
        }
      }

      // Check player proximity
      const bx = bell.x;
      const by = bell.y + bell.radius * 1.1;
      const dist = Math.hypot(px - bx, py - by);
      const triggerDist = bell.radius * 2.8 + 18;
      bell.nearPlayer = dist <= triggerDist + 22;

      if (dist <= triggerDist) {
        if (!bell.wasPlayerInside || interactPressed) {
          if (interactPressed) bell.cooldown = 0;
          ringBell(bell, audioEngine);
        }
        bell.wasPlayerInside = true;
      } else {
        bell.wasPlayerInside = false;
      }
    }
  }

  function drawBellBody(ctx, bell) {
    const r = bell.radius;
    const grad = ctx.createLinearGradient(-r, 0, r, 0);
    grad.addColorStop(0, bell.metalDark);
    grad.addColorStop(0.38, bell.metalLight);
    grad.addColorStop(0.7, bell.metalMid);
    grad.addColorStop(1, bell.metalDark);

    ctx.fillStyle = grad;

    if (bell.style === "tall-verdigris") {
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, 0);
      ctx.lineTo(-r * 0.58, r * 1.55);
      ctx.quadraticCurveTo(-r * 0.9, r * 1.9, -r * 1.05, r * 2.05);
      ctx.lineTo(r * 1.05, r * 2.05);
      ctx.quadraticCurveTo(r * 0.9, r * 1.9, r * 0.58, r * 1.55);
      ctx.lineTo(r * 0.4, 0);
      ctx.closePath();
      ctx.fill();
    } else if (bell.style === "wide-bronze") {
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, 0);
      ctx.quadraticCurveTo(-r * 0.72, r * 1.05, -r * 1.18, r * 1.78);
      ctx.lineTo(r * 1.18, r * 1.78);
      ctx.quadraticCurveTo(r * 0.72, r * 1.05, r * 0.5, 0);
      ctx.closePath();
      ctx.fill();
    } else if (bell.style === "crown-pewter") {
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, 0);
      ctx.quadraticCurveTo(-r * 0.5, r * 0.9, -r * 0.96, r * 1.72);
      ctx.lineTo(r * 0.96, r * 1.72);
      ctx.quadraticCurveTo(r * 0.5, r * 0.9, r * 0.45, 0);
      ctx.closePath();
      ctx.fill();

      // Crown finial at top
      ctx.fillStyle = bell.metalLight;
      ctx.beginPath();
      ctx.arc(0, -2, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, 0);
      ctx.quadraticCurveTo(-r * 0.56, r * 1.0, -r * 1.02, r * 1.76);
      ctx.lineTo(r * 1.02, r * 1.76);
      ctx.quadraticCurveTo(r * 0.56, r * 1.0, r * 0.45, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Style-specific decorative trim
    if (bell.style === "flared-brass" || bell.style === "ornate-amethyst") {
      ctx.strokeStyle = bell.glowColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.76, r * 1.38);
      ctx.lineTo(r * 0.76, r * 1.38);
      ctx.stroke();
    }

    if (bell.style === "coral-gold") {
      ctx.fillStyle = "#e07a96";
      ctx.beginPath();
      ctx.arc(-r * 0.45, r * 0.85, 2.2, 0, Math.PI * 2);
      ctx.arc(r * 0.42, r * 1.15, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing clapper
    const clapperY = bell.style === "tall-verdigris" ? r * 2.16 : r * 1.9;
    ctx.fillStyle = bell.glowColor;
    ctx.beginPath();
    ctx.arc(0, clapperY, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBellMount(ctx, bell, palette) {
    // Timber bracket for forecastle & main-deck bells
    if (bell.id === "bell-c4") {
      ctx.strokeStyle = palette.hullTrim;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bell.x, 446);
      ctx.lineTo(bell.x, bell.y - 6);
      ctx.lineTo(bell.x + 14, bell.y - 6);
      ctx.stroke();
    } else if (bell.id === "bell-e4") {
      ctx.strokeStyle = palette.hullTrim;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bell.x - 16, 556);
      ctx.lineTo(bell.x - 16, bell.y - 6);
      ctx.lineTo(bell.x + 8, bell.y - 6);
      ctx.stroke();
    }
  }

  function drawBells(ctx, bells, elapsed, config) {
    const palette = config.palette;

    for (let i = 0; i < bells.length; i += 1) {
      const bell = bells[i];
      drawBellMount(ctx, bell, palette);

      const cx = bell.x;
      const cy = bell.y + bell.radius * 1.1;

      // Soundwave resonance ripples
      for (let r = 0; r < bell.ripples.length; r += 1) {
        const rip = bell.ripples[r];
        ctx.strokeStyle = "rgba(" + bell.glowRgb + ", " + rip.alpha.toFixed(3) + ")";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, rip.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Ambient + ring aura
      const auraStrength = 0.28 + bell.ringIntensity * 0.52 + (bell.nearPlayer ? 0.14 : 0);
      const auraRadius = bell.radius * (3.2 + bell.ringIntensity * 1.6);
      const aura = ctx.createRadialGradient(cx, cy, 1, cx, cy, auraRadius);
      aura.addColorStop(0, "rgba(" + bell.glowRgb + ", " + auraStrength.toFixed(3) + ")");
      aura.addColorStop(1, "rgba(" + bell.glowRgb + ", 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      // Gentle ambient current sway + struck pendulum swing
      const idleSway = Math.sin(elapsed * 0.9 + bell.phase) * 0.06;
      ctx.save();
      ctx.translate(bell.x, bell.y);
      ctx.rotate(idleSway + bell.ringAngle);
      drawBellBody(ctx, bell);
      ctx.restore();

      // Musical note label when near or ringing
      if (bell.ringIntensity > 0.08 || bell.nearPlayer) {
        const labelAlpha = Math.max(bell.ringIntensity, bell.nearPlayer ? 0.85 : 0);
        ctx.save();
        ctx.globalAlpha = labelAlpha;
        ctx.font = "bold 12px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillStyle = bell.glowColor;
        ctx.fillText(bell.note, bell.x, bell.y - 10 - bell.ringIntensity * 8);
        ctx.restore();
      }
    }
  }

  GC.Bells = {
    createBells: createBells,
    updateBells: updateBells,
    ringBellAtPoint: ringBellAtPoint,
    drawBells: drawBells,
  };
})(window);
