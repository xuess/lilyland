import * as THREE from 'three';
import { createCharacter, CHARACTERS } from './characters.js';

/*
 * Renders a little storybook "bust" portrait for every character once at
 * startup, so the whole UI shares one consistent hand-made look.
 */
let PORTRAIT_CANVASES = {};

export function getPortraitCanvas(key) {
  return PORTRAIT_CANVASES[key] || null;
}

export function renderPortraits(size = 384) {
  const canvases = {};
  const dataUrls = {};
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(size, size);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setClearAlpha(0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 40);

    const hemi = new THREE.HemisphereLight('#fff6dc', '#8aa06b', 1.6);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#fff0cf', 2.6);
    key.position.set(3.5, 5.4, 4.2);
    scene.add(key);
    const fill = new THREE.DirectionalLight('#cfe9ff', 0.9);
    fill.position.set(-4, 2.2, 2);
    scene.add(fill);
    const rim = new THREE.DirectionalLight('#ffd3e5', 1.1);
    rim.position.set(0.5, 3, -4.5);
    scene.add(rim);

    for (const key of Object.keys(CHARACTERS)) {
      const character = createCharacter(key, { scale: 1 });
      const h = character.height;
      const targetY = h * 0.78;
      const frameH = h * 0.68;
      const dist = (frameH / 2) / Math.tan(THREE.MathUtils.degToRad(12)) * 1.02;
      camera.position.set(0.12, targetY + h * 0.035, dist + 0.4);
      camera.lookAt(0.02, targetY - h * 0.015, 0);
      character.group.rotation.y = -0.08;
      scene.add(character.group);
      character.update(0.016, 1.2);
      renderer.render(scene, camera);
      canvases[key] = renderer.domElement;
      // Copy into a new canvas so the renderer's drawing buffer can be reused safely.
      const out = document.createElement('canvas');
      out.width = size;
      out.height = size;
      const ctx = out.getContext('2d');
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(renderer.domElement, 0, 0);
      canvases[key] = out;
      dataUrls[key] = out.toDataURL('image/png');
      scene.remove(character.group);
      character.dispose();
    }
    renderer.dispose();
  } catch (err) {
    console.warn('角色头像绘制失败，使用文字头像。', err);
  }
  PORTRAIT_CANVASES = { ...canvases };
  return { dataUrls, canvases };
}

export function makeFallbackPortrait(key) {
  const meta = CHARACTERS[key] || CHARACTERS.dian;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const grd = ctx.createRadialGradient(128, 110, 10, 128, 128, 150);
  grd.addColorStop(0, '#fffdf4');
  grd.addColorStop(1, meta.color);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#4b3440';
  ctx.beginPath();
  ctx.arc(90, 120, 14, 0, Math.PI * 2);
  ctx.arc(166, 120, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4b3440';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 150, 32, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  return c.toDataURL('image/png');
}
