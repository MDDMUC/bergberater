# -*- coding: utf-8 -*-
"""Force shared shoot plates to identical bytes.

When several route assets map to the same phone shoot, they should be the same
photograph. Orientation fixes sometimes diverged sibling copies — this picks a
canonical file per (shoot, role) and copies it onto every sibling.
"""
from __future__ import annotations

import hashlib
import re
import shutil
from collections import defaultdict
from pathlib import Path

ROOT = Path(r"C:\Users\heyma\BERGBERATER")
BUILD = ROOT / "inbox" / "guidebook" / "build_conz_import.py"
ASSETS = ROOT / "web" / "assets" / "topos" / "dolomites" / "guidebook" / "conz-new-age"

ROLE_RANK = {"sector": 0, "text": 1, "topo": 2, "wall": 3}


def load_groups() -> dict[tuple[str, str], list[str]]:
    """(shoot, role) -> [asset filenames]."""
    text = BUILD.read_text(encoding="utf-8")
    groups: dict[tuple[str, str], list[str]] = defaultdict(list)
    extras = {
        ("20260906_153341.jpg", "sector"): ["_sector-corna-rossa-wall.jpg"],
        ("20260906_154153.jpg", "sector"): ["_sector-sella-wall-overview.jpg"],
    }
    for key, assets in extras.items():
        groups[key].extend(assets)

    for m in re.finditer(
        r'dict\(\s*slug="([^"]+)"[\s\S]*?(?=dict\(slug=|\n\]\n)',
        text,
    ):
        block = m.group(0)
        slug = m.group(1)

        def grab(key: str) -> str:
            mm = re.search(rf'{key}="([^"]*)"', block)
            return mm.group(1) if mm else ""

        for role, key in (("text", "text"), ("topo", "topo"), ("wall", "wallp")):
            shoot = grab(key)
            if not shoot:
                continue
            groups[(shoot, role)].append(f"{slug}-{role}.jpg")
    return groups


def file_hash(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    groups = load_groups()
    synced = 0
    for (shoot, role), assets in sorted(groups.items()):
        paths = [ASSETS / a for a in assets if (ASSETS / a).exists()]
        if len(paths) < 2:
            continue
        hashes = {p.name: file_hash(p) for p in paths}
        if len(set(hashes.values())) == 1:
            continue
        # Prefer sector filename if present, else first by name for stability
        paths_sorted = sorted(
            paths,
            key=lambda p: (
                0 if p.name.startswith("_sector-") else 1,
                ROLE_RANK.get(role, 9),
                p.name,
            ),
        )
        # Prefer the largest file among upright-looking siblings as canonical
        # (orientation-divergent copies often differ only by rotate; same size
        # roughly). Use max size then first name.
        canon = max(paths_sorted, key=lambda p: (p.stat().st_size, p.name.startswith("_sector-"), p.name))
        # Prefer sector explicitly
        for p in paths_sorted:
            if p.name.startswith("_sector-"):
                canon = p
                break
        print(f"SYNC shoot={shoot} role={role} canon={canon.name}")
        for p in paths:
            if p == canon:
                continue
            if file_hash(p) == file_hash(canon):
                continue
            shutil.copy2(canon, p)
            synced += 1
            print(f"  <- {p.name}")
    print(f"DONE synced_files={synced}")


if __name__ == "__main__":
    main()
