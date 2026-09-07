# -*- coding: utf-8 -*-
"""Rotate (0/180 via OCR) and crop chair margins from Conz guidebook assets."""
from __future__ import annotations

import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image
from rapidocr_onnxruntime import RapidOCR

ROOT = Path(r"C:\Users\heyma\bergberater")
SRC = ROOT / "web" / "assets" / "topos" / "dolomites" / "guidebook" / "conz-new-age"
BACKUP = ROOT / "inbox" / "guidebook" / "conz-assets-pre-crop"
REPORT = ROOT / "inbox" / "guidebook" / "crop-rotate-report.json"

KEYWORDS = (
    "schwierigkeit",
    "lange",
    "zustieg",
    "abstieg",
    "material",
    "verlauf",
    "via",
    "brenta",
    "falzarego",
    "sella",
    "express",
    "rinvii",
    "stand",
    "topo",
)


def row_energy(gray: np.ndarray) -> np.ndarray:
    g = gray.astype(np.float32)
    dy = np.abs(np.diff(g, axis=0))
    e = np.zeros(g.shape[0], dtype=np.float32)
    e[1:] = dy.mean(axis=1)
    e[0] = e[1]
    return e


def content_bbox(im: Image.Image):
    arr = np.asarray(im.convert("L"), dtype=np.float32)
    h, w = arr.shape
    e = row_energy(arr)
    es = np.convolve(e, np.ones(21) / 21, mode="same")
    mid = es[h // 4 : 3 * h // 4]
    thr = max(2.0, float(np.percentile(mid, 30)) * 0.45)
    mean = arr.mean(axis=1)
    content = es > thr
    content &= ~((mean > 200) & (es < thr * 1.2))
    idxs = np.where(content)[0]
    if len(idxs) < 20:
        t = int(h * 0.08)
        b = int(h * 0.92)
        return 0, t, w, b
    top = int(idxs[0])
    bot = int(idxs[-1]) + 1
    while top < h - 50 and mean[top] > 185 and es[top] < thr:
        top += 1
    while bot > top + 50 and mean[bot - 1] > 185 and es[bot - 1] < thr:
        bot -= 1
    # Prefer trimming at least a little chair if edges are still bright/low-energy
    for _ in range(3):
        band = max(8, h // 80)
        if top + band < bot and mean[top : top + band].mean() > 175 and es[top : top + band].mean() < thr * 1.35:
            top += band // 2
        else:
            break
    for _ in range(3):
        band = max(8, h // 80)
        if bot - band > top and mean[bot - band : bot].mean() > 175 and es[bot - band : bot].mean() < thr * 1.35:
            bot -= band // 2
        else:
            break
    ce = np.abs(np.diff(arr, axis=1)).mean(axis=0)
    ce = np.convolve(ce, np.ones(15) / 15, mode="same")
    cthr = max(1.5, float(np.percentile(ce[w // 4 : 3 * w // 4], 30)) * 0.4)
    cidx = np.where(ce > cthr)[0]
    left = int(cidx[0]) if len(cidx) else 0
    right = int(cidx[-1]) + 1 if len(cidx) else w
    cmean = arr.mean(axis=0)
    while left < w - 20 and cmean[left] > 185 and ce[left] < cthr:
        left += 1
    while right > left + 20 and cmean[right - 1] > 185 and ce[right - 1] < cthr:
        right -= 1
    pad = 10
    left = max(0, left - pad)
    top = max(0, top - pad)
    right = min(w, right + pad)
    bot = min(h, bot + pad)
    # safety: never keep less than 35% of area
    if (right - left) * (bot - top) < 0.35 * w * h:
        return int(w * 0.02), int(h * 0.06), int(w * 0.98), int(h * 0.94)
    return left, top, right, bot


def ocr_score(ocr: RapidOCR, im: Image.Image) -> tuple[float, int, str]:
    tmp = SRC / "__orient_probe.jpg"
    probe = im.copy()
    probe.thumbnail((850, 1700))
    probe.save(tmp, quality=78)
    try:
        result, _ = ocr(str(tmp))
    except Exception:
        return 0.0, 0, ""
    finally:
        if tmp.exists():
            try:
                tmp.unlink()
            except OSError:
                pass
    if not result:
        return 0.0, 0, ""
    texts = " ".join(x[1] for x in result)
    conf = sum(float(x[2]) for x in result if len(x) > 2) / max(1, len(result))
    keys = sum(1 for k in KEYWORDS if k in texts.lower())
    # bonus for digit density (grades, pitch lengths)
    digits = sum(ch.isdigit() for ch in texts)
    score = conf + keys * 1.2 + min(8, digits) * 0.05 + min(40, len(result)) * 0.02
    return score, len(result), texts[:120]


def chair_heuristic_needs_180(im: Image.Image) -> bool | None:
    """If OCR is weak: chair (bright/low-energy) on top often means upside-down."""
    arr = np.asarray(im.convert("L"), dtype=np.float32)
    h, w = arr.shape
    band = max(40, h // 12)
    top = arr[:band]
    bot = arr[-band:]
    e = row_energy(arr)
    et = float(e[:band].mean())
    eb = float(e[-band:].mean())
    mt = float(top.mean())
    mb = float(bot.mean())
    # bright low-energy top + darker/more structured bottom → likely upside down
    if mt > mb + 25 and et + 1.5 < eb:
        return True
    # bright low-energy bottom + structured top → likely upright
    if mb > mt + 25 and eb + 1.5 < et:
        return False
    return None


def choose_rotation(ocr: RapidOCR, im: Image.Image, name: str) -> tuple[int, dict]:
    s0, n0, t0 = ocr_score(ocr, im)
    s180, n180, t180 = ocr_score(ocr, im.rotate(180, expand=True))
    info = {"s0": round(s0, 3), "s180": round(s180, 3), "n0": n0, "n180": n180, "t0": t0, "t180": t180}
    # clear OCR winner
    if max(s0, s180) >= 1.5 and abs(s0 - s180) >= 0.15:
        rot = 0 if s0 >= s180 else 180
        info["method"] = "ocr"
        return rot, info
    if max(s0, s180) >= 1.5:
        rot = 0 if s0 >= s180 else 180
        info["method"] = "ocr-close"
        return rot, info
    heur = chair_heuristic_needs_180(im)
    if heur is True:
        info["method"] = "chair-heuristic-180"
        return 180, info
    if heur is False:
        info["method"] = "chair-heuristic-0"
        return 0, info
    # wall/topo with almost no text: slight OCR lean, else 0
    if s180 > s0:
        info["method"] = "ocr-weak-180"
        return 180, info
    info["method"] = "default-0"
    return 0, info


def process_one(ocr: RapidOCR, path: Path) -> dict:
    im = Image.open(path).convert("RGB")
    w0, h0 = im.size
    rot, orient = choose_rotation(ocr, im, path.name)
    if rot == 180:
        im = im.rotate(180, expand=True)
    l, t, r, b = content_bbox(im)
    cropped = im.crop((l, t, r, b))
    # keep reasonable JPEG size
    cropped.save(path, quality=90, optimize=True)
    return {
        "file": path.name,
        "src": [w0, h0],
        "rot": rot,
        "crop": [l, t, r, b],
        "out": list(cropped.size),
        "orient": orient,
    }


def main():
    BACKUP.mkdir(parents=True, exist_ok=True)
    files = sorted(SRC.glob("*.jpg"))
    files = [f for f in files if not f.name.startswith("__")]
    print(f"files={len(files)} backup={BACKUP}", flush=True)
    ocr = RapidOCR()
    report = []
    for i, path in enumerate(files, 1):
        dest = BACKUP / path.name
        if not dest.exists():
            shutil.copy2(path, dest)
        print(f"[{i}/{len(files)}] {path.name}", flush=True)
        try:
            rec = process_one(ocr, path)
        except Exception as e:
            rec = {"file": path.name, "error": str(e)}
            print("  ERROR", e, flush=True)
        report.append(rec)
        if i % 10 == 0:
            REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    rotated = sum(1 for r in report if r.get("rot") == 180)
    errors = sum(1 for r in report if "error" in r)
    print(f"DONE rotated180={rotated} errors={errors} report={REPORT}", flush=True)


if __name__ == "__main__":
    main()
