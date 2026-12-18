/* ==========================================================================
   Bluebird Dental — HTML5 Canvas 2D Renderer
   Handles automatic viewport scaling, lobby artwork, teddy bear easter egg,
   wooden Smile Album pinboard, star decor, kawaii chibis, 12-tooth arch,
   stretching braces bands, X-Ray overlay, and illustrated clinic tubing tools.
   ========================================================================== */
window.Bluebird = window.Bluebird || {};

Bluebird.RENDERER = (() => {
  const { CONFIG, GAME } = Bluebird;
  let canvas = null;
  let ctx = null;
  let view = { w: CONFIG.WORLD_W, h: CONFIG.WORLD_H, scale: 1, offsetX: 0, offsetY: 0 };

  const LOBBY_HITBOXES = {
    door:    { x: 42, y: 204, w: 122, h: 248 },
    bell:    { x: 184, y: 316, w: 56, h: 48 },
    tipJar:  { x: 254, y: 312, w: 56, h: 52 },
    teddy:   { x: 350, y: 298, w: 72, h: 72 },
    water:   { x: 446, y: 286, w: 54, h: 162 },
    pinboard:{ x: 358, y: 98, w: 166, h: 132 },
    tank:    { x: 758, y: 106, w: 224, h: 112 },
  };

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';

    // Automatic lush desktop framing so players don't need Ctrl +
    const sx = cssW / CONFIG.WORLD_W;
    const sy = cssH / CONFIG.WORLD_H;
    const scale = Math.min(sx, sy);
    view = {
      dpr,
      cssW,
      cssH,
      scale,
      offsetX: (cssW - CONFIG.WORLD_W * scale) * 0.5,
      offsetY: (cssH - CONFIG.WORLD_H * scale) * 0.5,
    };
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left - view.offsetX) / view.scale;
    const y = (clientY - rect.top - view.offsetY) / view.scale;
    return { x, y };
  }

  function roundedRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // Soft striped pastel background wall
  function drawBackground(theme) {
    const grad = ctx.createLinearGradient(0, 0, 0, CONFIG.WORLD_H);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(-300, -200, CONFIG.WORLD_W + 600, CONFIG.WORLD_H + 400);

    ctx.fillStyle = theme.wallStripe;
    for (let x = -220; x < CONFIG.WORLD_W + 240; x += 68) {
      ctx.fillRect(x, -120, 28, CONFIG.WORLD_H);
    }

    // Floor
    ctx.fillStyle = theme.floor;
    ctx.fillRect(-300, 444, CONFIG.WORLD_W + 600, 320);
    ctx.fillStyle = theme.floorEdge;
    ctx.fillRect(-300, 444, CONFIG.WORLD_W + 600, 8);
  }

  // Clinic star milestone decor every 5 cured patients
  function drawMilestoneDecor(theme) {
    const stars = GAME.getStarLevel();
    if (stars >= 2) {
      // Cute pastel wall clock
      ctx.save();
      ctx.translate(650, 146);
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const ang = performance.now() * 0.0005;
      ctx.strokeStyle = '#224059'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang - 1.5) * 16, Math.sin(ang - 1.5) * 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang * 8) * 22, Math.sin(ang * 8) * 22); ctx.stroke();
      ctx.fillStyle = theme.accent;
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (stars >= 3) {
      // Hanging pothos plant
      ctx.save();
      ctx.strokeStyle = '#C9A885'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(570, 0); ctx.lineTo(570, 86); ctx.stroke();
      ctx.fillStyle = '#EAB594';
      roundedRect(ctx, 548, 86, 44, 30, 12); ctx.fill();
      ctx.fillStyle = '#5BBF8A';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(570 + i * 12, 86 + Math.abs(i) * 4, 12, 8, i * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawTeddyBear(x, y, bounce) {
    ctx.save();
    ctx.translate(x, y - Math.sin(bounce * Math.PI) * 14);
    // Basket rim
    ctx.fillStyle = '#E5C39C';
    ctx.strokeStyle = '#B88D5E';
    ctx.lineWidth = 3;
    roundedRect(ctx, -34, 24, 68, 22, 10); ctx.fill(); ctx.stroke();
    // Ears
    ctx.fillStyle = '#9E6B47';
    ctx.beginPath(); ctx.arc(-18, -14, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(18, -14, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#C99872';
    ctx.beginPath(); ctx.arc(-18, -14, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(18, -14, 5.5, 0, Math.PI * 2); ctx.fill();
    // Body & head
    ctx.fillStyle = '#A8744E';
    ctx.beginPath(); ctx.ellipse(0, 18, 22, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -4, 21, 0, Math.PI * 2); ctx.fill();
    // Muzzle
    ctx.fillStyle = '#DFBA99';
    ctx.beginPath(); ctx.ellipse(0, 2, 9.5, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Eyes & nose
    ctx.fillStyle = '#2B1B12';
    ctx.beginPath(); ctx.arc(-7.5, -6, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7.5, -6, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -0.5, 3.2, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    // Cute pastel bowtie
    ctx.fillStyle = '#FF8FB8';
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(-9, 10); ctx.lineTo(-9, 18); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(9, 10); ctx.lineTo(9, 18); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 14, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawPinboard(theme) {
    const b = LOBBY_HITBOXES.pinboard;
    ctx.save();
    // Wooden frame
    ctx.fillStyle = '#B88456';
    roundedRect(ctx, b.x, b.y, b.w, b.h, 16); ctx.fill();
    // Cork
    ctx.fillStyle = '#E6C9A5';
    roundedRect(ctx, b.x + 10, b.y + 10, b.w - 20, b.h - 20, 10); ctx.fill();

    // Up to 3 pinned Polaroid slots
    const pins = [
      { x: b.x + 22, y: b.y + 22, r: -0.07 },
      { x: b.x + 92, y: b.y + 20, r: 0.06 },
      { x: b.x + 58, y: b.y + 62, r: -0.03 },
    ];
    pins.forEach((pin, idx) => {
      ctx.save();
      ctx.translate(pin.x + 26, pin.y + 24);
      ctx.rotate(pin.r);
      ctx.fillStyle = '#fff';
      ctx.shadowColor = 'rgba(0,0,0,0.12)';
      ctx.shadowBlur = 4;
      roundedRect(ctx, -26, -24, 52, 46, 5); ctx.fill();
      ctx.shadowBlur = 0;
      const entry = GAME.state.album[idx];
      ctx.fillStyle = entry ? theme.accentSoft : '#F3ECE4';
      ctx.fillRect(-20, -18, 40, 26);
      if (entry) {
        // Tiny smile glyph representation
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(0, -5, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = theme.accent; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, -5, 7, 0.15, Math.PI - 0.15); ctx.stroke();
      }
      // Red pushpin
      ctx.fillStyle = '#EE5B75';
      ctx.beginPath(); ctx.arc(0, -21, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    ctx.fillStyle = '#5C3C20';
    ctx.font = '700 11px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SMILE ALBUM (${GAME.state.album.length})`, b.x + b.w * 0.5, b.y + b.h - 15);
    ctx.restore();
  }

  function drawFishTank() {
    const t = LOBBY_HITBOXES.tank;
    ctx.save();
    // Outer glass
    ctx.fillStyle = '#7CC9FA';
    ctx.strokeStyle = '#3B9AE1';
    ctx.lineWidth = 6;
    roundedRect(ctx, t.x, t.y, t.w, t.h, 20); ctx.fill(); ctx.stroke();
    // Water gradient
    const wg = ctx.createLinearGradient(0, t.y, 0, t.y + t.h);
    wg.addColorStop(0, '#96DBFF');
    wg.addColorStop(1, '#58B4F0');
    ctx.fillStyle = wg;
    roundedRect(ctx, t.x + 6, t.y + 6, t.w - 12, t.h - 12, 15); ctx.fill();

    // Gentle fish
    const time = performance.now() * (GAME.state.fishBoostTimer > 0 ? 0.004 : 0.0014);
    const fish = [
      { ox: 46, oy: 36, color: '#FFD166', dir: 1 },
      { ox: 138, oy: 68, color: '#FF92B3', dir: -1 },
      { ox: 170, oy: 34, color: '#BFA7FF', dir: 1 },
    ];
    fish.forEach((f, idx) => {
      const fx = t.x + 30 + ((f.ox + Math.sin(time + idx * 2) * 38 + 160) % (t.w - 60));
      const fy = t.y + f.oy + Math.cos(time * 1.4 + idx) * 7;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-19, -7); ctx.lineTo(-19, 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(5, -2, 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // Bubbles
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    GAME.state.fishBubbles.forEach((b) => {
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  function drawLobby(theme) {
    drawBackground(theme);
    drawMilestoneDecor(theme);

    // Entrance door (left)
    const d = LOBBY_HITBOXES.door;
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 6;
    roundedRect(ctx, d.x, d.y, d.w, d.h, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = theme.accentSoft;
    roundedRect(ctx, d.x + 14, d.y + 18, d.w - 28, d.h - 46, 16); ctx.fill();
    ctx.fillStyle = theme.accent;
    roundedRect(ctx, d.x + 24, d.y + 42, d.w - 48, 28, 10); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 12px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ENTRANCE', d.x + d.w / 2, d.y + 60);
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(d.x + d.w - 24, d.y + 140, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Panoramic cloud window
    ctx.save();
    ctx.fillStyle = '#CFE9FC';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 8;
    roundedRect(ctx, 184, 96, 152, 118, 24); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = theme.border; ctx.lineWidth = 3;
    roundedRect(ctx, 184, 96, 152, 118, 24); ctx.stroke();
    const drift = (performance.now() * 0.008) % 50;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(230 + drift * 0.4, 152, 16, 0, Math.PI * 2);
    ctx.arc(248 + drift * 0.4, 142, 20, 0, Math.PI * 2);
    ctx.arc(270 + drift * 0.4, 152, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawPinboard(theme);
    drawFishTank();

    // Water Dispenser (background easter egg)
    const w = LOBBY_HITBOXES.water;
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 3;
    roundedRect(ctx, w.x + 4, w.y + 48, 46, 110, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9ED7FF';
    roundedRect(ctx, w.x + 8, w.y, 38, 52, 16); ctx.fill();
    ctx.fillStyle = theme.accentSoft;
    ctx.fillRect(w.x + 14, w.y + 68, 26, 26);
    if (GAME.state.waterRipple > 0) {
      ctx.strokeStyle = `rgba(59,154,225,${GAME.state.waterRipple})`;
      ctx.beginPath();
      ctx.arc(w.x + 27, w.y + 82, 8 + (1 - GAME.state.waterRipple) * 16, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Reception desk
    ctx.save();
    ctx.fillStyle = theme.desk;
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 5;
    roundedRect(ctx, 174, 344, 262, 108, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = theme.deskBand;
    roundedRect(ctx, 194, 378, 222, 34, 12); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 12px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BLUEBIRD RECEPTION', 305, 399);

    // Reception Bell
    ctx.save();
    ctx.translate(212, 342);
    ctx.rotate(Math.sin(GAME.state.bellSwing * Math.PI * 4) * 0.14 * GAME.state.bellSwing);
    ctx.fillStyle = '#F5B731';
    ctx.beginPath(); ctx.arc(0, 0, 18, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#224059';
    ctx.fillRect(-20, -2, 40, 5);
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(0, -19, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Tip Jar
    ctx.save();
    ctx.translate(282, 336);
    ctx.fillStyle = '#E8F7FF';
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 3;
    roundedRect(ctx, -16, -18, 32, 30, 8); ctx.fill(); ctx.stroke();
    if (GAME.state.tipJarReady) {
      ctx.fillStyle = '#F5B731';
      ctx.beginPath(); ctx.arc(-5, 2, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6, -1, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Cute brown Teddy Bear basket
    drawTeddyBear(386, 306, GAME.state.teddyBounce);
    ctx.restore();

    // Right-side waiting bench
    ctx.save();
    ctx.fillStyle = theme.couchDark;
    roundedRect(ctx, 566, 354, 424, 92, 26); ctx.fill();
    ctx.fillStyle = theme.couch;
    roundedRect(ctx, 578, 340, 400, 62, 24); ctx.fill();
    ctx.fillStyle = theme.accentSoft;
    roundedRect(ctx, 578, 396, 400, 42, 16); ctx.fill();
    ctx.restore();

    // Seated patients (drawn behind floating labels)
    GAME.state.seats.forEach((p, idx) => {
      if (!p) return;
      const pos = GAME.getSeatPos(idx);
      drawChibiCharacter(p, pos.x, pos.y, 0.72, false);
      drawPatientTag(p, pos.x, pos.y - 78, theme);
    });

    // Walking arrivals
    GAME.state.walkers.forEach((w) => {
      const bobY = Math.abs(Math.sin(w.bob)) * 6;
      drawChibiCharacter(w.patient, w.x, w.y - bobY, 0.74, false);
    });
  }

  function drawPatientTag(p, x, y, theme) {
    ctx.save();
    const visit = CONFIG.VISIT_LABELS[p.visitType] || 'Checkup';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2.5;
    roundedRect(ctx, x - 48, y - 24, 96, 38, 12); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#224059';
    ctx.font = '700 12.5px Fredoka, sans-serif';
    ctx.fillText(p.name, x, y - 8);
    ctx.fillStyle = theme.accentDark;
    ctx.font = '700 10.5px Nunito, sans-serif';
    ctx.fillText(p.visitType === 'braces' ? 'Braces ✨' : visit.replace('Checkup + ', ''), x, y + 7);
    ctx.restore();
  }

  function drawChibiCharacter(p, cx, cy, scale, isChair) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Subtle idle breathing
    const breathe = Math.sin(performance.now() * 0.0028) * 2.5;

    // Shoulders & Outfit
    ctx.fillStyle = p.outfitColor;
    ctx.strokeStyle = '#224059';
    ctx.lineWidth = 4;
    roundedRect(ctx, -46, 30 + breathe * 0.5, 92, 62, 32);
    ctx.fill(); ctx.stroke();

    // Pastel dental bib when seated in chair
    if (isChair) {
      ctx.fillStyle = p.bibColor;
      ctx.strokeStyle = '#89BCE8';
      ctx.lineWidth = 3;
      roundedRect(ctx, -32, 32 + breathe * 0.5, 64, 54, 16);
      ctx.fill(); ctx.stroke();
    }

    // Back hair for bob style
    ctx.fillStyle = p.hairColor;
    if (p.hairStyle === 0) {
      roundedRect(ctx, -56, -42, 112, 82, 38); ctx.fill();
    } else if (p.hairStyle === 1) {
      ctx.beginPath(); ctx.arc(-44, -46, 20, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(44, -46, 20, 0, Math.PI * 2); ctx.fill();
    }

    // Ears
    ctx.fillStyle = p.skinTone;
    ctx.beginPath(); ctx.arc(-48, -2, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(48, -2, 12, 0, Math.PI * 2); ctx.fill();

    // Cute rounded chibi head
    ctx.fillStyle = p.skinTone;
    ctx.strokeStyle = '#224059';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -10, 50, 44, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Bangs / hair cap
    ctx.fillStyle = p.hairColor;
    ctx.beginPath();
    ctx.arc(0, -20, 50, Math.PI, 0);
    ctx.quadraticCurveTo(22, -28, 0, -18);
    ctx.quadraticCurveTo(-22, -28, -50, -20);
    ctx.closePath();
    ctx.fill();

    // Rosy cheek blush
    ctx.fillStyle = 'rgba(255, 148, 178, 0.55)';
    ctx.beginPath(); ctx.ellipse(-28, 4, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(28, 4, 10, 6, 0, 0, Math.PI * 2); ctx.fill();

    // Eyes: sleeping / squinting (> <) / blinking / happy (^ ^) / starry
    const squint = isChair && !p.sleeping && GAME.state.faceSquint;
    ctx.strokeStyle = '#224059';
    ctx.fillStyle = '#224059';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    if (p.sleeping) {
      ctx.beginPath(); ctx.arc(-20, -4, 7, 0.15, Math.PI - 0.15); ctx.stroke();
      ctx.beginPath(); ctx.arc(20, -4, 7, 0.15, Math.PI - 0.15); ctx.stroke();
      // Floating zZz
      const zOff = (performance.now() * 0.025) % 24;
      ctx.fillStyle = '#4A89C4';
      ctx.font = '700 18px Fredoka, sans-serif';
      ctx.fillText('z', 48, -32 - zOff * 0.6);
      ctx.font = '700 13px Fredoka, sans-serif';
      ctx.fillText('Z', 60, -46 - zOff * 0.6);
    } else if (squint) {
      // Painful/ticklish > < squint
      ctx.beginPath(); ctx.moveTo(-27, -10); ctx.lineTo(-14, -4); ctx.lineTo(-27, 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(27, -10); ctx.lineTo(14, -4); ctx.lineTo(27, 2); ctx.stroke();
    } else if (p.blinking || p.happySparkle > 0 || p.finished) {
      ctx.beginPath(); ctx.arc(-20, -2, 8, Math.PI + 0.2, -0.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(20, -2, 8, Math.PI + 0.2, -0.2); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(-20, -5, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(20, -5, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-22, -7.5, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(18, -7.5, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    // Closed smile in lobby (teeth only shown in chair treatment!)
    if (!isChair) {
      ctx.strokeStyle = '#224059';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 7, 10, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Geometry helper for the 12 symmetrical teeth inside the chair mouth
  function getMouthCenter() {
    return { x: CONFIG.WORLD_W * 0.5, y: 318 };
  }

  function getToothLayout() {
    const mc = getMouthCenter();
    const zoom = GAME.state.zoomCurrent;
    const mouthScale = 1 + zoom * 1.15;
    const teeth = [];
    const colOffsets = [-115, -69, -23, 23, 69, 115];
    const rowYOffsets = [-36, 36];
    const w = 40;
    const h = 42;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 6; c++) {
        // Subtle smile curve (canines slightly further back vertically)
        const curve = (Math.abs(c - 2.5) - 0.5) * (r === 0 ? -4.5 : 4.5);
        teeth.push({
          index: r * 6 + c,
          x: mc.x + colOffsets[c] * mouthScale,
          y: mc.y + (rowYOffsets[r] + curve) * mouthScale,
          w: w * mouthScale,
          h: h * mouthScale,
          scale: mouthScale,
          row: r,
          col: c,
        });
      }
    }
    return { teeth, mouthScale, mc };
  }

  function drawBracketShape(cx, cy, size, shapeId, fill) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#6A8BA6';
    ctx.lineWidth = 1.6;
    if (shapeId === 'heart') {
      const s = size * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.9);
      ctx.bezierCurveTo(-s * 1.4, s * 0.1, -s * 1.3, -s * 1.1, 0, -s * 0.25);
      ctx.bezierCurveTo(s * 1.3, -s * 1.1, s * 1.4, s * 0.1, 0, s * 0.9);
      ctx.fill(); ctx.stroke();
    } else if (shapeId === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? size * 0.65 : size * 0.3;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (shapeId === 'flower') {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * size * 0.34, Math.sin(a) * size * 0.34, size * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFF5B8';
      ctx.beginPath(); ctx.arc(0, 0, size * 0.24, 0, Math.PI * 2); ctx.fill();
    } else {
      roundedRect(ctx, -size * 0.48, -size * 0.45, size * 0.96, size * 0.9, 3);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawMouthAndTeeth(p, customCtx, cx, cy, scaleOverride) {
    const c = customCtx || ctx;
    const isSnap = !!customCtx;
    const mc = isSnap ? { x: cx, y: cy } : getMouthCenter();
    const zoom = isSnap ? 0 : GAME.state.zoomCurrent;
    const s = scaleOverride || (1 + zoom * 1.15);

    const prevCtx = ctx;
    ctx = c;

    ctx.save();
    // Mouth cavity
    const mw = 316 * s;
    const mh = 158 * s;
    ctx.fillStyle = !isSnap && GAME.state.xrayOn ? '#0D2235' : '#80344A';
    ctx.strokeStyle = !isSnap && GAME.state.xrayOn ? '#6CE2FF' : '#D9809A';
    ctx.lineWidth = 6 * s;
    roundedRect(ctx, mc.x - mw * 0.5, mc.y - mh * 0.5, mw, mh, 58 * s);
    ctx.fill(); ctx.stroke();

    // Soft gums strips
    const gumColor = !isSnap && GAME.state.xrayOn ? '#173A57' : '#F39CB2';
    ctx.fillStyle = gumColor;
    roundedRect(ctx, mc.x - mw * 0.46, mc.y - mh * 0.46, mw * 0.92, 34 * s, 18 * s); ctx.fill();
    roundedRect(ctx, mc.x - mw * 0.46, mc.y + mh * 0.46 - 34 * s, mw * 0.92, 34 * s, 18 * s); ctx.fill();

    // Tongue
    if (!(!isSnap && GAME.state.xrayOn)) {
      ctx.fillStyle = '#EB7592';
      ctx.beginPath();
      ctx.ellipse(mc.x, mc.y + 4 * s, 88 * s, 26 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const colOffsets = [-115, -69, -23, 23, 69, 115];
    const rowYOffsets = [-36, 36];

    // Draw 12 symmetrical marshmallow teeth
    const toothPositions = [];
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < 6; col++) {
        const idx = r * 6 + col;
        const t = p.teeth[idx];
        const curve = (Math.abs(col - 2.5) - 0.5) * (r === 0 ? -4.5 : 4.5);
        const tx = mc.x + colOffsets[col] * s;
        const ty = mc.y + (rowYOffsets[r] + curve) * s;
        const tw = 40 * s;
        const th = 42 * s;
        toothPositions.push({ x: tx, y: ty, t });

        // Inflamed swollen red gum spot for extractions
        if (t.extractTarget && !t.numbed && !(!isSnap && GAME.state.xrayOn)) {
          ctx.fillStyle = 'rgba(255, 68, 88, 0.72)';
          const gy = r === 0 ? ty - 28 * s : ty + 28 * s;
          ctx.beginPath(); ctx.ellipse(tx, gy, 24 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
        }

        // X-Ray glowing root silhouette
        if (!isSnap && GAME.state.xrayOn) {
          ctx.fillStyle = t.infectedRoot && !t.rcSealed ? '#FF4D94' : 'rgba(130, 230, 255, 0.35)';
          const ry = r === 0 ? ty - 34 * s : ty + 2 * s;
          roundedRect(ctx, tx - 8 * s, ry, 16 * s, 32 * s, 7 * s); ctx.fill();
        }

        // Extracted empty socket / implant titanium post
        if (t.extracted && !t.crownPlaced) {
          ctx.fillStyle = '#6A293A';
          ctx.beginPath(); ctx.ellipse(tx, ty, 12 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
          if (t.postPlaced) {
            ctx.fillStyle = '#9FB0BF';
            ctx.strokeStyle = '#536778';
            ctx.lineWidth = 2 * s;
            roundedRect(ctx, tx - 6 * s, ty - 14 * s, 12 * s, 28 * s, 4 * s); ctx.fill(); ctx.stroke();
          }
          continue;
        }

        // Tooth base color (clean ivory → sparkling white on whiten)
        const whiteBlend = t.whiten;
        const baseColor = !isSnap && GAME.state.xrayOn
          ? 'rgba(180, 242, 255, 0.85)'
          : t.dirty ? '#F2EBCD'
          : t.plaque ? '#FBF5DE'
          : whiteBlend >= 1 ? '#FFFFFF'
          : '#FCFAF5';

        const wigX = t.wiggle > 0 ? Math.sin(performance.now() * 0.04) * 3.5 * s * t.wiggle : 0;
        ctx.save();
        ctx.translate(tx + wigX, ty);
        ctx.fillStyle = baseColor;
        ctx.strokeStyle = !isSnap && GAME.state.xrayOn ? '#6CE2FF' : '#D9D3C7';
        ctx.lineWidth = 2.2 * s;
        roundedRect(ctx, -tw * 0.5, -th * 0.5, tw, th, 12 * s);
        ctx.fill(); ctx.stroke();

        // Gloss highlight
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        roundedRect(ctx, -tw * 0.34, -th * 0.35, 9 * s, 18 * s, 4 * s); ctx.fill();

        // Dirty crumbs
        if (t.dirty && !(!isSnap && GAME.state.xrayOn)) {
          ctx.fillStyle = '#C99A63';
          ctx.beginPath(); ctx.arc(-7 * s, 4 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(8 * s, -5 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
        }
        // Plaque spots
        if (t.plaque && !t.dirty && !(!isSnap && GAME.state.xrayOn)) {
          ctx.fillStyle = 'rgba(232, 200, 96, 0.72)';
          ctx.beginPath(); ctx.ellipse(0, 6 * s, 12 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
        }
        // Cavity / Filling
        if (t.hasCavity && !t.cured) {
          ctx.fillStyle = '#4A3932';
          ctx.beginPath(); ctx.arc(0, 0, 10 * s * (1 - t.cavityProgress * 0.35), 0, Math.PI * 2); ctx.fill();
          if (t.cavityProgress > 0) {
            ctx.strokeStyle = '#3B9AE1';
            ctx.lineWidth = 3 * s;
            ctx.beginPath();
            ctx.arc(0, 0, 13 * s, -Math.PI / 2, -Math.PI / 2 + t.cavityProgress * Math.PI * 2);
            ctx.stroke();
          }
        } else if (t.hasCavity && t.cured) {
          ctx.fillStyle = '#EFF8FF';
          ctx.beginPath(); ctx.arc(0, 0, 7.5 * s, 0, Math.PI * 2); ctx.fill();
        }

        // Root canal visuals
        if (t.infectedRoot && !t.rcSealed) {
          if (t.rcDrill > 0) {
            ctx.fillStyle = t.rcPulp < 1 ? '#FF6CA3' : '#F3EAF0';
            ctx.beginPath(); ctx.arc(0, 0, (6 + 4 * t.rcDrill) * s, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(255, 86, 146, 0.45)';
            ctx.beginPath(); ctx.arc(0, 0, 9 * s, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Braces glue sheen
        if (t.glue && !t.bracket) {
          ctx.fillStyle = 'rgba(130, 210, 255, 0.38)';
          roundedRect(ctx, -tw * 0.4, -th * 0.4, tw * 0.8, th * 0.8, 10 * s); ctx.fill();
        }

        // Metallic bracket shape
        if (t.bracket) {
          drawBracketShape(0, 0, 14 * s, GAME.state.activeBracket, '#DCE7F2');
        }

        // Sparkling gleam when fully whitened or crown placed
        if (t.whiten >= 1 || t.crownPlaced) {
          ctx.fillStyle = '#FFD166';
          ctx.beginPath();
          ctx.arc(12 * s, -12 * s, 2.5 * s, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
    }

    // Wire + Tooth-to-Tooth Elastic Braces Bands
    if (p.visitType === 'braces') {
      const drawRowWireAndBands = (startIdx, bandsArr) => {
        const first = toothPositions[startIdx];
        const last = toothPositions[startIdx + 5];
        if (p.teeth.slice(startIdx, startIdx + 6).every((tt) => tt.bracket)) {
          ctx.strokeStyle = '#9FB0C4';
          ctx.lineWidth = 2.6 * s;
          ctx.beginPath();
          ctx.moveTo(first.x, first.y);
          for (let k = 1; k < 6; k++) ctx.lineTo(toothPositions[startIdx + k].x, toothPositions[startIdx + k].y);
          ctx.stroke();
        }
        // Connected elastic chain segments
        ctx.strokeStyle = p.bandColor;
        ctx.lineWidth = 5 * s;
        ctx.lineCap = 'round';
        bandsArr.forEach((done, k) => {
          if (!done) return;
          const a = toothPositions[startIdx + k];
          const b = toothPositions[startIdx + k + 1];
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          // Tiny elastic rings around both brackets
          ctx.fillStyle = p.bandColor;
          ctx.beginPath(); ctx.arc(a.x, a.y, 4.5 * s, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(b.x, b.y, 4.5 * s, 0, Math.PI * 2); ctx.fill();
        });
      };
      drawRowWireAndBands(0, p.upperBands);
      drawRowWireAndBands(6, p.lowerBands);

      // Active stretching band from anchor tooth to cursor tip
      if (!isSnap && GAME.state.activeTool === 'bands' && GAME.state.bandAnchorIndex !== null) {
        const anchor = toothPositions[GAME.state.bandAnchorIndex];
        if (anchor) {
          ctx.strokeStyle = p.bandColor;
          ctx.lineWidth = 4.5 * s;
          ctx.setLineDash([7, 4]);
          ctx.beginPath();
          ctx.moveTo(anchor.x, anchor.y);
          ctx.lineTo(GAME.state.pointer.x, GAME.state.pointer.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    ctx.restore();
    ctx = prevCtx;
  }

  function drawChairScene(theme) {
    const p = GAME.state.activePatient;
    drawBackground(theme);

    // Overhead exam lamp arm
    ctx.save();
    ctx.strokeStyle = '#9BB8CF';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(CONFIG.WORLD_W * 0.5, -20); ctx.lineTo(CONFIG.WORLD_W * 0.5, 90); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 5;
    roundedRect(ctx, CONFIG.WORLD_W * 0.5 - 58, 72, 116, 26, 14); ctx.fill(); ctx.stroke();
    // Soft exam light cone
    const cone = ctx.createRadialGradient(CONFIG.WORLD_W * 0.5, 290, 20, CONFIG.WORLD_W * 0.5, 290, 240);
    cone.addColorStop(0, 'rgba(255,255,245,0.34)');
    cone.addColorStop(1, 'rgba(255,255,245,0)');
    ctx.fillStyle = cone;
    ctx.fillRect(CONFIG.WORLD_W * 0.5 - 260, 98, 520, 420);
    ctx.restore();

    // Pastel sky-blue dental chair backrest
    ctx.save();
    ctx.fillStyle = theme.couchDark;
    roundedRect(ctx, 290, 124, 480, 396, 86); ctx.fill();
    ctx.fillStyle = theme.couch;
    roundedRect(ctx, 314, 142, 432, 360, 74); ctx.fill();
    ctx.restore();

    if (!p) return;

    // Draw chibi patient behind zoomed mouth when not zoomed all the way in
    if (GAME.state.zoomCurrent < 0.85) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.15, 1 - GAME.state.zoomCurrent * 0.9);
      drawChibiCharacter(p, CONFIG.WORLD_W * 0.5, 250, 2.35, true);
      ctx.restore();
    }

    drawMouthAndTeeth(p);
  }

  // Illustrated tool handles with curved clinic tubing attached to lower right
  function drawActiveTool() {
    if (GAME.state.scene !== 'chair' || !GAME.state.activeTool) return;
    const pt = GAME.state.pointer;
    // Slight upward offset on touch screens so thumb doesn't cover tool tip
    const tx = pt.x;
    const ty = pt.isTouch ? pt.y - 34 : pt.y;
    const tool = GAME.state.activeTool;

    ctx.save();
    // Flexible curved medical tubing from tray bottom edge
    if (['suction', 'scaler', 'drill', 'rc_drill', 'rc_pulp'].includes(tool)) {
      ctx.strokeStyle = '#CBE4F7';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx + 56, ty + 78);
      ctx.bezierCurveTo(tx + 120, ty + 160, CONFIG.WORLD_W * 0.72, CONFIG.WORLD_H - 10, CONFIG.WORLD_W * 0.85, CONFIG.WORLD_H + 30);
      ctx.stroke();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.translate(tx, ty);
    ctx.rotate(-0.68);

    if (tool === 'suction') {
      // Translucent sky-blue perforated suction tube
      ctx.fillStyle = '#B8E0FC';
      ctx.strokeStyle = '#3B9AE1';
      ctx.lineWidth = 2.5;
      roundedRect(ctx, -6, 0, 12, 86, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-3, 4, 6, 8);
    } else if (tool === 'whiten') {
      // Quick Row Whitening Brush Wand
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#3B9AE1';
      ctx.lineWidth = 2.5;
      roundedRect(ctx, -7, 12, 14, 72, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9FE2FF';
      roundedRect(ctx, -18, -8, 36, 22, 8); ctx.fill(); ctx.stroke();
    } else if (tool === 'drill' || tool === 'rc_drill') {
      // Handpiece + gentle-tap heat ring
      ctx.fillStyle = '#F2F6FA';
      ctx.strokeStyle = '#6E8CA6';
      ctx.lineWidth = 2.5;
      roundedRect(ctx, -9, 10, 18, 76, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3B9AE1';
      roundedRect(ctx, -14, -4, 22, 16, 6); ctx.fill();
      if (GAME.state.drillHeat > 0.05) {
        ctx.strokeStyle = GAME.state.drillHeat > 0.72 ? '#FF6B7D' : '#FFD166';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 18, -Math.PI / 2, -Math.PI / 2 + GAME.state.drillHeat * Math.PI * 2);
        ctx.stroke();
      }
    } else if (tool === 'anesthesia') {
      // Numbing syringe
      ctx.fillStyle = '#EBF8FF';
      ctx.strokeStyle = '#4A89C4';
      ctx.lineWidth = 2.5;
      roundedRect(ctx, -8, 18, 16, 56, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7CE5C5';
      ctx.fillRect(-5, 34, 10, 30);
      ctx.strokeStyle = '#7A8E9E';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, -10); ctx.stroke();
    } else if (tool === 'bands') {
      // Tweezers tipped with chosen single band color
      ctx.strokeStyle = '#7B93A8';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-10, 68); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(10, 68); ctx.stroke();
      ctx.fillStyle = GAME.state.activePatient?.bandColor || '#49A6EE';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    } else {
      // Clean stainless instrument handle (scaler, glue, brackets, forceps, implant, pulp, seal)
      ctx.fillStyle = '#DCE8F2';
      ctx.strokeStyle = '#6A8BA6';
      ctx.lineWidth = 2.5;
      roundedRect(ctx, -6, 12, 12, 72, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 4, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }

  function drawParticles() {
    GAME.state.particles.forEach((pt) => {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function render() {
    if (!ctx) return;
    const theme = GAME.getTheme();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.cssW, view.cssH);

    ctx.save();
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);

    if (GAME.state.scene === 'lobby') drawLobby(theme);
    else drawChairScene(theme);

    drawParticles();
    drawActiveTool();
    ctx.restore();
  }

  function captureSmileSnapshot(p) {
    const snap = document.createElement('canvas');
    snap.width = 220;
    snap.height = 160;
    const sctx = snap.getContext('2d');
    const theme = GAME.getTheme();
    sctx.fillStyle = theme.bgTop;
    sctx.fillRect(0, 0, 220, 160);
    sctx.fillStyle = theme.accentSoft;
    sctx.beginPath(); sctx.arc(110, 80, 72, 0, Math.PI * 2); sctx.fill();
    drawMouthAndTeeth(p, sctx, 110, 82, 0.56);
    try {
      return snap.toDataURL('image/jpeg', 0.72);
    } catch (_) {
      return '';
    }
  }

  function hitLobbyProp(wx, wy) {
    for (const [name, b] of Object.entries(LOBBY_HITBOXES)) {
      if (wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h) return name;
    }
    return null;
  }

  return {
    init,
    resize,
    screenToWorld,
    getMouthCenter,
    getToothLayout,
    hitLobbyProp,
    captureSmileSnapshot,
    render,
  };
})();
