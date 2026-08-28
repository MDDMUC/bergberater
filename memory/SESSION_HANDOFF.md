# Session handoff

**Current focus:** Two search areas on the site. **Home Alps** (Bad Tölz, unchanged) and **Dolomites** (`#/dolomites`) — named MSL **plus packed sport crags** (chip **Sport crags**). Drive filter off. Grade lock still max UIAA 6, few pitches at 6, max 10 pitches.

Antonio/Martin trip to the Dolomites is **soon, dates not locked**. No trip file yet.

## Tell the user first

Default pair (after the 10-pitch lock):

- **Saturday:** Rotspitz *Hosentöter* (true north, 5b, 3 pitches, ~50 min). Easier: *Nebelgespenst* (5 × 4).
- **Sunday:** Buchstein *Nordkante* (3 pitches, 5, 35 min). Abort by 13:00.
- **Your pick (landing tile):** Alpspitze *Dacherl Weg* — user-selected, star icon. Grade/pitches not locked from a public topo.

Kaiser *Nordwandliebe* and Kampenwand stay in the pool but are no closer than from Munich.

6+ lines (*Tirol Plaisir*, *Alpspitz-Plaisir*, *Möwe Jonathan*) stay as **over grade**.

Site: https://strawberry-express.vercel.app — **101 Home Alps** routes plus **109 Dolomites** cards (MSL + 23 sport crags). Region switch under the brand: Home Alps · Bad Tölz vs Dolomites. Dolomites-only chip: **Sport crags**. Favorites: Martin / Antonia via `/api/picks` + Vercel Blob.

## Topos

bergsteigen.com drawn topos are **BERGSTEIGEN PRO** blurs. Do not show them.

Public replacements are wired (geiselstein, Stadler). Nodlsuppn uses the Wetterstein Bergführer public PDF drawing. If no honest public topo exists, the tile is empty.

**Coverage (before Dacherl):** 56 / 100 had a tile. Nodlsuppn now has one. Nebelgespenst and Buchstein Nordkante still empty.

Blocklist: `web/media-map.js` → `PAYWALL_BLUR` + `resolveMedia`.

## User-selected routes

Flag: `userSelected: true` on the route object. Renders a leaf-green star on the landing pair, list cards, and detail title. Always pinned to the top of the list. Current: `dacherl-weg` only.

## If they message next

1. Confirm the Dolomites region switch live after deploy (`#/dolomites`). Drive column becomes Approach. Alps `#/` must still be Tölz. Sport crags chip only in Dolomites.
2. Lock trip **dates** and a valley base (Cortina vs Corvara/Sella vs Misurina) before writing a trip brief.
3. More public raster topos: ramellasergio Cinque Torri sketches linked; Kostner hut photos in; guidedolomiti webps 403.
4. Gino Bellumat is **6a+ obl** (partial over grade). In-band Vallon: *Le Mani della Guida*, *Ercole*, *Palestra del Lago #3*.
5. Confirm whether Antonio is a different partner from Antonia in the app.

## Do not

- Rank from Munich.
- Show a bergsteigen paywall blur as a topo.
- Invent a Dacherl pitch list.
- Put a Benediktenwand overview on Buchstein / Brauneck / compact cards.
- Suggest Leonhardstein, Ruchenköpfe, Steinplatte, Geierwand Haiming, Guffert south, or Hörndlwand (1:54) for this heat.
- Call Adamplatte or Benediktenwand classics "well protected sport."
- Copy paid guidebook topos into the repo.
