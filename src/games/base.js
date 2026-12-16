import * as THREE from 'three';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { icon, starSvg } from '../core/icons.js';
import { GAMES } from './meta.js';
import { narrationTextsFor } from '../core/narration.js';

function toggleFullscreen() {
  ui.toggleFullscreen();
}

export class MiniGame {
  constructor(app, id) {
    this.app = app;
    this.id = id;
    this.meta = GAMES[id];
    this.scene = null;
    this.camera = null;
    this.layer = null;
    this.introOpen = false;
    this.resultOpen = false;
    this.finished = false;
    this.started = false;
    this.menuOpen = false;
    this.menuModal = null;
    this.time = 0;
    this.bloomStrength = 0.45;
    this.bloomRadius = 0.55;
    this.bloomThreshold = 0.85;
    this._timers = [];
    // Warm every clip this game may say (intro, guides, praise variants) so
    // the recorded voice starts instantly on the very first tap.
    audio.preloadNarration(narrationTextsFor(id));
  }

  later(fn, ms) {
    const t = setTimeout(() => {
      this._timers = this._timers.filter(x => x !== t);
      if (this.alive !== false) fn();
    }, ms);
    this._timers.push(t);
    return t;
  }

  clearTimers() {
    this._timers.forEach(t => clearTimeout(t));
    this._timers = [];
  }

  mountLayer() {
    this.layer = ui.newScreen();
    return this.layer;
  }

  header({ score = '', extra = '', showSound = true } = {}) {
    return `
      <div class="game-topbar">
        <div class="left-group">
          <button class="round-btn" data-back aria-label="回到乐园" title="回到乐园">${icon('back')}</button>
          <div class="game-title-chip">
            <span class="chip-portrait"><img src="${ui.portrait(this.meta.character)}" alt=""></span>
            <span class="chip-text"><b>${this.meta.title}</b><span>${this.meta.tagline}</span></span>
          </div>
        </div>
        <div class="right-group">
          ${extra}
          ${score ? `<div class="score-pill">${score}</div>` : ''}
          ${showSound ? ui.roundBtn('sound', '声音', 'data-sound-toggle') : ''}
          ${ui.roundBtn('menu', '小菜单', 'data-menu')}
        </div>
      </div>`;
  }

  bindHeader() {
    if (!this.layer) return;
    this.layer.querySelector('[data-back]')?.addEventListener('click', () => this.goBack());
    this.layer.querySelector('[data-menu]')?.addEventListener('click', () => this.openMenu());
    ui.bindSoundButtons(this.layer);
  }

  openMenu() {
    if (this.menuOpen || this.resultOpen) return;
    this.menuOpen = true;
    audio.suspend();
    const m = ui.modal(`
      <div class="game-menu">
        <h2>小菜单</h2>
        <p>${this.meta.title} · 想休息一下，还是换个玩法？</p>
        <button class="game-menu-btn" data-menu-help>${icon('hint')}<span>玩法提示</span></button>
        <button class="game-menu-btn" data-menu-restart>${icon('reset')}<span>重新开始这一局</span></button>
        <button class="game-menu-btn" data-menu-full>${icon('expand')}<span>全屏 / 退出全屏</span></button>
        <button class="game-menu-btn" data-menu-exit>${icon('home')}<span>回到乐园</span></button>
        <div class="modal-actions"><button class="btn green small" data-menu-close>继续玩</button></div>
      </div>
    `, { className: 'narrow', closable: true, target: this.layer, onClose: () => { this.menuOpen = false; } });
    this.menuModal = m;
    m.card.querySelector('[data-menu-close]').addEventListener('click', () => { this.closeMenu(); });
    m.card.querySelector('[data-menu-help]').addEventListener('click', () => { this.closeMenu(); this.showHelp(); });
    m.card.querySelector('[data-menu-restart]').addEventListener('click', () => { this.closeMenu(); this.confirmRestart(); });
    m.card.querySelector('[data-menu-full]').addEventListener('click', () => { toggleFullscreen(); });
    m.card.querySelector('[data-menu-exit]').addEventListener('click', () => { this.closeMenu(); this.goBack(); });
  }

  closeMenu() {
    if (!this.menuOpen) return;
    this.menuOpen = false;
    this.menuModal?.close();
    this.menuModal = null;
    audio.resume();
  }

  showHelp() {
    ui.modal(`
      <div class="modal-head">
        <div class="modal-kicker">HOW TO PLAY</div>
        <h2>${this.meta.title}</h2>
        <p>${this.meta.subtitle}</p>
      </div>
      <div class="game-help-portrait"><img src="${ui.portrait(this.meta.character)}" alt=""></div>
      <div class="modal-actions"><button class="btn green small" data-help-close>知道啦</button></div>
    `, { className: 'narrow', closable: false, target: this.layer }).card.querySelector('[data-help-close]')
      .addEventListener('click', function (e) { e.target.closest('.modal-scrim')?.remove(); });
  }

  confirmRestart() {
    ui.confirm({
      title: '重新开始这一局？', text: '这一局的进度会从头再来，乐园里的星星不会少。', ok: '重新开始', cancel: '继续玩', iconChar: '🔄', target: this.layer,
    }).then(ok => { if (ok) { this.finished = true; this.exitAudio(); this.app.restartGame(this.id); } });
  }

  goBack() {
    if (this.finished) return;
    this.finished = true;
    audio.sfx('tap');
    this.exitAudio();
    this.app.goHub({ fromGame: true });
  }

  exitAudio() {
    this.clearTimers();
  }

  showIntro({
    kicker = 'A LITTLE GAME', description, tips = [], onStart, startLabel = '开始玩',
    starNote = '完成一次，就能点亮一颗星星', extraHTML = '', autoStart = true,
  }) {
    const skip = autoStart && this.app.devAutoStart;
    if (skip) {
      this.introOpen = false;
      this.started = true;
      onStart?.();
      return;
    }
    this.introOpen = true;
    const best = this.app.save.best[this.id];
    const bestScore = typeof best === 'number' ? best : best?.score;
    const scrim = document.createElement('div');
    scrim.className = 'intro-scrim';
    scrim.innerHTML = `
      <div class="intro-card">
        <div class="intro-scroll">
          <div class="intro-badge">${icon('sparkle')} ${kicker}</div>
          <div class="intro-portrait"><img src="${ui.portrait(this.meta.character)}" alt="${this.meta.characterName}"></div>
          <h2>${this.meta.title}</h2>
          <div class="intro-en">${this.meta.tagline}</div>
          <div class="intro-desc">${description || this.meta.subtitle}</div>
          ${tips.length ? `<div class="intro-tips">${tips.map(t => `<span class="intro-tip">${icon(t.icon || 'star')} ${t.text}</span>`).join('')}</div>` : ''}
          ${extraHTML}
          <div class="intro-star">${starSvg()} ${starNote}</div>
          ${bestScore != null && bestScore > 0 ? `<div class="intro-best">上次的最好成绩：${bestScore}</div>` : ''}
        </div>
        <div class="modal-actions intro-actions">
          <button class="btn ghost small" data-intro-back>先回乐园</button>
          <button class="btn green" data-intro-start>${icon('play')} ${startLabel}</button>
        </div>
        <div class="intro-anywhere">点卡片任意位置也可以开始</div>
      </div>`;
    this.layer.appendChild(scrim);
    const plain = String(description || this.meta.subtitle).replace(/<[^>]+>/g, '');
    audio.narrate(plain, { character: this.meta.character, pitch: ui.meta(this.meta.character).pitch, rate: 0.93 });
    const begin = () => {
      if (this.started) return;
      this.started = true;
      this.introOpen = false;
      audio.cancelSpeech();
      audio.sfx('sparkle');
      scrim.style.transition = 'opacity .25s, transform .25s';
      scrim.style.opacity = '0';
      scrim.style.transform = 'scale(1.02)';
      setTimeout(() => { try { scrim.remove(); } catch (e) { /* ignore */ } }, 280);
      onStart?.();
    };
    let downX = null;
    let downY = null;
    scrim.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });
    scrim.querySelector('[data-intro-back]').addEventListener('click', (e) => {
      e.stopPropagation();
      this.introOpen = false;
      this.goBack();
    });
    scrim.querySelector('[data-intro-start]').addEventListener('click', (e) => {
      e.stopPropagation();
      begin();
    });
    // Tapping anywhere else on the card (or the backdrop) starts too. Buttons
    // such as the difficulty pills keep their own behaviour.
    scrim.addEventListener('click', (e) => {
      if (e.target.closest('button, a, input, select, textarea, [data-diff], [data-pairs]')) return;
      if (downX != null && downY != null && Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;
      begin();
    });
    this.introScrim = scrim;
  }

  award(score, extra = null) {
    return this.app.awardStar(this.id, { score, extra });
  }

  showResult({
    title = '太棒啦！', sub = '你和朋友一起完成了一件小小的大事。', score = 0, scoreLabel = '本次成绩',
    stats = [], fact = '', newRecord = false, onReplay = null, extraButtons = '',
    bonus = false, badge = 'A SECRET LIGHT', reward = null,
  }) {
    if (this.resultOpen) return;
    this.resultOpen = true;
    this.finished = true;
    let isNew = false;
    let result = null;
    if (bonus) {
      this.resultData = { bonus: true, score };
      audio.sfx('fanfare');
    } else {
      result = this.award(score);
      isNew = result.isNew;
      this.resultData = { ...result, score };
      audio.sfx(isNew ? 'fanfare' : 'star');
    }
    audio.narrate(sub, { character: this.meta.character, pitch: ui.meta(this.meta.character).pitch, rate: 0.94 });
    ui.confetti(bonus ? 110 : isNew ? 85 : 45);
    const statHTML = [
      `<div class="result-stat"><b>${score}</b><span>${scoreLabel}</span></div>`,
      ...stats.map(s => `<div class="result-stat"><b>${s.value}</b><span>${s.label}</span></div>`),
    ].join('');
    const scrim = document.createElement('div');
    scrim.className = 'result-scrim';
    scrim.innerHTML = `
      <div class="modal-card result-card">
        <div class="result-portrait"><img src="${ui.portrait(this.meta.character)}" alt=""></div>
        <div class="modal-kicker">${bonus ? badge : isNew ? 'A NEW LITTLE STAR' : 'PLAYED WITH LOVE'}</div>
        <h2 class="result-title">${title}</h2>
        <p class="result-sub">${sub}</p>
        <div class="result-stars">${bonus ? '<span class="result-medal">🏮</span>' : `<span class="big-star">${starSvg()}</span>`}</div>
        ${bonus
          ? (reward ? `<div class="result-new">🏮 新收藏：${reward}</div>` : '')
          : (isNew ? `<div class="result-new">${starSvg()} 莉莉兰又亮起了一颗小星星！</div>` : '')}
        <div class="result-stats">${statHTML}</div>
        ${fact ? `<div class="result-fact">${fact}</div>` : ''}
        ${newRecord ? `<div class="result-new">${icon('trophy')} 刷新了你的最好成绩</div>` : ''}
        <div class="modal-actions">
          <button class="btn ghost small" data-result-hub>回乐园</button>
          ${extraButtons}
          <button class="btn green" data-result-replay>${icon('refresh')} 再玩一次</button>
        </div>
      </div>`;
    // add a refresh-like icon fallback (reset)
    scrim.querySelectorAll('[data-result-replay]').forEach(btn => {
      btn.innerHTML = `${icon('reset')} 再玩一次`;
    });
    this.layer.appendChild(scrim);
    this.resultScrim = scrim;
    scrim.querySelector('[data-result-hub]').addEventListener('click', () => {
      this.finished = true;
      this.exitAudio();
      this.app.goHub({ fromGame: true });
    });
    scrim.querySelector('[data-result-replay]').addEventListener('click', () => {
      this.finished = true;
      audio.sfx('tap');
      this.exitAudio();
      this.app.restartGame(this.id);
    });
    this.onResultShown?.(isNew);
    return result || this.resultData;
  }

  onEscape() {
    if (this.menuOpen) { this.closeMenu(); return; }
    if (this.resultOpen) return;
    if (this.introOpen) { this.goBack(); return; }
    this.goBack();
  }

  onPause() {}
  onResume() {}

  disposeScene(scene) {
    if (!scene) return;
    const geos = new Set();
    const mats = new Set();
    const texs = new Set();
    scene.traverse((obj) => {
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
  }

  dispose() {
    this.alive = false;
    this.clearTimers();
    if (this.menuOpen) this.closeMenu();
    this.exitAudio();
    this.disposeScene(this.scene);
    this.scene = null;
    this.layer = null;
  }
}

export function starRowHTML(n = 1, total = 1) {
  return Array.from({ length: total }, (_, i) => `<span class="big-star ${i < n ? '' : 'dim'}">${starSvg()}</span>`).join('');
}

export { THREE };
