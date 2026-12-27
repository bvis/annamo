"""Rome's own pictures behind the shop windows: the shared sheets with two things painted over. Run it again when public/shopRooms.webp or
public/shopBehind.webp change.   python3 cities/roma/tools/rooms.py   (numpy, pillow)
The estate agent's big picture shows St Peter's, as the game draws it (skyline.webp), and the flag in the restaurant has the city's two colours.
Nothing moves, so the shared shopDepth.webp still fits."""
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[3]
view = Image.open(Path(__file__).with_name('skyline.webp')).convert('RGB')
RESTAURANT, AGENT = 0, 18  # squares of the sheet, four to a row


def patch(sheet, cell, change):
    s = sheet.height // 8; x, y = cell % 4 * s, cell // 4 * s; box = (x, y, x + s, y + s)
    sheet.paste(Image.fromarray(change(np.asarray(sheet.crop(box), float)).clip(0, 255).astype('uint8')), box)


def picture(a):
    """Hangs the view where the big picture is; the light on the old one stays off it."""
    n = len(a); x0, x1, y0, y1 = (round(v * n) for v in (.4335, .7705, .3165, .5745))
    new = np.asarray(view.resize((x1 - x0, y1 - y0), Image.LANCZOS), float); a[y0:y1, x0:x1] = new * .92 + 6; return a


def flag(a):
    """Dark red and gold side by side in place of the stripes; folds and light come from the old cloth."""
    n = len(a); u, v = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    left, right, top, low = .166, .262, .070 + .5 * (u - .166), .452 + .16 * (u - .166)
    cloth = (u > left) & (u < right) & (v > top) & (v < low) & (r > 1.75 * b)
    fold = np.where(cloth, r, 0); wide = max(3, round(n * .02)); kernel = np.ones(wide) / wide  # evened out across, or the stripes would show
    for axis in (0, 1):
        smooth = lambda m: np.apply_along_axis(lambda l: np.convolve(l, kernel, 'same'), axis, m)
        fold = smooth(fold) / np.maximum(smooth(cloth * 1.), .05)
    dye = np.where((u < (left + right) / 2)[..., None], (.62, .13, .15), (1.02, .66, .16)); return np.where(cloth[..., None], fold[..., None] * dye, a)


for name, quality in ('shopRooms', 82), ('shopBehind', 80):
    im = Image.open(root / f'public/{name}.webp').convert('RGB'); patch(im, AGENT, picture); patch(im, RESTAURANT, flag)
    to = root / f'cities/roma/public/{name}.webp'; im.save(to, quality=quality, method=6); print(to.name, to.stat().st_size)
