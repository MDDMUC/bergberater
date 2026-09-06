# -*- coding: utf-8 -*-
import json
import re
from pathlib import Path

ROOT = Path(r"C:\Users\heyma\bergberater")
ledger = json.loads((ROOT / "inbox/guidebook/ocr-pass2-ledger.json").read_text(encoding="utf-8"))
js = (ROOT / "web/dolomites-conz.js").read_text(encoding="utf-8")

# Collect OCR route hits
hits = []
for e in ledger:
    for r in e.get("routes") or []:
        hits.append(
            {
                "file": e["file"],
                "n": r.get("n"),
                "name": r.get("name"),
                "pages": e.get("pages") or [],
                "kind": e.get("kind"),
                "grades": e.get("grades") or [],
            }
        )

# Unique by normalized name
norm = lambda s: re.sub(r"[^a-z0-9]+", "", (s or "").lower())
seen = {}
for h in hits:
    key = norm(h["name"])
    if len(key) < 4:
        continue
    if key not in seen:
        seen[key] = h
    else:
        # keep one with pages if possible
        if h["pages"] and not seen[key]["pages"]:
            seen[key] = h

print("OCR unique route-like titles:", len(seen))
missing = []
for key, h in sorted(seen.items(), key=lambda kv: (kv[1].get("n") or 999, kv[0])):
    # skip if name fragment appears in JS
    tokens = re.findall(r"[a-z]{4,}", key)
    found = any(t in js.lower() for t in tokens[:2]) if tokens else False
    # stronger: check significant words
    words = re.findall(r"[A-Za-zÄÖÜäöü]{4,}", h["name"])
    found = any(w.lower() in js.lower() for w in words)
    mark = "OK" if found else "MAYBE_NEW"
    if not found:
        missing.append(h)
    print(f"{mark}\t{h.get('n')}\t{h['name']}\tpages={h['pages']}\t{h['file']}")

print("\nMAYBE_NEW count", len(missing))
(ROOT / "inbox/guidebook/pass2-maybe-new.json").write_text(
    json.dumps(missing, ensure_ascii=False, indent=2), encoding="utf-8"
)

# Page ledger summary
with_pages = [e for e in ledger if e.get("pages")]
print("files with page nums", len(with_pages), "/", len(ledger))
