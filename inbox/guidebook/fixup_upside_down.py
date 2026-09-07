# -*- coding: utf-8 -*-
"""Second pass: flip images that still have chair/bright margin at the top."""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image

import fix_guidebook_images as fix

SRC = Path(r"C:\Users\heyma\bergberater\web\assets\topos\dolomites\guidebook\conz-new-age")
BACKUP = Path(r"C:\Users\heyma\bergberater\inbox\guidebook\conz-assets-pre-crop")
REPORT = Path(r"C:\Users\heyma\bergberater\inbox\guidebook\crop-fixup-report.json")


def still_upside_down(im: Image.Image) -> bool:
    arr = np.asarray(im.convert("L"), dtype=np.float32)
    h, w = arr.shape
    band = max(30, h // 14)
    top = arr[:band]
    bot = arr[-band:]
    e = fix.row_energy(arr)
    et = float(e[:band].mean())
    eb = float(e[-band:].mean())
    mt = float(top.mean())
    mb = float(bot.mean())
    # chair / empty bright band on top, more structure below
    if mt > 165 and mt > mb + 12 and et + 0.8 < eb:
        return True
    # very bright top strip vs darker content below
    if mt > 190 and mb < 160 and et < eb:
        return True
    return False


def main():
    files = sorted(SRC.glob("*.jpg"))
    files = [f for f in files if not f.name.startswith("__")]
    out = []
    for i, path in enumerate(files, 1):
        im = Image.open(path).convert("RGB")
        bad = still_upside_down(im)
        if not bad:
            continue
        print(f"FIX [{i}] {path.name}", flush=True)
        # Prefer reprocessing from backup so crop is clean after rotate
        src = BACKUP / path.name
        base = Image.open(src).convert("RGB") if src.exists() else im.rotate(180, expand=True)
        # Determine correct orientation from backup using chair + previous report lean
        # Force: if current (already processed) looked upside down, backup likely needs 180
        # relative to what we previously chose. Safer: try both crops on backup and pick
        # the orientation whose TOP is less chair-like.
        cand = {}
        for rot in (0, 180):
            x = base if rot == 0 else base.rotate(180, expand=True)
            l, t, r, b = fix.content_bbox(x)
            cropped = x.crop((l, t, r, b))
            cand[rot] = (cropped, still_upside_down(cropped), (l, t, r, b))
        # pick orientation that is NOT upside down; if both, pick lower top brightness
        best = None
        for rot, (cropped, upside, box) in cand.items():
            score = 0 if not upside else 10
            arr = np.asarray(cropped.convert("L"), dtype=np.float32)
            score += float(arr[: max(20, arr.shape[0] // 14)].mean()) / 50.0
            if best is None or score < best[0]:
                best = (score, rot, cropped, box, upside)
        _, rot, cropped, box, upside = best
        cropped.save(path, quality=90, optimize=True)
        out.append({"file": path.name, "rot": rot, "crop": list(box), "still_bad": upside})
    REPORT.write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(f"DONE fixed={len(out)} still_bad={sum(1 for x in out if x['still_bad'])}", flush=True)


if __name__ == "__main__":
    main()
