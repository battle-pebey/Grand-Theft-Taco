"""Makes models/people/Lupe.glb (Abuela Lupe) from Female_Adult_02: grey hair, tan skin, an embroidered blouse, a red skirt.
   python tools/people/lupe.py     needs Pillow and numpy"""
import io, json, os, struct
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'people')
d = open(os.path.join(DIR, 'Female_Adult_02.glb'), 'rb').read()
n = struct.unpack('<I', d[12:16])[0]
J, B = json.loads(d[20 : 20 + n]), d[28 + n :]


def soft(mask, r=2):
    return np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), float)[..., None] / 255


def mix(a, b, m):
    return a * (1 - m) + b * m


def grey(a):
    l = a.mean(-1, keepdims=True)
    return np.clip(l * 1.7 + 42, 0, 215) * np.array([1, 0.985, 0.96])


TAN = np.array([0.95, 0.86, 0.77])


def skin_mask(a):
    return (a[..., 0] > 105) & (a[..., 0] - a[..., 2] > 32)


def head(a):
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w] / h
    parts = (x < 0.37) & (y > 0.6)  # teeth and eye
    face = ((x - 0.5) / 0.15) ** 2 + ((y - 0.32) / 0.15) ** 2 < 1
    hair = (a.mean(-1) < 92) & ~face & ~parts
    brow = face & (y < 0.25) & (a.mean(-1) < 110)
    out = mix(a, a * TAN, soft(~parts & ~hair, 3))
    return mix(out, grey(a), soft(hair | brow, 2))


def body(a):
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w] / h
    out = mix(a, a * TAN, soft(skin_mask(a) & ((y < 0.3) | (y > 0.74)), 2))
    l = a.mean(-1, keepdims=True) / 200
    blue = (a[..., 2] > a[..., 0] + 6) & (y > 0.5) & (y < 0.77) & ((x < 0.33) | (x > 0.67))
    out = mix(out, np.clip(a.mean(-1, keepdims=True) * 2.4, 0, 255) / 255 * np.array([215, 40, 52]), soft(blue, 2))
    top = (a.mean(-1) > 90) & ~skin_mask(a) & (y < 0.78)
    out = mix(out, np.clip(l, 0, 1.2) * np.array([226, 214, 192]), soft(top, 1.5))
    im = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    g = ImageDraw.Draw(im)
    # flowers around the neck, down the front and at the cuffs
    C = ['#c2185b', '#e8871e', '#1f8f7a', '#7a2f9e', '#d62839']

    def flower(px, py, r, k):
        for t in range(6):
            q = t * np.pi / 3
            g.ellipse([px + np.cos(q) * r - r * 0.62, py + np.sin(q) * r - r * 0.62, px + np.cos(q) * r + r * 0.62, py + np.sin(q) * r + r * 0.62], fill=C[k % 5])
        g.ellipse([px - r * 0.5, py - r * 0.5, px + r * 0.5, py + r * 0.5], fill='#f2c230')

    for i in range(13):
        q = i / 13 * 2 * np.pi
        flower(w * (0.5 + 0.1 * np.cos(q)), h * (0.47 + 0.13 * np.sin(q)), w * 0.0105, i)
    for i in range(8):
        flower(w * (0.36 + i * 0.04), h * 0.745, w * 0.011, i)
    for s in (0.07, 0.93):
        for i in range(5):
            flower(w * s, h * (0.31 + i * 0.045), w * 0.009, i)
    return np.asarray(im, float)


def paint(name, im):
    rgba = np.asarray(im.convert('RGBA'), float)
    a = rgba[..., :3]
    if 'normal' in name:
        return im
    a = head(a) if 'head' in name else body(a) if 'body' in name else grey(a)
    o = np.dstack([np.clip(a, 0, 255), rgba[..., 3]]).astype(np.uint8)
    return Image.fromarray(o, 'RGBA').convert(im.mode)


new, views = bytearray(), J['bufferViews']
images = {i['bufferView']: i for i in J['images']}
for k, v in enumerate(views):
    o = v.get('byteOffset', 0)
    data = B[o : o + v['byteLength']]
    if k in images and 'color' in images[k]['name']:
        f = io.BytesIO()
        paint(images[k]['name'], Image.open(io.BytesIO(data))).save(f, 'WEBP', quality=88)
        data = f.getvalue()
    while len(new) % 4:
        new.append(0)
    v['byteOffset'], v['byteLength'] = len(new), len(data)
    new += data
while len(new) % 4:
    new.append(0)
J['buffers'][0]['byteLength'] = len(new)
j = json.dumps(J, separators=(',', ':')).encode()
j += b' ' * (-len(j) % 4)
with open(os.path.join(DIR, 'Lupe.glb'), 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(new)))
    f.write(struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(new), 0x004E4942) + bytes(new))
