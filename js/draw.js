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
function tree(x, y, s, c = '#7fa86b') { at(x, y, s, () => { rr(-12, -70, 24, 72, 8, '#9a7455'); circ(-28, -88, 38, c); circ(28, -88, 38, c); circ(0, -120, 44, c); if (isSnow()) { ell(0, -150, 34, 15, '#fbfdff'); ell(-34, -112, 24, 11, '#fbfdff'); ell(34, -112, 24, 11, '#fbfdff'); } }); }
function house(x, y, s, wall, roof, lit = 0, off = '#b8d4d8') {
  at(x, y, s, () => { rr(-60, -90, 120, 90, 6, wall); poly([[-76, -86], [0, -146], [76, -86]], roof); if (isSnow()) poly([[-58, -101], [0, -150], [58, -101], [30, -108], [0, -100], [-30, -108]], lit < .3 && off !== '#b8d4d8' ? '#8b9abb' : '#fbfdff'); rr(-14, -46, 28, 46, 6, '#8a6a52');
    for (const a of [-40, 40]) rr(a - 12, -68, 24, 24, 4, mix(off, '#ffdc86', lit)); });
}
function cloud(x, y, s, a = .8) { g.globalAlpha = a; at(x, y, s, () => { circ(-38, 0, 26, '#fff'); circ(0, -12, 36, '#fff'); circ(40, 0, 28, '#fff'); rr(-60, 0, 126, 27, 14, '#fff'); }); g.globalAlpha = 1; }
function skyland(dusk = 0, seed = 0, horizon = .42) {
  const top = dusk < .5 ? mix('#bfe0ea', '#f1b98c', dusk * 2) : mix('#f1b98c', '#2f3d63', dusk * 2 - 1), bot = dusk < .5 ? mix('#e9f4ee', '#f9dcae', dusk * 2) : mix('#f9dcae', '#5a5f8a', dusk * 2 - 1);
  const s = g.createLinearGradient(0, 0, 0, H * horizon); s.addColorStop(0, top); s.addColorStop(1, bot); g.fillStyle = s; g.fillRect(-2, 0, W + 4, H);
  if (dusk < .8) { cloud(W * (.2 + .13 * (seed % 3)), H * .1, 1, .8 * (1 - dusk)); cloud(W * (.78 - .1 * (seed % 2)), H * .17, .75, .7 * (1 - dusk)); }
  const sn = isSnow(), h1 = sn ? mix('#d6e3ea', '#55658a', dusk * .85) : mix('#a9cba0', '#3f5566', dusk * .85), h2 = sn ? mix('#f1f6f9', '#66769a', dusk * .8) : mix('#b7d59b', '#47605f', dusk * .8);
  ell(W * .22, H * (horizon + .1), W * .42, H * .2, h1); ell(W * .82, H * (horizon + .1), W * .45, H * .17, h1); g.fillStyle = h2; g.fillRect(-2, H * horizon, W + 4, H); if (sn) flakes(dusk);
}
function building(kind, x, y, s, t, smoke = 0) {
  if (smoke) for (let i = 0; i < 5; i++) { const p = (t * .22 + i / 5) % 1; g.globalAlpha = .4 * (1 - p) * smoke; circ(x + Math.sin(t + i) * 12 + p * 30, y - (230 + p * 170) * s, (18 + p * 34) * s, '#8a8a90'); } g.globalAlpha = 1;
  at(x, y, s, () => {
    if (kind === 0) { rr(-140, -200, 280, 200, 12, '#f3dcb4', ink, 6); for (let i = 0; i < 7; i++) rr(-154 + i * 44, -206, 44, 48, [0, 0, 20, 20], i % 2 ? '#fff6e4' : '#d98b5f', ink, 4); rr(-112, -130, 120, 84, 10, '#cfe6e8', ink, 5); for (const [a, b] of [[-84, -66], [-34, -66]]) ell(a, b, 22, 13, '#c98a4b'); rr(38, -128, 70, 128, 10, '#a87350', ink, 5); circ(94, -60, 5, '#f6e7c8'); ell(0, -238, 58, 30, '#cf9150'); for (let i = -1; i < 2; i++) rr(i * 28 - 4, -254, 8, 22, 4, '#a96f38'); }
    if (kind === 1) { rr(-30, -150, 60, 152, 16, '#9a7455', ink, 6); for (const [a, b, r] of [[-80, -190, 70], [80, -190, 70], [0, -250, 82], [0, -180, 70]]) circ(a, b, r, '#7fa86b'); for (const [a, b] of [[-70, -170], [60, -210], [-10, -270], [95, -165]]) circ(a, b, 12, '#e0a24a'); }
    if (kind === 4) { rr(-140, -190, 280, 190, 12, '#f6ead0', ink, 6); rr(-156, -214, 312, 40, 10, '#cf5b52', ink, 6); rr(-34, -104, 68, 104, 8, '#a87350', ink, 5); rr(-118, -118, 60, 54, 8, '#cfe6e8', ink, 5); rr(58, -118, 60, 54, 8, '#cfe6e8', ink, 5); envelope(0, -236, .8); }
    if (kind === 3) { ell(0, -6, 170, 26, '#cbb07e'); g.beginPath(); g.moveTo(-130, 0); g.quadraticCurveTo(-30, -150, 90, 0); g.closePath(); g.fillStyle = '#dfc18c'; g.fill(); rr(70, -230, 10, 232, 4, '#a98460'); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(75, -270); g.lineTo(75 - 130 + i * 65, -205); g.lineTo(75 - 65 + i * 65, -205); g.closePath(); g.fillStyle = i % 2 ? '#fff6e4' : '#d98b7c'; g.fill(); } }
    if (kind === 2) { poly([[-160, -170], [0, -250], [160, -170], [160, 0], [-160, 0]], '#9fb7bf', ink, 6); rr(-100, -140, 200, 140, 8, '#cddadb', ink, 5); for (let i = 1; i < 5; i++) rr(-98, -140 + i * 28, 196, 4, 0, '#9fb0b2'); rr(-90, -56, 60, 56, 6, '#c99a63', ink, 4); rr(-26, -46, 48, 46, 6, '#d9ae77', ink, 4); }
  });
}
function flame(x, y, s, t) { at(x, y + 30 * s, s, () => { const w = Math.sin(t * 5 + x) * 5; for (const [k, c] of [[1, '#e58a4e'], [.62, '#f6c669']]) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-52 * k, 0, -44 * k, -50 * k, w * k - 4, -98 * k); g.bezierCurveTo(44 * k, -52 * k, 52 * k, 0, 0, 0); g.fillStyle = c; g.fill(); } circ(-9, -22, 3.5, ink); circ(9, -22, 3.5, ink); }); }
function finger(x, y, down = 0) {   // お手本の指
  g.globalAlpha = .92; if (down) { circ(x, y, 30 + 12 * Math.sin(performance.now() / 200), null, 'rgba(255,255,255,.8)', 6); }
  at(x, y, 1, () => { g.rotate(-.35); rr(-15, -4, 30, 88, 15, '#ffe3cc', ink, 5); rr(-22, 56, 74, 66, 26, '#ffe3cc', ink, 5); rr(-12, 50, 24, 30, 8, '#ffe3cc'); }); g.globalAlpha = 1;
}
function cat(x, y, t) { at(x, y, 1, () => { g.strokeStyle = '#c99257'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -48); g.quadraticCurveTo(-46, -60, -36 + Math.sin(t * 4) * 5, -96); g.stroke(); for (const a of [-20, 20]) rr(a - 5, -18 + Math.sin(t * 9 + a) * 4, 11, 20, 5, '#c99257'); ell(0, -36, 34, 24, '#dba768'); circ(28, -60, 23, '#dba768'); poly([[10, -74], [14, -96], [26, -80]], '#dba768'); poly([[32, -81], [44, -95], [47, -72]], '#dba768'); circ(24, -62, 3.4, ink); circ(38, -62, 3.4, ink); circ(32, -54, 2.6, '#a5604d'); }); }

// ---- 新しい車と、出てくる動物・道具 ----
function face(x, y, sleep, t, happy) {      // x,y: 両目のまん中
  for (const e of [-23, 23]) if (sleep > .5 || (t % 4.3) < .13) { g.beginPath(); g.arc(x + e, y - 5, 11, .15 * Math.PI, .85 * Math.PI); g.strokeStyle = ink; g.lineWidth = 5; g.lineCap = 'round'; g.stroke(); } else { circ(x + e, y, 10, ink); circ(x + e + 3, y - 4, 3.5, '#fff'); }
  g.beginPath(); g.arc(x, y + 49, happy ? 17 : 12, .12 * Math.PI, .88 * Math.PI); g.strokeStyle = ink; g.lineWidth = 5; g.lineCap = 'round'; g.stroke(); ell(x - 42, y + 51, 11, 7, '#f0998a'); ell(x + 42, y + 51, 11, 7, '#f0998a');
}
function tyre(x, wheel) { at(x, -34, 1, () => { circ(0, 0, 38, '#4f4b4d', ink, 6); circ(0, 0, 18, '#d6d3ca', ink, 4); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; circ(Math.cos(a) * 9, Math.sin(a) * 9, 2.6, ink); } }, wheel); }
// ショベルカー。o.tip: バケットの先(車体の座標)。o.load: 砂が入っているか
function digger(x, y, s, o = {}) {
  const { sleep = 0, wheel = 0, t = 0, rot = 0, happy = 0, load = 0 } = o, px = 62, py = -128, A = 132, B = 118;
  let [tx, ty] = o.tip || [172 + Math.sin(t * 1.3) * 4, -92 + Math.sin(t * 1.3) * 5]; const d0 = Math.hypot(tx - px, ty - py) || 1, d = clamp(d0, 40, A + B - 4); tx = px + (tx - px) / d0 * d; ty = py + (ty - py) / d0 * d;
  const a = Math.atan2(ty - py, tx - px) - Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), ex = px + Math.cos(a) * A, ey = py + Math.sin(a) * A;
  at(x, y, s, () => {
    ell(0, 2, 200, 13, 'rgba(60,50,40,.18)'); rr(-172, -66, 300, 66, 33, '#5d5a5c', ink, 6); for (let i = 0; i < 4; i++) at(-134 + i * 75, -33, 1, () => { circ(0, 0, 21, '#d6d3ca', ink, 4); circ(9, 0, 4, ink); }, wheel);
    g.save(); g.translate(0, Math.sin(t * 2) * 1.5); rr(-190, -152, 150, 84, 20, '#e0a93a', ink, 6); for (let i = 0; i < 3; i++) rr(-170 + i * 30, -132, 14, 40, 6, '#b98425'); rr(-72, -226, 172, 160, 28, '#efbd4e', ink, 6); rr(-32, -206, 112, 76, 18, sleep > .5 ? '#9db0b8' : '#d8eef2', ink, 5); face(26, -168, sleep, t, happy); g.restore();
    g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, c] of [[34, ink], [22, '#e0a93a']]) { g.beginPath(); g.moveTo(px + 22, py + 26); g.lineTo(ex, ey); g.lineTo(tx, ty); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } circ(ex, ey, 8, ink);
    if (load) circ(tx + 8, ty + 8, 28, '#dcbf8c'); poly([[tx - 24, ty - 6], [tx + 38, ty - 6], [tx + 30, ty + 34], [tx - 8, ty + 40], [tx - 26, ty + 20]], '#8d9a9b', ink, 5);
  }, rot);
}
// ごみ収集車。うしろ(左)に大きな口。o.mouth: 口のあき具合
function garbage(x, y, s, o = {}) {
  const { sleep = 0, wheel = 0, t = 0, rot = 0, happy = 0, mouth = .25 } = o;
  at(x, y, s, () => {
    ell(0, 2, 215, 13, 'rgba(60,50,40,.18)'); g.save(); g.translate(0, Math.sin(t * 2) * 1.5);
    rr(-150, -218, 206, 182, 22, '#5f9e86', ink, 6); rr(-122, -178, 150, 14, 7, '#7fb8a2'); rr(-122, -148, 150, 14, 7, '#7fb8a2'); at(-46, -100, 1, () => { for (let i = 0; i < 3; i++) at(0, 0, 1, () => poly([[-7, -30], [9, -30], [16, -14], [1, -14]], '#f6f0dd'), i / 3 * TAU); });
    poly([[-150, -196], [-206, -110], [-206, -40], [-150, -40]], '#4d8a73', ink, 6); const m = 20 + 62 * mouth; g.beginPath(); g.ellipse(-180, -96, 24 + 8 * mouth, m / 2 + 8, .1, 0, TAU); g.fillStyle = '#6e3f3b'; g.fill(); g.strokeStyle = ink; g.lineWidth = 5; g.stroke(); ell(-180, -84 + m * .2, 15, 8 + 6 * mouth, '#e08f86');
    rr(48, -205, 158, 168, 30, '#74b39b', ink, 6); rr(104, -232, 44, 28, 12, sleep > .5 ? '#a89a72' : '#f0cf6c', ink, 5); rr(84, -184, 108, 74, 18, sleep > .5 ? '#9db0b8' : '#d8eef2', ink, 5); face(139, -147, sleep, t, happy);
    rr(192, -66, 24, 20, 8, sleep > .5 ? '#b9ab8c' : '#fbe08e', ink, 4); rr(-204, -52, 420, 18, 9, '#6b6f73', ink, 5); g.restore(); tyre(-105, wheel); tyre(125, wheel);
  }, rot);
}
const FUR = { bear: ['#b98d66', '#c79a72'], rabbit: ['#e3d6d0', '#f1e7e2'], cat: ['#cf9c5f', '#dba768'], pig: ['#e5a9a3', '#efb9b2'], sheep: ['#efe9dc', '#f0d9c0'], panda: ['#5b5759', '#f4f0ea'] };
function animal(x, y, s, kind, o = {}) {     // 原点は足もと。o.eat: もぐもぐ
  const { t = 0, happy = 0, eat = 0, sad = 0 } = o, [b, h] = FUR[kind]; at(x, y - Math.abs(Math.sin(t * 5)) * 8 * happy, s, () => {
    ell(0, 2, 46, 8, 'rgba(60,50,40,.16)'); ell(0, -36, 36, 40, b);
    if (kind === 'rabbit') for (const a of [-15, 15]) { ell(a, -148, 11, 34, b); ell(a, -146, 5, 24, '#efb9b2'); } else if (kind === 'cat' || kind === 'pig') for (const a of [-1, 1]) poly([[a * 34, -104], [a * 28, -136], [a * 8, -122]], b); else if (kind !== 'sheep') for (const a of [-25, 25]) circ(a, -121, 13, b);
    if (kind === 'sheep') for (let i = 0; i < 9; i++) circ(Math.cos(i / 9 * TAU) * 34, -94 + Math.sin(i / 9 * TAU) * 30, 16, b); circ(0, -94, 36, h); if (kind === 'panda') for (const a of [-14, 14]) ell(a, -97, 11, 13, b);
    for (const a of [-14, 14]) { circ(a, -98, 4.5, kind === 'panda' ? '#fff' : ink); if (kind === 'panda') circ(a, -98, 2.5, ink); } if (kind === 'pig') { ell(0, -84, 13, 9, '#dd938c'); circ(-4, -84, 2, ink); circ(4, -84, 2, ink); } else circ(0, -87, 4, '#8a5a4c');
    if (eat) ell(0, -74, 8, 3 + 5 * Math.abs(Math.sin(t * 7)), '#7a4640'); else { g.beginPath(); sad ? g.arc(0, -66, 8, 1.2 * Math.PI, 1.8 * Math.PI) : g.arc(0, -80, 9, .15 * Math.PI, .85 * Math.PI); g.strokeStyle = ink; g.lineWidth = 3.5; g.lineCap = 'round'; g.stroke(); }
    ell(-25, -80, 7, 5, '#efa59b'); ell(25, -80, 7, 5, '#efa59b'); }); }
function awning(x, y, s, lit) { at(x, y, s, () => { for (let i = 0; i < 6; i++) rr(-66 + i * 22, -88, 22, 20, [0, 0, 9, 9], i % 2 ? mix('#6a6f8c', '#f4ead6', lit) : mix('#5a4f6e', '#cf8a78', lit)); }); }
// 飾り
const DECO = ['leaf', 'flower', 'stone', 'shell', 'berry'];
function deco(k, x, y, s = 1, rot = 0) { at(x, y, s, () => {
  if (k === 'leaf') { g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(-26, 0, 0, -28); g.quadraticCurveTo(26, 0, 0, 26); g.fillStyle = '#7fa86b'; g.fill(); g.strokeStyle = '#5f8450'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 28); g.lineTo(0, -18); g.stroke(); }
  if (k === 'flower') { for (let i = 0; i < 6; i++) circ(Math.cos(i * 1.047) * 15, Math.sin(i * 1.047) * 15, 10, '#eaa7a0'); circ(0, 0, 10, '#f0cf6c'); }
  if (k === 'stone') { ell(0, 0, 25, 18, '#a7b0b3'); ell(-7, -6, 8, 4, '#c6cdcf'); }
  if (k === 'shell') { g.beginPath(); g.moveTo(0, 22); g.arc(0, 0, 25, .85 * Math.PI, .15 * Math.PI); g.closePath(); g.fillStyle = '#f3d3bd'; g.fill(); g.strokeStyle = '#d6a68c'; g.lineWidth = 3; for (const a of [-.9, -.45, 0, .45, .9]) { g.beginPath(); g.moveTo(0, 20); g.lineTo(Math.sin(a) * 22, -Math.cos(a) * 22); g.stroke(); } }
  if (k === 'berry') { circ(0, 2, 20, '#8a86bf'); circ(-6, -4, 5, '#b4b0db'); poly([[-8, -16], [0, -26], [8, -16], [0, -11]], '#7fa86b'); }
}, rot); }
// ごみ
function litter(k, x, y, s = 1, rot = 0) { at(x, y, s, () => {
  if (k === 'bag') { circ(0, 4, 34, '#8fa3b5', ink, 5); poly([[-10, -28], [10, -28], [16, -46], [-16, -46]], '#8fa3b5', ink, 5); }
  if (k === 'box') { rr(-34, -28, 68, 58, 6, '#c99a63', ink, 5); rr(-7, -28, 14, 58, 0, '#e3c08d'); }
  if (k === 'paper') { rr(-26, -34, 52, 66, 5, '#fbf6e8', ink, 5); for (let i = 0; i < 3; i++) rr(-15, -20 + i * 15, 30, 5, 2, '#b9b5a8'); }
  if (k === 'bottle') { rr(-9, -46, 18, 26, 4, '#a9cfbf', ink, 5); rr(-20, -24, 40, 60, 12, '#a9cfbf', ink, 5); rr(-10, -4, 20, 20, 4, '#f6f0dd'); }
  if (k === 'can') { rr(-22, -32, 44, 64, 9, '#d98b7c', ink, 5); ell(0, -30, 19, 6, '#d6d3ca'); rr(-22, -6, 44, 12, 0, '#f6e7c8'); }
}, rot); }

// ---- 郵便車とお手紙 ----
function envelope(x, y, s, mark) { at(x, y, s, () => { rr(-58, -38, 116, 76, 8, '#fffaf0', ink, 5); g.beginPath(); g.moveTo(-54, -34); g.lineTo(0, 10); g.lineTo(54, -34); g.strokeStyle = '#c9b99a'; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); if (mark) { circ(0, 2, 31, '#fff', '#d9897c', 4); headMark(mark, 0, 2, 27); } }); }
function headMark(kind, x, y, r) { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); const s = r / (kind === 'rabbit' ? 62 : 50); animal(x, y + (kind === 'rabbit' ? 116 : 98) * s, s, kind); g.restore(); }
// 郵便車: 若葉色の箱形で、封筒の印つき(収集車の青緑と見分けられる緑)。o.load: 屋根の小包
function mail(x, y, s, o = {}) {
  const { sleep = 0, wheel = 0, t = 0, rot = 0, happy = 0 } = o;
  at(x, y, s, () => {
    ell(0, 2, 200, 13, 'rgba(60,50,40,.18)'); g.save(); g.translate(0, Math.sin(t * 2) * 1.5);
    rr(-190, -222, 262, 186, 30, '#86b84f', ink, 6); rr(-187, -112, 256, 74, [0, 0, 10, 10], '#5f9138'); rr(-190, -222, 262, 186, 30, null, ink, 6); envelope(-60, -146, .92);
    rr(40, -196, 160, 158, 34, '#86b84f', ink, 6); rr(43, -68, 154, 28, [0, 0, 12, 12], '#5f9138'); rr(40, -196, 160, 158, 34, null, ink, 6);
    rr(-187, -118, 256, 12, 0, '#f6ead0'); rr(43, -72, 154, 8, 0, '#f6ead0');
    rr(82, -178, 106, 72, 20, sleep > .5 ? '#9db0b8' : '#d8eef2', ink, 5); face(136, -143, sleep, t, happy);
    rr(188, -66, 22, 20, 8, sleep > .5 ? '#b9ab8c' : '#fbe08e', ink, 4); rr(-200, -50, 410, 16, 8, '#6b6f73', ink, 5); g.restore(); tyre(-115, wheel); tyre(122, wheel);
  }, rot);
}
function postbox(x, y, s, kind, bump = 0) { at(x, y, s, () => { ell(0, 4, 58, 11, 'rgba(60,50,40,.16)'); rr(-12, -84, 24, 86, 6, '#9a7455', ink, 5); rr(-72, -236 - bump * 8, 144, 158, [70, 70, 14, 14], '#d9705f', ink, 6); rr(-42, -124 - bump * 8, 84, 14, 7, '#6e3f3b'); circ(0, -176 - bump * 8, 42, '#fffaf0', ink, 4); headMark(kind, 0, -176 - bump * 8, 38); }); }
function bellIcon(x, y, wob, t) { circ(x, y, 58, '#fbf5e6', '#c9b999', 5); at(x, y, 1, () => { circ(0, 26, 8, ink); g.beginPath(); g.moveTo(-32, 20); g.quadraticCurveTo(-24, 12, -22, -6); g.arc(0, -8, 22, Math.PI, 0); g.quadraticCurveTo(24, 12, 32, 20); g.closePath(); g.fillStyle = '#efc658'; g.fill(); g.strokeStyle = ink; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); }, Math.sin(t * 7) * (.06 + wob * .3)); }

// ---- 雪の町とホイールローダー ----
const isSnow = () => G.story === 'snow' && G.phase !== 'start';
function flakes(dusk) { for (let i = 0; i < 26; i++) { const p = (G.T * (.035 + (i % 4) * .008) + i * .137) % 1; circ(W * ((i * .381) % 1) + Math.sin(G.T * .7 + i) * 14, H * p, 3 + i % 3, `rgba(255,255,255,${.85 - dusk * .3})`); } }
// o.lift: バケットの高さ(0〜1)、o.load: 雪が入っているか
function loader(x, y, s, o = {}) {
  const { sleep = 0, wheel = 0, t = 0, rot = 0, happy = 0, lift = .12 + .04 * Math.sin(t * 1.3), load = 0 } = o, bx = 158, by = -48 - lift * 120;
  at(x, y, s, () => {
    ell(0, 2, 205, 13, 'rgba(60,50,40,.18)'); g.save(); g.translate(0, Math.sin(t * 2) * 1.5);
    rr(-192, -158, 150, 98, 22, '#3f78b5', ink, 6); for (let i = 0; i < 3; i++) rr(-170 + i * 30, -136, 14, 40, 6, '#2f5f94'); rr(-70, -100, 180, 46, 12, '#3f78b5', ink, 6);
    rr(-66, -236, 156, 158, 28, '#5a93cf', ink, 6); rr(-32, -216, 112, 76, 18, sleep > .5 ? '#9db0b8' : '#d8eef2', ink, 5); rr(-12, -258, 44, 24, 11, sleep > .5 ? '#a89a72' : '#f0cf6c', ink, 5); face(26, -178, sleep, t, happy); g.restore();
    g.lineCap = 'round'; for (const [w, c] of [[30, ink], [18, '#3f78b5']]) { g.beginPath(); g.moveTo(84, -88); g.lineTo(bx, by); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    if (load) { circ(bx + 26, by - 6, 26, '#fff', '#cfdfe8', 4); circ(bx + 52, by - 2, 20, '#fff', '#cfdfe8', 4); } poly([[bx - 6, by - 34], [bx + 10, by + 4], [bx + 66, by + 16], [bx + 58, by + 38], [bx - 4, by + 36], [bx - 22, by + 4]], '#8d9a9b', ink, 6);
    for (const wx of [-112, 70]) at(wx, 0, 1.25, () => tyre(0, wheel));
  }, rot);
}
