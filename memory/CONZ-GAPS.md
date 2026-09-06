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
