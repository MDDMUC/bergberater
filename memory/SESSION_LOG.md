# Session log

## 2026-08-14 — Install + heat-weekend research

- Empty workspace. Scaffolded Bergberater after TradGearSale pattern.
- Researched north-facing, well-protected, moderate multi-pitch within ~2 h of Munich for Sat 15 / Sun 16 Aug 2026.
- Weather: heat spike (Sat ~33–35 °C, Sun ~32 °C); DAV: Sat stable, Sun afternoon storms, stay east and short.
- Seeded 10 destinations + 4 heat-rejects. Wrote `trips/2026-08-15-heat-weekend.md`.
- Default pair: Sat Seebenwände *Tirol Plaisir*; Sun morning Sparchen / Kufstein.
- Open: confirm lead grade; 60 m single vs doubles.

## 2026-08-14 — Public topos

- Collected free topo/map links for all 10 heat-weekend picks into `knowledge/TOPOS.md`.
- Geiselstein and Zahmer Kaiser have no complete free drawn topo; guidebook / photo reports only.

## 2026-08-14 — Route folder

- Added `routes/` with INDEX + 10 self-contained cards (approach, descent, gear, topo, weekend notes).

## 2026-08-14 — Local briefing site

- `web/` field-guide page with all 10 routes. Served at http://127.0.0.1:8765/web/

## 2026-08-14 — Grade lock + 10 more

- User: max UIAA 6, only a few pitches at 6.
- Added routes 11–20. Re-ranked all 20. Over-grade: Tirol Plaisir, Alpspitz-Plaisir, Möwe Jonathan.
- New default: Sat Nordwandliebe · Sun Kampenwand Nordwand.
- Site updated (Fits grade filter default).

## 2026-08-14 — GitHub repo

- Initialized local git in `C:\Users\heyma\bergberater`.
- Public repo: https://github.com/MDDMUC/bergberater
- Pushed `main` (`7f37a4a`). Vercel later.

## 2026-08-14 — Vercel

- Used existing Vercel CLI login `hello-6738` / team `mddmucs-projects` (hello@martindrexler.com).
- Linked GitHub `MDDMUC/bergberater`. Production: https://bergberater.vercel.app
- `vercel.json` sets `outputDirectory` to `web`. Pushes to `main` auto-deploy.

## 2026-08-14 — Strawberry Express

- Renamed product to **Strawberry Express**.
- Laughing strawberry logo in `web/assets/`.
- Design system: berry + neon leaf CTA, Plus Jakarta Sans.
- Site restyled. GitHub/Vercel slugs stay `bergberater` for URLs.

## 2026-08-14 — Paywalled bergsteigen topos

**Why:** Stored “topos” from bergsteigen.com are the red **BERGSTEIGEN PRO** preview — drawing fully blurred. User asked: when it is behind that paywall, find a different public topo for that route.

**Confirmed blur files (do not show):**
- `assets/topos/benediktenwand.jpg`, `assets/media/1b64a8879388.jpg` — Rampen-Rippe drawn topo
- `assets/topos/ostlerfuehre.png`, `assets/media/7b371f962a85.png` — Ostlerführe drawn topo
- `assets/topos/alpspitze.jpg`, `assets/media/18040dfe7358.jpg` — BW3 / Adamplatte drawn topo
- `assets/topos/silenzio.png` — Silenzio drawn topo
- `assets/media/a9d0ec593244.jpg` — Scheffauer overview, also paywall-blurred

Those files stay on disk so old URLs 404-cleanly, but they are on `PAYWALL_BLUR` and no route points at them.

**Replacements (public wall overviews, not stolen pitch-by-pitch drawings):**

| Route / family | New file | Source |
|---|---|---|
| Rampen-Rippe + Benediktenwand north (Maximiliansweg, Höhlenweg, Winklerführe, Meiser-Wülfert, Ostpfeiler, Kamine, Rotöhrl, Direkte Rippe) | `assets/topos/rampen-rippe-overview.jpg` | geiselstein.com — Rampe / Rippe / Direkte Rippe labeled |
| Lebe deinen Traum, Cavemen | `assets/topos/lebe-deinen-traum-wall.jpg` | geiselstein.com — line labeled on the hut wall |
| Ostlerführe | `assets/topos/ostler-overview.jpg` | Stadler — red line + green Widauersteig |
| Silenzio, Bumerang | `assets/media/f902c2b4a4b8.jpg` | Stadler — red + magenta |
| BW3, Adamplatte, KG-Weg, Nordwandgesicht | `assets/topos/alpspitze-overview.jpg` | geiselstein.com Alpspitze NO — those lines labeled |
| Südwandschmankerl | `assets/topos/buchstein-south-overview.jpg` | geiselstein.com south wall photo |

**No honest public drawn topo found — tile empty, not a blur, not the wrong mountain:**
- Nebelgespenst / Nodlsuppn — Wetterstein Bergführer PNG is 403. Photo only: `alpspitze-nordwand.jpg` (scenic, not a line topo).
- Buchstein Nordkante, Zauberrippe, Simplinella, Vronerl, Hühnerleiter, Westpfeiler, Zwergerlrutschbahn — hut page is text, no free drawing.
- Brauneck, Probstenwand, Leonhardstein, Soiern, and the compact 70–100 cards — they had been sharing the Benediktenwand blur as a placeholder. Now empty.

**Code:**
- `web/media-map.js` — remaps old bergsteigen blur URLs to the public files; `PAYWALL_BLUR` + `resolveMedia()`.
- `web/app.js` `localSrc` and `web/pdf.js` use `resolveMedia`, so a leftover path cannot render in the UI or the PDF.
- Data rewired in `data.js`, `extras.js`, `more.js` (`BENE`/`ALP` constants now point at the clear overviews), `beta.js`.

**Checked:** node walk of all 100 routes — none still resolve a blur as topo or photo.

**Trip briefs written:** none.

**Open after this:**
- Live Vercel still has the old images until this commit deploys.
- Still no public drawn topo for Buchstein Nordkante or Nebelgespenst.
- Do not invent pitch-by-pitch drawings to fill those gaps.

## 2026-08-14 — Topo coverage check

User asked if every route now has a topo. **No. 56 of 100 have a public image; 44 do not.**

**Have a tile:** named lines with a real public overview (Rampen-Rippe family, Hosentöter, BW3 / Adamplatte / KG-Weg, Ostler, Silenzio, Nordwandliebe, Kampenwand Nordwand, Höllentorkopf, Sparchen, Tirol Plaisir, Lebe deinen Traum, etc.). Some of those 56 share a *wall* photo, not a pitch-by-pitch drawing of that exact line.

**Empty on purpose:**
- Sunday default Buchstein Nordkante, plus Zauberrippe, Simplinella, Vronerl, Hühnerleiter, Roßstein Westpfeiler / Zwergerlrutschbahn
- Nebelgespenst, Nodlsuppn (Wetterstein PNG still 403)
- Brauneck, Probstenwand, Leonhardstein, Soiern
- Compact ranks 70–100 (used to inherit the Benediktenwand blur)

Pushed earlier as `128c0eb`. This entry is the inventory only.

## 2026-08-14 — Nodlsuppn topo + Dacherl Weg user pick

**Nodlsuppn:** User pointed at the Wetterstein Bergführer page, then the official PDF  
`https://wetterstein-bergfuehrer.de/wp-content/uploads/2023/08/alpspitze_nodlwand_nodlsuppn_topo.pdf`.  
Live site 403s this environment. Used the same public PDF from Common Crawl, extracted the drawing (`web/assets/topos/nodlsuppn-topo.jpg`). Not a bergsteigen paywall scrape — first-ascent party’s own free download.  
`topoPage` for Nodlsuppn is that PDF. **Topo page** link now shows under every route’s topo tile.

Nebelgespenst still has no stored drawing (Wetterstein PNG still 403).

**Dacherl Weg (Alpspitze):** added as `dacherl-weg`, `userSelected: true`.
- Landing pair grows a third tile with a leaf-green star: **Your pick** / **Eure Wahl**.
- Same star + pill on list cards; card has a lime outline.
- Pinned at the top of every filter so match % cannot bury it.
- No public UIAA split found under that name — card says confirm live. Same Osterfelder / Alpspitzbahn hub as BW3.

Catalog is now 101 named cards.

**Trip briefs written:** none.

**Open:**
- Confirm Dacherl Weg grade, pitches, bolts when the user has a guidebook.
- Nebelgespenst still empty.
- Unused leftover `adamplatte-zugang.jpg` committed with this batch because the user asked to ship everything uncommitted.

## 2026-08-28 — Dolomites search area + sport crags

- Second function: **Dolomites** search area, switched from Home Alps (Bad Tölz). Hash `#/dolomites` / `#/dolomites/<id>`. Drive filter off; same grade / pitch / protection / shade locks.
- Catalog: **109** cards — named MSL (Cinque Torri, Falzarego, Sella/Vallon, Lastoni, Fanes, Cadini, Lienzer, Brenta) **plus 23 packed sport crags** (Cinque Torri sport, Città dei Sassi, Frea, Pian Schiavaneis, Landro, Oucèra Basse, …). Chip **Sport crags** is Dolomites-only. Over-grade/over-pitch stay in All.
- Public topos: Kostner hut photo-topos (Mani, Gino, Ercole, Lago), Ghedina SummitPost. guidedolomiti webps/Averau grade photo 403 — tiles empty. No VL/Panico plates, no bergsteigen blurs.
- Scoring: `SELECTION_DOLOMITES` (no drive/ebike; approach weight). Sport crags scored as short rest/storm days; they do not steal the Sat/Sun MSL pair.
- Memory: `DECISIONS.md` 2026-08-28 lock. Sources: `knowledge/DOLOMITES-SOURCES.md`, `DOLOMITES-TOPOS.md`.

**Trip briefs written:** none (dates not locked).

**Open:**
- Dates + base valley for a real brief
- More public raster topos
- Antonio vs Antonia
- Gino Bellumat 6a vs 6a+ obl conflict

## 2026-09-06 — Conz Dolomiti New Age import

- Unpacked `Photos-1-001 (7).zip` (197 HEIC) → JPG under `inbox/guidebook/conz-new-age-jpg/`.
- Analyzed front→back; picked clearer duplicates. Batches 1/3/5 multimodal; 2/4 rebuilt from OCR + spot reads (first Averau hallucination discarded — shoot opens on **Brenta**).
- Imported **61** routes into `web/dolomites-conz.js` + labeled images in `web/assets/topos/dolomites/guidebook/conz-new-age/`. Wired in `web/index.html`.
- Inventory: `inbox/guidebook/CONZ-INVENTORY.md`. Rebuild: `inbox/guidebook/build_conz_import.py`.
- Decision lock: purchased Conz plates allowed; VL/Panico/Scoiattoli still banned. Password gate still open.

**Trip briefs written:** none.

**Open:**
- Password protection
- Trip dates + valley base
- Spot-check thin Brenta topo mappings
- Deploy for production

## 2026-09-06 — Password gate + Conz second pass

- Password gate: `web/gate.js` + CSS; password `strawberry` (session). `index.html` starts `gate-locked`.
- Gaps note: `memory/CONZ-GAPS.md`.
- Second pass: full RapidOCR ledger (197 JPGs) in `inbox/guidebook/ocr-pass2-ledger.json`.
- Closed topo gaps for Raponzolo, Brenta Alta pair; added Averau Guide, Massodi Via degli Amici, Falzarego Goldinger/Lagazuoi block (8+ lines). Merged Conz media onto Orizzonti / Bella e Monella / The Wall.
- Catalog now **74** Conz-touched routes, **68** with topo tiles. Remaining topo gaps listed in CONZ-GAPS.

**Open:** deploy; Vercel Deployment Protection; trip dates; quality pass / re-shoot 6 missing topos.

## 2026-09-06 — Commit + push Conz gate

- Committed password gate, Conz catalog/assets, gaps note, memory/knowledge updates.
- Left raw zip / HEIC / working JPGs out of git (`.gitignore`).

## 2026-09-06 — Conz image crop/rotate

- Processed all 183 guidebook assets under `web/assets/topos/dolomites/guidebook/conz-new-age/`.
- 119 rotated 180° via OCR; content-aware crop removed white-chair margins.
- Pre-crop backup: `inbox/guidebook/conz-assets-pre-crop/`. Text-page re-audit: 73/74 ok, fixed Via dell'Arma.

## 2026-09-07 — Dolomites catalog UX + Conz book quality

- Fixed Madonna/Ieri crossed topo+wall; Conz navigate no longer falls back to Bad Tölz local hub (65/70 mapped; unmapped hide nav).
- Split UX: Home Alps keeps weather/Sat-Sun filters; Dolomites is trip catalog + Conz book flip-through (#/dolomites/book).
- Deduped book pages (shared wall/text/topo plates); rebuilt web/conz-guidebook-pages.js.
- User manually corrected guidebook JPGs (rotate/crop/EXIF). Agent EXIF strip briefly interfered — restored EXIF orientation=3 on the 30 tagged files; do not blanket-rotate those assets again.
- Media path audit: Conz route + book images all under web/assets/topos/dolomites/guidebook/conz-new-age/.

**Open:** Antonio/Martin Dolomites trip dates; remaining Conz topo gaps; spot-check book pages after hard-refresh; do not auto-rotate user EXIF work.

## 2026-12-30 — Replace production site with the sports app

- Production project `strawberry` (https://bergberater.vercel.app) deploys from this repo’s `main`.
- The Vercel CLI on this machine is the GHOSTSignal team and returns 403 for team `mddmucs-projects`, so the deploy path is a push to `main`.
- Root build is now the Next.js Strawberry Express sports app. The old static `web/` copy command is removed from `vercel.json`.
- Climbing files remain in the repo. They are no longer what the production site serves.

## 2026-12-31 — Live sports app, connections paused

- Production https://bergberater.vercel.app serves the Next.js sports app. Vercel project `strawberry` on team `mddmucs-projects` (account `hello-6738`). Output directory `web` was cleared after it made the Next build fail.
- `3ff93a8` is deployed. Connected data uses today in Europe/Berlin instead of the 28 December sample cutoff.
- Strava and Garmin connection work is paused. A fake Garmin key is rejected by the live route. No real Personal API key was tested. Strava still needs an app, callback domain `bergberater.vercel.app`, and server secrets. Do not read another athlete through a browser login.
- Climbing files remain in this repo. They are not the live page.

