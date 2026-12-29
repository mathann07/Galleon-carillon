(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  const gradientCache = {
    viewW: 0,
    viewH: 0,
    oceanBg: null,
    vignette: null,
  };

  function ensureViewportGradients(ctx, viewW, viewH, palette) {
    if (gradientCache.viewW === viewW && gradientCache.viewH === viewH && gradientCache.oceanBg) {
      return;
    }

    const bg = ctx.createLinearGradient(0, 0, 0, viewH);
    bg.addColorStop(0, palette.abyssTop);
    bg.addColorStop(0.28, palette.abyssUpperMid);
    bg.addColorStop(0.68, palette.abyssLowerMid);
    bg.addColorStop(1, palette.abyssBottom);

    const outerRadius = Math.hypot(viewW, viewH) * 0.6;
    const vignette = ctx.createRadialGradient(
      viewW * 0.5,
      viewH * 0.46,
      outerRadius * 0.28,
      viewW * 0.5,
      viewH * 0.5,
      outerRadius
    );
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(1, 5, 10, 0.72)");

    gradientCache.viewW = viewW;
    gradientCache.viewH = viewH;
    gradientCache.oceanBg = bg;
    gradientCache.vignette = vignette;
  }

  function drawOceanBackdrop(ctx, viewW, viewH, palette, time) {
    ensureViewportGradients(ctx, viewW, viewH, palette);
    ctx.fillStyle = gradientCache.oceanBg;
    ctx.fillRect(0, 0, viewW, viewH);

    // Filtered surface moonlight halo
    const pulse = 0.92 + Math.sin(time * 0.45) * 0.08;
    const glow = ctx.createRadialGradient(
      viewW * 0.5,
      -viewH * 0.06,
      viewW * 0.02,
      viewW * 0.5,
      viewH * 0.12,
      viewW * 0.58 * pulse
    );
    glow.addColorStop(0, palette.surfaceGlow);
    glow.addColorStop(0.45, "rgba(38, 128, 152, 0.08)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  function drawLightRays(ctx, viewW, viewH, rays, time) {
    ctx.save();
    for (let i = 0; i < rays.length; i += 1) {
      const ray = rays[i];
      const sway = Math.sin(time * ray.swaySpeed + ray.phase) * 0.045;
      const topX = viewW * ray.xNorm;
      const spreadShift = Math.sin(ray.angleOffset + sway) * viewH * 0.9;
      const bottomX = topX + spreadShift;
      const flicker = 0.72 + Math.sin(time * 0.65 + ray.phase) * 0.28;

      const grad = ctx.createLinearGradient(topX, 0, bottomX, viewH * 0.95);
      grad.addColorStop(0, "rgba(130, 224, 232, " + (ray.alpha * flicker).toFixed(4) + ")");
      grad.addColorStop(0.55, "rgba(82, 180, 196, " + (ray.alpha * 0.4 * flicker).toFixed(4) + ")");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(topX - ray.widthTop * 0.5, 0);
      ctx.lineTo(topX + ray.widthTop * 0.5, 0);
      ctx.lineTo(bottomX + ray.widthBottom * 0.5, viewH);
      ctx.lineTo(bottomX - ray.widthBottom * 0.5, viewH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawReefLayers(ctx, palette) {
    ctx.fillStyle = palette.farReef;
    ctx.beginPath();
    ctx.moveTo(-900, 900);
    ctx.lineTo(-900, 520);
    ctx.quadraticCurveTo(-520, 440, -140, 505);
    ctx.quadraticCurveTo(90, 455, 290, 515);
    ctx.quadraticCurveTo(510, 470, 740, 522);
    ctx.quadraticCurveTo(980, 445, 1180, 492);
    ctx.quadraticCurveTo(1430, 415, 1740, 495);
    ctx.lineTo(2200, 525);
    ctx.lineTo(2200, 900);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.midReef;
    ctx.beginPath();
    ctx.moveTo(-900, 900);
    ctx.lineTo(-900, 610);
    ctx.quadraticCurveTo(-240, 545, 120, 595);
    ctx.lineTo(210, 560);
    ctx.lineTo(265, 592);
    ctx.quadraticCurveTo(640, 620, 1025, 595);
    ctx.lineTo(1110, 555);
    ctx.lineTo(1190, 590);
    ctx.quadraticCurveTo(1460, 540, 2200, 605);
    ctx.lineTo(2200, 900);
    ctx.closePath();
    ctx.fill();
  }

  function drawSeabedFloor(ctx, palette) {
    const sandGrad = ctx.createLinearGradient(0, 615, 0, 780);
    sandGrad.addColorStop(0, palette.seabedMid);
    sandGrad.addColorStop(0.45, palette.seabedFront);
    sandGrad.addColorStop(1, "#010509");

    ctx.fillStyle = sandGrad;
    ctx.beginPath();
    ctx.moveTo(-900, 1200);
    ctx.lineTo(-900, 642);
    ctx.bezierCurveTo(-240, 608, 160, 646, 480, 634);
    ctx.bezierCurveTo(760, 624, 1040, 650, 1460, 630);
    ctx.bezierCurveTo(1760, 616, 1980, 640, 2200, 634);
    ctx.lineTo(2200, 1200);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = palette.seabedHighlight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-400, 624);
    ctx.bezierCurveTo(-40, 624, 180, 644, 480, 634);
    ctx.bezierCurveTo(760, 624, 1040, 650, 1460, 630);
    ctx.stroke();
  }

  function drawHullBackdrop(ctx, palette, time) {
    // Main lower ship hull framing the deck environment
    const hullGrad = ctx.createLinearGradient(0, 420, 0, 680);
    hullGrad.addColorStop(0, palette.hullLight);
    hullGrad.addColorStop(0.4, palette.hullMid);
    hullGrad.addColorStop(1, palette.hullDark);

    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(78, 446);
    ctx.lineTo(334, 446);
    ctx.lineTo(398, 556);
    ctx.lineTo(862, 556);
    ctx.lineTo(926, 430);
    ctx.lineTo(1214, 430);
    ctx.quadraticCurveTo(1232, 535, 1148, 634);
    ctx.lineTo(164, 638);
    ctx.quadraticCurveTo(96, 565, 78, 446);
    ctx.closePath();
    ctx.fill();

    // Horizontal hull planking lines
    ctx.strokeStyle = "rgba(8, 10, 12, 0.55)";
    ctx.lineWidth = 2;
    const plankYs = [496, 528, 566, 598, 622];
    for (let i = 0; i < plankYs.length; i += 1) {
      const py = plankYs[i];
      ctx.beginPath();
      ctx.moveTo(106 + i * 10, py);
      ctx.quadraticCurveTo(640, py + 12, 1192 - i * 10, py);
      ctx.stroke();
    }

    // Back bulwark wall & railing posts behind the main deck
    ctx.fillStyle = "rgba(22, 16, 14, 0.85)";
    ctx.fillRect(326, 502, 608, 54);
    ctx.fillStyle = palette.hullTrim;
    ctx.fillRect(322, 496, 616, 8);
    for (let rx = 342; rx <= 916; rx += 38) {
      ctx.fillRect(rx, 504, 6, 52);
    }

    // Bowsprit jutting left from forecastle
    ctx.strokeStyle = palette.hullTrim;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(118, 458);
    ctx.lineTo(-28, 376);
    ctx.stroke();

    // Forecastle & Quarterdeck railings
    ctx.fillStyle = palette.hullTrim;
    ctx.fillRect(96, 404, 232, 6);
    for (let fx = 108; fx <= 316; fx += 28) {
      ctx.fillRect(fx, 410, 5, 36);
    }
    ctx.fillRect(926, 388, 276, 6);
    for (let qx = 936; qx <= 1188; qx += 30) {
      ctx.fillRect(qx, 394, 5, 36);
    }

    // Quarterdeck captain's cabin structure with glowing mullioned windows
    ctx.fillStyle = palette.hullMid;
    ctx.fillRect(1042, 316, 146, 114);
    ctx.strokeStyle = palette.hullTrim;
    ctx.lineWidth = 4;
    ctx.strokeRect(1042, 316, 146, 114);

    // Roof cornice over cabin
    ctx.fillStyle = palette.woodTop;
    ctx.fillRect(1034, 306, 162, 12);

    const flicker = 0.84 + Math.sin(time * 2.2) * 0.1 + Math.sin(time * 5.3) * 0.05;
    const cabinGlow = ctx.createRadialGradient(1115, 366, 8, 1115, 366, 95);
    cabinGlow.addColorStop(0, "rgba(255, 200, 108, " + (0.36 * flicker).toFixed(3) + ")");
    cabinGlow.addColorStop(1, "rgba(255, 165, 65, 0)");
    ctx.fillStyle = cabinGlow;
    ctx.beginPath();
    ctx.arc(1115, 366, 95, 0, Math.PI * 2);
    ctx.fill();

    const winXs = [1062, 1102, 1142];
    for (let w = 0; w < winXs.length; w += 1) {
      const wx = winXs[w];
      ctx.fillStyle = w === 1 ? palette.lanternCore : "rgba(242, 178, 78, " + (0.82 * flicker).toFixed(3) + ")";
      ctx.fillRect(wx, 340, 26, 44);
      ctx.strokeStyle = palette.hullDark;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(wx, 340, 26, 44);
      ctx.beginPath();
      ctx.moveTo(wx + 13, 340);
      ctx.lineTo(wx + 13, 384);
      ctx.moveTo(wx, 362);
      ctx.lineTo(wx + 26, 362);
      ctx.stroke();
    }

    // Glowing hull portholes beneath the main deck
    const ports = [240, 380, 520, 660, 800, 940];
    for (let p = 0; p < ports.length; p += 1) {
      const px = ports[p];
      const py = 594;
      const lit = p === 1 || p === 3 || p === 5;
      ctx.fillStyle = palette.brassDark;
      ctx.beginPath();
      ctx.arc(px, py, 10.5, 0, Math.PI * 2);
      ctx.fill();

      if (lit) {
        const aura = ctx.createRadialGradient(px, py, 1, px, py, 34);
        aura.addColorStop(0, "rgba(255, 204, 112, " + (0.4 * flicker).toFixed(3) + ")");
        aura.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(px, py, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.lanternCore;
      } else {
        ctx.fillStyle = "#08141c";
      }
      ctx.beginPath();
      ctx.arc(px, py, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Algae / moss wash along lower hull
    ctx.fillStyle = palette.hullMoss;
    ctx.beginPath();
    ctx.ellipse(320, 616, 130, 22, 0.04, 0, Math.PI * 2);
    ctx.ellipse(910, 612, 140, 24, -0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTatteredSail(ctx, x, y, width, height, sway, palette) {
    const wave = sway * 10;
    const grad = ctx.createLinearGradient(x, y, x, y + height);
    grad.addColorStop(0, palette.sailBase);
    grad.addColorStop(1, palette.sailShade);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - width * 0.5, y);
    ctx.lineTo(x + width * 0.5, y);
    ctx.quadraticCurveTo(x + width * 0.44 + wave * 0.7, y + height * 0.48, x + width * 0.36 + wave, y + height * 0.86);
    ctx.lineTo(x + width * 0.16 + wave * 0.8, y + height * 0.68);
    ctx.lineTo(x + width * 0.04 + wave, y + height * 1.0);
    ctx.lineTo(x - width * 0.12 + wave * 0.6, y + height * 0.72);
    ctx.lineTo(x - width * 0.28 + wave * 0.9, y + height * 0.94);
    ctx.lineTo(x - width * 0.42 + wave * 0.5, y + height * 0.64);
    ctx.quadraticCurveTo(x - width * 0.54 + wave * 0.3, y + height * 0.36, x - width * 0.5, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = palette.sailEdge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - width * 0.5, y + 1);
    ctx.lineTo(x + width * 0.5, y + 1);
    ctx.stroke();
  }

  function drawMastsAndSails(ctx, masts, palette, time) {
    const sailSway = Math.sin(time * 0.7) * 0.8 + Math.cos(time * 0.37) * 0.35;

    for (let i = 0; i < masts.length; i += 1) {
      const m = masts[i];
      const grad = ctx.createLinearGradient(m.x - m.width * 0.5, 0, m.x + m.width * 0.5, 0);
      grad.addColorStop(0, palette.woodDark);
      grad.addColorStop(0.45, palette.woodTop);
      grad.addColorStop(1, palette.woodDark);

      ctx.fillStyle = grad;
      if (m.broken) {
        ctx.beginPath();
        ctx.moveTo(m.x - m.width * 0.5, m.bottomY);
        ctx.lineTo(m.x - m.width * 0.5, m.topY + 12);
        ctx.lineTo(m.x, m.topY);
        ctx.lineTo(m.x + m.width * 0.5, m.topY + 18);
        ctx.lineTo(m.x + m.width * 0.5, m.bottomY);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(m.x - m.width * 0.5, m.topY, m.width, m.bottomY - m.topY);
      }

      // Iron mast bands
      ctx.fillStyle = palette.ironDark;
      for (let by = m.topY + 48; by < m.bottomY - 40; by += 76) {
        ctx.fillRect(m.x - m.width * 0.5 - 1, by, m.width + 2, 5);
      }
    }

    // Torn pirate pennant on mainmast
    const flagWave = Math.sin(time * 1.45) * 6;
    ctx.fillStyle = "#18242c";
    ctx.beginPath();
    ctx.moveTo(656, 86);
    ctx.quadraticCurveTo(688, 78 + flagWave * 0.4, 728, 94 + flagWave);
    ctx.lineTo(708, 100 + flagWave * 0.7);
    ctx.lineTo(724, 108 + flagWave);
    ctx.quadraticCurveTo(686, 110 + flagWave * 0.3, 656, 102);
    ctx.closePath();
    ctx.fill();

    // Tattered sails + yardarms
    drawTatteredSail(ctx, 415, 198, 146, 98, sailSway * 0.9, palette);
    drawTatteredSail(ctx, 650, 148, 186, 112, sailSway, palette);
    drawTatteredSail(ctx, 891, 212, 128, 72, sailSway * 0.75, palette);

    ctx.strokeStyle = palette.hullTrim;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    const yards = [
      [332, 198, 498, 198],
      [548, 148, 752, 148],
      [818, 212, 964, 212],
    ];
    for (let y = 0; y < yards.length; y += 1) {
      const yd = yards[y];
      ctx.beginPath();
      ctx.moveTo(yd[0], yd[1]);
      ctx.lineTo(yd[2], yd[3]);
      ctx.stroke();
    }
  }

  function drawRopesAndLadders(ctx, ropes, ladders, palette, time) {
    ctx.save();
    for (let i = 0; i < ropes.length; i += 1) {
      const r = ropes[i];
      const sway = Math.sin(time * 0.8 + i) * (r.sway || 0.4) * 8;
      const midX = (r.x1 + r.x2) * 0.5 + sway * 0.5;
      const midY = (r.y1 + r.y2) * 0.5 + r.sag + sway;

      ctx.strokeStyle = palette.ropeBase;
      ctx.lineWidth = r.thickness;
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.quadraticCurveTo(midX, midY, r.x2, r.y2);
      ctx.stroke();

      ctx.strokeStyle = palette.ropeHighlight;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1 - 0.8);
      ctx.quadraticCurveTo(midX, midY - 0.8, r.x2, r.y2 - 0.8);
      ctx.stroke();
    }

    // Rope ladders (ratlines)
    for (let l = 0; l < ladders.length; l += 1) {
      const lad = ladders[l];
      ctx.strokeStyle = palette.ropeBase;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lad.topX - 6, lad.topY);
      ctx.lineTo(lad.bottomLeftX, lad.bottomY);
      ctx.moveTo(lad.topX + 6, lad.topY);
      ctx.lineTo(lad.bottomRightX, lad.bottomY);
      ctx.stroke();

      ctx.lineWidth = 1.6;
      for (let r = 1; r < lad.rungs; r += 1) {
        const t = r / lad.rungs;
        const lx = (lad.topX - 6) + (lad.bottomLeftX - (lad.topX - 6)) * t;
        const rx = (lad.topX + 6) + (lad.bottomRightX - (lad.topX + 6)) * t;
        const ry = lad.topY + (lad.bottomY - lad.topY) * t;
        ctx.beginPath();
        ctx.moveTo(lx, ry);
        ctx.lineTo(rx, ry);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawChain(ctx, chain, palette, time) {
    const dx = chain.x2 - chain.x1;
    const dy = chain.y2 - chain.y1;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(4, Math.floor(dist / chain.linkSize));
    const sway = Math.sin(time * 0.9 + chain.x1 * 0.01) * (chain.sway || 0.3) * 10;
    const sag = chain.sag || 0;

    ctx.save();
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const curve = Math.sin(t * Math.PI);
      const px = chain.x1 + dx * t + curve * sway;
      const py = chain.y1 + dy * t + curve * sag;
      const angle = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.strokeStyle = i % 2 === 0 ? palette.ironLight : palette.ironDark;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, chain.linkSize * 0.55, chain.linkSize * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawWoodenPlatform(ctx, plat, palette, time) {
    let offsetY = 0;
    if (plat.type === "hanging") {
      offsetY = Math.sin(time * plat.swayFreq) * plat.swayAmp;
    }

    const x = plat.x;
    const y = plat.y + offsetY;
    const w = plat.width;
    const h = plat.height;

    // Platform underside shadow
    ctx.fillStyle = "rgba(2, 8, 14, 0.55)";
    ctx.fillRect(x + 3, y + h, w - 6, 6);

    // Main timber body
    const woodGrad = ctx.createLinearGradient(x, y, x, y + h);
    woodGrad.addColorStop(0, palette.woodTop);
    woodGrad.addColorStop(0.5, palette.woodMid);
    woodGrad.addColorStop(1, palette.woodDark);
    ctx.fillStyle = woodGrad;
    ctx.fillRect(x, y, w, h);

    // Individual plank divisions + iron nail studs
    const plankW = w / plat.plankCount;
    ctx.strokeStyle = "rgba(10, 8, 6, 0.65)";
    ctx.lineWidth = 1.5;
    for (let i = 1; i < plat.plankCount; i += 1) {
      const px = x + i * plankW;
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px, y + h);
      ctx.stroke();
    }

    ctx.fillStyle = palette.ironDark;
    for (let i = 0; i < plat.plankCount; i += 1) {
      const sx = x + i * plankW + 6;
      ctx.beginPath();
      ctx.arc(sx, y + 6, 1.8, 0, Math.PI * 2);
      ctx.arc(sx, y + h - 6, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle caustic water-light rim on top edge
    ctx.strokeStyle = palette.woodHighlight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 1, y + 1);
    ctx.lineTo(x + w - 1, y + 1);
    ctx.stroke();

    // Moss / algae patches on weathered deck planks
    if (plat.moss) {
      ctx.fillStyle = palette.hullMoss;
      ctx.beginPath();
      ctx.ellipse(x + w * 0.22, y + h * 0.72, 24, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(x + w * 0.76, y + h * 0.75, 28, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStairs(ctx, stair, palette) {
    ctx.save();
    for (let i = 0; i < stair.steps; i += 1) {
      const t = i / (stair.steps - 1);
      const sx = stair.x1 + (stair.x2 - stair.x1) * t;
      const sy = stair.y1 + (stair.y2 - stair.y1) * t;
      ctx.fillStyle = palette.woodTop;
      ctx.fillRect(sx - 18, sy - 4, 36, 9);
      ctx.strokeStyle = palette.woodDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx - 18, sy - 4, 36, 9);
    }
    ctx.restore();
  }

  function drawCarillonBell(ctx, x, y, radius, swing, palette) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(swing);

    const glow = ctx.createRadialGradient(0, radius * 1.1, 1, 0, radius * 1.1, radius * 3.1);
    glow.addColorStop(0, "rgba(244, 188, 92, 0.36)");
    glow.addColorStop(1, "rgba(244, 188, 92, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, radius * 1.1, radius * 3.1, 0, Math.PI * 2);
    ctx.fill();

    const bellGrad = ctx.createLinearGradient(-radius, 0, radius, 0);
    bellGrad.addColorStop(0, palette.brassDark);
    bellGrad.addColorStop(0.45, palette.brassLight);
    bellGrad.addColorStop(1, "#4a3316");
    ctx.fillStyle = bellGrad;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.45, 0);
    ctx.quadraticCurveTo(-radius * 0.55, radius * 1.0, -radius * 1.0, radius * 1.75);
    ctx.lineTo(radius * 1.0, radius * 1.75);
    ctx.quadraticCurveTo(radius * 0.55, radius * 1.0, radius * 0.45, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.lanternCore;
    ctx.beginPath();
    ctx.arc(0, radius * 1.88, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawShipStructuresAndProps(ctx, layout, palette, time) {
    // 1. Quarterdeck Helm (Ship's Wheel)
    ctx.save();
    ctx.translate(972, 404);
    ctx.fillStyle = palette.woodDark;
    ctx.fillRect(-5, 0, 10, 26);
    ctx.rotate(Math.sin(time * 0.5) * 0.08);
    ctx.strokeStyle = palette.woodTop;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    for (let s = 0; s < 8; s += 1) {
      const a = (s * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
      ctx.stroke();
    }
    ctx.fillStyle = palette.brassLight;
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Carillon Belfry Archway on the Quarterdeck (side companion bells)
    ctx.save();
    ctx.strokeStyle = palette.hullTrim;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(1002, 430);
    ctx.lineTo(1002, 344);
    ctx.lineTo(1086, 344);
    ctx.lineTo(1086, 430);
    ctx.stroke();
    drawCarillonBell(ctx, 1020, 348, 5.5, Math.sin(time * 0.9) * 0.08, palette);
    drawCarillonBell(ctx, 1068, 348, 5.8, Math.sin(time * 0.9 + 0.8) * 0.08, palette);
    ctx.restore();

    // 3. Wooden Barrels
    for (let i = 0; i < layout.barrels.length; i += 1) {
      const b = layout.barrels[i];
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.tilt);
      ctx.fillStyle = palette.woodMid;
      ctx.beginPath();
      ctx.ellipse(0, -b.h * 0.5, b.w * 0.5, b.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.ironDark;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-b.w * 0.46, -b.h * 0.72);
      ctx.lineTo(b.w * 0.46, -b.h * 0.72);
      ctx.moveTo(-b.w * 0.46, -b.h * 0.28);
      ctx.lineTo(b.w * 0.46, -b.h * 0.28);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Wooden Crates (including crate on the hanging platform)
    const hangingOffset = Math.sin(time * 0.9) * 6;
    for (let i = 0; i < layout.crates.length; i += 1) {
      const c = layout.crates[i];
      const cy = c.y < 400 ? c.y + hangingOffset : c.y;
      ctx.fillStyle = palette.woodMid;
      ctx.fillRect(c.x, cy, c.w, c.h);
      ctx.strokeStyle = palette.woodDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(c.x, cy, c.w, c.h);
      ctx.beginPath();
      ctx.moveTo(c.x, cy);
      ctx.lineTo(c.x + c.w, cy + c.h);
      ctx.stroke();
    }

    // 5. Sunken Treasure Chest on the main deck
    ctx.save();
    ctx.translate(612, 556);
    const chestGlow = ctx.createRadialGradient(0, -18, 2, 0, -18, 36);
    chestGlow.addColorStop(0, "rgba(248, 198, 92, 0.35)");
    chestGlow.addColorStop(1, "rgba(248, 198, 92, 0)");
    ctx.fillStyle = chestGlow;
    ctx.beginPath();
    ctx.arc(0, -18, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.woodMid;
    ctx.fillRect(-22, -22, 44, 22);
    ctx.fillStyle = palette.brassDark;
    ctx.fillRect(-22, -22, 44, 4);
    ctx.fillRect(-16, -22, 4, 22);
    ctx.fillRect(12, -22, 4, 22);
    // Slightly ajar lid
    ctx.save();
    ctx.translate(-22, -22);
    ctx.rotate(-0.18);
    ctx.fillStyle = palette.woodTop;
    ctx.beginPath();
    ctx.arc(22, 0, 22, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // 6. Resting Iron Anchor on seabed near bow
    ctx.save();
    ctx.translate(68, 620);
    ctx.rotate(-0.42);
    ctx.strokeStyle = palette.ironLight;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, 14);
    ctx.moveTo(-13, -14);
    ctx.lineTo(13, -14);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 4, 16, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
    ctx.restore();

    // 7. Swaying Brass Lanterns
    const flicker = 0.84 + Math.sin(time * 2.4) * 0.1 + Math.sin(time * 5.7) * 0.05;
    for (let i = 0; i < layout.lanterns.length; i += 1) {
      const lan = layout.lanterns[i];
      ctx.save();
      ctx.translate(lan.x, lan.y);
      ctx.rotate(Math.sin(time * 1.15 + lan.phase) * 0.09);

      ctx.strokeStyle = palette.ironDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, lan.length);
      ctx.stroke();

      const lGlow = ctx.createRadialGradient(0, lan.length + 6, 1, 0, lan.length + 6, 48);
      lGlow.addColorStop(0, "rgba(255, 224, 150, " + (0.65 * flicker).toFixed(3) + ")");
      lGlow.addColorStop(0.45, "rgba(242, 166, 68, " + (0.22 * flicker).toFixed(3) + ")");
      lGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.arc(0, lan.length + 6, 48, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.brassDark;
      ctx.fillRect(-lan.radius * 0.8, lan.length, lan.radius * 1.6, 4);
      ctx.fillStyle = palette.lanternCore;
      ctx.beginPath();
      ctx.arc(0, lan.length + 7, lan.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Underwater Coral Fans
    for (let i = 0; i < layout.corals.length; i += 1) {
      const cor = layout.corals[i];
      const color = cor.tone === "pink"
        ? palette.coralPink
        : cor.tone === "amber"
          ? palette.coralAmber
          : palette.coralTeal;

      ctx.save();
      ctx.translate(cor.x, cor.y);
      ctx.scale(cor.scale, cor.scale);
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";

      for (let b = 0; b < cor.branches; b += 1) {
        const angle = -Math.PI * 0.5 + (b - (cor.branches - 1) * 0.5) * 0.42;
        const sway = Math.sin(time * 1.1 + i + b) * 2.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(
          Math.cos(angle) * 14,
          Math.sin(angle) * 16,
          Math.cos(angle) * 26 + sway,
          Math.sin(angle) * 28
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawKelp(ctx, kelpList, layer, palette, time) {
    const color = layer === "front" ? palette.kelpFront : palette.kelpBack;
    ctx.save();

    for (let i = 0; i < kelpList.length; i += 1) {
      const k = kelpList[i];
      if (k.layer !== layer) continue;

      const stepH = k.height / k.segments;
      let currX = k.x;
      let currY = k.y;

      ctx.strokeStyle = color;
      ctx.lineWidth = k.width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(currX, currY);

      for (let s = 1; s <= k.segments; s += 1) {
        const ratio = s / k.segments;
        const sway = Math.sin(time * 0.9 + k.phase + ratio * 2.2) * (12 + ratio * 24);
        const nextX = k.x + sway;
        const nextY = k.y - s * stepH;
        const midX = (currX + nextX) * 0.5 + Math.cos(time * 0.8 + s + k.phase) * 5;
        const midY = (currY + nextY) * 0.5;
        ctx.quadraticCurveTo(midX, midY, nextX, nextY);
        currX = nextX;
        currY = nextY;
      }
      ctx.stroke();

      if (layer === "front") {
        ctx.strokeStyle = palette.kelpHighlight;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawBubbles(ctx, bubbles, time) {
    ctx.save();
    for (let i = 0; i < bubbles.length; i += 1) {
      const b = bubbles[i];
      const wobble = Math.sin(time * b.wobbleFreq + b.phase) * b.wobbleAmp;
      const bx = b.x + wobble;
      const by = b.y;

      ctx.strokeStyle = "rgba(170, 232, 240, " + b.alpha.toFixed(3) + ")";
      ctx.fillStyle = "rgba(130, 218, 228, " + (b.alpha * 0.16).toFixed(3) + ")";
      ctx.lineWidth = 1.1;

      ctx.beginPath();
      ctx.arc(bx, by, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(232, 250, 255, " + Math.min(0.85, b.alpha * 1.4).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(bx - b.radius * 0.32, by - b.radius * 0.32, Math.max(0.5, b.radius * 0.25), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlankton(ctx, plankton, palette, time) {
    ctx.save();
    for (let i = 0; i < plankton.length; i += 1) {
      const m = plankton[i];
      const pulse = 0.45 + 0.55 * Math.sin(time * m.pulseFreq + m.phase);
      const alpha = m.baseAlpha * pulse;
      const color = m.tone === "gold" ? palette.planktonGold : palette.planktonTeal;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawVignette(ctx, viewW, viewH) {
    ctx.fillStyle = gradientCache.vignette;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  function drawGameplayAreaFrame(ctx, viewport, world, display) {
    const { viewWidth, viewHeight, offsetX, offsetY, scale } = viewport;
    const stageW = world.width * scale;
    const stageH = world.height * scale;

    // Subtle letterbox/pillarbox dim outside the fixed 1280x720 gameplay area
    if (offsetX > 0.5 || offsetY > 0.5) {
      ctx.fillStyle = "rgba(1, 5, 10, " + display.outsideDimAlpha + ")";
      if (offsetY > 0.5) {
        ctx.fillRect(0, 0, viewWidth, offsetY);
        ctx.fillRect(0, offsetY + stageH, viewWidth, viewHeight - (offsetY + stageH));
      }
      if (offsetX > 0.5) {
        ctx.fillRect(0, offsetY, offsetX, stageH);
        ctx.fillRect(offsetX + stageW, offsetY, viewWidth - (offsetX + stageW), stageH);
      }
    }

    // Crisp hairline border delineating the fixed gameplay area
    ctx.strokeStyle = display.gameplayBorderColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(
      Math.round(offsetX) + 0.5,
      Math.round(offsetY) + 0.5,
      Math.round(stageW) - 1,
      Math.round(stageH) - 1
    );
  }

  function render(ctx, viewport, state, config) {
    const palette = config.palette;
    const world = config.world;
    const display = config.display;
    const layout = GC.Level.DECK_LAYOUT;
    const time = state.elapsed;
    const viewW = viewport.viewWidth;
    const viewH = viewport.viewHeight;

    // 1. Viewport-space abyssal background & caustic god-rays
    drawOceanBackdrop(ctx, viewW, viewH, palette, time);
    drawLightRays(ctx, viewW, viewH, state.rays, time);

    // 2. Fixed 1280x720 gameplay area centered & uniformly scaled
    ctx.save();
    ctx.translate(viewport.offsetX, viewport.offsetY);
    ctx.scale(viewport.scale, viewport.scale);
    ctx.beginPath();
    ctx.rect(0, 0, world.width, world.height);
    ctx.clip();

    drawReefLayers(ctx, palette);
    drawKelp(ctx, state.kelp, "back", palette, time);

    // Sunken galleon deck environment
    drawHullBackdrop(ctx, palette, time);
    drawMastsAndSails(ctx, layout.masts, palette, time);
    drawRopesAndLadders(ctx, layout.ropes, layout.ropeLadders, palette, time);

    for (let i = 0; i < layout.chains.length; i += 1) {
      drawChain(ctx, layout.chains[i], palette, time);
    }

    for (let i = 0; i < layout.stairs.length; i += 1) {
      drawStairs(ctx, layout.stairs[i], palette);
    }

    for (let i = 0; i < layout.platforms.length; i += 1) {
      drawWoodenPlatform(ctx, layout.platforms[i], palette, time);
    }

    drawShipStructuresAndProps(ctx, layout, palette, time);
    drawSeabedFloor(ctx, palette);

    if (state.mechanisms && GC.Mechanisms) {
      GC.Mechanisms.drawMechanisms(ctx, state.mechanisms, time, config);
    }

    if (state.bells && GC.Bells) {
      GC.Bells.drawBells(ctx, state.bells, time, config);
    }

    if (state.ballast && GC.Ballast) {
      GC.Ballast.drawBallastSystem(ctx, state.ballast, config, time);
    }

    if (state.chords && GC.Chords) {
      GC.Chords.drawChordSystem(ctx, state.chords, config, time);
    }

    if (state.hud && GC.Hud) {
      GC.Hud.drawHud(ctx, state, config);
    } else if (state.gravity && GC.Gravity) {
      GC.Gravity.drawGravityHud(ctx, state.gravity, config);
    }

    if (state.tutorial && GC.Tutorial) {
      GC.Tutorial.drawTutorialCard(ctx, state.tutorial, config);
    }

    if (state.player && GC.Player) {
      GC.Player.drawPlayer(ctx, state.player, config);
    }

    drawPlankton(ctx, state.plankton, palette, time);
    drawBubbles(ctx, state.bubbles, time);
    drawKelp(ctx, state.kelp, "front", palette, time);

    if (state.levelComplete) {
      ctx.save();
      ctx.fillStyle = "rgba(3, 18, 28, 0.78)";
      ctx.fillRect(0, 0, world.width, world.height);

      ctx.textAlign = "center";
      ctx.font = "bold 44px Georgia, serif";
      ctx.fillStyle = "#68e2db";
      ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
      ctx.shadowBlur = 12;
      const lvlNum = state.currentLevel || 1;
      ctx.fillText("LEVEL " + lvlNum + " COMPLETE", world.centerX, world.centerY - 40);

      ctx.font = "18px Georgia, serif";
      ctx.fillStyle = "#efd49d";
      ctx.fillText("All Harmonic Chords Played \u00B7 Acoustic Gates Unlocked", world.centerX, world.centerY - 2);

      const actions = state.hud ? state.hud.totalActions : 0;
      const locks = state.ballast ? state.ballast.engagedCount : 0;
      ctx.font = "14px Georgia, serif";
      ctx.fillStyle = "rgba(180, 232, 236, 0.92)";
      ctx.fillText(
        "Actions: " + actions + "   \u00B7   Gates: 3 / 3   \u00B7   Ballast Locks: " + locks + " / 3",
        world.centerX,
        world.centerY + 34
      );

      ctx.font = "bold 14px Georgia, serif";
      ctx.fillStyle = "#f0c878";
      ctx.fillText(
        lvlNum === 1 ? "Press ENTER / Click for Level 2" : "Press ENTER / Click to Replay Level 1",
        world.centerX,
        world.centerY + 76
      );
      ctx.restore();
    } else if (state.gameOver) {
      ctx.save();
      ctx.fillStyle = "rgba(8, 2, 4, 0.72)";
      ctx.fillRect(0, 0, world.width, world.height);

      ctx.textAlign = "center";
      ctx.font = "bold 44px Georgia, serif";
      ctx.fillStyle = "#ff6e5e";
      ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
      ctx.shadowBlur = 12;
      ctx.fillText("GAME OVER", world.centerX, world.centerY - 22);

      ctx.font = "18px Georgia, serif";
      ctx.fillStyle = "#efd49d";
      ctx.fillText(state.gameOverReason || "Crushed by Shifting Ballast", world.centerX, world.centerY + 18);

      ctx.font = "bold 14px Georgia, serif";
      ctx.fillStyle = "#68e2db";
      ctx.fillText("Press R, ENTER, SPACE or Click to Restart", world.centerX, world.centerY + 62);
      ctx.restore();
    }

    ctx.restore();

    // 3. Viewport-space framing & atmospheric vignette
    drawGameplayAreaFrame(ctx, viewport, world, display);
    drawVignette(ctx, viewW, viewH);
  }

  GC.Scene = {
    render: render,
  };
})(window);
