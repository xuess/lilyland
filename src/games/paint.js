import * as THREE from 'three';
import { MiniGame } from './base.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { icon, starSvg } from '../core/icons.js';
import { pickNarration } from '../core/narration.js';
import { createCharacter, CHARACTERS, createPaintedButterfly } from '../core/characters.js';
import {
  createSky, createLights, createIsland, createGrassField, createFlowerField,
  createPollen, createButterflies, createFallingPetals, makeHeroFlower, makeMushroom,
  makeBunting, createLantern, makeRock, createClouds, canvasTexture, makeCanvas,
  drawStar, roundRect,
} from '../core/scenery.js';
import { Sparkles } from '../core/particles.js';

const W = 1200;
const H = 780;
const COLORS = [
  { c: '#ff6f91', name: '草莓' },
  { c: '#ff9e5e', name: '蜜橘' },
  { c: '#ffd45e', name: '蜂蜜' },
  { c: '#a8d96b', name: '嫩芽' },
  { c: '#59bf8d', name: '叶子' },
  { c: '#6cc9e8', name: '天空' },
  { c: '#7f9ff0', name: '海洋' },
  { c: '#b084e8', name: '葡萄' },
  { c: '#ffb6d5', name: '樱花' },
  { c: '#8b5e4a', name: '巧克力' },
];
const STAMPS = [
  { name: '星星章', icon: 'star', draw: drawStarStamp },
  { name: '爱心章', icon: 'heart', draw: drawHeartStamp },
  { name: '小花章', icon: 'flower', draw: drawFlowerStamp },
  { name: '蝴蝶章', icon: 'butterfly', draw: drawButterflyStamp },
  { name: '太阳章', icon: 'sun', draw: drawSunStamp },
  { name: '闪钻章', icon: 'sparkle', draw: drawSparkleStamp },
];

const TINTS = [
  { c: '#fff5e6', name: '奶油纸' },
  { c: '#eef8ef', name: '薄荷纸' },
  { c: '#fdeef5', name: '樱花纸' },
  { c: '#eaf4fc', name: '天空纸' },
];

const SUBJECTS = [
  {
    id: 'butterfly', name: '蝴蝶', emoji: '🦋', factKey: 'mei',
    crop: { x: 40, y: 50, w: 1120, h: 700 },
    resultTitle: '你的蝴蝶飞起来啦',
    resultLine: '卷卷说：每一笔都是独一无二的颜色，这只蝴蝶只属于你。',
  },
  {
    id: 'ladybug', name: '小瓢虫', emoji: '🐞', factKey: 'dian',
    crop: { x: 240, y: 40, w: 720, h: 680 },
    resultTitle: '你的小瓢虫飞起来啦',
    resultLine: '点点说：小壳上开出了你的颜色，飞起来一定最神气！',
  },
  {
    id: 'bee', name: '小蜜蜂', emoji: '🐝', factKey: 'tian',
    crop: { x: 170, y: 50, w: 860, h: 720 },
    resultTitle: '你的小蜜蜂飞起来啦',
    resultLine: '甜甜说：你给它涂的颜色，闻起来都是甜甜的蜂蜜味！',
  },
  {
    id: 'snail', name: '小蜗牛', emoji: '🐌', factKey: 'juan',
    crop: { x: 140, y: 170, w: 860, h: 520 },
    resultTitle: '你的小蜗牛画好啦',
    resultLine: '卷卷说：贝壳上的花纹，是只有你才画得出来的风景。',
  },
  {
    id: 'firefly', name: '萤火虫', emoji: '✨', factKey: 'shan',
    crop: { x: 210, y: 80, w: 780, h: 680 },
    resultTitle: '你的萤火虫亮起来啦',
    resultLine: '闪闪说：你给它涂的颜色，把整个夜晚都照亮了。',
  },
];

const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));

const INKY = '#5b4058';

function pageInk(ctx, width = 8, color = INKY) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}

function pageDot(ctx, x, y, r, color = '#4a3444') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function pageEye(ctx, x, y, rx = 22, ry = 26) {
  ctx.fillStyle = '#fffdf5';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3e2d3e';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 3, rx * 0.5, ry * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - rx * 0.22, y - ry * 0.22, 3.6, 0, Math.PI * 2);
  ctx.fill();
}

function pageSmile(ctx, x, y, r = 16) {
  pageInk(ctx, 4, '#4b2d43');
  ctx.beginPath();
  ctx.arc(x, y, r, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();
}

function pageCheeks(ctx, x1, x2, y, rx = 15, ry = 8) {
  ctx.fillStyle = 'rgba(255,155,185,.55)';
  ctx.beginPath(); ctx.ellipse(x1, y, rx, ry, 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x2, y, rx, ry, -0.16, 0, Math.PI * 2); ctx.fill();
}

function buildWingPaths() {
  const upperL = new Path2D();
  upperL.moveTo(570, 334);
  upperL.bezierCurveTo(480, 190, 250, 92, 118, 190);
  upperL.bezierCurveTo(30, 260, 60, 420, 190, 480);
  upperL.bezierCurveTo(330, 548, 500, 470, 574, 422);
  upperL.closePath();
  const lowerL = new Path2D();
  lowerL.moveTo(560, 468);
  lowerL.bezierCurveTo(468, 522, 360, 688, 260, 704);
  lowerL.bezierCurveTo(160, 720, 176, 592, 260, 520);
  lowerL.bezierCurveTo(350, 446, 478, 440, 558, 512);
  lowerL.closePath();
  const upperR = new Path2D();
  upperR.moveTo(630, 334);
  upperR.bezierCurveTo(720, 190, 950, 92, 1082, 190);
  upperR.bezierCurveTo(1170, 260, 1140, 420, 1010, 480);
  upperR.bezierCurveTo(870, 548, 700, 470, 626, 422);
  upperR.closePath();
  const lowerR = new Path2D();
  lowerR.moveTo(640, 468);
  lowerR.bezierCurveTo(732, 522, 840, 688, 940, 704);
  lowerR.bezierCurveTo(1040, 720, 1024, 592, 940, 520);
  lowerR.bezierCurveTo(850, 446, 722, 440, 642, 512);
  lowerR.closePath();
  const all = new Path2D();
  all.addPath(upperL);
  all.addPath(lowerL);
  all.addPath(upperR);
  all.addPath(lowerR);
  return { upperL, lowerL, upperR, lowerR, all };
}

function drawStarStamp(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i / 10 * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHeartStamp(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 40, r / 40);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.bezierCurveTo(-52, -8, -30, -46, 0, -22);
  ctx.bezierCurveTo(30, -46, 52, -8, 0, 26);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFlowerStamp(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.42, r * 0.26, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.fillStyle = '#ffe27a';
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawButterflyStamp(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,.78)';
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * r * 0.42, -r * 0.22, r * 0.36, r * 0.5, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(side * r * 0.32, r * 0.34, r * 0.26, r * 0.32, side * -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#5b3f63';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.075, r * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5b3f63';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-r * 0.04, -r * 0.4); ctx.quadraticCurveTo(-r * 0.2, -r * 0.66, -r * 0.3, -r * 0.7);
  ctx.moveTo(r * 0.04, -r * 0.4); ctx.quadraticCurveTo(r * 0.2, -r * 0.66, r * 0.3, -r * 0.7);
  ctx.stroke();
  ctx.restore();
}

function drawSunStamp(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,.7)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.13) * r * 0.6, Math.sin(a - 0.13) * r * 0.6);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + 0.13) * r * 0.6, Math.sin(a + 0.13) * r * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSparkleStamp(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,.82)';
  ctx.lineWidth = 2.5;
  const star4 = (sx, sy, s) => {
    ctx.beginPath();
    ctx.moveTo(sx, sy - s);
    ctx.quadraticCurveTo(sx + s * 0.16, sy - s * 0.16, sx + s, sy);
    ctx.quadraticCurveTo(sx + s * 0.16, sy + s * 0.16, sx, sy + s);
    ctx.quadraticCurveTo(sx - s * 0.16, sy + s * 0.16, sx - s, sy);
    ctx.quadraticCurveTo(sx - s * 0.16, sy - s * 0.16, sx, sy - s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  star4(0, 0, r * 0.68);
  star4(r * 0.52, -r * 0.5, r * 0.24);
  star4(-r * 0.5, r * 0.42, r * 0.2);
  ctx.restore();
}

export class PaintGame extends MiniGame {
  constructor(app) {
    super(app, 'paint');
    this.tool = 'brush';
    this.color = COLORS[0].c;
    this.rainbow = false;
    this.stamp = 0;
    this.subjectId = SUBJECT_MAP[app.save.paintSubject] ? app.save.paintSubject : 'butterfly';
    this.mirror = this.subjectId === 'butterfly';
    this.strokes = 0;
    this.colorSet = new Set();
    this.drawing = false;
    this.lastPoint = null;
    this.undoStack = [];
    this.brushSize = 16;
    this.baseTint = TINTS[0].c;
    this._lastPaintSfx = 0;
    this.releaseT = 0;
    this.released = false;
    this.bloomStrength = 0.4;
    this.bloomThreshold = 0.84;
    this.exposure = 1.02;
  }

  async enter() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 300);
    this.sky = createSky(this.scene, { phase: 'day', clouds: 8 });
    this.lights = createLights(this.scene, { shadow: true, shadowSize: (navigator.maxTouchPoints || 0) > 0 || window.innerWidth < 800 ? 1024 : 2048 });
    this.lights.apply(this.sky.current, 1);
    this.island = createIsland({ radius: 16, seed: 181 });
    this.scene.add(this.island.group);
    this.buildGarden();
    this.grass = createGrassField({ count: 900, radius: 15, seed: 182, y: 0.02, exclusions: [{ x: 0, z: 0, r: 4 }, { x: -5.7, z: -1, r: 2.5 }, { x: 5.5, z: -2, r: 2.8 }] });
    this.scene.add(this.grass.mesh);
    this.flowers = createFlowerField({ count: 100, radius: 14.5, seed: 183, y: 0.03 });
    this.scene.add(this.flowers.group);
    this.butterflies = createButterflies({ count: 7, center: [0, 2, -1], radius: 8, seed: 184, scale: 0.4 });
    this.scene.add(this.butterflies.group);
    this.pollen = createPollen({ count: 70, bounds: { x: 13, y: 5, z: 11 }, center: [0, 0, 0], seed: 185, size: 0.7, color: '#fff1c0' });
    this.scene.add(this.pollen.points);
    this.petals = createFallingPetals({ count: 20, bounds: { x: 13, y: 8, z: 11 }, seed: 186 });
    this.scene.add(this.petals.mesh);
    this.clouds = createClouds(5, { radius: 28, y: 9, seed: 187 });
    this.scene.add(this.clouds.group);
    this.sparkles = new Sparkles({ max: 500, pixelRatio: this.app.pixelRatio });
    this.scene.add(this.sparkles.points);

    this.buildUI();
    this.resize();
    this.showIntro({
      kicker: 'PAINT WITH JUAN JUAN',
      description: '选一位小虫虫朋友——蝴蝶、小瓢虫、小蜜蜂、小蜗牛或者萤火虫，给它涂上喜欢的颜色。打开<b>小镜子</b>，另一边也会一起变漂亮。画好之后，朋友就会带着你的颜色飞起来！',
      tips: [
        { icon: 'brush', text: '先选一位朋友' },
        { icon: 'flower', text: '小镜子帮你对称' },
        { icon: 'heart', text: '没有画错这回事' },
      ],
      starNote: '完成一幅蝴蝶画，点亮一颗色彩星星',
      onStart: () => this.startPaint(),
      startLabel: '拿起画笔',
    });
    audio.playMusic('paint');
  }

  buildGarden() {
    // rainbow
    const rainbow = new THREE.Group();
    const cols = ['#ff9eb5', '#ffbd62', '#ffe079', '#a8da80', '#88d7e9', '#bba0ee'];
    for (let i = 0; i < cols.length; i++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(3.2 - i * 0.18, 0.12, 6, 64, Math.PI),
        new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.7, emissive: cols[i], emissiveIntensity: 0.12 })
      );
      rainbow.add(arc);
    }
    rainbow.position.set(5.6, 2.0, -2.5);
    rainbow.rotation.y = -0.3;
    this.scene.add(rainbow);
    // giant mushroom
    const mush = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.72, 3.4, 12), new THREE.MeshStandardMaterial({ color: '#fff0d2', roughness: 0.9 }));
    stem.position.y = 1.7;
    mush.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(2.2, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: '#b58fe4', roughness: 0.7 }));
    cap.position.y = 3.3;
    cap.scale.y = 0.5;
    mush.add(cap);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffeaf4', roughness: 0.8 }));
      dot.position.set(Math.cos(a) * 1.2, 3.45 + Math.sin(a) * 0.2, Math.sin(a) * 1.2);
      dot.scale.y = 0.3;
      mush.add(dot);
    }
    mush.position.set(-5.8, 0, -1.6);
    mush.rotation.z = -0.06;
    this.scene.add(mush);
    // easel
    const easel = new THREE.Group();
    easel.position.set(4.4, 0, 1.6);
    easel.rotation.y = -0.4;
    const wood = new THREE.MeshStandardMaterial({ color: '#b18152', roughness: 0.9 });
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.2, 5), wood);
      leg.position.set(side * 0.6, 1.1, 0);
      leg.rotation.z = side * 0.16;
      easel.add(leg);
    }
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.8, 5), wood);
    back.position.set(0, 0.9, -0.5);
    back.rotation.x = -0.35;
    easel.add(back);
    const canvasTex = canvasTexture(300, 240, (ctx, w, h) => {
      ctx.fillStyle = '#fffaf0';
      ctx.fillRect(0, 0, w, h);
      const cols2 = ['#ff9eb5', '#ffd15c', '#9fd982', '#8bd6e9', '#c0a5ee'];
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = cols2[i % cols2.length];
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(30 + Math.random() * (w - 60), 30 + Math.random() * (h - 60), 14 + Math.random() * 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
    const canvasBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.12), new THREE.MeshStandardMaterial({ map: canvasTex, roughness: 0.9, side: THREE.DoubleSide }));
    canvasBoard.position.set(0, 1.55, 0.12);
    easel.add(canvasBoard);
    this.scene.add(easel);
    // 卷卷
    this.juan = createCharacter('juan', { scale: 1.5 });
    this.juan.group.position.set(-4.8, 0, 3.1);
    this.juan.group.rotation.y = 0.28;
    this.scene.add(this.juan.group);
    // floating paint splashes
    this.paintDrops = [];
    for (let i = 0; i < 12; i++) {
      const color = COLORS[i % COLORS.length].c;
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.12 + (i % 3) * 0.05, 10, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.35 }));
      const a = (i / 12) * Math.PI * 2;
      drop.position.set(Math.cos(a) * (6.5 + (i % 3)), 1.2 + (i % 5) * 0.55, -1.5 + Math.sin(a) * 2.2);
      drop.userData = { baseY: drop.position.y, phase: i * 1.1 };
      this.scene.add(drop);
      this.paintDrops.push(drop);
    }
  }

  buildUI() {
    const layer = this.mountLayer();
    layer.innerHTML = `
      ${this.header({ score: `<span class="paint-title-mini">${icon('brush')}</span>` })}
      <div class="paint-ui" data-paint-ui>
        <div class="paint-paper">
          <div class="paper-tape"></div>
          <div class="paint-paper-head">
            <span class="paint-paper-title">给朋友穿上彩虹</span>
            <div class="paint-subjects" data-subjects>
              ${SUBJECTS.map(s => `<button class="paint-subject ${s.id === this.subjectId ? 'on' : ''}" data-subject="${s.id}" aria-label="${s.name}"><span>${s.emoji}</span><i>${s.name}</i></button>`).join('')}
            </div>
          </div>
          <div class="paint-canvas-wrap">
            <canvas data-paint-canvas width="1200" height="780"></canvas>
            <canvas data-paint-overlay width="1200" height="780" class="paint-overlay"></canvas>
            <div class="paint-tip" data-paint-tip>选一个颜色，在朋友身上轻轻画～</div>
          </div>
        </div>
        <div class="paint-dock">
          <div class="paint-colors" data-colors>
            ${COLORS.map((c, i) => `<button class="paint-color ${i === 0 ? 'selected' : ''}" data-color="${c.c}" style="--pigment:${c.c}" title="${c.name}" aria-label="${c.name}"></button>`).join('')}
            <button class="paint-color rainbow" data-rainbow="1" title="彩虹笔" aria-label="彩虹笔"><span>✦</span></button>
          </div>
          <div class="paint-options">
            <span class="paint-option-label">笔尖</span>
            <button class="paint-size" data-size="10" aria-label="细笔尖" title="细笔尖"><i style="width:5px;height:5px"></i></button>
            <button class="paint-size on" data-size="16" aria-label="中笔尖" title="中笔尖"><i style="width:9px;height:9px"></i></button>
            <button class="paint-size" data-size="28" aria-label="粗笔尖" title="粗笔尖"><i style="width:15px;height:15px"></i></button>
            <span class="paint-option-sep"></span>
            <span class="paint-option-label">底色</span>
            ${TINTS.map((t, i) => `<button class="paint-tint ${i === 0 ? 'on' : ''}" data-tint="${t.c}" style="--tint:${t.c}" title="${t.name}" aria-label="${t.name}"></button>`).join('')}
          </div>
          <div class="paint-tools">
            <button class="paint-tool active" data-tool="brush">${icon('brush')}<span>画笔</span></button>
            <button class="paint-tool" data-tool="stamp">${icon('star')}<span data-stamp-name>星星章</span></button>
            <button class="paint-tool" data-tool="eraser">${icon('eraser')}<span>橡皮</span></button>
            <button class="paint-tool on" data-mirror>${icon('flower')}<span>小镜子</span></button>
            <button class="paint-tool" data-undo>${icon('undo')}<span>撤销</span></button>
            <button class="paint-tool" data-clear>${icon('trash')}<span>清空</span></button>
            <button class="btn green paint-finish" data-finish>${icon('check')} 画好啦</button>
          </div>
        </div>
      </div>
    `;
    this.layer = layer;
    this.paintUI = layer.querySelector('[data-paint-ui]');
    this.paintCanvas = layer.querySelector('[data-paint-canvas]');
    this.overlayCanvas = layer.querySelector('[data-paint-overlay]');
    this.paintCanvasWrap = layer.querySelector('.paint-canvas-wrap');
    this.ctx = this.paintCanvas.getContext('2d');
    this.octx = this.overlayCanvas.getContext('2d');
    this.tipEl = layer.querySelector('[data-paint-tip]');
    this.bindHeader();
    this.bindPaintUI();
    this.paintClip = this.buildPaintClip();
    this.resetCanvas(true);
    this.applyTint();
    this.drawOverlay();
    this.updateMirrorButton();
    this.bindCanvas();
  }

  updateMirrorButton() {
    const btn = this.layer?.querySelector('[data-mirror]');
    if (!btn) return;
    const isButterfly = this.subjectId === 'butterfly';
    if (!isButterfly) this.mirror = false;
    btn.classList.toggle('muted', !isButterfly);
    btn.classList.toggle('on', this.mirror);
    btn.setAttribute('aria-disabled', String(!isButterfly));
    btn.title = isButterfly ? '左右对称的小镜子' : '小镜子只给蝴蝶用';
    btn.setAttribute('aria-label', btn.title);
  }

  get subject() {
    return SUBJECT_MAP[this.subjectId] || SUBJECTS[0];
  }

  buildPaintClip() {
    if (this.subjectId === 'butterfly') {
      this.wingPaths = buildWingPaths();
      return this.wingPaths.all;
    }
    const clip = new Path2D();
    if (this.subjectId === 'ladybug') clip.ellipse(600, 455, 235, 215, 0, 0, Math.PI * 2);
    else if (this.subjectId === 'bee') clip.ellipse(600, 470, 182, 238, 0, 0, Math.PI * 2);
    else if (this.subjectId === 'snail') clip.arc(520, 400, 210, 0, Math.PI * 2);
    else if (this.subjectId === 'firefly') clip.ellipse(600, 548, 168, 192, 0, 0, Math.PI * 2);
    return clip;
  }

  async switchSubject(id) {
    if (!SUBJECT_MAP[id] || id === this.subjectId || this.released) return;
    if (this.strokes > 2) {
      const ok = await ui.confirm({
        title: '换一位朋友来画？', text: '现在画纸上的颜色会重新开始，不过你随时可以再画。', ok: '换朋友', cancel: '继续画',
        iconChar: '🎨', target: this.layer,
      });
      if (!ok) return;
    }
    this.subjectId = id;
    this.app.save.paintSubject = id;
    this.mirror = id === 'butterfly';
    this.paintClip = this.buildPaintClip();
    this.strokes = 0;
    this.colorSet.clear();
    this.undoStack = [];
    this.tipEl?.classList.remove('hidden');
    this.layer.querySelectorAll('[data-subject]').forEach(b => b.classList.toggle('on', b.dataset.subject === id));
    if (this.tipEl) this.tipEl.textContent = `给${this.subject.name}涂上颜色吧～`;
    this.updateMirrorButton();
    this.resetCanvas(true);
    this.drawOverlay();
    audio.sfx('whoosh');
  }

  applyTint() {
    if (!this.paintCanvasWrap) return;
    this.paintCanvasWrap.style.background = `radial-gradient(90% 100% at 50% 18%, #fffdf8, ${this.baseTint})`;
  }

  bindPaintUI() {
    this.layer.querySelectorAll('[data-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.color = btn.dataset.color;
        this.rainbow = false;
        this.tool = 'brush';
        this.layer.querySelectorAll('[data-color],[data-rainbow]').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.updateTools();
        audio.sfx('paint', { freq: 620 });
        this.tipEl?.classList.add('hidden');
      });
    });
    this.layer.querySelector('[data-rainbow]').addEventListener('click', (e) => {
      this.rainbow = true;
      this.tool = 'brush';
      this.layer.querySelectorAll('[data-color],[data-rainbow]').forEach(b => b.classList.remove('selected'));
      e.currentTarget.classList.add('selected');
      this.updateTools();
      audio.sfx('sparkle');
      this.tipEl?.classList.add('hidden');
    });
    this.layer.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool;
        if (tool === 'stamp' && this.tool === 'stamp') {
          this.stamp = (this.stamp + 1) % STAMPS.length;
          btn.querySelector('[data-stamp-name]').textContent = STAMPS[this.stamp].name;
          btn.querySelector('.ic').outerHTML = icon(STAMPS[this.stamp].icon);
        }
        this.tool = tool;
        if (tool === 'brush' && this.rainbow === true) this.rainbow = false;
        this.updateTools();
        audio.sfx('tap');
        this.tipEl?.classList.add('hidden');
      });
    });
    this.layer.querySelectorAll('[data-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.brushSize = Number(btn.dataset.size) || 16;
        this.layer.querySelectorAll('[data-size]').forEach(b => b.classList.toggle('on', b === btn));
        audio.sfx('tap');
      });
    });
    this.layer.querySelectorAll('[data-tint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.baseTint = btn.dataset.tint;
        this.layer.querySelectorAll('[data-tint]').forEach(b => b.classList.toggle('on', b === btn));
        this.applyTint();
        audio.sfx('paint', { freq: 700 });
      });
    });
    const mirrorBtn = this.layer.querySelector('[data-mirror]');
    mirrorBtn.addEventListener('click', () => {
      if (this.subjectId !== 'butterfly') {
        ui.toast('小镜子只给蝴蝶用哦～', '🪞', 1500);
        audio.sfx('tap');
        return;
      }
      this.mirror = !this.mirror;
      mirrorBtn.classList.toggle('on', this.mirror);
      audio.sfx('tap');
    });
    this.layer.querySelector('[data-undo]').addEventListener('click', () => this.undo());
    this.layer.querySelector('[data-clear]').addEventListener('click', () => {
      ui.confirm({
        title: '重新画一位朋友？', text: '现在的画会消失哦，不过你随时可以再画。', ok: '重新画', cancel: '继续画',
        iconChar: '🎨', target: this.layer,
      }).then((ok) => {
        if (!ok) return;
        this.saveUndo();
        this.resetCanvas(true);
        this.strokes = 0;
        this.colorSet.clear();
        this.tipEl?.classList.remove('hidden');
        audio.sfx('whoosh');
      });
    });
    this.layer.querySelectorAll('[data-subject]').forEach((btn) => {
      btn.addEventListener('click', () => this.switchSubject(btn.dataset.subject));
    });
    this.layer.querySelector('[data-finish]').addEventListener('click', () => this.finishPainting());
  }

  updateTools() {
    this.layer.querySelectorAll('[data-tool]').forEach(b => {
      const active = b.dataset.tool === this.tool;
      b.classList.toggle('active', active);
    });
    this.paintCanvas.style.cursor = this.tool === 'eraser' ? 'cell' : 'crosshair';
  }

  resetCanvas(initial = false) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.clip(this.paintClip);
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    if (!initial) this.saveUndoForReset?.();
  }

  drawOverlay() {
    const ctx = this.octx;
    ctx.clearRect(0, 0, W, H);
    if (this.subjectId === 'ladybug') this.drawLadybugPage(ctx);
    else if (this.subjectId === 'bee') this.drawBeePage(ctx);
    else if (this.subjectId === 'snail') this.drawSnailPage(ctx);
    else if (this.subjectId === 'firefly') this.drawFireflyPage(ctx);
    else this.drawButterflyPage();
  }

  drawLadybugPage(ctx) {
    ctx.save();
    // little legs behind the shell
    pageInk(ctx, 11, '#4a3444');
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y = 390 + i * 90;
        ctx.beginPath();
        ctx.moveTo(600 + side * 205, y);
        ctx.quadraticCurveTo(600 + side * 300, y + 45, 600 + side * 335, y + 105);
        ctx.stroke();
      }
    }
    // antennae
    ctx.beginPath();
    ctx.moveTo(555, 150); ctx.quadraticCurveTo(505, 82, 460, 72);
    ctx.moveTo(645, 150); ctx.quadraticCurveTo(695, 82, 740, 72);
    ctx.stroke();
    pageDot(ctx, 460, 72, 15);
    pageDot(ctx, 740, 72, 15);
    // shell
    pageInk(ctx, 9);
    ctx.beginPath();
    ctx.ellipse(600, 455, 238, 218, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(600, 252);
    ctx.lineTo(600, 668);
    ctx.stroke();
    // spots
    const spots = [[470, 392, 44], [702, 382, 38], [532, 512, 50], [736, 522, 33], [418, 548, 28], [658, 612, 25], [478, 302, 22]];
    for (const [x, y, r] of spots) {
      pageDot(ctx, x, y, r, '#43303f');
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.beginPath();
      ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    // head
    ctx.fillStyle = '#4a3444';
    ctx.beginPath();
    ctx.ellipse(600, 205, 106, 97, 0, 0, Math.PI * 2);
    ctx.fill();
    pageEye(ctx, 562, 196, 24, 27);
    pageEye(ctx, 638, 196, 24, 27);
    pageCheeks(ctx, 515, 685, 238, 16, 9);
    pageSmile(ctx, 600, 230, 15);
    // shine
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(600, 455, 196, Math.PI * 1.1, Math.PI * 1.33);
    ctx.stroke();
    ctx.restore();
  }

  drawBeePage(ctx) {
    ctx.save();
    // wings
    for (const side of [-1, 1]) {
      ctx.fillStyle = 'rgba(226,246,255,.72)';
      ctx.strokeStyle = 'rgba(120,170,200,.6)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(600 + side * 232, 300, 156, 92, side * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120,170,200,.36)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(600 + side * 150, 282);
      ctx.quadraticCurveTo(600 + side * 250, 262, 600 + side * 342, 318);
      ctx.stroke();
    }
    // arms
    pageInk(ctx, 10, '#4a3444');
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(600 + side * 112, 560);
      ctx.quadraticCurveTo(600 + side * 220, 602, 600 + side * 238, 672);
      ctx.stroke();
    }
    // antennae
    ctx.beginPath();
    ctx.moveTo(560, 150); ctx.quadraticCurveTo(520, 92, 474, 82);
    ctx.moveTo(640, 150); ctx.quadraticCurveTo(680, 92, 726, 82);
    ctx.stroke();
    pageDot(ctx, 474, 82, 13);
    pageDot(ctx, 726, 82, 13);
    // body
    pageInk(ctx, 9);
    ctx.beginPath();
    ctx.ellipse(600, 470, 184, 240, 0, 0, Math.PI * 2);
    ctx.stroke();
    // stripes
    ctx.save();
    const body = new Path2D();
    body.ellipse(600, 470, 182, 238, 0, 0, Math.PI * 2);
    ctx.clip(body);
    ctx.fillStyle = '#4a3444';
    for (const y of [372, 474, 576]) {
      ctx.beginPath();
      ctx.ellipse(600, y, 205, 31, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // stinger
    ctx.fillStyle = '#4a3444';
    ctx.beginPath();
    ctx.moveTo(575, 700);
    ctx.lineTo(600, 750);
    ctx.lineTo(625, 700);
    ctx.closePath();
    ctx.fill();
    // head
    ctx.beginPath();
    ctx.ellipse(600, 228, 99, 93, 0, 0, Math.PI * 2);
    ctx.fill();
    pageEye(ctx, 564, 218, 22, 26);
    pageEye(ctx, 636, 218, 22, 26);
    pageCheeks(ctx, 520, 680, 258, 15, 8);
    pageSmile(ctx, 600, 254, 14);
    // shine
    ctx.strokeStyle = 'rgba(255,255,255,.45)';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(600, 470, 202, Math.PI * 1.08, Math.PI * 1.35);
    ctx.stroke();
    ctx.restore();
  }

  drawSnailPage(ctx) {
    ctx.save();
    // body
    const bodyGrad = ctx.createLinearGradient(0, 420, 0, 660);
    bodyGrad.addColorStop(0, '#f7e4bd');
    bodyGrad.addColorStop(1, '#efd3a2');
    pageInk(ctx, 9);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(230, 560);
    ctx.bezierCurveTo(330, 520, 650, 500, 780, 430);
    ctx.bezierCurveTo(858, 392, 916, 396, 932, 456);
    ctx.bezierCurveTo(950, 526, 900, 585, 830, 592);
    ctx.bezierCurveTo(600, 642, 400, 662, 230, 662);
    ctx.bezierCurveTo(180, 642, 180, 580, 230, 560);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // eye stalks
    pageInk(ctx, 14, '#e6bd8a');
    ctx.beginPath();
    ctx.moveTo(848, 420); ctx.lineTo(806, 332);
    ctx.moveTo(898, 420); ctx.lineTo(938, 332);
    ctx.stroke();
    for (const [x, y, dir] of [[806, 332, 1], [938, 332, -1]]) {
      ctx.fillStyle = '#fffdf5';
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
      pageInk(ctx, 6);
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.stroke();
      pageDot(ctx, x + dir * 3, y + 5, 11, '#3e2d3e');
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x - 4, y - 6, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    // smile + cheeks
    pageSmile(ctx, 872, 502, 21);
    pageCheeks(ctx, 818, 926, 514, 17, 9);
    // reveal the shell so paint shows through
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(520, 400, 209, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // shell rim + spiral
    pageInk(ctx, 10);
    ctx.beginPath();
    ctx.arc(520, 400, 214, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 7;
    for (const [r, a0, a1] of [[152, 0.4, Math.PI * 1.45], [100, Math.PI * 1.45, Math.PI * 2.6], [50, Math.PI * 2.6, Math.PI * 4.15]]) {
      ctx.beginPath();
      ctx.arc(520, 400, r, a0, a1);
      ctx.stroke();
    }
    // little shell highlights
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    for (const [x, y, r] of [[392, 296, 5], [440, 270, 3.4], [622, 300, 4]]) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawFireflyPage(ctx) {
    ctx.save();
    // wings
    for (const side of [-1, 1]) {
      ctx.fillStyle = 'rgba(228,246,255,.7)';
      ctx.strokeStyle = 'rgba(120,170,200,.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(600 + side * 208, 360, 164, 84, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // legs
    pageInk(ctx, 9, '#4a3444');
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(600 + side * 66, 424 + i * 62);
        ctx.quadraticCurveTo(600 + side * 158, 474 + i * 62, 600 + side * 192, 524 + i * 62);
        ctx.stroke();
      }
    }
    // abdomen outline
    pageInk(ctx, 9);
    ctx.beginPath();
    ctx.ellipse(600, 548, 168, 192, 0, 0, Math.PI * 2);
    ctx.stroke();
    // warm glow wash over the tummy
    const glow = ctx.createRadialGradient(600, 548, 28, 600, 548, 214);
    glow.addColorStop(0, 'rgba(255,236,150,.34)');
    glow.addColorStop(1, 'rgba(255,236,150,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(600, 548, 166, 190, 0, 0, Math.PI * 2);
    ctx.fill();
    // thorax
    ctx.fillStyle = '#4a3a54';
    ctx.beginPath();
    ctx.ellipse(600, 356, 112, 96, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [x, y] of [[560, 332], [640, 332], [600, 386]]) pageDot(ctx, x, y, 8, 'rgba(255,230,160,.55)');
    // head
    ctx.fillStyle = '#4a3a54';
    ctx.beginPath();
    ctx.ellipse(600, 236, 85, 79, 0, 0, Math.PI * 2);
    ctx.fill();
    pageEye(ctx, 570, 228, 18, 21);
    pageEye(ctx, 630, 228, 18, 21);
    pageSmile(ctx, 600, 256, 12);
    // antennae
    pageInk(ctx, 7, '#4a3a54');
    ctx.beginPath();
    ctx.moveTo(556, 178); ctx.quadraticCurveTo(516, 118, 470, 108);
    ctx.moveTo(644, 178); ctx.quadraticCurveTo(684, 118, 730, 108);
    ctx.stroke();
    pageDot(ctx, 470, 108, 12);
    pageDot(ctx, 730, 108, 12);
    // sparkles
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      pageDot(ctx, 600 + Math.cos(a) * 232, 548 + Math.sin(a) * 232, 4 + (i % 2) * 2.2, 'rgba(255,238,160,.8)');
    }
    ctx.restore();
  }

  drawButterflyPage() {
    const ctx = this.octx;
    // wing base outlines
    ctx.save();
    ctx.strokeStyle = '#5b4058';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.globalAlpha = 0.9;
    for (const p of [this.wingPaths.upperL, this.wingPaths.lowerL, this.wingPaths.upperR, this.wingPaths.lowerR]) {
      ctx.stroke(p);
    }
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 4;
    // veins
    const veins = [
      [570, 340, 250, 210], [560, 380, 140, 340], [560, 420, 260, 450],
      [640, 340, 950, 210], [640, 380, 1060, 340], [640, 420, 940, 450],
      [552, 500, 320, 660], [548, 530, 260, 545], [648, 500, 880, 660], [652, 530, 940, 545],
    ];
    for (const [x1, y1, x2, y2] of veins) {
      const cx = (x1 + x2) / 2 + (y2 - y1) * 0.16;
      const cy = (y1 + y2) / 2 - (x2 - x1) * 0.12;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
    }
    // little decorative dots
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#5b4058';
    for (const [x, y, r] of [[210, 280, 5], [280, 350, 3], [160, 400, 4], [300, 600, 4], [360, 650, 3], [990, 280, 5], [920, 350, 3], [1040, 400, 4], [900, 600, 4], [840, 650, 3]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // body
    ctx.save();
    ctx.translate(600, 0);
    // antennae
    ctx.strokeStyle = '#4a2d58';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, 260); ctx.bezierCurveTo(-40, 200, -110, 170, -130, 112);
    ctx.moveTo(18, 260); ctx.bezierCurveTo(40, 200, 110, 170, 130, 112);
    ctx.stroke();
    // antennae hearts
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 130, 108);
      ctx.fillStyle = '#ff8fb4';
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.bezierCurveTo(-20, -6, -12, -18, 0, -8);
      ctx.bezierCurveTo(12, -18, 20, -6, 0, 10);
      ctx.fill();
      ctx.restore();
    }
    // body capsule
    const bg = ctx.createLinearGradient(0, 280, 0, 650);
    bg.addColorStop(0, '#7f63a2');
    bg.addColorStop(1, '#5b426f');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-38, 300);
    ctx.bezierCurveTo(-55, 360, -50, 560, -12, 630);
    ctx.quadraticCurveTo(0, 650, 12, 630);
    ctx.bezierCurveTo(50, 560, 55, 360, 38, 300);
    ctx.quadraticCurveTo(0, 280, -38, 300);
    ctx.fill();
    // head
    ctx.fillStyle = '#8c6cb3';
    ctx.beginPath();
    ctx.arc(0, 300, 60, 0, Math.PI * 2);
    ctx.fill();
    // eyes
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fffdf5';
      ctx.beginPath();
      ctx.ellipse(side * 24, 294, 22, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3e2d4e';
      ctx.beginPath();
      ctx.ellipse(side * 24 + side * 3, 298, 11, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(side * 24 - 4, 290, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // cheeks
    ctx.fillStyle = 'rgba(255,155,185,.55)';
    ctx.beginPath(); ctx.ellipse(-48, 320, 14, 8, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(48, 320, 14, 8, -0.2, 0, Math.PI * 2); ctx.fill();
    // smile
    ctx.strokeStyle = '#4b2d43';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 318, 15, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
    // body dots
    ctx.fillStyle = 'rgba(255,214,240,.62)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 400 + i * 48, 9 - i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  bindCanvas() {
    const c = this.paintCanvas;
    const getPoint = (e) => {
      const r = c.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * W,
        y: ((e.clientY - r.top) / r.height) * H,
      };
    };
    c.addEventListener('pointerdown', (e) => {
      if (this.released) return;
      e.preventDefault();
      try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      this.saveUndo();
      this.drawing = true;
      this.lastPoint = getPoint(e);
      this.tipEl?.classList.add('hidden');
      if (this.tool === 'stamp') {
        this.placeStamp(this.lastPoint);
        this.drawing = false;
      } else {
        this.drawSegment(this.lastPoint, this.lastPoint);
      }
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.drawing || this.released) return;
      e.preventDefault();
      const p = getPoint(e);
      this.drawSegment(this.lastPoint, p);
      this.lastPoint = p;
    });
    const end = (e) => {
      if (!this.drawing) return;
      this.drawing = false;
      this.lastPoint = null;
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    c.addEventListener('pointerleave', (e) => {
      if (e.buttons === 0) end(e);
    });
  }

  currentPaintColor() {
    if (!this.rainbow) return this.color;
    const hue = (this.strokes * 35 + performance.now() * 0.06) % 360;
    return `hsl(${hue} 80% 66%)`;
  }

  drawSegment(a, b) {
    const ctx = this.ctx;
    const color = this.currentPaintColor();
    if (this.tool !== 'eraser') this.colorSet.add(this.rainbow ? 'rainbow' : this.color);
    this.strokes++;
    if (this.tool !== 'eraser') {
      const now = performance.now();
      if (now - this._lastPaintSfx > 120) {
        this._lastPaintSfx = now;
        const notes = [523.25, 587.33, 659.25, 783.99, 880];
        const idx = Math.max(0, Math.min(notes.length - 1, Math.floor((b.x / W) * notes.length)));
        audio.sfx('paint', { freq: notes[idx] });
      }
    }
    ctx.save();
    ctx.clip(this.paintClip);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (this.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 40;
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = this.brushSize;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.94;
    }
    const draw = (x1, y1, x2, y2) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (this.tool !== 'eraser' && this.rainbow) {
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        for (let i = 0; i < 2; i++) {
          const t = Math.random();
          const sx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 26;
          const sy = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 26;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.8 + Math.random() * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
    draw(a.x, a.y, b.x, b.y);
    if (this.mirror) draw(W - a.x, a.y, W - b.x, b.y);
    ctx.restore();
  }

  placeStamp(p) {
    const ctx = this.ctx;
    const color = this.currentPaintColor();
    this.colorSet.add(this.rainbow ? 'rainbow' : this.color);
    this.strokes++;
    ctx.save();
    ctx.clip(this.paintClip);
    const drawOne = (x, y) => {
      STAMPS[this.stamp].draw(ctx, x, y, this.stamp === 1 ? 40 : this.stamp === 3 ? 42 : 38, color);
    };
    drawOne(p.x, p.y);
    if (this.mirror) drawOne(W - p.x, p.y);
    ctx.restore();
    audio.sfx('pop');
  }

  saveUndo() {
    try {
      const snap = makeCanvas(W, H, (ctx) => ctx.drawImage(this.paintCanvas, 0, 0));
      this.undoStack.push({
        canvas: snap,
        strokes: this.strokes,
        colors: Array.from(this.colorSet),
      });
      if (this.undoStack.length > 8) this.undoStack.shift();
    } catch (e) { /* ignore */ }
  }

  undo() {
    const snap = this.undoStack.pop();
    if (!snap) return;
    this.ctx.clearRect(0, 0, W, H);
    this.ctx.drawImage(snap.canvas, 0, 0);
    this.strokes = snap.strokes;
    this.colorSet = new Set(snap.colors);
    audio.sfx('tap');
  }

  startPaint() {
    this.paintUI.classList.add('ready');
    this.tipEl?.classList.remove('hidden');
    this.paintCanvas.style.touchAction = 'none';
    audio.sfx('paint', { freq: 540 });
  }

  finishPainting() {
    if (this.released) return;
    const meta = this.subject;
    if (this.strokes < 4) {
      ui.toast(`再画几笔，${meta.name}会更漂亮哦～`, '🎨', 1800);
      audio.sfx('tap');
      return;
    }
    this.released = true;
    this.finished = true;
    audio.cancelSpeech();
    audio.sfx('sparkle');
    this.savePainting();
    this.paintUI.classList.add('release');
    this.layer.querySelector('[data-back]').style.opacity = '0.5';
    this.releaseT = 0;
    this.spawnPaintedFriend();
    ui.showGuide({
      key: 'juan',
      text: `看，你的${meta.name}带着颜色飞起来啦！它要去找一朵最喜欢的花。`,
      speak: true, autoHide: 4.5, target: this.layer,
    });
    this.later(() => this.showResult({
      title: meta.resultTitle,
      sub: pickNarration(`paint_result_${meta.id}`) || meta.resultLine,
      score: this.strokes,
      scoreLabel: '画下的笔触',
      stats: [
        { value: `${this.colorSet.size}`, label: '用到的颜色' },
        { value: this.mirror ? '对称' : '自由', label: '画法' },
        { value: meta.name, label: '画的朋友' },
      ],
      fact: `${meta.emoji} ${CHARACTERS[meta.factKey].fact}`,
    }), 4600);
  }

  savePainting() {
    try {
      // release texture: opaque wing canvas for the 3D butterfly
      const release = makeCanvas(W, H, (ctx) => {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#fffdf8');
        g.addColorStop(1, this.baseTint);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.drawImage(this.paintCanvas, 0, 0);
      });
      this.releaseTexture = new THREE.CanvasTexture(release);
      this.releaseTexture.colorSpace = THREE.SRGBColorSpace;
      // collection thumbnail
      const thumb = makeCanvas(560, 364, (ctx) => {
        ctx.fillStyle = '#fffaf0';
        ctx.fillRect(0, 0, 560, 364);
        const grd = ctx.createRadialGradient(280, 170, 20, 280, 170, 330);
        grd.addColorStop(0, '#fffdf5');
        grd.addColorStop(1, this.baseTint);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 560, 364);
        ctx.drawImage(this.paintCanvas, 0, 0, 560, 364);
        ctx.drawImage(this.overlayCanvas, 0, 0, 560, 364);
      });
      this.app.save.paintingName = this.subject.name;
      this.app.savePainting(thumb.toDataURL('image/jpeg', 0.82), release.toDataURL('image/png'));
    } catch (e) {
      console.warn('保存画作失败', e);
    }
  }

  buildSubjectTexture(meta) {
    const { x, y, w, h } = meta.crop;
    const cw = 1000;
    const ch = Math.round((cw * h) / w);
    const canvas = makeCanvas(cw, ch, (ctx) => {
      ctx.clearRect(0, 0, cw, ch);
      ctx.save();
      ctx.scale(cw / w, ch / h);
      ctx.translate(-x, -y);
      // paper backing only inside the painted shape
      ctx.save();
      ctx.clip(this.paintClip);
      const paper = ctx.createLinearGradient(x, y, x + w, y + h);
      paper.addColorStop(0, '#fffdf8');
      paper.addColorStop(1, this.baseTint);
      ctx.fillStyle = paper;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
      ctx.drawImage(this.paintCanvas, 0, 0);
      ctx.drawImage(this.overlayCanvas, 0, 0);
      ctx.restore();
    });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return { texture, aspect: w / h };
  }

  spawnPaintedFriend() {
    const meta = this.subject;
    this.butterfly = null;
    this.stickerMesh = null;
    this.butterflyStart = new THREE.Vector3(0, 2.6, 5.2);
    if (meta.id === 'butterfly') {
      if (!this.releaseTexture) return;
      const bf = createPaintedButterfly(this.releaseTexture, { size: 0.93 });
      bf.group.position.set(0, 3.6, 4.6);
      bf.group.rotation.y = 0;
      this.scene.add(bf.group);
      this.butterfly = bf;
      this.releaseGroup = bf.group;
    } else {
      const { texture, aspect } = this.buildSubjectTexture(meta);
      const height = 1.65;
      const geo = new THREE.PlaneGeometry(height * aspect, height);
      const mat = new THREE.MeshBasicMaterial({
        map: texture, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide, toneMapped: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const group = new THREE.Group();
      group.add(mesh);
      group.position.set(0, 3.0, 4.6);
      this.scene.add(group);
      this.stickerMesh = mesh;
      this.releaseGroup = group;
    }
    this.sparkles.burst(new THREE.Vector3(0, 3, 4), { count: 40, colors: ['#ffd76e', '#fff4cd', '#ffa8c8', '#a9dcf2'], speed: 2.3, upward: 2.5, size: 0.5, life: 1.4 });
    this.juan.playEmote('jump');
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!this.camera) return;
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.9 ? 50 : 44;
    this.camera.position.set(0, w / h < 0.9 ? 5.2 : 4.4, w / h < 0.9 ? 15.6 : 13.8);
    this.camera.lookAt(0, 1.8, -1.2);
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
    this.juan.update(dt, elapsed);
    this.paintDrops.forEach((d) => {
      d.position.y = d.userData.baseY + Math.sin(elapsed * 1.1 + d.userData.phase) * 0.16;
      d.rotation.y += dt * 0.7;
    });
    if (this.releaseGroup && this.released) {
      this.releaseT += dt;
      const t = this.releaseT;
      const p = this.butterflyStart.clone().add(new THREE.Vector3(
        Math.sin(t * 0.85) * 2.4,
        1.1 + t * 0.42 + Math.sin(t * 1.8) * 0.22,
        Math.cos(t * 0.7) * 1.2 - 0.5
      ));
      this.releaseGroup.position.copy(p);
      this.releaseGroup.rotation.y = Math.sin(t * 0.8) * 0.35 + 0.1;
      this.releaseGroup.rotation.z = Math.sin(t * 1.3) * 0.06;
      if (this.butterfly) this.butterfly.update(dt, 1.2);
      if (this.stickerMesh) {
        this.stickerMesh.scale.x = 1 - Math.abs(Math.sin(t * 7)) * 0.08;
      }
      if (Math.random() < 0.45) this.sparkles.trail(p.clone().add(new THREE.Vector3(0, -0.2, 0)), { color: ['#fff1b8', '#ffc5da', '#b8e8ff'][Math.floor(Math.random() * 3)], size: 0.32, life: 0.7, spread: 0.5 });
      this.camera.lookAt(0, 2.2, -0.4);
    } else {
      this.camera.position.x = Math.sin(elapsed * 0.14) * 0.2;
      this.camera.lookAt(0, 1.8, -1.2);
    }
  }

  onEscape() {
    if (this.released) return;
    this.goBack();
  }

  exitAudio() {
    audio.stopMusic(0.3);
  }
}
