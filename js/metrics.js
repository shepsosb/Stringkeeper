// Pure calculation engine for string health, reminders, and yearly practice analytics

import { getLocalDateStr } from './store.js';

export function parseLocalDate(dateStr) {
  if (!dateStr) return new Date();
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function diffDays(fromStr, toStr) {
  const a = parseLocalDate(fromStr);
  const b = parseLocalDate(toStr);
  const msPerDay = 86400000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function addDays(dateStr, days) {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return getLocalDateStr(d);
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatMonthDay(dateStr) {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatDuration(totalMinutes, compact = false) {
  const mins = Math.max(0, Math.round(totalMinutes || 0));
  if (mins === 0) return compact ? '0m' : '0 min';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return compact ? `${m}m` : `${m} min`;
  if (m === 0) return compact ? `${h}h` : `${h} hr${h === 1 ? '' : 's'}`;
  return compact ? `${h}h ${m}m` : `${h}h ${m}m`;
}

export function formatHoursDecimal(totalMinutes) {
  const hours = (totalMinutes || 0) / 60;
  if (hours === 0) return '0.0';
  if (hours >= 100) return Math.round(hours).toString();
  return hours.toFixed(1);
}

export function getLatestStringChange(guitarId, stringChanges) {
  const list = stringChanges
    .filter((c) => c.guitarId === guitarId)
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  return list[0] || null;
}

/**
 * Dual-trigger string health: tracks BOTH calendar days elapsed AND playing hours logged
 * since the last string change date. Whichever reaches 100% first triggers the reminder.
 */
export function getGuitarStringHealth(guitar, stringChanges, sessions, todayStr = getLocalDateStr()) {
  const lastChange = getLatestStringChange(guitar.id, stringChanges);
  const intervalDays = Math.max(1, Number(guitar.intervalDays) || 60);
  const intervalHours = Math.max(0.5, Number(guitar.intervalHours) || 30);

  if (!lastChange) {
    return {
      hasChange: false,
      lastChange: null,
      status: 'unset',
      statusLabel: 'Not Set',
      daysElapsed: 0,
      daysRemaining: intervalDays,
      daysPct: 0,
      minutesSinceChange: 0,
      hoursSinceChange: 0,
      hoursRemaining: intervalHours,
      hoursPct: 0,
      wearPct: 0,
      lifeLeftPct: 100,
      drivingFactor: 'calendar',
      calendarDueDate: null,
      projectedDueDate: null,
      urgencyScore: 10 // mild prompt to set initial date
    };
  }

  const daysElapsed = Math.max(0, diffDays(lastChange.date, todayStr));
  const daysRemaining = intervalDays - daysElapsed;
  const daysPct = Math.min(100, Math.round((daysElapsed / intervalDays) * 100));

  const changeLoggedSameDay = lastChange.createdAt &&
    getLocalDateStr(new Date(lastChange.createdAt)) === lastChange.date;

  const minutesSinceChange = sessions
    .filter((s) => {
      if (s.guitarId !== guitar.id) return false;
      if (s.date > lastChange.date) return true;
      if (s.date < lastChange.date) return false;
      // On the exact day of a live string change, only count sessions logged after the change
      if (changeLoggedSameDay && s.createdAt) {
        return s.createdAt >= lastChange.createdAt;
      }
      return true;
    })
    .reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);

  const hoursSinceChange = minutesSinceChange / 60;
  const hoursRemaining = intervalHours - hoursSinceChange;
  const hoursPct = Math.min(100, Math.round((hoursSinceChange / intervalHours) * 100));

  const wearPct = Math.max(daysPct, hoursPct);
  const lifeLeftPct = Math.max(0, 100 - wearPct);
  const drivingFactor = hoursPct > daysPct ? 'playtime' : 'calendar';

  const calendarDueDate = addDays(lastChange.date, intervalDays);

  // Estimate play-pace due date from recent 30-day average on this guitar
  const thirtyDaysAgo = addDays(todayStr, -29);
  const recentMins = sessions
    .filter((s) => s.guitarId === guitar.id && s.date >= thirtyDaysAgo && s.date <= todayStr)
    .reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
  const avgDailyMins = recentMins / 30;

  let projectedDueDate = calendarDueDate;
  let projectedBy = 'calendar';

  if (hoursRemaining <= 0) {
    projectedDueDate = todayStr;
    projectedBy = 'playtime';
  } else if (daysRemaining <= 0) {
    projectedDueDate = calendarDueDate;
    projectedBy = 'calendar';
  } else if (avgDailyMins >= 3) {
    const daysToHitHours = Math.ceil((hoursRemaining * 60) / avgDailyMins);
    const paceDueDate = addDays(todayStr, daysToHitHours);
    if (paceDueDate < calendarDueDate) {
      projectedDueDate = paceDueDate;
      projectedBy = 'playtime';
    }
  }

  let status = 'fresh';
  let statusLabel = 'Fresh';
  if (daysRemaining <= 0 || hoursRemaining <= 0) {
    status = 'overdue';
    statusLabel = 'Change Due';
  } else if (wearPct >= 80 || daysRemaining <= 7 || hoursRemaining <= 3) {
    status = 'due-soon';
    statusLabel = 'Due Soon';
  } else if (wearPct >= 50) {
    status = 'aging';
    statusLabel = 'Played In';
  }

  // Higher urgencyScore sorts first in Strings view
  let urgencyScore = wearPct;
  if (status === 'overdue') {
    urgencyScore = 200 + Math.max(0, -daysRemaining) + Math.max(0, Math.round(-hoursRemaining * 3));
  } else if (status === 'due-soon') {
    urgencyScore = 100 + wearPct;
  }

  return {
    hasChange: true,
    lastChange,
    status,
    statusLabel,
    daysElapsed,
    daysRemaining,
    daysPct,
    minutesSinceChange,
    hoursSinceChange,
    hoursRemaining,
    hoursPct,
    wearPct,
    lifeLeftPct,
    drivingFactor,
    calendarDueDate,
    projectedDueDate,
    projectedBy,
    urgencyScore
  };
}

export function getMinutesForGuitarOnDate(guitarId, dateStr, sessions) {
  return sessions
    .filter((s) => s.guitarId === guitarId && s.date === dateStr)
    .reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
}

export function getAvailableYears(sessions, currentYear = new Date().getFullYear()) {
  const years = new Set([currentYear]);
  for (const s of sessions) {
    if (s.date && s.date.length >= 4) {
      const y = Number(s.date.slice(0, 4));
      if (y >= 2000 && y <= 2100) years.add(y);
    }
  }
  return Array.from(years).sort((a, b) => b - a);
}

export function computeStreaks(sessions, todayStr = getLocalDateStr()) {
  const uniqueDates = Array.from(new Set(sessions.map((s) => s.date))).sort();
  if (uniqueDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let longest = 1;
  let run = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    if (diffDays(uniqueDates[i - 1], uniqueDates[i]) === 1) {
      run++;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  // Current streak counts backwards from today or yesterday
  const dateSet = new Set(uniqueDates);
  const yesterdayStr = addDays(todayStr, -1);
  let cursor = dateSet.has(todayStr) ? todayStr : (dateSet.has(yesterdayStr) ? yesterdayStr : null);
  let current = 0;
  while (cursor && dateSet.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }

  return { currentStreak: current, longestStreak: longest };
}

export function getYearlyStats(year, guitarFilterId, guitars, sessions, todayStr = getLocalDateStr()) {
  const prefix = `${year}-`;
  const yearSessionsAll = sessions.filter((s) => s.date && s.date.startsWith(prefix));
  const filteredSessions = guitarFilterId && guitarFilterId !== 'all'
    ? yearSessionsAll.filter((s) => s.guitarId === guitarFilterId)
    : yearSessionsAll;

  const monthlyMinutes = new Array(12).fill(0);
  const dailyMap = {};
  let totalMinutes = 0;

  for (const s of filteredSessions) {
    const mins = Number(s.minutes) || 0;
    totalMinutes += mins;
    const monthIdx = Number(s.date.slice(5, 7)) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      monthlyMinutes[monthIdx] += mins;
    }
    dailyMap[s.date] = (dailyMap[s.date] || 0) + mins;
  }

  const activeDays = Object.keys(dailyMap).length;
  const totalSessions = filteredSessions.length;

  // Per-guitar breakdown across the full year (always shows all guitars for comparison)
  const totalYearAllMins = yearSessionsAll.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
  const byGuitar = guitars.map((guitar) => {
    const gSessions = yearSessionsAll.filter((s) => s.guitarId === guitar.id);
    const minutes = gSessions.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
    const pct = totalYearAllMins > 0 ? Math.round((minutes / totalYearAllMins) * 100) : 0;
    return {
      guitar,
      minutes,
      hours: minutes / 60,
      sessions: gSessions.length,
      pct
    };
  }).sort((a, b) => b.minutes - a.minutes);

  const streaks = computeStreaks(
    guitarFilterId && guitarFilterId !== 'all'
      ? sessions.filter((s) => s.guitarId === guitarFilterId)
      : sessions,
    todayStr
  );

  return {
    year,
    totalMinutes,
    totalHours: totalMinutes / 60,
    totalSessions,
    activeDays,
    monthlyMinutes,
    dailyMap,
    byGuitar,
    ...streaks
  };
}
