#!/usr/bin/python3
"""家の版の声を VOICEVOX で作る。エンジンを起動してから: python3 tools/make-koe.py 出力先 [話者番号] [id ...]
作った音声は公開しない(audio/ は .gitignore 済み)。規約: https://voicevox.hiroshiba.jp/term/"""
import array, json, os, subprocess, sys, tempfile, urllib.parse, urllib.request, wave
OUT, SPK, ONLY = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 8, sys.argv[3:]
MOOD = dict(go=(1.0, .03, 1.45), calm=(.94, 0, 1.3), soft=(.85, -.02, 1.05), sing=(.9, .02, 1.2))   # 速さ, 高さ, 抑揚
def post(path, q, body=b''):
    r = urllib.request.Request('http://127.0.0.1:50021' + path + '?' + urllib.parse.urlencode(q), data=body, headers={'Content-Type': 'application/json'}, method='POST')
    return urllib.request.urlopen(r, timeout=60).read()
def length(p):
    with wave.open(p) as w: return w.getnframes() / w.getframerate()
os.makedirs(OUT, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    for line in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'koe.tsv')):
        if not line.strip(): continue
        id, mood, text, *kana = line.rstrip('\n').split('\t')   # 4列目: 読み間違える文の、読みとアクセント
        if ONLY and id not in ONLY: continue
        q = json.loads(post('/audio_query', dict(text=text, speaker=SPK)))
        if kana: q['accent_phrases'] = json.loads(post('/accent_phrases', dict(text=kana[0], speaker=SPK, is_kana='true'))); q['kana'] = kana[0]
        sp, pi, inn = MOOD[mood]; p = os.path.join(tmp, id + '.wav')
        for _ in range(4):
            q.update(speedScale=sp, pitchScale=pi, intonationScale=inn, prePhonemeLength=.03 if mood == 'sing' else .06, postPhonemeLength=.12)
            open(p, 'wb').write(post('/synthesis', dict(speaker=SPK), json.dumps(q).encode())); sec = length(p)
            if mood != 'sing' or sec <= 2.3: break
            sp *= sec / 2.2                                 # 歌は1行2.5秒に収める
        with wave.open(p) as w: n = w.getparams(); a = array.array('h', w.readframes(n.nframes))
        k = 29000 * (.75 if mood == 'soft' else 1) / max(1, max(map(abs, a))); a = array.array('h', (int(v * k) for v in a))
        with wave.open(p, 'wb') as w: w.setparams(n); w.writeframes(a.tobytes())
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', p, os.path.join(OUT, id + '.m4a')], check=True)
        print(f'{id}\t{sec:.2f}\t{q["kana"]}', flush=True)
