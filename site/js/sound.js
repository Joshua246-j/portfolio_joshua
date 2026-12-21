// Synchronized procedural Web Audio Japanese cinematic soundscape
// Zero external audio files — 100% synthesized on demand via Web Audio API.
// Strictly muted by default; activates only after explicit user interaction.
(() => {
  let ctx = null;
  let master = null;
  let windGain = null;
  let windFilter = null;
  let rustleGain = null;
  let enabled = false;
  let bellTimer = 0;
  let lastGustT = 0;

  // Pentatonic Japanese Hirajoshi-inspired chime notes (Hz)
  const notes = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33];

  function createNoiseBuffer(seconds) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.025 * white) / 1.025;
      lastOut = data[i];
      data[i] *= 2.6;
    }
    return buf;
  }

  function ensureContext() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);

    // 1. Continuous gentle mountain wind bed with slow organic LFO breathing
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = createNoiseBuffer(4);
    windSrc.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 310;
    windFilter.Q.value = 0.9;
    windGain = ctx.createGain();
    windGain.gain.value = 0.075;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 85;
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);
    lfo.start();

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();

    // 2. Subtle high-frequency foliage / pine-needle air rustle
    const rustleSrc = ctx.createBufferSource();
    rustleSrc.buffer = createNoiseBuffer(3);
    rustleSrc.loop = true;
    const rustleFilter = ctx.createBiquadFilter();
    rustleFilter.type = 'highpass';
    rustleFilter.frequency.value = 1850;
    rustleGain = ctx.createGain();
    rustleGain.gain.value = 0.012;
    rustleSrc.connect(rustleFilter);
    rustleFilter.connect(rustleGain);
    rustleGain.connect(master);
    rustleSrc.start();

    return true;
  }

  function scheduleBell() {
    if (bellTimer) clearTimeout(bellTimer);
    if (!enabled) return;
    // Ultra-sparse distant temple bell (every 34–52s while unmuted)
    bellTimer = setTimeout(() => {
      if (enabled && !document.hidden) playTempleBell(0.065);
      scheduleBell();
    }, 34000 + Math.random() * 18000);
  }

  function playTempleBell(vol = 0.08) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const partials = [
      { f: 146.83, a: 1.0, d: 5.2 },
      { f: 293.66, a: 0.45, d: 3.6 },
      { f: 349.23, a: 0.25, d: 2.8 },
      { f: 440.8, a: 0.14, d: 2.1 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f, now);
      osc.frequency.exponentialRampToValueAtTime(p.f * 0.996, now + p.d);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol * p.a, now + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.d);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + p.d + 0.1);
    }
  }

  function playPluck(freqIndex = 2, vol = 0.11) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const f = notes[Math.abs(freqIndex) % notes.length];
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    osc2.frequency.setValueAtTime(f * 2.002, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.68);
    osc2.stop(now + 0.68);
  }

  // Organic dry-brush calligraphy stroke on washi paper
  function playBrushStroke(dur = 0.85, vol = 0.12, startFreq = 460, peakFreq = 1480) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const size = Math.max(256, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < size; i++) {
      const t = i / size;
      // Realistic brush attack, steady drag, natural bristle lift taper
      const env = Math.pow(Math.sin(t * Math.PI), 0.78) * (0.85 + 0.15 * Math.sin(t * 42));
      const grit = (Math.random() * 2 - 1);
      prev = prev * 0.38 + grit * 0.62;
      d[i] = prev * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(startFreq, now);
    bp.frequency.exponentialRampToValueAtTime(peakFreq, now + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(startFreq * 0.82, now + dur);
    bp.Q.value = 1.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.08, dur * 0.15));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(master);
    src.start(now);
  }

  // Backward-compatible short brush whoosh for UI/viewer transitions
  function playBrushWhoosh(dur = 0.42, vol = 0.09) {
    playBrushStroke(dur, vol, 520, 1600);
  }

  // Muffled hanko seal stamp + micro ink splash
  function playSealStamp(vol = 0.14) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.095);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.15);
    // Crisp high ink contact tick
    playBrushStroke(0.08, vol * 0.45, 1900, 1100);
  }

  // Restrained wood clack for filter & UI taps
  function playClack(vol = 0.09) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(460, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.065);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  // Gentle wind/fabric swell responding to hero scroll velocity
  function setWindEnergy(level) {
    if (!enabled || !ctx || ctx.state !== 'running' || !windGain || !windFilter) return;
    const clamped = Math.max(0, Math.min(1, level));
    const now = ctx.currentTime;
    windGain.gain.setTargetAtTime(0.075 + clamped * 0.065, now, 0.18);
    if (rustleGain) rustleGain.gain.setTargetAtTime(0.012 + clamped * 0.025, now, 0.18);
    if (clamped > 0.65 && now - lastGustT > 1.8) {
      lastGustT = now;
      playBrushStroke(0.36, 0.032, 340, 820);
    }
  }

  function toggle(btn) {
    if (!ensureContext()) return;
    enabled = !enabled;
    const now = ctx.currentTime;
    if (enabled) {
      ctx.resume();
      master.gain.cancelScheduledValues(now);
      master.gain.linearRampToValueAtTime(0.52, now + 0.45);
      playTempleBell(0.055);
      playPluck(3, 0.09);
      scheduleBell();
    } else {
      if (bellTimer) clearTimeout(bellTimer);
      master.gain.cancelScheduledValues(now);
      master.gain.linearRampToValueAtTime(0.0, now + 0.28);
    }
    if (btn) {
      btn.setAttribute('aria-pressed', String(enabled));
      btn.classList.toggle('sound-on', enabled);
      const label = btn.querySelector('.sound-label');
      if (label) label.textContent = enabled ? 'Sound on' : 'Sound';
    }
  }

  // Smoothly duck ambience when the browser tab loses focus
  document.addEventListener('visibilitychange', () => {
    if (!enabled || !ctx || !master) return;
    const target = document.hidden ? 0.0 : 0.52;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.3);
  });

  window.CrimsonSound = {
    toggle,
    pluck: playPluck,
    whoosh: playBrushWhoosh,
    brushStroke: playBrushStroke,
    sealStamp: playSealStamp,
    bell: playTempleBell,
    clack: playClack,
    setWindEnergy,
    isEnabled: () => enabled,
  };
})();
