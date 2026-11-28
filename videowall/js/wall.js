/* TMC Video Wall (seit 28.11.2026): vier Hochkant Monitore nebeneinander, 4320 x 1920.
   Monitor 1 bis 3 sind eine Wand (3240 x 1920): 12 s Burger Film, danach je Monitor eine Hauptkategorie.
   Monitor 4 zeigt dauerhaft die ganze Karte. Alles hängt an window.renderAt(t), nichts bewegt sich von selbst. */
(function () {
'use strict';
const FILM = 12, KAT = 18, LOOP = FILM + KAT;      // Sekunden
const FPS = 25, BILDER = FILM * FPS;               // Einzelbilder des Films in assets/film/
const WECHSEL = KAT / 3;                           // je Produkt 6 s
const D = window.MB_DATEN, K = D.kategorien;
const q = new URLSearchParams(location.search);
const EXPORT = q.has('export');
if (EXPORT) document.body.classList.add('export');

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = p => String(p).split('/').map(x => { x = x.trim(); return /,\d$/.test(x) ? x + '0' : x; }).join(' / ');
const img = b => `../assets/img/${b}.webp`;
const find = (kat, name) => { const i = K[kat].items.find(i => i.name === name); if (!i) throw new Error('Fehlt in menu.json: ' + name); return i; };
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };
const aus = x => 1 - Math.pow(1 - klemm(x), 3);
const rampe = (t, a, b) => klemm((t - a) / (b - a));
const CHILI = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M11.6 1.2c-.3-.3-.8-.2-1 .2-.2.4-.1.8.2 1 .5.4.7.9.7 1.4-1-.3-2.2 0-3 .8C6.9 6.2 6.6 9 4.4 11.1 3.3 12.2 1.9 12.8.9 13c-.5.1-.8.6-.6 1.1.2.4.6.6 1 .6 3.6 0 7.4-1.6 9.6-4.4 1.4-1.8 2-3.9 1.5-5.6.6-.8.6-1.9 0-2.7-.2-.3-.5-.6-.8-.8z"/></svg>';
let seed = 4711;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- Film: Texte auf Monitor 1 und 3 ---------- */
const burger = find('burger', 'Brisket Burger');
const ZUTATEN = [['Brioche Bun', 'goldbraun, weich'], ['Käsesauce', 'hausgemacht'], ['Geschmorte Zwiebeln', 'dunkel, süß'], ['180 g Brisket', '16 h geräuchert'], ['Schnittlauch', 'frisch']];
$('zut').innerHTML = ZUTATEN.map(z => `<li>${esc(z[0])}<small>${esc(z[1])}</small></li>`).join('');
$('fpreis').innerHTML = `<span>${fmt(burger.preis)}</span><small>€</small>`;
const zutLi = [...$('zut').children];

const bild = $('bild');
let filmImg = null, video = null, wartet = Promise.resolve();
if (EXPORT) { filmImg = new Image(); bild.appendChild(filmImg); }
else {
  video = document.createElement('video');
  Object.assign(video, { muted: true, playsInline: true, preload: 'auto', src: 'assets/film/wand.mp4' });
  bild.appendChild(video);
}
let letztes = -1;
function filmBild(tf) {
  if (video) {
    if (video.readyState < 2) return;
    if (Math.abs(video.currentTime - tf) > 0.2) video.currentTime = tf;
    if (FEST || tf >= FILM - 0.05) video.pause(); else if (video.paused) video.play().catch(() => {});
    return;
  }
  const n = Math.min(BILDER, Math.floor(tf * FPS + 1e-6) + 1);
  if (n === letztes) return;
  letztes = n;
  filmImg.src = `assets/film/f${String(n).padStart(5, '0')}.jpg`;
  wartet = filmImg.decode().catch(() => {});
}

/* ---------- Kategorien auf Monitor 1 bis 3 ---------- */
const KATS = [
  { id: 'burger', titel: 'Burger', gr: 318, sub: 'USDA Prime Beef, frisch vom Grill', meta: 'Seit 2024',
    held: [['Brisket Burger', 'Brisket'], ['Smash Brioche Burger', 'Smash'], ['Trüffel Burger', 'Trüffel']] },
  { id: 'sandwiches', titel: 'Sandwiches', gr: 208, sub: 'Wraps & Subs, frisch geschichtet', meta: 'Made in Berlin',
    held: [['TMC-Pastrami-Sandwich', 'TMC Pastrami'], ['Entrecôte Sandwich', 'Entrecôte'], ['Short Rib Sub', 'Short Rib']] },
  { id: 'meat', titel: 'Meat', gr: 318, sub: 'Vom Blech, mit Miso-Gurken & Rotkraut', meta: '16 h geräuchert',
    held: [['Brisket', 'Brisket'], ['Short Rib', 'Short Rib'], ['Pastrami', 'Pastrami']] },
];
const KURZ = { 'Pastrami': 'Hauchdünn geschnitten, 14 Tage gepökelt, schonend geräuchert.',
  'Brisket': 'Rinderbrust, 16 Stunden über Kirsch- und Walnussholz geräuchert.',
  'Short Rib': 'Butterzarte Rinderrippe, geräuchert, bis sie vom Knochen fällt.' };
const kats = $('kats');
kats.innerHTML = KATS.map((k, n) => {
  const rest = K[k.id].items.length - k.held.length;
  return `<div class="kat" style="left:${n * 1080}px">
    <div class="top"><img src="../assets/img/wordmark.webp" alt="The Meat Company"><div class="mono"><b>0${n + 1}</b> / 03<br>${esc(k.meta)}</div></div>
    <div class="titel arch" style="font-size:${k.gr}px">${k.titel}<span class="gl" aria-hidden="true">${k.titel}</span></div>
    <div class="sub ser">${esc(k.sub)}</div>
    <div class="held">${k.held.map(h => {
      const i = find(k.id, h[0]), lang = String(i.preis).includes('/');
      return `<div class="p"><div class="ph"><img src="${img(i.bild)}" alt=""></div>
        <div class="tx"><span class="tag${i.tag === 'signature' ? '' : ' leer'}">Signature</span>
        <h2 class="arch">${esc(i.name.replace(/-/g, ' ').replace(' Brioche Burger', ' Burger'))}</h2>
        <p>${esc(i.menge ? KURZ[i.name] : (KURZ[i.name] && k.id === 'meat' ? KURZ[i.name] : i.text))}</p>
        <div class="pr arch kupfer${lang ? ' lang' : ''}"><span>${esc(fmt(i.preis))}</span><small>€</small></div>
        ${lang ? `<div class="ein">${esc(i.menge)}</div>` : ''}</div></div>`;
    }).join('')}</div>
    <div class="pills">${k.held.map(h => `<div class="pill"><i></i><span>${esc(h[1])}</span></div>`).join('')}</div>
    <div class="fuss mono"><span><b>+ ${rest} weitere</b> auf der Karte</span><span class="pf">Die ganze Karte rechts →</span></div>
  </div>`;
}).join('');
const katEl = [...kats.children].map(el => ({ el, p: [...el.querySelectorAll('.p')], ph: [...el.querySelectorAll('.ph img')],
  pill: [...el.querySelectorAll('.pill')], gl: el.querySelector('.gl'), kopf: [el.querySelector('.titel'), el.querySelector('.sub')] }));

/* ---------- Monitor 4: die ganze Karte ---------- */
function zeile(i, kat) {
  const name = i.name.replace(/-/g, ' ').replace('TMC Pastrami Sandwich', 'TMC Pastrami Sandwich');
  const zus = (i.tag === 'signature' ? '<span class="st">★</span>' : '') + (i.chili ? `<span class="ch">${CHILI.repeat(i.chili)}</span>` : '');
  const m = kat === 'drinks' && i.menge ? `<span class="m">${esc(i.menge)}</span>` : '';
  return `<div class="z"><b>${esc(name)}</b>${zus}<span class="f"></span>${m}<span class="p">${esc(fmt(i.preis))}</span></div>`;
}
function block(id, titel, klein, nach) {
  return `<section><h3 class="arch">${titel}${klein ? `<em>${esc(klein)}</em>` : ''}</h3>${K[id].items.map(i => zeile(i, id)).join('')}${nach || ''}</section>`;
}
const m = D.mittag;
$('karte').innerHTML = `
  <div class="top"><img src="../assets/img/wordmark.webp" alt="The Meat Company"><h1 class="arch">Die Karte</h1><div class="lauf"><i id="lauf"></i></div></div>
  <div class="mittag"><div><div class="k mono"><i id="puls"></i>${esc(m.zeit)} · Burger, Pommes &amp; Getränk</div><h2 class="arch">Mittagsmenü</h2></div>
    <div class="pr arch kupfer"><span>${fmt(m.preis)}</span><small>€</small></div></div>
  <div class="spalten">
    <div class="sp">${block('burger', 'Burger', 'USDA Prime Beef')}
      ${block('sandwiches', 'Sandwiches', 'Wraps & Subs', '<div class="hinw">+ 100 g extra Pastrami · 8 €</div>')}
      ${block('meat', 'Meat', '100 g / 200 g')}${block('sweets', 'Sweets', 'Zum Schluss')}
<div class="hinw" style="color:var(--mute)"><span style="color:var(--copper)">★</span>&nbsp; Signature &nbsp;·&nbsp; <span class="ch" style="color:#ff6a2a;display:inline-flex"><svg viewBox="0 0 16 16" width="14" height="14"><path fill="currentColor" d="M11.6 1.2c-.3-.3-.8-.2-1 .2-.2.4-.1.8.2 1 .5.4.7.9.7 1.4-1-.3-2.2 0-3 .8C6.9 6.2 6.6 9 4.4 11.1 3.3 12.2 1.9 12.8.9 13c-.5.1-.8.6-.6 1.1.2.4.6.6 1 .6 3.6 0 7.4-1.6 9.6-4.4 1.4-1.8 2-3.9 1.5-5.6.6-.8.6-1.9 0-2.7-.2-.3-.5-.6-.8-.8z"/></svg></span>&nbsp; scharf</div></div>
    <div class="sp">${block('sides', 'Sides', 'Was daneben gehört')}${block('sauces', 'Sauces', 'hausgemacht')}${block('drinks', 'Drinks', 'eiskalt')}</div>
  </div>
  <div class="fuss mono"><span><b>Allergene</b> &amp; Produktinfos bei unserem Team</span><span>Preise in Euro inkl. MwSt.</span></div>`;

/* ---------- Glut ---------- */
const glut = [];
function glutBauen(fx, breite, anzahl) {
  for (let k = 0; k < anzahl; k++) {
    const e = document.createElement('div'); e.className = 'glut';
    const sz = 5 + rnd() * 11;
    e.style.width = e.style.height = sz.toFixed(1) + 'px';
    fx.appendChild(e);
    glut.push({ e, x: rnd() * breite, d: [5, 6, 10, 15][k % 4], o: rnd(), h: 800 + rnd() * 1300, s: (rnd() - .5) * 260, a: .35 + rnd() * .6 });
  }
}
glutBauen($('fxw'), 3240, 54);
const fxk = document.createElement('div'); fxk.className = 'fx'; $('karte').appendChild(fxk); glutBauen(fxk, 1080, 10);
const glutWand = glut.slice(0, 54);

/* ---------- Ablauf ---------- */
const FEST = q.has('fest');
const film = $('film'), ftl = $('ftl'), ftr = $('ftr'), rand = $('rand'), lauf = $('lauf'), puls = $('puls');

window.renderAt = function (t) {
  t = ((t % LOOP) + LOOP) % LOOP;

  /* Film: sichtbar 0 bis 12 s, blendet danach aus und kurz vor Schleifenende mit Bild 1 wieder ein */
  const fa = t < FILM - .3 ? 1 : t < FILM + .5 ? 1 - weich(rampe(t, FILM - .3, FILM + .2)) : weich(rampe(t, LOOP - .6, LOOP));
  film.style.opacity = fa;
  film.style.visibility = fa > 0 ? 'visible' : 'hidden';
  const tf = t < FILM + .5 ? Math.min(t, FILM - 1 / FPS) : 0;
  filmBild(tf);
  /* Zoom: der Burger steht am Anfang und Ende ganz groß über die Wand, in der Mitte ist Platz für die Schichten */
  const nah = 1.3, zz = t > FILM + .5 ? 0 : weich(rampe(t, .2, 2.6)) * (1 - weich(rampe(t, 9.6, 11.8)));
  bild.style.transform = `scale(${(nah - (nah - 1) * zz).toFixed(4)})`;
  /* Texte links und rechts, solange die Schichten offen sind */
  const txt = rampe(t, 2.4, 3.0) * (1 - rampe(t, 9.0, 9.6));
  rand.style.opacity = txt;
  ftl.style.opacity = aus(rampe(t, 2.4, 3.2)) * (1 - rampe(t, 9.0, 9.6));
  ftl.style.transform = `translateX(${(-60 * (1 - aus(rampe(t, 2.4, 3.4)))).toFixed(1)}px)`;
  ftr.style.opacity = 1 - rampe(t, 9.0, 9.6);
  zutLi.forEach((li, k) => {
    const a = aus(rampe(t, 3.0 + k * .55, 3.7 + k * .55));
    li.style.opacity = a; li.style.transform = `translateX(${(70 * (1 - a)).toFixed(1)}px)`;
  });
  const pa = aus(rampe(t, 6.0, 6.8));
  const fp = $('fpreis'); fp.style.opacity = pa; fp.style.transform = `translateY(${(40 * (1 - pa)).toFixed(1)}px)`;
  ftr.querySelector('.lab').style.opacity = rampe(t, 2.8, 3.3);

  /* Kategorien: 12 bis 30 s, je Monitor leicht versetzt */
  const tk = t - FILM - .15;
  katEl.forEach((k, n) => {
    const v = n * .14;
    const ein = aus(rampe(tk, v, v + .9)), raus = 1 - weich(rampe(t, LOOP - 1.1, LOOP - .55));
    k.el.style.opacity = tk < 0 ? 0 : Math.min(ein, raus);
    k.el.style.visibility = tk < 0 ? 'hidden' : 'visible';
    k.kopf.forEach((el, j) => { el.style.transform = `translateY(${(70 * (1 - aus(rampe(tk, v + j * .12, v + 1 + j * .12)))).toFixed(1)}px)`; });
    k.gl.style.backgroundPosition = `${(120 - 140 * rampe(tk, v + 1.2, v + 3.0)).toFixed(1)}% 0`;
    const tt = Math.max(0, tk - v), akt = Math.min(2, Math.floor(tt / WECHSEL)), u = tt - akt * WECHSEL;
    k.p.forEach((p, j) => {
      let o = 0, x = 0, s = 1;
      if (j === akt) {
        const a = aus(rampe(u, 0, .8)), b = akt < 2 ? weich(rampe(u, WECHSEL - .5, WECHSEL)) : 0;
        o = a * (1 - b); x = 90 * (1 - a) - 90 * b; s = .94 + .06 * a + .012 * u;
      }
      p.style.opacity = o; p.style.visibility = o > 0 ? 'visible' : 'hidden';
      p.style.transform = `translateX(${x.toFixed(1)}px)`;
      k.ph[j].style.transform = `translateY(${(-9 * Math.sin(u * Math.PI * 2 / 6)).toFixed(1)}px) scale(${s.toFixed(4)})`;
    });
    k.pill.forEach((pl, j) => {
      const f = j < akt ? 1 : j === akt ? rampe(u, 0, WECHSEL) : 0;
      pl.firstElementChild.style.transform = `scaleX(${f.toFixed(4)})`;
      pl.firstElementChild.style.opacity = j === akt ? 1 : j < akt ? .28 : 0;
      pl.lastElementChild.style.color = j === akt && f > .45 ? '#0b0a09' : '';
    });
  });

  /* Glut: Perioden teilen die Schleife, darum nahtlos. Auf der Wand nur während der Kategorien. */
  const gw = klemm(Math.min(rampe(tk, .2, 1.4), 1 - rampe(t, LOOP - 1.1, LOOP - .55)));
  glut.forEach((g, n) => {
    const p = ((t / g.d + g.o) % 1 + 1) % 1;
    const o = (p < .08 ? p / .08 : p > .7 ? (1 - p) / .3 : 1) * g.a * (n < glutWand.length ? gw : .7);
    g.e.style.opacity = o.toFixed(3);
    g.e.style.transform = `translate(${(g.x + g.s * p).toFixed(1)}px,${(1940 - g.h * p).toFixed(1)}px)`;
  });

  /* Karte: nur leise Bewegung */
  const lp = (t % 10) / 10;
  lauf.style.transform = `translateX(${(-340 + 1500 * klemm(lp / .22)).toFixed(1)}px)`;
  puls.style.opacity = (.35 + .65 * (.5 + .5 * Math.cos(t * Math.PI))).toFixed(3);
};
window.bereit = () => wartet;
window.WALL = { LOOP, FILM, FPS, BILDER };

/* ---------- Start ---------- */
function passen() {
  if (EXPORT) return;
  const s = Math.min(innerWidth / 4320, innerHeight / 1920);
  const b = $('buehne');
  b.style.transform = `translate(${((innerWidth - 4320 * s) / 2).toFixed(1)}px,${((innerHeight - 1920 * s) / 2).toFixed(1)}px) scale(${s})`;
}
addEventListener('resize', passen); passen();
Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => {}))]).then(() => {
  const t0 = +(q.get('t') || 0);
  window.renderAt(t0);
  document.body.classList.add('bereit');
  if (EXPORT || FEST) return;
  const start = performance.now() - t0 * 1000;
  (function tick() { window.renderAt((performance.now() - start) / 1000); requestAnimationFrame(tick); })();
});
})();
