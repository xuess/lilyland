import * as THREE from 'three';

/*
 * A tiny pooled sparkle engine used for footsteps, flower pops, firework
 * bursts and all the little moments that make Lilyland feel alive.
 */
export class Sparkles {
  constructor({ max = 700, pixelRatio = 1.8, blending = THREE.AdditiveBlending } = {}) {
    this.max = max;
    this.pointer = 0;
    this.active = 0;
    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.sizeArr = new Float32Array(max);
    this.alphaArr = new Float32Array(max);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.gravity = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.spin = new Float32Array(max);
    this.baseSize = new Float32Array(max);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizeArr, 1));
    this.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphaArr, 1));
    this.geometry.setDrawRange(0, 0);
    this.material = new THREE.ShaderMaterial({
      uniforms: { uPixelRatio: { value: pixelRatio } },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uPixelRatio;
        void main(){
          vColor = aColor;
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uPixelRatio * (160.0 / max(1.0, -mv.z));
        }`,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main(){
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p);
          float glow = smoothstep(0.5, 0.0, d);
          float core = smoothstep(0.18, 0.0, d);
          float star = smoothstep(0.06, 0.0, min(abs(p.x), abs(p.y))) * smoothstep(0.5, 0.0, d);
          vec3 c = vColor * (glow * 1.2 + core * 1.8 + star * 0.5);
          float alpha = max(glow, core) * vAlpha;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(c, alpha);
        }`,
      transparent: true,
      depthWrite: false,
      blending,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.colors = [];
  }

  setPixelRatio(ratio) {
    this.material.uniforms.uPixelRatio.value = ratio;
  }

  _spawn({ x, y, z, vx, vy, vz, color, size, life, gravity, drag }) {
    const i = this.pointer;
    this.pointer = (this.pointer + 1) % this.max;
    this.active = Math.min(this.max, this.active + 1);
    const p = i * 3;
    this.pos[p] = x; this.pos[p + 1] = y; this.pos[p + 2] = z;
    this.vel[p] = vx; this.vel[p + 1] = vy; this.vel[p + 2] = vz;
    const c = color instanceof THREE.Color ? color : new THREE.Color(color);
    this.col[p] = c.r; this.col[p + 1] = c.g; this.col[p + 2] = c.b;
    this.baseSize[i] = size;
    this.sizeArr[i] = size;
    this.alphaArr[i] = 1;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.gravity[i] = gravity;
    this.drag[i] = drag;
  }

  burst(position, {
    count = 18, colors = ['#ffd66a', '#fff4c2', '#ffb0c8'], speed = 2.2, upward = 2.4,
    spread = 1, size = 0.55, life = 1.1, gravity = 2.2, drag = 1.7, radius = 0.2,
  } = {}) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * radius;
      const sp = speed * (0.25 + Math.random() * 0.85);
      const up = upward * (0.4 + Math.random() * 0.85);
      this._spawn({
        x: position.x + Math.cos(a) * r,
        y: position.y + (Math.random() - 0.5) * radius,
        z: position.z + Math.sin(a) * r,
        vx: Math.cos(a) * sp * spread,
        vy: up,
        vz: Math.sin(a) * sp * spread,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: size * (0.5 + Math.random() * 0.9),
        life: life * (0.6 + Math.random() * 0.7),
        gravity,
        drag,
      });
    }
  }

  trail(position, { color = '#fff3b0', size = 0.32, life = 0.55, spread = 0.35 } = {}) {
    this._spawn({
      x: position.x + (Math.random() - 0.5) * spread,
      y: position.y + Math.random() * 0.15,
      z: position.z + (Math.random() - 0.5) * spread,
      vx: (Math.random() - 0.5) * 0.3,
      vy: 0.3 + Math.random() * 0.5,
      vz: (Math.random() - 0.5) * 0.3,
      color,
      size: size * (0.6 + Math.random() * 0.8),
      life: life * (0.6 + Math.random() * 0.7),
      gravity: -0.2,
      drag: 0.6,
    });
  }

  firework(position, { colors = ['#ffc65a', '#ff8fb3', '#9edfff', '#c6a6ff', '#b7ee8a'], count = 110, speed = 9, size = 0.75, life = 2.2 } = {}) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const sp = speed * (0.35 + Math.random() * 0.75);
      this._spawn({
        x: position.x, y: position.y, z: position.z,
        vx: Math.cos(a) * Math.sin(phi) * sp,
        vy: Math.cos(phi) * sp,
        vz: Math.sin(a) * Math.sin(phi) * sp,
        color: colors[i % colors.length],
        size: size * (0.5 + Math.random() * 0.8),
        life: life * (0.55 + Math.random() * 0.75),
        gravity: 1.5,
        drag: 0.65,
      });
    }
  }

  update(dt) {
    if (this.active === 0) {
      this.geometry.setDrawRange(0, 0);
      return;
    }
    const n = this.active;
    for (let i = 0; i < n; i++) {
      const p = i * 3;
      if (this.life[i] <= 0) {
        this.alphaArr[i] = 0;
        continue;
      }
      this.life[i] -= dt;
      const drag = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[p] *= drag;
      this.vel[p + 1] = this.vel[p + 1] * drag - this.gravity[i] * dt;
      this.vel[p + 2] *= drag;
      this.pos[p] += this.vel[p] * dt;
      this.pos[p + 1] += this.vel[p + 1] * dt;
      this.pos[p + 2] += this.vel[p + 2] * dt;
      const k = Math.max(0, this.life[i] / this.maxLife[i]);
      this.alphaArr[i] = Math.min(1, k * 1.7);
      this.sizeArr[i] = this.baseSize[i] * (0.55 + k * 0.65);
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
    this.geometry.attributes.aAlpha.needsUpdate = true;
    this.geometry.setDrawRange(0, n);
    // Reset when everything has faded, so the pool starts fresh.
    let any = false;
    for (let i = 0; i < n; i++) if (this.life[i] > 0) { any = true; break; }
    if (!any) {
      this.active = 0;
      this.pointer = 0;
      this.geometry.setDrawRange(0, 0);
    }
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}

export class FloatingHearts {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this.tex = null;
  }

  pop(position, count = 1) {
    if (!this.tex) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ff8fae';
      ctx.beginPath();
      ctx.moveTo(32, 52);
      ctx.bezierCurveTo(4, 32, 4, 12, 18, 12);
      ctx.bezierCurveTo(26, 12, 32, 19, 32, 22);
      ctx.bezierCurveTo(32, 19, 38, 12, 46, 12);
      ctx.bezierCurveTo(60, 12, 60, 32, 32, 52);
      ctx.fill();
      this.tex = new THREE.CanvasTexture(c);
      this.tex.colorSpace = THREE.SRGBColorSpace;
    }
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      sp.position.copy(position);
      sp.position.x += (Math.random() - 0.5) * 0.6;
      sp.position.z += (Math.random() - 0.5) * 0.3;
      sp.scale.setScalar(0.35 + Math.random() * 0.25);
      this.scene.add(sp);
      this.items.push({ sp, vx: (Math.random() - 0.5) * 0.4, vy: 0.9 + Math.random() * 0.6, life: 1.4, max: 1.4 });
    }
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life -= dt;
      it.sp.position.x += it.vx * dt;
      it.sp.position.y += it.vy * dt;
      it.sp.material.opacity = Math.max(0, it.life / it.max);
      if (it.life <= 0) {
        this.scene.remove(it.sp);
        it.sp.material.dispose();
        this.items.splice(i, 1);
      }
    }
  }

  dispose() {
    for (const it of this.items) {
      this.scene.remove(it.sp);
      it.sp.material.dispose();
    }
    this.items = [];
    if (this.tex) this.tex.dispose();
  }
}
