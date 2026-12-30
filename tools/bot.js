// 確認用: お手本の指を追いかける「3歳児役」。時計を手で進めて、最後まで通しで試す。
window.Bot = (() => {
  let now = 0, x = 300, y = 300, down = false, tapT = 0, leg = 0, plan = null; const log = []; let last = '';
  const ev = (type, target = cv) => target.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x * S, clientY: y * S, bubbles: true, cancelable: true }));
  const lift = () => { if (down) { ev('pointerup', window); down = false; } };
  async function start(len, story = 'fire') { window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 120)); down = false; plan = null; last = ''; log.length = 0; store.set('len', len); toStart(); now = prev = performance.now(); x = W * (Object.keys(STORIES).indexOf(story) + .5) / Object.keys(STORIES).length; y = H * .65; ev('pointerdown'); ev('pointerup', window); for (let i = 0; i < 160 && G.phase !== 'play'; i++) await new Promise(r => setTimeout(r, 50)); return G.phase + ':' + G.story; }
  async function run(stop, { play = true, react = 1.5, max = 1500, step = 14, rest = 0, wrong = false } = {}) {
    const from = G.T, to = ([a, b]) => { const dx = a - x, dy = b - y, d = Math.hypot(dx, dy), m = Math.min(d, step); if (d > 1) { x += dx / d * m; y += dy / d * m; } return d < 3; };
    while (!stop() && G.T - from < max) {
      now += 33; frame(now); for (let i = 0; i < 6; i++) await null;
      if (G.label !== last) { last = G.label; log.push([last, Math.round(G.T - G.t0)]); }
      const on = play && (G.T % 20) >= rest && G.hint && G.phase === 'play' && G.T > G.voiceEnd - 1;
      if (!on) { lift(); plan = null; continue; }
      if (G.hint.drag) { if (!plan) { const d = G.hint.drag(); if (!d) continue; plan = d; lift(); leg = 0; if (wrong) plan = [d[0], [W * .2, d[1][1]]]; } if (leg === 0) { if (to(plan[0])) { ev('pointerdown'); down = true; leg = 1; } } else { const done = to(plan[1]); ev('pointermove'); if (done) { lift(); plan = null; } } continue; }
      const h = G.hint.pos(); if (!h) { lift(); continue; }
      if (['night', 'open'].includes(G.label) || G.scene?.mode === 'stamp' || G.scene?.mode === 'pat' || G.scene?.bellOn) { x = h[0]; y = h[1]; if (G.T - tapT > react) { tapT = G.T; ev('pointerdown'); ev('pointerup', window); } continue; }
      to(h); if (!down) { ev('pointerdown'); down = true; } else ev('pointermove');
    }
    lift(); return { label: G.label, phase: G.phase, sec: Math.round(G.T - G.t0), log: log.map(l => l.join(' ')).join(', ') };
  }
  return { start, run, log };
})();
