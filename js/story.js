'use strict';
// ---- 共通: 時計・待ち合わせ・指・ヒント ----
const SPEED = Number(new URLSearchParams(location.search).get('speed')) || 1;   // 確認用の早送り
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('sb.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('sb.' + k, JSON.stringify(v)); } catch (e) {} } };
const G = { phase: 'start', T: 0, t0: 0, paused: false, fade: 0, len: 10, scene: null, hint: null, idle: 0, hintSaid: -99, lastTouch: 0, voiceEnd: 0, label: '' };
let waiters = [];
const fingers = new Map();
const until = cond => new Promise(ok => waiters.push({ cond, ok }));
const wait = s => { const e = G.T + s; return until(() => G.T >= e); };
function say(id, rate) { const d = Sound.voice(id, rate) || 2; G.voiceEnd = G.T + d; return wait(d + .35); }
const anim = (sec, fn) => { const a = G.T; return until(() => { const p = clamp((G.T - a) / sec); fn(p); return p >= 1; }); };
const ease = p => p * p * (3 - 2 * p);
// 指を全部はなす(持っている物も、ていねいに放す)
function dropAll() { for (const id of [...fingers.keys()]) { fingers.delete(id); G.scene?.up?.(id); } }
const progress = () => { G.idle = 0; G.hintN = 0; };
// drag: [持つ所, 運ぶ所] を返す関数。お手本の指が、その間を動く
const ask = (voice, pos, drag) => { if (drag) pos = () => { const d = drag(); if (!d) return null; const q = clamp(((G.T % 2.8) / 2.8) * 1.3 - .15); return [lerp(d[0][0], d[1][0], ease(q)), lerp(d[0][1], d[1][1], ease(q)), 1]; }; G.hint = { voice, pos, drag, at: G.T }; G.idle = 0; G.hintSaid = -99; G.hintN = 0; };
// 同じ場面が長引くほど、判定を甘くする(1倍→3倍)。触らなければ進まないのは同じ。
const help = () => G.hint ? 1 + 2 * clamp((G.T - G.hint.at - 20) / 25) : 1;
const elapsed = () => G.T - G.t0, plan = f => G.len * 60 * f;      // f: 予定全体の何割か

const touching = (x, y, r) => [...fingers.values()].some(p => Math.hypot(p.x - x, p.y - y) < r);
const pt = e => ({ x: e.clientX / S, y: e.clientY / S });
let holdTimer = 0;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); const p = pt(e);
  if (p.x > W - 110 && p.y < 110) { clearTimeout(holdTimer); holdTimer = setTimeout(() => Parent.openGate(), 3000); }
  if (G.phase === 'dark' || G.phase === 'asleep') return;           // 眠ったあとは、触っても何も起きない
  Sound.unlock(); G.lastTouch = G.T; fingers.set(e.pointerId, { ...p, px: p.x, py: p.y }); G.scene?.down?.(p, e.pointerId);
});
cv.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return; const p = pt(e);
  if (p.x < W - 150 || p.y > 150) clearTimeout(holdTimer);
  const d = Math.hypot(p.x - f.x, p.y - f.y), n = Math.ceil(d / 20); G.lastTouch = G.T;
  for (let i = 1; i <= n; i++) G.scene?.stroke?.({ x: lerp(f.x, p.x, i / n), y: lerp(f.y, p.y, i / n) }, d / n, e.pointerId);
  f.x = p.x; f.y = p.y;
});
for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, e => {
  clearTimeout(holdTimer); const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (f) G.scene?.up?.(e.pointerId);
  if (f && ev === 'pointerup' && G.phase === 'start') { const k = G.scene.hit(f); if (k) begin(k); }
});
for (const ev of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(ev, e => e.preventDefault());
document.addEventListener('visibilitychange', () => { dropAll(); clearTimeout(holdTimer); document.hidden ? Sound.suspend() : G.paused || Sound.resume(); if (!document.hidden) moonAt = G.T; });

// ---- 場面 ----
// 選ぶ画面: 車が並び、触った車のお話が始まる。終わると、どの車も一緒に眠る。
function startScene() {
  const spots = { trash: [.18, 0], fire: [.5, 0], snow: [.82, 0], mail: [.33, 1], cake: [.67, 1] }, keys = Object.keys(spots), mat = { trash: '#bcd9c4', fire: '#efc4b4', snow: '#bfd6ea', mail: '#d9dfa8', cake: '#f3dfa8' };
  const pos = k => [W * spots[k][0], H * (spots[k][1] ? .84 : .53)];      // 上に3台、下に2台
  return { pick: null, pos, hit(p) { return this.pick = keys.find(k => { const [x, y] = pos(k); return Math.abs(p.x - x) < W * .155 && p.y > y - 180 && p.y < y + 48; }) || null; },
    draw() { skyland(0, 1, .22); g.fillStyle = '#d9cdb4'; for (const y of [.53, .84]) g.fillRect(-2, H * y - 18, W + 4, 62); tree(W * .06, H * .78, .75); tree(W * .94, H * .78, .75);
      const turn = keys[Math.floor(G.T / 2.6) % keys.length];
      keys.forEach((k, i) => { const [x, y] = pos(k); ell(x, y + 8, W * .145, 28, mat[k]); STORIES[k].ride(x, y + 4 - (this.pick === k ? 14 * Math.abs(Math.sin(G.T * 6)) : 0), .6, { t: G.T + i * 1.7, happy: this.pick === k || turn === k }); });
      if (!this.pick) { const p = (G.T % 2.6) / 2.6, [x, y] = pos(turn); finger(x + 10, y - 60 + (p < .5 ? 26 * (1 - p * 2) : 0), p >= .5); } } };
}
function greetScene(happy = 0) { return { happy, draw() { skyland(0, 1); tree(W * .1, H * .62, 1.1); house(W * .88, H * .6, 1.1, '#f3dcb4', '#7fa0b0'); g.fillStyle = '#d9cdb4'; g.fillRect(-2, H * .74, W + 4, H * .16); G.ride(W / 2, H * .85, 1.45, { t: G.T, happy: 1 }); } }; }
const MUD = [[-170, -120, 42], [-95, -55, 40], [-60, -140, 46], [10, -80, 42], [85, -65, 38], [175, -75, 38], [70, -200, 36], [-150, -178, 36]];
const WASH = {
  mud: { spots: MUD, need: 380, kind: 'rub' }, bubble: { spots: MUD, need: 260, kind: 'water' },
  wheel: { spots: [[-140, -48, 26], [-108, -18, 26], [110, -48, 26], [142, -18, 26]], need: 420, kind: 'rub' },
  wipe: { spots: [[-140, -115, 48], [-30, -110, 48], [138, -150, 46], [120, -60, 40]], need: 420, kind: 'rub' } };
function washScene() {
  const s = 1.65, X = () => W / 2, Y = () => H * .86; const sc = { stage: null, spots: [], shine: 0, happy: 0, wet: 0, drops: [],
    set(name) { this.stage = name; this.spots = WASH[name].spots.map(([x, y, r]) => ({ x, y, r, life: 1 })); },
    left() { return this.spots.filter(q => q.life > 0); }, pos(q) { return [X() + q.x * s, Y() + q.y * s]; },
    rub(p, d) { if (!this.stage || !G.hint) return; for (const q of this.left()) { const [x, y] = this.pos(q); if (Math.hypot(p.x - x, p.y - y) < q.r * s + 22 * help()) { q.life -= help() * d / WASH[this.stage].need; this.wet = .15; progress(); if (q.life <= 0) Sound.pop(this.spots.length - this.left().length); } } },
    stroke(p, d) { this.rub(p, d); }, down(p) { this.rub(p, 45); },
    update(dt) { this.wet -= dt; Sound.water(this.wet > 0, WASH[this.stage]?.kind); if (this.wet > 0 && this.stage === 'bubble') for (const f of fingers.values()) this.drops.push({ x: f.x, y: f.y, vx: (Math.random() - .5) * 160, vy: -60, a: 1 }); this.drops = this.drops.filter(d => (d.a -= dt * 1.6) > 0); for (const d of this.drops) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 600 * dt; } },
    draw() {
      skyland(0, 0, .36); g.fillStyle = '#d5dcd6'; g.fillRect(-2, H * .72, W + 4, H); ell(X(), H * .9, W * .4, H * .06, '#bfd4da'); tree(W * .07, H * .6, 1);
      truck(X(), Y(), s, { t: G.T, shine: this.shine, happy: this.happy });
      for (const q of this.left()) { const [x, y] = this.pos(q), r = q.r * s * (.55 + .45 * q.life);
        if (this.stage === 'mud' || this.stage === 'wheel') { g.globalAlpha = .35 + .6 * q.life; ell(x, y, r * .95, r * .55, '#a5805c'); for (let i = 0; i < 9; i++) { const a = i * .7 + q.x, k = .8 + .35 * ((i * 5) % 3) / 2; ell(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * .62, r * (.13 + .07 * (i % 3)), r * (.11 + .06 * (i % 3)), '#a5805c'); } }
        else if (this.stage === 'bubble') { g.globalAlpha = .4 + .55 * q.life; for (let i = 0; i < 7; i++) circ(x + Math.cos(i * 2.4) * r * .6, y + Math.sin(i * 2.4) * r * .55 + Math.sin(G.T * 2 + i) * 2, r * (.3 + .06 * (i % 3)), '#ffffff', '#cfe3ea', 3); }
        else { g.globalAlpha = .6 * q.life; for (let i = 0; i < 6; i++) ell(x + Math.cos(i * 2.2) * r * .6, y + Math.sin(i * 2.2) * r * .6, 9, 12, '#a9d3e4'); } }
      g.globalAlpha = 1; for (const d of this.drops) { g.globalAlpha = clamp(d.a); circ(d.x, d.y, 6, '#8fc4dc'); } g.globalAlpha = 1;
    } };
  return sc;
}
async function washStage(sc, name, voice, hint) {
  sc.set(name); ask(hint, () => { const q = sc.left()[0]; if (!q) return null; const [x, y] = sc.pos(q); return [x + Math.sin(G.T * 4) * 45, y, 1]; });
  await say(voice); await until(() => !sc.left().length); G.hint = null; Sound.chime(); await wait(1.2);
}

const EVENTS = ['flowers', 'puddle', 'cat', 'birds']; let legNo = 0, lastY = null;
function makeLeg(o) {
  const n = legNo++, r = k => .5 + .5 * Math.sin(n * 7.3 + k * 4.1), y0 = lastY ?? .74, y1 = .66 + .16 * r(3); lastY = y1;
  const pts = [[-.1, y0], [.13, y0], [.36, .6 + .24 * r(1)], [.62, .6 + .24 * (1 - r(1))], [.87, y1], [1.1, y1]];
  const leg = { n, event: o.plain ? '' : isSnow() ? ['cat', 'birds', ''][n % 3] : EVENTS[n % 4], dusk: o.dusk || 0, goal: o.goal, catP: -1, bird: 0, splash: 0,
    y(x) { const u = x / W; for (let i = 0; i < 5; i++) if (u <= pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], ease(clamp((u - pts[i][0]) / (pts[i + 1][0] - pts[i][0])))) * H; return y1 * H; },
    draw(tx) {
      const mid = W * .5; skyland(this.dusk, n, .4);
      const cols = ['#f3dcb4', '#e8d3cc', '#d8e0cf']; for (let i = 0; i < 4; i++) { const x = W * (.12 + .25 * i + .05 * r(i)); if (this.goal !== undefined && x > W * .62) continue; (i + n) % 3 ? house(x, H * .52, .85 + .2 * r(i + 5), cols[(i + n) % 3], ['#c97f63', '#7fa0b0', '#9a8fae'][(i * 2 + n) % 3], this.dusk > .5 ? 1 : 0) : tree(x, H * .53, .9 + .2 * r(i)); }
      if (this.goal !== undefined) building(this.goal, W * .84, H * .56, .8, G.T, this.goal < 3 ? 1 : 0);
      const road = (lw, c, dash = []) => { g.beginPath(); for (let x = -8; x <= W + 8; x += 12) g.lineTo(x, this.y(x)); g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'butt'; g.lineJoin = 'round'; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
      road(104, '#c9b999'); road(92, '#e6dac0'); road(6, '#fff8e6', [30, 26]);
      if (this.event === 'flowers') for (let i = 0; i < 7; i++) { const x = W * (.2 + i * .1), y = Math.min(H - 14, this.y(x) + 92 + (i % 2) * 14), b = ease(clamp((tx - x + 90) / 110)); rr(x - 3, y - 26, 6, 28, 3, '#7d9f63'); circ(x, y - 28, 6 + 3 * b, '#e8c067'); for (let k = 0; k < 6; k++) circ(x + Math.cos(k * 1.05) * 14 * b, y - 28 + Math.sin(k * 1.05) * 14 * b, 9 * b, ['#eaa7a0', '#f4f0e4', '#b9a8d2'][i % 3]); circ(x, y - 28, 7 * b, '#e8c067'); }
      if (this.event === 'puddle') { ell(mid, this.y(mid) + 14, 95, 20, '#a5cbd8'); if (Math.abs(tx - mid) < 130) for (let i = 0; i < 8; i++) { const p = (G.T * 1.3 + i / 8) % 1; circ(mid + (i - 3.5) * 28 * (1 + p * .3), this.y(mid) + 6 - Math.sin(p * Math.PI) * 58, 7, '#8fc0d2'); } }
      if (this.event === 'birds') { rr(W * .42, this.y(mid) - 150, W * .2, 8, 4, '#a98460'); rr(W * .44, this.y(mid) - 150, 8, 66, 3, '#a98460'); rr(W * .59, this.y(mid) - 150, 8, 66, 3, '#a98460'); for (let i = 0; i < 4; i++) { const b = this.bird, x = W * (.45 + .045 * i) + b * (60 + i * 26), y = this.y(mid) - 164 - b * (70 + i * 16); g.globalAlpha = clamp(4 - b); ell(x, y, 15, 12, '#7f9fc0'); circ(x + 11, y - 9, 8, '#7f9fc0'); circ(x + 13, y - 11, 2, ink); poly([[x + 18, y - 10], [x + 27, y - 7], [x + 18, y - 5]], '#e0a24a'); if (b > 0) ell(x - 3, y - 9 + Math.sin(G.T * 18 + i) * 8, 7, 12, '#a5bdd4'); } g.globalAlpha = 1; }
      if (this.dusk) { g.fillStyle = `rgba(70,50,95,${this.dusk * .22})`; g.fillRect(-2, 0, W + 4, H); }
    } };
  return leg;
}
const TS = .52;
async function drive(o) {
  const first = G.scene?.leg, leg = makeLeg(o), old = first ? G.scene : null; let x = 125, wheel = old?.wheel || 0, off = 0, moving = 0, ready = false;
  const sc = { leg, get wheel() { return wheel; }, update(dt) {
      if (!ready) return; moving -= dt;
      let max = W - 125; if (leg.event === 'cat' && leg.catP < 1) max = W * .5 - 165;
      let goal = -1; for (const f of fingers.values()) if (f.x > x - 60 && Math.abs(f.y - leg.y(f.x)) < 190) goal = Math.max(goal, f.x + 60);
      if (goal > x && x < max) { const d = Math.min((90 + 22 * help()) * dt, goal - x, max - x); x += d; wheel += d / (38 * TS); moving = .12; progress(); }
      if (leg.event === 'cat' && leg.catP < 0 && x >= max - 2) { leg.catP = 0; G.hint = null; (async () => { say('cat'); await anim(4.2, p => leg.catP = Math.min(p, .999)); leg.catP = 1; Sound.pop(2); say('cat_ok'); setHint(); })(); }
      if (leg.event === 'birds' && x > W * .5 - 170) leg.bird += dt * .8;
      Sound.water(moving > 0, 'drive');
    },
    draw() {
      if (off < 1 && old) { g.save(); g.translate(-W * ease(off), 0); old.leg.draw(W); g.translate(W, 0); leg.draw(0); g.restore(); const p = ease(off), wx = lerp(W - 125, W + 125, p); G.ride(wx - W * p, lerp(old.leg.y(W - 125), leg.y(125), p) + 22, TS, { t: G.T, wheel }); return; }
      leg.draw(x); const c = leg.catP, cx = W * .5;
      const slope = Math.atan2(leg.y(x + 50) - leg.y(x - 50), 100);
      if (leg.event === 'cat' && c < .55) cat(cx, leg.y(cx) - 78 + Math.max(0, c) * 170, c > 0 ? G.T : 0);
      G.ride(x, leg.y(x) + 22, TS, { t: G.T, wheel, rot: slope * .7 });
      if (leg.event === 'cat' && c >= .55) cat(cx, leg.y(cx) - 78 + c * 170, c < 1 ? G.T : 0);
    } };
  const setHint = () => ask('drive_hint', () => { const q = (G.T % 2.6) / 2.6, hx = Math.min(W - 30, x + 20 + q * 190); return [hx, leg.y(hx) - 10, 1]; });
  G.scene = sc; if (old) await anim(1.5, p => { off = p; wheel += .06; }); off = 1; ready = true; setHint();
  await until(() => x >= W - 127 && leg.catP !== 0 || false); G.hint = null; Sound.water(false);
}
// 区切りの時刻まで道を続け、最後の道で目的地に着く
async function journey(deadline, o) { for (let i = 0; i < 7; i++) { const last = i === 6 || elapsed() + 15 >= deadline; await drive({ ...o, dusk: o.dusk ? o.dusk + i * .04 : 0, goal: last ? o.goal : undefined }); if (last) break; } }

const FLAMES = [[[-85, -45], [75, -60], [-30, -225], [90, -190]], [[-90, -175], [85, -185], [0, -265], [5, -150]], [[-95, -70], [85, -80], [-60, -190], [65, -195]]];
function fireScene(k) {
  const bx = () => W * .7, by = () => H * .88, s = 1.5, fl = FLAMES[k].map(([x, y]) => ({ x, y, life: 1 })), pos = f => [bx() + f.x * s, by() + f.y * s]; let happy = 0, spray = null, friend = 0;
  return { fl, pos, set happy(v) { happy = v; }, set friend(v) { friend = v; }, left: () => fl.filter(f => f.life > 0),
    update(dt) { spray = null; for (const p of fingers.values()) if (p.x > W * .36 && G.hint) spray = p; Sound.water(!!spray, 'water');
      if (spray) for (const f of fl) if (f.life > 0) { const [x, y] = pos(f); if (Math.hypot(spray.x - x, spray.y - (y - 20)) < 75 + 30 * help()) { f.life -= help() * dt / 4.5; progress(); if (f.life <= 0) Sound.pop(fl.filter(q => q.life <= 0).length); } } },
    draw() { skyland(0, k, .45); tree(W * .45, H * .6, .9); ell(bx(), by() + 4, 270, 22, '#a3be8b'); g.fillStyle = '#e6dac0'; g.fillRect(-2, H * .89, W + 4, H * .2);
      building(k, bx(), by(), s, G.T, fl.reduce((a, f) => a + Math.max(0, f.life), 0) / 4);
      for (const f of fl) if (f.life > 0) { const [x, y] = pos(f); flame(x, y, .55 + .75 * f.life, G.T); }
      if (friend) at(W * .47, H * .97, 1.1 * friend, () => { ell(0, -34, 32, 38, '#b98d66'); for (const a of [-22, 22]) circ(a, -118, 13, '#b98d66'); circ(0, -92, 36, '#c79a72'); circ(-13, -96, 4, ink); circ(13, -96, 4, ink); ell(0, -80, 12, 9, '#ecd6bd'); circ(0, -84, 4, ink); g.save(); g.translate(26, -48); g.rotate(-2.3 + Math.sin(G.T * 6) * .3); rr(-8, 0, 16, 40, 8, '#b98d66'); g.restore(); });
      truck(W * .21, H * .95, .82, { t: G.T, happy });
      if (spray) { const ax = W * .21 + 40, ay = H * .95 - 170; g.lineCap = 'round'; for (const [lw, c] of [[20, 'rgba(143,196,220,.75)'], [8, 'rgba(255,255,255,.8)']]) { g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + spray.x) / 2, Math.min(ay, spray.y) - 110, spray.x, spray.y); g.strokeStyle = c; g.lineWidth = lw; g.setLineDash(lw < 10 ? [26, 22] : []); g.lineDashOffset = -G.T * 260; g.stroke(); } g.setLineDash([]); for (let i = 0; i < 7; i++) { const p = (G.T * 2 + i / 7) % 1; circ(spray.x + Math.cos(i * 2.4) * 46 * p, spray.y + Math.sin(i * 2.4) * 38 * p + p * p * 30, 7 * (1 - p) + 2, '#b9dcea'); } }
    } };
}
async function fire(k) {
  const sc = fireScene(k); G.scene = sc; await anim(.8, p => G.fade = .0 * p);
  ask('fire_hint', () => { const f = sc.left()[0]; if (!f) return null; const [x, y] = sc.pos(f); return [x, y - 10, 1]; });
  await say('fire'); await until(() => !sc.left().length); G.hint = null; Sound.water(false); Sound.chime(); sc.happy = 1; await wait(1); await say('fire_out');
  anim(.8, p => sc.friend = ease(p)); await say('thanks' + (k + 1), 1.14); await wait(1.2);
}

function lotScene() {
  const gx = () => W * .66, gy = () => H * .88, A = 200, B = 215, line = (a, b) => { const n = Math.max(2, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 40)); return Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); };
  const parts = { wall: [line([-A, 0], [-A, -B]), line([A, 0], [A, -B])], roof: [line([-A - 25, -B], [0, -B - 115]), line([0, -B - 115], [A + 25, -B])], door: [line([-150, 0], [-150, -170]), line([-150, -170], [150, -170]), line([150, -170], [150, 0])], window: [Array.from({ length: 9 }, (_, i) => [Math.cos(i / 8 * TAU) * 34, -B - 48 + Math.sin(i / 8 * TAU) * 34])] };
  const sc = { on: [], done: [], solid: 0, tx: .2, ts: .76, wheel: 0, cur: null,
    begin(n) { this.cur = n; this.on = parts[n].flat().map(([x, y]) => ({ x, y, lit: false })); }, left() { return this.on.filter(d => !d.lit); },
    hit(p) { if (!G.hint) return; for (const d of this.on) if (!d.lit && Math.hypot(p.x - gx() - d.x, p.y - gy() - d.y) < 46 * help()) { d.lit = true; progress(); Sound.pop(this.on.length - this.left().length); } }, stroke(p) { this.hit(p); }, down(p) { this.hit(p); }, pos: d => [gx() + d.x, gy() + d.y],
    draw() { skyland(.62, 2, .42); tree(W * .93, H * .56, 1, '#6d8f69'); house(W * .1, H * .54, .9, '#e8d3cc', '#a07a8a', 1); ell(gx(), gy() + 6, 270, 30, '#cbb58f'); g.fillStyle = '#d5c5a6'; g.fillRect(-2, H * .92, W + 4, H * .1);
      const x = gx(), y = gy();
      if (this.solid) { g.globalAlpha = this.solid; rr(x - A, y - B, A * 2, B, 4, '#ecd9b2', ink, 6); rr(x - 150, y - 170, 300, 170, [10, 10, 0, 0], '#7c6a63', ink, 5); g.globalAlpha = 1; }
      truck(W * this.tx, H * .92, this.ts, { t: G.T, wheel: this.wheel, happy: this.solid });
      if (this.solid) { g.globalAlpha = this.solid; poly([[x - A - 30, y - B], [x, y - B - 120], [x + A + 30, y - B]], '#c97f63', ink, 6); circ(x, y - B - 48, 32, '#ffe3a0', ink, 5); g.globalAlpha = 1; }
      g.lineCap = 'round'; g.lineJoin = 'round'; for (const n of this.done) for (const l of parts[n]) { g.globalAlpha = 1 - this.solid; g.beginPath(); l.forEach(([a, b]) => g.lineTo(x + a, y + b)); g.strokeStyle = '#fff3c9'; g.lineWidth = 9; g.stroke(); } g.globalAlpha = 1;
      for (const d of this.on) d.lit ? circ(x + d.x, y + d.y, 11, '#ffd878') : circ(x + d.x, y + d.y, 11 + 3 * Math.sin(G.T * 3), '#fffdf2', '#e0a24a', 4);
    } };
  return sc;
}
async function trace(sc, n, voice) { sc.begin(n); ask('trace_hint', () => { const l = sc.left(); if (!l.length) return null; const u = (G.T % 2.4) / 2.4 * Math.min(3, l.length - 1), i = Math.floor(u), a = sc.pos(l[i]), b = sc.pos(l[Math.min(i + 1, l.length - 1)]); return [lerp(a[0], b[0], u - i), lerp(a[1], b[1], u - i), 1]; }); await say(voice); await until(() => sc.left().length <= sc.on.length * .2); G.hint = null; sc.done.push(n); sc.on = []; Sound.chime(); await wait(.9); }

const BLK = [[-175, 0, 0], [-175, -58, 1], [-175, -116, 2], [175, 0, 1], [175, -58, 2], [175, -116, 0], [-116, -174, 0], [0, -174, 1], [116, -174, 2]];
function boxScene() {      // 現実の遊びのお手本: 箱 → 車を出す → ブロックで囲む
  const a = G.T; return { draw() { skyland(.7, 2, .42); g.fillStyle = '#e3d2b0'; g.fillRect(-2, H * .5, W + 4, H); const t = G.T - a, cx = W * .6, y = H * .84, out = ease(clamp((t - 2) / 2));
    ell(W * .2, y + 8, 150, 18, 'rgba(60,50,40,.15)'); for (const [i, [x, by, c]] of BLK.entries()) { const p = ease(clamp((t - 4.4 - i * .75) / .8)), sx = W * .2 - 75 + (i % 3) * 65, sy = y - 105 - (i % 2) * 22; at(lerp(sx, cx + x, p), lerp(sy, y + by, p) - Math.sin(p * Math.PI) * 90, 1, () => rr(i > 5 ? -58 * lerp(.5, 1, p) : -29, -56, i > 5 ? 116 * lerp(.5, 1, p) : 58, 56, 8, ['#e0a24a', '#7fa0b0', '#8fb07a'][c], ink, 4)); }
    if (out > 0) truck(lerp(W * .2, cx, out), y - Math.sin(out * Math.PI) * 130, .58, { t: 1, sleep: 0, wheel: out * 8 });
    rr(W * .2 - 125, y - 110, 250, 115, 12, '#c99a63', ink, 6); rr(W * .2 - 45, y - 76, 90, 20, 10, '#8a6a4a'); } };
}
function nightScene(shop) {
  const hs = Array.from({ length: 6 }, (_, i) => ({ x: .1 + i * .16, y: i % 2 ? .6 : .55, lit: 1, on: true })); const sc = { hs, sleep: 0, pat: false, patReady: false,
    left: () => hs.filter(h => h.on), down(p) { if (!G.hint) return; if (this.patReady) { if (Math.hypot(p.x - W / 2 - 60, p.y - H * .8) < 240) { this.pat = true; progress(); } return; } for (const h of hs) if (h.on && Math.hypot(p.x - h.x * W, p.y - (h.y * H - 60)) < 92) { h.on = false; progress(); Sound.lull(6 - this.left().length); break; } },
    update(dt) { for (const h of hs) if (!h.on) h.lit = Math.max(0, h.lit - dt * 1.2); },
    draw() { skyland(1, 0, .42); circ(W * .84, H * .14, 42, '#f6e9bd'); for (let i = 0; i < 14; i++) circ(W * ((i * .37 + .05) % 1), H * (.04 + (i * .13) % .27), 2.5, 'rgba(255,248,220,.75)');
      hs.forEach((h, i) => { if (h.lit) { g.globalAlpha = .28 * h.lit; circ(h.x * W, h.y * H - 60, 92, '#ffdc86'); g.globalAlpha = 1; } house(h.x * W, h.y * H, 1.05, mix('#5d6280', '#d8c9b0', h.lit * .6), mix('#454a68', '#a87a70', h.lit * .6), h.lit, '#474d6b'); if (shop) awning(h.x * W, h.y * H, 1.05, h.lit); });
      g.fillStyle = '#5b6272'; g.fillRect(-2, H * .86, W + 4, H); G.ride(W / 2, H * .95, .9, { t: G.T, sleep: this.sleep }); g.fillStyle = `rgba(25,28,58,${.2 + .3 * this.sleep})`; g.fillRect(-2, 0, W + 4, H); } };
  return sc;
}

// ---- 物語 ----
function reset() { waiters = []; fingers.clear(); G.hint = null; G.fade = 0; Sound.stopVoice(); Sound.stopSong(); Sound.water(false); }
let starting = false;
async function begin(kind) {
  if (starting) return; starting = true; Sound.unlock(); await Sound.ready(); starting = false; if (G.phase !== 'start' || G.paused) return;
  reset(); G.phase = 'play'; G.story = kind; G.ride = STORIES[kind].ride; G.len = store.get('len', 10); G.t0 = G.lastTouch = G.T; legNo = 0; lastY = null; Parent.startRecord(G.len, kind); STORIES[kind].play();
}
async function storyFire() {
  G.label = 'wash'; const w = washScene(); G.scene = w; w.set('mud'); await say('hello');
  await washStage(w, 'mud', 'wash_mud', 'wash_mud_hint'); await washStage(w, 'bubble', 'wash_rinse', 'wash_rinse_hint');
  if (elapsed() + 15 < plan(.2)) await washStage(w, 'wheel', 'wash_wheel', 'wash_mud_hint');
  if (elapsed() + 15 < plan(.2)) await washStage(w, 'wipe', 'wash_polish', 'wash_mud_hint');
  w.stage = null; w.spots = []; w.happy = 1; anim(1, p => w.shine = p); Sound.chime(); await say('wash_done'); await wait(1);
  for (let k = 0; k < 3; k++) { G.label = 'fire' + (k + 1); await say('call' + (k + 1)); G.scene = null; await journey(plan(.2 + .5 * (k + 1) / 3) - 34, { goal: k }); await fire(k); }
  G.label = 'home'; await say('home'); G.scene = null; await journey(plan(.9) - 75, { dusk: .35, plain: true });
  const l = lotScene(); G.scene = l; Sound.song({ words: '', verses: 1, gain: .35 }); await wait(1.5); await say('nohome'); await wait(.6);
  await trace(l, 'wall', 'imagine'); await trace(l, 'roof', 'trace_roof'); if (elapsed() + 25 < plan(.9)) await trace(l, 'door', 'trace_door'); if (elapsed() + 20 < plan(.9)) await trace(l, 'window', 'trace_window');
  await anim(1.5, p => l.solid = p); const x0 = l.tx; await anim(3, p => { const q = ease(p); l.wheel = q * 14; l.tx = lerp(x0, .66, q); l.ts = lerp(.76, .64, q); }); await say('imagine_done'); await wait(1);
  await ending();
}
async function boxFire() { G.label = 'box'; G.scene = boxScene(); await say('box'); await wait(5.5); await say('box_ask'); await wait(3); }
async function ending() {
  const st = STORIES[G.story]; await st.box();
  G.label = 'night'; const n = nightScene(st.shop); G.scene = n; Sound.song({ words: '', verses: 2, gain: .35 });
  ask('night_hint', () => { const h = n.left()[0]; return h && [h.x * W, h.y * H - 45 + 12 * Math.sin(G.T * 4), 1]; }); await say(st.shop ? 'night_shop' : 'night'); await until(() => !n.left().length);
  n.patReady = true; ask('night_truck', () => [W / 2 + 125, H * .72 + 12 * Math.sin(G.T * 4), 1]); await say('night_truck'); await until(() => n.pat); G.hint = null; Sound.lull(6);
  await anim(1.5, p => n.sleep = p); await say('goodnight'); Sound.stopSong(.8); await anim(5, p => G.fade = p); await dark();
}
function sleep(status) { G.phase = 'asleep'; G.scene = null; G.hint = null; fingers.clear(); Sound.water(false); store.set('asleep', true); Parent.endRecord(status, elapsed()); }
async function dark() {
  G.label = 'dark'; sleep('finished'); G.phase = 'dark'; const a = G.T, to = s => until(() => G.T >= a + s);
  const d = STORIES[G.story].dark; await wait(2); await say(d[0]); await wait(1); Sound.song({ words: G.story, gain: .8 });
  await to(105); await say(d[1]); await to(165); await say(d[2]); await to(225); await say(d[3]); await to(290); await say('dark_end'); G.phase = 'asleep';
}
async function leave() { waiters = []; G.hint = null; Sound.stopVoice(); await anim(8, p => G.fade = p); sleep('left'); }    // 途中で離れた: 静かに眠る

// 眠ったまま開いた直後だけ、親への目印に薄い月を出す(ここを3秒押すと親の画面)。遊び終わった直後には出さない。
let moonAt = -99;
function moonMark() {
  const t = G.T - moonAt; if (t > 6) return; g.globalAlpha = .38 * clamp(t) * clamp(6 - t);
  circ(W - 55, 55, 20, '#f6e9bd'); g.globalAlpha = 1; circ(W - 46, 49, 17, '#000');
}
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - prev) / 1000 || 0) * SPEED; prev = now; if (G.paused) return;
  G.T += dt; for (const w of [...waiters]) if (waiters.includes(w) && w.cond()) { waiters.splice(waiters.indexOf(w), 1); w.ok(); }
  if (G.phase === 'dark' || G.phase === 'asleep') { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); if (G.phase === 'asleep') moonMark(); return; }
  G.scene?.update?.(dt); G.idle += dt; G.scene?.draw();
  if (G.hint && G.phase === 'play') { if (G.idle > 6 && G.T > G.voiceEnd + 3) { const p = G.hint.pos(); if (p) finger(...p); if (G.T - G.hintSaid > [12, 16, 30][Math.min(G.hintN, 2)]) { G.hintN++; G.hintSaid = G.T; say(G.hint.voice); } } if (G.T - G.lastTouch > 180) leave(); }
  if (G.fade > 0) { g.fillStyle = `rgba(0,0,0,${G.fade})`; g.fillRect(-2, -2, W + 4, H + 4); }
}
// ---- お話の一覧 ----
const STORIES = {
  fire: { name: '消防車', ride: truck, play: () => storyFire(), box: () => boxFire(), dark: ['dark_start', 'dark_roof', 'dark_door', 'dark_next'] },
  cake: { name: 'ケーキやさん', ride: digger, play: () => storyCake(), box: () => boxCake(), shop: true, dark: ['cake_dark1', 'cake_dark2', 'cake_dark3', 'cake_dark4'] },
  trash: { name: 'ごみ収集車', ride: garbage, play: () => storyTrash(), box: () => boxTrash(), dark: ['trash_dark1', 'trash_dark2', 'trash_dark3', 'trash_dark4'] },
  mail: { name: '郵便車', ride: mail, play: () => storyMail(), box: () => boxMail(), dark: ['mail_dark1', 'mail_dark2', 'mail_dark3', 'mail_dark4'] },
  snow: { name: 'ホイールローダー', ride: loader, play: () => storySnow(), box: () => boxSnow(), dark: ['snow_dark1', 'snow_dark2', 'snow_dark3', 'snow_dark4'] },
};
addEventListener('resize', resize); resize();
function toStart() { reset(); store.set('asleep', false); G.phase = 'start'; G.scene = startScene(); }
if (store.get('asleep', false)) { G.phase = 'asleep'; moonAt = G.T; } else G.scene = startScene();
