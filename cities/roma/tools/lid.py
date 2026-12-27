#!/usr/bin/env python3
"""Draws the manhole cover with the city's letters: cities/roma/tex/manhole.webp and manhole_n.webp, in place of the shared scan.
Usage: python3 cities/roma/tools/lid.py [FONT.ttf]   Needs numpy and Pillow. By eye, not from a photograph."""
import math, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

N, K = 512, 4
OUT = pathlib.Path(__file__).resolve().parents[1] / 'tex'
FONT = sys.argv[1] if len(sys.argv) > 1 else '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
S, M = N * K, N * K // 2
height = Image.new('L', (S, S), 90); d = ImageDraw.Draw(height)
ring = lambda r, w, v: d.ellipse([M - r * K, M - r * K, M + r * K, M + r * K], outline=v, width=w * K)

# studs in rows, then the rims and the band for the letters over them
for i in range(-14, 15):
    for j in range(-14, 15):
        x, y = M + (i + j % 2 / 2) * 26 * K, M + j * 22 * K
        if math.hypot(x - M, y - M) < 150 * K: d.polygon([(x - 8 * K, y), (x, y - 6 * K), (x + 8 * K, y), (x, y + 6 * K)], fill=170)
ring(238, 14, 190); ring(219, 4, 40); ring(158, 7, 185)
d.rounded_rectangle([M - 132 * K, M - 40 * K, M + 132 * K, M + 40 * K], 8 * K, fill=90, outline=185, width=5 * K)
d.text((M, M), 'S·P·Q·R', font=ImageFont.truetype(FONT, 54 * K), fill=205, anchor='mm')

def around(text, start, r=188, size=30, step=11.5):
    """Letters on the band, feet towards the middle."""
    font = ImageFont.truetype(FONT, size * K)
    for i, ch in enumerate(text):
        a = start + (i - (len(text) - 1) / 2) * step
        t = Image.new('L', (70 * K, 70 * K), 0); ImageDraw.Draw(t).text((35 * K, 35 * K), ch, font=font, fill=255, anchor='mm')
        t = t.rotate(-a, resample=Image.BICUBIC); b = math.radians(a - 90)
        height.paste(200, (round(M + r * K * math.cos(b)) - 35 * K, round(M + r * K * math.sin(b)) - 35 * K), t)
around('FOGNATURA', 0); around('ROMA', 180)
for a in (90, 270):
    b = math.radians(a - 90); x, y = M + 188 * K * math.cos(b), M + 188 * K * math.sin(b); d.rounded_rectangle([x - 7 * K, y - 16 * K, x + 7 * K, y + 16 * K], 6 * K, fill=20)

h = np.asarray(height.filter(ImageFilter.GaussianBlur(3)).resize((N, N), Image.LANCZOS), float)
rng = np.random.default_rng(7)
blotch = np.asarray(Image.fromarray(rng.integers(0, 255, (24, 24), 'uint8')).resize((N, N), Image.BICUBIC), float) / 255 - .5
worn = np.clip((h - 90) / 110, -1, 1)[..., None]
rgb = np.array([82, 74, 68.]) + worn * np.array([52, 50, 48.]) + blotch[..., None] * np.array([34, 20, 10.]) + rng.normal(0, 5, (N, N, 1))
y, x = np.mgrid[:N, :N]; r = np.hypot(x - N / 2 + .5, y - N / 2 + .5)
alpha = np.clip(239 - r, 0, 1) * 255
Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha]).astype('uint8'), 'RGBA').save(OUT / 'manhole.webp', quality=86, method=6)
gy, gx = np.gradient(h / 26 * (r < 239)); n = np.dstack([-gx, gy, np.ones((N, N))]); n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray(((n * .5 + .5) * 255).round().astype('uint8')).save(OUT / 'manhole_n.webp', quality=88, method=6)
