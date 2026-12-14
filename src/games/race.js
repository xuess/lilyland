import * as THREE from 'three';
import { MiniGame } from './base.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { icon, starSvg } from '../core/icons.js';
import { createCharacter, CHARACTERS } from '../core/characters.js';
import {
  createSky, createLights, createWaterRibbon, createGrassField, createFlowerField,
  makeHeroFlower, makeMergedFlower, makeMushroom, makeRock, createLantern, makeBunting, createPollen,
  createButterflies, createFallingPetals, createFireflies, createClouds, makeBalloon,
  makeCanvas, canvasTexture, roundRect, drawStar, mulberry32,
} from '../core/scenery.js';
import { Sparkles, FloatingHearts } from '../core/particles.js';

const UP = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(0, 0, 1);
const PATH_POINTS = [
  [0, 0, 12], [0, 0, 0], [3, 0.5, -20], [11, 1.4, -40], [8, 2.3, -60], [-3, 2.8, -80],
  [-11, 2.2, -100], [-8, 3.2, -122], [3, 4.0, -143], [13, 3.0, -165], [8, 1.6, -187],
  [-2, 0.6, -207], [-9, 1.0, -228], [-4, 0.4, -250], [4, 0.2, -272], [1, 0, -292],
];

const DEW_T = [];
for (let i = 0; i < 38; i++) DEW_T.push(0.055 + i * 0.0225);
const RINGS = [
  { t: 0.14, lat: -1.7 }, { t: 0.3, lat: 1.2 }, { t: 0.47, lat: 0.1 },
  { t: 0.64, lat: -1.0 }, { t: 0.8, lat: 1.5 },
];
const OBSTACLES = [
  { t: 0.095, lat: 1.9 }, { t: 0.21, lat: -2.2 }, { t: 0.365, lat: 0.5 },
  { t: 0.515, lat: -1.9 }, { t: 0.695, lat: 2.2 }, { t: 0.765, lat: -0.6 },
  { t: 0.875, lat: 1.7 }, { t: 0.935, lat: -2.1 },
];

const STAGES = [
  { t: 0, name: '蜜糖花溪', note: '顺着小溪出发啦', palette: 'sunset' },
  { t: 0.34, name: '萤光林', note: '灯笼亮起来了', palette: 'dusk' },
  { t: 0.68, name: '彩虹瀑', note: '最后一段，冲呀', palette: 'night' },
];

const BONUS_T = [0.27, 0.58, 0.83];

const smooth = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function ribbonGeometry(curve, width, segments, yOffset = 0) {
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(Math.min(0.9999, t));
    const tan = curve.getTangentAt(Math.min(0.9999, t)).normalize();
    const side = new THREE.Vector3().crossVectors(tan, UP).normalize();
    const l = p.clone().addScaledVector(side, width / 2); l.y += yOffset;
    const r = p.clone().addScaledVector(side, -width / 2); r.y += yOffset;
    pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
    uv.push(t * 18, 1, t * 18, 0);
    if (i < segments) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function archGroup(curve, t, { finish = false, small = false } = {}) {
  const p = curve.getPointAt(t);
  const tan = curve.getTangentAt(t).normalize();
  const g = new THREE.Group();
  g.position.copy(p);
  g.rotation.y = Math.atan2(-tan.x, -tan.z);
  const r = small ? 4.0 : 5.4;
  const archMat = new THREE.MeshStandardMaterial({ color: '#c48d59', roughness: 0.9 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(r, 0.16, 8, 40, Math.PI), archMat);
  g.add(arch);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.2, 6), archMat);
    post.position.set(side * r, -0.6, 0);
    g.add(post);
  }
  if (!small) {
    const bannerTex = canvasTexture(512, 180, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = finish ? 'rgba(255,241,196,.95)' : 'rgba(255,250,235,.95)';
      roundRect(ctx, 6, 6, w - 12, h - 12, 30);
      ctx.fill();
      ctx.strokeStyle = finish ? '#ffb05b' : '#8cc468';
      ctx.lineWidth = 7;
      roundRect(ctx, 6, 6, w - 12, h - 12, 30);
      ctx.stroke();
      ctx.fillStyle = finish ? '#a56525' : '#537d3d';
      ctx.textAlign = 'center';
      ctx.font = '400 60px "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.fillText(finish ? '终点 · 彩虹花门' : '莉莉兰小溪', w / 2, 102);
      ctx.fillStyle = finish ? '#e49b3f' : '#a9c47a';
      ctx.font = '400 22px "PingFang SC", sans-serif';
      ctx.fillText(finish ? '✦ 点点的冒险终点 ✦' : '顺着水流，出发啦！', w / 2, 138);
      if (finish) { drawStar(ctx, 60, 90, 13, 5); drawStar(ctx, w - 60, 90, 13, 5); }
    });
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(small ? 4.2 : 6.4, small ? 1.4 : 2.25),
      new THREE.MeshStandardMaterial({ map: bannerTex, transparent: true, side: THREE.DoubleSide, roughness: 0.9 })
    );
    banner.position.set(0, r - 0.7, 0.05);
    g.add(banner);
  }
  // flowers on the arch
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    const flower = makeMergedFlower({
      color: finish ? ['#ffd15b', '#ffa7c4', '#c4a6ee'][i % 3] : ['#ffaac8', '#ffd36a', '#bca6ee', '#a5dce1'][i % 4],
      center: '#ffe47a', height: 0.2, petals: 6, scale: 0.55, seed: i + 2,
    });
    flower.position.set(Math.cos(a) * (r + 0.08), Math.sin(a) * (r + 0.08) - 0.05, 0.12);
    g.add(flower);
  }
  return g;
}

function simpleTree(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, 2.0 * scale, 7), new THREE.MeshStandardMaterial({ color: '#9a6e48', roughness: 1 }));
  trunk.position.y = 1.0 * scale;
  g.add(trunk);
  const colors = ['#78b95b', '#8cc96b', '#69a94f'];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const blob = new THREE.Mesh(new THREE.SphereGeometry(0.8 * scale, 12, 9), new THREE.MeshStandardMaterial({ color: colors[i % 3], roughness: 1 }));
    blob.position.set(Math.cos(a) * 0.8 * scale, (2.2 + (i % 2) * 0.4) * scale, Math.sin(a) * 0.6 * scale);
    blob.scale.y = 0.75;
    g.add(blob);
  }
  return g;
}

export class RaceGame extends MiniGame {
  constructor(app) {
    super(app, 'race');
    this.t = 0.018;
    this.prevT = this.t;
    this.offset = 0;
    this.offsetTarget = 0;
    this.hop = 0;
    this.hopVel = 0;
    this.speed = 8.2;
    this.boost = 0;
    this.slow = 0;
    this.bank = 0;
    this.dew = 0;
    this.ringsHit = 0;
    this.ringStreak = 0;
    this.bestRingStreak = 0;
    this.bonus = 0;
    this.stage = 0;
    this.flyLevel = 0;
    this.lastNearToast = -99;
    this.raceTime = 0;
    this.raceStarted = false;
    this.countdown = 0;
    this.finishedRace = false;
    this.pointer = { active: false, moved: false, lastX: 0, startX: 0, startOffset: 0 };
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.dewItems = [];
    this.ringItems = [];
    this.obstacleItems = [];
    this.bonusItems = [];
    this.sparkTimer = 0;
    this.bloomStrength = 0.52;
    this.bloomRadius = 0.6;
    this.bloomThreshold = 0.8;
    this.exposure = 0.97;
  }

  async enter() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 500);
    this.sky = createSky(this.scene, { phase: 'sunset', clouds: 12 });
    this.lights = createLights(this.scene, { shadow: true, shadowSize: (navigator.maxTouchPoints || 0) > 0 || window.innerWidth < 800 ? 1024 : 2048, sunDistance: 50 });
    this.lights.apply(this.sky.current, 1);
    this.curve = new THREE.CatmullRomCurve3(
      PATH_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal', 0.5
    );
    this.length = this.curve.getLength();
    this.buildRiver();
    this.buildScenery();
    this.buildPlay();
    this.buildItems();
    this.buildArches();
    this.buildAmbient();
    this.buildUI();
    this.resize();
    this.setCameraToStart();
    this.showIntro({
      kicker: 'LEAF BOARD ADVENTURE',
      description: '点点踩着一片大叶子，要顺着彩虹小溪冲下去啦！<b>左右拖动屏幕</b>躲开木头和水花，<b>点叶子按钮</b>跳过障碍。一路会经过蜜糖花溪、萤光林和彩虹瀑，收集露珠、穿过光环，还能找到金色小花。没有失败，放心出发！',
      tips: [
        { icon: 'paw', text: '左右拖动来躲闪' },
        { icon: 'jump', text: '点叶子跳起来' },
        { icon: 'star', text: '收集露珠和光环' },
      ],
      starNote: '冲到终点，点亮一颗勇敢星星',
      onStart: () => this.beginRace(),
      startLabel: '冲呀！',
    });
  }

  buildRiver() {
    this.bankGeo = ribbonGeometry(this.curve, 34, 300, -0.35);
    const bankTex = canvasTexture(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#87c163';
      ctx.fillRect(0, 0, w, h);
      const rng = mulberry32(355);
      for (let i = 0; i < 3400; i++) {
        ctx.strokeStyle = rng() > 0.5 ? 'rgba(82,142,58,.2)' : 'rgba(216,242,162,.22)';
        ctx.lineWidth = 1;
        const x = rng() * w, y = rng() * h;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rng() - 0.5) * 4, y - 2 - rng() * 5); ctx.stroke();
      }
      for (let i = 0; i < 180; i++) {
        const x = rng() * w, y = rng() * h;
        ctx.fillStyle = ['#fff3ce', '#ffd360', '#ffc3d7', '#d6c2f2'][i % 4];
        ctx.beginPath(); ctx.arc(x, y, 1.2 + rng() * 2.3, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = 0; i < 34; i++) {
        const x = rng() * w, y = rng() * h;
        const g = ctx.createRadialGradient(x, y, 2, x, y, 20 + rng() * 26);
        g.addColorStop(0, 'rgba(54,108,43,.14)'); g.addColorStop(1, 'rgba(54,108,43,0)');
        ctx.fillStyle = g; ctx.fillRect(x - 50, y - 50, 100, 100);
      }
    }, { repeat: [1, 1] });
    bankTex.wrapS = bankTex.wrapT = THREE.RepeatWrapping;
    const bankMat = new THREE.MeshStandardMaterial({ map: bankTex, roughness: 1, side: THREE.DoubleSide });
    this.bankMesh = new THREE.Mesh(this.bankGeo, bankMat);
    this.bankMesh.receiveShadow = true;
    this.scene.add(this.bankMesh);
    this.sandGeo = ribbonGeometry(this.curve, 13, 300, 0.02);
    const sandMat = new THREE.MeshStandardMaterial({ color: '#e6cf9f', roughness: 0.95, side: THREE.DoubleSide });
    this.sand = new THREE.Mesh(this.sandGeo, sandMat);
    this.sand.receiveShadow = true;
    this.scene.add(this.sand);
    this.river = createWaterRibbon(this.curve, { width: 10, segments: 300, colorA: '#55c8df', colorB: '#1d7fa4' });
    this.river.mesh.position.y = 0.06;
    this.scene.add(this.river.mesh);
    // soft riverbed darkness
    this.scene.add(new THREE.Mesh(ribbonGeometry(this.curve, 10.5, 200, -0.24), new THREE.MeshBasicMaterial({ color: '#2a758d', side: THREE.DoubleSide, transparent: true, opacity: 0.25 })));
  }

  buildScenery() {
    const rng = mulberry32(321);
    const up = UP;
    const flowers = ['#ffaac8', '#ffd15c', '#c6a5ee', '#a4dce4', '#ffb68c', '#fff1b8'];
    this.scenery = new THREE.Group();
    this.scene.add(this.scenery);
    const n = 58;
    for (let i = 0; i < n; i++) {
      const t = 0.035 + rng() * 0.92;
      const p = this.curve.getPointAt(t);
      const tan = this.curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(tan, up).normalize();
      const dir = rng() > 0.5 ? 1 : -1;
      const lat = 6.5 + rng() * 9.5;
      const pos = p.clone().addScaledVector(side, dir * lat);
      pos.y = p.y - 0.3;
      const type = rng();
      if (type < 0.33) {
        const s = 1.5 + rng() * 1.4;
        const f = makeMergedFlower({ color: flowers[Math.floor(rng() * flowers.length)], center: '#ffdf73', height: 2.2 + rng() * 2.2, petals: 8, scale: s, seed: i + 3 });
        f.position.copy(pos);
        f.rotation.y = rng() * Math.PI * 2;
        this.scenery.add(f);
      } else if (type < 0.55) {
        const m = makeMushroom({ cap: flowers[Math.floor(rng() * flowers.length)], scale: 1.2 + rng() * 1.6, seed: i + 30, glow: rng() > 0.75 });
        m.position.copy(pos);
        this.scenery.add(m);
      } else if (type < 0.7) {
        const tree = simpleTree(1.0 + rng() * 1.4);
        tree.position.copy(pos);
        tree.rotation.y = rng() * 6.28;
        this.scenery.add(tree);
      } else if (type < 0.8) {
        const rock = makeRock({ color: '#a89a85', scale: 0.8 + rng() * 1.3, seed: i + 40, moss: true });
        rock.position.copy(pos);
        this.scenery.add(rock);
      } else if (type < 0.9) {
        const lantern = createLantern({ color: rng() > 0.5 ? '#ffcf7f' : '#ffb3c4', scale: 0.8 + rng() * 0.5, cord: 0.45, glow: true });
        lantern.position.copy(pos).add(new THREE.Vector3(0, 2.3, 0));
        this.scenery.add(lantern);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.3, 5), new THREE.MeshStandardMaterial({ color: '#8d6848', roughness: 1 }));
        pole.position.copy(pos).add(new THREE.Vector3(0, 1.15, 0));
        this.scenery.add(pole);
      } else {
        if (rng() > 0.35) {
          const extra = makeMergedFlower({ color: flowers[Math.floor(rng() * flowers.length)], center: '#ffe076', height: 1.4 + rng() * 1.8, petals: 7, scale: 0.9 + rng() * 0.8, seed: i + 5 });
          extra.position.copy(pos);
          this.scenery.add(extra);
          continue;
        }
        const island = new THREE.Group();
        const top = new THREE.Mesh(new THREE.SphereGeometry(1.2 + rng() * 0.7, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: '#8fc66b', roughness: 1 }));
        top.scale.y = 0.26;
        island.add(top);
        const rock = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 8), new THREE.MeshStandardMaterial({ color: '#9d8069', roughness: 1 }));
        rock.rotation.x = Math.PI;
        rock.position.y = -1.0;
        island.add(rock);
        const fl = makeMergedFlower({ color: flowers[i % flowers.length], center: '#ffe076', height: 0.9, petals: 6, scale: 0.65, seed: i + 7 });
        fl.position.set(0.3, 0.1, 0.1);
        island.add(fl);
        island.position.copy(pos).add(new THREE.Vector3(0, 9 + rng() * 4, 0));
        island.scale.setScalar(0.65 + rng() * 0.25);
        island.userData.phase = i * 1.3;
        this.scenery.add(island);
        this.floatingIslets = this.floatingIslets || [];
        this.floatingIslets.push(island);
      }
    }
    // grass tufts along the banks
    const tuftGeo = new THREE.ConeGeometry(0.11, 0.52, 4);
    const tuftMat = new THREE.MeshLambertMaterial({ color: '#6eab55' });
    const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, 360);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 360; i++) {
      const t = 0.02 + rng() * 0.96;
      const p = this.curve.getPointAt(t);
      const tan = this.curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(tan, up).normalize();
      const lat = (rng() > 0.5 ? 1 : -1) * (6 + rng() * 10.5);
      dummy.position.copy(p).addScaledVector(side, lat);
      dummy.position.y = p.y - 0.26;
      dummy.rotation.y = rng() * 6.28;
      dummy.scale.set(0.8 + rng() * 0.9, 0.8 + rng() * 1.4, 0.8 + rng() * 0.9);
      dummy.updateMatrix();
      tufts.setMatrixAt(i, dummy.matrix);
    }
    tufts.instanceMatrix.needsUpdate = true;
    this.scenery.add(tufts);
    // mid-river flower arches
    for (const t of [0.38, 0.66]) {
      const arch = archGroup(this.curve, t, { small: true });
      this.scenery.add(arch);
    }
    // bunting across the river
    for (const t of [0.24, 0.56, 0.86]) {
      const p = this.curve.getPointAt(t);
      const tan = this.curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(tan, UP).normalize();
      const g = new THREE.Group();
      g.position.copy(p).add(new THREE.Vector3(0, 4.2, 0));
      g.rotation.y = Math.atan2(tan.x, tan.z);
      const bunting = makeBunting({ length: 11, colors: ['#ffd15c', '#ff9eb4', '#a6dce4', '#c3a6ed'], seed: Math.floor(t * 100) });
      bunting.rotation.x = 0.1;
      g.add(bunting);
      this.scenery.add(g);
    }
    // clouds below/above
    for (let i = 0; i < 7; i++) {
      const t = rng();
      const p = this.curve.getPointAt(clamp(t, 0.05, 0.95));
      const c = createClouds(1, { radius: 1, y: 0, seed: 330 + i });
      c.group.children[0].position.set(p.x + (rng() - 0.5) * 35, p.y - 6 - rng() * 8, p.z + (rng() - 0.5) * 20);
      c.group.children[0].material.opacity = 0.45;
      c.group.children[0].scale.set(18 + rng() * 18, 8 + rng() * 6, 1);
      this.scene.add(c.group);
    }
  }

  buildPlay() {
    this.rider = new THREE.Group();
    this.tilt = new THREE.Group();
    this.rider.add(this.tilt);
    this.scene.add(this.rider);
    // leaf board
    const shape = new THREE.Shape();
    shape.moveTo(0, -1.4);
    shape.bezierCurveTo(0.9, -0.9, 1.15, 0.1, 0.7, 1.5);
    shape.bezierCurveTo(0.3, 2.0, -0.3, 2.0, -0.7, 1.5);
    shape.bezierCurveTo(-1.15, 0.1, -0.9, -0.9, 0, -1.4);
    const geo = new THREE.ShapeGeometry(shape, 24);
    geo.rotateX(Math.PI / 2);
    const leafMat = new THREE.MeshStandardMaterial({ color: '#61b35b', roughness: 0.55, side: THREE.DoubleSide, emissive: '#3b7f42', emissiveIntensity: 0.12 });
    const board = new THREE.Mesh(geo, leafMat);
    board.position.y = 0.05;
    board.castShadow = true;
    this.tilt.add(board);
    // leaf rim + vein
    const rim = new THREE.Mesh(geo.clone(), new THREE.MeshBasicMaterial({ color: '#8fd477', wireframe: true, transparent: true, opacity: 0.4 }));
    rim.position.y = 0.071;
    this.tilt.add(rim);
    const vein = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 5), new THREE.MeshStandardMaterial({ color: '#c8e89b' }));
    vein.rotation.x = Math.PI / 2;
    vein.position.set(0, 0.09, 0.1);
    this.tilt.add(vein);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const v = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.9 - i * 0.12, 4), new THREE.MeshStandardMaterial({ color: '#c8e89b' }));
        v.position.set(side * 0.34, 0.085, 0.5 - i * 0.45);
        v.rotation.z = side * 0.85;
        v.rotation.x = Math.PI / 2;
        this.tilt.add(v);
      }
    }
    this.dian = createCharacter('dian', { scale: 1.15 });
    this.dian.group.position.set(0, 0.16, -0.05);
    this.dian.group.rotation.y = 0;
    this.tilt.add(this.dian.group);
    // soft blob shadow
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), new THREE.MeshBasicMaterial({ color: '#19465a', transparent: true, opacity: 0.22, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    this.shadow = shadow;
    this.scene.add(shadow);
    this.splashGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeWaterGlow(), color: '#bff6ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    this.splashGlow.scale.set(3, 3, 1);
    this.scene.add(this.splashGlow);
  }

  buildItems() {
    const up = UP;
    // dewdrops
    DEW_T.forEach((t, i) => {
      const p = this.curve.getPointAt(t);
      const tan = this.curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(tan, up).normalize();
      const lat = Math.sin(i * 0.83) * 2.5;
      const pos = p.clone().addScaledVector(side, lat).add(new THREE.Vector3(0, 1.15, 0));
      const group = new THREE.Group();
      group.position.copy(pos);
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 9), new THREE.MeshStandardMaterial({ color: '#a9f0ff', emissive: '#5cd8ed', emissiveIntensity: 1.2, roughness: 0.2, transparent: true, opacity: 0.92 }));
      drop.scale.y = 1.35;
      group.add(drop);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeWaterGlow(), color: '#bdf7ff', transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      glow.scale.set(1.2, 1.2, 1);
      group.add(glow);
      this.scene.add(group);
      this.dewItems.push({ t, lat, group, drop, glow, collected: false, phase: i * 1.37 });
    });
    // rings
    for (const def of RINGS) {
      const p = this.curve.getPointAt(def.t);
      const tan = this.curve.getTangentAt(def.t).normalize();
      const side = new THREE.Vector3().crossVectors(tan, up).normalize();
      const group = new THREE.Group();
      group.position.copy(p).addScaledVector(side, def.lat).add(new THREE.Vector3(0, 1.15, 0));
      group.quaternion.setFromUnitVectors(FORWARD, tan);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 40), new THREE.MeshStandardMaterial({ color: '#ffe17a', emissive: '#ffc43d', emissiveIntensity: 0.7, roughness: 0.35 }));
      group.add(ring);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeWaterGlow(), color: '#ffe9a0', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      halo.scale.set(4.5, 4.5, 1);
      group.add(halo);
      for (let i = 0; i < 3; i++) {
        const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeWaterGlow(), color: '#fff3be', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
        const a = i / 3 * Math.PI * 2;
        spark.position.set(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0);
        spark.scale.set(0.5, 0.5, 1);
        group.add(spark);
      }
      this.scene.add(group);
      this.ringItems.push({ ...def, group, ring, collected: false });
    }
    // friendly river obstacles
    for (const def of OBSTACLES) {
      const p = this.curve.getPointAt(def.t);
      const tan = this.curve.getTangentAt(def.t).normalize();
      const side = new THREE.Vector3().crossVectors(tan, up).normalize();
      const group = new THREE.Group();
      group.position.copy(p).addScaledVector(side, def.lat).add(new THREE.Vector3(0, 0.09, 0));
      group.rotation.y = Math.atan2(tan.x, tan.z);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 12), new THREE.MeshStandardMaterial({ color: '#6b9b6c', roughness: 0.8 }));
      group.add(pad);
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 2.2, 8), new THREE.MeshStandardMaterial({ color: '#a77b52', roughness: 0.9 }));
      log.rotation.z = Math.PI / 2;
      log.position.y = 0.22;
      group.add(log);
      const mushroom = makeMushroom({ cap: '#f0a66d', scale: 0.4, seed: 500 + Math.floor(def.t * 100) });
      mushroom.position.set(0.4, 0.15, 0.1);
      group.add(mushroom);
      this.scene.add(group);
      this.obstacleItems.push({ ...def, group, hit: false });
    }
    // golden lilies: a big bonus for the brave
    for (let i = 0; i < BONUS_T.length; i++) {
      const t = BONUS_T[i];
      const p = this.curve.getPointAt(t);
      const tan = this.curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(tan, up).normalize();
      const lat = Math.sin(i * 2.4) * 1.5;
      const group = new THREE.Group();
      const baseY = p.y + 1.15;
      group.position.copy(p).addScaledVector(side, lat).add(new THREE.Vector3(0, 1.15, 0));
      const flower = makeHeroFlower({ color: '#ffd15b', center: '#fff6cf', height: 0.55, petals: 8, scale: 0.55, seed: 600 + i, glow: true });
      group.add(flower);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeWaterGlow(), color: '#ffe9a0', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      halo.scale.set(2.6, 2.6, 1);
      group.add(halo);
      this.scene.add(group);
      this.bonusItems.push({ t, lat, group, halo, baseY, collected: false, phase: i * 2.1 });
    }
  }

  buildArches() {
    this.startArch = archGroup(this.curve, 0.025, { finish: false });
    this.scene.add(this.startArch);
    this.finishArch = archGroup(this.curve, 0.985, { finish: true });
    this.scene.add(this.finishArch);
  }

  buildAmbient() {
    this.sparkles = new Sparkles({ max: 900, pixelRatio: this.app.pixelRatio });
    this.scene.add(this.sparkles.points);
    this.pollen = createPollen({ count: 52, bounds: { x: 16, y: 6, z: 16 }, center: [0, 0, 0], seed: 400, size: 0.7, color: '#fff5cc' });
    this.scene.add(this.pollen.points);
    this.nightFlies = createFireflies({ count: 42, bounds: { x: 17, y: 5, z: 17 }, center: [0, 1.5, 0], seed: 430, size: 1.0, intensity: 0 });
    this.scene.add(this.nightFlies.points);
    this.butterflies = [];
    for (const t of [0.24, 0.56, 0.86]) {
      const p = this.curve.getPointAt(t);
      const b = createButterflies({ count: 4, center: [p.x, p.y + 2, p.z], radius: 7, seed: 410 + t * 100, scale: 0.35 });
      this.scene.add(b.group);
      this.butterflies.push(b);
    }
    this.petals = createFallingPetals({ count: 26, bounds: { x: 40, y: 14, z: 40 }, seed: 420 });
    this.petals.mesh.position.set(0, 2, 0);
    this.scene.add(this.petals.mesh);
  }

  buildUI() {
    const layer = this.mountLayer();
    layer.innerHTML = `
      ${this.header({ score: `<span class="race-dew-ic">${icon('drop')}</span><b data-dew>0</b><span class="score-total">颗露珠</span>` })}
      <div class="race-progress" data-progress-wrap>
        <span class="race-progress-label">起点</span>
        <span class="race-progress-track"><i data-progress></i><span class="race-zone" style="left:34%"></span><span class="race-zone" style="left:68%"></span><b class="race-progress-leaf">${icon('leaf')}</b></span>
        <span class="race-progress-label">终点</span>
      </div>
      <div class="race-hint" data-hint>${icon('paw')} 左右拖动躲闪 · 点叶子跳起来</div>
      <div class="race-speed" data-speed></div>
      <div class="race-countdown" data-countdown></div>
      <button class="race-jump" data-jump>
        <span class="race-jump-ic">${icon('jump')}</span>
        <span>跳</span>
      </button>
      <div class="race-footer">没有失败 · 放轻松，顺着小溪去冒险</div>
    `;
    this.layer = layer;
    this.dewEl = layer.querySelector('[data-dew]');
    this.progressEl = layer.querySelector('[data-progress]');
    this.progressLeaf = layer.querySelector('.race-progress-leaf');
    this.hintEl = layer.querySelector('[data-hint]');
    this.countdownEl = layer.querySelector('[data-countdown]');
    this.jumpBtn = layer.querySelector('[data-jump]');
    this.speedEl = layer.querySelector('[data-speed]');
    this.bindHeader();
    this.jumpBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.jump();
    });
    setTimeout(() => { if (this.hintEl) this.hintEl.classList.add('hidden'); }, 8500);
  }

  setCameraToStart() {
    this.t = 0.018;
    this.updateRider();
    const ct = 0;
    const cp = this.curve.getPointAt(ct);
    const camTan = this.curve.getTangentAt(ct).normalize();
    const camSide = new THREE.Vector3().crossVectors(camTan, UP).normalize();
    const ahead = this.curve.getPointAt(0.05);
    this.camPos.copy(cp).addScaledVector(camSide, 0).add(new THREE.Vector3(0, 3.5, 0));
    this.camLook.copy(ahead).add(new THREE.Vector3(0, 1.35, 0));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.camera.fov = window.innerWidth / window.innerHeight < 0.9 ? 68 : 60;
    this.camera.updateProjectionMatrix();
  }

  beginRace() {
    this.raceStarted = true;
    this.countdown = 3.4;
    this.t = 0.018;
    this.prevT = this.t;
    this.offset = 0;
    this.offsetTarget = 0;
    this.hop = 0;
    this.hopVel = 0;
    this.dew = 0;
    this.ringsHit = 0;
    this.ringStreak = 0;
    this.bestRingStreak = 0;
    this.bonus = 0;
    this.stage = 0;
    this.flyLevel = 0;
    this.raceTime = 0;
    this.finishedRace = false;
    this.dewEl.textContent = '0';
    this.sky.setPalette('sunset', 0.5);
    this.lights.apply(this.sky.current, 1);
    audio.stopMusic(0.5);
    audio.playMusic('race');
    this.countdownEl.classList.add('show');
    this.countdownEl.textContent = '3';
    this.lastCountdown = 3;
    audio.sfx('countdown', { note: 60 });
    ui.showGuide({ key: 'dian', text: '准备好！左右拖动屏幕控制叶子，点右下角的大叶子跳起来。', speak: false, autoHide: 4, target: this.layer });
    this.updateRider();
  }

  jump() {
    if (!this.raceStarted || this.countdown > 0 || this.finishedRace) return;
    if (this.hop <= 0.01) {
      this.hopVel = 6.8;
      this.hop = 0.02;
      audio.sfx('boing');
      this.sparkles.burst(this.rider.position.clone().add(new THREE.Vector3(0, 0.3, 0)), { count: 14, colors: ['#d9fbff', '#7dd9e8', '#ffffff'], speed: 1.7, upward: 2.2, size: 0.4, life: 0.7 });
    }
  }

  onPointerDown(p) {
    if (!this.raceStarted || this.countdown > 0 || this.finishedRace) return;
    this.pointer.active = true;
    this.pointer.moved = false;
    this.pointer.lastX = p.clientX;
    this.pointer.startX = p.clientX;
    this.pointer.startOffset = this.offsetTarget;
  }

  onPointerMove(p) {
    if (!this.pointer.active || this.finishedRace) return;
    const dx = p.clientX - this.pointer.lastX;
    if (Math.abs(p.clientX - this.pointer.startX) > 5) this.pointer.moved = true;
    if (this.pointer.moved) {
      this.offsetTarget = clamp(this.offsetTarget + dx * 0.013, -3.6, 3.6);
    }
    this.pointer.lastX = p.clientX;
  }

  onPointerUp() {
    if (!this.pointer.active) return;
    this.pointer.active = false;
    if (!this.pointer.moved) this.jump();
  }

  onKeyDown(e) {
    if (!this.raceStarted || this.finishedRace) return;
    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') this.offsetTarget = clamp(this.offsetTarget - 0.55, -3.6, 3.6);
    if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') this.offsetTarget = clamp(this.offsetTarget + 0.55, -3.6, 3.6);
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') this.jump();
  }

  checkCrossings(prevT, t) {
    for (const d of this.dewItems) {
      if (d.collected || d.t <= prevT || d.t > t) continue;
      if (Math.abs(this.offset - d.lat) < 1.35) {
        d.collected = true;
        d.group.visible = false;
        this.dew++;
        this.dewEl.textContent = String(this.dew);
        this.sparkles.burst(d.group.position.clone(), { count: 18, colors: ['#d9fbff', '#b5f0ff', '#ffffff'], speed: 1.8, upward: 2.0, size: 0.45, life: 0.8 });
        audio.sfx('collect');
      }
    }
    for (const b of this.bonusItems) {
      if (b.collected || b.t <= prevT || b.t > t) continue;
      if (Math.abs(this.offset - b.lat) < 1.7) {
        b.collected = true;
        b.group.visible = false;
        this.bonus++;
        this.dew += 3;
        this.dewEl.textContent = String(this.dew);
        this.boost = Math.max(this.boost, 2.4);
        this.speedEl.classList.add('show');
        this.sparkles.firework(b.group.position.clone(), { count: 70, speed: 4, size: 0.55, life: 1.8, colors: ['#ffe17a', '#fff6cf', '#ffb1c8'] });
        audio.sfx('star');
        ui.toast('金色小花！露珠 +3，加速啦！', '🌼', 1600);
      }
    }
    for (const r of this.ringItems) {
      if (r.collected || r.t <= prevT || r.t > t) continue;
      if (Math.abs(this.offset - r.lat) < 1.9) {
        r.collected = true;
        r.group.visible = false;
        this.ringsHit++;
        this.ringStreak++;
        this.bestRingStreak = Math.max(this.bestRingStreak, this.ringStreak);
        this.boost = 1.8 + this.ringStreak * 0.15;
        this.speedEl.classList.add('show');
        this.sparkles.firework(r.group.position.clone(), { count: 65, speed: 4.5, size: 0.55, life: 1.6, colors: ['#ffe17a', '#fff6cf', '#ffb1c8', '#b4eaff'] });
        audio.sfx('sparkle');
        audio.sfx('whoosh');
        if (this.ringStreak >= 2) ui.toast(`连环光环 ×${this.ringStreak}！`, '✨', 1200);
        else ui.toast('穿过光环，加速啦！', '✨', 1300);
      }
    }
    for (const o of this.obstacleItems) {
      if (o.hit || o.t <= prevT || o.t > t) continue;
      if (Math.abs(this.offset - o.lat) < 1.05 && this.hop < 0.5) {
        o.hit = true;
        o.near = true;
        this.ringStreak = 0;
        this.slow = 1.1;
        this.sparkles.burst(o.group.position.clone().add(new THREE.Vector3(0, 0.5, 0)), { count: 30, colors: ['#d8fbff', '#85dceb', '#ffffff', '#a6d98e'], speed: 3, upward: 3.2, gravity: 5, size: 0.5, life: 0.9 });
        audio.sfx('splash');
        ui.toast('咕噜！软软的水花，不疼～', '💦', 1200);
        this.dian.playEmote('happy');
      } else if (!o.near && Math.abs(this.offset - o.lat) < 1.8 && this.hop < 0.3) {
        o.near = true;
        this.boost = Math.max(this.boost, 0.5);
        this.sparkles.burst(o.group.position.clone().add(new THREE.Vector3(0, 0.5, 0)), { count: 10, colors: ['#d9fbff', '#ffffff'], speed: 1.4, upward: 1.8, size: 0.35, life: 0.6 });
        if (this.time - this.lastNearToast > 6) {
          this.lastNearToast = this.time;
          ui.toast('好险！差一点点～', '💨', 1000);
        }
      }
    }
  }

  updateRider() {
    const p = this.curve.getPointAt(clamp(this.t, 0, 1));
    const tan = this.curve.getTangentAt(clamp(this.t, 0, 1)).normalize();
    const side = new THREE.Vector3().crossVectors(tan, UP).normalize();
    this.rider.position.copy(p).addScaledVector(side, this.offset);
    this.rider.position.y += 0.22 + this.hop;
    this.rider.quaternion.setFromUnitVectors(FORWARD, tan);
    this.tilt.rotation.z = this.bank;
    this.dian.group.position.y = 0.16 + (this.hop > 0.05 ? 0.04 : 0);
    this.shadow.position.copy(p).addScaledVector(side, this.offset);
    this.shadow.position.y = p.y + 0.17;
    this.shadow.scale.setScalar(1 - Math.min(0.5, this.hop * 0.1));
    this.shadow.material.opacity = 0.22 - Math.min(0.15, this.hop * 0.04);
    this.splashGlow.position.copy(this.rider.position).add(new THREE.Vector3(0, -0.1, 0));
    this.splashGlow.material.opacity = 0.1 + (this.hop > 0.05 ? 0.22 : 0.1);
  }

  finishRace() {
    if (this.finishedRace) return;
    this.finishedRace = true;
    this.raceStarted = false;
    this.speedEl.classList.remove('show');
    this.countdownEl.classList.remove('show');
    audio.sfx('fanfare');
    ui.confetti(110);
    this.dian.playEmote('jump');
    this.sparkles.firework(this.rider.position.clone().add(new THREE.Vector3(0, 5, 0)), { count: 140, speed: 7, size: 0.7, life: 2.4 });
    const mins = Math.floor(this.raceTime / 60);
    const secs = Math.floor(this.raceTime % 60);
    const time = `${mins}:${String(secs).padStart(2, '0')}`;
    const grade = this.ringsHit >= 5 && this.dew >= 30 ? 'S' : this.ringsHit >= 3 && this.dew >= 18 ? 'A' : this.dew >= 8 ? 'B' : 'C';
    const gradeWord = { S: '像风一样闪亮', A: '勇敢又稳稳的', B: '开开心心', C: '慢慢来也很好' }[grade];
    this.later(() => {
      this.showResult({
        title: `冲过终点啦！ · ${grade}`,
        sub: `点点说：${gradeWord}，这就是今天最棒的冒险！`,
        score: this.dew * 10 + this.ringsHit * 40 + this.bonus * 60,
        scoreLabel: '冒险分',
        stats: [
          { value: String(this.dew), label: '接住的露珠' },
          { value: String(this.ringsHit), label: '穿过的光环' },
          { value: String(this.bonus), label: '金色小花' },
          { value: `×${this.bestRingStreak}`, label: '最长连环' },
          { value: time, label: '冒险用时' },
        ],
        fact: `🐞 ${CHARACTERS.dian.fact}`,
      });
    }, 2800);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!this.camera) return;
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.9 ? 68 : 60;
    this.camera.updateProjectionMatrix();
    this.sparkles?.setPixelRatio(this.app.pixelRatio);
  }

  update(dt, elapsed) {
    this.time += dt;
    this.sky.update(dt, elapsed);
    this.sky.dome.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.sky.haze.position.copy(this.sky.dome.position);
    if (this.sky.cloudGroup) this.sky.cloudGroup.group.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.lights.sun.target.position.copy(this.rider.position);
    this.lights.sun.position.copy(this.rider.position).add(new THREE.Vector3(28, 46, 20));
    this.grass?.update(elapsed);
    this.flowers?.update(elapsed);
    this.sparkles.update(dt);
    this.river.update(elapsed);
    this.pollen.update(elapsed);
    this.pollen.points.position.set(this.rider.position.x, this.rider.position.y - 1, this.rider.position.z);
    this.nightFlies.points.position.set(this.rider.position.x, 0, this.rider.position.z);
    this.nightFlies.update(elapsed);
    this.petals.update(dt, elapsed);
    this.petals.mesh.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.butterflies.forEach(b => b.update(dt, elapsed));
    this.dian.update(dt, elapsed);
    this.floatingIslets?.forEach((isle, i) => { isle.rotation.y += dt * 0.04; isle.position.y += Math.sin(elapsed * 0.4 + isle.userData.phase) * dt * 0.08; });
    this.dewItems.forEach((d) => {
      if (d.collected) return;
      d.group.position.y = this.curve.getPointAt(d.t).y + 1.15 + Math.sin(elapsed * 2 + d.phase) * 0.12;
      d.group.rotation.y += dt * 1.2;
      d.glow.material.opacity = 0.45 + Math.sin(elapsed * 3 + d.phase) * 0.18;
    });
    this.ringItems.forEach((r) => {
      if (r.collected) return;
      r.group.rotation.z += dt * 0.25;
    });
    this.bonusItems.forEach((b) => {
      if (b.collected) return;
      b.group.position.y = b.baseY + Math.sin(elapsed * 2 + b.phase) * 0.14;
      b.group.rotation.y += dt * 0.8;
      b.halo.material.opacity = 0.45 + Math.sin(elapsed * 2.6 + b.phase) * 0.18;
    });

    if (this.raceStarted && this.countdown > 0) {
      this.countdown -= dt;
      const n = Math.ceil(this.countdown - 0.4);
      if (n >= 1 && n <= 3 && n !== this.lastCountdown) {
        this.lastCountdown = n;
        this.countdownEl.textContent = String(n);
        this.countdownEl.classList.remove('pop');
        void this.countdownEl.offsetWidth;
        this.countdownEl.classList.add('pop');
        audio.sfx('countdown', { note: 60 + (3 - n) * 5 });
      }
      if (this.countdown <= 0.4) {
        this.countdownEl.textContent = '冲呀！';
        if (this.lastCountdown !== 0) {
          this.lastCountdown = 0;
          this.countdownEl.classList.add('pop');
          audio.sfx('countdown', { note: 84 });
        }
      }
      if (this.countdown <= 0) {
        this.countdownEl.classList.remove('show');
        this.offsetTarget = 0;
        this.raceTime = 0;
      }
      this.updateRider();
      this.updateCamera(dt, 1);
      return;
    }
    if (this.raceStarted && !this.finishedRace) {
      this.raceTime += dt;
      this.prevT = this.t;
      const speedFactor = this.slow > 0 ? 0.5 : 1;
      this.slow = Math.max(0, this.slow - dt);
      this.boost = Math.max(0, this.boost - dt);
      const forwardSpeed = this.speed * (speedFactor + (this.boost > 0 ? 0.65 : 0));
      this.t = clamp(this.t + (forwardSpeed / this.length) * dt, 0, 1);
      // three-stage journey: the light slowly turns to night
      while (this.stage < STAGES.length - 1 && this.t >= STAGES[this.stage + 1].t) {
        this.stage++;
        const st = STAGES[this.stage];
        ui.toast(`${st.name} · ${st.note}`, '🌈', 2200);
        audio.sfx('chime', { freq: 500 + this.stage * 120 });
        this.sparkles.firework(this.rider.position.clone().add(new THREE.Vector3(0, 3, 0)), { count: 55, speed: 3.5, size: 0.5, life: 1.5, colors: ['#ffe17a', '#ffd1b0', '#c4d4ff'] });
      }
      const stagePalette = STAGES[this.stage].palette;
      this.sky.setPalette(stagePalette, Math.min(1, dt * 0.5));
      this.lights.apply(this.sky.current, Math.min(1, dt * 0.8));
      const flyTarget = this.stage === 0 ? 0 : this.stage === 1 ? 0.55 : 1.2;
      this.flyLevel += (flyTarget - this.flyLevel) * Math.min(1, dt * 1.4);
      this.nightFlies.setIntensity(this.flyLevel);
      this.offset += (this.offsetTarget - this.offset) * Math.min(1, dt * 8);
      const steer = (this.offsetTarget - this.offset) * -0.22;
      this.bank = smooth(this.bank, clamp(steer, -0.22, 0.22), Math.min(1, dt * 8));
      if (this.hopVel !== 0 || this.hop > 0) {
        this.hop += this.hopVel * dt;
        this.hopVel -= 17 * dt;
        if (this.hop <= 0) { this.hop = 0; this.hopVel = 0; }
      }
      this.checkCrossings(this.prevT, this.t);
      this.updateRider();
      this.progressEl.style.width = `${Math.min(1, this.t) * 100}%`;
      this.speedEl.classList.toggle('show', this.boost > 0);
      // spray / sparkle trail
      this.sparkTimer -= dt;
      if (this.sparkTimer <= 0) {
        this.sparkTimer = 0.09;
        const tail = new THREE.Vector3(0, 0.1, -1.05).applyMatrix4(this.tilt.matrixWorld);
        this.sparkles.trail(tail, { color: Math.random() > 0.5 ? '#dcfbff' : '#a9f0ff', size: 0.32, life: 0.5, spread: 0.5 });
      }
      if (Math.random() < 0.03) this.dian.playEmote('happy');
      if (this.t >= 1) this.finishRace();
      this.updateCamera(dt, 1);
    } else {
      this.updateRider();
      this.updateCamera(dt, 0.7);
    }
    // camera fov boost
    const targetFov = (window.innerWidth / window.innerHeight < 0.9 ? 68 : 60) + (this.boost > 0 ? 7 : 0);
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 3);
    this.camera.updateProjectionMatrix();
    this.updateHUDProgress();
  }

  updateHUDProgress() {
    const k = Math.min(1, this.t);
    if (this.progressEl) this.progressEl.style.width = `${k * 100}%`;
    if (this.progressLeaf) this.progressLeaf.style.left = `${4 + k * 92}%`;
  }

  updateCamera(dt, k = 1) {
    const t = clamp(this.t, 0.002, 0.998);
    const ct = clamp(this.t - 0.028, 0, 0.996);
    const p = this.curve.getPointAt(t);
    const tan = this.curve.getTangentAt(t).normalize();
    const camP = this.curve.getPointAt(ct);
    const camTan = this.curve.getTangentAt(ct).normalize();
    const camSide = new THREE.Vector3().crossVectors(camTan, UP).normalize();
    const side = new THREE.Vector3().crossVectors(tan, UP).normalize();
    const desiredPos = camP.clone().addScaledVector(camSide, this.offset * 0.5).add(new THREE.Vector3(0, 3.55, 0));
    const ahead = this.curve.getPointAt(clamp(t + 0.018, 0, 1));
    const aheadTan = this.curve.getTangentAt(clamp(t + 0.018, 0, 1)).normalize();
    const desiredLook = ahead.clone().add(new THREE.Vector3(0, 1.4, 0)).addScaledVector(new THREE.Vector3().crossVectors(aheadTan, UP).normalize(), this.offset * 0.7);
    this.camPos.lerp(desiredPos, Math.min(1, dt * 6 * k));
    this.camLook.lerp(desiredLook, Math.min(1, dt * 7 * k));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.sky.dome.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.sky.haze.position.copy(this.sky.dome.position);
  }

  exitAudio() {
    audio.stopMusic(0.3);
  }

  dispose() {
    if (this.shadow) this.shadow.geometry.dispose();
    super.dispose();
    WATER_GLOW_TEX = null;
  }
}

let WATER_GLOW_TEX = null;
function makeWaterGlow() {
  if (WATER_GLOW_TEX) return WATER_GLOW_TEX;
  WATER_GLOW_TEX = canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(197,247,255,.85)');
    g.addColorStop(0.6, 'rgba(130,225,245,.22)');
    g.addColorStop(1, 'rgba(100,210,235,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  return WATER_GLOW_TEX;
}
