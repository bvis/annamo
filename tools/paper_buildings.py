"""Paint vector building footprints past tile borders on the assembled paper map."""
import cv2
import numpy as np

import pieces

BUILDING = (160, 185, 205)  # BGR, as in the tile painter
SUPERSAMPLE = 4
SUBPIXEL = 16


def building_spills(key, tile):
    """Footprints are stored with their building's home tile, even across its border."""
    home = np.array([int(n) for n in key.split('_')]) * pieces.TILE
    for unit in tile.get('units', []):
        ring = np.cumsum(np.asarray(unit[6][0]).reshape(-1, 2), axis=0)
        if (ring < 0).any() or (ring > pieces.TILE * 10).any():
            yield home, home + ring / 10


def paint_spills(image, rect, spills):
    """Fill just the portions clipped by the original painter, in world coordinates."""
    height, width = image.shape[:2]
    frame = np.array(rect[:2])
    coverage = np.zeros((height, width), np.uint8)
    tile = round(pieces.TILE / pieces.PX)
    for home, ring in spills:
        origin = np.rint((home - frame) / pieces.PX).astype(int)
        points = (ring - frame) / pieces.PX
        x0, z0 = np.maximum(0, np.floor(points.min(axis=0)).astype(int))
        x1, z1 = np.minimum([width, height], np.ceil(points.max(axis=0)).astype(int) + 1)
        if x1 <= x0 or z1 <= z0:
            continue
        shape = (z1 - z0, x1 - x0)
        mask = np.zeros(tuple(n * SUPERSAMPLE for n in shape), np.uint8)
        polygon = np.rint((points - [x0, z0]) * SUPERSAMPLE * SUBPIXEL).astype(np.int32)
        cv2.fillPoly(mask, [polygon], 255, shift=4)
        mask = cv2.resize(mask, shape[::-1], interpolation=cv2.INTER_AREA)
        x, z = np.maximum(0, origin - [x0, z0])
        right, bottom = np.maximum(0, origin + tile - [x0, z0])
        mask[z:bottom, x:right] = 0
        region = coverage[z0:z1, x0:x1]
        np.maximum(region, mask, out=region)

    pigment = np.array(BUILDING, np.uint16)
    for z in range(0, height, 128):
        strip = image[z:z + 128]
        alpha = coverage[z:z + 128].astype(np.uint16)
        # A map repaired after generation may already show the expressways above buildings.
        blue, green, red = np.moveaxis(strip.astype(np.int16), 2, 0)
        alpha[(red - blue > 70) & (red - green > 12)] = 0
        alpha = alpha[..., None]
        strip[:] = (strip * (255 - alpha) + pigment * alpha + 127) // 255
