#!/usr/bin/env python3
"""Rebuild QA-sensitive masks and title layers without regenerating the full catalog."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SRC = Path("/tmp/aelia-assets")
PUB = ROOT / "public"


def luma(rgb: np.ndarray) -> np.ndarray:
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def largest_mask(mask: np.ndarray, keep: int = 4, min_size: int = 24) -> np.ndarray:
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    comps: list[list[tuple[int, int]]] = []
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys.tolist(), xs.tolist()):
        if seen[y, x]:
            continue
        stack = [(y, x)]
        seen[y, x] = True
        pts: list[tuple[int, int]] = []
        while stack:
            cy, cx = stack.pop()
            pts.append((cy, cx))
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        if len(pts) >= min_size:
            comps.append(pts)
    comps.sort(key=len, reverse=True)
    out = np.zeros_like(mask, dtype=bool)
    for pts in comps[:keep]:
        for y, x in pts:
            out[y, x] = True
    return out


def dilate(mask: np.ndarray, radius: int) -> np.ndarray:
    im = Image.fromarray((mask.astype(np.uint8) * 255), mode="L")
    size = radius * 2 + 1
    return np.array(im.filter(ImageFilter.MaxFilter(size))) > 0


def erode(mask: np.ndarray, radius: int) -> np.ndarray:
    im = Image.fromarray((mask.astype(np.uint8) * 255), mode="L")
    size = radius * 2 + 1
    return np.array(im.filter(ImageFilter.MinFilter(size))) > 0


def build_hair_mask(path: Path) -> Image.Image:
    im = Image.open(path).convert("RGBA")
    arr = np.asarray(im).astype(np.int16)
    rgb = arr[..., :3]
    alpha = arr[..., 3]
    h, w = alpha.shape
    opaque = alpha > 36
    light = luma(rgb)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]

    # Face and neck are warm and bright, with red clearly ahead of green.
    # Hair highlights stay closer to tan, so they remain in the hair mask.
    skin = opaque & (r > 168) & ((r - g) > 32) & (g + 6 >= b) & (light > 112)
    cream = opaque & (light > 168) & ((r - g) < 30) & (b > 138)
    yy, xx = np.mgrid[0:h, 0:w]
    face = ((xx - w * 0.50) / (w * 0.30)) ** 2 + ((yy - h * 0.46) / (h * 0.24)) ** 2 < 1
    eyes = face & opaque & ((light < 48) | ((light > 208) & ((r - b) < 42)))
    lips = face & opaque & (r > 150) & ((r - g) > 40) & (light > 90) & (yy > h * 0.48)

    hair = opaque & ~skin & ~cream & ~eyes & ~lips
    hair = largest_mask(hair, keep=6, min_size=18)
    # Fill strand gaps and catch dark hair beside the face that the first pass missed.
    neighborhood = dilate(hair, 3)
    dark_hair = opaque & neighborhood & ~skin & ~cream & ~eyes & ~lips & (light < 150)
    hair = hair | dark_hair
    hair = dilate(hair, 1) & opaque & ~skin & ~cream & ~eyes & ~lips

    # Soft edge from the portrait alpha so recolor follows anti-aliased strands.
    edge = np.clip(alpha, 0, 255).astype(np.uint8)
    mask = np.where(hair, edge, 0).astype(np.uint8)
    return Image.fromarray(mask, mode="L")


def fill_shirt_gaps() -> None:
    """Close the cutout holes between the arms and the torso, then cover them with shirt."""
    char_path = PUB / "avatar" / "character.png"
    mask_path = PUB / "avatar" / "mask-shirt.png"
    char = np.asarray(Image.open(char_path).convert("RGBA")).copy()
    mask = np.asarray(Image.open(mask_path).convert("L")).copy()
    h, w = mask.shape
    alpha = char[..., 3]
    rgb = char[..., :3].astype(np.int16)
    light = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]

    def is_cream(y: int, x: int) -> bool:
        if alpha[y, x] < 40:
            return False
        r, g, b = (int(v) for v in rgb[y, x])
        return light[y, x] > 145 and r > 165 and b > 110 and (r - b) < 85 and (r - g) < 45

    def is_arm_pixel(y: int, x: int) -> bool:
        """Arm skin or the dark outline that belongs to the arm, not the shirt."""
        if alpha[y, x] < 40 or is_cream(y, x):
            return False
        r, b = int(rgb[y, x, 0]), int(rgb[y, x, 2])
        # Warm arm skin stays clearly redder than the cream shirt.
        if (r - b) > 78 and r > 130 and b < 150:
            return True
        # Inner arm edge is a muted brown sitting against the outline.
        if 95 < light[y, x] < 175 and 28 < (r - b) < 70 and b < 140 and r < 180:
            return True
        if light[y, x] < 100 and (r - b) > 28 and b < 90:
            return True
        return False

    def row_shirt_color(y: int, x_from: int, direction: int) -> np.ndarray | None:
        samples: list[np.ndarray] = []
        for step in range(2, 36):
            xx = x_from + direction * step
            if xx < 0 or xx >= w:
                break
            if mask[y, xx] > 80 and alpha[y, xx] > 40 and light[y, xx] > 120 and not is_arm_pixel(y, xx):
                samples.append(char[y, xx, :3])
            if len(samples) >= 8:
                break
        if not samples:
            for dy in range(1, 10):
                for yy in (y - dy, y + dy):
                    if yy < 0 or yy >= h:
                        continue
                    xs = np.where((mask[yy] > 80) & (alpha[yy] > 40) & (light[yy] > 140))[0]
                    if len(xs):
                        samples.append(char[yy, int(xs[len(xs) // 2]), :3])
                        break
                if samples:
                    break
        if not samples:
            return None
        return np.median(np.stack(samples), axis=0).astype(np.uint8)

    def arm_inner_edge(y: int, shirt_edge: int, side: int) -> int | None:
        """Walk in from the outer silhouette until the arm ends."""
        opaque = np.where(alpha[y] > 40)[0]
        if len(opaque) < 8:
            return None
        if side > 0:
            x = int(opaque.min())
            last_arm = None
            seen_gap = False
            while x < shirt_edge:
                if not seen_gap:
                    if is_arm_pixel(y, x):
                        last_arm = x
                    elif alpha[y, x] < 40 and last_arm is not None:
                        seen_gap = True
                    elif alpha[y, x] >= 40 and is_cream(y, x) and last_arm is not None:
                        break
                elif alpha[y, x] >= 40:
                    break
                x += 1
            return last_arm
        x = int(opaque.max())
        last_arm = None
        seen_gap = False
        while x > shirt_edge:
            if not seen_gap:
                if is_arm_pixel(y, x):
                    last_arm = x
                elif alpha[y, x] < 40 and last_arm is not None:
                    seen_gap = True
                elif alpha[y, x] >= 40 and is_cream(y, x) and last_arm is not None:
                    break
            elif alpha[y, x] >= 40:
                break
            x -= 1
        return last_arm

    filled = 0
    skipped = 0
    holes: list[tuple[int, int]] = []
    # Her right side is the viewer's left, where the cutout gap is widest.
    # Stop above the pocket gap so the hand-in-pocket opening stays open.
    sides = ((350, 477, 1), (350, 477, -1))
    for y0, y1, side in sides:
        for y in range(y0, y1):
            mask_xs = np.where(mask[y] > 80)[0]
            if len(mask_xs) < 8:
                continue
            mask_edge = int(mask_xs.min() if side > 0 else mask_xs.max())
            arm_edge = arm_inner_edge(y, mask_edge, side)
            if arm_edge is None:
                skipped += 1
                continue
            # Interior bites can sit just inside the mask edge, so fill through to solid cloth.
            shirt_edge = mask_edge
            seen_gap = False
            if side > 0:
                for x in range(arm_edge + 1, min(w - 8, arm_edge + 72)):
                    if alpha[y, x] < 40:
                        seen_gap = True
                    if seen_gap and all(
                        alpha[y, x + k] >= 200 and (mask[y, x + k] > 80 or is_cream(y, x + k))
                        for k in range(8)
                    ):
                        shirt_edge = x
                        break
            else:
                for x in range(arm_edge - 1, max(7, arm_edge - 72), -1):
                    if alpha[y, x] < 40:
                        seen_gap = True
                    if seen_gap and all(
                        alpha[y, x - k] >= 200 and (mask[y, x - k] > 80 or is_cream(y, x - k))
                        for k in range(8)
                    ):
                        shirt_edge = x
                        break
            gap = (shirt_edge - arm_edge) if side > 0 else (arm_edge - shirt_edge)
            if gap < 2 or gap > 64:
                continue
            if side > 0:
                span = list(range(arm_edge + 1, shirt_edge))
            else:
                span = list(range(shirt_edge + 1, arm_edge))
            if not any(alpha[y, xx] < 40 for xx in span):
                continue
            if row_shirt_color(y, shirt_edge, side) is None:
                skipped += 1
                continue
            for xx in span:
                if alpha[y, xx] >= 40:
                    # Keep existing shirt fringe and outline; only close the holes.
                    if mask[y, xx] < 80 and is_cream(y, xx) and not is_arm_pixel(y, xx):
                        mask[y, xx] = 255
                    continue
                holes.append((y, xx))
                mask[y, xx] = 255
                filled += 1

    if holes:
        # Copy the nearest interior shirt pixel on the same row so the cutout
        # keeps the cloth shading. A flat or averaged fill reads as a solid patch
        # once the tee is recolored.
        hole_set = set(holes)
        rgb = char[..., :3]

        def interior_shirt(y: int, x: int, direction: int) -> np.ndarray | None:
            for step in range(1, 48):
                xx = x + direction * step
                if xx < 0 or xx >= w:
                    break
                if (y, xx) in hole_set or alpha[y, xx] < 200:
                    continue
                if is_arm_pixel(y, xx):
                    continue
                r, g, b = (int(v) for v in rgb[y, xx])
                # Skip the dark seam and shadowed fold; copy the lit cloth beyond it.
                if light[y, xx] > 168 and r > 188 and b > 130 and (r - b) < 90 and (r - g) < 48:
                    return rgb[y, xx]
            return None

        # Clone a strip of lit cloth from just inside the shirt so the cutout
        # keeps folds instead of a flat patch.
        by_row: dict[int, list[int]] = {}
        for y, x in holes:
            by_row.setdefault(y, []).append(x)
        for y, xs in by_row.items():
            xs.sort()
            direction = 1 if xs[0] < w // 2 else -1
            anchor = interior_shirt(y, xs[-1] if direction == 1 else xs[0], direction)
            source_x = None
            start = xs[-1] if direction == 1 else xs[0]
            for step in range(1, 48):
                xx = start + direction * step
                if xx < 0 or xx >= w or (y, xx) in hole_set or alpha[y, xx] < 200:
                    continue
                r, g, b = (int(v) for v in rgb[y, xx])
                if light[y, xx] > 168 and r > 188 and b > 130 and (r - b) < 90 and (r - g) < 48:
                    source_x = xx
                    break
            for i, x in enumerate(xs):
                sample = None
                if source_x is not None:
                    src_x = source_x + direction * (2 + (i % 10))
                    if 0 <= src_x < w and alpha[y, src_x] >= 200 and (y, src_x) not in hole_set:
                        r, g, b = (int(v) for v in rgb[y, src_x])
                        if light[y, src_x] > 150 and r > 170 and (r - b) < 95:
                            sample = rgb[y, src_x]
                if sample is None:
                    sample = anchor
                if sample is None:
                    for dy in range(1, 8):
                        for yy in (y - dy, y + dy):
                            if 0 <= yy < h:
                                sample = interior_shirt(yy, x, direction)
                                if sample is not None:
                                    break
                        if sample is not None:
                            break
                if sample is None:
                    sample = np.array([236, 214, 180], dtype=np.uint8)
                char[y, x, 0] = int(sample[0])
                char[y, x, 1] = int(sample[1])
                char[y, x, 2] = int(sample[2])
                char[y, x, 3] = 255

        # Soften row-to-row banding inside the filled cutout only.
        src = char.copy()
        for y, x in holes:
            rs = gs = bs = n = 0
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if yy < 0 or yy >= h or xx < 0 or xx >= w or src[yy, xx, 3] < 200:
                        continue
                    if is_arm_pixel(yy, xx):
                        continue
                    rs += int(src[yy, xx, 0])
                    gs += int(src[yy, xx, 1])
                    bs += int(src[yy, xx, 2])
                    n += 1
            if n:
                char[y, x, 0] = rs // n
                char[y, x, 1] = gs // n
                char[y, x, 2] = bs // n

    Image.fromarray(char, mode="RGBA").save(char_path)
    Image.fromarray(mask, mode="L").save(mask_path)
    print(f"filled {filled} shirt gap pixels, skipped {skipped} rows")


def fill_shirt_mask() -> None:
    fill_shirt_gaps()
    path = PUB / "avatar" / "mask-shirt.png"
    char = np.asarray(Image.open(PUB / "avatar" / "character.png").convert("RGBA"))
    source_mask = np.asarray(Image.open(path).convert("L")) > 80
    mask = source_mask.copy()
    h, w = mask.shape
    rgb = char[..., :3].astype(np.int16)
    alpha = char[..., 3]
    light = luma(rgb)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # Arm skin is warmer and redder than shirt cloth. A looser test was deleting shadowed shirt from the mask.
    skin_mask = np.asarray(Image.open(PUB / "avatar" / "mask-skin.png").convert("L")) > 40
    skin = skin_mask | ((alpha > 30) & ((r - b) > 82) & (r > 140) & (b < 145))

    # Close gaps, then fill interior holes that sit inside the shirt silhouette.
    closed = erode(dilate(mask, 3), 2)
    region = np.zeros_like(mask)
    region[220:540, 20:420] = True
    # Only pull in cream cloth that already touches the shirt. A wide dilate painted the arms.
    fabric = (light > 130) & (r > 160) & (g > 130) & (b > 110) & ((r - b) < 85) & ((r - g) < 42)
    candidate = region & (alpha > 30) & ~skin & fabric
    filled = closed | (candidate & dilate(closed, 4))

    # Flood from the image border through non-shirt pixels; anything enclosed is a hole.
    exterior = np.zeros_like(filled)
    stack = []
    for x in range(w):
        stack.append((0, x))
        stack.append((h - 1, x))
    for y in range(h):
        stack.append((y, 0))
        stack.append((y, w - 1))
    inv = ~filled
    while stack:
        y, x = stack.pop()
        if y < 0 or y >= h or x < 0 or x >= w or exterior[y, x] or not inv[y, x]:
            continue
        exterior[y, x] = True
        stack.extend(((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)))
    holes = inv & ~exterior & region & (alpha > 30) & ~skin
    filled |= holes
    filled &= alpha > 20
    filled &= ~skin
    # Keep the authored shirt mask, including shadowed cloth the rebuild might drop.
    filled |= source_mask & (alpha > 20) & ~skin

    # Grow a couple of pixels into neighboring shirt shadow so recolor does not leave a cream seam.
    shadow = (alpha > 40) & ~skin & (light > 70) & (r > 90) & (b > 48) & ((r - b) < 82) & ((r - g) < 48)
    side = np.zeros_like(filled)
    side[350:500, 48:120] = True
    side[350:490, 230:310] = True
    filled |= shadow & side & dilate(filled, 3)
    # Cream seam pixels can sit a few pixels past the fold, beyond a 3px grow.
    seam = side & (alpha > 40) & ~skin & (light > 120) & (r > 150) & (b > 100) & ((r - b) < 85) & ((r - g) < 45)
    filled |= seam & dilate(filled, 8)
    filled &= ~skin

    out = Image.fromarray(np.where(filled, 255, 0).astype(np.uint8), mode="L")
    out_arr = np.asarray(out.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))).copy()
    out_arr[skin] = 0
    out_arr[(alpha < 20)] = 0
    Image.fromarray(out_arr, mode="L").save(path)
    repair_shirt_coverage()


def repair_shirt_coverage() -> None:
    """Extend the shirt mask through hem and seam pixels the recolor would otherwise leave cream."""
    path = PUB / "avatar" / "mask-shirt.png"
    char = np.asarray(Image.open(PUB / "avatar" / "character.png").convert("RGBA"))
    mask = np.asarray(Image.open(path).convert("L")) > 80
    h, w = mask.shape
    rgb = char[..., :3].astype(np.int16)
    alpha = char[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    light = luma(rgb)
    yy = np.arange(h)[:, None]
    xx = np.arange(w)[None, :]

    jeans = (alpha > 40) & (b > r + 6) & (b > 55) & (light < 170)
    warm = (alpha > 40) & ((r - b) > 74) & (r > 155) & (b < 148) & (g < 185)
    arm = warm & ((xx < 62) | (xx > 318) | ((yy < 340) & ((xx < 88) | (xx > 292))))
    neck = (alpha > 40) & (yy < 268) & (xx > 130) & (xx < 240) & ((r - b) > 48) & (g < 190) & ~mask
    cloth = (
        (alpha > 40)
        & ~jeans
        & ~arm
        & ~neck
        & (r > 120)
        & (g > 90)
        & (b > 60)
        & ((r - b) < 96)
        & (light > 90)
    )
    outline = (alpha > 40) & ~jeans & ~neck & ~arm & (light < 110)

    grow = mask.copy()
    region = np.zeros_like(grow)
    region[228:478, 18:400] = True
    for _ in range(10):
        near = dilate(grow, 1)
        grow |= near & region & (cloth | outline) & ~arm & ~neck & ~jeans
    edge = region & (alpha > 40) & ~jeans & ~neck & ~arm & (r > 145) & (b > 75) & ((r - b) < 88) & dilate(grow, 2)
    grow |= edge
    grow |= mask
    grow &= alpha > 20
    Image.fromarray(np.where(grow, 255, 0).astype(np.uint8), mode="L").save(path)
    print(f"shirt coverage added {int((grow & ~mask).sum())} pixels")


def pull_push(rgb: np.ndarray, hole: np.ndarray) -> np.ndarray:
    """Fill hole pixels from nearby known colors with a pull-push pyramid."""
    color = rgb.astype(np.float32).copy()
    weight = (~hole).astype(np.float32)
    color[hole] = 0
    colors = [color]
    weights = [weight]
    while min(color.shape[0], color.shape[1]) > 1:
        h, w = color.shape[:2]
        pad_h, pad_w = h % 2, w % 2
        if pad_h or pad_w:
            color = np.pad(color, ((0, pad_h), (0, pad_w), (0, 0)), mode="edge")
            weight = np.pad(weight, ((0, pad_h), (0, pad_w)), mode="edge")
        h2, w2 = color.shape[0] // 2, color.shape[1] // 2
        blocks_c = color.reshape(h2, 2, w2, 2, 3)
        blocks_w = weight.reshape(h2, 2, w2, 2)
        wsum = blocks_w.sum(axis=(1, 3))
        csum = (blocks_c * blocks_w[..., None]).sum(axis=(1, 3))
        nxt_c = np.zeros((h2, w2, 3), dtype=np.float32)
        valid = wsum > 1e-4
        nxt_c[valid] = csum[valid] / wsum[valid, None]
        nxt_w = (wsum > 1e-4).astype(np.float32)
        color, weight = nxt_c, nxt_w
        colors.append(color)
        weights.append(weight)

    filled_c = colors[-1]
    filled_w = weights[-1]
    for level in range(len(colors) - 2, -1, -1):
        target_c = colors[level]
        target_w = weights[level]
        up_c = np.repeat(np.repeat(filled_c, 2, axis=0), 2, axis=1)[: target_c.shape[0], : target_c.shape[1]]
        up_w = np.repeat(np.repeat(filled_w, 2, axis=0), 2, axis=1)[: target_w.shape[0], : target_w.shape[1]]
        if up_c.shape[0] < target_c.shape[0] or up_c.shape[1] < target_c.shape[1]:
            pad_c = np.zeros_like(target_c)
            pad_w = np.zeros_like(target_w)
            pad_c[: up_c.shape[0], : up_c.shape[1]] = up_c
            pad_w[: up_w.shape[0], : up_w.shape[1]] = up_w
            if up_c.shape[0] < target_c.shape[0]:
                pad_c[-1, : up_c.shape[1]] = up_c[-1]
            if up_c.shape[1] < target_c.shape[1]:
                pad_c[:, -1] = pad_c[:, up_c.shape[1] - 1]
            up_c, up_w = pad_c, pad_w
        missing = target_w < 0.5
        filled_c = target_c.copy()
        filled_w = target_w.copy()
        filled_c[missing] = up_c[missing]
        filled_w[missing] = np.maximum(up_w[missing], 1.0)
    return np.clip(filled_c, 0, 255).astype(np.uint8)


def defringe_rgba(arr: np.ndarray, y0: int = 0, y1: int | None = None) -> np.ndarray:
    """Darken only the pale sole rim. Leave leather, laces, and cream uppers alone."""
    out = arr.copy()
    alpha = out[..., 3]
    rgb = out[..., :3].astype(np.int16)
    h, w = alpha.shape
    y1 = h if y1 is None else y1
    for y in range(max(2, y0), min(h - 2, y1)):
        for x in range(2, w - 2):
            if alpha[y, x] < 40:
                if alpha[y, x] > 0 and y0 > 0:
                    out[y, x, 3] = 0
                continue
            touches_clear = (
                alpha[y - 1, x] < 12
                or alpha[y + 1, x] < 12
                or alpha[y, x - 1] < 12
                or alpha[y, x + 1] < 12
            )
            if not touches_clear:
                continue
            r, g, b = (int(v) for v in rgb[y, x])
            # Pale background fringe, not brown leather or a dark outline.
            if min(r, g, b) < 168 or (max(r, g, b) - min(r, g, b)) > 55:
                continue
            inward = None
            for dist in range(2, 6):
                for dy, dx in ((-dist, 0), (dist, 0), (0, -dist), (0, dist)):
                    yy, xx = y + dy, x + dx
                    if yy < 1 or yy >= h - 1 or xx < 1 or xx >= w - 1:
                        continue
                    if alpha[yy, xx] < 220:
                        continue
                    if not (
                        alpha[yy - 1, xx] < 12
                        or alpha[yy + 1, xx] < 12
                        or alpha[yy, xx - 1] < 12
                        or alpha[yy, xx + 1] < 12
                    ):
                        inward = (yy, xx)
                        break
                if inward:
                    break
            if inward is None:
                continue
            iy, ix = inward
            edge_luma = float(luma(rgb[y, x]))
            inner_luma = float(luma(rgb[iy, ix]))
            if edge_luma < inner_luma + 18:
                continue
            out[y, x, 0] = int(rgb[iy, ix, 0])
            out[y, x, 1] = int(rgb[iy, ix, 1])
            out[y, x, 2] = int(rgb[iy, ix, 2])
    return out


def clean_shoe_fringes() -> None:
    # Shoe sprites keep their authored edges. Only the default sneakers on the
    # body sprite get a conservative sole-rim cleanup.
    char_path = PUB / "avatar" / "character.png"
    char = np.asarray(Image.open(char_path).convert("RGBA"))
    char = defringe_rgba(char, y0=1088)
    Image.fromarray(char, mode="RGBA").save(char_path)
    print("cleaned fringe on the default sneakers")


def rebuild_title() -> None:
    out = PUB / "title"
    out.mkdir(parents=True, exist_ok=True)
    scene = Image.open(SRC / "title" / "sceneD.jpg").convert("RGB")
    plate = Image.open(SRC / "title" / "bgplate.png").convert("RGB")
    mask_src = Image.open(SRC / "title" / "fg_mask_src.png").convert("L")

    size = plate.size
    scene_big = scene.resize(size, Image.Resampling.LANCZOS)
    mask_big = mask_src.resize(size, Image.Resampling.LANCZOS)
    plate_np = np.asarray(plate).astype(np.int16)
    scene_np = np.asarray(scene_big).astype(np.int16)
    mask_np = np.asarray(mask_big)
    diff = np.abs(plate_np - scene_np).mean(axis=2)
    dark = plate_np.max(axis=2) < 28
    # The plate smear extends past the soft source mask. Cover every mismatched
    # fringe pixel so the resting composite stays identical to the sharp scene.
    cover = (mask_np > 40) | dark | (diff > 16)
    cover = dilate(cover, 10)
    alpha = Image.fromarray(np.where(cover, 255, 0).astype(np.uint8), mode="L")
    alpha = alpha.filter(ImageFilter.GaussianBlur(radius=0.8))
    fg = scene_big.convert("RGBA")
    fg.putalpha(alpha)
    fg.save(out / "fg.png")

    # Hidden background under the foreground: start from the clean scene and
    # inpaint the covered region so a small parallax shift does not reveal black.
    filled = pull_push(scene_np.astype(np.uint8), cover)
    bg = scene_np.astype(np.uint8).copy()
    bg[cover] = filled[cover]
    Image.fromarray(bg, mode="RGB").save(out / "bg.jpg", quality=92)
    scene.save(out / "scene.jpg", quality=92)


def repair_default_hair_mask() -> None:
    """Keep the default hair mask off eyes, brows, and the mouth.

    The body hair mask was built from dark pixels, so pupils and lash lines
    were included. Blonde and red recolors then painted the eyes.
    """
    char = np.asarray(Image.open(PUB / "avatar" / "character.png").convert("RGBA"))
    skin = np.asarray(Image.open(PUB / "avatar" / "mask-skin.png").convert("L")) > 40
    hair_path = PUB / "avatar" / "mask-hair.png"
    hair = np.asarray(Image.open(hair_path).convert("L")).copy()
    h, w = hair.shape
    rgb = char[..., :3].astype(np.int16)
    light = luma(rgb)
    yy, xx = np.mgrid[0:h, 0:w]

    face_skin = skin & (yy < 240)
    # Close the eye and mouth holes so the face interior is one protected region.
    closed = erode(dilate(face_skin, 8), 6)
    face = ((xx - 176) / 78) ** 2 + ((yy - 148) / 78) ** 2 < 1
    near_face = dilate(face_skin, 11) & face
    eyes = near_face & (yy > 100) & (yy < 150) & ((light < 78) | ((light > 198) & (rgb[..., 0] > 200)))
    brows = near_face & (yy > 88) & (yy < 122) & (light < 90)
    mouth = near_face & (yy > 155) & (yy < 190) & (light < 120) & (rgb[..., 0] > rgb[..., 2] + 20)
    protect = closed | eyes | brows | mouth
    # A one-pixel rim catches anti-aliased lash and brow edges without eating
    # the hair strands that sit outside the face.
    protect = dilate(protect, 1) & face & ~dilate(face_skin, 0)
    # Keep protection inside the face, including the skin itself.
    protect = (closed | eyes | brows | mouth | (dilate(closed | eyes | brows | mouth, 1) & face)) & (yy < 230)
    # Do not clear hair that is well outside the skin and not a facial feature.
    hair_strand = (light < 95) & ~dilate(face_skin, 3) & ~eyes & ~brows & ~mouth
    protect = protect & ~hair_strand
    before = int((hair > 12).sum())
    hair[protect] = 0
    Image.fromarray(hair, mode="L").save(hair_path)
    print(f"protected face features on default hair mask, removed {before - int((hair > 12).sum())} pixels")


def recolor_shoe_sprite_fringe() -> None:
    """Replace pale semi-transparent shoe edges with the nearby shoe color."""
    sprite_dir = PUB / "avatar" / "sprites"
    for path in sorted(sprite_dir.glob("shoes_*.png")):
        arr = np.asarray(Image.open(path).convert("RGBA")).copy()
        alpha = arr[..., 3]
        rgb = arr[..., :3].astype(np.int16)
        h, w = alpha.shape
        changed = 0
        for y in range(h):
            for x in range(w):
                if alpha[y, x] < 8 or alpha[y, x] >= 250:
                    continue
                best = None
                best_d = 99
                for radius in range(1, 5):
                    for ny in range(max(0, y - radius), min(h, y + radius + 1)):
                        for nx in range(max(0, x - radius), min(w, x + radius + 1)):
                            if alpha[ny, nx] < 250:
                                continue
                            dist = abs(ny - y) + abs(nx - x)
                            if dist < best_d:
                                best_d = dist
                                best = (ny, nx)
                    if best is not None:
                        break
                if best is None:
                    continue
                ny, nx = best
                edge_luma = float(luma(rgb[y, x]))
                inner_luma = float(luma(rgb[ny, nx]))
                if edge_luma < inner_luma + 16:
                    continue
                arr[y, x, 0] = int(rgb[ny, nx, 0])
                arr[y, x, 1] = int(rgb[ny, nx, 1])
                arr[y, x, 2] = int(rgb[ny, nx, 2])
                changed += 1
        Image.fromarray(arr, mode="RGBA").save(path)
        print(f"recolored {changed} pale fringe pixels on {path.name}")


def rebuild_hair_masks() -> None:
    head_dir = PUB / "avatar" / "heads"
    preview = Path("/tmp/aelia-shots/hair-masks")
    preview.mkdir(parents=True, exist_ok=True)
    for i in range(10):
        head_path = head_dir / f"hair_{i:02d}.png"
        mask = build_hair_mask(head_path)
        mask.save(head_dir / f"hair_{i:02d}_mask.png")
        head = Image.open(head_path).convert("RGBA")
        overlay = Image.new("RGBA", head.size, (0, 0, 0, 0))
        tint = Image.new("RGBA", head.size, (220, 40, 70, 0))
        tint.putalpha(mask.point(lambda v: int(v * 0.55)))
        composed = Image.alpha_composite(head, tint)
        composed.save(preview / f"hair_{i:02d}_overlay.png")
        mask.save(preview / f"hair_{i:02d}_mask.png")


def main() -> None:
    rebuild_hair_masks()
    repair_default_hair_mask()
    fill_shirt_mask()
    clean_shoe_fringes()
    recolor_shoe_sprite_fringe()
    rebuild_title()
    print("updated hair masks, shirt mask, shoes, and title layers")


if __name__ == "__main__":
    main()
