/* ==========================================================================
   Bluebird Dental — DOM UI Controller
   Handles HUD, Welcome Logo, collapsible Tasks drawer, Color Wheel,
   Customize Shop, Smile Album, Finish Polaroid, Audio Popover, and Credits.
   ========================================================================== */
window.Bluebird = window.Bluebird || {};

Bluebird.UI = (() => {
  const { CONFIG, AUDIO, GAME, STORAGE } = Bluebird;
  let toastTimer = null;
  let pendingSnapshot = null;

  const $ = (id) => document.getElementById(id);

  function applyThemeVars() {
    const t = GAME.getTheme();
    const r = document.documentElement.style;
    r.setProperty('--bg-top', t.bgTop);
    r.setProperty('--bg-bottom', t.bgBottom);
    r.setProperty('--accent', t.accent);
    r.setProperty('--accent-dark', t.accentDark);
    r.setProperty('--accent-soft', t.accentSoft);
    r.setProperty('--border', t.border);
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function flashSaved(ok) {
    const el = $('save-indicator');
    if (!el) return;
    el.innerHTML = ok ? '<span class="save-dot"></span> Saved' : 'Local save off';
  }

  function updateHUD() {
    $('stat-coins').textContent = GAME.state.coins;
    $('stat-hearts').textContent = GAME.state.hearts;
    $('stat-stars').textContent = GAME.getStarLevel();
    $('album-count').textContent = GAME.state.album.length;
    $('save-summary').textContent =
      `Saved locally: $${GAME.state.coins}, ${GAME.state.hearts} hearts, ${GAME.state.album.length} smile snapshots.`;
  }

  function updateWelcomeStatus() {
    const st = $('welcome-status');
    if (GAME.state.curedCount > 0 || GAME.state.coins !== 100) {
      st.textContent = `Welcome back! $${GAME.state.coins} · ${GAME.state.hearts} smiles saved`;
      st.classList.remove('hidden');
    } else {
      st.classList.add('hidden');
    }
  }

  function enterChairView(p) {
    $('view-label').textContent = `${p.name} · ${CONFIG.VISIT_LABELS[p.visitType]}`;
    $('btn-back').classList.remove('hidden');
    $('lobby-bar').classList.add('hidden');
    $('tool-dock').classList.remove('hidden');
    $('chair-controls').classList.remove('hidden');
    $('btn-xray').classList.toggle('hidden', p.visitType !== 'root_canal');
    $('btn-xray').classList.remove('active');
    $('btn-zoom').textContent = 'Zoom In (Z)';
    $('drawer-patient-name').textContent = p.name;
    $('drawer-visit-badge').textContent = CONFIG.VISIT_LABELS[p.visitType];
    if (p.visitType === 'braces' && p.favSwatch) {
      $('drawer-hint').textContent = `Fav color: ${p.favSwatch.name} (+$${CONFIG.REWARDS.colorMatchBonus})`;
      $('drawer-hint').classList.remove('hidden');
    } else {
      $('drawer-hint').classList.add('hidden');
    }
    syncDrawerVisibility();
    updateTasks();
  }

  function enterLobbyView() {
    $('view-label').textContent = 'Waiting Room';
    $('btn-back').classList.add('hidden');
    $('lobby-bar').classList.remove('hidden');
    $('tool-dock').classList.add('hidden');
    $('chair-controls').classList.add('hidden');
    $('task-drawer').classList.add('hidden');
    $('btn-drawer-open').classList.add('hidden');
    $('btn-change-color').classList.add('hidden');
    updateHUD();
  }

  function syncDrawerVisibility() {
    if (GAME.state.scene !== 'chair') return;
    const min = GAME.state.drawerMinimized;
    $('task-drawer').classList.toggle('hidden', min);
    $('btn-drawer-open').classList.toggle('hidden', !min);
  }

  function updateToolButtons() {
    const p = GAME.state.activePatient;
    const wrap = $('tool-buttons');
    wrap.innerHTML = '';
    if (!p) return;

    const tasks = GAME.getTasks(p);
    const tools = GAME.getToolsForPatient(p);
    tools.forEach((tool) => {
      const task = tasks.find((t) => t.id === tool.id);
      const isDone = task && task.cur >= task.max;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-btn' + (GAME.state.activeTool === tool.id ? ' active' : '') + (isDone ? ' done' : '');
      btn.innerHTML = `<span class="t-icon">${tool.icon}</span><span>${tool.label}</span><span class="t-key">[${tool.key}]</span>`;
      btn.addEventListener('click', () => GAME.selectTool(tool.id));
      wrap.appendChild(btn);
    });

    const showColorChip = p.visitType === 'braces';
    $('btn-change-color').classList.toggle('hidden', !showColorChip);
    if (showColorChip) $('color-chip-dot').style.background = p.bandColor;
  }

  function updateTasks() {
    const p = GAME.state.activePatient;
    const list = $('task-list');
    if (!p) return;
    const tasks = GAME.getTasks(p);
    list.innerHTML = tasks.map((t) => {
      const pct = t.max ? Math.round((t.cur / t.max) * 100) : 0;
      const done = t.cur >= t.max;
      return `
        <li class="task-item ${done ? 'done' : ''}">
          <div class="task-item-top">
            <span>${done ? '✓ ' : ''}${t.label}</span>
            <span>${t.cur} / ${t.max}</span>
          </div>
          <div class="task-bar"><div class="task-bar-fill" style="width:${pct}%"></div></div>
        </li>`;
    }).join('');
    updateToolButtons();
  }

  // ---------- Auto-closing single-color HSL Wheel ----------
  function drawColorWheel() {
    const c = $('color-wheel-canvas');
    const ctx = c.getContext('2d');
    const r = c.width / 2;
    ctx.clearRect(0, 0, c.width, c.height);
    for (let deg = 0; deg < 360; deg++) {
      const start = ((deg - 1) * Math.PI) / 180;
      const end = ((deg + 1) * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(r, r);
      ctx.arc(r, r, r - 4, start, end);
      ctx.closePath();
      const grad = ctx.createRadialGradient(r, r, 10, r, r, r - 4);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(1, `hsl(${deg}, 88%, 58%)`);
      ctx.fillStyle = grad;
      ctx.fill();
    }
  }

  function pickBandColor(hex) {
    const p = GAME.state.activePatient;
    if (!p) return;
    p.bandColor = hex;
    p.bandColorChosen = true;
    $('color-chip-dot').style.background = hex;
    $('color-wheel-modal').classList.add('hidden');
    AUDIO.sfx('pop');
    showToast('Color locked! Click a tooth, then chain to the next.');
  }

  function openColorWheel() {
    drawColorWheel();
    const sw = $('wheel-swatches');
    sw.innerHTML = '';
    CONFIG.FAV_BAND_SWATCHES.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch-btn';
      b.style.background = s.hex;
      b.title = s.name;
      b.addEventListener('click', () => pickBandColor(s.hex));
      sw.appendChild(b);
    });
    $('color-wheel-modal').classList.remove('hidden');
  }

  // ---------- Customize Shop ----------
  function renderBracketSvg(id) {
    const stroke = '#6A8BA6';
    const fill = '#DCE7F2';
    if (id === 'heart') {
      return `<svg viewBox="0 0 40 40" width="38" height="38"><path d="M20 33C6 23 6 11 14 11c4 0 6 3 6 4 0-1 2-4 6-4 8 0 8 12-6 22z" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/></svg>`;
    }
    if (id === 'star') {
      return `<svg viewBox="0 0 40 40" width="38" height="38"><polygon points="20,5 24,15 35,16 27,23 29,34 20,28 11,34 13,23 5,16 16,15" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/></svg>`;
    }
    if (id === 'flower') {
      return `<svg viewBox="0 0 40 40" width="38" height="38"><circle cx="20" cy="11" r="6" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/><circle cx="29" cy="18" r="6" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/><circle cx="25" cy="28" r="6" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/><circle cx="15" cy="28" r="6" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/><circle cx="11" cy="18" r="6" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/><circle cx="20" cy="20" r="5" fill="#FFF0A8"/></svg>`;
    }
    return `<svg viewBox="0 0 40 40" width="36" height="36"><rect x="9" y="9" width="22" height="22" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="2.6"/></svg>`;
  }

  function renderShop() {
    const tGrid = $('theme-grid');
    tGrid.innerHTML = '';
    CONFIG.THEMES.forEach((t) => {
      const owned = GAME.state.ownedThemes.includes(t.id);
      const active = GAME.state.activeTheme === t.id;
      const card = document.createElement('div');
      card.className = 'shop-card' + (active ? ' active' : '');
      card.innerHTML = `
        <div class="theme-preview" style="background:linear-gradient(135deg,${t.bgTop},${t.couch} 65%,${t.accent})"></div>
        <strong>${t.name}</strong>
        <button type="button" class="shop-btn ${active ? 'equipped' : owned ? 'owned' : ''}">
          ${active ? 'Equipped' : owned ? 'Use' : `$${t.price}`}
        </button>`;
      card.querySelector('button').addEventListener('click', () => {
        if (owned) {
          GAME.state.activeTheme = t.id;
          AUDIO.sfx('pop');
        } else if (GAME.state.coins >= t.price) {
          GAME.state.coins -= t.price;
          GAME.state.ownedThemes.push(t.id);
          GAME.state.activeTheme = t.id;
          AUDIO.sfx('coin');
          showToast(`Unlocked ${t.name}!`);
        } else {
          AUDIO.sfx('error');
          showToast(`Need $${t.price - GAME.state.coins} more coins.`);
          return;
        }
        applyThemeVars();
        updateHUD();
        renderShop();
        GAME.saveNow();
      });
      tGrid.appendChild(card);
    });

    const bGrid = $('bracket-grid');
    bGrid.innerHTML = '';
    CONFIG.BRACKET_SHAPES.forEach((b) => {
      const owned = GAME.state.ownedBrackets.includes(b.id);
      const active = GAME.state.activeBracket === b.id;
      const card = document.createElement('div');
      card.className = 'shop-card' + (active ? ' active' : '');
      card.innerHTML = `
        <div class="bracket-preview">${renderBracketSvg(b.id)}</div>
        <strong>${b.name}</strong>
        <button type="button" class="shop-btn ${active ? 'equipped' : owned ? 'owned' : ''}">
          ${active ? 'Equipped' : owned ? 'Use' : `$${b.price}`}
        </button>`;
      card.querySelector('button').addEventListener('click', () => {
        if (owned) {
          GAME.state.activeBracket = b.id;
          AUDIO.sfx('pop');
        } else if (GAME.state.coins >= b.price) {
          GAME.state.coins -= b.price;
          GAME.state.ownedBrackets.push(b.id);
          GAME.state.activeBracket = b.id;
          AUDIO.sfx('coin');
          showToast(`Unlocked ${b.name} brackets!`);
        } else {
          AUDIO.sfx('error');
          showToast(`Need $${b.price - GAME.state.coins} more coins.`);
          return;
        }
        updateHUD();
        renderShop();
        GAME.saveNow();
      });
      bGrid.appendChild(card);
    });
  }

  function renderAlbum() {
    const grid = $('album-grid');
    grid.innerHTML = '';
    if (!GAME.state.album.length) {
      grid.innerHTML = '<div class="album-empty">No keepsake snapshots yet! Finish a visit and click Snap Keepsake Photo.</div>';
      return;
    }
    GAME.state.album.forEach((entry) => {
      const card = document.createElement('div');
      card.className = 'polaroid-mini';
      card.innerHTML = `<img src="${entry.img}" alt="${entry.name} smile" /><strong>${entry.name}</strong><span>${entry.visitLabel}</span>`;
      grid.appendChild(card);
    });
  }

  function showFinishCard(p, base, bonuses, total, snapUrl, leveledUp, newStar) {
    pendingSnapshot = {
      name: p.name,
      visitLabel: CONFIG.VISIT_LABELS[p.visitType],
      img: snapUrl,
      date: new Date().toLocaleDateString(),
    };
    $('finish-snapshot-img').src = snapUrl;
    $('finish-patient-name').textContent = p.name;
    $('finish-visit-label').textContent = CONFIG.VISIT_LABELS[p.visitType];
    $('finish-title').textContent = leveledUp ? `Clinic Star ${newStar}!` : 'Sparkling Smile!';

    const chips = [
      `<span class="reward-chip">Base +$${base}</span>`,
      ...bonuses.map((b) => `<span class="reward-chip bonus">${b.label}</span>`),
      `<span class="reward-chip">Total +$${total} · +1 ♥</span>`,
    ];
    $('finish-breakdown').innerHTML = chips.join('');
    $('btn-snap-photo').disabled = false;
    $('btn-snap-photo').textContent = '📸 Snap Keepsake Photo';
    $('finish-modal').classList.remove('hidden');
    updateHUD();
  }

  function bindControls() {
    // Credits metadata
    $('credits-author').textContent = CONFIG.META.creator;
    $('credits-version').textContent = `v${CONFIG.META.version}`;
    if (CONFIG.META.feedbackUrl) {
      const link = $('feedback-link');
      link.href = CONFIG.META.feedbackUrl;
      link.classList.remove('hidden');
    }

    $('btn-start').addEventListener('click', () => {
      AUDIO.unlock();
      AUDIO.sfx('bell');
      GAME.state.started = true;
      $('welcome-modal').classList.add('hidden');
    });

    $('btn-back').addEventListener('click', () => {
      AUDIO.sfx('pop');
      GAME.backToLobby();
    });

    $('btn-ring-bell').addEventListener('click', () => {
      AUDIO.unlock();
      GAME.ringBell();
    });

    $('btn-zoom').addEventListener('click', () => {
      GAME.state.zoomTarget = GAME.state.zoomTarget > 0.5 ? 0 : 1;
      $('btn-zoom').textContent = GAME.state.zoomTarget > 0.5 ? 'Zoom Out (Z)' : 'Zoom In (Z)';
      AUDIO.sfx('pop');
    });

    $('btn-xray').addEventListener('click', () => {
      GAME.state.xrayOn = !GAME.state.xrayOn;
      $('btn-xray').classList.toggle('active', GAME.state.xrayOn);
      AUDIO.sfx('pop');
    });

    $('btn-drawer-toggle').addEventListener('click', () => {
      GAME.state.drawerMinimized = true;
      syncDrawerVisibility();
    });
    $('btn-drawer-open').addEventListener('click', () => {
      GAME.state.drawerMinimized = false;
      syncDrawerVisibility();
    });

    $('btn-change-color').addEventListener('click', openColorWheel);

    $('btn-customize').addEventListener('click', () => {
      renderShop();
      $('customize-modal').classList.remove('hidden');
    });

    $('btn-album').addEventListener('click', () => {
      renderAlbum();
      $('album-modal').classList.remove('hidden');
    });

    $('btn-credits').addEventListener('click', () => {
      updateHUD();
      $('reset-confirm').classList.add('hidden');
      $('btn-reset-ask').classList.remove('hidden');
      $('credits-modal').classList.remove('hidden');
    });

    $('btn-copy-feedback').addEventListener('click', () => {
      const note = `Bluebird Dental v${CONFIG.META.version} Feedback:\n- Favorite procedure:\n- Any bug or tweak idea:`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(note).then(() => showToast('Feedback note copied!'));
      } else {
        showToast('Ready to paste your thoughts in comments!');
      }
    });

    // Safe two-step reset progress
    $('btn-reset-ask').addEventListener('click', () => {
      $('btn-reset-ask').classList.add('hidden');
      $('reset-confirm').classList.remove('hidden');
    });
    $('btn-reset-no').addEventListener('click', () => {
      $('reset-confirm').classList.add('hidden');
      $('btn-reset-ask').classList.remove('hidden');
    });
    $('btn-reset-yes').addEventListener('click', () => {
      const fresh = STORAGE.reset();
      GAME.applySavedData(fresh);
      GAME.initLobby();
      GAME.backToLobby();
      applyThemeVars();
      syncAudioUI();
      updateHUD();
      updateWelcomeStatus();
      $('credits-modal').classList.add('hidden');
      showToast('Progress reset to a brand-new clinic!');
    });

    // Finish visit actions
    $('btn-snap-photo').addEventListener('click', () => {
      if (!pendingSnapshot) return;
      AUDIO.sfx('shutter');
      GAME.state.album.unshift(pendingSnapshot);
      GAME.state.album = GAME.state.album.slice(0, CONFIG.MAX_ALBUM_PHOTOS);
      GAME.saveNow();
      updateHUD();
      $('btn-snap-photo').disabled = true;
      $('btn-snap-photo').textContent = '✓ Saved to Smile Album';
      showToast('Snapshot pinned to the wooden Smile Album board!');
    });

    $('btn-finish-lobby').addEventListener('click', () => {
      $('finish-modal').classList.add('hidden');
      pendingSnapshot = null;
      GAME.backToLobby();
    });

    // Modal close buttons & backdrop clicks
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => $(btn.dataset.close).classList.add('hidden'));
    });
    ['color-wheel-modal', 'customize-modal', 'album-modal', 'credits-modal'].forEach((id) => {
      const m = $(id);
      m.addEventListener('click', (e) => {
        if (e.target === m) m.classList.add('hidden');
      });
    });

    // Audio popover controls
    $('btn-audio').addEventListener('click', (e) => {
      e.stopPropagation();
      AUDIO.unlock();
      const pop = $('audio-popover');
      const hidden = pop.classList.toggle('hidden');
      $('btn-audio').setAttribute('aria-expanded', String(!hidden));
    });
    $('audio-popover').addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => $('audio-popover').classList.add('hidden'));

    document.querySelectorAll('.track-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        AUDIO.setTrack(chip.dataset.track);
        $('btn-clear-mp3').classList.add('hidden');
        syncAudioUI();
        GAME.saveNow();
      });
    });

    $('slider-music').addEventListener('input', (e) => {
      const v = Number(e.target.value) / 100;
      AUDIO.setMusicVolume(v);
      $('music-vol-label').textContent = `${e.target.value}%`;
      updateAudioIcon();
      GAME.saveNow();
    });

    $('slider-sfx').addEventListener('input', (e) => {
      const v = Number(e.target.value) / 100;
      AUDIO.setSfxVolume(v);
      $('sfx-vol-label').textContent = `${e.target.value}%`;
      updateAudioIcon();
      GAME.saveNow();
    });

    $('custom-mp3-input').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      AUDIO.loadCustomMp3(file);
      $('btn-clear-mp3').classList.remove('hidden');
      showToast(`Playing ${file.name}`);
    });
    $('btn-clear-mp3').addEventListener('click', () => {
      AUDIO.clearCustomMp3();
      $('btn-clear-mp3').classList.add('hidden');
      showToast('Back to built-in clinic tunes.');
    });

    // Color wheel canvas pixel picking
    $('color-wheel-canvas').addEventListener('pointerdown', (e) => {
      const c = $('color-wheel-canvas');
      const rect = c.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * c.width;
      const y = ((e.clientY - rect.top) / rect.height) * c.height;
      const px = c.getContext('2d').getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
      if (px[3] < 20) return;
      const hex = '#' + [px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
      pickBandColor(hex);
    });
  }

  function updateAudioIcon() {
    $('audio-icon').textContent = AUDIO.getMusicVolume() <= 0.01 && AUDIO.getSfxVolume() <= 0.01 ? '🔇' : '🔊';
  }

  function syncAudioUI() {
    const t = AUDIO.getTrack();
    document.querySelectorAll('.track-chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.track === t);
    });
    const mv = Math.round(AUDIO.getMusicVolume() * 100);
    const sv = Math.round(AUDIO.getSfxVolume() * 100);
    $('slider-music').value = mv;
    $('music-vol-label').textContent = `${mv}%`;
    $('slider-sfx').value = sv;
    $('sfx-vol-label').textContent = `${sv}%`;
    updateAudioIcon();
  }

  return {
    applyThemeVars,
    showToast,
    flashSaved,
    updateHUD,
    updateWelcomeStatus,
    enterChairView,
    enterLobbyView,
    updateToolButtons,
    updateTasks,
    openColorWheel,
    openAlbum: () => { renderAlbum(); $('album-modal').classList.remove('hidden'); },
    showFinishCard,
    syncAudioUI,
    bindControls,
  };
})();
