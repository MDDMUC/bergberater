# -*- coding: utf-8 -*-
"""Audit that Conz-touched app media paths stay inside the guidebook folder."""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

ROOT = Path(r"C:\Users\heyma\BERGBERATER")
WEB = ROOT / "web"
GUIDE_PREFIX = "assets/topos/dolomites/guidebook/conz-new-age/"
GUIDE_DIR = WEB / "assets" / "topos" / "dolomites" / "guidebook" / "conz-new-age"


def load_via_node() -> dict:
    script = r"""
global.window=global;
const fs=require('fs');
for (const f of ['dolomites.js','dolomites-more.js','dolomites-sport.js','dolomites-conz.js','conz-guidebook-pages.js']) {
  eval(fs.readFileSync('web/'+f,'utf8'));
}
const GUIDE='assets/topos/dolomites/guidebook/conz-new-age/';
const routes=window.DOLOMITES_ROUTES||[];
const out={routes:[], book:(window.CONZ_GUIDEBOOK&&window.CONZ_GUIDEBOOK.pages)||[]};
for (const r of routes) {
  const media=[r.topoImg,r.wallImg,r.conzTextImg,...(r.photos||[])].filter(Boolean);
  const isConz = r.sourceBook==='conz-dolomiti-new-age' || String(r.id).startsWith('conz-') ||
    media.some(s => String(s).includes('conz-new-age'));
  if (!isConz) continue;
  out.routes.push({
    id: r.id,
    sourceBook: r.sourceBook||'',
    topoImg: r.topoImg||'',
    wallImg: r.wallImg||'',
    conzTextImg: r.conzTextImg||'',
    photos: r.photos||[]
  });
}
process.stdout.write(JSON.stringify(out));
"""
    proc = subprocess.run(
        ["node", "-e", script],
        cwd=ROOT,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    if proc.returncode != 0:
        raise SystemExit(proc.stderr or proc.stdout)
    return json.loads(proc.stdout)


def is_inside_guide(src: str) -> bool:
    if not src:
        return True
    s = src.replace("\\", "/")
    if re.match(r"https?://", s, re.I):
        return False
    return GUIDE_PREFIX in s


def exists(src: str) -> bool:
    if not src or re.match(r"https?://", src, re.I):
        return False
    return (WEB / src.replace("/", "\\")).exists() if "\\" not in src else (WEB / Path(src)).exists()


def main() -> None:
    data = load_via_node()
    outside = []
    missing = []
    for r in data["routes"]:
        fields = {
            "topoImg": r["topoImg"],
            "wallImg": r["wallImg"],
            "conzTextImg": r["conzTextImg"],
        }
        for kind, src in fields.items():
            if not src:
                continue
            if not is_inside_guide(src):
                outside.append({"id": r["id"], "kind": kind, "src": src})
            elif not exists(src):
                missing.append({"id": r["id"], "kind": kind, "src": src})
        for src in r["photos"]:
            if not src:
                continue
            if not is_inside_guide(src):
                outside.append({"id": r["id"], "kind": "photos", "src": src})
            elif not exists(src):
                missing.append({"id": r["id"], "kind": "photos", "src": src})

    book_outside = []
    book_missing = []
    for i, p in enumerate(data["book"], 1):
        src = p.get("src") or ""
        if not is_inside_guide(src):
            book_outside.append({"page": i, "src": src})
        elif not exists(src):
            book_missing.append({"page": i, "src": src})

    disk = sorted(
        p.name
        for p in GUIDE_DIR.glob("*.jpg")
        if not p.name.startswith(("__", "_chk", "_v", "_sync", "_fix"))
    )

    report = {
        "conz_routes": len(data["routes"]),
        "book_pages": len(data["book"]),
        "disk_jpgs": len(disk),
        "route_outside": outside,
        "route_missing": missing,
        "book_outside": book_outside,
        "book_missing": book_missing,
    }
    out = ROOT / "inbox" / "guidebook" / "conz-media-path-audit.json"
    out.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"conz_routes={report['conz_routes']} book_pages={report['book_pages']} disk_jpgs={report['disk_jpgs']}")
    print(f"route_outside={len(outside)} route_missing={len(missing)}")
    print(f"book_outside={len(book_outside)} book_missing={len(book_missing)}")
    for row in outside[:40]:
        print("OUT", row["id"], row["kind"], row["src"][:120])
    for row in missing[:20]:
        print("MISS", row["id"], row["kind"], row["src"])
    print("report", out)


if __name__ == "__main__":
    main()
