"""Twigs with needles for pines, cedars and cypresses: python tools/assets/needles.py src/tex
Draws needles.webp, 1024 x 1024, laid out as foliage.webp so that src/nature/crown.js reads both alike: above, a twig of a stone pine
(long needles in round tufts) and one of a darker, finer conifer; below, a mass of each for trees far off; at the foot, bark."""
import sys, math, random
from PIL import Image, ImageDraw
O = sys.argv[1]; random.seed(31); T = 512; STRIP = 32; M = 2
CLEAR = (60, 80, 40, 0)

def tuft(d, x, y, a, long, count, spread, width, t):
    """Needles that fan out from the end of a shoot. a: 0 points up, clockwise. t: 0 shaded, 1 lit."""
    for _ in range(count):
        r = math.radians(a + random.uniform(-spread, spread)); n = long * random.uniform(.6, 1.05)
        k = min(1, max(0, t + random.uniform(-.3, .3)))
        d.line((x * M, y * M, (x + math.sin(r) * n) * M, (y - math.cos(r) * n) * M), fill=(int(52 + 80 * k), int(76 + 84 * k), int(34 + 32 * k), 255), width=int(width * M))

def twig(long, count, spread, width, shoots):
    card = Image.new('RGBA', (T * M, T * M), CLEAR); d = ImageDraw.Draw(card); ends = []
    wood = (92, 68, 50, 255)
    d.line((T / 2 * M, (T - 2) * M, T / 2 * M, T * .45 * M), fill=wood, width=7 * M)
    for i in range(shoots):
        f = (i + .5) / shoots; side = -1 if i % 2 else 1
        y = T * (.86 - .42 * f); x = T / 2; a = side * random.uniform(30, 75) * (1 - .5 * f)
        n = random.uniform(.24, .34) * T * (1 - .25 * f)
        X, Y = x + math.sin(math.radians(a)) * n, y - math.cos(math.radians(a)) * n
        d.line((x * M, y * M, X * M, Y * M), fill=wood, width=4 * M)
        ends += [(X, Y, a), ((x + X) / 2, (y + Y) / 2, a + side * 25)]
    ends.append((T / 2, T * .4, 0))
    random.shuffle(ends)
    for k, (x, y, a) in enumerate(ends):
        x = min(max(x, long * .75), T - long * .75); y = min(max(y, long * .9), T - long * .5)
        tuft(d, x, y, a, long, count, spread, width, (k + .5) / len(ends))
        tuft(d, x, y, a + 180, long * .55, count // 4, 70, width, .2)
    return card.resize((T, T), 1)

def mass(t, h):
    card = Image.new('RGBA', (T, T), CLEAR)
    for i in range(16):
        s = random.randint(220, 290); q = t.resize((s, s), 3); a = i * 137.5; r = 120 * math.sqrt((16 - i) / 16); q = q.rotate(-a, 3, expand=True)
        x, y = T / 2 + math.sin(math.radians(a)) * r, T / 2 - math.cos(math.radians(a)) * r
        card.alpha_composite(q, (int(min(max(x - q.width / 2, 0), T - q.width)), int(min(max(y - q.height / 2, 0), T - q.height))))
    return card.resize((T, h), 3)

def bark(base, dark):
    im = Image.new('RGBA', (T, STRIP), base + (255,)); d = ImageDraw.Draw(im)
    for _ in range(420):
        x, y = random.randrange(T), random.randrange(STRIP)
        d.line((x, y, x + random.randint(3, 16), y + random.randint(-1, 1)), fill=dark + (255,), width=random.randint(1, 3))
    return im

sheet = Image.new('RGBA', (2 * T, 2 * T), CLEAR)
for i, (t, b) in enumerate(((twig(108, 85, 80, 2.1, 8), bark((140, 98, 70), (78, 52, 40))),
                            (twig(58, 70, 100, 2.3, 12), bark((104, 88, 74), (60, 50, 44))))):
    sheet.paste(t, (i * T, 0)); sheet.paste(mass(t, T - STRIP), (i * T, T)); sheet.paste(b, (i * T, 2 * T - STRIP))
# no dark rims: colour runs on under the clear parts
a = sheet.getchannel('A'); flat = Image.new('RGB', sheet.size, CLEAR[:3]); flat.paste(sheet.convert('RGB'), mask=a); flat.putalpha(a)
flat.save(f'{O}/needles.webp', quality=86, method=6, exact=True)
