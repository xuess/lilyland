import * as THREE from 'three';
import { makeHeroFlower, makeMushroom, makeRock, makeCanvas, canvasTexture } from '../core/scenery.js';

export const GARDEN_ITEMS = [
  { id: 'tulip', name: '郁金香', emoji: '🌷', colors: ['#ff8fae', '#ffc857', '#c69bf0', '#ff9a7a'], size: 1 },
  { id: 'lily', name: '睡莲', emoji: '🪷', colors: ['#ffb6d5', '#c9a5f0', '#ffd6e8'], size: 1.0 },
  { id: 'sunflower', name: '向日葵', emoji: '🌻', colors: ['#ffd25a', '#ffb84d'], size: 1.25 },
  { id: 'mushroomGlade', name: '蘑菇丛', emoji: '🍄', colors: ['#ef7286', '#f4a25c', '#b58ce4'], size: 1.1 },
  { id: 'mushroomHouse', name: '蘑菇屋', emoji: '🍄', colors: ['#ef7286', '#f4a25c', '#b58ce4'], size: 1.35 },
  { id: 'tree', name: '小树', emoji: '🌳', colors: ['#78b95d', '#93c96e'], size: 1.4 },
  { id: 'lights', name: '星光灯串', emoji: '✨', colors: ['#ffd98a', '#ffb6d5', '#a9dcf2'], size: 1.25 },
  { id: 'lantern', name: '萤光灯笼', emoji: '🏮', colors: ['#ffcf6b', '#ff9f9f', '#a7d9ef'], size: 1.2 },
  { id: 'bridge', name: '小木桥', emoji: '🌉', colors: ['#c6925e', '#b27f4f'], size: 1.35 },
  { id: 'pinwheel', name: '彩色风车', emoji: '🎡', colors: ['#ff9eb5', '#7cc9ef', '#ffd15c', '#b9e08c'], size: 1.15 },
  { id: 'swing', name: '小秋千', emoji: '🪑', colors: ['#c88e58'], size: 1.1 },
  { id: 'snail', name: '小蜗牛', emoji: '🐌', colors: ['#e4b06b', '#d99a55'], size: 0.95 },
  { id: 'butterflyHouse', name: '蝴蝶小屋', emoji: '🦋', colors: ['#c99ef0', '#ffb4d1', '#9ddcf0'], size: 1.2 },
  { id: 'rainbow', name: '彩虹拱门', emoji: '🌈', colors: ['#ff9eb5'], size: 1.6 },
  { id: 'fountain', name: '露珠喷泉', emoji: '⛲', colors: ['#bfe4e8'], size: 1.2 },
  { id: 'rocks', name: '石头堆', emoji: '🪨', colors: ['#b3a698', '#9d9488'], size: 0.9 },
];

export const ITEM_MAP = Object.fromEntries(GARDEN_ITEMS.map(i => [i.id, i]));

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, ...opts });
}

function sph(parent, color, pos, scale, opts = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), mat(color, opts));
  m.position.set(...pos);
  m.scale.set(...scale);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function cyl(parent, color, pos, r1, r2, h, opts = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 10), mat(color, opts));
  m.position.set(...pos);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function box(parent, color, pos, scale, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(color, opts));
  m.position.set(...pos);
  m.scale.set(...scale);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function makeTulip(color, seed) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + seed;
    const stem = cyl(g, '#6dab50', [Math.cos(a) * 0.22, 0.45, Math.sin(a) * 0.2], 0.025, 0.03, 0.9);
    stem.rotation.z = Math.cos(a) * 0.1;
    for (let p = 0; p < 4; p++) {
      const pa = (p / 4) * Math.PI * 2;
      const petal = sph(g, color, [Math.cos(a) * 0.22 + Math.cos(pa) * 0.08, 1.0, Math.sin(a) * 0.2 + Math.sin(pa) * 0.08], [0.09, 0.17, 0.06]);
      petal.rotation.z = pa;
    }
    sph(g, '#ffe27a', [Math.cos(a) * 0.22, 1.03, Math.sin(a) * 0.2], [0.06, 0.07, 0.06]);
    const leaf = sph(g, '#79b85e', [Math.cos(a) * 0.3, 0.36, Math.sin(a) * 0.28], [0.16, 0.035, 0.06]);
    leaf.rotation.y = a;
  }
  return g;
}

function makeSunflower(color) {
  const g = new THREE.Group();
  cyl(g, '#6fa94f', [0, 0.9, 0], 0.045, 0.075, 1.8);
  const leafL = sph(g, '#78b958', [-0.22, 0.8, 0.02], [0.28, 0.04, 0.12]);
  leafL.rotation.z = 0.5;
  const leafR = sph(g, '#78b958', [0.24, 1.12, 0.02], [0.28, 0.04, 0.12]);
  leafR.rotation.z = -0.5;
  const head = new THREE.Group();
  head.position.set(0, 1.85, 0.1);
  head.rotation.x = -0.25;
  g.add(head);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const petal = sph(head, color, [Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0], [0.13, 0.06, 0.055]);
    petal.rotation.z = a;
    petal.rotation.y = -0.2;
  }
  sph(head, '#7a5035', [0, 0, 0.03], [0.26, 0.26, 0.12]);
  const dot = sph(head, '#9b6b45', [0.08, 0.05, 0.13], [0.03, 0.03, 0.02]);
  return g;
}

function makeMushroomHouse(color) {
  const g = new THREE.Group();
  cyl(g, '#fff0d2', [0, 0.75, 0], 0.3, 0.42, 1.5);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(color));
  cap.scale.set(1.1, 0.7, 1.1);
  cap.position.y = 1.5;
  cap.castShadow = true;
  g.add(cap);
  const under = new THREE.Mesh(new THREE.CircleGeometry(1.02, 24), mat('#ffe6b0', { side: THREE.DoubleSide }));
  under.rotation.x = Math.PI / 2;
  under.position.y = 1.5;
  under.scale.set(1, 1.1, 1);
  g.add(under);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    sph(g, '#fff6e0', [Math.cos(a) * 0.7, 1.55 + Math.sin(a) * 0.18, Math.sin(a) * 0.7], [0.1, 0.03, 0.1]);
  }
  const door = box(g, '#b57b48', [0, 0.55, 0.4], [0.34, 0.6, 0.06], { roughness: 0.9 });
  const knob = sph(g, '#ffd76a', [0.1, 0.55, 0.47], [0.03, 0.03, 0.02]);
  const window = sph(g, '#ffe9a4', [-0.38, 1.0, 0.3], [0.13, 0.13, 0.03], { emissive: '#ffd05a', emissiveIntensity: 0.4 });
  g.userData.update = (t) => {
    window.material.emissiveIntensity = 0.3 + Math.sin(t * 1.7) * 0.1;
  };
  return g;
}

function makeTree(color) {
  const g = new THREE.Group();
  cyl(g, '#9a6a45', [0, 0.6, 0], 0.13, 0.2, 1.2);
  const leaves = [[0, 1.7, 0, 0.8], [-0.45, 1.45, 0.15, 0.52], [0.45, 1.5, -0.1, 0.55], [0.1, 2.1, 0.15, 0.5]];
  for (const [x, y, z, s] of leaves) {
    sph(g, color, [x, y, z], [s, s * 0.85, s]);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    sph(g, '#ffd178', [Math.cos(a) * 0.5, 1.6 + (i % 2) * 0.25, Math.sin(a) * 0.5], [0.06, 0.06, 0.06]);
  }
  return g;
}

function makeSwing(color) {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const post = cyl(g, color, [side * 0.6, 0.8, 0], 0.045, 0.06, 1.6);
    post.rotation.z = side * 0.18;
    const top = cyl(g, color, [side * 0.6, 1.55, 0], 0.04, 0.04, 0.3);
    top.rotation.z = Math.PI / 2;
  }
  const beam = cyl(g, color, [0, 1.6, 0], 0.05, 0.05, 1.4);
  beam.rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    const rope = cyl(g, '#e9d8b5', [side * 0.28, 1.0, 0], 0.012, 0.012, 1.1);
  }
  const seat = box(g, '#bd8b55', [0, 0.45, 0], [0.65, 0.08, 0.26]);
  return g;
}

function makeLantern(color) {
  const g = new THREE.Group();
  cyl(g, '#8f6a47', [0, 0.95, 0], 0.035, 0.05, 1.9);
  const arm = cyl(g, '#8f6a47', [0.15, 1.8, 0], 0.03, 0.03, 0.35);
  arm.rotation.z = Math.PI / 2;
  const cord = cyl(g, '#62452f', [0.3, 1.68, 0], 0.01, 0.01, 0.25);
  const body = sph(g, color, [0.3, 1.36, 0], [0.2, 0.26, 0.2], { emissive: color, emissiveIntensity: 0.7, transparent: true, opacity: 0.95 });
  const cap = cyl(g, '#c08d50', [0.3, 1.62, 0], 0.09, 0.06, 0.06);
  g.userData.update = (t) => {
    body.material.emissiveIntensity = 0.55 + Math.sin(t * 2.1) * 0.15;
  };
  return g;
}

function makeFountain(color) {
  const g = new THREE.Group();
  cyl(g, '#b8b4a6', [0, 0.12, 0], 0.7, 0.8, 0.24);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), mat('#8fd8e6', { transparent: true, opacity: 0.8, roughness: 0.2 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.26;
  g.add(water);
  cyl(g, '#c9c4b5', [0, 0.6, 0], 0.12, 0.16, 0.7);
  const basin = cyl(g, '#b8b4a6', [0, 0.98, 0], 0.4, 0.25, 0.16);
  const upperWater = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), mat('#a5e5ee', { transparent: true, opacity: 0.75, roughness: 0.2 }));
  upperWater.rotation.x = -Math.PI / 2;
  upperWater.position.y = 1.07;
  g.add(upperWater);
  const drop = sph(g, '#d8fbff', [0, 1.2, 0], [0.07, 0.12, 0.07], { transparent: true, opacity: 0.75, emissive: '#b6f2ff', emissiveIntensity: 0.5 });
  g.userData.update = (t) => {
    drop.position.y = 1.15 + Math.sin(t * 3) * 0.05;
    water.material.opacity = 0.75 + Math.sin(t * 2.4) * 0.08;
  };
  return g;
}

function makeButterflyHouse(color) {
  const g = new THREE.Group();
  box(g, '#fff4db', [0, 0.75, 0], [0.9, 1.3, 0.8]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.6, 4), mat(color));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 1.62;
  roof.castShadow = true;
  g.add(roof);
  box(g, '#b78452', [0, 0.5, 0.42], [0.32, 0.55, 0.05]);
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), mat('#c7ecff', { emissive: '#9ddcf0', emissiveIntensity: 0.3 }));
  win.position.set(-0.25, 0.95, 0.42);
  g.add(win);
  const butterfly = new THREE.Group();
  butterfly.position.set(0.2, 1.9, 0.1);
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12, 0, Math.PI), mat(color, { side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
    wing.scale.set(1, 0.7, 1);
    wing.position.x = side * 0.16;
    wing.rotation.z = side * -0.4;
    butterfly.add(wing);
  }
  g.add(butterfly);
  g.userData.update = (t) => {
    butterfly.rotation.y = Math.sin(t * 2) * 0.3;
    butterfly.position.y = 1.9 + Math.sin(t * 3.1) * 0.06;
  };
  return g;
}

function makeRocks(color) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const r = makeRock({ color, scale: 0.3 + i * 0.09, seed: i + 40, moss: i % 2 === 0 });
    r.position.set((i - 1.5) * 0.24, 0.15, Math.sin(i * 1.7) * 0.2);
    g.add(r);
  }
  return g;
}

function makeRainbow(color) {
  const g = new THREE.Group();
  const cols = ['#ff8fa8', '#ffbd5a', '#ffe36d', '#9ed87a', '#8dd7ee', '#b49aed'];
  for (let i = 0; i < cols.length; i++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(1.2 - i * 0.1, 0.06, 6, 32, Math.PI),
      mat(cols[i], { emissive: cols[i], emissiveIntensity: 0.15 })
    );
    arc.position.y = 1.25;
    g.add(arc);
  }
  for (const side of [-1, 1]) {
    sph(g, '#fff8e7', [side * 1.25, 0.55, 0], [0.34, 0.2, 0.25]);
    sph(g, '#fff8e7', [side * 1.45, 0.48, 0.05], [0.24, 0.15, 0.2]);
  }
  cyl(g, '#7fbb5c', [1.25, 0.18, 0], 0.04, 0.05, 0.36);
  cyl(g, '#7fbb5c', [-1.25, 0.18, 0], 0.04, 0.05, 0.36);
  g.userData.update = (t) => {
    g.rotation.y = Math.sin(t * 0.2) * 0.02;
  };
  return g;
}

function makeLily(color) {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.05, 22), mat('#6fb864', { roughness: 0.8 }));
  pad.position.y = 0.04;
  pad.castShadow = true;
  g.add(pad);
  const pad2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.04, 16), mat('#8fd17b', { roughness: 0.8 }));
  pad2.position.set(0.48, 0.03, 0.3);
  g.add(pad2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petal = sph(g, color, [Math.cos(a) * 0.14, 0.2, Math.sin(a) * 0.14], [0.1, 0.17, 0.065]);
    petal.rotation.z = Math.cos(a) * 0.65;
    petal.rotation.x = -Math.sin(a) * 0.65;
  }
  sph(g, '#ffe27a', [0, 0.22, 0], [0.075, 0.085, 0.075]);
  sph(g, '#ffd15c', [0, 0.27, 0], [0.03, 0.03, 0.03]);
  return g;
}

function makeLights(color) {
  const g = new THREE.Group();
  const bulbs = [];
  for (const side of [-1, 1]) {
    cyl(g, '#9d7a55', [side * 0.8, 0.75, 0], 0.03, 0.045, 1.5);
    sph(g, '#d9b487', [side * 0.8, 1.52, 0], [0.055, 0.055, 0.055]);
  }
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    pts.push(new THREE.Vector3(-0.8 + t * 1.6, 1.5 - Math.sin(t * Math.PI) * 0.28, 0));
  }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.012, 4, false), mat('#7c6248'));
  g.add(wire);
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    const bulb = sph(g, color, [-0.8 + t * 1.6, 1.5 - Math.sin(t * Math.PI) * 0.28 - 0.09, 0], [0.06, 0.08, 0.06], { emissive: color, emissiveIntensity: 0.85 });
    bulbs.push(bulb.material);
  }
  g.userData.update = (t) => {
    bulbs.forEach((m, i) => { m.emissiveIntensity = 0.6 + Math.sin(t * 2.2 + i * 0.9) * 0.3; });
  };
  return g;
}

function makeBridge(color) {
  const g = new THREE.Group();
  const arc = (z) => 0.32 + 0.5 * (1 - Math.pow(z / 0.9, 2));
  for (let i = 0; i < 9; i++) {
    const z = -0.8 + i * 0.2;
    box(g, '#d7a973', [0, arc(z), z], [0.98, 0.05, 0.16], { roughness: 0.9 });
  }
  for (const side of [-1, 1]) {
    for (const z of [-0.9, 0, 0.9]) {
      cyl(g, color, [side * 0.5, arc(z) + 0.28, z], 0.03, 0.045, 0.55);
      sph(g, '#ffe6b8', [side * 0.5, arc(z) + 0.57, z], [0.055, 0.055, 0.055]);
    }
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const z = -0.9 + i * (1.8 / 8);
      pts.push(new THREE.Vector3(side * 0.5, arc(z) + 0.56, z));
    }
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.035, 5, false), mat(color));
    rail.castShadow = true;
    g.add(rail);
  }
  return g;
}

function makePinwheel(color) {
  const g = new THREE.Group();
  cyl(g, '#a97e52', [0, 0.8, 0], 0.03, 0.045, 1.6);
  const head = new THREE.Group();
  head.position.set(0, 1.7, 0.07);
  const cols = [color, '#7cc9ef', '#ffd15c', '#b9e08c'];
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.CircleGeometry(0.34, 3, 0, Math.PI * 0.55), mat(cols[i % cols.length], { side: THREE.DoubleSide }));
    blade.rotation.z = i * Math.PI / 2;
    blade.castShadow = true;
    head.add(blade);
  }
  sph(head, '#fff3cf', [0, 0, 0.05], [0.075, 0.075, 0.05]);
  g.add(head);
  g.userData.update = (t) => { head.rotation.z = t * 2.4; };
  return g;
}

function makeSnail(color) {
  const g = new THREE.Group();
  sph(g, '#f0cf9d', [0, 0.14, 0.1], [0.24, 0.12, 0.4]);
  const head = sph(g, '#f0cf9d', [0, 0.24, 0.46], [0.14, 0.14, 0.13]);
  for (const side of [-1, 1]) {
    const stalk = cyl(g, '#e6bd8a', [side * 0.06, 0.42, 0.5], 0.012, 0.012, 0.2);
    stalk.rotation.z = side * 0.25;
    sph(g, '#4a3b34', [side * 0.085, 0.52, 0.5], [0.035, 0.045, 0.03]);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 4, 10, Math.PI), mat('#4a3b34'));
  smile.position.set(0, 0.22, 0.585);
  smile.rotation.z = Math.PI;
  g.add(smile);
  sph(g, color, [0, 0.37, -0.1], [0.3, 0.3, 0.24]);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21 - i * 0.055, 0.021, 5, 18), mat('#f6e3c0', { roughness: 0.5 }));
    ring.position.set(0, 0.37, 0.15 + i * 0.015);
    ring.rotation.z = i * 0.8;
    g.add(ring);
  }
  g.userData.update = (t) => {
    head.position.y = 0.24 + Math.sin(t * 2.6) * 0.012;
  };
  return g;
}

function makeMushroomGlade(color) {
  const g = new THREE.Group();
  const caps = [color, '#f2c35b', '#c2a5e7'];
  for (let i = 0; i < 3; i++) {
    const m = makeMushroom({ cap: caps[i % caps.length], scale: i === 0 ? 0.56 : 0.36 + i * 0.05, seed: 500 + i, glow: i === 1 });
    m.position.set((i - 1) * 0.4, 0, Math.sin(i * 2.1) * 0.26);
    m.rotation.y = i * 1.7;
    g.add(m);
  }
  return g;
}

const BUILDERS = {
  tulip: (color, seed) => makeTulip(color, seed),
  sunflower: (color) => makeSunflower(color),
  lily: (color) => makeLily(color),
  mushroomHouse: (color) => makeMushroomHouse(color),
  mushroomGlade: (color) => makeMushroomGlade(color),
  tree: (color) => makeTree(color),
  swing: (color) => makeSwing(color),
  lantern: (color) => makeLantern(color),
  lights: (color) => makeLights(color),
  fountain: (color) => makeFountain(color),
  bridge: (color) => makeBridge(color),
  butterflyHouse: (color) => makeButterflyHouse(color),
  rocks: (color) => makeRocks(color),
  rainbow: (color) => makeRainbow(color),
  pinwheel: (color) => makePinwheel(color),
  snail: (color) => makeSnail(color),
};

export function createGardenItem(type, { color = null, seed = 0, scale = 1 } = {}) {
  const def = ITEM_MAP[type] || GARDEN_ITEMS[0];
  const c = color || def.colors[seed % def.colors.length];
  const builder = BUILDERS[def.id] || BUILDERS.tulip;
  const group = builder(c, seed);
  group.userData.itemType = def.id;
  group.userData.baseScale = scale;
  group.scale.setScalar(scale);
  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
    }
  });
  return group;
}

export function updateGardenItem(group, t) {
  group.traverse((o) => {
    if (o.userData.update) o.userData.update(t);
  });
  if (group.userData.update) group.userData.update(t);
}

let THUMB_CACHE = null;

export function getItemThumbnails() {
  if (!THUMB_CACHE) THUMB_CACHE = renderItemThumbnails();
  return THUMB_CACHE;
}

export function renderItemThumbnails(size = 192) {
  const result = {};
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(size, size);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearAlpha(0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 30);
    scene.add(new THREE.HemisphereLight('#fff8e8', '#9bb88a', 1.8));
    const key = new THREE.DirectionalLight('#fff1d2', 2.3);
    key.position.set(3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight('#cfeaff', 0.8);
    fill.position.set(-4, 2, 3);
    scene.add(fill);
    for (const def of GARDEN_ITEMS) {
      const item = createGardenItem(def.id, { seed: 1 });
      const box = new THREE.Box3().setFromObject(item);
      const center = box.getCenter(new THREE.Vector3());
      const sizeV = box.getSize(new THREE.Vector3());
      const d = Math.max(sizeV.x, sizeV.y, sizeV.z) * 1.5;
      camera.position.set(center.x + d * 0.7, center.y + d * 0.55, center.z + d * 1.2);
      camera.lookAt(center.x, center.y + 0.05, center.z);
      item.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
      scene.add(item);
      renderer.render(scene, camera);
      const out = document.createElement('canvas');
      out.width = out.height = size;
      out.getContext('2d').drawImage(renderer.domElement, 0, 0);
      result[def.id] = out.toDataURL('image/png');
      scene.remove(item);
      item.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
    }
    renderer.dispose();
  } catch (err) {
    console.warn('花园物品缩略图生成失败', err);
    renderer?.dispose?.();
  }
  return result;
}
