// Reine Logik ohne DOM. Zeiten sind Ortszeit "YYYY-MM-DDTHH:MM", damit ein Eintrag beim Reisen unverändert bleibt.
const pad = n => String(n).padStart(2, '0');
export const day = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const stamp = d => `${day(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function addDays(iso, n) {
  const d = new Date(`${iso}T12:00`);
  d.setDate(d.getDate() + n);
  return day(d);
}

export function weekStart(iso, first = 1) {
  return addDays(iso, -((new Date(`${iso}T12:00`).getDay() - first + 7) % 7));
}

// Arbeitszeit in Minuten. Date rechnet die Zeitumstellung mit ein.
export const minutes = e => Math.round((new Date(e.end) - new Date(e.start)) / 60000) - e.pause;

// Timer → Ortszeit. Bei der Zeitumstellung ist Ortszeit mehrdeutig: Die echte Dauer zählt, notfalls rücken beide Uhrzeiten, möglichst ohne den Starttag zu ändern.
export function span(from, to) {
  const real = Math.floor(to / 60000) - Math.floor(from / 60000);
  if (real < 1) return null;
  const fits = [0, -1, 1, -2, 2].map(h => {
    const end = stamp(new Date(+to + h * 3600e3)), start = stamp(new Date(new Date(end) - real * 60000));
    return { start, end, shifted: start !== stamp(from) || end !== stamp(to) };
  }).filter(s => minutes({ ...s, pause: 0 }) === real);
  return fits.find(s => s.start.slice(0, 10) === stamp(from).slice(0, 10)) ?? fits[0] ?? null;
}

export const hm = m => `${Math.floor(m / 60)}:${pad(m % 60)}`;

// Formular → Eintrag. Ein Ende vor dem Beginn gehört zum nächsten Tag (Nachtschicht).
export function fromForm({ date, start, end, pause, site, note }) {
  if (!date || !start || !end) return { error: 'time' };
  const from = `${date}T${start}`;
  const to = `${end < start ? addDays(date, 1) : date}T${end}`;
  const e = clean({ id: 'x', site, start: from, end: to, pause: pause === '' ? 0 : Number(pause), note });
  if (!e) return { error: String(site ?? '').trim() ? 'pause' : 'site' };
  delete e.id;
  return { entry: e };
}

const TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;
const isTime = s => typeof s === 'string' && TIME.test(s) && !isNaN(new Date(s)) && stamp(new Date(s)).slice(0, 10) === s.slice(0, 10);

// Prüft einen Eintrag und lässt nur bekannte Felder durch. null = ungültig.
export function clean(e) {
  if (!e || typeof e !== 'object') return null;
  const site = typeof e.site === 'string' ? e.site.trim() : '';
  const note = typeof e.note === 'string' ? e.note.trim() : '';
  if (typeof e.id !== 'string' || !e.id || e.id.length > 64 || !site || site.length > 80 || note.length > 300) return null;
  if (!isTime(e.start) || !isTime(e.end) || !Number.isInteger(e.pause) || e.pause < 0) return null;
  const out = { id: e.id, site, start: e.start, end: e.end, pause: e.pause, note };
  const m = minutes(out);
  return m > 0 && m + out.pause <= 24 * 60 ? out : null;
}

export function parseBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  if (data?.app !== 'job-timesheet' || data.version !== 1 || !Array.isArray(data.entries)) return null;
  const entries = data.entries.map(clean);
  if (entries.includes(null) || new Set(entries.map(e => e.id)).size !== entries.length) return null;
  return { entries, name: typeof data.name === 'string' ? data.name.slice(0, 80) : '' };
}

export const backup = (entries, name) => JSON.stringify({ app: 'job-timesheet', version: 1, name, entries }, null, 1);

// Vorhandene Einträge bleiben, gleiche Kennungen werden durch die Sicherung ersetzt.
export const merge = (old, add) => [...new Map([...old, ...add].map(e => [e.id, e])).values()];

export function week(entries, from) {
  const to = addDays(from, 7);
  const list = entries.filter(e => e.start >= from && e.start < to).sort((a, b) => a.start < b.start ? -1 : a.start > b.start ? 1 : 0);
  const sites = {};
  let total = 0;
  for (const e of list) {
    const m = minutes(e);
    sites[e.site] = (sites[e.site] ?? 0) + m;
    total += m;
  }
  return { list, total, sites: Object.entries(sites).sort((a, b) => b[1] - a[1]) };
}

export function overlaps(entries, e) {
  return entries.some(o => o.id !== e.id && o.start < e.end && e.start < o.end);
}

// Das BOM sorgt in Excel für richtige Umlaute und Akzente. Ein Hochkomma verhindert, dass Text als Formel läuft.
export function csv(entries, head, sep = ',') {
  const cell = v => {
    let s = String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /["\r\n;,]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  const rows = entries.map(e => [e.start.slice(0, 10), e.start.slice(11), e.end.slice(11), e.pause, hm(minutes(e)), e.site, e.note]);
  return '\ufeff' + [head, ...rows].map(r => r.map(cell).join(sep)).join('\r\n') + '\r\n';
}
