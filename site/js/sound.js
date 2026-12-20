// Procedural Web Audio Japanese cinematic soundscape (opt-in, zero external files)
(() => {
  let ctx = null;
  let master = null;
  let windGain = null;
  let enabled = false;

  // Pentatonic Japanese Hirajoshi-inspired chime notes (Hz)
  const notes = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33];

  function ensureContext() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);

    // Subtle soft mountain breeze loop (bandpass-filtered pink-ish noise)
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.85;
    windGain = ctx.createGain();
    windGain.gain.value = 0.08;
    noise.connect(filter);
    filter.connect(windGain);
    windGain.connect(master);
    noise.start();
    return true;
  }

  function playPluck(freqIndex = 2, vol = 0.14) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const f = notes[freqIndex % notes.length];
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    osc2.frequency.setValueAtTime(f * 2.002, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.7);
    osc2.stop(now + 0.7);
  }

  function playBrushWhoosh(dur = 0.42, vol = 0.11) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const size = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < size; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / size) * Math.PI);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + dur * 0.55);
    filter.frequency.exponentialRampToValueAtTime(420, now + dur);
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(now);
  }

  function playClack(vol = 0.12) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(460, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.07);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  function toggle(btn) {
    if (!ensureContext()) return;
    enabled = !enabled;
    if (enabled) {
      ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 0.35);
      playPluck(3, 0.14);
    } else {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.25);
    }
    if (btn) {
      btn.setAttribute('aria-pressed', String(enabled));
      btn.classList.toggle('sound-on', enabled);
      const label = btn.querySelector('.sound-label');
      if (label) label.textContent = enabled ? 'Sound on' : 'Sound';
    }
  }

  window.CrimsonSound = {
    toggle,
    pluck: playPluck,
    whoosh: playBrushWhoosh,
    clack: playClack,
    isEnabled: () => enabled,
  };
})();
