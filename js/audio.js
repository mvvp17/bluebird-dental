/* ==========================================================================
   Bluebird Dental — Procedural Web Audio Engine + Custom MP3 Slot
   3 distinct royalty-free synth tracks: Sunny, Cozy Lofi, Bossa Cafe.
   ========================================================================== */
window.Bluebird = window.Bluebird || {};

Bluebird.AUDIO = (() => {
  let ctx = null;
  let musicGain = null;
  let sfxGain = null;
  let timer = null;
  let step = 0;
  let unlocked = false;
  let currentTrack = 'sunny';
  let musicVol = 0.5;
  let sfxVol = 0.65;
  let customAudio = null;
  let customUrl = null;
  let lastSfxTime = {};

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      musicGain.gain.value = musicVol * 0.28;
      sfxGain.gain.value = sfxVol * 0.5;
      musicGain.connect(ctx.destination);
      sfxGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    ensureContext();
    unlocked = true;
    if (customAudio) {
      customAudio.volume = Math.max(0, Math.min(1, musicVol * 0.45));
      customAudio.play().catch(() => {});
      stopSynthLoop();
    } else {
      startSynthLoop();
    }
  }

  function playTone(freq, dur, type, targetGain, delay = 0, vol = 0.25, slideTo = null) {
    if (!ctx || targetGain.gain.value <= 0.0005) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + Math.min(0.015, dur * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(env).connect(targetGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playNoiseBurst(dur, freq, vol = 0.14) {
    if (!ctx || musicGain.gain.value <= 0.0005) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const env = ctx.createGain();
    env.gain.setValueAtTime(vol, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter).connect(env).connect(musicGain);
    src.start(now);
  }

  function playTrackStep() {
    if (!ctx || ctx.state !== 'running' || musicVol <= 0.001 || customAudio) return;

    if (currentTrack === 'sunny') {
      // 124 BPM catchy A-B marimba/kalimba melody
      const melody = [
        523.25, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
        587.33, 0, 659.25, 587.33, 523.25, 0, 392.0, 0,
        523.25, 587.33, 659.25, 0, 783.99, 0, 987.77, 880.0,
        783.99, 0, 659.25, 587.33, 523.25, 0, 0, 0,
      ];
      const bass = [261.63, 196.0, 220.0, 174.61];
      const i = step % 32;
      const m = melody[i];
      if (m > 0) playTone(m, 0.24, 'triangle', musicGain, 0, 0.34);
      if (i % 8 === 0) playTone(bass[Math.floor(i / 8)], 0.55, 'sine', musicGain, 0, 0.28);
      if (i % 4 === 2) playNoiseBurst(0.04, 4200, 0.06);
      step++;
      return;
    }

    if (currentTrack === 'lofi') {
      // 78 BPM warm maj7 / min9 electric piano progression
      const chords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0],  // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 349.23], // G7
      ];
      const bell = [659.25, 0, 523.25, 0, 587.33, 0, 493.88, 0];
      const i = step % 8;
      if (i % 2 === 0) {
        const ch = chords[Math.floor(i / 2)];
        ch.forEach((f, idx) => playTone(f, 1.35, 'sine', musicGain, idx * 0.045, 0.14));
      }
      if (bell[i] > 0) playTone(bell[i], 0.55, 'triangle', musicGain, 0.18, 0.16);
      step++;
      return;
    }

    // Bossa Cafe (104 BPM syncopated rhythm)
    const chords = [
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 246.94, 349.23, 440.0],  // G9
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
    ];
    const pattern = [1, 0, 0, 1, 0, 0, 1, 0];
    const melody = [
      0, 659.25, 0, 587.33, 523.25, 0, 493.88, 0,
      0, 587.33, 0, 523.25, 440.0, 0, 392.0, 0,
    ];
    const i = step % 16;
    const ch = chords[Math.floor(i / 4)];
    if (pattern[i % 8]) {
      ch.slice(1).forEach((f) => playTone(f, 0.22, 'triangle', musicGain, 0, 0.12));
    }
    if (i % 4 === 0) playTone(ch[0] * 0.5, 0.42, 'sine', musicGain, 0, 0.3);
    if (i % 4 === 2) playTone(ch[0] * 0.75, 0.32, 'sine', musicGain, 0, 0.22);
    if (melody[i] > 0) playTone(melody[i], 0.32, 'sine', musicGain, 0, 0.22);
    if (i % 2 === 1) playNoiseBurst(0.03, 2800, 0.05);
    step++;
  }

  function getIntervalMs() {
    if (currentTrack === 'sunny') return 242;  // 124 BPM 8th notes
    if (currentTrack === 'lofi') return 770;   // 78 BPM beats
    return 288;                                // 104 BPM 8th notes
  }

  function startSynthLoop() {
    stopSynthLoop();
    if (!unlocked || customAudio) return;
    timer = setInterval(playTrackStep, getIntervalMs());
  }

  function stopSynthLoop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function setTrack(track) {
    currentTrack = track;
    step = 0;
    if (customAudio) clearCustomMp3();
    if (unlocked) startSynthLoop();
  }

  function setMusicVolume(v) {
    musicVol = Math.max(0, Math.min(1, v));
    if (musicGain) musicGain.gain.value = musicVol * 0.28;
    if (customAudio) customAudio.volume = musicVol * 0.45;
  }

  function setSfxVolume(v) {
    sfxVol = Math.max(0, Math.min(1, v));
    if (sfxGain) sfxGain.gain.value = sfxVol * 0.5;
  }

  function loadCustomMp3(file) {
    clearCustomMp3();
    customUrl = URL.createObjectURL(file);
    customAudio = new Audio(customUrl);
    customAudio.loop = true;
    customAudio.volume = musicVol * 0.45;
    stopSynthLoop();
    if (unlocked) customAudio.play().catch(() => {});
  }

  function clearCustomMp3() {
    if (customAudio) {
      customAudio.pause();
      customAudio = null;
    }
    if (customUrl) {
      URL.revokeObjectURL(customUrl);
      customUrl = null;
    }
    if (unlocked) startSynthLoop();
  }

  // Throttle repetitive drag SFX so they feel cozy instead of spammy
  function canPlay(name, cooldownMs = 60) {
    const now = performance.now();
    if (lastSfxTime[name] && now - lastSfxTime[name] < cooldownMs) return false;
    lastSfxTime[name] = now;
    return true;
  }

  function sfx(name) {
    ensureContext();
    if (!ctx || sfxVol <= 0.001) return;
    if (name === 'bell' && canPlay('bell', 180)) {
      playTone(1046.5, 0.48, 'sine', sfxGain, 0, 0.35);
      playTone(1567.98, 0.42, 'sine', sfxGain, 0.05, 0.2);
    } else if (name === 'pop' && canPlay('pop', 75)) {
      playTone(420, 0.09, 'sine', sfxGain, 0, 0.28, 720);
    } else if (name === 'water' && canPlay('water', 90)) {
      playTone(540, 0.08, 'sine', sfxGain, 0, 0.2, 860);
    } else if (name === 'scale' && canPlay('scale', 110)) {
      playTone(900, 0.06, 'triangle', sfxGain, 0, 0.14, 1180);
    } else if (name === 'drill' && canPlay('drill', 70)) {
      playTone(230, 0.06, 'sawtooth', sfxGain, 0, 0.09, 260);
    } else if (name === 'sparkle' && canPlay('sparkle', 90)) {
      playTone(880, 0.22, 'sine', sfxGain, 0, 0.2);
      playTone(1174.66, 0.24, 'sine', sfxGain, 0.06, 0.2);
      playTone(1318.51, 0.28, 'sine', sfxGain, 0.12, 0.22);
    } else if (name === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
        playTone(f, 0.34, 'triangle', sfxGain, idx * 0.09, 0.28)
      );
    } else if (name === 'coin') {
      playTone(987.77, 0.12, 'sine', sfxGain, 0, 0.26);
      playTone(1318.51, 0.22, 'sine', sfxGain, 0.07, 0.24);
    } else if (name === 'sleep') {
      playTone(440, 0.35, 'sine', sfxGain, 0, 0.2, 340);
      playTone(340, 0.4, 'sine', sfxGain, 0.18, 0.16, 260);
    } else if (name === 'shutter') {
      playTone(1200, 0.04, 'triangle', sfxGain, 0, 0.24, 480);
    } else if (name === 'squeak') {
      playTone(680, 0.11, 'sine', sfxGain, 0, 0.22, 980);
    } else if (name === 'snap' && canPlay('snap', 70)) {
      playTone(620, 0.08, 'triangle', sfxGain, 0, 0.26, 380);
    } else if (name === 'bubble' && canPlay('bubble', 80)) {
      playTone(360 + Math.random() * 140, 0.08, 'sine', sfxGain, 0, 0.18, 700);
    } else if (name === 'error') {
      playTone(250, 0.14, 'triangle', sfxGain, 0, 0.22, 180);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopSynthLoop();
      if (customAudio) customAudio.pause();
    } else if (unlocked) {
      if (customAudio) customAudio.play().catch(() => {});
      else startSynthLoop();
    }
  });

  return {
    unlock,
    sfx,
    setTrack,
    setMusicVolume,
    setSfxVolume,
    loadCustomMp3,
    clearCustomMp3,
    getTrack: () => currentTrack,
    getMusicVolume: () => musicVol,
    getSfxVolume: () => sfxVol,
    hasCustomMp3: () => !!customAudio,
  };
})();
