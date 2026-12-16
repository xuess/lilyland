import * as THREE from 'three';
import { MiniGame } from './base.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { icon } from '../core/icons.js';
import { pickNarration } from '../core/narration.js';
import { createCharacter, CHARACTERS } from '../core/characters.js';
import { createGreatTree } from '../core/bigprops.js';
import {
  createSky, createLights, createIsland, createGrassField, createFlowerField,
  createPond, createFireflies, createPollen, createFallingPetals, createLantern,
  createClouds, makeGrassTexture, makeMushroom, makeRock,
} from '../core/scenery.js';
import { Sparkles, FloatingHearts } from '../core/particles.js';

const SYMBOLS = [
  { key: 'dian', name: '点点' },
  { key: 'tian', name: '甜甜' },
  { key: 'shan', name: '闪闪' },
  { key: 'fen', name: '粉宝' },
  { key: 'juan', name: '卷卷' },
  { key: 'mei', name: '美美' },
];

const EXTRA_SYMBOLS = [
  { key: 'moon', name: '小月亮', emoji: '🌙' },
  { key: 'star', name: '小星星', emoji: '✨' },
];

const LANTERN_COLORS = ['#ffcf6b', '#ffb0c2', '#ffe39a', '#a9dcf2', '#c7a6ee', '#ffc58a'];

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export class StarlightGame extends MiniGame {
  constructor(app) {
    super(app, 'starlight');
    this.savedLevel = app.save.extras?.starlight?.pairCount === 8 ? 8 : 6;
    this.pairCount = this.savedLevel;
    this.cards = [];
    this.openCards = [];
    this.matchedCount = 0;
    this.flips = 0;
    this.busy = false;
    this.gameStarted = false;
    this.lastInteraction = 0;
    this.hintReadyAt = 0;
    this.tableLanterns = [];
    this.hangingLanterns = [];
    this.bloomStrength = 0.58;
    this.bloomRadius = 0.65;
    this.bloomThreshold = 0.72;
    this.exposure = 1.0;
  }

  async enter() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 300);
    this.sky = createSky(this.scene, { phase: 'night', clouds: 5 });
    this.lights = createLights(this.scene, {
      shadow: true,
      shadowSize: (navigator.maxTouchPoints || 0) > 0 || window.innerWidth < 800 ? 1024 : 2048,
    });
    this.lights.apply(this.sky.current, 1);

    this.island = createIsland({
      radius: 14,
      seed: 810,
      groundTex: makeGrassTexture(810, { base: '#54745a' }),
    });
    this.scene.add(this.island.group);

    this.buildNightGarden();

    this.grass = createGrassField({
      count: 700, radius: 13.6, seed: 813, y: 0.02,
      colorA: '#50735a', colorB: '#73966c',
      exclusions: [
        { x: 0, z: 2.4, r: 2.6 }, { x: -5.2, z: -3.8, r: 3.4 }, { x: 4.8, z: 4.5, r: 2.1 },
      ],
    });
    this.scene.add(this.grass.mesh);

    this.flowers = createFlowerField({
      count: 76, radius: 13, seed: 814, y: 0.03,
      exclusions: [{ x: 0, z: 2.4, r: 2.8 }, { x: -5.2, z: -3.8, r: 3.5 }],
    });
    this.scene.add(this.flowers.group);

    this.fireflies = createFireflies({
      count: 70, bounds: { x: 12, y: 4.5, z: 10 }, center: [0, 1.4, 0],
      seed: 815, size: 1.0, intensity: 0.85,
    });
    this.scene.add(this.fireflies.points);

    this.pollen = createPollen({
      count: 55, bounds: { x: 12, y: 4.5, z: 10 }, center: [0, 0.9, 0],
      seed: 816, size: 0.65, color: '#ffe7b0',
    });
    this.scene.add(this.pollen.points);

    this.petals = createFallingPetals({ count: 16, bounds: { x: 12, y: 7, z: 10 }, seed: 817 });
    this.scene.add(this.petals.mesh);

    this.clouds = createClouds(4, { radius: 28, y: 9, seed: 818 });
    this.clouds.group.children.forEach(c => { c.material.opacity = 0.22; c.material.color.set('#a3a8d8'); });
    this.scene.add(this.clouds.group);

    this.sparkles = new Sparkles({ max: 700, pixelRatio: this.app.pixelRatio });
    this.scene.add(this.sparkles.points);
    this.hearts = new FloatingHearts(this.scene);

    this.buildUI();
    this.resize();
    this.showIntro({
      kicker: 'A SECRET LIGHT',
      description: '六颗星把心愿树点亮啦！闪闪在树下摆了一桌小灯笼。<b>一次翻开两盏</b>，找到一对好朋友，灯笼就会亮起来。没有时间限制，翻错了也没关系。',
      tips: [
        { icon: 'sparkle', text: '一次翻开两盏灯笼' },
        { icon: 'heart', text: '找到一对好朋友' },
        { icon: 'star', text: '六星后的特别灯会' },
      ],
      extraHTML: `
        <div class="rhythm-level starlight-level">
          <span class="rhythm-level-label">灯笼数量</span>
          <button class="level-pill ${this.pairCount === 6 ? 'on' : ''}" data-pairs="6">🏮 轻松 6 对</button>
          <button class="level-pill ${this.pairCount === 8 ? 'on' : ''}" data-pairs="8">✨ 挑战 8 对</button>
        </div>`,
      starNote: '这是六星之后的特别节目，不会改变星星进度',
      onStart: () => this.startGame(),
      startLabel: '去翻灯笼',
    });
    if (this.introScrim) {
      this.introScrim.querySelectorAll('[data-pairs]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.pairCount = btn.dataset.pairs === '8' ? 8 : 6;
          this.introScrim.querySelectorAll('[data-pairs]').forEach(b => b.classList.toggle('on', b === btn));
          audio.sfx('tap');
        });
      });
    }
    audio.playMusic('starlight');
  }

  buildNightGarden() {
    // great wishing tree on the left
    this.tree = createGreatTree({ seed: 811 });
    this.tree.group.scale.setScalar(0.88);
    this.tree.group.position.set(-5.2, 0, -3.8);
    this.scene.add(this.tree.group);

    // hanging lanterns in the branches
    this.hangingLanterns = [];
    const hangingSpots = [
      [-6.9, 3.1, -2.5, '#ffcf7f', 0.6],
      [-5.6, 4.1, -2.1, '#ffb6c8', 0.5],
      [-3.9, 3.0, -2.4, '#ffe39a', 0.54],
      [-4.8, 5.1, -2.8, '#ffd9a0', 0.42],
      [-6.4, 4.6, -3.4, '#ffd08a', 0.38],
    ];
    for (const [x, y, z, color, scale] of hangingSpots) {
      const lantern = createLantern({ color, scale, cord: 0.4, glow: true });
      lantern.position.set(x, y, z);
      this.scene.add(lantern);
      this.hangingLanterns.push(lantern);
    }

    // round wooden table with six little lanterns
    const table = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#8b5d3e', roughness: 0.92 });
    const woodDark = new THREE.MeshStandardMaterial({ color: '#6f472e', roughness: 0.95 });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.95, 0.16, 30), wood);
    top.position.y = 0.84;
    top.castShadow = true;
    top.receiveShadow = true;
    table.add(top);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.06, 6, 36), woodDark);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.92;
    table.add(rim);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.8, 7), woodDark);
      leg.position.set(Math.cos(a) * 1.2, 0.4, Math.sin(a) * 1.2);
      leg.castShadow = true;
      table.add(leg);
    }
    table.position.set(0, 0, 2.4);
    this.scene.add(table);
    this.table = table;

    this.tableLanterns = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      const lantern = createLantern({ color: LANTERN_COLORS[i], scale: 0.34, cord: 0.14, glow: true });
      lantern.position.set(Math.cos(a) * 1.45, 1.16, Math.sin(a) * 1.45);
      table.add(lantern);
      this.tableLanterns.push(lantern);
    }

    // 闪闪, the host, on a little stump
    const stump = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.88, 0.58, 12),
      new THREE.MeshStandardMaterial({ color: '#6c513d', roughness: 0.95 })
    );
    stump.position.set(4.9, 0.29, 1.9);
    stump.castShadow = true;
    stump.receiveShadow = true;
    this.scene.add(stump);
    this.host = createCharacter('shan', { scale: 1.25 });
    this.host.group.position.set(4.9, 0.6, 1.9);
    this.host.group.rotation.y = -0.45;
    this.scene.add(this.host.group);

    // a little moonlit pond on the right
    this.pond = createPond({ radius: 1.7, seed: 812 });
    this.pond.group.position.set(4.7, 0, 4.5);
    this.pond.waterMat.uniforms.uColorA.value.set('#4e679c');
    this.pond.waterMat.uniforms.uColorB.value.set('#1f2d57');
    this.pond.waterMat.uniforms.uHi.value.set('#a9c4ff');
    this.scene.add(this.pond.group);

    // flowers, mushrooms and rocks around the table
    for (const [x, z, s, seed] of [[-2.9, 1.2, 0.5, 821], [2.9, 0.8, 0.42, 822], [-1.6, 4.6, 0.36, 823], [2.2, 5.2, 0.4, 824]]) {
      const mush = makeMushroom({ cap: LANTERN_COLORS[seed % LANTERN_COLORS.length], scale: s, seed, glow: true });
      mush.position.set(x, 0, z);
      this.scene.add(mush);
    }
    for (const [x, z, s, seed] of [[-3.4, 0.2, 0.42, 830], [3.6, 0.4, 0.34, 831], [-1.9, 5.4, 0.3, 832]]) {
      const rock = makeRock({ color: '#77716b', scale: s, seed, moss: true });
      rock.position.set(x, 0.04, z);
      this.scene.add(rock);
    }

    // warm lantern lights
    this.tableLight = new THREE.PointLight('#ffc978', 9, 13, 2);
    this.tableLight.position.set(0, 2.0, 2.9);
    this.scene.add(this.tableLight);
    this.treeLight = new THREE.PointLight('#ffbf7a', 6.5, 11, 2);
    this.treeLight.position.set(-5.0, 3.8, -2.6);
    this.scene.add(this.treeLight);
  }

  buildUI() {
    const layer = this.mountLayer();
    layer.innerHTML = `
      ${this.header({ score: `<span class="starlight-ic">🏮</span><b data-matches>0</b><span class="score-total">/<span data-total>${this.pairCount}</span></span>` })}
      <div class="starlight-panel">
        <div class="starlight-head">
          <span class="starlight-title">心愿树下的灯会</span>
          <span class="starlight-sub">翻开两盏灯笼，找到一对好朋友</span>
        </div>
        <div class="starlight-board" data-board style="--cols:4"></div>
        <div class="starlight-meter"><i data-meter></i></div>
        <button class="starlight-hint-btn" data-hint disabled>${icon('hint')} 闪闪帮帮我</button>
      </div>
      <div class="starlight-footer">没有时间限制 · 翻错了也没关系</div>
    `;
    this.layer = layer;
    layer.classList.add('starlight-screen');
    this.boardEl = layer.querySelector('[data-board]');
    this.matchesEl = layer.querySelector('[data-matches]');
    this.totalEl = layer.querySelector('[data-total]');
    this.meterEl = layer.querySelector('[data-meter]');
    this.hintBtn = layer.querySelector('[data-hint]');
    this.bindHeader();
    this.hintBtn.addEventListener('click', () => this.showHint(false));
    this.boardEl.addEventListener('click', (e) => {
      const el = e.target.closest('.sl-card');
      if (!el || !this.boardEl.contains(el)) return;
      const i = Number(el.dataset.i);
      if (Number.isInteger(i)) this.flipCard(i);
    });
  }

  startGame() {
    if (this.gameStarted) return;
    this.gameStarted = true;
    this.hintBtn.disabled = false;
    this.totalEl.textContent = String(this.pairCount);
    this.buildBoard();
    audio.sfx('chime', { freq: 700 });
    ui.showGuide({
      key: 'shan',
      text: '一次点开两盏灯笼，找到一对好朋友。翻错了也没关系，灯笼会自己盖回去。',
      speak: false, autoHide: 6, target: this.layer,
    });
    this.lastInteraction = this.time;
  }

  buildBoard() {
    this.openCards = [];
    this.matchedCount = 0;
    this.flips = 0;
    this.busy = false;
    this.finished = false;
    const pool = SYMBOLS.slice(0, Math.min(this.pairCount, SYMBOLS.length)).map(s => ({
      key: s.key,
      name: s.name,
      html: `<img src="${ui.portrait(s.key)}" alt="${s.name}">`,
    }));
    if (this.pairCount > SYMBOLS.length) {
      for (const extra of EXTRA_SYMBOLS) {
        pool.push({
          key: extra.key,
          name: extra.name,
          html: `<span class="sl-emoji">${extra.emoji}</span>`,
        });
      }
    }
    const deck = [];
    pool.forEach((symbol) => { deck.push({ ...symbol }, { ...symbol }); });
    shuffle(deck);
    this.boardEl.classList.toggle('eight', this.pairCount > 6);
    this.boardEl.innerHTML = deck.map((symbol, i) => `
      <button class="sl-card" data-i="${i}" aria-label="小灯笼">
        <span class="sl-inner">
          <span class="sl-face sl-front"></span>
          <span class="sl-face sl-back">${symbol.html}<i>${symbol.name}</i></span>
        </span>
      </button>`).join('');
    this.cards = deck.map((symbol, i) => ({
      ...symbol, i, matched: false, flipped: false,
      el: this.boardEl.querySelector(`[data-i="${i}"]`),
    }));
    this.updateHUD();
  }

  updateHUD() {
    if (this.matchesEl) this.matchesEl.textContent = String(this.matchedCount);
    if (this.totalEl) this.totalEl.textContent = String(this.pairCount);
    if (this.meterEl) this.meterEl.style.width = `${(this.matchedCount / this.pairCount) * 100}%`;
  }

  flipCard(i) {
    if (!this.gameStarted || this.finished || this.busy) return;
    const card = this.cards[i];
    if (!card || card.matched || card.flipped) return;
    card.flipped = true;
    card.el.classList.add('flipped');
    this.flips++;
    this.lastInteraction = this.time;
    audio.sfx('tap');
    this.openCards.push(i);
    if (this.openCards.length < 2) return;

    this.busy = true;
    const [a, b] = this.openCards;
    const first = this.cards[a];
    const second = this.cards[b];
    if (first.key === second.key) {
      this.later(() => {
        first.matched = true;
        second.matched = true;
        first.el.classList.add('matched');
        second.el.classList.add('matched');
        this.matchedCount++;
        this.updateHUD();
        audio.sfx('collect');
        this.host.playEmote('happy');
        this.sparkles.burst(new THREE.Vector3(0, 2.0, 2.6), {
          count: 22, colors: ['#ffe281', '#fff6c8', '#ffb0c8'],
          speed: 1.6, upward: 2.1, size: 0.42, life: 1.05,
        });
        this.lastInteraction = this.time;
        this.openCards = [];
        this.busy = false;
        if (this.matchedCount >= this.pairCount) {
          this.busy = true;
          this.later(() => this.finishGame(), 620);
        } else if (this.matchedCount === 2 || this.matchedCount === 4) {
          ui.toast(`已经找到 ${this.matchedCount} 对啦！`, '🏮', 1300);
        }
      }, 380);
    } else {
      this.later(() => {
        first.flipped = false;
        second.flipped = false;
        first.el.classList.remove('flipped');
        second.el.classList.remove('flipped');
        this.openCards = [];
        this.busy = false;
        audio.sfx('tap');
      }, 860);
    }
  }

  showHint(auto = false) {
    if (!this.gameStarted || this.finished || this.busy) return;
    if (!auto && this.time < this.hintReadyAt) return;
    const unmatched = this.cards.filter(c => !c.matched);
    if (unmatched.length < 2) return;
    let targetKey = null;
    if (this.openCards.length === 1) {
      const openKey = this.cards[this.openCards[0]].key;
      if (unmatched.some(c => c.key === openKey && c.i !== this.openCards[0])) targetKey = openKey;
    }
    if (!targetKey) {
      const counts = {};
      for (const card of unmatched) counts[card.key] = (counts[card.key] || 0) + 1;
      targetKey = Object.keys(counts).find(k => counts[k] >= 2) || null;
    }
    if (!targetKey) return;
    const targets = unmatched.filter(c => c.key === targetKey).slice(0, 2);
    targets.forEach(c => c.el.classList.add('hint'));
    this.later(() => targets.forEach(c => c.el.classList.remove('hint')), 1900);
    this.lastInteraction = this.time;
    this.hintReadyAt = this.time + 5;
    this.hintBtn.disabled = true;
    this.later(() => { if (this.hintBtn && !this.finished) this.hintBtn.disabled = false; }, 2600);
    audio.sfx('chime', { freq: 760 });
    if (!auto) ui.toast('这两盏灯笼是一对哦', '🏮', 1400);
  }

  finishGame() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    this.hintBtn.disabled = true;
    this.boardEl.classList.add('all-lit');
    audio.sfx('fanfare');
    ui.confetti(120);
    this.host.playEmote('jump');
    this.sparkles.firework(new THREE.Vector3(-2.4, 4.6, 1.6), { count: 90, speed: 4.5, size: 0.55, life: 1.9, colors: ['#ffe27a', '#fff6c8', '#ffb0c8'] });
    this.sparkles.firework(new THREE.Vector3(2.6, 5.0, 1.6), { count: 90, speed: 4.5, size: 0.55, life: 1.9, colors: ['#a9dcf2', '#c7a6ee', '#fff6c8'] });
    this.app.completeExtra('starlight', { pairCount: this.pairCount, flips: this.flips });
    this.later(() => {
      this.showResult({
        bonus: true,
        badge: 'A SECRET LIGHT',
        reward: '星光记忆大师',
        title: '所有的灯笼都亮啦！',
        sub: pickNarration('starlight_result'),
        score: this.pairCount * 10,
        scoreLabel: '点亮的小灯笼',
        stats: [
          { value: String(this.flips), label: '翻开灯笼' },
          { value: `${this.pairCount} 对`, label: '找到的好朋友' },
          { value: this.pairCount === 8 ? '挑战' : '轻松', label: '灯会难度' },
        ],
        fact: `🏮 ${CHARACTERS.shan.fact}`,
      });
    }, 1700);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!this.camera) return;
    const narrow = w / h < 0.9;
    this.camera.aspect = w / h;
    this.camera.fov = narrow ? 47 : 43;
    this.camera.position.set(0, narrow ? 6.8 : 5.6, narrow ? 16.4 : 13.8);
    this.camera.lookAt(0, narrow ? 1.9 : 2.0, 0.4);
    this.camera.updateProjectionMatrix();
    this.sparkles?.setPixelRatio(this.app.pixelRatio);
  }

  update(dt, elapsed) {
    this.time += dt;
    this.sky.update(dt, elapsed);
    this.lights.apply(this.sky.current, Math.min(1, dt * 0.6));
    this.grass.update(elapsed);
    this.flowers.update(elapsed);
    this.island.update(dt, elapsed);
    this.pond.update(elapsed);
    this.fireflies.update(elapsed);
    this.pollen.update(elapsed);
    this.petals.update(dt, elapsed);
    this.clouds?.update(dt, elapsed);
    this.sparkles.update(dt);
    this.hearts.update(dt);
    this.host.update(dt, elapsed);
    this.tableLight.intensity = 8.4 + Math.sin(elapsed * 2.1) * 1.2;
    this.treeLight.intensity = 6.0 + Math.sin(elapsed * 1.7 + 1) * 0.8;
    this.hangingLanterns.forEach((lantern, i) => {
      if (lantern.userData.bodyMat) lantern.userData.bodyMat.emissiveIntensity = 0.5 + Math.sin(elapsed * 1.9 + i) * 0.16;
      lantern.rotation.y = Math.sin(elapsed * 0.35 + i) * 0.08;
    });
    this.tableLanterns.forEach((lantern, i) => {
      if (lantern.userData.bodyMat) lantern.userData.bodyMat.emissiveIntensity = 0.55 + Math.sin(elapsed * 2.3 + i * 1.1) * 0.18;
    });
    // gentle camera breathing
    this.camera.position.x = Math.sin(elapsed * 0.14) * 0.18;
    this.camera.lookAt(0, window.innerWidth / window.innerHeight < 0.9 ? 1.9 : 2.0, 0.4);
    if (this.gameStarted && !this.finished && this.time - this.lastInteraction > 26) {
      this.showHint(true);
    }
  }

  exitAudio() {
    audio.stopMusic(0.3);
  }
}
