// Custom SVG guitar silhouettes & iOS-inspired UI icons

export const GUITAR_STYLES = [
  { id: 'strat', label: 'S-Style Electric' },
  { id: 'lespaul', label: 'LP-Style Electric' },
  { id: 'acoustic', label: 'Acoustic' },
  { id: 'classical', label: 'Classical' },
  { id: 'tele', label: 'T-Style Electric' },
  { id: 'hollow', label: 'Hollowbody' },
  { id: 'bass', label: 'Bass' }
];

export const FINISH_COLORS = [
  { id: 'amber', hex: '#f59e0b', name: 'Amber Sunburst' },
  { id: 'cherry', hex: '#ef4444', name: 'Cherry Burst' },
  { id: 'emerald', hex: '#10b981', name: 'Spruce Green' },
  { id: 'sky', hex: '#38bdf8', name: 'Pelham Blue' },
  { id: 'violet', hex: '#a78bfa', name: 'Midnight Plum' },
  { id: 'rose', hex: '#f472b6', name: 'Shell Pink' },
  { id: 'copper', hex: '#fb923c', name: 'Phosphor Bronze' },
  { id: 'ivory', hex: '#e2e8f0', name: 'Olympic White' }
];

export function guitarSvg(style = 'strat', color = '#f59e0b', size = 28) {
  const bodies = {
    strat: `<path d="M16 14.5c2.2 0 3.7 1.4 4.1 3.3.3 1.4-.4 2.7-1.1 3.6-.6.8-.5 1.8.2 2.5 1.3 1.3 2 3 1.7 4.9-.5 3.1-3.1 5.2-6.4 5.2h-1c-3.3 0-5.9-2.2-6.3-5.4-.3-2.1.6-3.9 1.9-5.1.7-.6.8-1.6.3-2.4-.7-1.1-1.1-2.5-.6-3.9.6-1.7 2.2-2.7 4.1-2.7" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>`,
    lespaul: `<path d="M14 14.5c2.6 0 4.5 1.7 4.5 4.2 0 1.3-.5 2.3-1 3-.4.6-.4 1.3.1 1.9 1.5 1.5 2.4 3.4 2.2 5.7-.3 3.2-3 5.2-6.3 5.2s-6-2-6.3-5.2c-.2-2.3.7-4.2 2.2-5.7.5-.6.5-1.3.1-1.9-.5-.7-1-1.7-1-3 0-2.5 1.9-4.2 4.5-4.2z" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>`,
    acoustic: `<path d="M13.5 14c3 0 5.1 1.8 5.1 4.4 0 1.4-.5 2.5-1.2 3.2-.5.5-.5 1.3 0 1.8 1.8 1.6 2.8 3.6 2.6 6-.3 3.3-3.1 5.6-6.5 5.6S7.3 32.7 7 29.4c-.2-2.4.8-4.4 2.6-6 .5-.5.5-1.3 0-1.8-.7-.7-1.2-1.8-1.2-3.2 0-2.6 2.1-4.4 5.1-4.4z" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.6"/><circle cx="13.5" cy="23.5" r="2.6" fill="none" stroke="${color}" stroke-width="1.4"/>`,
    classical: `<path d="M13.5 14.2c2.8 0 4.8 1.9 4.8 4.4 0 1.4-.6 2.4-1.3 3.1-.4.4-.4 1.2 0 1.6 1.7 1.5 2.6 3.5 2.4 5.9-.3 3.2-2.8 5.5-5.9 5.5s-5.6-2.3-5.9-5.5c-.2-2.4.7-4.4 2.4-5.9.4-.4.4-1.2 0-1.6-.7-.7-1.3-1.7-1.3-3.1 0-2.5 2-4.4 4.8-4.4z" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.6"/><circle cx="13.5" cy="23.4" r="2.5" fill="none" stroke="${color}" stroke-width="1.4"/><line x1="10.2" y1="29.5" x2="16.8" y2="29.5" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`,
    tele: `<path d="M11 14.8c-2 0-3.4 1.5-3.4 3.8v10.2c0 3.4 2.6 5.7 5.9 5.7s6.1-2.3 6.1-5.8v-6.2c0-1.7-.7-2.9-1.8-3.6-.8-.5-1.1-1.4-.6-2.2.4-.7.1-1.9-1.2-1.9H11z" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>`,
    hollow: `<path d="M13.5 14c3.2 0 5.4 1.9 5.4 4.5 0 1.4-.6 2.5-1.3 3.2-.5.5-.5 1.3 0 1.8 1.9 1.6 2.9 3.7 2.7 6.1-.3 3.3-3.2 5.4-6.8 5.4s-6.5-2.1-6.8-5.4c-.2-2.4.8-4.5 2.7-6.1.5-.5.5-1.3 0-1.8-.7-.7-1.3-1.8-1.3-3.2 0-2.6 2.2-4.5 5.4-4.5z" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.6"/><path d="M9.7 24.5c.4-1.3 1-2.2 1-2.2M17.3 24.5c-.4-1.3-1-2.2-1-2.2" stroke="${color}" stroke-width="1.3" stroke-linecap="round"/>`,
    bass: `<path d="M15.8 14.5c2 0 3.8 1.5 4.2 3.5.3 1.4-.3 2.6-1 3.5-.6.8-.5 1.8.2 2.5 1.3 1.3 2 3 1.7 5-.5 3.1-3.1 5.3-6.4 5.3h-1.2c-3.3 0-5.8-2.2-6.2-5.4-.3-2.1.6-3.9 1.9-5.1.7-.6.8-1.6.3-2.4-.8-1.2-1.2-2.8-.6-4.4.6-1.6 2.2-2.5 4-2.5" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>`
  };

  const body = bodies[style] || bodies.strat;
  const neckTop = style === 'bass' ? 1.5 : 3;

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 27 37" fill="none" aria-hidden="true">
      ${body}
      <rect x="12.2" y="${neckTop + 3}" width="2.6" height="${17.5 - neckTop}" rx="1" fill="${color}" fill-opacity="0.35" stroke="${color}" stroke-width="1.2"/>
      <path d="M11.6 ${neckTop + 3.2}L11.2 ${neckTop + 0.8}C11.1 ${neckTop + 0.2} 11.6 ${neckTop} 12.2 ${neckTop}h2.6c.6 0 1.1.2 1 .8l-.4 2.4z" fill="${color}"/>
      <line x1="13.5" y1="${neckTop + 3.5}" x2="13.5" y2="29" stroke="${color}" stroke-width="0.8" stroke-opacity="0.7"/>
      <rect x="10.5" y="28.2" width="6" height="1.7" rx="0.8" fill="${color}"/>
    </svg>
  `;
}

export const UI_ICONS = {
  play: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="10 8.5 16 12 10 15.5 10 8.5" fill="currentColor" stroke="none"/></svg>`,
  strings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="3" x2="5" y2="21"/><line x1="9.6" y1="3" x2="9.6" y2="21"/><line x1="14.3" y1="3" x2="14.3" y2="21"/><line x1="19" y1="3" x2="19" y2="21"/><circle cx="5" cy="9" r="2" fill="currentColor"/><circle cx="14.3" cy="15" r="2" fill="currentColor"/><circle cx="19" cy="7" r="2" fill="currentColor"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="12" width="4" height="8" rx="1.2"/><rect x="10" y="7" width="4" height="13" rx="1.2"/><rect x="17" y="4" width="4" height="16" rx="1.2"/></svg>`,
  rack: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,
  flame: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c.5 4.2-3 6.2-3 10a5 5 0 0 0 10 0c0-3.5-2.3-5.8-4-7.5-.3 1.7-1.1 2.7-2 3.1.4-1.9.1-4.1-1-5.6z"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  chevronLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`
};
