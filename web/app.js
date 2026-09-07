(function () {
  const grid = document.getElementById("grid");
  const detail = document.getElementById("detail");
  const list = document.getElementById("list");
  const pair = document.getElementById("home-pair");
  const mapBox = document.getElementById("map-box");
  const mast = document.getElementById("home-mast");
  const picksEl = document.getElementById("picks");
  const bookEl = document.getElementById("book");
  const weatherBox = document.getElementById("weather-box");
  const chips = () => document.querySelectorAll(".chip[data-filter]");
  const PICKS_KEY = "sx-picks-v2";
  const WHO_KEY = "sx-who";
  const REGION_KEY = "sx-region";
  const PEOPLE = ["martin", "antonia"];
  const NAMES = { martin: "Martin", antonia: "Antonia" };
  let who = localStorage.getItem(WHO_KEY) === "antonia" ? "antonia" : "martin";
  let syncOk = false;
  let party = {
    martin: { liked: [], rejected: [] },
    antonia: { liked: [], rejected: [] }
  };
  let filter = localStorage.getItem(REGION_KEY) === "dolomites" ? "all" : "top";
  let lang = localStorage.getItem("sx-lang") === "de" ? "de" : "en";
  let region = localStorage.getItem(REGION_KEY) === "dolomites" ? "dolomites" : "alps";
  let map, markersLayer;
  let bookPage = 0;
  let bookKeyHandler = null;

  function isDolo() {
    return region === "dolomites";
  }

  function catalog() {
    return isDolo() ? window.DOLOMITES_ROUTES || [] : window.ROUTES || [];
  }

  function allRoutes() {
    return (window.ROUTES || []).concat(window.DOLOMITES_ROUTES || []);
  }

  function findRoute(id) {
    return allRoutes().find((x) => x.id === id);
  }

  function selection() {
    return isDolo() ? window.SELECTION_DOLOMITES || window.SELECTION : window.SELECTION;
  }

  function routeHref(id) {
    const r = findRoute(id);
    if (r && r.region === "dolomites") return `#/dolomites/${id}`;
    if (isDolo() && (window.DOLOMITES_ROUTES || []).some((x) => x.id === id)) return `#/dolomites/${id}`;
    return `#/${id}`;
  }

  function listHref() {
    return isDolo() ? "#/dolomites" : "#/";
  }

  function parseHash() {
    const hash = location.hash.replace(/^#\/?/, "");
    if (!hash || hash === "map") return { view: "list", region: "alps" };
    if (hash === "likes" || hash === "favorites") return { view: "likes", region };
    if (hash === "dolomites") return { view: "list", region: "dolomites" };
    if (hash.startsWith("dolomites/")) {
      const rest = hash.slice("dolomites/".length);
      if (!rest || rest === "map") return { view: "list", region: "dolomites" };
      if (rest === "likes" || rest === "favorites") return { view: "likes", region: "dolomites" };
      if (rest === "book" || rest.startsWith("book/")) {
        const pagePart = rest === "book" ? "" : rest.slice("book/".length);
        const idx = pagePart === "" ? 0 : Math.max(0, parseInt(pagePart, 10) || 0);
        return { view: "book", region: "dolomites", page: idx };
      }
      return { view: "detail", region: "dolomites", id: rest };
    }
    return { view: "detail", region: "alps", id: hash };
  }

  function setRegion(next, navigate) {
    const prev = region;
    region = next === "dolomites" ? "dolomites" : "alps";
    localStorage.setItem(REGION_KEY, region);
    document.body.classList.toggle("region-dolomites", isDolo());
    if (prev !== region) {
      filter = isDolo() ? "all" : "top";
    }
    if (navigate) location.hash = listHref();
  }

  function isConzRoute(r) {
    if (!r) return false;
    if (r.sourceBook === "conz-dolomiti-new-age") return true;
    if (String(r.id || "").startsWith("conz-")) return true;
    return !!(r.conzTextImg || (r.topoImg && String(r.topoImg).includes("/conz-new-age/")));
  }

  function conzPages() {
    return (window.CONZ_GUIDEBOOK && window.CONZ_GUIDEBOOK.pages) || [];
  }

  function routeForGuidebookPage(page) {
    if (!page || !page.src) return null;
    const file = String(page.src).split("/").pop();
    const base = file.replace(/\.(jpe?g|png|webp)$/i, "");
    const slug = base.replace(/-(text|topo|wall|overview)$/i, "");
    const routes = window.DOLOMITES_ROUTES || [];
    const hit = routes.find((r) => {
      const media = [r.topoImg, r.wallImg, r.conzTextImg].concat(r.photos || []).filter(Boolean);
      return media.some((src) => {
        const name = String(src).split("/").pop().replace(/\.(jpe?g|png|webp)$/i, "");
        return name === base || name.replace(/-(text|topo|wall|overview)$/i, "") === slug;
      });
    });
    return hit || null;
  }

  function t() {
    return window.I18N[lang];
  }

  function localized(r) {
    const nested = lang === "de" && r.de ? r.de : {};
    const over = (window.ROUTE_I18N[lang] || {})[r.id] || {};
    return Object.assign({}, r, nested, over);
  }

  function protClass(p) {
    if (p.includes("plaisir") && !p.includes("alpine")) return "plaisir";
    if (p.includes("alpine")) return "alpine";
    return "";
  }

  function protLabel(p) {
    return t().prot[p] || p;
  }

  function emptyPerson() {
    return { liked: [], rejected: [] };
  }

  function normalizeParty(raw) {
    const next = { martin: emptyPerson(), antonia: emptyPerson() };
    for (const person of PEOPLE) {
      const block = (raw && raw[person]) || {};
      next[person] = {
        liked: Array.isArray(block.liked) ? block.liked.filter(Boolean) : [],
        rejected: Array.isArray(block.rejected) ? block.rejected.filter(Boolean) : []
      };
    }
    return next;
  }

  function cacheParty() {
    localStorage.setItem(PICKS_KEY, JSON.stringify(party));
  }

  function likedUnion() {
    return [...new Set([...party.martin.liked, ...party.antonia.liked])];
  }

  function rejectedUnion() {
    return [...new Set([...party.martin.rejected, ...party.antonia.rejected])];
  }

  function whoLiked(id) {
    return PEOPLE.filter((person) => party[person].liked.includes(id));
  }

  function whoRejected(id) {
    return PEOPLE.filter((person) => party[person].rejected.includes(id));
  }

  function getPicks() {
    return party[who];
  }

  function voteOf(id) {
    const p = getPicks();
    if (p.liked.includes(id)) return "like";
    if (p.rejected.includes(id)) return "reject";
    return null;
  }

  function paintSync() {
    const el = document.getElementById("sync-status");
    if (!el) return;
    const ui = t();
    el.hidden = false;
    el.textContent = syncOk ? ui.syncOn : ui.syncOff;
    el.classList.toggle("off", !syncOk);
  }

  async function pullParty() {
    try {
      const res = await fetch("/api/picks", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || data.connected === false) throw new Error(data.error || "picks " + res.status);
      party = normalizeParty(data);
      cacheParty();
      syncOk = true;
    } catch {
      syncOk = false;
      try {
        party = normalizeParty(JSON.parse(localStorage.getItem(PICKS_KEY) || "{}"));
      } catch {
        party = normalizeParty(null);
      }
    }
    paintLikesNav();
    paintSync();
  }

  async function setVote(id, vote) {
    const p = party[who];
    p.liked = p.liked.filter((x) => x !== id);
    p.rejected = p.rejected.filter((x) => x !== id);
    if (vote === "like") p.liked.push(id);
    if (vote === "reject") p.rejected.push(id);
    cacheParty();
    paintLikesNav();
    try {
      const res = await fetch("/api/picks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ person: who, route_id: id, vote })
      });
      const data = await res.json();
      if (!res.ok || data.connected === false) throw new Error(data.error || "save failed");
      party = normalizeParty(data);
      cacheParty();
      syncOk = true;
      paintLikesNav();
    } catch {
      syncOk = false;
    }
    paintSync();
  }

  function toggleVote(id, vote) {
    return setVote(id, voteOf(id) === vote ? null : vote);
  }

  function paintWho() {
    document.querySelectorAll("[data-who]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.who === who));
    });
  }

  function paintLikesNav() {
    const ui = t();
    const n = likedUnion().length;
    const label = document.getElementById("likes-nav-label");
    const count = document.getElementById("likes-count");
    const nav = document.getElementById("likes-nav");
    if (label) label.textContent = ui.likesNav;
    if (count) {
      count.textContent = String(n);
      count.hidden = n === 0;
    }
    if (nav) {
      nav.setAttribute("aria-label", `${ui.likesNav} (${n})`);
      const h = location.hash.replace(/^#\/?/, "");
      nav.setAttribute("aria-current", h === "likes" || h === "dolomites/likes" ? "page" : "false");
    }
  }

  function voteButtons(id) {
    const ui = t();
    const v = voteOf(id);
    return `
      <div class="vote" role="group" aria-label="${ui.voteGroup}">
        <button type="button" class="vote-btn vote-like${v === "like" ? " on" : ""}" data-vote="like" data-id="${id}" aria-pressed="${v === "like"}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4s-7.2-4.5-9.3-8.2C1 9.3 2.2 6 5.6 5.4c2-.4 3.5.5 4.4 1.8.9-1.3 2.4-2.2 4.4-1.8 3.4.6 4.6 3.9 2.9 6.8-2.1 3.7-9.3 8.2-9.3 8.2z"/></svg>
          ${v === "like" ? ui.liked : ui.like}
        </button>
        <button type="button" class="vote-btn vote-no${v === "reject" ? " on" : ""}" data-vote="reject" data-id="${id}" aria-pressed="${v === "reject"}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.3 5.7 12 12l-6.3-6.3-1 1L11 13l-6.3 6.3 1 1L12 14l6.3 6.3 1-1L13 13l6.3-6.3z"/></svg>
          ${v === "reject" ? ui.rejected : ui.reject}
        </button>
      </div>`;
  }

  function paintVoteButtons(root) {
    const ui = t();
    root.querySelectorAll("[data-vote]").forEach((btn) => {
      const v = voteOf(btn.dataset.id);
      const on = v === btn.dataset.vote;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", String(on));
      const svg = btn.querySelector("svg");
      btn.textContent = "";
      if (svg) btn.appendChild(svg);
      const label =
        btn.dataset.vote === "like" ? (on ? ui.liked : ui.like) : on ? ui.rejected : ui.reject;
      btn.appendChild(document.createTextNode(label));
    });
  }

  function bindVotes(root, after) {
    root.querySelectorAll("[data-vote]").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        await toggleVote(btn.dataset.id, btn.dataset.vote);
        if (after) after();
        else paintVoteButtons(root);
      });
    });
  }

  function logistics(id) {
    return (window.routeLogistics && window.routeLogistics(id)) || null;
  }

  function gmapsDir(lat, lng, mode) {
    if (lat == null || lng == null) return "";
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=${mode || "driving"}`;
  }

  function navButtons(id) {
    const L = logistics(id);
    const ui = t();
    const bits = [];
    if (L && L.parking) {
      bits.push(
        `<a class="nav-btn" href="${gmapsDir(L.parking.lat, L.parking.lng, "driving")}" target="_blank" rel="noopener">${ui.navParking}</a>`
      );
    }
    const start = (L && L.start) || window.ROUTE_COORDS[id];
    if (start && start.lat != null) {
      bits.push(
        `<a class="nav-btn nav-btn-start" href="${gmapsDir(start.lat, start.lng, "walking")}" target="_blank" rel="noopener">${ui.navStart}</a>`
      );
    }
    return bits.join("");
  }

  function ebikeNote(id, langKey) {
    const L = logistics(id);
    if (!L || !L.ebike) return "";
    return langKey === "de" ? L.ebike.de : L.ebike.en;
  }

  function ebikeBlock(id) {
    const L = logistics(id);
    const ui = t();
    if (!L || !L.ebike) return "";
    const e = L.ebike;
    const helps = window.ebikeHelps && window.ebikeHelps(id);
    const label =
      e.kind === "forest" || e.kind === "hut"
        ? ui.ebikeYes
        : e.kind === "bahn"
          ? ui.ebikeBahn
          : e.kind === "skip"
            ? ui.ebikeSkip
            : ui.ebikeNo;
    return `<section class="block ebike-box${helps ? " helps" : ""}">
      <h2>${ui.ebikeTitle}</h2>
      <p class="ebike-verdict">${label}</p>
      <dl class="ebike-facts">
        <div><dt>${ui.ebikeWalk}</dt><dd>${e.walk}</dd></div>
        <div><dt>${ui.ebikeRide}</dt><dd>${e.ride}</dd></div>
        <div><dt>${ui.ebikeDepot}</dt><dd>${e.depot}</dd></div>
      </dl>
      <p>${ebikeNote(id, lang)}</p>
    </section>`;
  }

  function parkingBlock(id) {
    const L = logistics(id);
    const ui = t();
    if (!L || !L.parking) return "";
    const p = L.parking;
    const s = L.start;
    const links = navButtons(id);
    return `<section class="block parking-box">
      <h2>${ui.parkingTitle}</h2>
      <p><strong>${ui.parkingLot}:</strong> ${p.name}</p>
      ${s ? `<p><strong>${ui.routeStart}:</strong> ${s.name}</p>` : ""}
      ${links ? `<div class="links">${links}</div>` : ""}
    </section>`;
  }

  function crowd(id) {
    return window.ROUTE_CROWD[id] || { sat: 2, sun: 1, jam: 30 };
  }

  function localSrc(src) {
    if (typeof window.resolveMedia === "function") return window.resolveMedia(src);
    if (!src) return "";
    if (window.PAYWALL_BLUR && window.PAYWALL_BLUR[src]) return "";
    if (!/^https?:/i.test(src)) return src;
    const mapped = (window.MEDIA_MAP && window.MEDIA_MAP[src]) || "";
    if (window.PAYWALL_BLUR && window.PAYWALL_BLUR[mapped]) return "";
    return mapped;
  }

  function photos(id) {
    return (window.ROUTE_PHOTOS[id] || []).map(localSrc).filter(Boolean);
  }

  function topoImages(raw) {
    const beta = window.ROUTE_BETA && window.ROUTE_BETA[raw.id];
    const list = [];
    const add = (src) => {
      const loc = localSrc(src);
      if (loc && !list.includes(loc)) list.push(loc);
    };
    if (beta && beta.topo) add(beta.topo);
    add(raw.topoImg);
    add(raw.wallImg);
    add(raw.conzTextImg);
    return list;
  }

  function jamLabel(pct) {
    const ui = t();
    if (pct >= 71) return ui.jamSold;
    if (pct >= 46) return ui.jamSticky;
    if (pct >= 21) return ui.jamSpoon;
    return ui.jamFresh;
  }

  function jamHTML(id) {
    const ui = t();
    const c = crowd(id);
    const dayKey = findRoute(id)?.day === "sun" ? "sun" : "sat";
    const parties = c[dayKey];
    const berries = Array.from({ length: 5 }, (_, i) =>
      `<span class="berry-dot${i < parties ? " on" : ""}"></span>`
    ).join("");
    return `
      <div class="forecast">
        <div class="jam">
          <div class="jam-meta">
            <strong>${ui.jamTitle}</strong>
            <span>${jamLabel(c.jam)} · ${c.jam}%</span>
          </div>
          <div class="jam-jar" aria-label="${c.jam}%">
            <span class="jam-fill" style="height:${c.jam}%"></span>
          </div>
          <p class="jam-hint">${ui.jamHint}</p>
        </div>
        <div class="traffic">
          <strong>${ui.traffic}</strong>
          <div class="berry-row">${berries}</div>
          <p class="jam-hint">${ui.trafficHint}: ${parties}/5</p>
        </div>
      </div>`;
  }

  function betaHTML(id) {
    const ui = t();
    const beta = window.ROUTE_BETA && window.ROUTE_BETA[id];
    if (!beta) return "";
    const overview = beta.overview[lang] || beta.overview.en;
    const pitches = (beta.pitches || [])
      .map((p) => {
        const body = p[lang] || p.en;
        return `<li>
          <div class="pitch-head">
            <span class="pitch-n">${ui.pitch} ${p.n}</span>
            ${p.grade ? `<span class="pitch-g">${p.grade}</span>` : ""}
            ${p.m ? `<span class="pitch-m">${p.m} m</span>` : ""}
          </div>
          <p>${body}</p>
        </li>`;
      })
      .join("");
    return `
      <details class="beta-box">
        <summary>${ui.fullRoute}</summary>
        <p class="beta-overview">${overview}</p>
        <p class="beta-source">${ui.betaSource}: ${beta.sources}</p>
        <ol class="pitch-list">${pitches}</ol>
      </details>`;
  }

  function galleryHTML(id, name) {
    const ui = t();
    const shots = photos(id);
    if (!shots.length) return `<p>${ui.noPhoto}</p>`;
    return `<div class="gallery" data-zoom-set>${shots
      .map(
        (src) => `<button type="button" class="zoom-thumb" data-zoom-src="${src}" data-zoom-kind="photo">
        <img src="${src}" alt="${name}" loading="lazy">
        <span class="zoom-hint">${ui.zoomHint}</span>
      </button>`
      )
      .join("")}</div>`;
  }

  function northish(aspect) {
    const a = String(aspect || "").toUpperCase();
    return a === "N" || a.startsWith("N");
  }

  function scoredPool() {
    const score = window.scoreAll || ((routes) => (routes || []).map((r) => ({ r, match: { total: 0, parts: {} } })));
    return score(catalog(), selection());
  }

  function isUserSelected(r) {
    return !!(r && r.userSelected);
  }

  function userSelectedRoutes() {
    return catalog().filter(isUserSelected);
  }

  function userPickMark() {
    const label = t().userPick;
    return `<span class="user-pick-mark" title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.7 6.4 6.9.6-5.2 4.5 1.6 6.7L12 17.4 5.9 20.8l1.6-6.7L2.4 9.6l6.9-.6z"/></svg></span>`;
  }

  function visibleScored() {
    let rows = scoredPool();
    const recommendable = (x) => x.r.overGrade !== true && !(x.match && x.match.tooLong);
    const picked = rows.filter((x) => isUserSelected(x.r));
    if (isDolo()) {
      if (filter === "n") rows = rows.filter((x) => northish(x.r.aspect));
      else if (filter === "sport") rows = rows.filter((x) => x.r.sportCrag);
      else if (filter === "conz") rows = rows.filter((x) => isConzRoute(x.r));
      else if (filter === "all") rows = rows.slice();
      else rows = rows.filter(recommendable);
      const cap = (window.SELECTION_DOLOMITES && window.SELECTION_DOLOMITES.topN) || 12;
      if (filter === "top") rows = rows.slice(0, cap);
    } else {
      if (filter === "sat") rows = rows.filter((x) => x.r.day === "sat" && recommendable(x));
      else if (filter === "sun") rows = rows.filter((x) => x.r.day === "sun" && recommendable(x));
      else if (filter === "n") rows = rows.filter((x) => northish(x.r.aspect) && recommendable(x));
      else if (filter === "sport") rows = rows.filter((x) => x.r.sportCrag && recommendable(x));
      else if (filter === "all") rows = rows.slice();
      else rows = rows.filter(recommendable);
      const cap = window.SELECTION && window.SELECTION.topN ? window.SELECTION.topN : 12;
      if (filter !== "all") rows = rows.slice(0, cap);
    }
    const rest = rows.filter((x) => !isUserSelected(x.r));
    return picked.concat(rest);
  }

  function visibleRoutes() {
    return visibleScored().map((x) => {
      x.r.match = x.match;
      return x.r;
    });
  }

  function matchFor(raw) {
    if (raw.match) return raw.match;
    const sel = raw.region === "dolomites" ? window.SELECTION_DOLOMITES : window.SELECTION;
    return window.matchScore ? window.matchScore(raw, sel) : { total: 0, parts: {} };
  }

  function paintListKicker() {
    const el = document.getElementById("list-kicker");
    if (!el) return;
    const ui = t();
    const n = visibleRoutes().length;
    const allN = catalog().length;
    const label = ui.filters[filter] || filter;
    const topTpl = isDolo() ? ui.listKickerTopDolo : ui.listKickerTop;
    const allTpl = isDolo() ? ui.listKickerAllDolo : ui.listKickerAll;
    const filterTpl = isDolo() ? ui.listKickerFilterDolo : ui.listKickerFilter;
    if (filter === "all") el.textContent = allTpl.replace("{all}", String(allN));
    else if (filter === "top") el.textContent = topTpl.replace("{n}", String(n)).replace("{all}", String(allN));
    else el.textContent = filterTpl.replace("{n}", String(n)).replace("{filter}", label);
  }

  function peopleChips(id) {
    const fans = whoLiked(id);
    if (!fans.length) return "";
    return `<div class="people">${fans.map((p) => `<span class="who-chip ${p}">${NAMES[p]}</span>`).join("")}</div>`;
  }

  function cardHTML(raw, withPeople) {
    const r = localized(raw);
    const ui = t();
    const match = matchFor(raw);
    const over =
      raw.overGrade === true
        ? `<span class="tag over">${ui.over}</span>`
        : raw.overGrade === "partial"
          ? `<span class="tag over">${ui.partial}</span>`
          : "";
    const longTag = match.tooLong ? `<span class="tag over">${ui.tooLong}</span>` : "";
    const dayOrBook =
      raw.region === "dolomites" || isDolo()
        ? isConzRoute(raw)
          ? `<span class="tag conz">${ui.conzTag}</span>`
          : `<span class="tag n">${raw.massif || raw.wall}</span>`
        : `<span class="tag ${raw.day}">${r.dayLabel}</span>`;
    return `
      <a class="card${isUserSelected(raw) ? " card-user-pick" : ""}" href="${routeHref(raw.id)}">
        <div class="card-top">
          <div class="meta">
            ${dayOrBook}
            <span class="tag n">${raw.aspect}</span>
            <span class="tag ${protClass(raw.protection)}">${protLabel(raw.protection)}</span>
            ${over}
            ${longTag}
            ${!isDolo() && window.ebikeHelps && window.ebikeHelps(raw.id) ? `<span class="tag ebike">${ui.ebikeTag}</span>` : ""}
            ${raw.lift ? `<span class="tag ebike">${ui.liftTag}</span>` : ""}
            ${raw.sportCrag ? `<span class="tag ebike">${ui.sportTag}</span>` : ""}
            ${isUserSelected(raw) ? `<span class="tag user-pick">${userPickMark()}${ui.userPick}</span>` : ""}
          </div>
          ${isDolo() ? "" : `<span class="match-rank" title="${ui.match}">${match.total}<small>%</small></span>`}
        </div>
        <h3>${isUserSelected(raw) ? userPickMark() : ""}${raw.name}</h3>
        <p class="wall">${raw.wall} · ${raw.massif}</p>
        ${withPeople ? peopleChips(raw.id) : ""}
        <dl class="stats">
          <div><dt>${raw.region === "dolomites" || isDolo() ? ui.approachFrom : ui.drive}</dt><dd>${raw.drive}</dd></div>
          <div><dt>${ui.grade}</dt><dd>${raw.grade}</dd></div>
          <div><dt>${ui.pitches}</dt><dd>${raw.pitches}</dd></div>
          ${
            raw.region === "dolomites" || isDolo()
              ? ""
              : `<div><dt>${ui.day}</dt><dd>${raw.day === "sat" ? ui.saturday : ui.sunday}</dd></div>`
          }
        </dl>
      </a>`;
  }

  function renderGrid() {
    paintListKicker();
    grid.innerHTML = visibleRoutes().map(cardHTML).join("");
    syncMap();
  }

  function matchBars(raw) {
    const ui = t();
    const m = matchFor(raw);
    const labels = {
      aspect: ui.matchAspect,
      grade: ui.matchGrade,
      drive: ui.matchDrive,
      approach: ui.matchApproach,
      protection: ui.matchProt,
      style: ui.matchStyle,
      day: ui.matchDay,
      ebike: ui.matchEbike
    };
    const keys = m.parts ? Object.keys(m.parts) : Object.keys(labels);
    const rows = keys
      .filter((k) => labels[k] && m.parts && k in m.parts)
      .map((k) => {
        const v = (m.parts && m.parts[k]) || 0;
        return `<div class="match-row"><span>${labels[k]}</span><span>${v}%</span><i style="width:${v}%"></i></div>`;
      })
      .join("");
    return `<section class="block match-box">
      <h2>${ui.matchWhy} · ${m.total}%</h2>
      ${rows}
    </section>`;
  }

  function detailHTML(raw) {
    const r = localized(raw);
    const ui = t();
    const imgs = topoImages(raw);
    const match = matchFor(raw);
    return `
      <div class="detail-head">
        <div>
          <p class="eyebrow">${
            raw.region === "dolomites"
              ? `${isConzRoute(raw) ? ui.conzTag + " · " : ""}${raw.grade} · ${raw.aspect}${isUserSelected(raw) ? ` · ${ui.userPick}` : ""}`
              : `${ui.match} ${match.total}% · ${r.dayLabel}${isUserSelected(raw) ? ` · ${ui.userPick}` : ""}`
          }</p>
          <h1>${isUserSelected(raw) ? userPickMark() : ""}${raw.name}</h1>
          <p class="lede">${raw.wall} · ${raw.massif}</p>
          ${voteButtons(raw.id)}
        </div>
        <div class="detail-actions">
          ${navButtons(raw.id)}
          <button type="button" class="pdf-btn" data-pdf="${raw.id}">${ui.pdf}</button>
          <a class="back" href="${listHref()}">${raw.region === "dolomites" ? ui.doloBack : ui.back}</a>
        </div>
      </div>
      ${
        logistics(raw.id) || window.ROUTE_COORDS[raw.id] || raw.lat != null
          ? `<div id="detail-map" class="map-frame map-frame-sm" role="region"></div>`
          : ""
      }
      ${parkingBlock(raw.id)}
      ${raw.region === "dolomites" ? "" : ebikeBlock(raw.id)}
      ${raw.region === "dolomites" ? "" : jamHTML(raw.id)}
      ${betaHTML(raw.id)}
      <section class="block media topo-block" data-zoom-set>
        <h2>${ui.topo}</h2>
        ${
          imgs.length
            ? `<div class="topo-tiles">${imgs
                .map(
                  (src) => `<button type="button" class="zoom-thumb" data-zoom-src="${src}" data-zoom-kind="topo">
            <img src="${src}" alt="${raw.name} topo" loading="lazy">
            <span class="zoom-hint">${ui.zoomHint}</span>
          </button>`
                )
                .join("")}</div>`
            : `<p>${ui.noTopo}</p>`
        }
        ${
          raw.topoPage
            ? `<p class="topo-source"><a href="${raw.topoPage}" target="_blank" rel="noopener">${ui.topoPage}</a></p>`
            : ""
        }
      </section>
      <section class="block media">
        <h2>${ui.photos}</h2>
        ${galleryHTML(raw.id, raw.name)}
      </section>
      ${raw.region === "dolomites" ? "" : matchBars(raw)}
      <dl class="factgrid">
        <div class="fact"><dt>${raw.region === "dolomites" ? ui.approachFrom : ui.driveFrom}</dt><dd>${raw.drive}</dd></div>
        <div class="fact"><dt>${ui.via}</dt><dd>${r.via || raw.via}</dd></div>
        <div class="fact"><dt>${ui.aspect}</dt><dd>${raw.aspect}</dd></div>
        <div class="fact"><dt>${ui.grade}</dt><dd>${raw.grade}</dd></div>
        <div class="fact"><dt>${ui.pitchesH}</dt><dd>${raw.pitches}</dd></div>
        <div class="fact"><dt>${ui.protection}</dt><dd>${protLabel(raw.protection)}</dd></div>
      </dl>
      <div class="cols">
        <div>
          <section class="block"><h2>${ui.why}</h2><p>${r.why}</p></section>
          <section class="block"><h2>${ui.gradeNote}</h2><p>${r.gradeNote}</p></section>
          <section class="block"><h2>${ui.approach}</h2><p>${r.approach}</p></section>
          <section class="block"><h2>${ui.descent}</h2><p>${r.descent}</p></section>
          <section class="block"><h2>${ui.weekend}</h2><p>${r.weekend}</p></section>
          <section class="block dont"><h2>${ui.dont}</h2><ul>${(r.dont || []).map((d) => `<li>${d}</li>`).join("")}</ul></section>
        </div>
        <aside>
          <section class="block"><h2>${ui.gear}</h2><ul class="gear">${(r.gear || []).map((g) => `<li>${g}</li>`).join("")}</ul></section>
          <section class="block"><h2>${ui.protection}</h2><p>${r.protectionNote}</p></section>
          <section class="block"><h2>${ui.also}</h2><p>${r.neighbor}</p></section>
          <section class="block">
            <div class="links">
              ${navButtons(raw.id)}
              <button type="button" class="pdf-btn" data-pdf="${raw.id}">${ui.pdf}</button>
            </div>
          </section>
        </aside>
      </div>`;
  }

  function berryIcon() {
    return L.divIcon({
      className: "berry-pin",
      iconSize: [22, 22],
      iconAnchor: [11, 11],
      popupAnchor: [0, -12]
    });
  }

  function ensureMap() {
    if (map || !window.L) return;
    map = L.map("map", { scrollWheelZoom: false, tap: true });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 18
    }).addTo(map);
    markersLayer = L.layerGroup().addTo(map);
    map.setView([47.76, 11.56], 9);
  }

  function syncMap() {
    if (!map || !markersLayer) return;
    markersLayer.clearLayers();
    const ui = t();
    const pts = [];
    visibleRoutes().forEach((raw) => {
      const c = window.ROUTE_COORDS[raw.id] || (raw.lat != null ? { lat: raw.lat, lng: raw.lng } : null);
      if (!c) return;
      const r = localized(raw);
      pts.push([c.lat, c.lng]);
      const m = L.marker([c.lat, c.lng], { icon: berryIcon() }).addTo(markersLayer);
      m.bindPopup(
        `<strong>${raw.name}</strong><br>${raw.wall}<br>${raw.grade}<br><a href="${routeHref(raw.id)}">${ui.openRoute}</a>`
      );
      m.on("click", () => m.openPopup());
    });
    if (pts.length) map.fitBounds(pts, { padding: [28, 28], maxZoom: 10 });
    setTimeout(() => map.invalidateSize(), 80);
  }

  function pinIcon(kind) {
    return L.divIcon({
      className: kind === "park" ? "park-pin" : "berry-pin",
      iconSize: [22, 22],
      iconAnchor: [11, 11],
      popupAnchor: [0, -12],
      html: kind === "park" ? "P" : ""
    });
  }

  function paintMiniMap(id) {
    const el = document.getElementById("detail-map");
    if (!el || !window.L) return;
    const Lset = logistics(id);
    const r = findRoute(id);
    const start = (Lset && Lset.start) || window.ROUTE_COORDS[id] || (r && r.lat != null ? { lat: r.lat, lng: r.lng, name: r.wall } : null);
    const park = Lset && Lset.parking;
    if (!start && !park) return;
    const mini = L.map(el, { scrollWheelZoom: false, zoomControl: false, attributionControl: false });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 16 }).addTo(mini);
    const pts = [];
    if (park) {
      pts.push([park.lat, park.lng]);
      L.marker([park.lat, park.lng], { icon: pinIcon("park") })
        .addTo(mini)
        .bindPopup(park.name);
    }
    if (start) {
      pts.push([start.lat, start.lng]);
      L.marker([start.lat, start.lng], { icon: berryIcon() })
        .addTo(mini)
        .bindPopup(start.name || t().routeStart);
    }
    if (pts.length === 1) mini.setView(pts[0], 13);
    else mini.fitBounds(pts, { padding: [24, 24], maxZoom: 14 });
    setTimeout(() => mini.invalidateSize(), 80);
  }

  function applyChrome() {
    const ui = t();
    const dolo = isDolo();
    document.documentElement.lang = ui.htmlLang;
    document.body.classList.toggle("region-dolomites", dolo);
    document.title = dolo ? ui.doloTitle : ui.title;
    const brand = document.getElementById("brand-home");
    brand.setAttribute("aria-label", ui.homeAria);
    brand.setAttribute("href", listHref());
    document.getElementById("eyebrow").textContent = dolo ? ui.doloEyebrow : ui.eyebrow;
    document.getElementById("h1a").textContent = dolo ? ui.doloH1a : ui.h1a;
    document.getElementById("h1b").textContent = dolo ? ui.doloH1b : ui.h1b;
    document.getElementById("lede").innerHTML = dolo ? ui.doloLede : ui.lede;
    if (weatherBox) weatherBox.hidden = !!dolo;
    if (!dolo) {
      document.getElementById("weather-kicker").textContent = ui.weatherKicker;
      document.getElementById("weather-p1").textContent = ui.weatherP1;
      document.getElementById("weather-p2").textContent = ui.weatherP2;
    }
    paintPair();
    document.getElementById("map-title").textContent = dolo ? ui.doloMapTitle : ui.mapTitle;
    document.getElementById("map-hint").textContent = dolo ? ui.doloMapHint : ui.mapHint;
    document.getElementById("footer").textContent = dolo ? ui.doloFooter : ui.footer;
    document.getElementById("filters").setAttribute("aria-label", ui.filterAria);
    if (dolo && (filter === "sat" || filter === "sun" || filter === "top")) filter = "all";
    if (!dolo && (filter === "sport" || filter === "conz")) filter = "top";
    const allN = catalog().length;
    chips().forEach((btn) => {
      const key = btn.dataset.filter;
      let label = ui.filters[key];
      if (key === "all") label = `${ui.filters.all} ${allN}`;
      btn.textContent = label;
      btn.setAttribute("aria-pressed", String(key === filter));
      if (btn.hasAttribute("data-alps-only")) btn.hidden = !!dolo;
      if (btn.hasAttribute("data-dolo-only")) btn.hidden = !dolo;
    });
    document.querySelectorAll("[data-lang]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    });
    const whoSwitch = document.getElementById("who-switch");
    if (whoSwitch) whoSwitch.setAttribute("aria-label", ui.whoAria);
    const regionSwitch = document.getElementById("region-switch");
    if (regionSwitch) regionSwitch.setAttribute("aria-label", ui.regionAria);
    document.querySelectorAll("[data-region]").forEach((btn) => {
      const on = btn.dataset.region === region;
      btn.setAttribute("aria-pressed", String(on));
      const kicker = btn.querySelector(".region-kicker");
      const name = btn.querySelector(".region-name");
      const meta = btn.querySelector(".region-meta");
      if (kicker) kicker.textContent = ui.regionKicker;
      if (btn.dataset.region === "dolomites") {
        if (name) name.textContent = ui.regionDolo;
        if (meta) meta.textContent = ui.regionDoloMeta;
      } else {
        if (name) name.textContent = ui.regionAlps;
        if (meta) meta.textContent = ui.regionAlpsMeta;
      }
    });
    paintLikesNav();
    paintWho();
  }

  function defaultPair() {
    const scored = scoredPool();
    const recommendable = (x) => x.r.overGrade !== true && !(x.match && x.match.tooLong);
    const sat = scored.find((x) => x.r.day === "sat" && recommendable(x) && !x.r.sportCrag);
    const sun = scored.find((x) => x.r.day === "sun" && recommendable(x) && !x.r.sportCrag && (!sat || x.r.id !== sat.r.id));
    return { sat: sat && sat.r, sun: sun && sun.r };
  }

  function paintPair() {
    if (!pair) return;
    const ui = t();
    const picks = userSelectedRoutes();
    pair.classList.toggle("has-pick", picks.length > 0);
    pair.classList.toggle("dolo-book-pair", isDolo());
    let lead;
    if (isDolo()) {
      const pages = conzPages();
      const n = pages.length;
      const cover = pages[0] && pages[0].src ? localSrc(pages[0].src) : "";
      lead = `
      <a class="book-tile" href="#/dolomites/book">
        <div class="kicker" id="sat-kicker">${ui.bookKicker}</div>
        <div class="book-tile-body">
          ${cover ? `<img class="book-tile-cover" src="${cover}" alt="">` : ""}
          <div>
            <h2>${ui.bookTitle}</h2>
            <p id="sat-blurb">${ui.bookBlurb}${n ? ` · ${n} pages` : ""}</p>
            <span class="book-tile-cta">${ui.bookOpen}</span>
          </div>
        </div>
      </a>`;
    } else {
      lead = `
      <a href="#/rotspitz">
        <div class="kicker" id="sat-kicker">${ui.satKicker}</div>
        <h2>Hosentöter</h2>
        <p id="sat-blurb">${ui.satBlurb}</p>
      </a>
      <a href="#/buchstein-nordkante">
        <div class="kicker" id="sun-kicker">${ui.sunKicker}</div>
        <h2>Buchstein Nordkante</h2>
        <p id="sun-blurb">${ui.sunBlurb}</p>
      </a>`;
    }
    const pickTiles = picks
      .map(
        (r) => `<a class="user-pick-tile" href="${routeHref(r.id)}">
        <div class="kicker user-pick-kicker">${userPickMark()}${ui.userPick}</div>
        <h2>${r.name}</h2>
        <p>${r.wall} · ${r.drive} · ${r.grade}</p>
      </a>`
      )
      .join("");
    pair.innerHTML = lead + pickTiles;
  }

  function unbindBookKeys() {
    if (bookKeyHandler) {
      window.removeEventListener("keydown", bookKeyHandler);
      bookKeyHandler = null;
    }
  }

  function showList() {
    unbindBookKeys();
    list.classList.remove("hidden");
    pair.classList.remove("hidden");
    mapBox.classList.remove("hidden");
    mast.classList.remove("hidden");
    detail.classList.remove("open");
    detail.hidden = true;
    picksEl.hidden = true;
    if (bookEl) bookEl.hidden = true;
    document.title = isDolo() ? t().doloTitle : t().title;
    if (window.SXZoom) window.SXZoom.close();
    applyChrome();
    renderGrid();
    setTimeout(() => map && map.invalidateSize(), 100);
    window.scrollTo(0, 0);
  }

  function bindPdf(root, id) {
    root.querySelectorAll("[data-pdf]").forEach((pdfBtn) => {
      pdfBtn.addEventListener("click", async () => {
        pdfBtn.disabled = true;
        try {
          await window.downloadRoutePdf(id);
        } finally {
          pdfBtn.disabled = false;
        }
      });
    });
  }

  function mountDetail(r) {
    if (window.SXZoom) window.SXZoom.close();
    detail.innerHTML = detailHTML(r);
    bindPdf(detail, r.id);
    bindVotes(detail);
    if (window.SXZoom) window.SXZoom.bind(detail);
  }

  function showDetail(id) {
    const r = findRoute(id);
    if (!r) {
      showList();
      return;
    }
    unbindBookKeys();
    if (r.region === "dolomites") region = "dolomites";
    else region = "alps";
    localStorage.setItem(REGION_KEY, region);
    list.classList.add("hidden");
    pair.classList.add("hidden");
    mapBox.classList.add("hidden");
    mast.classList.add("hidden");
    picksEl.hidden = true;
    if (bookEl) bookEl.hidden = true;
    detail.hidden = false;
    detail.classList.add("open");
    applyChrome();
    pullParty().then(() => {
      mountDetail(r);
      paintMiniMap(id);
    });
    window.scrollTo(0, 0);
    document.title = `${r.name} · Strawberry Express`;
  }

  function bookHref(pageIdx) {
    return `#/dolomites/book/${pageIdx}`;
  }

  function bookHTML(pageIdx) {
    const ui = t();
    const pages = conzPages();
    const total = pages.length;
    if (!total) {
      return `<div class="book-head"><a class="back" href="#/dolomites">${ui.bookBack}</a><p>${ui.bookNoRoute}</p></div>`;
    }
    const idx = Math.max(0, Math.min(total - 1, pageIdx | 0));
    bookPage = idx;
    const page = pages[idx];
    const src = localSrc(page.src);
    const roleKey = page.role && ui.bookRole[page.role] ? page.role : "other";
    const roleLabel = ui.bookRole[roleKey] || page.role || "";
    const linked = routeForGuidebookPage(page);
    const prevDisabled = idx <= 0 ? "disabled" : "";
    const nextDisabled = idx >= total - 1 ? "disabled" : "";
    const pageLabel = ui.bookPageOf.replace("{n}", String(idx + 1)).replace("{total}", String(total));
    const guide = window.CONZ_GUIDEBOOK || {};
    return `
      <div class="book-head">
        <div>
          <p class="eyebrow">${ui.bookKicker} · ${guide.author || "Conz"}</p>
          <h1>${guide.title || ui.bookTitle}</h1>
          <p class="lede">${page.label || ""}</p>
        </div>
        <div class="book-actions">
          <a class="back" href="#/dolomites">${ui.bookBack}</a>
        </div>
      </div>
      <div class="book-stage" data-zoom-set>
        <button type="button" class="book-nav book-prev" data-book-nav="prev" ${prevDisabled} aria-label="${ui.bookPrev}">‹</button>
        <figure class="book-page">
          ${
            src
              ? `<button type="button" class="zoom-thumb book-zoom" data-zoom-src="${src}" data-zoom-kind="topo">
            <img src="${src}" alt="${page.label || ui.bookTitle}" loading="eager">
            <span class="zoom-hint">${ui.zoomHint}</span>
          </button>`
              : `<p>${ui.noTopo}</p>`
          }
          <figcaption>
            <span class="book-role">${roleLabel}</span>
            <span class="book-count">${pageLabel}${page.page != null ? ` · p.${page.page}` : ""}</span>
          </figcaption>
        </figure>
        <button type="button" class="book-nav book-next" data-book-nav="next" ${nextDisabled} aria-label="${ui.bookNext}">›</button>
      </div>
      <div class="book-footer">
        ${
          linked
            ? `<a class="nav-btn nav-btn-start" href="${routeHref(linked.id)}">${ui.bookOpenRoute} · ${linked.name}</a>`
            : `<p class="book-no-route">${ui.bookNoRoute}</p>`
        }
        <div class="book-pager">
          <button type="button" class="chip" data-book-nav="prev" ${prevDisabled}>${ui.bookPrev}</button>
          <button type="button" class="chip" data-book-nav="next" ${nextDisabled}>${ui.bookNext}</button>
        </div>
      </div>`;
  }

  function goBookPage(delta) {
    const pages = conzPages();
    if (!pages.length) return;
    const next = Math.max(0, Math.min(pages.length - 1, bookPage + delta));
    if (next === bookPage && delta !== 0) return;
    location.hash = bookHref(next);
  }

  function showBook(pageIdx) {
    region = "dolomites";
    localStorage.setItem(REGION_KEY, region);
    list.classList.add("hidden");
    pair.classList.add("hidden");
    mapBox.classList.add("hidden");
    mast.classList.add("hidden");
    detail.hidden = true;
    detail.classList.remove("open");
    picksEl.hidden = true;
    if (!bookEl) {
      showList();
      return;
    }
    bookEl.hidden = false;
    applyChrome();
    bookEl.innerHTML = bookHTML(pageIdx);
    if (window.SXZoom) {
      window.SXZoom.close();
      window.SXZoom.bind(bookEl);
    }
    bookEl.querySelectorAll("[data-book-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        goBookPage(btn.dataset.bookNav === "prev" ? -1 : 1);
      });
    });
    unbindBookKeys();
    bookKeyHandler = (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goBookPage(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goBookPage(1);
      } else if (e.key === "Escape") {
        location.hash = "#/dolomites";
      }
    };
    window.addEventListener("keydown", bookKeyHandler);
    document.title = `${t().bookTitle} · Strawberry Express`;
    window.scrollTo(0, 0);
  }

  function picksHTML() {
    const ui = t();
    const byId = Object.fromEntries(allRoutes().map((r) => [r.id, r]));
    const liked = likedUnion().map((id) => byId[id]).filter(Boolean);
    const rejected = rejectedUnion().map((id) => byId[id]).filter(Boolean);
    const likedCards = liked.length
      ? `<div class="grid">${liked.map((raw) => cardHTML(raw, true)).join("")}</div>`
      : `<p class="picks-empty">${ui.likesEmpty}</p>`;
    const rejectedCards = rejected.length
      ? `<ul class="picks-pass">${rejected
          .map((raw) => {
            const passers = whoRejected(raw.id).map((p) => NAMES[p]).join(" · ");
            return `<li><a href="${routeHref(raw.id)}">${raw.name}</a><span>${raw.grade} · ${passers}</span>${voteButtons(raw.id)}</li>`;
          })
          .join("")}</ul>`
      : `<p class="picks-empty">${ui.rejectedEmpty}</p>`;
    const allRows = allRoutes().map((raw) => {
      const tag = raw.region === "dolomites" ? ui.regionDoloTag : ui.regionAlpsTag;
      return `<li class="picks-row">
        <a href="${routeHref(raw.id)}">
          <strong>${raw.name}</strong>
          <span><span class="region-tag${raw.region === "dolomites" ? " dolomites" : ""}">${tag}</span> ${raw.wall} · ${raw.grade}</span>
          ${peopleChips(raw.id)}
        </a>
        ${voteButtons(raw.id)}
      </li>`;
    }).join("");
    return `
      <div class="picks-head">
        <p class="eyebrow">${ui.likesNav} · ${NAMES[who]}</p>
        <h1>${ui.likesTitle}</h1>
        <p class="lede">${ui.likesHint}</p>
        <a class="back" href="${listHref()}">${isDolo() ? ui.doloBack : ui.back}</a>
      </div>
      ${likedCards}
      <h2>${ui.rejectedTitle}</h2>
      ${rejectedCards}
      <h2>${ui.likesAll}</h2>
      <ul class="picks-all">${allRows}</ul>`;
  }

  function showPicks() {
    unbindBookKeys();
    list.classList.add("hidden");
    pair.classList.add("hidden");
    mapBox.classList.add("hidden");
    mast.classList.add("hidden");
    detail.hidden = true;
    detail.classList.remove("open");
    if (bookEl) bookEl.hidden = true;
    picksEl.hidden = false;
    if (window.SXZoom) window.SXZoom.close();
    applyChrome();
    function mountPicks() {
      picksEl.innerHTML = picksHTML();
      bindVotes(picksEl, mountPicks);
    }
    pullParty().then(mountPicks);
    document.title = `${t().likesTitle} · Strawberry Express`;
    window.scrollTo(0, 0);
  }

  function setWho(next) {
    if (!PEOPLE.includes(next)) return;
    who = next;
    localStorage.setItem(WHO_KEY, who);
    paintWho();
    route();
  }

  function route() {
    const parsed = parseHash();
    if (parsed.region) {
      const prev = region;
      region = parsed.region;
      localStorage.setItem(REGION_KEY, region);
      if (prev !== region) filter = isDolo() ? "all" : "top";
    }
    if (parsed.view === "likes") showPicks();
    else if (parsed.view === "book") showBook(parsed.page || 0);
    else if (parsed.view === "detail") showDetail(parsed.id);
    else showList();
  }

  function setLang(next) {
    lang = next;
    localStorage.setItem("sx-lang", lang);
    route();
  }

  document.getElementById("lang-switch").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lang]");
    if (btn) setLang(btn.dataset.lang);
  });

  document.getElementById("who-switch").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-who]");
    if (btn) setWho(btn.dataset.who);
  });

  document.getElementById("filters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    filter = btn.dataset.filter;
    chips().forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.filter === filter)));
    renderGrid();
  });

  window.addEventListener("hashchange", route);
  applyChrome();
  ensureMap();
  pullParty().then(route);
  setInterval(() => {
    pullParty().then(() => {
      const h = location.hash.replace(/^#\/?/, "");
      if (h === "likes" || h === "dolomites/likes") {
        const y = window.scrollY;
        picksEl.innerHTML = picksHTML();
        bindVotes(picksEl, async () => {
          await pullParty();
          picksEl.innerHTML = picksHTML();
        });
        window.scrollTo(0, y);
      } else {
        paintVoteButtons(document);
      }
    });
  }, 8000);
})();
