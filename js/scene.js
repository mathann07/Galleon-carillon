(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  function drawOceanBackdrop(ctx, viewW, viewH, palette, time) {
    const bg = ctx.createLinearGradient(0, 0, 0, viewH);
    bg.addColorStop(0, palette.abyssTop);
    bg.addColorStop(0.28, palette.abyssUpperMid);
    bg.addColorStop(0.68, palette.abyssLowerMid);
    bg.addColorStop(1, palette.abyssBottom);
    ctx.fillStyle = bg;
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
    // Far jagged reef ridge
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

    // Midground rocky outcrops framing the wreck
    ctx.fillStyle = palette.midReef;
    ctx.beginPath();
    ctx.moveTo(-900, 900);
    ctx.lineTo(-900, 590);
    ctx.quadraticCurveTo(-240, 525, 120, 575);
    ctx.lineTo(210, 530);
    ctx.lineTo(265, 572);
    ctx.quadraticCurveTo(380, 598, 520, 610);
    ctx.quadraticCurveTo(790, 625, 975, 575);
    ctx.lineTo(1065, 520);
    ctx.lineTo(1140, 558);
    ctx.quadraticCurveTo(1380, 510, 2200, 585);
    ctx.lineTo(2200, 900);
    ctx.closePath();
    ctx.fill();
  }

  function drawSeabedBack(ctx, palette) {
    ctx.fillStyle = palette.seabedBack;
    ctx.beginPath();
    ctx.moveTo(-900, 1200);
    ctx.lineTo(-900, 608);
    ctx.bezierCurveTo(-300, 560, 160, 590, 460, 598);
    ctx.bezierCurveTo(740, 606, 1020, 568, 1380, 584);
    ctx.bezierCurveTo(1660, 596, 1940, 575, 2200, 608);
    ctx.lineTo(2200, 1200);
    ctx.closePath();
    ctx.fill();
  }

  function drawSeabedFront(ctx, palette) {
    const sandGrad = ctx.createLinearGradient(0, 570, 0, 760);
    sandGrad.addColorStop(0, palette.seabedMid);
    sandGrad.addColorStop(0.42, palette.seabedFront);
    sandGrad.addColorStop(1, "#01060b");

    ctx.fillStyle = sandGrad;
    ctx.beginPath();
    ctx.moveTo(-900, 1200);
    ctx.lineTo(-900, 628);
    ctx.bezierCurveTo(-280, 590, 140, 622, 410, 604);
    ctx.bezierCurveTo(600, 592, 745, 626, 940, 610);
    ctx.bezierCurveTo(1160, 592, 1480, 624, 2200, 610);
    ctx.lineTo(2200, 1200);
    ctx.closePath();
    ctx.fill();

    // Soft caustic rim along sand crest
    ctx.strokeStyle = palette.seabedHighlight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-360, 606);
    ctx.bezierCurveTo(-40, 606, 160, 620, 410, 604);
    ctx.bezierCurveTo(600, 592, 745, 626, 940, 610);
    ctx.bezierCurveTo(1160, 592, 1420, 616, 1680, 612);
    ctx.stroke();

    // Scattered small seabed stones near the keel
    ctx.fillStyle = "#031018";
    const rocks = [
      { x: 325, y: 626, rx: 18, ry: 8 },
      { x: 348, y: 632, rx: 10, ry: 5 },
      { x: 890, y: 628, rx: 22, ry: 9 },
      { x: 924, y: 635, rx: 12, ry: 6 },
    ];
    for (let i = 0; i < rocks.length; i += 1) {
      const r = rocks[i];
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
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

    // Subtle rim highlight along upper edge
    ctx.strokeStyle = palette.sailEdge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - width * 0.5, y + 1);
    ctx.lineTo(x + width * 0.5, y + 1);
    ctx.stroke();

    // Faint stitched vertical seam lines
    ctx.strokeStyle = "rgba(5, 12, 18, 0.38)";
    ctx.lineWidth = 1;
    for (let s = -0.25; s <= 0.25; s += 0.25) {
      ctx.beginPath();
      ctx.moveTo(x + width * s, y + 2);
      ctx.quadraticCurveTo(x + width * s + wave * 0.5, y + height * 0.42, x + width * s + wave * 0.7, y + height * 0.72);
      ctx.stroke();
    }
  }

  function drawCarillonBell(ctx, x, y, radius, swing, palette) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(swing);

    // Subtle amber metallic halo
    const glow = ctx.createRadialGradient(0, radius * 1.1, 1, 0, radius * 1.1, radius * 3.1);
    glow.addColorStop(0, "rgba(244, 188, 92, 0.36)");
    glow.addColorStop(1, "rgba(244, 188, 92, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, radius * 1.1, radius * 3.1, 0, Math.PI * 2);
    ctx.fill();

    // Bell body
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

    // Clapper bead
    ctx.fillStyle = palette.lanternCore;
    ctx.beginPath();
    ctx.arc(0, radius * 1.88, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPorthole(ctx, x, y, r, glowStrength, palette) {
    // Brass rim
    ctx.fillStyle = palette.brassDark;
    ctx.beginPath();
    ctx.arc(x, y, r + 2.2, 0, Math.PI * 2);
    ctx.fill();

    if (glowStrength > 0.05) {
      const aura = ctx.createRadialGradient(x, y, 1, x, y, r * 4.2);
      aura.addColorStop(0, "rgba(255, 204, 112, " + (0.45 * glowStrength).toFixed(3) + ")");
      aura.addColorStop(0.4, "rgba(235, 148, 52, " + (0.16 * glowStrength).toFixed(3) + ")");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(x, y, r * 4.2, 0, Math.PI * 2);
      ctx.fill();

      const inner = ctx.createRadialGradient(x, y, 1, x, y, r);
      inner.addColorStop(0, palette.lanternCore);
      inner.addColorStop(1, "#a8641e");
      ctx.fillStyle = inner;
    } else {
      ctx.fillStyle = "#08141c";
    }

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSunkenGalleon(ctx, palette, time) {
    const sailSway = Math.sin(time * 0.7) * 0.8 + Math.cos(time * 0.37) * 0.35;
    const lanternFlicker = 0.82 + Math.sin(time * 2.4) * 0.1 + Math.sin(time * 5.7) * 0.06;

    // Anchor resting on seabed off the bow
    ctx.save();
    ctx.strokeStyle = "rgba(38, 48, 52, 0.72)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(392, 474);
    ctx.bezierCurveTo(360, 520, 355, 578, 305, 616);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(302, 618);
    ctx.rotate(-0.48);
    ctx.strokeStyle = "#2b3234";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 12);
    ctx.moveTo(-10, -10);
    ctx.lineTo(10, -10);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 4, 13, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(640, 492);
    ctx.rotate(-0.088); // Dramatic settled shipwreck list

    // Rigging shrouds & stays
    ctx.strokeStyle = palette.rigging;
    ctx.lineWidth = 1.4;
    const lines = [
      [-145, -210, -215, -35],
      [-145, -210, -90, -28],
      [-145, -210, -350, -98],
      [-5, -285, -105, -28],
      [-5, -285, 85, -32],
      [-5, -285, -145, -210],
      [135, -198, 65, -32],
      [135, -198, 225, -80],
      [135, -198, -5, -285],
    ];
    for (let i = 0; i < lines.length; i += 1) {
      const l = lines[i];
      ctx.beginPath();
      ctx.moveTo(l[0], l[1]);
      ctx.lineTo(l[2], l[3]);
      ctx.stroke();
    }

    // Bowsprit jutting forward-left
    ctx.strokeStyle = palette.hullTrim;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-228, -32);
    ctx.lineTo(-378, -110);
    ctx.stroke();

    // Three masts (fore, main, fractured mizzen)
    ctx.fillStyle = palette.hullMid;
    // Foremast
    ctx.fillRect(-151, -225, 12, 225);
    // Mainmast
    ctx.fillRect(-13, -305, 15, 305);
    // Mizzenmast (broken near top)
    ctx.beginPath();
    ctx.moveTo(129, 0);
    ctx.lineTo(129, -206);
    ctx.lineTo(136, -198);
    ctx.lineTo(141, -214);
    ctx.lineTo(141, 0);
    ctx.closePath();
    ctx.fill();

    // Crow's nest on mainmast
    ctx.fillStyle = palette.hullLight;
    ctx.fillRect(-25, -238, 39, 10);
    ctx.fillStyle = palette.hullDark;
    ctx.fillRect(-22, -228, 33, 6);

    // Torn pirate pennant fluttering from mainmast peak
    const flagWave = Math.sin(time * 1.45) * 6;
    ctx.fillStyle = "#18242c";
    ctx.beginPath();
    ctx.moveTo(-4, -303);
    ctx.quadraticCurveTo(22, -310 + flagWave * 0.4, 54, -296 + flagWave);
    ctx.lineTo(38, -291 + flagWave * 0.7);
    ctx.lineTo(52, -284 + flagWave);
    ctx.quadraticCurveTo(18, -282 + flagWave * 0.3, -4, -288);
    ctx.closePath();
    ctx.fill();

    // Tattered sails on fore, main, and mizzen masts
    drawTatteredSail(ctx, -145, -182, 106, 72, sailSway * 0.9, palette);
    drawTatteredSail(ctx, -5, -220, 148, 86, sailSway, palette);
    drawTatteredSail(ctx, -5, -118, 122, 68, sailSway * 0.8, palette);
    drawTatteredSail(ctx, 135, -166, 84, 58, sailSway * 0.75, palette);

    // Yardarms
    ctx.strokeStyle = palette.hullTrim;
    ctx.lineWidth = 4.5;
    const yards = [
      [-202, -182, -88, -182],
      [-84, -220, 74, -220],
      [-70, -118, 60, -118],
      [90, -166, 180, -166],
    ];
    for (let i = 0; i < yards.length; i += 1) {
      const y = yards[i];
      ctx.beginPath();
      ctx.moveTo(y[0], y[1]);
      ctx.lineTo(y[2], y[3]);
      ctx.stroke();
    }

    // Carillon bell belfry perched on the quarterdeck crossbeam
    ctx.strokeStyle = palette.hullTrim;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(156, -78);
    ctx.lineTo(156, -124);
    ctx.lineTo(222, -124);
    ctx.lineTo(222, -78);
    ctx.stroke();
    drawCarillonBell(ctx, 173, -121, 5.5, Math.sin(time * 0.85) * 0.09, palette);
    drawCarillonBell(ctx, 189, -121, 8.2, Math.sin(time * 0.85 + 0.4) * 0.075, palette);
    drawCarillonBell(ctx, 205, -121, 5.8, Math.sin(time * 0.85 + 0.8) * 0.09, palette);

    // Main galleon hull silhouette
    const hullGrad = ctx.createLinearGradient(0, -108, 0, 128);
    hullGrad.addColorStop(0, palette.hullLight);
    hullGrad.addColorStop(0.42, palette.hullMid);
    hullGrad.addColorStop(1, palette.hullDark);

    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    // Forecastle bow curve (left)
    ctx.moveTo(-258, -56);
    ctx.quadraticCurveTo(-244, -22, -214, -18);
    // Waist deck
    ctx.lineTo(72, -16);
    // Rising quarterdeck / stern castle (right)
    ctx.lineTo(94, -54);
    ctx.lineTo(154, -58);
    ctx.lineTo(166, -84);
    ctx.lineTo(252, -96);
    // Ornate stern transom descending into keel
    ctx.quadraticCurveTo(272, -40, 246, 26);
    ctx.quadraticCurveTo(212, 92, 132, 118);
    ctx.lineTo(-148, 122);
    ctx.quadraticCurveTo(-222, 86, -242, 14);
    ctx.quadraticCurveTo(-258, -22, -258, -56);
    ctx.closePath();
    ctx.fill();

    // Subtle timber deck strakes / plank grooves
    ctx.strokeStyle = "rgba(8, 10, 12, 0.55)";
    ctx.lineWidth = 2;
    const plankOffsets = [10, 32, 54, 76, 98];
    for (let i = 0; i < plankOffsets.length; i += 1) {
      const py = plankOffsets[i];
      ctx.beginPath();
      ctx.moveTo(-226 + i * 10, py - 8);
      ctx.quadraticCurveTo(10, py + 8, 242 - i * 12, py - 10);
      ctx.stroke();
    }

    // Raised rail trim
    ctx.strokeStyle = palette.hullTrim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-256, -54);
    ctx.quadraticCurveTo(-242, -20, -214, -16);
    ctx.lineTo(72, -14);
    ctx.lineTo(94, -52);
    ctx.lineTo(154, -56);
    ctx.lineTo(166, -82);
    ctx.lineTo(250, -94);
    ctx.stroke();

    // Subtle algae / moss wash along lower bow & stern
    ctx.fillStyle = palette.hullMoss;
    ctx.beginPath();
    ctx.ellipse(-122, 68, 88, 26, 0.1, 0, Math.PI * 2);
    ctx.ellipse(122, 64, 78, 22, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Deck rail balusters
    ctx.fillStyle = palette.hullTrim;
    for (let rx = -196; rx <= 56; rx += 22) {
      ctx.fillRect(rx, -26, 3, 12);
    }

    // Glowing portholes along the hull
    const ports = [
      { x: -168, y: 18, glow: 0.2 },
      { x: -116, y: 21, glow: 0.9 * lanternFlicker },
      { x: -64, y: 22, glow: 0.0 },
      { x: -12, y: 23, glow: 1.0 * lanternFlicker },
      { x: 40, y: 22, glow: 0.72 * lanternFlicker },
      { x: 92, y: 20, glow: 0.0 },
      { x: 144, y: 16, glow: 0.85 * lanternFlicker },
    ];
    for (let i = 0; i < ports.length; i += 1) {
      const p = ports[i];
      drawPorthole(ctx, p.x, p.y, 7.5, p.glow, palette);
    }

    // Ornate stern gallery glowing windows
    ctx.save();
    const galleryGlow = ctx.createRadialGradient(212, -38, 6, 212, -38, 72);
    galleryGlow.addColorStop(0, "rgba(255, 200, 108, " + (0.42 * lanternFlicker).toFixed(3) + ")");
    galleryGlow.addColorStop(1, "rgba(255, 165, 65, 0)");
    ctx.fillStyle = galleryGlow;
    ctx.beginPath();
    ctx.arc(212, -38, 72, 0, Math.PI * 2);
    ctx.fill();

    const windows = [184, 206, 228];
    for (let w = 0; w < windows.length; w += 1) {
      const wx = windows[w];
      ctx.fillStyle = w === 1 ? palette.lanternCore : "rgba(242, 178, 78, " + (0.85 * lanternFlicker).toFixed(3) + ")";
      ctx.fillRect(wx, -52, 14, 24);
      ctx.strokeStyle = palette.hullDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(wx, -52, 14, 24);
    }
    ctx.restore();

    // Hanging stern lantern
    ctx.save();
    ctx.translate(258, -96);
    ctx.rotate(Math.sin(time * 1.1) * 0.08);
    ctx.strokeStyle = palette.brassDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 14);
    ctx.stroke();

    const lGlow = ctx.createRadialGradient(0, 22, 1, 0, 22, 46);
    lGlow.addColorStop(0, "rgba(255, 224, 150, " + (0.65 * lanternFlicker).toFixed(3) + ")");
    lGlow.addColorStop(0.45, "rgba(242, 166, 68, " + (0.24 * lanternFlicker).toFixed(3) + ")");
    lGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lGlow;
    ctx.beginPath();
    ctx.arc(0, 22, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.lanternCore;
    ctx.beginPath();
    ctx.arc(0, 22, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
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

      // Faint bioluminescent rim highlight on front fronds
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

      // Tiny specular highlight dot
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
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  function render(ctx, viewW, viewH, state, config) {
    const palette = config.palette;
    const world = config.world;
    const time = state.elapsed;

    // 1. Viewport-space abyssal background & god-rays
    drawOceanBackdrop(ctx, viewW, viewH, palette, time);
    drawLightRays(ctx, viewW, viewH, state.rays, time);

    // 2. Responsive virtual-world space centered on screen
    const scale = Math.min(viewW / world.width, viewH / world.height);
    const offsetX = (viewW - world.width * scale) * 0.5;
    const offsetY = (viewH - world.height * scale) * 0.5;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    drawReefLayers(ctx, palette);
    drawSeabedBack(ctx, palette);
    drawKelp(ctx, state.kelp, "back", palette, time);
    drawSunkenGalleon(ctx, palette, time);
    drawSeabedFront(ctx, palette);
    drawPlankton(ctx, state.plankton, palette, time);
    drawBubbles(ctx, state.bubbles, time);
    drawKelp(ctx, state.kelp, "front", palette, time);

    ctx.restore();

    // 3. Viewport-space atmospheric vignette
    drawVignette(ctx, viewW, viewH);
  }

  GC.Scene = {
    render: render,
  };
})(window);
