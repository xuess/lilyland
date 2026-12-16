import * as THREE from 'three';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { icon, LEAFMARK, starSvg } from '../core/icons.js';
import { narrationTextsFor } from '../core/narration.js';
import { CHARACTERS, createCharacter } from '../core/characters.js';
import {
  createSky, createLights, createIsland, createGrassField, createFlowerField,
  createPond, createButterflies, createFireflies, createPollen, createFallingPetals,
  createSign, createAreaRing, makeHeroFlower, makeMergedFlower, makeMushroom, makeRock, makeBalloon,
  makeBunting, createLantern, makeCanvas, canvasTexture, roundRect, drawStar, mulberry32, createClouds,
} from '../core/scenery.js';
import { createGreatTree } from '../core/bigprops.js';
import { getPortraitCanvas } from '../core/portraits.js';
import { Sparkles, FloatingHearts } from '../core/particles.js';
import { GAMES, GAME_ORDER } from '../games/meta.js';
import { createGardenItem as createPlantItem, updateGardenItem as updatePlantItem } from '../games/items.js';
import { openMap, openCollection, openSettings } from './overlays.js';
import { persistSave } from '../core/save.js';

const ZONE_ANGLES = {
  rhythm: 120,
  build: 60,
  race: 0,
  paint: -60,
  treasure: -120,
  puzzle: 180,
};

const PHASES = ['day', 'day', 'golden', 'golden', 'sunset', 'sunset', 'night'];

function phaseForStars(n) {
  return PHASES[Math.max(0, Math.min(6, n))] || 'day';
}

function angleToVec(deg, radius) {
  const a = (deg / 180) * Math.PI;
  return new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius);
}

function makeBadgeTexture(done = false, portrait = null, color = '#ffd15c') {
  return canvasTexture(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256);
    // medallion
    ctx.save();
    ctx.shadowColor = 'rgba(80,48,20,.28)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 7;
    ctx.beginPath();
    ctx.arc(128, 116, 64, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf4';
    ctx.fill();
    ctx.restore();
    // soft tint ring
    ctx.beginPath();
    ctx.arc(128, 116, 64, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.42;
    ctx.fill();
    ctx.globalAlpha = 1;
    // portrait
    if (portrait) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(128, 116, 57, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(portrait, 34, 18, 316, 316, 64, 52, 128, 128);
      ctx.restore();
    } else {
      ctx.fillStyle = color;
      drawStar(ctx, 128, 116, 32, 5);
    }
    // rings
    ctx.beginPath();
    ctx.arc(128, 116, 57, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 116, 65, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();
    // little state bubble
    ctx.beginPath();
    ctx.arc(191, 175, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf4';
    ctx.fill();
    ctx.strokeStyle = done ? '#7fc063' : '#ffd15c';
    ctx.lineWidth = 4;
    ctx.stroke();
    if (done) {
      ctx.strokeStyle = '#5aa25a';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(177, 175);
      ctx.lineTo(187, 185);
      ctx.lineTo(206, 163);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffc53d';
      drawStar(ctx, 191, 173, 16, 5);
      ctx.fillStyle = '#fff3bb';
      drawStar(ctx, 191, 173, 7, 5);
    }
    // pointer
    ctx.fillStyle = '#fffdf4';
    ctx.beginPath();
    ctx.moveTo(110, 176);
    ctx.lineTo(146, 176);
    ctx.lineTo(128, 200);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
  });
}

function makeGlowTex() {
  return canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,241,174,.8)');
    g.addColorStop(0.45, 'rgba(255,214,100,.28)');
    g.addColorStop(1, 'rgba(255,214,100,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

let GLOW_TEX = null;


function makeStarShape(outer = 1, inner = 0.44, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i / (points * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? outer : inner;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}

function makeTerracePath(scene) {
  const rng = mulberry32(44);
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#ddd0b0', roughness: 0.95 });
  const geo = new THREE.CylinderGeometry(1, 1, 0.07, 9);
  const inst = new THREE.InstancedMesh(geo, stoneMat, 150);
  inst.receiveShadow = true;
  inst.castShadow = false;
  const dummy = new THREE.Object3D();
  let n = 0;
  const pondCenter = new THREE.Vector2(0, 8.2);
  const skip = (x, z, pad = 0) => {
    if (Math.hypot(x, z) > 23.5) return true;
    if (Math.hypot(x - pondCenter.x, z - pondCenter.y) < 3.8 + pad) return true;
    if (Math.hypot(x, z + 3) < 4.2 + pad) return true;
    return false;
  };
  const add = (x, z, s = 1) => {
    if (n >= inst.count) return;
    if (skip(x, z)) return;
    dummy.position.set(x, 0.02 + rng() * 0.008, z);
    dummy.rotation.y = rng() * Math.PI;
    dummy.scale.set(0.35 + rng() * 0.28, 1, (0.35 + rng() * 0.26) * 0.8);
    dummy.updateMatrix();
    inst.setMatrixAt(n++, dummy.matrix);
  };
  // ring path
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    add(Math.cos(a) * 11.2 + (rng() - 0.5) * 0.5, Math.sin(a) * 11.2 + (rng() - 0.5) * 0.5, 1);
  }
  // spokes to each zone
  for (const [id, deg] of Object.entries(ZONE_ANGLES)) {
    const end = angleToVec(deg, 13.4);
    const start = angleToVec(deg, 4.0);
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const x = THREE.MathUtils.lerp(start.x, end.x, t) + (rng() - 0.5) * 0.7;
      const z = THREE.MathUtils.lerp(start.z, end.z, t) + (rng() - 0.5) * 0.7;
      add(x, z);
    }
  }
  // entrance path
  for (let i = 0; i < 6; i++) add((rng() - 0.5) * 1.4, 20.8 - i * 0.8);
  inst.count = n;
  inst.instanceMatrix.needsUpdate = true;
  scene.add(inst);
  return inst;
}

function makePlaza(scene) {
  const tex = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.5);
    g.addColorStop(0, '#f3e7c6');
    g.addColorStop(0.75, '#ded0ae');
    g.addColorStop(1, 'rgba(205,184,143,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.49, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,250,228,.45)';
    ctx.lineWidth = 5;
    for (let r = 0.15; r < 0.48; r += 0.08) {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w * r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(190,165,116,.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * w * 0.12, h / 2 + Math.sin(a) * w * 0.12);
      ctx.lineTo(w / 2 + Math.cos(a) * w * 0.48, h / 2 + Math.sin(a) * w * 0.48);
      ctx.stroke();
    }
  });
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(5.6, 64),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, depthWrite: false })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.025, -3);
  plaza.receiveShadow = true;
  scene.add(plaza);
  return plaza;
}

/* ---------- zone set pieces ---------- */

function buildHoneyStage(ctx) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#b98253', roughness: 0.88 });
  const woodDark = new THREE.MeshStandardMaterial({ color: '#8d613e', roughness: 0.92 });
  const gold = new THREE.MeshStandardMaterial({ color: '#f0b53e', roughness: 0.6, emissive: '#ffb83d', emissiveIntensity: 0.13 });
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.5, 0.28, 32), wood);
  stage.position.y = 0.14;
  stage.castShadow = true;
  stage.receiveShadow = true;
  g.add(stage);
  const topTex = canvasTexture(512, 512, (p, w, h) => {
    p.fillStyle = '#f5cd73';
    p.fillRect(0, 0, w, h);
    p.strokeStyle = 'rgba(194,126,40,.36)';
    p.lineWidth = 5;
    const r = 42;
    for (let row = -2; row < 10; row++) {
      for (let col = -2; col < 11; col++) {
        const x = col * r * 1.5 + (row % 2 ? r * 0.75 : 0);
        const y = row * r * 0.87;
        p.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = Math.PI / 6 + (i / 6) * Math.PI * 2;
          const px = x + Math.cos(a) * r * 0.9;
          const py = y + Math.sin(a) * r * 0.9;
          if (i === 0) p.moveTo(px, py); else p.lineTo(px, py);
        }
        p.closePath();
        p.stroke();
      }
    }
  });
  const top = new THREE.Mesh(
    new THREE.CircleGeometry(2.35, 32),
    new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.7 })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.285;
  g.add(top);
  // posts + bunting
  for (const x of [-2.1, 2.1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.4, 6), woodDark);
    post.position.set(x, 1.7, -1.45);
    post.castShadow = true;
    g.add(post);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), gold);
    knob.position.set(x, 3.42, -1.45);
    g.add(knob);
  }
  const bunting = makeBunting({ length: 4.2, colors: ['#ffd15c', '#ff9eb2', '#c4a4f0', '#a5d9ea'], seed: 4 });
  bunting.position.set(0, 3.3, -1.4);
  g.add(bunting);
  // honeycomb backdrop
  const backdropTex = canvasTexture(512, 300, (p, w, h) => {
    p.clearRect(0, 0, w, h);
    p.fillStyle = 'rgba(255,240,192,.68)';
    p.beginPath();
    roundRect(p, 16, 14, w - 32, h - 30, 40);
    p.fill();
    p.strokeStyle = 'rgba(219,158,54,.48)';
    p.lineWidth = 4;
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 10; col++) {
        const x = 46 + col * 47 + (row % 2 ? 23 : 0);
        const y = 44 + row * 41;
        p.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = Math.PI / 6 + (i / 6) * Math.PI * 2;
          if (i === 0) p.moveTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22);
          else p.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22);
        }
        p.closePath();
        p.stroke();
      }
    }
    p.fillStyle = 'rgba(255,255,255,.4)';
    for (let i = 0; i < 16; i++) {
      p.beginPath();
      p.arc(40 + Math.random() * (w - 80), 30 + Math.random() * (h - 60), 2 + Math.random() * 3, 0, Math.PI * 2);
      p.fill();
    }
  });
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(4.3, 2.55),
    new THREE.MeshStandardMaterial({ map: backdropTex, transparent: true, roughness: 0.9, side: THREE.DoubleSide })
  );
  backdrop.position.set(0, 1.95, -1.72);
  g.add(backdrop);
  // sunflowers
  for (const x of [-2.9, 2.85]) {
    const flower = makeHeroFlower({ color: '#ffd057', center: '#8c5b32', height: 2.1, petals: 11, stem: '#6ca552', scale: 0.92 });
    flower.position.set(x, 0, -0.4 + (x > 0 ? 0.2 : 0));
    flower.rotation.z = x > 0 ? -0.08 : 0.08;
    g.add(flower);
  }
  // beehive
  const hive = new THREE.Group();
  hive.position.set(2.2, 1.9, -0.7);
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33 + i * 0.04, 0.13, 8, 20), gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = i * 0.18;
    hive.add(ring);
  }
  const hiveTop = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), gold);
  hiveTop.position.y = 0.75;
  hive.add(hiveTop);
  g.add(hive);
  // honey jars
  for (let i = 0; i < 3; i++) {
    const jar = new THREE.Group();
    jar.position.set(-1.5 + i * 0.46, 0.3, 0.3);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.3, 10), new THREE.MeshStandardMaterial({ color: '#ffc34e', roughness: 0.35, emissive: '#ffb53d', emissiveIntensity: 0.25 }));
    body.position.y = 0.15;
    jar.add(body);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10), woodDark);
    lid.position.y = 0.32;
    jar.add(lid);
    g.add(jar);
  }
  // little flower stools
  for (const x of [-0.85, 0.8]) {
    const stool = makeMushroom({ cap: x > 0 ? '#ffd15c' : '#ff9eb3', scale: 0.45, seed: x > 0 ? 5 : 2 });
    stool.position.set(x, 0.2, 1.0);
    g.add(stool);
  }
  return { group: g };
}

function buildFireflyGrove(ctx) {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: '#806a5e', roughness: 0.95 });
  const darkLeaf = new THREE.MeshStandardMaterial({ color: '#68649f', roughness: 0.9 });
  const darkLeaf2 = new THREE.MeshStandardMaterial({ color: '#4e537f', roughness: 0.9 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 4.2, 8), bark);
  trunk.position.set(-1.8, 2.1, -1.3);
  trunk.rotation.z = 0.18;
  trunk.castShadow = true;
  g.add(trunk);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const blob = new THREE.Mesh(new THREE.SphereGeometry(1.2 + (i % 2) * 0.4, 16, 12), i % 2 ? darkLeaf : darkLeaf2);
    blob.position.set(-1.8 + Math.cos(a) * 1.5, 4.2 + Math.sin(a) * 0.5, -1.3 + Math.sin(a) * 1.3);
    blob.scale.y = 0.7;
    blob.castShadow = true;
    g.add(blob);
  }
  // hanging twinkle lights
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff1ae', emissive: '#ffdf6f', emissiveIntensity: 2 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), bulbMat);
    bulb.position.set(Math.cos(a) * 2.0, 3.5 + Math.sin(a * 3) * 0.25, -1.2 + Math.sin(a) * 1.5);
    g.add(bulb);
  }
  // glowing mushrooms
  const mushroomSpots = [[-0.2, 0.4, '#9bd6ef'], [-1.1, 1.1, '#c1a6f0'], [1.7, 0.2, '#ffd278'], [2.4, -0.6, '#a9e0cd']];
  for (let i = 0; i < mushroomSpots.length; i++) {
    const [x, z, cap] = mushroomSpots[i];
    const m = makeMushroom({ cap, scale: i === 0 ? 0.9 : 0.65, glow: i < 2, seed: i + 20 });
    m.position.set(x, 0, z);
    g.add(m);
  }
  // star jar
  const jar = new THREE.Group();
  jar.position.set(1.1, 1.1, 0.1);
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.56, 1.3, 18, 1, true),
    new THREE.MeshPhysicalMaterial({ color: '#c7edff', transparent: true, opacity: 0.18, roughness: 0.08, metalness: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  jar.add(glass);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 0.08, 18), new THREE.MeshStandardMaterial({ color: '#8b6e56', roughness: 0.8 }));
  base.position.y = -0.69;
  jar.add(base);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.1, 18), new THREE.MeshStandardMaterial({ color: '#b78e5d', roughness: 0.7 }));
  lid.position.y = 0.7;
  jar.add(lid);
  const jarFlies = createFireflies({ count: 34, bounds: { x: 0.4, y: 1.06, z: 0.4 }, center: [0, 0, 0], seed: 31, color: '#ffe479', size: 1.05, intensity: 1.2 });
  jarFlies.points.position.y = 0.0;
  jar.add(jarFlies.points);
  const jarGlow = new THREE.PointLight('#ffe38a', 0.7, 5, 2);
  jarGlow.position.set(0, 0, 0);
  jar.add(jarGlow);
  g.add(jar);
  // little stump table
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.45, 12), new THREE.MeshStandardMaterial({ color: '#937052', roughness: 0.95 }));
  stump.position.set(1.1, 0.22, 0.1);
  g.add(stump);
  // sign-ish crescent moon board
  const moon = new THREE.Group();
  moon.position.set(-1.4, 2.3, 0.2);
  moon.rotation.z = -0.25;
  const moonBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 18, 12, 0.35, Math.PI * 1.3, 0.2, Math.PI * 1.4),
    new THREE.MeshStandardMaterial({ color: '#ffe7a6', emissive: '#ffd46a', emissiveIntensity: 0.8, roughness: 0.6, side: THREE.DoubleSide })
  );
  moon.add(moonBody);
  const moonGlow = new THREE.PointLight('#ffdc89', 0.3, 3, 2);
  moon.add(moonGlow);
  g.add(moon);
  const fireflies = createFireflies({ count: 28, bounds: { x: 2.8, y: 2.6, z: 2.2 }, center: [0, 0.8, 0], seed: 20, color: '#ffe17a', size: 0.95, intensity: 0.9 });
  g.add(fireflies.points);

  return {
    group: g,
    update(t) {
      fireflies.update(t);
      jarFlies.update(t);
      jarGlow.intensity = 0.55 + Math.sin(t * 1.7) * 0.15;
      moonBody.rotation.y = Math.sin(t * 0.3) * 0.15;
    },
  };
}

function buildArtNook(ctx) {
  const g = new THREE.Group();
  const capMat = new THREE.MeshStandardMaterial({ color: '#b489df', roughness: 0.75 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#fff1d4', roughness: 0.85 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.5, 2.9, 12), stemMat);
  stem.position.set(-1.55, 1.45, -1.0);
  stem.rotation.z = 0.08;
  stem.castShadow = true;
  g.add(stem);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(2.0, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.54), capMat);
  cap.position.set(-1.5, 2.8, -1.0);
  cap.scale.set(1, 0.58, 1);
  cap.castShadow = true;
  g.add(cap);
  const underside = new THREE.Mesh(new THREE.CircleGeometry(1.7, 28), new THREE.MeshStandardMaterial({ color: '#ffe8c3', roughness: 0.9, side: THREE.DoubleSide }));
  underside.rotation.x = Math.PI / 2;
  underside.position.set(-1.5, 2.79, -1.0);
  g.add(underside);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 7), new THREE.MeshStandardMaterial({ color: '#ffe5f2', roughness: 0.8 }));
    dot.position.set(-1.5 + Math.cos(a) * 1.0, 3.0 + Math.sin(a) * 0.2, -1.0 + Math.sin(a) * 0.9);
    dot.scale.y = 0.32;
    g.add(dot);
  }
  // rainbow
  const rainbowColors = ['#ff8fa8', '#ffb95a', '#ffe36b', '#98d777', '#82d4ec', '#b09aeb'];
  for (let i = 0; i < rainbowColors.length; i++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(1.8 - i * 0.12, 0.09, 6, 44, Math.PI),
      new THREE.MeshStandardMaterial({ color: rainbowColors[i], roughness: 0.7, emissive: rainbowColors[i], emissiveIntensity: 0.12 })
    );
    arc.position.set(2.0, 1.7, -1.55);
    g.add(arc);
  }
  for (const side of [-1, 1]) {
    const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 9), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.9 }));
    cloud.scale.set(1, 0.65, 0.7);
    cloud.position.set(2.0 + side * 1.65, 1.65, -1.55);
    g.add(cloud);
  }
  // easel
  const easel = new THREE.Group();
  easel.position.set(0.55, 0, 0.6);
  easel.rotation.y = -0.22;
  const wood = new THREE.MeshStandardMaterial({ color: '#a87547', roughness: 0.9 });
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.2, 5), wood);
    leg.position.set(side * 0.55, 1.1, 0);
    leg.rotation.z = side * 0.16;
    easel.add(leg);
  }
  const leg3 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.9, 5), wood);
  leg3.position.set(0, 0.95, -0.55);
  leg3.rotation.x = -0.38;
  easel.add(leg3);
  const canvasTex = canvasTexture(512, 420, (p, w, h) => {
    p.fillStyle = '#fffaf0';
    p.fillRect(0, 0, w, h);
    p.strokeStyle = '#e9dcc4';
    p.lineWidth = 20;
    p.strokeRect(10, 10, w - 20, h - 20);
    const cols = ['#ff9eba', '#ffc95f', '#9ddc8a', '#8ccfee', '#c4a4ef'];
    for (let i = 0; i < 7; i++) {
      p.fillStyle = cols[i % cols.length];
      p.globalAlpha = 0.75;
      p.beginPath();
      p.arc(100 + i * 48, 240 + Math.sin(i * 1.7) * 80, 45 + (i % 3) * 12, 0, Math.PI * 2);
      p.fill();
    }
    p.globalAlpha = 1;
    p.fillStyle = '#6d9b55';
    p.beginPath();
    p.ellipse(260, 350, 150, 28, 0, 0, Math.PI * 2);
    p.fill();
    for (let i = 0; i < 6; i++) {
      p.fillStyle = cols[i % cols.length];
      p.beginPath();
      p.arc(140 + i * 45, 330, 22, 0, Math.PI * 2);
      p.fill();
      p.fillStyle = '#ffd45e';
      p.beginPath();
      p.arc(140 + i * 45, 330, 8, 0, Math.PI * 2);
      p.fill();
    }
    p.strokeStyle = 'rgba(255,255,255,.5)';
    p.lineWidth = 3;
    for (let i = 0; i < 8; i++) p.strokeRect(50 + i * 54, 60 + (i % 3) * 26, 40, 28);
  });
  const painting = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.4),
    new THREE.MeshStandardMaterial({ map: canvasTex, roughness: 0.9, side: THREE.DoubleSide })
  );
  painting.position.set(0, 1.5, 0.07);
  painting.rotation.x = -0.05;
  easel.add(painting);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.28), wood);
  tray.position.set(0, 1.02, 0.18);
  easel.add(tray);
  g.add(easel);
  // paint pots
  const potColors = ['#ff7e9d', '#ffc846', '#7dce85', '#78c9e8', '#b58be8', '#fff6e8'];
  for (let i = 0; i < potColors.length; i++) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.24, 10), new THREE.MeshStandardMaterial({ color: '#f6e4c4', roughness: 0.8 }));
    pot.position.set(-0.3 + i * 0.32, 0.12, 1.9);
    pot.castShadow = true;
    g.add(pot);
    const paint = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 10), new THREE.MeshStandardMaterial({ color: potColors[i], roughness: 0.3, emissive: potColors[i], emissiveIntensity: 0.1 }));
    paint.position.set(-0.3 + i * 0.32, 0.24, 1.9);
    g.add(paint);
  }
  // paint splats on the grass
  for (let i = 0; i < 5; i++) {
    const splat = new THREE.Mesh(new THREE.CircleGeometry(0.18 + i * 0.03, 12), new THREE.MeshBasicMaterial({ color: potColors[i], transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    splat.rotation.x = -Math.PI / 2;
    splat.position.set(-1.0 + i * 0.8, 0.04, 2.3 + Math.sin(i * 2) * 0.2);
    g.add(splat);
  }
  return { group: g };
}

function buildSoilWorkshop(ctx) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#b07e4f', roughness: 0.92 });
  const woodDark = new THREE.MeshStandardMaterial({ color: '#8e633f', roughness: 0.95 });
  const soilTex = canvasTexture(512, 256, (p, w, h) => {
    p.fillStyle = '#835a3c';
    p.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      p.fillStyle = i % 2 ? 'rgba(68,42,28,.25)' : 'rgba(188,136,84,.18)';
      p.beginPath();
      p.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 6, 0, Math.PI * 2);
      p.fill();
    }
    p.strokeStyle = 'rgba(59,36,24,.32)';
    for (const y of [80, 140, 195]) {
      p.lineWidth = 4;
      p.beginPath();
      p.moveTo(0, y);
      for (let x = 0; x < w; x += 24) p.lineTo(x, y + Math.sin(x * 0.02 + y) * 4);
      p.stroke();
    }
    p.strokeStyle = 'rgba(238,205,145,.35)';
    p.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      p.beginPath();
      p.moveTo(30 + i * 70, 20);
      p.bezierCurveTo(60 + i * 70, 80, 20 + i * 70, 140, 50 + i * 70, 230);
      p.stroke();
    }
  });
  // wooden raised bed
  const bed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.7, 2.5), wood);
  bed.position.set(0, 0.35, -0.5);
  bed.castShadow = true;
  bed.receiveShadow = true;
  g.add(bed);
  const soilFront = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.58), new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1 }));
  soilFront.position.set(0, 0.36, 0.76);
  g.add(soilFront);
  // top soil
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.12, 2.2), new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1 }));
  top.position.set(0, 0.73, -0.5);
  g.add(top);
  // wooden trim
  for (const x of [-2.06, 2.06]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 2.56), woodDark);
    beam.position.set(x, 0.38, -0.5);
    g.add(beam);
  }
  // roots over the front
  for (let i = 0; i < 7; i++) {
    const x = -1.8 + i * 0.6;
    const pts = [
      new THREE.Vector3(x, 0.68, 0.77),
      new THREE.Vector3(x + Math.sin(i) * 0.2, 0.42, 0.78),
      new THREE.Vector3(x + Math.cos(i * 2) * 0.14, 0.15, 0.79),
    ];
    const root = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.022, 4, false), new THREE.MeshStandardMaterial({ color: '#c89c6c', roughness: 0.9 }));
    g.add(root);
  }
  // sprouts and giant veggies
  const sproutColors = ['#75b95a', '#91cc6a'];
  for (let i = 0; i < 5; i++) {
    const x = -1.55 + i * 0.75;
    const h = 0.45 + (i % 3) * 0.25;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, h, 5), new THREE.MeshStandardMaterial({ color: '#6fae50' }));
    stem.position.set(x, 0.77 + h / 2, -0.7 + (i % 2) * 0.4);
    g.add(stem);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: sproutColors[i % 2], roughness: 0.85 }));
    leaf.scale.set(0.18, 0.035, 0.09);
    leaf.position.set(x + 0.1, 0.8 + h, -0.7 + (i % 2) * 0.4);
    g.add(leaf);
    const leaf2 = leaf.clone();
    leaf2.position.x = x - 0.1;
    leaf2.rotation.z = 0.6;
    g.add(leaf2);
  }
  // giant carrot with leafy top
  const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 10), new THREE.MeshStandardMaterial({ color: '#f08e4c', roughness: 0.75 }));
  carrot.rotation.x = 0.5;
  carrot.position.set(1.3, 0.5, 1.0);
  carrot.castShadow = true;
  g.add(carrot);
  for (let i = 0; i < 4; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#6cae50', roughness: 0.9 }));
    l.scale.set(0.1, 0.03, 0.24);
    l.position.set(1.3 + (i - 1.5) * 0.08, 1.0 + (i % 2) * 0.06, 0.55);
    l.rotation.x = 0.6;
    l.rotation.z = (i - 1.5) * 0.4;
    g.add(l);
  }
  // magnifying glass on stand
  const glassGroup = new THREE.Group();
  glassGroup.position.set(-2.0, 0, 1.0);
  glassGroup.rotation.z = -0.2;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.1, 6), woodDark);
  handle.position.y = 0.55;
  glassGroup.add(handle);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 8, 24), new THREE.MeshStandardMaterial({ color: '#d9b97a', roughness: 0.4, metalness: 0.2 }));
  ring.position.y = 1.2;
  ring.rotation.x = 0.28;
  glassGroup.add(ring);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshPhysicalMaterial({ color: '#d8f4ff', transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide }));
  lens.position.set(0, 1.2, 0.02);
  lens.rotation.x = 0.28;
  glassGroup.add(lens);
  g.add(glassGroup);
  // watering can
  const can = new THREE.Group();
  can.position.set(2.0, 0, 1.1);
  const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.5, 12), new THREE.MeshStandardMaterial({ color: '#78b9aa', roughness: 0.7 }));
  canBody.position.y = 0.3;
  can.add(canBody);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.7, 8), new THREE.MeshStandardMaterial({ color: '#78b9aa', roughness: 0.7 }));
  spout.position.set(0.32, 0.45, 0);
  spout.rotation.z = -0.8;
  can.add(spout);
  const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: '#78b9aa', roughness: 0.7 }));
  canHandle.position.set(-0.12, 0.58, 0);
  can.add(canHandle);
  g.add(can);
  // tiny worm peeking
  for (let i = 0; i < 2; i++) {
    const worm = new THREE.Group();
    worm.position.set(-0.8 + i * 1.6, 0.74, 1.05);
    for (let k = 0; k < 3; k++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.1 - k * 0.012, 10, 8), new THREE.MeshStandardMaterial({ color: i ? '#f1a1b1' : '#f7b3c0', roughness: 0.8 }));
      seg.position.set(0, k * 0.1, k * 0.03);
      worm.add(seg);
    }
    g.add(worm);
  }
  // mini fences
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.7, 5), woodDark);
    post.position.set(side * 2.5, 0.35, 0.8);
    g.add(post);
  }
  return { group: g };
}

function buildGreenhouse(ctx) {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#f2ead6', roughness: 0.55, metalness: 0.1 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#cdefff', transparent: true, opacity: 0.19, roughness: 0.08, metalness: 0,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const baseMat = new THREE.MeshStandardMaterial({ color: '#c9aa7c', roughness: 0.9 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.3, 5.2), baseMat);
  base.position.set(0, 0.15, -0.4);
  base.receiveShadow = true;
  g.add(base);
  // arches
  for (let i = 0; i < 5; i++) {
    const z = -2.7 + i * 1.15;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.055, 6, 32, Math.PI), frameMat);
    arch.position.set(0, 0.3, z);
    arch.castShadow = true;
    g.add(arch);
    for (const side of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.3, 6), frameMat);
      foot.position.set(side * 2.2, 0.15, z);
      g.add(foot);
    }
  }
  // ridge + side beams
  for (const x of [0, -2.2, 2.2]) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.6, 6), frameMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(x, x === 0 ? 2.5 : 0.3, -0.4);
    g.add(beam);
  }
  // glass walls
  const back = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), glassMat);
  back.position.set(0, 1.4, -2.72);
  g.add(back);
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.2), glassMat);
    wall.rotation.y = side * Math.PI / 2;
    wall.position.set(side * 2.2, 1.4, -0.4);
    g.add(wall);
  }
  // roof shell (half cylinder, oriented along Z)
  const roofGeo = new THREE.CylinderGeometry(2.2, 2.2, 4.6, 24, 1, true, 0, Math.PI);
  const roof = new THREE.Mesh(roofGeo, glassMat);
  roof.rotation.x = Math.PI / 2;
  roof.rotation.z = Math.PI;
  roof.position.set(0, 0.3, -0.4);
  g.add(roof);
  // plants in pots
  const potColors = ['#d9816e', '#e7b06a', '#bfa0dc', '#f0d9b0'];
  for (let i = 0; i < 5; i++) {
    const x = -1.7 + i * 0.85;
    const z = -1.5 + (i % 2) * 1.1;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.4, 10), new THREE.MeshStandardMaterial({ color: potColors[i % 4], roughness: 0.8 }));
    pot.position.set(x, 0.5, z);
    pot.castShadow = true;
    g.add(pot);
    const flower = makeHeroFlower({ color: ['#ff9fbb', '#ffd15b', '#c3a5ee', '#9bdde0'][i % 4], height: 0.55 + (i % 3) * 0.18, petals: 6, scale: 0.66 });
    flower.position.set(x, 0.68, z);
    g.add(flower);
  }
  // hanging butterfly mobile
  for (let i = 0; i < 3; i++) {
    const bf = makeTinyButterfly(['#ffb3d2', '#ffd26b', '#a9d8ef'][i], 0.5);
    bf.position.set(-0.7 + i * 0.7, 2.4, -0.1 + (i % 2) * 0.4);
    g.add(bf);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.6, 3), new THREE.MeshBasicMaterial({ color: '#e9dcc6' }));
    cord.position.set(-0.7 + i * 0.7, 2.85, -0.1 + (i % 2) * 0.4);
    g.add(cord);
  }
  // little stone path
  for (let i = 0; i < 4; i++) {
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.05, 10), new THREE.MeshStandardMaterial({ color: '#d8c9a9', roughness: 0.9 }));
    stone.position.set(0, 0.33, 1.9 - i * 0.55);
    g.add(stone);
  }
  return { group: g };
}

function makeTinyButterfly(color, scale = 1) {
  const g = new THREE.Group();
  const wing = new THREE.Shape();
  wing.moveTo(0, 0);
  wing.bezierCurveTo(0.22, 0.3, 0.5, 0.25, 0.52, 0.02);
  wing.bezierCurveTo(0.54, -0.22, 0.25, -0.2, 0, 0);
  const geo = new THREE.ShapeGeometry(wing, 12);
  const mat = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.7 });
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(side * 0.5, 0.5, 0.5);
    g.add(m);
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.16, 3, 5), new THREE.MeshStandardMaterial({ color: '#695376' }));
  body.rotation.x = Math.PI / 2;
  g.add(body);
  g.scale.setScalar(scale);
  return g;
}

function buildLeafSlide(ctx) {
  const g = new THREE.Group();
  const rng = mulberry32(61);
  const rockMat = new THREE.MeshStandardMaterial({ color: '#9a8067', roughness: 1, flatShading: true });
  const hill = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 16), new THREE.MeshStandardMaterial({ color: '#7fb85e', roughness: 0.9 }));
  hill.scale.set(1.1, 0.7, 0.9);
  hill.position.set(-0.4, 0.7, -1.3);
  hill.castShadow = true;
  hill.receiveShadow = true;
  g.add(hill);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 3.5, 8), new THREE.MeshStandardMaterial({ color: '#9a6f4d', roughness: 0.95 }));
  trunk.position.set(-1.7, 1.75, -1.6);
  trunk.rotation.z = 0.15;
  g.add(trunk);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), new THREE.MeshStandardMaterial({ color: i % 2 ? '#86c45f' : '#6caf53', roughness: 0.9 }));
    leaf.position.set(-1.7 + Math.cos(a) * 1.1, 3.8 + Math.sin(a * 2) * 0.3, -1.6 + Math.sin(a) * 1.1);
    leaf.scale.set(1, 0.55, 1);
    leaf.castShadow = true;
    g.add(leaf);
  }
  // big leaf slide
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.4, 2.9, -0.9),
    new THREE.Vector3(0.3, 2.4, 0.1),
    new THREE.Vector3(1.2, 1.45, 1.2),
    new THREE.Vector3(1.2, 0.5, 2.5),
    new THREE.Vector3(0.3, 0.18, 3.3),
  ]);
  const segments = 40;
  const width = 1.25;
  const pos = [];
  const uvs = [];
  const idx = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const half = width * (0.65 + t * 0.4) * 0.5;
    const left = p.clone().addScaledVector(side, half);
    const right = p.clone().addScaledVector(side, -half);
    pos.push(left.x, left.y + 0.04, left.z, right.x, right.y + 0.04, right.z);
    uvs.push(0, t * 4, 1, t * 4);
    if (i < segments) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const slideGeo = new THREE.BufferGeometry();
  slideGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  slideGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  slideGeo.setIndex(idx);
  slideGeo.computeVertexNormals();
  const slideTex = canvasTexture(256, 256, (p, w, h) => {
    p.fillStyle = '#6cb85e';
    p.fillRect(0, 0, w, h);
    p.strokeStyle = 'rgba(215,241,170,.5)';
    p.lineWidth = 3;
    for (let i = 0; i < 18; i++) {
      p.beginPath();
      p.moveTo(0, i * 15);
      p.bezierCurveTo(w * 0.3, i * 15 + 12, w * 0.7, i * 15 - 10, w, i * 15 + 8);
      p.stroke();
    }
  }, { repeat: [1, 2] });
  const slide = new THREE.Mesh(slideGeo, new THREE.MeshStandardMaterial({ map: slideTex, roughness: 0.65, side: THREE.DoubleSide }));
  slide.castShadow = true;
  g.add(slide);
  // rails / leaf veins
  for (const side of [-1, 1]) {
    const railPts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t).normalize();
      const sideV = new THREE.Vector3().crossVectors(tan, up).normalize();
      const half = width * (0.65 + t * 0.4) * 0.5;
      railPts.push(p.clone().addScaledVector(sideV, side * (half + 0.03)).add(new THREE.Vector3(0, 0.05, 0)));
    }
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 30, 0.035, 4, false), new THREE.MeshStandardMaterial({ color: '#4c8f4c' }));
    g.add(rail);
  }
  // center vein
  const veinPts = curve.getPoints(24).map(p => p.clone().add(new THREE.Vector3(0, 0.07, 0)));
  const vein = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(veinPts), 30, 0.025, 4, false), new THREE.MeshStandardMaterial({ color: '#d9eea1' }));
  g.add(vein);
  // launch platform
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.3, 16), new THREE.MeshStandardMaterial({ color: '#8a684d', roughness: 0.95 }));
  platform.position.set(-0.4, 2.8, -0.9);
  g.add(platform);
  // flag
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.1, 5), new THREE.MeshStandardMaterial({ color: '#7b5e42' }));
  flagPole.position.set(-1.3, 3.7, -1.0);
  g.add(flagPole);
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0);
  flagShape.lineTo(0.9, -0.2);
  flagShape.lineTo(0, -0.45);
  flagShape.closePath();
  const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape), new THREE.MeshStandardMaterial({ color: '#ff7d8d', side: THREE.DoubleSide, roughness: 0.8 }));
  flag.position.set(-1.28, 4.7, -1.0);
  g.add(flag);
  // cloud splash at the bottom
  for (let i = 0; i < 4; i++) {
    const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.55 + i * 0.06, 12, 9), new THREE.MeshStandardMaterial({ color: '#fffdf3', roughness: 0.9 }));
    cloud.scale.y = 0.55;
    cloud.position.set(0.2 + (i - 1.5) * 0.5, 0.3, 3.4 + (i % 2) * 0.2);
    g.add(cloud);
  }
  for (let i = 0; i < 7; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: '#a8e4f0', transparent: true, opacity: 0.75, roughness: 0.2 }));
    drop.position.set(0.2 + (rng() - 0.5) * 1.5, 0.5 + rng() * 0.5, 3.2 + (rng() - 0.5) * 0.7);
    g.add(drop);
  }
  // floating leaves
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.22, 8), new THREE.MeshStandardMaterial({ color: ['#9dd477', '#7fc25c'][i % 2], side: THREE.DoubleSide, roughness: 0.8 }));
    leaf.position.set(-1.0 + rng() * 3, 1.0 + rng() * 2.2, -1.5 + rng() * 3);
    leaf.rotation.set(rng(), rng(), rng());
    g.add(leaf);
  }
  return { group: g };
}

function buildMiniGardenPlot(app) {
  const saved = app.save.garden || [];
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#b78456', roughness: 0.92 });
  const woodLight = new THREE.MeshStandardMaterial({ color: '#d3a879', roughness: 0.9 });
  const soilTex = canvasTexture(512, 384, (p, w, h) => {
    p.fillStyle = '#7c563b';
    p.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
      p.fillStyle = i % 2 ? 'rgba(60,36,22,.22)' : 'rgba(190,140,88,.16)';
      p.beginPath();
      p.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 8, 0, Math.PI * 2);
      p.fill();
    }
    p.strokeStyle = 'rgba(226,188,128,.2)';
    p.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      p.beginPath();
      p.moveTo(20, 48 + i * 70);
      p.bezierCurveTo(w * 0.3, 60 + i * 70, w * 0.7, 30 + i * 70, w - 20, 54 + i * 70);
      p.stroke();
    }
  });
  const soil = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1 });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 2.35), wood);
  bed.position.y = 0.15;
  bed.castShadow = true;
  bed.receiveShadow = true;
  g.add(bed);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 2.55), woodLight);
  rim.position.y = 0.33;
  g.add(rim);
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.05, 2.25), soil);
  top.position.y = 0.37;
  g.add(top);
  // little corner posts
  for (const x of [-1.7, 1.7]) {
    for (const z of [-1.17, 1.17]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.62, 5), wood);
      post.position.set(x, 0.31, z);
      g.add(post);
    }
  }
  // picket fence at the front
  for (let i = 0; i < 8; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 0.36, 4), new THREE.MeshStandardMaterial({ color: '#f7ebd2', roughness: 0.9 }));
    post.position.set(-1.55 + i * 0.44, 0.3, 1.32);
    g.add(post);
  }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.2, 4), new THREE.MeshStandardMaterial({ color: '#f7ebd2', roughness: 0.9 }));
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, 0.42, 1.32);
  g.add(rail);

  const items = [];
  saved.slice(0, 9).forEach((it, i) => {
    try {
      const mesh = createPlantItem(it.type, { color: it.color, seed: it.seed || i, scale: 0.3 });
      const px = it.x != null ? THREE.MathUtils.clamp(it.x * 0.26, -1.3, 1.3) : (i % 3 - 1) * 0.85;
      const pz = it.z != null ? THREE.MathUtils.clamp(it.z * 0.2, -0.8, 0.8) : (Math.floor(i / 3) - 1) * 0.5;
      mesh.position.set(px, 0.38, pz);
      mesh.rotation.y = it.rot || 0;
      g.add(mesh);
      items.push(mesh);
    } catch (e) { /* skip a broken saved item */ }
  });

  // a few friendly pots outside the bed
  const potColors = ['#e08b74', '#e7b268', '#bda2d8'];
  for (let i = 0; i < 3; i++) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.28, 9), new THREE.MeshStandardMaterial({ color: potColors[i], roughness: 0.8 }));
    pot.position.set(-1.9 + i * 0.32, 0.14, 1.45);
    g.add(pot);
    const sprout = makeHeroFlower({ color: ['#ff9fbb', '#ffd15c', '#c0a3e9'][i], height: 0.3, petals: 5, scale: 0.36 });
    sprout.position.set(-1.9 + i * 0.32, 0.24, 1.45);
    g.add(sprout);
  }

  // standing sign, drawn with 美美's portrait
  const signCanvas = makeCanvas(360, 220, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.shadowColor = 'rgba(70,45,25,.25)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = '#f9edd5';
    roundRect(ctx, 12, 12, w - 24, h - 24, 32);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#d8a65e';
    ctx.lineWidth = 7;
    roundRect(ctx, 12, 12, w - 24, h - 24, 32);
    ctx.stroke();
    const portrait = getPortraitCanvas('mei');
    if (portrait) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(72, 110, 46, 0, Math.PI * 2);
      ctx.fillStyle = '#fff1c9';
      ctx.fill();
      ctx.clip();
      ctx.drawImage(portrait, 26, 54, 110, 110);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(72, 110, 46, 0, Math.PI * 2);
      ctx.strokeStyle = '#fffdf6';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    ctx.fillStyle = '#5e4e3a';
    ctx.textAlign = 'left';
    ctx.font = '400 34px "ZCOOL KuaiLe", "PingFang SC", sans-serif';
    ctx.fillText(saved.length ? '我的小花园' : '我的小花园', 136, 92);
    ctx.fillStyle = saved.length ? '#8c9a6b' : '#c09a65';
    ctx.font = '400 20px "PingFang SC", sans-serif';
    ctx.fillText(saved.length ? `${saved.length} 件宝贝，美美在照顾` : '空空的，去种点什么吧', 136, 125);
    ctx.fillStyle = '#e3aa4a';
    ctx.font = '400 22px "PingFang SC", sans-serif';
    ctx.fillText('轻触进入 →', 136, 162);
    drawStar(ctx, 320, 52, 10, 5);
  });
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.12, 0.08),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.9, transparent: true })
  );
  signBoard.position.set(-2.15, 1.12, 1.05);
  signBoard.rotation.y = 0.2;
  g.add(signBoard);
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.5, 5), wood);
  signPost.position.set(-2.15, 0.72, 1.02);
  g.add(signPost);

  return {
    group: g, items,
    update(t) { items.forEach(it => updatePlantItem(it, t)); },
  };
}

/* ---------- hub screen ---------- */

export class HubScreen {
  constructor(app, { intro = false, fromGame = false } = {}) {
    this.app = app;
    this.intro = intro;
    this.fromGame = fromGame;
    this.scene = null;
    this.camera = null;
    this.zones = [];
    this.clickables = [];
    this.characters = [];
    this.player = null;
    this.keys = new Set();
    this.pressed = new Set();
    this.moveTarget = null;
    this.queuedZone = null;
    this.nearZone = null;
    this.speed = 0;
    this.launching = false;
    this.time = 0;
    this.walked = false;
    this.footTimer = 0;
    this.sparkTimer = 0;
    this.hovering = false;
    this.paletteTimer = 0;
    this.introCamera = 3.2;
    this.camFocus = new THREE.Vector3(0, 1.2, 16);
    this.cameraOffset = new THREE.Vector3(0, 13.5, 23);
    this.camLift = 0;
    this.exposure = 0.98;
    this.obstacles = [];
    this.festivalMode = false;
    this.festivalTimer = 0;
    this.festivalTriggered = false;
    this.bloomStrength = 0.4;
    this.bloomRadius = 0.58;
    this.bloomThreshold = 0.85;
    this.raycaster = new THREE.Raycaster();
    this.greetedChars = new Set();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.tmp = new THREE.Vector3();
    this.alive = true;
  }

  async enter() {
    const scene = new THREE.Scene();
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 500);
    const total = this.app.stars;
    this.targetPhase = this.festivalMode || (total >= 6 && this.app.save.festivalSeen) ? 'night' : phaseForStars(total);
    const startPhase = this.fromGame && total > 0 ? phaseForStars(Math.max(0, total - 1)) : this.targetPhase;
    this.sky = createSky(scene, { phase: startPhase, clouds: 11 });
    this.lights = createLights(scene, { shadow: true, shadowSize: (navigator.maxTouchPoints || 0) > 0 || window.innerWidth < 800 ? 1024 : 2048 });
    this.lights.apply(this.sky.current, 1);
    if (this.fromGame && total > 0) {
      // start at the previous palette so returning after a star feels like time passed
      this.sky.setPalette(startPhase, 1);
      this.lights.apply(this.sky.current, 1);
    }

    this.island = createIsland({ radius: 25, seed: 31 });
    scene.add(this.island.group);
    this.ground = this.island.topMesh;
    makePlaza(scene);
    this.pathStones = makeTerracePath(scene);

    this.pond = createPond({ radius: 3.25, seed: 33 });
    this.pond.group.position.set(0, 0, 8.2);
    scene.add(this.pond.group);
    this.obstacles.push({ x: 0, z: 8.2, r: 3.45 });

    this.tree = createGreatTree({ seed: 42 });
    this.tree.group.position.set(0, 0, -3);
    scene.add(this.tree.group);
    this.obstacles.push({ x: 0, z: -3, r: 2.5 });

    this.addSkyGarden(scene);

    // zone characters + props
    this.buildZones();

    // main character
    this.player = createCharacter('dian', { scale: 1.3 });
    this.player.group.position.set(0, 0, 18.8);
    this.player.group.rotation.y = 0.1;
    scene.add(this.player.group);
    this.playerGlow = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 32),
      new THREE.MeshBasicMaterial({ color: '#ffe38a', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    this.playerGlow.rotation.x = -Math.PI / 2;
    this.playerGlow.position.set(0, 0.04, 18.8);
    scene.add(this.playerGlow);

    // ambient flora and life
    const zoneExclusions = this.zones.map(z => ({ x: z.anchor.x, z: z.anchor.z, r: 3.1 }))
      .concat(this.zones.map(z => ({ x: z.propPos.x, z: z.propPos.z, r: 3.8 })))
      .concat([{ x: 0, z: -3, r: 5.2 }, { x: 0, z: 8.2, r: 4.2 }, { x: 0, z: 18.8, r: 2.6 }, { x: 11.6, z: 15.4, r: 2.8 }]);
    this.grass = createGrassField({ count: 2200, radius: 24.2, seed: 51, exclusions: zoneExclusions, y: 0.012 });
    scene.add(this.grass.mesh);
    this.flowers = createFlowerField({ count: 140, radius: 23.2, seed: 52, exclusions: zoneExclusions, y: 0.02 });
    scene.add(this.flowers.group);
    this.scatterHeroFlowers();
    this.pathLanterns = this.scatterLanterns();

    this.butterflies = createButterflies({ count: 11, center: [0, 0, 1], radius: 15, seed: 53, scale: 0.4 });
    scene.add(this.butterflies.group);
    this.pollen = createPollen({ count: 100, bounds: { x: 23, y: 7, z: 22 }, center: [0, 0, 0], seed: 54, size: 0.75, color: '#fff4c8' });
    scene.add(this.pollen.points);
    this.fireflies = createFireflies({ count: 72, bounds: { x: 23, y: 6, z: 22 }, center: [0, 1, 0], seed: 55, size: 1.15, intensity: 0.45 });
    scene.add(this.fireflies.points);
    this.petals = createFallingPetals({ count: 30, bounds: { x: 24, y: 11, z: 23 }, seed: 56 });
    scene.add(this.petals.mesh);

    this.sparkles = new Sparkles({ max: 800, pixelRatio: this.app.pixelRatio });
    scene.add(this.sparkles.points);
    this.hearts = new FloatingHearts(scene);
    this.moveMarker = this.makeMoveMarker();
    scene.add(this.moveMarker);

    // interactables
    this.clickables.push(this.makeHitSphere(this.tree.group.position.x, 4.5, this.tree.group.position.z, 3.6, { kind: 'tree' }));
    this.clickables.push(this.makeHitSphere(0, 0.6, 8.2, 3.6, { kind: 'pond' }));

    this.buildFestivalDecor();

    this.handleReturnFromGame();
    this.buildHUD();
    this.resize();
    this.applyCrownIfNeeded();

    // initial camera
    if (this.intro) {
      this.camera.position.set(0, 32, 43);
      this.camFocus.set(0, 3.5, 0);
      this.camera.lookAt(this.camFocus);
    } else {
      const focus = new THREE.Vector3(this.player.group.position.x, 1.2, this.player.group.position.z);
      this.camera.position.copy(focus).add(this.cameraOffset);
      this.camFocus.copy(focus).add(new THREE.Vector3(0, 0.8, -3.8));
      this.camera.lookAt(this.camFocus);
    }
    this.sparkles.burst(new THREE.Vector3(0, 1.2, 18.8), { count: 26, colors: ['#ffe28a', '#fff7cf', '#ffc0d4'], speed: 2.2, upward: 2.8, size: 0.6, life: 1.2 });
    this.updateInteractPrompt();
  }

  makeHitSphere(x, y, z, r, data) {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
    mesh.position.set(x, y, z);
    mesh.userData = data;
    this.scene.add(mesh);
    return mesh;
  }

  makeMoveMarker() {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.78, 32),
      new THREE.MeshBasicMaterial({ color: '#ffe49a', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);
    const star = new THREE.Mesh(
      new THREE.ShapeGeometry(makeStarShape(0.16, 0.07, 5)),
      new THREE.MeshBasicMaterial({ color: '#fff1b5', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    star.rotation.x = -Math.PI / 2;
    star.position.y = 0.02;
    g.add(star);
    g.position.y = 0.05;
    g.userData = { ring, star, t: 1 };
    return g;
  }

  addSkyGarden(scene) {
    this.skyClouds = createClouds(7, { radius: 31, y: 17, seed: 77 });
    this.skyClouds.group.children.forEach((c) => {
      if (c.position.z > -2 || c.position.y < 10) c.visible = false;
      c.material.opacity = 0.58;
    });
    scene.add(this.skyClouds.group);

    const islets = new THREE.Group();
    const spots = [[-17, 15.5, -21, 1.7], [16, 19, -27, 2.0], [4, 23, -36, 1.1]];
    for (let si = 0; si < spots.length; si++) {
      const [x, y, z, s] = spots[si];
      const isle = new THREE.Group();
      const top = new THREE.Mesh(
        new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: si === 1 ? '#8dc86c' : '#9cd177', roughness: 1 })
      );
      top.scale.y = 0.26;
      isle.add(top);
      const rock = new THREE.Mesh(
        new THREE.ConeGeometry(0.95, 1.5, 9),
        new THREE.MeshStandardMaterial({ color: '#a08770', roughness: 1, flatShading: true })
      );
      rock.rotation.x = Math.PI;
      rock.position.y = -0.55;
      isle.add(rock);
      const flower = makeHeroFlower({ color: si === 1 ? '#ffd15c' : '#ffaac5', center: '#ffe37a', height: 0.38, petals: 6, scale: 0.55 });
      flower.position.set(0.28, 0.08, 0.1);
      isle.add(flower);
      const tiny = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.06, 0.7, 5),
        new THREE.MeshStandardMaterial({ color: '#99704f', roughness: 0.95 })
      );
      tiny.position.set(-0.38, 0.34, 0);
      isle.add(tiny);
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#7bbd5e', roughness: 1 })
      );
      crown.position.set(-0.38, 0.75, 0);
      crown.scale.y = 0.72;
      isle.add(crown);
      isle.position.set(x, y, z);
      isle.scale.setScalar(s);
      isle.userData.phase = si * 1.7;
      islets.add(isle);
    }
    this.skyIslets = islets;
    scene.add(islets);

    // a soft sky rainbow far behind the grove
    const rainbow = new THREE.Group();
    const colors = ['#ffa9bd', '#ffc76b', '#ffe888', '#a9df8a', '#9adcf0', '#bda6ee'];
    for (let i = 0; i < colors.length; i++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(7.5 - i * 0.5, 0.28, 6, 64, Math.PI),
        new THREE.MeshBasicMaterial({ color: colors[i], transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide })
      );
      rainbow.add(arc);
    }
    rainbow.position.set(-14, 9, -33);
    rainbow.scale.setScalar(1.3);
    rainbow.rotation.z = 0.06;
    this.skyRainbow = rainbow;
    scene.add(rainbow);
  }

  buildZones() {
    for (const id of GAME_ORDER) {
      const meta = GAMES[id];
      const angleDeg = ZONE_ANGLES[id];
      const anchor = angleToVec(angleDeg, 15.3);
      const propPos = anchor.clone().add(new THREE.Vector3(0, 0, -2.35));
      const sideSign = anchor.x <= 0 ? 2.8 : -2.8;
      const signPos = new THREE.Vector3(anchor.x + sideSign, 0, anchor.z + 0.2);
      const zone = {
        id, meta, angleDeg, anchor, propPos, signPos,
        key: meta.character, ring: null, character: null, prop: null,
        badge: null, updaters: [], done: !!this.app.save.stars[id],
      };
      // prop
      let propData;
      switch (id) {
        case 'rhythm': propData = buildHoneyStage(this); break;
        case 'treasure': propData = buildFireflyGrove(this); break;
        case 'paint': propData = buildArtNook(this); break;
        case 'puzzle': propData = buildSoilWorkshop(this); break;
        case 'build': propData = buildGreenhouse(this); break;
        case 'race': propData = buildLeafSlide(this); break;
        default: propData = { group: new THREE.Group() };
      }
      const prop = propData.group;
      prop.position.copy(propPos);
      // props face the camera side (+Z) to stay readable in the diorama
      prop.rotation.y = 0;
      this.scene.add(prop);
      zone.prop = prop;
      if (propData.update) zone.updaters.push(propData.update);
      this.obstacles.push({ x: propPos.x, z: propPos.z, r: 1.9 });

      // NPC
      if (id !== 'race') {
        const ch = createCharacter(meta.character, { scale: 1.16 });
        ch.group.position.set(anchor.x, 0, anchor.z + 0.15);
        ch.group.rotation.y = 0.05;
        this.scene.add(ch.group);
        zone.character = ch;
        this.characters.push(ch);
      }

      // sign
      const sign = createSign({
        portraitCanvas: getPortraitCanvas(meta.character),
        title: meta.area,
        subtitle: meta.signSub,
        color: meta.color,
        width: 2.2,
      });
      sign.position.copy(signPos);
      sign.rotation.y = 0.06;
      this.scene.add(sign);
      zone.sign = sign;
      this.obstacles.push({ x: signPos.x, z: signPos.z, r: 0.55 });

      // area ring
      const ring = createAreaRing({ color: meta.color, radius: 2.25 });
      ring.group.position.set(anchor.x, 0, anchor.z);
      this.scene.add(ring.group);
      zone.ring = ring;

      // badge
      const badge = this.makeBadge(zone);
      this.scene.add(badge);
      zone.badge = badge;

      // clicks
      const badgeY = id === 'race' ? 4.3 : 1.2;
      this.clickables.push(this.makeHitSphere(anchor.x, 1.1, anchor.z, 1.9, { kind: 'zone', id }));
      this.clickables.push(this.makeHitSphere(propPos.x, 1.2, propPos.z, 3.2, { kind: 'zone', id }));
      this.clickables.push(this.makeHitSphere(signPos.x, 2.0, signPos.z, 1.45, { kind: 'zone', id }));

      this.zones.push(zone);
    }

    // player's saved garden near the greenhouse
    this.miniGarden = buildMiniGardenPlot(this.app);
    this.miniGarden.group.position.set(12.5, 0, 15.2);
    this.scene.add(this.miniGarden.group);
    this.obstacles.push({ x: 12.5, z: 15.2, r: 1.9 });
    this.clickables.push(this.makeHitSphere(12.5, 0.9, 15.2, 2.2, { kind: 'garden' }));
    this.miniGardenZone = { id: 'build', anchor: new THREE.Vector3(12.5, 0, 15.2) };
  }

  makeBadge(zone) {
    const portrait = getPortraitCanvas(zone.key);
    const tex = makeBadgeTexture(zone.done, portrait, zone.meta.color);
    if (!GLOW_TEX) GLOW_TEX = makeGlowTex();
    const group = new THREE.Group();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: GLOW_TEX, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    glow.scale.set(2.45, 2.45, 1);
    group.add(glow);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    sprite.scale.set(2.0, 2.0, 1);
    group.add(sprite);
    const anchor = zone.character ? zone.character.group.position : zone.anchor;
    const h = zone.character ? zone.character.height + 1.25 : 4.9;
    group.position.set(anchor.x, h, anchor.z);
    group.userData.baseY = h;
    group.userData.phase = Math.random() * 6.28;
    group.userData.sprite = sprite;
    group.userData.glow = glow;
    return group;
  }

  scatterHeroFlowers() {
    const rng = mulberry32(71);
    for (const z of this.zones) {
      for (let i = 0; i < 3; i++) {
        const a = rng() * Math.PI * 2;
        const r = 2.4 + rng() * 1.8;
        const flower = makeMergedFlower({
          color: ['#ffadc6', '#ffd76c', '#b9a3ee', '#9bdbdf', '#ffe9d4'][i % 5],
          center: '#ffdf78', height: 0.55 + rng() * 0.4, petals: 6, scale: 0.7 + rng() * 0.25, seed: i + 23,
        });
        flower.position.set(z.anchor.x + Math.cos(a) * r, 0, z.anchor.z + Math.sin(a) * r);
        this.scene.add(flower);
      }
      const mush = makeMushroom({
        cap: z.id === 'treasure' ? '#a89bea' : ['#f27b88', '#f3c454', '#b79ee5'][Math.floor(rng() * 3)],
        scale: 0.45 + rng() * 0.3, seed: 30 + Math.floor(rng() * 100),
      });
      mush.position.set(z.anchor.x + (z.anchor.x > 0 ? 2.0 : -2.0), 0, z.anchor.z + 2.0);
      this.scene.add(mush);
    }
    // flowers around the plaza / tree
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.3;
      const r = 3.5 + (i % 3) * 0.55;
      const flower = makeMergedFlower({
        color: ['#ffb0c7', '#ffd568', '#c0a8ef', '#a1dbe5'][i % 4],
        center: '#ffe078', height: 0.55 + (i % 2) * 0.25, petals: 6, scale: 0.62, seed: i + 31,
      });
      flower.position.set(Math.cos(a) * r, 0, -3 + Math.sin(a) * r);
      this.scene.add(flower);
    }
  }

  scatterLanterns() {
    const spots = [[-4.4, 16.4], [4.4, 16.4], [-8.8, 6.2], [8.8, 6.2], [-5.6, -8.2], [5.6, -8.2]];
    const list = [];
    for (let i = 0; i < spots.length; i++) {
      const [x, z] = spots[i];
      const g = new THREE.Group();
      const postMat = new THREE.MeshStandardMaterial({ color: '#8d6848', roughness: 0.95 });
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.1, 6), postMat);
      post.position.y = 1.05;
      g.add(post);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 5), postMat);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(0.22, 2.0, 0);
      g.add(arm);
      const lantern = createLantern({ color: i % 2 ? '#ffd08c' : '#ffb9c8', scale: 0.62, cord: 0.35, glow: i < 2 });
      lantern.position.set(0.42, 1.9, 0);
      g.add(lantern);
      g.position.set(x, 0, z);
      this.scene.add(g);
      list.push({ lantern, baseY: 1.9 });
      this.obstacles.push({ x, z, r: 0.5 });
    }
    return list;
  }

  buildFestivalDecor() {
    const g = new THREE.Group();
    g.visible = false;
    const total = this.app.stars;
    if (total >= 6) {
      // giant wishing star over the tree
      const star = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeStarShape(1.35, 0.58, 5), { depth: 0.25, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 2 }),
        new THREE.MeshStandardMaterial({ color: '#ffe17a', emissive: '#ffcf4e', emissiveIntensity: 1.4, roughness: 0.35 })
      );
      star.position.set(0, 7.4, 4.6);
      star.rotation.set(0.1, 0.3, 0.1);
      star.scale.setScalar(1.05);
      g.add(star);
      const light = new THREE.PointLight('#ffe59a', 18, 24, 1.8);
      light.position.set(0, 8, 4.6);
      g.add(light);
      // soft festival moon
      const moonTex = canvasTexture(256, 256, (ctx) => {
        const grd = ctx.createRadialGradient(128, 118, 8, 128, 128, 110);
        grd.addColorStop(0, '#fffbe8');
        grd.addColorStop(0.7, '#fff0bd');
        grd.addColorStop(0.82, '#f7dfa0');
        grd.addColorStop(1, 'rgba(255,248,210,0)');
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.1; ctx.fillStyle = '#9a8057';
        for (const [x, y, r] of [[104, 104, 14], [150, 140, 20], [118, 164, 9], [160, 96, 8]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      });
      const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 }));
      moon.position.set(16, 19, -26);
      moon.scale.set(5.5, 5.5, 1);
      g.add(moon);
      // bunting and balloons around the tree
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const post = new THREE.Group();
        const wood = new THREE.MeshStandardMaterial({ color: '#a77a50', roughness: 0.9 });
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.2, 5), wood);
        pole.position.y = 1.6;
        post.add(pole);
        post.position.set(Math.cos(a) * 6.8, 0, -3 + Math.sin(a) * 6.8);
        g.add(post);
        const balloon = makeBalloon({ color: ['#ff9fb9', '#ffd55c', '#9cdbef', '#b59dee', '#a8db85'][i], scale: 0.7 + (i % 2) * 0.2, seed: i + 2 });
        balloon.position.set(Math.cos(a) * 6.2, 0.3, -3 + Math.sin(a) * 6.2);
        g.add(balloon);
      }
      for (let i = 0; i < 3; i++) {
        const bunting = makeBunting({ length: 6.2, colors: ['#ffb4c6', '#ffd76a', '#9fd8ef', '#b9e18e'], seed: i + 3 });
        bunting.position.set(0, 4.2 + i * 0.5, -3 + i * 2.8);
        bunting.rotation.y = i * 0.4 - 0.4;
        g.add(bunting);
      }
      this.buildStarlightTable(g);
      this.clickables.push(this.makeHitSphere(-4.9, 1.2, 0.9, 1.7, { kind: 'starlight' }));
      this.scene.add(g);
      this.festivalDecor = g;
    }
    this.festivalDecor = g;
  }

  buildStarlightTable(parent) {
    const g = new THREE.Group();
    g.position.set(-4.9, 0, 0.9);
    const wood = new THREE.MeshStandardMaterial({ color: '#8b5d3e', roughness: 0.92 });
    const woodDark = new THREE.MeshStandardMaterial({ color: '#6f472e', roughness: 0.95 });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.14, 24), wood);
    top.position.y = 0.78;
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.76, 7), woodDark);
      leg.position.set(Math.cos(a) * 0.85, 0.38, Math.sin(a) * 0.85);
      g.add(leg);
    }
    const colors = ['#ffcf6b', '#ffb0c2', '#ffe39a', '#a9dcf2', '#c7a6ee', '#ffc58a'];
    this.starlightLanterns = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      const lantern = createLantern({ color: colors[i], scale: 0.32, cord: 0.14, glow: true });
      lantern.position.set(Math.cos(a) * 1.0, 1.08, Math.sin(a) * 1.0);
      g.add(lantern);
      this.starlightLanterns.push(lantern);
    }
    const signTex = canvasTexture(360, 140, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 243, 210, .95)';
      roundRect(ctx, 6, 6, w - 12, h - 12, 26);
      ctx.fill();
      ctx.strokeStyle = '#d8a24c';
      ctx.lineWidth = 5;
      roundRect(ctx, 6, 6, w - 12, h - 12, 26);
      ctx.stroke();
      ctx.fillStyle = '#8a5c2e';
      ctx.textAlign = 'center';
      ctx.font = '400 42px "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.fillText('星光灯会', w / 2, 66);
      ctx.fillStyle = '#b08a55';
      ctx.font = '400 19px "PingFang SC", sans-serif';
      ctx.fillText('翻开两盏 · 找到一对', w / 2, 104);
    });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 0.49),
      new THREE.MeshStandardMaterial({ map: signTex, transparent: true, roughness: 0.85, side: THREE.DoubleSide })
    );
    sign.position.set(0, 0.75, 1.02);
    sign.rotation.x = -0.32;
    g.add(sign);
    const labelTex = canvasTexture(520, 190, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 246, 220, .96)';
      roundRect(ctx, 8, 8, w - 16, h - 16, 44);
      ctx.fill();
      ctx.strokeStyle = '#d8a24c';
      ctx.lineWidth = 6;
      roundRect(ctx, 8, 8, w - 16, h - 16, 44);
      ctx.stroke();
      ctx.fillStyle = '#8a5c2e';
      ctx.textAlign = 'center';
      ctx.font = '400 54px "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.fillText('星光灯会', w / 2, 92);
      ctx.fillStyle = '#b08a55';
      ctx.font = '400 24px "PingFang SC", sans-serif';
      ctx.fillText('点一下 · 翻开两盏灯笼', w / 2, 140);
    });
    const floatSign = new THREE.Sprite(new THREE.SpriteMaterial({
      map: labelTex, transparent: true, depthWrite: false, toneMapped: false,
    }));
    floatSign.position.set(0, 2.05, 0);
    floatSign.scale.set(2.1, 0.77, 1);
    g.add(floatSign);
    this.starlightSign = floatSign;
    const light = new THREE.PointLight('#ffc978', 4.2, 7, 2);
    light.position.set(0, 1.5, 0);
    g.add(light);
    parent.add(g);
    this.starlightTable = g;
  }

  addFestivalLights() {
    if (this.festivalLight) return;
    this.festivalLight = new THREE.PointLight('#ffd88a', 30, 30, 1.7);
    this.festivalLight.position.set(0, 4.0, 5);
    this.scene.add(this.festivalLight);
    const plazaLight = new THREE.PointLight('#ffbfa0', 14, 18, 1.8);
    plazaLight.position.set(0, 2.2, 14);
    this.scene.add(plazaLight);
    this.festivalLight2 = plazaLight;
    this.festivalTimer = 0.6;
  }

  enableFestival({ announce = true } = {}) {
    this.festivalMode = true;
    this.targetPhase = 'night';
    this.app.save.festivalSeen = true;
    persistSave(this.app.save, true);
    if (this.festivalDecor) this.festivalDecor.visible = true;
    this.applyCrownIfNeeded();
    if (this.sky) this.sky.setPalette('night', 0.35);
    this.festivalTimer = 1.0;
    if (announce) {
      audio.sfx('fanfare');
      ui.confetti(90);
      this.sparkles.firework(new THREE.Vector3(-5, 10.5, 4), { count: 130, speed: 7, size: 0.75, life: 2.3 });
      this.sparkles.firework(new THREE.Vector3(5, 11.5, 1), { count: 100, speed: 6, size: 0.65, life: 2.1, colors: ['#ffd66a', '#ff9ebe', '#b4e38d', '#9ad9f2'] });
      this.addFestivalLights();
    }
    this.toast('星光派对开始啦！点一点天空，还能放烟花哦', '🌟', 4200);
  }

  applyCrownIfNeeded() {
    if (this.app.save.festivalSeen && !this.player.crown) {
      const crown = this.makeCrown();
      crown.position.set(0, 1.23, 0.2);
      this.player.visual.add(crown);
      this.player.crown = crown;
    }
  }

  makeCrown() {
    const g = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({ color: '#ffd45f', roughness: 0.35, metalness: 0.35, emissive: '#ffb52e', emissiveIntensity: 0.3 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.14, 12, 1, true), gold);
    band.position.y = 0;
    g.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 4), gold);
      point.position.set(Math.cos(a) * 0.22, 0.15, Math.sin(a) * 0.22);
      point.rotation.y = -a;
      g.add(point);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: ['#ff8fab', '#8ecdf0', '#b8e37d'][i], roughness: 0.2, emissive: '#fff', emissiveIntensity: 0.15 }));
      gem.position.set(Math.cos(a) * 0.23, 0, Math.sin(a) * 0.23);
      g.add(gem);
    }
    return g;
  }

  handleReturnFromGame() {
    const pending = this.app.pendingStar;
    this.app.pendingStar = null;
    this.pendingStar = pending;
    if (pending) {
      if (pending.isNew) {
        setTimeout(() => {
          if (!this.alive) return;
          this.sparkleUIProgress();
          ui.toast('获得了一颗新星星！', '⭐', 2400);
          const meta = GAMES[pending.gameId];
          ui.showGuide({
            key: meta.character,
            text: `${meta.characterName}说：谢谢你陪我玩！心愿树上又多了一盏小灯笼。`,
            speak: false, autoHide: 6, target: this.layer,
          });
          audio.sfx('sparkle');
        }, 900);
      } else {
        setTimeout(() => {
          if (!this.alive) return;
          ui.showGuide({ key: GAMES[pending.gameId].character, text: '欢迎回来！还想再玩一次吗？', speak: false, autoHide: 4, target: this.layer });
        }, 600);
      }
    }
    if (this.app.stars >= 6 && !this.app.save.festivalSeen && !this.festivalTriggered) {
      this.festivalTriggered = true;
      setTimeout(() => this.showFestivalCard(), pending?.isNew ? 2600 : 1400);
    } else if (this.app.stars >= 6 && this.app.save.festivalSeen) {
      this.festivalMode = true;
      if (this.festivalDecor) this.festivalDecor.visible = true;
      this.addFestivalLights();
    }
  }

  showFestivalCard() {
    if (!this.alive) return;
    this.app.save.festivalSeen = true;
    persistSave(this.app.save, true);
    this.festivalMode = true;
    this.targetPhase = 'night';
    if (this.festivalDecor) this.festivalDecor.visible = true;
    this.applyCrownIfNeeded();
    audio.sfx('fanfare');
    ui.confetti(100);
    this.sparkles.firework(new THREE.Vector3(-4, 15, -1), { count: 150, speed: 10, size: 0.9, life: 2.5 });
    const m = ui.modal(`
      <div style="text-align:center;position:relative">
        <div style="font-size:64px;line-height:1;filter:drop-shadow(0 6px 0 rgba(210,150,40,.25))">🌟</div>
        <div class="modal-kicker" style="margin-top:8px">ALL SIX STARS</div>
        <h2 style="font-family:var(--display);font-weight:400;font-size:42px;color:#5d8a43;letter-spacing:2px;margin:4px 0 8px">莉莉兰之星</h2>
        <p style="font-size:14px;line-height:1.8;color:#8b7663;max-width:390px;margin:0 auto">
          六位朋友都和你玩过啦！心愿树长出了一颗会发光的星星花，
          整座莉莉兰都变成了闪闪亮的星光派对。树下还摆着一桌小灯笼，等你来玩。
        </p>
        <div style="display:flex;justify-content:center;gap:3px;margin:18px 0 4px;flex-wrap:wrap">
          ${GAME_ORDER.map(id => `<div style="width:62px;height:62px;border-radius:50%;overflow:hidden;border:3px solid #ffe9a0;background:#fff;box-shadow:0 3px 0 rgba(180,120,30,.18)">
            <img src="${ui.portrait(GAMES[id].character)}" style="width:100%;height:100%;object-fit:cover;transform:scale(1.15) translateY(4%)">
          </div>`).join('')}
        </div>
        <div style="font-size:11px;color:#b09a7d;letter-spacing:1px">点点戴上了星光小皇冠</div>
        <div class="modal-actions" style="margin-top:18px">
          <button class="btn ghost small" data-festival-close>去树下许个愿</button>
          <button class="btn green" data-festival-starlight>🏮 去星光灯会</button>
        </div>
      </div>
    `, { className: 'narrow', closable: true, target: this.layer, onClose: () => {
      if (!this.festivalMode) this.enableFestival({ announce: false });
    } });
    m.card.querySelector('[data-festival-close]').addEventListener('click', () => {
      m.close();
    });
    m.card.querySelector('[data-festival-starlight]').addEventListener('click', () => {
      m.close();
      audio.sfx('chime', { freq: 760 });
      setTimeout(() => this.app.launchGame('starlight'), 320);
    });
  }

  sparkleUIProgress() {
    const progress = this.layer?.querySelector('.hub-progress');
    if (!progress) return;
    progress.classList.remove('new-star');
    void progress.offsetWidth;
    progress.classList.add('new-star');
  }

  buildHUD() {
    const total = this.app.stars;
    const layer = ui.newScreen();
    this.layer = layer;
    this.layer.innerHTML = `
      <div class="hub-topbar">
        <div class="brand no-catch">${LEAFMARK}<span class="brand-text"><b>莉莉兰</b><span>LILY LAND</span></span></div>
        <div class="hud-actions">
          ${ui.roundBtn('map', '乐园地图', 'data-map')}
          ${ui.roundBtn('book', '收藏册', 'data-collection')}
          ${ui.roundBtn('sound', '声音', 'data-sound-toggle')}
          ${ui.roundBtn('expand', '全屏', 'data-fullscreen')}
          ${ui.roundBtn('settings', '设置', 'data-settings')}
        </div>
      </div>
      <button class="hub-progress" data-progress aria-label="星光进度，打开地图">
        <span class="progress-faces">${GAME_ORDER.map(id => `<span class="pf ${this.app.save.stars[id] ? 'done' : ''}"><img src="${ui.portrait(GAMES[id].character)}" alt="${GAMES[id].characterName}"></span>`).join('')}</span>
        <span class="progress-star">${starSvg()}<b>${total}</b><span>/6</span></span>
      </button>
      <div class="interact-prompt" data-interact>
        <span class="ip-portrait"><img src="${ui.portrait('dian')}" alt=""></span>
        <span class="ip-text"><b>和点点一起玩</b><span>一起玩个小游戏</span></span>
        <span class="ip-go">${icon('arrow')}</span>
      </div>
    `;
    layer.querySelector('[data-map]').addEventListener('click', () => { audio.sfx('tap'); openMap(this.app); });
    layer.querySelector('[data-collection]').addEventListener('click', () => { audio.sfx('tap'); openCollection(this.app); });
    layer.querySelector('[data-fullscreen]')?.addEventListener('click', () => {
      audio.sfx('tap');
      ui.toggleFullscreen();
    });
    layer.querySelector('[data-settings]').addEventListener('click', () => { audio.sfx('tap'); openSettings(this.app); });
    layer.querySelector('[data-progress]').addEventListener('click', () => { audio.sfx('tap'); openMap(this.app); });
    layer.querySelector('[data-interact]').addEventListener('click', () => {
      if (this.nearZone) this.launchZone(this.nearZone.id);
    });
    ui.bindSoundButtons(layer);
    // Warm the hub's narration clips (welcome + star lines) in the background.
    audio.preloadNarration(narrationTextsFor('hub'));

    if (this.intro) {
      ui.showGuide({
        key: 'dian',
        text: '哇！这里就是莉莉兰！我是点点，今天由我带你逛花园。点一下草地，我就会走过去；走到朋友身边，就能一起玩啦。',
        speak: true, autoHide: 0, target: layer,
      });
      ui.handHint(layer, { x: '50%', y: '68%', label: '点一点草地' });
    } else if (!this.pendingStar) {
      setTimeout(() => {
        if (!this.alive) return;
        ui.showGuide({
          key: 'dian',
          text: '欢迎回到莉莉兰！今天想先去找哪位朋友玩？也可以点右上角的地图，直接飞过去哦。',
          speak: false, autoHide: 7, target: this.layer,
        });
      }, 1000);
    }
  }

  /* ---------- interaction ---------- */

  setTarget(point, { queuedZone = null } = {}) {
    const dist = Math.hypot(point.x, point.z);
    if (dist > 22.0) {
      const k = 22.0 / dist;
      point.x *= k;
      point.z *= k;
    }
    this.moveTarget = point.clone();
    this.queuedZone = queuedZone;
    this.player.setWalking(true, 1);
    this.walked = true;
    ui.removeHand();
    const m = this.moveMarker;
    m.position.set(point.x, 0.05, point.z);
    m.userData.t = 0;
    m.userData.ring.material.opacity = 0.75;
    m.userData.star.material.opacity = 0.8;
    m.visible = true;
  }

  launchZone(id) {
    if (this.launching) return;
    this.launching = true;
    const zone = this.zones.find(z => z.id === id);
    if (zone) {
      if (zone.character) {
        zone.character.playEmote('jump');
        this.hearts.pop(zone.character.group.position.clone().add(new THREE.Vector3(0, zone.character.height + 0.2, 0)), 2);
      }
      this.sparkles.burst(new THREE.Vector3(zone.anchor.x, 1.0, zone.anchor.z), { count: 20, colors: ['#ffe18a', '#fff7d0', zone.meta.color], speed: 2.3, upward: 2.5, size: 0.55, life: 0.9 });
    }
    audio.sfx('sparkle');
    this.keys.clear();
    this.moveTarget = null;
    ui.hideGuide();
    setTimeout(() => this.app.launchGame(id), 240);
  }

  handleZoneClick(id) {
    const zone = this.zones.find(z => z.id === id);
    if (!zone) return;
    const d = Math.hypot(this.player.group.position.x - zone.anchor.x, this.player.group.position.z - zone.anchor.z);
    if (d < 4.2) {
      this.launchZone(id);
    } else {
      const dir = new THREE.Vector3(zone.anchor.x - this.player.group.position.x, 0, zone.anchor.z - this.player.group.position.z).normalize();
      const target = zone.anchor.clone().addScaledVector(dir, -2.2);
      this.setTarget(target, { queuedZone: id });
      ui.toast(`正在去找${zone.meta.characterName}…`, '👣', 1600);
      audio.sfx('tap');
    }
  }

  splashPond(point) {
    const p = point.clone();
    p.y = 0.2;
    this.sparkles.burst(p, { count: 20, colors: ['#d9fbff', '#7fd6ec', '#ffffff'], speed: 1.8, upward: 2.6, gravity: 4.2, size: 0.42, life: 0.85, spread: 1.2, radius: 0.4 });
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.45, 32),
      new THREE.MeshBasicMaterial({ color: '#e6fdff', transparent: true, opacity: 0.75, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(p.x, 0.12, p.z);
    this.scene.add(ripple);
    this.ripples = this.ripples || [];
    this.ripples.push({ mesh: ripple, life: 0.9 });
    audio.sfx('splash');
  }

  launchFirework(point = null) {
    const p = point || new THREE.Vector3((Math.random() - 0.5) * 16, 8.5 + Math.random() * 4.5, 2 + (Math.random() - 0.5) * 8);
    this.sparkles.firework(p, {
      count: 100 + Math.floor(Math.random() * 40), speed: 7 + Math.random() * 3,
      size: 0.75, life: 2.2, colors: ['#ffd76a', '#ff9fbe', '#a9dcf2', '#c2a5f0', '#bce88b'],
    });
    audio.sfx('firework');
    this.app.save.lastFirework = Date.now();
  }

  onPointerDown(p) {
    if (this.busy || this.launching) return;
    this.raycaster.setFromCamera(p.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickables, false);
    if (hits.length) {
      const h = hits[0].object.userData;
      if (h.kind === 'zone') { this.handleZoneClick(h.id); return; }
      if (h.kind === 'starlight') {
        if (this.launching) return;
        this.launching = true;
        this.keys.clear();
        this.moveTarget = null;
        ui.hideGuide();
        audio.sfx('chime', { freq: 760 });
        this.sparkles.burst(new THREE.Vector3(-4.9, 1.4, 0.9), {
          count: 30, colors: ['#ffe9a0', '#ffb7c6', '#fff6c8'], speed: 2, upward: 2.6, size: 0.5, life: 1.2,
        });
        setTimeout(() => this.app.launchGame('starlight'), 240);
        return;
      }
      if (h.kind === 'tree') {
        if (this.festivalMode) this.launchFirework(new THREE.Vector3((Math.random() - 0.5) * 12, 9 + Math.random() * 4, 3));
        else {
          this.sparkles.burst(new THREE.Vector3(0, 2.2, -1.5), { count: 24, colors: ['#ffe9a0', '#ffb7c6', '#c4f0a2'], speed: 2, upward: 3, size: 0.5, life: 1.2 });
          audio.sfx('chime', { freq: 660 });
          if (!this.treeHinted) {
            this.treeHinted = true;
            ui.toast('心愿树会记住每一次勇敢的尝试', '🌳', 2600);
          }
        }
        return;
      }
      if (h.kind === 'pond') {
        const point = new THREE.Vector3();
        this.raycaster.ray.intersectPlane(this.groundPlane, point);
        this.splashPond(point);
        return;
      }
      if (h.kind === 'garden') {
        const d = Math.hypot(this.player.group.position.x - 12.5, this.player.group.position.z - 15.2);
        if (d < 5) this.launchZone('build');
        else this.setTarget(new THREE.Vector3(12.5, 0, 15.2), { queuedZone: 'build' });
        return;
      }
    }
    const point = new THREE.Vector3();
    const hit = this.raycaster.ray.intersectPlane(this.groundPlane, point);
    if (!hit) return;
    if (point.x * point.x + point.z * point.z > 23.5 * 23.5) {
      if (this.festivalMode) this.launchFirework(new THREE.Vector3((Math.random() - 0.5) * 14, 9 + Math.random() * 4, 3));
      return;
    }
    this.queuedZone = null;
    this.setTarget(point);
    audio.sfx('step');
  }

  onPointerMove(p) {
    if (this.busy) return;
    this.raycaster.setFromCamera(p.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickables, false);
    const canvas = this.app.renderer.domElement;
    if (hits.length && !this.launching) {
      if (!this.hovering) {
        this.hovering = true;
        canvas.style.cursor = 'pointer';
      }
    } else if (this.hovering) {
      this.hovering = false;
      canvas.style.cursor = 'default';
    }
  }

  onKeyDown(e) {
    if (this.busy || this.launching) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
      this.keys.add(e.key.toLowerCase());
      this.moveTarget = null;
      this.queuedZone = null;
      ui.removeHand();
    }
    if (e.key === ' ' || e.key === 'Enter') {
      if (this.nearZone) this.launchZone(this.nearZone.id);
      else {
        this.player.playEmote('jump');
        audio.sfx('boing');
      }
    }
  }

  onKeyUp(e) {
    this.keys.delete(e.key.toLowerCase());
  }

  onEscape() {
    if (this.launching) return;
    openMap(this.app);
  }

  onPause() {
    this.keys.clear();
  }

  updateInteractPrompt() {
    if (!this.layer) return;
    const prompt = this.layer.querySelector('[data-interact]');
    if (!prompt) return;
    if (!this.nearZone || this.launching) {
      prompt.classList.remove('show');
      return;
    }
    const meta = this.nearZone.meta;
    prompt.querySelector('.ip-portrait img').src = ui.portrait(meta.character);
    prompt.querySelector('.ip-text b').textContent = this.app.save.stars[meta.id] ? `再和${meta.characterName}玩一次` : `和${meta.characterName}一起玩`;
    prompt.querySelector('.ip-text span').textContent = this.app.save.stars[meta.id] ? '还可以玩得更开心' : meta.short;
    prompt.classList.add('show');
  }

  resize() {
    if (!this.camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const narrow = w / h < 0.9;
    this.camera.aspect = w / h;
    this.camera.fov = narrow ? 50 : 44;
    this.cameraOffset.set(0, narrow ? 16.2 : 13.5, narrow ? 25.0 : 23);
    this.camera.updateProjectionMatrix();
    if (this.sparkles) this.sparkles.setPixelRatio(this.app.pixelRatio);
    if (this.miniGarden) this.miniGarden.group.position.set(12.5, 0, 15.2);
  }

  update(dt, elapsed) {
    if (!this.alive) return;
    this.time += dt;
    const p = this.player;
    const pos = p.group.position;

    // keyboard movement
    const dir = new THREE.Vector3();
    if (this.keys.size && !this.launching) {
      if (this.keys.has('arrowup') || this.keys.has('w')) dir.z -= 1;
      if (this.keys.has('arrowdown') || this.keys.has('s')) dir.z += 1;
      if (this.keys.has('arrowleft') || this.keys.has('a')) dir.x -= 1;
      if (this.keys.has('arrowright') || this.keys.has('d')) dir.x += 1;
    }
    let moving = false;
    let moveDir = null;
    if (dir.lengthSq() > 0) {
      dir.normalize();
      moveDir = dir;
      moving = true;
    } else if (this.moveTarget && !this.launching) {
      const to = this.moveTarget.clone().sub(pos);
      to.y = 0;
      const dist = to.length();
      if (dist > 0.15) {
        moveDir = to.normalize();
        moving = true;
      } else {
        this.moveTarget = null;
      }
    }
    if (moving && moveDir) {
      const sp = 5.3;
      const step = Math.min(sp * dt, this.moveTarget ? this.moveTarget.distanceTo(pos) : Infinity);
      pos.addScaledVector(moveDir, step);
      // slide around obstacles
      for (const o of this.obstacles) {
        const dx = pos.x - o.x;
        const dz = pos.z - o.z;
        const d = Math.hypot(dx, dz);
        const min = o.r + 0.35;
        if (d < min && d > 0.0001) {
          const push = (min - d);
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
        }
      }
      const distFromCenter = Math.hypot(pos.x, pos.z);
      if (distFromCenter > 22.3) {
        pos.x *= 22.3 / distFromCenter;
        pos.z *= 22.3 / distFromCenter;
      }
      // turn toward motion
      const targetYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetYaw - p.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.group.rotation.y += diff * Math.min(1, dt * 11);
      p.setWalking(true, 1);
      this.footTimer -= dt;
      this.sparkTimer -= dt;
      if (this.footTimer <= 0) {
        this.footTimer = 0.31;
        audio.sfx('step');
      }
      if (this.sparkTimer <= 0) {
        this.sparkTimer = 0.11;
        this.sparkles.trail(new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.5, 0.06, pos.z + 0.3), {
          color: Math.random() > 0.5 ? '#ffe99f' : '#ffc6d8', size: 0.32, life: 0.55,
        });
      }
      // arrived at a queued zone?
      if (this.moveTarget && this.moveTarget.distanceTo(pos) < 0.35) {
        this.moveTarget = null;
        if (this.queuedZone) {
          const zid = this.queuedZone;
          this.queuedZone = null;
          setTimeout(() => { if (this.alive && !this.launching) this.launchZone(zid); }, 320);
        }
      }
    } else {
      if (p.walking) p.setWalking(false);
    }
    this.playerGlow.position.set(pos.x, 0.04, pos.z);
    p.update(dt, elapsed);
    this.playerGlow.material.opacity = 0.1 + Math.sin(elapsed * 2.1) * 0.035 + (this.sky.current.night || 0) * 0.08;

    // characters
    for (const ch of this.characters) {
      ch.update(dt, elapsed + ch.height);
      const dx = p.group.position.x - ch.group.position.x;
      const dz = p.group.position.z - ch.group.position.z;
      const d = Math.hypot(dx, dz);
      const desired = d < 7 ? Math.atan2(dx, dz) : 0.03 * Math.sin(elapsed * 0.4 + ch.height * 3);
      let diff = desired - ch.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ch.group.rotation.y += diff * Math.min(1, dt * 3.2);
      if (d < 4.3 && !this.greetedChars.has(ch.key) && !this.launching) {
        this.greetedChars.add(ch.key);
        ch.playEmote('wave');
        this.hearts.pop(ch.group.position.clone().add(new THREE.Vector3(0, ch.height + 0.4, 0)), 1);
      }
    }

    // badges bob
    for (const z of this.zones) {
      if (!z.badge) continue;
      z.badge.position.y = z.badge.userData.baseY + Math.sin(elapsed * 2 + z.badge.userData.phase) * 0.13;
      z.badge.userData.glow.material.opacity = 0.2 + Math.sin(elapsed * 1.7 + z.badge.userData.phase) * 0.08;
    }

    // near zone
    let nearest = null;
    let nearDist = 4.0;
    for (const z of this.zones) {
      const d = Math.hypot(pos.x - z.anchor.x, pos.z - z.anchor.z);
      if (d < nearDist) { nearDist = d; nearest = z; }
      z.ring.update(elapsed, d < 4.0);
    }
    if (nearest !== this.nearZone) {
      this.nearZone = nearest;
      this.updateInteractPrompt();
      if (nearest) {
        ui.removeHand();
        if (nearest.character) nearest.character.playEmote('wave');
        audio.sfx('tap');
      } else {
        this.updateInteractPrompt();
      }
    }

    // camera
    const focusTarget = new THREE.Vector3(pos.x, 1.2, pos.z);
    this.camFocus.lerp(focusTarget, Math.min(1, dt * 4.2));
    const nearTree = Math.hypot(pos.x, pos.z + 3) < 9.5 && pos.z < 1.5;
    this.camLift += ((nearTree ? 5.2 : 0) - this.camLift) * Math.min(1, dt * 1.8);
    const desiredPos = this.camFocus.clone().add(this.cameraOffset);
    desiredPos.y += this.camLift;
    desiredPos.x += Math.sin(elapsed * 0.22) * 0.28;
    if (this.introCamera > 0) {
      this.introCamera -= dt;
      this.camera.position.lerp(desiredPos, Math.min(1, dt * (this.intro ? 1.2 : 2.2)));
    } else {
      this.camera.position.lerp(desiredPos, Math.min(1, dt * 3.4));
    }
    const lookAt = this.camFocus.clone().add(new THREE.Vector3(0, 0.9, -3.6));
    this.camera.lookAt(lookAt.x, lookAt.y, lookAt.z);

    // environment
    this.sky.update(dt, elapsed);
    this.grass.update(elapsed);
    this.flowers.update(elapsed);
    this.butterflies.update(dt, elapsed);
    this.pollen.update(elapsed);
    this.fireflies.update(elapsed);
    this.petals.update(dt, elapsed);
    this.island.update(dt, elapsed);
    this.pond.update(elapsed);
    this.tree.update(dt);
    this.sparkles.update(dt);
    this.hearts.update(dt);
    this.miniGarden.update(elapsed);
    if (this.festivalMode && this.starlightLanterns) {
      this.starlightLanterns.forEach((lantern, i) => {
        if (lantern.userData.bodyMat) lantern.userData.bodyMat.emissiveIntensity = 0.55 + Math.sin(elapsed * 2 + i * 1.1) * 0.16;
      });
      if (this.starlightSign) this.starlightSign.position.y = 2.05 + Math.sin(elapsed * 1.6) * 0.07;
    }
    for (const z of this.zones) {
      for (const fn of z.updaters) fn(elapsed);
    }

    // palette smooth transition
    this.paletteTimer -= dt;
    if (this.paletteTimer <= 0) {
      this.paletteTimer = 0.18;
      this.sky.setPalette(this.festivalMode ? 'night' : this.targetPhase, 0.05);
      this.lights.apply(this.sky.current, 0.4);
    }
    const night = this.sky.current.night || 0;
    this.fireflies.setIntensity(0.25 + night * 0.85);
    this.tree.setNight(night);

    // path lanterns
    for (const l of this.pathLanterns) {
      l.lantern.rotation.z = Math.sin(elapsed * 0.8 + l.baseY * 3) * 0.04;
    }

    // move marker
    if (this.moveMarker.visible) {
      const md = this.moveMarker.userData;
      if (md.t < 1) {
        md.t += dt * 1.8;
        md.ring.scale.setScalar(1 + md.t * 0.7);
        md.ring.material.opacity = 0.7 * (1 - md.t);
        md.star.material.opacity = 0.8 * (1 - md.t);
        md.star.rotation.z += dt;
        if (md.t >= 1) this.moveMarker.visible = false;
      }
    }
    // ripples
    if (this.ripples) {
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.life -= dt;
        r.mesh.scale.setScalar(1 + (0.9 - r.life) * 1.6);
        r.mesh.material.opacity = Math.max(0, r.life / 0.9) * 0.7;
        if (r.life <= 0) {
          this.scene.remove(r.mesh);
          r.mesh.geometry.dispose();
          r.mesh.material.dispose();
          this.ripples.splice(i, 1);
        }
      }
    }

    // festival fireworks
    if (this.festivalMode) {
      this.festivalTimer -= dt;
      if (this.festivalTimer <= 0) {
        this.festivalTimer = 3.6 + Math.random() * 2.8;
        this.launchFirework();
      }
    }
  }

  toast(html, ic = '✦', dur = 2800) {
    ui.toast(html, ic, dur);
  }

  dispose() {
    this.alive = false;
    ui.hideGuide();
    ui.removeHand();
    const geos = new Set();
    const mats = new Set();
    const texs = new Set();
    this.scene?.traverse((obj) => {
      if (obj.geometry) geos.add(obj.geometry);
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        list.forEach((m) => {
          mats.add(m);
          if (m.map) texs.add(m.map);
          if (m.uniforms) Object.values(m.uniforms).forEach(u => { if (u.value?.isTexture) texs.add(u.value); });
        });
      }
    });
    texs.forEach(t => { try { t.dispose(); } catch (e) { /* ignore */ } });
    mats.forEach(m => { try { m.dispose(); } catch (e) { /* ignore */ } });
    geos.forEach(g => { try { g.dispose(); } catch (e) { /* ignore */ } });
    this.characters.forEach(ch => { try { ch.dispose(); } catch (e) { /* ignore */ } });
    try { this.sparkles?.dispose(); } catch (e) { /* ignore */ }
    try { this.hearts?.dispose?.(); } catch (e) { /* ignore */ }
    this.scene = null;
    this.layer = null;
    GLOW_TEX = null;
  }
}
