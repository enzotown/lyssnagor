/* Lyssna och gör — Kotten säger vad barnet ska göra.
   Barnet lyssnar på en muntlig instruktion ("Lägg den blå kuben i lådan") och gör den:
   drar rätt sak till rätt låda eller korg. Två saker i samma instruktion på slutet
   (arbetsminne). Ingen förlust, ingen tidspress: fel svar ger ett vänligt "igen" och
   instruktionen läses upp på nytt.
   Tränar: att lyssna och följa en muntlig instruktion, färg och form, rumsord (i),
   och att hålla två saker i minnet samtidigt. */
'use strict';

/* Skolappars kodsnutt: rapportera omgångar */
function skolStart() { try { window.skolappar?.event('round_start'); } catch (e) {} }
function skolKlar(pct) { try { window.skolappar?.event('round_done', Math.max(0, Math.min(100, Math.round(pct)))); } catch (e) {} }
function skolNiva(n) { try { window.skolappar?.event('level', Math.max(1, Math.min(50, Math.round(n)))); } catch (e) {} }

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

/* ---------------- palett ---------------- */
const COL = {
  wall: '#f7e8d2', wallD: '#e7d0ae', wallL: '#fdf3e2',
  floor: '#dcbe91', floorD: '#c2a175', floorL: '#ecd3a9',
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3',
  wood: '#b57b45', woodD: '#8a5a2f', woodDD: '#6b4423', woodL: '#d3a068',
  straw: '#e8c98a', strawD: '#c19b57', strawL: '#f4e0b4',
  mint: '#7bcbb6', mintD: '#4fae94',
  star: '#f7c948', starD: '#dfa616',
  blue: '#5b9bd5', red: '#e2685f', yellow: '#f2c14e', green: '#6bbf59',
  blueD: '#3f7cb4', redD: '#c14b43', yellowD: '#cfa32f', greenD: '#4f9a41',
  blueL: '#9cc6eb', redL: '#f0968e', yellowL: '#f9dd93', greenL: '#a6dc9a'
};

/* färger och former — namnen är de barnet hör */
const COLORER = {
  bla: { adj: 'blå', hex: COL.blue, mork: COL.blueD, ljus: COL.blueL },
  rod: { adj: 'röda', hex: COL.red, mork: COL.redD, ljus: COL.redL },
  gul: { adj: 'gula', hex: COL.yellow, mork: COL.yellowD, ljus: COL.yellowL },
  gron: { adj: 'gröna', hex: COL.green, mork: COL.greenD, ljus: COL.greenL }
};
const FORMER = {
  kub: { namn: 'kuben' },
  boll: { namn: 'bollen' },
  stjarna: { namn: 'stjärnan' },
  triangel: { namn: 'triangeln' }
};
const BOXNAMN = { lada: 'lådan', korg: 'korgen' };

const RUNDOR = 6;                          // stjärnor att samla
const ANTAL = [2, 3, 3, 4, 4, 4];          // saker på hyllan per runda
const UPPG = [1, 1, 1, 1, 2, 2];           // saker att lägga per runda

/* ---------------- hjälp ---------------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function rr(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(cx, cy, rx, ry, col) {
  ctx.beginPath(); ctx.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
}
function ci(cx, cy, r, col) {
  ctx.beginPath(); ctx.arc(cx, cy, Math.abs(r), 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
}
function starP(cx, cy, r, col, col2) {
  ctx.save(); ctx.translate(cx, cy); ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.46 : r;
    i ? ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.14); ctx.strokeStyle = col2 || col; ctx.stroke();
  ctx.restore();
}
function font(size, weight) {
  ctx.font = (weight || 'bold') + ' ' + Math.round(size) + 'px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
}
function text(str, x, y, size, col, align, weight) {
  font(size, weight);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col;
  ctx.fillText(str, x, y);
}
function mw(str, size, weight) { font(size, weight); return ctx.measureText(str).width; }
function shuffle(a) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = b[i]; b[i] = b[j]; b[j] = t; }
  return b;
}
/* lägger texten på högst två rader och krymper tills den ryms */
function wrapTo(str, x0, x1, cy, sizeMax) {
  const maxW = x1 - x0;
  let fs = sizeMax, rader = [];
  while (fs > 12) {
    font(fs); rader = [];
    let rad = '';
    str.split(' ').forEach(w => {
      const prov = rad ? rad + ' ' + w : w;
      if (ctx.measureText(prov).width > maxW && rad) { rader.push(rad); rad = w; }
      else rad = prov;
    });
    if (rad) rader.push(rad);
    if (rader.length <= 2 && rader.every(l => ctx.measureText(l).width <= maxW)) break;
    fs -= 1;
  }
  const lh = fs * 1.24;
  rader.forEach((l, i) => text(l, (x0 + x1) / 2, cy + (i - (rader.length - 1) / 2) * lh, fs, COL.ink, 'center'));
  return rader.length;
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = audio(); if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol || 0.05, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const sfx = {
  lyft: () => tone(520, 0.09, 'sine', 0.035),
  lagg: () => { [660, 880, 1175].forEach((f, i) => tone(f, 0.15, 'triangle', 0.05, i * 0.055)); },
  ratt: () => { [784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.14, 'triangle', 0.05, i * 0.05)); },
  fel: () => { tone(400, 0.14, 'sine', 0.035, 0, 300); tone(300, 0.16, 'sine', 0.03, 0.13, 220); },
  win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, i * 0.12)); }
};

/* ---------------- röst ---------------- */
let voice = null, voiceTried = false;
function speak(str) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}

/* ---------------- spara ---------------- */
function loadSaved() {
  try { G.klarade = parseInt(localStorage.getItem('lyssnagor-klarade') || '0', 10) || 0; }
  catch (e) { G.klarade = 0; }
}
function saveSaved() {
  try { localStorage.setItem('lyssnagor-klarade', String(G.klarade)); } catch (e) { }
}

/* ---------------- layout ---------------- */
const L = {
  pad: 0, topH: 0, landscape: true, objR: 52, shelfY: 0, shelfBoardY: 0,
  shelfLeft: 0, shelfRight: 0, kottenS: 110, kottenX: 0, kottenFeet: 0,
  card: { x: 0, y: 0, w: 0, h: 0 }, repBtn: null, home: null, starBox: null,
  boxar: [], play: null, igen: null, tack: null, mic: null
};
function layout() {
  const pad = Math.max(8, Math.min(W, H) * 0.026);
  L.pad = pad;
  L.topH = clamp(H * 0.105, 54, 96);
  L.landscape = W >= H;

  const hr = clamp(L.topH * 0.26, 18, 30);
  L.home = { x: W - pad - hr, y: L.topH / 2, r: hr };
  L.starBox = { x: W - pad - hr * 2 - 16, y: L.topH / 2 };

  /* instruktionskortet högst upp */
  const rp = clamp(Math.min(W, H) * 0.055, 26, 46);
  L.card = { x: pad, y: L.topH + 4, w: W - pad * 2 - (rp * 2 + 16), h: clamp(H * 0.125, 56, 106) };
  L.repBtn = { x: W - pad - rp, y: L.card.y + L.card.h / 2, r: rp };

  /* hyllan och golvet */
  L.objR = clamp(Math.min(W, H) * 0.068, 30, 58);
  const boxH = clamp(H * 0.235, 130, 230);
  const boxY = H - pad - boxH;
  L.boxH = boxH;
  L.floorY = L.card.y + L.card.h + (boxY - (L.card.y + L.card.h)) * 0.62;
  L.shelfBoardY = L.floorY;
  L.shelfY = L.floorY - L.objR * 0.96;
  L.kottenS = clamp(Math.min(W, H) * 0.155, 52, 130);
  L.kottenX = pad + L.kottenS * 0.58;
  L.kottenFeet = L.floorY;
  L.shelfLeft = L.kottenX + L.kottenS * 0.74;
  L.shelfRight = W - pad;

  /* lådan och korgen */
  const gap = clamp(W * 0.045, 12, 56);
  const bw = (W - pad * 2 - gap) / 2;
  L.boxar = [
    { id: 'lada', x: pad, y: boxY, w: bw, h: boxH },
    { id: 'korg', x: pad + bw + gap, y: boxY, w: bw, h: boxH }
  ];

  /* knappar — under hyllan och ovanför lådorna */
  const cr = clamp(Math.min(W, H) * 0.068, 36, 58);
  L.play = { x: W / 2, y: boxY - 62 - cr, r: cr };
  L.igen = { x: W / 2, y: boxY - 62 - cr, r: cr };
  const mr = clamp(Math.min(W, H) * 0.062, 32, 52);
  L.mic = { x: W / 2 - mr * 1.35, y: H * 0.42, r: mr };
  L.tack = { x: W / 2 + mr * 1.35, y: H * 0.42, r: mr };
}

/* ---------------- speltillstånd ---------------- */
const G = {
  screen: 'intro',                 // intro | spel | klar
  phase: 'lyssna',                 // lyssna | spel | ratt | fel
  runda: 0, objs: [], tasks: [], stars: 0,
  lastP: null, drag: null, wait: 0, idle: 0, hint: 0, fel: 0,
  bubble: null, sparks: [], confetti: [], klarade: 0,
  instruktion: '', items: { lada: [], korg: [] },
  talat: 0, t: 0, last: 0, hits_ui: [], micLyssnar: false, sagtTack: false
};

let W = 0, H = 0, DPR = 1;

/* ---------------- innehåll ---------------- */
function byggRunda(i) {
  const n = ANTAL[i], uppg = UPPG[i];
  const colKeys = shuffle(Object.keys(COLORER)).slice(0, n);
  const formKeys = shuffle(Object.keys(FORMER)).slice(0, n);
  G.objs = colKeys.map((c, k) => ({
    id: 'o' + k, col: c, form: formKeys[k], done: false,
    x: 0, y: 0, homeX: 0, homeY: 0, tw: null, shake: 0
  }));
  G.items = { lada: [], korg: [] };
  const val = shuffle(G.objs.map((o, k) => k)).slice(0, uppg);
  const boxOrd = shuffle(['lada', 'korg']);
  G.tasks = val.map((k, t) => ({
    obj: G.objs[k],
    box: uppg === 2 ? boxOrd[t] : (Math.random() < 0.5 ? 'lada' : 'korg'),
    klar: false
  }));
  G.instruktion = uppgiftsText();
  placeHome();
}
function objNamn(o) { return 'den ' + COLORER[o.col].adj + ' ' + FORMER[o.form].namn; }
function uppgiftsText() {
  const t = G.tasks;
  if (t.length === 1) return 'Lägg ' + objNamn(t[0].obj) + ' i ' + BOXNAMN[t[0].box] + '.';
  return 'Lägg ' + objNamn(t[0].obj) + ' i ' + BOXNAMN[t[0].box] + ' och ' +
    objNamn(t[1].obj) + ' i ' + BOXNAMN[t[1].box] + '.';
}
function placeHome() {
  const n = G.objs.length;
  if (!n) return;
  const rowW = Math.min(L.shelfRight - L.shelfLeft - L.objR * 1.2, n * L.objR * 3.05);
  const cx = (L.shelfLeft + L.shelfRight) / 2;
  G.objs.forEach((o, k) => {
    o.homeX = n > 1 ? cx - rowW / 2 + rowW * k / (n - 1) : cx;
    o.homeY = L.shelfY;
    if (!o.done && !o.tw) { o.x = o.homeX; o.y = o.homeY; }
  });
}
function boxById(id) { return L.boxar.find(b => b.id === id); }

/* ---------------- lådan och korgen ---------------- */
/* Bakstycket (öppningen) ritas först, sedan sakerna i lådan, sedan framsidan —
   så ligger en sak som lagts i lådan bakom framkanten i stället för ovanpå. */
function drawBoxBack(b) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  /* öppningen ritas som en trapets (bredare upptill) med ljus bakkant och mörk insida —
     då läser ögat det som ett hål och inte som ett lock. */
  const insida = b.id === 'lada' ? COL.woodDD : '#7d5c22';
  const insidaLjus = b.id === 'lada' ? '#6b4423' : '#8f6a2a';
  const bakkant = b.id === 'lada' ? COL.woodL : COL.strawL;
  const k = b.id === 'lada' ? 0.05 : 0.07;
  const g = ctx.createLinearGradient(0, y, 0, y + h * 0.46);
  g.addColorStop(0, insidaLjus); g.addColorStop(1, insida);
  ctx.beginPath();
  ctx.moveTo(x + w * k, y);
  ctx.lineTo(x + w * (1 - k), y);
  ctx.lineTo(x + w * (1 - k - 0.08), y + h * 0.46);
  ctx.lineTo(x + w * (k + 0.08), y + h * 0.46);
  ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  /* bakkanten (bortre kanten) */
  ctx.beginPath();
  ctx.moveTo(x + w * k, y + h * 0.012); ctx.lineTo(x + w * (1 - k), y + h * 0.012);
  ctx.strokeStyle = bakkant; ctx.lineWidth = Math.max(4, w * 0.011); ctx.stroke();
}
function drawLadaFront(b) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  const g = ctx.createLinearGradient(0, y + h * 0.42, 0, y + h);
  g.addColorStop(0, COL.woodL); g.addColorStop(1, COL.wood);
  rr(x, y + h * 0.42, w, h * 0.58, 14);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = COL.woodD; ctx.lineWidth = Math.max(3, w * 0.008); ctx.stroke();
  ctx.strokeStyle = 'rgba(107,68,35,.42)'; ctx.lineWidth = Math.max(2, w * 0.005);
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + w * i / 4, y + h * 0.50); ctx.lineTo(x + w * i / 4, y + h * 0.96); ctx.stroke();
  }
  /* framkanten — saker i lådan står ovanför den */
  ctx.beginPath();
  ctx.moveTo(x + w * 0.02, y + h * 0.44); ctx.lineTo(x + w * 0.98, y + h * 0.44);
  ctx.strokeStyle = COL.woodDD; ctx.lineWidth = Math.max(6, w * 0.016); ctx.stroke();
  const pw = Math.min(w * 0.62, 260), ph = clamp(h * 0.19, 30, 52);
  rr(x + w / 2 - pw / 2, y + h * 0.62, pw, ph, ph * 0.35);
  ctx.fillStyle = 'rgba(255,250,243,.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(107,68,35,.5)'; ctx.lineWidth = 2; ctx.stroke();
  text('LÅDAN', x + w / 2, y + h * 0.62 + ph / 2, clamp(ph * 0.52, 13, 24), COL.woodDD);
}
function drawKorgFront(b) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  const g = ctx.createLinearGradient(0, y + h * 0.42, 0, y + h);
  g.addColorStop(0, COL.strawL); g.addColorStop(1, COL.straw);
  rr(x, y + h * 0.42, w, h * 0.58, 18);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = COL.strawD; ctx.lineWidth = Math.max(3, w * 0.008); ctx.stroke();
  ctx.save();
  rr(x, y + h * 0.42, w, h * 0.58, 18); ctx.clip();
  ctx.strokeStyle = 'rgba(193,155,87,.55)'; ctx.lineWidth = Math.max(2, w * 0.004);
  const st = clamp(h * 0.10, 12, 26);
  for (let i = 1; i * st < h; i++) {
    ctx.beginPath(); ctx.moveTo(x, y + h * 0.42 + i * st); ctx.lineTo(x + w, y + h * 0.42 + i * st); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(193,155,87,.35)';
  const sv = clamp(w * 0.055, 14, 30);
  for (let i = 1; i * sv < w; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * sv, y); ctx.lineTo(x + i * sv, y + h); ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x + w * 0.03, y + h * 0.44); ctx.lineTo(x + w * 0.97, y + h * 0.44);
  ctx.strokeStyle = COL.strawD; ctx.lineWidth = Math.max(7, w * 0.020); ctx.stroke();
  const pw = Math.min(w * 0.62, 260), ph = clamp(h * 0.19, 30, 52);
  rr(x + w / 2 - pw / 2, y + h * 0.62, pw, ph, ph * 0.35);
  ctx.fillStyle = 'rgba(255,250,243,.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(193,155,87,.6)'; ctx.lineWidth = 2; ctx.stroke();
  text('KORGEN', x + w / 2, y + h * 0.62 + ph / 2, clamp(ph * 0.52, 13, 24), COL.woodD);
}

/* ---------------- former ---------------- */
function drawForm(form, cx, cy, r, col, mork, ljus) {
  ctx.save(); ctx.translate(cx, cy);
  if (form === 'kub') {
    const s = r * 1.6;
    // a cube: front, top and right side, so it looks like a block and not a flat square
    ctx.translate(-s * 0.15, s * 0.14);
    ctx.beginPath();
    ctx.moveTo(s / 2, -s / 2); ctx.lineTo(s * 0.80, -s * 0.78);
    ctx.lineTo(s * 0.80, s * 0.22); ctx.lineTo(s / 2, s / 2);
    ctx.closePath(); ctx.fillStyle = mork; ctx.fill();
    ctx.strokeStyle = mork; ctx.lineWidth = Math.max(1.5, r * 0.07); ctx.stroke();
    rr(-s / 2, -s / 2, s, s, s * 0.04);
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = mork; ctx.lineWidth = Math.max(2, r * 0.10); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s / 2, -s / 2); ctx.lineTo(-s * 0.20, -s * 0.78);
    ctx.lineTo(s * 0.80, -s * 0.78); ctx.lineTo(s / 2, -s / 2);
    ctx.closePath(); ctx.fillStyle = ljus; ctx.fill();
    ctx.strokeStyle = mork; ctx.lineWidth = Math.max(1.5, r * 0.07); ctx.stroke();
    rr(-s * 0.30, -s * 0.28, s * 0.20, s * 0.20, s * 0.05);
    ctx.fillStyle = 'rgba(255,255,255,.42)'; ctx.fill();
  } else if (form === 'boll') {
    ci(0, 0, r, col);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = mork; ctx.lineWidth = Math.max(2, r * 0.10); ctx.stroke();
    ci(-r * 0.30, -r * 0.34, r * 0.22, 'rgba(255,255,255,.55)');
  } else if (form === 'stjarna') {
    starP(0, 0, r * 1.08, col, mork);
    ci(-r * 0.16, -r * 0.22, r * 0.10, 'rgba(255,255,255,.45)');
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.12); ctx.lineTo(r * 1.02, r * 0.82); ctx.lineTo(-r * 1.02, r * 0.82);
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = mork; ctx.lineWidth = Math.max(2, r * 0.10); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, r * 0.34); ctx.lineTo(0, -r * 0.30); ctx.lineTo(r * 0.42, r * 0.34);
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = Math.max(2, r * 0.09); ctx.stroke();
  }
  ctx.restore();
}

/* ---------------- rummet ---------------- */
function drawRoom() {
  const g = ctx.createLinearGradient(0, 0, 0, L.floorY);
  g.addColorStop(0, COL.wallL); g.addColorStop(1, COL.wall);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, L.floorY);
  /* golvet */
  const fg = ctx.createLinearGradient(0, L.floorY, 0, H);
  fg.addColorStop(0, COL.floorL); fg.addColorStop(1, COL.floor);
  ctx.fillStyle = fg;
  rr(-20, L.floorY, W + 40, H - L.floorY + 40, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(138,90,47,.22)'; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const y = L.floorY + (H - L.floorY) * (i + 1) / 9;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
}
function drawShelf() {
  const th = clamp(L.objR * 0.30, 10, 20);
  /* skugga på väggen */
  el((L.pad + L.shelfRight) / 2, L.shelfBoardY + th * 0.9, (L.shelfRight - L.pad) / 2, th * 0.7, 'rgba(138,90,47,.16)');
  rr(L.pad - 4, L.shelfBoardY, L.shelfRight - L.pad + 8, th, th * 0.35);
  const g = ctx.createLinearGradient(0, L.shelfBoardY, 0, L.shelfBoardY + th);
  g.addColorStop(0, COL.woodL); g.addColorStop(1, COL.wood);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = COL.woodD; ctx.lineWidth = 2; ctx.stroke();
}

/* ---------------- saker och lådor ---------------- */
function drawSak(o) {
  if (o.tw) {                                   // flyger in i lådan
    const k = clamp(o.tw.t / o.tw.dur, 0, 1);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    o.x = o.tw.fx + (o.tw.tx - o.tw.fx) * e;
    o.y = o.tw.fy + (o.tw.ty - o.tw.fy) * e;
    if (k >= 1) { o.tw = null; }
  }
  if (o.shake > 0) o.shake -= 1 / 60;
  const r = o.done ? Math.min(L.objR * 0.62, L.boxH * 0.145) : L.objR;
  let x = o.x, y = o.y;
  if (o.shake > 0 && !o.tw) x += Math.sin(o.shake * 40) * r * 0.16;
  const c = COLORER[o.col];
  /* glöd när barnet behöver hjälp */
  const arMal = G.hint >= 2 && G.tasks.some(t => t.obj === o && !t.klar);
  if (arMal) {
    const p = 1 + 0.06 * Math.sin(G.t * 6);
    ctx.beginPath(); ctx.arc(x, y, r * 1.55 * p, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,209,102,.85)'; ctx.lineWidth = Math.max(4, r * 0.12); ctx.stroke();
  }
  if (!o.done) el(x, y + r * 0.92, r * 0.85, r * 0.20, 'rgba(107,68,35,.20)');
  drawForm(o.form, x, y, r, c.hex, c.mork, c.ljus);
}
function drawBoxGlow(b) {
  if (G.hint < 2 || G.screen !== 'spel') return;
  const arMal = G.tasks.some(t => !t.klar && t.box === b.id);
  if (!arMal) return;
  const p = 1 + 0.04 * Math.sin(G.t * 6);
  rr(b.x - 8 * p, b.y - 8 * p, b.w + 16 * p, b.h + 16 * p, 20);
  ctx.strokeStyle = 'rgba(255,209,102,.85)'; ctx.lineWidth = 5; ctx.stroke();
}

/* ---------------- Kotten ---------------- */
function drawKotten(wave) {
  const s = L.kottenS;
  const bob = Math.sin(G.t * 2.6) * s * 0.012;
  el(L.kottenX, L.kottenFeet + s * 0.04, s * 0.30, s * 0.08, 'rgba(107,68,35,.22)');
  KOTTEN.drawAtFeet(ctx, L.kottenX, L.kottenFeet + bob, s, { wave: wave });
}

/* ---------------- bubbla ---------------- */
function say(str, sec) { G.bubble = { text: str, t: sec || 2.0 }; }
function drawBubble() {
  if (!G.bubble || G.bubble.t <= 0) return;
  const b = G.bubble;
  const fs = clamp(Math.min(W, H) * 0.030, 12, 20);
  const tw = Math.min(W - 20, mw(b.text, fs) + 34);
  /* på slutskärmen står meddelandet där hjälpraden står, så det aldrig hamnar
     ovanpå mikrofon- och TACK-knapparna */
  const slut = G.screen === 'klar';
  const x = slut ? clamp(W / 2 - tw / 2, 8, W - tw - 8) : clamp(L.kottenX - tw / 2, 8, W - tw - 8);
  const y = slut ? H * 0.335 - fs * 1.6 : L.kottenFeet - L.kottenS * 0.92 - fs * 1.1;
  const a = clamp(b.t / 0.35, 0, 1);
  ctx.save(); ctx.globalAlpha = a;
  rr(x, y, tw, fs * 2.1, fs * 0.95);
  ctx.fillStyle = 'rgba(255,250,243,.97)'; ctx.fill();
  ctx.strokeStyle = 'rgba(63,58,52,.16)'; ctx.lineWidth = 2; ctx.stroke();
  if (!slut) {
    ctx.beginPath();
    ctx.moveTo(L.kottenX - 10, y + fs * 2.1); ctx.lineTo(L.kottenX, y + fs * 2.6); ctx.lineTo(L.kottenX + 10, y + fs * 2.1);
    ctx.closePath(); ctx.fillStyle = 'rgba(255,250,243,.97)'; ctx.fill();
  }
  text(b.text, x + tw / 2, y + fs * 1.05, fs, COL.ink, 'center');
  ctx.restore();
}

/* ---------------- partiklar ---------------- */
function drawParticles() {
  G.sparks.forEach(p => {
    ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1);
    if (p.star) starP(p.x, p.y, p.r, COL.star, COL.starD);
    else ci(p.x, p.y, p.r * 0.6, p.col || COL.cream);
    ctx.globalAlpha = 1;
  });
  /* konfettin hålls utanför Kottens hörn (80×80 uppe till vänster) */
  ctx.save();
  ctx.beginPath(); ctx.rect(84, 0, Math.max(0, W - 84), H); ctx.clip();
  G.confetti.forEach(p => {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.globalAlpha = clamp(p.life - p.t, 0, 1);
    ctx.fillStyle = p.col;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore(); ctx.globalAlpha = 1;
  });
  ctx.restore();
}
function burst(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 70 + Math.random() * 200;
    G.sparks.push({
      x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      r: 6 + Math.random() * 8, life: 1.0, t: 0, star: i % 3 === 0, col: COL.star
    });
  }
}
function confetti() {
  const cols = [COL.mint, COL.star, COL.green, COL.red, COL.blue, COL.yellow];
  for (let i = 0; i < 70; i++) {
    G.confetti.push({
      x: Math.random() * W, y: -20 - Math.random() * H * 0.4,
      vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 90,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 5,
      w: 6 + Math.random() * 8, h: 8 + Math.random() * 10,
      col: cols[i % cols.length], life: 4, t: 0
    });
  }
}

/* ---------------- ikoner ---------------- */
function drawHogtalare(cx, cy, r, col) {
  ctx.fillStyle = col;
  rr(cx - r * 0.82, cy - r * 0.34, r * 0.46, r * 0.68, r * 0.12); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.38, cy - r * 0.36); ctx.lineTo(cx + r * 0.10, cy - r * 0.86);
  ctx.lineTo(cx + r * 0.10, cy + r * 0.86); ctx.lineTo(cx - r * 0.38, cy + r * 0.36);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(2.5, r * 0.16); ctx.lineCap = 'round';
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath(); ctx.arc(cx + r * 0.16, cy, r * (0.34 + i * 0.34), -0.9, 0.9); ctx.stroke();
  }
  ctx.lineCap = 'butt';
}
function drawMic(cx, cy, r) {
  ctx.fillStyle = '#fff';
  rr(cx - r * 0.20, cy - r * 0.52, r * 0.40, r * 0.66, r * 0.20); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(3, r * 0.11); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.02, r * 0.34, 0.25, Math.PI - 0.25, false); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy + r * 0.34); ctx.lineTo(cx, cy + r * 0.60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - r * 0.20, cy + r * 0.62); ctx.lineTo(cx + r * 0.20, cy + r * 0.62); ctx.stroke();
  ctx.lineCap = 'butt';
}
function drawCheck(cx, cy, r) {
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(4, r * 0.20); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.38, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.08, cy + r * 0.34);
  ctx.lineTo(cx + r * 0.42, cy - r * 0.34);
  ctx.stroke(); ctx.lineCap = 'butt';
}

/* ---------------- skärmar ---------------- */
function frame(now) {
  const dt = Math.min(0.05, (now - (G.last || now)) / 1000);
  G.last = now;
  G.t += dt;
  if (G.bubble) { G.bubble.t -= dt; if (G.bubble.t <= 0) G.bubble = null; }
  update(dt);

  ctx.fillStyle = COL.wall;
  ctx.fillRect(0, 0, W, H);
  G.hits_ui = [];

  drawRoom();
  drawShelf();
  if (G.screen !== 'intro') drawKotten(0.10);

  if (G.screen === 'spel') {
    L.boxar.forEach(b => drawBoxGlow(b));
    L.boxar.forEach(b => drawBoxBack(b));          // öppningen
    G.objs.filter(o => o.done).forEach(drawSak);   // sakerna ligger i lådan …
    L.boxar.forEach(b => {                        // … och framsidan läggs över
      if (b.id === 'lada') drawLadaFront(b); else drawKorgFront(b);
    });
    G.objs.filter(o => !o.done).forEach(drawSak);
    if (G.drag) {
      const o = G.drag.o;
      ctx.save(); ctx.globalAlpha = 0.35;
      drawForm(o.form, L.lastP ? L.lastP.x : o.x, L.lastP ? L.lastP.y : o.y, L.objR * 1.15, COLORER[o.col].hex, COLORER[o.col].mork, COLORER[o.col].ljus);
      ctx.restore();
      drawSak(o);
    }
    drawKort();
  } else {
    L.boxar.forEach(b => drawBoxBack(b));
    L.boxar.forEach(b => { if (b.id === 'lada') drawLadaFront(b); else drawKorgFront(b); });
  }

  if (G.screen === 'intro') drawIntro();
  else if (G.screen === 'klar') drawKlar();
  else drawSpelHud();

  drawHeader();
  drawBubble();
  drawParticles();
}

function drawHeader() {
  /* Kottens hörn (80×80 uppe till vänster) ska vara tomt: rubriken börjar till höger
     om rutan och krymper bara om den annars skulle nå stjärnraden. */
  const x0 = 84;
  const sr = clamp(L.topH * 0.13, 9, 15), gap = sr * 2.5;
  const starLeft = L.starBox.x - (RUNDOR - 1) * gap - sr;
  const maxW = Math.max(40, starLeft - 10 - x0);
  let size = clamp(L.topH * 0.34, 13, 28);
  while (mw('Lyssna och gör', size) > maxW && size > 12) size--;
  /* får namnet inte plats (smal telefon) står det bara på startskärmen */
  if (mw('Lyssna och gör', size) <= maxW) text('Lyssna och gör', x0, L.topH / 2, size, COL.ink, 'left');
  for (let i = 0; i < RUNDOR; i++) {
    const x = L.starBox.x - (RUNDOR - 1 - i) * gap;
    if (i < G.stars) starP(x, L.starBox.y, sr, COL.star, COL.starD);
    else {
      ci(x, L.starBox.y, sr * 0.82, 'rgba(255,250,243,.8)');
      ctx.beginPath(); ctx.arc(x, L.starBox.y, sr * 0.82, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(63,58,52,.22)'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  const h = L.home;
  ci(h.x, h.y, h.r, 'rgba(255,250,243,.9)');
  ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(63,58,52,.18)'; ctx.lineWidth = 2; ctx.stroke();
  const s = h.r;
  ctx.fillStyle = COL.ink;
  ctx.beginPath();
  ctx.moveTo(h.x - s * 0.52, h.y + s * 0.02); ctx.lineTo(h.x, h.y - s * 0.45); ctx.lineTo(h.x + s * 0.52, h.y + s * 0.02);
  ctx.closePath(); ctx.fill();
  rr(h.x - s * 0.36, h.y - s * 0.02, s * 0.72, s * 0.46, s * 0.08); ctx.fill();
  G.hits_ui.push({ id: 'hem', x: h.x, y: h.y, w: h.r * 2.6, h: h.r * 2.6 });
}

function drawKort() {
  const c = L.card;
  rr(c.x, c.y, c.w, c.h, 16);
  ctx.fillStyle = 'rgba(255,250,243,.97)'; ctx.fill();
  ctx.strokeStyle = 'rgba(63,58,52,.14)'; ctx.lineWidth = 2; ctx.stroke();
  const ir = clamp(c.h * 0.21, 12, 22);
  const ix = c.x + ir * 2.0;
  drawHogtalare(ix, c.y + c.h / 2, ir, COL.mintD);
  wrapTo(G.instruktion, ix + ir * 1.8, c.x + c.w - 14, c.y + c.h / 2, clamp(Math.min(W, H) * 0.038, 15, 27));

  /* upprepa-knappen */
  const b = L.repBtn;
  el(b.x, b.y + b.r * 0.16, b.r * 0.95, b.r * 0.22, 'rgba(107,68,35,.14)');
  ci(b.x, b.y, b.r, COL.mintD);
  ci(b.x, b.y, b.r * 0.92, COL.mint);
  drawHogtalare(b.x, b.y, b.r * 0.5, '#fff');
  G.hits_ui.push({ id: 'rep', x: b.x, y: b.y, w: b.r * 2.4, h: b.r * 2.4 });
}

function drawSpelHud() {
  /* inga extra markeringar på spelplanen: stjärnraden i sidhuvudet visar hur långt
     barnet kommit, och instruktionskortet vad som återstår. */
}

function drawBigButton(b, id, col, colD, icon) {
  el(b.x, b.y + b.r * 0.16, b.r * 0.95, b.r * 0.22, 'rgba(107,68,35,.14)');
  ci(b.x, b.y, b.r, colD);
  ci(b.x, b.y, b.r * 0.93, col);
  if (icon === 'check') drawCheck(b.x, b.y, b.r);
  else if (icon === 'mic') drawMic(b.x, b.y, b.r);
  else {
    ctx.beginPath();
    ctx.moveTo(b.x - b.r * 0.22, b.y - b.r * 0.34);
    ctx.lineTo(b.x + b.r * 0.38, b.y);
    ctx.lineTo(b.x - b.r * 0.22, b.y + b.r * 0.34);
    ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
  }
  G.hits_ui.push({ id: id, x: b.x, y: b.y, w: b.r * 2.3, h: b.r * 2.3 });
}

function drawIntro() {
  text('Lyssna och gör', W / 2, L.topH + H * 0.075, clamp(Math.min(W, H) * 0.062, 22, 44), COL.ink);
  text('Kotten säger vad du ska göra', W / 2, L.topH + H * 0.145, clamp(Math.min(W, H) * 0.032, 12, 20), COL.dim, 'center', 'normal');
  const x = L.kottenX + L.kottenS * 0.9;
  el(x, L.floorY + L.kottenS * 0.04, L.kottenS * 0.30, L.kottenS * 0.08, 'rgba(107,68,35,.20)');
  KOTTEN.drawAtFeet(ctx, x, L.floorY + Math.sin(G.t * 2.6) * L.kottenS * 0.012, L.kottenS, { wave: 0.55 });
  drawBigButton(L.play, 'play', COL.mint, COL.mintD, 'play');
  text('SPELA', L.play.x, L.play.y + L.play.r + 26, clamp(L.play.r * 0.40, 13, 18), COL.ink);
  if (G.klarade > 0) {
    text('Du har klarat ' + G.klarade + (G.klarade === 1 ? ' bana' : ' banor'),
      W / 2, L.play.y + L.play.r + 26 + clamp(H * 0.042, 18, 30), clamp(H * 0.022, 11, 16), COL.dim, 'center', 'normal');
  }
}

function drawKlar() {
  text('Bra jobbat!', W / 2, H * 0.13, clamp(Math.min(W, H) * 0.062, 22, 44), COL.ink);
  const sr = clamp(Math.min(W, H) * 0.035, 13, 26), gap = sr * 2.6;
  const x0 = W / 2 - (RUNDOR - 1) * gap / 2;
  for (let i = 0; i < RUNDOR; i++) {
    starP(x0 + i * gap, H * 0.22 + Math.sin(G.t * 2.4 + i * 0.5) * sr * 0.14, sr, COL.star, COL.starD);
  }
  text('Du har klarat ' + G.klarade + (G.klarade === 1 ? ' bana' : ' banor'),
    W / 2, H * 0.285, clamp(Math.min(W, H) * 0.028, 12, 18), COL.dim, 'center', 'normal');
  text(micOK ? 'Säg tack till Kotten — eller tryck på den gröna knappen' : 'Tryck på den gröna knappen och hälsa på Kotten',
    W / 2, H * 0.335, clamp(Math.min(W, H) * 0.027, 12, 17), COL.dim, 'center', 'normal');
  /* säg tack till Kotten — mikrofon om webbläsaren har den, annars knappen */
  const b = L.mic;
  if (micOK) {
    drawBigButton(b, 'mic', COL.blue, COL.blueD, 'mic');
    text('SÄG', b.x, b.y + b.r + 22, clamp(b.r * 0.34, 12, 17), COL.ink);
  }
  drawBigButton(L.tack, 'tack', COL.green, COL.greenD, 'check');
  text('TACK', L.tack.x, L.tack.y + L.tack.r + 22, clamp(L.tack.r * 0.34, 12, 17), COL.ink);
  drawBigButton(L.igen, 'igen', COL.mint, COL.mintD, 'play');
  text('IGEN', L.igen.x, L.igen.y + L.igen.r + 24, clamp(L.igen.r * 0.40, 13, 18), COL.ink);
}

/* ---------------- spelet ---------------- */
function startRunda(i) {
  G.runda = i;
  byggRunda(i);
  G.phase = 'lyssna';
  G.wait = 0.7;
  G.idle = 0; G.hint = 0; G.fel = 0;
  G.bubble = null; G.drag = null; G.sparks = [];
  saveSaved();
}
function startGame() {
  skolStart();
  G.screen = 'spel';
  G.stars = 0; G.confetti = []; G.sparks = [];
  G.sagtTack = false; G.micLyssnar = false;
  startRunda(0);
}
function finish() {
  G.screen = 'klar';
  G.klarade++;
  saveSaved();
  confetti();
  sfx.win();
  speak('Bra jobbat!');
  say('Bra jobbat!', 2.2);
  skolKlar(G.stars / RUNDOR * 100);
}

function packBox(id) {
  const b = boxById(id), arr = G.items[id], n = arr.length;
  if (!n) return;
  const x0 = b.x + b.w * 0.24, x1 = b.x + b.w * 0.76;
  arr.forEach((o, k) => {
    const tx = n > 1 ? x0 + (x1 - x0) * k / (n - 1) : (x0 + x1) / 2;
    const ty = b.y + b.h * 0.33;
    if (o.tw) { o.tw.tx = tx; o.tw.ty = ty; }
    else { o.x = tx; o.y = ty; }
    o.done = true;
  });
}
function returnHem(o) {
  if (o.done) return;
  o.tw = { fx: o.x, fy: o.y, tx: o.homeX, ty: o.homeY, t: 0, dur: 0.30 };
}
function klarUppgift(t, b, o) {
  t.klar = true;
  G.items[b.id].push(o);
  o.tw = { fx: o.x, fy: o.y, tx: o.x, ty: o.y, t: 0, dur: 0.35 };
  packBox(b.id);
  const p = { x: o.tw.tx, y: o.tw.ty };
  sfx.lagg();
  burst(p.x, p.y, 10);
  if (G.tasks.every(t2 => t2.klar)) {
    G.phase = 'ratt';
    G.wait = 1.5;
    G.stars = Math.min(RUNDOR, G.stars + 1);
    sfx.ratt();
    burst(W / 2, L.shelfY, 16);
    say('Rätt!', 1.1);
    speak('Rätt!');
  } else {
    G.phase = 'spel';
    G.idle = 0; G.hint = 0;
    const kvar = G.tasks.filter(t2 => !t2.klar).length;
    const msg = kvar === 1 ? 'Bra! En kvar.' : 'Bra! Två kvar.';
    say(msg, 1.3);
    speak(msg);
  }
}
function felUppgift(o, b) {
  const t = G.tasks.find(t2 => t2.obj === o && !t2.klar);
  let msg;
  if (t) {
    /* rätt sak, fel låda */
    msg = 'Nästan! Den ska i ' + BOXNAMN[t.box] + '.';
  } else {
    msg = 'Inte den — lyssna igen!';
  }
  o.shake = 0.6;
  returnHem(o);
  G.phase = 'fel';
  G.wait = 1.6;
  G.fel++;
  sfx.fel();
  say(msg, 1.7);
  speak(msg);
  if (G.fel >= 2) G.hint = 2;
  else if (G.hint === 0) G.hint = 1;
}
function slapp(o) {
  const b = L.boxar.find(bb => o.x >= bb.x - 6 && o.x <= bb.x + bb.w + 6 && o.y >= bb.y - 10 && o.y <= bb.y + bb.h + 10);
  if (!b) { returnHem(o); return; }
  const t = G.tasks.find(t2 => t2.obj === o && !t2.klar);
  if (t && t.box === b.id) klarUppgift(t, b, o);
  else felUppgift(o, b);
}
function upprepa() {
  if (G.screen !== 'spel') return;
  if (G.phase !== 'spel' && G.phase !== 'lyssna') { speak(G.instruktion); return; }
  speak(G.instruktion);
  say('Lyssna!', 1.0);
}

function update(dt) {
  G.sparks.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; });
  G.sparks = G.sparks.filter(p => p.t < p.life);
  G.confetti.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt; p.rot += p.vr * dt; });
  G.confetti = G.confetti.filter(p => p.t < p.life && p.y < H + 40);
  G.objs.forEach(o => { if (o.tw) o.tw.t += dt; });

  if (G.screen !== 'spel') return;
  if (G.phase === 'lyssna') {
    G.wait -= dt;
    if (G.wait <= 0) { speak(G.instruktion); G.phase = 'spel'; G.idle = 0; }
  } else if (G.phase === 'ratt') {
    G.wait -= dt;
    if (G.wait <= 0) {
      if (G.runda + 1 >= RUNDOR) finish();
      else startRunda(G.runda + 1);
    }
  } else if (G.phase === 'fel') {
    G.wait -= dt;
    if (G.wait <= 0) { G.phase = 'spel'; G.idle = 0; speak(G.instruktion); }
  } else if (!G.drag) {
    G.idle += dt;
    if (G.hint === 0 && G.idle > 9) {
      G.hint = 1;
      say('Lyssna igen!', 1.5);
      speak(G.instruktion);
    } else if (G.hint === 1 && G.idle > 19) {
      G.hint = 2;
      say('Här är den!', 1.8);
      speak('Här är den');
    }
  }
}

/* ---------------- mikrofon (bara på slutskärmen, alltid med knapp) ---------------- */
let rec = null, micOK = false;
try {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) { rec = new SR(); rec.lang = 'sv-SE'; rec.interimResults = false; rec.maxAlternatives = 3; micOK = true; }
} catch (e) { micOK = false; }
let tackKlar = false;
function tackSagt(text) {
  if (tackKlar) return;
  tackKlar = true;
  G.sagtTack = true;
  sfx.win();
  confetti();
  burst(L.kottenX, L.kottenFeet - L.kottenS, 18);
  say(text || 'Tack!', 2.0);
  speak('Åh, tack!');
}
function lyssna() {
  if (!rec) { tackSagt('Tack!'); return; }
  try {
    rec.onresult = (e) => {
      let s = '';
      for (let i = 0; i < e.results.length; i++) {
        for (let j = 0; j < e.results[i].length; j++) s += ' ' + (e.results[i][j].transcript || '');
      }
      s = s.toLowerCase();
      if (/tack|takk|tackar/.test(s)) tackSagt('Jag hörde dig!');
      else { say('Jag hörde inte — tryck på den gröna knappen!', 2.6); speak('Tryck på den gröna knappen'); }
    };
    rec.onerror = () => { say('Jag hörde inte — tryck på den gröna knappen!', 2.6); };
    rec.onend = () => { G.micLyssnar = false; };
    rec.start();
    G.micLyssnar = true;
    say('Säg: tack, Kotten!', 2.2);
    speak('Säg tack, Kotten');
  } catch (e) { say('Tryck på den gröna knappen!', 2.4); }
}

/* ---------------- händelser ---------------- */
function pt(e) {
  const r = cv.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function hitAt(p) {
  for (let i = G.hits_ui.length - 1; i >= 0; i--) {
    const h = G.hits_ui[i];
    if (p.x >= h.x - h.w / 2 && p.x <= h.x + h.w / 2 && p.y >= h.y - h.h / 2 && p.y <= h.y + h.h / 2) return h;
  }
  return null;
}
function objAt(p) {
  let basta = null, bd = 1e9;
  G.objs.forEach(o => {
    if (o.done || o.tw) return;
    const r = L.objR * 1.35;
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d <= r && d < bd) { bd = d; basta = o; }
  });
  return basta;
}
function doHit(h) {
  if (h.id === 'hem') { if (window.__rostStopp) window.__rostStopp(); G.screen = 'intro'; G.drag = null; G.confetti = []; G.sparks = []; return; }
  if (h.id === 'play' || h.id === 'igen') { tackKlar = false; startGame(); return; }
  if (h.id === 'rep') { upprepa(); return; }
  if (h.id === 'tack') { tackSagt('Tack!'); return; }
  if (h.id === 'mic') { lyssna(); return; }
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  audio();
  const p = pt(e);
  G.lastP = p;
  try { cv.setPointerCapture(e.pointerId); } catch (err) { }
  const h = hitAt(p);
  if (h) { doHit(h); return; }
  if (G.screen === 'spel' && G.phase === 'spel') {
    const o = objAt(p);
    if (o) {
      G.drag = { o: o, dx: o.x - p.x, dy: o.y - p.y };
      G.idle = 0;
      sfx.lyft();
    }
  }
});
cv.addEventListener('pointermove', e => {
  if (!G.drag) return;
  const p = pt(e);
  G.lastP = p;
  G.drag.o.x = p.x + G.drag.dx;
  G.drag.o.y = p.y + G.drag.dy;
});
function slappPekare() {
  if (!G.drag) return;
  const o = G.drag.o;
  G.drag = null;
  slapp(o);
}
cv.addEventListener('pointerup', e => { e.preventDefault(); slappPekare(); });
cv.addEventListener('pointercancel', () => { if (G.drag) { const o = G.drag.o; G.drag = null; returnHem(o); } });
window.addEventListener('contextmenu', e => e.preventDefault());

/* ---------------- storlek ---------------- */
function resize() {
  DPR = Math.min(2.5, window.devicePixelRatio || 1);
  W = Math.max(300, window.innerWidth);
  H = Math.max(300, window.innerHeight);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
  placeHome();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));

/* ---------------- loop ---------------- */
window.__errs = [];
function draw(now) {
  requestAnimationFrame(draw);
  if (Math.abs(window.innerWidth - W) > 1 || Math.abs(window.innerHeight - H) > 1) resize();
  try { frame(now); }
  catch (e) { window.__errs.push(String(e && e.stack || e)); }
}

/* ---------------- testkrok ---------------- */
window.__lg = {
  state: () => ({
    screen: G.screen, phase: G.phase, runda: G.runda, stars: G.stars,
    instruktion: G.instruktion,
    tasks: G.tasks.map(t => ({ obj: t.obj.id, col: t.obj.col, form: t.obj.form, box: t.box, klar: t.klar })),
    objs: G.objs.map(o => ({ id: o.id, col: o.col, form: o.form, x: Math.round(o.x), y: Math.round(o.y), done: o.done })),
    hint: G.hint, idle: +G.idle.toFixed(1), fel: G.fel, mic: micOK, sagtTack: G.sagtTack,
    hits_ui: G.hits_ui.map(h => h.id), errs: window.__errs.length,
    W, H, landscape: L.landscape, shelfY: L.shelfY, boxar: L.boxar, card: L.card, objR: L.objR
  }),
  start: () => { tackKlar = false; startGame(); },
  tala: () => { if (G.screen === 'spel') { G.phase = 'spel'; G.idle = 0; speak(G.instruktion); } },
  rep: upprepa,
  hint: (n) => { G.hint = n; },
  /* lägg en sak i en låda utan pekare (logiktest) */
  dragTo: (objId, boxId) => {
    if (G.screen !== 'spel') return 'fel skärm';
    const o = G.objs.find(x => x.id === objId);
    const b = boxById(boxId);
    if (!o || !b) return 'saknas';
    if (o.done) return 'redan klar';
    o.x = b.x + b.w / 2; o.y = b.y + b.h / 2;
    slapp(o);
    return o.done ? 'i ' + boxId : 'fel';
  },
  /* rätt svar den här rundan */
  ratt: () => {
    const t = G.tasks.find(t2 => !t2.klar);
    if (!t) return 'inget kvar';
    return { obj: t.obj.id, box: t.box };
  },
  /* pekarläge: flytta en sak till en punkt med riktiga events görs i webbläsaren */
  pos: (objId) => { const o = G.objs.find(x => x.id === objId); return o ? { x: o.x, y: o.y, home: { x: o.homeX, y: o.homeY } } : null; },
  klar: () => G.klarade,
  clear: () => { G.klarade = 0; saveSaved(); },
  layout: () => ({ card: L.card, repBtn: L.repBtn, boxar: L.boxar, shelfY: L.shelfY, objR: L.objR, kottenX: L.kottenX, play: L.play, igen: L.igen, home: L.home })
};

/* ---------------- start ---------------- */
loadSaved();
resize();
requestAnimationFrame(draw);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => { });
}
