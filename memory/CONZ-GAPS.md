# Conz *Dolomiti New Age* — known gaps (quality pass later)

Logged **2026-09-06** (updated after second pass).

## Media coverage (after second pass)

| Kind | Count (of **74** Conz-touched routes) |
|---|---|
| Drawn topo | **68** |
| Dedicated wall photo | 35 |
| Text page | most |

Shared wall overviews (Corna Rossa, Sass dla Crusc, Sella, Massodi, Goldinger) are intentional.

Full OCR ledger: `inbox/guidebook/ocr-pass2-ledger.json` (197 files, ~90 with page numbers).

## Still missing drawn topos (not in the photo set)

1. **Hakuna Matata** — wall photo exists (`153735`)
2. **Trilly Black & White** — Croz del Rifugio text only
3. **Lady Castelli** — same
4. **I Violinisti** — same
5. **Dibona–Nasce** — text p.214; next frames are Sass dla Crusc
6. **Odio la Guerra** — text present; topo pairing unclear in shoot

**Fix later:** re-shoot those book pages (topo + wall).

## New routes found on second pass

- `conz-via-degli-amici-massodi` — Castel Alto dei Massodi
- `conz-via-delle-guide-averau` — Torre Grande di Averau
- Falzarego Goldinger / Lagazuoi block: Berge in Flamme, Sturmtruppen, Ultimatule, Ruben Gonzales, Compay Segundo, Corto Maltese, Fante di Cuori, Odio la Guerra
- Merged Conz media onto existing: `dolo-orizzonti`, `dolo-bella-monella`, `dolo-the-wall`, `dolo-sole-metallo`

## Name collisions to keep straight

| App id | Wall |
|---|---|
| `dolo-guide-cinque` | Cinque Torri Torre Grande (existing public card) |
| `conz-via-delle-guide-averau` | Averau Torre Grande |
| `conz-via-delle-guide-torre-lago` | Fanis Torre del Lago |
| `conz-via-degli-amici` | Fanis Torre del Lago |
| `conz-via-degli-amici-massodi` | Brenta Castel Alto dei Massodi |
| `conz-via-tridentina-sella` | First Sella Tower |
| `conz-tridentina-crusc` | Sass dla Crusc |

## Quality pass checklist

1. Confirm page numbers against the physical book for every card.
2. Re-OCR / human-check Brenta short-tower grades and FA strings.
3. Fill the five missing topo plates above.
4. Add more wall photos where only a shared overview exists.
5. Photograph remaining ~70 book lines not in this zip.

## Rebuild

```text
python inbox/guidebook/build_conz_import.py
```

Password gate: `web/gate.js` (password `strawberry`). Prefer Vercel Deployment Protection later for real asset blocking.

## Image crop / rotate pass (2026-09-06)

All `web/assets/topos/dolomites/guidebook/conz-new-age/*.jpg` were processed:

- OCR chose 0° vs 180° (119 rotated)
- Content-aware crop removed white-chair margins top/bottom (and sides when present)
- Pre-crop originals backed up at `inbox/guidebook/conz-assets-pre-crop/`
- Reports: `inbox/guidebook/crop-rotate-report.json`

Scripts: `inbox/guidebook/fix_guidebook_images.py`

**Quality note:** a few topo *drawings* with little OCR text may still want a human glance; text pages were re-audited (73/74 upright; last fix applied).

## Fixed 2026-09-07 — Madonna ↔ Ieri media swap

**`conz-ieri-oggi-domani`** and **`conz-via-della-madonna`** had each other's **wall and topo** plates (import paired by shoot order / filename, not overlay labels).

- `ieri-oggi-domani-{topo,wall}.jpg` → **Ieri, Oggi, Domani** (wall also labels Lückenbüßer)
- `via-della-madonna-{topo,wall}.jpg` → **Via della Madonna** (wall also labels Via della Fontana)
- Text pages were already correct; grades / plaisir unchanged
- Shoot IDs in `web/conz-guidebook-pages.js` updated for walls

Via della Fontana appears on the Madonna wall plate but is **not** a separate catalog card yet.

## Fixed 2026-09-07 — duplicate book pages

Flip-through had the same Corna Rossa wall photo repeated ~11 times (one shoot copied under many route `*-wall.jpg` names), plus other shared text/topo plates.

- Builder now dedupes by **content hash** (and collapses wall/sector near-dupes from the same shoot)
- Book went **183 → 147** unique pages
- Shared plates labeled e.g. `Pisolo / Gongolo · shared text`
- Rebuild: `python inbox/guidebook/build_guidebook_pages.py`
- Follow-up: flipped book p.6 (`un-altro-giro` topo) + p.10 (`zordano` topo); top-cropped p.11 (`via-dell-arma` text) + shared Pisolo/Gongolo/Architetto text; collapsed that text to one book page
- **2026-09-07 later:** user re-saved the whole `web/assets/topos/dolomites/guidebook/conz-new-age/` set (new rotates/crops). Rebuilt `web/conz-guidebook-pages.js` → **156** unique book pages (0 content dups). Route cards already point at those filenames.
- **Media path audit:** all Conz-touched route media + book pages resolve under `assets/topos/dolomites/guidebook/conz-new-age/` only (0 outside / 0 missing). Script: `inbox/guidebook/audit_conz_media_paths.py`.

## Fixed 2026-09-07 — upside-down guidebook pages

Visual audit + selective 180° rotate on live assets under `web/assets/topos/dolomites/guidebook/conz-new-age/`.

- **~55 files** flipped (mostly topo drawings + wall photos where labels sat at the top of the frame)
- Pure OCR is weak on red topo overlays — do not trust `ocr-weak-180` alone
- Report: `inbox/guidebook/reorient-visual-report.json`
- Spot-checked after fix: Finlandia topo/text, Architetto topo, Pisolo wall, Madonna wall, El Mezdi text, Lückenbüßer text

If a page still looks inverted in the book viewer, hard-refresh (`Ctrl+F5`) first — browsers cache these JPGs.

## Fixed 2026-09-07 — Conz navigate / parking

Conz cards were falling through `routeLogistics` to the Tölzer-Land **`local`** hub, so “Navigate to parking / start” opened Bad Tölz maps.

- Unmapped routes now return **no** logistics (nav + parking block hidden)
- **65 / 70** Conz cards mapped to real Dolomites hubs in `web/dolomites-logistics.js`
- New hubs: `santacroce` (La Crusc / Sass dla Crusc), `gardeccia` (Rosengarten), `dibona` (Primo Pilastro)
- Still **no** hub (nav hidden on purpose): Moondance, Calende Greche, Via Aldo Gross, Occhi d'Acqua, Parole e Pensieri
