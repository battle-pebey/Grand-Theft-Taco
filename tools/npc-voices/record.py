"""Records the passers-by: every line in src/game/lives.js that has no recording yet. See README.md."""
import json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'models', 'sounds', 'npc')
MODEL = os.environ.get('KOKORO', HERE)
CAST = json.load(open(os.path.join(HERE, 'cast.json'), encoding='utf8'))
# a light Latin accent, made on the sounds so that the words stay easy to follow
ACCENT = [('ɹ', 'ɾ'), ('ɪ', 'i'), ('z', 's'), ('ɐ', 'a'), ('ɚ', 'eɾ'), ('ɜː', 'eɾ'), ('ᵻ', 'i'), ('ɾɾ', 'ɾ')]
_k = None


def line_id(text):  # the same sum as npcId in src/game/npcsound.js
    h = 2166136261
    for ch in text:
        h = ((h ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    s = ''
    while h:
        h, r = divmod(h, 36)
        s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
    return s


def engine():
    global _k
    if not _k:
        import onnxruntime as rt
        from kokoro_onnx import Kokoro

        o = rt.SessionOptions()
        o.intra_op_num_threads = 1
        s = rt.InferenceSession(os.path.join(MODEL, 'kokoro-v1.0.onnx'), o, providers=['CPUExecutionProvider'])
        _k = Kokoro.from_session(s, os.path.join(MODEL, 'voices-v1.0.bin'))
    return _k


def record(job):
    who, text, mood = job
    c, k, i = CAST[who], engine(), line_id(text)
    # capitals are for the speech bubble; loud lines end in an exclamation mark, so the voice goes up
    t = re.sub(r'\b[A-Z]{2,}\b', lambda m: m[0].lower(), text)
    if mood == 2:
        t = re.sub(r'(?<!\.)\.(?!\.)', '!', t)
    p = k.tokenizer.phonemize(t, 'en-us')
    for a, b in ACCENT if c.get('accent') else []:
        p = p.replace(a, b)
    style = sum(k.get_voice_style(v) * w for v, w in c['voice'].items()).astype(np.float32)
    a, sr = k.create(p, voice=style, speed=c['speed'] * [1, 1.06, 1.12][mood], is_phonemes=True)
    a = np.asarray(a, np.float32)
    on = np.flatnonzero(np.abs(a) > 0.01)
    a = a[max(0, on[0] - sr // 50) : on[-1] + sr // 12]  # no silence at either end
    pitch = c.get('pitch', 0) + [0, 0.5, 1.4][mood]
    fx = [f'rubberband=pitch={2 ** (pitch / 12):.4f}'] if pitch else []
    if mood == 2:  # a raised voice is tighter and brighter
        fx += ['acompressor=threshold=0.06:ratio=5:attack=4:release=90:makeup=3', 'treble=g=4:f=2600']
    fx += ['loudnorm=I=-17:TP=-2:LRA=11', 'aresample=24000']
    os.makedirs(os.path.join(OUT, who), exist_ok=True)
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', ','.join(fx)]
        + ['-c:a', 'libopus', '-b:a', '24k', os.path.join(OUT, who, i + '.ogg')],
        input=a.tobytes(),
        check=True,
    )
    return who, i, round(len(a) / sr, 1)


def main():
    lines = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'lines.js')]))
    index = os.path.join(OUT, 'index.js')
    clips = {}
    if os.path.exists(index):
        s = open(index, encoding='utf8').read()
        clips = json.loads(s[s.index('= {') + 2 : s.rindex('}') + 1])
    want = {(w, line_id(t)) for w, t, _ in lines}
    clips = {w: {i: d for i, d in c.items() if (w, i) in want} for w, c in clips.items()}
    jobs = [l for l in lines if line_id(l[1]) not in clips.get(l[0], {})]
    print(f'{len(lines)} lines, {len(jobs)} to record', flush=True)
    if '--count' in sys.argv:
        return

    def save():
        with open(index, 'w', encoding='utf8') as f:
            f.write('// made by tools/npc-voices/record.py: {voice: {recording: seconds}}\nwindow.NPC_CLIPS = ')
            f.write(json.dumps({w: dict(sorted(c.items())) for w, c in sorted(clips.items())}, separators=(',', ':')).replace('},', '},\n') + ';\n')

    with ProcessPoolExecutor(os.cpu_count()) as pool:
        for n, (w, i, d) in enumerate(pool.map(record, jobs, chunksize=4), 1):
            clips.setdefault(w, {})[i] = d
            if n % 100 == 0:
                print(n, flush=True)
                save()
    save()
    for w in os.listdir(OUT):  # recordings of lines that no longer exist
        d = os.path.join(OUT, w)
        for f in os.listdir(d) if os.path.isdir(d) else []:
            if f.endswith('.ogg') and f[:-4] not in clips.get(w, {}):
                os.remove(os.path.join(d, f))


if __name__ == '__main__':
    main()
