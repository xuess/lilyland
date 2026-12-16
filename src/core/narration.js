// Shared narration registry helpers.
//
// `narration-lines.json` is the single source of truth for every line a
// character may say out loud. The generation script reads the same file, so
// audio clips and in-game text can never drift apart:
//   - `pickNarration(id)` returns a random variant for lines the game shows
//     AND speaks (praise lines rotate between plays).
//   - `narrationTextsFor(prefix)` enumerates all texts of a screen so the
//     audio engine can prefetch them quietly on mount.
// Audio playback itself lives in `audio.js` and looks clips up by a text
// fingerprint, falling back to the browser voice when a clip is missing.
import LINES from './narration-lines.json';

export const NARRATION_LINES = LINES;

export function pickNarration(id) {
  const group = LINES.lines[id];
  const texts = group?.texts;
  if (!texts || !texts.length) return '';
  return texts[Math.floor(Math.random() * texts.length)];
}

export function narrationTextsFor(prefix) {
  // Returns {text, character} pairs: a line is keyed by its fingerprint AND
  // the character who says it (same words, different friends -> different voices).
  const out = [];
  for (const [id, group] of Object.entries(LINES.lines)) {
    if (!id.startsWith(prefix)) continue;
    for (const text of (group.texts || [])) {
      out.push({ text, character: group.character });
    }
  }
  return out;
}
