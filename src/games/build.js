import * as THREE from 'three';
import { MiniGame } from './base.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { icon, starSvg, flowerSvg } from '../core/icons.js';
import { pickNarration } from '../core/narration.js';
import { createCharacter, CHARACTERS } from '../core/characters.js';
import {
  createSky, createLights, createIsland, createGrassField, createFlowerField,
  createPond, createPollen, createButterflies, createFallingPetals, createFireflies,
  makeHeroFlower, makeMergedFlower, makeMushroom, makeRock, createLantern, makeBunting, createClouds,
  canvasTexture, makeCanvas, drawStar, roundRect, mulberry32,
} from '../core/scenery.js';
import { Sparkles, FloatingHearts } from '../core/particles.js';
import { GARDEN_ITEMS, ITEM_MAP, createGardenItem, updateGardenItem, getItemThumbnails } from './items.js';

const PLOT = { x: 5.15, z: 3.35 };
const POND = { x: 3.5, z: -2.15, r: 2.15 };

export class BuildGame extends MiniGame {
  constructor(app) {
    super(app, 'build');
    this.selected = 'tulip';
    this.tool = 'place';
    this.placed = [];
    this.history = [];
    this.itemSeed = 1;
    this.isNight = false;
    this.nightLevel = 0;
    this.dragging = null;
    this.pendingItem = null;
    this.dragStart = { x: 0, y: 0 };
    this.dragMoved = 0;
    this.dragOffset = new THREE.Vector3();
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.14);
    this.paletteTimer = 0;
    this.butterflyBoosted = false;
    this.guestButterflies = [];
    this.colorPick = {};
    this.bloomStrength = 0.42;
    this.bloomThreshold = 0.84;
    this.exposure = 1.0;
    this.thumbnails = {};
  }

  async enter() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
    this.sky = createSky(this.scene, { phase: 'day', clouds: 9 });
    this.lights = createLights(this.scene, { shadow: true, shadowSize: (navigator.maxTouchPoints || 0) > 0 || window.innerWidth < 800 ? 1024 : 2048 });
    this.lights.apply(this.sky.current, 1);
    this.island = createIsland({ radius: 16, seed: 231 });
    this.scene.add(this.island.group);

    this.buildGardenFrame();
    this.loadSavedGarden();

    this.grass = createGrassField({ count: 900, radius: 15, seed: 232, y: 0.02, exclusions: [{ x: 0, z: 0, r: 4.3 }, { x: 3.5, z: -2.15, r: 2.5 }, { x: -5.8, z: -2.4, r: 2 }, { x: 6.3, z: 2.4, r: 1.6 }] });
    this.scene.add(this.grass.mesh);
    this.flowers = createFlowerField({ count: 100, radius: 14.5, seed: 233, y: 0.03, exclusions: [{ x: 0, z: 0, r: 4.8 }] });
    this.scene.add(this.flowers.group);
    this.pollen = createPollen({ count: 60, bounds: { x: 14, y: 6, z: 12 }, center: [0, 0, 0], seed: 234, size: 0.7 });
    this.scene.add(this.pollen.points);
    this.petals = createFallingPetals({ count: 20, bounds: { x: 14, y: 8, z: 12 }, seed: 235 });
    this.scene.add(this.petals.mesh);
    this.clouds = createClouds(5, { radius: 30, y: 9, seed: 236 });
    this.scene.add(this.clouds.group);
    this.ambientButterflies = createButterflies({ count: 5, center: [0, 1.5, 0], radius: 10, seed: 237, scale: 0.38 });
    this.scene.add(this.ambientButterflies.group);
    this.fireflies = createFireflies({ count: 46, bounds: { x: 13, y: 4.5, z: 9 }, center: [0, 1, 0], seed: 238, size: 1.0, intensity: 0 });
    this.scene.add(this.fireflies.points);
    this.sparkles = new Sparkles({ max: 600, pixelRatio: this.app.pixelRatio });
    this.scene.add(this.sparkles.points);
    this.hearts = new FloatingHearts(this.scene);

    this.mei = createCharacter('mei', { scale: 1.45 });
    this.mei.group.position.set(6.3, 0.55, 2.4);
    this.mei.group.rotation.y = -0.3;
    this.scene.add(this.mei.group);
    const pedestal = makeHeroFlower({ color: '#ffb4d5', center: '#ffd35f', height: 0.5, petals: 8, scale: 0.9 });
    pedestal.position.set(6.3, 0, 2.4);
    this.scene.add(pedestal);

    this.marker = this.makeMarker();
    this.scene.add(this.marker);

    this.thumbnails = getItemThumbnails();
    this.buildUI();
    this.loadSavedGardenMeshes();
    this.resize();
    this.updateCount();
    this.showIntro({
      kicker: 'A GARDEN OF YOUR OWN',
      description: '这是美美留给你的小花园。选一个宝贝，<b>轻触草地</b>就能种下；拖动它们，还可以重新摆位置。种满以后，蝴蝶朋友就会飞来做客。',
      tips: [
        { icon: 'flower', text: '点草地种宝贝' },
        { icon: 'paw', text: '拖动重新摆放' },
        { icon: 'moon', text: '切换白天和夜晚' },
      ],
      starNote: '装扮一次小花园，点亮一颗花园星星',
      onStart: () => this.startGarden(),
      startLabel: '开始装扮',
    });
    audio.playMusic('build');
  }

  buildGardenFrame() {
    // mowed garden pad
    const padTex = canvasTexture(1024, 700, (ctx, w, h) => {
      ctx.fillStyle = '#9bd073';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 32; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(124,187,92,.16)' : 'rgba(190,226,146,.16)';
        ctx.fillRect(0, i * 24, w, 13);
      }
      for (let i = 0; i < 2400; i++) {
        ctx.strokeStyle = i % 3 ? 'rgba(91,152,69,.18)' : 'rgba(230,246,197,.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(Math.random() * w, Math.random() * h);
        ctx.lineTo(Math.random() * w, Math.random() * h - 2);
        ctx.stroke();
      }
      // stepping stones path
      ctx.fillStyle = 'rgba(216,203,172,.85)';
      for (let i = 0; i < 7; i++) {
        const x = w * 0.17 + i * 44 + Math.sin(i) * 20;
        const y = h * 0.72 - i * 38;
        ctx.beginPath();
        ctx.ellipse(x, y, 30, 18, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      // little dotted border
      ctx.strokeStyle = 'rgba(92,140,72,.25)';
      ctx.lineWidth = 10;
      ctx.setLineDash([2, 18]);
      roundRect(ctx, 14, 14, w - 28, h - 28, 90);
      ctx.stroke();
      ctx.setLineDash([]);
    });
    const padMesh = new THREE.Mesh(new THREE.BoxGeometry(11.7, 0.18, 7.8), new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.95 }));
    padMesh.position.set(0, 0.02, 0);
    padMesh.receiveShadow = true;
    this.scene.add(padMesh);
    // stone border
    const stone = new THREE.MeshStandardMaterial({ color: '#c9bda6', roughness: 0.95 });
    for (const [x, z, w, d] of [[0, 4.02, 12.1, 0.35], [0, -4.02, 12.1, 0.35], [5.95, 0, 0.35, 8.05], [-5.95, 0, 0.35, 8.05]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), stone);
      b.position.set(x, 0.08, z);
      b.receiveShadow = true;
      this.scene.add(b);
    }
    // pond
    this.pond = createPond({ radius: POND.r, seed: 240 });
    this.pond.group.position.set(POND.x, 0.14, POND.z);
    this.scene.add(this.pond.group);
    // small tree at the back left
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 2.2, 8), new THREE.MeshStandardMaterial({ color: '#9a6e48', roughness: 1 }));
    trunk.position.y = 1.1;
    tree.add(trunk);
    const leafColors = ['#79ba5b', '#8bcb68', '#68a94e'];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const blob = new THREE.Mesh(new THREE.SphereGeometry(0.9 + (i % 2) * 0.3, 14, 10), new THREE.MeshStandardMaterial({ color: leafColors[i % 3], roughness: 1 }));
      blob.position.set(Math.cos(a) * 1.1, 2.5 + (i % 3) * 0.3, Math.sin(a) * 0.8);
      blob.scale.y = 0.75;
      blob.castShadow = true;
      tree.add(blob);
    }
    tree.position.set(-6.0, 0, -2.3);
    this.scene.add(tree);
    // back fence
    for (let i = 0; i < 11; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.9, 5), new THREE.MeshStandardMaterial({ color: '#f4e7cc', roughness: 0.9 }));
      post.position.set(-6.4 + i * 1.28, 0.45, -4.7);
      this.scene.add(post);
    }
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 13.8, 4), new THREE.MeshStandardMaterial({ color: '#f4e7cc' }));
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 0.62, -4.7);
    this.scene.add(rail);
    // garden arch at the back
    const arch = new THREE.Group();
    const archMat = new THREE.MeshStandardMaterial({ color: '#f3e5c9', roughness: 0.85 });
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.5, 6), archMat);
      post.position.set(side * 2.1, 1.25, 0);
      arch.add(post);
    }
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-2.1, 2.5, 0), new THREE.Vector3(0, 3.3, 0), new THREE.Vector3(2.1, 2.5, 0));
    const top = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.1, 6, false), archMat);
    arch.add(top);
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const p = curve.getPoint(t);
      const flower = makeMergedFlower({ color: ['#ffadc8', '#ffd56a', '#c4a8ee', '#a6dce4'][i % 4], center: '#ffe17a', height: 0.24, petals: 6, scale: 0.5, seed: i + 2 });
      flower.position.copy(p).add(new THREE.Vector3(0, -0.18, 0.02));
      arch.add(flower);
    }
    arch.position.set(0, 0, -4.25);
    this.scene.add(arch);
    // little bench
    const bench = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#b68050', roughness: 0.9 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.5), wood);
    seat.position.y = 0.45;
    bench.add(seat);
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.45), wood);
      leg.position.set(side * 0.7, 0.22, 0);
      bench.add(leg);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 0.1), wood);
    back.position.set(0, 0.75, -0.25);
    bench.add(back);
    bench.position.set(-6.1, 0, 2.6);
    bench.rotation.y = 0.25;
    this.scene.add(bench);
    // a few flowers around the edge
    const edgeFlowers = [[-5.1, 3.1, '#ffafc9'], [5.1, 3.1, '#ffd15b'], [-4.8, -3.3, '#b8a2ee'], [5.0, -3.4, '#9bdbe5']];
    for (let e = 0; e < edgeFlowers.length; e++) {
      const [x, z, c] = edgeFlowers[e];
      const f = makeMergedFlower({ color: c, center: '#ffe076', height: 0.9, petals: 7, scale: 0.85, seed: e + 7 });
      f.position.set(x, 0, z);
      this.scene.add(f);
    }
    for (let i = 0; i < 6; i++) {
      const mush = makeMushroom({ cap: ['#f28b9e', '#f2c35b', '#c2a5e7'][i % 3], scale: 0.35 + (i % 2) * 0.18, seed: 250 + i });
      mush.position.set(-6.8 + i * 2.6, 0, 4.6);
      this.scene.add(mush);
    }
  }

  makeMarker() {
    const group = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.58, 32),
      new THREE.MeshBasicMaterial({ color: '#ffe28c', transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);
    group.position.y = 0.15;
    group.visible = false;
    group.userData.ring = ring;
    return group;
  }

  makeItem(type, { x, z, color = null, rot = 0, seed = 0, animate = false } = {}) {
    const def = ITEM_MAP[type] || GARDEN_ITEMS[0];
    const item = createGardenItem(def.id, { color, seed, scale: 0.95 });
    item.position.set(x, 0.14, z);
    item.rotation.y = rot;
    // a generous invisible tap target, so little fingers can find plants and the shovel
    const hitR = Math.max(0.55, (def.size || 1) * 0.62);
    const proxy = new THREE.Mesh(
      new THREE.SphereGeometry(hitR, 8, 6),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
    );
    proxy.position.y = Math.max(0.45, (def.size || 1) * 0.55);
    proxy.userData.hitProxy = true;
    item.add(proxy);
    this.scene.add(item);
    if (animate) {
      item.scale.setScalar(0.001);
      const t0 = performance.now();
      const grow = () => {
        const k = Math.min(1, (performance.now() - t0) / 320);
        item.scale.setScalar(0.95 * (0.001 + (1 - Math.pow(1 - k, 3)) * 0.999));
        if (k < 1 && this.scene) requestAnimationFrame(grow);
      };
      grow();
    }
    return item;
  }

  loadSavedGarden() {
    this.savedData = Array.isArray(this.app.save.garden) ? this.app.save.garden.filter(d => ITEM_MAP[d.type]).slice(0, 60) : [];
  }

  loadSavedGardenMeshes() {
    for (const d of this.savedData) {
      const group = this.makeItem(d.type, { x: d.x, z: d.z, color: d.color, rot: d.rot || 0, seed: d.seed || 0, animate: false });
      group.userData.itemType = d.type;
      this.placed.push({ group, data: { ...d } });
    }
    this.rebuildHitTargets();
    this.updateCount();
  }

  rebuildHitTargets() {
    this.hitTargets = this.placed.map(p => p.group);
  }

  addItem(type, x, z) {
    const def = ITEM_MAP[type];
    if (!def) return;
    this.pushHistory();
    const seed = this.itemSeed++;
    const color = def.colors[(this.colorPick[type] ?? 0) % def.colors.length];
    const group = this.makeItem(type, { x, z, color, rot: Math.random() * Math.PI * 2, seed, animate: true });
    const item = { group, data: { type, color, x, z, rot: group.rotation.y, seed } };
    this.placed.push(item);
    this.rebuildHitTargets();
    this.updateCount();
    this.save();
    this.tipEl?.classList.add('hidden');
    if (this.placed.length === 1) ui.hideGuide();
    const itemSound = {
      fountain: 'splash', bridge: 'splash', lantern: 'chime', lights: 'chime',
      butterflyHouse: 'chime', tree: 'dig', rocks: 'dig', swing: 'boing',
      snail: 'squeak', pinwheel: 'whoosh', rainbow: 'sparkle',
    }[type] || 'pop';
    audio.sfx(itemSound);
    this.sparkles.burst(new THREE.Vector3(x, 0.35, z), { count: 18, colors: ['#fff0a8', color, '#bde8a5'], speed: 1.5, upward: 2.2, size: 0.45, life: 0.9, radius: 0.3 });
    this.mei.playEmote(Math.random() > 0.6 ? 'jump' : 'happy');
    this.hearts.pop(new THREE.Vector3(x, 1.2, z), 1);
    if (this.placed.length === 3) ui.toast('第一件、第二件、第三件…花园有样子啦！', '🌱');
    if (this.placed.length === 6) {
      this.spawnButterflyGuests(4);
      ui.toast('花香飘出去啦，蝴蝶朋友来做客！', '🦋');
    }
    if (this.placed.length >= 10 && !this.butterflyBoosted) {
      this.butterflyBoosted = true;
      this.spawnButterflyGuests(3);
      this.sparkles.firework(new THREE.Vector3(x, 2.5, z), { count: 70, speed: 3, size: 0.45, life: 1.8, colors: ['#ffd76a', '#ffadc8', '#a9dcf2', '#c6adf0'] });
      audio.sfx('bloom');
      ui.confetti(35);
    }
    if (this.placed.length === 14) ui.toast('满当当的花园，连风都想多待一会儿～', '🌷', 2200);
  }

  spawnButterflyGuests(n) {
    const b = createButterflies({
      count: n, center: [0, 1.6, 0], radius: 8.5,
      seed: 320 + this.guestButterflies.length * 11, scale: 0.36,
    });
    this.scene.add(b.group);
    this.guestButterflies.push(b);
  }

  removeItem(item) {
    if (!item) return;
    this.pushHistory();
    const idx = this.placed.indexOf(item);
    this.placed.splice(idx, 1);
    this.scene.remove(item.group);
    this.disposeGroup(item.group);
    this.rebuildHitTargets();
    this.updateCount();
    this.save();
    this.sparkles.burst(new THREE.Vector3(item.data.x, 0.25, item.data.z), { count: 12, colors: ['#fff0cb', '#d8c5a7'], speed: 1.2, upward: 1.5, size: 0.35, life: 0.7 });
    audio.sfx('dig');
    // one shovel = one item; go back to planting so the next tap on the grass works
    this.tool = 'place';
    this.updateToolButtons();
    this.marker.visible = false;
    ui.toast('收好啦～点一下草地，就能继续种花', '🧺', 1600);
  }

  updateToolButtons() {
    if (!this.layer) return;
    this.layer.querySelector('[data-tool="place"]')?.classList.toggle('active', this.tool === 'place');
    this.layer.querySelector('[data-shovel]')?.classList.toggle('active', this.tool === 'shovel');
  }

  disposeGroup(group) {
    group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
      }
    });
  }

  pushHistory() {
    const snap = this.placed.map(p => ({ ...p.data }));
    this.history.push(snap);
    if (this.history.length > 20) this.history.shift();
  }

  undo() {
    if (!this.history.length) {
      ui.toast('还没有可以撤销的动作哦', '✦', 1400);
      return;
    }
    const snap = this.history.pop();
    for (const item of this.placed) {
      this.scene.remove(item.group);
      this.disposeGroup(item.group);
    }
    this.placed = [];
    for (const d of snap) {
      const group = this.makeItem(d.type, { x: d.x, z: d.z, color: d.color, rot: d.rot || 0, seed: d.seed || 0, animate: false });
      this.placed.push({ group, data: { ...d } });
    }
    this.rebuildHitTargets();
    this.updateCount();
    this.save();
    audio.sfx('tap');
  }

  clearAll() {
    if (!this.placed.length) return;
    this.pushHistory();
    for (const item of this.placed) {
      this.scene.remove(item.group);
      this.disposeGroup(item.group);
    }
    this.placed = [];
    this.rebuildHitTargets();
    this.updateCount();
    this.save();
    audio.sfx('whoosh');
  }

  save() {
    this.app.saveGarden(this.placed.map(p => ({ ...p.data })));
  }

  updateCount() {
    const n = this.placed.length;
    if (this.countEl) this.countEl.textContent = String(n);
    if (this.meterEl) this.meterEl.style.width = `${Math.min(1, n / 12) * 100}%`;
    if (this.helpEl) this.helpEl.classList.toggle('has-garden', n > 0);
  }

  buildUI() {
    const layer = this.mountLayer();
    layer.innerHTML = `
      ${this.header({ score: `<span class="build-leaf">${icon('leaf')}</span><b data-count>0</b><span class="score-total">件宝贝</span>` })}
      <div class="build-meter">
        <span class="build-meter-ic">${flowerSvg()}</span>
        <span class="build-meter-bar"><i data-meter></i></span>
        <span class="build-meter-label">花园能量</span>
      </div>
      <div class="build-tip" data-tip>${icon('paw')} 轻触草地，种下你喜欢的宝贝</div>
      <div class="build-dock">
        <div class="build-items-wrap">
          <div class="build-selected-name"><span data-selected-label>郁金香</span><i class="build-swatch" data-swatch></i></div>
          <div class="build-items" data-items>
            ${GARDEN_ITEMS.map((it, i) => `<button class="build-item ${i === 0 ? 'selected' : ''}" data-type="${it.id}" title="${it.name}">
              ${this.thumbnails[it.id] ? `<img src="${this.thumbnails[it.id]}" alt="${it.name}">` : `<span class="emoji">${it.emoji}</span>`}
              <span class="build-item-name">${it.name}</span>
            </button>`).join('')}
          </div>
        </div>
        <div class="build-tools">
          <button class="build-tool active" data-tool="place">${icon('flower')}<span>种下</span></button>
          <button class="build-tool" data-recolor>${icon('sparkle')}<span>换颜色</span></button>
          <button class="build-tool" data-shovel>${icon('dig')}<span>小铲子</span></button>
          <button class="build-tool" data-undo>${icon('undo')}<span>撤销</span></button>
          <button class="build-tool" data-clear>${icon('trash')}<span>清空</span></button>
          <button class="build-tool" data-night>${icon('moon')}<span data-night-label>夜晚</span></button>
          <button class="btn green build-finish" data-finish>${icon('check')} 完成花园</button>
        </div>
      </div>
    `;
    this.layer = layer;
    layer.classList.add('build-screen');
    this.countEl = layer.querySelector('[data-count]');
    this.meterEl = layer.querySelector('[data-meter]');
    this.selectedNameEl = layer.querySelector('[data-selected-label]');
    this.swatchEl = layer.querySelector('[data-swatch]');
    this.tipEl = layer.querySelector('[data-tip]');
    this.helpEl = layer.querySelector('.build-tip');
    this.itemsEl = layer.querySelector('[data-items]');
    this.bindHeader();
    this.itemsEl.querySelectorAll('[data-type]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.selected = btn.dataset.type;
        this.tool = 'place';
        this.pendingItem = null;
        this.itemsEl.querySelectorAll('[data-type]').forEach(b => b.classList.toggle('selected', b === btn));
        this.updateToolButtons();
        this.selectedNameEl.textContent = ITEM_MAP[this.selected]?.name || '';
        this.updateSwatch();
        this.marker.visible = false;
        audio.sfx('tap');
        this.tipEl.classList.remove('hidden');
      });
    });
    this.layer.querySelector('[data-tool="place"]').addEventListener('click', () => {
      this.tool = 'place';
      this.pendingItem = null;
      this.updateToolButtons();
      this.marker.visible = false;
      audio.sfx('tap');
    });
    this.layer.querySelector('[data-shovel]').addEventListener('click', () => {
      this.tool = this.tool === 'shovel' ? 'place' : 'shovel';
      this.pendingItem = null;
      this.updateToolButtons();
      this.marker.visible = false;
      ui.toast(this.tool === 'shovel' ? '点一下要收起的宝贝，就会帮你收好' : '继续种花吧', '🧺', 1800);
      audio.sfx('tap');
    });
    this.layer.querySelector('[data-recolor]').addEventListener('click', () => {
      const def = ITEM_MAP[this.selected];
      if (!def) return;
      if (def.colors.length < 2) {
        ui.toast(`这件${def.name}只有一种颜色，也很好看呀`, '🎨', 1400);
        audio.sfx('tap');
        return;
      }
      this.colorPick[this.selected] = ((this.colorPick[this.selected] ?? 0) + 1) % def.colors.length;
      this.updateSwatch();
      audio.sfx('pop');
      ui.toast(`下一件${def.name}换成新颜色啦～`, '🎨', 1500);
    });
    this.layer.querySelector('[data-undo]').addEventListener('click', () => this.undo());
    this.layer.querySelector('[data-clear]').addEventListener('click', () => {
      if (!this.placed.length) return;
      ui.confirm({ title: '把花园重新种一遍？', text: '现在的宝贝会暂时离开，不过你可以再种回来。', ok: '清空花园', cancel: '继续照顾', iconChar: '🌷', target: this.layer })
        .then(ok => { if (ok) this.clearAll(); });
    });
    this.layer.querySelector('[data-night]').addEventListener('click', (e) => {
      this.isNight = !this.isNight;
      e.currentTarget.querySelector('[data-night-label]').textContent = this.isNight ? '白天' : '夜晚';
      e.currentTarget.querySelector('.ic').outerHTML = icon(this.isNight ? 'sun' : 'moon');
      audio.sfx('chime', { freq: this.isNight ? 500 : 800 });
    });
    this.layer.querySelector('[data-finish]').addEventListener('click', () => this.finishGarden());
    this.updateSwatch();
    this.updateCount();
  }

  updateSwatch() {
    const def = ITEM_MAP[this.selected];
    if (!def || !this.swatchEl) return;
    this.swatchEl.style.background = def.colors[(this.colorPick[this.selected] ?? 0) % def.colors.length];
  }

  startGarden() {
    this.gardenStarted = true;
    this.tipEl?.classList.remove('hidden');
    ui.showGuide({
      key: 'mei',
      text: '先从花盆里挑一个宝贝，再点一点草地，它就会长出来。做完之后点“完成花园”，我会来看看！',
      speak: false, autoHide: 7, target: this.layer,
    });
  }

  groundPoint(p) {
    this.raycaster.setFromCamera(p.ndc, this.camera);
    const point = new THREE.Vector3();
    const hit = this.raycaster.ray.intersectPlane(this.groundPlane, point);
    if (!hit) return null;
    const x = point.x;
    const z = point.z;
    if (Math.abs(x) > PLOT.x || Math.abs(z) > PLOT.z) return { valid: false, x, z };
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.25) return { valid: false, x, z, water: true };
    return { valid: true, x, z };
  }

  onPointerMove(p) {
    if (!this.gardenStarted || this.finished) return;
    if (this.pendingItem) {
      const moved = Math.hypot(p.clientX - this.dragStart.x, p.clientY - this.dragStart.y);
      if (moved < 7) return;
      this.pushHistory();
      this.dragging = this.pendingItem;
      this.pendingItem = null;
      this.dragging.group.position.y = 0.22;
    }
    if (this.dragging) {
      const g = this.groundPoint(p);
      if (g && g.valid) {
        this.dragging.group.position.set(g.x, 0.2, g.z);
        this.dragging.data.x = g.x;
        this.dragging.data.z = g.z;
      }
      return;
    }
    const g = this.groundPoint(p);
    if (g) {
      this.marker.visible = g.valid && this.tool === 'place';
      this.marker.position.set(g.x, 0.15, g.z);
      this.marker.userData.ring.material.opacity = g.valid ? 0.55 : 0.18;
    } else {
      this.marker.visible = false;
    }
  }

  onPointerDown(p) {
    if (!this.gardenStarted || this.finished) return;
    this.raycaster.setFromCamera(p.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitTargets || [], true);
    if (hits.length) {
      let obj = hits[0].object;
      let item = null;
      while (obj) {
        item = this.placed.find(x => x.group === obj);
        if (item) break;
        obj = obj.parent;
      }
      if (item) {
        if (this.tool === 'shovel') {
          this.removeItem(item);
          return;
        }
        // hold the item gently; only a real drag commits an undo step
        this.pendingItem = item;
        this.dragStart = { x: p.clientX, y: p.clientY };
        item.group.position.y = 0.2;
        audio.sfx('tap');
        return;
      }
    }
    if (this.tool !== 'place') return;
    const g = this.groundPoint(p);
    if (!g) return;
    if (!g.valid) {
      if (g.water) {
        this.sparkles.burst(new THREE.Vector3(g.x, 0.2, g.z), { count: 10, colors: ['#c7f1ff', '#f0ffff'], speed: 1, upward: 1.6, size: 0.35, life: 0.7 });
        audio.sfx('splash');
        ui.toast('小鱼说：这里要留给水花呀', '🐟', 1600);
      } else {
        ui.toast('把宝贝种在花园里面吧～', '🌿', 1500);
      }
      return;
    }
    this.addItem(this.selected, g.x, g.z);
    this.marker.visible = false;
  }

  onPointerUp() {
    if (this.pendingItem) {
      this.pendingItem.group.position.y = 0.14;
      this.pendingItem = null;
      return;
    }
    if (!this.dragging) return;
    const item = this.dragging;
    const g = { x: item.group.position.x, z: item.group.position.z };
    if (Math.abs(g.x) > PLOT.x || Math.abs(g.z) > PLOT.z || Math.hypot(g.x - POND.x, g.z - POND.z) < POND.r) {
      // put it back to its old position
      const last = this.history[this.history.length - 1]?.find(x => x.seed === item.data.seed);
      if (last) { item.group.position.x = last.x; item.group.position.z = last.z; item.data.x = last.x; item.data.z = last.z; }
    }
    item.group.position.y = 0.14;
    item.data.x = item.group.position.x;
    item.data.z = item.group.position.z;
    this.dragging = null;
    this.save();
    audio.sfx('pop');
    this.sparkles.burst(new THREE.Vector3(item.data.x, 0.2, item.data.z), { count: 8, colors: ['#fff0ae', '#ffc4d2'], speed: 1, upward: 1.5, size: 0.3, life: 0.6 });
  }

  onPointerCancel() {
    if (this.pendingItem) {
      this.pendingItem.group.position.y = 0.14;
      this.pendingItem = null;
    }
    this.dragging = null;
  }

  finishGarden() {
    if (this.placed.length < 3) {
      ui.toast('先种下三件宝贝，花园才有样子哦～', '🌱', 1900);
      audio.sfx('tap');
      return;
    }
    this.save();
    this.finished = true;
    this.marker.visible = false;
    audio.sfx('fanfare');
    ui.confetti(60);
    this.sparkles.firework(new THREE.Vector3(0, 4, 0), { count: 100, speed: 4.5, size: 0.5, life: 2, colors: ['#ffd86e', '#ffaac8', '#a8dcf1', '#c8a8f0'] });
    this.mei.playEmote('jump');
    this.showResult({
      title: '美美的梦幻花园',
      sub: this.placed.length >= 10 ? pickNarration('build_result_big') : pickNarration('build_result_cozy'),
      score: this.placed.length,
      scoreLabel: '件花园宝贝',
      stats: [
        { value: String(Math.min(6, 1 + Math.floor(this.placed.length / 2))), label: '蝴蝶朋友' },
        { value: this.isNight ? '夜晚' : '白天', label: '花园时光' },
      ],
      fact: `🦋 ${CHARACTERS.mei.fact}`,
    });
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!this.camera) return;
    const narrow = w / h < 0.9;
    this.camera.aspect = w / h;
    this.camera.fov = narrow ? 50 : 42;
    this.camera.position.set(0, narrow ? 14.8 : 9.2, narrow ? 19.0 : 14.2);
    this.camera.lookAt(0, narrow ? 1.3 : 1.1, 0);
    this.camera.updateProjectionMatrix();
    this.sparkles?.setPixelRatio(this.app.pixelRatio);
  }

  update(dt, elapsed) {
    this.time += dt;
    this.sky.update(dt, elapsed);
    const target = this.isNight ? 'night' : 'day';
    this.paletteTimer -= dt;
    if (this.paletteTimer <= 0) {
      this.paletteTimer = 0.2;
      this.sky.setPalette(target, 0.07);
      this.lights.apply(this.sky.current, 0.6);
    }
    this.nightLevel += ((this.isNight ? 1 : 0) - this.nightLevel) * Math.min(1, dt * 1.2);
    this.fireflies?.setIntensity(this.nightLevel * 1.2);
    this.fireflies?.update(elapsed);
    this.grass.update(elapsed);
    this.flowers.update(elapsed);
    this.island.update(dt, elapsed);
    this.pond.update(elapsed);
    this.pollen.update(elapsed);
    this.petals.update(dt, elapsed);
    this.clouds?.update(dt, elapsed);
    this.ambientButterflies.update(dt, elapsed);
    this.guestButterflies.forEach(b => b.update(dt, elapsed));
    this.butterflies = this.ambientButterflies;
    this.sparkles.update(dt);
    this.hearts.update(dt);
    this.mei.update(dt, elapsed);
    this.butterflyBoosted = this.butterflyBoosted || this.placed.length >= 10;
    for (const item of this.placed) updateGardenItem(item.group, elapsed);
    if (this.marker.visible) {
      this.marker.userData.ring.material.opacity = 0.45 + Math.sin(elapsed * 3) * 0.18;
      this.marker.scale.setScalar(1 + Math.sin(elapsed * 2.4) * 0.05);
    }
    // slow camera breathing
    if (!this.finished) {
      const narrow = window.innerWidth / window.innerHeight < 0.9;
      this.camera.position.x = Math.sin(elapsed * 0.12) * 0.25;
      this.camera.lookAt(0, narrow ? 1.3 : 1.1, 0);
    }
  }

  exitAudio() {
    audio.stopMusic(0.3);
  }

  dispose() {
    this.finished = true;
    super.dispose();
  }
}
