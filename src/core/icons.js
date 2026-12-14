const P = 'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"';

export const ICONS = {
  star: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.72 5.54 6.11.9-4.42 4.3 1.04 6.08L12 16.55l-5.45 2.87 1.04-6.09-4.42-4.3 6.11-.89L12 2.6z"/></svg>`,
  sparkle: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5l1.8 5.9 5.9 1.8-5.9 1.8L12 17.9l-1.8-5.9-5.9-1.8 5.9-1.8L12 2.5zM19 15l.9 2.7L22.6 18l-2.7.9L19 21.6l-.9-2.7-2.7-.9 2.7-.9L19 15zM5 14l.7 2.1 2.1.7-2.1.7L5 19.6l-.7-2.1-2.1-.7 2.1-.7L5 14z"/></svg>`,
  back: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M15 4.5L7.5 12l7.5 7.5"/><path ${P} d="M19.5 12H8" opacity=".45"/></svg>`,
  close: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M6 6l12 12M18 6L6 18"/></svg>`,
  sound: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M4 10v4h3.5L13 18V6L7.5 10H4z"/><path ${P} d="M16 9c1.4 1.5 1.4 4.5 0 6M18.6 6.5c2.8 2.8 2.8 8.2 0 11"/></svg>`,
  mute: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M4 10v4h3.5L13 18V6L7.5 10H4z"/><path ${P} d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>`,
  map: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M3.5 6.5l5.3-2 6.4 2.4 5.3-2v13l-5.3 2-6.4-2.4-5.3 2v-13z"/><path ${P} d="M8.8 4.5v13M15.2 6.9v13" opacity=".55"/></svg>`,
  book: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M4 5.3c2.9-.7 5.5-.4 8 1.2 2.5-1.6 5.1-1.9 8-1.2v13c-2.9-.7-5.5-.4-8 1.2-2.5-1.6-5.1-1.9-8-1.2v-13z"/><path ${P} d="M12 6.5v13" opacity=".55"/></svg>`,
  settings: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.1" ${P}/><path ${P} d="M12 2.9v2.2M12 18.9v2.2M21.1 12h-2.2M5.1 12H2.9M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6M18.4 18.4l-1.6-1.6M7.2 7.2L5.6 5.6"/></svg>`,
  play: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.2c0-.9 1-1.4 1.7-.9l9.2 6.3c.7.5.7 1.5 0 2l-9.2 6.3c-.7.5-1.7 0-1.7-.9V5.2z"/></svg>`,
  pause: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1.6" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1.6" fill="currentColor"/></svg>`,
  home: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-4.5v-6h-5v6H5a1 1 0 01-1-1v-9.5z"/></svg>`,
  check: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M4.5 12.5l4.8 4.8L19.5 7"/></svg>`,
  leaf: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M20 4.5c-8.3-.6-15 2.7-15 9.1 0 3.3 2.6 6 6 6 6.3 0 9.5-6.8 9-15.1z"/><path ${P} d="M4.5 20c2.5-4.3 6-7.2 10.5-9.5" opacity=".6"/></svg>`,
  music: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M9 17.5V6.2l10-2v11"/><circle cx="6.5" cy="17.5" r="2.6" ${P}/><circle cx="16.5" cy="15.2" r="2.6" ${P}/></svg>`,
  speech: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M20 12c0 4.1-3.6 7.3-8 7.3-1.1 0-2.2-.2-3.2-.6L4 20l1.2-4.1C4.4 14.6 4 13.3 4 12c0-4.1 3.6-7.3 8-7.3s8 3.2 8 7.3z"/><path ${P} d="M8.5 11.8h.01M12 11.8h.01M15.5 11.8h.01" stroke-width="3"/></svg>`,
  camera: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M4 8.5h3l1.5-2.5h7L17 8.5h3a1.5 1.5 0 011.5 1.5v8a1.5 1.5 0 01-1.5 1.5H4A1.5 1.5 0 012.5 18v-8A1.5 1.5 0 014 8.5z"/><circle cx="12" cy="13.5" r="3.6" ${P}/></svg>`,
  undo: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M8 5.5L3.5 10 8 14.5"/><path ${P} d="M4 10h9.5a6 6 0 016 6v1.5"/></svg>`,
  trash: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M4.5 6.5h15M9 3.8h6M6.5 6.5l.8 14h9.4l.8-14M10 10.5v6.5M14 10.5v6.5"/></svg>`,
  brush: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M14.5 4.5l5 5-8.7 8.7c-1 1-2.6 1.3-3.8.7l-1.6 1.6c-1 .9-2.5.3-2.4-1l.3-3.1c-.4-1.2 0-2.7 1-3.7l8.7-8.7z"/><path ${P} d="M12.5 6.5l5 5" opacity=".5"/></svg>`,
  eraser: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M6.5 15.5l7.7-7.7a2 2 0 012.8 0l2.2 2.2a2 2 0 010 2.8l-5 5H7.5l-1-2.3z"/><path ${P} d="M9 12l5 5M14 18.5h6" opacity=".7"/></svg>`,
  heart: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 20.2l-1.4-1.3C5.3 14.2 2 11.3 2 7.8 2 5.1 4.1 3 6.8 3c1.5 0 3 .7 4.2 2C12.2 3.7 13.7 3 15.2 3 17.9 3 20 5.1 20 7.8c0 3.5-3.3 6.4-8.6 11.1L12 20.2z"/></svg>`,
  flower: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2.7" fill="currentColor"/><path ${P} d="M12 9.3c-1.9-1.3-2.4-4.2-.6-5.6 1.6-1.3 3.5.2 3.1 2.4-.1 1.2-.9 2.5-2.5 3.2zM14.7 12c1.9-1.3 4.8-1.2 5.6.9.8 1.9-1.2 3.3-3.2 2.3-1.1-.5-2.1-1.6-2.4-3.2zM12 14.7c1.9 1.3 2.4 4.2.6 5.6-1.6 1.3-3.5-.2-3.1-2.4.1-1.2.9-2.5 2.5-3.2zM9.3 12c-1.9 1.3-4.8 1.2-5.6-.9-.8-1.9 1.2-3.3 3.2-2.3 1.1.5 2.1 1.6 2.4 3.2z"/></svg>`,
  sun: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" ${P}/><path ${P} d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9L5.3 5.3"/></svg>`,
  moon: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M20 14.2A8.3 8.3 0 019.8 4a8.5 8.5 0 1010.2 10.2z"/></svg>`,
  hint: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M9 18.5h6M9.8 21h4.4"/><path ${P} d="M12 2.8a6.2 6.2 0 00-3.7 11.2c.6.5 1 1.2 1 2h5.4c0-.8.4-1.5 1-2A6.2 6.2 0 0012 2.8z"/></svg>`,
  trophy: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M8 4h8v5.5a4 4 0 01-8 0V4z"/><path ${P} d="M8 5.5H4.5V8a4 4 0 004 4M16 5.5h3.5V8a4 4 0 01-4 4M12 13.5V18M8 21h8M9.5 18h5"/></svg>`,
  gift: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M4 10.5h16V20H4v-9.5zM3 7h18v3.5H3zM12 7v13"/><path ${P} d="M12 7S10.8 3 8.5 3C6.9 3 6.5 4.3 7 5.2c.7 1.2 2.6 1.8 5 1.8zM12 7s1.2-4 3.5-4c1.6 0 2 1.3 1.5 2.2C16.3 6.4 14.4 7 12 7z"/></svg>`,
  lock: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" ${P}/><path ${P} d="M8 10.5V7a4 4 0 018 0v3.5"/></svg>`,
  reset: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M4.5 10.5A7.8 7.8 0 1120 13"/><path ${P} d="M4.5 4.5v6h6"/></svg>`,
  download: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M12 3.5v11M7.5 10.5L12 15l4.5-4.5M4.5 17v3h15v-3"/></svg>`,
  arrow: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M5 12h13.5M13 6.5l5.5 5.5-5.5 5.5"/></svg>`,
  jump: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M5 15.5c2.5 2.5 5.3 3.7 8.4 3.7 3 0 5.2-1.1 6.6-3.2"/><path ${P} d="M12 13V3.5M7.5 8L12 3.5 16.5 8"/></svg>`,
  eye: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3" ${P}/></svg>`,
  search: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" ${P}/><path ${P} d="M15.5 15.5l5 5"/></svg>`,
  drop: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M12 2.5s6.5 7 6.5 12a6.5 6.5 0 01-13 0c0-5 6.5-12 6.5-12z"/><path ${P} d="M9 14.5c0 1.8 1.3 3.2 3 3.4" opacity=".55"/></svg>`,
  dig: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M14 4.5l5.5 5.5-2.2 2.2-5.5-5.5L14 4.5z"/><path ${P} d="M12.5 8.2L4 16.7V20h3.3l8.5-8.5"/><path ${P} d="M6.2 14.5l3.3 3.3" opacity=".6"/></svg>`,
  expand: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M4 9V4h5M20 15v5h-5M15 4h5v5M9 20H4v-5"/></svg>`,
  menu: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  paw: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="7" cy="8" rx="2.1" ry="2.8" fill="currentColor"/><ellipse cx="12" cy="6" rx="2.1" ry="2.9" fill="currentColor"/><ellipse cx="17" cy="8" rx="2.1" ry="2.8" fill="currentColor"/><path fill="currentColor" d="M12 10.2c3.2 0 5.6 2.6 5.6 5.1 0 2.2-2 3.5-3.8 2.7-1.2-.5-2.4-.5-3.6 0-1.8.8-3.8-.5-3.8-2.7 0-2.5 2.4-5.1 5.6-5.1z"/></svg>`,
  butterfly: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path ${P} d="M12 7.2C10.2 4.6 7 3.6 4.8 5c-2.5 1.7-2.2 5.6.2 7.2-2.4 1.6-2.7 5.5-.2 7.2C7 20.8 10.2 19.8 12 17.2c1.8 2.6 5 3.6 7.2 2.2 2.5-1.7 2.2-5.6-.2-7.2 2.4-1.6 2.7-5.5.2-7.2C17 3.6 13.8 4.6 12 7.2z"/><path ${P} d="M12 6.2v11.6M10.2 5.4C9.2 4.4 8.2 4 7.3 4.2M13.8 5.4c1-1 2-1.4 2.9-1.2" opacity=".7"/></svg>`,
  children: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="7" r="3" ${P}/><circle cx="16.5" cy="8" r="2.4" ${P}/><path ${P} d="M2.8 19c0-3 2.3-5.4 5.2-5.4s5.2 2.4 5.2 5.4M13.5 18.5c0-2.3 1.6-4.1 3.7-4.1 1.8 0 3.2 1.2 3.6 2.9"/></svg>`,
};

export const LEAFMARK = `
<svg class="leafmark" viewBox="0 0 64 64" aria-hidden="true">
  <defs>
    <linearGradient id="lmG" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#b9e884"/><stop offset=".55" stop-color="#7ac96c"/><stop offset="1" stop-color="#4d9d57"/>
    </linearGradient>
    <linearGradient id="lmG2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#f7b53c"/>
    </linearGradient>
  </defs>
  <circle cx="32" cy="34" r="27" fill="rgba(255,255,255,.9)" opacity=".22"/>
  <path d="M51.5 10.5c-18.4-1.2-32 6.6-31 18.8.9 10.7 13.2 17 23 10.7 9.5-6.1 10.3-19 8-29.5z" fill="url(#lmG)" stroke="#3d7a45" stroke-width="2" stroke-linejoin="round"/>
  <path d="M13 55c6.3-12.7 16-21.7 29.4-27.9" fill="none" stroke="#3d7a45" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="24" cy="30" r="4.5" fill="url(#lmG2)" stroke="#c17d1f" stroke-width="1.2"/>
  <circle cx="24" cy="30" r="1.6" fill="#8a5413"/>
  <path d="M36 21c1.6-4 4.4-6.5 8-7.5" fill="none" stroke="#fff8d8" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
</svg>`;

export function icon(name, extraClass = '') {
  const raw = ICONS[name] || ICONS.star;
  if (!extraClass) return raw;
  return raw.replace('class="ic"', `class="ic ${extraClass}"`);
}

export function starSvg(cls = '') {
  return `<svg class="ic star-svg ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.72 5.54 6.11.9-4.42 4.3 1.04 6.08L12 16.55l-5.45 2.87 1.04-6.09-4.42-4.3 6.11-.89L12 2.6z"/></svg>`;
}

export function flowerSvg(cls = '') {
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">
    <g fill="currentColor" opacity=".92">
      <ellipse cx="12" cy="5.6" rx="3.1" ry="4"/>
      <ellipse cx="12" cy="18.4" rx="3.1" ry="4"/>
      <ellipse cx="5.6" cy="12" rx="4" ry="3.1"/>
      <ellipse cx="18.4" cy="12" rx="4" ry="3.1"/>
      <ellipse cx="7.5" cy="7.5" rx="2.5" ry="3.2" transform="rotate(-45 7.5 7.5)"/>
      <ellipse cx="16.5" cy="7.5" rx="2.5" ry="3.2" transform="rotate(45 16.5 7.5)"/>
      <ellipse cx="7.5" cy="16.5" rx="2.5" ry="3.2" transform="rotate(45 7.5 16.5)"/>
      <ellipse cx="16.5" cy="16.5" rx="2.5" ry="3.2" transform="rotate(-45 16.5 16.5)"/>
    </g>
    <circle cx="12" cy="12" r="3.4" fill="#ffd25a" stroke="#fff8dd" stroke-width="1.2"/>
  </svg>`;
}
