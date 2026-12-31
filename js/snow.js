'use strict';
// ゆきかき だいさくせん
const PAL = ['rabbit', 'bear', 'pig', 'cat', 'panda', 'sheep'];
function plowScene(n) {        // 雪を指で押して、道をひらく。2人なら両側から
  const yc = () => H * .75, half = 92, bl = []; for (let i = 0; i < 12; i++) for (let j = -1; j < 2; j++) bl.push({ x: .17 + i * .058 + (j ? .012 : 0), dy: j * 56, r: 40 + (i * 7 + j * 5) % 9, done: 0 });
  const px = q => q.x * W, py = q => yc() + q.dy;
  return { bl, lx: W * .1, wet: 0, happy: 0, left: () => bl.filter(q => !q.done), px, py,
    // バケットの幅で押す。雪はいつも道の外へ向かうので、まんなかをまっすぐなぞるだけでも道がひらく
    push(p, d) { if (!G.hint) return; const R = 116; for (const q of this.left()) { const dx = px(q) - p.x, dy = py(q) - p.y, l = Math.hypot(dx, dy); if (l > R) continue; const s = Math.abs(q.dy) > 20 ? Math.sign(q.dy) : Math.abs(dy) > 4 ? Math.sign(dy) : (q.r % 2 ? 1 : -1), m = Math.min(d, 60) * (l < 60 ? .3 : .2) * help(); q.x += clamp(dx / (l || 1), -1, 1) * m * .3 / W; q.dy += s * m; this.wet = .15; progress(); if (Math.abs(q.dy) > half + 14) { q.done = 1; q.dy = Math.sign(q.dy) * (half + 30 + (q.r % 5) * 5); Sound.pop(bl.length - this.left().length); } } },
    stroke(p, d) { this.push(p, d); }, down(p) { this.push(p, 60); this.push(p, 60); },
    update(dt) { this.wet -= dt; Sound.water(this.wet > 0, 'rub'); const f = [...fingers.values()][0]; let want = this.lx; if (f && Math.abs(f.y - yc()) < 190) want = clamp(f.x - 150, W * .1, W * .74); this.lx += clamp(want - this.lx, -260 * dt, 260 * dt); },
    draw() { skyland(.05, n, .42); tree(W * .3, H * .53, .95); tree(W * .56, H * .52, .8); house(W * .9, H * .6, 1.7, ['#f3dcb4', '#e8d3cc', '#d8e0cf'][n % 3], ['#c97f63', '#9a8fae', '#7fa0b0'][n % 3]);
      g.fillStyle = '#d9cdb4'; g.fillRect(-2, yc() - half, W + 4, half * 2); g.fillStyle = '#cbbd9f'; g.fillRect(-2, yc() - half, W + 4, 7); g.fillRect(-2, yc() + half - 7, W + 4, 7);
      const ball = q => { circ(px(q), py(q), q.r, '#fbfdff', '#cbdbe5', 4); circ(px(q) - q.r * .3, py(q) - q.r * .3, q.r * .25, '#fff'); };
      for (const q of bl) if (q.dy < -half) ball(q); animal(W * .95, yc() + 26, 1.05, PAL[n % 6], { t: G.T, happy: this.happy }); loader(this.lx, yc() + 56, .56, { t: G.T, happy: this.happy, lift: .02, load: this.wet > 0, wheel: this.lx / 24 }); for (const q of bl) if (q.dy >= -half) ball(q); } };
}
const KX = [.5, .8, .2];
function dome(x, y, w, h, f = 1) { ell(x, y + 6, w * .58, 20, '#c3d3de'); g.beginPath(); g.moveTo(x - w / 2, y + 4); g.bezierCurveTo(x - w / 2, y - h * 1.32 * f, x + w / 2, y - h * 1.32 * f, x + w / 2, y + 4); g.closePath(); g.fillStyle = '#fbfdff'; g.fill(); g.strokeStyle = '#c3d3de'; g.lineWidth = 5; g.stroke(); }
function hut(x, y, s, glow = 1) { at(x, y, s, () => { dome(0, 0, 330, 235); g.beginPath(); g.moveTo(-62, 4); g.lineTo(-62, -70); g.arc(0, -70, 62, Math.PI, 0); g.lineTo(62, 4); g.closePath(); g.fillStyle = mix('#6d7f96', '#f3c983', glow); g.fill(); g.strokeStyle = '#b4c6d3'; g.lineWidth = 5; g.stroke(); }); }
function kamaScene(built) {
  const cx = () => W * .52, cy = () => H * .88, NEED = 8, heaps = () => [[W * .13, H * .86], [W * .9, H * .86]];
  return { mode: 'pile', n: 0, pats: 0, squash: 0, clumps: [], spots: [[-30, -40], [30, -40], [-26, -92], [28, -92], [0, -66]].map(([x, y]) => ({ x, y, life: 1 })), wet: 0, happy: 0, lt: 0,
    left() { return this.spots.filter(q => q.life > 0); }, heap(p) { return heaps().find(([x, y]) => near(p, x, y - 40, 165)); }, top() { return [cx(), cy() - 60 - 22 * this.n]; }, heaps,
    down(p, id) { if (!G.hint) return; if (this.mode === 'pile' && this.n + this.clumps.length < NEED && this.heap(p)) { this.clumps.push({ x: p.x, y: p.y, id }); progress(); Sound.pop(this.n); }
      if (this.mode === 'spat' && near(p, cx(), cy() - 110, 250)) { this.pats++; this.squash = 1; progress(); Sound.note(170, 0, .16, .18); } if (this.mode === 'hole') this.rub(p, 45); },
    stroke(p, d, id) { const c = this.clumps.find(c => c.id === id); if (c) { c.x = p.x; c.y = p.y; progress(); if (Math.abs(p.x - cx()) < 150 && p.y > cy() - 330) this.drop(c, .35); } if (this.mode === 'hole') this.rub(p, d); },
    up(id) { const c = this.clumps.find(c => c.id === id); if (c) this.drop(c, .8); },
    drop(c, dur) { c.id = null; const [x, y] = this.top(); hop(c, x + Math.sin(this.n * 2.4) * 40, y, dur, () => { this.clumps.splice(this.clumps.indexOf(c), 1); this.n++; progress(); Sound.note(150 + this.n * 14, 0, .22, .16); }); },
    rub(p, d) { if (!G.hint) return; for (const q of this.left()) if (Math.hypot(p.x - cx() - q.x, p.y - cy() - q.y) < 40 + 22 * help()) { q.life -= help() * d / 330; this.wet = .15; progress(); if (q.life <= 0) Sound.pop(this.spots.length - this.left().length); } },
    update(dt) { flyAll(this.clumps, dt); this.squash = Math.max(0, this.squash - dt * 4); this.wet -= dt; Sound.water(this.wet > 0, 'rub'); this.lt = clamp(this.lt + (this.clumps.length ? dt * 2 : -dt * 2)); },
    draw() { skyland(.12, 2, .4); built.forEach((_, i) => hut(W * [.27, .74][i], H * .58, .5, .7)); tree(W * .5, H * .5, .8); loader(W * .27, H * .76, .62, { t: G.T, lift: .1 + .8 * this.lt, load: this.lt > .3, happy: this.happy });
      if (this.mode === 'pile') for (const [x, y] of heaps()) { circ(x - 62, y - 30, 58, '#fbfdff', '#cbdbe5', 4); circ(x + 56, y - 26, 54, '#fbfdff', '#cbdbe5', 4); circ(x, y - 58, 70, '#fbfdff', '#cbdbe5', 4); }
      const f = this.mode === 'pile' ? this.n / NEED : 1; if (f > 0) dome(cx(), cy(), 330 * (.55 + .45 * f), 235 * (.25 + .75 * f), 1 - .05 * this.squash);
      if (this.mode === 'spat' || this.mode === 'pile') for (let i = 0; i < this.n; i++) { const a = i / NEED * Math.PI, k = clamp(1 - this.pats / 5); if (k) circ(cx() - Math.cos(a + .2) * 120 * f, cy() - Math.sin(a + .2) * 150 * f, 26 * k, '#fbfdff', '#d5e2ea', 4); }
      if (this.mode === 'hole' || this.mode === 'done') { const open = 1 - this.left().reduce((s, q) => s + q.life, 0) / 5; g.save(); g.beginPath(); g.moveTo(cx() - 62, cy() + 4); g.lineTo(cx() - 62, cy() - 70); g.arc(cx(), cy() - 70, 62, Math.PI, 0); g.lineTo(cx() + 62, cy() + 4); g.closePath(); g.fillStyle = mix('#dbe6ed', this.happy ? '#f3c983' : '#6d7f96', .25 + .75 * open); g.fill(); g.strokeStyle = '#b4c6d3'; g.lineWidth = 5; g.stroke(); g.clip(); for (const q of this.left()) { g.globalAlpha = .3 + .6 * q.life; circ(cx() + q.x, cy() + q.y, 40, '#eef4f8', '#cbdbe5', 3); } g.restore(); g.globalAlpha = 1; }
      for (const c of this.clumps) circ(c.x, c.y, 40, '#fbfdff', '#cbdbe5', 4); },
    hintDrag() { if (this.n + this.clumps.length >= NEED) return null; const h = heaps()[this.n % 2]; return [[h[0], h[1] - 50], [cx(), cy() - 110]]; } };
}
function inviteScene(kinds, dusk) {
  const hx = () => W * .74, hy = () => H * .84, pals = kinds.map((k, i) => ({ k, x: -80 - i * 110, y: 0, in: 0, id: null, m: 0 })), home = i => [W * (.1 + .15 * i), H * (i % 2 ? .93 : .82)];
  return { pals, come: 0, eat: 0, left: () => pals.filter(u => !u.in),
    arrive(p) { pals.forEach((u, i) => { const [x, y] = home(i); u.x = lerp(-90 - i * 120, x, p); u.y = y; }); },
    into(u) { u.id = null; const i = pals.indexOf(u); u.walk = { x: u.x, y: u.y, p: 0, tx: hx() + (i - (pals.length - 1) / 2) * 92, ty: hy() + 12 + (i % 2) * 6 }; },
    down(p, id) { if (!G.hint) return; const u = this.left().find(u => !u.walk && u.id === null && near(p, u.x, u.y - 75, 95)); if (u) { u.id = id; u.m = 0; progress(); } },
    stroke(p, d, id) { const u = pals.find(u => u.id === id); if (!u) return; u.x = p.x; u.y = clamp(p.y + 70, H * .66, H * .97); u.m += d; progress(); if (near({ x: u.x, y: u.y }, hx(), hy(), 150)) this.into(u); },
    up(id) { const u = pals.find(u => u.id === id); if (!u) return; if (u.m < 40 || u.x > W * .5) this.into(u); else u.id = null; },     // 触っただけでも、歩いていく
    update(dt) { for (const u of pals) if (u.walk && !u.in) { const w = u.walk; w.p = Math.min(1, w.p + dt / 1.3); u.x = lerp(w.x, w.tx, ease(w.p)); u.y = lerp(w.y, w.ty, ease(w.p)); if (w.p >= 1) { u.in = 1; progress(); Sound.pop(pals.length - this.left().length); } } },
    draw() { skyland(dusk, 1, .4); tree(W * .42, H * .53, .9); g.fillStyle = mix('#d9cdb4', '#8d8798', dusk * .7); g.beginPath(); g.moveTo(-5, H * .76); g.quadraticCurveTo(W * .4, H * .74, hx(), hy() - 10); g.lineTo(hx() + 40, hy() + 30); g.quadraticCurveTo(W * .4, H * .98, -5, H * .98); g.fill(); hut(hx(), hy() - 8, 1.45, 1); loader(W * .3, H * .66, .42, { t: G.T, happy: 1 });
      [...pals].sort((a, b) => a.y - b.y).forEach(u => animal(u.x, u.y, u.id !== null ? 1.2 : 1.05, u.k, { t: G.T + u.x * .001, happy: u.walk && !u.in || this.come && this.come < 1 || this.eat ? .6 : 0 })); },
    hintDrag() { const u = this.left().find(u => !u.walk && u.id === null); return u ? [[u.x, u.y - 75], [hx() - 40, hy() - 75]] : null; } };
}
function roadBoxScene() { const a = G.T; return { draw() { const t = G.T - a, y = H * .84; skyland(.7, 2, .42); g.fillStyle = '#e3d2b0'; g.fillRect(-2, H * .5, W + 4, H); const X = i => W * .3 + i * 66, N = Math.floor(W * .5 / 66); animal(W * .92, y + 6, 1.35, 'bear', { t: G.T, happy: t > 12.4 ? .7 : 0 });
  const put = (i, row) => { const p = ease(clamp((t - 2.4 - i * .55 - row * .25) / .6)); at(lerp(W * .12, X(i), p), lerp(y - 100, row ? y + 56 : y - 56, p) - Math.sin(p * Math.PI) * 90, .9, () => block((i + row) % 3)); }; g.fillStyle = 'rgba(120,100,80,.12)'; g.fillRect(X(0) - 34, y - 58, N * 66, 66);
  for (let i = 0; i < N; i++) put(i, 0); const go = ease(clamp((t - 2.4 - N * .55 - .6) / 3.4)), car = lerp(W * .3 - 60, X(N - 1) + 40, go); if (t > 2.4 + N * .55) G.ride(car, y + 6, .3, { t: 1, wheel: car / 11 }); for (let i = 0; i < N; i++) put(i, 1); openBox(W * .12, y); } }; }

async function storySnow() {
  G.label = 'snow_start'; G.scene = greetScene(); await say('hello_snow'); await say('snow_go'); G.scene = null; await journey(plan(.09), {});
  G.label = 'plow'; for (let n = 0; n < 9; n++) { const s = plowScene(n); G.scene = s; ask('plow_hint', () => { const q = s.left()[0]; return q ? [s.px(q), s.py(q) + 40 * Math.sin(G.T * 4), 1] : null; }); if (n < 2) await say('plow'); await until(() => s.left().length <= 2); G.hint = null; for (const q of s.left()) { q.dy = (q.dy >= 0 ? 1 : -1) * 124; q.done = 1; } Sound.water(false); s.happy = 1; Sound.chime(); await wait(.6); if (n < 3) await say('plow_ok'); await wait(1); if (elapsed() + 18 > plan(.4)) break; G.scene = null; await drive({}); }
  G.label = 'kama'; const built = [];
  for (let i = 0; i < 3; i++) { const s = kamaScene(built); G.scene = s; ask('pile_hint', null, () => s.hintDrag()); await say(i ? 'pile2' : 'pile'); await until(() => s.n >= 8); G.hint = null; await wait(.4);
    s.mode = 'spat'; ask('snow_pat', () => [W * .52 + 90 * Math.sin(G.T * 1.3), H * .88 - 130 + 16 * Math.sin(G.T * 6), 1]); await say('snow_pat'); await until(() => s.pats >= 5); G.hint = null; await wait(.4);
    s.mode = 'hole'; ask('hole_hint', () => { const q = s.left()[0]; return q ? [W * .52 + q.x + 24 * Math.sin(G.T * 5), H * .88 + q.y, 1] : null; }); await say('hole'); await until(() => !s.left().length); G.hint = null; Sound.water(false); s.mode = 'done'; s.happy = 1; Sound.chime(); await say('kama_ok'); if (!i) await say('kama_safe'); await wait(1); built.push(1); if (elapsed() + 45 > plan(.68)) break; }
  G.label = 'invite'; for (let r = 0; r < 5; r++) { const v = inviteScene(r % 2 ? ['panda', 'cat', 'sheep'] : ['rabbit', 'bear', 'pig'], Math.min(.5, .3 + r * .06)); G.scene = v; await anim(2.4, p => { v.come = p; v.arrive(p); }); ask('invite_hint', null, () => v.hintDrag()); await say(r ? 'invite2' : 'invite'); await until(() => !v.left().length); G.hint = null; Sound.chime(); v.eat = 1; await say('invite_ok', 1.12); await wait(1.5); if (elapsed() + 45 > plan(.88)) break; }
  G.label = 'snow_home'; await say('snow_home'); G.scene = null; await journey(plan(.88), { dusk: .45, plain: true }); await ending();
}
async function boxSnow() { G.label = 'box'; G.scene = roadBoxScene(); await say('snow_box'); await wait(4); await say('snow_ask'); await wait(4.5); }
