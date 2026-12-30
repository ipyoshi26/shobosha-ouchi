'use strict';
// おてがみ とどけよう。描いた絵はこの回だけのもので、どこにも保存しない。
const CRAYON = ['#d9705f', '#e8b04a', '#7fa86b', '#5f8fb8', '#8a78b5'], PW = 600, PH = 370, WHO = ['rabbit', 'panda', 'pig'];
function drawArt(l, x, y, s) {              // 手紙の紙と、子どもの絵。x,y は紙のまん中
  at(x, y, s, () => { rr(-PW / 2, -PH / 2, PW, PH, 14, '#fffdf6', '#c9b999', 6); g.save(); g.beginPath(); g.rect(-PW / 2 + 4, -PH / 2 + 4, PW - 8, PH - 8); g.clip(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const k of l.strokes) { if (k.p.length === 1) { circ(k.p[0][0], k.p[0][1], 9, k.c); continue; } g.beginPath(); for (const [a, b] of k.p) g.lineTo(a, b); g.strokeStyle = k.c; g.lineWidth = 15; g.stroke(); } g.restore();
    if (l.stamp) at(PW / 2 - 62, -PH / 2 + 68, l.stamp, () => { rr(-40, -48, 80, 96, 6, '#fff', '#d9897c', 5); mail(0, 26, .16, { t: 1 }); }, .06); });
}
function letterScene(l, n) {
  const px = () => W / 2, py = () => H * .4, ty = () => H - 62, tx = i => W / 2 + (i - 2) * 118, bell = () => [W * .92, H * .5]; let col = n;
  const sc = { mode: 'draw', len: 0, bellOn: 0, rang: false, wob: 0, away: 0, live: new Map(), bell, paper: () => [px(), py()], stampAt: () => [px() + PW / 2 - 62, py() - PH / 2 + 68],
    add(p, id) { const a = p.x - px(), b = p.y - py(); if (Math.abs(a) > PW / 2 || Math.abs(b) > PH / 2) { this.live.delete(id); return; } let k = this.live.get(id); if (!k) { k = { c: CRAYON[col], p: [] }; this.live.set(id, k); l.strokes.push(k); } const q = k.p[k.p.length - 1], d = q ? Math.hypot(q[0] - a, q[1] - b) : 20; if (d < 5) return; k.p.push([a, b]); this.len += d; progress(); },
    down(p, id) { if (!G.hint) return; if (this.mode === 'stamp') { const [x, y] = this.stampAt(); if (near(p, x, y, 130) || near(p, px(), py(), 260)) { this.mode = 'done'; progress(); } return; }
      if (this.mode !== 'draw') return; const [bx, by] = bell(); if (this.bellOn && Math.hypot(p.x - bx, p.y - by) < 85) { this.rang = true; this.wob = 1; Sound.chime(); return; }
      if (p.y > ty() - 66) { const i = Math.round((p.x - W / 2) / 118 + 2); if (i >= 0 && i < 5) { col = i; Sound.pop(i); progress(); } return; } this.add(p, id); },
    stroke(p, d, id) { if (this.mode === 'draw' && G.hint) this.add(p, id); }, up(id) { this.live.delete(id); }, update(dt) { this.wob = Math.max(0, this.wob - dt); },
    draw() { skyland(0, n, .3); g.fillStyle = '#e3cda6'; g.fillRect(-2, H * .24, W + 4, H); for (let i = 0; i < 5; i++) { g.fillStyle = '#d8c096'; g.fillRect(-2, H * (.36 + i * .14), W + 4, 4); }
      const q = ease(this.away); if (q < 1) { drawArt(l, lerp(px(), W * .14, q), lerp(py(), H * .8, q), 1 - .82 * q); } if (q > .6) envelope(W * .14, H * .8, 1.1 * (q - .6) / .4, WHO[n]);
      mail(W * .1, H * .93, .4, { t: G.T, happy: 1 }); if (this.mode === 'draw') { rr(W / 2 - 310, ty() - 52, 620, 104, 24, '#fbf5e6', '#c9b999', 5); CRAYON.forEach((c, i) => at(tx(i), ty() - (i === col ? 16 : 0), 1, () => { rr(-17, -26, 34, 66, 8, c, ink, 4); poly([[-13, -26], [13, -26], [6, -46], [-6, -46]], c, ink, 4); })); }
      if (this.mode === 'stamp') { const [x, y] = this.stampAt(); g.setLineDash([10, 9]); rr(x - 42, y - 50, 84, 100, 6, null, '#d9897c', 4); g.setLineDash([]); }
      if (this.bellOn && this.mode === 'draw') bellIcon(...bell(), this.wob, G.T); } };
  return sc;
}
function postScene(target, n) {             // 同じ顔のポストへ
  const order = [[0, 1, 2], [2, 0, 1], [1, 2, 0]][n % 3], bx = i => W * (.36 + .24 * i), by = () => H * .9, slot = i => [bx(i), by() - 170], right = order.indexOf(target), l = { x: W * .13, y: H * .82, id: null, m: 0 };
  return { l, done: 0, bump: 0, seen: 0,
    into() { hop(l, ...slot(right), .5, () => { this.done = 1; this.bump = 1; progress(); Sound.chime(); }); },
    down(p, id) { if (G.hint && !this.done && !l.fly && l.id === null && near(p, l.x, l.y, 105)) { l.id = id; l.m = 0; progress(); } },
    stroke(p, d, id) { if (l.id === id) { l.x = p.x; l.y = p.y; l.m += d; progress(); } },
    up(id) { if (l.id !== id) return; l.id = null; let i = 0; for (const j of [1, 2]) if (Math.abs(bx(j) - l.x) < Math.abs(bx(i) - l.x)) i = j; if (l.m < 40) { if (help() > 1.6) this.into(); else hop(l, W * .13, H * .82, .3); return; }
      if (l.x < W * .24) hop(l, W * .13, H * .82, .4); else if (i === right) this.into(); else hop(l, ...slot(i), .4, () => { Sound.note(330, 0, .3, .06); this.into(); }); },   // 違うポストでも、自分で正しい所へ行く
    update(dt) { flyAll([l], dt); this.bump = Math.max(0, this.bump - dt * 2); this.seen = this.done ? Math.min(1, this.seen + dt * 2) : 0; },
    draw() { skyland(0, n + 1, .4); order.forEach((k, i) => house(bx(i), H * .58, 1.5, ['#f3dcb4', '#e8d3cc', '#d8e0cf'][k], ['#c97f63', '#7fa0b0', '#9a8fae'][k])); g.fillStyle = '#e6dac0'; g.fillRect(-2, H * .66, W + 4, H); mail(W * .13, H * .72, .46, { t: G.T, happy: this.done });
      order.forEach((k, i) => { if (this.seen && i === right) animal(bx(i) + 92, by() + 6, 1.15 * ease(this.seen), WHO[k], { t: G.T, happy: 1 }); postbox(bx(i), by(), 1, WHO[k], i === right ? Math.sin(this.bump * Math.PI) : 0); }); if (!this.done) envelope(l.x, l.y, l.fly && l.x > W * .24 ? 1 : l.id !== null ? 1.35 : 1.2, WHO[target]); },
    hintDrag: () => l.fly || l.id !== null && !l.m ? null : [[W * .13, H * .82], slot(right)] };
}
function openScene(letters) {
  const n = letters.length, x = i => W * (.5 + (i - (n - 1) / 2) * .31), y = () => H * .9; const list = letters.map((l, i) => ({ l, k: WHO[i], on: 0, p: 0 }));
  return { list, joy: 0, left: () => list.filter(u => !u.on), spot: u => [x(list.indexOf(u)), y() - 205],
    down(p) { if (!G.hint) return; const u = this.left().filter(u => { const [a, b] = this.spot(u); return Math.abs(p.x - a) < W * .15 && p.y > b - 130 && p.y < b + 230; })[0]; if (u) { u.on = 1; progress(); Sound.pop(n - this.left().length); } },
    update(dt) { for (const u of list) if (u.on) u.p = Math.min(1, u.p + dt * 1.6); },
    draw() { skyland(.35, 2, .4); g.fillStyle = '#d9cda8'; g.fillRect(-2, H * .62, W + 4, H); for (const u of list) { const i = list.indexOf(u), q = ease(u.p); animal(x(i), y(), 1.35, u.k, { t: G.T + i, happy: this.joy || (q > 0 && q < 1 ? 1 : 0) }); if (q < .5) envelope(x(i), y() - 215 + Math.sin(G.T * 3 + i) * 5, 1.25 * (1 - q), u.k); if (q > .3) drawArt(u.l, x(i), y() - 320, .5 * clamp((q - .3) / .7)); } } };
}
function mailBoxScene() { const a = G.T; return { draw() { const t = G.T - a, y = H * .84; skyland(.7, 2, .42); g.fillStyle = '#e3d2b0'; g.fillRect(-2, H * .5, W + 4, H); openBox(W * .13, y);
  const spots = [[W * .62, 'bear', 0], [W * .88, 'rabbit', 2]]; let car = W * .3; spots.forEach(([sx, k, c], i) => { const u = t - 2.6 - i * 5, on = ease(clamp(u / .8)), go = ease(clamp((u - .9) / 1.8)), off = ease(clamp((u - 2.8) / .6)), back = i ? 0 : ease(clamp((u - 3.6) / 1.2)), stop = sx - 175; if (u > 0) car = lerp(lerp(W * .3, stop, go), W * .3, back);
    animal(sx, y, 1.35, k, { t: G.T, happy: off >= 1 && u < 6 ? .7 : 0 }); if (u > 0) at(off > 0 ? lerp(stop - 10, sx - 78, off) : lerp(W * .13, lerp(W * .3, stop, go) - 10, on), off > 0 ? lerp(y - 100, y + 14, off) - Math.sin(off * Math.PI) * 40 : lerp(y - 100, y - 100, on) - Math.sin(on * Math.PI) * 80, .9, () => block(c)); });
  G.ride(car, y + 12, .42, { t: 1, wheel: car / 16 }); } }; }

async function storyMail() {
  G.label = 'mail_start'; G.scene = greetScene(); await say('hello_mail'); await say('mail_go'); G.scene = null; await journey(plan(.1), { goal: 4 });
  G.label = 'draw'; const letters = [], until4 = plan(.42);
  for (let i = 0; i < 3; i++) { const l = { strokes: [], stamp: 0 }, s = letterScene(l, i); letters.push(l); G.scene = s; const from = elapsed(), lim = from + Math.max(12, (until4 - from) / (3 - i) - 14), idle = () => [s.paper()[0] + Math.sin(G.T * 1.7) * 190, s.paper()[1] + Math.sin(G.T * 3.4) * 90, 1];
    ask('draw_hint', idle); await say(i ? 'draw2' : 'draw'); await until(() => (s.len > 150 && elapsed() > from + 9) || elapsed() > lim); s.bellOn = 1; if (!i && !s.rang) say('draw_bell');       // できあがりは子どもが決める
    await until(() => s.rang || elapsed() > lim); if (!s.rang) { ask('draw_bell', () => [s.bell()[0], s.bell()[1] + 10 + 14 * Math.sin(G.T * 5), 1]); if (i) await say('draw_bell'); const t0 = G.T; await until(() => s.rang || (G.T > t0 + plan(.04) && !fingers.size)); }
    s.mode = 'stamp'; s.live.clear(); ask('stamp', () => { const [x, y] = s.stampAt(); return [x, y + 14 * Math.sin(G.T * 5), 1]; }); await say('stamp'); await until(() => s.mode === 'done'); G.hint = null; Sound.note(140, 0, .2, .2); await anim(.3, p => l.stamp = 1.5 - .5 * p); Sound.chime(); if (!i) await say('stamp_ok'); else await wait(.8); await anim(1.2, p => s.away = p); await wait(.4); }
  G.label = 'post'; await say('mail_start');
  for (let i = 0; i < 3; i++) { G.scene = null; await journey(plan(.42 + .3 * (i + 1) / 3) - 14, {}); const s = postScene(i, i); G.scene = s; ask('post_hint', null, () => s.hintDrag()); await say('post'); await until(() => s.done); G.hint = null; await wait(.6); await say('post_ok'); await wait(1); }
  G.label = 'open'; const o = openScene(letters); G.scene = o; ask('open_hint', () => { const u = o.left()[0]; if (!u) return null; const [x, y] = o.spot(u); return [x, y + 12 * Math.sin(G.T * 5), 1]; }); await say('open'); await until(() => !o.left().length); G.hint = null; await wait(1); o.joy = .7; Sound.chime(); await say('open_ok', 1.12); o.joy = 0; await wait(5);   // 絵をゆっくり見る時間
  G.label = 'mail_home'; await say('mail_home'); G.scene = null; await journey(plan(.88), { dusk: .4, plain: true }); await ending();
}
async function boxMail() { G.label = 'box'; G.scene = mailBoxScene(); await say('mail_box'); await wait(4); await say('mail_ask'); await wait(4.5); }
