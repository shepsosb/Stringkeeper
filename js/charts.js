// Responsive SVG charts: Dual-track string health ring, 12-month bar chart, 365-day heatmap

import { formatDuration } from './metrics.js';
import { getLocalDateStr } from './store.js';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function statusColor(status, fallbackAccent = '#f59e0b') {
  if (status === 'overdue') return '#ef4444';
  if (status === 'due-soon') return '#f59e0b';
  if (status === 'aging') return '#38bdf8';
  if (status === 'fresh') return '#10b981';
  return fallbackAccent;
}

/**
 * Dual-ring SVG gauge:
 * - Outer ring = Calendar time life remaining
 * - Inner ring = Playing hours life remaining
 */
export function renderHealthRing(health, accentColor = '#f59e0b', size = 86) {
  const cx = 50;
  const cy = 50;
  const rOuter = 42;
  const rInner = 32;
  const cOuter = 2 * Math.PI * rOuter;
  const cInner = 2 * Math.PI * rInner;

  const calLife = health.hasChange ? Math.max(0, 100 - health.daysPct) : 0;
  const hrsLife = health.hasChange ? Math.max(0, 100 - health.hoursPct) : 0;

  const outerOffset = cOuter * (1 - calLife / 100);
  const innerOffset = cInner * (1 - hrsLife / 100);

  const ringColor = statusColor(health.status, accentColor);
  const centerMain = !health.hasChange
    ? '—'
    : health.status === 'overdue'
      ? 'DUE'
      : `${health.lifeLeftPct}%`;
  const centerSub = !health.hasChange
    ? 'SET DATE'
    : health.status === 'overdue'
      ? 'CHANGE'
      : 'LIFE';

  return `
    <svg class="health-ring" width="${size}" height="${size}" viewBox="0 0 100 100" aria-label="String health ${centerMain}">
      <circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="none" stroke="var(--ring-track)" stroke-width="6.5"/>
      <circle cx="${cx}" cy="${cy}" r="${rInner}" fill="none" stroke="var(--ring-track)" stroke-width="5.5"/>
      ${health.hasChange ? `
        <circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="none" stroke="${ringColor}" stroke-width="6.5"
          stroke-linecap="round" stroke-dasharray="${cOuter.toFixed(1)}" stroke-dashoffset="${outerOffset.toFixed(1)}"
          transform="rotate(-90 50 50)"/>
        <circle cx="${cx}" cy="${cy}" r="${rInner}" fill="none" stroke="${accentColor}" stroke-opacity="0.85" stroke-width="5.5"
          stroke-linecap="round" stroke-dasharray="${cInner.toFixed(1)}" stroke-dashoffset="${innerOffset.toFixed(1)}"
          transform="rotate(-90 50 50)"/>
      ` : ''}
      <text x="50" y="48" text-anchor="middle" dominant-baseline="central" class="ring-val" fill="${health.status === 'overdue' ? '#ef4444' : 'var(--text-primary)'}">${centerMain}</text>
      <text x="50" y="62" text-anchor="middle" class="ring-sub" fill="var(--text-muted)">${centerSub}</text>
    </svg>
  `;
}

/**
 * Interactive 12-month bar chart
 */
export function renderMonthlyChart(monthlyMinutes, accentColor = '#f59e0b', selectedMonthIdx = null) {
  const maxMins = Math.max(60, ...monthlyMinutes);
  const maxHoursLabel = `${Math.ceil(maxMins / 60)}h`;
  const midHoursLabel = `${Math.round((maxMins / 60) * 5) / 10}h`;

  const barsHtml = monthlyMinutes.map((mins, idx) => {
    const pct = maxMins > 0 ? Math.max(mins > 0 ? 4 : 0, Math.round((mins / maxMins) * 100)) : 0;
    const isSelected = selectedMonthIdx === idx;
    return `
      <button type="button" class="month-col ${isSelected ? 'selected' : ''}" data-month-idx="${idx}" aria-label="${MONTH_LABELS[idx]}: ${formatDuration(mins)}">
        <span class="month-bar-wrap">
          <span class="month-bar" style="height:${pct}%; --bar-color:${accentColor}"></span>
        </span>
        <span class="month-lbl">${MONTH_LABELS[idx].slice(0, 1)}</span>
      </button>
    `;
  }).join('');

  const detailIdx = selectedMonthIdx !== null ? selectedMonthIdx : new Date().getMonth();
  const detailMins = monthlyMinutes[detailIdx] || 0;

  return `
    <div class="monthly-chart-wrap">
      <div class="chart-headline">
        <span class="chart-picked-month">${MONTH_LABELS[detailIdx]}</span>
        <span class="chart-picked-val">${formatDuration(detailMins)}</span>
      </div>
      <div class="monthly-grid">
        <div class="y-axis">
          <span>${maxHoursLabel}</span>
          <span>${midHoursLabel}</span>
          <span>0h</span>
        </div>
        <div class="month-bars">
          ${barsHtml}
        </div>
      </div>
    </div>
  `;
}

/**
 * 365-day practice activity heatmap across the selected year
 */
export function renderYearHeatmap(year, dailyMap, accentColor = '#f59e0b') {
  const jan1 = new Date(year, 0, 1);
  const dec31 = new Date(year, 11, 31);
  const startOffset = jan1.getDay(); // 0 = Sun
  const totalDays = Math.round((dec31 - jan1) / 86400000) + 1;

  // Compute adaptive intensity thresholds from user's practice
  const cells = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push('<span class="hm-cell empty"></span>');
  }

  for (let dayOffset = 0; dayOffset < totalDays; dayOffset++) {
    const d = new Date(year, 0, 1 + dayOffset);
    const dateStr = getLocalDateStr(d);
    const mins = dailyMap[dateStr] || 0;
    let level = 0;
    if (mins >= 60) level = 4;
    else if (mins >= 30) level = 3;
    else if (mins >= 15) level = 2;
    else if (mins > 0) level = 1;

    cells.push(
      `<span class="hm-cell lvl-${level}" title="${dateStr}: ${formatDuration(mins)}" data-date="${dateStr}" data-mins="${mins}"></span>`
    );
  }

  const monthHeaders = MONTH_LABELS.map((m) => `<span>${m}</span>`).join('');

  return `
    <div class="heatmap-wrap" style="--hm-color:${accentColor}">
      <div class="heatmap-scroll">
        <div class="heatmap-months">${monthHeaders}</div>
        <div class="heatmap-grid">${cells.join('')}</div>
      </div>
      <div class="heatmap-legend">
        <span>Less</span>
        <span class="hm-cell lvl-0"></span>
        <span class="hm-cell lvl-1"></span>
        <span class="hm-cell lvl-2"></span>
        <span class="hm-cell lvl-3"></span>
        <span class="hm-cell lvl-4"></span>
        <span>More</span>
      </div>
    </div>
  `;
}
