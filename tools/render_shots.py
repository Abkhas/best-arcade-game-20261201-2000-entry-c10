#!/usr/bin/env python3
"""Render VOIDSLING XI's four screenshots with Pillow (the VM has no Chrome, so
the shots are painted by this renderer from the same scene data the browser game
uses: world.stageSave in game/src/world.js and stageMagnetScene in
game/src/shots.js). CANDY POP: saturated candy colours on a deep grape-black
field, chunky shapes with thick dark outlines, big bubbly type, halftone dots.

Usage: python3 tools/render_shots.py --out <dir> [--seed N]
Writes 01-cover.jpg, 02-pick.jpg, 03-gameover.jpg, 04-magnet.jpg (1280x720,
JPEG quality 85) plus .shots-work/render-manifest.json (the per-shot save
numbers verify.mjs checks; generated, never committed). The scenes are fixed,
so two runs with the same seed are byte-identical.
"""
import argparse
import hashlib
import json
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 720
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# --- the one save state (mirrors SAVE + LEDGER in game/src/config.js) ---
SAVE = dict(wave=11, waves=12, wave_name='LAST LIGHT', score=58940, best=61200,
            runs=67, lives=5, shards=83, hull=71, magnet=64, mult=17,
            boss_hp=4, boss_max=5, timer='0:29')
LEDGER = [('SLINGSHOT CHAIN', 15200), ('STAR SHARDS', 11300), ('MAGNET HAULS', 9400),
          ('WAVE CLEARS', 6800), ('BOSS DAMAGE', 5600), ('FLARE DODGES', 3900),
          ('ORBIT HARVESTS', 6740)]
PLANETS = [
    dict(name='GUMDROP', color='#ff4d8d', dark='#c2185b', x=330, y=300, r=92, ring=150),
    dict(name='LOLLIPOP', color='#ffb400', dark='#e65100', x=900, y=250, r=78, ring=132),
    dict(name='JAWBREAKER', color='#37e08b', dark='#1b7a43', x=640, y=520, r=84, ring=140),
]
PICKS = [('WIDER MAGNET', 'FREE', '+60 MAGNET RADIUS'),
         ('+1 MAGNET CELL', 'FREE', '+25 MAX CHARGE'),
         ('CANDY ARMOUR', 'FREE', '+15 HULL, SLOWER DRAIN')]
BOSS = dict(name='THE VOID KING', x=1050, y=400)
MAGNET_RADIUS = 260

C = dict(field='#1b0b2e', deep='#12061f', grape='#2d1150', pink='#ff4d8d',
         lemon='#ffe14d', lime='#37e08b', sky='#4dc3ff', tang='#ff8a3d',
         white='#fff6e8', ink='#14081f', lead='#241433', boss='#0a0512',
         bossCorona='#ff4d8d', shard='#ffe14d', rock='#8a6fb0', flare='#ff5a2a')
FONT_B = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FONT_R = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def F(size, bold=True):
    return ImageFont.truetype(FONT_B if bold else FONT_R, size)


def hx(s):
    s = s.lstrip('#')
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def fmt(n):
    return f'{n:,}'


# --- drawing helpers -------------------------------------------------------

def pill(d, box, fill, outline=None, width=3):
    d.rounded_rectangle(box, radius=(box[3] - box[1]) // 2, fill=hx(fill),
                        outline=hx(outline) if outline else None, width=width or 1)


def card(d, box, fill, outline=None, width=3):
    # A card: a rounded rectangle with a small fixed radius (a pill's half-height
    # radius would turn a tall card into a circle).
    d.rounded_rectangle(box, radius=18, fill=hx(fill),
                        outline=hx(outline) if outline else None, width=width or 1)


def ctext(d, x, y, s, size, fill, bold=True, stroke=None, stroke_w=0):
    f = F(size, bold)
    bb = d.textbbox((0, 0), s, font=f, stroke_width=stroke_w)
    d.text((x - (bb[2] - bb[0]) / 2 - bb[0], y - (bb[3] - bb[1]) / 2 - bb[1]), s,
           font=f, fill=hx(fill),
           stroke_width=stroke_w, stroke_fill=hx(stroke) if stroke else None)


def ltext(d, x, y, s, size, fill, bold=False, anchor_left=True):
    f = F(size, bold)
    bb = d.textbbox((0, 0), s, font=f)
    xx = x if anchor_left else x - (bb[2] - bb[0])
    d.text((xx - bb[0], y - (bb[3] - bb[1]) / 2 - bb[1]), s, font=f, fill=hx(fill))


def rtext(d, x, y, s, size, fill, bold=False):
    ltext(d, x, y, s, size, fill, bold, anchor_left=False)


def dashed_circle(d, cx, cy, r, color, width=3, dash=14, gap=10):
    # A dashed ring, drawn as arc segments. Color may be a hex string or an RGBA tuple.
    col = color if isinstance(color, tuple) else hx(color)
    step = (dash + gap) / r
    a = 0.0
    while a < 2 * math.pi:
        a2 = min(a + dash / r, 2 * math.pi)
        d.arc([cx - r, cy - r, cx + r, cy + r], math.degrees(a), math.degrees(a2),
              fill=col, width=width)
        a += step


def heart(d, cx, cy, s, fill):
    # A chunky heart: two circles + a triangle, thick ink outline.
    pts = [(cx - s * 0.55, cy - s * 0.1), (cx, cy + s * 0.55), (cx + s * 0.55, cy - s * 0.1)]
    d.polygon(pts, fill=hx(fill), outline=hx(C['ink']))
    for dx in (-s * 0.32, s * 0.32):
        d.ellipse([cx + dx - s * 0.34, cy - s * 0.5, cx + dx + s * 0.34, cy + s * 0.18],
                  fill=hx(fill), outline=hx(C['ink']), width=2)
    d.polygon(pts, fill=hx(fill))


def field(img):
    # Vertical grape gradient + halftone dots + a few candy stars.
    grad = Image.new('RGB', (1, H))
    top, mid, bot = hx('#2d1150'), hx(C['field']), hx(C['deep'])
    px = grad.load()
    for y in range(H):
        t = y / (H - 1)
        px[0, y] = lerp(lerp(top, mid, min(t * 1.8, 1)), bot, max(0, (t - 0.55) / 0.45))
    img.paste(grad.resize((W, H)))
    d = ImageDraw.Draw(img, 'RGBA')
    for y in range(24, H, 48):
        for x in range(24, W, 48):
            d.ellipse([x - 2.5, y - 2.5, x + 2.5, y + 2.5], fill=(255, 255, 255, 13))
    for (x, y, r) in [(90, 90, 3), (1180, 130, 3), (1050, 620, 3), (150, 640, 3),
                      (760, 80, 2.5), (420, 660, 2.5)]:
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 225, 77, 230))


def planet(d, p):
    # Dashed gravity ring, then a chunky candy disc: concentric circles give a
    # smooth radial gradient, thick ink outline, white shine arc, name pill.
    dashed_circle(d, p['x'], p['y'], p['ring'], (255, 246, 232, 140), width=3)
    steps = 22
    for i in range(steps, 0, -1):
        t = i / steps
        r = p['r'] * t
        if t < 0.25:
            col = lerp(hx('#ffffff'), hx(p['color']), t / 0.25)
        else:
            col = lerp(hx(p['color']), hx(p['dark']), (t - 0.25) / 0.75)
        d.ellipse([p['x'] - r, p['y'] - r, p['x'] + r, p['y'] + r], fill=col)
    d.ellipse([p['x'] - p['r'], p['y'] - p['r'], p['x'] + p['r'], p['y'] + p['r']],
              outline=hx(C['ink']), width=6)
    d.arc([p['x'] - p['r'] + 12, p['y'] - p['r'] + 12, p['x'] + p['r'] - 12, p['y'] + p['r'] - 12],
          171, 261, fill=(255, 255, 255, 220), width=7)
    pill(d, [p['x'] - 62, p['y'] - p['r'] - 34, p['x'] + 62, p['y'] - p['r'] - 8],
         C['lead'], C['lemon'])
    ctext(d, p['x'], p['y'] - p['r'] - 21, p['name'], 15, C['white'])


def shard(d, x, y):
    d.polygon([(x, y - 10), (x + 10, y), (x, y + 10), (x - 10, y)],
              fill=hx(C['shard']), outline=hx(C['ink']))
    d.rectangle([x - 2, y - 2, x + 2, y + 2], fill=(255, 255, 255, 230))


def rock(d, x, y, r, pulled):
    pts = []
    for i in range(6):
        a = (i / 6) * 2 * math.pi + 0.3
        pts.append((x + math.cos(a) * r, y + math.sin(a) * r))
    d.polygon(pts, fill=hx(C['rock']), outline=hx(C['ink']))
    d.line([x - 6, y - 6, x + 6, y + 6], fill=hx(C['white']), width=4)
    d.line([x + 6, y - 6, x - 6, y + 6], fill=hx(C['white']), width=4)
    if pulled:
        d.ellipse([x - 9, y - r - 21, x + 9, y - r - 3], fill=(255, 46, 77, 255))
        ctext(d, x, y - r - 12, '!', 14, C['white'])


def flare(d, x, y):
    d.polygon([(x - 90, y - 10), (x + 40, y), (x - 90, y + 10)], fill=hx(C['flare']))


def comet(img, d, cx, cy, trail, magnet_on, mult):
    # Trail ribbon, fading back along the slingshot arc.
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for i in range(1, len(trail)):
        a = i / len(trail)
        od.line([trail[i - 1], trail[i]], fill=(255, 77, 141, int(a * 200)),
                width=int(3 + a * 9))
    img.alpha_composite(ov)
    if magnet_on:
        dashed_circle(d, cx, cy, MAGNET_RADIUS, (255, 77, 141, 220), width=4)
        pill(d, [cx - MAGNET_RADIUS - 150, cy - 12, cx - MAGNET_RADIUS - 10, cy + 12],
             C['pink'], C['ink'], width=3)
        ctext(d, cx - MAGNET_RADIUS - 80, cy, 'MAGNET ON!', 13, C['white'])
    # Candy ball: white core -> pink -> dark, thick ink outline.
    for i in range(14, 0, -1):
        t = i / 14
        col = lerp(hx('#ffffff'), hx('#c2185b'), 1 - t) if t > 0.55 else lerp(
            hx(C['pink']), hx('#c2185b'), (0.55 - t) / 0.55)
        d.ellipse([cx - i, cy - i, cx + i, cy + i], fill=col)
    d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], outline=hx(C['ink']), width=4)
    ctext(d, cx, cy - 34, f'×{mult}', 22, C['lemon'], stroke=C['ink'], stroke_w=3)


def boss(d):
    bx, by = BOSS['x'], BOSS['y']
    d.ellipse([bx - 58, by - 58, bx + 58, by + 58], outline=(255, 77, 141, 130), width=3)
    d.ellipse([bx - 46, by - 46, bx + 46, by + 46], fill=hx(C['boss']),
              outline=hx(C['bossCorona']), width=6)
    pill(d, [bx - 78, by - 78, bx + 78, by - 52], C['lead'], C['pink'])
    ctext(d, bx, by - 65, BOSS['name'], 14, C['white'])
    ctext(d, bx, by + 78, 'NEXT: PULL', 15, C['tang'])

def hud(d, s):
    # TOP-CENTRE score block.
    pill(d, [W // 2 - 130, 14, W // 2 + 130, 78], C['lead'], C['lemon'])
    ctext(d, W // 2, 30, 'SCORE', 15, C['lemon'])
    ctext(d, W // 2, 56, fmt(s['score']), 30, C['white'])
    ctext(d, W // 2, 88, f"BEST {fmt(s['best'])}", 15, C['white'], bold=False)
    # TOP-LEFT boss band (vertical stack).
    pill(d, [16, 14, 226, 100], C['lead'], C['pink'])
    ctext(d, 121, 30, BOSS['name'], 14, C['white'])
    for i in range(s['boss_max']):
        col = C['pink'] if i < s['boss_hp'] else '#3a2350'
        d.ellipse([66 + i * 26 - 9, 56 - 9, 66 + i * 26 + 9, 56 + 9],
                  fill=hx(col), outline=hx(C['ink']), width=2)
    ctext(d, 121, 82, f"HP {s['boss_hp']}/{s['boss_max']} · NEXT: PULL", 15,
          C['tang'], bold=False)
    # TOP-RIGHT wave + timer. The pill is 250 wide: the full line must fit inside it.
    pill(d, [W - 266, 14, W - 16, 100], C['lead'], C['sky'])
    ctext(d, W - 141, 30, f"WAVE {s['wave']} OF {s['waves']}", 14, C['white'])
    ctext(d, W - 141, 56, s['wave_name'], 18, C['lemon'])
    ctext(d, W - 141, 82, f"{s['timer']} — WAVE ENDS · RUNS {s['runs']}", 15,
          C['white'], bold=False)
    # Headline event, big, under the score block.
    ctext(d, W // 2, 132, f"SLINGSHOT! ×{s['mult']}", 40, C['lemon'],
          stroke=C['ink'], stroke_w=4)
    # Flares warning pill, then the cover rule, one line.
    pill(d, [W // 2 - 110, 158, W // 2 + 110, 184], '#3d1503', C['flare'])
    ctext(d, W // 2, 171, 'FLARES · 2 INCOMING · 8s', 15, '#ffb59e', bold=False)
    pill(d, [W // 2 - 165, 192, W // 2 + 165, 218], C['lead'], C['pink'])
    ctext(d, W // 2, 205, 'MAGNET ON PULLS SHARDS — AND ROCKS', 15, C['white'],
          bold=False)
    # BOTTOM candy strip: lives, hull, magnet, shards, keybinds.
    d.rectangle([0, 664, W, H], fill=hx(C['lead']))
    d.rectangle([0, 661, W, 664], fill=hx(C['lemon']))
    for i in range(s['lives']):
        heart(d, 40 + i * 26, 692, 22, C['pink'])
    pill(d, [170, 678, 320, 706], '#3a2350', C['ink'])
    d.rounded_rectangle([174, 682, 174 + 142 * s['hull'] / 100, 702], radius=8,
                        fill=hx(C['lime']))
    ctext(d, 245, 692, f"HULL {s['hull']}%", 15, C['white'], bold=False)
    filled = round(s['magnet'] / 10)
    for i in range(10):
        col = C['pink'] if i < filled else '#3a2350'
        d.rounded_rectangle([420 + i * 22, 680, 420 + i * 22 + 18, 704], radius=4,
                            fill=hx(col), outline=hx(C['ink']), width=2)
    rtext(d, 400, 692, f"MAGNET {s['magnet']}%", 15, C['white'])
    ctext(d, 730, 692, f"SHARDS {s['shards']}", 18, C['shard'])
    ctext(d, 1040, 692, '[B] BURST 10 · [O] LOCK 5 · [M] MAGNET · [R] RESTART',
          15, C['white'], bold=False)


def draw_world(img, d, scene):
    field(img)
    for p in PLANETS:
        planet(d, p)
    boss(d)
    for (x, y) in scene['shards']:
        shard(d, x, y)
    for (x, y, r, pulled) in scene['rocks']:
        rock(d, x, y, r, pulled)
    for (x, y) in scene['flares']:
        flare(d, x, y)
    comet(img, d, scene['comet'][0], scene['comet'][1], scene['trail'], True,
          SAVE['mult'])


COVER_SCENE = dict(
    comet=(430, 210),
    trail=[(205, 300), (222, 363), (268, 408), (330, 425), (393, 408), (438, 363),
           (455, 300), (430, 210)],
    shards=[(480, 180), (520, 230), (560, 160), (610, 260), (700, 180), (760, 320),
            (240, 420), (300, 480), (520, 420), (830, 420), (980, 380), (1050, 300),
            (180, 180), (1120, 520)],
    rocks=[(560, 330, 20, True), (640, 380, 16, True), (820, 480, 22, False),
           (980, 180, 18, False), (200, 560, 15, False), (1080, 620, 21, False)],
    flares=[(60, 120), (40, 460)],
)
MAGNET_SCENE = dict(
    comet=(730, 420),
    trail=[(525, 520), (552, 594), (620, 633), (697, 620), (748, 559), (748, 481),
           (730, 420)],
    shards=[(820, 300), (790, 340), (760, 370), (730, 400), (860, 380), (900, 330),
            (620, 300), (560, 360), (980, 500), (1040, 560), (480, 200), (240, 420),
            (300, 480), (1120, 300)],
    rocks=[(820, 480, 20, True), (900, 380, 16, True), (760, 560, 22, True),
           (980, 180, 18, False), (200, 560, 15, False), (1080, 200, 21, False)],
    flares=[(60, 120), (40, 460)],
)


def shot_world(scene):
    # The world alone, no HUD: the pick and game-over shots paint their own
    # foreground over it (the HUD would collide with their headlines).
    img = Image.new('RGBA', (W, H), hx(C['field']))
    d = ImageDraw.Draw(img, 'RGBA')
    draw_world(img, d, scene)
    return img


def shot_cover():
    img = shot_world(COVER_SCENE)
    d = ImageDraw.Draw(img, 'RGBA')
    hud(d, SAVE)
    return img.convert('RGB')


def shot_magnet():
    img = shot_world(MAGNET_SCENE)
    d = ImageDraw.Draw(img, 'RGBA')
    hud(d, SAVE)
    return img.convert('RGB')


def shot_pick():
    # Convert to RGB first: on an RGB image an RGBA fill blends (on RGBA it
    # would replace), so the world shows through the dim at 0.45.
    img = shot_world(COVER_SCENE).convert('RGB')
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([0, 0, W, H], fill=(18, 6, 31, 115))
    ctext(d, W // 2, 120, f"WAVE {SAVE['wave']} CLEARED — PICK 1 OF 3", 40, C['lemon'],
          stroke=C['ink'], stroke_w=4)
    card_w, gap, y = 300, 30, 190
    x0 = W // 2 - (card_w * 3 + gap * 2) // 2
    for i, (name, cost, effect) in enumerate(PICKS):
        x = x0 + i * (card_w + gap)
        card(d, [x, y, x + card_w, y + 260], C['lead'],
             C['pink'] if i == 1 else C['lemon'])
        ctext(d, x + card_w // 2, y + 50, name, 24, C['white'])
        pill(d, [x + 90, y + 90, x + 210, y + 120], C['grape'], C['lemon'])
        ctext(d, x + card_w // 2, y + 105, cost, 15, C['lemon'], bold=False)
        ctext(d, x + card_w // 2, y + 160, effect, 16, C['white'], bold=False)
        pill(d, [x + 85, y + 200, x + 215, y + 236], C['pink'], C['ink'])
        ctext(d, x + card_w // 2, y + 218, 'TAKE IT', 16, C['white'])
    ctext(d, W // 2, 520,
          f"SCORE {fmt(SAVE['score'])} · WAVE {SAVE['wave'] + 1} OF {SAVE['waves']} NEXT",
          18, C['white'], bold=False)
    return img


def shot_gameover():
    # Convert to RGB first: on an RGB image an RGBA fill blends (on RGBA it
    # would replace), so the world shows through the dim at 0.6.
    img = shot_world(COVER_SCENE).convert('RGB')
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([0, 0, W, H], fill=(18, 6, 31, 180))
    ctext(d, W // 2, 110, 'GAME OVER', 64, C['pink'], stroke=C['ink'], stroke_w=5)
    ctext(d, W // 2, 168, 'PLANET HIT', 24, C['tang'])
    ctext(d, W // 2, 214, 'FINAL SCORE', 16, C['lemon'], bold=False)
    ctext(d, W // 2, 262, fmt(SAVE['score']), 56, C['white'], stroke=C['ink'],
          stroke_w=5)
    y = 320
    for label, points in LEDGER:
        ltext(d, W // 2 - 190, y, label, 17, C['white'])
        rtext(d, W // 2 + 190, y, fmt(points), 17, C['lemon'])
        y += 28
    ctext(d, W // 2, y + 12,
          f"BOSS ALIVE: THE VOID KING · HP {SAVE['boss_hp']}/5 · MAX CHAIN ×{SAVE['mult']}",
          17, C['tang'], bold=False)
    ctext(d, W // 2, y + 42, f"BEST {fmt(SAVE['best'])} · RUNS {SAVE['runs']}", 17,
          C['white'], bold=False)
    ctext(d, W // 2, y + 88, 'PRESS R — INSTANT RESTART', 26, C['lemon'],
          stroke=C['ink'], stroke_w=3)
    return img


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--seed', type=int, default=1)
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    shots = [('01-cover.jpg', shot_cover), ('02-pick.jpg', shot_pick),
             ('03-gameover.jpg', shot_gameover), ('04-magnet.jpg', shot_magnet)]
    manifest = {'seed': args.seed, 'shots': {}}
    for name, fn in shots:
        img = fn().convert('RGB')
        path = os.path.join(args.out, name)
        img.save(path, 'JPEG', quality=85)
        size = os.path.getsize(path)
        sha = hashlib.sha256(open(path, 'rb').read()).hexdigest()
        print(f'{name}: {size} B sha256 {sha[:12]}')
        assert size <= 256 * 1024, f'{name} over the 256 KiB cap'
        manifest['shots'][name] = dict(score=SAVE['score'], best=SAVE['best'],
                                       wave=SAVE['wave'], wave_name=SAVE['wave_name'],
                                       runs=SAVE['runs'], lives=SAVE['lives'],
                                       shards=SAVE['shards'], hull=SAVE['hull'],
                                       magnet=SAVE['magnet'], mult=SAVE['mult'],
                                       boss_hp=SAVE['boss_hp'], size=size, sha256=sha)
    work = os.path.join(ROOT, '.shots-work')
    os.makedirs(work, exist_ok=True)
    with open(os.path.join(work, 'render-manifest.json'), 'w') as f:
        json.dump(manifest, f, indent=2)
    print('render-manifest.json written (generated, never committed)')


if __name__ == '__main__':
    main()
