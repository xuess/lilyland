import * as THREE from 'three';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { icon, LEAFMARK, starSvg } from '../core/icons.js';
import { CHARACTERS, createCharacter } from '../core/characters.js';
import {
  createSky, createLights, createIsland, createGrassField, createFlowerField,
  createPollen, createButterflies, createFallingPetals, makeHeroFlower, makeMergedFlower, makeMushroom,
  makeRock, makeBalloon, mulberry32, createFireflies, createClouds,
} from '../core/scenery.js';
import { openSettings, openCollection, openParentTips } from './overlays.js';

function toggleFullscreen() {
  ui.toggleFullscreen();
}

export class TitleScreen {
  constructor(app) {
    this.app = app;
    this.scene = null;
    this.camera = null;
    this.characters = [];
    this.bloomStrength = 0.46;
    this.bloomRadius = 0.6;
    this.bloomThreshold = 0.8;
    this.pointer = new THREE.Vector2();
    this.pointerTarget = new THREE.Vector2();
    this.baseCameraPos = new THREE.Vector3();
    this.cameraTarget = new THREE.Vector3();
    this.time = 0;
    this.waveTimer = 2.6;
    this.started = false;
    this.layoutNarrow = false;
  }

  async enter() {
    const scene = new THREE.Scene();
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 500);
    this.camera.position.set(0.4, 3.2, 10.8);
    this.camera.lookAt(0, 1.55, 0);

    this.sky = createSky(scene, { phase: 'day', clouds: 12 });
    this.lights = createLights(scene, { shadow: true, shadowSize: (navigator.maxTouchPoints || 0) > 0 ? 1024 : 2048 });
    this.lights.apply(this.sky.current, 1);
    this.sky.setPalette('day', 1);

    const nearClouds = createClouds(5, { radius: 33, y: 6.5, seed: 17 });
    nearClouds.group.children.forEach((c, i) => {
      if (i < 3) {
        c.visible = true;
        c.position.set([-10, 9.5, 0][i], [4.2, 5.1, 7.2][i], [-13, -16, -22][i]);
        const s = [17, 20, 15][i];
        c.scale.set(s, s * 0.46, 1);
        c.material.opacity = 0.5;
        c.userData.baseX = c.position.x;
        c.userData.baseZ = c.position.z;
      } else if (c.position.z > -4) {
        c.visible = false;
      } else {
        c.material.opacity = 0.35;
      }
    });
    scene.add(nearClouds.group);
    this.nearClouds = nearClouds;

    this.island = createIsland({ radius: 13, seed: 21 });
    scene.add(this.island.group);

    // a pale path toward the friends
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#e8d7b1', roughness: 0.9 });
    for (let i = 0; i < 9; i++) {
      const z = 5.2 - i * 0.62;
      const x = Math.sin(i * 0.7) * 0.55;
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.4 + (i % 3) * 0.1, 0.45, 0.09, 12), stoneMat);
      stone.position.set(x, 0.025, z);
      stone.scale.z = 0.8;
      stone.rotation.y = i * 0.5;
      stone.receiveShadow = true;
      scene.add(stone);
    }

    this.characters = [];
    const order = ['juan', 'tian', 'shan', 'fen', 'dian', 'mei'];
    for (const key of order) {
      const ch = createCharacter(key, { scale: 1.4 });
      ch.group.position.set(0, 0, 0);
      if (key === 'dian') ch.scaleBoost = 1.08;
      scene.add(ch.group);
      this.characters.push(ch);
    }
    this.order = order;
    this.layoutCharacters(true);

    // giant framing flowers
    const flowerSpecs = [
      [-6.7, 0.4, -1.4, '#ffd06a', '#ffb84d', 2.3],
      [6.5, 0.2, -1.0, '#ff9fba', '#ffd76a', 2.1],
      [-7.4, -0.4, 1.7, '#bda7ef', '#ffe27a', 1.6],
      [7.2, -0.3, 2.0, '#9edbe3', '#ffe27a', 1.75],
    ];
    for (const [x, y, z, c, cc, h] of flowerSpecs) {
      const f = makeMergedFlower({ color: c, center: cc, height: h, petals: 8, stem: '#6da853', scale: 1.05, seed: x + 3 });
      f.position.set(x, 0, z);
      f.rotation.y = x > 0 ? -0.4 : 0.4;
      scene.add(f);
    }
    // low flower bed behind the characters
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const a = (i / 16) * Math.PI * 1.6 + Math.PI * 0.2;
      const r = 5.9 + Math.sin(i * 2.3) * 0.9;
      const x = Math.cos(a) * r * 1.25;
      const z = Math.sin(a) * r * 0.75 - 1.0;
      const f = makeMergedFlower({
        color: ['#ffadc6', '#ffd772', '#bca6ed', '#9bdaed', '#fff2d1'][i % 5],
        center: '#ffdf73', height: 0.55 + (i % 3) * 0.16, petals: 6, scale: 0.55, seed: i + 11,
      });
      f.position.set(x, 0, z);
      scene.add(f);
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.35;
      const m = makeMushroom({
        cap: ['#f47e8b', '#f4c65a', '#b59ce8'][i % 3], scale: 0.5 + (i % 2) * 0.2, seed: i + 30,
      });
      m.position.set(Math.cos(a) * 8.3, 0, Math.sin(a) * 6.4 - 0.7);
      scene.add(m);
    }
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 8 + Math.random() * 3;
      const rock = makeRock({ color: '#a89987', scale: 0.27 + Math.random() * 0.35, seed: i });
      rock.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r);
      scene.add(rock);
    }

    this.grass = createGrassField({
      count: 1200, radius: 12.4, seed: 23, y: 0.012,
      exclusions: [
        { x: 0, z: 1.2, r: 5.6 },
        ...flowerSpecs.map(([x, z]) => ({ x, z, r: 1.0 })),
      ],
    });
    scene.add(this.grass.mesh);
    this.flowers = createFlowerField({
      count: 110, radius: 12, seed: 24, y: 0.02,
      exclusions: [{ x: 0, z: 1.5, r: 6.2 }],
    });
    scene.add(this.flowers.group);

    this.butterflies = createButterflies({ count: 7, radius: 8, center: [0, 2, 0], seed: 14, scale: 0.4 });
    scene.add(this.butterflies.group);
    this.pollen = createPollen({ count: 90, bounds: { x: 12, y: 5, z: 10 }, center: [0, 0, 0], seed: 12, size: 0.8 });
    scene.add(this.pollen.points);
    this.fireflies = createFireflies({ count: 34, bounds: { x: 9, y: 4, z: 7 }, center: [0, 1.2, 0], seed: 16, size: 1.1, intensity: 0.7 });
    scene.add(this.fireflies.points);
    this.petals = createFallingPetals({ count: 24, bounds: { x: 13, y: 9, z: 11 }, seed: 5 });
    scene.add(this.petals.mesh);

    // balloons
    const balloonColors = ['#ff9eba', '#ffd45e', '#9cdcf0', '#b7a2ef'];
    for (let i = 0; i < 4; i++) {
      const b = makeBalloon({ color: balloonColors[i], scale: 0.72 + i * 0.1, seed: i });
      b.position.set(8.2 + (i % 2) * 1.1, 3.4 + i * 0.32, -7.5 - i * 0.4);
      scene.add(b);
      this.balloons = this.balloons || [];
      this.balloons.push({ obj: b, phase: i * 1.3, baseY: b.position.y });
    }

    // floating islets in the distance
    this.islets = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const r = 1.6 + i * 0.5;
      const isle = new THREE.Group();
      const top = new THREE.Mesh(
        new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: '#8bc569', roughness: 1 })
      );
      top.scale.y = 0.28;
      isle.add(top);
      const rock = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.92, r * 1.4, 9),
        new THREE.MeshStandardMaterial({ color: '#9b826b', roughness: 1 })
      );
      rock.rotation.x = Math.PI;
      rock.position.y = -r * 0.6;
      isle.add(rock);
      const flower = makeMergedFlower({ color: '#ffb3c9', height: 0.6, petals: 6, scale: 0.6, seed: i + 17 });
      flower.position.set(0.3, 0.1, 0.1);
      isle.add(flower);
      const a = (i / 4) * Math.PI * 2 + 0.4;
      isle.position.set(Math.cos(a) * (30 + i * 4), 5 + (i % 2) * 2.8, Math.sin(a) * (36 + i * 5));
      isle.scale.setScalar(0.62 + i * 0.1);
      this.islets.add(isle);
    }
    scene.add(this.islets);

    this.buildUI();

    this.resize();
    this.waveTimer = 2.2;
    this.characterTimer = 0;
  }

  layoutCharacters(initial = false) {
    const narrow = window.innerWidth / window.innerHeight < 1.05;
    this.layoutNarrow = narrow;
    if (narrow) {
      const positions = {
        juan: [-2.0, -1.35, -1.0], tian: [0, -0.2, -1.5], shan: [2.05, -0.4, -1.2],
        fen: [-1.3, 0.65, 0.5], dian: [0.6, 0.0, 0.8], mei: [2.45, 1.4, 0.25],
      };
      this.order.forEach((key) => {
        const ch = this.characters.find(c => c.key === key);
        if (!ch) return;
        const p = positions[key];
        ch.group.position.set(p[0], 0, p[2]);
        ch.group.scale.setScalar(1.18 * (key === 'dian' ? 1.08 : 1));
        ch.group.rotation.y = key === 'dian' ? -0.05 : 0.05;
      });
    } else {
      const xs = [-3.9, -2.35, -0.8, 0.8, 2.35, 3.9];
      const zs = [0.1, -0.3, 0.15, -0.25, 0.1, -0.05];
      const order = this.order;
      order.forEach((key, i) => {
        const ch = this.characters.find(c => c.key === key);
        if (!ch) return;
        ch.group.position.set(xs[i], 0, zs[i]);
        ch.group.scale.setScalar(1.36 * (key === 'dian' ? 1.06 : 1));
        ch.group.rotation.y = 0;
      });
    }
  }

  buildUI() {
    const save = this.app.save;
    const stars = this.app.stars;
    const hasProgress = stars > 0;
    const visited = !!save.seenIntro;
    const label = stars >= 6 ? '回到星光乐园' : (hasProgress || visited) ? '继续我的探险' : '开始探险';
    const layer = ui.newScreen();
    layer.classList.add('title-screen');
    layer.innerHTML = `
      <div class="title-topbar">
        <div class="title-mini-brand">${LEAFMARK}<span>莉莉兰 · LILY LAND</span></div>
        <div class="title-actions">
          ${ui.roundBtn('sound', '声音', 'data-sound-toggle', { size: 'sm' })}
          ${ui.roundBtn('expand', '全屏', 'data-fullscreen', { size: 'sm' })}
          ${ui.roundBtn('settings', '设置', 'data-settings', { size: 'sm' })}
        </div>
      </div>
      <div class="title-center">
        <div class="logo-wrap">
          <div class="logo-kicker">WELCOME TO LILY LAND</div>
          <h1 class="logo-main">莉莉<span class="accent">兰</span><span class="logo-flower">✿</span></h1>
          <div class="logo-sub"><span class="dots">✦</span> 梦幻儿童乐园 <span class="dots">✦</span></div>
          <div class="logo-tag">和六只小虫虫一起，把想象种成花园</div>
        </div>
      </div>
      <div class="title-bottom">
        <button class="btn title-start" data-start>${icon('play')} ${label}</button>
        <div class="title-subactions">
          ${hasProgress ? `<span class="title-pill">${starSvg()}<b>${stars}</b> / 6 颗星星</span>` : visited ? '<span class="title-pill">🌿 欢迎回到莉莉兰</span>' : '<span class="title-pill">🌱 第一次来到莉莉兰</span>'}
          <button class="title-pill" data-collection>${icon('book')} 收藏册</button>
          <button class="title-pill" data-parents>${icon('heart')} 家长小贴士</button>
        </div>
        <div class="title-footnote">轻点开始 · 没有广告 · 没有内购 · 只保存快乐的回忆</div>
      </div>
      <div class="title-version">LILY LAND · A LITTLE GARDEN OF WONDER</div>
    `;
    this.layer = layer;
    layer.querySelector('[data-start]').addEventListener('click', () => {
      if (this.started) return;
      this.started = true;
      audio.unlock();
      audio.sfx('whoosh');
      const btn = layer.querySelector('[data-start]');
      btn.disabled = true;
      btn.innerHTML = `${icon('play')} 正在穿过花丛…`;
      setTimeout(() => this.app.startJourney(), 220);
    });
    layer.querySelector('[data-fullscreen]')?.addEventListener('click', () => toggleFullscreen());
    layer.querySelector('[data-settings]').addEventListener('click', () => openSettings(this.app));
    layer.querySelector('[data-collection]')?.addEventListener('click', () => openCollection(this.app));
    layer.querySelector('[data-parents]')?.addEventListener('click', () => openParentTips());
    ui.bindSoundButtons(layer);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!this.camera) return;
    this.camera.aspect = w / h;
    const aspect = w / h;
    const narrow = aspect < 1.05;
    const targetY = narrow ? 1.35 : 1.12;
    const distance = narrow ? 21.0 : 14.6;
    this.baseCameraPos.set(narrow ? 0 : 0.2, narrow ? 8.2 : 5.55, distance);
    this.cameraTarget.set(0, targetY, narrow ? -0.4 : 0.2);
    this.camera.position.copy(this.baseCameraPos);
    this.camera.lookAt(this.cameraTarget);
    this.camera.fov = narrow ? 33 : 33;
    this.camera.updateProjectionMatrix();
    if (this.characters.length) this.layoutCharacters();
  }

  onPointerMove(p) {
    this.pointerTarget.set(p.ndc.x, p.ndc.y);
  }

  update(dt, elapsed) {
    this.time += dt;
    this.pointer.lerp(this.pointerTarget, Math.min(1, dt * 2.2));
    this.characters.forEach((ch, i) => {
      ch.update(dt, elapsed + i * 0.7);
      ch.group.position.y = 0;
    });
    this.grass?.update(elapsed);
    this.flowers?.update(elapsed);
    this.butterflies?.update(dt, elapsed);
    this.pollen?.update(elapsed);
    this.fireflies?.update(elapsed);
    this.petals?.update(dt, elapsed);
    this.island?.update(dt, elapsed);
    this.sky?.update(dt, elapsed);
    this.sky?.setPalette('day', 0.008);
    this.lights?.apply(this.sky.current, Math.min(1, dt * 0.8));
    if (this.balloons) {
      this.balloons.forEach((b, i) => {
        b.obj.position.y = b.baseY + Math.sin(elapsed * 0.55 + b.phase) * 0.18;
        b.obj.rotation.z = Math.sin(elapsed * 0.4 + i) * 0.05;
      });
    }
    this.islets.rotation.y = Math.sin(elapsed * 0.02) * 0.03;
    this.nearClouds?.update(dt, elapsed);
    // camera drift and gentle parallax
    const drift = Math.sin(elapsed * 0.18) * 0.28;
    const target = this.cameraTarget;
    const base = this.baseCameraPos;
    this.camera.position.x += (base.x + drift + this.pointer.x * 0.55 - this.camera.position.x) * Math.min(1, dt * 1.8);
    this.camera.position.y += (base.y + Math.sin(elapsed * 0.3) * 0.08 + this.pointer.y * 0.16 - this.camera.position.y) * Math.min(1, dt * 1.8);
    this.camera.position.z += (base.z - this.camera.position.z) * Math.min(1, dt * 1.8);
    this.camera.lookAt(target.x + this.pointer.x * 0.16, target.y + this.pointer.y * 0.08, target.z);
    this.characterTimer -= dt;
    if (this.characterTimer <= 0) {
      this.characterTimer = 2.6 + Math.random() * 3.5;
      const ch = this.characters[Math.floor(Math.random() * this.characters.length)];
      if (ch) {
        ch.playEmote(Math.random() > 0.35 ? 'wave' : 'jump');
        if (Math.random() > 0.55) audio.sfx('giggle');
      }
    }
    // camera very slowly sways over the group
    this.island?.update(dt, elapsed);
  }

  dispose() {
    this.scene?.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.map) { try { m.map.dispose(); } catch (e) { /* ignore */ } }
          if (m.uniforms) {
            Object.values(m.uniforms).forEach(u => { if (u.value?.dispose) { try { u.value.dispose(); } catch (e) { /* ignore */ } } });
          }
          try { m.dispose(); } catch (e) { /* ignore */ }
        }
      }
    });
    this.characters.forEach(ch => { try { ch.dispose(); } catch (e) { /* ignore */ } });
    this.sky?.dispose?.();
    this.flowers?.group?.traverse?.(o => { if (o.geometry) o.geometry.dispose(); });
    this.scene = null;
  }
}
