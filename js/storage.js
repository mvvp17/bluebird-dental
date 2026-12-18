/* ==========================================================================
   Bluebird Dental — LocalStorage Persistence
   Safely saves and restores coins, unlocks, Smile Album snapshots, & audio.
   ========================================================================== */
window.Bluebird = window.Bluebird || {};

Bluebird.STORAGE = (() => {
  const KEY = Bluebird.CONFIG.SAVE_KEY;

  function defaultData() {
    return {
      version: 1,
      coins: 100,
      hearts: 0,
      curedCount: 0,
      ownedThemes: ['bluebird'],
      activeTheme: 'bluebird',
      ownedBrackets: ['square'],
      activeBracket: 'square',
      album: [], // [{ name, visitLabel, img, date }]
      audio: {
        track: 'sunny',
        musicVol: 0.5,
        sfxVol: 0.65,
      },
    };
  }

  function isAvailable() {
    try {
      const test = '__bb_test__';
      window.localStorage.setItem(test, '1');
      window.localStorage.removeItem(test);
      return true;
    } catch (_) {
      return false;
    }
  }

  function load() {
    const base = defaultData();
    if (!isAvailable()) return base;
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      return {
        ...base,
        coins: Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : base.coins,
        hearts: Number.isFinite(parsed.hearts) ? Math.max(0, Math.floor(parsed.hearts)) : base.hearts,
        curedCount: Number.isFinite(parsed.curedCount) ? Math.max(0, Math.floor(parsed.curedCount)) : base.curedCount,
        ownedThemes: Array.isArray(parsed.ownedThemes) && parsed.ownedThemes.length ? parsed.ownedThemes : base.ownedThemes,
        activeTheme: typeof parsed.activeTheme === 'string' ? parsed.activeTheme : base.activeTheme,
        ownedBrackets: Array.isArray(parsed.ownedBrackets) && parsed.ownedBrackets.length ? parsed.ownedBrackets : base.ownedBrackets,
        activeBracket: typeof parsed.activeBracket === 'string' ? parsed.activeBracket : base.activeBracket,
        album: Array.isArray(parsed.album) ? parsed.album.slice(0, Bluebird.CONFIG.MAX_ALBUM_PHOTOS) : [],
        audio: {
          ...base.audio,
          ...(parsed.audio && typeof parsed.audio === 'object' ? parsed.audio : {}),
        },
      };
    } catch (_) {
      return base;
    }
  }

  function save(state) {
    if (!isAvailable()) return false;
    try {
      const payload = {
        version: 1,
        coins: state.coins,
        hearts: state.hearts,
        curedCount: state.curedCount,
        ownedThemes: state.ownedThemes,
        activeTheme: state.activeTheme,
        ownedBrackets: state.ownedBrackets,
        activeBracket: state.activeBracket,
        album: state.album.slice(0, Bluebird.CONFIG.MAX_ALBUM_PHOTOS),
        audio: {
          track: Bluebird.AUDIO.getTrack(),
          musicVol: Bluebird.AUDIO.getMusicVolume(),
          sfxVol: Bluebird.AUDIO.getSfxVolume(),
        },
      };
      window.localStorage.setItem(KEY, JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  function reset() {
    if (isAvailable()) {
      try {
        window.localStorage.removeItem(KEY);
      } catch (_) {}
    }
    return defaultData();
  }

  return { isAvailable, load, save, reset, defaultData };
})();
