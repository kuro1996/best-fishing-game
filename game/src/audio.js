// All sound is synthesised with WebAudio: no audio files, no network.
// Every effect is a short oscillator/noise burst; the ambience is a looped,
// filtered noise bed that starts on the first user gesture.
export class Audio {
  constructor() {
    this.context = null;
    this.muted = false;
    this.ambience = null;
  }

  /** Create the context on a user gesture; browsers block it before then. */
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.context = new Ctx();
      this.startAmbience();
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ambience) this.ambience.gain.value = this.muted ? 0 : 0.05;
    return this.muted;
  }

  /** Gentle waves: brown-ish noise through a low-pass filter, slowly swelling. */
  startAmbience() {
    const ctx = this.context;
    if (!ctx) return;
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.value = this.muted ? 0 : 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    lfo.start();
    this.ambience = { source, gain, lfo };
  }

  tone({ frequency = 440, to = null, duration = 0.12, type = 'sine', volume = 0.12, delay = 0 }) {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  /** A short burst of filtered noise: splashes, snaps, clicks. */
  noise({ duration = 0.15, frequency = 1200, volume = 0.12, delay = 0, type = 'bandpass' }) {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
  }

  cast() { this.noise({ duration: 0.18, frequency: 900, volume: 0.08 }); this.tone({ frequency: 300, to: 520, duration: 0.16, type: 'sine', volume: 0.05 }); }
  splash() { this.noise({ duration: 0.28, frequency: 700, volume: 0.16 }); this.tone({ frequency: 220, to: 90, duration: 0.2, type: 'sine', volume: 0.06 }); }
  bite() { this.tone({ frequency: 880, duration: 0.09, type: 'triangle', volume: 0.14 }); this.tone({ frequency: 1320, duration: 0.12, type: 'triangle', volume: 0.12, delay: 0.09 }); }
  reelTick() { this.noise({ duration: 0.03, frequency: 2400, volume: 0.05, type: 'highpass' }); }
  snap() { this.noise({ duration: 0.2, frequency: 2600, volume: 0.18, type: 'highpass' }); this.tone({ frequency: 180, to: 60, duration: 0.22, type: 'sawtooth', volume: 0.1 }); }
  catch() {
    this.tone({ frequency: 523, duration: 0.12, type: 'triangle', volume: 0.14 });
    this.tone({ frequency: 659, duration: 0.12, type: 'triangle', volume: 0.14, delay: 0.1 });
    this.tone({ frequency: 784, duration: 0.22, type: 'triangle', volume: 0.16, delay: 0.2 });
    this.noise({ duration: 0.25, frequency: 800, volume: 0.08, delay: 0.05 });
  }
  buy() { this.tone({ frequency: 1046, duration: 0.08, type: 'square', volume: 0.06 }); this.tone({ frequency: 1568, duration: 0.14, type: 'square', volume: 0.05, delay: 0.07 }); }
  denied() { this.tone({ frequency: 160, duration: 0.16, type: 'square', volume: 0.08 }); }
  dayEnd(win) {
    const notes = win ? [523, 659, 784, 1046] : [392, 330, 262];
    notes.forEach((frequency, i) => this.tone({ frequency, duration: 0.3, type: 'triangle', volume: 0.13, delay: i * 0.16 }));
  }
  click() { this.tone({ frequency: 700, duration: 0.05, type: 'sine', volume: 0.07 }); }
}
