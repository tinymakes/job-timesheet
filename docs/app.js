import * as L from './logic.js';
import { T, lang, firstDay } from './text.js';

const $ = id => document.getElementById(id);
const KEY = 'job-timesheet';
let state = { entries: [], name: '', run: null };
let broken = false;
let from = L.weekStart(L.day(new Date()), firstDay);
let editing = null;

function load() {
  let raw;
  try { raw = localStorage.getItem(KEY); } catch { broken = true; return; }
  if (raw === null) return;
  const data = L.parseBackup(raw);
  if (!data) { broken = true; return; }
  const run = JSON.parse(raw).run;
  const ok = run && typeof run.site === 'string' && !isNaN(new Date(run.start));
  state = { ...data, run: ok ? { site: run.site, start: run.start } : null };
}

// Erst speichern, dann übernehmen: Schlägt das Schreiben fehl, bleibt die Anzeige beim gesicherten Stand.
function commit(next) {
  if (broken) { say(T.broken); return false; }
  const merged = { ...state, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(L.backup(merged.entries, merged.name)), run: merged.run }));
  } catch { say(T.full); return false; }
  state = merged;
  render();
  return true;
}

const say = text => { $('msg').textContent = text; };
const fmt = (iso, o) => new Intl.DateTimeFormat(lang.startsWith('en') ? lang : 'en-GB', o).format(new Date(iso));
const clock = iso => fmt(iso, { hour: '2-digit', minute: '2-digit' });
const el = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text, className: cls ?? '' });

function tick() {
  if (!state.run) { $('clock').textContent = '0:00'; return; }
  $('clock').textContent = L.hm(Math.max(0, Math.floor((Date.now() - new Date(state.run.start)) / 60000)));
}

function render() {
  const { run, entries } = state;
  $('state').textContent = run ? `${T.running} ${fmt(run.start, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}` : T.idle;
  $('go').textContent = run ? T.stop : T.start;
  $('discard').hidden = !run;
  $('site').readOnly = !!run;
  if (run) $('site').value = run.site;
  tick();

  const names = [...new Set([...entries].sort((a, b) => a.start < b.start ? 1 : -1).map(e => e.site))].slice(0, 50);
  $('sites').replaceChildren(...names.map(n => Object.assign(document.createElement('option'), { value: n })));
  if (!run && !$('site').value && names[0]) $('site').value = names[0];

  const w = L.week(entries, from);
  const d = { day: 'numeric', month: 'short' };
  $('range').textContent = `${fmt(`${from}T12:00`, d)} – ${fmt(`${L.addDays(from, 6)}T12:00`, { ...d, year: 'numeric' })}`;
  $('list').replaceChildren(...(w.list.length ? w.list.map(e => {
    const li = document.createElement('li');
    const b = el('button', '', 'row');
    b.type = 'button';
    b.append(el('span', e.site), el('b', L.hm(L.minutes(e))),
      el('small', `${fmt(e.start, { weekday: 'short', day: 'numeric', month: 'short' })}, ${clock(e.start)}–${clock(e.end)}, ${T.pause.split(' ')[0]} ${e.pause} min${e.note ? `, ${e.note}` : ''}`));
    b.onclick = () => open(e);
    li.append(b);
    return li;
  }) : [el('li', T.empty)]));
  $('sum').replaceChildren(...w.sites.flatMap(([s, m]) => [el('dt', s), el('dd', L.hm(m))]), el('dt', T.total, 'all'), el('dd', L.hm(w.total), 'all'));
  $('print').disabled = $('csv').disabled = !w.list.length;
  if (document.activeElement !== $('name')) $('name').value = state.name;
  $('who').textContent = state.name;
}

function open(e) {
  editing = e ?? null;
  const today = L.day(new Date());
  const inWeek = today >= from && today < L.addDays(from, 7);
  const f = $('form').elements;
  f.site.value = e?.site ?? $('site').value;
  f.date.value = e?.start.slice(0, 10) ?? (inWeek ? today : from);
  f.start.value = e?.start.slice(11) ?? '';
  f.end.value = e?.end.slice(11) ?? '';
  f.pause.value = e?.pause ?? 0;
  f.note.value = e?.note ?? '';
  $('dlgTitle').textContent = e ? T.edit : T.add;
  $('del').hidden = !e;
  $('err').textContent = '';
  $('dlg').showModal();
}

function put(entry) {
  if (!commit({ entries: L.merge(state.entries, [entry]) })) return false;
  say(L.overlaps(state.entries, entry) ? T.overlap : '');
  return true;
}

function download(name, type, text) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

$('run').onsubmit = ev => {
  ev.preventDefault();
  say('');
  const site = $('site').value.trim();
  if (!state.run) { if (site) commit({ run: { site, start: new Date().toISOString() } }); else say(T.errors.site); return; }
  const s = L.span(new Date(state.run.start), new Date());
  if (Date.now() - new Date(state.run.start) > 24 * 3600e3) return say(T.long);
  const entry = s && L.clean({ id: crypto.randomUUID(), site: state.run.site, start: s.start, end: s.end, pause: 0, note: '' });
  if (!entry) { if (commit({ run: null })) say(T.short); return; }
  // Eintrag und Stopp in einem Schreibvorgang, damit keine Zeit verloren geht oder doppelt zählt.
  from = L.weekStart(entry.start.slice(0, 10), firstDay);
  if (commit({ run: null, entries: [...state.entries, entry] })) { say([s.shifted && T.shifted, L.overlaps(state.entries, entry) && T.overlap].filter(Boolean).join(' ')); open(entry); }
};
$('discard').onclick = () => { if (confirm(T.discardAsk)) commit({ run: null }); };
$('form').onsubmit = ev => {
  ev.preventDefault();
  const r = L.fromForm(Object.fromEntries(new FormData($('form'))));
  if (r.error) { $('err').textContent = T.errors[r.error]; return; }
  from = L.weekStart(r.entry.start.slice(0, 10), firstDay);
  if (put({ id: editing?.id ?? crypto.randomUUID(), ...r.entry })) $('dlg').close();
  else $('err').textContent = $('msg').textContent;
};
$('cancel').onclick = () => $('dlg').close();
$('del').onclick = () => { if (confirm(T.delAsk) && commit({ entries: state.entries.filter(e => e.id !== editing.id) })) $('dlg').close(); };
$('add').onclick = () => open();
$('prev').onclick = () => { from = L.addDays(from, -7); render(); };
$('next').onclick = () => { from = L.addDays(from, 7); render(); };
$('print').onclick = () => print();
$('csv').onclick = () => download(`${from}.csv`, 'text/csv', L.csv(L.week(state.entries, from).list, [T.date, T.from, T.to, T.pause, T.hours, T.site, T.note]));
$('name').onchange = () => commit({ name: $('name').value.trim() });
$('backup').onclick = () => download(`job-timesheet-${L.day(new Date())}.json`, 'application/json', L.backup(state.entries, state.name));
$('restore').onclick = () => $('file').click();
$('file').onchange = async () => {
  const file = $('file').files[0];
  $('file').value = '';
  if (!file) return;
  const data = L.parseBackup(await file.text());
  if (!data) return say(T.badFile);
  if (!confirm(T.restoreAsk(data.entries.length))) return;
  broken = false;
  if (commit({ entries: L.merge(state.entries, data.entries), name: state.name || data.name })) say(T.restored(data.entries.length));
};

// Ein zweites Fenster hat gespeichert: neu laden, damit keines das andere überschreibt.
addEventListener('storage', e => { if (e.key === KEY) { load(); render(); } });
document.addEventListener('visibilitychange', tick);
document.title = T.title;
for (const n of document.querySelectorAll('[data-t]')) n.textContent = T[n.dataset.t];
for (const n of document.querySelectorAll('[data-label]')) n.setAttribute('aria-label', T[n.dataset.label]);
load();
render();
if (broken) say(T.broken);
setInterval(tick, 5000);
navigator.storage?.persist?.();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
