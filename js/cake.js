'use strict';
// すなばの ケーキやさん
const hop = (o, x, y, dur = .7, then) => { o.fly = { x0: o.x, y0: o.y, x1: x, y1: y, p: 0, dur, then }; };
function flyAll(list, dt) { for (const o of list) if (o.fly) { const f = o.fly; f.p = Math.min(1, f.p + dt / f.dur); const q = ease(f.p); o.x = lerp(f.x0, f.x1, q); o.y = lerp(f.y0, f.y1, q) - Math.sin(q * Math.PI) * 90; if (f.p >= 1) { o.fly = null; f.then?.(o); } } }
const near = (p, x, y, r) => Math.hypot(p.x - x, p.y - y) < r * (.8 + .2 * help());

function sandScene() {
  const mx = () => W * .73, my = () => H * .9, sx = () => W * .19, sy = () => H * .84;
  const T = [{ w: 330, h: 150, need: 6 }, { w: 220, h: 120, need: 4 }];
  const sc = { tier: 0, mode: '', n: 0, pats: 0, squash: 0, lift: 0, clumps: [], ready: 0, tip: null,
    base() { return my() - (this.tier ? T[0].h : 0); }, top() { return this.base() - T[this.tier].h; }, full() { return this.n >= T[this.tier].need; },
    set(tier) { this.tier = tier; this.mode = 'scoop'; this.n = this.pats = this.lift = 0; this.clumps = []; },
    free() { return T[this.tier].need - this.n - this.clumps.length; },
    down(p, id) { if (!G.hint) return;
      if (this.mode === 'scoop' && this.free() > 0 && near(p, sx(), sy() - 20, 230)) { this.clumps.push({ x: p.x, y: p.y, id }); progress(); Sound.pop(this.n); }
      if (this.mode === 'pat' && near(p, mx(), this.top() + 40, 230)) { this.pats++; this.squash = 1; progress(); Sound.note(150, 0, .18, .2); }
      if (this.mode === 'lift' && near(p, mx(), this.top() + 60, 250)) { this.lift += .16; this.ly = p.y; progress(); } },
    stroke(p, d, id) { const c = this.clumps.find(c => c.id === id); if (c) { c.x = p.x; c.y = p.y; if (Math.abs(p.x - mx()) < T[this.tier].w * .5 + 30 && p.y > this.top() - 170) this.drop(c); }
      if (this.mode === 'lift' && this.ly !== undefined) { this.lift += Math.max(0, this.ly - p.y) / 280; this.ly = p.y; if (d) progress(); } },
    up(id) { const c = this.clumps.find(c => c.id === id); if (c) { c.id = null; this.drop(c, 1); } this.ly = undefined; },
    drop(c, far) { c.id = null; hop(c, mx() + (Math.random() - .5) * 80, this.top() + 60, far ? .9 : .35, () => { this.clumps.splice(this.clumps.indexOf(c), 1); this.n++; progress(); Sound.note(110 + this.n * 12, 0, .22, .2); }); },
    update(dt) { flyAll(this.clumps, dt); this.squash = Math.max(0, this.squash - dt * 4); this.ready = this.lift >= 1; const c = this.clumps[0]; this.tip = c ? [c.x, c.y - 34] : null; },
    draw() { skyland(0, 2, .36); tree(W * .06, H * .5, .9); g.fillStyle = '#efdcb1'; g.fillRect(-2, H * .66, W + 4, H); ell(W * .5, H * .66, W * .62, 26, '#efdcb1');
      const dx = W * .45, dy = H * .82, s = .86; digger(dx, dy, s, { t: G.T, happy: this.ready, tip: this.tip && [(this.tip[0] - dx) / s, (this.tip[1] - dy) / s], load: 0 });
      ell(sx(), sy() + 34, 200, 34, '#d2b27c'); g.beginPath(); g.moveTo(sx() - 185, sy() + 40); g.quadraticCurveTo(sx() - 20, sy() - 250, sx() + 185, sy() + 40); g.closePath(); g.fillStyle = '#dfc18c'; g.fill(); for (let i = 0; i < 12; i++) circ(sx() - 90 + (i * 47) % 180, sy() - 20 + (i * 29) % 50, 3, '#c6a368');
      ell(mx(), my() + 4, 210, 20, '#cbb07e'); if (this.tier) tierCake(mx(), my(), T[0]);
      const k = T[this.tier], b = this.base(), up = clamp(this.lift) * 260;
      if (this.mode) { const f = this.mode === 'scoop' ? this.n / k.need : 1; if (this.mode === 'lift') tierCake(mx(), b, k); g.globalAlpha = clamp(3 * (1.02 - this.lift));
        const y = b - up, sq = this.squash * 8; if (this.mode !== 'lift') rr(mx() - k.w / 2 + 8, y - k.h * f + sq, k.w - 16, k.h * f - sq, [this.mode === 'pat' ? 4 : 30, this.mode === 'pat' ? 4 : 30, 0, 0], '#dfc18c'); g.globalAlpha *= this.mode === 'lift' ? 1 : .55;
        rr(mx() - k.w / 2, y - k.h, k.w, k.h, 8, '#7fa9c9', ink, 6); g.globalAlpha = clamp(3 * (1.02 - this.lift)); rr(mx() - k.w / 2 - 12, y - k.h - 8, k.w + 24, 18, 9, '#6b95b6', ink, 5); g.globalAlpha = 1; }
      for (const c of this.clumps) { circ(c.x, c.y, 32, '#dfc18c', '#c6a368', 4); circ(c.x - 8, c.y - 6, 3, '#c6a368'); circ(c.x + 9, c.y + 5, 3, '#c6a368'); }
    }, sand: () => [sx(), sy() - 40], mold() { return [mx(), this.top() + 40]; } };
  return sc;
}
function tierCake(x, y, k) { rr(x - k.w / 2, y - k.h, k.w, k.h, [16, 16, 4, 4], '#dfc18c', '#b8965c', 5); for (let i = 0; i < 9; i++) circ(x - k.w * .42 + (i * 53) % (k.w * .84), y - k.h * .2 - (i * 37) % (k.h * .6), 3, '#c6a368'); }

const TIERS = [{ w: 460, h: 165 }, { w: 300, h: 130 }];
function cakeBody(x, y) { ell(x, y + 6, 290, 26, '#f7f2e6'); ell(x, y + 2, 262, 18, '#e4dccb'); tierCake(x, y, TIERS[0]); tierCake(x, y - TIERS[0].h, TIERS[1]); }
function decoScene() {
  const cx = () => W * .5, cy = () => H * .75, ty = () => H - 66, tx = i => W / 2 + (i - 2) * 138, bell = () => [W * .9, H * .42];
  const rects = () => [[cx() - 230, cy() - 165, 460, 165], [cx() - 150, cy() - 295, 300, 130]];
  return { list: [], bellOn: 0, rang: false, taps: 0, wob: 0,
    snap(p) { let best, bd = 1e9; for (const [x, y, w, h] of rects()) { const q = { x: clamp(p.x, x + 18, x + w - 18), y: clamp(p.y, y + 4, y + h - 20) }, d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = q; } } return { ...best, d: bd }; },
    down(p, id) { if (!G.hint) return; const [bx, by] = bell(); if (this.bellOn && Math.hypot(p.x - bx, p.y - by) < 85) { this.rang = true; this.wob = 1; Sound.chime(); return; }
      const o = [...this.list].reverse().find(o => !o.fly && !o.id && Math.hypot(o.x - p.x, o.y - p.y) < 34);
      if (o) { o.id = id; o.m = 99; progress(); return; }
      if (p.y > ty() - 70) { const i = clamp(Math.round((p.x - W / 2) / 138 + 2), 0, 4); if (Math.abs(p.x - tx(i)) > 85) return; if (this.list.length >= 300) return; this.list.push({ k: DECO[i], x: p.x, y: p.y, id, m: 0, r: Math.sin(this.list.length * 2.3) * .4 }); progress(); Sound.pop(i); } },
    stroke(p, d, id) { const o = this.list.find(o => o.id === id); if (o) { o.x = p.x; o.y = p.y; o.m += d; progress(); } },
    up(id) { const o = this.list.find(o => o.id === id); if (!o) return; o.id = null; progress(); let q = this.snap(o);
      if (o.m < 40) { const n = this.taps++, r = rects()[n % 3 === 2 ? 1 : 0]; q = { x: r[0] + 30 + (n * 97) % (r[2] - 60), y: r[1] + 12 + (n * 61) % (r[3] - 50), d: 99 }; }   // 触っただけでも、ケーキにとびのる
      if (q.d < 2) Sound.pop(this.list.length); else hop(o, q.x, q.y, .5, () => Sound.pop(this.list.length)); },
    update(dt) { flyAll(this.list, dt); this.wob = Math.max(0, this.wob - dt); },
    draw() { skyland(0, 1, .36); g.fillStyle = '#efdcb1'; g.fillRect(-2, H * .58, W + 4, H); digger(W * .13, H * .72, .5, { t: G.T, happy: 1 }); rr(cx() - 330, cy() + 8, 660, 26, 13, '#c99a63', ink, 5);
      cakeBody(cx(), cy()); rr(W / 2 - 360, ty() - 56, 720, 112, 24, '#fbf5e6', '#c9b999', 5); DECO.forEach((k, i) => deco(k, tx(i), ty(), 1.35));
      for (const o of this.list) deco(o.k, o.x, o.y, o.id ? 1.35 : 1, o.r);
      if (this.bellOn) { const [x, y] = bell(); g.globalAlpha = clamp(this.bellOn); circ(x, y, 58, '#fbf5e6', '#c9b999', 5); at(x, y, 1, () => { circ(0, 26, 8, ink); g.beginPath(); g.moveTo(-32, 20); g.quadraticCurveTo(-24, 12, -22, -6); g.arc(0, -8, 22, Math.PI, 0); g.quadraticCurveTo(24, 12, 32, 20); g.closePath(); g.fillStyle = '#efc658'; g.fill(); g.strokeStyle = ink; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); }, Math.sin(G.T * 7) * (.06 + this.wob * .3)); g.globalAlpha = 1; } },
    hintDrag() { const i = this.list.length % 5; return [[tx(i), ty()], [cx() - 120 + (this.list.length * 71) % 240, cy() - 90]]; }, bell };
}
function slice(x, y, s, ds) { at(x, y, s, () => { ell(0, 6, 62, 13, '#f7f2e6'); ell(0, 3, 50, 8, '#ded5c2'); tierCake(0, 2, { w: 80, h: 54 }); ds.forEach((k, i) => deco(k, (i - 1) * 24, i === 1 ? -60 : -52, .62)); }); }
function serveScene(kinds, decos, dusk) {
  const ax = i => W * (.4 + .23 * i), ay = () => H * .72, px = i => W * (.14 + .15 * i), py = () => H * .93;
  const guests = kinds.map(k => ({ k, fed: 0, plate: null })), plates = kinds.map((_, i) => ({ x: px(i), y: py(), id: null, to: null, ds: [0, 1, 2].map(j => decos.length ? decos[(i * 3 + j) % decos.length] : DECO[(i + j) % 5]) }));
  return { guests, plates, come: 0, eat: 0, dusk, left() { return guests.filter(u => !u.fed); },
    give(q, i) { const u = guests[i]; q.to = i; u.plate = q; hop(q, ax(i), ay() + 44, .5, () => { u.fed = 1; progress(); Sound.pop(i * 2); }); },
    down(p, id) { if (!G.hint) return; const q = plates.find(q => q.to === null && !q.fly && q.id === null && near(p, q.x, q.y - 20, 85)); if (q) { q.id = id; q.m = 0; progress(); } },
    stroke(p, d, id) { const q = plates.find(q => q.id === id); if (q) { q.x = p.x; q.y = p.y + 20; q.m += d; } },
    up(id) { const q = plates.find(q => q.id === id); if (!q) return; q.id = null; const open = guests.map((u, i) => i).filter(i => !guests[i].plate).sort((a, b) => Math.hypot(q.x - ax(a), q.y - ay()) - Math.hypot(q.x - ax(b), q.y - ay())); if (open.length) this.give(q, open[0]); },   // どこで放しても、近くの子に届く
    update(dt) { flyAll(plates, dt); },
    draw() { skyland(this.dusk, 1, .4); g.fillStyle = mix('#efdcb1', '#a99489', this.dusk * .7); g.fillRect(-2, H * .56, W + 4, H); digger(W * .12, H * .72, .5, { t: G.T, happy: 1 });
      guests.forEach((u, i) => animal(lerp(W + 150 + i * 160, ax(i), ease(this.come)), ay(), 1.35, u.k, { t: G.T + i, eat: this.eat && u.fed, happy: this.come < 1 ? .6 : 0 }));
      if (!this.eat) guests.forEach((u, i) => { if (!u.fed && this.come >= 1) { ell(ax(i), ay() + 48, 60, 12, 'rgba(255,253,242,.55)'); } }); for (const q of plates) slice(q.x, q.y, 1.15, q.ds); },
    hintDrag() { const q = plates.find(q => q.to === null && !q.fly); const i = guests.findIndex(u => !u.plate); return q && i >= 0 ? [[q.x, q.y - 20], [ax(i), ay() + 30]] : null; } };
}
const CBLK = [[-64, 0, 1], [0, 0, 0], [64, 0, 2], [-32, -56, 2], [32, -56, 1], [0, -112, 0]];
function openBox(x, y) { rr(x - 125, y - 110, 250, 115, 12, '#c99a63', ink, 6); rr(x - 45, y - 76, 90, 20, 10, '#8a6a4a'); }
const block = c => rr(-29, -56, 58, 56, 8, ['#e0a24a', '#7fa0b0', '#8fb07a'][c], ink, 4);
function cakeBoxScene() { const a = G.T; return { draw() { const t = G.T - a, y = H * .84, bx = W * .19, cx = W * .52, done = t > 9.6; skyland(.7, 2, .42); g.fillStyle = '#e3d2b0'; g.fillRect(-2, H * .5, W + 4, H);
  animal(W * .82, y, 1.9, 'bear', { t: G.T, sad: !done, eat: done, happy: 0 }); ell(cx, y + 8, 135, 20, '#f7f2e6'); ell(cx, y + 4, 112, 13, '#ded5c2');
  CBLK.forEach(([x, by, c], i) => { const p = ease(clamp((t - 3.6 - i * .9) / .8)); at(lerp(bx - 70 + (i % 3) * 65, cx + x, p), lerp(y - 100 - (i % 2) * 20, y + by, p) - Math.sin(p * Math.PI) * 90, 1, () => block(c)); }); openBox(bx, y); } }; }

async function storyCake() {
  G.label = 'cake_start'; G.scene = greetScene(); await say('hello_cake'); await say('cake_go'); G.scene = null; await journey(plan(.1), { goal: 3 });
  G.label = 'dig'; const s = sandScene(); G.scene = s;
  for (let i = 0; i < 2; i++) { s.set(i); ask('dig_hint', null, () => s.free() > 0 || s.clumps.length ? [s.sand(), s.mold()] : null); await say(i ? 'dig2' : 'dig'); await until(() => s.full()); G.hint = null; Sound.chime(); await wait(.6);
    s.mode = 'pat'; ask('pat', () => [W * .73, s.mold()[1] - 10 + 18 * Math.sin(G.T * 5), 1]); await say('pat'); await until(() => s.pats >= 3); G.hint = null; await wait(.4);
    s.mode = 'lift'; ask('lift', null, () => [[W * .73, s.mold()[1] + 30], [W * .73, s.mold()[1] - 190]]); await say('lift'); await until(() => s.lift >= 1); G.hint = null; Sound.chime(); await say('cake_out'); await wait(.5); }
  G.label = 'deco'; const d = decoScene(); G.scene = d; const from = elapsed(), end = Math.max(plan(.68), from + plan(.15)); ask('deco_hint', null, () => d.hintDrag()); await say('deco');
  await until(() => elapsed() > from + (end - from) * .55 && d.list.length >= 3); d.bellOn = 1;                      // ベルは早めに出し、できあがりは子どもが決める
  await until(() => d.rang || elapsed() > end); if (!d.rang) { ask('deco_bell', () => [d.bell()[0], d.bell()[1] + 10 + 14 * Math.sin(G.T * 5), 1]); await say('deco_bell'); const t0 = G.T; await until(() => d.rang || (G.T > t0 + plan(.08) && !fingers.size)); }
  G.hint = null; await wait(1.2);
  G.label = 'serve'; const used = d.list.map((_, i, a) => a[(i * 7) % a.length].k).slice(0, 9);
  for (let r = 0; r < 2; r++) { const v = serveScene(r ? ['pig', 'panda', 'rabbit'] : ['rabbit', 'cat', 'sheep'], used, r ? .55 : .3); G.scene = v; await anim(2.2, p => v.come = p);
    ask('serve_hint', null, () => v.hintDrag()); await say(r ? 'serve2' : 'serve'); await until(() => !v.left().length); G.hint = null; Sound.chime(); v.eat = 1; await say('amu', 1.12); await wait(1.5); if (elapsed() + 28 > plan(.88)) break; }
  await ending();
}
async function boxCake() { G.label = 'box'; G.scene = cakeBoxScene(); await say('cake_bear'); await wait(3.5); await say('cake_ask'); await wait(4); }
