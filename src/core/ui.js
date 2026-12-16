import { icon, LEAFMARK, starSvg, flowerSvg } from './icons.js';
import { audio } from './audio.js';

const CHARACTER_META = {
  dian: { name: '点点', pitch: 1.28, color: '#e8646c' },
  tian: { name: '甜甜', pitch: 1.42, color: '#e0a020' },
  shan: { name: '闪闪', pitch: 1.16, color: '#6d63c9' },
  fen: { name: '粉宝', pitch: 1.02, color: '#d9788f' },
  juan: { name: '卷卷', pitch: 0.9, color: '#5a9d8b' },
  mei: { name: '美美', pitch: 1.36, color: '#9b6ac9' },
  narrator: { name: '莉莉兰', pitch: 1.1, color: '#7a9a54' },
};

class UIManager {
  constructor() {
    this.screenRoot = document.getElementById('screen-ui');
    this.globalRoot = document.getElementById('global-ui');
    this.portraits = {};
    this.activeScreen = null;
    this.guide = null;
    this.guideTimer = null;
    this.hand = null;
    this.modals = [];
  }

  setPortraits(portraits) {
    this.portraits = portraits || {};
  }

  portrait(key) {
    return this.portraits[key] || '';
  }

  meta(key) {
    return CHARACTER_META[key] || CHARACTER_META.narrator;
  }

  // A fresh layer for one screen to live in.
  newScreen(className = '') {
    this.clearScreen();
    const el = document.createElement('div');
    el.className = `screen-layer ${className}`;
    el.style.position = 'absolute';
    el.style.inset = '0';
    el.style.pointerEvents = 'none';
    el.style.overflow = 'hidden';
    this.screenRoot.appendChild(el);
    this.activeScreen = el;
    return el;
  }

  clearScreen() {
    this.hideGuide();
    this.removeHand();
    this.closeAllModals();
    if (this.activeScreen) {
      try { this.activeScreen.remove(); } catch (e) { /* ignore */ }
    }
    this.screenRoot.innerHTML = '';
    this.globalRoot.innerHTML = '';
    this.activeScreen = null;
  }

  topBrandHTML() {
    return `<div class="brand no-catch"><span class="brandmark">${LEAFMARK}</span><span class="brand-text"><b>莉莉兰</b><span>LILY LAND</span></span></div>`;
  }

  roundBtn(iconName, label, extra = '', { gold = false, green = false, size = '' } = {}) {
    return `<button class="round-btn ${size} ${gold ? 'honey' : ''} ${green ? 'green' : ''}" aria-label="${this.esc(label)}" title="${this.esc(label)}" ${extra}>${icon(iconName)}</button>`;
  }

  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  guideHTML(key, text, tail = true) {
    const meta = this.meta(key);
    const img = this.portrait(key);
    return `
      <div class="guide-portrait" style="--accent:${meta.color}"><img src="${img}" alt="${meta.name}" draggable="false"></div>
      <div class="speech">
        ${tail ? '<i class="speech-tail"></i>' : ''}
        <span class="speaker"><i></i>${meta.name}</span>
        <p>${this.esc(text)}</p>
        <button class="speak-btn" aria-label="再听一次">${icon('sound')}</button>
        <button class="guide-close" aria-label="关闭对话">${icon('close')}</button>
      </div>`;
  }

  showGuide({
    key = 'dian', text, speak = false, autoHide = 0, persistent = true, target = null, onClose = null,
  }) {
    if (!text) return null;
    this.hideGuide();
    const parent = target || this.activeScreen || this.screenRoot;
    const wrap = document.createElement('div');
    wrap.className = 'guide';
    wrap.innerHTML = this.guideHTML(key, text);
    parent.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.remove('hidden'));
    const meta = this.meta(key);
    const speakBtn = wrap.querySelector('.speak-btn');
    const closeBtn = wrap.querySelector('.guide-close');
    const doClose = () => {
      clearTimeout(this.guideTimer);
      wrap.classList.add('hidden');
      setTimeout(() => { try { wrap.remove(); } catch (e) { /* ignore */ } }, 320);
      if (this.guide === wrap) this.guide = null;
      if (onClose) onClose();
    };
    speakBtn?.addEventListener('click', () => {
      audio.narrate(text, { character: key, pitch: meta.pitch });
    });
    closeBtn?.addEventListener('click', (e) => { e.stopPropagation(); doClose(); });
    if (speak) {
      audio.narrate(text, { character: key, pitch: meta.pitch });
    }
    if (autoHide > 0) this.guideTimer = setTimeout(doClose, autoHide * 1000);
    this.guide = wrap;
    if (!persistent) this.guide = wrap;
    return { el: wrap, close: doClose };
  }

  hideGuide() {
    clearTimeout(this.guideTimer);
    if (this.guide) {
      try { this.guide.remove(); } catch (e) { /* ignore */ }
      this.guide = null;
    }
    if (this.activeScreen) {
      this.activeScreen.querySelectorAll('.guide').forEach(el => el.remove());
    }
  }

  handHint(parent, { x = '50%', y = '70%', label = '', className = '' } = {}) {
    this.removeHand();
    const el = document.createElement('div');
    el.className = `tap-hint ${className}`;
    el.style.left = typeof x === 'number' ? `${x}px` : x;
    el.style.top = typeof y === 'number' ? `${y}px` : y;
    el.innerHTML = `<span class="ripple"></span><span class="hand">👆</span>${label ? `<span class="hint-label">${this.esc(label)}</span>` : ''}`;
    (parent || this.activeScreen || this.screenRoot).appendChild(el);
    this.hand = el;
    return el;
  }

  removeHand() {
    if (this.hand) {
      try { this.hand.remove(); } catch (e) { /* ignore */ }
      this.hand = null;
    }
  }

  toggleFullscreen() {
    const doc = document;
    const el = doc.documentElement;
    const request = el.requestFullscreen || el.webkitRequestFullscreen;
    const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
    const isFull = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
    try {
      if (isFull) {
        if (exit) exit.call(doc);
        return true;
      }
      if (request) {
        const pending = request.call(el);
        if (pending && typeof pending.catch === 'function') pending.catch(() => this.fullscreenTip());
        return true;
      }
    } catch (err) { /* ignore */ }
    this.fullscreenTip();
    return false;
  }

  fullscreenTip() {
    this.toast('iPad 上可以点 Safari 的“分享”，再选“添加到主屏幕”来全屏玩', '📺', 3200);
  }

  toast(html, iconChar = '✦', duration = 2800) {
    let root = document.getElementById('toast-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'toast-root';
      document.body.appendChild(root);
    }
    // never let messages pile up and cover the game
    const live = Array.from(root.querySelectorAll('.toast:not(.out)'));
    while (live.length >= 2) {
      const old = live.shift();
      old.classList.add('out');
      setTimeout(() => old.remove(), 420);
    }
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="toast-ic">${iconChar}</span><span>${html}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 420);
    }, duration);
    return el;
  }

  modal(html, {
    target = null, className = '', closable = true, scrim = true, onClose = null, id = null,
  } = {}) {
    const host = target || this.globalRoot;
    const wrap = document.createElement('div');
    wrap.className = 'modal-scrim';
    if (id) wrap.dataset.modalId = id;
    const card = document.createElement('div');
    card.className = `modal-card ${className}`;
    card.innerHTML = `${closable ? `<button class="modal-close" aria-label="关闭">${icon('close')}</button>` : ''}${html}`;
    if (!scrim) wrap.style.background = 'transparent';
    wrap.appendChild(card);
    host.appendChild(wrap);

    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      wrap.style.pointerEvents = 'none';
      wrap.style.transition = 'opacity .25s ease';
      wrap.style.opacity = '0';
      card.style.transition = 'transform .25s ease, opacity .25s ease';
      card.style.transform = 'translateY(18px) scale(.96)';
      setTimeout(() => { try { wrap.remove(); } catch (e) { /* ignore */ } }, 280);
      this.modals = this.modals.filter(m => m.wrap !== wrap);
      if (onClose) onClose();
    };
    const closeBtn = wrap.querySelector('.modal-close');
    closeBtn?.addEventListener('click', (e) => { e.stopPropagation(); close(); });
    if (closable) {
      wrap.addEventListener('pointerdown', (e) => {
        if (e.target === wrap) close();
      });
    }
    const onKey = (e) => {
      if (e.key === 'Escape' && !closed && closable) close();
    };
    window.addEventListener('keydown', onKey);
    const handle = {
      wrap, card, close,
      onClose(fn) { wrap.addEventListener('remove', fn); },
      dispose() {
        window.removeEventListener('keydown', onKey);
        try { wrap.remove(); } catch (e) { /* ignore */ }
      },
    };
    this.modals.push(handle);
    return handle;
  }

  closeAllModals() {
    for (const m of this.modals.slice()) {
      try { m.dispose(); } catch (e) { /* ignore */ }
    }
    this.modals = [];
  }

  confirm({
    title = '确定吗？', text = '', ok = '好的', cancel = '再想想', target = null, iconChar = '🌸',
  } = {}) {
    return new Promise((resolve) => {
      const m = this.modal(`
        <div class="modal-head">
          <div style="font-size:44px;line-height:1.1;margin-bottom:8px">${iconChar}</div>
          <h2>${this.esc(title)}</h2>
          ${text ? `<p>${this.esc(text)}</p>` : ''}
        </div>
        <div class="modal-actions">
          <button class="btn ghost small" data-cancel>${this.esc(cancel)}</button>
          <button class="btn small berry" data-ok>${this.esc(ok)}</button>
        </div>`, { target, className: 'narrow', onClose: () => resolve(false) });
      m.card.querySelector('[data-cancel]').addEventListener('click', () => { resolve(false); m.close(); });
      m.card.querySelector('[data-ok]').addEventListener('click', () => { resolve(true); m.close(); });
    });
  }

  confetti(count = 60, colors = null) {
    const palette = colors || ['#ffc53d', '#ff7d9c', '#7cc9ef', '#8fce6d', '#c49af0', '#ffb15e', '#fff2b0'];
    const el = document.createElement('div');
    el.className = 'dom-confetti';
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('i');
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = palette[i % palette.length];
      piece.style.animationDuration = `${2 + Math.random() * 2.4}s`;
      piece.style.animationDelay = `${Math.random() * 0.8}s`;
      piece.style.setProperty('--dx', `${(Math.random() - 0.5) * 180}px`);
      piece.style.width = `${6 + Math.random() * 7}px`;
      piece.style.height = `${9 + Math.random() * 9}px`;
      piece.style.opacity = String(0.75 + Math.random() * 0.25);
      if (i % 5 === 0) piece.style.borderRadius = '50%';
      el.appendChild(piece);
    }
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 5600);
    return el;
  }

  starHTML(done = true, cls = '') {
    return `<span class="star-svg ${done ? '' : 'dim'} ${cls}">${starSvg()}</span>`;
  }

  flowerHTML(cls = '') {
    return flowerSvg(cls);
  }

  formatTime(sec) {
    const s = Math.max(0, Math.round(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  speechButtonHTML() { return icon('sound'); }

  // A tiny speaker for toggling, used across game HUDs.
  soundButtonHTML() {
    const on = audio.settings.sfx || audio.settings.music;
    return this.roundBtn(on ? 'sound' : 'mute', '声音', 'data-sound-toggle', { size: 'sm' });
  }

  bindSoundButtons(root) {
    root.querySelectorAll('[data-sound-toggle]').forEach(btn => {
      const refresh = () => {
        const on = audio.settings.sfx || audio.settings.music;
        btn.innerHTML = icon(on ? 'sound' : 'mute');
      };
      refresh();
      btn.addEventListener('click', () => {
        const on = !(audio.settings.sfx || audio.settings.music);
        audio.settings.music = on;
        audio.settings.sfx = on;
        audio.setMusic(on);
        audio.setSfx(on);
        refresh();
        this.toast(on ? '声音回来啦' : '安静一会儿', on ? '🎵' : '🤫', 1500);
        if (this.onSettingsChanged) this.onSettingsChanged(audio.settings);
      });
    });
  }
}

export const ui = new UIManager();
