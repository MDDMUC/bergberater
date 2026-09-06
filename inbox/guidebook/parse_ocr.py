# -*- coding: utf-8 -*-
import re
import pathlib

root = pathlib.Path(__file__).parent
files = [
    "ocr-batch-01.txt",
    "_ocr_batch02.txt",
    "_ocr_batch04.txt",
    "_ocr_batch04b.txt",
    "_ocr_batch04c.txt",
]

route_header = re.compile(
    r"(?m)^(?:\d+\.\s*)([A-ZÄÖÜ0-9][^\n]{2,60}?)\s*(?:\(([A-ZÄÖÜ/]+)\))?\s*$"
)
grade_re = re.compile(r"Schwierigkeit:\s*([^\n]+)", re.I)
len_re = re.compile(r"Lange:\s*([^\n]+)", re.I)
mat_re = re.compile(r"Material:\s*([^\n]+)", re.I)
wall_re = re.compile(
    r"(?m)^((?:CIMA|TORRE|CASTELLO|CASTELLETTO|CORNA|CROZ|PUNTE|SPALLONE|"
    r"CAMPANILE|COL |TOFANA|CINQUE|SASS |GRAN |ZOCCOLO|TRIANGOLO|"
    r"MAERINS|SELLA)[^\n]{0,50})$",
    re.I,
)

out_lines = []
for name in files:
    p = root / name
    if not p.exists() or p.stat().st_size == 0:
        out_lines.append(f"# missing {name}")
        continue
    text = p.read_text(encoding="utf-8", errors="replace")
    out_lines.append(f"\n# ===== {name} =====")
    parts = re.split(r"={5,}\s*\n?(20260906_\d+\.jpg)", text)
    i = 1
    while i < len(parts) - 1:
        fn = parts[i]
        body = parts[i + 1]
        grades = grade_re.findall(body)
        lengths = len_re.findall(body)
        mats = mat_re.findall(body)
        headers = [m.group(0).strip() for m in route_header.finditer(body)]
        walls = [m.group(1).strip() for m in wall_re.finditer(body)]
        if grades or lengths or headers:
            out_lines.append(f"\n## {fn}")
            for w in walls[:4]:
                out_lines.append(f"- wall: {w}")
            for h in headers[:8]:
                out_lines.append(f"- route: {h}")
            for L, g in zip(lengths, grades if grades else [""] * len(lengths)):
                out_lines.append(f"- meta: {L.strip()} | {g.strip()}")
            if mats:
                out_lines.append(f"- gear: {mats[0].strip()}")
            # short body snippet of first 400 chars cleaned
            snippet = re.sub(r"\s+", " ", body)[:350]
            out_lines.append(f"- snip: {snippet}")
        i += 2

(root / "ocr-parsed.md").write_text("\n".join(out_lines), encoding="utf-8")
print("wrote", root / "ocr-parsed.md", "lines", len(out_lines))
