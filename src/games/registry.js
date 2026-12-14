import { GAMES, GAME_ORDER } from './meta.js';
import { RhythmGame } from './rhythm.js';
import { TreasureGame } from './treasure.js';
import { PaintGame } from './paint.js';
import { PuzzleGame } from './puzzle.js';
import { BuildGame } from './build.js';
import { RaceGame } from './race.js';
import { StarlightGame } from './starlight.js';

export { GAMES, GAME_ORDER };

class PlaceholderGame {
  constructor(app) {
    this.app = app;
    this.scene = null;
    this.camera = null;
  }
  async enter() {
    const layer = document.createElement('div');
    layer.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#fff6df;font-family:sans-serif';
    layer.innerHTML = '<div style="text-align:center;color:#6b4d38"><h2>小游戏正在开花中…</h2><button style="margin-top:16px;padding:12px 24px;border-radius:99px;border:0;background:#ffc53d">回到乐园</button></div>';
    layer.querySelector('button').onclick = () => this.app.goHub({});
    document.getElementById('screen-ui').appendChild(layer);
  }
  update() {}
  resize() {}
  dispose() {}
}

const FACTORIES = {
  rhythm: RhythmGame,
  treasure: TreasureGame,
  paint: PaintGame,
  puzzle: PuzzleGame,
  build: BuildGame,
  race: RaceGame,
  starlight: StarlightGame,
};
for (const id of Object.keys(GAMES)) {
  if (GAMES[id]) GAMES[id].factory = FACTORIES[id] || PlaceholderGame;
}
