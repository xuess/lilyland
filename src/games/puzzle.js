import * as THREE from 'three';
import { MiniGame } from './base.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { icon, starSvg, flowerSvg } from '../core/icons.js';
import { pickNarration } from '../core/narration.js';
import { createCharacter, CHARACTERS } from '../core/characters.js';
import {
  createSky, createLights, createIsland, createGrassField, createFlowerField,
  createPollen, createButterflies, createFallingPetals, makeHeroFlower, makeMergedFlower, makeMushroom,
  makeRock, createClouds, canvasTexture, makeCanvas, drawStar, roundRect, mulberry32,
} from '../core/scenery.js';
import { Sparkles, FloatingHearts } from '../core/particles.js';

const ROUNDS = [
  {
    name: '小雏菊', x: -3.4, petalColor: '#ffd9e4', petalEdge: '#ffc0d2', petalCount: 8,
    centerColor: '#ffd45a', leafColor: '#76b85b', stemColor: '#6fab50', types: ['root', 'stem', 'leaves', 'petals', 'center'],
    pieceHint: '先找一找泥土下面，棕色的小根须。',
  },
  {
    name: '太阳花', x: -1.7, petalColor: '#ffcb3d', petalEdge: '#f2a82e', petalCount: 12,
    centerColor: '#7a4f31', leafColor: '#6fae51', stemColor: '#619d4a', types: ['root', 'stem', 'leaves', 'petals', 'center'],
    pieceHint: '太阳花的花瓣金灿灿，花心是暖暖的巧克力色。',
  },
  {
    name: '彩虹花', x: 0, petalColor: '#ffaac6', petalEdge: '#c9a5f0', petalCount: 8,
    centerColor: '#ffcf5b', leafColor: '#64ad58', stemColor: '#5aa04a', rainbow: ['#ff9eb8', '#ffc85c', '#a8d96b', '#7dcbe8', '#b28fe6', '#ffb087'],
    types: ['root', 'stem', 'leaves', 'petals', 'center', 'star'],
    pieceHint: '最后还有一颗小星星，它会落在花朵上。',
  },
  {
    name: '小郁金香', x: 1.7, petalColor: '#ffb3d1', petalEdge: '#f28ab5', petalCount: 6,
    centerColor: '#ffe08a', leafColor: '#6cb455', stemColor: '#5ea648', types: ['root', 'stem', 'leaves', 'petals', 'center'],
    pieceHint: '郁金香的花瓣抱在一起，像一个小杯子。',
  },
  {
    name: '星空花', x: 3.4, petalColor: '#a9c7f2', petalEdge: '#7fa8dc', petalCount: 9,
    centerColor: '#ffe27a', leafColor: '#67ae58', stemColor: '#5aa34b',
    rainbow: ['#a9c7f2', '#c9b3f0', '#9fdcec', '#b9d7ff', '#d8c4ff'],
    types: ['root', 'stem', 'leaves', 'petals', 'center', 'star'],
    pieceHint: '最后一颗小星星，会落在蓝紫色的花瓣上。',
  },
];

const TOTAL_PIECES = ROUNDS.reduce((sum, r) => sum + r.types.length, 0);

const SLOTS = {
  root: { y: 0.98, z: 0.28 },
  stem: { y: 0.98, z: 0.02 },
  leaves: { y: 1.72, z: 0.06 },
  petals: { y: 2.62, z: 0.08 },
  center: { y: 2.62, z: 0.36 },
  star: { y: 3.5, z: 0.12 },
};

const HINTS = {
  root: '棕色的小根须，躲在泥土的切面里。',
  stem: '绿色的花茎，长长的，会把花朵举高高。',
  leaves: '两片叶子像小手，向两边张开。',
  petals: '花瓣围成一圈，像一条彩色的裙子。',
  center: '花心里住着一个小小的笑脸，圆圆的、暖暖的。',
  star: '还有一颗小星星，它会落在花朵最上面。',
};

const PIECE_LABEL = { root: '根须', stem: '花茎', leaves: '叶子', petals: '花瓣', center: '花心', star: '小星星' };

function makeLeafGeo(w = 0.42, h = 0.7) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(w * 0.9, h * 0.15, w, h * 0.55, 0, h);
  s.bezierCurveTo(-w, h * 0.55, -w * 0.9, h * 0.15, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 16);
  geo.computeVertexNormals();
  return geo;
}

function makeStarGeo(outer = 0.32, inner = 0.14) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i / 10 * Math.PI * 2;
    const r = i % 2 === 0 ? outer : inner;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 });
}

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...opts });
}

function makeRootPiece(round) {
  const g = new THREE.Group();
  const mat = std('#d09a62', { roughness: 0.8 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(a) * 0.26, -0.3, Math.sin(a) * 0.1),
      new THREE.Vector3(Math.cos(a) * (0.35 + (i % 2) * 0.22), -0.62 - (i % 3) * 0.15, Math.sin(a) * 0.18),
    ];
    const root = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.055, 5, false), mat);
    root.castShadow = true;
    g.add(root);
  }
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), std('#8c613c'));
  crown.position.y = 0.03;
  g.add(crown);
  return g;
}

function makeStemPiece(round) {
  const g = new THREE.Group();
  const mat = std(round.stemColor);
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 0.85, 7), mat);
  lower.position.y = 0.42;
  lower.castShadow = true;
  g.add(lower);
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.8, 7), mat);
  upper.position.set(0.03, 1.2, 0.01);
  upper.rotation.z = -0.06;
  upper.castShadow = true;
  g.add(upper);
  const leaf = new THREE.Mesh(makeLeafGeo(0.14, 0.28), std(round.leafColor, { side: THREE.DoubleSide }));
  leaf.position.set(0.07, 0.9, 0.03);
  leaf.rotation.z = -0.85;
  g.add(leaf);
  return g;
}

function makeLeavesPiece(round) {
  const g = new THREE.Group();
  const mat = std(round.leafColor, { side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const leaf = new THREE.Mesh(makeLeafGeo(0.32, 0.72), mat);
    leaf.position.set(side * 0.08, -0.1, 0);
    leaf.rotation.z = side * -0.9;
    leaf.rotation.x = -0.12;
    leaf.castShadow = true;
    g.add(leaf);
    const vein = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.6, 4), std('#a8d887'));
    vein.position.set(side * 0.23, 0.2, 0.02);
    vein.rotation.z = side * -0.85;
    g.add(vein);
  }
  const node = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), std(round.leafColor));
  g.add(node);
  return g;
}

function makePetalsPiece(round) {
  const g = new THREE.Group();
  const colors = round.rainbow || [round.petalColor];
  for (let i = 0; i < round.petalCount; i++) {
    const a = (i / round.petalCount) * Math.PI * 2;
    const color = colors[i % colors.length];
    const petal = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), std(color, { roughness: 0.65, emissive: color, emissiveIntensity: 0.06 }));
    petal.scale.set(round.name === '太阳花' ? 0.17 : 0.25, 0.075, round.name === '太阳花' ? 0.48 : 0.4);
    petal.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.1, Math.sin(a) * 0.36);
    petal.rotation.set(0.2 * Math.sin(a), -a, 0.24 * Math.cos(a));
    petal.castShadow = true;
    g.add(petal);
  }
  // petal ring base
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 24), std(round.petalEdge || round.petalColor));
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  return g;
}

function makeCenterPiece(round) {
  const g = new THREE.Group();
  const isSunflower = round.name === '太阳花';
  const mat = std(round.centerColor, { roughness: 0.75 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(isSunflower ? 0.32 : 0.29, 20, 16), mat);
  ball.scale.z = 0.55;
  ball.castShadow = true;
  g.add(ball);
  // seeds / pollen bumps
  const bumpMat = std(isSunflower ? '#9a6a43' : '#ffb64e');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 0.16 + (i % 3) * 0.035;
    const bump = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), bumpMat);
    bump.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.14);
    g.add(bump);
  }
  // face
  const faceZ = 0.19;
  const white = new THREE.MeshBasicMaterial({ color: '#fffdf5' });
  const dark = std('#40302f', { roughness: 0.4 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), white);
    eye.position.set(side * 0.1, 0.06, faceZ);
    eye.scale.set(1, 1.1, 0.5);
    g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 6), dark);
    pupil.position.set(side * 0.1 + side * 0.008, 0.055, faceZ + 0.03);
    g.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 4), white);
    glint.position.set(side * 0.1 - 0.008, 0.07, faceZ + 0.05);
    g.add(glint);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 12, Math.PI), dark);
  smile.position.set(0, -0.04, faceZ + 0.01);
  smile.rotation.z = Math.PI;
  g.add(smile);
  return g;
}

function makeStarPiece(round) {
  const g = new THREE.Group();
  const star = new THREE.Mesh(makeStarGeo(0.32, 0.15), new THREE.MeshStandardMaterial({ color: '#ffe27a', emissive: '#ffc93d', emissiveIntensity: 0.5, roughness: 0.35 }));
  star.castShadow = true;
  g.add(star);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeStarSprite(), color: '#ffe79a', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  glow.scale.set(1.1, 1.1, 1);
  g.add(glow);
  return g;
}

let STAR_SPRITE = null;
function makeStarSprite() {
  if (STAR_SPRITE) return STAR_SPRITE;
  STAR_SPRITE = canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,240,1)');
    g.addColorStop(0.3, 'rgba(255,225,120,.6)');
    g.addColorStop(1, 'rgba(255,210,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,235,.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(64, 18); ctx.lineTo(64, 110); ctx.moveTo(18, 64); ctx.lineTo(110, 64); ctx.stroke();
  });
  return STAR_SPRITE;
}

function makeRingTex() {
  return canvasTexture(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = '#ffe38a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(64, 64, 48, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,230,.4)';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.stroke();
  });
}

function makeGhostPiece(type, ghostMat) {
  const g = new THREE.Group();
  const add = (geo, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => {
    const m = new THREE.Mesh(geo, ghostMat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.scale.set(...scale);
    g.add(m);
    return m;
  };
  if (type === 'root') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      add(new THREE.CylinderGeometry(0.035, 0.055, 0.55, 5), [Math.cos(a) * 0.12, -0.25, Math.sin(a) * 0.1], [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4]);
    }
    add(new THREE.SphereGeometry(0.17, 10, 8), [0, 0, 0], [0, 0, 0], [1, 0.8, 1]);
  } else if (type === 'stem') {
    add(new THREE.CylinderGeometry(0.085, 0.11, 1.55, 7), [0, 0.78, 0]);
  } else if (type === 'leaves') {
    for (const side of [-1, 1]) {
      add(new THREE.SphereGeometry(1, 12, 8), [side * 0.28, 0.1, 0], [0, 0, side * -0.55], [0.34, 0.055, 0.52]);
    }
  } else if (type === 'petals') {
    add(new THREE.TorusGeometry(0.45, 0.11, 8, 30), [0, 0, 0], [Math.PI / 2, 0, 0]);
  } else if (type === 'center') {
    add(new THREE.SphereGeometry(0.33, 18, 12), [0, 0, 0], [0, 0, 0], [1, 1, 0.6]);
  } else if (type === 'star') {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i / 10 * Math.PI * 2;
      const r = i % 2 === 0 ? 0.4 : 0.17;
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    add(new THREE.ShapeGeometry(shape), [0, 0, 0]);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return g;
}

function buildPiece(type, round) {
  switch (type) {
    case 'root': return makeRootPiece(round);
    case 'stem': return makeStemPiece(round);
    case 'leaves': return makeLeavesPiece(round);
    case 'petals': return makePetalsPiece(round);
    case 'center': return makeCenterPiece(round);
    case 'star': return makeStarPiece(round);
    default: return new THREE.Group();
  }
}

export class PuzzleGame extends MiniGame {
  constructor(app) {
    super(app, 'puzzle');
    this.roundIndex = 0;
    this.roundPieces = [];
    this.roundGhosts = [];
    this.completedFlowers = [];
    this.placedCount = 0;
    this.dragging = null;
    this.dragMoved = 0;
    this.dragStart = { x: 0, y: 0 };
    this.dragPlane = new THREE.Plane();
    this.dragOffset = new THREE.Vector3();
    this.lastInteraction = 0;
    this.hintShown = false;
    this.raycaster = new THREE.Raycaster();
    this.hintTimers = [];
    this.celebrate = false;
    this.visitors = [];
    this.bloomStrength = 0.38;
    this.bloomThreshold = 0.86;
    this.exposure = 1.0;
  }

  async enter() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
    this.sky = createSky(this.scene, { phase: 'day', clouds: 7 });
    this.lights = createLights(this.scene, { shadow: true, shadowSize: (navigator.maxTouchPoints || 0) > 0 || window.innerWidth < 800 ? 1024 : 2048 });
    this.lights.apply(this.sky.current, 1);
    this.island = createIsland({ radius: 17, seed: 202 });
    this.scene.add(this.island.group);
    this.buildGarden();
    this.grass = createGrassField({ count: 1100, radius: 16, seed: 203, y: 0.02, exclusions: [{ x: 0, z: -1.3, r: 6.2 }] });
    this.scene.add(this.grass.mesh);
    this.flowers = createFlowerField({ count: 120, radius: 15.5, seed: 204, y: 0.03, exclusions: [{ x: 0, z: -1.3, r: 6 }] });
    this.scene.add(this.flowers.group);
    this.butterflies = createButterflies({ count: 7, center: [0, 2, 0], radius: 10, seed: 205, scale: 0.4 });
    this.scene.add(this.butterflies.group);
    this.pollen = createPollen({ count: 70, bounds: { x: 14, y: 6, z: 12 }, center: [0, 0, 0], seed: 206, size: 0.7 });
    this.scene.add(this.pollen.points);
    this.petals = createFallingPetals({ count: 18, bounds: { x: 14, y: 8, z: 12 }, seed: 207 });
    this.scene.add(this.petals.mesh);
    this.clouds = createClouds(5, { radius: 30, y: 9, seed: 208 });
    this.scene.add(this.clouds.group);
    this.sparkles = new Sparkles({ max: 600, pixelRatio: this.app.pixelRatio });
    this.scene.add(this.sparkles.points);
    this.hearts = new FloatingHearts(this.scene);
    this.ghostMat = new THREE.MeshBasicMaterial({
      color: '#ffe6a2', transparent: true, opacity: 0.42, depthWrite: true,
      side: THREE.DoubleSide,
    });
    this.hintRingTex = makeRingTex();
    this.pieceHaloTex = canvasTexture(128, 128, (ctx) => {
      ctx.clearRect(0, 0, 128, 128);
      ctx.strokeStyle = '#ffeab0';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 8]);
      ctx.beginPath(); ctx.arc(64, 64, 52, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,255,235,.35)';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.stroke();
    });

    this.fen = createCharacter('fen', { scale: 1.35 });
    this.fen.group.position.set(4.3, 0.36, 1.15);
    this.fen.group.rotation.y = -0.35;
    this.scene.add(this.fen.group);
    this.fenBaseY = 0.36;

    this.buildUI();
    this.resize();
    this.showIntro({
      kicker: 'A FLOWER PUZZLE',
      description: '粉宝把要种的花弄散啦！把<b>根须、花茎、叶子、花瓣和花心</b>拖到虚影里，拼出五朵会笑的花。没有顺序，慢慢来，放错了它会自己跳回去。',
      tips: [
        { icon: 'paw', text: '拖动或轻点碎片' },
        { icon: 'flower', text: '对准发光的虚影' },
        { icon: 'heart', text: '放错了也没关系' },
      ],
      starNote: '拼出五朵花，点亮一颗花朵星星',
      onStart: () => this.startRound(0),
      startLabel: '开始拼花',
    });
    audio.playMusic('puzzle');
  }

  buildGarden() {
    // wide raised bed with a cutaway front
    const bed = new THREE.Group();
    bed.position.set(0, 0, -1.3);
    const wood = std('#b98455', { roughness: 0.92 });
    const woodDark = std('#8f633f', { roughness: 0.95 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.05, 2.6), wood);
    body.position.y = 0.53;
    body.receiveShadow = true;
    bed.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.16, 2.35), std('#7e573a', { roughness: 1 }));
    top.position.y = 1.0;
    bed.add(top);
    // front wood rail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.28, 0.16), woodDark);
    rail.position.set(0, 0.66, 1.3);
    bed.add(rail);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.14, 0.2), wood);
    railTop.position.set(0, 1.06, 1.31);
    bed.add(railTop);
    const soilTex = canvasTexture(640, 300, (p, w, h) => {
      p.fillStyle = '#825b3f';
      p.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) {
        p.fillStyle = i % 2 ? 'rgba(60,38,25,.25)' : 'rgba(190,140,90,.16)';
        p.beginPath();
        p.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 7, 0, Math.PI * 2);
        p.fill();
      }
      p.strokeStyle = 'rgba(54,34,22,.35)';
      p.lineWidth = 3;
      for (const y of [90, 150, 210]) {
        p.beginPath();
        p.moveTo(0, y);
        for (let x = 0; x < w; x += 22) p.lineTo(x, y + Math.sin(x * 0.02 + y) * 5);
        p.stroke();
      }
      p.strokeStyle = 'rgba(235,205,150,.35)';
      p.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        p.beginPath();
        p.moveTo(20 + i * 45, 30);
        p.bezierCurveTo(40 + i * 45, 100, 15 + i * 45, 180, 40 + i * 45, 280);
        p.stroke();
      }
      p.fillStyle = 'rgba(255,240,195,.4)';
      for (let i = 0; i < 35; i++) {
        p.beginPath();
        p.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 0, Math.PI * 2);
        p.fill();
      }
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 0.72), new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1 }));
    face.position.set(0, 0.38, 1.31);
    bed.add(face);
    for (const x of [-5.25, 5.25]) {
      for (const z of [-1.3, 1.3]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 1.35, 6), woodDark);
        post.position.set(x, 0.67, z);
        post.castShadow = true;
        bed.add(post);
      }
    }
    // little mounds for the flower rounds
    for (const round of ROUNDS) {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 10), std('#8f6545', { roughness: 1 }));
      mound.scale.y = 0.12;
      mound.position.set(round.x, 1.04, 0.2);
      bed.add(mound);
    }
    // decor roots on the front
    for (let i = 0; i < 4; i++) {
      const pts = [new THREE.Vector3(-3.6 + i * 2.2, 0.7, 1.32), new THREE.Vector3(-3.7 + i * 2.2, 0.45, 1.34), new THREE.Vector3(-3.5 + i * 2.2, 0.22, 1.34)];
      const root = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.02, 4, false), std('#c4996c'));
      bed.add(root);
    }
    this.scene.add(bed);
    this.bed = bed;
    // 粉宝's little stool/mound
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.85, 18, 12), std('#87bc62', { roughness: 1 }));
    mound.scale.set(1, 0.22, 0.8);
    mound.position.set(4.95, 0.15, 1.3);
    mound.receiveShadow = true;
    this.scene.add(mound);
    // sign
    const signTex = canvasTexture(420, 250, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#fff5dc';
      roundRect(ctx, 12, 12, w - 24, h - 24, 32);
      ctx.fill();
      ctx.strokeStyle = '#d7a45b';
      ctx.lineWidth = 7;
      roundRect(ctx, 12, 12, w - 24, h - 24, 32);
      ctx.stroke();
      ctx.fillStyle = '#66884a';
      ctx.textAlign = 'center';
      ctx.font = '400 40px "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.fillText('粉宝的泥土工坊', w / 2, 96);
      ctx.fillStyle = '#a38a70';
      ctx.font = '400 22px "PingFang SC", sans-serif';
      ctx.fillText('把花朵一片一片拼起来', w / 2, 138);
      ctx.fillStyle = '#ffc83f';
      drawStar(ctx, w / 2 - 44, 176, 12, 5);
      drawStar(ctx, w / 2 + 44, 176, 12, 5);
      ctx.fillStyle = '#8aab67';
      ctx.beginPath(); ctx.arc(w / 2, 178, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe58a';
      ctx.beginPath(); ctx.arc(w / 2, 178, 6, 0, Math.PI * 2); ctx.fill();
    });
    const sign = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 0.08), new THREE.MeshStandardMaterial({ map: signTex, transparent: true, roughness: 0.9 }));
    board.position.y = 1.7;
    sign.add(board);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.8, 6), woodDark);
    post.position.y = 0.9;
    sign.add(post);
    sign.position.set(-5.4, 0, 1.0);
    sign.rotation.y = 0.25;
    this.scene.add(sign);
    // tools + flowers around
    const can = new THREE.Group();
    can.position.set(-4.4, 0, 2.0);
    const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.48, 12), std('#7fbcae', { roughness: 0.65 }));
    canBody.position.y = 0.3;
    can.add(canBody);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.65, 8), std('#7fbcae'));
    spout.position.set(0.3, 0.42, 0);
    spout.rotation.z = -0.8;
    can.add(spout);
    this.scene.add(can);
    for (const [x, z, s, c] of [[-7.2, 3.2, 1.0, '#ffb1c8'], [7.4, 2.6, 1.1, '#ffd05a'], [-7.8, -2.4, 0.8, '#c4a6ef'], [8.0, -3.2, 0.9, '#9adbe2']]) {
      const f = makeMergedFlower({ color: c, center: '#ffdd74', height: 1.2 * s, petals: 8, scale: 1.0, seed: Math.floor(x) + 3 });
      f.position.set(x, 0, z);
      this.scene.add(f);
    }
    for (const [x, z, s] of [[-8.0, 1.2, 0.7], [8.3, 0.4, 0.55], [-6.4, 4.5, 0.45]]) {
      const m = makeMushroom({ cap: '#f0a35d', scale: s, seed: 210 + Math.floor(x) });
      m.position.set(x, 0, z);
      this.scene.add(m);
    }
    for (let i = 0; i < 5; i++) {
      const r = makeRock({ color: '#a99a87', scale: 0.25 + (i % 3) * 0.12, seed: 220 + i });
      r.position.set(-8 + i * 3.6, 0.03, 4.6);
      this.scene.add(r);
    }
    // background fence
    for (let i = 0; i < 9; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.9, 5), std('#f2e4c9'));
      post.position.set(-8 + i * 2.0, 0.45, -6.3);
      this.scene.add(post);
    }
    const fenceRail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 16.5, 4), std('#f2e4c9'));
    fenceRail.rotation.z = Math.PI / 2;
    fenceRail.position.set(0, 0.6, -6.3);
    this.scene.add(fenceRail);
  }

  buildUI() {
    const layer = this.mountLayer();
    layer.innerHTML = `
      ${this.header({ score: `<span class="puzzle-round-pill">第 <b data-round>1</b>/${ROUNDS.length} 朵</span>` })}
      <div class="puzzle-track" data-track>
        ${ROUNDS.map((r, i) => `<span class="puzzle-flower ${i === 0 ? 'active' : ''}" data-flower="${i}">${flowerSvg()}<i>${i + 1}</i></span>`).join('')}
        <span class="puzzle-piece-count"><b data-pieces>0</b><span data-pieces-total>/5 片</span></span>
      </div>
      <div class="puzzle-tip" data-tip>${icon('paw')} 拖到虚影里，或轻点碎片</div>
      <button class="puzzle-hint-fab" data-hint-btn>
        <span>${icon('hint')}</span>粉宝帮帮我
      </button>
      <div class="puzzle-footer">没有顺序 · 放错了也没关系</div>
    `;
    this.layer = layer;
    layer.classList.add('puzzle-screen');
    this.roundEl = layer.querySelector('[data-round]');
    this.piecesEl = layer.querySelector('[data-pieces]');
    this.piecesTotalEl = layer.querySelector('[data-pieces-total]');
    this.flowerIcons = Array.from(layer.querySelectorAll('[data-flower]'));
    this.tipEl = layer.querySelector('[data-tip]');
    this.hintBtn = layer.querySelector('[data-hint-btn]');
    this.bindHeader();
    this.hintBtn.addEventListener('click', () => this.showHint());
    this.tipEl.style.transition = 'opacity .5s';
    setTimeout(() => { if (this.tipEl) this.tipEl.style.opacity = '0'; }, 9000);
  }

  startRound(i) {
    if (i >= ROUNDS.length) return;
    this.roundIndex = i;
    const round = ROUNDS[i];
    this.currentRound = round;
    this.roundPieces = [];
    this.roundGhosts = [];
    this.placedCount = 0;
    this.lastInteraction = this.time;
    this.hintShown = false;
    if (this.roundEl) this.roundEl.textContent = String(i + 1);
    if (this.piecesTotalEl) this.piecesTotalEl.textContent = `/${round.types.length} 片`;
    if (this.piecesEl) this.piecesEl.textContent = '0';
    this.flowerIcons.forEach((el, idx) => {
      el.classList.toggle('active', idx === i);
      el.classList.toggle('done', idx < i);
    });
    this.tipEl?.classList.remove('hidden');
    this.tipEl.style.opacity = '1';
    clearTimeout(this._tipTimer);
    this._tipTimer = setTimeout(() => { if (this.tipEl) this.tipEl.style.opacity = '0'; }, 6500);

    const narrow = window.innerWidth / window.innerHeight < 0.95;
    const x = round.x;
    const layouts = narrow ? {
      root: [x - 1.35, 1.4, 2.7], stem: [x + 1.5, 1.8, 2.7], leaves: [x - 1.35, 2.55, 2.3],
      petals: [x + 1.4, 2.85, 2.3], center: [x, 3.3, 2.35], star: [x, 3.8, 2.2],
    } : {
      root: [x - 1.8, 1.15, 2.7], stem: [x + 2.6, 1.7, 2.6], leaves: [x - 2.0, 2.65, 2.25],
      petals: [x + 2.4, 2.95, 2.25], center: [x, 3.4, 2.3], star: [x - 1.2, 3.8, 2.15],
    };
    if (this.roundRing) { this.scene.remove(this.roundRing); this.roundRing.material.dispose(); }
    this.roundRing = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.hintRingTex, color: round.petalEdge || round.petalColor, transparent: true, opacity: 0.5,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    this.roundRing.position.set(x, 1.18, 0.28);
    this.roundRing.scale.set(1.35, 1.35, 1);
    this.scene.add(this.roundRing);
    this.later(() => { if (this.roundRing) this.roundRing.material.opacity = 0.3; }, 1400);
    const startDelay = i === 0 ? 350 : 500;
    round.types.forEach((type, idx) => {
      const slot = SLOTS[type];
      const pieceGroup = buildPiece(type, round);
      pieceGroup.position.set(x + (slot.x || 0), slot.y, slot.z);
      const slotQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, type === 'root' || type === 'stem' ? 0 : 0.02, 0));
      pieceGroup.quaternion.copy(slotQuat);
      const home = new THREE.Vector3(...layouts[type]);
      const id = `${i}-${type}`;
      this.scene.add(pieceGroup);
      // simple translucent ghost silhouette
      const ghost = makeGhostPiece(type, this.ghostMat);
      ghost.position.copy(pieceGroup.position);
      ghost.quaternion.copy(pieceGroup.quaternion);
      this.scene.add(ghost);
      this.roundGhosts.push({ ghost, placed: false });
      // hit sphere / click support
      const hitSize = type === 'petals' ? 1.25 : type === 'root' ? 0.7 : type === 'stem' ? 0.9 : type === 'center' ? 0.55 : 0.6;
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(hitSize, 8, 6),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.set(0, type === 'root' ? -0.3 : type === 'stem' ? 0.7 : 0, 0.02);
      hit.userData.pieceId = id;
      pieceGroup.add(hit);
      pieceGroup.traverse((o) => { if (o.isMesh) o.userData.pieceId = id; });
      const floatScale = type === 'root' ? 1.5 : type === 'stem' ? 1.3 : type === 'center' ? 1.2 : 1.28;
      const floatRotZ = type === 'stem' ? 1.05 : type === 'root' ? -0.2 : type === 'petals' ? 0.12 : 0;
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.pieceHaloTex, color: '#ffe9ab', transparent: true, opacity: 0.4,
        depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      }));
      halo.position.set(0, type === 'root' ? -0.25 : type === 'stem' ? 0.7 : type === 'leaves' ? 0.2 : 0, 0.05);
      halo.scale.setScalar(type === 'root' ? 1.15 : type === 'stem' ? 1.45 : type === 'center' ? 1.0 : type === 'star' ? 0.95 : 1.35);
      pieceGroup.add(halo);
      const piece = {
        id, type, group: pieceGroup, ghost, home: home.clone(),
        baseY: home.y, phase: idx * 1.17, floatScale, floatRotZ,
        halo,
        slotPos: pieceGroup.position.clone(), slotQuat: slotQuat.clone(),
        placed: false, returning: false, homeRot: pieceGroup.rotation.clone(),
      };
      this.roundPieces.push(piece);
      // float from slot to home with a little pop-in
      pieceGroup.position.copy(piece.home);
      pieceGroup.scale.setScalar(0.001);
      const delay = startDelay + idx * 55;
      this.later(() => {
        if (!this.roundPieces.includes(piece)) return;
        pieceGroup.scale.setScalar(piece.floatScale);
        this.sparkles.burst(pieceGroup.position.clone().add(new THREE.Vector3(0, 0.4, 0)), { count: 8, colors: ['#fff1b0', '#ffd478'], speed: 0.8, upward: 1.2, size: 0.3, life: 0.7 });
      }, delay);
    });
    this.resetHintRings();
    this.hintBtn.disabled = false;
    audio.sfx('sparkle');
    ui.showGuide({
      key: 'fen',
      text: `${round.name}的碎片飞出来啦！把根须、花茎、叶子和花瓣放进发光的虚影里；轻点碎片也可以。`,
      speak: false, autoHide: 6, target: this.layer,
    });
    // mark any previous ghosts from the last round hidden
    this.roundGhosts.forEach(g => { g.ghost.visible = true; });
  }

  placePiece(piece) {
    piece.placed = true;
    piece.returning = false;
    piece.group.position.copy(piece.slotPos);
    piece.group.quaternion.copy(piece.slotQuat);
    piece.group.scale.setScalar(1.08);
    if (piece.halo) piece.halo.visible = false;
    this.later(() => { if (piece.group) piece.group.scale.setScalar(1); }, 220);
    piece.ghost.visible = false;
    this.placedCount++;
    if (this.piecesEl) this.piecesEl.textContent = String(this.placedCount);
    audio.sfx('snap');
    if (audio.ready) {
      const notes = [72, 74, 76, 79, 81, 84];
      const note = notes[Math.min(this.placedCount - 1, notes.length - 1)];
      audio.instrument('marimba', 440 * Math.pow(2, (note - 69) / 12), audio.ctx.currentTime, 0.45, 0.05, null);
    }
    this.sparkles.burst(piece.slotPos.clone().add(new THREE.Vector3(0, 0.25, 0)), {
      count: 26, colors: ['#ffe081', '#fff4c7', '#ffb7ca', '#bce8a6'], speed: 1.6, upward: 2.2, size: 0.45, life: 1.0,
    });
    if (['root', 'center', 'petals'].includes(piece.type)) this.fen.playEmote('jump');
    else this.fen.playEmote('happy');
    this.lastInteraction = this.time;
    this.resetHintRings();
    this.updateProgress();
    if (this.placedCount >= this.currentRound.types.length) {
      this.completeRound();
    }
  }

  updateProgress() {
    const done = this.placedCount;
    const total = this.currentRound.types.length;
    if (this.piecesEl) this.piecesEl.textContent = String(done);
    if (this.piecesTotalEl) this.piecesTotalEl.textContent = `/${total} 片`;
  }

  completeRound() {
    const round = this.currentRound;
    this.flowerIcons[this.roundIndex]?.classList.add('done');
    this.flowerIcons[this.roundIndex]?.classList.remove('active');
    const center = new THREE.Vector3(round.x, 2.7, 0.3);
    this.sparkles.firework(center, { count: 80, speed: 4.5, size: 0.55, life: 1.8, colors: [round.petalColor, '#ffe17b', '#fff6d0', '#ffb4ca'] });
    this.hearts.pop(center, 4);
    this.spawnVisitors(round);
    audio.sfx('bloom');
    audio.sfx('fanfare');
    this.later(() => this.toastRound(round), 250);
    if (this.roundIndex < ROUNDS.length - 1) {
      this.later(() => {
        this.startRound(this.roundIndex + 1);
      }, 2100);
    } else {
      this.celebrate = true;
      this.later(() => {
        this.showResult({
          title: '五朵花都开啦！',
          sub: pickNarration('puzzle_result'),
          score: ROUNDS.length,
          scoreLabel: '拼好的花朵',
          stats: [
            { value: String(TOTAL_PIECES), label: '拼好的碎片' },
            { value: String(ROUNDS.length), label: '笑脸花朵' },
          ],
          fact: `🌱 ${CHARACTERS.fen.fact}`,
        });
      }, 3600);
    }
  }

  spawnVisitors(round) {
    const b = createButterflies({
      count: 2, center: [round.x, 2.9, 0.6], radius: 1.2,
      seed: 320 + this.roundIndex * 7, scale: 0.3,
    });
    this.scene.add(b.group);
    this.visitors.push(b);
  }

  toastRound(round) {
    ui.toast(`${round.name}拼好啦！`, '🌸', 2000);
    ui.showGuide({
      key: 'fen',
      text: this.roundIndex < ROUNDS.length - 1 ? `${round.name}笑起来啦！下一朵花也想请你帮忙。` : '五朵花都笑了！这是今天最漂亮的花园。',
      speak: false, autoHide: 3.5, target: this.layer,
    });
    // little flower dance
    this.currentRoundPieces = this.roundPieces;
  }

  showHint() {
    const unplaced = this.roundPieces.filter(p => !p.placed);
    if (!unplaced.length) return;
    const piece = unplaced[0];
    this.hintBtn.disabled = true;
    this.later(() => { if (this.hintBtn) this.hintBtn.disabled = false; }, 4500);
    this.resetHintRings();
    const homeRing = this.makeHintRing(piece.group.position.clone(), 1.0);
    const slotRing = this.makeHintRing(piece.slotPos.clone().add(new THREE.Vector3(0, 0.35, 0)), 1.25);
    this.hintRings = [homeRing, slotRing];
    this.hintTimers.push(setTimeout(() => this.resetHintRings(), 5000));
    ui.showGuide({
      key: 'fen',
      text: HINTS[piece.type] || '试试把这块放到发光的虚影里。',
      speak: true, autoHide: 5.5, target: this.layer,
    });
    audio.sfx('chime', { freq: 740 });
    this.hintShown = true;
  }

  makeHintRing(pos, scale = 1) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.hintRingTex, color: '#ffe38a', transparent: true, opacity: 0.85,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    sp.position.copy(pos);
    sp.scale.setScalar(scale);
    this.scene.add(sp);
    sp.userData.baseScale = scale;
    return sp;
  }

  resetHintRings() {
    this.hintTimers.forEach(t => clearTimeout(t));
    this.hintTimers = [];
    if (this.hintRings) {
      this.hintRings.forEach(r => { this.scene.remove(r); r.material.dispose(); });
    }
    this.hintRings = [];
  }

  onPointerDown(p) {
    if (this.finished || this.celebrate) return;
    this.raycaster.setFromCamera(p.ndc, this.camera);
    this.roundPieces.forEach(x => { if (x.ghost) x.ghost.scale.setScalar(1); });
    const objects = this.roundPieces.filter(p => !p.placed).map(p => p.group);
    const hits = this.raycaster.intersectObjects(objects, true);
    if (!hits.length) return;
    let obj = hits[0].object;
    let id = obj.userData.pieceId;
    while (!id && obj.parent) { obj = obj.parent; id = obj.userData.pieceId; }
    const piece = this.roundPieces.find(x => x.id === id && !x.placed);
    if (!piece) return;
    this.dragging = piece;
    this.dragMoved = 0;
    this.dragStart = { x: p.clientX, y: p.clientY };
    this.lastInteraction = this.time;
    this.resetHintRings();
    piece.returning = false;
    const normal = this.camera.getWorldDirection(new THREE.Vector3()).normalize();
    this.dragPlane.setFromNormalAndCoplanarPoint(normal, piece.group.position);
    const hitPoint = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(this.dragPlane, hitPoint);
    if (!hitPoint) { this.dragging = null; return; }
    this.dragOffset.copy(piece.group.position).sub(hitPoint);
    piece.group.scale.setScalar(piece.floatScale * 1.12);
    piece.group.renderOrder = 5;
    audio.sfx('tap');
    this.tipEl.style.opacity = '0';
  }

  onPointerMove(p) {
    if (!this.dragging || this.finished) return;
    this.dragMoved = Math.max(this.dragMoved, Math.hypot(p.clientX - this.dragStart.x, p.clientY - this.dragStart.y));
    this.raycaster.setFromCamera(p.ndc, this.camera);
    const hitPoint = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(this.dragPlane, hitPoint);
    if (!hitPoint) return;
    this.dragging.group.position.copy(hitPoint).add(this.dragOffset);
    this.dragging.group.rotation.z = Math.sin(this.time * 2) * 0.04;
    // the glowing ghost leans in when the piece is close to its home
    const piece = this.dragging;
    const dx = piece.group.position.x - piece.slotPos.x;
    const dy = piece.group.position.y - piece.slotPos.y;
    const touch = (navigator.maxTouchPoints || 0) > 0;
    const snapSum = (piece.type === 'petals' ? 1.15 : piece.type === 'stem' ? 1.0 : 0.95) + (touch ? 0.35 : 0);
    const near = Math.hypot(dx, dy) < snapSum + 0.4;
    if (piece.ghost) piece.ghost.scale.setScalar(near ? 1.14 : 1);
    if (near && !piece.nearSlot) audio.sfx('snap');
    piece.nearSlot = near;
  }

  onPointerUp(p) {
    if (!this.dragging) return;
    const piece = this.dragging;
    this.dragging = null;
    if (piece.ghost) piece.ghost.scale.setScalar(1);
    piece.nearSlot = false;
    // On a tablet, a simple tap on a piece can place it directly. Dragging is still available for older kids.
    if (this.dragMoved < 10) {
      this.placePiece(piece);
      audio.sfx('whoosh');
      return;
    }
    const dx = piece.group.position.x - piece.slotPos.x;
    const dy = piece.group.position.y - piece.slotPos.y;
    const touch = (navigator.maxTouchPoints || 0) > 0;
    const snapRadius = (piece.type === 'petals' ? 1.15 : piece.type === 'stem' ? 1.0 : 0.95) + (touch ? 0.35 : 0);
    if (Math.hypot(dx, dy) < snapRadius) {
      this.placePiece(piece);
    } else {
      piece.group.scale.setScalar(piece.floatScale);
      piece.returning = true;
      piece.returnPos = piece.home.clone();
      audio.sfx('boing');
      this.later(() => {
        if (!piece.returning) return;
      }, 100);
    }
  }

  onPointerCancel() {
    this.dragging = null;
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!this.camera) return;
    const narrow = w / h < 0.9;
    this.narrow = narrow;
    this.camera.aspect = w / h;
    this.camera.fov = narrow ? 50 : 42;
    const x = this.currentRound?.x || 0;
    this.camera.position.set(narrow ? x : x * 0.12, narrow ? 3.6 : 3.55, narrow ? 14.4 : 11.4);
    this.camera.lookAt(narrow ? x : x * 0.3, 1.8, 0);
    this.camera.updateProjectionMatrix();
    this.sparkles?.setPixelRatio(this.app.pixelRatio);
  }

  update(dt, elapsed) {
    this.time += dt;
    this.sky.update(dt, elapsed);
    this.lights.apply(this.sky.current, Math.min(1, dt * 0.7));
    this.grass.update(elapsed);
    this.flowers.update(elapsed);
    this.butterflies.update(dt, elapsed);
    this.pollen.update(elapsed);
    this.petals.update(dt, elapsed);
    this.island.update(dt, elapsed);
    this.clouds?.update(dt, elapsed);
    this.sparkles.update(dt);
    this.hearts.update(dt);
    if (this.roundRing) {
      this.roundRing.material.opacity = 0.25 + Math.sin(elapsed * 2.4) * 0.08;
      this.roundRing.scale.setScalar(1.35 + Math.sin(elapsed * 1.8) * 0.08);
    }
    this.fen.update(dt, elapsed);
    this.visitors.forEach(v => v.update(dt, elapsed));
    this.fen.group.position.y = this.fenBaseY + Math.abs(Math.sin(elapsed * 2.2)) * 0.015;
    this.ghostMat.opacity = 0.38 + Math.sin(elapsed * 2.1) * 0.07;
    this.pulseTimer = (this.pulseTimer || 0) - dt;
    if (this.pulseTimer <= 0 && this.currentRound && !this.celebrate && this.placedCount < this.currentRound.types.length) {
      this.pulseTimer = 1.4;
      const x = this.currentRound.x;
      this.sparkles.burst(new THREE.Vector3(x + (Math.random() - 0.5) * 1.2, 2.5 + Math.random() * 0.7, 0.4), { count: 2, colors: ['#ffe9a8', '#fff6d4'], speed: 0.4, upward: 0.9, size: 0.28, life: 1.2 });
      this.sparkles.burst(new THREE.Vector3(x, 1.25, 0.5), { count: 1, colors: ['#ffe9a8'], speed: 0.3, upward: 0.8, size: 0.25, life: 1.0 });
    }

    for (const p of this.roundPieces) {
      if (p.placed) continue;
      if (this.dragging === p) continue;
      if (p.returning) {
        p.group.position.lerp(p.returnPos, Math.min(1, dt * 10));
        if (p.group.position.distanceTo(p.returnPos) < 0.05) {
          p.group.position.copy(p.returnPos);
          p.returning = false;
        }
      } else {
        p.group.position.y = p.baseY + Math.sin(elapsed * 1.5 + p.phase) * 0.08;
        p.group.rotation.z = (p.floatRotZ || 0) + Math.sin(elapsed * 0.9 + p.phase) * 0.04;
        p.group.rotation.y = Math.sin(elapsed * 0.6 + p.phase) * 0.07;
      }
    }
    if (this.hintRings) {
      this.hintRings.forEach((r, i) => {
        const s = (r.userData.baseScale || 1) * (1 + Math.sin(elapsed * 3 + i) * 0.08);
        r.scale.setScalar(s);
        r.material.opacity = 0.55 + Math.sin(elapsed * 4 + i) * 0.25;
      });
    }
    // auto hint
    if (!this.finished && !this.celebrate && this.time - this.lastInteraction > 28 && this.roundPieces.some(p => !p.placed)) {
      this.lastInteraction = this.time;
      this.showHint();
    }
    // camera pan
    if (this.currentRound) {
      const narrow = window.innerWidth / window.innerHeight < 0.9;
      const x = this.currentRound.x;
      const camX = this.celebrate ? 0 : (narrow ? x : x * 0.12);
      const lookX = this.celebrate ? 0 : (narrow ? x : x * 0.3);
      const dist = this.celebrate ? (narrow ? 17.5 : 13.8) : (narrow ? 14.4 : 11.4);
      const targetY = this.celebrate ? (narrow ? 4.3 : 4.1) : (narrow ? 3.6 : 3.55);
      this.camera.position.x += (camX - this.camera.position.x) * Math.min(1, dt * 2.2);
      this.camera.position.y += (targetY - this.camera.position.y) * Math.min(1, dt * 2.2);
      this.camera.position.z += (dist - this.camera.position.z) * Math.min(1, dt * 2.2);
      this.camera.lookAt(lookX, this.celebrate ? 1.5 : 1.8, 0);
    }
  }

  exitAudio() {
    this.resetHintRings();
    audio.stopMusic(0.3);
  }

  dispose() {
    this.resetHintRings();
    if (this._tipTimer) clearTimeout(this._tipTimer);
    super.dispose();
    STAR_SPRITE = null;
  }
}
