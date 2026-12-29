import { years, lands, strands } from './data.js';
const $ = s => document.querySelector(s), root = document.documentElement;
const all = years.flatMap(y => y.items.map(i => Object.assign(i, { yr: y })));
const byId = Object.fromEntries(all.map(i => [i.id, i]));
const flat = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- page content ----------
$('#lands').innerHTML = lands.map(l => `<li><h3>${l[0]}</h3><p>${l[1]}</p></li>`).join('');
$('#rings').innerHTML = lands.map((l, i) => {
  const R = 30 + i * 27, line = (off, k) => {
    let d = '';
    for (let a = 0; a <= 180; a++) {
      const t = a / 180 * Math.PI * 2;
      const r = R + off + (Math.sin(t * 2 + 1 + i * .25) * .035 + Math.sin(t * 3 - i * .4) * .02 + Math.sin(t * 7 + i * 2 + k) * .006) * R;
      d += (a ? 'L' : 'M') + (Math.cos(t) * r).toFixed(1) + ' ' + (Math.sin(t) * r).toFixed(1);
    }
    return d + 'Z';
  };
  const c = `rgb(${l[2]})`, m = line(0, 0);
  return `<g><path d="${m}" stroke="${c}" stroke-width="16" stroke-opacity=".09"/><path d="${m}" stroke="${c}" stroke-width="8" stroke-opacity=".2"/><path d="${m}" stroke="${c}" stroke-width="3.4"/><path d="${m}" stroke="#fff" stroke-width="1.2" stroke-opacity=".85"/>` +
    [-9, -5, 6, 10].map((o, k) => `<path d="${line(o, k)}" stroke="${c}" stroke-width=".8" stroke-opacity=".6" stroke-dasharray="${40 + k * 31 + i * 9} ${14 + k * 9}"/>`).join('') + '</g>';
}).join('');
$('#strands').innerHTML = strands.map(s => `<article class="glass"><h3>${s[0]}</h3><p>${s[1]}</p><ul>${s[2].map(id => `<li><a href="#${id}" data-i="${id}">${byId[id].t}</a></li>`).join('')}</ul></article>`).join('');
$('#rail').innerHTML = [...years].reverse().map(y => `<button data-y="${y.y}">${y.y}</button>`).join('');

const card = i => `<article class="card glass${i.v ? ' v' : ''}" data-id="${i.id}" style="--amb:${i.yr.c}"><h3>${i.t}</h3><p class="role">${i.r}</p><p class="txt">${i.x}</p>` +
  (i.num ? `<span class="num">${i.num}</span><span class="cap">${i.cap}</span>` : '') + (i.a ? `<br><a href="${i.a[0]}">${i.a[1]}</a>` : '') + '</article>';
function cards(newestFirst) {
  const o = newestFirst ? a => [...a].reverse() : a => a;
  $('#stage').innerHTML = o(years).map(y => `<h2 class="yr" data-yr="${y.y}" style="--amb:${y.c}"><b>${y.y}</b><span>${y.line}</span></h2>` + o(y.items).map(card).join('')).join('');
}

// countries: the row nearest the middle of the screen lights its ring
const rows = [...document.querySelectorAll('#lands li')], gs = [...document.querySelectorAll('#rings g')];
function landTick() {
  let best = 0, bd = 1e9;
  rows.forEach((r, i) => { const b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - innerHeight / 2); if (d < bd) { bd = d; best = i; } });
  rows.forEach((r, i) => r.classList.toggle('on', i === best));
  gs.forEach((g, i) => { g.classList.toggle('on', i === best); g.classList.toggle('past', i < best); });
}
addEventListener('scroll', landTick, { passive: true }); landTick();

function plain() {
  root.classList.add('flat'); cards(true);
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-i],[data-y]'); if (!a) return;
    const el = document.querySelector(a.dataset.i ? `[data-id="${a.dataset.i}"]` : `[data-yr="${a.dataset.y}"]`);
    if (el) { e.preventDefault(); el.scrollIntoView({ block: 'center' }); }
  });
}

cards(false);
try {
  const { start } = await import('./scene.js');
  start({ years, all, still: flat });
  if (flat) plain();
} catch (err) { console.warn('3D scene unavailable, showing the plain page.', err); $('#gl').remove(); plain(); }
