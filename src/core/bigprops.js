import * as THREE from 'three';
import { createLantern, createFireflies, makeMushroom, makeRock, makeHeroFlower, makeMergedFlower, makeCanvas, canvasTexture, mulberry32 } from './scenery.js';

const Y_UP = new THREE.Vector3(0, 1, 0);

function branch(parent, start, end, r0, r1, material, { cap = true, segments = 7 } = {}) {
  const dir = end.clone().sub(start);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(r1, r0, len, segments);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(start).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(Y_UP, dir.clone().normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (cap) {
    const joint = new THREE.Mesh(new THREE.SphereGeometry(r1, 10, 8), material);
    joint.position.copy(end);
    joint.castShadow = true;
    parent.add(joint);
  }
  return mesh;
}

export function createGreatTree({ seed = 8 } = {}) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: '#a87650', roughness: 0.95 });
  const barkLight = new THREE.MeshStandardMaterial({ color: '#c08e61', roughness: 0.95 });
  const barkDark = new THREE.MeshStandardMaterial({ color: '#79543a', roughness: 0.98 });
  const canopy = new THREE.Group();
  group.add(canopy);

  // roots
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    const start = new THREE.Vector3(Math.cos(a) * 0.35, 0.5, Math.sin(a) * 0.35);
    const mid = new THREE.Vector3(Math.cos(a) * 1.6, 0.15, Math.sin(a) * 1.6);
    const end = new THREE.Vector3(Math.cos(a) * (2.3 + rng() * 0.8), -0.02, Math.sin(a) * (2.3 + rng() * 0.8));
    branch(group, start, mid, 0.45 - i * 0.01, 0.28, barkDark);
    branch(group, mid, end, 0.28, 0.07, barkDark, { cap: false });
  }

  // trunk pieces
  branch(group, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.16, 2.8, 0.02), 1.12, 0.91, bark);
  branch(group, new THREE.Vector3(0.16, 2.8, 0.02), new THREE.Vector3(-0.18, 5.4, 0.13), 0.91, 0.64, barkLight);
  branch(group, new THREE.Vector3(-0.18, 5.4, 0.13), new THREE.Vector3(0.22, 7.2, -0.08), 0.64, 0.34, bark);

  // bark ridges
  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2;
    const y = 0.5 + rng() * 5.8;
    const r = 0.95 - y * 0.09;
    const ridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.05, 1.2 + rng() * 1.8, 4),
      barkDark
    );
    ridge.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    ridge.rotation.z = (rng() - 0.5) * 0.14;
    group.add(ridge);
  }

  const branchEnds = [
    [new THREE.Vector3(0.16, 4.7, 0.1), new THREE.Vector3(3.7, 7.2, 1.4), 0.42, 0.13],
    [new THREE.Vector3(-0.1, 5.0, 0.08), new THREE.Vector3(-3.8, 7.7, 0.9), 0.4, 0.12],
    [new THREE.Vector3(0.0, 6.0, 0.0), new THREE.Vector3(2.6, 9.3, -1.9), 0.3, 0.09],
    [new THREE.Vector3(-0.12, 6.4, 0.0), new THREE.Vector3(-2.9, 9.1, -1.4), 0.3, 0.09],
    [new THREE.Vector3(0.18, 6.9, -0.02), new THREE.Vector3(0.6, 10.2, -0.4), 0.24, 0.08],
    [new THREE.Vector3(3.5, 7.0, 1.3), new THREE.Vector3(5.8, 8.5, 1.9), 0.12, 0.05],
    [new THREE.Vector3(-3.6, 7.5, 0.8), new THREE.Vector3(-5.4, 8.6, 0.2), 0.12, 0.05],
  ];
  for (const [a, b, r0, r1] of branchEnds) {
    branch(group, a, b, r0, r1, bark);
  }

  // canopy blobs
  const greens = ['#7ebd5c', '#94cd70', '#68a84e', '#a8d77c'];
  const pinks = ['#ffc1d8', '#ffd7e5', '#ffaecb'];
  const canopyPoints = [
    [0, 8.4, 0, 3.2], [2.6, 8.0, 0.8, 2.4], [-2.8, 8.0, 0.4, 2.3],
    [1.8, 9.7, -1.0, 2.2], [-1.8, 9.8, -0.6, 2.0], [0.4, 10.5, 0.4, 1.9],
    [4.2, 7.7, 1.2, 1.7], [-4.2, 7.9, 0.4, 1.6], [3.2, 8.8, -0.8, 1.8],
    [-3.3, 9.0, -0.9, 1.8], [0.6, 7.7, 2.3, 1.7], [-0.4, 7.8, -2.3, 1.7],
    [2.0, 6.9, 2.2, 1.4], [-2.1, 7.0, 2.0, 1.3],
  ];
  canopyPoints.forEach(([x, y, z, r], i) => {
    const isPink = i % 4 === 3 || i % 7 === 2;
    const mats = isPink ? pinks : greens;
    const mat = new THREE.MeshStandardMaterial({ color: mats[i % mats.length], roughness: 0.92 });
    const blob = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), mat);
    blob.position.set(x, y, z);
    blob.scale.set(r, r * (0.7 + rng() * 0.2), r * (0.8 + rng() * 0.2));
    blob.castShadow = i % 2 === 0;
    blob.receiveShadow = true;
    canopy.add(blob);
  });
  // blossom clusters
  for (let i = 0; i < 22; i++) {
    const a = rng() * Math.PI * 2;
    const r = 1.4 + rng() * 3.6;
    const p = new THREE.Vector3(Math.cos(a) * r, 7.9 + rng() * 2.5, Math.sin(a) * r * 0.85);
    const mat = new THREE.MeshStandardMaterial({ color: ['#ffe1ec', '#ffcfdf', '#fff3d8'][i % 3], roughness: 0.8 });
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.22 + rng() * 0.25, 10, 8), mat);
    bloom.position.copy(p);
    bloom.scale.y = 0.6;
    bloom.castShadow = false;
    canopy.add(bloom);
  }

  // hanging vines
  for (let i = 0; i < 5; i++) {
    const a = -0.8 + i * 0.5;
    const r = 2.8 + rng() * 2.4;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const top = new THREE.Vector3(x, 7.3 + rng() * 1.2, z);
    const points = [];
    const length = 1.6 + rng() * 2.4;
    for (let k = 0; k <= 4; k++) {
      points.push(new THREE.Vector3(top.x + Math.sin(k * 1.2 + i) * 0.2, top.y - (k / 4) * length, top.z + Math.cos(k * 0.9) * 0.1));
    }
    const vine = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 12, 0.035, 4, false),
      new THREE.MeshStandardMaterial({ color: '#5f9d4e', roughness: 0.9 })
    );
    group.add(vine);
    for (let k = 1; k < 4; k++) {
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(1, 6, 5),
        new THREE.MeshStandardMaterial({ color: '#7dbd5f', roughness: 0.9 })
      );
      leaf.scale.set(0.14, 0.025, 0.07);
      leaf.position.copy(points[k]);
      leaf.rotation.z = 0.4 * (k % 2 ? 1 : -1);
      group.add(leaf);
    }
  }

  // carved heart on the trunk
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.18);
  heartShape.bezierCurveTo(-0.3, -0.1, -0.18, -0.38, 0, -0.22);
  heartShape.bezierCurveTo(0.18, -0.38, 0.3, -0.1, 0, 0.18);
  const heart = new THREE.Mesh(
    new THREE.ShapeGeometry(heartShape),
    new THREE.MeshStandardMaterial({ color: '#f5cba8', roughness: 0.9 })
  );
  heart.position.set(0, 1.25, 0.92);
  heart.scale.setScalar(0.8);
  group.add(heart);

  // cozy treehouse door + window
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 1.35, 0.15),
    new THREE.MeshStandardMaterial({ color: '#6f4a31', roughness: 0.9 })
  );
  doorFrame.position.set(0.05, 1.0, 0.98);
  group.add(doorFrame);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 1.12, 0.06),
    new THREE.MeshStandardMaterial({ color: '#b07a48', roughness: 0.85 })
  );
  door.position.set(0.05, 1.0, 1.07);
  group.add(door);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 6),
    new THREE.MeshStandardMaterial({ color: '#ffd97a', roughness: 0.4, metalness: 0.3 })
  );
  knob.position.set(0.29, 0.96, 1.12);
  group.add(knob);
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.06, 8, 24, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#8e633f', roughness: 0.9 })
  );
  arch.position.set(0.05, 1.68, 1.03);
  group.add(arch);
  const windowFrame = new THREE.Mesh(
    new THREE.TorusGeometry(0.33, 0.07, 8, 24),
    new THREE.MeshStandardMaterial({ color: '#7f5939', roughness: 0.9 })
  );
  windowFrame.position.set(-1.65, 2.35, 0.82);
  windowFrame.rotation.y = 0.4;
  group.add(windowFrame);
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: '#ffe7a3', emissive: '#ffcf5e', emissiveIntensity: 0.4, roughness: 0.5,
  });
  const windowGlass = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), windowGlowMat);
  windowGlass.position.set(-1.62, 2.35, 0.84);
  windowGlass.rotation.y = 0.4;
  group.add(windowGlass);
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.035, 0.03), new THREE.MeshStandardMaterial({ color: '#8c613e' }));
  cross1.position.set(-1.62, 2.35, 0.87);
  cross1.rotation.y = 0.4;
  group.add(cross1);
  const cross2 = cross1.clone();
  cross2.rotation.z = Math.PI / 2;
  cross2.position.y += 0.02;
  group.add(cross2);
  const windowLight = new THREE.PointLight('#ffd77a', 0, 5, 2);
  windowLight.position.set(-1.5, 2.3, 1.2);
  group.add(windowLight);

  // swing
  const swing = new THREE.Group();
  swing.position.set(2.8, 5.2, 1.55);
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#e5d3ae', roughness: 0.9 });
  for (const x of [-0.42, 0.42]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.1, 5), ropeMat);
    rope.position.set(x, -1.55, 0);
    swing.add(rope);
  }
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.1, 0.45),
    new THREE.MeshStandardMaterial({ color: '#c08c55', roughness: 0.85 })
  );
  seat.position.y = -3.15;
  seat.castShadow = true;
  swing.add(seat);
  const seatHeart = new THREE.Mesh(
    new THREE.ShapeGeometry(heartShape),
    new THREE.MeshStandardMaterial({ color: '#ffd7d7', roughness: 0.8, side: THREE.DoubleSide })
  );
  seatHeart.position.set(0, -3.1, 0.24);
  seatHeart.scale.setScalar(0.38);
  swing.add(seatHeart);
  group.add(swing);

  // hanging lanterns
  const lanterns = [];
  const lanternSpots = [
    [3.4, 6.6, 1.2, '#ffd278'], [-3.3, 6.9, 0.7, '#ffc4a2'], [1.9, 7.9, -0.8, '#ffe29a'],
    [-2.2, 8.2, -0.4, '#ffb9cd'], [0.2, 8.6, 1.8, '#ffda8c'], [4.0, 6.0, 0.1, '#ffcf9c'],
  ];
  for (let i = 0; i < lanternSpots.length; i++) {
    const [x, y, z, color] = lanternSpots[i];
    const lantern = createLantern({ color, scale: 0.9 + (i % 2) * 0.18, cord: 0.55 + (i % 3) * 0.2, glow: i < 3 });
    lantern.position.set(x, y, z);
    group.add(lantern);
    lanterns.push(lantern);
  }

  const fairy = createFireflies({
    count: 46, bounds: { x: 5, y: 3, z: 4 }, center: [0, 7, 0], seed: 12, color: '#ffe7a0', size: 0.6, intensity: 0.85,
  });
  group.add(fairy.points);

  // flowers and mushrooms at the roots
  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2;
    const r = 2.0 + rng() * 2.4;
    const flower = makeMergedFlower({
      color: ['#ff9dbb', '#ffd66b', '#bca7ef', '#9edbdf'][i % 4],
      center: '#ffe27a', height: 0.45 + rng() * 0.35, petals: 6, scale: 0.75, seed: i + 4,
    });
    flower.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    group.add(flower);
  }
  for (let i = 0; i < 4; i++) {
    const a = 0.4 + i * 1.6;
    const mush = makeMushroom({
      cap: ['#f27988', '#ffd278', '#b7a3eb', '#f3a467'][i % 4],
      scale: 0.5 + rng() * 0.35, seed: i + 2,
    });
    mush.position.set(Math.cos(a) * (2.7 + rng()), 0, Math.sin(a) * (2.4 + rng()));
    group.add(mush);
  }
  for (let i = 0; i < 5; i++) {
    const a = rng() * 6.28;
    const r = 2.6 + rng() * 1.6;
    const rock = makeRock({ color: '#a89b8a', scale: 0.28 + rng() * 0.3, seed: i + 30 });
    rock.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    group.add(rock);
  }

  // little warm light under the tree for evening
  const underLight = new THREE.PointLight('#ffd98c', 0, 10, 2);
  underLight.position.set(0, 2.2, 2.2);
  group.add(underLight);

  let nightLevel = 0;
  function setNight(level) {
    nightLevel = level;
    for (const lantern of lanterns) {
      const mat = lantern.userData.bodyMat;
      if (mat) mat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 1.7, level);
      if (lantern.userData.light) lantern.userData.light.intensity = THREE.MathUtils.lerp(0, 0.55, level);
    }
    windowGlowMat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 1.1, level);
    windowLight.intensity = THREE.MathUtils.lerp(0, 0.8, level);
    underLight.intensity = THREE.MathUtils.lerp(0, 0.7, level);
    fairy.setIntensity(0.25 + level * 0.75);
  }

  let t = 0;
  function update(dt) {
    t += dt;
    canopy.rotation.z = Math.sin(t * 0.23) * 0.008;
    canopy.rotation.x = Math.cos(t * 0.18) * 0.005;
    swing.rotation.x = Math.sin(t * 0.7) * 0.055;
    swing.rotation.z = Math.cos(t * 0.35) * 0.02;
    for (let i = 0; i < lanterns.length; i++) {
      lanterns[i].rotation.z = Math.sin(t * 0.8 + i * 1.7) * 0.05;
      lanterns[i].rotation.x = Math.cos(t * 0.55 + i) * 0.035;
    }
    fairy.update(t);
  }

  return { group, lanterns, swing, setNight, update, get night() { return nightLevel; } };
}

export function createFestivalArch({ width = 5, colors = ['#ffb4c6', '#ffd76a', '#a9dcf3', '#b9e18e'] } = {}) {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#b07a48', roughness: 0.9 });
  for (const x of [-width / 2, width / 2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.2, 8), wood);
    post.position.set(x, 2.1, 0);
    post.castShadow = true;
    group.add(post);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), wood);
    top.position.set(x, 4.3, 0);
    group.add(top);
  }
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-width / 2, 4.0, 0),
    new THREE.Vector3(0, 5.0, 0),
    new THREE.Vector3(width / 2, 4.0, 0)
  );
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.1, 6, false), wood);
  group.add(tube);
  const flags = [];
  const cols = 13;
  for (let i = 0; i < cols; i++) {
    const t = i / (cols - 1);
    const p = curve.getPoint(t);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.6),
      new THREE.MeshStandardMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide, roughness: 0.8 })
    );
    flag.position.copy(p);
    flag.position.y -= 0.35;
    flag.rotation.z = (i % 2 ? 1 : -1) * 0.06;
    group.add(flag);
    flags.push(flag);
  }
  // flowers at the base
  for (let i = 0; i < 8; i++) {
    const x = -width / 2 + 0.5 + (i / 7) * (width - 1);
    const flower = makeMergedFlower({ color: colors[i % colors.length], height: 0.45, petals: 6, scale: 0.7, seed: i + 9 });
    flower.position.set(x, 0, 0.3 + (i % 2) * 0.2);
    group.add(flower);
  }
  return { group, flags, update(t) { flags.forEach((f, i) => { f.rotation.z = (i % 2 ? 1 : -1) * 0.06 + Math.sin(t * 2 + i) * 0.05; }); } };
}

export function createMiniGarden({ items = [], scale = 0.5 } = {}) {
  const group = new THREE.Group();
  // The actual item meshes are supplied by the builder helper so this stays model-agnostic.
  return { group };
}
