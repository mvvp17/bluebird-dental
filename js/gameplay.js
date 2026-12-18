/* ==========================================================================
   Bluebird Dental — Game State, Patient Generator & Procedure Rules
   All 5 visit types share a symmetrical 12-tooth arch (0..5 upper, 6..11 lower).
   ========================================================================== */
window.Bluebird = window.Bluebird || {};

Bluebird.GAME = (() => {
  const { CONFIG, AUDIO, STORAGE } = Bluebird;

  const state = {
    scene: 'lobby', // 'lobby' | 'chair'
    started: false,
    // Persisted fields
    coins: 100,
    hearts: 0,
    curedCount: 0,
    ownedThemes: ['bluebird'],
    activeTheme: 'bluebird',
    ownedBrackets: ['square'],
    activeBracket: 'square',
    album: [],

    // Lobby entities
    seats: [null, null, null, null], // 4 bench seats (2 & 3 occupied at start)
    walkers: [],
    tipJarReady: true,
    tipJarCooldown: 0,
    fishBubbles: [],
    fishBoostTimer: 0,
    teddyBounce: 0,
    waterRipple: 0,

    // Active chair state
    activePatient: null,
    activeTool: null,
    zoomTarget: 0,   // 0 = chair view, 1 = close-up teeth view
    zoomCurrent: 0,
    xrayOn: false,
    drawerMinimized: false,
    faceSquint: false,

    // Interaction state
    pointer: { x: 530, y: 310, down: false, isTouch: false },
    bandAnchorIndex: null,
    drillHeat: 0,
    gentleHits: 0,
    particles: [],
    bellSwing: 0,
  };

  function getTheme() {
    return CONFIG.THEMES.find((t) => t.id === state.activeTheme) || CONFIG.THEMES[0];
  }

  function getStarLevel() {
    return 1 + Math.floor(state.curedCount / CONFIG.PATIENTS_PER_STAR);
  }

  function applySavedData(saved) {
    state.coins = saved.coins;
    state.hearts = saved.hearts;
    state.curedCount = saved.curedCount;
    state.ownedThemes = [...saved.ownedThemes];
    state.activeTheme = saved.activeTheme;
    state.ownedBrackets = [...saved.ownedBrackets];
    state.activeBracket = saved.activeBracket;
    state.album = [...saved.album];
    AUDIO.setTrack(saved.audio.track || 'sunny');
    AUDIO.setMusicVolume(saved.audio.musicVol ?? 0.5);
    AUDIO.setSfxVolume(saved.audio.sfxVol ?? 0.65);
  }

  function saveNow() {
    const ok = STORAGE.save(state);
    if (Bluebird.UI && Bluebird.UI.flashSaved) Bluebird.UI.flashSaved(ok);
  }

  function pickUniqueName() {
    const used = new Set();
    state.seats.forEach((p) => { if (p) used.add(p.name); });
    state.walkers.forEach((w) => { if (w.patient) used.add(w.patient.name); });
    if (state.activePatient) used.add(state.activePatient.name);
    const pool = CONFIG.PATIENT_NAMES.filter((n) => !used.has(n));
    const list = pool.length ? pool : CONFIG.PATIENT_NAMES;
    return list[Math.floor(Math.random() * list.length)];
  }

  function rand(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function pickVisitType(forced) {
    if (forced) return forced;
    const r = Math.random();
    if (r < 0.28) return 'checkup';
    if (r < 0.60) return 'checkup_cavity';
    if (r < 0.80) return 'braces';
    if (r < 0.90) return 'root_canal';
    return 'extraction';
  }

  function createToothArray(visitType) {
    const teeth = [];
    for (let i = 0; i < CONFIG.TEETH_COUNT; i++) {
      teeth.push({
        index: i,
        row: i < 6 ? 0 : 1,
        col: i % 6,
        // Checkup states
        dirty: visitType === 'checkup' || visitType === 'checkup_cavity',
        plaque: visitType === 'checkup' || visitType === 'checkup_cavity',
        whiten: 0, // 0..1
        // Cavity states
        hasCavity: false,
        cavityProgress: 0, // 0..1 drilled + filled
        cured: false,
        // Braces states
        glue: false,
        bracket: false,
        // Root canal states
        infectedRoot: false,
        rcDrill: 0,  // 0..1
        rcPulp: 0,   // 0..1 removed
        rcSealed: false,
        // Extraction + Implant states
        extractTarget: false,
        numbed: false,
        wiggle: 0,   // 0..1
        extracted: false,
        postPlaced: false,
        crownPlaced: false,
      });
    }

    if (visitType === 'checkup_cavity') {
      const count = 2 + (Math.random() < 0.5 ? 1 : 0); // 2-3 cavities
      const indices = [];
      while (indices.length < count) {
        const pick = Math.floor(Math.random() * 12);
        if (!indices.includes(pick)) indices.push(pick);
      }
      indices.forEach((idx) => { teeth[idx].hasCavity = true; });
    } else if (visitType === 'root_canal') {
      const molarChoices = [0, 5, 6, 11];
      teeth[rand(molarChoices)].infectedRoot = true;
    } else if (visitType === 'extraction') {
      const choices = [0, 1, 4, 5, 6, 11];
      teeth[rand(choices)].extractTarget = true;
    }

    return teeth;
  }

  function createPatient(forcedVisit) {
    const visitType = pickVisitType(forcedVisit);
    const favSwatch = visitType === 'braces' ? rand(CONFIG.FAV_BAND_SWATCHES) : null;
    return {
      id: Date.now() + '_' + Math.random().toString(16).slice(2, 6),
      name: pickUniqueName(),
      visitType,
      hairColor: rand(CONFIG.HAIR_COLORS),
      skinTone: rand(CONFIG.SKIN_TONES),
      outfitColor: rand(CONFIG.OUTFIT_COLORS),
      hairStyle: Math.floor(Math.random() * 3), // 0 bob, 1 buns, 2 fluffy tuft
      bibColor: '#CBE6FB',
      favSwatch,
      bandColor: favSwatch ? favSwatch.hex : '#49A6EE',
      bandColorChosen: false,
      teeth: createToothArray(visitType),
      // Elastic band pairs connecting adjacent teeth in each arch
      upperBands: [false, false, false, false, false], // (0-1,1-2,2-3,3-4,4-5)
      lowerBands: [false, false, false, false, false], // (6-7,7-8,8-9,9-10,10-11)
      whitenTopStrokes: 0,
      whitenBotStrokes: 0,
      lastWhitenSide: null,
      sleeping: false,
      blinkTimer: 1.5 + Math.random() * 3,
      blinking: false,
      happySparkle: 0,
      gentleHits: 0,
      finished: false,
    };
  }

  function initLobby() {
    state.seats = [null, null, null, null];
    state.walkers = [];
    // Two starter patients seated on the two RIGHTMOST seats (index 2 and 3)
    state.seats[2] = createPatient('checkup_cavity');
    state.seats[3] = createPatient('braces');
  }

  function getSeatPos(idx) {
    // Bench sits on the right side of the lobby
    return { x: 642 + idx * 96, y: 382 };
  }

  function ringBell() {
    AUDIO.sfx('bell');
    state.bellSwing = 1;
    // Find rightmost empty seat so guests fill cleanly right-to-left
    let targetSeat = -1;
    for (let i = CONFIG.SEAT_COUNT - 1; i >= 0; i--) {
      const reserved = state.walkers.some((w) => w.seatIdx === i);
      if (!state.seats[i] && !reserved) {
        targetSeat = i;
        break;
      }
    }
    if (targetSeat === -1) {
      Bluebird.UI.showToast('Waiting bench is full — tap a patient to start!');
      return;
    }
    const patient = createPatient();
    state.walkers.push({
      patient,
      seatIdx: targetSeat,
      x: 108,
      y: 422,
      targetX: getSeatPos(targetSeat).x,
      bob: 0,
    });
    Bluebird.UI.showToast(`${patient.name} walked in for ${CONFIG.VISIT_LABELS[patient.visitType]}!`);
  }

  function collectTipJar() {
    if (!state.tipJarReady) {
      Bluebird.UI.showToast('Tip jar is refilling — finish a smile first!');
      return;
    }
    const tip = CONFIG.REWARDS.tipJarMin + Math.floor(Math.random() * (CONFIG.REWARDS.tipJarMax - CONFIG.REWARDS.tipJarMin + 1));
    state.coins += tip;
    state.tipJarReady = false;
    state.tipJarCooldown = 18;
    AUDIO.sfx('coin');
    spawnBurst(282, 344, '#F5B731', 10);
    Bluebird.UI.showToast(`+$${tip} from the Tip Jar!`);
    Bluebird.UI.updateHUD();
    saveNow();
  }

  function triggerFishTank(x, y) {
    AUDIO.sfx('bubble');
    state.fishBoostTimer = 2.0;
    for (let i = 0; i < 6; i++) {
      state.fishBubbles.push({
        x: x + (Math.random() - 0.5) * 40,
        y: y + Math.random() * 14,
        r: 3 + Math.random() * 4,
        vy: 30 + Math.random() * 30,
        life: 1.8,
      });
    }
  }

  function triggerTeddyBear() {
    AUDIO.sfx('squeak');
    state.teddyBounce = 1;
    state.seats.forEach((p) => { if (p) p.happySparkle = 1.4; });
    spawnBurst(386, 336, '#FF9EC4', 7);
    Bluebird.UI.showToast('Warm teddy hug!');
  }

  function triggerWaterDispenser() {
    AUDIO.sfx('water');
    state.waterRipple = 1;
    spawnBurst(472, 348, '#7CC4FA', 6);
    Bluebird.UI.showToast('Fresh cold water poured!');
  }

  function getToolsForPatient(p) {
    if (!p) return [];
    if (p.visitType === 'checkup') {
      return [
        { id: 'suction', key: '1', label: 'Suction', icon: '💧' },
        { id: 'scaler',  key: '2', label: 'Scaler',  icon: '✨' },
        { id: 'whiten',  key: '3', label: 'Whitener', icon: '🖌️' },
      ];
    }
    if (p.visitType === 'checkup_cavity') {
      return [
        { id: 'suction', key: '1', label: 'Suction', icon: '💧' },
        { id: 'scaler',  key: '2', label: 'Scaler',  icon: '✨' },
        { id: 'drill',   key: '3', label: 'Drill & Fill', icon: '🦷' },
        { id: 'whiten',  key: '4', label: 'Whitener', icon: '🖌️' },
      ];
    }
    if (p.visitType === 'braces') {
      return [
        { id: 'glue',     key: '1', label: 'Glue',     icon: '🧴' },
        { id: 'brackets', key: '2', label: 'Brackets', icon: '💎' },
        { id: 'bands',    key: '3', label: 'Bands',    icon: '🎨' },
      ];
    }
    if (p.visitType === 'root_canal') {
      return [
        { id: 'rc_drill', key: '1', label: 'Drill',  icon: '🛠️' },
        { id: 'rc_pulp',  key: '2', label: 'Pulp',   icon: '🩷' },
        { id: 'rc_seal',  key: '3', label: 'Seal',   icon: '🤍' },
      ];
    }
    return [
      { id: 'anesthesia', key: '1', label: 'Numb',    icon: '💉' },
      { id: 'forceps',    key: '2', label: 'Forceps', icon: '🔧' },
      { id: 'implant',    key: '3', label: 'Implant', icon: '👑' },
    ];
  }

  function getTasks(p) {
    if (!p) return [];
    const total = CONFIG.TEETH_COUNT;
    if (p.visitType === 'checkup' || p.visitType === 'checkup_cavity') {
      const rinsed = p.teeth.filter((t) => !t.dirty).length;
      const scaled = p.teeth.filter((t) => !t.plaque).length;
      const whitened = p.teeth.filter((t) => t.whiten >= 1).length;
      const list = [
        { id: 'suction', label: 'Rinse & Suction', cur: rinsed, max: total },
        { id: 'scaler',  label: 'Polish Plaque',   cur: scaled, max: total },
      ];
      if (p.visitType === 'checkup_cavity') {
        const cavs = p.teeth.filter((t) => t.hasCavity);
        const filled = cavs.filter((t) => t.cured).length;
        list.push({ id: 'drill', label: 'Drill & Fill Cavities', cur: filled, max: cavs.length });
      }
      list.push({ id: 'whiten', label: 'Whiten Rows', cur: whitened, max: total });
      return list;
    }
    if (p.visitType === 'braces') {
      const glued = p.teeth.filter((t) => t.glue).length;
      const brk = p.teeth.filter((t) => t.bracket).length;
      const bands = p.upperBands.filter(Boolean).length + p.lowerBands.filter(Boolean).length;
      return [
        { id: 'glue',     label: 'Apply Bonding Glue', cur: glued, max: total },
        { id: 'brackets', label: 'Place Brackets',     cur: brk,   max: total },
        { id: 'bands',    label: 'Chain Bands',        cur: bands, max: 10 },
      ];
    }
    if (p.visitType === 'root_canal') {
      const target = p.teeth.find((t) => t.infectedRoot) || p.teeth[0];
      return [
        { id: 'rc_drill', label: 'Drill Opening', cur: target.rcDrill >= 1 ? 1 : 0, max: 1 },
        { id: 'rc_pulp',  label: 'Remove Pink Pulp', cur: target.rcPulp >= 1 ? 1 : 0, max: 1 },
        { id: 'rc_seal',  label: 'Seal & Fill Tooth', cur: target.rcSealed ? 1 : 0, max: 1 },
      ];
    }
    const target = p.teeth.find((t) => t.extractTarget) || p.teeth[0];
    return [
      { id: 'anesthesia', label: 'Numb Swollen Gum', cur: target.numbed ? 1 : 0, max: 1 },
      { id: 'forceps',    label: 'Extract Tooth',    cur: target.extracted ? 1 : 0, max: 1 },
      { id: 'implant',    label: 'Post & Crown',     cur: (target.postPlaced ? 1 : 0) + (target.crownPlaced ? 1 : 0), max: 2 },
    ];
  }

  function openPatient(seatIdx) {
    const p = state.seats[seatIdx];
    if (!p) return;
    state.activePatient = p;
    state.activeSeatIdx = seatIdx;
    state.scene = 'chair';
    state.zoomTarget = 0;
    state.zoomCurrent = 0;
    state.xrayOn = false;
    state.bandAnchorIndex = null;
    state.drillHeat = 0;
    const tools = getToolsForPatient(p);
    state.activeTool = tools[0]?.id || null;
    Bluebird.UI.enterChairView(p);
    if (p.visitType === 'braces') {
      const favName = p.favSwatch ? p.favSwatch.name : 'Sky Blue';
      Bluebird.UI.showToast(`${p.name} loves ${favName} bands!`);
    } else if (p.visitType === 'root_canal') {
      Bluebird.UI.showToast('Tap X-Ray (X) to locate the infected pink root!');
    } else if (p.visitType === 'extraction') {
      Bluebird.UI.showToast('Numb the swollen red gum spot first.');
    }
  }

  function backToLobby() {
    state.scene = 'lobby';
    state.activePatient = null;
    state.activeTool = null;
    state.xrayOn = false;
    state.bandAnchorIndex = null;
    state.faceSquint = false;
    Bluebird.UI.enterLobbyView();
  }

  function selectTool(toolId) {
    if (!state.activePatient) return;
    state.activeTool = toolId;
    state.bandAnchorIndex = null;
    state.drillHeat = 0;
    AUDIO.sfx('pop');
    if (toolId === 'bands' && !state.activePatient.bandColorChosen) {
      Bluebird.UI.openColorWheel();
    }
    if (toolId === 'whiten') {
      Bluebird.UI.showToast('Brush swiftly across top row, then bottom row!');
    }
    Bluebird.UI.updateToolButtons();
  }

  function spawnBurst(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 95;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        r: 2.5 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  function checkCompletion() {
    const p = state.activePatient;
    if (!p || p.finished) return;
    const tasks = getTasks(p);
    const allDone = tasks.every((t) => t.cur >= t.max);
    if (!allDone) return;

    p.finished = true;
    p.sleeping = false;
    state.bandAnchorIndex = null;
    state.xrayOn = false;
    AUDIO.sfx('win');

    const base = CONFIG.REWARDS[p.visitType] || 65;
    const bonuses = [];
    let total = base;
    if (p.gentleHits >= 1) {
      total += CONFIG.REWARDS.gentleBonus;
      bonuses.push({ label: `Gentle Care +$${CONFIG.REWARDS.gentleBonus}`, isBonus: true });
    }
    if (p.visitType === 'braces' && p.favSwatch && p.bandColor.toLowerCase() === p.favSwatch.hex.toLowerCase()) {
      total += CONFIG.REWARDS.colorMatchBonus;
      bonuses.push({ label: `Fav Color +$${CONFIG.REWARDS.colorMatchBonus}`, isBonus: true });
    }

    const prevStar = getStarLevel();
    state.coins += total;
    state.hearts += 1;
    state.curedCount += 1;
    state.tipJarReady = true;

    // Remove finished patient from bench seat
    if (typeof state.activeSeatIdx === 'number' && state.seats[state.activeSeatIdx] === p) {
      state.seats[state.activeSeatIdx] = null;
    }

    const newStar = getStarLevel();
    const leveledUp = newStar > prevStar;

    const snapUrl = Bluebird.RENDERER.captureSmileSnapshot(p);
    saveNow();
    Bluebird.UI.showFinishCard(p, base, bonuses, total, snapUrl, leveledUp, newStar);
  }

  function applyToolAtTooth(tooth, pos, isClick, dt) {
    const p = state.activePatient;
    const tool = state.activeTool;
    if (!p || !tooth || !tool || p.finished) return;

    if (tool === 'suction' && tooth.dirty) {
      tooth.dirty = false;
      AUDIO.sfx('water');
      spawnBurst(pos.x, pos.y, '#7CC4FA', 6);
    } else if (tool === 'scaler' && tooth.plaque) {
      if (tooth.dirty) {
        if (isClick) Bluebird.UI.showToast('Rinse with Suction first!');
        return;
      }
      tooth.plaque = false;
      AUDIO.sfx('scale');
      spawnBurst(pos.x, pos.y, '#FFF2A8', 7);
    } else if (tool === 'drill' && tooth.hasCavity && !tooth.cured) {
      state.drillHeat = Math.min(1, state.drillHeat + dt * 0.85);
      tooth.cavityProgress = Math.min(1, tooth.cavityProgress + (isClick ? 0.16 : dt * 1.15));
      AUDIO.sfx('drill');
      spawnBurst(pos.x, pos.y, '#CBD5E1', 2);
      if (tooth.cavityProgress >= 1) {
        tooth.cured = true;
        state.drillHeat = 0;
        p.gentleHits += 1;
        AUDIO.sfx('sparkle');
        spawnBurst(pos.x, pos.y, '#64B5F6', 14);
        Bluebird.UI.showToast('Cavity drilled & cured with pearly filling!');
      }
    } else if (tool === 'glue' && !tooth.glue) {
      tooth.glue = true;
      AUDIO.sfx('water');
      spawnBurst(pos.x, pos.y, '#A6E1FF', 6);
    } else if (tool === 'brackets' && !tooth.bracket) {
      if (!tooth.glue) {
        if (isClick) Bluebird.UI.showToast('Apply Bonding Glue first!');
        return;
      }
      tooth.bracket = true;
      AUDIO.sfx('snap');
      spawnBurst(pos.x, pos.y, '#D9EEFF', 6);
    } else if (tool === 'bands' && isClick) {
      if (!tooth.bracket) {
        Bluebird.UI.showToast('Place brackets first!');
        return;
      }
      if (!p.bandColorChosen) {
        Bluebird.UI.openColorWheel();
        return;
      }
      if (state.bandAnchorIndex === null) {
        state.bandAnchorIndex = tooth.index;
        AUDIO.sfx('pop');
        Bluebird.UI.showToast('Now click the next tooth to stretch the band!');
      } else {
        const a = p.teeth[state.bandAnchorIndex];
        if (a && a.row === tooth.row && Math.abs(a.col - tooth.col) === 1) {
          const segIdx = Math.min(a.col, tooth.col);
          const arr = a.row === 0 ? p.upperBands : p.lowerBands;
          arr[segIdx] = true;
          AUDIO.sfx('snap');
          spawnBurst(pos.x, pos.y, p.bandColor, 8);
          state.bandAnchorIndex = tooth.index;
          // Auto-clear anchor if entire row done
          if (arr.every(Boolean)) state.bandAnchorIndex = null;
        } else {
          state.bandAnchorIndex = tooth.index;
          AUDIO.sfx('pop');
        }
      }
    } else if (tool === 'rc_drill' && tooth.infectedRoot && tooth.rcDrill < 1) {
      if (!state.xrayOn && isClick) {
        Bluebird.UI.showToast('Tip: Toggle X-Ray (X) to inspect the pink root!');
      }
      state.drillHeat = Math.min(1, state.drillHeat + dt * 0.8);
      tooth.rcDrill = Math.min(1, tooth.rcDrill + (isClick ? 0.16 : dt * 1.1));
      AUDIO.sfx('drill');
      spawnBurst(pos.x, pos.y, '#D0E4F5', 2);
      if (tooth.rcDrill >= 1) {
        p.gentleHits += 1;
        AUDIO.sfx('sparkle');
        Bluebird.UI.showToast('Opening ready — remove the pink pulp!');
      }
    } else if (tool === 'rc_pulp' && tooth.infectedRoot && tooth.rcDrill >= 1 && tooth.rcPulp < 1) {
      tooth.rcPulp = Math.min(1, tooth.rcPulp + (isClick ? 0.2 : dt * 1.25));
      AUDIO.sfx('scale');
      spawnBurst(pos.x, pos.y, '#FF8CB4', 4);
      if (tooth.rcPulp >= 1) {
        AUDIO.sfx('pop');
        Bluebird.UI.showToast('Pink pulp cleared — seal the tooth!');
      }
    } else if (tool === 'rc_seal' && tooth.infectedRoot && tooth.rcPulp >= 1 && !tooth.rcSealed && isClick) {
      tooth.rcSealed = true;
      AUDIO.sfx('sparkle');
      spawnBurst(pos.x, pos.y, '#FFFFFF', 14);
      Bluebird.UI.showToast('Tooth sealed clean!');
    } else if (tool === 'anesthesia' && tooth.extractTarget && !tooth.numbed && isClick) {
      tooth.numbed = true;
      p.sleeping = true;
      AUDIO.sfx('sleep');
      spawnBurst(pos.x, pos.y - 24, '#9FD9FF', 10);
      Bluebird.UI.showToast(`${p.name} is peacefully asleep — ready for Forceps!`);
    } else if (tool === 'forceps' && tooth.extractTarget && !tooth.extracted) {
      if (!tooth.numbed) {
        if (isClick) Bluebird.UI.showToast('Numb the swollen red gum first!');
        return;
      }
      tooth.wiggle = Math.min(1, tooth.wiggle + (isClick ? 0.22 : dt * 1.35));
      AUDIO.sfx('drill');
      if (tooth.wiggle >= 1) {
        tooth.extracted = true;
        AUDIO.sfx('pop');
        spawnBurst(pos.x, pos.y, '#FFE8EC', 12);
        Bluebird.UI.showToast('Clean extraction! Now place the implant post & crown.');
      }
    } else if (tool === 'implant' && tooth.extractTarget && tooth.extracted && isClick) {
      if (!tooth.postPlaced) {
        tooth.postPlaced = true;
        AUDIO.sfx('snap');
        spawnBurst(pos.x, pos.y, '#C5D2DE', 8);
        Bluebird.UI.showToast('Titanium post placed! Click again for the crown.');
      } else if (!tooth.crownPlaced) {
        tooth.crownPlaced = true;
        AUDIO.sfx('sparkle');
        spawnBurst(pos.x, pos.y, '#FFFFFF', 16);
      }
    }

    Bluebird.UI.updateTasks();
    checkCompletion();
  }

  function applyRowWhitenSwipe(rowIdx) {
    const p = state.activePatient;
    if (!p || state.activeTool !== 'whiten' || p.finished) return;
    if (p.teeth.some((t) => t.dirty || t.plaque)) {
      Bluebird.UI.showToast('Finish rinsing & scaling first!');
      return;
    }
    if (p.visitType === 'checkup_cavity' && p.teeth.some((t) => t.hasCavity && !t.cured)) {
      Bluebird.UI.showToast('Fill all cavities before whitening!');
      return;
    }

    const stepInc = 0.5; // 2 swift horizontal passes finish a row cleanly
    let changed = false;
    p.teeth.forEach((t) => {
      if (t.row === rowIdx && t.whiten < 1) {
        t.whiten = Math.min(1, t.whiten + stepInc);
        changed = true;
      }
    });
    if (changed) {
      AUDIO.sfx('sparkle');
      const mouthCenter = Bluebird.RENDERER.getMouthCenter();
      const y = rowIdx === 0 ? mouthCenter.y - 26 : mouthCenter.y + 26;
      spawnBurst(mouthCenter.x, y, '#FFFFFF', 10);
      Bluebird.UI.updateTasks();
      checkCompletion();
    }
  }

  function update(dt) {
    // Update spring camera zoom
    state.zoomCurrent += (state.zoomTarget - state.zoomCurrent) * Math.min(1, dt * 8);

    // Decay gentle visual timers
    if (state.bellSwing > 0) state.bellSwing = Math.max(0, state.bellSwing - dt * 2.5);
    if (state.teddyBounce > 0) state.teddyBounce = Math.max(0, state.teddyBounce - dt * 3);
    if (state.waterRipple > 0) state.waterRipple = Math.max(0, state.waterRipple - dt * 2.2);
    if (state.fishBoostTimer > 0) state.fishBoostTimer = Math.max(0, state.fishBoostTimer - dt);
    if (!state.pointer.down && state.drillHeat > 0) {
      state.drillHeat = Math.max(0, state.drillHeat - dt * 1.4);
    }

    if (!state.tipJarReady && state.tipJarCooldown > 0) {
      state.tipJarCooldown -= dt;
      if (state.tipJarCooldown <= 0) state.tipJarReady = true;
    }

    // Update walking patients arriving from the left Entrance door
    for (let i = state.walkers.length - 1; i >= 0; i--) {
      const w = state.walkers[i];
      const dx = w.targetX - w.x;
      if (Math.abs(dx) < 4) {
        state.seats[w.seatIdx] = w.patient;
        state.walkers.splice(i, 1);
      } else {
        w.x += Math.sign(dx) * Math.min(Math.abs(dx), 210 * dt);
        w.bob += dt * 12;
      }
    }

    // Blink timers for seated and active patients
    const updateBlink = (p) => {
      if (!p || p.sleeping) return;
      if (p.happySparkle > 0) p.happySparkle = Math.max(0, p.happySparkle - dt);
      p.blinkTimer -= dt;
      if (p.blinkTimer <= 0) {
        if (!p.blinking) {
          p.blinking = true;
          p.blinkTimer = 0.13;
        } else {
          p.blinking = false;
          p.blinkTimer = 2.6 + Math.random() * 3.0;
        }
      }
    };
    state.seats.forEach(updateBlink);
    state.walkers.forEach((w) => updateBlink(w.patient));
    updateBlink(state.activePatient);

    // Ambient fish bubbles
    for (let i = state.fishBubbles.length - 1; i >= 0; i--) {
      const b = state.fishBubbles[i];
      b.y -= b.vy * dt;
      b.x += Math.sin(performance.now() * 0.008 + i) * 14 * dt;
      b.life -= dt;
      if (b.life <= 0) state.fishBubbles.splice(i, 1);
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 120 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }

  return {
    state,
    getTheme,
    getStarLevel,
    applySavedData,
    saveNow,
    initLobby,
    getSeatPos,
    ringBell,
    collectTipJar,
    triggerFishTank,
    triggerTeddyBear,
    triggerWaterDispenser,
    getToolsForPatient,
    getTasks,
    openPatient,
    backToLobby,
    selectTool,
    applyToolAtTooth,
    applyRowWhitenSwipe,
    spawnBurst,
    update,
  };
})();
