'use strict';
const Parent = (() => {
  const $ = id => document.getElementById(id), root = $('parent'); let want = 0, typed = '', idleTimer = 0;
  const recs = () => store.get('records', []), save = r => store.set('records', r.slice(-60));
  function startRecord(len, story) { const r = recs(); r.push({ at: Date.now(), len, story, status: 'playing' }); save(r); }
  function endRecord(status, sec) { const r = recs(), x = r[r.length - 1]; if (x && x.status === 'playing') { x.status = status; x.sec = Math.round(sec); save(r); } }
  function openGate() {
    if (G.paused) return; G.paused = true; dropAll(); Sound.suspend();
    const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7); want = a * b; typed = ''; $('quiz').textContent = `${a} × ${b} は？`; $('answer').innerHTML = '&nbsp;';
    root.hidden = false; $('gate').hidden = false; $('panel').hidden = true; idleTimer = setTimeout(back, 20000);
  }
  function back() { clearTimeout(idleTimer); root.hidden = true; G.paused = false; G.lastTouch = G.T; Sound.resume(); }
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '消す', '0', 'OK']) { const b = document.createElement('button'); b.textContent = k; b.onclick = () => press(k); $('keys').append(b); }
  function press(k) {
    if (k === '消す') typed = ''; else if (k === 'OK') { if (Number(typed) === want && typed) return openPanel(); typed = ''; } else if (typed.length < 3) typed += k; $('answer').textContent = typed || '\u00a0';
  }
  function openPanel() { clearTimeout(idleTimer); $('gate').hidden = true; $('panel').hidden = false; root.scrollTop = 0; render(); }
  const NAME = { finished: '最後まで遊んだ', left: '途中で離れた', playing: '途中まで' };
  function render() {
    const r = recs(), last = r[r.length - 1];
    $('state').textContent = { start: 'まだ始まっていません。', play: '遊んでいる途中です。', dark: '音声だけの時間です。', asleep: '眠っています。「最初から始める」を押すまで、遊べません。' }[G.phase];
    for (const b of $('len').children) { const on = +b.dataset.len === store.get('len', 10); b.className = on ? 'on' : ''; b.setAttribute('aria-pressed', on); } $('vol').value = Sound.volume; $('credit').textContent = Sound.credit && '声 ' + Sound.credit; $('credit').hidden = !Sound.credit;
    const box = $('review'); box.textContent = '';
    if (last && G.phase !== 'play') { const h = document.createElement('h2'); h.textContent = '前回はどうでしたか？'; box.append(h);
      for (const [k, q] of [['calm', '泣かずに終われた'], ['played', 'その後、5分以上ほかの遊びができた']]) { const d = document.createElement('div'); d.className = 'q'; const s = document.createElement('span'); s.textContent = q; const w = document.createElement('div'); w.className = 'seg';
        for (const [v, t] of [[true, 'はい'], [false, 'いいえ']]) { const b = document.createElement('button'); b.textContent = t; b.className = last[k] === v ? 'on' : ''; b.setAttribute('aria-pressed', last[k] === v); b.onclick = () => { last[k] = v; save(r); render(); }; w.append(b); } d.append(s, w); box.append(d); } }
    const c = r.filter(x => x.calm !== undefined), p = r.filter(x => x.played !== undefined);
    $('summary').textContent = c.length || p.length ? `泣かずに終われた：${c.filter(x => x.calm).length}/${c.length}回　ほかの遊びに移れた：${p.filter(x => x.played).length}/${p.length}回` : 'まだ「はい・いいえ」の回答がありません。';
    const ul = $('log'); ul.textContent = ''; const yn = v => v === undefined ? '－' : v ? 'はい' : 'いいえ';
    for (const x of r.slice(-14).reverse()) { const li = document.createElement('li'), d = new Date(x.at); li.textContent = `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}　${STORIES[x.story || 'fire'].name}・${NAME[x.status]}${x.sec ? `（${Math.floor(x.sec / 60)}分${x.sec % 60}秒）` : ''}　泣かずに：${yn(x.calm)}　別の遊び：${yn(x.played)}`; ul.append(li); }
    root.querySelector('[data-act=finish]').hidden = G.phase !== 'play' || ['box', 'night', 'dark'].includes(G.label);
  }
  $('len').onclick = e => { const v = +e.target.dataset.len; if (v) { store.set('len', v); render(); } };
  $('vol').oninput = e => { Sound.volume = +e.target.value; store.set('vol', +e.target.value); };
  $('test').onclick = async () => { Sound.unlock(); await Sound.ready(); Sound.stopSong(); Sound.voice('hello'); };
  root.addEventListener('click', e => { const a = e.target.dataset?.act; if (!a) return; if (a === 'back') return back();
    Sound.stopVoice(); if (a === 'new') { if (G.phase === 'play') endRecord('left', elapsed()); toStart(); back(); } if (a === 'finish') { reset(); back(); ending(); } });
  Sound.volume = store.get('vol', .8);
  return { openGate, startRecord, endRecord };
})();
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js');
