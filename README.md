# StringKeeper — Guitar Maintenance & Practice Tracker (iPhone PWA)

An iPhone 18 Pro–optimized Progressive Web App for tracking string changes, due-date reminders (by both calendar time and playing hours), and daily playing time throughout the year across your four guitars.

## Features
- **4-Guitar Quick Switcher**: Rename and customize all four guitars with body styles, finish colors, default string gauges, and individual reminder thresholds.
- **Dual-Trigger String Maintenance**: Log any past or current string-change date and track **both** calendar days elapsed and playing hours logged since the last change (whichever comes first).
- **iPhone Reminders**: Export one-tap Apple Calendar reminders (`.ics`) with built-in 3-day-before and day-of alerts, plus optional Home Screen web notifications.
- **Tactile Daily Playtime Pushbuttons**: Quick-log `+5m`, `+10m`, `+15m`, `+20m`, `+30m`, `+45m`, `+60m`, `+90m`, or custom minutes for Today, Yesterday, or any date — with instant Undo.
- **Year-Round Practice Analytics**: Total yearly hours, active days, practice streaks, per-guitar breakdown, interactive 12-month bar chart, and a 365-day calendar heatmap.
- **Offline-First & Private**: All data stays on your iPhone in local storage, works offline via Service Worker, and supports JSON backup & restore.

## Install on Your iPhone 18 Pro (2 Easy Options)

### Option A: Permanent HTTPS URL (Recommended — works anywhere, offline too!)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop) in your browser on Windows (or push this folder to GitHub Pages).
2. Drag and drop this entire `stringkeeper` folder onto the page.
3. Open the generated `https://...` URL in **Safari** on your iPhone 18 Pro.
4. Tap the **Share** button → **Add to Home Screen** → **Add**.
5. Launch **StringKeeper** from your Home Screen — it runs full-screen with its custom icon, works offline, and supports iOS reminders!

### Option B: Test Locally Over Wi-Fi
1. Right-click `start-server.ps1` and run with PowerShell (or run `powershell -ExecutionPolicy Bypass -File .\start-server.ps1`).
2. Open the shown `http://<your-PC-IP>:8080` URL in Safari on your iPhone (connected to the same Wi-Fi).
3. Tap **Share** → **Add to Home Screen**.
