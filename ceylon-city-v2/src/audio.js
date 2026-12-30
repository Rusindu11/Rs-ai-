// Procedural audio via Web Audio: engine hum, horn, siren, sea and ambience.
// No audio files are required. All sounds are synthesised at runtime.
export class Audio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.volume = 0.6;
  }

  /** Must be called from a user gesture (browser autoplay policy). */
  init() {
    if (this.ctx) return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);

    // Engine: sawtooth through a low-pass.
    this.engine = this.ctx.createOscillator();
    this.engine.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 500;
    this.engine.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engine.start();

    // Sea: looping noise through a band-pass, modulated slowly (waves).
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + (Math.random() * 2 - 1) * 0.04) * 0.995; d[i] = last * 6; }
    this.noise = this.ctx.createBufferSource();
    this.noise.buffer = buf;
    this.noise.loop = true;
    this.seaGain = this.ctx.createGain();
    this.seaGain.gain.value = 0;
    this.seaFilter = this.ctx.createBiquadFilter();
    this.seaFilter.type = 'bandpass';
    this.seaFilter.frequency.value = 600;
    this.noise.connect(this.seaFilter).connect(this.seaGain).connect(this.master);
    this.noise.start();

    // Siren: square wave with an LFO on pitch.
    this.siren = this.ctx.createOscillator();
    this.siren.type = 'square';
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.siren.connect(this.sirenGain).connect(this.master);
    this.siren.start();
    this.enabled = true;
  }

  setVolume(v) {
    this.volume = v;
    if (this.master) this.master.gain.value = v;
  }

  /** Per-frame update: speed in m/s, inCar flag, nearSea 0..1, siren flag, time in seconds. */
  update(speed, inCar, nearSea, siren, t) {
    if (!this.enabled) return;
    const now = this.ctx.currentTime;
    const rpm = inCar ? 0.5 + Math.min(1, Math.abs(speed) / 35) : 0.3;
    this.engine.frequency.setTargetAtTime(40 + rpm * 110, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(300 + rpm * 900, now, 0.1);
    this.engineGain.gain.setTargetAtTime(inCar ? 0.08 + rpm * 0.05 : 0, now, 0.1);
    this.seaGain.gain.setTargetAtTime(0.02 + nearSea * 0.22 * (0.7 + 0.3 * Math.sin(t * 0.6)), now, 0.3);
    this.sirenGain.gain.setTargetAtTime(siren ? 0.03 : 0, now, 0.05);
    this.siren.frequency.setTargetAtTime(siren ? 600 + 300 * Math.sin(t * 3) : 0, now, 0.05);
  }

  /** Short horn or pickup beep. */
  beep(freq = 420, dur = 0.35, type = 'square') {
    if (!this.enabled) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g).connect(this.master);
    o.start(now);
    o.stop(now + dur + 0.05);
  }

  /** Crash thump. */
  crash() {
    if (!this.enabled) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, now);
    o.frequency.exponentialRampToValueAtTime(30, now + 0.4);
    g.gain.setValueAtTime(0.5, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    o.connect(g).connect(this.master);
    o.start(now);
    o.stop(now + 0.5);
  }
}
