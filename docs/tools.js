// Kleine Rechner für die Seiten neben der App. Alles bleibt im Browser.
const f = document.querySelector('form[data-tool]'), out = f.querySelector('output');
// 1,234.50 und 1234.50, aber auch 12,50 und 1.234,50. Alles andere ist NaN, statt still etwas Falsches zu rechnen.
const num = n => {
  const v = f.elements[n].value.replace(/[$£€\s]/g, '');
  if (v === '') return 0;
  if (/^[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(v)) return Number(v.replaceAll(',', ''));
  if (/^(\d+,\d{1,2}|0,\d+|[1-9]\d{0,2}(\.\d{3})+,\d{1,2})$/.test(v)) return Number(v.replaceAll('.', '').replace(',', '.'));
  return /^(\d+\.?\d*|\.\d+)$/.test(v) ? Number(v) : NaN;
};
const cash = v => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const show = (big, ...rest) => { const b = document.createElement('b'); b.textContent = big; out.replaceChildren(b, rest.join(' ')); };
const tools = {
  profit() {
    const left = num('price') - num('materials') - num('other') - num('miles') * num('mile'), h = num('hours');
    if (!(h > 0) || !isFinite(left)) return show('–', 'Enter numbers, and more than 0 hours.');
    show(`${cash(left / h)} per hour`, `${cash(left)} left for you after costs, for ${h} hours.`);
  },
  markup() {
    const cost = num('cost'), want = f.elements.target.value.trim() ? num('target') : null, m = want === null ? num('markup') : want / (100 - want) * 100, price = cost * (1 + m / 100);
    if (!isFinite(price) || price <= 0 || want >= 100) return show('–', 'Enter plain numbers, a cost above 0 and a margin below 100%.');
    show(cash(price), `Markup ${m.toFixed(1)}%, margin ${((price - cost) / price * 100).toFixed(1)}%. You keep ${cash(price - cost)}.`);
  },
  card() {
    let sum = 0, bad = false;
    for (let i = 0; i < 7; i++) {
      const day = ['s', 'e', 'b'].map(k => f.elements[k + i].value.trim());
      if (!day.join('')) continue;
      if (!day[0] || !day[1]) { bad = true; continue; }
      const [a, b] = day.map(v => v.split(':').map(Number));
      const d = (b[0] * 60 + b[1] - a[0] * 60 - a[1] + 1440) % 1440 - num('b' + i);
      if (d > 0 && Number.isInteger(d)) sum += d; else bad = true;
    }
    const rate = num('rate');
    if (bad || !isFinite(sum) || !isFinite(rate)) return show('–', 'Check the times: each day needs a start and an end, breaks are whole minutes and shorter than the day, and the rate is a plain number.');
    show(`${Math.floor(sum / 60)}:${String(sum % 60).padStart(2, '0')} hours`, `${(sum / 60).toFixed(2)} in decimal.`, rate ? `Pay: ${cash(sum / 60 * rate)}.` : '');
  },
};
const run = tools[f.dataset.tool];
f.addEventListener('input', run); f.addEventListener('submit', e => e.preventDefault()); run();
