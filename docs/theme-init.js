try {
  let t = localStorage.getItem('atelier-theme');
  for (const alt of ['theme', 'op.theme']) {
    const v = localStorage.getItem(alt);
    if (t === null && (v === 'light' || v === 'dark')) { t = v; localStorage.setItem('atelier-theme', v); }
    if (v !== null) localStorage.removeItem(alt);   // auch wenn der neue Schlüssel schon gesetzt ist: alte Reste gehen weg
  }
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) { /* Speicher gesperrt: Systemvorgabe gilt */ }
document.documentElement.dataset.js = '';
try {
  if (!document.currentScript?.src) throw 0;   // eingebettet oder als Modul: kein Pfad, also nicht vorladen (sonst 404 neben dem Dokument)
  const basis = document.currentScript.src.replace(/[^/]*$/, 'fonts/');
  for (const f of ['operator-sans.8f93283d', 'operator-display.0566c7b4', 'operator-mono.eefcf273']) {
    const l = document.createElement('link');
    l.rel = 'preload'; l.as = 'font'; l.type = 'font/woff2'; l.crossOrigin = ''; l.href = basis + f + '.woff2';
    document.head.appendChild(l);
  }
} catch (e) { /* ohne Pfad (Modul, eingebettet): die Schriften laden wie bisher über @font-face */ }
