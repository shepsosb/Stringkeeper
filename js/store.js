// Persistent local state store for StringKeeper

const STORAGE_KEY = 'stringkeeper_state_v1';

export function getLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultState() {
  return {
    version: 1,
    theme: 'dark',
    selectedGuitarId: 'g1',
    dismissedInstallTip: false,
    guitars: [
      {
        id: 'g1',
        name: 'Electric #1',
        subtitle: 'S-Style · 6-String',
        style: 'strat',
        color: '#f59e0b',
        stringSpec: "D'Addario NYXL 10–46",
        intervalDays: 60,
        intervalHours: 30
      },
      {
        id: 'g2',
        name: 'Electric #2',
        subtitle: 'LP-Style · 6-String',
        style: 'lespaul',
        color: '#ef4444',
        stringSpec: 'Ernie Ball Regular Slinky 10–46',
        intervalDays: 60,
        intervalHours: 30
      },
      {
        id: 'g3',
        name: 'Acoustic',
        subtitle: 'Dreadnought · Steel',
        style: 'acoustic',
        color: '#10b981',
        stringSpec: 'Elixir Phosphor Bronze 12–53',
        intervalDays: 45,
        intervalHours: 25
      },
      {
        id: 'g4',
        name: 'Guitar #4',
        subtitle: 'Classical / Studio',
        style: 'classical',
        color: '#38bdf8',
        stringSpec: "D'Addario Pro-Arté Normal",
        intervalDays: 90,
        intervalHours: 40
      }
    ],
    stringChanges: [],
    sessions: []
  };
}

class Store {
  constructor() {
    this.state = this.load();
    this.listeners = new Set();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const defaults = createDefaultState();
      return {
        ...defaults,
        ...parsed,
        guitars: Array.isArray(parsed.guitars) && parsed.guitars.length > 0 ? parsed.guitars : defaults.guitars,
        stringChanges: Array.isArray(parsed.stringChanges) ? parsed.stringChanges : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : []
      };
    } catch {
      return createDefaultState();
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (err) {
      console.error('Failed to persist state:', err);
    }
    this.listeners.forEach((fn) => fn(this.state));
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getState() {
    return this.state;
  }

  selectGuitar(guitarId) {
    if (this.state.guitars.some((g) => g.id === guitarId)) {
      this.state.selectedGuitarId = guitarId;
      this.save();
    }
  }

  setTheme(theme) {
    this.state.theme = theme === 'light' ? 'light' : 'dark';
    this.save();
  }

  dismissInstallTip() {
    this.state.dismissedInstallTip = true;
    this.save();
  }

  addSession(guitarId, minutes, dateStr = getLocalDateStr()) {
    const cleanMinutes = Math.max(1, Math.min(600, Math.round(Number(minutes) || 0)));
    const session = {
      id: uid('ses'),
      guitarId,
      date: dateStr,
      minutes: cleanMinutes,
      createdAt: Date.now()
    };
    this.state.sessions.unshift(session);
    this.save();
    return session;
  }

  deleteSession(sessionId) {
    const before = this.state.sessions.length;
    this.state.sessions = this.state.sessions.filter((s) => s.id !== sessionId);
    if (this.state.sessions.length !== before) {
      this.save();
      return true;
    }
    return false;
  }

  addStringChange(guitarId, dateStr, strings = '', notes = '') {
    const guitar = this.state.guitars.find((g) => g.id === guitarId);
    const entry = {
      id: uid('chg'),
      guitarId,
      date: dateStr || getLocalDateStr(),
      strings: strings.trim() || (guitar ? guitar.stringSpec : ''),
      notes: notes.trim(),
      createdAt: Date.now()
    };
    this.state.stringChanges.unshift(entry);
    // Keep guitar default string spec updated if user typed a new one
    if (guitar && strings.trim()) {
      guitar.stringSpec = strings.trim();
    }
    this.save();
    return entry;
  }

  deleteStringChange(changeId) {
    const before = this.state.stringChanges.length;
    this.state.stringChanges = this.state.stringChanges.filter((c) => c.id !== changeId);
    if (this.state.stringChanges.length !== before) {
      this.save();
      return true;
    }
    return false;
  }

  updateGuitar(guitarId, patch) {
    const idx = this.state.guitars.findIndex((g) => g.id === guitarId);
    if (idx === -1) return null;
    this.state.guitars[idx] = {
      ...this.state.guitars[idx],
      ...patch,
      intervalDays: Math.max(7, Math.min(365, Math.round(Number(patch.intervalDays ?? this.state.guitars[idx].intervalDays) || 60))),
      intervalHours: Math.max(1, Math.min(500, Math.round(Number(patch.intervalHours ?? this.state.guitars[idx].intervalHours) || 30)))
    };
    this.save();
    return this.state.guitars[idx];
  }

  addGuitar(guitar) {
    const newGuitar = {
      id: uid('g'),
      name: (guitar.name || 'New Guitar').trim(),
      subtitle: (guitar.subtitle || '6-String').trim(),
      style: guitar.style || 'strat',
      color: guitar.color || '#f59e0b',
      stringSpec: (guitar.stringSpec || '10–46 Regular').trim(),
      intervalDays: Math.max(7, Math.min(365, Math.round(Number(guitar.intervalDays) || 60))),
      intervalHours: Math.max(1, Math.min(500, Math.round(Number(guitar.intervalHours) || 30)))
    };
    this.state.guitars.push(newGuitar);
    this.state.selectedGuitarId = newGuitar.id;
    this.save();
    return newGuitar;
  }

  deleteGuitar(guitarId) {
    if (this.state.guitars.length <= 1) return false;
    this.state.guitars = this.state.guitars.filter((g) => g.id !== guitarId);
    this.state.sessions = this.state.sessions.filter((s) => s.guitarId !== guitarId);
    this.state.stringChanges = this.state.stringChanges.filter((c) => c.guitarId !== guitarId);
    if (this.state.selectedGuitarId === guitarId) {
      this.state.selectedGuitarId = this.state.guitars[0].id;
    }
    this.save();
    return true;
  }

  exportJSON() {
    return JSON.stringify(this.state, null, 2);
  }

  importJSON(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.guitars) || parsed.guitars.length === 0) {
      throw new Error('Invalid StringKeeper backup file.');
    }
    const defaults = createDefaultState();
    this.state = {
      ...defaults,
      ...parsed,
      stringChanges: Array.isArray(parsed.stringChanges) ? parsed.stringChanges : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : []
    };
    if (!this.state.guitars.some((g) => g.id === this.state.selectedGuitarId)) {
      this.state.selectedGuitarId = this.state.guitars[0].id;
    }
    this.save();
  }

  clearLogs() {
    this.state.sessions = [];
    this.state.stringChanges = [];
    this.save();
  }

  loadSampleData() {
    const today = new Date();
    const daysAgo = (n) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - n);
      return getLocalDateStr(d);
    };

    const gIds = this.state.guitars.map((g) => g.id);
    const g1 = gIds[0];
    const g2 = gIds[1] || g1;
    const g3 = gIds[2] || g1;
    const g4 = gIds[3] || g1;

    // Realistic string changes showing fresh, aging, due soon, and overdue states
    const changes = [
      { id: uid('chg'), guitarId: g1, date: daysAgo(14), strings: this.state.guitars[0]?.stringSpec || "D'Addario NYXL 10–46", notes: 'Cleaned fretboard & checked intonation', createdAt: Date.now() - 14 * 86400000 },
      { id: uid('chg'), guitarId: g1, date: daysAgo(76), strings: "D'Addario NYXL 10–46", notes: 'Fresh set before jam session', createdAt: Date.now() - 76 * 86400000 },
      { id: uid('chg'), guitarId: g2, date: daysAgo(55), strings: this.state.guitars[1]?.stringSpec || 'Ernie Ball 10–46', notes: 'Standard tuning', createdAt: Date.now() - 55 * 86400000 },
      { id: uid('chg'), guitarId: g3, date: daysAgo(49), strings: this.state.guitars[2]?.stringSpec || 'Elixir Phosphor Bronze 12–53', notes: 'Oiled rosewood bridge', createdAt: Date.now() - 49 * 86400000 },
      { id: uid('chg'), guitarId: g4, date: daysAgo(28), strings: this.state.guitars[3]?.stringSpec || "D'Addario Pro-Arté Normal", notes: 'Nylon set settled nicely', createdAt: Date.now() - 28 * 86400000 }
    ];

    // Generate realistic year-to-date practice sessions across the 4 guitars
    const sessions = [];
    const presets = [5, 10, 15, 20, 30, 45, 60];
    const yearStart = new Date(today.getFullYear(), 0, 1);
    const totalDays = Math.floor((today - yearStart) / 86400000);

    for (let d = 0; d <= totalDays; d++) {
      // Pseudo-deterministic realistic practice pattern (~65% of days)
      const seed = (d * 2654435761) >>> 0;
      if (d > 4 && seed % 10 < 3) continue; // rest days
      const dateStr = daysAgo(d);
      const guitarPick = [g1, g3, g2, g1, g4, g3, g2][seed % 7];
      const mins = presets[(seed >>> 4) % presets.length];
      sessions.push({
        id: uid('ses'),
        guitarId: guitarPick,
        date: dateStr,
        minutes: mins,
        createdAt: Date.now() - d * 86400000
      });
      // Sometimes play a second guitar on the same day
      if (seed % 5 === 0) {
        const secondPick = [g3, g2, g4, g1][((seed >>> 8) % 4)];
        if (secondPick !== guitarPick) {
          sessions.push({
            id: uid('ses'),
            guitarId: secondPick,
            date: dateStr,
            minutes: presets[((seed >>> 12) % 4)],
            createdAt: Date.now() - d * 86400000 + 3600000
          });
        }
      }
    }

    this.state.stringChanges = changes;
    this.state.sessions = sessions;
    this.save();
  }
}

export const store = new Store();
