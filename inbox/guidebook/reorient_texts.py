# -*- coding: utf-8 -*-
"""Strict OCR reorient for Conz *-text.jpg pages only."""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image
from rapidocr_onnxruntime import RapidOCR

sys.path.insert(0, str(Path(__file__).resolve().parent))
import reorient_guidebook as r

SRC = Path(r"C:\Users\heyma\BERGBERATER\web\assets\topos\dolomites\guidebook\conz-new-age")


def main() -> int:
    ocr = RapidOCR()
    tmp = SRC / "__orient_probe.jpg"
    texts = sorted(SRC.glob("*-text.jpg"))
    flipped: list[str] = []
    for i, path in enumerate(texts, 1):
        im = Image.open(path).convert("RGB")
        need, info = r.decide(ocr, im, path.name, tmp)
        if (
            not need
            and info.get("s180", 0) > info.get("s0", 0) + 0.35
            and info.get("n180", 0) >= 5
        ):
            need = True
            info["method"] = "text-ocr-delta"
        status = "FLIP" if need else "keep"
        print(
            f"[{i}/{len(texts)}] {path.name} {status} {info['method']} "
            f"{info['s0']}->{info['s180']}",
            flush=True,
        )
        if need:
            im.rotate(180, expand=True).save(path, quality=90, optimize=True)
            flipped.append(path.name)
    if tmp.exists():
        try:
            tmp.unlink()
        except OSError:
            pass
    print(f"TEXT_FLIPPED {len(flipped)}", flush=True)
    for name in flipped:
        print(f"  {name}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
