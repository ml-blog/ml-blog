"""캐릭터 그림을 프로필 사진과 마을 캐릭터(걷는 그림)로 만든다.

쓰는 법:
    python3 scripts/avatarSheet.py --import <id>=<그림> ...
      배경색이 칠해진 동그란 캐릭터 그림을 들여온다: 흐릿한 픽셀을 원래 격자에 맞춰 또렷하게 다듬고(해상도는 그대로),
      캐릭터만 남긴 투명 그림을 src/avatars/<id>.png 로 저장하고, 동그라미 색을 avatars.json 의 bg 로 적은 뒤 --all 을 돌린다.
    python3 scripts/avatarSheet.py --all
      src/avatars/<id>.png (배경이 투명한 캐릭터 상반신 그림) 를 모두 읽어
      public/avatars/presets/<id>.png (프로필용 투명 캐릭터, 256px. 동그란 배경색은 사이트가 따로 깐다),
      public/avatars/sprites/<id>.png (마을 캐릭터) 를 만들고 src/avatars/avatars.json 의 avatars 목록을 폴더에 맞춘다.
      새 그림은 목록 끝에 이름 = id, 배경 = 첫 배경색으로 들어가고, 없어진 그림은 목록에서 빠진다.
      동물이면 목록에 "animal": true 를 적으면 네 발로 걷는다 (발 색 "paws" 는 비어 있으면 그림에서 고른다).
    python3 scripts/avatarSheet.py <시트 그림 파일>
    python3 scripts/avatarSheet.py <id>=<동그라미 그림 한 장> ...   (후보 하나씩 바꿀 때)
    python3 scripts/avatarSheet.py --person <참여자 id>             (참여자가 직접 만든 캐릭터)
      src/participants/<id>/avatar.png (앞모습, 상반신) → public/avatars/people/<id>.png (프로필 사진),
      public/avatars/people/<id>-walk.png (마을에서 걷는 캐릭터)

만드는 파일 (id 순서는 아래 IDS, 왼쪽 위부터 오른쪽으로):
    public/avatars/presets/<id>.png  프로필 사진 (동그라미, 약 256px)
    public/avatars/sprites/<id>.png  마을에서 걸어 다니는 캐릭터 (배경을 뺀 작은 픽셀 그림)

필요한 것: pip install pillow numpy scipy
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

# 시트 모드에서 쓰는 순서: src/avatars/avatars.json 의 순서
IDS = [e["id"] for e in __import__("json").loads((Path(__file__).resolve().parent.parent / "src/avatars/avatars.json").read_text())["avatars"]]
COLS, ROWS = 8, 2
PHOTO_GRID = 52  # 프로필 사진을 이 칸 수의 굵은 픽셀로 다시 그린다 (작을수록 더 픽셀스럽다)
COLORS = 0  # 쓰는 색 수 (0 이면 줄이지 않는다. 줄이면 볼·입 같은 작은 색이 흐려진다)
SPRITE_H = 94  # --person 으로 만든 마을 캐릭터 그림(상반신) 높이(픽셀). 후보 캐릭터는 104칸 격자에서 잘라 쓴다 (보통 92~98칸)

ROOT = Path(__file__).resolve().parent.parent
SRC_AVATARS = ROOT / "src/avatars"
OUT_PHOTO = ROOT / "public/avatars/presets"
OUT_SPRITE = ROOT / "public/avatars/sprites"
OUT_ROUND = ROOT / "public/avatars/round"  # README 표에 보이는 동그란 미리보기 (배경색 포함)


def fit_circle(white, cx, cy, W, H):
    """대략의 중심에서 바깥으로 광선을 쏴 흰 배경과 만나는 점들로 원을 맞춘다."""
    for _ in range(3):
        pts = []
        for t in np.linspace(0, 2 * np.pi, 180, endpoint=False):
            for r in range(90, 190):
                x, y = int(cx + r * np.cos(t)), int(cy + r * np.sin(t))
                if not (0 <= x < W and 0 <= y < H) or white[y, x]:
                    pts.append((x, y))
                    break
        P = np.array(pts, float)
        for _ in range(2):
            A = np.c_[2 * P[:, 0], 2 * P[:, 1], np.ones(len(P))]
            sol = np.linalg.lstsq(A, (P**2).sum(1), rcond=None)[0]
            cx, cy = sol[0], sol[1]
            d = np.hypot(P[:, 0] - cx, P[:, 1] - cy)
            P = P[np.abs(d - np.median(d)) < 4]
    R = np.median(np.hypot(P[:, 0] - cx, P[:, 1] - cy))
    return cx, cy, R


def main(path):
    a = np.array(Image.open(path).convert("RGB")).astype(int)
    H, W = a.shape[:2]
    white = a.sum(2) >= 745
    # 그림 둘레의 흰 여백을 빼고 격자를 나눠 대략의 중심을 잡는다
    ys, xs = np.nonzero(~white)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    cw, ch = (x1 - x0) / COLS, (y1 - y0) / ROWS
    fits = [
        fit_circle(white, x0 + cw * (i + 0.5), y0 + ch * (j + 0.5), W, H)
        for j in range(ROWS)
        for i in range(COLS)
    ]
    # 동그라미는 고른 격자에 있으니 열·줄마다 중앙값으로 맞춘다 (빗나간 원 보정)
    F = np.array(fits)
    XS = [np.median(F[i::COLS, 0]) for i in range(COLS)]
    YS = [np.median(F[j * COLS : (j + 1) * COLS, 1]) for j in range(ROWS)]
    R = int(np.median(F[:, 2])) - 1

    n = 2 * R
    for k, id_ in enumerate(IDS):
        cx, cy = int(round(XS[k % COLS])), int(round(YS[k // COLS]))
        save(id_, a[cy - R : cy + R, cx - R : cx + R], R)


def pixelize(img):
    """색 수를 줄이고 대비를 살짝 올려 픽셀 그림처럼 만든다."""
    from PIL import ImageEnhance

    img = ImageEnhance.Contrast(img.convert("RGB")).enhance(1.06)
    if not COLORS:
        return img
    return img.quantize(COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")


def save(id_, sub, R, photo_path=None, sprite_path=None, photo=None):
    """동그라미 하나(정사각형 RGB, 반지름 R)를 프로필 사진과 마을 캐릭터 그림으로 저장한다."""
    photo_path = photo_path or OUT_PHOTO / f"{id_}.png"
    sprite_path = sprite_path or OUT_SPRITE / f"{id_}.png"
    photo_path.parent.mkdir(parents=True, exist_ok=True)
    sprite_path.parent.mkdir(parents=True, exist_ok=True)
    n = 2 * R
    yy, xx = np.mgrid[0:n, 0:n]
    rr = np.hypot(xx - R + 0.5, yy - R + 0.5)
    # 프로필 사진: 굵은 픽셀 격자 + 적은 색으로 다시 그린 동그라미
    # photo 를 주면 (이미 다 그린 동그란 그림) 그대로 쓴다
    G = PHOTO_GRID
    if photo is not None:
        photo.save(photo_path, optimize=True)
    else:
        small = pixelize(Image.fromarray(sub.astype(np.uint8)).resize((G, G), Image.BOX))
        gy, gx = np.mgrid[0:G, 0:G]
        circle = np.hypot(gx - G / 2 + 0.5, gy - G / 2 + 0.5) < G / 2
        pic = np.dstack([np.array(small), circle * 255]).astype(np.uint8)
        Image.fromarray(pic).resize((G * (256 // G), G * (256 // G)), Image.NEAREST).save(photo_path, optimize=True)

    # 마을 캐릭터: 동그라미 배경색을 테두리에서부터 지운다
    inside = rr < R - 7
    bg = np.median(sub[(rr > R - 16) & (rr < R - 8)], 0)
    # 배경은 살짝 그라데이션이 있어 색 차이를 넉넉히 보되, 어두운 외곽선은 넘지 않는다
    dark = sub.sum(2) < 420
    near = (np.abs(sub - bg).sum(2) < 30) & inside & ~dark
    lab, _ = ndimage.label(near)
    seeds = set(np.unique(lab[(rr > R - 14) & near])) - {0}
    back = np.isin(lab, list(seeds))
    back = ndimage.binary_opening(back, iterations=2) | (back & (rr > R - 14))
    body = ndimage.binary_fill_holes(inside & ~back)
    lab2, nl = ndimage.label(body)
    sizes = ndimage.sum(body, lab2, range(1, nl + 1))
    body = np.isin(lab2, [i + 1 for i, s in enumerate(sizes) if s > 400])
    by, bx = np.nonzero(body)
    cut = np.dstack([sub, body * 255]).astype(np.uint8)[by.min() : by.max() + 1, bx.min() : bx.max() + 1]
    img = Image.fromarray(cut)
    w = round(img.width * SPRITE_H / img.height)
    small = np.array(img.resize((w, SPRITE_H), Image.BOX))
    opaque = small[..., 3] >= 128
    rgb = np.array(pixelize(Image.fromarray(small[..., :3])))
    Image.fromarray(np.dstack([rgb, opaque * 255]).astype(np.uint8)).save(sprite_path, optimize=True)
    print(f"{id_}: 캐릭터 {w}×{SPRITE_H}px")
    return Image.open(sprite_path)


def single(id_, path, photo_path=None, sprite_path=None, keep_photo=False):
    """그림 한 장: 둥글게 잘린 그림(모서리 투명) 또는 단색 배경의 정사각형 그림."""
    im = Image.open(path).convert("RGBA")
    a = np.array(im).astype(int)
    # 투명한 모서리는 흰색으로 채우고, 보이는 동그라미의 반지름을 잰다
    rgb = np.where(a[..., 3:4] > 0, a[..., :3], 255)
    ys, xs = np.nonzero(a[..., 3] > 128)
    R = int(min(xs.max() - xs.min(), ys.max() - ys.min()) / 2)
    cx, cy = int((xs.max() + xs.min()) / 2), int((ys.max() + ys.min()) / 2)
    photo = clean_circle(im) if keep_photo else None
    return save(id_, rgb[cy - R : cy + R, cx - R : cx + R], R, photo_path, sprite_path, photo)


def clean_circle(im):
    """동그란 그림의 배경 구멍(투명하게 빠진 곳)을 배경색으로 메우고, 바깥은 깔끔한 원으로 자른다."""
    im = im.convert("RGBA").resize((256, 256), Image.NEAREST) if im.size != (256, 256) else im.convert("RGBA")
    a = np.array(im).astype(int)
    n = 256
    yy, xx = np.mgrid[0:n, 0:n]
    op = a[..., 3] > 128
    ys, xs = np.nonzero(op)
    cx, cy = (xs.max() + xs.min()) / 2, (ys.max() + ys.min()) / 2
    R = min(xs.max() - xs.min(), ys.max() - ys.min()) / 2
    rr = np.hypot(xx - cx + 0.5, yy - cy + 0.5)
    inside = rr < R - 0.5
    ring = op & (rr > R - 14) & (rr < R - 4)
    bg = np.median(a[ring][:, :3], 0)
    hole = inside & ~op
    a[hole, :3] = bg
    a[..., 3] = inside * 255
    return Image.fromarray(a.astype(np.uint8))


def person(id_):
    """참여자가 직접 만든 캐릭터: src/participants/<id>/avatar.(png|jpg|webp) → public/avatars/people/<id>.png, <id>-walk.png"""
    src = next((p for ext in ("png", "jpg", "jpeg", "webp") if (p := ROOT / f"src/participants/{id_}/avatar.{ext}").exists()), None)
    if not src:
        sys.exit(f"src/participants/{id_}/avatar.png 가 없어요")
    out = ROOT / "public/avatars/people"
    single(id_, src, out / f"{id_}.png", out / f"{id_}-walk.png")


def fur(sprite):
    """동물 그림의 털 색: 걷는 그림 위쪽(귀·머리)에서 흰색·외곽선을 뺀 가장 흔한 색."""
    a = np.array(sprite.convert("RGBA"))[: sprite.height // 2]
    px = a[a[..., 3] > 0][:, :3].astype(int)
    px = px[(px.sum(1) > 200) & (px.min(1) < 225)]
    if not len(px):
        return "#a0a0a0"
    q = (px // 16) * 16 + 8
    vals, counts = np.unique(q, axis=0, return_counts=True)
    r, g, b = vals[counts.argmax()]
    return f"#{r:02x}{g:02x}{b:02x}"


def cutout(im):
    """배경이 투명한 캐릭터 그림을 정리한다: 몸 아래로 떨어진 조각(옆 그림이 묻어 온 것)을 지우고,
    256×256 안에 가운데·아래쪽을 맞춰 놓는다."""
    a = np.array(im.convert("RGBA"))
    op = a[..., 3] > 40
    lab, n = ndimage.label(op)
    if n:
        sizes = ndimage.sum(op, lab, range(1, n + 1))
        objs = ndimage.find_objects(lab)
        main = int(sizes.argmax())
        bottom = objs[main][0].stop
        for i, o in enumerate(objs):
            if i != main and (o[0].start >= bottom - 2 or sizes[i] < 12):
                a[lab == i + 1, 3] = 0
    a[..., 3] = np.where(a[..., 3] > 40, 255, 0)
    img = Image.fromarray(a)
    # 256×256 그림은 그린 자리 그대로 쓴다 (동그라미 안 배치를 그림 만든 사람이 정한 것). 다른 크기만 맞춘다
    if img.size == (256, 256):
        return img
    img = img.crop(img.getbbox())
    k, cx, yb = fit_circle_place(np.array(img)[..., 3] > 0)
    if abs(k - 1) > 0.01:
        img = img.resize((round(img.width * k), round(img.height * k)), Image.NEAREST)
    out = Image.new("RGBA", (256, 256))
    out.paste(img, (round(128 - cx * k), round(yb - img.height)), img)
    return out


PHOTO_R = 118  # 프로필 동그라미(반지름 128) 안에서 캐릭터가 들어갈 반지름 (테두리와 여백)


def fit_circle_place(mask):
    """캐릭터가 동그라미 안에 잘리지 않고 가장 크게 들어가는 배율·가로 중심·아래 끝 위치."""
    ys, xs = np.nonzero(mask)
    h, w = mask.shape
    if len(xs) > 6000:
        pick = np.random.default_rng(0).choice(len(xs), 6000, replace=False)
        ys, xs = ys[pick], xs[pick]
    cx = (xs.min() + xs.max() + 1) / 2
    best = (min(200 / w, 200 / h), cx, 236)
    for k in np.arange(1.3, 0.3, -0.01):
        X = (xs + 0.5 - cx) * k
        dy = (h - ys - 0.5) * k  # 아래 끝에서 위로 떨어진 거리
        if np.abs(X).max() > PHOTO_R:
            continue
        # 각 점이 원 안에 들려면 Y = yb - dy 가 128 ± sqrt(R² - X²) 사이: yb 범위의 교집합
        half = np.sqrt(PHOTO_R**2 - X**2)
        lo = (128 - half + dy).max()
        hi = (128 + half + dy).min()
        if lo <= hi:
            return k, cx, hi  # 되도록 아래쪽 (상반신이 동그라미 아래에 앉게)
    return best


def walker(char, path):
    """투명 캐릭터 그림 → 마을에서 걷는 상반신 그림.
    WALK_CELLS 칸 픽셀(photo_cells, 프로필 사진처럼 색을 줄이지 않음)에서 캐릭터 부분만 잘라 쓴다."""
    cells = photo_cells(char, WALK_CELLS, flat=False)
    body = cells.crop(cells.getbbox())
    path.parent.mkdir(parents=True, exist_ok=True)
    body.save(path, optimize=True)
    return Image.open(path)


def grid_of(rgb):
    """픽셀 그림의 칸 크기·시작 위치를 찾는다 (칸 안 색이 가장 고른 격자)."""
    g = rgb.astype(float).mean(2)
    H, W = g.shape
    g = g[H // 6 : H - H // 6, W // 6 : W - W // 6]
    best = None
    for cell in np.arange(3.0, 8.01, 0.25):
        for ox in np.arange(0, cell, 0.5):
            for oy in np.arange(0, cell, 0.5):
                xs = ((np.arange(g.shape[1]) - ox) // cell).astype(int)
                ys = ((np.arange(g.shape[0]) - oy) // cell).astype(int)
                key = (ys[:, None] * 10000 + xs[None, :]).ravel()
                _, inv, cnt = np.unique(key, return_inverse=True, return_counts=True)
                s1 = np.bincount(inv, g.ravel())
                s2 = np.bincount(inv, g.ravel() ** 2)
                v = (s2 - s1**2 / cnt).sum() / g.size
                # 칸이 작을수록 저절로 고르게 나오니, 그만큼 조금 깎아 준다
                v *= 1 + 0.04 * (8 - cell)
                if best is None or v < best[0]:
                    best = (v, cell, ox + W // 6 % cell, oy + H // 6 % cell)
    return best[1], best[2] % best[1], best[3] % best[1]


def crisp(im):
    """흐릿한 픽셀 그림을 원래 격자에 맞춰 칸마다 한 색으로 칠한다 (해상도는 그대로, 경계만 또렷하게)."""
    a = np.array(im.convert("RGBA")).astype(float)
    H, W = a.shape[:2]
    cell, ox, oy = grid_of(a[..., :3])
    out = a.copy()
    ys = np.arange(oy - cell, H, cell)
    xs = np.arange(ox - cell, W, cell)
    for y0 in ys:
        for x0 in xs:
            y1, y2 = int(np.floor(max(y0, 0))), int(np.floor(min(y0 + cell, H)))
            x1, x2 = int(np.floor(max(x0, 0))), int(np.floor(min(x0 + cell, W)))
            if y2 <= y1 or x2 <= x1:
                continue
            inner = a[min(y1 + 1, y2 - 1) : max(y2 - 1, y1 + 1), min(x1 + 1, x2 - 1) : max(x2 - 1, x1 + 1)].reshape(-1, 4)
            out[y1:y2, x1:x2] = np.median(inner if len(inner) else a[y1:y2, x1:x2].reshape(-1, 4), 0)
    return Image.fromarray(out.astype(np.uint8)), cell


def import_circle(id_, path):
    """배경이 칠해진 동그란 캐릭터 그림 → 또렷한 픽셀로 다듬고, 캐릭터만 남긴 투명 그림(src/avatars/<id>.png)과 배경색을 돌려준다."""
    im, cell = crisp(Image.open(path))
    a = np.array(im).astype(int)
    rgb = np.where(a[..., 3:4] > 0, a[..., :3], 255)
    ys, xs = np.nonzero(a[..., 3] > 128)
    R = int(min(xs.max() - xs.min(), ys.max() - ys.min()) / 2)
    cx, cy = int((xs.max() + xs.min()) / 2), int((ys.max() + ys.min()) / 2)
    sub = rgb[cy - R : cy + R, cx - R : cx + R]
    n = 2 * R
    yy, xx = np.mgrid[0:n, 0:n]
    rr = np.hypot(xx - R + 0.5, yy - R + 0.5)
    inside = rr < R - 3
    bg = np.median(sub[(rr > R - 16) & (rr < R - 6)], 0)
    dark = sub.sum(2) < 420
    near = (np.abs(sub - bg).sum(2) < 30) & inside & ~dark
    lab, _ = ndimage.label(near)
    seeds = set(np.unique(lab[(rr > R - 12) & near])) - {0}
    back = np.isin(lab, list(seeds)) | ~inside
    body = ndimage.binary_fill_holes(~back)
    lab2, nl = ndimage.label(body)
    sizes = ndimage.sum(body, lab2, range(1, nl + 1))
    body = np.isin(lab2, [i + 1 for i, s_ in enumerate(sizes) if s_ > 60])
    out = np.zeros((a.shape[0], a.shape[1], 4), np.uint8)
    out[cy - R : cy + R, cx - R : cx + R, :3] = sub
    out[cy - R : cy + R, cx - R : cx + R, 3] = body * 255
    dest = SRC_AVATARS / f"{id_}.png"
    Image.fromarray(out).save(dest, optimize=True)
    color = "#%02x%02x%02x" % tuple(int(v) for v in bg)
    print(f"{id_}: 격자 {cell}px, 배경 {color} → {dest.relative_to(ROOT)}")
    return color


def import_many(pairs):
    """--import id=그림 ...: 동그란 그림을 src/avatars 로 들여오고 avatars.json 에 배경색을 적은 뒤 --all 을 돌린다."""
    import json

    list_path = SRC_AVATARS / "avatars.json"
    data = json.loads(list_path.read_text())
    entries = {e["id"]: e for e in data["avatars"]}
    for id_, path in pairs:
        color = import_circle(id_, path)
        e = entries.get(id_)
        if e:
            e["bg"] = color
        else:
            data["avatars"].append({"id": id_, "name": id_, "bg": color})
    list_path.write_text(json.dumps(data, ensure_ascii=False))
    all_avatars()


PHOTO_CELLS = 128  # 프로필 사진 칸 수 (클수록 촘촘하다. 원본 256px 의 2px 이 한 칸). 사이트에서는 64px 의 배수 크기로 보인다
WALK_CELLS = 104  # 마을 캐릭터 그림을 자를 격자 칸 수 (마을에서는 한 칸 = 화면 1px, 고해상도 화면에서는 2px)


def bg_color(bgs, e):
    """후보의 배경: bg 가 배경 후보 id 면 그 색, 아니면 그대로"""
    return next((b["color"] for b in bgs if b["id"] == e.get("bg")), e.get("bg") or "#ececef")


def round_preview(photo, bg, size=144):
    """사이트에서 보이는 모습 그대로: 동그란 배경색 위 캐릭터 (README 용, 144px)"""
    from PIL import ImageDraw
    if bg and not bg.startswith("#"):
        bg = "#ececef"
    c = Image.new("RGBA", photo.size, bg)
    c.alpha_composite(photo.convert("RGBA"))
    c = c.resize((size, size), Image.LANCZOS)
    big = Image.new("L", (size * 4, size * 4))
    ImageDraw.Draw(big).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    c.putalpha(big.resize((size, size), Image.LANCZOS))
    return c


def photo_of(char):
    """프로필 사진: 128칸 픽셀을 2배로 키워 256px 로 저장.
    색을 줄이지 않고 칸마다 가장 많은 실제 색을 써서 선명하게 한다."""
    return photo_cells(char, PHOTO_CELLS, flat=False).resize((PHOTO_CELLS * 2, PHOTO_CELLS * 2), Image.NEAREST)


def photo_cells(char, G=WALK_CELLS, flat=True):
    """투명 캐릭터(256) → 배너처럼 또렷한 G×G 픽셀 그림. flat 이면 색을 18가지 정도로 납작하게 줄인다.
    1) 칸마다 평균 색을 쓰되, 어두운 외곽선이 칸의 20% 이상이면 외곽선 칸으로 칠해 선을 굵고 또렷하게 한다.
    2) 배너처럼 색을 18가지 정도로 납작하게 줄인다 (입·볼처럼 튀는 색은 그대로 둔다).
    3) 외곽선 칸은 모두 같은 진한 색 하나로 칠한다."""
    a = np.array(char.convert("RGBA")).astype(float)
    small = np.array(char.resize((G, G), Image.BOX)).astype(float)
    op = a[..., 3] >= 128
    rgb = a[..., :3]
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    n = a.shape[0] / G
    out = np.zeros((G, G, 4), np.uint8)
    line = np.zeros((G, G), bool)
    for y in range(G):
        for x in range(G):
            ys = slice(int(y * n), int((y + 1) * n))
            xs = slice(int(x * n), int((x + 1) * n))
            o = op[ys, xs]
            if o.mean() < 0.5:
                continue
            blk, l = rgb[ys, xs][o], lum[ys, xs][o]
            dark = l < 90
            if dark.mean() >= (0.2 if flat else 0.5):  # 칸이 굵으면 선을 두껍게, 촘촘하면 원래 굵기대로
                out[y, x, :3] = np.median(blk[dark], 0)
                line[y, x] = True
            else:
                if flat:
                    out[y, x, :3] = small[y, x, :3]
                else:
                    # 칸 안에서 가장 많은 색(비슷한 색끼리 묶어 센다): 평균처럼 섞여 탁해지지 않는다
                    q = (blk // 12).astype(int)
                    key = q[:, 0] * 10000 + q[:, 1] * 100 + q[:, 2]
                    vals, cnt = np.unique(key, return_counts=True)
                    out[y, x, :3] = np.median(blk[key == vals[cnt.argmax()]], 0)
            out[y, x, 3] = 255
    solid = out[..., 3] > 0
    col = out[..., :3].astype(int)
    fill = solid & ~line
    if flat and fill.sum() > 18:
        q = Image.fromarray(col[fill].astype(np.uint8).reshape(1, -1, 3)).quantize(18, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        pal = np.array(q.getpalette()[: 18 * 3]).reshape(-1, 3)
        d = ((col[..., None, :] - pal[None, None]) ** 2).sum(-1)
        near = pal[d.argmin(-1)]
        keep = np.sqrt(d.min(-1)) > 38  # 팔레트와 많이 다른 색(입·볼 등)은 그대로
        col = np.where((fill & ~keep)[..., None], near, col)
    if flat and line.any():
        col[line] = np.percentile(col[line], 30, axis=0).astype(int)
    out[..., :3] = np.clip(col, 0, 255).astype(np.uint8)
    return Image.fromarray(out)


def all_avatars():
    """src/avatars/ 의 투명 캐릭터 그림을 모두 만들고 avatars.json 의 avatars 목록을 폴더에 맞춘다."""
    import json
    import re

    list_path = SRC_AVATARS / "avatars.json"
    data = json.loads(list_path.read_text()) if list_path.exists() else {}
    bgs = data.get("backgrounds", [])
    entries = data.get("avatars", [])
    files = {p.stem: p for p in sorted(SRC_AVATARS.iterdir()) if p.suffix.lower() in (".png", ".webp")}
    bad = [i for i in files if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", i)]
    if bad:
        sys.exit(f"파일 이름은 영문 소문자·숫자·하이픈만: {', '.join(bad)} (예: my-cat.png)")
    entries = [e for e in entries if e.get("id") in files]
    known = {e["id"] for e in entries}
    first_bg = bgs[0]["id"] if bgs else None
    entries += [{"id": i, "name": i, **({"bg": first_bg} if first_bg else {})} for i in files if i not in known]
    for d in (OUT_PHOTO, OUT_SPRITE, OUT_ROUND):
        d.mkdir(parents=True, exist_ok=True)
        for p in d.glob("*.png"):
            if p.stem not in files:
                p.unlink()
    for e in entries:
        char = cutout(Image.open(files[e["id"]]))
        photo = photo_of(char)
        photo.save(OUT_PHOTO / f"{e['id']}.png", optimize=True)
        round_preview(photo, bg_color(bgs, e)).save(OUT_ROUND / f"{e['id']}.png", optimize=True)
        sprite = walker(char, OUT_SPRITE / f"{e['id']}.png")
        if e.get("animal") and not e.get("paws"):
            e["paws"] = fur(sprite)
        print(f"{e['id']}: 걷는 그림 {sprite.width}×{sprite.height}px")
    line = lambda e: "    " + json.dumps(e, ensure_ascii=False)
    list_path.write_text(
        "{\n"
        + '  "backgrounds": [\n' + ",\n".join(map(line, bgs)) + "\n  ],\n"
        + '  "avatars": [\n' + ",\n".join(map(line, entries)) + "\n  ]\n}\n"
    )
    print(f"후보 {len(entries)}개, 배경 {len(bgs)}개 → {list_path.relative_to(ROOT)}")


if __name__ == "__main__":
    args = sys.argv[1:]
    if args == ["--all"]:
        all_avatars()
    elif len(args) > 1 and args[0] == "--import" and all("=" in x for x in args[1:]):
        import_many([x.split("=", 1) for x in args[1:]])
    elif len(args) == 2 and args[0] == "--person":
        person(args[1])
    elif len(args) == 1 and "=" not in args[0]:
        main(args[0])
    elif args and all("=" in x for x in args):
        for x in args:
            id_, path = x.split("=", 1)
            if id_ not in IDS:
                sys.exit(f"모르는 id: {id_} (가능: {', '.join(IDS)})")
            single(id_, path)
    else:
        sys.exit(__doc__)
