# -*- coding: utf-8 -*-
"""Build shoot-ordered Conz guidebook page list for the flip viewer.

One unique photograph → one book page. Shared wall/text/topo plates that were
copied under many route filenames are collapsed by content hash.
"""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

ROOT = Path(r"C:\Users\heyma\BERGBERATER")
BUILD = ROOT / "inbox" / "guidebook" / "build_conz_import.py"
FILELIST = ROOT / "inbox" / "guidebook" / "filelist.txt"
LEDGER = ROOT / "inbox" / "guidebook" / "ocr-pass2-ledger.json"
ASSETS = ROOT / "web" / "assets" / "topos" / "dolomites" / "guidebook" / "conz-new-age"
OUT_JS = ROOT / "web" / "conz-guidebook-pages.js"
PREFIX = "assets/topos/dolomites/guidebook/conz-new-age"

ROLE_RANK = {"text": 0, "topo": 1, "wall": 2, "sector": 3, "extra": 9}


def file_hash(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def load_source_map():
    """Map source shoot filename -> list of (asset_name, label, role)."""
    text = BUILD.read_text(encoding="utf-8")
    extras = {
        "20260906_153241.jpg": [("_sector-brenta-index.jpg", "Brenta · sector index", "sector")],
        "20260906_153249.jpg": [("_sector-brenta-map.jpg", "Brenta · overview map", "sector")],
        "20260906_153335.jpg": [("_sector-corna-rossa-intro.jpg", "Corna Rossa · intro", "sector")],
        "20260906_153341.jpg": [("_sector-corna-rossa-wall.jpg", "Corna Rossa · wall overview", "sector")],
        "20260906_154547.jpg": [("_sector-falzarego-map.jpg", "Falzarego · area map", "sector")],
        "20260906_154153.jpg": [("_sector-sella-wall-overview.jpg", "Sella · wall overview", "sector")],
    }
    mapping = {k: list(v) for k, v in extras.items()}

    for m in re.finditer(
        r'dict\(\s*slug="([^"]+)"[\s\S]*?(?=dict\(slug=|\n\]\n)',
        text,
    ):
        block = m.group(0)
        slug = m.group(1)

        def grab(key: str) -> str:
            mm = re.search(rf'{key}="([^"]*)"', block)
            return mm.group(1) if mm else ""

        name = grab("name") or slug
        wall = grab("wall")
        page = grab("page")
        for role, key in (("text", "text"), ("topo", "topo"), ("wall", "wallp")):
            src = grab(key)
            if not src:
                continue
            asset = f"{slug}-{role}.jpg"
            if role == "text":
                label = f"{name}"
                if wall:
                    label += f" · {wall}"
                if page and page not in ("None", ""):
                    label += f" · p.{page}"
                label += " · text"
            elif role == "topo":
                label = f"{name} · topo"
            else:
                label = f"{name} · wall"
            mapping.setdefault(src, []).append((asset, label, role))
    return mapping


def pick_label(candidates: list[tuple[str, str, str]]) -> tuple[str, str, str]:
    """Prefer sector overview label; otherwise keep the first route label and note siblings."""
    candidates = sorted(candidates, key=lambda x: ROLE_RANK.get(x[2], 9))
    sector = [c for c in candidates if c[2] == "sector"]
    if sector:
        return sector[0]
    best = candidates[0]
    if len(candidates) == 1:
        return best
    # Shared plate across routes — name the shared content, not one random sibling
    names = []
    for asset, label, role in candidates:
        # "Via X · wall" / "Via X · topo" / "Via X · Wall · text"
        base = label
        for suffix in (" · text", " · topo", " · wall"):
            if base.endswith(suffix):
                base = base[: -len(suffix)]
                break
        # drop wall/page tail for text labels: "Name · Wall · p.N"
        if " · p." in base:
            base = base.split(" · p.")[0]
        # keep route name before first " · " when present
        route = base.split(" · ")[0].strip()
        if route and route not in names:
            names.append(route)
    role = best[2]
    if len(names) <= 1:
        return best
    if len(names) <= 3:
        joined = " / ".join(names)
    else:
        joined = f"{names[0]} / {names[1]} +{len(names) - 2} more"
    return (best[0], f"{joined} · shared {role}", role)


def main():
    filelist = [
        ln.strip()
        for ln in FILELIST.read_text(encoding="utf-8-sig").splitlines()
        if ln.strip()
    ]
    ledger = {}
    if LEDGER.exists():
        for e in json.loads(LEDGER.read_text(encoding="utf-8")):
            ledger[e["file"]] = e

    src_map = load_source_map()
    pages = []
    seen_assets: set[str] = set()
    seen_hashes: set[str] = set()
    seen_shoots: set[str] = set()
    missing: list[str] = []
    collapsed = 0

    # Group candidates by content hash while walking shoot order.
    # Also collapse near-duplicates that share the same phone shoot
    # (same page photographed once, copied under many route filenames).
    pending_by_hash: dict[str, list[tuple[str, str, str, str, int | None]]] = {}
    hash_order: list[str] = []
    shoot_to_hash: dict[str, str] = {}

    def consider(asset: str, label: str, role: str, shoot: str, page_no):
        nonlocal collapsed
        path = ASSETS / asset
        if not path.exists():
            missing.append(asset)
            return
        if asset in seen_assets:
            return
        seen_assets.add(asset)
        digest = file_hash(path)
        # Shared wall overviews: one phone shoot often copied under many route
        # filenames (and slight crop variants). Collapse wall/sector only.
        # Do NOT collapse text/topo by shoot — siblings can be different pages
        # wrongly tagged with the same shoot id.
        if (
            role in ("wall", "sector")
            and shoot
            and shoot in shoot_to_hash
            and shoot_to_hash[shoot] != digest
        ):
            collapsed += 1
            digest = shoot_to_hash[shoot]
            pending_by_hash[digest].append((asset, label, role, shoot, page_no))
            return
        if digest not in pending_by_hash:
            pending_by_hash[digest] = []
            hash_order.append(digest)
            if role in ("wall", "sector") and shoot:
                shoot_to_hash[shoot] = digest
        else:
            collapsed += 1
        pending_by_hash[digest].append((asset, label, role, shoot, page_no))

    for src in filelist:
        entries = src_map.get(src) or []
        if not entries:
            continue
        pages_info = (ledger.get(src) or {}).get("pages") or []
        page_no = pages_info[0] if pages_info else None
        # Put sector extras first for nicer shared labels when hash-collapsing
        entries = sorted(entries, key=lambda x: (0 if x[2] == "sector" else 1, ROLE_RANK.get(x[2], 9)))
        for asset, label, role in entries:
            consider(asset, label, role, src, page_no)

    for path in sorted(ASSETS.glob("*.jpg")):
        if (
            path.name.startswith("__")
            or path.name.startswith("_chk")
            or path.name.startswith("_v-")
            or path.name.startswith("_verify")
            or path.name.startswith("_sync_")
        ):
            continue
        if path.name in seen_assets:
            continue
        consider(path.name, path.stem.replace("-", " "), "extra", "", None)

    for digest in hash_order:
        group = pending_by_hash[digest]
        cands = [(a, lab, role) for a, lab, role, _shoot, _page in group]
        asset, label, role = pick_label(cands)
        chosen = next(g for g in group if g[0] == asset)
        shoot = chosen[3]
        page_no = chosen[4]
        if digest in seen_hashes:
            continue
        # One wall/sector plate per shoot (near-duplicate crops)
        if role in ("wall", "sector") and shoot and shoot in seen_shoots:
            collapsed += 1
            continue
        seen_hashes.add(digest)
        if role in ("wall", "sector") and shoot:
            seen_shoots.add(shoot)
        pages.append(
            {
                "src": f"{PREFIX}/{asset}",
                "label": label,
                "role": role,
                "page": page_no,
                "shoot": shoot,
            }
        )

    lines = [
        "/* Conz Dolomiti New Age — flip-through page order (shoot order).",
        "   Generated by inbox/guidebook/build_guidebook_pages.py",
        "   Deduped by image content hash (shared plates appear once). */",
        "window.CONZ_GUIDEBOOK = window.CONZ_GUIDEBOOK || {};",
        'window.CONZ_GUIDEBOOK.title = "Dolomiti New Age";',
        'window.CONZ_GUIDEBOOK.author = "Alessio Conz / Versante Sud (2020)";',
        f"window.CONZ_GUIDEBOOK.pages = {json.dumps(pages, ensure_ascii=False, indent=2)};",
        "",
    ]
    # Hard guarantee: every book src stays inside the Conz guidebook folder
    bad = [p for p in pages if not str(p.get("src", "")).startswith(PREFIX + "/")]
    if bad:
        raise SystemExit(f"book pages outside guidebook folder: {bad[:5]}")

    OUT_JS.write_text("\n".join(lines), encoding="utf-8")
    print(
        f"wrote {OUT_JS} pages={len(pages)} unique_hashes={len(seen_hashes)} "
        f"collapsed={collapsed} missing={len(missing)}"
    )
    if missing[:10]:
        print("missing sample", missing[:10])


if __name__ == "__main__":
    main()

