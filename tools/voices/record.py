"""Records every line in the game that has no recording yet, and writes assets/voices/index.js.

  python tools/voices/record.py            everything that is missing
  python tools/voices/record.py brad       only one speaker; add --again to redo what exists

Speech: Kokoro-82M (Apache-2.0) through kokoro-onnx (MIT). See README.md for the setup.
"""
import json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'voices')
MODEL = os.environ.get('KOKORO', HERE)
CAST = json.load(open(os.path.join(HERE, 'cast.json'), encoding='utf8'))

# Latin accent in English: 1 is light, 2 is clear. It works on the sounds, so the words stay easy to follow.
ACCENT1 = [('ɹ', 'ɾ'), ('ɪ', 'i'), ('z', 's'), ('ɐ', 'a'), ('ɚ', 'eɾ'), ('ɜː', 'eɾ'), ('ᵻ', 'i')]
ACCENT2 = [('ð', 'd'), ('æ', 'a'), ('ʌ', 'a'), ('ɔː', 'o'), ('ʊ', 'u'), ('θ', 't')]
MEXICAN = [('θ', 's'), ('ð', 'd'), ('ɣ', 'ɡ'), ('β', 'b'), ('ʎ', 'j'), ('x', 'h')]
# Spanish names inside an English line, said the Spanish way
NAMES = re.compile(
    r"\b(José|Lupe|Don Chente|Chente|Morales|Don Beto|Beto|Abuela|San Cristóbal|Tierra Roja|El Toro Negro|Rodrigo|"
    r"Mamá|mariachis?|chupacabra|guitarrón|La Llorona|Comandante|Tu mamá|Ándale|Órale|A volar, palomas|amigo)\b",
    re.I,
)


def voice_id(who, text):  # the same sum as voiceId in src/audio.js
    h = 2166136261
    b = text.encode('utf-16-le')
    for i in range(0, len(b), 2):
        h = ((h ^ (b[i] | b[i + 1] << 8)) * 16777619) & 0xFFFFFFFF
    s = ''
    while h:
        h, r = divmod(h, 36)
        s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
    return f'{who}_{s or 0}'


_k = None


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


def sounds(text, lang, accent):
    f = engine().tokenizer.phonemize

    def es(t):
        p = f(t, 'es')
        for a, b in MEXICAN:
            p = p.replace(a, b)
        return p

    if lang == 'es':
        return es(text)
    text = text.replace('¡', '').replace('¿', '').replace('*', '')
    out = ''
    for i, part in enumerate(NAMES.split(text)):
        if not part.strip(' '):
            out += ' '
            continue
        if i % 2:
            p = es(part)
        elif not re.search(r'\w', part):
            p = part.strip(' ')
        else:
            p = f(part, 'en-us')
            for a, b in (ACCENT1 if accent else []) + (ACCENT2 if accent > 1 else []):
                p = p.replace(a, b)
        # keep the spaces that the splitting took away
        gap = ' ' if part[0] == ' ' or (i % 2 and out and out[-1] not in ' "') else ''
        out += gap + p.strip() + (' ' if part[-1] == ' ' else '')
    return re.sub(r'\s+', ' ', out).replace('ɾɾ', 'ɾ').strip()


def mouth(a, sr):
    """Mouth shapes from the sound itself, 20 a second: . shut, p lips pressed, a/e/o half open, A/E/O wide open."""
    n = sr // 20
    a = np.pad(a, (0, n * 2))
    F = np.fft.rfftfreq(n * 2, 1 / sr)
    win = np.hanning(n * 2)
    rows = []
    for i in range((len(a) - n * 2) // n + 1):
        s = np.abs(np.fft.rfft(a[i * n : i * n + n * 2] * win)) ** 2
        band = lambda lo, hi: s[(F >= lo) & (F < hi)].sum() + 1e-9
        rows.append((band(80, 8000), band(250, 550), band(600, 1100), band(1700, 3200), band(4500, 9000)))
    r = np.array(rows)
    db = 10 * np.log10(r[:, 0] / r[:, 0].max())
    loud = db > -26
    open_ = 10 * np.log10(r[:, 2] / r[:, 1])  # a strong first resonance high up means an open jaw
    front = 10 * np.log10(r[:, 3] / (r[:, 1] + r[:, 2]))  # energy high up means spread lips
    mo, mf = (np.percentile(x[loud], 55) if loud.any() else 0 for x in (open_, front))
    out = ''
    for i in range(len(r)):
        if db[i] < -30:
            # a short gap in the middle of speech is a p, b or m; a long one is a pause
            near = db[max(0, i - 2) : i + 3]
            out += 'p' if near.max() > -18 and out[-1:] not in ('p', '.') else '.'
        elif r[i, 4] > r[i, 1] + r[i, 2] + r[i, 3]:
            out += 'e'  # s, sh, f
        else:
            k = 'a' if open_[i] > mo else 'e' if front[i] > mf else 'o'
            out += k.upper() if db[i] > -11 else k
    return out


def record(job):
    who, text, lang = job
    c = CAST[who]
    k = engine()
    style = sum(k.get_voice_style(v) * w for v, w in c['voice'].items()).astype(np.float32)
    # shouting is faster, trailing off is slower
    fast = 1.05 if re.search(r'[A-Z]{4,}|!.*!', text) else 0.96 if '...' in text else 1
    a, sr = k.create(sounds(text, lang, c.get('accent', 0)), voice=style, speed=c.get('speed', 1) * fast, is_phonemes=True)
    a = np.asarray(a, np.float32)
    on = np.flatnonzero(np.abs(a) > 0.01)
    a = a[max(0, on[0] - sr // 50) : on[-1] + sr // 12]  # no silence at either end
    fx = [f"rubberband=pitch={2 ** (c['pitch'] / 12):.4f}"] if c.get('pitch') else []
    gain = 0.13 / max(1e-4, float(np.sqrt(np.mean(a[np.abs(a) > 0.01] ** 2))))
    fx += [f'volume={gain:.3f}', 'alimiter=limit=0.9:level=0']
    i = voice_id(who, text)
    os.makedirs(os.path.join(OUT, who), exist_ok=True)
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', ','.join(fx)]
        + ['-c:a', 'libopus', '-b:a', '32k', '-application', 'audio', os.path.join(OUT, who, i + '.ogg')],
        input=a.tobytes(),
        check=True,
    )
    return i, [round(len(a) / sr, 2), mouth(a, sr)]


def main():
    only = [a for a in sys.argv[1:] if a[0] != '-']
    lines = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'lines.js')]))
    index = os.path.join(OUT, 'index.js')
    old = {}
    if os.path.exists(index):
        s = open(index, encoding='utf8').read()
        old = json.loads(s[s.index('= {') + 2 : s.rindex('}') + 1].rstrip(';'))
    keep = {voice_id(w, t) for w, t, _ in lines}
    clips = {i: v for i, v in old.items() if i in keep}
    jobs = [
        l
        for l in lines
        if (not only or l[0] in only)
        and ('--again' in sys.argv or voice_id(l[0], l[1]) not in clips)
    ]
    print(f'{len(lines)} lines, {len(jobs)} to record')

    def save():
        with open(index, 'w', encoding='utf8') as f:
            f.write('// made by tools/voices/record.py: {recording: [seconds, mouth shapes]}\nwindow.VOICE_CLIPS = {\n')
            f.write(',\n'.join(f'{json.dumps(i)}:{json.dumps(v, separators=(",", ":"))}' for i, v in sorted(clips.items())))
            f.write('\n};\n')

    with ProcessPoolExecutor(int(os.environ.get('JOBS', os.cpu_count()))) as pool:
        for n, (i, v) in enumerate(pool.map(record, jobs, chunksize=4), 1):
            clips[i] = v
            if n % 50 == 0:
                print(n, flush=True)
                save()
    save()
    # recordings of lines that no longer exist
    for who in os.listdir(OUT):
        d = os.path.join(OUT, who)
        for f in os.listdir(d) if os.path.isdir(d) else []:
            if f.endswith('.ogg') and f[:-4] not in clips:
                os.remove(os.path.join(d, f))


if __name__ == '__main__':
    main()
