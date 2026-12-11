// Apple Calendar (.ics) reminder generator & Web Notification helper for iPhone PWA

import { addDays, formatShortDate } from './metrics.js';
import { getLocalDateStr } from './store.js';

function escapeIcsText(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

function toIcsDate(dateStr) {
  return dateStr.replace(/-/g, '');
}

function toIcsUtcStamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

function buildEventBlock(guitar, health) {
  const dueDate = health.projectedDueDate || health.calendarDueDate || addDays(getLocalDateStr(), guitar.intervalDays || 60);
  const nextDay = addDays(dueDate, 1);
  const stamp = toIcsUtcStamp();
  const uid = `stringkeeper-${guitar.id}-${toIcsDate(dueDate)}@stringkeeper.app`;
  const summary = `Change Strings: ${guitar.name}`;

  const descLines = [
    `Time to change strings on ${guitar.name}.`,
    guitar.stringSpec ? `Recommended set: ${guitar.stringSpec}` : '',
    health.lastChange ? `Last changed: ${formatShortDate(health.lastChange.date)}` : '',
    `Target: every ${guitar.intervalDays} days or ${guitar.intervalHours} playing hours.`
  ].filter(Boolean);

  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${toIcsDate(dueDate)}`,
    `DTEND;VALUE=DATE:${toIcsDate(nextDay)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descLines.join('\n'))}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Strings due in 3 days on ${guitar.name}`)}`,
    'TRIGGER:-P3D',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Time to change strings on ${guitar.name}!`)}`,
    'TRIGGER:PT9H',
    'END:VALARM',
    'END:VEVENT'
  ].join('\r\n');
}

export function downloadGuitarReminderIcs(guitar, health) {
  const content = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//StringKeeper//Guitar String Maintenance//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    buildEventBlock(guitar, health),
    'END:VCALENDAR'
  ].join('\r\n');

  const slug = guitar.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'guitar';
  triggerIcsDownload(content, `stringkeeper-${slug}-reminder.ics`);
}

export function downloadAllRemindersIcs(items) {
  const events = items
    .filter((it) => it.health && it.health.hasChange)
    .map((it) => buildEventBlock(it.guitar, it.health));

  if (events.length === 0) return false;

  const content = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//StringKeeper//Guitar String Maintenance//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR'
  ].join('\r\n');

  triggerIcsDownload(content, 'stringkeeper-all-reminders.ics');
  return true;
}

function triggerIcsDownload(icsContent, filename) {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function maybeNotifyDueGuitars(guitarHealthList) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  const today = getLocalDateStr();
  const lastNotified = localStorage.getItem('stringkeeper_last_notif_date');
  if (lastNotified === today) return;

  const dueItems = guitarHealthList.filter(
    (item) => item.health.status === 'overdue' || item.health.status === 'due-soon'
  );
  if (dueItems.length === 0) return;

  const names = dueItems.map((i) => i.guitar.name).join(', ');
  const body = dueItems.length === 1
    ? `${names} is ${dueItems[0].health.status === 'overdue' ? 'overdue for' : 'almost due for'} fresh strings.`
    : `${dueItems.length} guitars need string attention: ${names}.`;

  try {
    new Notification('StringKeeper Reminder', {
      body,
      icon: './icons/icon-192.png'
    });
    localStorage.setItem('stringkeeper_last_notif_date', today);
  } catch {
    // Ignore on platforms restricting direct Notification constructor
  }
}
