'use strict';
// 声は audio/<id>.m4a。同じ名前のファイルに置きかえると、家族の声になる。
// audio/ がないとき(公開版)は、端末の読み上げ機能が tools/lines.tsv の文を話す。
const Sound = (() => {
  let ctx, master, voiceBus, songBus, cur, noise, noiseGain, noiseFilter;
  const raw = {}, buf = {};
  let volume = 0.8;
  const text = {}, tts = window.speechSynthesis; let spoken = false, chant = [];
  const load = async id => { try { const r = await fetch(`audio/${id}.m4a`, { cache: 'no-cache' }); if (r.ok) raw[id] = await r.arrayBuffer(); } catch (e) {} };
  let credit = '';
  const loading = (async () => {
    const all = {}; try { for (const l of (await (await fetch('tools/lines.tsv')).text()).split('\n')) { const [id, t] = l.split('\t'); if (t) all[id] = t; } } catch (e) { console.warn('セリフを読めません'); }
    const ids = Object.keys(all);
    if (new URLSearchParams(location.search).get('voice') !== 'ipad') await load('hello');   // ?voice=ipad で公開版の声を試せる
    if (raw.hello) await Promise.all(ids.map(id => raw[id] || load(id)));
    for (const id of ids) if (!raw[id]) text[id] = all[id];
    if (raw.hello) try { const r = await fetch('audio/credit.txt', { cache: 'no-cache' }); if (r.ok) credit = (await r.text()).trim(); } catch (e) {}
  })();
  // iPadの読み上げは、止めた直後の命令が抜けたり、詰まって黙ったりする。少し待ってから話し、始まらなければ2回までやり直す。
  let timers = [];
  function hush() { timers.forEach(clearTimeout); timers = []; if (!tts || !(tts.speaking || tts.pending)) return false; tts.cancel(); return true; }
  function utter(id, rate, gain, tries) {
    const u = new SpeechSynthesisUtterance(text[id]), v = tts.getVoices().find(v => v.lang.replace('_', '-') === 'ja-JP' && v.localService); let began = false;
    u.lang = 'ja-JP'; if (v) u.voice = v; u.rate = .9; u.pitch = rate > 1 ? 1.4 : 1; u.volume = volume * gain;
    u.onstart = u.onend = () => { began = true; }; u.onerror = e => { if (e.error === 'not-allowed') spoken = false; };   // 次のタッチで許可を取り直す
    Sound.utter = u; tts.resume(); tts.speak(u);
    if (tries < 2) timers.push(setTimeout(() => { if (began || (tts.speaking && !tts.pending)) return; tts.cancel(); timers.push(setTimeout(() => utter(id, rate, gain, tries + 1), 150)); }, 1200));
  }
  function speak(id, rate = 1, gain = 1, cut = false) {     // 長さは文字数からの見積もり
    if (!tts || !text[id]) return 0; timers.push(setTimeout(() => utter(id, rate, gain, 0), (hush() || cut) ? 150 : 0)); return .9 + text[id].length * .19;
  }
  setInterval(() => { if (ctx && ctx.state === 'running' && chant.length && ctx.currentTime >= chant[0][0]) speak(chant.shift()[1], 1, .8); }, 40);
  function unlock() {
    if (!spoken && tts && !tts.speaking) { spoken = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; tts.speak(u); }   // iPadは最初のタッチで許可がいる
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = volume; master.connect(comp);
      voiceBus = ctx.createGain(); voiceBus.gain.value = 1.5; voiceBus.connect(master);
      const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noise = ctx.createBufferSource(); noise.buffer = b; noise.loop = true;
      noiseFilter = ctx.createBiquadFilter(); noiseFilter.type = 'lowpass'; noiseFilter.frequency.value = 900;
      noiseGain = ctx.createGain(); noiseGain.gain.value = 0;
      noise.connect(noiseFilter).connect(noiseGain).connect(master); noise.start();
    }
    if (ctx.state !== 'running') ctx.resume();
  }
  async function ready() {
    await loading;
    await Promise.all(Object.keys(raw).map(id => buf[id] ? 0 : new Promise(ok =>
      ctx.decodeAudioData(raw[id].slice(0), b => { buf[id] = b; ok(); }, () => { console.warn('再生できない音声', id); ok(); }))));
  }
  function stopVoice() { const cut = hush(); if (cur) { try { cur.stop(); } catch (e) {} cur = null; } return cut; }
  function voice(id, rate = 1) {            // 長さ(秒)を返す
    const cut = stopVoice(); if (!buf[id]) return speak(id, rate, 1, cut);
    const s = ctx.createBufferSource(); s.buffer = buf[id]; s.playbackRate.value = rate; s.connect(voiceBus); s.start();
    cur = s; return buf[id].duration / rate;
  }
  function note(freq, t = 0, len = .5, g = .12, bus) {
    if (!ctx) return; const at = ctx.currentTime + t, o = ctx.createOscillator(), a = ctx.createGain(), o2 = ctx.createOscillator(), a2 = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = freq; o2.frequency.value = freq * 2; a2.gain.value = .25;
    a.gain.setValueAtTime(.0001, at); a.gain.exponentialRampToValueAtTime(g, at + .015); a.gain.exponentialRampToValueAtTime(.0001, at + len);
    o.connect(a); o2.connect(a2).connect(a); a.connect(bus || master); o.start(at); o2.start(at); o.stop(at + len + .05); o2.stop(at + len + .05);
  }
  const midi = n => 440 * 2 ** ((n - 69) / 12);
  function water(on, kind) {                 // 水・こする・走る音
    if (!ctx) return; const k = { water: [.09, 1500], rub: [.05, 2600], drive: [.10, 170] }[kind] || [0, 900];
    if (on) noiseFilter.frequency.setTargetAtTime(k[1], ctx.currentTime, .05);
    noiseGain.gain.setTargetAtTime(on ? k[0] : 0, ctx.currentTime, .08);
  }
  // オリジナルの曲。2小節ずつ: 前半で歌いかけ、後半で「トントントン」
  const BEAT = 60 / 96;
  const TUNE = [
    [[60,.5],[62,.5],[64,1],[67,1],[64,1]], [[62,1],[64,1],[60,2]],
    [[65,.5],[65,.5],[69,1],[67,1],[65,1]], [[64,1],[62,1],[64,2]],
    [[60,.5],[62,.5],[64,1],[67,1],[64,1]], [[69,1],[67,1],[64,2]],
    [[65,.5],[64,.5],[62,1],[67,1],[59,1]], [[62,1],[59,1],[60,2]]];
  const CHORD = [48, 48, 53, 48, 48, 45, 43, 48];
  const T3 = 'songton', WORDS = {
    fire: [['song1',T3],['song2','songa'],['song3',T3],['song4','songb'],['song5',T3],['song6',T3],['song7',T3],['song8','songc']],
    cake: [['c1',T3],['c2','ca'],['c3',T3],['c4','cb'],['c5',T3],['c6',T3],['c7',T3],['c8','songc']],
    trash: [['t1',T3],['t2','ta'],['t3',T3],['t4','songb'],['t5',T3],['t6',T3],['t7',T3],['t8','songc']],
    mail: [['m1',T3],['m2','ma'],['m3',T3],['m4','mb'],['m5',T3],['m6',T3],['m7',T3],['m8','songc']],
    snow: [['s1',T3],['s2','sa'],['s3',T3],['s4','sb'],['s5',T3],['s6',T3],['s7',T3],['s8','songc']] };
  function song({ words = 'fire', verses = 2, gain = 1 } = {}) {   // 長さ(秒)を返す
    stopSong(); if (!ctx) return 0; songBus = ctx.createGain(); songBus.gain.value = gain; songBus.connect(master);
    let t = .1;
    for (let v = 0; v < verses; v++) for (let p = 0; p < 4; p++) for (let h = 0; h < 2; h++) {
      const i = p * 2 + h; let b = 0;
      for (const [n, l] of TUNE[i]) { note(midi(n + 12), t + b * BEAT, l * BEAT + .35, .085, songBus); b += l; }
      note(midi(CHORD[i]), t, BEAT * 3.5, .09, songBus); note(midi(CHORD[i] + 7), t + 2 * BEAT, BEAT * 2, .05, songBus);
      const w = words && buf[WORDS[words][v * 4 + p][h]];
      if (w) { const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 1.5; s.buffer = w; s.connect(g).connect(songBus); s.start(ctx.currentTime + t + .05); }
      else if (words && text[WORDS[words][v * 4 + p][h]]) chant.push([ctx.currentTime + t, WORDS[words][v * 4 + p][h]]);
      t += 4 * BEAT;
    }
    return t + .5;
  }
  function stopSong(fade = .1) { chant = []; if (songBus) { const s = songBus; s.gain.setTargetAtTime(0, ctx.currentTime, fade); setTimeout(() => s.disconnect(), fade * 6000 + 100); songBus = null; } }
  return {
    unlock, ready, voice, stopVoice, song, stopSong, water, note,
    chime() { [72, 76, 79].forEach((n, i) => note(midi(n), i * .16, .7, .1)); },
    pop(n = 0) { note(midi(72 + [0, 2, 4, 7, 9, 12, 14][n % 7]), 0, .4, .09); },
    lull(n = 0) { note(midi(76 - [0, 2, 4, 7, 9, 12, 14][n % 7]), 0, 1.1, .1); },
    suspend() { hush(); if (ctx) ctx.suspend(); }, resume() { if (!hush()) tts?.resume(); spoken = false; if (ctx) ctx.resume(); },
    set volume(v) { volume = v; if (master) master.gain.value = v; }, get volume() { return volume; },
    get credit() { return credit; },
    get info() { return { state: ctx && ctx.state, decoded: Object.keys(buf).length }; }
  };
})();
