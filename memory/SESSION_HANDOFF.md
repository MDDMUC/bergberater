# Session handoff

**Current focus:** Conz *Dolomiti New Age* import + **password gate**. Quality pass still open (`memory/CONZ-GAPS.md`).

Antonio/Martin Dolomites trip is **soon, dates not locked**. No trip file yet.

## Password

Site gate password: **`strawberry`**

- Code: `web/gate.js` (sessionStorage; change the `PASS` constant to rotate)
- Client-side only — direct asset URLs are still fetchable. Prefer Vercel Deployment Protection later for real locking.

## Conz import status

- **74** Conz-touched Dolomites cards (`web/dolomites-conz.js`); full Dolomites pool **~179**
- Topos **68** / walls **35** / text pages on nearly all
- Images: `web/assets/topos/dolomites/guidebook/conz-new-age/`
- Inventory: `inbox/guidebook/CONZ-INVENTORY.md`
- Gaps note: `memory/CONZ-GAPS.md`
- OCR pass2 ledger: `inbox/guidebook/ocr-pass2-ledger.json`
- Rebuild: `python inbox/guidebook/build_conz_import.py`

**Still missing topos in the shoot:** Hakuna Matata, Trilly / Lady Castelli / I Violinisti, Dibona–Nasce, Odio la Guerra.

## If they message next

1. Deploy so gate + Conz assets hit production.
2. Lock trip dates + valley base; shortlist in-band Conz lines.
3. Quality pass from `CONZ-GAPS.md` (page numbers, re-shoot missing topos).
4. Optional: Vercel Deployment Protection (stronger than `gate.js`).

## Do not

- Rank from Munich.
- Confuse Averau / Cinque Torri / Torre del Lago *Via delle Guide*.
- Copy VL / Panico / Scoiattoli plates.
