import * as THREE from 'three';
import { MiniGame } from './base.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { icon, starSvg } from '../core/icons.js';
import { pickNarration } from '../core/narration.js';
import { createCharacter, CHARACTERS } from '../core/characters.js';
import {
  createSky, createLights, createIsland, createGrassField, createFlowerField,
  makeHeroFlower, makeMushroom, makeBunting, createLantern, createPollen,
  createButterflies, createFallingPetals, makeRock, mulberry32, createClouds,
} from '../core/scenery.js';
import { Sparkles, FloatingHearts } from '../core/particles.js';

const BPM = 100;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const INTRO_BARS = 1;
const CHART_BARS = 14;
const OUTRO_BARS = 2;
const TOTAL_BARS = INTRO_BARS + CHART_BARS + OUTRO_BARS;
const APPROACH = 2.1;
const LANE_COLORS = ['#ffc12f', '#ff8fb3', '#ff9a4b'];
const LANE_NOTES = [72, 76, 79]; // C, E, G
const PROG = [
  [60, 64, 67, 71], [55, 59, 62, 67], [57, 60, 64, 67], [53, 57, 60, 65],
];
const BASS = [48, 43, 45, 41];

const PATTERNS = [
  [0, -1, -1, -1, 1, -1, -1, -1],
  [2, -1, 1, -1, 0, -1, 1, -1],
  [0, -1, 1, -1, 2, -1, 1, -1],
  [0, 1, -1, 2, -1, 1, 0, -1],
  [2, 2, 1, -1, 0, 1, -1, 2],
  [0, -1, 2, -1, 1, -1, 2, 1],
  [0, 1, 2, -1, 0, 1, -1, 2],
  [2, -1, 1, -1, 0, 2, 1, -1],
];

// denser patterns for the "欢快" mode, introduced in the second half
const ENERGY_PATTERNS = [
  [0, 1, -1, 2, -1, 1, 0, 2],
  [2, -1, 1, 0, 1, -1, 2, -1],
  [0, -1, 2, 1, -1, 2, -1, 1],
  [1, 2, -1, 0, 2, -1, 1, -1],
];

const GOLD_BARS = [2, 6, 10, 14];

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class RhythmGame extends MiniGame {
  constructor(app) {
    super(app, 'rhythm');
    this.chart = [];
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hits = 0;
    this.perfects = 0;
    this.misses = 0;
    this.finishedSong = false;
    this.countdownValue = null;
    this.padEls = [];
    this.laneEls = [];
    this.floatingDrops = [];
    this.beatPulse = 0;
    this.audioTimer = null;
    this.scheduledBar = 0;
    this.songBus = null;
    this.started = false;
    this.difficulty = app.save.rhythmDifficulty === 'energy' ? 'energy' : 'easy';
    this.chartBars = 14;
    this.totalBars = TOTAL_BARS;
    this.goldenHits = 0;
    this.grade = 'C';
    this.stageTint = new THREE.Color('#ffd98a');
    this.stageTintTarget = new THREE.Color('#ffd98a');
    this.bloomStrength = 0.5;
    this.bloomThreshold = 0.82;
    this.exposure = 1.02;
  }

  async enter() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
    this.sky = createSky(this.scene, { phase: 'sunset', clouds: 10 });
    this.lights = createLights(this.scene, { shadow: true, shadowSize: (navigator.maxTouchPoints || 0) > 0 || window.innerWidth < 800 ? 1024 : 2048 });
    this.lights.apply(this.sky.current, 1);

    this.island = createIsland({ radius: 17, seed: 88 });
    this.scene.add(this.island.group);

    this.buildHoneyStage();

    this.grass = createGrassField({
      count: 800, radius: 15.5, seed: 89, y: 0.02,
      exclusions: [{ x: 0, z: 0, r: 4.8 }, { x: -5.5, z: -2, r: 2.2 }, { x: 5.4, z: -3, r: 2.2 }],
    });
    this.scene.add(this.grass.mesh);
    this.flowers = createFlowerField({
      count: 70, radius: 15, seed: 90, y: 0.03,
      exclusions: [{ x: 0, z: 0, r: 5 }],
    });
    this.scene.add(this.flowers.group);
    this.butterflies = createButterflies({ count: 5, center: [0, 2, -2], radius: 8, seed: 92, scale: 0.35 });
    this.scene.add(this.butterflies.group);
    this.pollen = createPollen({ count: 60, bounds: { x: 13, y: 5, z: 12 }, center: [0, 0, 0], seed: 93, size: 0.7, color: '#fff0ac' });
    this.scene.add(this.pollen.points);
    this.petals = createFallingPetals({ count: 18, bounds: { x: 13, y: 8, z: 12 }, seed: 94 });
    this.scene.add(this.petals.mesh);
    this.sparkles = new Sparkles({ max: 600, pixelRatio: this.app.pixelRatio });
    this.scene.add(this.sparkles.points);
    this.hearts = new FloatingHearts(this.scene);
    this.clouds = createClouds(5, { radius: 30, y: 9, seed: 95 });
    this.scene.add(this.clouds.group);

    this.buildUI();
    this.resize();
    this.introStarted = false;
    this.showIntro({
      kicker: 'SING WITH TIAN TIAN',
      description: '甜甜在蜜糖舞台上等你！<b>蜜糖会顺着藤蔓滑下来</b>，等它碰到花朵时，点一下花朵就行。没有失败，只要跟着音乐摇一摇。',
      tips: [
        { icon: 'music', text: '点一下花朵' },
        { icon: 'star', text: '金色蜜糖分更高' },
        { icon: 'heart', text: '没有失败，轻松玩' },
      ],
      extraHTML: `
        <div class="rhythm-level">
          <span class="rhythm-level-label">选择节奏</span>
          <button class="level-pill ${this.difficulty === 'easy' ? 'on' : ''}" data-diff="easy">🍯 轻轻摇</button>
          <button class="level-pill ${this.difficulty === 'energy' ? 'on' : ''}" data-diff="energy">⚡ 欢快跳</button>
        </div>`,
      starNote: '完成演奏，点亮一颗节奏星星',
      onStart: () => this.beginSong(),
      startLabel: '开始演奏',
    });
    if (this.introScrim) {
      this.introScrim.querySelectorAll('[data-diff]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.difficulty = btn.dataset.diff === 'energy' ? 'energy' : 'easy';
          this.introScrim.querySelectorAll('[data-diff]').forEach(b => b.classList.toggle('on', b === btn));
          audio.sfx('tap');
        });
      });
    }
  }

  buildHoneyStage() {
    const stage = new THREE.Group();
    const floorTex = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 512;
      const p = c.getContext('2d');
      p.fillStyle = '#f4ca6c';
      p.fillRect(0, 0, 512, 512);
      const g = p.createRadialGradient(256, 256, 30, 256, 256, 290);
      g.addColorStop(0, 'rgba(255,244,190,.65)');
      g.addColorStop(1, 'rgba(202,121,44,.18)');
      p.fillStyle = g;
      p.fillRect(0, 0, 512, 512);
      p.strokeStyle = 'rgba(173,102,31,.45)';
      p.lineWidth = 4;
      const r = 34;
      for (let row = -1; row < 10; row++) {
        for (let col = -1; col < 11; col++) {
          const x = col * r * 1.5 + (row % 2 ? r * 0.75 : 0);
          const y = row * r * 0.9;
          p.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = Math.PI / 6 + i / 6 * Math.PI * 2;
            if (i === 0) p.moveTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
            else p.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
          }
          p.closePath();
          p.stroke();
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    })();
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(4.3, 4.6, 0.28, 48),
      new THREE.MeshStandardMaterial({ color: '#b67f4b', roughness: 0.9 })
    );
    platform.position.y = 0.14;
    platform.receiveShadow = true;
    stage.add(platform);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4.28, 48),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.29;
    stage.add(floor);
    // honeycomb arch
    for (let i = 0; i < 3; i++) {
      const hexShape = new THREE.Shape();
      const rr = 1.25 - i * 0.07;
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k / 6) * Math.PI * 2;
        if (k === 0) hexShape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else hexShape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      hexShape.closePath();
      const hex = new THREE.Mesh(
        new THREE.ExtrudeGeometry(hexShape, { depth: 0.12, bevelEnabled: false }),
        new THREE.MeshStandardMaterial({ color: '#ffd267', roughness: 0.55, emissive: '#ffb83d', emissiveIntensity: 0.12 })
      );
      hex.position.set(-2.6 + i * 2.6, 3.0 + (i % 2) * 0.5, -4.2 + i * 0.1);
      hex.rotation.y = 0.1;
      hex.castShadow = true;
      stage.add(hex);
    }
    // sunflowers
    for (const [x, z, h] of [[-6.4, -1.8, 2.5], [6.2, -2.6, 2.8], [-4.7, 2.5, 1.7], [4.9, 2.0, 1.9]]) {
      const f = makeHeroFlower({ color: '#ffce4f', center: '#8d5b34', height: h, petals: 11, stem: '#6ba551', scale: 1.0 });
      f.position.set(x, 0, z);
      f.rotation.z = x > 0 ? -0.08 : 0.08;
      stage.add(f);
      f.userData.baseRot = f.rotation.z;
      this.floatingDrops.push(f);
    }
    // hanging hive
    const hive = new THREE.Group();
    hive.position.set(4.5, 3.0, -3.6);
    const hiveMat = new THREE.MeshStandardMaterial({ color: '#e9ac42', roughness: 0.6 });
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34 + i * 0.05, 0.14, 8, 20), hiveMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = i * 0.2;
      hive.add(ring);
    }
    const hiveTop = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), hiveMat);
    hiveTop.position.y = 1.0;
    hive.add(hiveTop);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 4), new THREE.MeshStandardMaterial({ color: '#7e5b40' }));
    rope.position.y = 2.1;
    hive.add(rope);
    stage.add(hive);
    // jars
    for (let i = 0; i < 4; i++) {
      const jar = new THREE.Group();
      jar.position.set(-3.4 + i * 0.5, 0.35, 2.7 - (i % 2) * 0.2);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.34, 10), new THREE.MeshStandardMaterial({ color: '#ffc54f', transparent: true, opacity: 0.9, roughness: 0.3 }));
      body.position.y = 0.17;
      jar.add(body);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 10), new THREE.MeshStandardMaterial({ color: '#8d6242', roughness: 0.8 }));
      lid.position.y = 0.36;
      jar.add(lid);
      stage.add(jar);
    }
    const bunting = makeBunting({ length: 5.5, colors: ['#ffd15c', '#ffa0b4', '#c7a6ee', '#a4d7e5'], seed: 4 });
    bunting.position.set(0, 4.0, -3.4);
    stage.add(bunting);
    this.stageGroup = stage;
    stage.position.set(0, 0, -0.5);
    this.scene.add(stage);

    this.dancer = createCharacter('tian', { scale: 1.9 });
    this.dancer.group.position.set(-3.7, 0.3, 1.2);
    this.dancer.group.rotation.y = 0.3;
    this.scene.add(this.dancer.group);

    // floating honey drops
    this.honeyDrops = [];
    for (let i = 0; i < 7; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.09 + (i % 3) * 0.03, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#ffd45b', emissive: '#ffb52e', emissiveIntensity: 0.9, roughness: 0.3 })
      );
      const a = (i / 7) * Math.PI * 2;
      drop.position.set(Math.cos(a) * (3.5 + (i % 3)), 1.0 + (i % 4) * 0.7, -1.5 + Math.sin(a) * 1.5);
      drop.userData = { baseY: drop.position.y, phase: i * 1.2, a };
      this.scene.add(drop);
      this.honeyDrops.push(drop);
    }

    this.stageLight = new THREE.PointLight('#ffcf77', 0.9, 11, 2);
    this.stageLight.position.set(0, 3.2, 1.5);
    this.scene.add(this.stageLight);
    this.padPositions = [
      new THREE.Vector3(-2.2, 0.5, 2.8),
      new THREE.Vector3(0, 0.5, 3.1),
      new THREE.Vector3(2.2, 0.5, 2.8),
    ];
  }

  buildUI() {
    const layer = this.mountLayer();
    layer.innerHTML = `
      ${this.header({ score: `<span class="honey-icon">${starSvg()}</span><b data-score>0</b>` })}
      <div class="rhythm-play" data-play>
        <div class="rhythm-progress"><span data-progress></span></div>
        <div class="combo-pill" data-combo><span>连击</span><b>0</b></div>
        <div class="rhythm-notes-area" data-notes-area>
          <div class="rhythm-lane"><div class="lane-glow"></div><div class="lane-line"></div><div class="lane-notes" data-lane-notes="0"></div></div>
          <div class="rhythm-lane"><div class="lane-glow"></div><div class="lane-line"></div><div class="lane-notes" data-lane-notes="1"></div></div>
          <div class="rhythm-lane"><div class="lane-glow"></div><div class="lane-line"></div><div class="lane-notes" data-lane-notes="2"></div></div>
          <div class="rhythm-hitline"></div>
          <div class="rhythm-judge" data-judge></div>
          <div class="rhythm-countdown" data-countdown></div>
        </div>
        <div class="rhythm-pads">
          ${[0, 1, 2].map(i => `<button class="rhythm-pad" data-pad="${i}" style="--lane:${LANE_COLORS[i]}">
            <span class="pad-flower">${ui.flowerHTML()}</span>
            <span class="pad-key">${['A', 'S', 'D'][i]}</span>
          </button>`).join('')}
        </div>
        <div class="rhythm-countdown-tip" data-count-tip>准备好，跟着甜甜一起摇～</div>
      </div>
      <div class="rhythm-footer-hint">点一下花朵 · 金色蜜糖分数更高</div>
    `;
    this.playEl = layer.querySelector('[data-play]');
    this.notesAreaEl = layer.querySelector('[data-notes-area]');
    this.laneNoteEls = [0, 1, 2].map(i => layer.querySelector(`[data-lane-notes="${i}"]`));
    this.padEls = [0, 1, 2].map(i => layer.querySelector(`[data-pad="${i}"]`));
    this.scoreEl = layer.querySelector('[data-score]');
    this.comboEl = layer.querySelector('[data-combo]');
    this.judgeEl = layer.querySelector('[data-judge]');
    this.countdownEl = layer.querySelector('[data-countdown]');
    this.progressEl = layer.querySelector('[data-progress]');
    this.bindHeader();
    this.playEl.addEventListener('pointerdown', (e) => {
      if (!this.started || this.finishedSong || this.resultOpen) return;
      const rect = this.playEl.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const lane = Math.max(0, Math.min(2, Math.floor((x / rect.width) * 3)));
      this.hitLane(lane);
    });
    this.padEls.forEach((pad, i) => {
      pad.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (this.started && !this.finishedSong && !this.resultOpen) this.hitLane(i); });
    });
    this.resizePlayfield();
  }

  resizePlayfield() {
    if (!this.notesAreaEl) return;
    const r = this.notesAreaEl.getBoundingClientRect();
    this.noteAreaH = r.height;
    this.noteAreaW = r.width;
    this.hitY = Math.max(120, r.height - 38);
  }

  beginSong() {
    if (this.songStarted) return;
    this.songStarted = true;
    this.started = true;
    this.finishedSong = false;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hits = 0;
    this.perfects = 0;
    this.misses = 0;
    this.goldenHits = 0;
    this.chartBars = this.difficulty === 'energy' ? 16 : 14;
    this.totalBars = INTRO_BARS + this.chartBars + OUTRO_BARS;
    this.app.save.rhythmDifficulty = this.difficulty;
    audio.stopMusic(0.6);
    const ctx = audio.ctx;
    const usable = audio.ready && ctx && ctx.state === 'running';
    this.audioClock = !!usable;
    this.timeBase = usable ? 'audio' : 'perf';
    this.songStart = (usable ? ctx.currentTime : performance.now() / 1000) + 1.0;
    this.chartStart = this.songStart + INTRO_BARS * BAR;
    this.songEnd = this.songStart + this.totalBars * BAR;
    this.chart = [];
    this.buildChart();
    this.buildNoteElements();
    this.resizePlayfield();
    this.scheduleBarIndex = 0;
    this.nextBarTime = this.songStart;
    if (usable) {
      this.songBus = ctx.createGain();
      this.songBus.gain.value = 0.0;
      this.songBus.connect(audio.musicMaster);
      this.songBus.gain.setTargetAtTime(0.78, ctx.currentTime, 0.2);
      this.audioTimer = setInterval(() => this.scheduleAudio(), 120);
      this.scheduleAudio();
    }
    this.startedAt = performance.now();
    setTimeout(() => this.layer?.querySelector('[data-count-tip]')?.classList.add('hidden'), 2400);
    this.scoreEl.textContent = '0';
    this.comboEl.classList.remove('show');
    this.countdownEl.classList.add('show');
    this.countdownEl.textContent = '准备～';
    this.finishedSong = false;
    this.updateHUDProgress(0);
    audio.sfx('countdown', { note: 72 });
  }

  buildChart() {
    const energy = this.difficulty === 'energy';
    for (let b = 0; b < this.chartBars; b++) {
      let pattern;
      if (b === 0) pattern = [0, -1, -1, -1, 1, -1, -1, -1];
      else if (b === 1) pattern = [2, -1, 1, -1, 0, -1, -1, -1];
      else if (energy && b >= 8) pattern = ENERGY_PATTERNS[(b - 8) % ENERGY_PATTERNS.length];
      else pattern = PATTERNS[(b - 2) % PATTERNS.length];
      const barTime = this.chartStart + b * BAR;
      for (let s = 0; s < 8; s++) {
        const lane = pattern[s];
        if (lane < 0) continue;
        const time = barTime + s * (BAR / 8);
        this.chart.push({
          lane, time, done: false, element: null,
          pitch: LANE_NOTES[lane] + (b > 10 && s % 4 === 0 ? 12 : 0),
          slot: s, bar: b, gold: false,
        });
      }
      // one golden honey note near the end of a chorus bar
      if (GOLD_BARS.includes(b) && !(energy && b >= this.chartBars)) {
        for (let i = this.chart.length - 1; i >= 0; i--) {
          if (this.chart[i].bar === b) { this.chart[i].gold = true; break; }
        }
      }
    }
    // a tiny breath before the last notes
    this.chart.sort((a, b) => a.time - b.time);
  }

  buildNoteElements() {
    this.laneNoteEls.forEach(el => { el.innerHTML = ''; });
    this.chart.forEach((n, i) => {
      const el = document.createElement('div');
      el.className = 'rhythm-note';
      if (n.gold) el.classList.add('gold');
      el.style.setProperty('--note-color', n.gold ? '#ffc93d' : LANE_COLORS[n.lane]);
      el.innerHTML = `<i>${starSvg()}</i>`;
      el.style.display = 'none';
      el.dataset.i = i;
      this.laneNoteEls[n.lane].appendChild(el);
      n.element = el;
    });
  }

  songTime() {
    // Absolute timeline (same base as songStart / chartStart / chart.time).
    // Earlier this subtracted songStart while every chart timestamp was still
    // absolute, which made the countdown and notes wait for songStart seconds.
    // One time base is kept for the whole song, so a brief audio suspension
    // (iPad audio interruption) pauses the song instead of desyncing it.
    const ctx = audio.ctx;
    if (this.timeBase === 'audio' && ctx) return ctx.currentTime;
    return performance.now() / 1000;
  }

  scheduleAudio() {
    if (!audio.ready || !this.ctx && !audio.ctx) return;
    if (!this.songBus) return;
    const ctx = audio.ctx;
    const now = ctx.currentTime;
    while (this.nextBarTime < now + 0.9 && this.scheduleBarIndex < this.totalBars) {
      this.scheduleBar(this.scheduleBarIndex, this.nextBarTime);
      this.scheduleBarIndex++;
      this.nextBarTime += BAR;
    }
    if (this.scheduleBarIndex >= this.totalBars && this.audioTimer) {
      // keep the scheduler around for a moment, then let all scheduled tails finish
      clearInterval(this.audioTimer);
      this.audioTimer = null;
    }
  }

  scheduleBar(barIndex, time) {
    const bus = this.songBus;
    if (!audio.ready || !bus) return;
    const prog = PROG[barIndex % PROG.length];
    const bass = BASS[barIndex % BASS.length];
    const intro = barIndex < INTRO_BARS;
    const outro = barIndex >= INTRO_BARS + this.chartBars;
    // warm pad
    for (let i = 0; i < 3; i++) {
      audio.pad(midi(prog[i] + 12), time + i * 0.012, BAR * 0.98, 0.032, bus, 0.18);
    }
    // bass
    audio.tone({ freq: midi(bass), type: 'sine', time, dur: BEAT * 1.4, gain: 0.095, attack: 0.015, bus, send: 0.04 });
    audio.tone({ freq: midi(bass + 7), type: 'sine', time: time + BEAT * 2, dur: BEAT * 1.2, gain: 0.055, attack: 0.012, bus, send: 0.04 });
    // gentle arpeggio
    for (let i = 0; i < 8; i++) {
      if (intro && i % 2) continue;
      const note = prog[(i + barIndex) % prog.length] + 24;
      audio.instrument(i % 2 ? 'pluck' : 'marimba', midi(note), time + i * BEAT * 0.5, BEAT * 0.48, intro ? 0.011 : 0.017, bus);
    }
    // percussion
    if (!intro && !outro) {
      audio.kick(time, bus, 0.12);
      audio.kick(time + BEAT * 2, bus, 0.08);
      for (let i = 0; i < 8; i++) {
        audio.noise(time + i * BEAT * 0.5, 0.04, i % 2 ? 0.009 : 0.017, bus, { freq: 5600, type: 'highpass', send: 0.01 });
      }
    } else if (intro) {
      if (barIndex === INTRO_BARS - 1) {
        for (let i = 0; i < 4; i++) audio.instrument('marimba', midi(84), time + i * BEAT, 0.22, 0.035, bus);
      }
    }
    if (barIndex === this.totalBars - 1) {
      // final shimmer
      for (let i = 0; i < 6; i++) {
        audio.instrument('bell', midi(72 + [0, 4, 7, 12, 16, 19][i]), time + i * 0.1, 1.4, 0.035, bus);
      }
    }
    // ghost melody so the song stays kind even if a note is missed
    if (!intro && !outro) {
      const chartBar = barIndex - INTRO_BARS;
      const pattern = chartBar === 0 ? [0, -1, -1, -1, 1, -1, -1, -1] : chartBar === 1 ? [2, -1, 1, -1, 0, -1, -1, -1] : PATTERNS[(chartBar - 2) % PATTERNS.length];
      for (let s = 0; s < 8; s++) {
        const lane = pattern[s];
        if (lane < 0) continue;
        audio.instrument('pluck', midi(LANE_NOTES[lane] + 12), time + s * BEAT * 0.5, BEAT * 0.3, 0.008, bus);
      }
    }
  }

  hitLane(lane) {
    if (!this.started || this.finishedSong) return;
    const st = this.songTime();
    let best = null;
    let bestDelta = Infinity;
    for (const n of this.chart) {
      if (n.done || n.lane !== lane) continue;
      const delta = Math.abs(n.time - st);
      if (delta < bestDelta) { bestDelta = delta; best = n; }
    }
    const pad = this.padEls[lane];
    pad.classList.add('active');
    setTimeout(() => pad.classList.remove('active'), 120);
    if (best && bestDelta <= 0.30) {
      best.done = true;
      this.hits++;
      const perfect = bestDelta <= 0.12;
      const gold = !!best.gold;
      if (perfect) this.perfects++;
      if (gold) this.goldenHits++;
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      let points = perfect ? 100 : 55;
      if (gold) points += 100;
      this.score += points + Math.min(50, this.combo * 2);
      best.element.classList.add('hit');
      best.element.style.display = 'none';
      this.scoreEl.textContent = String(this.score);
      this.comboEl.querySelector('b').textContent = String(this.combo);
      this.comboEl.classList.add('show');
      this.showJudge(gold ? '金色蜜糖！' : perfect ? '完美！' : '好棒！', perfect, gold);
      const padPos = this.padPositions[lane];
      this.sparkles.burst(padPos, {
        count: gold ? 36 : perfect ? 22 : 12,
        colors: gold ? ['#ffe17b', '#fff7c8', '#ffb457', '#ffd166'] : ['#ffe17b', '#fff7c8', '#ffb457', '#ffa2b8'],
        speed: gold ? 3.2 : perfect ? 2.8 : 1.8, upward: perfect ? 3.2 : 2.2, gravity: 3.2, size: 0.5, life: 0.8, radius: 0.4,
      });
      if (gold) {
        this.sparkles.firework(padPos.clone().add(new THREE.Vector3(0, 1.4, 0)), {
          count: 48, speed: 2.8, size: 0.5, life: 1.5, colors: ['#ffe27a', '#fff7cf', '#ffbf4d'],
        });
      }
      this.hearts.pop(this.dancer.group.position.clone().add(new THREE.Vector3(0, 2.9, 0)), perfect ? 1 : 0);
      if (audio.ready) {
        audio.instrument('marimba', midi(best.pitch + 12), audio.ctx.currentTime, 0.55, 0.11, null);
        audio.instrument('bell', midi(best.pitch + 24), audio.ctx.currentTime + 0.02, 0.5, 0.028, null);
      }
      this.dancer.playEmote(perfect ? 'jump' : 'happy');
      if (this.combo === 10 || this.combo === 20 || this.combo === 30) {
        ui.toast(this.combo === 10 ? '连击 10！好甜呀～' : this.combo === 20 ? '连击 20！蜂蜜都为你鼓掌' : '连击 30！甜到冒泡泡', '🍯', 1600);
      }
    } else {
      // friendly ghost tap, no penalty
      if (audio.ready) audio.instrument('pluck', midi(72 + lane * 4), audio.ctx.currentTime, 0.12, 0.022, null);
    }
  }

  showJudge(text, perfect, gold = false) {
    const el = this.judgeEl;
    el.textContent = text;
    el.classList.remove('show', 'perfect', 'gold');
    void el.offsetWidth;
    el.classList.add('show');
    if (perfect) el.classList.add('perfect');
    if (gold) el.classList.add('gold');
    clearTimeout(this._judgeTimer);
    this._judgeTimer = setTimeout(() => el.classList.remove('show'), 550);
  }

  updateHUDProgress(k) {
    if (this.progressEl) this.progressEl.style.width = `${Math.max(0, Math.min(1, k)) * 100}%`;
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!this.camera) return;
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.9 ? 48 : 42;
    this.camera.position.set(0, w / h < 0.9 ? 4.9 : 4.3, w / h < 0.9 ? 15.2 : 13.4);
    this.camera.lookAt(0, 2.2, -0.8);
    this.camera.updateProjectionMatrix();
    this.sparkles?.setPixelRatio(this.app.pixelRatio);
    this.resizePlayfield();
  }

  update(dt, elapsed) {
    this.time += dt;
    this.sky.update(dt, elapsed);
    this.sky.setPalette('sunset', 0.006);
    this.lights.apply(this.sky.current, Math.min(1, dt * 0.9));
    this.grass.update(elapsed);
    this.flowers.update(elapsed);
    this.butterflies.update(dt, elapsed);
    this.pollen.update(elapsed);
    this.petals.update(dt, elapsed);
    this.island.update(dt, elapsed);
    this.clouds?.update(dt, elapsed);
    this.sparkles.update(dt);
    this.hearts.update(dt);
    this.dancer.update(dt, elapsed);
    this.stageGroup.children.forEach((c) => {
      if (c.userData?.baseRot != null) c.rotation.z = c.userData.baseRot + Math.sin(elapsed * 1.1 + c.position.x) * 0.02;
    });
    this.honeyDrops.forEach((drop) => {
      drop.position.y = drop.userData.baseY + Math.sin(elapsed * 1.4 + drop.userData.phase) * 0.18;
      drop.rotation.y = elapsed * 0.7;
    });
    if (this.started && !this.finishedSong) {
      const st = this.songTime();
      const beatPhase = ((st / BEAT) % 1 + 1) % 1;
      this.beatPulse = Math.max(0, 1 - beatPhase * 3);
      this.stageLight.intensity = 0.75 + this.beatPulse * 0.65;
      this.dancer.group.position.y = 0.3 + Math.max(0, Math.sin(beatPhase * Math.PI)) * 0.06;
      this.dancer.group.rotation.z = Math.sin(beatPhase * Math.PI) * 0.03;
      this.camera.position.x = Math.sin(elapsed * 0.4) * 0.18;
      this.camera.lookAt(0, 2.2, -0.8);
      // the stage warms up, then turns rosy for the chorus
      const barIdx = Math.floor((st - this.songStart) / BAR);
      if (barIdx < INTRO_BARS + 2) this.stageTintTarget.set('#ffd98a');
      else if (barIdx < INTRO_BARS + 8) this.stageTintTarget.set('#ffcf77');
      else this.stageTintTarget.set('#ffb0c8');
      this.stageTint.lerp(this.stageTintTarget, Math.min(1, dt * 1.2));
      this.stageLight.color.copy(this.stageTint);
      // countdown
      const untilChart = this.chartStart - st;
      if (untilChart > 0.05) {
        let val;
        if (untilChart > 2 * BEAT + 1.0) val = '准备～';
        else if (untilChart > 0.9) val = String(Math.max(1, Math.ceil((untilChart - 0.9) / BEAT)));
        else val = '开始!';
        if (val !== this.countdownValue) {
          this.countdownValue = val;
          this.countdownEl.textContent = val;
          this.countdownEl.classList.remove('pop');
          void this.countdownEl.offsetWidth;
          this.countdownEl.classList.add('pop');
          if (val !== '开始!' && val !== '准备～') audio.sfx('countdown', { note: 72 + 4 * (3 - Number(val)) });
        }
      } else {
        const val = '开始!';
        if (this.countdownValue !== val) {
          this.countdownValue = val;
          this.countdownEl.textContent = val;
          this.countdownEl.classList.add('pop');
          this.later(() => this.countdownEl.classList.remove('show', 'pop'), 700);
          audio.sfx('countdown', { note: 88 });
        }
      }
      // notes
      for (const n of this.chart) {
        if (n.done || n.element.style.display === 'none') {
          if (!n.done) {
            const delta = n.time - st;
            if (delta <= APPROACH && delta >= -0.3) {
              n.element.style.display = 'block';
            }
          }
          if (!n.done) continue;
        }
        const delta = n.time - st;
        if (!n.done) {
          if (delta < -0.24) {
            n.done = true;
            n.missed = true;
            this.misses++;
            this.combo = 0;
            n.element.classList.add('missed');
            n.element.style.display = 'none';
            if (this.comboEl) this.comboEl.classList.remove('show');
            continue;
          }
          if (delta <= APPROACH) {
            n.element.style.display = 'block';
            const y = this.hitY * (1 - delta / APPROACH);
            n.element.style.top = `${y}px`;
            const appear = Math.min(1, (APPROACH - delta) / 0.25);
            n.element.style.opacity = String(Math.max(0, Math.min(1, appear)));
            const scale = delta > 0 ? 0.9 + (1 - delta / APPROACH) * 0.15 : 1;
            n.element.style.transform = `translate(-50%, -50%) scale(${scale})`;
          }
        }
      }
      const chartDur = this.chartBars * BAR;
      const progress = (st - this.chartStart + 1) / (chartDur + 1);
      this.updateHUDProgress(progress);
      if (st > this.songEnd - 0.3 && !this.finishedSong) this.finishSong();
    }
  }

  finishSong() {
    if (this.finishedSong) return;
    this.finishedSong = true;
    this.started = false;
    this.countdownEl.classList.remove('show');
    this.comboEl.classList.remove('show');
    const acc = this.chart.length ? this.hits / this.chart.length : 0;
    this.grade = acc >= 0.92 ? 'S' : acc >= 0.78 ? 'A' : acc >= 0.55 ? 'B' : 'C';
    const gradeWord = { S: '像星星一样闪闪发光', A: '甜蜜得刚刚好', B: '快乐地摇摆', C: '慢慢来就很好' }[this.grade];
    if (this.grade === 'S') ui.confetti(110);
    this.sparkles.firework(new THREE.Vector3(-1.2, 4.8, -2.5), { count: 110, speed: 6, size: 0.55, life: 2.2, colors: ['#ffd76b', '#ffb169', '#fff4c8', '#ffa2be'] });
    this.sparkles.burst(new THREE.Vector3(0, 1.5, 1.5), { count: 40, colors: ['#ffe081', '#fff4c8', '#ffb5c8'], speed: 3, upward: 4, size: 0.55, life: 1.6 });
    this.dancer.playEmote('jump');
    audio.sfx('fanfare');
    const prevBest = this.app.save.best[this.id];
    const prevScore = typeof prevBest === 'number' ? prevBest : (prevBest?.score ?? 0);
    this.later(() => {
      this.showResult({
        title: `甜甜蜜蜜的演奏会 · ${this.grade}`,
        sub: this.hits > 0 ? `甜甜说：今天的节拍${gradeWord}！` : pickNarration('rhythm_result_retry'),
        score: this.score,
        scoreLabel: '蜜糖分',
        stats: [
          { value: `${this.hits}/${this.chart.length}`, label: '接住蜜糖' },
          { value: String(this.maxCombo), label: '最高连击' },
          { value: `${Math.round(acc * 100)}%`, label: '节拍准确率' },
          { value: `×${this.goldenHits}`, label: '金色蜜糖' },
        ],
        newRecord: prevScore > 0 && this.score > prevScore,
        fact: `🍯 ${CHARACTERS.tian.fact}`,
      });
    }, 1600);
  }

  exitAudio() {
    if (this.audioTimer) {
      clearInterval(this.audioTimer);
      this.audioTimer = null;
    }
    if (this.songBus && audio.ctx) {
      try {
        const now = audio.ctx.currentTime;
        this.songBus.gain.cancelScheduledValues(now);
        this.songBus.gain.setValueAtTime(Math.max(0.0001, this.songBus.gain.value), now);
        this.songBus.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
        const bus = this.songBus;
        setTimeout(() => { try { bus.disconnect(); } catch (e) { /* ignore */ } }, 600);
      } catch (e) { /* ignore */ }
      this.songBus = null;
    }
    audio.stopMusic(0.2);
    this.started = false;
  }

  onKeyDown(e) {
    if (!this.started || this.finishedSong) return;
    const key = e.key.toLowerCase();
    if (key === 'a' || key === 'arrowleft' || key === '1') this.hitLane(0);
    else if (key === 's' || key === 'arrowdown' || key === '2') this.hitLane(1);
    else if (key === 'd' || key === 'arrowright' || key === '3') this.hitLane(2);
  }

  dispose() {
    if (this._judgeTimer) clearTimeout(this._judgeTimer);
    this.exitAudio();
    audio.stopMusic(0.2);
    super.dispose();
  }
}
