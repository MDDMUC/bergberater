# -*- coding: utf-8 -*-
"""Full RapidOCR pass over Conz JPGs for page numbers + route titles."""
from __future__ import annotations

import io
import json
import os
import re
from pathlib import Path

from PIL import Image
from rapidocr_onnxruntime import RapidOCR

ROOT = Path(r"C:\Users\heyma\bergberater\inbox\guidebook")
JPG = ROOT / "conz-new-age-jpg"
OUT_TXT = ROOT / "ocr-pass2-all.txt"
OUT_JSON = ROOT / "ocr-pass2-ledger.json"
FILELIST = ROOT / "filelist.txt"

ocr = RapidOCR()

ROUTE_LINE = re.compile(
    r"(?i)(?:^|\n)\s*(\d{1,3})\.\s*([A-ZÄÖÜÀÈÉÌÒÙ0-9][A-Za-zÄÖÜäöüàèéìòù0-9 ''`´\-–—/+&]{2,50})"
)
PAGE_RE = re.compile(r"(?i)\b(?:page|seite|pag\.?|p\.)\s*(\d{1,3})\b")
BARE_PAGE = re.compile(r"(?m)^\s*(\d{2,3})\s*$")
GRADE_RE = re.compile(r"(?i)Schwierigkeit\s*:\s*([^\n]+)")
LEN_RE = re.compile(r"(?i)Lange\s*:\s*([^\n]+)")


def ocr_file(path: Path, max_side: int = 1600):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    scale = min(1.0, max_side / max(w, h))
    if scale < 1.0:
        im = im.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)
    # also try upside-down if sparse
    tmp = str(path) + ".__p2.jpg"
    im.save(tmp, quality=88)
    try:
        result, _ = ocr(tmp)
    finally:
        try:
            os.remove(tmp)
        except OSError:
            pass
    lines = [row[1] for row in (result or []) if row and row[1]]
    text = "\n".join(lines)
    if len(text) < 40:
        # rotate 180 and retry
        im2 = im.rotate(180, expand=True)
        tmp2 = str(path) + ".__p2r.jpg"
        im2.save(tmp2, quality=88)
        try:
            result2, _ = ocr(tmp2)
        finally:
            try:
                os.remove(tmp2)
            except OSError:
                pass
        lines2 = [row[1] for row in (result2 or []) if row and row[1]]
        if len("\n".join(lines2)) > len(text):
            lines = lines2
            text = "\n".join(lines2)
    return text, lines


def guess_kind(text: str, lines: list[str]) -> str:
    t = text.lower()
    if "schwierigkeit" in t or "lange:" in t or "zustieg" in t:
        return "route_text"
    if re.search(r"\b\d{1,2}\s*m\b", t) and ("sl" in t or re.search(r"\b[4567][abc]?\+?\b", t)):
        # topo-ish pitch labels
        if "schwierigkeit" not in t and "zustieg" not in t:
            return "topo_or_wall"
    if "zugang" in t or "brentagruppe" in t and "corna" in t:
        return "area_intro"
    if len(text) < 30:
        return "photo_sparse"
    return "other"


def extract_pages(text: str, lines: list[str]):
    pages = set()
    for m in PAGE_RE.finditer(text):
        pages.add(int(m.group(1)))
    # bare 2–3 digit lines near end often page numbers in this book
    for line in lines[-8:]:
        m = BARE_PAGE.match(line.strip())
        if m:
            n = int(m.group(1))
            if 10 <= n <= 320:
                pages.add(n)
    return sorted(pages)


def extract_routes(text: str):
    found = []
    for m in ROUTE_LINE.finditer(text):
        num, name = m.group(1), m.group(2).strip(" .-")
        if len(name) < 3:
            continue
        skip = {"MATERIAL", "SCHWIERIGKEIT", "LANGE", "ZUSTIEG", "ABSTIEG", "VERLAUF", "BRENTAGRUPPE"}
        if name.upper() in skip:
            continue
        found.append({"n": int(num), "name": name})
    grades = GRADE_RE.findall(text)
    lengths = LEN_RE.findall(text)
    return found, grades, lengths


def main():
    names = [ln.strip() for ln in FILELIST.read_text(encoding="utf-8-sig").splitlines() if ln.strip()]
    ledger = []
    done = {}
    if OUT_JSON.exists():
        try:
            prev = json.loads(OUT_JSON.read_text(encoding="utf-8"))
            done = {x["file"]: x for x in prev}
        except Exception:
            done = {}

    with OUT_TXT.open("a" if done else "w", encoding="utf-8") as tf:
        if not done:
            tf.write("# Conz OCR pass2 full\n")
        for i, name in enumerate(names, 1):
            if name in done and done[name].get("text"):
                print(f"skip {i}/{len(names)} {name}", flush=True)
                ledger.append(done[name])
                continue
            path = JPG / name
            print(f"OCR {i}/{len(names)} {name}", flush=True)
            try:
                text, lines = ocr_file(path)
            except Exception as e:
                text, lines = f"ERROR: {e}", []
            routes, grades, lengths = extract_routes(text)
            pages = extract_pages(text, lines)
            kind = guess_kind(text, lines)
            entry = {
                "file": name,
                "kind": kind,
                "pages": pages,
                "routes": routes,
                "grades": grades[:4],
                "lengths": lengths[:4],
                "text": text[:2500],
            }
            ledger.append(entry)
            tf.write(f"\n===== {name} =====\n")
            tf.write(f"kind={kind} pages={pages}\n")
            for r in routes:
                tf.write(f"ROUTE {r['n']}. {r['name']}\n")
            for g in grades[:3]:
                tf.write(f"GRADE {g}\n")
            for L in lengths[:3]:
                tf.write(f"LEN {L}\n")
            tf.write(text[:2000] + "\n")
            tf.flush()
            # checkpoint
            OUT_JSON.write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8")

    OUT_JSON.write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8")
    print("DONE", len(ledger), flush=True)


if __name__ == "__main__":
    main()
