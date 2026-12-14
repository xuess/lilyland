import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { audio } from './audio.js';
import { ui } from './ui.js';
import { loadSave, persistSave, starCount, GAME_IDS, resetProgress } from './save.js';
import { GAMES, GAME_ORDER } from '../games/registry.js';
import { TitleScreen } from '../screens/title.js';
import { HubScreen } from '../screens/hub.js';

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export class App {
  constructor() {
    this.container = document.getElementById('scene-root');
    this.curtain = document.getElementById('transition');
    this.curtainTip = this.curtain?.querySelector('.curtain-tip');
    this.bootEl = document.getElementById('boot');
    this.params = new URLSearchParams(window.location.search);
    this.devAutoStart = this.params.get('autostart') === '1';
    this.save = loadSave();
    this.screen = null;
    this.current = null;
    this.busy = false;
    this.queuedTransition = null;
    this.pointerDown = false;
    this.pointerId = null;
    this.lastPointer = { x: 0, y: 0 };
    this.elapsed = 0;
    this.playTime = 0;
    this.breakReminded = false;
    this.pendingStar = null;
    this.paused = false;
    this.ecoMode = !!this.save.settings.eco;
    this.targetFps = this.ecoMode ? 30 : 60;
    this._lastFrameAt = 0;
    this.defaultQuality = (navigator.maxTouchPoints || 0) > 0 ? 1 : 2;
    this.quality = this.ecoMode ? 0 : this.defaultQuality; // 2 high, 1 medium, 0 low
    this.pixelRatio = this.quality >= 2
      ? Math.min(window.devicePixelRatio || 1, window.innerWidth < 820 ? 1.5 : 1.8)
      : this.quality === 1
        ? Math.min(window.devicePixelRatio || 1, window.innerWidth < 820 ? 1.1 : 1.3)
        : 1;
    this.fpsFrames = 0;
    this.fpsTime = 0;
    this.lowFpsSeconds = 0;
    this.goodFpsSeconds = 0;
    this.qualityToastShown = false;
    this.persistTimer = 30;
    this._setupRenderer();
    this._setupInput();
    this.applyQuality(this.quality);
    audio.bindSettings(this.save.settings);
    audio.installUnlock();
    ui.onSettingsChanged = (settings) => this.updateSettings(settings);
    window.addEventListener('resize', () => this.resize(), { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    window.addEventListener('pagehide', () => persistSave(this.save, true));
    window.addEventListener('beforeunload', () => persistSave(this.save, true));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.paused = true;
        audio.suspend();
        this.current?.onPause?.();
      } else {
        this.paused = false;
        this.clock.getDelta();
        audio.resume();
        this.current?.onResume?.();
      }
    });
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  _createRenderer() {
    const attempts = [
      { antialias: true, alpha: false, powerPreference: 'default', stencil: false, failIfMajorPerformanceCaveat: false },
      { antialias: false, alpha: false, powerPreference: 'default', stencil: false, failIfMajorPerformanceCaveat: false },
      { antialias: false, alpha: false, powerPreference: 'low-power', stencil: false, failIfMajorPerformanceCaveat: false },
    ];
    let lastErr = null;
    for (const opts of attempts) {
      try {
        return new THREE.WebGLRenderer(opts);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('WEBGL_UNAVAILABLE');
  }

  _setupRenderer() {
    const renderer = this._createRenderer();
    renderer.setPixelRatio(this.pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor('#bfe7f0', 1);
    this.container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', '莉莉兰梦幻儿童乐园游戏画面');
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    this.renderer = renderer;
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.showFatal(new Error('WEBGL_CONTEXT_LOST'));
    }, false);

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(this.pixelRatio);
    composer.setSize(window.innerWidth, window.innerHeight);
    const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    composer.addPass(renderPass);
    const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.42, 0.55, 0.84);
    composer.addPass(bloom);
    const output = new OutputPass();
    composer.addPass(output);
    this.composer = composer;
    this.renderPass = renderPass;
    this.bloom = bloom;
    this.outputPass = output;
    this.clock = new THREE.Clock();
    this._emptyScene = new THREE.Scene();
    this._emptyScene.background = new THREE.Color('#fff6df');
    this._emptyCamera = new THREE.PerspectiveCamera();
  }

  _setupInput() {
    const canvas = this.renderer.domElement;
    const toPayload = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      return {
        x, y,
        ndc: new THREE.Vector2((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1),
        pointerId: e.pointerId,
        button: e.button,
        buttons: e.buttons,
        clientX: e.clientX,
        clientY: e.clientY,
        shiftKey: e.shiftKey,
        originalEvent: e,
      };
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (this.busy) return;
      audio.unlock();
      this.pointerDown = true;
      this.pointerId = e.pointerId;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      const p = toPayload(e);
      this.current?.onPointerDown?.(p);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (this.busy) return;
      const p = toPayload(e);
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.current?.onPointerMove?.(p);
    });
    const up = (e) => {
      if (this.pointerDown && e.pointerId === this.pointerId) this.pointerDown = false;
      const p = toPayload(e);
      this.current?.onPointerUp?.(p);
      this.pointerId = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', (e) => {
      this.pointerDown = false;
      this.current?.onPointerUp?.(toPayload(e));
      this.current?.onPointerCancel?.(toPayload(e));
    });
    canvas.addEventListener('wheel', (e) => {
      if (this.busy) return;
      this.current?.onWheel?.(e);
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (this.busy) return;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
      }
      if (e.key === 'Escape') {
        if (ui.modals.length > 0) return;
        if (this.current?.onEscape) { this.current.onEscape(); return; }
      }
      this.current?.onKeyDown?.(e);
    });
    window.addEventListener('keyup', (e) => {
      this.current?.onKeyUp?.(e);
    });
  }

  async boot() {
    this.curtain?.classList.add('on');
    try {
      await this.startTitle();
      const gameId = this.params.get('game');
      if (gameId && GAMES[gameId]) {
        this.curtain?.classList.remove('on');
        this.bootEl?.classList.add('gone');
        await wait(450);
        await this.launchGame(gameId);
      } else {
        this.curtain?.classList.remove('on');
        this.bootEl?.classList.add('gone');
      }
    } catch (err) {
      console.error('启动失败', err);
      this.showFatal(err);
    }
  }

  async startTitle() {
    const title = new TitleScreen(this);
    await this.transitionTo(title, { instant: true });
    audio.playMusic('title');
  }

  async startJourney() {
    const firstTime = !this.save.seenIntro;
    this.save.seenIntro = true;
    persistSave(this.save, true);
    await this.goHub({ intro: firstTime });
  }

  async goTitle() {
    const title = new TitleScreen(this);
    await this.transitionTo(title);
    audio.playMusic('title');
  }

  async goHub({ intro = false, fromGame = false } = {}) {
    const hub = new HubScreen(this, { intro, fromGame });
    await this.transitionTo(hub);
    audio.playMusic('hub');
  }

  async launchGame(id) {
    const def = GAMES[id];
    if (!def) return;
    const Game = def.factory;
    if (!Game) return;
    const exp = new Game(this);
    await this.transitionTo(exp);
  }

  async restartGame(id) {
    await this.launchGame(id);
  }

  async transitionTo(exp, { instant = false } = {}) {
    if (this.busy) {
      this.queuedTransition = { exp, instant };
      return;
    }
    this.busy = true;
    try {
      if (!instant) {
        this.curtain?.classList.add('on');
        await wait(500);
      }
      const old = this.current;
      this.current = null;
      try {
        old?.exit?.();
        old?.dispose?.();
      } catch (err) { console.warn('旧场景清理失败', err); }
      ui.clearScreen();
      this.current = exp;
      exp.app = this;
      exp.entered = false;
      await exp.enter();
      exp.entered = true;
      this._applyBloom(exp);
      this.renderer.toneMappingExposure = exp.exposure ?? 1.0;
      this.resize(false);
      if (!instant) {
        await wait(40);
        this.curtain?.classList.remove('on');
        await wait(420);
      } else {
        this.curtain?.classList.remove('on');
      }
    } catch (err) {
      console.error('场景切换失败', err);
      this.current = null;
      this.showFatal(err);
    } finally {
      this.busy = false;
      if (this.queuedTransition) {
        const q = this.queuedTransition;
        this.queuedTransition = null;
        setTimeout(() => this.transitionTo(q.exp, { instant: q.instant }), 70);
      }
    }
  }

  _applyBloom(exp) {
    this.bloom.strength = exp.bloomStrength ?? 0.42;
    this.bloom.radius = exp.bloomRadius ?? 0.55;
    this.bloom.threshold = exp.bloomThreshold ?? 0.84;
  }

  applyQuality(level) {
    this.quality = level;
    const w = window.innerWidth;
    const narrow = w < 820;
    if (level >= 2) {
      this.pixelRatio = Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 1.8);
      this.bloom.enabled = true;
      this.bloom.strength = this.current?.bloomStrength ?? 0.42;
      this.renderer.shadowMap.enabled = true;
    } else if (level === 1) {
      this.pixelRatio = Math.min(window.devicePixelRatio || 1, narrow ? 1.1 : 1.3);
      this.bloom.enabled = true;
      this.bloom.strength = (this.current?.bloomStrength ?? 0.42) * 0.72;
      this.renderer.shadowMap.enabled = true;
    } else {
      this.pixelRatio = 1;
      this.bloom.enabled = false;
      this.renderer.shadowMap.enabled = false;
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.lowFpsSeconds = 0;
    this.goodFpsSeconds = 0;
    this.resize(false);
  }

  setEco(on) {
    this.ecoMode = !!on;
    this.save.settings.eco = this.ecoMode;
    this.targetFps = this.ecoMode ? 30 : 60;
    this.quality = this.ecoMode ? 0 : this.defaultQuality;
    this.applyQuality(this.quality);
    persistSave(this.save, true);
  }

  resize(callExp = true) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const narrow = w < 820;
    if (this.quality >= 2) this.pixelRatio = Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 1.8);
    else if (this.quality === 1) this.pixelRatio = Math.min(window.devicePixelRatio || 1, narrow ? 1.1 : 1.3);
    else this.pixelRatio = 1;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(w, h);
    if (callExp) {
      if (this.current?.entered) this.current?.resize?.(w, h);
    } else {
      const cam = this.current?.camera;
      if (cam && cam.isPerspectiveCamera) {
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
      }
      if (this.current?.entered) this.current?.resize?.(w, h);
    }
  }

  completeExtra(id, data = {}) {
    if (!this.save.extras) this.save.extras = {};
    this.save.extras[id] = { ...(this.save.extras[id] || {}), ...data, at: Date.now() };
    persistSave(this.save, true);
    return this.save.extras[id];
  }

  hasExtra(id) {
    return !!this.save.extras?.[id];
  }

  awardStar(gameId, { score = 0, extra = null } = {}) {
    const was = !!this.save.stars[gameId];
    this.save.stars[gameId] = true;
    const best = this.save.best[gameId];
    const prev = typeof best === 'number' ? best : (best?.score ?? 0);
    if (score > prev || !best) {
      this.save.best[gameId] = { score, at: Date.now() };
    }
    if (extra) this.save[`extra_${gameId}`] = extra;
    this.save.lastPlayed = gameId;
    persistSave(this.save, true);
    this.pendingStar = { gameId, isNew: !was, total: starCount(this.save) };
    if (!was) audio.sfx('star');
    return { isNew: !was, total: starCount(this.save) };
  }

  updateSettings(settings) {
    this.save.settings = { ...this.save.settings, ...settings };
    audio.bindSettings(this.save.settings);
    persistSave(this.save, true);
  }

  savePainting(dataUrl, fullUrl = null) {
    this.save.painting = dataUrl;
    this.save.paintingFull = fullUrl;
    persistSave(this.save);
  }

  saveGarden(items) {
    this.save.garden = items.slice(0, 60);
    persistSave(this.save);
  }

  resetAllProgress() {
    this.save = resetProgress(this.save);
    persistSave(this.save, true);
    this.goHub({});
  }

  get stars() { return starCount(this.save); }

  get allStars() { return GAME_IDS.every(id => this.save.stars[id]); }

  showFatal(err) {
    const raw = String(err?.message || err || '');
    const isWebGL = /WEBGL|webgl|WebGL|getContext|GPU|context lost/i.test(raw) || err?.name === 'WebGLRenderer';
    const title = isWebGL ? '3D 画面没有打开' : '花朵被风吹歪了';
    const detail = isWebGL
      ? '你的 Chrome 支持 WebGL，但这台设备暂时没能创建 3D 画面。通常是因为“硬件加速”被关闭，或浏览器把 3D 交给了不支持的显卡。'
      : '乐园暂时没有打开。这通常只是一次小故障，刷新页面就能解决。';
    const tips = isWebGL
      ? [
          '在地址栏打开 chrome://settings/system，开启“使用硬件加速模式”，然后完全退出并重新打开 Chrome。',
          '再打开 chrome://gpu，确认 WebGL / WebGL2 显示为 Hardware accelerated。',
          '如果你在远程桌面、虚拟机或公司定制浏览器里，请换到本机的 Chrome / Safari / Edge 试一次。',
        ]
      : [
          '刷新页面，或换一个浏览器再试一次。',
          '如果反复出现，可以把下面这行错误信息发给我，我马上修。',
        ];
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;background:#fff8e8;padding:24px;font-family:sans-serif;color:#56413c;text-align:center;overflow:auto';
    el.innerHTML = `
      <div style="max-width:520px">
        <div style="font-size:56px;margin-bottom:12px">${isWebGL ? '🌷' : '🌧️'}</div>
        <h2 style="font-size:26px;margin:0 0 10px">${title}</h2>
        <p style="font-size:14px;line-height:1.8;color:#806b5d">${detail}</p>
        <div style="text-align:left;background:#fff3d3;border:1px solid #f3dfb2;border-radius:12px;padding:12px 16px;margin:14px auto;max-width:430px">
          ${tips.map((t) => `<div style="font-size:12px;line-height:1.7;color:#8a7461">• ${t}</div>`).join('')}
        </div>
        <button data-reload style="margin-top:10px;padding:14px 30px;border:none;border-radius:99px;background:#ffc53d;font-size:18px;cursor:pointer;box-shadow:0 5px 0 #e0a12b">重新打开乐园</button>
        <div style="margin-top:16px;font-size:10px;color:#b3a08d">${raw.slice(0, 200)}</div>
      </div>`;
    el.querySelector('[data-reload]').addEventListener('click', () => location.reload());
    document.body.appendChild(el);
    this.bootEl?.classList.add('gone');
  }

  loop(now = performance.now()) {
    requestAnimationFrame(this.loop);
    // cap the frame rate (60 fps on 60/120 Hz screens, 30 fps in eco mode)
    const frameStep = 1000 / (this.targetFps || 60);
    if (this._lastFrameAt && now - this._lastFrameAt < frameStep - 1) return;
    this._lastFrameAt = now;
    if (this.paused) {
      this.clock.getDelta();
      return;
    }
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;
    this.playTime += dt;
    this.fpsFrames += 1;
    this.fpsTime += dt;
    if (this.fpsTime >= 0.5) {
      const fps = this.fpsFrames / this.fpsTime;
      this.fpsFrames = 0;
      this.fpsTime = 0;
      if (fps < 45) {
        this.lowFpsSeconds += 0.5;
        this.goodFpsSeconds = 0;
        if (this.quality > 0 && (this.lowFpsSeconds >= 2 || fps < 28)) {
          this.applyQuality(this.quality - 1);
          this.lowFpsSeconds = 0;
          if (!this.qualityToastShown) {
            this.qualityToastShown = true;
            ui.toast('正在悄悄优化画面，让游戏更流畅～', '🌿', 2200);
          }
        }
      } else if (fps > 55) {
        this.goodFpsSeconds += 0.5;
        this.lowFpsSeconds = 0;
        if (this.goodFpsSeconds >= 60 && this.quality < 2 && !this.ecoMode && (navigator.maxTouchPoints || 0) === 0) {
          this.applyQuality(this.quality + 1);
          this.goodFpsSeconds = 0;
        }
      } else {
        this.lowFpsSeconds = 0;
        this.goodFpsSeconds = 0;
      }
    }
    this.save.playSeconds = (this.save.playSeconds || 0) + dt;
    this.persistTimer -= dt;
    if (this.persistTimer <= 0) {
      this.persistTimer = 30;
      persistSave(this.save, true);
    }
    if (this.playTime > 20 * 60 && !this.breakReminded) {
      this.breakReminded = true;
      ui.toast('和小虫虫玩了好久啦，眨眨眼休息一下吧～', '🌿', 5000);
    }
    if (this.current && this.current.entered) {
      if (!this.current.menuOpen) {
        try {
          this.current.update(dt, this.elapsed);
        } catch (err) {
          console.error('更新场景失败', err);
        }
      }
      const scene = this.current.scene;
      const camera = this.current.camera;
      if (scene && camera && !this.current.menuOpen) {
        this.renderPass.scene = scene;
        this.renderPass.camera = camera;
        this.composer.render(dt);
      }
    } else {
      this.renderPass.scene = this._emptyScene;
      this.renderPass.camera = this._emptyCamera;
      this.composer.render(dt);
    }
  }

  dispose() {
    this.current?.dispose?.();
    this.renderer.dispose();
    this.composer.dispose?.();
  }
}
