import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { icon } from '../core/icons.js';
import { GAME_ORDER, GAMES } from '../games/meta.js';
import { starCount } from '../core/save.js';

export function openSettings(app, { onChanged = null } = {}) {
  const s = app.save.settings;
  const m = ui.modal(`
    <div class="modal-head">
      <div class="modal-kicker">GROWN-UP CORNER</div>
      <h2>乐园小设置</h2>
      <p>给小朋友一个舒服的声音和节奏。</p>
    </div>
    <div class="settings-rows">
      <div class="setting-row">
        <div class="setting-text"><b>背景音乐</b><span>让花园里一直有轻轻的旋律</span></div>
        <button class="switch ${s.music ? 'on' : ''}" data-setting="music" aria-label="背景音乐"></button>
      </div>
      <div class="setting-row">
        <div class="setting-text"><b>游戏音效</b><span>露珠、花朵和小虫虫的声音</span></div>
        <button class="switch ${s.sfx ? 'on' : ''}" data-setting="sfx" aria-label="游戏音效"></button>
      </div>
      <div class="setting-row">
        <div class="setting-text"><b>角色配音</b><span>小虫虫用录好的温柔声音讲话，加载不到时自动改用系统语音</span></div>
        <button class="switch ${s.speech ? 'on' : ''}" data-setting="speech" aria-label="角色配音"></button>
      </div>
      <div class="setting-row">
        <div class="setting-text"><b>画面质量</b><span>自动保持流畅，想看更细腻的画面可以点这里</span></div>
        <button class="btn ghost small" data-quality-boost>${icon('sparkle')} 高清</button>
      </div>
      <div class="setting-row">
        <div class="setting-text"><b>省电模式</b><span>iPad 上更省电：30 帧，关闭辉光和阴影，画面依旧完整</span></div>
        <button class="switch ${s.eco ? 'on' : ''}" data-setting="eco" aria-label="省电模式"></button>
      </div>
    </div>
    <div class="parent-note">
      <b>给爸爸妈妈的话：</b><br>
      这是一个没有广告、没有内购、没有外部链接的小小乐园。游戏进度只保存在这台设备上。
      我们为 2–10 岁的小朋友准备了很大的按钮、没有失败惩罚的玩法和每 20 分钟一次的休息提醒。
    </div>
    <div class="settings-reset">
      <button class="btn ghost small" data-parent-tips>家长小贴士</button>
    </div>
    <div class="modal-actions">
      <button class="btn green small" data-close>知道啦</button>
    </div>
  `, {
    className: 'narrow settings-card',
    onClose: () => { if (onChanged) onChanged(); },
  });
  m.card.querySelectorAll('[data-setting]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.setting;
      const on = !app.save.settings[key];
      btn.classList.toggle('on', on);
      if (key === 'music') { audio.settings.music = on; audio.setMusic(on); }
      if (key === 'sfx') { audio.settings.sfx = on; audio.setSfx(on); }
      if (key === 'speech') { audio.setSpeech(on); }
      if (key === 'eco') {
        app.setEco?.(on);
      } else {
        app.updateSettings({ [key]: on });
      }
      audio.sfx('tap');
    });
  });
  m.card.querySelector('[data-close]').addEventListener('click', () => m.close());
  m.card.querySelector('[data-quality-boost]')?.addEventListener('click', () => {
    app.setEco?.(false);
    m.card.querySelector('[data-setting="eco"]')?.classList.remove('on');
    app.applyQuality?.(2);
    ui.toast('已切换到高清画面', '✨', 1800);
    audio.sfx('sparkle');
  });
  m.card.querySelector('[data-parent-tips]').addEventListener('click', () => {
    openParentTips();
  });
  return m;
}

export function openParentTips() {
  const m = ui.modal(`
    <div class="modal-head">
      <div class="modal-kicker">FOR PARENTS</div>
      <h2>一起慢慢玩</h2>
      <p>莉莉兰是一座没有输赢压力的小花园。</p>
    </div>
    <div class="settings-rows">
      <div class="parent-note" style="margin-top:0">
        <b>怎么玩：</b>点一点草地，点点就会走过去；走近朋友身边，就可以一起玩游戏。
        大多数玩法只需要点按、拖动，iPad 上全程用手指就能完成；电脑上也可以用方向键和空格（可选）。每个游戏右上角的小菜单可以随时暂停、查看玩法或重新开始。
      </div>
      <div class="parent-note">
        <b>关于内容：</b>六个小游戏分别练习节奏感、观察力、色彩表达、空间拼装、创造力和反应力。
        没有时间压力，也没有“失败”，每完成一次都会得到一颗星星。
        集齐六颗星后，心愿树下会解锁一场记忆灯会彩蛋，不影响星星进度。
      </div>
      <div class="parent-note">
        <b>关于安全：</b>乐园完全离线运行，不含广告、付费项目、排行榜或陌生人聊天。
        角色的旁白是提前录制好的配音（由小米 MiMo 语音生成，随页面一起提供）；个别设备加载不到时，会自动退回系统普通话语音。如果听到的是粤语，可以在 iPad 的“设置 → 辅助功能 → 朗读内容 → 声音 → 中文”里下载一个普通话声音，再回到乐园试试。
      </div>
      <div class="parent-note">
        <b>用眼提醒：</b>连续游玩 20 分钟后，画面会出现一次温柔的休息提醒。建议和孩子一起看看窗外，让眼睛休息一下。
      </div>
      <div class="parent-note">
        <b>故事灵感：</b>角色和世界观来自绘本《莉莉兰的小虫虫》——点点、甜甜、闪闪、粉宝、卷卷和美美。
        本作品是一个非商业的同人小游戏，让想象在花园里发芽。
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn green small" data-close>回到乐园</button>
    </div>
  `, { className: 'narrow' });
  m.card.querySelector('[data-close]').addEventListener('click', () => m.close());
  return m;
}

export function openCollection(app) {
  const total = starCount(app.save);
  const painting = app.save.painting;
  const gardenCount = app.save.garden?.length || 0;
  const starlightDone = !!app.save.extras?.starlight;
  const m = ui.modal(`
    <div class="modal-head">
      <div class="modal-kicker">MY LILY LAND</div>
      <h2>我的收藏册</h2>
      <p>和朋友们完成的每一件小事，都会变成一页闪闪发光的回忆。</p>
    </div>
    <div class="collection-grid">
      ${GAME_ORDER.map((id) => {
        const g = GAMES[id];
        const done = !!app.save.stars[id];
        return `<div class="collect-sticker ${done ? '' : 'locked'}">
          <span class="washi"></span>
          <span class="sticker-star ${done ? '' : 'dim'}">${ui.starHTML(done)}</span>
          <div class="sticker-face"><img src="${ui.portrait(g.character)}" alt="${g.characterName}"></div>
          <div class="sticker-name">${g.characterName}</div>
          <div class="sticker-desc">${done ? g.sticker : '还有一颗星星等着你'}</div>
        </div>`;
      }).join('')}
    </div>
    <div class="collection-extra">
      <div class="collect-art">
        <div class="art-img">${painting ? `<img src="${painting}" alt="我画的${app.save.paintingName || '蝴蝶'}">` : '<span class="empty">还没有画过画</span>'}</div>
        <div class="art-label">我画的${app.save.paintingName || '蝴蝶'} <span>${painting ? '卷卷的珍藏' : '去画坊试试'}</span></div>
      </div>
      <div class="collect-art">
        <div class="art-img" style="background:linear-gradient(145deg,#e8f6d5,#fff3d1);display:flex;flex-direction:column;gap:4px">
          <div style="font-size:34px">${gardenCount > 0 ? '🌼' : '🪴'}</div>
          <div style="font-family:var(--display);font-size:24px;color:#70934e">${gardenCount} 件</div>
          <div style="font-size:10px;color:#a08b74">小花园里的宝贝</div>
        </div>
        <div class="art-label">我的小花园 <span>${gardenCount > 0 ? '美美说很美' : '去种点什么吧'}</span></div>
      </div>
      <div class="collect-art">
        <button class="art-img starlight-art" data-collect-starlight>
          <div class="starlight-art-ic">${total >= 6 ? '🏮' : '🔒'}</div>
          <div class="starlight-art-text">${starlightDone ? '星光记忆大师' : total >= 6 ? '去心愿树下玩' : '集齐六颗星解锁'}</div>
        </button>
        <div class="art-label">星光灯会 <span>${starlightDone ? '特别收藏' : total >= 6 ? '已解锁' : `还差 ${6 - total} 颗星`}</span></div>
      </div>
    </div>
    <div class="collection-note">已收集 ${total} / 6 颗星星 · 每一颗都是和朋友们一起度过的时光${starlightDone ? ' · 星光灯会已点亮' : ''}</div>
    <div class="modal-actions">
      <button class="btn green small" data-close>合上收藏册</button>
    </div>
  `, { className: 'wide collection-card' });
  m.card.querySelector('[data-close]').addEventListener('click', () => m.close());
  m.card.querySelector('[data-collect-starlight]')?.addEventListener('click', () => {
    if (total < 6) {
      ui.toast('先和六位朋友各玩一次，灯会才会开门哦', '🏮', 2000);
      return;
    }
    m.close();
    audio.sfx('tap');
    setTimeout(() => app.launchGame('starlight'), 150);
  });
  return m;
}

export function openMap(app) {
  const total = starCount(app.save);
  const bonusDone = !!app.save.extras?.starlight;
  const m = ui.modal(`
    <div class="modal-head">
      <div class="modal-kicker">LILY LAND MAP</div>
      <h2>今天想去哪里玩？</h2>
      <p>六个朋友，六种惊喜。集齐六颗星后，心愿树下还有一场灯会。</p>
    </div>
    <div class="map-canvas">
      <div class="map-nodes">
        ${GAME_ORDER.map((id) => {
          const g = GAMES[id];
          const done = !!app.save.stars[id];
          return `<button class="map-node ${done ? 'done' : ''}" data-game="${id}">
            <span class="map-face">
              <img src="${ui.portrait(g.character)}" alt="${g.characterName}">
              ${done ? '<span class="map-star">★</span>' : ''}
            </span>
            <span class="map-name">${g.area}</span>
            <span class="map-sub">${g.characterName} · ${g.short}</span>
            <span class="map-go">${done ? '再玩一次' : '去玩'}</span>
          </button>`;
        }).join('')}
      </div>
      <svg class="map-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M15 22 C30 12, 41 32, 50 44 C61 58, 73 44, 86 76" fill="none" stroke="rgba(193,151,89,.32)" stroke-width="0.7" stroke-dasharray="2 2.4" />
        <path d="M15 22 C9 46, 25 66, 12 82" fill="none" stroke="rgba(193,151,89,.2)" stroke-width="0.5" stroke-dasharray="1.5 2.5" />
      </svg>
    </div>
    <div class="map-legend">
      <span><i style="background:#ffcc45"></i> 已经玩过</span>
      <span><i style="background:#d8cfbf"></i> 等你去发现</span>
      <span>⭐ ${total} / 6</span>
    </div>
    ${total >= 6 ? `<button class="map-bonus" data-starlight>
      <span class="map-bonus-ic">🏮</span>
      <span class="map-bonus-text"><b>星光灯会</b><i>六星特别节目 · 翻开灯笼找朋友</i></span>
      <span class="map-bonus-go">${bonusDone ? '再玩一次' : '去玩'}</span>
    </button>` : ''}
    <div class="modal-actions">
      <button class="btn ghost small" data-close>在地图上逛逛</button>
    </div>
  `, { className: 'wide map-card' });
  m.card.querySelectorAll('[data-game]').forEach((node) => {
    node.addEventListener('click', () => {
      const id = node.dataset.game;
      m.close();
      audio.sfx('tap');
      setTimeout(() => app.launchGame(id), 120);
    });
  });
  m.card.querySelector('[data-starlight]')?.addEventListener('click', () => {
    m.close();
    audio.sfx('tap');
    setTimeout(() => app.launchGame('starlight'), 120);
  });
  const close = m.card.querySelector('[data-close]');
  close?.addEventListener('click', () => m.close());
  return m;
}

export function openStarJar(app) {
  const total = starCount(app.save);
  const m = ui.modal(`
    <div class="modal-head">
      <div class="modal-kicker">STAR LIGHTS</div>
      <h2>${total >= 6 ? '莉莉兰的星空亮啦' : '心愿树上的小灯笼'}</h2>
      <p>${total >= 6 ? '六个朋友都玩过之后，整座岛都会变成星光派对。' : '每和朋友完成一次游戏，心愿树上就会点亮一盏小灯笼。'}</p>
    </div>
    <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:18px 0">
      ${GAME_ORDER.map(id => `<div style="width:64px;height:64px;border-radius:50%;overflow:hidden;border:3px solid ${app.save.stars[id] ? '#ffe28c' : '#e7ddcb'};filter:${app.save.stars[id] ? 'none' : 'grayscale(1) opacity(.55)'};background:#fff">
        <img src="${ui.portrait(GAMES[id].character)}" style="width:100%;height:100%;object-fit:cover;transform:scale(1.15) translateY(4%)">
      </div>`).join('')}
    </div>
    <div class="collection-note">${total} / 6 颗星星 · ${total >= 6 ? '去抱抱每一位朋友吧！' : '继续去认识更多朋友吧'}</div>
    <div class="modal-actions"><button class="btn green small" data-close>好呀</button></div>
  `, { className: 'narrow' });
  m.card.querySelector('[data-close]').addEventListener('click', () => m.close());
  return m;
}
