'use strict';
const cv = document.getElementById('c'), g = cv.getContext('2d');
let W = 1024, H = 768, S = 1;
function resize() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
  S = Math.min(w / 1024, h / 700); W = w / S; H = h / S; cv.width = w * d; cv.height = h * d; g.setTransform(S * d, 0, 0, S * d, 0, 0);
}
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], clamp(t)))).join()})`; };
const ink = '#4a3b35';
function rr(x, y, w, h, r, f, s, lw = 5) { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw; g.stroke(); } }
function circ(x, y, r, f, s, lw = 5) { g.beginPath(); g.arc(x, y, r, 0, TAU); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw; g.stroke(); } }
function ell(x, y, a, b, f) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = f; g.fill(); }
function poly(p, f, s, lw = 5) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.lineJoin = 'round'; if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw; g.stroke(); } }
function at(x, y, s, fn, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); fn(); g.restore(); }

// 消防車。原点は車体の中央下(タイヤの接地点)。幅およそ440、高さ240。右向き。
function truck(x, y, s, o = {}) {
  const { sleep = 0, wheel = 0, t = 0, rot = 0, happy = 0, shine = 0 } = o;
  at(x, y, s, () => {
    ell(0, 2, 215, 13, 'rgba(60,50,40,.18)');
    const bob = Math.sin(t * 2) * 1.5; g.save(); g.translate(0, bob);
    rr(-205, -165, 270, 128, 18, '#d9503f', ink, 6);                       // 荷台
    rr(48, -205, 158, 168, 30, '#e25c49', ink, 6);                          // 運転席
    rr(-205, -78, 410, 16, 0, '#f6e7c8');
    for (let i = 0; i < 3; i++) rr(-186 + i * 78, -146, 62, 54, 8, '#c8d3d2', ink, 4);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) rr(-176 + i * 78, -132 + k * 14, 42, 5, 2, '#93a5a6');
    for (const lx of [-160, 0]) rr(lx, -186, 14, 24, 3, '#8d9a9b');
    g.save(); g.translate(-190, -182); g.strokeStyle = '#8d9a9b'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(225, 0); g.moveTo(0, -22); g.lineTo(225, -22); for (let i = 0; i < 8; i++) { g.moveTo(14 + i * 28, 0); g.lineTo(14 + i * 28, -22); } g.stroke(); g.restore();
    rr(104, -232, 44, 28, 12, sleep > .5 ? '#7d8fa0' : '#7fb4d6', ink, 5);     // ランプ
    rr(84, -184, 108, 74, 18, sleep > .5 ? '#9db0b8' : '#d8eef2', ink, 5);
    const bl = sleep > .5 || (t % 4.3) < .13;                                // 顔
    for (const ex of [116, 162]) {
      if (bl) { g.beginPath(); g.arc(ex, -152, 11, .15 * Math.PI, .85 * Math.PI); g.strokeStyle = ink; g.lineWidth = 5; g.lineCap = 'round'; g.stroke(); }
      else { circ(ex, -147, 10, ink); circ(ex + 3, -151, 3.5, '#fff'); }
    }
    g.beginPath(); g.arc(140, -98, happy ? 17 : 12, .12 * Math.PI, .88 * Math.PI); g.strokeStyle = ink; g.lineWidth = 5; g.lineCap = 'round'; g.stroke();
    ell(98, -96, 11, 7, '#f0998a'); ell(182, -96, 11, 7, '#f0998a');
    rr(192, -66, 24, 20, 8, sleep > .5 ? '#b9ab8c' : '#fbe08e', ink, 4); rr(-214, -52, 430, 18, 9, '#6b6f73', ink, 5);
    if (shine) for (const [a, b, p] of [[-150, -120, 0], [-20, -150, 1], [70, -60, 2], [180, -185, 3]]) star(a, b, 15 * (0.6 + .4 * Math.sin(t * 2.2 + p * 1.6)) * shine);
    g.restore();
    for (const wx of [-125, 125]) at(wx, -34, 1, () => { circ(0, 0, 38, '#4f4b4d', ink, 6); circ(0, 0, 18, '#d6d3ca', ink, 4); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; circ(Math.cos(a) * 9, Math.sin(a) * 9, 2.6, ink); } }, wheel);
  }, rot);
}
function star(x, y, r) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? r * .3 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = '#fffbe6'; g.fill(); }
function tree(x, y, s, c = '#7fa86b') { at(x, y, s, () => { rr(-12, -70, 24, 72, 8, '#9a7455'); circ(-28, -88, 38, c); circ(28, -88, 38, c); circ(0, -120, 44, c); }); }
function house(x, y, s, wall, roof, lit = 0, off = '#b8d4d8') {
  at(x, y, s, () => { rr(-60, -90, 120, 90, 6, wall); poly([[-76, -86], [0, -146], [76, -86]], roof); rr(-14, -46, 28, 46, 6, '#8a6a52');
    for (const a of [-40, 40]) rr(a - 12, -68, 24, 24, 4, mix(off, '#ffdc86', lit)); });
}
function cloud(x, y, s, a = .8) { g.globalAlpha = a; at(x, y, s, () => { circ(-38, 0, 26, '#fff'); circ(0, -12, 36, '#fff'); circ(40, 0, 28, '#fff'); rr(-60, 0, 126, 27, 14, '#fff'); }); g.globalAlpha = 1; }
function skyland(dusk = 0, seed = 0, horizon = .42) {
  const top = dusk < .5 ? mix('#bfe0ea', '#f1b98c', dusk * 2) : mix('#f1b98c', '#2f3d63', dusk * 2 - 1), bot = dusk < .5 ? mix('#e9f4ee', '#f9dcae', dusk * 2) : mix('#f9dcae', '#5a5f8a', dusk * 2 - 1);
  const s = g.createLinearGradient(0, 0, 0, H * horizon); s.addColorStop(0, top); s.addColorStop(1, bot); g.fillStyle = s; g.fillRect(-2, 0, W + 4, H);
  if (dusk < .8) { cloud(W * (.2 + .13 * (seed % 3)), H * .1, 1, .8 * (1 - dusk)); cloud(W * (.78 - .1 * (seed % 2)), H * .17, .75, .7 * (1 - dusk)); }
  const h1 = mix('#a9cba0', '#3f5566', dusk * .85), h2 = mix('#b7d59b', '#47605f', dusk * .8);
  ell(W * .22, H * (horizon + .1), W * .42, H * .2, h1); ell(W * .82, H * (horizon + .1), W * .45, H * .17, h1); g.fillStyle = h2; g.fillRect(-2, H * horizon, W + 4, H);
}
function building(kind, x, y, s, t, smoke = 0) {
  if (smoke) for (let i = 0; i < 5; i++) { const p = (t * .22 + i / 5) % 1; g.globalAlpha = .4 * (1 - p) * smoke; circ(x + Math.sin(t + i) * 12 + p * 30, y - (230 + p * 170) * s, (18 + p * 34) * s, '#8a8a90'); } g.globalAlpha = 1;
  at(x, y, s, () => {
    if (kind === 0) { rr(-140, -200, 280, 200, 12, '#f3dcb4', ink, 6); for (let i = 0; i < 7; i++) rr(-154 + i * 44, -206, 44, 48, [0, 0, 20, 20], i % 2 ? '#fff6e4' : '#d98b5f', ink, 4); rr(-112, -130, 120, 84, 10, '#cfe6e8', ink, 5); for (const [a, b] of [[-84, -66], [-34, -66]]) ell(a, b, 22, 13, '#c98a4b'); rr(38, -128, 70, 128, 10, '#a87350', ink, 5); circ(94, -60, 5, '#f6e7c8'); ell(0, -238, 58, 30, '#cf9150'); for (let i = -1; i < 2; i++) rr(i * 28 - 4, -254, 8, 22, 4, '#a96f38'); }
    if (kind === 1) { rr(-30, -150, 60, 152, 16, '#9a7455', ink, 6); for (const [a, b, r] of [[-80, -190, 70], [80, -190, 70], [0, -250, 82], [0, -180, 70]]) circ(a, b, r, '#7fa86b'); for (const [a, b] of [[-70, -170], [60, -210], [-10, -270], [95, -165]]) circ(a, b, 12, '#e0a24a'); }
    if (kind === 2) { poly([[-160, -170], [0, -250], [160, -170], [160, 0], [-160, 0]], '#9fb7bf', ink, 6); rr(-100, -140, 200, 140, 8, '#cddadb', ink, 5); for (let i = 1; i < 5; i++) rr(-98, -140 + i * 28, 196, 4, 0, '#9fb0b2'); rr(-90, -56, 60, 56, 6, '#c99a63', ink, 4); rr(-26, -46, 48, 46, 6, '#d9ae77', ink, 4); }
  });
}
function flame(x, y, s, t) { at(x, y + 30 * s, s, () => { const w = Math.sin(t * 5 + x) * 5; for (const [k, c] of [[1, '#e58a4e'], [.62, '#f6c669']]) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-52 * k, 0, -44 * k, -50 * k, w * k - 4, -98 * k); g.bezierCurveTo(44 * k, -52 * k, 52 * k, 0, 0, 0); g.fillStyle = c; g.fill(); } circ(-9, -22, 3.5, ink); circ(9, -22, 3.5, ink); }); }
function finger(x, y, down = 0) {   // お手本の指
  g.globalAlpha = .92; if (down) { circ(x, y, 30 + 12 * Math.sin(performance.now() / 200), null, 'rgba(255,255,255,.8)', 6); }
  at(x, y, 1, () => { g.rotate(-.35); rr(-15, -4, 30, 88, 15, '#ffe3cc', ink, 5); rr(-22, 56, 74, 66, 26, '#ffe3cc', ink, 5); rr(-12, 50, 24, 30, 8, '#ffe3cc'); }); g.globalAlpha = 1;
}
function cat(x, y, t) { at(x, y, 1, () => { g.strokeStyle = '#c99257'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -48); g.quadraticCurveTo(-46, -60, -36 + Math.sin(t * 4) * 5, -96); g.stroke(); for (const a of [-20, 20]) rr(a - 5, -18 + Math.sin(t * 9 + a) * 4, 11, 20, 5, '#c99257'); ell(0, -36, 34, 24, '#dba768'); circ(28, -60, 23, '#dba768'); poly([[10, -74], [14, -96], [26, -80]], '#dba768'); poly([[32, -81], [44, -95], [47, -72]], '#dba768'); circ(24, -62, 3.4, ink); circ(38, -62, 3.4, ink); circ(32, -54, 2.6, '#a5604d'); }); }
