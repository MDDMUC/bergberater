# -*- coding: utf-8 -*-
"""Re-audit Conz guidebook assets; rotate 180° when OCR prefers that orientation."""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from rapidocr_onnxruntime import RapidOCR

ROOT = Path(r"C:\Users\heyma\BERGBERATER")
SRC = ROOT / "web" / "assets" / "topos" / "dolomites" / "guidebook" / "conz-new-age"
REPORT = ROOT / "inbox" / "guidebook" / "reorient-report.json"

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
    "erste",
    "begehung",
    "obbl",
    "pitch",
    "seill",
    "schutz",
    "absicherung",
)


def row_energy(gray: np.ndarray) -> np.ndarray:
    g = gray.astype(np.float32)
    dy = np.abs(np.diff(g, axis=0))
    e = np.zeros(g.shape[0], dtype=np.float32)
    e[1:] = dy.mean(axis=1)
    e[0] = e[1]
    return e


def chair_heuristic_needs_180(im: Image.Image) -> bool | None:
    arr = np.asarray(im.convert("L"), dtype=np.float32)
    h = arr.shape[0]
    band = max(40, h // 12)
    top = arr[:band]
    bot = arr[-band:]
    e = row_energy(arr)
    et = float(e[:band].mean())
    eb = float(e[-band:].mean())
    mt = float(top.mean())
    mb = float(bot.mean())
    if mt > mb + 20 and et + 1.2 < eb:
        return True
    if mb > mt + 20 and eb + 1.2 < et:
        return False
    return None


def ocr_score(ocr: RapidOCR, im: Image.Image, tmp: Path) -> tuple[float, int, str]:
    probe = im.copy()
    probe.thumbnail((900, 1800))
    probe.save(tmp, quality=80)
    try:
        result, _ = ocr(str(tmp))
    except Exception:
        return 0.0, 0, ""
    if not result:
        return 0.0, 0, ""
    texts = " ".join(x[1] for x in result)
    conf = sum(float(x[2]) for x in result if len(x) > 2) / max(1, len(result))
    keys = sum(1 for k in KEYWORDS if k in texts.lower())
    digits = sum(ch.isdigit() for ch in texts)
    score = conf + keys * 1.25 + min(10, digits) * 0.06 + min(50, len(result)) * 0.025
    return score, len(result), texts[:140]


def decide(ocr: RapidOCR, im: Image.Image, name: str, tmp: Path) -> tuple[bool, dict]:
    """Return (needs_rotate_180, info)."""
    s0, n0, t0 = ocr_score(ocr, im, tmp)
    s180, n180, t180 = ocr_score(ocr, im.rotate(180, expand=True), tmp)
    info = {
        "s0": round(s0, 3),
        "s180": round(s180, 3),
        "n0": n0,
        "n180": n180,
        "t0": t0,
        "t180": t180,
    }
    strong = max(s0, s180) >= 1.5
    delta = abs(s0 - s180)
    # Clear OCR winner only — tiny score noise must not flip pages
    if strong and delta >= 0.35:
        need = s180 > s0
        info["method"] = "ocr"
        info["need180"] = need
        return need, info
    if strong and delta >= 0.2 and n180 >= n0 + 3 and s180 > s0:
        info["method"] = "ocr-boxes"
        info["need180"] = True
        return True, info

    heur = chair_heuristic_needs_180(im)
    if heur is True:
        info["method"] = "chair-180"
        info["need180"] = True
        return True, info
    if heur is False:
        info["method"] = "chair-0"
        info["need180"] = False
        return False, info

    # Weak OCR on drawings: need a real lean, not 0.001 noise
    is_drawing = name.endswith("-topo.jpg") or name.endswith("-wall.jpg") or name.startswith("_sector-")
    if s180 > s0 + 0.25:
        info["method"] = "ocr-weak-180"
        info["need180"] = True
        return True, info
    if is_drawing and s180 > s0 + 0.1 and n180 >= max(2, n0 + 1):
        info["method"] = "drawing-lean-180"
        info["need180"] = True
        return True, info
    info["method"] = "keep"
    info["need180"] = False
    return False, info


def main() -> int:
    files = sorted(p for p in SRC.glob("*.jpg") if not p.name.startswith("__") and not p.name.startswith("_check") and not p.name.startswith("_v-") and not p.name.startswith("_verify"))
    print(f"files={len(files)} src={SRC}", flush=True)
    ocr = RapidOCR()
    tmp = SRC / "__orient_probe.jpg"
    report = []
    flipped = 0
    for i, path in enumerate(files, 1):
        print(f"[{i}/{len(files)}] {path.name}", flush=True)
        try:
            im = Image.open(path).convert("RGB")
            need, info = decide(ocr, im, path.name, tmp)
            rec = {"file": path.name, "flipped": need, **info}
            if need:
                im.rotate(180, expand=True).save(path, quality=90, optimize=True)
                flipped += 1
                print(f"  FLIP 180 method={info['method']} s0={info['s0']} s180={info['s180']}", flush=True)
            else:
                print(f"  keep method={info['method']} s0={info['s0']} s180={info['s180']}", flush=True)
        except Exception as e:
            rec = {"file": path.name, "error": str(e)}
            print(f"  ERROR {e}", flush=True)
        report.append(rec)
        if i % 15 == 0:
            REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    if tmp.exists():
        try:
            tmp.unlink()
        except OSError:
            pass
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    errors = sum(1 for r in report if "error" in r)
    print(f"DONE flipped={flipped} errors={errors} report={REPORT}", flush=True)
    return 0 if errors == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
