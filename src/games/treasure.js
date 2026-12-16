import * as THREE from 'three';
import { MiniGame } from './base.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { icon, starSvg } from '../core/icons.js';
import { pickNarration } from '../core/narration.js';
import { createCharacter, CHARACTERS } from '../core/characters.js';
import {
  createSky, createLights, createIsland, createGrassField, createFlowerField,
  createPond, createFireflies, createPollen, createButterflies, createFallingPetals,
  makeHeroFlower, makeMushroom, makeRock, makeCanvas, canvasTexture, createLantern,
  makeGrassTexture, mulberry32, createClouds, roundRect, drawStar,
} from '../core/scenery.js';
import { Sparkles } from '../core/particles.js';

const HIDING_SPOTS = [
  { x: -5.4, y: 3.25, z: -2.2, name: '小呼噜', hint: '大树的手臂上，有谁在打呼噜？', color: '#ffe27a' },
  { x: 3.15, y: 1.15, z: 2.35, name: '蘑菇灯', hint: '蘑菇伞下面，最会藏猫猫。', color: '#ffd36a' },
  { x: -1.55, y: 0.46, z: 4.35, name: '草尖尖', hint: '高高的草丛里，光在一闪一闪。', color: '#ffe999' },
  { x: 1.9, y: 0.7, z: 0.65, name: '石头下', hint: '大石头背后，藏着一点小金光。', color: '#ffd977' },
  { x: 4.55, y: 0.52, z: 2.2, name: '露珠儿', hint: '睡莲叶子上，有一颗会飞的露珠。', color: '#ffeeae' },
  { x: -3.05, y: 0.92, z: 1.35, name: '树桩灯', hint: '老树桩的旁边，有个小洞透出光来。', color: '#ffd36a' },
  { x: 5.9, y: 1.65, z: -1.4, name: '花心灯', hint: '发光的花心里，住着谁？', color: '#ffe08b' },
  { x: -4.8, y: 1.2, z: -0.2, name: '蕨叶灯', hint: '树根旁边有一丛蕨叶，别忘了看看。', color: '#ffde83' },
  { x: 5.35, y: 1.3, z: -4.5, name: '罐罐光', hint: '玻璃罐子旁边的小木桩，也在发光。', color: '#ffe27a' },
  { x: 0.45, y: 2.6, z: -3.2, name: '高高星', hint: '最高最安静的地方，藏着一只最害羞的萤火虫。', color: '#ffefa6' },
  { x: 6.2, y: 0.55, z: 3.7, name: '东边亮', hint: '东边的小蘑菇伞下面，也藏着一点光。', color: '#ffe08b' },
  { x: -0.8, y: 0.5, z: -4.9, name: '角落星', hint: '花园最远的角落，蘑菇在偷偷发光。', color: '#ffd977' },
  { x: 1.4, y: 0.8, z: 3.7, name: '叶缝光', hint: '蕨叶像一把小伞，光会从叶子缝里漏出来。', color: '#ffea9e' },
  { x: -6.5, y: 0.55, z: 2.4, name: '暖石灯', hint: '西边的石头堆后面，暖光一闪一闪。', color: '#ffe27a' },
];

const CONSTELLATION_POINTS = [
  [0, 0], [1.15, 1.05], [2.55, 0.85], [3.15, -0.3], [2.15, -1.35],
  [0.95, -0.95], [-0.15, -1.55], [-1.2, -0.55], [-1.5, 0.8], [-0.2, 1.55],
];

function makeGlowTexture(color = '#ffe17a') {
  return canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,240,1)');
    g.addColorStop(0.14, color);
    g.addColorStop(0.44, color + '88');
    g.addColorStop(1, 'rgba(255,210,100,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

function makeStarGlowTexture(color = '#ffe17a') {
  return canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,245,1)');
    g.addColorStop(0.1, color);
    g.addColorStop(0.32, color + '55');
    g.addColorStop(1, 'rgba(255,210,100,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,252,225,.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 18); ctx.lineTo(64, 110);
    ctx.moveTo(18, 64); ctx.lineTo(110, 64);
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(34, 34); ctx.lineTo(94, 94);
    ctx.moveTo(94, 34); ctx.lineTo(34, 94);
    ctx.stroke();
    ctx.globalAlpha = 1;
  });
}

function makeRingTexture(color = '#ffe17a') {
  return canvasTexture(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(64, 64, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,220,.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(64, 64, 55, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function makeMoonTexture() {
  return canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 118, 10, 128, 128, 110);
    g.addColorStop(0, '#fffbea');
    g.addColorStop(0.66, '#fff3c8');
    g.addColorStop(0.8, '#f8e6ad');
    g.addColorStop(1, 'rgba(255,250,220,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#b49a6b';
    for (const [x, y, r] of [[96, 98, 16], [152, 138, 22], [116, 164, 12], [168, 96, 9], [84, 152, 8]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

export class TreasureGame extends MiniGame {
  constructor(app) {
    super(app, 'treasure');
    this.found = 0;
    this.hunting = false;
    this.completed = false;
    this.hidden = [];
    this.fed = 0;
    this.lastCatch = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.lastNearChime = 0;
    this.autoHinted = false;
    this.lanternPos = new THREE.Vector3(0, 1.2, 4);
    this.lanternTarget = new THREE.Vector3(0, 1.2, 4);
    this.bloomStrength = 0.7;
    this.bloomRadius = 0.7;
    this.bloomThreshold = 0.68;
    this.exposure = 1.04;
    this.raycaster = new THREE.Raycaster();
    this.lightPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4);
    this.constellationStars = [];
    this.foundOrder = [];
  }

  async enter() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 300);
    this.sky = createSky(this.scene, { phase: 'dusk', clouds: 5 });
    this.lights = createLights(this.scene, { shadow: true, shadowSize: (navigator.maxTouchPoints || 0) > 0 || window.innerWidth < 800 ? 1024 : 2048 });
    this.lights.apply(this.sky.current, 1);
    this.sky.setPalette('dusk', 1);
    this.lights.sun.intensity = 0.38;
    this.lights.sun.color.set('#9fb6ff');
    this.lights.hemi.intensity = 0.48;
    this.lights.hemi.color.set('#6671a8');
    this.lights.hemi.groundColor.set('#1f2435');
    this.lights.fill.intensity = 0.3;
    this.lights.fill.color.set('#8d9cff');
    this.scene.fog = new THREE.Fog('#3c4068', 30, 62);
    this.scene.background = new THREE.Color('#2b2d53');

    this.island = createIsland({ radius: 16, seed: 121, groundTex: makeGrassTexture(121, { base: '#4f7457' }) });
    this.scene.add(this.island.group);
    // stone path
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#8b837d', roughness: 1 });
    for (let i = 0; i < 8; i++) {
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.08, 10), stoneMat);
      stone.position.set(-0.4 + Math.sin(i * 0.9) * 1.7, 0.03, 7.4 - i * 1.0);
      stone.rotation.y = i;
      stone.scale.z = 0.8;
      stone.receiveShadow = true;
      this.scene.add(stone);
    }

    this.buildTree();
    this.buildGrove();
    this.jarFlies.setIntensity(0.45);
    this.buildPond();
    this.buildConstellation();
    this.buildLantern();

    this.grass = createGrassField({
      count: 1500, radius: 14.5, seed: 131, y: 0.02,
      colorA: '#547d5a', colorB: '#80a66e',
      exclusions: [
        { x: -5.4, z: -3, r: 3.2 }, { x: 4.6, z: 2.2, r: 2.8 },
        { x: 3.15, z: 2.35, r: 1.8 }, { x: 5.9, z: -1.4, r: 1.8 },
        { x: 0, z: 7.5, r: 2 },
      ],
    });
    this.scene.add(this.grass.mesh);
    this.flowers = createFlowerField({ count: 110, radius: 13.5, seed: 132, y: 0.03, exclusions: [{ x: -5.4, z: -3, r: 3.5 }, { x: 4.6, z: 2.2, r: 3 }] });
    this.scene.add(this.flowers.group);
    this.hiddenGlowTex = makeGlowTexture('#ffe17a');
    this.starGlowTex = makeStarGlowTexture('#ffe17a');
    this.buildHiddenFireflies();

    this.ambientFlies = createFireflies({ count: 48, bounds: { x: 13, y: 5.5, z: 10 }, center: [0, 1, 0], seed: 145, size: 0.85, intensity: 0.62 });
    this.scene.add(this.ambientFlies.points);
    this.pollen = createPollen({ count: 45, bounds: { x: 12, y: 4, z: 9 }, center: [0, 0.8, 0], seed: 146, size: 0.6, color: '#cddcff' });
    this.scene.add(this.pollen.points);
    this.petals = createFallingPetals({ count: 16, bounds: { x: 11, y: 7, z: 9 }, seed: 147 });
    this.scene.add(this.petals.mesh);
    this.clouds = createClouds(4, { radius: 28, y: 9, seed: 148 });
    this.clouds.group.children.forEach(c => { c.material.opacity = 0.22; c.material.color.set('#9da5d2'); });
    this.scene.add(this.clouds.group);

    // 闪闪, the host
    this.host = createCharacter('shan', { scale: 1.35 });
    this.host.group.position.set(-4.9, 0.55, 3.1);
    this.host.group.rotation.y = 0.25;
    this.scene.add(this.host.group);
    // little stump under him
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.95, 0.6, 12), new THREE.MeshStandardMaterial({ color: '#6c5540', roughness: 1 }));
    stump.position.set(-4.9, 0.3, 3.1);
    stump.castShadow = true;
    stump.receiveShadow = true;
    this.scene.add(stump);

    this.sparkles = new Sparkles({ max: 700, pixelRatio: this.app.pixelRatio });
    this.scene.add(this.sparkles.points);

    this.buildUI();
    this.resize();
    this.applySceneEnabled(false);
    this.showIntro({
      kicker: 'LIGHTS IN THE DARK',
      description: '天黑了，十只萤火虫藏进了花园，而且每次躲的地方都不一样。<b>按住屏幕拖动小灯笼</b>，照一照树根、蘑菇、石头和草丛，把发光的小家伙找出来。找到后点一下它们，就能请进星星罐。',
      tips: [
        { icon: 'hint', text: '按住拖动小灯笼' },
        { icon: 'star', text: '找到 10 只萤火虫' },
        { icon: 'heart', text: '没有时间限制' },
      ],
      starNote: '找齐十只萤火虫，点亮一颗萤光星星',
      onStart: () => this.startHunt(),
      startLabel: '提灯出发',
    });
    audio.playMusic('treasure');
  }

  buildTree() {
    const g = new THREE.Group();
    g.position.set(-5.4, 0, -3);
    const bark = new THREE.MeshStandardMaterial({ color: '#4b3c40', roughness: 1 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.82, 5.4, 9), bark);
    trunk.position.y = 2.7;
    trunk.rotation.z = 0.11;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);
    const branchData = [
      [[0, 3.6, 0], [-2.0, 5.6, 0.5], 0.28, 0.08],
      [[0, 4.2, 0], [1.8, 6.2, -0.6], 0.24, 0.07],
      [[0, 5.0, 0], [-0.7, 7.0, 0.9], 0.18, 0.05],
    ];
    for (const [a, b, r0, r1] of branchData) {
      const dir = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
      const len = dir.length();
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 6), bark);
      branch.position.set(...a).addScaledVector(dir, 0.5);
      branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      branch.castShadow = true;
      g.add(branch);
    }
    const leafCols = ['#394e50', '#465673', '#3b4b5e', '#4a4c61'];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const blob = new THREE.Mesh(
        new THREE.SphereGeometry(1.1 + (i % 3) * 0.3, 14, 10),
        new THREE.MeshStandardMaterial({ color: leafCols[i % leafCols.length], roughness: 1 })
      );
      blob.position.set(Math.cos(a) * 1.8, 6.1 + (i % 3) * 0.45, Math.sin(a) * 1.2);
      blob.scale.y = 0.65;
      blob.castShadow = i % 2 === 0;
      g.add(blob);
    }
    // hanging vines / moss
    for (let i = 0; i < 6; i++) {
      const x = -1.6 + i * 0.6;
      const pts = [new THREE.Vector3(x, 5.7, 0.9), new THREE.Vector3(x + 0.1, 4.6, 1.1), new THREE.Vector3(x - 0.05, 3.6 + (i % 3) * 0.3, 1.2)];
      const vine = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.025, 4, false),
        new THREE.MeshStandardMaterial({ color: '#4b6a58', roughness: 1 })
      );
      g.add(vine);
    }
    const hanging = createLantern({ color: '#ffc4a0', scale: 0.55, cord: 0.55, glow: true });
    hanging.position.set(2.0, 5.2, 0.3);
    g.add(hanging);
    this.treeLantern = hanging;
    const roots = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.18, 8, 24), bark);
    roots.rotation.x = Math.PI / 2;
    roots.position.y = 0.12;
    g.add(roots);
    this.scene.add(g);
    this.tree = g;
  }

  buildGrove() {
    const mushrooms = [
      { x: 3.15, z: 2.35, cap: '#8b6dcc', scale: 1.25, glow: true },
      { x: 5.9, z: -1.4, cap: '#4d9a92', scale: 1.0, glow: true },
      { x: -2.6, z: 2.2, cap: '#a05f76', scale: 0.8 },
      { x: 2.1, z: -3.8, cap: '#7264ad', scale: 0.95 },
      { x: -0.8, z: -4.9, cap: '#507f7f', scale: 0.7 },
      { x: 6.2, z: 3.7, cap: '#8e729f', scale: 0.65 },
    ];
    for (let i = 0; i < mushrooms.length; i++) {
      const m = mushrooms[i];
      const mush = makeMushroom({ cap: m.cap, scale: m.scale, glow: m.glow, seed: 160 + i });
      mush.position.set(m.x, 0, m.z);
      mush.rotation.y = i * 0.7;
      this.scene.add(mush);
    }
    // a glowing flower at 5.9 area
    const glowFlower = makeHeroFlower({ color: '#8ed9d0', center: '#ffe8a1', height: 1.0, petals: 7, scale: 0.8, glow: true });
    glowFlower.position.set(5.9, 1.05, -1.4);
    this.scene.add(glowFlower);
    // rocks, stump, ferns
    for (const [x, z, s, seed] of [[1.9, 0.65, 0.7, 41], [-1.2, 3.2, 0.42, 42], [3.1, -5.1, 0.55, 43], [-6.5, 2.4, 0.6, 44]]) {
      const rock = makeRock({ color: '#7e7773', scale: s, seed, moss: true });
      rock.position.set(x, 0.05, z);
      this.scene.add(rock);
    }
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.76, 0.8, 10), new THREE.MeshStandardMaterial({ color: '#5f4b3b', roughness: 1 }));
    stump.position.set(-3.05, 0.4, 1.35);
    stump.castShadow = true;
    this.scene.add(stump);
    // fern clusters
    const fernMat = new THREE.MeshStandardMaterial({ color: '#4b7f59', roughness: 0.95, side: THREE.DoubleSide });
    for (const [x, z] of [[-4.8, -0.2], [-2.2, -2.0], [1.4, 3.7], [4.9, 4.1]]) {
      const fern = new THREE.Group();
      fern.position.set(x, 0.05, z);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), fernMat);
        leaf.scale.set(0.06, 0.03, 0.36);
        leaf.position.set(Math.cos(a) * 0.28, 0.35, Math.sin(a) * 0.28);
        leaf.rotation.set(0.5, -a, 0.25);
        fern.add(leaf);
      }
      this.scene.add(fern);
    }
    // an old sign / little jar
    const jar = new THREE.Group();
    jar.position.set(5.35, 0.65, -4.5);
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.55, 1.2, 14, 1, true),
      new THREE.MeshPhysicalMaterial({ color: '#d7e9ff', transparent: true, opacity: 0.15, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false })
    );
    jar.add(glass);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.1, 14), new THREE.MeshStandardMaterial({ color: '#8b6f56' }));
    lid.position.y = 0.65;
    jar.add(lid);
    const jarFlies = createFireflies({ count: 24, bounds: { x: 0.35, y: 0.9, z: 0.35 }, center: [0, 0, 0], seed: 168, size: 0.9, intensity: 1.2 });
    jar.add(jarFlies.points);
    this.jarFlies = jarFlies;
    this.scene.add(jar);
    const postLantern = createLantern({ color: '#ffbf90', scale: 0.65, cord: 0.4, glow: true });
    postLantern.position.set(-2.6, 2.2, 2.2);
    this.scene.add(postLantern);
    // moon sprite
    const moonTex = makeMoonTexture();
    const moonMat = new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.9 });
    const moon = new THREE.Sprite(moonMat);
    moon.position.set(8.5, 11.5, -22);
    moon.scale.set(4.4, 4.4, 1);
    this.scene.add(moon);
    this.moon = moon;
    // tiny stars around the moon? the shader handles the sky
  }

  buildPond() {
    const pond = createPond({ radius: 2.3, seed: 170 });
    pond.group.position.set(4.55, 0, 2.2);
    pond.waterMat.uniforms.uColorA.value.set('#556ba3');
    pond.waterMat.uniforms.uColorB.value.set('#1f2d57');
    pond.waterMat.uniforms.uHi.value.set('#b6cdff');
    this.scene.add(pond.group);
    this.pond = pond;
    const glow = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshBasicMaterial({ color: '#b6c9ff', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(4.55, 0.09, 2.2);
    this.scene.add(glow);
    const moonReflection = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeGlowTexture('#d9e4ff'), color: '#c9d8ff', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    moonReflection.position.set(4.55, 0.2, 2.2);
    moonReflection.scale.set(2.1, 0.55, 1);
    this.scene.add(moonReflection);
    this.moonReflection = moonReflection;
  }

  buildLantern() {
    const g = new THREE.Group();
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.24, 0.5, 12, 1, true),
      new THREE.MeshPhysicalMaterial({ color: '#ffe1a6', transparent: true, opacity: 0.28, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false })
    );
    g.add(glass);
    const glowMat = new THREE.MeshStandardMaterial({ color: '#fff1b0', emissive: '#ffd36a', emissiveIntensity: 1.5, roughness: 0.3 });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), glowMat);
    core.position.y = 0.02;
    g.add(core);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 12), new THREE.MeshStandardMaterial({ color: '#b58b57', roughness: 0.7 }));
    lid.position.y = 0.3;
    g.add(lid);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: '#c59b63', roughness: 0.6 }));
    handle.position.y = 0.42;
    g.add(handle);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.hiddenGlowTex || makeGlowTexture(), transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    halo.scale.set(1.75, 1.75, 1);
    g.add(halo);
    const light = new THREE.PointLight('#ffd08a', 11.5, 10, 1.8);
    light.position.y = 0.1;
    g.add(light);
    g.position.copy(this.lanternPos);
    g.scale.setScalar(1.0);
    this.scene.add(g);
    this.lantern = g;
    this.lanternLight = light;
    this.lanternHalo = halo;
    this.cursorHidden = false;
  }

  buildHiddenFireflies() {
    const ringTex = makeRingTexture('#ffe7a0');
    const pool = HIDING_SPOTS.map((def, idx) => ({ ...def, spot: idx }));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.hiddenSpots = pool.slice(0, 10);
    this.hidden = this.hiddenSpots.map((def, i) => {
      const group = new THREE.Group();
      group.position.set(def.x, def.y, def.z);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.starGlowTex, color: def.color, transparent: true, opacity: 0.8,
        depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      }));
      glow.scale.set(0.72, 0.72, 1);
      group.add(glow);
      const spark = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.hiddenGlowTex, color: '#fff6cd', transparent: true, opacity: 0.9,
        depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      }));
      spark.scale.set(0.22, 0.22, 1);
      group.add(spark);
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#26213d', roughness: 0.5, emissive: def.color, emissiveIntensity: 0.4 })
      );
      group.add(body);
      const ring = new THREE.Sprite(new THREE.SpriteMaterial({
        map: ringTex, color: def.color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      }));
      ring.scale.set(1.0, 1.0, 1);
      group.add(ring);
      this.scene.add(group);
      return {
        ...def, i, group, glow, spark, ring, body,
        found: false, baseY: def.y, phase: i * 1.13, hintTimer: 0,
      };
    });
  }

  buildConstellation() {
    const group = new THREE.Group();
    group.position.set(2.0, 9.0, -16);
    const tex = makeGlowTexture('#fff1c4');
    this.constellationStars = CONSTELLATION_POINTS.map(([x, y], i) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex, color: '#fff3cd', transparent: true, opacity: 0.14,
        depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      }));
      sp.position.set(x, y, 0);
      sp.scale.setScalar(i === 0 ? 0.5 : 0.38);
      group.add(sp);
      return sp;
    });
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(60), 3));
    lineGeo.setDrawRange(0, 0);
    const lineMat = new THREE.LineBasicMaterial({ color: '#ffe7a6', transparent: true, opacity: 0.55 });
    const line = new THREE.Line(lineGeo, lineMat);
    group.add(line);
    this.constellationLine = line;
    this.constellation = group;
    this.scene.add(group);
  }

  buildUI() {
    const layer = this.mountLayer();
    layer.innerHTML = `
      ${this.header({ score: `<span class="firefly-count-ic">✦</span><b data-found>0</b><span class="score-total">/10</span>` })}
      <div class="treasure-track" data-track>
        <span class="track-label">${icon('sparkle')} 星星罐</span>
        <span class="track-dots">${Array.from({ length: 10 }, (_, i) => `<i data-dot="${i}"></i>`).join('')}</span>
      </div>
      <div class="treasure-instruction" data-instruction>${icon('hint')} 移动小灯笼，照亮黑暗的角落</div>
      <button class="hint-fab" data-hint-btn>
        <span class="hint-fab-ic">${icon('hint')}</span>
        <span>帮帮我</span>
      </button>
      <div class="treasure-footer">点一下发光的小家伙 · 没有时间限制</div>
    `;
    this.layer = layer;
    layer.classList.add('treasure-screen');
    this.foundEl = layer.querySelector('[data-found]');
    this.trackDots = Array.from(layer.querySelectorAll('[data-dot]'));
    this.instructionEl = layer.querySelector('[data-instruction]');
    this.hintBtn = layer.querySelector('[data-hint-btn]');
    this.bindHeader();
    this.hintBtn.addEventListener('click', () => this.showHint());
    this.instructionEl.style.transition = 'opacity .6s';
    setTimeout(() => { if (this.instructionEl) this.instructionEl.style.opacity = '0'; }, 9000);
  }

  applySceneEnabled(enabled) {
    this.hunting = enabled;
    if (this.lantern) this.lantern.visible = enabled;
    if (enabled) {
      if (!this.cursorHidden) {
        this.app.renderer.domElement.style.cursor = 'none';
        this.cursorHidden = true;
      }
    }
  }

  startHunt() {
    this.applySceneEnabled(true);
    this.lanternPos.set(0, 1.2, 4);
    this.lanternTarget.set(0, 1.2, 4);
    if (this.lantern) this.lantern.position.copy(this.lanternPos);
    audio.sfx('chime', { freq: 660 });
    this.sparkles.burst(new THREE.Vector3(0, 1.5, 4), { count: 30, colors: ['#ffe49a', '#fff8d4', '#ffd1b0'], speed: 1.5, upward: 2.2, size: 0.45, life: 1.2 });
    ui.showGuide({
      key: 'shan',
      text: '按住屏幕拖动小灯笼，照一照黑黑的地方。树根、蘑菇伞、石头背后……都藏着小光点哦。',
      speak: false, autoHide: 7, target: this.layer,
    });
    this.lastCatch = this.time;
    this.autoHinted = false;
  }

  pointerWorld(ndc) {
    this.raycaster.setFromCamera(ndc, this.camera);
    const p = new THREE.Vector3();
    const hit = this.raycaster.ray.intersectPlane(this.lightPlane, p);
    if (!hit) return null;
    return p;
  }

  catchFirefly(f) {
    if (f.found || !this.hunting || this.completed) return;
    f.found = true;
    this.found++;
    this.streak = this.time - this.lastCatch < 20 ? this.streak + 1 : 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.lastCatch = this.time;
    this.autoHinted = false;
    f.group.visible = false;
    this.foundOrder.push(f.i);
    // the lantern grows a little brighter with every friend
    this.lanternLight.distance = 10 + this.found * 0.55;
    this.lanternHalo.scale.setScalar(1.75 + this.found * 0.07);
    this.jarFlies?.setIntensity(0.45 + this.found * 0.075);
    this.sparkles.burst(new THREE.Vector3(f.x, f.y, f.z), {
      count: 34, colors: ['#fff8d2', f.color, '#ffd0a0'], speed: 2.0, upward: 2.2,
      gravity: 1.4, size: 0.55, life: 1.1, radius: 0.25,
    });
    audio.sfx('collect');
    this.foundEl.textContent = String(this.found);
    this.trackDots[this.found - 1]?.classList.add('lit');
    const star = this.constellationStars[f.i];
    star.material.opacity = 1;
    star.scale.setScalar(0.72);
    // extend constellation line through the order found
    if (this.foundOrder.length >= 2) {
      const idx = this.foundOrder.length - 1;
      const positions = this.constellationLine.geometry.attributes.position;
      const prev = CONSTELLATION_POINTS[this.foundOrder[idx - 1]];
      const cur = CONSTELLATION_POINTS[this.foundOrder[idx]];
      positions.setXYZ(idx - 1, prev[0], prev[1], 0);
      positions.setXYZ(idx, cur[0], cur[1], 0);
      positions.needsUpdate = true;
      this.constellationLine.geometry.setDrawRange(0, idx + 1);
    }
    if (this.found >= 10) {
      this.completeHunt();
    } else {
      const text = this.streak >= 3 ? `连续找到 ${this.streak} 只，小灯笼更亮啦！` : `找到「${f.name}」啦！`;
      ui.toast(text, '✨', 1400);
    }
  }

  completeHunt() {
    if (this.completed) return;
    this.completed = true;
    this.hunting = false;
    this.hintBtn.disabled = true;
    // close the constellation loop
    const positions = this.constellationLine.geometry.attributes.position;
    const last = CONSTELLATION_POINTS[this.foundOrder[this.foundOrder.length - 1]];
    const first = CONSTELLATION_POINTS[this.foundOrder[0]];
    positions.setXYZ(9, last[0], last[1], 0);
    positions.setXYZ(10, first[0], first[1], 0);
    positions.needsUpdate = true;
    this.constellationLine.geometry.setDrawRange(0, 11);
    this.constellationStars.forEach((s, i) => { s.material.opacity = 1; s.scale.setScalar(0.8); });
    const burstPositions = [
      new THREE.Vector3(-2, 2.2, 2), new THREE.Vector3(2, 3, -1), new THREE.Vector3(5.5, 1.8, -4.5), new THREE.Vector3(0, 4.5, 0),
    ];
    burstPositions.forEach((p, i) => this.later(() => this.sparkles.firework(p, { count: 90, speed: 5, size: 0.5, life: 2, colors: ['#ffe7a0', '#ffd1b0', '#c4d4ff', '#fff8d4'] }), i * 240));
    audio.sfx('fanfare');
    ui.showGuide({
      key: 'shan',
      text: '十颗小星光连在一起，变成了一只发光的星座蝴蝶！你看，黑夜也可以很温柔。',
      speak: true, autoHide: 0, target: this.layer,
    });
    this.later(() => {
      this.showResult({
        title: '黑夜里的星星罐',
        sub: pickNarration('treasure_result'),
        score: 10,
        scoreLabel: '找到的萤火虫',
        stats: [
          { value: '10/10', label: '萤火虫朋友' },
          { value: String(this.bestStreak), label: '最长连续找到' },
          { value: '1', label: '新的星座' },
        ],
        fact: `✨ ${CHARACTERS.shan.fact}`,
      });
    }, 3800);
  }

  showHint() {
    if (!this.hunting || this.completed) return;
    const unfound = this.hidden.filter(f => !f.found);
    if (!unfound.length) return;
    // pick the nearest to the lantern, which feels the most helpful
    let best = unfound[0];
    let bestD = Infinity;
    for (const f of unfound) {
      const d = this.lanternPos.distanceTo(new THREE.Vector3(f.x, f.y, f.z));
      if (d < bestD) { bestD = d; best = f; }
    }
    best.hintTimer = 5;
    best.ring.material.opacity = 0.9;
    this.hintBtn.disabled = true;
    this.later(() => {
      if (this.hintBtn && this.hunting && !this.completed) this.hintBtn.disabled = false;
    }, 2600);
    ui.showGuide({
      key: 'shan',
      text: best.hint,
      speak: true, autoHide: 6, target: this.layer,
    });
    audio.sfx('chime', { freq: 880 });
    this.sparkles.burst(new THREE.Vector3(best.x, best.y, best.z), { count: 16, colors: ['#fff1b8', '#ffe17a'], speed: 1.4, upward: 1.2, size: 0.4, life: 1.1 });
  }

  onPointerDown(p) {
    if (!this.hunting || this.completed) return;
    // On touch, a tap also moves the lantern under the finger.
    const world = this.pointerWorld(p.ndc);
    if (world) {
      const r = Math.hypot(world.x, world.z);
      if (r > 15) { world.x *= 15 / r; world.z *= 15 / r; }
      this.lanternTarget.set(world.x, 1.2, world.z);
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    const candidates = [];
    for (const f of this.hidden) {
      if (f.found) continue;
      const v = new THREE.Vector3(f.x, f.y, f.z).project(this.camera);
      if (v.z > 1) continue;
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      const d = Math.hypot(p.x - sx, p.y - sy);
      const threshold = (navigator.maxTouchPoints || 0) > 0 ? 74 : 58;
      if (d < threshold) candidates.push({ f, d });
    }
    candidates.sort((a, b) => a.d - b.d);
    if (candidates.length) {
      this.catchFirefly(candidates[0].f);
    } else {
      this.sparkles.burst(new THREE.Vector3(this.lanternPos.x, 0.3, this.lanternPos.z), { count: 5, colors: ['#ffe7a6', '#c6d9ff'], speed: 0.6, upward: 0.8, size: 0.25, life: 0.6 });
    }
  }

  onPointerMove(p) {
    if (!this.hunting || this.completed) return;
    const world = this.pointerWorld(p.ndc);
    if (world) {
      const r = Math.hypot(world.x, world.z);
      if (r > 15) {
        world.x *= 15 / r;
        world.z *= 15 / r;
      }
      this.lanternTarget.set(world.x, 1.2, world.z);
    }
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!this.camera) return;
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.9 ? 52 : 46;
    this.camera.position.set(0, w / h < 0.9 ? 6.9 : 5.7, w / h < 0.9 ? 18.2 : 16.2);
    this.camera.lookAt(0, 2.1, -0.4);
    this.camera.updateProjectionMatrix();
    this.sparkles?.setPixelRatio(this.app.pixelRatio);
  }

  update(dt, elapsed) {
    this.time += dt;
    this.sky.update(dt, elapsed);
    this.grass.update(elapsed);
    this.flowers.update(elapsed);
    this.island.update(dt, elapsed);
    this.ambientFlies.update(elapsed);
    this.pollen.update(elapsed);
    this.petals.update(dt, elapsed);
    this.pond.update(elapsed);
    this.clouds?.update(dt, elapsed);
    this.host.update(dt, elapsed);
    this.jarFlies?.update(elapsed);
    this.sparkles.update(dt);
    this.moon.position.y = 11.5 + Math.sin(elapsed * 0.2) * 0.06;
    if (this.moonReflection) this.moonReflection.material.opacity = 0.22 + Math.sin(elapsed * 1.4) * 0.08;
    this.constellation.position.y = 9.0 + Math.sin(elapsed * 0.25) * 0.1;
    this.constellationStars.forEach((s, i) => {
      if (s.material.opacity > 0.3) s.material.opacity = 0.75 + Math.sin(elapsed * 2 + i) * 0.2;
    });

    if (this.hunting) {
      this.lanternPos.lerp(this.lanternTarget, Math.min(1, dt * 9));
      this.lantern.position.copy(this.lanternPos);
      this.lantern.rotation.y = elapsed * 0.4;
      this.lanternHalo.material.opacity = 0.3 + this.found * 0.018 + Math.sin(elapsed * 3) * 0.05;
      this.lanternLight.intensity = 10.5 + this.found * 0.9 + Math.sin(elapsed * 4) * 1.3;
      // reveal nearby fireflies
      for (const f of this.hidden) {
        if (f.found) continue;
        const d = this.lanternPos.distanceTo(new THREE.Vector3(f.x, f.y, f.z));
        const near = Math.max(0, 1 - d / 5.5);
        if (near > 0.55 && this.time - this.lastNearChime > 3.4) {
          this.lastNearChime = this.time;
          audio.sfx('chime', { freq: 1400 + Math.round(near * 500) });
        }
        const blink = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 1.8 + f.phase));
        const base = 0.45 + near * 0.5;
        f.glow.material.opacity = base * blink;
        const s = 0.55 + near * 0.5 + Math.sin(elapsed * 2.2 + f.phase) * 0.06;
        f.glow.scale.set(s, s, 1);
        f.group.position.y = f.baseY + Math.sin(elapsed * 1.2 + f.phase) * 0.08;
        if (f.hintTimer > 0) {
          f.hintTimer -= dt;
          f.ring.material.opacity = 0.5 + Math.sin(elapsed * 5) * 0.35;
          const rs = 1.05 + Math.sin(elapsed * 3) * 0.08;
          f.ring.scale.set(rs, rs, 1);
          if (f.hintTimer <= 0) f.ring.material.opacity = 0;
        }
      }
      if (!this.autoHinted && this.time - this.lastCatch > 32) {
        this.autoHinted = true;
        this.showHint();
      }
    } else {
      for (const f of this.hidden) {
        if (f.found) continue;
        const blink = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(elapsed * 1.7 + f.phase));
        f.glow.material.opacity = 0.5 * blink;
        f.group.position.y = f.baseY + Math.sin(elapsed * 1.1 + f.phase) * 0.07;
      }
    }
    if (this.completed) {
      // the constellation breathes brightly
      this.constellationStars.forEach((s, i) => {
        s.scale.setScalar(0.7 + Math.sin(elapsed * 1.7 + i * 0.4) * 0.1);
      });
    }
    // camera gentle drift
    this.camera.position.x = Math.sin(elapsed * 0.12) * 0.25;
    this.camera.lookAt(0, 2.1, -0.4);
  }

  exitAudio() {
    audio.stopMusic(0.3);
  }

  dispose() {
    if (this.cursorHidden) this.app.renderer.domElement.style.cursor = 'default';
    this.cursorHidden = false;
    super.dispose();
  }
}
