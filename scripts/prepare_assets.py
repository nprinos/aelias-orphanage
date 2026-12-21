#!/usr/bin/env python3
"""Prepare transparent sprites, masks, and title layers for Aelia's Orphanage."""

from __future__ import annotations

import json
import shutil
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SRC = Path("/tmp/aelia-assets")
PUB = ROOT / "public"


def lum(r: int, g: int, b: int) -> float:
    return 0.299 * r + 0.587 * g + 0.114 * b


def is_skin(r: int, g: int, b: int, a: int = 255) -> bool:
    if a < 40:
        return False
    return (r - b) > 70 and b < 168 and g < 215 and r > 132 and r >= g - 4


def flood_cut(path: Path, thresh: int = 40) -> Image.Image:
    im = Image.open(path).convert("RGB")
    w, h = im.size
    px = im.load()
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    bg = tuple(sum(c[i] for c in corners) // 4 for i in range(3))
    visited = bytearray(w * h)
    stack: list[tuple[int, int]] = []
    for x in range(w):
        stack.append((x, 0))
        stack.append((x, h - 1))
    for y in range(h):
        stack.append((0, y))
        stack.append((w - 1, y))

    def dist(c: tuple[int, int, int]) -> int:
        return abs(c[0] - bg[0]) + abs(c[1] - bg[1]) + abs(c[2] - bg[2])

    bgmask = bytearray(w * h)
    while stack:
        x, y = stack.pop()
        if x < 0 or y < 0 or x >= w or y >= h:
            continue
        i = y * w + x
        if visited[i]:
            continue
        visited[i] = 1
        if dist(px[x, y]) <= thresh:
            bgmask[i] = 1
            stack.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))

    rgba = Image.new("RGBA", (w, h))
    rp = rgba.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if bgmask[y * w + x]:
                rp[x, y] = (r, g, b, 0)
            else:
                # Soften leftover cream fringe.
                d = dist((r, g, b))
                alpha = 255 if d > thresh + 18 else max(0, min(255, int((d - thresh) * 14)))
                rp[x, y] = (r, g, b, alpha)
    bbox = rgba.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    return rgba.crop(bbox) if bbox else rgba


def outline_cut(path: Path) -> Image.Image:
    """Cut a sprite by flooding only the background outside the drawn outline.

    Cream and white garments sit too close to the catalog background for a
    plain color flood, so the outline stops the fill from eating the cloth.
    """
    im = Image.open(path).convert("RGB")
    w, h = im.size
    px = im.load()
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    bg = tuple(sum(c[i] for c in corners) // 4 for i in range(3))

    def dist(c: tuple[int, int, int]) -> int:
        return abs(c[0] - bg[0]) + abs(c[1] - bg[1]) + abs(c[2] - bg[2])

    outline = [[dist(px[x, y]) > 16 for x in range(w)] for y in range(h)]
    bgmask = [[False] * w for _ in range(h)]
    stack: list[tuple[int, int]] = []
    for x in range(w):
        stack.append((x, 0))
        stack.append((x, h - 1))
    for y in range(h):
        stack.append((0, y))
        stack.append((w - 1, y))
    while stack:
        x, y = stack.pop()
        if x < 0 or y < 0 or x >= w or y >= h or bgmask[y][x] or outline[y][x]:
            continue
        bgmask[y][x] = True
        stack.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))

    rgba = Image.new("RGBA", (w, h))
    rp = rgba.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if bgmask[y][x]:
                rp[x, y] = (r, g, b, 0)
                continue
            edge = False
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < w and 0 <= yy < h and bgmask[yy][xx]:
                        edge = True
            d = dist((r, g, b))
            alpha = 255
            if edge and d < 28:
                alpha = max(40, min(255, d * 10))
            rp[x, y] = (r, g, b, alpha)
    bbox = rgba.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    return rgba.crop(bbox) if bbox else rgba


def dominant(im: Image.Image) -> list[int]:
    px = im.load()
    w, h = im.size
    rs = gs = bs = n = 0
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b, a = px[x, y]
            if a < 80:
                continue
            rs += r
            gs += g
            bs += b
            n += 1
    if not n:
        return [180, 140, 110]
    return [rs // n, gs // n, bs // n]


def largest_components(mask: bytearray, w: int, h: int, min_keep: int, keep_n: int = 1) -> bytearray:
    seen = bytearray(w * h)
    comps: list[list[int]] = []
    for y in range(h):
        for x in range(w):
            i = y * w + x
            if seen[i] or not mask[i]:
                seen[i] = 1
                continue
            stack = [i]
            seen[i] = 1
            pts: list[int] = []
            while stack:
                cur = stack.pop()
                pts.append(cur)
                cx, cy = cur % w, cur // w
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        j = ny * w + nx
                        if not seen[j]:
                            seen[j] = 1
                            if mask[j]:
                                stack.append(j)
            if len(pts) >= min_keep:
                comps.append(pts)
    comps.sort(key=len, reverse=True)
    cleaned = bytearray(w * h)
    for pts in comps[:keep_n]:
        for i in pts:
            cleaned[i] = 1
    return cleaned


def save_mask(path: Path, mask: bytearray, w: int, h: int) -> None:
    im = Image.new("L", (w, h))
    im.putdata([255 if v else 0 for v in mask])
    im = im.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    im.save(path)


def prepare_character() -> dict:
    char = Image.open(SRC / "avatar" / "character.png").convert("RGBA")
    w, h = char.size
    px = char.load()
    shirt = bytearray(w * h)
    pants = bytearray(w * h)
    shoes = bytearray(w * h)
    skin = bytearray(w * h)
    hair = bytearray(w * h)
    head = bytearray(w * h)

    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 30:
                continue
            i = y * w + x
            skin_px = is_skin(r, g, b, a)
            if skin_px:
                skin[i] = 1
            shirt_px = (
                228 <= y <= 530
                and not skin_px
                and not (b > r + 8 and b > 80)
                and r > 150
                and g > 120
                and b > 85
                and lum(r, g, b) > 115
                and (r - b) < 110
            )
            if shirt_px:
                shirt[i] = 1
            pants_px = 458 <= y <= 1068 and not skin_px and not shirt_px
            if pants_px:
                pants[i] = 1
            shoe_px = y >= 1052 and not skin_px
            if shoe_px:
                shoes[i] = 1
            # Original curly hair, including strands over the shoulders.
            hair_px = (
                y < 300
                and not skin_px
                and not shirt_px
                and lum(r, g, b) < 175
                and r < 190
                and g < 155
            )
            if hair_px:
                hair[i] = 1
            if y < 300 and not shirt_px and not (skin_px and y > 205):
                head[i] = 1

    shirt = largest_components(shirt, w, h, 80, 1)
    pants = largest_components(pants, w, h, 80, 2)
    shoes = largest_components(shoes, w, h, 40, 4)
    hair = largest_components(hair, w, h, 40, 3)
    head = largest_components(head, w, h, 40, 2)

    out = PUB / "avatar"
    out.mkdir(parents=True, exist_ok=True)
    char.save(out / "character.png")
    save_mask(out / "mask-shirt.png", shirt, w, h)
    save_mask(out / "mask-pants.png", pants, w, h)
    save_mask(out / "mask-shoes.png", shoes, w, h)
    save_mask(out / "mask-skin.png", skin, w, h)
    save_mask(out / "mask-hair.png", hair, w, h)
    save_mask(out / "mask-head.png", head, w, h)
    shutil.copy2(SRC / "avatar" / "bg_bedroom.jpg", out / "bg_bedroom.jpg")
    return {"width": w, "height": h}


def prepare_catalog() -> dict:
    sprite_dir = PUB / "avatar" / "sprites"
    head_dir = PUB / "avatar" / "heads"
    sprite_dir.mkdir(parents=True, exist_ok=True)
    head_dir.mkdir(parents=True, exist_ok=True)
    catalog: dict = {"tees": [], "pants": [], "shoes": [], "hair": []}

    for kind in ("tee", "pants", "shoes"):
        for i in range(10):
            cut = outline_cut(SRC / "avatar" / "sprites" / f"{kind}_{i:02d}.png")
            cut.save(sprite_dir / f"{kind}_{i:02d}.png")
            catalog[{"tee": "tees", "pants": "pants", "shoes": "shoes"}[kind]].append(
                {"id": i, "color": dominant(cut), "file": f"sprites/{kind}_{i:02d}.png"}
            )

    placements = {
        0: {"scale": 1.28, "cx": 166, "top": -2},
        1: {"scale": 1.26, "cx": 166, "top": 0},
        2: {"scale": 1.30, "cx": 166, "top": -4},
        3: {"scale": 1.34, "cx": 168, "top": 2},
        4: {"scale": 1.22, "cx": 168, "top": 2},
        5: {"scale": 1.32, "cx": 168, "top": -6},
        6: {"scale": 1.26, "cx": 166, "top": 0},
        7: {"scale": 1.34, "cx": 168, "top": -8},
        8: {"scale": 1.30, "cx": 168, "top": -2},
        9: {"scale": 1.24, "cx": 166, "top": -2},
    }

    for i in range(10):
        portrait = flood_cut(SRC / "avatar" / "sprites" / f"hair_{i:02d}.png", thresh=38)
        portrait.save(sprite_dir / f"hair_{i:02d}.png")
        head = portrait.copy()
        px = head.load()
        w, h = head.size
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a < 12:
                    continue
                cream = r > 205 and g > 175 and b > 140 and (r - b) < 95 and lum(r, g, b) > 175
                if cream and y > h * 0.52:
                    px[x, y] = (r, g, b, 0)
        # Drop tiny leftover fringe specks.
        alpha = head.getchannel("A")
        hw, hh = head.size
        raw = bytearray(1 if alpha.getpixel((x, y)) > 12 else 0 for y in range(hh) for x in range(hw))
        kept = largest_components(raw, hw, hh, 30, 2)
        hp = head.load()
        for y in range(hh):
            for x in range(hw):
                if not kept[y * hw + x]:
                    r, g, b, _a = hp[x, y]
                    hp[x, y] = (r, g, b, 0)
        bbox = head.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
        if bbox:
            head = head.crop(bbox)
        head.save(head_dir / f"hair_{i:02d}.png")
        catalog["hair"].append(
            {
                "id": i,
                "file": f"sprites/hair_{i:02d}.png",
                "head": f"heads/hair_{i:02d}.png",
                **placements[i],
            }
        )
    return catalog


def prepare_title() -> None:
    out = PUB / "title"
    out.mkdir(parents=True, exist_ok=True)
    scene = Image.open(SRC / "title" / "sceneD.jpg").convert("RGB")
    bg = Image.open(SRC / "title" / "bgplate.png").convert("RGB")
    scene_big = scene.resize(bg.size, Image.Resampling.LANCZOS)
    bp = bg.load()
    sp = scene_big.load()
    w, h = bg.size
    for y in range(h):
        for x in range(w):
            r, g, b = bp[x, y]
            if r < 12 and g < 12 and b < 12:
                bp[x, y] = sp[x, y]
    bg.save(out / "bg.jpg", quality=90)

    mask = Image.open(SRC / "title" / "fg_mask_src.png").convert("L")
    if mask.size != scene.size:
        mask = mask.resize(scene.size, Image.Resampling.LANCZOS)
    fg = scene.convert("RGBA")
    fg.putalpha(mask)
    fg.save(out / "fg.png")
    scene.save(out / "scene.jpg", quality=90)

    glow = Image.open(SRC / "title" / "glow.png").convert("L")
    glow_rgba = Image.new("RGBA", glow.size, (255, 214, 140, 0))
    glow_rgba.putalpha(glow)
    glow_rgba.save(out / "glow.png")

    bands = Image.open(SRC / "title" / "bands_v3.png").convert("L")
    bands_rgba = Image.new("RGBA", bands.size, (255, 236, 190, 0))
    bands_rgba.putalpha(bands)
    bands_rgba.save(out / "bands.png")


def main() -> None:
    PUB.mkdir(parents=True, exist_ok=True)
    (PUB / "font").mkdir(exist_ok=True)
    (PUB / "audio").mkdir(exist_ok=True)
    shutil.copy2(SRC / "font" / "BubblegumSans-Regular.ttf", PUB / "font" / "BubblegumSans-Regular.ttf")
    shutil.copy2(SRC / "audio" / "morning-theme.mp3", PUB / "audio" / "morning-theme.mp3")
    character = prepare_character()
    catalog = prepare_catalog()
    prepare_title()
    from fix_qa_assets import (
        clean_shoe_fringes,
        fill_shirt_mask,
        rebuild_hair_masks,
        rebuild_title,
        recolor_shoe_sprite_fringe,
        repair_default_hair_mask,
    )

    rebuild_hair_masks()
    repair_default_hair_mask()
    fill_shirt_mask()
    clean_shoe_fringes()
    recolor_shoe_sprite_fringe()
    rebuild_title()
    meta = {
        "character": character,
        "catalog": catalog,
        "defaults": {"hair": 6, "hairColor": 1, "skin": 0, "tee": 0, "pants": 0, "shoes": 0},
        "hairColors": ["#f0c44e", "#6b4226", "#1d1a1c", "#b5402c"],
        "skinColors": ["#efab6e", "#efbc96", "#c98f62", "#9c6440", "#5e3a26"],
        "patternTees": [2, 3, 5, 8],
        "patternPants": [6],
        "shorts": [4],
    }
    (PUB / "avatar" / "catalog.json").write_text(json.dumps(meta, indent=2))
    print("prepared assets in", PUB)


if __name__ == "__main__":
    main()
