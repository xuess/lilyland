import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (draw) draw(ctx, w, h);
  return c;
}

export function canvasTexture(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = makeCanvas(w, h, draw);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

export const SKY_PHASES = {
  day: {
    top: '#3f97dc', mid: '#8ed4f1', horizon: '#d8f1fb',
    sunColor: '#fff7cd', sunDir: [0.38, 0.62, 0.35], sunAmount: 1.0, stars: 0, moon: 0,
    fog: '#c7e4ee', fogNear: 70, fogFar: 210,
    sunLight: '#fff1cf', sunIntensity: 2.55, sunDirLight: [0.45, 0.8, 0.35],
    hemiSky: '#e3f4ff', hemiGround: '#86a86b', hemiIntensity: 1.15,
    cloud: '#fffdf4', cloudOpacity: 0.78, exposure: 1.0, night: 0,
  },
  golden: {
    top: '#61b4e3', mid: '#b8e2ef', horizon: '#ffe6ae',
    sunColor: '#fff0ae', sunDir: [0.58, 0.35, 0.4], sunAmount: 1.0, stars: 0, moon: 0,
    fog: '#f2e6bd', fogNear: 58, fogFar: 180,
    sunLight: '#ffdfab', sunIntensity: 2.45, sunDirLight: [0.65, 0.6, 0.35],
    hemiSky: '#f6edf6', hemiGround: '#8ca769', hemiIntensity: 1.05,
    cloud: '#fff2da', cloudOpacity: 0.8, exposure: 1.02, night: 0,
  },
  sunset: {
    top: '#786fc0', mid: '#f5a9a4', horizon: '#ffe0a4',
    sunColor: '#ffdd8e', sunDir: [0.68, 0.24, 0.32], sunAmount: 0.95, stars: 0.1, moon: 0.05,
    fog: '#ecc2ac', fogNear: 50, fogFar: 160,
    sunLight: '#ffbf8a', sunIntensity: 2.0, sunDirLight: [0.7, 0.45, 0.3],
    hemiSky: '#e3b9d9', hemiGround: '#7c705b', hemiIntensity: 0.9,
    cloud: '#ffd9c8', cloudOpacity: 0.75, exposure: 1.03, night: 0.2,
  },
  dusk: {
    top: '#3b427f', mid: '#8e75a8', horizon: '#ffc6a0',
    sunColor: '#ffd9a0', sunDir: [0.7, 0.16, 0.3], sunAmount: 0.5, stars: 0.6, moon: 0.5,
    fog: '#8e7f9f', fogNear: 45, fogFar: 145,
    sunLight: '#c9b0df', sunIntensity: 1.1, sunDirLight: [0.6, 0.4, 0.3],
    hemiSky: '#7a82ba', hemiGround: '#4f4b58', hemiIntensity: 0.8,
    cloud: '#bb9fbc', cloudOpacity: 0.55, exposure: 1.02, night: 0.6,
  },
  night: {
    top: '#152353', mid: '#334a86', horizon: '#776998',
    sunColor: '#ffe9bd', sunDir: [0.35, 0.58, 0.2], sunAmount: 0.0, stars: 1.0, moon: 1.0,
    fog: '#38436c', fogNear: 48, fogFar: 155,
    sunLight: '#bdcfff', sunIntensity: 0.9, sunDirLight: [0.4, 0.7, 0.25],
    hemiSky: '#52669f', hemiGround: '#343244', hemiIntensity: 0.88,
    cloud: '#8891bd', cloudOpacity: 0.36, exposure: 1.02, night: 1.0,
  },
};

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_Position.z = gl_Position.w;
}`;

const SKY_FRAG = `
varying vec3 vDir;
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
uniform vec3 uMoonDir;
uniform float uTime;
uniform float uStars;
uniform float uSunAmount;
uniform float uMoon;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -1.0, 1.0);
  vec3 col = mix(uHorizon, uMid, smoothstep(-0.04, 0.22, h));
  col = mix(col, uTop, smoothstep(0.18, 0.78, h));

  float s = max(dot(d, normalize(uSunDir)), 0.0);
  col += uSunColor * pow(s, 24.0) * 0.14 * uSunAmount;
  float sunDisc = smoothstep(0.99963, 0.99985, s);
  col = mix(col, uSunColor, sunDisc * uSunAmount);
  col += uSunColor * smoothstep(0.9990, 0.99965, s) * 0.22 * uSunAmount;

  float m = max(dot(d, normalize(uMoonDir)), 0.0);
  float moonDisc = smoothstep(0.99955, 0.99982, m);
  col = mix(col, vec3(1.0, 0.965, 0.82), moonDisc * uMoon);
  col += vec3(1.0, 0.94, 0.75) * pow(m, 60.0) * 0.12 * uMoon;
  float crater = hash(floor((d.xy + 1.0) * 120.0));
  col -= moonDisc * uMoon * smoothstep(0.72, 0.98, crater) * 0.08;

  if (uStars > 0.001 && d.y > 0.01) {
    vec2 sph = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0)));
    vec2 grid = sph * vec2(110.0, 62.0);
    vec2 id = floor(grid);
    vec2 f = fract(grid) - 0.5;
    float rnd = hash(id);
    float star = smoothstep(0.15, 0.015, length(f)) * step(0.936, rnd);
    float tw = 0.68 + 0.32 * sin(uTime * (0.7 + rnd * 2.4) + rnd * 48.0);
    float horizonFade = smoothstep(0.0, 0.15, d.y);
    col += vec3(1.0, 0.96, 0.84) * star * tw * uStars * horizonFade;
    if (rnd > 0.993) {
      float big = smoothstep(0.3, 0.02, length(f));
      col += vec3(1.0, 0.98, 0.9) * big * tw * uStars * horizonFade * 0.9;
    }
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export function createSky(scene, { phase = 'day', clouds = 10 } = {}) {
  const p = SKY_PHASES[phase] || SKY_PHASES.day;
  const uniforms = {
    uTop: { value: new THREE.Color(p.top) },
    uMid: { value: new THREE.Color(p.mid) },
    uHorizon: { value: new THREE.Color(p.horizon) },
    uSunColor: { value: new THREE.Color(p.sunColor) },
    uSunDir: { value: new THREE.Vector3(...p.sunDir).normalize() },
    uMoonDir: { value: new THREE.Vector3(0.35, 0.58, 0.2).normalize() },
    uTime: { value: 0 },
    uStars: { value: p.stars },
    uSunAmount: { value: p.sunAmount },
    uMoon: { value: p.moon },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 40, 24), mat);
  dome.renderOrder = -100;
  dome.frustumCulled = false;
  scene.add(dome);

  // low warm haze at the horizon
  const haze = new THREE.Mesh(
    new THREE.SphereGeometry(380, 32, 16, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.12),
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(p.horizon) }, uAmount: { value: 0.26 } },
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform vec3 uColor; uniform float uAmount; void main(){ float a = smoothstep(0.2,0.5,normalize(vP).y) * smoothstep(0.55,0.32,normalize(vP).y); gl_FragColor = vec4(uColor, a*uAmount); }`,
      transparent: true, side: THREE.BackSide, depthWrite: false, fog: false,
    })
  );
  haze.renderOrder = -99;
  haze.frustumCulled = false;
  scene.add(haze);

  let cloudGroup = null;
  if (clouds > 0) {
    cloudGroup = createClouds(clouds);
    scene.add(cloudGroup.group);
  }

  if (!scene.fog) {
    scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);
  }
  scene.background = new THREE.Color(p.mid);

  let current = {
    ...p,
    colors: {
      top: new THREE.Color(p.top), mid: new THREE.Color(p.mid), horizon: new THREE.Color(p.horizon),
      sunColor: new THREE.Color(p.sunColor), fog: new THREE.Color(p.fog), cloud: new THREE.Color(p.cloud),
      sunLight: new THREE.Color(p.sunLight), hemiSky: new THREE.Color(p.hemiSky), hemiGround: new THREE.Color(p.hemiGround),
    },
    sunDirVec: new THREE.Vector3(...p.sunDir).normalize(),
    sunLightVec: new THREE.Vector3(...p.sunDirLight).normalize(),
    raw: p,
  };

  function setPalette(target, smooth = 0.04) {
    if (!target) return;
    const t = SKY_PHASES[target] || target;
    const k = Math.min(1, Math.max(0.0001, smooth));
    for (const c of ['top', 'mid', 'horizon', 'sunColor', 'fog', 'cloud', 'sunLight', 'hemiSky', 'hemiGround']) {
      const targetColor = new THREE.Color(t[c]);
      current.colors[c].lerp(targetColor, k);
    }
    current.top = `#${current.colors.top.getHexString()}`;
    current.mid = `#${current.colors.mid.getHexString()}`;
    current.horizon = `#${current.colors.horizon.getHexString()}`;
    current.fog = current.colors.fog.getHex();
    current.cloud = current.colors.cloud.getHex();
    current.raw = t;
    for (const key of ['sunAmount', 'stars', 'moon', 'sunIntensity', 'hemiIntensity', 'cloudOpacity', 'night', 'exposure']) {
      current[key] = THREE.MathUtils.lerp(current[key] ?? t[key], t[key], k);
    }
    current.fogNear = THREE.MathUtils.lerp(current.fogNear, t.fogNear, k);
    current.fogFar = THREE.MathUtils.lerp(current.fogFar, t.fogFar, k);
    current.sunDirVec.lerp(new THREE.Vector3(...t.sunDir).normalize(), k).normalize();
    current.sunLightVec.lerp(new THREE.Vector3(...t.sunDirLight).normalize(), k).normalize();

    uniforms.uTop.value.lerp(current.colors.top, 0.25);
    uniforms.uMid.value.lerp(current.colors.mid, 0.25);
    uniforms.uHorizon.value.lerp(current.colors.horizon, 0.25);
    uniforms.uSunColor.value.lerp(current.colors.sunColor, 0.25);
    uniforms.uSunDir.value.copy(current.sunDirVec);
    uniforms.uStars.value = current.stars;
    uniforms.uSunAmount.value = current.sunAmount;
    uniforms.uMoon.value = current.moon;
    if (scene.fog) {
      scene.fog.color.copy(current.colors.fog);
      scene.fog.near = current.fogNear;
      scene.fog.far = current.fogFar;
    }
    if (scene.background && scene.background.isColor) scene.background.copy(current.colors.mid);
    haze.material.uniforms.uColor.value.copy(current.colors.horizon);
    haze.material.uniforms.uAmount.value = 0.10 + current.sunAmount * 0.08;
    if (cloudGroup) cloudGroup.setTint(current.colors.cloud, current.cloudOpacity);
  }

  return {
    dome, uniforms, haze, current, setPalette,
    cloudGroup,
    update(dt, t) {
      uniforms.uTime.value = t;
      uniforms.uSunDir.value.copy(current.sunDirVec);
      if (cloudGroup) cloudGroup.update(dt, t);
    },
    dispose() {
      scene.remove(dome, haze);
      dome.geometry.dispose();
      mat.dispose();
      haze.geometry.dispose();
      haze.material.dispose();
      if (cloudGroup) {
        scene.remove(cloudGroup.group);
        cloudGroup.dispose();
      }
    },
  };
}

function makeCloudTexture() {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.filter = 'blur(14px)';
    const blobs = [
      [150, 150, 80, 40], [230, 120, 110, 54], [330, 145, 80, 40], [270, 165, 120, 42],
      [190, 170, 70, 32], [370, 165, 60, 26],
    ];
    for (const [x, y, rx, ry] of blobs) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
      g.addColorStop(0, 'rgba(255,255,255,.96)');
      g.addColorStop(0.55, 'rgba(255,255,255,.82)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  });
}

export function createClouds(count = 10, { radius = 70, y = 20, seed = 7 } = {}) {
  const rng = mulberry32(seed);
  const tex = makeCloudTexture();
  const group = new THREE.Group();
  const sprites = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex, color: '#fffdf4', transparent: true, opacity: 0.6,
      depthWrite: false, fog: false,
    });
    const s = new THREE.Sprite(mat);
    const angle = (i / count) * Math.PI * 2 + rng() * 0.6;
    const dist = radius * (0.65 + rng() * 0.9);
    const yy = y + (rng() - 0.4) * y * 0.9;
    s.position.set(Math.cos(angle) * dist, yy, Math.sin(angle) * dist);
    const sc = 22 + rng() * 32;
    s.scale.set(sc, sc * 0.46, 1);
    s.userData = { baseX: s.position.x, baseZ: s.position.z, phase: rng() * 6.28, speed: 0.02 + rng() * 0.03 };
    group.add(s);
    sprites.push(s);
  }
  return {
    group,
    sprites,
    setTint(color, opacity = 0.7) {
      for (const s of sprites) {
        s.material.color.lerp(new THREE.Color(color), 0.2);
        s.material.opacity = THREE.MathUtils.lerp(s.material.opacity, opacity, 0.2);
      }
    },
    update(dt, t) {
      for (const s of sprites) {
        s.position.x = s.userData.baseX + Math.sin(t * s.userData.speed + s.userData.phase) * 4;
        s.position.y += Math.sin(t * 0.15 + s.userData.phase) * dt * 0.08;
      }
    },
    dispose() {
      sprites.forEach(s => { s.material.map = null; s.material.dispose(); });
      tex.dispose();
    },
  };
}

export function createLights(scene, { shadow = true, shadowSize = 2048, sunDistance = 70 } = {}) {
  const hemi = new THREE.HemisphereLight('#e3f4ff', '#86a86b', 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1cf', 2.4);
  sun.position.set(30, 48, 22);
  sun.target.position.set(0, 0, 0);
  scene.add(sun.target);
  if (shadow) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 150;
    const ext = 34;
    sun.shadow.camera.left = -ext;
    sun.shadow.camera.right = ext;
    sun.shadow.camera.top = ext;
    sun.shadow.camera.bottom = -ext;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 3;
  }
  scene.add(sun);
  const fill = new THREE.DirectionalLight('#b9e2ff', 0.34);
  fill.position.set(-30, 20, -24);
  scene.add(fill);

  function apply(sky, k = 1) {
    if (!sky) return;
    hemi.color.lerp(new THREE.Color(sky.colors?.hemiSky || sky.hemiSky || '#e3f4ff'), k);
    hemi.groundColor.lerp(new THREE.Color(sky.colors?.hemiGround || sky.hemiGround || '#86a86b'), k);
    hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, sky.hemiIntensity ?? 1.1, k);
    sun.color.lerp(new THREE.Color(sky.colors?.sunLight || sky.sunLight || '#fff1cf'), k);
    sun.intensity = THREE.MathUtils.lerp(sun.intensity, sky.sunIntensity ?? 2.4, k);
    const dir = sky.sunLightVec || new THREE.Vector3(0.45, 0.8, 0.35);
    sun.position.copy(dir).multiplyScalar(sunDistance);
    fill.intensity = THREE.MathUtils.lerp(fill.intensity, 0.22 + (sky.sunIntensity ?? 2.4) * 0.06, k);
  }
  return { hemi, sun, fill, apply };
}

export function makeGrassTexture(seed = 1, { size = 1024, base = '#8fc565' } = {}) {
  const rng = mulberry32(seed);
  return canvasTexture(size, size, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    // large soft patches
    for (let i = 0; i < 38; i++) {
      const x = rng() * w, y = rng() * h, r = 40 + rng() * 150;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const c = rng() > 0.5 ? '124,183,88' : '173,214,122';
      g.addColorStop(0, `rgba(${c},${0.18 + rng() * 0.15})`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // blade flecks
    for (let i = 0; i < 4200; i++) {
      const x = rng() * w, y = rng() * h;
      const len = 1 + rng() * 5;
      ctx.strokeStyle = rng() > 0.55
        ? `rgba(87,145,63,${0.12 + rng() * 0.22})`
        : `rgba(213,235,168,${0.1 + rng() * 0.2})`;
      ctx.lineWidth = 0.7 + rng() * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 2, y - len);
      ctx.stroke();
    }
    // tiny meadow flowers
    for (let i = 0; i < 150; i++) {
      const x = rng() * w, y = rng() * h;
      const r = 1.4 + rng() * 2.2;
      ctx.fillStyle = ['rgba(255,253,232,.72)', 'rgba(255,222,126,.6)', 'rgba(255,183,205,.5)'][i % 3];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // a few clover clumps
    for (let i = 0; i < 28; i++) {
      const x = rng() * w, y = rng() * h;
      ctx.fillStyle = 'rgba(76,136,58,.16)';
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(k / 4 * 6.28) * 5, y + Math.sin(k / 4 * 6.28) * 4, 4, 2.5, k, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // darker rim so the island edge reads
    const rg = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.52);
    rg.addColorStop(0, 'rgba(70,110,50,0)');
    rg.addColorStop(0.82, 'rgba(72,110,52,0.02)');
    rg.addColorStop(1, 'rgba(54,86,44,0.22)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  });
}

export function makeDirtTexture(seed = 3) {
  const rng = mulberry32(seed);
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#a97850';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) {
      const x = rng() * w, y = rng() * h, r = 2 + rng() * 22;
      ctx.fillStyle = rng() > 0.5 ? `rgba(120,79,48,${0.08 + rng() * 0.18})` : `rgba(200,150,96,${0.05 + rng() * 0.12})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.3 + rng() * 0.6), rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // strata
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = `rgba(91,58,39,${0.08 + rng() * 0.08})`;
      ctx.lineWidth = 2 + rng() * 5;
      ctx.beginPath();
      const y = rng() * h;
      ctx.moveTo(0, y);
      for (let x = 0; x < w; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 5);
      ctx.stroke();
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(245,220,170,.32)';
      ctx.beginPath();
      ctx.arc(rng() * w, rng() * h, 1 + rng() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { repeat: [5, 1.2] });
}

export function createIsland({ radius = 27, seed = 2, map = null, groundTex = null } = {}) {
  const rng = mulberry32(seed);
  const N = 128;
  const boundary = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = radius * (1 + Math.sin(a * 3 + 1.3) * 0.045 + Math.sin(a * 7 + 0.4) * 0.024 + Math.sin(a * 11 + 2.1) * 0.014);
    boundary.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
  }
  const topVerts = [0, 0, 0];
  const topUvs = [0.5, 0.5];
  for (let i = 0; i < N; i++) {
    const p = boundary[i];
    topVerts.push(p.x, 0, p.z);
    topUvs.push(p.x / (radius * 2) + 0.5, p.z / (radius * 2) + 0.5);
  }
  const topIndex = [];
  for (let i = 0; i < N; i++) {
    const a = 1 + i;
    const b = 1 + ((i + 1) % N);
    topIndex.push(0, b, a);
  }
  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topVerts, 3));
  topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUvs, 2));
  topGeo.setIndex(topIndex);
  topGeo.computeVertexNormals();

  // side wall
  const sideVerts = [];
  const sideUvs = [];
  const sideIndex = [];
  const depth = 4.5;
  const bottomScale = 0.76;
  for (let i = 0; i < N; i++) {
    const p = boundary[i];
    sideVerts.push(p.x, 0, p.z);
    sideVerts.push(p.x * bottomScale, -depth, p.z * bottomScale);
    sideUvs.push((i / N) * 5, 1);
    sideUvs.push((i / N) * 5, 0);
  }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const a = i * 2;
    const b = i * 2 + 1;
    const c = j * 2;
    const d = j * 2 + 1;
    sideIndex.push(a, b, c, c, b, d);
  }
  const sideGeo = new THREE.BufferGeometry();
  sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sideVerts, 3));
  sideGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sideUvs, 2));
  sideGeo.setIndex(sideIndex);
  sideGeo.computeVertexNormals();

  // underside cone
  const bottomVerts = [0, -6.8, 0];
  const bottomIndex = [];
  const bottomOffset = 0;
  for (let i = 0; i < N; i++) {
    const p = boundary[i];
    bottomVerts.push(p.x * bottomScale, -depth, p.z * bottomScale);
  }
  for (let i = 0; i < N; i++) {
    const a = 1 + i;
    const b = 1 + ((i + 1) % N);
    bottomIndex.push(0, a, b);
  }
  const bottomGeo = new THREE.BufferGeometry();
  bottomGeo.setAttribute('position', new THREE.Float32BufferAttribute(bottomVerts, 3));
  bottomGeo.setIndex(bottomIndex);
  bottomGeo.computeVertexNormals();
  bottomGeo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((N + 1) * 2), 2));

  const grassTex = groundTex || makeGrassTexture(seed);
  const dirtTex = makeDirtTexture(seed + 1);
  const topMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1, metalness: 0 });
  const sideMat = new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 1, metalness: 0, color: '#c08c63', side: THREE.DoubleSide });
  const bottomMat = new THREE.MeshStandardMaterial({ color: '#8a6247', roughness: 1, metalness: 0, side: THREE.DoubleSide });
  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.receiveShadow = true;
  const sideMesh = new THREE.Mesh(sideGeo, sideMat);
  sideMesh.receiveShadow = true;
  sideMesh.castShadow = false;
  const bottomMesh = new THREE.Mesh(bottomGeo, bottomMat);
  const group = new THREE.Group();
  group.add(topMesh, sideMesh, bottomMesh);

  // mossy lip tufts around the edge
  const lipGroup = new THREE.Group();
  for (let i = 0; i < 80; i++) {
    const a = (i / 80) * Math.PI * 2;
    const b = boundary[Math.floor((i / 80) * N)];
    const r = b.length();
    const x = Math.cos(a) * (r - 0.25);
    const z = Math.sin(a) * (r - 0.25);
    const tuft = new THREE.Mesh(
      new THREE.ConeGeometry(0.32 + rng() * 0.4, 0.5 + rng() * 0.45, 4),
      new THREE.MeshStandardMaterial({ color: rng() > 0.5 ? '#6fae57' : '#8bc56b', roughness: 1 })
    );
    tuft.position.set(x, -0.02, z);
    tuft.rotation.y = rng() * 6.28;
    tuft.rotation.z = (rng() - 0.5) * 0.4;
    tuft.castShadow = false;
    lipGroup.add(tuft);
  }
  group.add(lipGroup);

  // rocks and hanging roots on the sides
  const sideDecor = new THREE.Group();
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2 + rng() * 0.3;
    const p = boundary[Math.floor((i / 15) * N)];
    const r = p.length() * (0.93 + rng() * 0.06);
    const y = -0.5 - rng() * 2.8;
    const rock = makeRock({ color: rng() > 0.5 ? '#a69a8c' : '#938779', scale: 0.5 + rng() * 1.3, seed: Math.floor(rng() * 1000) });
    rock.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    rock.rotation.y = rng() * 6.28;
    sideDecor.add(rock);
    if (i % 3 === 0) {
      const root = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(a) * r, -0.2, Math.sin(a) * r),
          new THREE.Vector3(Math.cos(a) * r * 0.7, -depth * (0.8 + rng() * 1.5), Math.sin(a) * r * 0.7),
          new THREE.Vector3(Math.cos(a) * r * 0.2, -depth * 2 - rng() * 2, Math.sin(a) * r * 0.2),
        ]), 12, 0.07 + rng() * 0.05, 5, false),
        new THREE.MeshStandardMaterial({ color: '#8b6444', roughness: 1 })
      );
      sideDecor.add(root);
    }
  }
  group.add(sideDecor);

  // floating companion rocks
  const floaters = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = rng() * Math.PI * 2;
    const dist = radius * (1.1 + rng() * 0.45);
    const rock = makeRock({ color: '#8d745d', scale: 0.6 + rng() * 1.1, seed: i + 9 });
    rock.position.set(Math.cos(a) * dist, -4 - rng() * 7, Math.sin(a) * dist);
    const moss = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), new THREE.MeshStandardMaterial({ color: '#77ad58', roughness: 1 }));
    moss.scale.set(1, 0.2, 1);
    moss.position.y = 0.5;
    rock.add(moss);
    floaters.add(rock);
  }
  group.add(floaters);

  return {
    group, topMesh, topGeo, radius, boundary, grassTex, dirtTex,
    update(dt, t) {
      floaters.children.forEach((r, i) => {
        r.position.y = -5 + Math.sin(t * 0.3 + i * 1.8) * 0.5;
        r.rotation.y += dt * 0.03 * (i % 2 ? 1 : -1);
      });
    },
  };
}

const flowerTemplates = [
  { petals: 6, petal: '#ff9fb6', center: '#ffd45a', height: 0.55, leaf: '#69a94e' },
  { petals: 5, petal: '#ffd76a', center: '#f09a3e', height: 0.68, leaf: '#78b858' },
  { petals: 7, petal: '#bba6f0', center: '#ffe9a0', height: 0.6, leaf: '#61a25c' },
  { petals: 6, petal: '#8ed7ea', center: '#fff2b5', height: 0.48, leaf: '#5f9e54' },
  { petals: 5, petal: '#fff4e4', center: '#ffcd54', height: 0.58, leaf: '#72ae53' },
];

function colorized(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const count = g.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function buildFlowerGeometry(template, seed = 0) {
  const parts = [];
  const stem = new THREE.CylinderGeometry(0.016, 0.024, template.height, 5);
  stem.translate(0, template.height / 2, 0);
  parts.push(colorized(stem, template.leaf));
  // leaves
  for (const side of [-1, 1]) {
    const leaf = new THREE.SphereGeometry(1, 7, 5);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(side * 0.08, template.height * 0.35, 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, side * 0.7)),
      new THREE.Vector3(0.16, 0.035, 0.075)
    );
    leaf.applyMatrix4(m);
    parts.push(colorized(leaf, template.leaf));
  }
  // petals
  for (let i = 0; i < template.petals; i++) {
    const a = (i / template.petals) * Math.PI * 2 + seed * 0.3;
    const petal = new THREE.SphereGeometry(1, 8, 6);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(Math.cos(a) * 0.12, template.height + Math.sin(a) * 0.075, Math.sin(a) * 0.12),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35 * Math.sin(a), -a, 0.15)),
      new THREE.Vector3(0.13, 0.035, 0.2)
    );
    petal.applyMatrix4(m);
    parts.push(colorized(petal, template.petal));
  }
  const center = new THREE.SphereGeometry(0.075, 8, 6);
  center.translate(0, template.height + 0.03, 0);
  parts.push(colorized(center, template.center));
  return mergeGeometries(parts, false);
}

export function createFlowerField({
  count = 120, radius = 24, seed = 5, exclusions = [], centerY = 0, y = 0.02, allow = null,
} = {}) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  const materials = [];
  const meshes = [];
  for (let type = 0; type < 4; type++) {
    const template = flowerTemplates[type];
    const geo = buildFlowerGeometry(template, seed + type);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;');
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float swayPhase = instanceMatrix[3][0] * 0.33 + instanceMatrix[3][2] * 0.27;
          transformed.x += sin(uTime * 1.35 + swayPhase) * transformed.y * 0.09;
          transformed.z += cos(uTime * 1.05 + swayPhase * 1.2) * transformed.y * 0.045;
        #endif
      `);
      mat.userData.shader = shader;
    };
    const inst = new THREE.InstancedMesh(geo, mat, Math.ceil(count / 4));
    inst.castShadow = false;
    inst.receiveShadow = false;
    inst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    const dummy = new THREE.Object3D();
    let placed = 0;
    let attempts = 0;
    while (placed < inst.count && attempts < inst.count * 20) {
      attempts++;
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * radius;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      let blocked = false;
      for (const e of exclusions) {
        if ((x - e.x) ** 2 + (z - e.z) ** 2 < (e.r || 2) ** 2) { blocked = true; break; }
      }
      if (blocked) continue;
      if (allow && !allow(x, z)) continue;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      const s = 0.65 + rng() * 0.9;
      dummy.scale.set(s, s * (0.85 + rng() * 0.35), s);
      dummy.updateMatrix();
      inst.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    materials.push(mat);
    meshes.push(inst);
  }
  return {
    group, materials, meshes,
    update(t) {
      for (const m of materials) {
        if (m.userData.shader) m.userData.shader.uniforms.uTime.value = t;
      }
    },
  };
}

export function createGrassField({
  count = 2200, radius = 25, seed = 8, exclusions = [], y = 0.01, allow = null, colorA = '#79b95d', colorB = '#a4d47c',
} = {}) {
  const rng = mulberry32(seed);
  const verts = [];
  const cols = [];
  const ca = new THREE.Color(colorA);
  const cb = new THREE.Color(colorB);
  const blades = 5;
  for (let i = 0; i < blades; i++) {
    const angle = (i / blades) * Math.PI * 2 + rng() * 0.6;
    const h = 0.16 + rng() * 0.24;
    const w = 0.022 + rng() * 0.018;
    const leanX = Math.cos(angle) * (0.05 + rng() * 0.08);
    const leanZ = Math.sin(angle) * (0.05 + rng() * 0.08);
    const tipX = Math.cos(angle) * w * 0.2 + leanX;
    const tipZ = Math.sin(angle) * w * 0.2 + leanZ;
    // two triangles per blade to get a gentle bend
    const midX = leanX * 0.35;
    const midZ = leanZ * 0.35;
    const midW = w * 0.65;
    // base triangle
    verts.push(
      Math.cos(angle + 1.57) * w, 0, Math.sin(angle + 1.57) * w,
      Math.cos(angle - 1.57) * w, 0, Math.sin(angle - 1.57) * w,
      Math.cos(angle + 1.57) * midW + midX, h * 0.55, Math.sin(angle + 1.57) * midW + midZ,
    );
    verts.push(
      Math.cos(angle - 1.57) * w, 0, Math.sin(angle - 1.57) * w,
      Math.cos(angle - 1.57) * midW + midX, h * 0.55, Math.sin(angle - 1.57) * midW + midZ,
      Math.cos(angle + 1.57) * midW + midX, h * 0.55, Math.sin(angle + 1.57) * midW + midZ,
    );
    // tip triangle
    verts.push(
      Math.cos(angle + 1.57) * midW + midX, h * 0.55, Math.sin(angle + 1.57) * midW + midZ,
      Math.cos(angle - 1.57) * midW + midX, h * 0.55, Math.sin(angle - 1.57) * midW + midZ,
      tipX, h, tipZ,
    );
    const baseColor = ca.clone().lerp(cb, rng() * 0.7);
    const tipColor = cb.clone().lerp(new THREE.Color('#d7ec9d'), 0.25 + rng() * 0.3);
    for (let k = 0; k < 3; k++) {
      const target = k === 2 ? tipColor : baseColor;
      cols.push(target.r, target.g, target.b);
    }
    for (let k = 3; k < 6; k++) {
      const target = k === 5 ? tipColor : baseColor;
      cols.push(target.r, target.g, target.b);
    }
    cols.push(baseColor.r, baseColor.g, baseColor.b);
    cols.push(baseColor.r, baseColor.g, baseColor.b);
    cols.push(tipColor.r, tipColor.g, tipColor.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;');
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float phase = instanceMatrix[3][0] * 0.55 + instanceMatrix[3][2] * 0.4;
        float sway = sin(uTime * 1.7 + phase) * 0.55 + sin(uTime * 0.7 + phase * 1.6) * 0.25;
        transformed.x += sway * transformed.y * 0.3;
        transformed.z += cos(uTime * 1.2 + phase) * transformed.y * 0.13;
      #endif
    `);
    mat.userData.shader = shader;
  };
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  inst.receiveShadow = false;
  inst.castShadow = false;
  const dummy = new THREE.Object3D();
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < count * 15) {
    attempts++;
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * radius;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    let blocked = false;
    for (const e of exclusions) {
      if ((x - e.x) ** 2 + (z - e.z) ** 2 < (e.r || 1.6) ** 2) { blocked = true; break; }
    }
    if (blocked || (allow && !allow(x, z))) continue;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rng() * 6.28, (rng() - 0.5) * 0.1);
    const s = 0.7 + rng() * 1.1;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  return {
    mesh: inst,
    material: mat,
    update(t) {
      if (mat.userData.shader) mat.userData.shader.uniforms.uTime.value = t;
    },
  };
}

let ROCK_GEO = null;
export function makeRock({ color = '#a59a8b', scale = 1, seed = 1, moss = true } = {}) {
  const rng = mulberry32(seed);
  if (!ROCK_GEO) ROCK_GEO = new THREE.DodecahedronGeometry(1, 0);
  const geo = ROCK_GEO;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.98, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(scale * (0.7 + rng() * 0.5), scale * (0.5 + rng() * 0.45), scale * (0.7 + rng() * 0.5));
  mesh.rotation.set(rng() * 0.4, rng() * 6.28, rng() * 0.3);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (moss) {
    const mossMat = new THREE.MeshStandardMaterial({ color: rng() > 0.5 ? '#7ab05a' : '#8cbe66', roughness: 1 });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), mossMat);
    m.scale.set(mesh.scale.x * 0.65, mesh.scale.y * 0.15, mesh.scale.z * 0.65);
    m.position.y = mesh.scale.y * 0.78;
    mesh.add(m);
  }
  return mesh;
}

export function makeMushroom({ cap = '#f26d7c', stem = '#fff0d2', scale = 1, glow = false, spots = true, seed = 1 } = {}) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  const stemMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.24, 0.7, 10).translate(0, 0.35, 0),
    new THREE.MeshStandardMaterial({ color: stem, roughness: 0.85 })
  );
  stemMesh.castShadow = true;
  group.add(stemMesh);
  const capMat = new THREE.MeshStandardMaterial({
    color: cap, roughness: 0.7,
    emissive: glow ? cap : '#000000', emissiveIntensity: glow ? 0.5 : 0,
  });
  const capMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
    capMat
  );
  capMesh.position.y = 0.7;
  capMesh.scale.set(1, 0.78, 1);
  capMesh.castShadow = true;
  group.add(capMesh);
  const gills = new THREE.Mesh(
    new THREE.CircleGeometry(0.49, 20),
    new THREE.MeshStandardMaterial({ color: glow ? '#ffe9ac' : '#f6dfb8', roughness: 0.9, side: THREE.DoubleSide, emissive: glow ? '#ffd46a' : '#000', emissiveIntensity: glow ? 0.7 : 0 })
  );
  gills.rotation.x = Math.PI / 2;
  gills.position.y = 0.7;
  group.add(gills);
  if (spots) {
    const spotMat = new THREE.MeshStandardMaterial({ color: '#fff6e2', roughness: 0.8 });
    for (let i = 0; i < 5; i++) {
      const a = rng() * Math.PI * 2;
      const r = 0.2 + rng() * 0.22;
      const s = 0.05 + rng() * 0.045;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), spotMat);
      dot.scale.set(s, s * 0.28, s);
      dot.position.set(Math.cos(a) * r, 0.7 + Math.sqrt(Math.max(0, 0.3 - r * r)) * 0.75, Math.sin(a) * r);
      dot.rotation.z = (rng() - 0.5) * 0.6;
      group.add(dot);
    }
  }
  if (glow) {
    const light = new THREE.PointLight('#ffd46a', 0.5, 3.5, 2);
    light.position.y = 0.7;
    group.add(light);
  }
  group.scale.setScalar(scale);
  return group;
}

export function makeHeroFlower({
  color = '#ff92ad', center = '#ffd65c', stem = '#6faf54', height = 1.2, petals = 7, scale = 1, glow = false, leaf = null,
} = {}) {
  const group = new THREE.Group();
  const stemMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.06, height, 7).translate(0, height / 2, 0),
    new THREE.MeshStandardMaterial({ color: stem, roughness: 0.85 })
  );
  stemMesh.castShadow = true;
  group.add(stemMesh);
  const leafMat = new THREE.MeshStandardMaterial({ color: leaf || stem, roughness: 0.9, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const [w, h] = sidepos(side);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(w * 0.7, h * 0.2, w, h * 0.55, 0, h);
    shape.bezierCurveTo(-w, h * 0.55, -w * 0.7, h * 0.2, 0, 0);
    const leafMesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 10), leafMat);
    leafMesh.position.set(side * 0.02, height * 0.35, 0);
    leafMesh.rotation.set(-0.4, side * 0.5, side * 0.5);
    leafMesh.scale.set(1.1, 1.1, 1);
    leafMesh.castShadow = true;
    group.add(leafMesh);
  }
  const petalMat = new THREE.MeshStandardMaterial({
    color, roughness: 0.65, side: THREE.DoubleSide,
    emissive: glow ? color : '#000', emissiveIntensity: glow ? 0.38 : 0,
  });
  const n = petals;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), petalMat);
    petal.scale.set(0.22, 0.055, 0.34);
    petal.position.set(Math.cos(a) * Math.cos(0.35) * 0.2, height + 0.03 + Math.sin(a) * 0.13, Math.sin(a) * Math.cos(0.35) * 0.2);
    petal.rotation.set(0.35 * Math.sin(a), -a, 0.28 * Math.cos(a));
    petal.castShadow = true;
    group.add(petal);
  }
  const centerMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 16, 12),
    new THREE.MeshStandardMaterial({ color: center, roughness: 0.6, emissive: glow ? center : '#000', emissiveIntensity: glow ? 0.3 : 0 })
  );
  centerMesh.position.y = height + 0.06;
  centerMesh.scale.y = 0.7;
  centerMesh.castShadow = true;
  group.add(centerMesh);
  // little pollen dots
  const pollenMat = new THREE.MeshStandardMaterial({ color: '#fff3b0', roughness: 0.5, emissive: glow ? '#ffe58a' : '#000', emissiveIntensity: glow ? 0.3 : 0 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), pollenMat);
    dot.position.set(Math.cos(a) * 0.09, height + 0.09, Math.sin(a) * 0.09);
    group.add(dot);
  }
  group.scale.setScalar(scale);
  return group;
}

function sidepos(side) {
  return [0.3 + Math.random() * 0.05, 0.48 + Math.random() * 0.08];
}

function tintGeo(geo, hex) {
  const color = new THREE.Color(hex);
  const count = geo.attributes.position.count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = color.r;
    arr[i * 3 + 1] = color.g;
    arr[i * 3 + 2] = color.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

/*
 * A one-draw-call storybook flower for busy backgrounds.
 * Same silhouette language as makeHeroFlower, but merged into a single
 * vertex-colored mesh so big scenes stay smooth on tablets.
 */
export function makeMergedFlower({
  color = '#ff92ad', center = '#ffd65c', stem = '#6faf54', leaf = null,
  height = 1.2, petals = 7, scale = 1, seed = 1,
} = {}) {
  const rng = mulberry32(seed || 1);
  const parts = [];
  const stemGeo = new THREE.CylinderGeometry(0.035, 0.055, height, 6);
  stemGeo.translate(0, height / 2, 0);
  parts.push(tintGeo(stemGeo, stem));
  for (const side of [-1, 1]) {
    const leafGeo = new THREE.SphereGeometry(1, 10, 7);
    leafGeo.scale(0.17, 0.03, 0.34);
    leafGeo.rotateY(side * (0.35 + rng() * 0.15));
    leafGeo.translate(side * 0.16, height * (0.32 + rng() * 0.08), 0);
    parts.push(tintGeo(leafGeo, leaf || stem));
  }
  const n = Math.max(4, Math.round(petals));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.12;
    const petalGeo = new THREE.SphereGeometry(1, 10, 7);
    petalGeo.scale(0.21, 0.045, 0.36);
    petalGeo.rotateY(-a);
    petalGeo.translate(Math.cos(a) * 0.24, height + 0.02 + Math.sin(a) * 0.12, Math.sin(a) * 0.24);
    parts.push(tintGeo(petalGeo, color));
  }
  const centerGeo = new THREE.SphereGeometry(0.16, 12, 8);
  centerGeo.translate(0, height + 0.05, 0);
  parts.push(tintGeo(centerGeo, center));
  const merged = mergeGeometries(parts, false);
  merged.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(merged, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  const group = new THREE.Group();
  group.add(mesh);
  group.scale.setScalar(scale);
  return group;
}

export function createPond({ radius = 3.4, seed = 11 } = {}) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  const waterMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color('#5bb7cb') },
      uColorB: { value: new THREE.Color('#2f7ea8') },
      uHi: { value: new THREE.Color('#d7faff') },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime; uniform vec3 uColorA; uniform vec3 uColorB; uniform vec3 uHi;
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ripple = sin(r * 28.0 - uTime * 2.2 + sin(p.x * 6.0 + uTime * 0.8) * 1.6) * 0.5 + 0.5;
        float ripple2 = sin(p.x * 16.0 + uTime * 1.3) * sin(p.y * 18.0 - uTime * 1.7) * 0.5 + 0.5;
        vec3 col = mix(uColorB, uColorA, smoothstep(0.1, 0.95, r));
        col = mix(col, uHi, ripple * 0.10 + ripple2 * 0.06);
        float spark = smoothstep(0.97, 1.0, ripple2) * smoothstep(0.9, 0.2, r);
        col += spark * 0.55;
        float alpha = smoothstep(1.0, 0.9, r) * 0.94;
        gl_FragColor = vec4(col, alpha);
      }`,
    transparent: true,
    depthWrite: false,
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.06;
  group.add(water);
  const waterGlow = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.8, 48),
    new THREE.MeshBasicMaterial({ color: '#e3fbff', transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  waterGlow.rotation.x = -Math.PI / 2;
  waterGlow.position.y = 0.07;
  group.add(waterGlow);
  // rim stones
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + rng() * 0.12;
    const r = radius * (1.02 + rng() * 0.12);
    const rock = makeRock({ color: ['#b9ad9d', '#a89d8e', '#c9bfae'][i % 3], scale: 0.32 + rng() * 0.35, seed: i + 4 });
    rock.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r);
    group.add(rock);
  }
  // lily pads
  const pads = [];
  for (let i = 0; i < 5; i++) {
    const shape = new THREE.Shape();
    const r = 0.42 + rng() * 0.25;
    shape.absarc(0, 0, r, 0.35, Math.PI * 2 - 0.35, false);
    shape.lineTo(0, 0);
    const pad = new THREE.Mesh(
      new THREE.ShapeGeometry(shape, 20),
      new THREE.MeshStandardMaterial({ color: '#65b05f', roughness: 0.7, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.rotation.z = rng() * 6.28;
    const a = rng() * Math.PI * 2;
    const d = radius * (0.25 + rng() * 0.55);
    pad.position.set(Math.cos(a) * d, 0.1, Math.sin(a) * d);
    group.add(pad);
    pads.push(pad);
  }
  // lotus flowers
  for (let i = 0; i < 2; i++) {
    const flower = makeHeroFlower({ color: i ? '#ffd1e2' : '#ffb5cf', center: '#ffe27a', height: 0.18, petals: 8, scale: 0.8 });
    flower.position.set(-1 + i * 1.8, 0.1, -0.6 + i * 1.2);
    group.add(flower);
  }
  // reeds
  for (let i = 0; i < 8; i++) {
    const a = rng() * Math.PI * 2;
    const r = radius * (0.95 + rng() * 0.15);
    const reed = new THREE.Group();
    const h = 0.7 + rng() * 0.9;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, h, 5), new THREE.MeshStandardMaterial({ color: '#6ca35a', roughness: 0.9 }));
    stem.position.y = h / 2;
    reed.add(stem);
    if (i % 2 === 0) {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 6), new THREE.MeshStandardMaterial({ color: '#9e7748', roughness: 0.9 }));
      tip.position.y = h + 0.05;
      reed.add(tip);
    }
    reed.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    reed.rotation.z = (rng() - 0.5) * 0.2;
    group.add(reed);
  }
  group.position.y = 0;
  return {
    group, water, waterMat, radius,
    update(t) { waterMat.uniforms.uTime.value = t; },
    setNight(level) {
      waterMat.uniforms.uColorA.value.lerp(new THREE.Color(level > 0.5 ? '#375b8c' : '#5bb7cb'), 0.1);
      waterMat.uniforms.uColorB.value.lerp(new THREE.Color(level > 0.5 ? '#1d355f' : '#2f7ea8'), 0.1);
    },
  };
}

export function createWaterRibbon(curve, { width = 9, segments = 260, colorA = '#74d3e8', colorB = '#2f9ec4' } = {}) {
  const pos = [];
  const uv = [];
  const idx = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(Math.min(0.9999, t));
    const tan = curve.getTangentAt(Math.min(0.9999, t)).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const half = width / 2;
    const left = p.clone().addScaledVector(side, half);
    const right = p.clone().addScaledVector(side, -half);
    pos.push(left.x, left.y + 0.02, left.z, right.x, right.y + 0.02, right.z);
    uv.push(t * 30, 1, t * 30, 0);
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
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uHi: { value: new THREE.Color('#e7feff') },
      uSpeed: { value: 0.6 },
    },
    vertexShader: `varying vec2 vUv; uniform float uTime; void main(){ vUv = uv; vec3 p = position; p.y += sin(uv.x*1.6 + uTime*1.8) * 0.025; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime; uniform vec3 uColorA; uniform vec3 uColorB; uniform vec3 uHi; uniform float uSpeed;
      void main(){
        float edge = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
        vec3 col = mix(uColorB, uColorA, edge);
        float flow = sin(vUv.x * 2.0 - uTime * 2.4 * uSpeed + sin(vUv.y * 7.0 + uTime) * 1.2) * 0.5 + 0.5;
        col = mix(col, uHi, flow * 0.11);
        float stream = smoothstep(0.82, 0.96, sin(vUv.x * 1.1 - uTime * 3.2 * uSpeed + sin(vUv.y * 4.0) * 0.4) * 0.5 + 0.5);
        col += stream * 0.09 * edge;
        float foam = smoothstep(0.17, 0.0, vUv.y) + smoothstep(0.83, 1.0, vUv.y);
        col = mix(col, vec3(0.92, 0.98, 1.0), foam * 0.38);
        float spark = smoothstep(0.975, 0.999, sin(vUv.x * 11.0 + uTime * 4.0) * sin(vUv.y * 23.0 - uTime * 2.0) * 0.5 + 0.5);
        col += spark * 0.42;
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { mesh, material: mat, geometry: geo, update(t) { mat.uniforms.uTime.value = t; } };
}

export function createButterflies({ count = 6, center = [0, 0, 0], radius = 12, seed = 4, scale = 0.5 } = {}) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  const items = [];
  const colors = [
    ['#ffc4dd', '#ff79ae'], ['#ffe9a6', '#ffb341'], ['#c9c4ff', '#8b7cf0'],
    ['#bdeaff', '#67bfe4'], ['#ffd7c2', '#ff9d75'],
  ];
  for (let i = 0; i < count; i++) {
    const [c1, c2] = colors[i % colors.length];
    const butterfly = new THREE.Group();
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.bezierCurveTo(0.45, 0.55, 1.05, 0.5, 1.1, 0.14);
    wingShape.bezierCurveTo(1.14, -0.16, 0.7, -0.34, 0, -0.1);
    const geo = new THREE.ShapeGeometry(wingShape, 16);
    const mat = new THREE.MeshStandardMaterial({
      color: c1, side: THREE.DoubleSide, roughness: 0.5, transparent: true, opacity: 0.96,
      emissive: c2, emissiveIntensity: 0.12,
    });
    const wings = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.03, 0.1, 0);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.scale.set(side * 0.32, 0.3, 0.3);
      mesh.position.x = side * 0.02;
      pivot.add(mesh);
      butterfly.add(pivot);
      wings.push({ pivot, side });
    }
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.26, 4, 6), new THREE.MeshStandardMaterial({ color: '#55465e', roughness: 0.7 }));
    body.rotation.x = Math.PI / 2;
    butterfly.add(body);
    // antennae
    for (const side of [-1, 1]) {
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.2, 4), new THREE.MeshStandardMaterial({ color: '#55465e' }));
      a.position.set(side * 0.08, 0.2, 0.04);
      a.rotation.z = side * 0.6;
      butterfly.add(a);
    }
    butterfly.scale.setScalar(scale);
    group.add(butterfly);
    items.push({
      obj: butterfly, wings,
      phase: rng() * Math.PI * 2,
      speed: 0.22 + rng() * 0.25,
      rx: radius * (0.4 + rng() * 0.6),
      rz: radius * (0.35 + rng() * 0.6),
      y: 1.2 + rng() * 3.2,
      base: new THREE.Vector3(center[0] + (rng() - 0.5) * radius, center[1] + 2 + rng() * 2, center[2] + (rng() - 0.5) * radius),
    });
  }
  let lastT = 0;
  return {
    group,
    update(dt, t) {
      for (const it of items) {
        const a = t * it.speed + it.phase;
        const x = it.base.x + Math.cos(a) * it.rx;
        const z = it.base.z + Math.sin(a * 0.8 + 1) * it.rz;
        const y = it.base.y + Math.sin(a * 1.6 + it.phase) * 1.1;
        const prevX = it.obj.position.x;
        const prevZ = it.obj.position.z;
        it.obj.position.set(x, y, z);
        const dx = x - prevX;
        const dz = z - prevZ;
        if (Math.abs(dx) + Math.abs(dz) > 0.0001) {
          it.obj.rotation.y = Math.atan2(dx, dz);
        }
        const flap = Math.sin(t * 13 + it.phase);
        for (const w of it.wings) {
          w.pivot.rotation.y = w.side * (0.5 + flap * 0.6);
          w.pivot.rotation.z = w.side * 0.15;
        }
      }
    },
  };
}

export function createFireflies({ count = 50, bounds = { x: 20, y: 5, z: 20 }, center = [0, 0, 0], seed = 3, color = '#ffe27a', size = 1.3, intensity = 1 } = {}) {
  const rng = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = center[0] + (rng() - 0.5) * bounds.x * 2;
    positions[i * 3 + 1] = center[1] + rng() * bounds.y + 0.3;
    positions[i * 3 + 2] = center[2] + (rng() - 0.5) * bounds.z * 2;
    phases[i] = rng() * Math.PI * 2;
    speeds[i] = 0.3 + rng() * 0.7;
    sizes[i] = size * (0.55 + rng() * 0.9);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uIntensity: { value: intensity },
      uPixelRatio: { value: Math.min(2, window.devicePixelRatio || 1) },
    },
    vertexShader: `
      attribute float aPhase; attribute float aSpeed; attribute float aSize;
      uniform float uTime; varying float vTw; uniform float uPixelRatio;
      void main(){
        vec3 p = position;
        p.x += sin(uTime * aSpeed * 0.6 + aPhase) * 0.55;
        p.y += sin(uTime * aSpeed * 0.9 + aPhase * 1.7) * 0.4;
        p.z += cos(uTime * aSpeed * 0.5 + aPhase * 0.7) * 0.55;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        gl_Position = projectionMatrix * mv;
        vTw = 0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * (1.5 + aSpeed) + aPhase * 3.0));
        gl_PointSize = aSize * uPixelRatio * (180.0 / max(1.0, -mv.z));
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uIntensity; varying float vTw;
      void main(){
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p);
        float glow = smoothstep(0.5, 0.02, d);
        float core = smoothstep(0.2, 0.0, d);
        vec3 col = uColor * (glow * 1.4 + core * 1.6) * uIntensity;
        float alpha = glow * vTw;
        gl_FragColor = vec4(col, alpha);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return {
    points,
    setIntensity(v) { mat.uniforms.uIntensity.value = v; },
    update(t) { mat.uniforms.uTime.value = t; },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

export function createPollen({ count = 80, bounds = { x: 25, y: 6, z: 25 }, center = [0, 0, 0], seed = 6, color = '#fff2c2', size = 0.8 } = {}) {
  return createFireflies({ count, bounds, center, seed, color, size, intensity: 0.55 });
}

export function createFallingPetals({ count = 26, bounds = { x: 30, y: 10, z: 30 }, seed = 4 } = {}) {
  const rng = mulberry32(seed);
  const tex = canvasTexture(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    const g = ctx.createLinearGradient(64, 20, 64, 108);
    g.addColorStop(0, 'rgba(255,244,250,.98)');
    g.addColorStop(0.7, 'rgba(255,190,214,.95)');
    g.addColorStop(1, 'rgba(255,148,186,.9)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(64, 14);
    ctx.bezierCurveTo(110, 36, 112, 84, 64, 112);
    ctx.bezierCurveTo(16, 84, 18, 36, 64, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 28);
    ctx.quadraticCurveTo(70, 70, 64, 100);
    ctx.stroke();
  });
  const geo = new THREE.PlaneGeometry(0.16, 0.24);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const items = [];
  for (let i = 0; i < count; i++) {
    items.push({
      x: (rng() - 0.5) * bounds.x * 2, y: rng() * bounds.y + 2, z: (rng() - 0.5) * bounds.z * 2,
      speed: 0.25 + rng() * 0.5, phase: rng() * 6.28, spin: (rng() - 0.5) * 1.6, drift: (rng() - 0.5) * 0.3,
    });
  }
  return {
    mesh,
    update(dt, t) {
      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        p.y -= p.speed * dt;
        p.x += Math.sin(t * 0.4 + p.phase) * dt * 0.25 + p.drift * dt;
        if (p.y < 0.3) { p.y = bounds.y + 2; p.x = (rng() - 0.5) * bounds.x * 2; p.z = (rng() - 0.5) * bounds.z * 2; }
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(t * p.spin + p.phase, t * p.spin * 0.7, Math.sin(t + p.phase) * 0.8);
        dummy.scale.setScalar(0.8 + Math.sin(p.phase) * 0.2);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); },
  };
}

export function createSign({ portraitCanvas, title = '花园', subtitle = '', color = '#e9a544', width = 2.2 } = {}) {
  const canvas = makeCanvas(512, 460, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // board
    const r = 42;
    ctx.save();
    ctx.shadowColor = 'rgba(74,48,24,.3)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#c68a51';
    roundRect(ctx, 22, 18, w - 44, h - 34, r);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, 36, 32, w - 72, h - 62, r - 8);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    roundRect(ctx, 46, 42, w - 92, h - 82, r - 16);
    ctx.stroke();
    // portrait circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, 156, 86, 0, Math.PI * 2);
    ctx.fillStyle = '#fff1c9';
    ctx.fill();
    ctx.clip();
    if (portraitCanvas) {
      ctx.drawImage(portraitCanvas, w / 2 - 110, 34, 220, 220);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(w / 2, 156, 86, 0, Math.PI * 2);
    ctx.strokeStyle = '#fffdf4';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(w / 2, 156, 96, 0, Math.PI * 2);
    ctx.stroke();
    // text
    ctx.fillStyle = '#5b4a38';
    ctx.textAlign = 'center';
    ctx.font = '400 57px "ZCOOL KuaiLe", "PingFang SC", sans-serif';
    ctx.fillText(title, w / 2, 318);
    if (subtitle) {
      ctx.fillStyle = '#a18870';
      ctx.font = '400 26px "PingFang SC", sans-serif';
      ctx.fillText(subtitle, w / 2, 360);
    }
    // stars
    ctx.fillStyle = color;
    for (const [x, y, s] of [[80, 82, 12], [430, 90, 9], [78, 392, 8], [430, 380, 13]]) {
      drawStar(ctx, x, y, s, 5);
    }
    // little banner
    ctx.fillStyle = color;
    roundRect(ctx, w / 2 - 78, 386, 156, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#fffaf0';
    ctx.font = '400 19px "PingFang SC", sans-serif';
    ctx.fillText('轻触进入', w / 2, 409);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const group = new THREE.Group();
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(width, width * (460 / 512) + 0.16, 0.1),
    new THREE.MeshStandardMaterial({ color: '#a97443', roughness: 0.9 })
  );
  board.position.y = 2.4;
  group.add(board);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width * (460 / 512) + 0.16),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.01, roughness: 0.9 })
  );
  face.position.set(0, 2.4, 0.06);
  group.add(face);
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.13, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: '#8e6039', roughness: 0.95 })
  );
  post.position.y = 1.0;
  post.castShadow = true;
  group.add(post);
  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.25, 8),
    new THREE.MeshStandardMaterial({ color: '#7c5738', roughness: 0.9 })
  );
  cap.position.y = 2.7;
  group.add(cap);
  group.userData.face = face;
  group.userData.tex = tex;
  return group;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawStar(ctx, x, y, r, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

export function createAreaRing({ color = '#ffd05a', radius = 2.2 } = {}) {
  const size = 256;
  const tex = canvasTexture(size, size, (ctx) => {
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const outer = size * 0.46;
    const inner = size * 0.38;
    const grd = ctx.createRadialGradient(cx, cx, inner, cx, cx, outer);
    grd.addColorStop(0, 'rgba(255,255,255,0)');
    grd.addColorStop(0.55, `${color}22`);
    grd.addColorStop(1, `${color}00`);
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(cx, cx, outer, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.arc(cx, cx, size * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = `${color}55`;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(cx, cx, size * 0.42, 0, Math.PI * 2);
    ctx.stroke();
  });
  const mat = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity: 0.42, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.1, radius * 2.1), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.04;
  const group = new THREE.Group();
  group.add(mesh);
  return {
    group, mesh,
    update(t, near = false) {
      const pulse = 0.3 + Math.sin(t * 2.2) * 0.08 + (near ? 0.25 : 0);
      mat.opacity = pulse;
      group.scale.setScalar(1 + Math.sin(t * 1.7) * 0.012);
    },
  };
}

export function makeBalloon({ color = '#ff8dad', scale = 1, seed = 1 } = {}) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.02 });
  const balloon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), mat);
  balloon.scale.set(1, 1.16, 1);
  balloon.position.y = 1.2;
  balloon.castShadow = true;
  group.add(balloon);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.09, 8), mat);
  knot.position.y = 0.86;
  knot.rotation.x = Math.PI;
  group.add(knot);
  const string = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 1.1, 4),
    new THREE.MeshBasicMaterial({ color: '#fff7e7' })
  );
  string.position.y = 0.3;
  group.add(string);
  const shine = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 6),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })
  );
  shine.position.set(-0.1, 1.36, 0.23);
  group.add(shine);
  group.rotation.z = (rng() - 0.5) * 0.15;
  group.scale.setScalar(scale);
  return group;
}

export function makeBunting({ colors = ['#ffb4c6', '#ffd76a', '#9fd8ef', '#b9e18e'], length = 6, seed = 1 } = {}) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-length / 2, 0.4, 0),
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(length / 2, 0.4, 0)
  );
  const points = curve.getPoints(32);
  const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#f5e5c8' }));
  group.add(line);
  const n = Math.max(4, Math.round(length / 0.6));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const p = curve.getPoint(t);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 0.5),
      new THREE.MeshStandardMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide, roughness: 0.8 })
    );
    flag.position.copy(p);
    flag.position.y -= 0.25;
    flag.rotation.z = (rng() - 0.5) * 0.15;
    group.add(flag);
  }
  return group;
}

export function createLantern({ color = '#ffd278', scale = 1, cord = 0.8, glow = true } = {}) {
  const group = new THREE.Group();
  const cordMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, cord, 4),
    new THREE.MeshBasicMaterial({ color: '#73513e' })
  );
  cordMesh.position.y = cord / 2;
  group.add(cordMesh);
  const bodyMat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.5, roughness: 0.65, transparent: true, opacity: 0.96,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 12), bodyMat);
  body.scale.set(1, 1.28, 1);
  body.position.y = -0.3;
  group.add(body);
  const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.08, 12), new THREE.MeshStandardMaterial({ color: '#b78548', roughness: 0.7 }));
  cap1.position.y = 0.02;
  group.add(cap1);
  const cap2 = cap1.clone();
  cap2.position.y = -0.62;
  cap2.scale.setScalar(0.8);
  group.add(cap2);
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 8), new THREE.MeshStandardMaterial({ color: '#d18c4a' }));
  tassel.position.y = -0.78;
  tassel.rotation.x = Math.PI;
  group.add(tassel);
  if (glow) {
    const light = new THREE.PointLight(color, 0.4, 4, 2);
    light.position.y = -0.3;
    group.add(light);
    group.userData.light = light;
  }
  group.userData.bodyMat = bodyMat;
  group.scale.setScalar(scale);
  return group;
}

export function projectToScreen(vec3, camera) {
  const v = vec3.clone().project(camera);
  return {
    x: (v.x * 0.5 + 0.5) * window.innerWidth,
    y: (-v.y * 0.5 + 0.5) * window.innerHeight,
    visible: v.z < 1,
  };
}
