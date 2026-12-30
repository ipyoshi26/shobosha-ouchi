'use strict';
// まちを ぴかぴかに
const ROUNDS = [['bag', 'box', 'can', 'bag', 'paper', 'box'], ['bottle', 'bag', 'box', 'can', 'bag', 'box', 'paper'], ['paper', 'bag', 'bottle', 'box', 'bag', 'can', 'bag', 'paper'], ['bag', 'can', 'box', 'paper', 'bag', 'bottle', 'box', 'bag']];
function pickScene(n) {
  const gx = () => W * .73, gy = () => H * .84, s = 1.15, mouth = () => [gx() - 180 * s, gy() - 96 * s];
  const items = ROUNDS[n % 4].map((k, i, a) => ({ k, x: W * (.07 + .36 * i / (a.length - 1)), y: H * (i % 2 ? .9 : .74), id: null, gone: 0, r: Math.sin(i * 3 + n) * .25 }));
  return { items, chew: 0, go: 0, left: () => items.filter(o => !o.gone),
    eat(o, dur) { const [x, y] = mouth(); hop(o, x, y, dur, () => { o.gone = 1; this.chew = 1; progress(); Sound.pop(items.length - this.left().length); }); },
    down(p, id) { if (!G.hint) return; const o = this.left().filter(o => !o.fly && o.id === null).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (o && near(p, o.x, o.y, 75)) { o.id = id; o.m = 0; progress(); } },
    stroke(p, d, id) { const o = items.find(o => o.id === id); if (!o) return; o.x = p.x; o.y = p.y; o.m += d; progress(); const [x, y] = mouth(); if (near(p, x, y, 110)) { o.id = null; this.eat(o, .25); } },
    up(id) { const o = items.find(o => o.id === id); if (!o) return; o.id = null; const [x, y] = mouth(); if (o.m < 40 || near(o, x, y, 230)) this.eat(o, .8); else o.y = clamp(o.y, H * .66, H * .93); },   // 触っただけでも、口へとんでいく
    update(dt) { flyAll(items, dt); this.chew = Math.max(0, this.chew - dt * 1.4); },
    draw() { skyland(0, n, .42); for (let i = 0; i < 4; i++) (i + n) % 3 ? house(W * (.1 + .27 * i), H * .56, 1.05, ['#f3dcb4', '#e8d3cc', '#d8e0cf'][(i + n) % 3], ['#c97f63', '#7fa0b0', '#9a8fae'][(i + n) % 3]) : tree(W * (.1 + .27 * i), H * .57, 1); g.fillStyle = '#e6dac0'; g.fillRect(-2, H * .62, W + 4, H); g.fillStyle = '#d6c8aa'; g.fillRect(-2, H * .62, W + 4, 8);
      const held = items.some(o => o.id !== null || o.fly); garbage(gx() + this.go * W * .6, gy(), s, { t: G.T, mouth: this.chew ? .3 + .7 * Math.abs(Math.sin(this.chew * 9)) : held ? 1 : .55, happy: this.chew || this.go, wheel: this.go * 20 });
      for (const o of this.left()) { if (o.id === null && !o.fly) ell(o.x, o.y + 38, 34, 7, 'rgba(60,50,40,.15)'); litter(o.k, o.x, o.y, o.fly ? 1.1 * (1 - .5 * o.fly.p) : o.id !== null ? 1.3 : 1.1, o.r); } },
    hintDrag() { const o = this.left().find(o => !o.fly && o.id === null); return o ? [[o.x, o.y], mouth()] : null; } };
}
const BINS = ['paper', 'bottle', 'can'];
function sortScene(n) {
  const bx = i => W * (.2 + .3 * i), by = () => H * .9, order = [[0, 2, 1, 0, 1, 2], [1, 0, 2, 2, 0, 1], [2, 1, 0, 1, 2, 0]][n % 3], items = order.map((b, i) => ({ b, k: BINS[b], x: W * (.13 + .148 * i), y: H * .36, hx: W * (.13 + .148 * i), id: null, gone: 0 }));
  return { items, bump: [0, 0, 0], left: () => items.filter(o => !o.gone),
    into(o, via) { const land = () => { o.gone = 1; this.bump[o.b] = 1; progress(); Sound.pop(items.length - this.left().length); }, go = (d) => hop(o, bx(o.b), by() - 120, d, land); if (via !== undefined && via !== o.b) hop(o, bx(via), by() - 170, .4, () => { Sound.note(330, 0, .3, .06); go(.8); }); else go(.4); },   // 違う箱でも、自分で正しい箱へ行く
    down(p, id) { if (!G.hint) return; const o = this.left().find(o => !o.fly && o.id === null && near(p, o.x, o.y, 78)); if (o) { o.id = id; o.m = 0; progress(); } },
    stroke(p, d, id) { const o = items.find(o => o.id === id); if (o) { o.x = p.x; o.y = p.y; o.m += d; progress(); } },
    up(id) { const o = items.find(o => o.id === id); if (!o) return; o.id = null; if (o.y > H * .5) { let i = 0; for (const j of [1, 2]) if (Math.abs(bx(j) - o.x) < Math.abs(bx(i) - o.x)) i = j; this.into(o, i); } else if (help() > 1.6) this.into(o); else hop(o, o.hx, H * .36, .35); },
    update(dt) { flyAll(items, dt); this.bump = this.bump.map(b => Math.max(0, b - dt * 2.5)); },
    draw() { skyland(0, 1, .3); g.fillStyle = '#d9dcd2'; g.fillRect(-2, H * .3, W + 4, H); rr(W * .04, H * .36 + 48, W * .92, 34, 17, '#8d9a9b', ink, 5); for (let i = 0; i < 12; i++) circ(W * (.075 + i * .0775), H * .36 + 65, 9, '#c8d3d2');
      for (const front of [0, 1]) { if (front) for (const o of this.left()) if (o.fly) litter(o.k, o.x, o.y, 1.15); BINS.forEach((k, i) => { const x = bx(i), y = by() + 8 * Math.sin(this.bump[i] * Math.PI); if (!front) ell(x, y - 178, 112, 22, '#5a5654'); else { poly([[x - 116, y - 178], [x + 116, y - 178], [x + 98, y + 20], [x - 98, y + 20]], ['#7fa0b0', '#8fb07a', '#e0a24a'][i], ink, 6); circ(x, y - 80, 62, '#fbf6e8'); litter(k, x, y - 80, 1.05); } }); }
      for (const o of this.left()) if (!o.fly) litter(o.k, o.x, o.y, o.id !== null ? 1.45 : 1.25); },
    hintDrag() { const o = this.left().find(o => !o.fly && o.id === null); return o ? [[o.x, o.y], [bx(o.b), by() - 150]] : null; } };
}
function cleanScene() {
  const spots = [[.1, .72], [.26, .88], [.42, .7], [.56, .9], [.7, .73], [.86, .88], [.93, .66]].map(([x, y]) => ({ x, y, life: 1, b: 0 }));
  return { spots, left: () => spots.filter(q => q.life > 0), wet: 0, happy: 0, pos: q => [q.x * W, q.y * H],
    rub(p, d) { if (!G.hint) return; for (const q of this.left()) if (Math.hypot(p.x - q.x * W, p.y - q.y * H) < 70 + 22 * help()) { q.life -= help() * d / 420; this.wet = .15; progress(); if (q.life <= 0) Sound.pop(spots.length - this.left().length); } },
    stroke(p, d) { this.rub(p, d); }, down(p) { this.rub(p, 45); }, update(dt) { this.wet -= dt; Sound.water(this.wet > 0, 'rub'); for (const q of spots) if (q.life <= 0) q.b = Math.min(1, q.b + dt * 1.5); },
    draw() { skyland(.12, 3, .42); for (let i = 0; i < 4; i++) house(W * (.12 + .25 * i), H * .55, 1.05, ['#f3dcb4', '#e8d3cc', '#d8e0cf'][i % 3], ['#c97f63', '#7fa0b0', '#9a8fae'][i % 3]); g.fillStyle = '#e6dac0'; g.fillRect(-2, H * .6, W + 4, H); garbage(W * .5, H * .68, .5, { t: G.T, happy: this.happy, mouth: .1 });
      for (const q of spots) { const x = q.x * W, y = q.y * H; if (q.life > 0) { g.globalAlpha = .25 + .6 * q.life; ell(x, y, 72, 34, '#a08768'); for (let i = 0; i < 8; i++) { const a = i * .8 + q.x * 9; ell(x + Math.cos(a) * 76, y + Math.sin(a) * 38, 13, 9, '#a08768'); } g.globalAlpha = 1; }
        else for (let k = 0; k < 3; k++) { const b = ease(clamp(q.b * 1.6 - k * .3)), fx = x + (k - 1) * 46, fy = y + (k % 2) * 16; rr(fx - 3, fy - 30 * b, 6, 34 * b, 3, '#7d9f63'); for (let i = 0; i < 6; i++) circ(fx + Math.cos(i * 1.05) * 13 * b, fy - 34 * b + Math.sin(i * 1.05) * 13 * b, 9 * b, ['#eaa7a0', '#f4f0e4', '#b9a8d2'][k]); circ(fx, fy - 34 * b, 7 * b, '#e8c067'); } } } };
}
function trashBoxScene() { const a = G.T, src = [[.1, 0], [.17, 1], [.05, 2]]; return { draw() { const t = G.T - a, y = H * .84, bx = W * .8; skyland(.7, 2, .42); g.fillStyle = '#e3d2b0'; g.fillRect(-2, H * .5, W + 4, H); let chew = 0, car = W * .3;
  src.forEach(([sx, c], i) => { const u = t - 3.4 - i * 3.3, home = [W * sx, y + 26 - i * 10], on = ease(clamp(u / .7)), dr = ease(clamp((u - .8) / 1.4)), inn = clamp((u - 2.2) / .6); if (u > 0 && u < 3.3) car = lerp(W * .3, W * .56, dr) - W * .26 * ease(clamp((u - 2.7) / .6)) * (i < 2 ? 1 : 0); else if (u >= 3.3 && i === 2) car = W * .56; if (inn > 0 && u < 3.4) chew = 1; if (inn >= 1) return;
    const cx = lerp(W * .3, W * .56, dr) - 34, cy = y - 92; at(inn > 0 ? lerp(cx, bx, inn) : lerp(home[0], cx, on), inn > 0 ? lerp(cy, y - 90, inn) - Math.sin(inn * Math.PI) * 90 : lerp(home[1], cy, on) - Math.sin(on * Math.PI) * 60, 1 - .3 * inn, () => block(c)); });
  G.ride(car, y + 12, .42, { t: 1, mouth: .1, wheel: car / 16 }); const m = chew ? Math.abs(Math.sin(t * 8)) : .5; rr(bx - 130, y - 150, 260, 156, 14, '#c99a63', ink, 6); for (const e of [-40, 40]) { circ(bx + e, y - 108, 10, ink); circ(bx + e + 3, y - 112, 3.5, '#fff'); } ell(bx, y - 58, 48, 10 + 22 * m, '#6e3f3b'); ell(bx - 78, y - 78, 13, 8, '#eaa08f'); ell(bx + 78, y - 78, 13, 8, '#eaa08f'); } }; }

async function storyTrash() {
  G.label = 'trash_start'; G.scene = greetScene(); await say('hello_trash'); await say('trash_go'); G.scene = null; await journey(plan(.12), {});
  G.label = 'pick'; for (let n = 0; n < 8; n++) { const s = pickScene(n); G.scene = s; ask('pick_hint', null, () => s.hintDrag()); if (n < 2) await say('pick'); await until(() => !s.left().length); G.hint = null; Sound.chime(); await wait(.5); await say('yum'); await anim(1.6, p => s.go = p * p); if (elapsed() + 20 > plan(.48)) break; G.scene = null; await drive({}); }
  G.label = 'sort'; for (let n = 0; n < 6; n++) { const s = sortScene(n); G.scene = s; ask('sort_hint', null, () => s.hintDrag()); if (!n) await say('sort'); await until(() => !s.left().length); G.hint = null; Sound.chime(); await wait(1); if (elapsed() + 25 > plan(.68)) break; } await say('sort_done');
  G.label = 'clean'; const c = cleanScene(); G.scene = c; ask('clean_hint', () => { const q = c.left()[0]; return q && [q.x * W + Math.sin(G.T * 4) * 45, q.y * H, 1]; }); await say('clean'); await until(() => !c.left().length); G.hint = null; Sound.water(false); c.happy = 1; Sound.chime(); await wait(1); await say('clean_done'); await wait(1);
  await say('trash_home'); G.scene = null; await journey(plan(.88), { dusk: .35, plain: true });
  await ending();
}
async function boxTrash() { G.label = 'box'; G.scene = trashBoxScene(); await say('trash_box'); await wait(4.5); await say('trash_ask'); await wait(3.5); }
