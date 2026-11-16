#!/usr/bin/env python3
"""Build the Invicly logo PNG set directly from the master artwork "new invicly logo.png".

Usage: python3 scripts/brand/build-from-png.py
Writes to public/brand/logo/png, favicon, app-icon, social (overwrites earlier files).
"""
import os
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
SRC = os.path.join(ROOT, "new invicly logo.png")
OUT = os.path.join(ROOT, "public/brand/logo")

WARM, GREEN_DARK = (247, 247, 244), (79, 140, 115)
BG = {"white": (255, 255, 255), "light": (247, 247, 244), "dark": (23, 23, 23)}

src = Image.open(SRC).convert("RGBA")
full = src.crop(src.getbbox())
W, H = full.size
# The mark ends where the empty column gap before "INVICLY" starts.
alpha = full.getchannel("A")
cols = [any(alpha.getpixel((x, y)) > 40 for y in range(0, H, 2)) for x in range(W)]
x = 0
while not cols[x]: x += 1
while cols[x]: x += 1          # end of mark
mark_end = x
while not cols[x]: x += 1      # start of text
text_start = x
mark = full.crop((0, 0, mark_end, H)); mark = mark.crop(mark.getbbox())
word = full.crop((text_start, 0, W, H)); word = word.crop(word.getbbox())

def recolor(im, mode):
    """mode: color | dark (light parts for dark bg) | black | white."""
    out = im.copy(); px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if not a: continue
            if mode == "black": px[x, y] = (0, 0, 0, a)
            elif mode == "white": px[x, y] = (255, 255, 255, a)
            elif mode == "dark":
                if g > r + 20:  # brand green
                    px[x, y] = (*GREEN_DARK, a)
                else:           # charcoal -> warm white, grey keeps its lighter tone
                    lum = (r + g + b) / 3
                    t = min(1, lum / 140)  # 0 = charcoal, ~0.6 = descriptor grey
                    c = tuple(round(v * (1 - 0.35 * t)) for v in WARM)
                    px[x, y] = (*c, a)
    return out

def stacked(m, w):
    mw = round(w.width * 0.30)
    mm = m.resize((mw, round(m.height * mw / m.width)), Image.LANCZOS)
    gap = round(mm.height * 0.22)
    c = Image.new("RGBA", (w.width, mm.height + gap + w.height))
    c.alpha_composite(mm, ((w.width - mw) // 2, 0))
    c.alpha_composite(w, (0, mm.height + gap))
    return c

def pad(im, frac, square=False):
    p = round(max(im.size) * frac)
    if square:
        s = max(im.size) + 2 * p
        c = Image.new("RGBA", (s, s))
        c.alpha_composite(im, ((s - im.width) // 2, (s - im.height) // 2))
    else:
        c = Image.new("RGBA", (im.width + 2 * p, im.height + 2 * p))
        c.alpha_composite(im, (p, p))
    return c

def save(im, path, width, bg=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    h = round(im.height * width / im.width)
    r = im.resize((width, h), Image.LANCZOS)
    if bg:
        base = Image.new("RGBA", r.size, (*bg, 255)); base.alpha_composite(r); r = base.convert("RGB")
    r.save(path, optimize=True)
    return r

layouts = {
    "horizontal": (lambda m, w, f: pad(f, 0.04), [320, 640, 1280, 2048]),
    "stacked": (lambda m, w, f: pad(stacked(m, w), 0.06), [320, 640, 1280]),
    "wordmark": (lambda m, w, f: pad(w, 0.04), [320, 640, 1280]),
    "icon": (lambda m, w, f: pad(m, 0.12, square=True), [32, 64, 128, 256, 512]),
}
variants = [("transparent", "color", None), ("white", "color", BG["white"]),
            ("light", "color", BG["light"]), ("dark", "dark", BG["dark"]),
            ("transparent-dark", "dark", None), ("black", "black", None), ("white-mono", "white", None)]
cache = {}
for mode in ("color", "dark", "black", "white"):
    cache[mode] = (recolor(mark, mode), recolor(word, mode), recolor(full, mode))

for name, (build, sizes) in layouts.items():
    for vname, mode, bg in variants:
        im = build(*cache[mode])
        for s in sizes:
            save(im, f"{OUT}/png/{name}/invicly-{name}-{vname}-{s}.png", s, bg)

# Tight (unpadded) web assets used by the site
save(cache["color"][2], f"{ROOT}/public/brand/invicly-logo.png", 960)
save(cache["dark"][2], f"{ROOT}/public/brand/invicly-logo-dark.png", 960)
save(cache["color"][0], f"{ROOT}/public/brand/invicly-mark-256.png", 256)
save(cache["dark"][0], f"{ROOT}/public/brand/invicly-mark-dark-256.png", 256)

# Favicon / app icons
icon = pad(cache["color"][0], 0.06, square=True)
favs = [save(icon, f"{OUT}/favicon/favicon-{s}.png", s) for s in (16, 32, 48)]
favs[2].save(f"{OUT}/favicon/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=favs[:2])

def app_icon(bg, mode, size):
    c = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    from PIL import ImageDraw
    ImageDraw.Draw(c).rounded_rectangle((0, 0, size - 1, size - 1), radius=round(size * 0.22), fill=(*bg, 255))
    m = cache[mode][0]; mh = round(size * 0.58); mw = round(m.width * mh / m.height)
    c.alpha_composite(m.resize((mw, mh), Image.LANCZOS), ((size - mw) // 2, (size - mh) // 2))
    return c
os.makedirs(f"{OUT}/app-icon", exist_ok=True); os.makedirs(f"{OUT}/social", exist_ok=True)
for s in (180, 192, 512):
    app_icon(BG["dark"], "dark", s).save(f"{OUT}/app-icon/app-icon-{s}.png", optimize=True)
    app_icon(BG["light"], "color", s).save(f"{OUT}/app-icon/app-icon-light-{s}.png", optimize=True)

# Social sharing 1200x630
for vname, bg, mode in (("light", BG["light"], "color"), ("dark", BG["dark"], "dark")):
    c = Image.new("RGBA", (1200, 630), (*bg, 255))
    f = cache[mode][2]; fw = 860; fh = round(f.height * fw / f.width)
    c.alpha_composite(f.resize((fw, fh), Image.LANCZOS), ((1200 - fw) // 2, (630 - fh) // 2))
    c.convert("RGB").save(f"{OUT}/social/og-{vname}-1200x630.png", optimize=True)
print("done")
