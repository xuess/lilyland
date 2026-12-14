import './styles.css';
import { App } from './core/engine.js';
import { ui } from './core/ui.js';
import { CHARACTERS } from './core/characters.js';
import { renderPortraits, makeFallbackPortrait } from './core/portraits.js';

function webglSupported() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch (e) {
    return false;
  }
}

function showWebGLHelp() {
  const bootEl = document.getElementById('boot');
  if (!bootEl) return;
  bootEl.innerHTML = `
    <div style="text-align:center;padding:28px;max-width:480px;margin:0 auto;font-family:sans-serif;color:#56413c">
      <div style="font-size:54px;line-height:1">🌷</div>
      <h2 style="font-size:26px;margin:14px 0 10px">3D 画面没有打开</h2>
      <p style="font-size:14px;line-height:1.8;color:#806b5d">
        你的 Chrome 支持 WebGL，但这台设备暂时没能创建 3D 画面。<br>
        通常是因为“硬件加速”被关闭，或浏览器把 3D 交给了不支持的显卡。
      </p>
      <div style="text-align:left;background:#fff3d3;border:1px solid #f3dfb2;border-radius:12px;padding:12px 16px;margin:16px auto">
        <div style="font-size:12px;line-height:1.7;color:#8a7461">• 地址栏打开 <b>chrome://settings/system</b>，开启“使用硬件加速模式”，然后完全退出并重新打开 Chrome。</div>
        <div style="font-size:12px;line-height:1.7;color:#8a7461">• 再打开 <b>chrome://gpu</b>，确认 WebGL / WebGL2 显示为 Hardware accelerated。</div>
        <div style="font-size:12px;line-height:1.7;color:#8a7461">• 如果你正在远程桌面或虚拟机里，请换到本机浏览器再试一次。</div>
      </div>
      <button onclick="location.reload()" style="margin-top:12px;padding:14px 30px;border:none;border-radius:99px;background:#ffc53d;font-size:18px;cursor:pointer;box-shadow:0 5px 0 #e0a12b">再试一次</button>
    </div>`;
}

async function boot() {
  // Make sure the playful handmade font is ready before we paint the signboards.
  try {
    await document.fonts.ready;
    await document.fonts.load('40px "ZCOOL KuaiLe"');
  } catch (e) { /* font loading is a nice-to-have */ }

  if (!webglSupported()) {
    showWebGLHelp();
    return;
  }

  const { dataUrls } = renderPortraits();
  const portraits = {};
  for (const key of Object.keys(CHARACTERS)) {
    portraits[key] = dataUrls[key] || makeFallbackPortrait(key);
  }
  ui.setPortraits(portraits);

  const app = new App();
  await app.boot();
  window.__LILY__ = app;
}

boot().catch((err) => {
  console.error(err);
  const message = String(err?.message || err || '');
  if (/WEBGL|webgl|WebGL|getContext|GPU/i.test(message)) {
    showWebGLHelp();
    return;
  }
  const bootEl = document.getElementById('boot');
  if (bootEl) {
    bootEl.innerHTML = `<div style="text-align:center;padding:30px;font-family:sans-serif;color:#6b4d38">
      <div style="font-size:52px">🌧️</div>
      <h2>小虫虫迷路了</h2>
      <p>乐园遇到一点小意外，刷新页面通常就能解决。</p>
      <div style="font-size:10px;color:#a08b74;margin-top:12px;word-break:break-all">${message.slice(0, 240)}</div>
      <button onclick="location.reload()" style="margin-top:18px;padding:12px 28px;border:none;border-radius:99px;background:#ffc53d;font-size:16px;cursor:pointer;box-shadow:0 5px 0 #e0a12b">再试一次</button>
    </div>`;
  }
});
