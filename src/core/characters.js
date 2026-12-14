import * as THREE from 'three';

export const CHARACTERS = {
  dian: {
    key: 'dian', name: '点点', kind: 'ladybug', title: '小队长', color: '#ef5f6b',
    tag: '勇敢的小队长', height: 1.35,
    fact: '瓢虫的斑点像小盾牌，遇到危险会装死保护自己。',
    greeting: '我是点点！今天我们一起把莉莉兰玩个遍吧！',
  },
  tian: {
    key: 'tian', name: '甜甜', kind: 'bee', title: '点心大师', color: '#f3b72c',
    tag: '爱做点心的蜜蜂', height: 1.55,
    fact: '蜜蜂跳“8”字舞，是在告诉朋友花蜜在哪个方向。',
    greeting: '欢迎来我的蜜糖舞台！跟着节奏一起摇一摇吧！',
  },
  shan: {
    key: 'shan', name: '闪闪', kind: 'firefly', title: '智多星', color: '#7a6bd6',
    tag: '会发光的智多星', height: 1.42,
    fact: '萤火虫的屁股会发光，是在和好朋友说悄悄话。',
    greeting: '嘘，夜幕里藏着十只萤火虫，我们悄悄去找找看！',
  },
  fen: {
    key: 'fen', name: '粉宝', kind: 'worm', title: '泥土专家', color: '#e5899d',
    tag: '爱松土的粉宝', height: 1.3,
    fact: '蚯蚓在土里钻来钻去，能帮植物把土壤松得软软的。',
    greeting: '嘿嘿，泥土里也有大惊喜！帮我把花朵拼起来吧！',
  },
  juan: {
    key: 'juan', name: '卷卷', kind: 'snail', title: '慢悠悠画家', color: '#7cc3ad',
    tag: '慢慢画的艺术家', height: 1.4,
    fact: '蜗牛走路会留下亮亮的黏液小路，那是它的“地图”。',
    greeting: '别着急，慢慢画。每一笔都是独一无二的颜色哦。',
  },
  mei: {
    key: 'mei', name: '美美', kind: 'butterfly', title: '花园设计师', color: '#b07bdc',
    tag: '把花园变美的蝴蝶', height: 1.55,
    fact: '蝴蝶用脚尝味道，落到花朵上就知道甜不甜。',
    greeting: '这是我们的小花园，想种什么都可以，尽情发挥吧！',
  },
};

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function standard(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    metalness: 0,
    ...opts,
  });
}

function sphere(parent, material, pos, scale = [1, 1, 1], segments = 28) {
  const geo = new THREE.SphereGeometry(1, segments, Math.max(16, segments - 6));
  const m = new THREE.Mesh(geo, material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

function capsule(parent, material, pos, radius, height, rot = [0, 0, 0]) {
  const geo = new THREE.CapsuleGeometry(radius, height, 6, 12);
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function tube(parent, points, radius, material, segments = 24) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, segments, radius, 6, false);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function leafGeometry(w = 0.22, h = 0.42) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(w * 0.7, h * 0.2, w, h * 0.52, 0, h);
  s.bezierCurveTo(-w, h * 0.52, -w * 0.7, h * 0.2, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 12);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
  }
  uv.needsUpdate = true;
  return geo;
}

function makeSmile(color = '#402633', w = 0.16) {
  const curve = new THREE.QuadraticBezierCurve3(v3(-w / 2, 0, 0), v3(0, -w * 0.58, 0), v3(w / 2, 0, 0));
  const geo = new THREE.TubeGeometry(curve, 10, w * 0.09, 5, false);
  return new THREE.Mesh(geo, standard(color, { roughness: 0.5 }));
}

function makeHappyMouth(color = '#5c2c36') {
  const geo = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const m = new THREE.Mesh(geo, standard(color, { roughness: 0.5 }));
  m.scale.set(0.075, 0.055, 0.04);
  m.rotation.x = Math.PI;
  return m;
}

/* Eyes return a group whose scale.y can be animated for blinking. */
function makeEyes(parent, {
  center = [0, 0, 0], spread = 0.16, eyeSize = 0.12, look = 0.85,
  pupilColor = '#34242b', glasses = false, glassesColor = '#6d553f',
} = {}) {
  const g = new THREE.Group();
  g.position.set(center[0], center[1], center[2]);
  parent.add(g);
  const whiteMat = standard('#fffdf5', { roughness: 0.2 });
  const pupilMat = standard(pupilColor, { roughness: 0.16 });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const eyeParts = [];
  for (const side of [-1, 1]) {
    const ex = side * spread;
    const white = new THREE.Mesh(new THREE.SphereGeometry(eyeSize, 24, 18), whiteMat);
    white.position.set(ex, 0, 0);
    white.scale.set(1, 1.08, 0.58);
    g.add(white);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(eyeSize * 0.55, 18, 14), pupilMat);
    pupil.position.set(ex + side * eyeSize * 0.08, -eyeSize * 0.02, eyeSize * look);
    pupil.scale.set(1, 1.05, 0.55);
    g.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(eyeSize * 0.2, 10, 8), glintMat);
    glint.position.set(ex - eyeSize * 0.18, eyeSize * 0.25, eyeSize * (look + 0.3));
    g.add(glint);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(eyeSize * 0.09, 8, 6), glintMat);
    glint2.position.set(ex + eyeSize * 0.2, -eyeSize * 0.16, eyeSize * (look + 0.28));
    g.add(glint2);
    eyeParts.push({ white, pupil, glint, glint2, side });
  }
  if (glasses) {
    const ringMat = standard(glassesColor, { roughness: 0.3, metalness: 0.1 });
    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(eyeSize * 1.3, eyeSize * 0.11, 8, 24), ringMat);
      ring.position.set(side * spread, 0.01, eyeSize * 1.2);
      g.add(ring);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(eyeSize * 0.07, eyeSize * 0.07, spread * 1.6, 6), ringMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.02, eyeSize * 1.2);
    g.add(bridge);
  }
  return g;
}

function makeCheeks(parent, { y, z, x = 0.2, size = 0.075, color = '#ff9cae', opacity = 0.55 }) {
  const mat = standard(color, { transparent: true, opacity, roughness: 1, depthWrite: false });
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 10), mat);
    cheek.position.set(side * x, y, z);
    cheek.scale.set(1, 0.65, 0.32);
    parent.add(cheek);
  }
}

function makeAntenna(parent, { side = 1, base = [0, 0, 0], len = 0.36, color = '#4d3440', tip = null, spread = 0.24, curve = 0.24 }) {
  const pivot = new THREE.Group();
  pivot.position.set(base[0], base[1], base[2]);
  parent.add(pivot);
  const start = v3(0, 0, 0);
  const mid = v3(side * spread * 0.5, len * 0.6, curve * 0.2);
  const end = v3(side * spread, len, curve);
  const curveObj = new THREE.CatmullRomCurve3([start, mid, end]);
  const geo = new THREE.TubeGeometry(curveObj, 12, 0.017, 5, false);
  const m = new THREE.Mesh(geo, standard(color, { roughness: 0.6 }));
  m.castShadow = true;
  pivot.add(m);
  const tipMat = tip ? standard(tip, { emissive: tip, emissiveIntensity: 1.8, roughness: 0.4 }) : null;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(tip ? 0.055 : 0.032, 12, 10), tipMat || standard(color));
  ball.position.copy(end);
  pivot.add(ball);
  if (tip) {
    const glow = makeGlowSprite(tip, 0.55);
    glow.position.copy(end);
    pivot.add(glow);
  }
  return pivot;
}

function makeGlowSprite(color, scale = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grd = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, color);
  grd.addColorStop(0.25, color);
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex, color, transparent: true, opacity: 0.65, depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scale, scale, 1);
  return sp;
}

function makeWingTexture(colors) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const [a, b, d] = colors;
  const grd = ctx.createLinearGradient(30, 30, 226, 226);
  grd.addColorStop(0, a);
  grd.addColorStop(0.55, b);
  grd.addColorStop(1, d);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 256, 256);
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : '#6e4a80';
    ctx.beginPath();
    ctx.arc(30 + Math.random() * 196, 30 + Math.random() * 196, 3 + Math.random() * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.34;
  ctx.strokeStyle = '#fff8e8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(24, 220);
  ctx.quadraticCurveTo(100, 160, 220, 60);
  ctx.stroke();
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeButterflyWing(side, upper, colors) {
  const s = new THREE.Shape();
  if (upper) {
    s.moveTo(0, 0);
    s.bezierCurveTo(0.35, 0.55, 0.86, 0.72, 1.02, 0.36);
    s.bezierCurveTo(1.13, 0.06, 0.72, -0.28, 0.3, -0.22);
    s.bezierCurveTo(0.14, -0.2, 0.03, -0.12, 0, 0);
  } else {
    s.moveTo(0, 0);
    s.bezierCurveTo(0.26, -0.2, 0.68, -0.35, 0.63, -0.7);
    s.bezierCurveTo(0.58, -1.02, 0.16, -0.95, 0.04, -0.58);
    s.bezierCurveTo(-0.01, -0.38, 0, -0.15, 0, 0);
  }
  const geo = new THREE.ShapeGeometry(s, 24);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
  }
  uv.needsUpdate = true;
  geo.scale(side, 1, 1);
  const tex = makeWingTexture(colors);
  const mat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, opacity: 0.93, side: THREE.DoubleSide,
    roughness: 0.55, metalness: 0.02, emissive: new THREE.Color(colors[1]).multiplyScalar(0.22),
    emissiveIntensity: 0.8, depthWrite: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function makeShellSpiral() {
  const pts = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    const theta = t * Math.PI * 3.6;
    const r = 0.38 * (1 - t * 0.82);
    pts.push(v3(Math.cos(theta) * r, Math.sin(theta) * r, 0));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 100, 0.04, 6, false);
}

function makeStrawHat(parent, y, colorA = '#f3d38a', colorB = '#d8a74e') {
  const group = new THREE.Group();
  group.position.y = y;
  group.rotation.z = -0.12;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.035, 24), standard(colorA));
  brim.castShadow = true;
  group.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.2, 20), standard(colorA));
  crown.position.y = 0.11;
  crown.castShadow = true;
  group.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.262, 0.05, 20, 1, true), standard(colorB, { side: THREE.DoubleSide }));
  band.position.y = 0.06;
  group.add(band);
  parent.add(group);
  return group;
}

function makeChefHat(parent, y) {
  const g = new THREE.Group();
  g.position.y = y;
  g.rotation.z = 0.12;
  const hatMat = standard('#fff7e8');
  const bandMat = standard('#ffb37b', { roughness: 0.6 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.2, 20), hatMat);
  base.castShadow = true;
  g.add(base);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.232, 0.06, 20), bandMat);
  band.position.y = -0.04;
  g.add(band);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), hatMat);
    puff.position.set(Math.cos(a) * 0.12, 0.18, Math.sin(a) * 0.12);
    puff.castShadow = true;
    g.add(puff);
  }
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), hatMat);
  top.position.y = 0.25;
  g.add(top);
  const berry = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), standard('#ff7f9e', { roughness: 0.4 }));
  berry.position.set(0.1, 0.19, 0.2);
  g.add(berry);
  parent.add(g);
  return g;
}

function makeBeret(parent, y, color = '#e87d8f') {
  const g = new THREE.Group();
  g.position.y = y;
  g.rotation.set(-0.18, 0, -0.24);
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), standard(color));
  base.scale.y = 0.5;
  base.castShadow = true;
  g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 6), standard(color));
  stem.position.y = 0.15;
  g.add(stem);
  parent.add(g);
  return g;
}

function buildLadybug() {
  const group = new THREE.Group();
  const visual = new THREE.Group();
  group.add(visual);
  const red = standard('#f2606d', { roughness: 0.55 });
  const deepRed = standard('#cf3f50', { roughness: 0.6 });
  const dark = standard('#3d2b33', { roughness: 0.5 });
  const black = standard('#33242c');
  const cream = standard('#fff7e8');

  const body = sphere(visual, red, [0, 0.62, -0.02], [0.56, 0.47, 0.64]);
  // shell split line
  const split = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.012, 6, 40, Math.PI * 0.92), dark);
  split.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  split.position.set(0, 0.64, 0);
  split.scale.z = 0.95;
  visual.add(split);

  const spots = [
    [0.27, 0.82, 0.23, 0.115], [-0.3, 0.78, 0.05, 0.13], [0.3, 0.67, -0.25, 0.11],
    [-0.18, 0.58, 0.35, 0.095], [0.02, 0.9, -0.32, 0.1], [-0.34, 0.6, -0.16, 0.085],
  ];
  for (const [x, y, z, s] of spots) {
    const spot = sphere(visual, black, [x, y, z], [s, s * 0.4, s]);
    spot.rotation.x = -0.4;
  }
  // head
  const head = sphere(visual, dark, [0, 0.97, 0.53], [0.29, 0.27, 0.26]);
  const face = new THREE.Group();
  face.position.set(0, 0.98, 0.75);
  visual.add(face);
  const eyes = makeEyes(face, { center: [0, 0.03, 0.02], spread: 0.135, eyeSize: 0.115, look: 1.0, pupilColor: '#2c1d25' });
  makeCheeks(face, { y: -0.08, z: 0.065, x: 0.19, size: 0.06, color: '#ff8e9b', opacity: 0.55 });
  const smile = makeSmile('#3d2028', 0.13);
  smile.position.set(0, -0.07, 0.075);
  face.add(smile);
  const happy = makeHappyMouth();
  happy.position.set(0, -0.07, 0.078);
  happy.visible = false;
  face.add(happy);

  // antennae
  const antL = makeAntenna(visual, { side: -1, base: [-0.12, 1.16, 0.5], len: 0.3, color: '#3d2b33', spread: 0.17, curve: 0.12 });
  const antR = makeAntenna(visual, { side: 1, base: [0.12, 1.16, 0.5], len: 0.3, color: '#3d2b33', spread: 0.17, curve: 0.12 });

  // sky scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.055, 8, 26, Math.PI * 1.4), standard('#77c9e8'));
  scarf.rotation.x = Math.PI / 2;
  scarf.rotation.z = 0.4;
  scarf.position.set(0, 0.82, 0.3);
  scarf.castShadow = true;
  visual.add(scarf);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.075, 5), standard('#ffd55c', { emissive: '#ffc02e', emissiveIntensity: 0.25 }));
  badge.position.set(0.2, 0.72, 0.59);
  badge.rotation.x = -0.2;
  visual.add(badge);

  // little arms and legs
  const armMat = dark;
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.46, 0.57, 0.28);
    pivot.rotation.z = side * 0.65;
    const a = capsule(pivot, armMat, [0, -0.11, 0], 0.028, 0.13);
    const hand = sphere(pivot, dark, [0, -0.23, 0], [0.05, 0.05, 0.05]);
    visual.add(pivot);
    arms.push({ pivot, baseZ: pivot.rotation.z, side });
  }
  const legs = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = 0.28 - i * 0.22;
      const leg = capsule(visual, dark, [side * 0.28, 0.2, z], 0.025, 0.15, [0, 0, side * 0.55]);
      legs.push(leg);
    }
  }
  // tiny leaf backpack
  const pack = new THREE.Mesh(leafGeometry(0.18, 0.3), standard('#77bb5c', { side: THREE.DoubleSide }));
  pack.position.set(-0.36, 0.78, -0.42);
  pack.rotation.set(0.3, -0.5, -0.5);
  pack.castShadow = true;
  visual.add(pack);

  return {
    group, visual, height: 1.35,
    parts: { eyes, smile, happy, antennae: [antL, antR], arms, wings: null, legs, body, head },
    baseY: 0, blinkSeed: 1.3,
  };
}

function buildBee() {
  const group = new THREE.Group();
  const visual = new THREE.Group();
  group.add(visual);
  const yellow = standard('#f6c73b', { roughness: 0.58 });
  const stripe = standard('#5a3a2b', { roughness: 0.6 });
  const dark = standard('#4e3428');
  const body = sphere(visual, yellow, [0, 0.66, -0.02], [0.39, 0.46, 0.53]);
  for (const [y, s] of [[0.45, 0.94], [0.66, 1], [0.86, 0.82]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39 * s, 0.065, 8, 26), stripe);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, y, -0.02);
    ring.scale.z = 1.18;
    ring.castShadow = true;
    visual.add(ring);
  }
  // head
  sphere(visual, yellow, [0, 1.07, 0.38], [0.31, 0.31, 0.29]);
  const face = new THREE.Group();
  face.position.set(0, 1.08, 0.62);
  visual.add(face);
  const eyes = makeEyes(face, { center: [0, 0.02, 0], spread: 0.14, eyeSize: 0.125, look: 1, pupilColor: '#31221f' });
  makeCheeks(face, { y: -0.1, z: 0.04, x: 0.21, size: 0.06, color: '#ff9a87', opacity: 0.55 });
  const smile = makeSmile('#44251d', 0.14);
  smile.position.set(0, -0.09, 0.06);
  face.add(smile);
  const happy = makeHappyMouth();
  happy.position.set(0, -0.09, 0.065);
  happy.visible = false;
  face.add(happy);
  // antennae
  const antL = makeAntenna(visual, { side: -1, base: [-0.12, 1.29, 0.35], len: 0.25, color: '#4e3428', spread: 0.14, curve: 0.08 });
  const antR = makeAntenna(visual, { side: 1, base: [0.12, 1.29, 0.35], len: 0.25, color: '#4e3428', spread: 0.14, curve: 0.08 });
  // chef hat
  makeChefHat(visual, 1.42);
  // wings
  const wings = [];
  for (const side of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(side * 0.22, 0.95, -0.2);
    const geo = new THREE.SphereGeometry(1, 20, 14);
    const mat = new THREE.MeshPhysicalMaterial({
      color: side > 0 ? '#e8fbff' : '#dff7ff', transparent: true, opacity: 0.42,
      roughness: 0.1, metalness: 0, transmission: 0, side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wing = new THREE.Mesh(geo, mat);
    wing.scale.set(0.32, 0.16, 0.055);
    wing.position.set(side * 0.22, 0.05, 0);
    wing.rotation.z = side * 0.25;
    w.add(wing);
    visual.add(w);
    wings.push({ pivot: w, baseY: w.rotation.y, side });
  }
  // stinger
  const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 10), standard('#4d3325'));
  stinger.rotation.x = Math.PI / 2;
  stinger.position.set(0, 0.43, -0.58);
  visual.add(stinger);
  // arms
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.36, 0.72, 0.3);
    pivot.rotation.z = side * 0.7;
    capsule(pivot, yellow, [0, -0.1, 0], 0.026, 0.12);
    sphere(pivot, dark, [0, -0.21, 0], [0.045, 0.045, 0.045]);
    visual.add(pivot);
    arms.push({ pivot, baseZ: pivot.rotation.z, side });
  }
  // honey pot necklace
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.75), standard('#e89a35'));
  pot.rotation.x = Math.PI;
  pot.position.set(0, 0.88, 0.46);
  visual.add(pot);

  return {
    group, visual, height: 1.6,
    parts: { eyes, smile, happy, antennae: [antL, antR], arms, wings, body },
    baseY: 0, blinkSeed: 2.1, wingSpeed: 34,
  };
}

function buildFirefly() {
  const group = new THREE.Group();
  const visual = new THREE.Group();
  group.add(visual);
  const indigo = standard('#5b4fa6', { roughness: 0.55 });
  const deep = standard('#433a80');
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#fff1a3', emissive: '#ffd94a', emissiveIntensity: 2.6, roughness: 0.4,
  });
  const body = sphere(visual, indigo, [0, 0.64, -0.02], [0.32, 0.39, 0.45]);
  // glowing abdomen
  const abdomen = sphere(visual, glowMat, [0, 0.48, -0.46], [0.23, 0.21, 0.23]);
  const glow = makeGlowSprite('#ffdf66', 1.5);
  glow.position.set(0, 0.48, -0.48);
  visual.add(glow);
  // head
  sphere(visual, indigo, [0, 1.0, 0.3], [0.28, 0.27, 0.26]);
  const face = new THREE.Group();
  face.position.set(0, 1.01, 0.54);
  visual.add(face);
  const eyes = makeEyes(face, { center: [0, 0.01, 0], spread: 0.13, eyeSize: 0.12, look: 1, pupilColor: '#2f2848', glasses: true, glassesColor: '#7a5e93' });
  makeCheeks(face, { y: -0.12, z: 0.035, x: 0.2, size: 0.055, color: '#ffb0ca', opacity: 0.5 });
  const smile = makeSmile('#3b2d4b', 0.13);
  smile.position.set(0, -0.09, 0.058);
  face.add(smile);
  const happy = makeHappyMouth();
  happy.position.set(0, -0.09, 0.06);
  happy.visible = false;
  face.add(happy);
  // ears/antennae with stars
  const antL = makeAntenna(visual, { side: -1, base: [-0.11, 1.24, 0.27], len: 0.26, color: '#433a80', spread: 0.15, curve: 0.06, tip: '#ffe273' });
  const antR = makeAntenna(visual, { side: 1, base: [0.11, 1.24, 0.27], len: 0.26, color: '#433a80', spread: 0.15, curve: 0.06, tip: '#ffe273' });
  // wings
  const wings = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.2, 0.9, -0.18);
    pivot.rotation.y = side * 0.55;
    const geo = new THREE.SphereGeometry(1, 18, 12);
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#b6d9ff', transparent: true, opacity: 0.38, roughness: 0.12,
      side: THREE.DoubleSide, depthWrite: false, emissive: '#7799ff', emissiveIntensity: 0.2,
    });
    const wing = new THREE.Mesh(geo, mat);
    wing.scale.set(0.3, 0.15, 0.05);
    wing.rotation.z = side * 0.35;
    pivot.add(wing);
    visual.add(pivot);
    wings.push({ pivot, baseY: pivot.rotation.y, side });
  }
  // little star wand
  const wandGroup = new THREE.Group();
  wandGroup.position.set(0.4, 0.62, 0.22);
  wandGroup.rotation.z = -0.25;
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 6), standard('#c9b98e'));
  stick.position.y = 0.2;
  wandGroup.add(stick);
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.1 : 0.045;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const starMesh = new THREE.Mesh(new THREE.ShapeGeometry(starShape), new THREE.MeshStandardMaterial({
    color: '#ffe27a', emissive: '#ffcf48', emissiveIntensity: 1.7, side: THREE.DoubleSide,
  }));
  starMesh.position.y = 0.45;
  wandGroup.add(starMesh);
  visual.add(wandGroup);
  // arms
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.3, 0.68, 0.25);
    pivot.rotation.z = side * 0.75;
    capsule(pivot, indigo, [0, -0.09, 0], 0.024, 0.1);
    sphere(pivot, deep, [0, -0.19, 0], [0.04, 0.04, 0.04]);
    visual.add(pivot);
    arms.push({ pivot, baseZ: pivot.rotation.z, side });
  }
  // point light for magic
  const light = new THREE.PointLight('#ffe173', 0.55, 4.2, 2);
  light.position.set(0, 0.5, -0.5);
  visual.add(light);

  return {
    group, visual, height: 1.45,
    parts: { eyes, smile, happy, antennae: [antL, antR], arms, wings, abdomen, glow, light },
    baseY: 0, blinkSeed: 3.4, wingSpeed: 26,
  };
}

function buildWorm() {
  const group = new THREE.Group();
  const visual = new THREE.Group();
  group.add(visual);
  const pink = standard('#f49aae');
  const pinkLight = standard('#ffb8c6');
  const deep = standard('#d87890');
  const segments = [];
  const positions = [[0, 0.18, -0.02, 0.25], [0.02, 0.34, 0.02, 0.255], [-0.02, 0.5, 0.04, 0.25], [0.02, 0.65, 0.06, 0.245]];
  for (const [x, y, z, r] of positions) {
    const seg = sphere(visual, pink, [x, y, z], [r, r * 0.9, r * 1.02]);
    segments.push(seg);
  }
  const head = sphere(visual, pinkLight, [0.01, 0.87, 0.09], [0.3, 0.31, 0.29]);
  // tail
  const tail = capsule(visual, pink, [0, 0.1, -0.32], 0.14, 0.16, [Math.PI / 2.4, 0, 0]);
  // face
  const face = new THREE.Group();
  face.position.set(0.01, 0.89, 0.33);
  visual.add(face);
  const eyes = makeEyes(face, { center: [0, 0.03, 0], spread: 0.135, eyeSize: 0.115, look: 1, pupilColor: '#4a2936' });
  makeCheeks(face, { y: -0.09, z: 0.035, x: 0.19, size: 0.065, color: '#e86282', opacity: 0.55 });
  const smile = makeSmile('#6b2f42', 0.14);
  smile.position.set(0, -0.09, 0.06);
  face.add(smile);
  const happy = makeHappyMouth();
  happy.position.set(0, -0.09, 0.062);
  happy.visible = false;
  face.add(happy);
  // straw hat
  makeStrawHat(visual, 1.14);
  // flower behind ear
  const flower = new THREE.Group();
  flower.position.set(0.27, 1.03, 0.02);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = sphere(flower, standard('#ffd1dd'), [Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0], [0.065, 0.045, 0.02]);
    petal.rotation.z = a;
  }
  sphere(flower, standard('#ffd15c'), [0, 0, 0.012], [0.04, 0.04, 0.02]);
  visual.add(flower);
  // tiny trowel
  const trowel = new THREE.Group();
  trowel.position.set(-0.32, 0.55, 0.2);
  trowel.rotation.z = 0.55;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6), standard('#a77b4e'));
  handle.position.y = 0.12;
  trowel.add(handle);
  const blade = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), standard('#9db4b0'));
  blade.scale.set(0.8, 1, 0.28);
  blade.position.y = -0.08;
  blade.rotation.x = Math.PI;
  trowel.add(blade);
  visual.add(trowel);
  // arms
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.24, 0.65, 0.2);
    pivot.rotation.z = side * 1.05;
    capsule(pivot, pink, [0, -0.08, 0], 0.024, 0.09);
    sphere(pivot, pinkLight, [0, -0.17, 0], [0.045, 0.045, 0.045]);
    visual.add(pivot);
    arms.push({ pivot, baseZ: pivot.rotation.z, side });
  }

  return {
    group, visual, height: 1.36,
    parts: { eyes, smile, happy, arms, segments, head, hat: true },
    baseY: 0, blinkSeed: 4.2,
  };
}

function buildSnail() {
  const group = new THREE.Group();
  const visual = new THREE.Group();
  group.add(visual);
  const bodyMat = standard('#fff1cf', { roughness: 0.7 });
  const bodyShade = standard('#f4dfb4');
  const mint = standard('#8fd4bf');
  const shellCream = standard('#d6f2e5');
  // foot
  const foot = sphere(visual, bodyMat, [0, 0.22, 0], [0.34, 0.18, 0.72]);
  // tail
  const tail = sphere(visual, bodyShade, [0, 0.16, -0.55], [0.22, 0.1, 0.28]);
  // neck/head
  const neck = sphere(visual, bodyMat, [0, 0.52, 0.36], [0.24, 0.38, 0.26]);
  const head = sphere(visual, bodyMat, [0, 0.82, 0.43], [0.28, 0.27, 0.26]);
  // face
  const face = new THREE.Group();
  face.position.set(0, 0.83, 0.66);
  visual.add(face);
  const eyes = makeEyes(face, { center: [0, 0.0, 0], spread: 0.115, eyeSize: 0.1, look: 1, pupilColor: '#4a4032' });
  makeCheeks(face, { y: -0.1, z: 0.03, x: 0.18, size: 0.06, color: '#ffab9b', opacity: 0.5 });
  const smile = makeSmile('#594334', 0.12);
  smile.position.set(0, -0.1, 0.055);
  face.add(smile);
  const happy = makeHappyMouth();
  happy.position.set(0, -0.1, 0.058);
  happy.visible = false;
  face.add(happy);
  // eye stalks
  for (const side of [-1, 1]) {
    const stalk = capsule(visual, bodyMat, [side * 0.15, 1.12, 0.37], 0.03, 0.18, [0.14, 0, side * 0.25]);
    const ball = sphere(visual, bodyMat, [side * 0.19, 1.26, 0.39], [0.07, 0.07, 0.07]);
    const pupil = sphere(visual, standard('#4a4032'), [side * 0.19, 1.27, 0.45], [0.03, 0.035, 0.02]);
    const shine = sphere(visual, new THREE.MeshBasicMaterial({ color: '#fff' }), [side * 0.18, 1.285, 0.465], [0.01, 0.01, 0.005]);
  }
  // shell
  const shellGroup = new THREE.Group();
  shellGroup.position.set(0, 0.72, -0.27);
  shellGroup.rotation.set(-0.12, 0, -0.08);
  const shellBase = sphere(shellGroup, shellCream, [0, 0, 0], [0.42, 0.48, 0.25]);
  const spiral = new THREE.Mesh(makeShellSpiral(), mint);
  spiral.position.z = 0.2;
  spiral.castShadow = true;
  shellGroup.add(spiral);
  const spiral2 = new THREE.Mesh(makeShellSpiral(), standard('#bfe7d8'));
  spiral2.scale.setScalar(0.62);
  spiral2.position.z = 0.23;
  shellGroup.add(spiral2);
  // shell rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.045, 8, 30), mint);
  rim.position.set(0, 0, 0.04);
  rim.scale.set(1, 1.12, 1);
  shellGroup.add(rim);
  visual.add(shellGroup);
  // beret
  makeBeret(visual, 1.02, '#e88498');
  // paintbrush
  const brush = new THREE.Group();
  brush.position.set(0.3, 0.52, 0.45);
  brush.rotation.z = -0.9;
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 6), standard('#c19a68'));
  stick.position.y = 0.16;
  brush.add(stick);
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.06, 8), standard('#d8c8a8'));
  ferrule.position.y = 0.37;
  brush.add(ferrule);
  const bristles = sphere(brush, standard('#ff94b1'), [0, 0.42, 0], [0.035, 0.07, 0.035]);
  visual.add(brush);
  // little arms
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.3, 0.55, 0.35);
    pivot.rotation.z = side * 1.2;
    capsule(pivot, bodyMat, [0, -0.07, 0], 0.022, 0.08);
    sphere(pivot, bodyMat, [0, -0.14, 0], [0.04, 0.04, 0.04]);
    visual.add(pivot);
    arms.push({ pivot, baseZ: pivot.rotation.z, side });
  }

  return {
    group, visual, height: 1.44,
    parts: { eyes, smile, happy, arms, shell: shellGroup, head },
    baseY: 0, blinkSeed: 5.1,
  };
}

function buildButterfly() {
  const group = new THREE.Group();
  const visual = new THREE.Group();
  group.add(visual);
  const bodyMat = standard('#6c579c', { roughness: 0.6 });
  const wingColors = ['#ffc9e2', '#d9b6ff', '#9fc9ff'];
  // body
  sphere(visual, bodyMat, [0, 0.62, 0], [0.12, 0.42, 0.13]);
  sphere(visual, bodyMat, [0, 0.34, 0], [0.1, 0.16, 0.11]);
  // head
  sphere(visual, standard('#7b63ad'), [0, 1.03, 0.02], [0.28, 0.28, 0.26]);
  const face = new THREE.Group();
  face.position.set(0, 1.03, 0.25);
  visual.add(face);
  const eyes = makeEyes(face, { center: [0, 0.01, 0], spread: 0.13, eyeSize: 0.115, look: 1, pupilColor: '#3f2c56' });
  makeCheeks(face, { y: -0.11, z: 0.03, x: 0.2, size: 0.06, color: '#ff9fca', opacity: 0.55 });
  const smile = makeSmile('#4a2d58', 0.13);
  smile.position.set(0, -0.09, 0.055);
  face.add(smile);
  const happy = makeHappyMouth();
  happy.position.set(0, -0.09, 0.058);
  happy.visible = false;
  face.add(happy);
  // antennae
  const antL = makeAntenna(visual, { side: -1, base: [-0.1, 1.27, 0], len: 0.3, color: '#6c579c', spread: 0.18, curve: 0.12, tip: '#ffc9dd' });
  const antR = makeAntenna(visual, { side: 1, base: [0.1, 1.27, 0], len: 0.3, color: '#6c579c', spread: 0.18, curve: 0.12, tip: '#ffc9dd' });
  // wings
  const wings = [];
  for (const side of [-1, 1]) {
    const upper = makeButterflyWing(side, true, wingColors);
    upper.position.set(side * 0.1, 1.02, -0.06);
    upper.rotation.y = side * 0.34;
    upper.rotation.z = side * 0.02;
    visual.add(upper);
    const lower = makeButterflyWing(side, false, ['#ffd4e8', '#b6d7ff', '#c7a5f2']);
    lower.position.set(side * 0.1, 0.62, -0.06);
    lower.rotation.y = side * 0.34;
    lower.rotation.z = side * -0.08;
    visual.add(lower);
    wings.push({ pivot: upper, lower, baseY: side * 0.34, side });
  }
  // flower crown
  const crown = new THREE.Group();
  crown.position.set(0, 1.25, 0.05);
  crown.rotation.z = -0.1;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * 0.85 + (i / 4) * Math.PI * 0.7;
    const x = Math.cos(a) * 0.24;
    const y = Math.sin(a) * 0.09 + 0.03;
    const petal = sphere(crown, standard(i % 2 ? '#ffd0e4' : '#fff0bb'), [x, y, 0], [0.075, 0.045, 0.03]);
    petal.rotation.z = a;
  }
  visual.add(crown);
  // arms
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.13, 0.75, 0.12);
    pivot.rotation.z = side * 1.05;
    capsule(pivot, bodyMat, [0, -0.08, 0], 0.02, 0.07);
    sphere(pivot, standard('#ffd4e0'), [0, -0.14, 0], [0.04, 0.04, 0.04]);
    visual.add(pivot);
    arms.push({ pivot, baseZ: pivot.rotation.z, side });
  }
  // little legs
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      capsule(visual, bodyMat, [side * 0.1, 0.35 - i * 0.12, 0.02], 0.015, 0.09, [0, 0, side * 0.6]);
    }
  }

  return {
    group, visual, height: 1.6,
    parts: { eyes, smile, happy, antennae: [antL, antR], arms, wings, body: visual },
    baseY: 0, blinkSeed: 2.8, wingSpeed: 10,
  };
}

const BUILDERS = {
  ladybug: buildLadybug,
  bee: buildBee,
  firefly: buildFirefly,
  worm: buildWorm,
  snail: buildSnail,
  butterfly: buildButterfly,
};

export function createCharacter(key, { scale = 1, girth = 1 } = {}) {
  const meta = CHARACTERS[key] || CHARACTERS.dian;
  const built = BUILDERS[meta.kind]();
  const { group, visual, parts, height } = built;
  built.group.userData.characterKey = key;

  const state = {
    t: 0.3 + Math.random() * 2,
    nextBlink: 1.2 + Math.random() * 3,
    blink: 0,
    walking: false,
    walkSpeed: 0,
    wave: 0,
    happy: 0,
    jump: 0,
    jumpVel: 0,
    baseScale: scale,
  };

  group.scale.setScalar(scale * girth);
  group.position.y = 0;

  function playEmote(name = 'happy') {
    if (name === 'wave') state.wave = 1.5;
    else if (name === 'jump') {
      state.jump = 0.001;
      state.jumpVel = 4.6;
    } else {
      state.happy = 1.2;
    }
  }

  function setWalking(walking, speed = 1) {
    state.walking = !!walking;
    state.walkSpeed = speed;
  }

  function update(dt, timeOverride = null) {
    state.t += dt;
    const t = timeOverride ?? state.t;
    const idle = Math.sin(t * 2.05);
    let bob = idle * 0.018;
    if (state.walking) {
      bob = Math.abs(Math.sin(t * 9.5 * state.walkSpeed)) * 0.055;
      visual.rotation.x = 0.05;
      visual.rotation.z = Math.sin(t * 9.5 * state.walkSpeed) * 0.035;
    } else {
      visual.rotation.x += (0 - visual.rotation.x) * Math.min(1, dt * 6);
      visual.rotation.z += (idle * 0.012 - visual.rotation.z) * Math.min(1, dt * 5);
    }
    // blink
    state.nextBlink -= dt;
    if (state.blink > 0) state.blink -= dt;
    else if (state.nextBlink <= 0) {
      state.blink = 0.12;
      state.nextBlink = 2.2 + Math.random() * 3.5;
    }
    if (parts.eyes) {
      const blinkScale = state.blink > 0 ? Math.max(0.08, 1 - Math.sin((state.blink / 0.12) * Math.PI) * 0.94) : 1;
      parts.eyes.scale.y = blinkScale;
    }
    // antennae sway
    if (parts.antennae) {
      for (let i = 0; i < parts.antennae.length; i++) {
        const a = parts.antennae[i];
        a.rotation.z = Math.sin(t * 2.7 + i * 1.3) * 0.08;
        a.rotation.x = Math.sin(t * 1.9 + i) * 0.05;
      }
    }
    // wings
    if (parts.wings) {
      const speed = built.wingSpeed || 16;
      const flap = Math.sin(t * speed) * 0.5;
      for (const w of parts.wings) {
        if (w.lower) {
          w.pivot.rotation.y = w.baseY + flap * 0.34;
          w.lower.rotation.y = w.baseY + flap * 0.3;
        } else {
          w.pivot.rotation.y = w.baseY + w.side * flap * 0.38;
        }
      }
    }
    // arms wave
    if (state.wave > 0) {
      state.wave -= dt;
      for (const arm of parts.arms || []) {
        const swing = Math.sin((1.5 - state.wave) * 16) * 0.45;
        arm.pivot.rotation.z = arm.baseZ + arm.side * (0.9 + swing);
      }
    } else {
      for (const arm of parts.arms || []) {
        arm.pivot.rotation.z += (arm.baseZ - arm.pivot.rotation.z) * Math.min(1, dt * 8);
      }
    }
    // happy
    if (state.happy > 0) {
      state.happy -= dt;
      bob += Math.abs(Math.sin(t * 12)) * 0.03;
      if (parts.happy) parts.happy.visible = true;
      if (parts.smile) parts.smile.visible = false;
      if (state.happy <= 0) {
        if (parts.happy) parts.happy.visible = false;
        if (parts.smile) parts.smile.visible = true;
      }
    }
    // jump
    if (state.jump > 0 || state.jumpVel !== 0) {
      state.jump += state.jumpVel * dt;
      state.jumpVel -= 13 * dt;
      if (state.jump <= 0) { state.jump = 0; state.jumpVel = 0; }
    }
    visual.position.y = bob + state.jump;
    if (state.walking && parts.legs) {
      for (let i = 0; i < parts.legs.length; i++) {
        parts.legs[i].rotation.x = Math.sin(t * 10 + i * 1.7) * 0.3;
      }
    }
    if (parts.light) {
      parts.light.intensity = 0.45 + Math.sin(t * 3.1) * 0.12;
    }
    if (parts.glow) {
      parts.glow.material.opacity = 0.55 + Math.sin(t * 2.7) * 0.13;
    }
  }

  function dispose() {
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.map) m.map.dispose();
          m.dispose();
        }
      }
    });
  }

  return {
    key, meta, group, visual, parts, height: height * scale * girth,
    update, playEmote, setWalking, dispose,
    get walking() { return state.walking; },
  };
}

/* A simplified butterfly used for the painting release. */
export function createPaintedButterfly(texture, { size = 1 } = {}) {
  const group = new THREE.Group();
  const visual = new THREE.Group();
  group.add(visual);
  const bodyMat = standard('#6c579c');
  const body = sphere(visual, bodyMat, [0, 0.7, 0], [0.13, 0.45, 0.14]);
  const head = sphere(visual, standard('#7b63ad'), [0, 1.12, 0.02], [0.24, 0.24, 0.23]);
  const eyeMatWhite = standard('#fffdf5', { roughness: 0.2 });
  const eyeMatDark = standard('#3f2c56');
  for (const side of [-1, 1]) {
    const white = sphere(visual, eyeMatWhite, [side * 0.11, 1.16, 0.2], [0.085, 0.09, 0.05]);
    const pupil = sphere(visual, eyeMatDark, [side * 0.115, 1.15, 0.235], [0.04, 0.05, 0.025]);
  }
  const wingMat = new THREE.MeshBasicMaterial({
    map: texture, side: THREE.DoubleSide, transparent: true, toneMapped: false,
  });
  const wings = [];
  for (const side of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.9, 1.1, 2.2, 1.15, 2.4, 0.3);
    shape.bezierCurveTo(2.55, -0.25, 1.6, -0.75, 0.8, -0.5);
    shape.bezierCurveTo(0.5, -0.42, 0.2, -0.25, 0, 0);
    const geo = new THREE.ShapeGeometry(shape, 28);
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x);
      const v = (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y);
      uv.setXY(i, side > 0 ? 0.5 + u * 0.5 : 0.5 - u * 0.5, v);
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, wingMat);
    mesh.scale.set(side * 0.7, 0.7, 0.7);
    mesh.position.set(side * 0.12, 0.85, 0);
    mesh.rotation.y = side * 0.18;
    visual.add(mesh);
    wings.push({ mesh, side, baseY: side * 0.18 });
  }
  // antennae
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.1, 1.32, 0);
    tube(pivot, [v3(0, 0, 0), v3(side * 0.15, 0.2, 0), v3(side * 0.26, 0.35, 0)], 0.015, bodyMat);
    sphere(pivot, standard('#ffc9dd'), [side * 0.26, 0.35, 0], [0.04, 0.04, 0.04]);
    visual.add(pivot);
  }
  visual.scale.setScalar(size);
  let t = 0;
  function update(dt, speed = 1) {
    t += dt * speed;
    const flap = Math.sin(t * 13);
    for (const w of wings) {
      w.mesh.rotation.y = w.baseY + w.side * flap * 0.85;
    }
    visual.position.y = Math.sin(t * 2.2) * 0.06;
    visual.rotation.z = Math.sin(t * 1.3) * 0.05;
  }
  return { group, visual, update };
}

export function disposeObject(root) {
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();
  root.traverse((obj) => {
    if (obj.geometry) geos.add(obj.geometry);
    if (obj.material) {
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      list.forEach(m => { mats.add(m); if (m.map) texs.add(m.map); });
    }
  });
  texs.forEach(t => { try { t.dispose(); } catch (e) { /* ignore */ } });
  mats.forEach(m => { try { m.dispose(); } catch (e) { /* ignore */ } });
  geos.forEach(g => { try { g.dispose(); } catch (e) { /* ignore */ } });
}
