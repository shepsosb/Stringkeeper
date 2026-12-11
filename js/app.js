// StringKeeper — Main Application Controller

import { store, getLocalDateStr } from './store.js';
import {
  getGuitarStringHealth,
  getMinutesForGuitarOnDate,
  getYearlyStats,
  getAvailableYears,
  addDays,
  formatShortDate,
  formatMonthDay,
  formatDuration,
  formatHoursDecimal
} from './metrics.js';
import {
  downloadGuitarReminderIcs,
  downloadAllRemindersIcs,
  notificationsSupported,
  requestNotificationPermission,
  maybeNotifyDueGuitars
} from './ics.js';
import { guitarSvg, UI_ICONS, GUITAR_STYLES, FINISH_COLORS } from './icons.js';
import { renderHealthRing, renderMonthlyChart, renderYearHeatmap, statusColor } from './charts.js';

const TIME_PUSHBUTTONS = [5, 10, 15, 20, 30, 45, 60, 90];

const ui = {
  activeTab: 'play',
  logDate: getLocalDateStr(),
  selectedYear: new Date().getFullYear(),
  yearGuitarFilter: 'all',
  selectedMonthIdx: new Date().getMonth(),
  toastTimer: null,
  toastUndoFn: null
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isStandalonePWA() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

// ---------------------------------------------------------------------------
// Toast Notification with Undo
// ---------------------------------------------------------------------------
function showToast(message, undoLabel = null, undoFn = null) {
  const toastEl = document.getElementById('toast');
  const msgEl = document.getElementById('toast-msg');
  const actionEl = document.getElementById('toast-action');

  if (ui.toastTimer) clearTimeout(ui.toastTimer);
  ui.toastUndoFn = undoFn;

  msgEl.textContent = message;
  if (undoLabel && undoFn) {
    actionEl.textContent = undoLabel;
    actionEl.classList.remove('hidden');
  } else {
    actionEl.classList.add('hidden');
  }

  toastEl.classList.remove('hidden');
  ui.toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
    ui.toastUndoFn = null;
  }, 4200);
}

// ---------------------------------------------------------------------------
// Bottom Sheet Modal Helpers
// ---------------------------------------------------------------------------
function openSheet(title, bodyHtml, onBind = null) {
  const backdrop = document.getElementById('sheet-backdrop');
  const titleEl = document.getElementById('sheet-title');
  const bodyEl = document.getElementById('sheet-body');

  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHtml;
  backdrop.classList.remove('hidden');
  backdrop.setAttribute('aria-hidden', 'false');

  if (onBind) onBind(bodyEl);
}

function closeSheet() {
  const backdrop = document.getElementById('sheet-backdrop');
  backdrop.classList.add('hidden');
  backdrop.setAttribute('aria-hidden', 'true');
  document.getElementById('sheet-body').innerHTML = '';
}

// ---------------------------------------------------------------------------
// Sheet: Log String Change
// ---------------------------------------------------------------------------
function openStringChangeSheet(preselectedGuitarId = null) {
  const state = store.getState();
  const targetId = preselectedGuitarId || state.selectedGuitarId || state.guitars[0]?.id;
  const guitar = state.guitars.find((g) => g.id === targetId) || state.guitars[0];
  const today = getLocalDateStr();

  const guitarOptions = state.guitars
    .map((g) => `<option value="${esc(g.id)}" ${g.id === guitar.id ? 'selected' : ''}>${esc(g.name)}</option>`)
    .join('');

  const html = `
    <form id="string-change-form" class="form-stack">
      <div class="field">
        <label for="chg-guitar">Guitar</label>
        <select id="chg-guitar" name="guitarId">${guitarOptions}</select>
      </div>

      <div class="field">
        <label for="chg-date">Date Strings Changed</label>
        <input type="date" id="chg-date" name="date" value="${today}" max="${today}" required />
        <div class="quick-preset-row">
          <button type="button" class="preset-chip" data-date-offset="0">Today</button>
          <button type="button" class="preset-chip" data-date-offset="-1">Yesterday</button>
          <button type="button" class="preset-chip" data-date-offset="-7">1 Week Ago</button>
          <button type="button" class="preset-chip" data-date-offset="-30">30 Days Ago</button>
        </div>
      </div>

      <div class="field">
        <label for="chg-strings">String Brand &amp; Gauge</label>
        <input type="text" id="chg-strings" name="strings" value="${esc(guitar.stringSpec)}" placeholder="e.g. D'Addario NYXL 10–46" />
      </div>

      <div class="field">
        <label for="chg-notes">Maintenance Notes (Optional)</label>
        <textarea id="chg-notes" name="notes" rows="2" placeholder="Fretboard oiled, intonation checked..."></textarea>
      </div>

      <label class="checkbox-row">
        <input type="checkbox" id="chg-add-cal" />
        <span>Also download Apple Calendar reminder (.ics) for next due date</span>
      </label>

      <button type="submit" class="btn btn-primary">
        ${UI_ICONS.check}
        <span>Save String Change</span>
      </button>
    </form>
  `;

  openSheet('Log String Change', html, (root) => {
    const guitarSelect = root.querySelector('#chg-guitar');
    const stringsInput = root.querySelector('#chg-strings');
    const dateInput = root.querySelector('#chg-date');

    guitarSelect.addEventListener('change', () => {
      const g = store.getState().guitars.find((item) => item.id === guitarSelect.value);
      if (g) stringsInput.value = g.stringSpec || '';
    });

    root.querySelectorAll('[data-date-offset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const offset = Number(btn.dataset.dateOffset);
        dateInput.value = addDays(getLocalDateStr(), offset);
      });
    });

    root.querySelector('#string-change-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const gId = guitarSelect.value;
      const dateStr = dateInput.value || getLocalDateStr();
      const strings = stringsInput.value;
      const notes = root.querySelector('#chg-notes').value;
      const exportCal = root.querySelector('#chg-add-cal').checked;

      const created = store.addStringChange(gId, dateStr, strings, notes);
      const updatedState = store.getState();
      const g = updatedState.guitars.find((item) => item.id === gId);

      closeSheet();

      if (exportCal && g) {
        const health = getGuitarStringHealth(g, updatedState.stringChanges, updatedState.sessions);
        downloadGuitarReminderIcs(g, health);
      }

      showToast(
        `String change saved for ${g?.name || 'guitar'}`,
        'Undo',
        () => store.deleteStringChange(created.id)
      );
    });
  });
}

// ---------------------------------------------------------------------------
// Sheet: Edit or Add Guitar
// ---------------------------------------------------------------------------
function openGuitarSheet(guitarId = null) {
  const state = store.getState();
  const isNew = !guitarId;
  const guitar = isNew
    ? {
        name: `Guitar #${state.guitars.length + 1}`,
        subtitle: '6-String',
        style: 'strat',
        color: '#f59e0b',
        stringSpec: "D'Addario NYXL 10–46",
        intervalDays: 60,
        intervalHours: 30
      }
    : state.guitars.find((g) => g.id === guitarId);

  if (!guitar) return;

  const styleOptions = GUITAR_STYLES
    .map((s) => `<option value="${s.id}" ${s.id === guitar.style ? 'selected' : ''}>${esc(s.label)}</option>`)
    .join('');

  const colorButtons = FINISH_COLORS.map(
    (c) => `
      <button type="button" class="color-swatch-btn ${c.hex === guitar.color ? 'active' : ''}" data-color="${c.hex}" title="${c.name}" aria-label="${c.name}">
        <span class="color-swatch-dot" style="background:${c.hex}"></span>
      </button>
    `
  ).join('');

  const html = `
    <form id="guitar-form" class="form-stack">
      <div class="field">
        <label for="g-name">Guitar Name</label>
        <input type="text" id="g-name" value="${esc(guitar.name)}" placeholder="e.g. Fender Stratocaster" required />
      </div>

      <div class="two-col">
        <div class="field">
          <label for="g-style">Body Style</label>
          <select id="g-style">${styleOptions}</select>
        </div>
        <div class="field">
          <label for="g-subtitle">Short Label</label>
          <input type="text" id="g-subtitle" value="${esc(guitar.subtitle)}" placeholder="e.g. Maple · 6-String" />
        </div>
      </div>

      <div class="field">
        <label>Accent Finish Color</label>
        <div class="color-swatches" id="g-color-swatches">${colorButtons}</div>
        <input type="hidden" id="g-color" value="${esc(guitar.color)}" />
      </div>

      <div class="field">
        <label for="g-spec">Default Strings</label>
        <input type="text" id="g-spec" value="${esc(guitar.stringSpec)}" placeholder="e.g. Elixir Phosphor Bronze 12–53" />
      </div>

      <div class="two-col">
        <div class="field">
          <label for="g-days">Remind Every (Days)</label>
          <input type="number" id="g-days" min="7" max="365" value="${guitar.intervalDays}" required />
          <div class="quick-preset-row">
            ${[30, 45, 60, 90].map((d) => `<button type="button" class="preset-chip" data-days="${d}">${d}d</button>`).join('')}
          </div>
        </div>
        <div class="field">
          <label for="g-hours">Or After (Play Hours)</label>
          <input type="number" id="g-hours" min="1" max="500" value="${guitar.intervalHours}" required />
          <div class="quick-preset-row">
            ${[15, 25, 30, 40].map((h) => `<button type="button" class="preset-chip" data-hours="${h}">${h}h</button>`).join('')}
          </div>
        </div>
      </div>

      <button type="submit" class="btn btn-primary">
        ${UI_ICONS.check}
        <span>${isNew ? 'Add Guitar' : 'Save Changes'}</span>
      </button>

      ${!isNew && state.guitars.length > 1 ? `
        <button type="button" id="delete-guitar-btn" class="btn btn-danger">
          ${UI_ICONS.trash}
          <span>Remove Guitar</span>
        </button>
      ` : ''}
    </form>
  `;

  openSheet(isNew ? 'Add Guitar' : `Edit ${guitar.name}`, html, (root) => {
    const colorInput = root.querySelector('#g-color');
    root.querySelectorAll('.color-swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        root.querySelectorAll('.color-swatch-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        colorInput.value = btn.dataset.color;
      });
    });

    root.querySelectorAll('[data-days]').forEach((btn) => {
      btn.addEventListener('click', () => {
        root.querySelector('#g-days').value = btn.dataset.days;
      });
    });

    root.querySelectorAll('[data-hours]').forEach((btn) => {
      btn.addEventListener('click', () => {
        root.querySelector('#g-hours').value = btn.dataset.hours;
      });
    });

    root.querySelector('#guitar-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const payload = {
        name: root.querySelector('#g-name').value.trim() || 'Guitar',
        subtitle: root.querySelector('#g-subtitle').value.trim(),
        style: root.querySelector('#g-style').value,
        color: colorInput.value,
        stringSpec: root.querySelector('#g-spec').value.trim(),
        intervalDays: Number(root.querySelector('#g-days').value) || 60,
        intervalHours: Number(root.querySelector('#g-hours').value) || 30
      };

      if (isNew) {
        store.addGuitar(payload);
        showToast(`Added ${payload.name}`);
      } else {
        store.updateGuitar(guitarId, payload);
        showToast(`Updated ${payload.name}`);
      }
      closeSheet();
    });

    const delBtn = root.querySelector('#delete-guitar-btn');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        if (confirm(`Remove "${guitar.name}" and its practice/string logs?`)) {
          store.deleteGuitar(guitarId);
          closeSheet();
          showToast(`Removed ${guitar.name}`);
        }
      });
    }
  });
}

// ---------------------------------------------------------------------------
// View 1: PLAY (Daily Time Pushbuttons + Guitar Switcher + Quick String Status)
// ---------------------------------------------------------------------------
function renderPlayView(state, todayStr, healthById) {
  const selectedGuitar = state.guitars.find((g) => g.id === state.selectedGuitarId) || state.guitars[0];
  const health = healthById[selectedGuitar.id];
  const yesterdayStr = addDays(todayStr, -1);

  const selectedDayGuitarMins = getMinutesForGuitarOnDate(selectedGuitar.id, ui.logDate, state.sessions);
  const selectedDayAllSessions = state.sessions
    .filter((s) => s.date === ui.logDate)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  const showInstallBanner = !isStandalonePWA() && !state.dismissedInstallTip;

  const guitarTilesHtml = state.guitars.map((g) => {
    const gHealth = healthById[g.id];
    const todayMins = getMinutesForGuitarOnDate(g.id, ui.logDate, state.sessions);
    const active = g.id === selectedGuitar.id;
    return `
      <button type="button" class="guitar-tile ${active ? 'active' : ''}" data-select-guitar="${esc(g.id)}" style="--g-color:${esc(g.color)}">
        <span class="guitar-tile-icon">${guitarSvg(g.style, g.color, 30)}</span>
        <span class="guitar-tile-info">
          <span class="guitar-tile-name">${esc(g.name)}</span>
          <span class="guitar-tile-sub">
            <span class="status-dot ${gHealth.status}"></span>
            <span>${todayMins > 0 ? formatDuration(todayMins, true) : gHealth.statusLabel}</span>
          </span>
        </span>
      </button>
    `;
  }).join('');

  // Status summary text inside focus card
  let statusMetaHtml = '';
  if (!health.hasChange) {
    statusMetaHtml = `
      <span class="meta-chip">Tap <strong>Set Change Date</strong> to start reminders</span>
    `;
  } else {
    const daysText = health.daysRemaining > 0
      ? `<strong>${health.daysRemaining}d</strong> left`
      : `<strong>${Math.abs(health.daysRemaining)}d</strong> overdue`;
    const hoursText = health.hoursRemaining > 0
      ? `<strong>${health.hoursRemaining.toFixed(1)}h</strong> left`
      : `<strong>${Math.abs(health.hoursRemaining).toFixed(1)}h</strong> over`;
    statusMetaHtml = `
      <span class="meta-chip">Calendar: ${daysText}</span>
      <span class="meta-chip">Playtime: ${hoursText}</span>
    `;
  }

  const pushbuttonsHtml = TIME_PUSHBUTTONS.map(
    (mins) => `
      <button type="button" class="time-pushbtn" data-log-mins="${mins}" style="--g-color:${esc(selectedGuitar.color)}">
        <span class="pb-val">+${mins}</span>
        <span class="pb-unit">min</span>
      </button>
    `
  ).join('');

  const dateLabel = ui.logDate === todayStr
    ? 'Today'
    : ui.logDate === yesterdayStr
      ? 'Yesterday'
      : formatMonthDay(ui.logDate);

  const sessionsHtml = selectedDayAllSessions.length === 0
    ? `<div class="empty-state">No playing time logged for ${dateLabel.toLowerCase()} yet.<br/>Tap a pushbutton above to record a session on <strong>${esc(selectedGuitar.name)}</strong>.</div>`
    : `<div class="session-list">
        ${selectedDayAllSessions.map((s) => {
          const g = state.guitars.find((item) => item.id === s.guitarId);
          return `
            <div class="session-item">
              <div class="session-left">
                <span class="session-swatch" style="background:${esc(g?.color || '#f59e0b')}"></span>
                <div style="min-width:0">
                  <div class="session-title">${esc(g?.name || 'Guitar')}</div>
                  <div class="session-sub">${formatShortDate(s.date)}</div>
                </div>
              </div>
              <div class="session-right">
                <span class="session-dur">${formatDuration(s.minutes, true)}</span>
                <button type="button" class="icon-btn" data-delete-session="${esc(s.id)}" aria-label="Delete session">
                  ${UI_ICONS.trash}
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>`;

  return `
    ${showInstallBanner ? `
      <div class="install-banner">
        <p><strong>Add to iPhone Home Screen:</strong> In Safari, tap <strong>Share</strong> → <strong>Add to Home Screen</strong> for the full-screen app experience.</p>
        <button type="button" class="install-dismiss" id="dismiss-install-btn" aria-label="Dismiss tip">${UI_ICONS.close}</button>
      </div>
    ` : ''}

    <section>
      <div class="section-header">
        <h2 class="section-title">Select Guitar</h2>
        <span class="section-meta">${state.guitars.length} in rack</span>
      </div>
      <div class="guitar-grid">${guitarTilesHtml}</div>
    </section>

    <section class="card focus-card" style="--g-color:${esc(selectedGuitar.color)}">
      <div class="focus-top">
        <div class="focus-details">
          <div class="focus-name-row">
            <h2 class="focus-name">${esc(selectedGuitar.name)}</h2>
            <span class="status-badge ${health.status}">${esc(health.statusLabel)}</span>
          </div>
          <p class="focus-spec">${esc(selectedGuitar.stringSpec || selectedGuitar.subtitle)}</p>
          <div class="focus-meta-pills">${statusMetaHtml}</div>
        </div>
        <div class="ring-wrap">
          ${renderHealthRing(health, selectedGuitar.color, 84)}
        </div>
      </div>

      <div class="focus-actions">
        <button type="button" class="btn btn-primary btn-sm" id="quick-change-strings-btn">
          ${UI_ICONS.calendar}
          <span>${health.hasChange ? 'Log String Change' : 'Set Change Date'}</span>
        </button>
        <button type="button" class="btn btn-sm" id="quick-edit-guitar-btn">
          ${UI_ICONS.edit}
          <span>Edit Guitar</span>
        </button>
      </div>
    </section>

    <section class="card" style="--g-color:${esc(selectedGuitar.color)}">
      <div class="section-header">
        <h2 class="section-title">Log Daily Playing Time</h2>
        <span class="today-total-pill">${dateLabel}: ${formatDuration(selectedDayGuitarMins, true)}</span>
      </div>

      <div class="log-date-row">
        <div class="date-chips">
          <button type="button" class="date-chip ${ui.logDate === todayStr ? 'active' : ''}" data-set-logdate="${todayStr}">Today</button>
          <button type="button" class="date-chip ${ui.logDate === yesterdayStr ? 'active' : ''}" data-set-logdate="${yesterdayStr}">Yesterday</button>
          <label class="date-picker-pill ${ui.logDate !== todayStr && ui.logDate !== yesterdayStr ? 'active' : ''}">
            <span>${ui.logDate !== todayStr && ui.logDate !== yesterdayStr ? formatMonthDay(ui.logDate) : 'Pick Day'}</span>
            <input type="date" id="log-date-input" value="${ui.logDate}" max="${todayStr}" aria-label="Choose practice date" />
          </label>
        </div>
      </div>

      <div class="pushbutton-grid">
        ${pushbuttonsHtml}
      </div>

      <form id="custom-time-form" class="custom-time-row">
        <input type="number" id="custom-mins-input" class="custom-time-input" min="1" max="600" placeholder="Custom minutes (e.g. 25)" inputmode="numeric" />
        <button type="submit" class="btn btn-sm">Add</button>
      </form>
    </section>

    <section class="card">
      <div class="section-header">
        <h2 class="section-title">${dateLabel}'s Sessions</h2>
        <span class="section-meta">${formatDuration(selectedDayAllSessions.reduce((a, b) => a + b.minutes, 0), true)} total</span>
      </div>
      ${sessionsHtml}
    </section>
  `;
}

// ---------------------------------------------------------------------------
// View 2: STRINGS (Maintenance Dashboard, Dual Meters, Calendar Reminders & History)
// ---------------------------------------------------------------------------
function renderStringsView(state, healthById) {
  const sorted = [...state.guitars]
    .map((g) => ({ guitar: g, health: healthById[g.id] }))
    .sort((a, b) => b.health.urgencyScore - a.health.urgencyScore);

  const overdueCount = sorted.filter((x) => x.health.status === 'overdue').length;
  const soonCount = sorted.filter((x) => x.health.status === 'due-soon').length;
  const anySet = sorted.some((x) => x.health.hasChange);

  let summaryText = 'All guitars looking fresh';
  if (overdueCount > 0) summaryText = `${overdueCount} overdue for fresh strings`;
  else if (soonCount > 0) summaryText = `${soonCount} coming due soon`;
  else if (!anySet) summaryText = 'Set last change dates to start reminders';

  const cardsHtml = sorted.map(({ guitar, health }) => {
    const calColor = health.daysPct >= 100 ? '#ef4444' : health.daysPct >= 80 ? '#f59e0b' : guitar.color;
    const hrsColor = health.hoursPct >= 100 ? '#ef4444' : health.hoursPct >= 80 ? '#f59e0b' : '#38bdf8';

    const nextDueStr = health.hasChange
      ? (health.projectedDueDate === health.calendarDueDate
          ? formatShortDate(health.calendarDueDate)
          : `${formatShortDate(health.projectedDueDate)} (play pace)`)
      : 'Not scheduled';

    return `
      <article class="card maint-card" style="--g-color:${esc(guitar.color)}">
        <div class="maint-head">
          <div class="maint-guitar-id">
            <span class="guitar-tile-icon">${guitarSvg(guitar.style, guitar.color, 30)}</span>
            <div>
              <h3 class="maint-name">${esc(guitar.name)}</h3>
              <p class="maint-spec">${esc(health.lastChange?.strings || guitar.stringSpec)}</p>
            </div>
          </div>
          <span class="status-badge ${health.status}">${esc(health.statusLabel)}</span>
        </div>

        <div class="dual-bars">
          <div class="meter-row">
            <div class="meter-labels">
              <span class="meter-title">
                Calendar Time
                ${health.hasChange && health.drivingFactor === 'calendar' && health.wearPct >= 50 ? '<span class="driver-tag">PRIMARY</span>' : ''}
              </span>
              <span class="meter-val">${health.hasChange ? `${health.daysElapsed} / ${guitar.intervalDays} days` : `Target: ${guitar.intervalDays} days`}</span>
            </div>
            <div class="meter-track">
              <div class="meter-fill" style="width:${health.daysPct}%; background:${calColor}"></div>
            </div>
          </div>

          <div class="meter-row">
            <div class="meter-labels">
              <span class="meter-title">
                Playing Time Since Change
                ${health.hasChange && health.drivingFactor === 'playtime' && health.wearPct >= 50 ? '<span class="driver-tag">PRIMARY</span>' : ''}
              </span>
              <span class="meter-val">${health.hasChange ? `${health.hoursSinceChange.toFixed(1)} / ${guitar.intervalHours} hrs` : `Target: ${guitar.intervalHours} hrs`}</span>
            </div>
            <div class="meter-track">
              <div class="meter-fill" style="width:${health.hoursPct}%; background:${hrsColor}"></div>
            </div>
          </div>
        </div>

        <div class="maint-dates">
          <span>Last changed: <strong>${health.hasChange ? formatShortDate(health.lastChange.date) : 'Never'}</strong></span>
          <span>Next due: <strong>${nextDueStr}</strong></span>
        </div>

        <div class="maint-actions">
          <button type="button" class="btn btn-primary btn-sm" data-open-change="${esc(guitar.id)}">
            ${UI_ICONS.calendar}
            <span>${health.hasChange ? 'Change Strings' : 'Set Change Date'}</span>
          </button>
          <button type="button" class="btn btn-sm" data-export-ics="${esc(guitar.id)}" ${!health.hasChange ? 'disabled style="opacity:0.45"' : ''}>
            ${UI_ICONS.bell}
            <span>iOS Reminder</span>
          </button>
        </div>
      </article>
    `;
  }).join('');

  const historySorted = [...state.stringChanges].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  const historyHtml = historySorted.length === 0
    ? `<div class="empty-state">No string changes logged yet.<br/>Tap <strong>Set Change Date</strong> on any guitar above to begin tracking.</div>`
    : `<div class="session-list">
        ${historySorted.slice(0, 20).map((c) => {
          const g = state.guitars.find((item) => item.id === c.guitarId);
          return `
            <div class="history-item">
              <div class="session-left">
                <span class="session-swatch" style="background:${esc(g?.color || '#f59e0b')}; margin-top:5px;"></span>
                <div>
                  <div class="session-title">${esc(g?.name || 'Guitar')} · ${formatShortDate(c.date)}</div>
                  <div class="history-meta">${esc(c.strings || 'Standard set')}</div>
                  ${c.notes ? `<div class="history-notes">${esc(c.notes)}</div>` : ''}
                </div>
              </div>
              <button type="button" class="icon-btn" data-delete-change="${esc(c.id)}" aria-label="Delete string change">
                ${UI_ICONS.trash}
              </button>
            </div>
          `;
        }).join('')}
      </div>`;

  return `
    <div class="strings-summary-bar">
      <div>
        <div class="settings-label">String Maintenance</div>
        <div class="settings-desc">${summaryText}</div>
      </div>
      <button type="button" class="btn btn-sm" id="export-all-ics-btn" ${!anySet ? 'disabled style="opacity:0.45"' : ''}>
        ${UI_ICONS.bell}
        <span>Sync All</span>
      </button>
    </div>

    ${cardsHtml}

    <section class="card">
      <div class="section-header">
        <h2 class="section-title">String Change History</h2>
        <span class="section-meta">${historySorted.length} logged</span>
      </div>
      ${historyHtml}
    </section>
  `;
}

// ---------------------------------------------------------------------------
// View 3: YEAR (Annual Practice Analytics, Per-Guitar Breakdown, Bar Chart, Heatmap)
// ---------------------------------------------------------------------------
function renderYearView(state, todayStr) {
  const currentYear = new Date().getFullYear();
  const stats = getYearlyStats(ui.selectedYear, ui.yearGuitarFilter, state.guitars, state.sessions, todayStr);
  const activeGuitar = state.guitars.find((g) => g.id === ui.yearGuitarFilter);
  const chartColor = activeGuitar ? activeGuitar.color : '#f59e0b';

  const filterPills = [
    `<button type="button" class="filter-pill ${ui.yearGuitarFilter === 'all' ? 'active' : ''}" data-year-filter="all">All Guitars</button>`,
    ...state.guitars.map(
      (g) => `
        <button type="button" class="filter-pill ${ui.yearGuitarFilter === g.id ? 'active' : ''}" data-year-filter="${esc(g.id)}">
          <span class="session-swatch" style="background:${esc(g.color)}"></span>
          <span>${esc(g.name)}</span>
        </button>
      `
    )
  ].join('');

  const breakdownHtml = stats.byGuitar.map((row) => `
    <div class="breakdown-row">
      <div class="breakdown-top">
        <span class="breakdown-name">
          <span class="session-swatch" style="background:${esc(row.guitar.color)}"></span>
          <span>${esc(row.guitar.name)}</span>
        </span>
        <span class="breakdown-stats"><strong>${formatDuration(row.minutes, true)}</strong> · ${row.pct}%</span>
      </div>
      <div class="meter-track">
        <div class="meter-fill" style="width:${row.pct}%; background:${esc(row.guitar.color)}"></div>
      </div>
    </div>
  `).join('');

  const recentYearSessions = state.sessions
    .filter((s) => s.date.startsWith(`${ui.selectedYear}-`) && (ui.yearGuitarFilter === 'all' || s.guitarId === ui.yearGuitarFilter))
    .sort((a, b) => (a.date !== b.date ? b.date.localeCompare(a.date) : (b.createdAt || 0) - (a.createdAt || 0)))
    .slice(0, 15);

  const recentHtml = recentYearSessions.length === 0
    ? `<div class="empty-state">No sessions recorded in ${ui.selectedYear}${activeGuitar ? ` on ${esc(activeGuitar.name)}` : ''}.</div>`
    : `<div class="session-list">
        ${recentYearSessions.map((s) => {
          const g = state.guitars.find((item) => item.id === s.guitarId);
          return `
            <div class="session-item">
              <div class="session-left">
                <span class="session-swatch" style="background:${esc(g?.color || '#f59e0b')}"></span>
                <div>
                  <div class="session-title">${esc(g?.name || 'Guitar')}</div>
                  <div class="session-sub">${formatShortDate(s.date)}</div>
                </div>
              </div>
              <div class="session-right">
                <span class="session-dur">${formatDuration(s.minutes, true)}</span>
                <button type="button" class="icon-btn" data-delete-session="${esc(s.id)}" aria-label="Delete session">
                  ${UI_ICONS.trash}
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>`;

  return `
    <div class="year-bar">
      <div class="year-switcher">
        <button type="button" class="year-nav-btn" id="year-prev-btn" aria-label="Previous year">${UI_ICONS.chevronLeft}</button>
        <span class="year-label">${ui.selectedYear}</span>
        <button type="button" class="year-nav-btn" id="year-next-btn" aria-label="Next year" ${ui.selectedYear >= currentYear + 1 ? 'disabled style="opacity:0.4"' : ''}>${UI_ICONS.chevronRight}</button>
      </div>
      <span class="section-meta">${activeGuitar ? esc(activeGuitar.name) : 'All 4 Guitars'}</span>
    </div>

    <div class="filter-scroll">${filterPills}</div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Total Played</div>
        <div class="kpi-value">${formatHoursDecimal(stats.totalMinutes)} <span style="font-size:14px; font-weight:600; color:var(--text-muted)">hrs</span></div>
        <div class="kpi-sub">${formatDuration(stats.totalMinutes)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Active Days</div>
        <div class="kpi-value">${stats.activeDays}</div>
        <div class="kpi-sub">${stats.totalSessions} session${stats.totalSessions === 1 ? '' : 's'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Current Streak</div>
        <div class="kpi-value">${stats.currentStreak} <span style="font-size:14px; font-weight:600; color:var(--text-muted)">d</span></div>
        <div class="kpi-sub">Best: ${stats.longestStreak} days</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Avg / Active Day</div>
        <div class="kpi-value">${stats.activeDays > 0 ? formatDuration(Math.round(stats.totalMinutes / stats.activeDays), true) : '0m'}</div>
        <div class="kpi-sub">${ui.selectedYear} pace</div>
      </div>
    </div>

    <section class="card">
      <div class="section-header">
        <h2 class="section-title">Monthly Playing Time</h2>
        <span class="section-meta">Tap any month</span>
      </div>
      ${renderMonthlyChart(stats.monthlyMinutes, chartColor, ui.selectedMonthIdx)}
    </section>

    <section class="card">
      <div class="section-header">
        <h2 class="section-title">${ui.selectedYear} By Guitar</h2>
        <span class="section-meta">Share of year</span>
      </div>
      <div class="breakdown-list">${breakdownHtml}</div>
    </section>

    <section class="card">
      <div class="section-header">
        <h2 class="section-title">${ui.selectedYear} Practice Calendar</h2>
        <span class="section-meta">365-day view</span>
      </div>
      ${renderYearHeatmap(ui.selectedYear, stats.dailyMap, chartColor)}
    </section>

    <section class="card">
      <div class="section-header">
        <h2 class="section-title">Recent ${ui.selectedYear} Sessions</h2>
        <span class="section-meta">Latest ${recentYearSessions.length}</span>
      </div>
      ${recentHtml}
    </section>
  `;
}

// ---------------------------------------------------------------------------
// View 4: GUITARS & SETTINGS
// ---------------------------------------------------------------------------
function renderGuitarsView(state) {
  const notifState = notificationsSupported() ? Notification.permission : 'unsupported';

  const rackHtml = state.guitars.map((g) => `
    <button type="button" class="rack-item" data-edit-guitar="${esc(g.id)}">
      <div class="rack-left">
        <span class="guitar-tile-icon" style="--g-color:${esc(g.color)}">${guitarSvg(g.style, g.color, 32)}</span>
        <div style="min-width:0">
          <div class="rack-name">${esc(g.name)}</div>
          <div class="rack-sub">${esc(g.stringSpec || g.subtitle)}</div>
          <div class="rack-sub">Remind: every ${g.intervalDays}d or ${g.intervalHours}h played</div>
        </div>
      </div>
      <span style="color:var(--text-muted); width:18px; height:18px; display:grid; place-items:center;">${UI_ICONS.chevronRight}</span>
    </button>
  `).join('');

  return `
    <section>
      <div class="section-header">
        <h2 class="section-title">My Guitar Rack</h2>
        <button type="button" class="btn btn-sm" id="add-guitar-btn">
          ${UI_ICONS.plus}
          <span>Add Guitar</span>
        </button>
      </div>
      <div class="session-list">${rackHtml}</div>
    </section>

    <section class="card">
      <div class="section-header">
        <h2 class="section-title">Preferences &amp; Alerts</h2>
      </div>

      <div class="settings-row">
        <div>
          <div class="settings-label">Appearance</div>
          <div class="settings-desc">${state.theme === 'dark' ? 'Dark Studio (OLED friendly)' : 'Light Daylight'}</div>
        </div>
        <button type="button" class="btn btn-sm" id="toggle-theme-btn">
          ${state.theme === 'dark' ? UI_ICONS.sun : UI_ICONS.moon}
          <span>${state.theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>

      <div class="settings-row">
        <div>
          <div class="settings-label">iPhone Notifications</div>
          <div class="settings-desc">
            ${notifState === 'granted'
              ? 'Enabled for installed Home Screen app'
              : notifState === 'denied'
                ? 'Blocked in iOS Settings → Notifications'
                : notifState === 'unsupported'
                  ? 'Add to Home Screen in Safari to enable'
                  : 'Alert when strings reach due date'}
          </div>
        </div>
        <button type="button" class="btn btn-sm" id="enable-notif-btn" ${notifState === 'granted' || notifState === 'unsupported' ? 'disabled style="opacity:0.5"' : ''}>
          ${UI_ICONS.bell}
          <span>${notifState === 'granted' ? 'Active' : 'Enable'}</span>
        </button>
      </div>
    </section>

    <section class="card">
      <div class="section-header">
        <h2 class="section-title">Backup &amp; Demo Data</h2>
      </div>

      <div class="settings-row">
        <div>
          <div class="settings-label">Export Backup (JSON)</div>
          <div class="settings-desc">Save all guitars, string history &amp; practice logs</div>
        </div>
        <button type="button" class="btn btn-sm" id="export-json-btn">
          ${UI_ICONS.download}
          <span>Export</span>
        </button>
      </div>

      <div class="settings-row">
        <div>
          <div class="settings-label">Restore Backup</div>
          <div class="settings-desc">Import a previously saved StringKeeper JSON file</div>
        </div>
        <button type="button" class="btn btn-sm" id="import-json-btn">
          ${UI_ICONS.upload}
          <span>Import</span>
        </button>
      </div>

      <div class="settings-row">
        <div>
          <div class="settings-label">Preview Sample Year</div>
          <div class="settings-desc">Load sample practice &amp; string history to try charts</div>
        </div>
        <button type="button" class="btn btn-sm" id="load-sample-btn">Load Demo</button>
      </div>

      <div class="settings-row">
        <div>
          <div class="settings-label">Clear Practice &amp; String Logs</div>
          <div class="settings-desc">Keep your guitars, wipe logged sessions &amp; changes</div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" id="clear-logs-btn">Clear</button>
      </div>
    </section>
  `;
}

// ---------------------------------------------------------------------------
// Main Render & Event Wiring
// ---------------------------------------------------------------------------
function render() {
  const state = store.getState();
  const todayStr = getLocalDateStr();

  // Sync theme
  document.documentElement.setAttribute('data-theme', state.theme);
  const metaTheme = document.getElementById('meta-theme-color');
  if (metaTheme) metaTheme.setAttribute('content', state.theme === 'dark' ? '#0d0c0b' : '#f4f1ec');

  // Compute health for all guitars
  const healthById = {};
  const healthList = [];
  for (const g of state.guitars) {
    const h = getGuitarStringHealth(g, state.stringChanges, state.sessions, todayStr);
    healthById[g.id] = h;
    healthList.push({ guitar: g, health: h });
  }

  // Trigger optional Web Notification once per day if due
  maybeNotifyDueGuitars(healthList);

  // Header subtitle & alert badge
  const todayTotalAll = state.sessions
    .filter((s) => s.date === todayStr)
    .reduce((sum, s) => sum + s.minutes, 0);
  document.getElementById('header-subtitle').textContent =
    `${state.guitars.length} Guitars · ${todayTotalAll > 0 ? `${formatDuration(todayTotalAll, true)} played today` : 'Ready to play'}`;

  const overdueCount = healthList.filter((x) => x.health.status === 'overdue').length;
  const dueSoonCount = healthList.filter((x) => x.health.status === 'due-soon').length;
  const alertCount = overdueCount + dueSoonCount;

  const alertBtn = document.getElementById('header-alert-btn');
  const badgeEl = document.getElementById('strings-badge');
  if (alertCount > 0) {
    alertBtn.classList.remove('hidden', 'warn');
    if (overdueCount === 0) alertBtn.classList.add('warn');
    alertBtn.innerHTML = `<span class="alert-dot"></span><span>${overdueCount > 0 ? `${overdueCount} Due` : `${dueSoonCount} Soon`}</span>`;
    badgeEl.textContent = String(alertCount);
    badgeEl.classList.remove('hidden');
  } else {
    alertBtn.classList.add('hidden');
    badgeEl.classList.add('hidden');
  }

  // Tab highlight
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === ui.activeTab);
  });

  // Render active view
  const main = document.getElementById('main-content');
  if (ui.activeTab === 'play') {
    main.innerHTML = renderPlayView(state, todayStr, healthById);
  } else if (ui.activeTab === 'strings') {
    main.innerHTML = renderStringsView(state, healthById);
  } else if (ui.activeTab === 'year') {
    main.innerHTML = renderYearView(state, todayStr);
  } else {
    main.innerHTML = renderGuitarsView(state);
  }

  bindViewEvents(state, healthById);
}

function bindViewEvents(state, healthById) {
  const main = document.getElementById('main-content');

  // Dismiss iPhone install tip
  main.querySelector('#dismiss-install-btn')?.addEventListener('click', () => {
    store.dismissInstallTip();
  });

  // Select guitar tile
  main.querySelectorAll('[data-select-guitar]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.selectGuitar(btn.dataset.selectGuitar);
    });
  });

  // Quick focus card buttons
  main.querySelector('#quick-change-strings-btn')?.addEventListener('click', () => {
    openStringChangeSheet(state.selectedGuitarId);
  });
  main.querySelector('#quick-edit-guitar-btn')?.addEventListener('click', () => {
    openGuitarSheet(state.selectedGuitarId);
  });

  // Log date quick chips & native picker
  main.querySelectorAll('[data-set-logdate]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.logDate = btn.dataset.setLogdate;
      render();
    });
  });
  main.querySelector('#log-date-input')?.addEventListener('change', (e) => {
    if (e.target.value) {
      ui.logDate = e.target.value;
      render();
    }
  });

  // Daily Time Pushbuttons (+5m, +10m, +15m, +20m, +30m, +45m, +60m, +90m)
  main.querySelectorAll('[data-log-mins]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mins = Number(btn.dataset.logMins);
      const guitar = state.guitars.find((g) => g.id === state.selectedGuitarId) || state.guitars[0];
      btn.classList.add('popped');
      setTimeout(() => btn.classList.remove('popped'), 150);

      const created = store.addSession(guitar.id, mins, ui.logDate);
      showToast(
        `+${mins} min logged on ${guitar.name}`,
        'Undo',
        () => store.deleteSession(created.id)
      );
    });
  });

  // Custom minutes form
  main.querySelector('#custom-time-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = main.querySelector('#custom-mins-input');
    const mins = Number(input.value);
    if (!mins || mins < 1) return;
    const guitar = state.guitars.find((g) => g.id === state.selectedGuitarId) || state.guitars[0];
    const created = store.addSession(guitar.id, mins, ui.logDate);
    input.value = '';
    showToast(
      `+${created.minutes} min logged on ${guitar.name}`,
      'Undo',
      () => store.deleteSession(created.id)
    );
  });

  // Delete session
  main.querySelectorAll('[data-delete-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.deleteSession;
      store.deleteSession(id);
      showToast('Session removed');
    });
  });

  // Strings tab actions
  main.querySelectorAll('[data-open-change]').forEach((btn) => {
    btn.addEventListener('click', () => openStringChangeSheet(btn.dataset.openChange));
  });

  main.querySelectorAll('[data-export-ics]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = state.guitars.find((item) => item.id === btn.dataset.exportIcs);
      const h = g ? healthById[g.id] : null;
      if (g && h && h.hasChange) {
        downloadGuitarReminderIcs(g, h);
        showToast(`Calendar reminder downloaded for ${g.name}`);
      }
    });
  });

  main.querySelector('#export-all-ics-btn')?.addEventListener('click', () => {
    const items = state.guitars.map((g) => ({ guitar: g, health: healthById[g.id] }));
    if (downloadAllRemindersIcs(items)) {
      showToast('All guitar reminders exported (.ics)');
    }
  });

  main.querySelectorAll('[data-delete-change]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.deleteStringChange(btn.dataset.deleteChange);
      showToast('String change entry deleted');
    });
  });

  // Year tab controls
  main.querySelector('#year-prev-btn')?.addEventListener('click', () => {
    ui.selectedYear -= 1;
    render();
  });
  main.querySelector('#year-next-btn')?.addEventListener('click', () => {
    ui.selectedYear += 1;
    render();
  });
  main.querySelectorAll('[data-year-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.yearGuitarFilter = btn.dataset.yearFilter;
      render();
    });
  });
  main.querySelectorAll('[data-month-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.selectedMonthIdx = Number(btn.dataset.monthIdx);
      render();
    });
  });

  // Guitars & Settings tab controls
  main.querySelectorAll('[data-edit-guitar]').forEach((btn) => {
    btn.addEventListener('click', () => openGuitarSheet(btn.dataset.editGuitar));
  });
  main.querySelector('#add-guitar-btn')?.addEventListener('click', () => openGuitarSheet(null));

  main.querySelector('#toggle-theme-btn')?.addEventListener('click', () => {
    store.setTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  main.querySelector('#enable-notif-btn')?.addEventListener('click', async () => {
    const perm = await requestNotificationPermission();
    if (perm === 'granted') {
      showToast('Notifications enabled!');
    } else {
      showToast('Notifications not enabled — use iOS Calendar reminders instead');
    }
    render();
  });

  main.querySelector('#export-json-btn')?.addEventListener('click', () => {
    const blob = new Blob([store.exportJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stringkeeper-backup-${getLocalDateStr()}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1000);
    showToast('Backup exported');
  });

  main.querySelector('#import-json-btn')?.addEventListener('click', () => {
    document.getElementById('import-file-input').click();
  });

  main.querySelector('#load-sample-btn')?.addEventListener('click', () => {
    if (state.sessions.length > 0 || state.stringChanges.length > 0) {
      if (!confirm('Replace current logs with sample demo data for this year?')) return;
    }
    store.loadSampleData();
    showToast('Loaded sample year data');
  });

  main.querySelector('#clear-logs-btn')?.addEventListener('click', () => {
    if (confirm('Clear all logged playing sessions and string changes? Your 4 guitars will stay.')) {
      store.clearLogs();
      showToast('All logs cleared');
    }
  });
}

// ---------------------------------------------------------------------------
// App Initialization
// ---------------------------------------------------------------------------
function init() {
  // Inject static icons
  document.getElementById('tab-icon-play').innerHTML = UI_ICONS.play;
  document.getElementById('tab-icon-strings').innerHTML = UI_ICONS.strings;
  document.getElementById('tab-icon-year').innerHTML = UI_ICONS.chart;
  document.getElementById('tab-icon-guitars').innerHTML = UI_ICONS.rack;
  document.getElementById('sheet-close').innerHTML = UI_ICONS.close;

  // Tab switching
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.activeTab = btn.dataset.tab;
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  });

  // Header alert jumps to Strings tab
  document.getElementById('header-alert-btn').addEventListener('click', () => {
    ui.activeTab = 'strings';
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  // Sheet dismiss
  document.getElementById('sheet-close').addEventListener('click', closeSheet);
  document.getElementById('sheet-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'sheet-backdrop') closeSheet();
  });

  // Toast Undo action
  document.getElementById('toast-action').addEventListener('click', () => {
    if (ui.toastUndoFn) {
      ui.toastUndoFn();
      ui.toastUndoFn = null;
      document.getElementById('toast').classList.add('hidden');
    }
  });

  // JSON Import handler
  document.getElementById('import-file-input').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        store.importJSON(String(reader.result || ''));
        showToast('Backup restored successfully');
      } catch (err) {
        showToast(err.message || 'Could not import file');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  // Re-render on store mutations
  store.subscribe(() => render());

  // Register offline Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  render();
}

init();
