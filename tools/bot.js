// 確認用: お手本の指の位置を追いかける「3歳児役」。時計を手で進めて、最後まで通しで試す。
window.Bot = (() => {
  let now = 0, x = 300, y = 300, down = false, tapT = 0; const log = []; let last = '';
  const ev = (type, target = cv) => target.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x * S, clientY: y * S, bubbles: true, cancelable: true }));
  async function start(len) { window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 200)); store.set('len', len); toStart(); now = performance.now(); prev = now; x = 500; y = 400; ev('pointerdown'); ev('pointerup', window); for (let i = 0; i < 100 && G.phase !== 'play'; i++) await new Promise(r => setTimeout(r, 50)); return G.phase; }
  async function run(stop, { play = true, react = 1.5, max = 1500, step = 14, rest = 0 } = {}) {   // stop() が真になるまで進める
    const from = G.T;
    while (!stop() && G.T - from < max) {
      now += 33; frame(now); for (let i = 0; i < 6; i++) await null;
      if (G.label !== last) { last = G.label; log.push([last, Math.round(G.T - G.t0)]); }
      const h = play && (G.T % 20) >= rest && G.hint && G.phase === 'play' && G.T > G.voiceEnd - 1 && G.hint.pos();
      if (!h) { if (down) { ev('pointerup', window); down = false; } continue; }
      if (G.label === 'night') { x = h[0]; y = h[1]; if (G.T - tapT > react) { tapT = G.T; ev('pointerdown'); ev('pointerup', window); } continue; }
      const dx = h[0] - x, dy = h[1] - y, d = Math.hypot(dx, dy), m = Math.min(d, step); if (d > 1) { x += dx / d * m; y += dy / d * m; }
      if (!down) { ev('pointerdown'); down = true; } else ev('pointermove');
    }
    return { label: G.label, phase: G.phase, sec: Math.round(G.T - G.t0), log };
  }
  return { start, run, log };
})();
