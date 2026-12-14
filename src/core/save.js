const KEY = 'lililan-park-save-v1';

export const GAME_IDS = ['rhythm', 'treasure', 'paint', 'puzzle', 'build', 'race'];

export const DEFAULT_SAVE = {
  version: 1,
  stars: { rhythm: false, treasure: false, paint: false, puzzle: false, build: false, race: false },
  best: {},
  painting: null,
  paintingFull: null,
  paintingName: null,
  garden: [],
  extras: {},
  settings: { music: true, sfx: true, speech: true, eco: false },
  seenIntro: false,
  festivalSeen: false,
  playSeconds: 0,
  lastPlayed: null,
};

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return deepClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    const base = deepClone(DEFAULT_SAVE);
    const merged = {
      ...base,
      ...parsed,
      stars: { ...base.stars, ...(parsed.stars || {}) },
      best: { ...base.best, ...(parsed.best || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      extras: { ...base.extras, ...(parsed.extras || {}) },
      garden: Array.isArray(parsed.garden) ? parsed.garden.slice(0, 60) : [],
    };
    return merged;
  } catch (err) {
    console.warn('保存读取失败，使用新的乐园。', err);
    return deepClone(DEFAULT_SAVE);
  }
}

let saveTimer = 0;
export function persistSave(save, immediate = false) {
  const write = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(save));
    } catch (err) {
      console.warn('保存失败', err);
      // Most likely the painting data URLs filled the quota. Keep core progress.
      try {
        const slim = { ...save, painting: null, paintingFull: null };
        localStorage.setItem(KEY, JSON.stringify(slim));
      } catch (e) { /* ignore */ }
    }
  };
  if (immediate) {
    clearTimeout(saveTimer);
    write();
  } else {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(write, 250);
  }
}

export function starCount(save) {
  return GAME_IDS.reduce((n, id) => n + (save.stars?.[id] ? 1 : 0), 0);
}

export function resetProgress(save) {
  const settings = { ...save.settings };
  const fresh = deepClone(DEFAULT_SAVE);
  fresh.settings = settings;
  return fresh;
}
