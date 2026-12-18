/* ==========================================================================
   Bluebird Dental — Bootstrap, Input Events & Animation Loop
   ========================================================================== */
(() => {
  const { AUDIO, STORAGE, GAME, RENDERER, UI } = window.Bluebird;
  const canvas = document.getElementById('game-canvas');

  // 1. Load saved progress & boot systems
  const saved = STORAGE.load();
  GAME.applySavedData(saved);
  GAME.initLobby();
  RENDERER.init(canvas);
  UI.applyThemeVars();
  UI.bindControls();
  UI.syncAudioUI();
  UI.updateHUD();
  UI.updateWelcomeStatus();

  window.addEventListener('resize', () => RENDERER.resize());

  // 2. Hit-testing helpers
  function findToothAt(wx, wy) {
    const { teeth } = RENDERER.getToothLayout();
    for (const t of teeth) {
      if (Math.abs(wx - t.x) <= t.w * 0.56 && Math.abs(wy - t.y) <= t.h * 0.62) {
        return GAME.state.activePatient.teeth[t.index];
      }
    }
    return null;
  }

  function updateFaceSquint(wx, wy) {
    if (GAME.state.scene !== 'chair' || !GAME.state.activePatient) {
      GAME.state.faceSquint = false;
      return;
    }
    const { mc, mouthScale } = RENDERER.getToothLayout();
    const dx = Math.abs(wx - mc.x);
    const dy = Math.abs(wy - mc.y);
    const insideMouth = dx < 162 * mouthScale && dy < 82 * mouthScale;
    const onFace = dx < 200 * (1 + GAME.state.zoomCurrent * 0.25) && dy < 200 && wy < mc.y + 90;
    GAME.state.faceSquint = onFace && !insideMouth;
  }

  // Row whitening horizontal sweep tracker
  let lastWhitenX = null;
  let whitenAccum = 0;

  function handlePointerDown(e) {
    AUDIO.unlock();
    const pos = RENDERER.screenToWorld(e.clientX, e.clientY);
    GAME.state.pointer.x = pos.x;
    GAME.state.pointer.y = pos.y;
    GAME.state.pointer.down = true;
    GAME.state.pointer.isTouch = e.pointerType === 'touch';
    lastWhitenX = pos.x;
    whitenAccum = 0;

    if (GAME.state.scene === 'lobby') {
      // Check seated patients first
      for (let i = 0; i < GAME.state.seats.length; i++) {
        const p = GAME.state.seats[i];
        if (!p) continue;
        const sp = GAME.getSeatPos(i);
        if (Math.abs(pos.x - sp.x) < 42 && pos.y > sp.y - 86 && pos.y < sp.y + 52) {
          AUDIO.sfx('pop');
          GAME.openPatient(i);
          return;
        }
      }
      // Background props & easter eggs
      const prop = RENDERER.hitLobbyProp(pos.x, pos.y);
      if (prop === 'bell' || prop === 'door') GAME.ringBell();
      else if (prop === 'tipJar') GAME.collectTipJar();
      else if (prop === 'tank') GAME.triggerFishTank(pos.x, pos.y);
      else if (prop === 'teddy') GAME.triggerTeddyBear();
      else if (prop === 'water') GAME.triggerWaterDispenser();
      else if (prop === 'pinboard') UI.openAlbum();
      return;
    }

    // Chair view click handling
    const tipY = GAME.state.pointer.isTouch ? pos.y - 34 : pos.y;
    const tooth = findToothAt(pos.x, tipY);
    if (tooth) {
      GAME.applyToolAtTooth(tooth, { x: pos.x, y: tipY }, true, 0.016);
    } else if (GAME.state.activePatient?.visitType === 'extraction' && GAME.state.activeTool === 'anesthesia') {
      // Allow clicking slightly above/below the inflamed tooth on the gum bump
      const target = GAME.state.activePatient.teeth.find((tt) => tt.extractTarget && !tt.numbed);
      if (target) {
        const lay = RENDERER.getToothLayout().teeth[target.index];
        const gy = target.row === 0 ? lay.y - 28 * lay.scale : lay.y + 28 * lay.scale;
        if (Math.hypot(pos.x - lay.x, tipY - gy) < 34 * lay.scale) {
          GAME.applyToolAtTooth(target, { x: lay.x, y: gy }, true, 0.016);
        }
      }
    }
  }

  function handlePointerMove(e) {
    const pos = RENDERER.screenToWorld(e.clientX, e.clientY);
    GAME.state.pointer.x = pos.x;
    GAME.state.pointer.y = pos.y;
    GAME.state.pointer.isTouch = e.pointerType === 'touch';
    canvas.classList.toggle('tool-active', GAME.state.scene === 'chair' && !!GAME.state.activeTool);
    updateFaceSquint(pos.x, pos.y);

    if (GAME.state.scene === 'chair' && GAME.state.pointer.down && GAME.state.activeTool === 'whiten') {
      if (lastWhitenX !== null) whitenAccum += Math.abs(pos.x - lastWhitenX);
      lastWhitenX = pos.x;
      if (whitenAccum > 95) {
        whitenAccum = 0;
        const { mc } = RENDERER.getToothLayout();
        const tipY = GAME.state.pointer.isTouch ? pos.y - 34 : pos.y;
        const row = tipY < mc.y ? 0 : 1;
        GAME.applyRowWhitenSwipe(row);
      }
    }
  }

  function handlePointerUp() {
    GAME.state.pointer.down = false;
    lastWhitenX = null;
    whitenAccum = 0;
  }

  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', handlePointerUp);
  window.addEventListener('pointercancel', handlePointerUp);

  // Scroll wheel zoom inside chair view
  canvas.addEventListener('wheel', (e) => {
    if (GAME.state.scene !== 'chair') return;
    e.preventDefault();
    GAME.state.zoomTarget = e.deltaY < 0 ? 1 : 0;
    document.getElementById('btn-zoom').textContent = GAME.state.zoomTarget > 0.5 ? 'Zoom Out (Z)' : 'Zoom In (Z)';
  }, { passive: false });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (GAME.state.scene !== 'chair' || !GAME.state.activePatient) return;
    const key = e.key.toLowerCase();
    if (key === 'z') {
      document.getElementById('btn-zoom').click();
    } else if (key === 'x' && GAME.state.activePatient.visitType === 'root_canal') {
      document.getElementById('btn-xray').click();
    } else if (['1', '2', '3', '4'].includes(key)) {
      const tools = GAME.getToolsForPatient(GAME.state.activePatient);
      const t = tools.find((tool) => tool.key === key);
      if (t) GAME.selectTool(t.id);
    }
  });

  // 3. Main loop (continuous drag tool action + rendering)
  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (GAME.state.scene === 'chair' && GAME.state.pointer.down && GAME.state.activeTool !== 'bands' && GAME.state.activeTool !== 'whiten') {
      const tipY = GAME.state.pointer.isTouch ? GAME.state.pointer.y - 34 : GAME.state.pointer.y;
      const tooth = findToothAt(GAME.state.pointer.x, tipY);
      if (tooth) GAME.applyToolAtTooth(tooth, { x: GAME.state.pointer.x, y: tipY }, false, dt);
    }

    GAME.update(dt);
    RENDERER.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
