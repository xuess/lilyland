import { speechHash } from './speech-hash.js';

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);

export { speechHash };

// Gentle, generative music. All sounds are synthesized, so the park needs no audio files.
const TRACKS = {
  title: {
    bpm: 74,
    prog: [
      [60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67],
    ],
    bass: [48, 45, 41, 43],
    scale: [60, 62, 64, 67, 69, 72, 74, 76],
    lead: 'bell',
    motifs: [
      [0, null, 2, null, 4, null, 2, null],
      [4, null, 3, null, 2, null, null, null],
      [0, null, 2, 3, 4, null, 5, null],
      [5, null, 4, null, 2, null, 0, null],
    ],
    arp: false,
    padGain: 0.045,
    leadGain: 0.055,
    percussion: false,
    birds: true,
  },
  hub: {
    bpm: 86,
    prog: [
      [62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 69],
    ],
    bass: [50, 47, 43, 45],
    scale: [62, 64, 66, 69, 71, 74, 76, 78],
    lead: 'marimba',
    motifs: [
      [0, null, 2, 4, null, 4, 2, null],
      [2, null, 4, null, 5, 4, null, null],
      [4, 4, null, 2, 0, null, 2, null],
      [2, null, 0, null, null, 2, 4, null],
    ],
    arp: true,
    padGain: 0.034,
    leadGain: 0.06,
    percussion: 'light',
    birds: true,
  },
  treasure: {
    bpm: 64,
    prog: [
      [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62],
    ],
    bass: [45, 41, 43, 40],
    scale: [57, 60, 62, 64, 67, 69, 72, 74],
    lead: 'bell',
    motifs: [
      [0, null, null, 4, null, null, 2, null],
      [4, null, 2, null, null, 0, null, null],
      [2, null, null, 4, 5, null, 4, null],
      [4, null, 2, null, null, null, null, null],
    ],
    arp: false,
    padGain: 0.05,
    leadGain: 0.04,
    percussion: false,
    crickets: true,
  },
  starlight: {
    bpm: 70,
    prog: [
      [60, 64, 67, 72], [57, 60, 64, 67], [53, 57, 60, 65], [55, 59, 62, 67],
    ],
    bass: [48, 45, 41, 43],
    scale: [72, 74, 76, 79, 81, 84, 86, 88],
    lead: 'bell',
    motifs: [
      [0, null, 2, null, 4, null, null, null],
      [4, null, 3, null, 2, null, null, null],
      [0, null, 2, 4, null, 5, null, null],
      [5, null, 4, null, 2, null, 0, null],
    ],
    arp: false,
    padGain: 0.052,
    leadGain: 0.038,
    percussion: false,
    crickets: true,
  },
  paint: {
    bpm: 88,
    prog: [
      [60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65],
    ],
    bass: [48, 43, 45, 41],
    scale: [60, 62, 64, 67, 69, 72, 74, 76],
    lead: 'pluck',
    motifs: [
      [0, 2, null, 4, 2, null, 4, null],
      [4, null, 2, null, 0, null, 2, null],
      [2, 4, 5, null, 4, null, 2, null],
      [0, null, 2, null, 4, 2, null, null],
    ],
    arp: true,
    padGain: 0.03,
    leadGain: 0.05,
    percussion: 'light',
    birds: true,
  },
  puzzle: {
    bpm: 82,
    prog: [
      [62, 65, 69, 72], [60, 64, 67, 72], [57, 60, 64, 67], [59, 62, 66, 69],
    ],
    bass: [50, 48, 45, 47],
    scale: [62, 64, 65, 67, 69, 72, 74, 76],
    lead: 'marimba',
    motifs: [
      [0, null, 2, null, 4, null, 2, null],
      [2, 4, null, 5, null, 4, null, null],
      [4, null, 2, 0, null, 2, null, null],
      [0, null, null, 2, null, 4, 5, null],
    ],
    arp: false,
    padGain: 0.038,
    leadGain: 0.06,
    percussion: 'soft',
  },
  build: {
    bpm: 78,
    prog: [
      [62, 66, 69, 74], [59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69],
    ],
    bass: [50, 47, 43, 45],
    scale: [62, 66, 69, 71, 74, 78, 81, 83],
    lead: 'pluck',
    motifs: [
      [0, null, 2, null, 4, null, 2, null],
      [2, null, 4, null, 2, 0, null, null],
      [0, 2, 4, null, 6, null, 4, null],
      [2, null, null, 0, null, 2, null, null],
    ],
    arp: true,
    padGain: 0.04,
    leadGain: 0.045,
    percussion: 'light',
    birds: true,
  },
  race: {
    bpm: 132,
    prog: [
      [57, 61, 64, 69], [57, 61, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67],
    ],
    bass: [45, 45, 41, 43],
    scale: [57, 59, 61, 64, 66, 69, 71, 73],
    lead: 'pluck',
    motifs: [
      [0, 2, 4, 2, 0, 2, 4, 5],
      [4, null, 2, null, 0, 2, 4, null],
      [5, 4, 2, 4, 0, null, 2, null],
      [0, 0, 2, 4, 5, 4, 2, null],
    ],
    arp: true,
    padGain: 0.022,
    leadGain: 0.05,
    percussion: 'full',
  },
};

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.ready = false;
    this.settings = { music: true, sfx: true, speech: true };
    this.track = null;
    this.pendingTrack = null;
    this.musicName = null;
    this.timer = null;
    this.noiseBuffer = null;
    this.speechTimeout = null;
    this._unlockHandler = null;
    this.speechRestoreTimer = null;
    this.trackBus = null;
    this.trackGainValue = 0.8;
    this.lastSpeech = null;
    this.voices = [];
    // Narration clip cache: fingerprint -> decoded AudioBuffer / raw bytes.
    this.narrationBuffers = new Map();
    this.narrationRaw = new Map();
    this.narrationFetches = new Map();
    this.narrationMissing = new Set();
    this.narrationToken = 0;
    this.narrationSource = null;
    if ('speechSynthesis' in window) {
      const refresh = () => {
        try { this.voices = window.speechSynthesis.getVoices() || []; } catch (e) { /* ignore */ }
      };
      refresh();
      try {
        window.speechSynthesis.addEventListener('voiceschanged', refresh);
      } catch (e) {
        window.speechSynthesis.onvoiceschanged = refresh;
      }
      setTimeout(refresh, 600);
    }
  }

  bindSettings(settings) {
    this.settings = settings;
    if (this.ready) this.applySettings();
  }

  applySettings() {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    this.musicMaster.gain.setTargetAtTime(this.settings.music ? 0.9 : 0, now, 0.08);
    this.sfxMaster.gain.setTargetAtTime(this.settings.sfx ? 1 : 0, now, 0.04);
    if (!this.settings.music) {
      if (this.trackBus) this.trackBus.gain.setTargetAtTime(0, now, 0.1);
    } else if (this.trackBus && this.musicName) {
      this.trackBus.gain.setTargetAtTime(this.trackGainValue, now, 0.15);
    }
    if (!this.settings.speech) this.cancelSpeech();
  }

  installUnlock() {
    if (this._unlockHandler) return;
    this._unlockHandler = () => {
      this.unlock();
      window.removeEventListener('pointerdown', this._unlockHandler);
      window.removeEventListener('keydown', this._unlockHandler);
      window.removeEventListener('touchstart', this._unlockHandler);
      this._unlockHandler = null;
    };
    window.addEventListener('pointerdown', this._unlockHandler, { once: false, passive: true });
    window.addEventListener('keydown', this._unlockHandler, { once: false });
    window.addEventListener('touchstart', this._unlockHandler, { once: false, passive: true });
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch (err) {
        console.warn('WebAudio unavailable', err);
        return;
      }
      this._buildGraph();
    }
    this.ctx.resume().catch(() => {});
    this.unlocked = true;
    if (this.pendingTrack) {
      const p = this.pendingTrack;
      this.pendingTrack = null;
      this.playMusic(p);
    }
  }

  _buildGraph() {
    const ctx = this.ctx;
    const master = ctx.createGain();
    master.gain.value = 0.92;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 24;
    comp.ratio.value = 3;
    comp.attack.value = 0.005;
    comp.release.value = 0.24;
    master.connect(comp);
    comp.connect(ctx.destination);

    const musicMaster = ctx.createGain();
    musicMaster.gain.value = this.settings.music ? 0.9 : 0;
    musicMaster.connect(master);

    const sfxMaster = ctx.createGain();
    sfxMaster.gain.value = this.settings.sfx ? 1 : 0;
    sfxMaster.connect(master);

    // A soft, generated hall for music and magical effects.
    const convolver = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.3);
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * 0.55;
      }
    }
    convolver.buffer = impulse;
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.34;
    convolver.connect(reverbGain);
    reverbGain.connect(master);

    this.master = master;
    this.musicMaster = musicMaster;
    this.sfxMaster = sfxMaster;
    this.convolver = convolver;

    // Pre-recorded narration plays on its own bus so it stays audible at a
    // comfortable level regardless of the music/sfx switches.
    const narrationBus = ctx.createGain();
    narrationBus.gain.value = 1;
    narrationBus.connect(master);
    this.narrationBus = narrationBus;

    // Shared noise buffer for percussion & water.
    const nlen = Math.floor(ctx.sampleRate * 1.6);
    const noise = ctx.createBuffer(1, nlen, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1;
    this.noiseBuffer = noise;
    this.ready = true;
  }

  // ---------- primitives ----------
  _connect(node, bus, send = 0) {
    if (send > 0) {
      const g = this.ctx.createGain();
      g.gain.value = send;
      node.connect(g);
      g.connect(this.convolver);
    }
    node.connect(bus || this.sfxMaster);
  }

  tone({
    freq = 440, type = 'sine', time = null, dur = 0.25, gain = 0.1,
    attack = 0.008, release = 0.08, bus = null, send = 0.08,
    slide = null, filter = null, pan = 0, detune = 0,
  } = {}) {
    if (!this.ready) return null;
    const ctx = this.ctx;
    const t = time ?? ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (detune) osc.detune.value = detune;
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur * 0.92);
    const g = ctx.createGain();
    const peak = Math.max(0.0001, gain);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
    let last = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter.type || 'lowpass';
      f.frequency.value = filter.freq || 1200;
      f.Q.value = filter.q || 0.8;
      last.connect(f);
      last = f;
    }
    if (pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      last.connect(g);
      g.connect(p);
      this._connect(p, bus, send);
    } else {
      last.connect(g);
      this._connect(g, bus, send);
    }
    osc.start(t);
    osc.stop(t + attack + dur + 0.05);
    return osc;
  }

  pad(freq, time, dur, gain, bus, send = 0.24) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gain, time + Math.min(0.9, dur * 0.3));
    g.gain.setValueAtTime(gain, time + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1500;
    f.Q.value = 0.4;
    g.connect(f);
    this._connect(f, bus, send);
    for (const det of [-6, 5]) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = freq;
      o.detune.value = det;
      const vg = ctx.createGain();
      vg.gain.value = 0.5;
      o.connect(vg);
      vg.connect(g);
      o.start(time);
      o.stop(time + dur + 0.1);
    }
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = freq / 2;
    const sg = ctx.createGain();
    sg.gain.value = 0.35;
    sub.connect(sg);
    sg.connect(g);
    sub.start(time);
    sub.stop(time + dur + 0.1);
  }

  instrument(kind, freq, time, dur, gain, bus) {
    if (!this.ready) return;
    if (kind === 'marimba') {
      this.tone({ freq, type: 'sine', time, dur: dur * 0.8, gain, attack: 0.004, release: 0.03, bus, send: 0.14 });
      this.tone({ freq: freq * 3.93, type: 'sine', time, dur: dur * 0.22, gain: gain * 0.24, attack: 0.002, bus, send: 0.1 });
      this.tone({ freq: freq * 9.6, type: 'sine', time, dur: dur * 0.1, gain: gain * 0.08, attack: 0.001, bus, send: 0.05 });
    } else if (kind === 'bell') {
      this.tone({ freq, type: 'sine', time, dur, gain, attack: 0.006, bus, send: 0.4 });
      this.tone({ freq: freq * 2.7, type: 'sine', time, dur: dur * 0.65, gain: gain * 0.24, attack: 0.004, bus, send: 0.35 });
      this.tone({ freq: freq * 5.2, type: 'sine', time, dur: dur * 0.3, gain: gain * 0.08, attack: 0.002, bus, send: 0.3 });
    } else if (kind === 'pluck') {
      this.tone({ freq, type: 'triangle', time, dur: dur * 0.9, gain, attack: 0.004, release: 0.05, bus, send: 0.16 });
      this.tone({ freq: freq * 2, type: 'sine', time, dur: dur * 0.4, gain: gain * 0.16, attack: 0.003, bus, send: 0.12 });
    } else if (kind === 'flute') {
      this.tone({ freq, type: 'sine', time, dur, gain, attack: 0.09, release: 0.2, bus, send: 0.3 });
      this.tone({ freq: freq * 2, type: 'sine', time, dur: dur * 0.7, gain: gain * 0.1, attack: 0.1, bus, send: 0.2 });
    } else {
      this.tone({ freq, type: 'sine', time, dur, gain, bus, send: 0.2 });
    }
  }

  noise(time, dur, gain, bus, { freq = 2400, q = 0.8, type = 'highpass', send = 0.05 } = {}) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gain, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(f);
    f.connect(g);
    this._connect(g, bus, send);
    src.start(time);
    src.stop(time + dur + 0.05);
  }

  kick(time, bus, gain = 0.17) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, time);
    o.frequency.exponentialRampToValueAtTime(44, time + 0.16);
    g.gain.setValueAtTime(gain, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.26);
    o.connect(g);
    this._connect(g, bus, 0.04);
    o.start(time);
    o.stop(time + 0.3);
  }

  // ---------- music ----------
  playMusic(name, { fade = 0.6 } = {}) {
    if (!TRACKS[name]) return;
    if (!this.ready) {
      this.pendingTrack = name;
      this.installUnlock();
      return;
    }
    if (!this.unlocked) {
      this.pendingTrack = name;
      this.installUnlock();
      return;
    }
    if (this.musicName === name && this.track) {
      if (this.settings.music && this.trackBus) this.trackBus.gain.setTargetAtTime(this.trackGainValue, this.ctx.currentTime, 0.1);
      return;
    }
    this._stopTrack(fade);
    this.musicName = name;
    const ctx = this.ctx;
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(this.musicMaster);
    bus.gain.setTargetAtTime(this.settings.music ? this.trackGainValue : 0, ctx.currentTime, fade * 0.4);
    this.trackBus = bus;
    const def = TRACKS[name];
    this.track = {
      def,
      bus,
      bar: 0,
      beatDur: 60 / def.bpm,
      barDur: (60 / def.bpm) * 4,
      nextBar: ctx.currentTime + 0.12,
      started: ctx.currentTime,
    };
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => this._scheduleMusic(), 160);
    this._scheduleMusic();
  }

  _stopTrack(fade = 0.4) {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.trackBus) {
      const old = this.trackBus;
      const now = this.ctx ? this.ctx.currentTime : 0;
      old.gain.cancelScheduledValues(now);
      old.gain.setValueAtTime(Math.max(0.0001, old.gain.value), now);
      old.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.1, fade));
      setTimeout(() => {
        try { old.disconnect(); } catch (e) { /* ignore */ }
      }, (fade + 0.3) * 1000);
    }
    this.track = null;
    this.trackBus = null;
    this.musicName = null;
  }

  stopMusic(fade = 0.5) {
    this.pendingTrack = null;
    this._stopTrack(fade);
  }

  _scheduleMusic() {
    if (!this.track || !this.ready) return;
    const tr = this.track;
    const def = tr.def;
    const ctx = this.ctx;
    if (tr.nextBar < ctx.currentTime - 1.5) {
      tr.nextBar = ctx.currentTime + 0.08;
    }
    let guard = 0;
    while (tr.nextBar < ctx.currentTime + 0.75 && guard++ < 8) {
      this._scheduleBar(tr, tr.bar, tr.nextBar);
      tr.bar += 1;
      tr.nextBar += tr.barDur;
    }
  }

  _scheduleBar(tr, barIndex, time) {
    const def = tr.def;
    const bus = tr.bus;
    const beat = tr.beatDur;
    const barDur = tr.barDur;
    const progIdx = barIndex % def.prog.length;
    const chord = def.prog[progIdx];
    const root = def.bass[progIdx];
    const seed = barIndex % def.motifs.length;

    // Warm pad.
    if (def.padGain > 0) {
      for (let i = 0; i < 3; i++) {
        this.pad(midi(chord[i] + 12), time + i * 0.012, barDur * 0.99, def.padGain / 3, bus, 0.2);
      }
    }
    // Bass.
    this.tone({ freq: midi(root), type: 'sine', time, dur: beat * 1.5, gain: 0.11, attack: 0.015, bus, send: 0.05 });
    this.tone({ freq: midi(root + 7), type: 'sine', time: time + beat * 2, dur: beat * 1.2, gain: 0.065, attack: 0.015, bus, send: 0.04 });
    if (barIndex % 2 === 1) {
      this.tone({ freq: midi(root + 12), type: 'triangle', time: time + beat * 3.25, dur: beat * 0.55, gain: 0.04, attack: 0.005, bus, send: 0.08 });
    }

    // Gentle arpeggio.
    if (def.arp) {
      const steps = [0, 1, 2, 3, 2, 1, 2, 3];
      for (let i = 0; i < 8; i++) {
        if (i === 3 && barIndex % 4 === 1) continue;
        const note = chord[steps[i] % chord.length] + 24;
        this.instrument(i % 2 === 0 ? 'marimba' : 'pluck', midi(note), time + i * beat * 0.5, beat * 0.5, 0.018, bus);
      }
    }

    // Melody motif.
    const motif = def.motifs[seed];
    const instr = def.lead || 'marimba';
    for (let i = 0; i < motif.length; i++) {
      const step = motif[i];
      if (step === null || step === undefined) continue;
      const scale = def.scale;
      const note = scale[step % scale.length] + 12;
      const t = time + i * (barDur / motif.length);
      this.instrument(instr, midi(note), t, barDur / motif.length * 1.9, def.leadGain, bus);
      if (instr === 'bell' && i % 4 === 0) {
        this.instrument('bell', midi(note + 12), t + barDur / motif.length * 0.5, 1.2, def.leadGain * 0.4, bus);
      }
    }

    // A little sparkle every fourth bar.
    if (barIndex % 4 === 3) {
      const high = def.scale[4] + 24;
      this.instrument('bell', midi(high), time + beat * 3, 1.4, 0.026, bus);
    }

    // Percussion.
    const perc = def.percussion;
    if (perc) {
      const full = perc === 'full';
      const light = perc === 'light';
      this.kick(time, bus, full ? 0.2 : 0.12);
      this.kick(time + beat * 2, bus, full ? 0.16 : 0.08);
      if (full) this.kick(time + beat * 3.5, bus, 0.1);
      for (let i = 0; i < 8; i++) {
        if (i % 2 === 1 || light) {
          this.noise(time + i * beat * 0.5, 0.045, full ? 0.032 : 0.016, bus, { freq: full ? 6500 : 5200, type: 'highpass', send: 0.02 });
        }
      }
      if (full) {
        this.noise(time + beat, 0.14, 0.05, bus, { freq: 1800, type: 'bandpass', q: 0.9, send: 0.06 });
        this.noise(time + beat * 3, 0.14, 0.06, bus, { freq: 1800, type: 'bandpass', q: 0.9, send: 0.06 });
      }
      if (perc === 'soft') {
        this.noise(time + beat * 2.5, 0.2, 0.014, bus, { freq: 900, type: 'bandpass', q: 1.2, send: 0.08 });
      }
    }

    // Ambience.
    if (def.birds && barIndex % 4 === 1) {
      const base = 2200 + Math.random() * 900;
      this.tone({ freq: base, type: 'sine', time: time + beat * 1.2, dur: 0.09, gain: 0.012, slide: base * 1.35, bus, send: 0.25 });
      this.tone({ freq: base * 1.2, type: 'sine', time: time + beat * 1.44, dur: 0.1, gain: 0.009, slide: base * 1.6, bus, send: 0.25 });
    }
    if (def.crickets && barIndex % 2 === 0) {
      for (let i = 0; i < 3; i++) {
        this.tone({ freq: 4200 + Math.random() * 300, type: 'sine', time: time + beat * (2.6 + i * 0.14), dur: 0.035, gain: 0.008, bus, send: 0.2 });
      }
    }
  }

  // ---------- one-shots ----------
  sfx(name, opts = {}) {
    if (!this.ready || !this.settings.sfx) {
      if (!this.ready) this.installUnlock();
      return;
    }
    const t = this.ctx.currentTime + (opts.delay || 0);
    const bus = this.sfxMaster;
    switch (name) {
      case 'tap':
        this.tone({ freq: 780, type: 'sine', time: t, dur: 0.07, gain: 0.09, slide: 1080, bus, send: 0.1 });
        break;
      case 'pop':
        this.tone({ freq: 520, type: 'sine', time: t, dur: 0.09, gain: 0.12, slide: 920, bus, send: 0.12 });
        this.tone({ freq: 1300, type: 'triangle', time: t + 0.015, dur: 0.05, gain: 0.03, slide: 1700, bus, send: 0.15 });
        break;
      case 'correct':
        [0, 4, 7].forEach((n, i) => {
          this.instrument('marimba', midi(72 + n), t + i * 0.075, 0.35, 0.1, bus);
        });
        break;
      case 'wrong':
        this.tone({ freq: 330, type: 'triangle', time: t, dur: 0.16, gain: 0.07, slide: 250, bus, send: 0.1 });
        this.tone({ freq: 280, type: 'sine', time: t + 0.06, dur: 0.12, gain: 0.045, slide: 220, bus, send: 0.1 });
        break;
      case 'star':
        [0, 4, 7, 12, 16].forEach((n, i) => {
          this.instrument('bell', midi(72 + n), t + i * 0.085, 1.2, 0.075, bus);
        });
        this.noise(t, 0.7, 0.018, bus, { freq: 6000, type: 'highpass', send: 0.4 });
        break;
      case 'sparkle':
        for (let i = 0; i < 5; i++) {
          this.instrument('bell', midi(84 + [0, 2, 4, 7, 9][i]), t + i * 0.045, 0.4, 0.022, bus);
        }
        break;
      case 'chime':
        this.instrument('bell', opts.freq || midi(84), t, 1.6, 0.06, bus);
        this.instrument('bell', (opts.freq || midi(84)) * 1.5, t + 0.06, 1.2, 0.025, bus);
        break;
      case 'splash':
        this.noise(t, 0.4, 0.13, bus, { freq: 900, type: 'lowpass', send: 0.2 });
        this.noise(t + 0.02, 0.2, 0.07, bus, { freq: 2600, type: 'highpass', send: 0.2 });
        for (let i = 0; i < 3; i++) {
          this.tone({ freq: 1400 + Math.random() * 700, type: 'sine', time: t + 0.05 + i * 0.06, dur: 0.05, gain: 0.018, slide: 2600, bus, send: 0.2 });
        }
        break;
      case 'whoosh':
        this.noise(t, 0.5, 0.06, bus, { freq: 500, type: 'bandpass', q: 0.5, send: 0.1 });
        break;
      case 'boing':
        this.tone({ freq: 180, type: 'triangle', time: t, dur: 0.35, gain: 0.1, slide: 620, attack: 0.005, bus, send: 0.12 });
        this.tone({ freq: 620, type: 'sine', time: t + 0.28, dur: 0.2, gain: 0.05, slide: 260, bus, send: 0.12 });
        break;
      case 'step':
        this.noise(t, 0.035, 0.014, bus, { freq: 1200, type: 'bandpass', q: 1.4, send: 0 });
        break;
      case 'snap':
        this.tone({ freq: 1500, type: 'triangle', time: t, dur: 0.05, gain: 0.06, slide: 900, bus, send: 0.06 });
        this.noise(t, 0.03, 0.02, bus, { freq: 2600, type: 'highpass', send: 0.03 });
        break;
      case 'bloom':
        [0, 3, 7, 10, 12].forEach((n, i) => {
          this.instrument('pluck', midi(72 + n), t + i * 0.055, 0.6, 0.05, bus);
        });
        break;
      case 'collect':
        this.tone({ freq: midi(88), type: 'sine', time: t, dur: 0.09, gain: 0.075, slide: midi(95), bus, send: 0.3 });
        this.tone({ freq: midi(95), type: 'sine', time: t + 0.06, dur: 0.16, gain: 0.04, bus, send: 0.3 });
        break;
      case 'giggle':
        for (let i = 0; i < 4; i++) {
          this.tone({ freq: 700 + i * 80, type: 'sine', time: t + i * 0.07, dur: 0.06, gain: 0.028, slide: 900 + i * 80, bus, send: 0.1 });
        }
        break;
      case 'countdown':
        this.instrument('marimba', midi(opts.note || 72), t, 0.35, 0.08, bus);
        break;
      case 'fanfare':
        [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => {
          this.instrument('marimba', midi(67 + n), t + i * 0.11, 0.7, 0.075, bus);
        });
        this.noise(t, 1, 0.02, bus, { freq: 5000, type: 'highpass', send: 0.3 });
        break;
      case 'camera':
        this.noise(t, 0.08, 0.07, bus, { freq: 2200, type: 'highpass', send: 0.05 });
        this.tone({ freq: 1800, type: 'sine', time: t + 0.04, dur: 0.04, gain: 0.025, bus });
        break;
      case 'dig':
        this.noise(t, 0.22, 0.08, bus, { freq: 380, type: 'lowpass', send: 0.04 });
        break;
      case 'paint':
        this.tone({ freq: opts.freq || 620, type: 'sine', time: t, dur: 0.08, gain: 0.018, slide: (opts.freq || 620) * 1.3, bus, send: 0.1 });
        break;
      case 'squeak':
        this.tone({ freq: 1200, type: 'sine', time: t, dur: 0.09, gain: 0.05, slide: 1800, bus, send: 0.15 });
        this.tone({ freq: 1800, type: 'sine', time: t + 0.08, dur: 0.07, gain: 0.03, slide: 1200, bus, send: 0.15 });
        break;
      case 'firework':
        this.kick(t, bus, 0.1);
        this.noise(t, 0.7, 0.045, bus, { freq: 1200, type: 'bandpass', q: 0.4, send: 0.4 });
        for (let i = 0; i < 6; i++) {
          this.tone({ freq: 1800 + Math.random() * 2200, type: 'sine', time: t + 0.1 + Math.random() * 0.3, dur: 0.05, gain: 0.012, bus, send: 0.3 });
        }
        break;
      default:
        this.tone({ freq: 660, type: 'sine', time: t, dur: 0.1, gain: 0.06, bus });
    }
  }

  // ---------- speech ----------
  // Prefer a Mandarin voice. iPadOS may default to a Cantonese (zh-HK) voice,
  // which would read our Mandarin lines with a very different pronunciation.
  // This is only the fallback: pre-recorded character narration plays first
  // whenever a clip exists for the exact text (see narrate()).
  pickMandarinVoice(voices) {
    const list = (voices && voices.length ? voices : this.voices) || [];
    const isCantonese = (v) =>
      /yue|zh[-_]HK|zh[-_]Hant[-_]HK/i.test(v.lang || '') ||
      /cantonese|sin[-_ ]?ji|粤|粵/i.test(v.name || '');
    const mandarin = list.filter(v => /^zh/i.test(v.lang || '') && !isCantonese(v));
    const preferred = mandarin.find(v => /zh[-_]CN/i.test(v.lang))
      || mandarin.find(v => /zh[-_]Hans/i.test(v.lang))
      || mandarin.find(v => /zh[-_]SG/i.test(v.lang))
      || mandarin.find(v => /zh[-_]TW|zh[-_]Hant/i.test(v.lang))
      || mandarin.find(v => /mandarin|putonghua|普通话/i.test((v.name || '') + ' ' + (v.lang || '')));
    if (preferred) return preferred;
    // voices with an unusual lang field but a known Mandarin name
    return list.find(v => !isCantonese(v) && /mandarin|putonghua|普通话|ting[-_ ]?ting|婷婷|mei[-_ ]?jia|美嘉/i.test((v.name || '') + ' ' + (v.lang || ''))) || null;
  }

  duckMusicForSpeech() {
    // Professional narration mixing: dip the generative music while a
    // character talks so small ears never have to fight the melody.
    if (!this.ready || !this.settings.music) return;
    const now = this.ctx.currentTime;
    this.musicMaster.gain.cancelScheduledValues(now);
    this.musicMaster.gain.setTargetAtTime(0.3, now, 0.22);
  }

  restoreMusicAfterSpeech() {
    if (!this.ready || !this.settings.music) return;
    const now = this.ctx.currentTime;
    this.musicMaster.gain.cancelScheduledValues(now);
    this.musicMaster.gain.setTargetAtTime(0.9, now, 0.45);
  }

  speak(text, extra = {}) {
    if (!this.settings.speech || !('speechSynthesis' in window)) return;
    this.lastSpeech = { text, extra };
    const go = () => {
      try {
        const u = new SpeechSynthesisUtterance(text);
        const voice = this.pickMandarinVoice();
        u.lang = voice?.lang || 'zh-CN';
        if (voice) u.voice = voice;
        u.rate = extra.rate || 0.94;
        u.pitch = extra.pitch || 1.22;
        u.volume = 0.95;
        const done = () => { this.speechRestoreTimer = null; this.restoreMusicAfterSpeech(); };
        u.onend = done;
        u.onerror = done;
        window.speechSynthesis.speak(u);
        this.duckMusicForSpeech();
        // Some engines never fire onend; restore from an estimate instead.
        clearTimeout(this.speechRestoreTimer);
        const estMs = Math.max(3000, (text || '').length * 340);
        this.speechRestoreTimer = setTimeout(done, estMs);
      } catch (err) { /* speech is a bonus, never fatal */ }
    };
    clearTimeout(this.speechTimeout);
    this.speechTimeout = setTimeout(go, 70);
  }

  // ---------- pre-recorded narration ----------
  narrationFile(character, hash) {
    // Character-qualified: the same words said by different friends are
    // different recordings ("欢迎回来" is recorded once per voice).
    return `${character}_${hash}.mp3`;
  }

  fetchNarration(character, hash) {
    const key = `${character}:${hash}`;
    if (this.narrationFetches.has(key)) return this.narrationFetches.get(key);
    if (this.narrationMissing.has(key)) return Promise.resolve(null);
    const p = fetch(new URL(`narration/${this.narrationFile(character, hash)}`, document.baseURI))
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null)
      .then((raw) => {
        this.narrationFetches.delete(key);
        if (!raw) {
          this.narrationMissing.add(key);
          return null;
        }
        this.narrationRaw.set(key, raw);
        return raw;
      });
    this.narrationFetches.set(key, p);
    return p;
  }

  async decodeNarration(character, hash) {
    const key = `${character}:${hash}`;
    if (this.narrationBuffers.has(key)) return this.narrationBuffers.get(key);
    if (!this.ctx || !this.ready) return null;
    const raw = this.narrationRaw.get(key);
    if (!raw) return null;
    try {
      const buf = await this.ctx.decodeAudioData(raw.slice(0));
      this.narrationBuffers.set(key, buf);
      return buf;
    } catch (e) {
      // Undecodable clip (rare on old WebAudio builds): use the TTS fallback.
      return null;
    }
  }

  // Speak with the character's recorded voice when a clip exists for this
  // exact text; otherwise fall back to the browser voice (see speak()).
  async narrate(text, extra = {}) {
    if (!this.settings.speech || !text) return;
    // Stop any current line but keep the music dipped: the next line ducks
    // again right away, so restoring here would cause a small swell.
    this.cancelSpeech(false);
    this.lastSpeech = { text, extra };
    const token = ++this.narrationToken;
    const character = extra.character || 'narrator';
    const hash = speechHash(text);
    const key = `${character}:${hash}`;
    let buf = this.narrationBuffers.get(key);
    if (!buf && !this.narrationMissing.has(key)) {
      const raw = this.narrationRaw.get(key) || await this.fetchNarration(character, hash);
      if (token !== this.narrationToken) return; // superseded by a newer line
      if (raw) {
        buf = await this.decodeNarration(character, hash);
        if (token !== this.narrationToken) return;
      }
    }
    if (!buf) {
      this.speak(text, extra);
      return;
    }
    this.playNarration(buf);
  }

  playNarration(buf) {
    if (!this.ready || !this.ctx) return;
    this.duckMusicForSpeech();
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.narrationBus);
    this.narrationSource = src;
    src.onended = () => {
      if (this.narrationSource !== src) return;
      this.narrationSource = null;
      this.restoreMusicAfterSpeech();
    };
    try {
      src.start();
    } catch (e) {
      this.narrationSource = null;
      this.restoreMusicAfterSpeech();
    }
  }

  // Warm the cache for a whole screen: fetch (and decode when possible) all
  // clips that screen may say, so the first tap already sounds instantly.
  // Items are {text, character} pairs (from narrationTextsFor) or raw strings.
  async preloadNarration(items) {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      const text = typeof item === 'string' ? item : item?.text;
      const character = (item && typeof item === 'object' && item.character) || 'narrator';
      if (!text) continue;
      const hash = speechHash(text);
      const key = `${character}:${hash}`;
      if (this.narrationBuffers.has(key) || this.narrationRaw.has(key) || this.narrationMissing.has(key)) continue;
      try {
        const raw = await this.fetchNarration(character, hash);
        if (raw && this.ready) await this.decodeNarration(character, hash);
      } catch (e) { /* preloading is best-effort */ }
    }
  }

  replaySpeech() {
    if (!this.lastSpeech) return;
    const { text, extra } = this.lastSpeech;
    this.lastSpeech = null;
    this.narrate(text, extra);
  }

  cancelNarration() {
    this.narrationToken++;
    if (this.narrationSource) {
      const src = this.narrationSource;
      this.narrationSource = null;
      src.onended = null;
      try { src.stop(); } catch (e) { /* ignore */ }
    }
  }

  cancelSpeech(restoreMusic = true) {
    clearTimeout(this.speechTimeout);
    this.speechTimeout = null;
    clearTimeout(this.speechRestoreTimer);
    this.speechRestoreTimer = null;
    this.cancelNarration();
    if (restoreMusic) this.restoreMusicAfterSpeech();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    }
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    this.cancelSpeech();
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setSpeech(on) {
    this.settings.speech = on;
    if (!on) this.cancelSpeech();
  }

  setMusic(on) {
    this.settings.music = on;
    this.applySettings();
    if (on && this.musicName === null && this.pendingTrack === null) {
      // A screen can ask for its track again after being unmuted.
    }
  }

  setSfx(on) {
    this.settings.sfx = on;
    this.applySettings();
  }

  time() {
    return this.ctx ? this.ctx.currentTime : 0;
  }
}

export const audio = new AudioEngine();
export { TRACKS };
