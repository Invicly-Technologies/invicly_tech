#!/usr/bin/env python3
"""Generate the Invicly "Modular I" logo set (SVG + PNG + ICO).

Usage: python3 scripts/brand/build-logos.py <montserrat-dir>\n  Geometry is traced from the master artwork "new invicly logo.png".
  <montserrat-dir> must contain Montserrat-ExtraBold.ttf and Montserrat-SemiBold.ttf.
Text is converted to outlines, so the SVGs need no installed font.
PNGs are rendered with headless Chrome, then downscaled with Pillow.
"""
import os, subprocess, sys, tempfile
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from PIL import Image

FONT_DIR = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), "../../public/brand/logo")
CHROME = os.environ.get("CHROME", "google-chrome")

CHARCOAL, GREEN, GRAY = "#171717", "#315B4B", "#777873"
WARM, GREEN_DARK, GRAY_DARK = "#F7F7F4", "#4F8C73", "#A9AAA4"
BG = {"white": "#FFFFFF", "light": "#F7F7F4", "dark": "#171717"}

# ---- Mark geometry, fitted to "new invicly logo.png" (units: 318 x 428). ----
# Every diagonal shares one slope; the mark is symmetric under 180deg rotation.
S = 0.57          # shared slope of every diagonal edge
MARK_W, MARK_H = 318, 428
TOP = [(0, 93), (93 / S, 0), (295, 0), (295, 206 - S * 295), (0, 206)]
BOT = [(MARK_W - x, MARK_H - y) for x, y in TOP]
GAP = 34          # vertical gap between the green block and each bar
GX0, GX1 = 83, 235  # green block, centred on the mark
def _top_low(x): return 206 - S * x + GAP
def _bot_high(x): return MARK_H - (206 - S * (MARK_W - x)) - GAP
GREEN_POLY = [(GX0, _top_low(GX0)), (GX1, _top_low(GX1)), (GX1, _bot_high(GX1)), (GX0, _bot_high(GX0))]

def poly(pts, fill):
    d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + " Z"
    return f'<path d="{d}" fill="{fill}"/>'

def mark(bar, accent, ox=0, oy=0, scale=1):
    return (f'<g transform="translate({ox:.1f},{oy:.1f}) scale({scale:.4f})">'
            + poly(TOP, bar) + poly(GREEN_POLY, accent) + poly(BOT, bar) + "</g>")

# ---- Text to outlines ----
def text_path(font_file, text, cap_h, width):
    """Return (svg path d, width, cap_h) for text, tracked to an exact width."""
    f = TTFont(font_file)
    gs, cmap = f.getGlyphSet(), f.getBestCmap()
    cap = f["OS/2"].sCapHeight
    k = cap_h / cap
    names = [cmap[ord(c)] for c in text]
    adv = [gs[n].width for n in names]
    # trim side bearings of first/last glyph so the text box is optically exact
    glyf = f["glyf"] if "glyf" in f else None
    def bounds(n):
        g = glyf[n]; g.recalcBounds(glyf) if hasattr(g, "recalcBounds") else None
        return g.xMin, g.xMax
    lsb0 = bounds(names[0])[0]
    rlast = bounds(names[-1])[1]
    natural = sum(adv[:-1]) - lsb0 + rlast
    track = (width / k - natural) / (len(names) - 1)
    pen = SVGPathPen(gs)
    x = -lsb0
    for n, a in zip(names, adv):
        tp = TransformPen(pen, (k, 0, 0, -k, x * k, cap_h))
        gs[n].draw(tp)
        x += a + track
    return pen.getCommands()

BOLD = os.path.join(FONT_DIR, "Montserrat-ExtraBold.ttf")
MED = os.path.join(FONT_DIR, "Montserrat-SemiBold.ttf")
WORD_W, WORD_CAP = 1238, 198
DESC_W, DESC_CAP = 1137, 55
GAP_WD = 54
WORD = text_path(BOLD, "INVICLY", WORD_CAP, WORD_W)
DESC = text_path(MED, "TECHNOLOGIES", DESC_CAP, DESC_W)

def txt(d, fill, ox, oy):
    return f'<path transform="translate({ox:.1f},{oy:.1f})" d="{d}" fill="{fill}"/>'

def svg(w, h, body, pad):
    W, H = w + 2 * pad, h + 2 * pad
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" '
            f'width="{W:.0f}" height="{H:.0f}" role="img" aria-label="Invicly Technologies">'
            f'<g transform="translate({pad},{pad})">{body}</g></svg>')

# ---- Layouts ----
def horizontal(c):
    bar, acc, word, desc = c
    # mark 395 tall; wordmark block (176 cap + 57 gap + 45) vertically centered
    tx = MARK_W + 127
    block = WORD_CAP + GAP_WD + DESC_CAP
    ty = (MARK_H - block) / 2
    body = (mark(bar, acc) + txt(WORD, word, tx, ty)
            + txt(DESC, desc, tx + 8, ty + WORD_CAP + GAP_WD))
    return svg(tx + WORD_W, MARK_H, body, 60)

def stacked(c):
    bar, acc, word, desc = c
    W = WORD_W
    mx = (W - MARK_W) / 2
    ty = MARK_H + 90
    body = (mark(bar, acc, mx, 0) + txt(WORD, word, 0, ty)
            + txt(DESC, desc, (W - DESC_W) / 2, ty + WORD_CAP + GAP_WD))
    return svg(W, ty + WORD_CAP + GAP_WD + DESC_CAP, body, 80)

def icon(c, pad=52):
    bar, acc, _, _ = c
    # square canvas
    side = MARK_H + 2 * pad
    ox = (side - MARK_W) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {side} {side}" '
            f'width="{side}" height="{side}" role="img" aria-label="Invicly">'
            + mark(bar, acc, ox, pad) + "</svg>")

def app_icon(bg, c):
    bar, acc, _, _ = c
    side = 512
    sc = 300 / MARK_H
    ox, oy = (side - MARK_W * sc) / 2, (side - MARK_H * sc) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'
            f'<rect width="512" height="512" rx="112" fill="{bg}"/>'
            + mark(bar, acc, ox, oy, sc) + "</svg>")

def wordmark(c):
    _, _, word, desc = c
    body = txt(WORD, word, 0, 0) + txt(DESC, desc, 8, WORD_CAP + GAP_WD)
    return svg(WORD_W, WORD_CAP + GAP_WD + DESC_CAP, body, 40)

def og(c_bg, c):
    bar, acc, word, desc = c
    sc = 0.62
    inner_w = (MARK_W + 127 + WORD_W) * sc
    ox, oy = (1200 - inner_w) / 2, (630 - MARK_H * sc) / 2 - 20
    block = WORD_CAP + GAP_WD + DESC_CAP
    ty = (MARK_H - block) / 2
    tx = MARK_W + 127
    inner = (mark(bar, acc) + txt(WORD, word, tx, ty)
             + txt(DESC, desc, tx + 8, ty + WORD_CAP + GAP_WD))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">'
            f'<rect width="1200" height="630" fill="{c_bg}"/>'
            f'<g transform="translate({ox:.1f},{oy:.1f}) scale({sc})">{inner}</g>'
            f'<text x="600" y="560" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" '
            f'font-size="26" letter-spacing="4" fill="{desc}">THINK. BUILD. INVICLY.</text></svg>')

# colour schemes: (bars, accent, wordmark, descriptor)
SCHEMES = {
    "color": (CHARCOAL, GREEN, CHARCOAL, GRAY),          # for white / light backgrounds
    "color-dark": (WARM, GREEN_DARK, WARM, GRAY_DARK),   # for dark backgrounds
    "black": ("#000000",) * 4,
    "white": ("#FFFFFF",) * 4,
}

# ---- Rendering ----
def render(svg_text, out_png, width, bg=None):
    """Render SVG at `width` px via Chrome; optional solid background."""
    import re
    m = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg_text)
    vw, vh = float(m.group(1)), float(m.group(2))
    big = max(width, 1024) * (2 if width < 1024 else 1)
    bw, bh = round(big), round(big * vh / vw)
    s = re.sub(r'width="[\d.]+" height="[\d.]+"', f'width="{bw}" height="{bh}"', svg_text, count=1)
    with tempfile.TemporaryDirectory() as td:
        html = os.path.join(td, "i.html")
        open(html, "w").write(
            f'<html><body style="margin:0;background:transparent">{s}</body></html>')
        shot = os.path.join(td, "s.png")
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                        "--default-background-color=00000000", f"--window-size={bw},{bh}",
                        f"--screenshot={shot}", "file://" + html],
                       check=True, capture_output=True)
        im = Image.open(shot).convert("RGBA").crop((0, 0, bw, bh))
    h = round(width * vh / vw)
    im = im.resize((width, h), Image.LANCZOS)
    if bg:
        base = Image.new("RGBA", im.size, bg)
        base.alpha_composite(im)
        im = base.convert("RGB")
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    im.save(out_png, optimize=True)
    return im

def w(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w").write(text)

def main():
    os.makedirs(OUT, exist_ok=True)
    layouts = {"horizontal": horizontal, "stacked": stacked, "icon": icon, "wordmark": wordmark}
    sizes = {"horizontal": [320, 640, 1280, 2048], "stacked": [320, 640, 1280],
             "wordmark": [320, 640, 1280], "icon": [32, 64, 128, 256, 512]}
    # SVG masters (transparent)
    for name, fn in layouts.items():
        for sch, c in SCHEMES.items():
            w(f"{OUT}/svg/invicly-{name}-{sch}.svg", fn(c))
    # PNGs: transparent + on white / light / dark backgrounds
    variants = [("transparent", "color", None), ("white", "color", BG["white"]),
                ("light", "color", BG["light"]), ("dark", "color-dark", BG["dark"]),
                ("transparent-dark", "color-dark", None),
                ("black", "black", None), ("white-mono", "white", None)]
    for name, fn in layouts.items():
        for vname, sch, bg in variants:
            text = fn(SCHEMES[sch])
            for size in sizes[name]:
                render(text, f"{OUT}/png/{name}/invicly-{name}-{vname}-{size}.png", size, bg)
    # Favicons / app icons
    fav = icon(SCHEMES["color"], pad=20)
    ims = [render(fav, f"{OUT}/favicon/favicon-{s}.png", s) for s in (16, 32, 48)]
    ims[2].save(f"{OUT}/favicon/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)],
                append_images=ims[:2])
    w(f"{OUT}/favicon/favicon.svg", fav)
    app = app_icon(CHARCOAL, SCHEMES["color-dark"])
    w(f"{OUT}/app-icon/app-icon.svg", app)
    for s in (180, 192, 512):
        render(app, f"{OUT}/app-icon/app-icon-{s}.png", s)
    app_l = app_icon(BG["light"], SCHEMES["color"])
    w(f"{OUT}/app-icon/app-icon-light.svg", app_l)
    for s in (180, 192, 512):
        render(app_l, f"{OUT}/app-icon/app-icon-light-{s}.png", s)
    # Social sharing
    for vname, bg, sch in (("light", BG["light"], "color"), ("dark", BG["dark"], "color-dark")):
        s = og(bg, SCHEMES[sch])
        w(f"{OUT}/social/og-{vname}.svg", s)
        render(s, f"{OUT}/social/og-{vname}-1200x630.png", 1200)
    # Tight (no clear-space) SVGs used directly by the website header, footer and mark
    import re
    for src, dst in (("horizontal-color", "invicly-logo"), ("horizontal-color-dark", "invicly-logo-dark"),
                     ("icon-color", "invicly-mark"), ("icon-color-dark", "invicly-mark-dark")):
        t = open(f"{OUT}/svg/invicly-{src}.svg").read()
        if src.startswith("icon"):
            pad = (MARK_H + 2 * 52 - MARK_W) / 2
            t = re.sub(r'viewBox="[^"]*" width="[^"]*" height="[^"]*"',
                       f'viewBox="{pad:.0f} 52 {MARK_W} {MARK_H}" width="{MARK_W}" height="{MARK_H}"', t, 1)
        else:
            tw = MARK_W + 127 + WORD_W
            t = re.sub(r'viewBox="[^"]*" width="[^"]*" height="[^"]*"',
                       f'viewBox="60 60 {tw} {MARK_H}" width="{tw}" height="{MARK_H}"', t, 1)
        w(f"{OUT}/../{dst}.svg", t)
    print("done ->", os.path.abspath(OUT))

if __name__ == "__main__":
    main()
