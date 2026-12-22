# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow", "numpy", "scipy"]
# ///
"""Bakes the living garden's leaf sheet: 40 tiles of leaves, sprigs, bark and skin.

  uv run scripts/leaf-sheet.py [--only fig,fern] [--proof playtest-out/leaves.jpg] [--pictures <folder of LF*.jpeg>]

Each tile is cut from a photograph when scripts/leaf-sheet.json names one, and painted here when it doesn't.
Writes public/textures/leaves-color.webp (colour, bled past the edges so mipmaps never pull in background),
public/textures/leaves-mask.webp (three grey panels side by side: cut-out, height, thickness) and
src/render/foliage-living/profiles.json (each leaf's outline, which the leaf meshes follow to save overdraw).
"""
import argparse, json, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
LAYERS = json.loads((ROOT / 'src/render/foliage-living/layers.json').read_text())
CUTS = ROOT / 'scripts/leaf-sheet.json'
S, COLS, WORK = 384, 8, 768
PICTURES = ROOT / 'reference-images/hydroponics'
rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:WORK, 0:WORK].astype(np.float32)
U, V = (xx + 0.5) / WORK * 2 - 1, 1 - (yy + 0.5) / WORK  # across -1..1, base 0 to tip 1


def noise(freq, seed, octaves=4):
    r, out, amp, total = np.random.default_rng(seed), np.zeros((WORK, WORK), np.float32), 1.0, 0.0
    for o in range(octaves):
        n = int(freq * 2 ** o) + 3
        g = r.random((n, n)).astype(np.float32)
        big = ndi.zoom(g, (WORK + 8) / (n - 2), order=3, mode='wrap')
        out += amp * big[:WORK, :WORK]; total += amp; amp *= 0.5
    out /= total
    return (out - out.min()) / (out.max() - out.min())


def cells(n, seed):
    """Distance to the nearest cell wall: the fine net of veins between a leaf's ribs."""
    from scipy.spatial import cKDTree
    p = np.random.default_rng(seed).random((n, 2)) * WORK
    d, _ = cKDTree(p).query(np.stack([xx.ravel(), yy.ravel()], 1), k=2)
    return (d[:, 1] - d[:, 0]).reshape(WORK, WORK).astype(np.float32)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Tile:
    def __init__(self, rgb, alpha, height, thin):
        self.rgb, self.alpha, self.height, self.thin = rgb, alpha, height, thin


def blade(width, color, ribs=8, sweep=0.35, seed=1, serrate=0.0, teeth=40, wavy=0.0, waves=9, light=(0.8, 0.9, 0.45), rib=0.02, parallel=False, puff=0.5, lobes=None):
    """One leaf, painted from its outline: midrib, side ribs, a net of veins, quilted flesh between them."""
    ax = np.abs(U + 0.03 * np.sin(V * 7 + seed) * V)
    w = width(V) * (1 + wavy * np.sin(V * waves * 6.283 + np.sign(U) * 0.9 + seed)) * (1 + serrate * (np.abs((V * teeth) % 1 - 0.5) * 2 - 0.5))
    if lobes is not None: w = w * lobes(V, ax)
    n = noise(5, seed)
    edge = w - ax + (n - 0.5) * 0.012
    alpha = np.clip(edge * 90 + 0.5, 0, 1) * smooth(0, 0.012, V) * smooth(0, 0.012, 1 - V)
    mid = np.exp(-(ax / (rib * (1.25 - V))) ** 2)
    if parallel:
        lines = 0.5 + 0.5 * np.cos(U / np.maximum(0.04, width(V)) * ribs * 6.283)
        side, relief = lines ** 4 * 0.35, lines * 0.4
    else:
        ph = (V - ax * sweep + ax * ax * 0.1) * ribs
        d = np.abs((ph + np.where(U > 0, 0.0, 0.45)) % 1 - 0.5) * 2  # 1 on a rib
        near = smooth(1 - 0.12 * ribs / 8, 1, d)
        side = near * np.clip(1.1 - ax / np.maximum(w, 0.02), 0, 1) * 0.75
        relief = (1 - d ** 2) * puff
    net = np.exp(-(cells(int(900 + ribs * 120), seed + 9) / 5) ** 2) * (0 if parallel else 1)
    big, fine = noise(3, seed + 3), noise(40, seed + 5)
    base = np.array(color, np.float32)
    lum = 0.74 + 0.28 * big + 0.12 * (fine - 0.5) + 0.12 * relief - 0.12 * np.exp(-edge / 0.05) * 0
    rgb = base[None, None] * lum[..., None]
    veins = np.clip(mid + side + net * 0.13, 0, 1)[..., None]
    rgb = rgb * (1 - veins * 0.55) + np.array(light, np.float32) * lum[..., None] * veins * 0.55
    rgb *= (1 + 0.10 * (V - 0.5))[..., None]
    height = 0.5 + 0.28 * relief - 0.25 * side - 0.10 * net - 0.18 * mid + 0.06 * fine
    thin = np.clip(0.95 - 0.7 * mid - 0.42 * side - 0.12 * net - 0.12 * big, 0, 1)
    return Tile(np.clip(rgb, 0, 1), alpha, height, thin)


def stamp(dst, src, base, angle, length, width=None):
    """Lay a leaf on a sprig: base point in tile units, angle in degrees from straight up."""
    width = width or length
    a = math.radians(angle); c, s = math.cos(a), math.sin(a)
    # destination (row, col) -> leaf space (u -1..1, v 0..1)
    X, Y = (U - base[0]) / 2, V - base[1]
    v = (X * s + Y * c) / length; u = (X * c - Y * s) / (width / 2)
    rows, cols = (1 - v) * WORK - 0.5, (u + 1) / 2 * WORK - 0.5
    take = lambda im, o=1: ndi.map_coordinates(im, [rows, cols], order=o, mode='constant', cval=0)
    al = take(src.alpha)
    shade = 1 - 0.32 * ndi.gaussian_filter(al, 9) * (1 - al) # a soft contact shadow on what lies beneath
    k = al[..., None]
    dst.rgb = dst.rgb * shade[..., None] * (1 - k) + np.stack([take(src.rgb[..., i]) for i in range(3)], -1) * k
    dst.height = dst.height * (1 - al) + (take(src.height) + 0.15) * al
    dst.thin = dst.thin * (1 - al) + take(src.thin) * al
    dst.alpha = np.maximum(dst.alpha, al)


def blank(): return Tile(np.zeros((WORK, WORK, 3), np.float32), np.zeros((WORK, WORK), np.float32), np.full((WORK, WORK), 0.5, np.float32), np.zeros((WORK, WORK), np.float32))


def paint(name):
    seed = LAYERS.index(name) + 11
    if name == 'blade':
        t = blade(lambda v: 0.80 * np.minimum(1, np.clip(v, 0, 1) * 5) ** 0.35 * np.clip(1 - v, 0, 1) ** 0.42, (0.36, 0.58, 0.13), 5, 0, seed, light=(0.62, 0.78, 0.32), parallel=True, rib=0.10)
        t.aspect = 0.055
        return t
    if name in ('blossom', 'star'):
        t = blank(); white = name == 'blossom'
        l = blade(lambda v: 1.02 * np.clip(v, 0, 1) ** 0.6 * np.clip(1 - v, 0, 1) ** (0.32 if white else 0.75) * (1.3 if white else 1.9), (0.96, 0.95, 0.90) if white else (0.98, 0.78, 0.07), 7, 0.1, seed, rib=0.05,
                  light=(0.98, 0.97, 0.82) if white else (0.95, 0.62, 0.05), wavy=0.02)
        for i in range(5): stamp(t, l, (0, 0.5), i * 72 + 6, 0.47, 0.5 if white else 0.32)
        r = np.hypot(U, (V - 0.5) * 2); k = smooth(0.17, 0.08, r + 0.05 * noise(30, seed)); c = np.array((0.90, 0.80, 0.25) if white else (0.85, 0.52, 0.04), np.float32)
        t.rgb = t.rgb * (1 - k[..., None]) + c * k[..., None]; t.alpha = np.maximum(t.alpha, k); t.height += k * 0.3; t.thin = np.clip(t.thin, 0, 1) * 0.9 + 0.1
        return t
    n, f = noise(6, seed, 5), noise(50, seed + 1, 3)
    full = np.ones((WORK, WORK), np.float32)
    if name == 'stem':
        l = 0.5 + 0.5 * np.cos(U * 3.14159 * 12 + n * 2)
        return Tile(np.array((0.50, 0.64, 0.24), np.float32) * (0.70 + 0.2 * l + 0.2 * n + 0.12 * f)[..., None], full, 0.5 + 0.3 * l, full * 0.25)
    pores = np.exp(-(cells(2600, seed) / 6) ** 2)
    return Tile(np.ones((1, 1, 3), np.float32) * (0.82 + 0.16 * n + 0.06 * f)[..., None], full, 0.5 + 0.3 * pores, full * 0.12)


def finish(t, tiles_whole):
    """Down to the tile size, with colour bled outward past the cut."""
    f = WORK // S
    down = lambda im: im.reshape(S, f, S, f, *im.shape[2:]).mean((1, 3))
    alpha = down(t.alpha); w = np.clip(t.alpha, 1e-4, 1)
    rgb = down(t.rgb * w[..., None]) / down(w)[..., None]
    if not tiles_whole:
        solid = alpha > 0.6
        _, (iy, ix) = ndi.distance_transform_edt(~solid, return_indices=True)
        bled = rgb[iy, ix]; soft = np.stack([ndi.gaussian_filter(bled[..., i], 3) for i in range(3)], -1)
        rgb = np.where(solid[..., None], rgb, soft)
        # Nothing touches the tile's border, so neighbours can wrap or clamp without a seam.
        rim = np.ones((S, S), np.float32); rim[:2] = rim[-2:] = 0; rim[:, :2] = rim[:, -2:] = 0
        alpha = alpha * rim
        for im in ('height', 'thin'):
            d = down(getattr(t, im)); setattr(t, im + '_s', np.where(solid, d, d[iy, ix]))
    else: t.height_s, t.thin_s = down(t.height), down(t.thin)
    return rgb, alpha, t.height_s, t.thin_s


def profile(alpha):
    """Left and right extent of the cut-out at 9 heights, never inside it anywhere in between."""
    rows, out = 9, []
    solid = alpha[::-1] > 0.35
    ext = np.zeros((S, 2))
    for j in range(S):
        c = np.nonzero(solid[j])[0]
        ext[j] = (c[0] / S * 2 - 1, (c[-1] + 1) / S * 2 - 1) if len(c) else (0, 0)
    for i in range(rows):
        c, half = i / (rows - 1) * (S - 1), S / (rows - 1) * 0.6
        a, b = int(max(0, c - half)), int(min(S, c + half + 1))
        out.append([round(float(max(-1, ext[a:b, 0].min() - 0.02)), 3), round(float(min(1, ext[a:b, 1].max() + 0.02)), 3)])
    return out


def picture(file, seen={}):
    if file not in seen: seen[file] = np.asarray(Image.open(PICTURES / f'{file}.jpeg').convert('RGB'), np.float32) / 255
    return seen[file]


def surface(spec):
    """A square of bark or ground cover, its opposite edges blended together so it repeats."""
    im = picture(spec['file']); k = im.shape[1] / 1400
    x0, y0, x1, y1 = (int(round(v * k)) for v in spec['surface'])
    lap = 0.14; big = int(WORK * (1 + lap))
    src = np.asarray(Image.fromarray((im[y0:y1, x0:x1] * 255).astype(np.uint8)).resize((big, big), Image.LANCZOS), np.float32) / 255
    # Take out the slow drift in brightness, which would show as stripes when it repeats.
    lum = src.mean(-1); src = src * (lum.mean() / np.maximum(0.05, ndi.gaussian_filter(lum, big / 7)))[..., None] ** 0.8
    m = big - WORK; t = smooth(0, 1, np.linspace(0, 1, m, dtype=np.float32))
    src[:, :m] = src[:, :m] * t[None, :, None] + src[:, WORK:] * (1 - t)[None, :, None]; src = src[:, :WORK]
    src[:m] = src[:m] * t[:, None, None] + src[WORK:] * (1 - t)[:, None, None]; src = src[:WORK]
    lum = src.mean(-1); h = np.clip(0.5 + 2.0 * (ndi.gaussian_filter(lum, 1.2) - ndi.gaussian_filter(lum, 16)), 0, 1)
    if not spec.get('ragged'): return Tile(src, np.ones((WORK, WORK), np.float32), h, np.zeros((WORK, WORK), np.float32))
    r = np.hypot(U, (V - 0.5) * 2)
    # The patch ends leaf by leaf: bright leaves reach past the edge, dark gaps cut into it.
    edge = 0.80 - r + 0.55 * (ndi.gaussian_filter(lum, 2) - lum.mean()) + 0.30 * (noise(5, 3) - 0.5)
    return Tile(src, np.clip(edge * 40 + 0.5, 0, 1), h, np.clip(0.25 + lum, 0, 0.8))


def cut(spec):
    """A leaf from a photograph, stood upright with its stalk at the bottom and filling the tile."""
    if 'surface' in spec: return surface(spec)
    im = picture(spec['file']); k = im.shape[1] / 1400
    x0, y0, x1, y1 = spec['box']; X0, Y0, X1, Y1 = (int(max(0, round(v * k))) for v in spec['box'])
    crop = im[Y0:Y1, X0:X1]
    rim = np.concatenate([crop[:3].reshape(-1, 3), crop[:, -3:].reshape(-1, 3), crop[:, :3].reshape(-1, 3)])
    grey = np.median(rim[np.ptp(rim, 1) < 0.05], 0)
    # The backdrop is a flat grey: anything coloured, or clearly lighter or darker, is leaf.
    chroma = np.ptp(crop, axis=-1); lum = np.abs(crop.mean(-1) - grey.mean())
    alpha = np.clip(np.maximum((chroma - 0.075) / 0.13, (lum - 0.10) / 0.10), 0, 1)
    draw = Image.new('L', (alpha.shape[1] * 4, alpha.shape[0] * 4)); d = ImageDraw.Draw(draw)
    for poly in spec.get('erase', []): d.polygon([((px * k - X0) * 4, (py * k - Y0) * 4) for px, py in poly], fill=255)
    alpha = alpha * (1 - np.asarray(draw.resize(alpha.shape[::-1], Image.BOX), np.float32) / 255)
    solid = alpha > 0.5; lab, n = ndi.label(solid)
    if n > 1:
        size = ndi.sum(solid, lab, range(1, n + 1)); alpha = alpha * ndi.binary_dilation(np.isin(lab, 1 + np.nonzero(size > size.max() * 0.02)[0]), iterations=2)
    if spec.get('fill'): alpha = np.maximum(alpha, ndi.binary_erosion(ndi.binary_fill_holes(alpha > 0.5), iterations=1))
    # Colour near the edge is mixed with the backdrop: take it from further in.
    core = ndi.binary_erosion(alpha > 0.9, iterations=1); core = core if core.any() else alpha > 0.5
    _, (iy, ix) = ndi.distance_transform_edt(~core, return_indices=True)
    crop = np.where(core[..., None], crop, crop[iy, ix])
    base, tip = (np.array([(p[0] * k - X0), (p[1] * k - Y0)]) for p in (spec['base'], spec['tip']))
    up = (tip - base) / np.linalg.norm(tip - base); right = np.array([-up[1], up[0]])
    ys, xs = np.nonzero(alpha > 0.4); rel = np.stack([xs, ys], 1) - base; along, across = rel @ up, rel @ right
    lo, hi, half = along.min() - 1.5, along.max() + 1.5, np.abs(across).max() + 1.5
    # tile (U, V) -> picture
    a, c = lo + V * (hi - lo), U * half
    at = [base[1] + up[1] * a + right[1] * c, base[0] + up[0] * a + right[0] * c]
    take = lambda im, o=3: ndi.map_coordinates(im, at, order=o, mode='nearest')
    rgb = np.clip(np.stack([take(crop[..., i]) for i in range(3)], -1), 0, 1); al = np.clip(take(np.pad(alpha, 0), 1), 0, 1)
    inside = (at[0] >= 0) & (at[0] <= crop.shape[0] - 1) & (at[1] >= 0) & (at[1] <= crop.shape[1] - 1); al = al * inside
    al = smooth(0.12, 0.88, al)
    # Even out the photograph's own light, keeping veins, quilting and drops.
    lum = rgb.mean(-1); w = al + 1e-3; soft = ndi.gaussian_filter(lum * w, 60) / ndi.gaussian_filter(w, 60)
    rgb = rgb * (np.average(lum, weights=w) / np.maximum(0.06, soft))[..., None] ** 0.55
    hot = smooth(0.72, 1.0, rgb.min(-1))[..., None]; rgb = rgb * (1 - 0.35 * hot)
    s1 = ndi.gaussian_filter(lum * w, 1.3) / ndi.gaussian_filter(w, 1.3); s2 = ndi.gaussian_filter(lum * w, 13) / ndi.gaussian_filter(w, 13)
    relief = s1 - s2
    t = Tile(np.clip(rgb, 0, 1), al, np.clip(0.5 + 2.6 * relief, 0, 1), np.clip(0.8 - 2.4 * np.maximum(0, relief) - 0.35 * (1 - np.clip(np.ptp(rgb, axis=-1) * 2.4, 0, 1)), 0.05, 1))
    t.aspect, t.attach = 2 * half / (hi - lo), -lo / (hi - lo)
    return t


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--proof'); ap.add_argument('--only'); ap.add_argument('--pictures'); a = ap.parse_args()
    global PICTURES
    if a.pictures: PICTURES = Path(a.pictures)
    cuts = json.loads(CUTS.read_text()) if CUTS.exists() else {}
    n = len(LAYERS); rows = (n + COLS - 1) // COLS
    color = np.zeros((rows * S, COLS * S, 3), np.float32); mask = np.zeros((rows * S, COLS * S * 3), np.float32); profiles = {}
    for i, name in enumerate(LAYERS):
        if a.only and name not in a.only.split(','): continue
        t = cut(cuts[name]) if name in cuts else paint(name)
        rgb, alpha, h, thin = finish(t, name in ('barkFig', 'barkCitrus', 'stem', 'skin', 'spare'))
        r, c = divmod(i, COLS); y, x = r * S, c * S
        color[y:y + S, x:x + S] = rgb
        for p, im in enumerate((alpha, h, thin)): mask[y:y + S, p * COLS * S + x:p * COLS * S + x + S] = im
        profiles[name] = {'aspect': round(getattr(t, 'aspect', 1), 3), 'attach': round(max(0, getattr(t, 'attach', 0)), 3), 'outline': profile(alpha)}
    img = lambda arr: Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8))
    if a.proof:
        big = np.concatenate([mask[:, p * COLS * S:(p + 1) * COLS * S] for p in range(1)], 1)[..., None]
        img(color * big + 0.45 * (1 - big)).resize((COLS * 240, rows * 240), Image.LANCZOS).save(ROOT / a.proof, quality=88)
    if a.only: return
    out = ROOT / 'public/textures'; out.mkdir(parents=True, exist_ok=True)
    img(color).save(out / 'leaves-color.webp', quality=86, method=6)
    img(mask).save(out / 'leaves-mask.webp', quality=62, method=6)
    (ROOT / 'src/render/foliage-living/profiles.json').write_text(json.dumps(profiles) + '\n')
    for f in out.glob('leaves-*'): print(f.name, f.stat().st_size // 1024, 'KB')


main()
