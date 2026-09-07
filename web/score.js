/* Match % against the locked selection parameters (Bad Tölz, heat
   weekend, max UIAA 6, north shade, well-protected multi-pitch). */
window.SELECTION = {
  home: "Bad Tölz",
  region: "alps",
  maxDriveMin: 120,
  sweetDriveMin: 40,
  maxGrade: 6,
  preferGradeLo: 4,
  preferGradeHi: 5.5,
  heat: true,
  maxPitches: 10,
  topN: 12,
  weights: {
    aspect: 26,
    grade: 22,
    drive: 20,
    protection: 14,
    style: 10,
    day: 5,
    ebike: 10
  }
};

/* Dolomites trip area: same grade / pitch / shade / protection locks.
   Drive from Tölz is not a filter. Approach (walk from parking or lift) replaces e-bike. */
window.SELECTION_DOLOMITES = {
  home: "Dolomites",
  region: "dolomites",
  maxDriveMin: null,
  sweetDriveMin: null,
  maxGrade: 6,
  preferGradeLo: 4,
  preferGradeHi: 5.5,
  heat: true,
  maxPitches: 10,
  topN: 12,
  weights: {
    aspect: 30,
    grade: 26,
    protection: 24,
    style: 12,
    /* day weight off — no Sat/Sun weather split on Dolomites */
    day: 0,
    approach: 8
  }
};

(function () {
  function selOf(sel) {
    return sel || window.SELECTION;
  }

  function parseDriveMin(drive) {
    if (!drive) return 90;
    const nums = String(drive).match(/(\d+):(\d+)/g);
    if (!nums || !nums.length) return 90;
    const mins = nums.map((p) => {
      const [h, m] = p.split(":").map(Number);
      return h * 60 + m;
    });
    return mins.reduce((a, b) => a + b, 0) / mins.length;
  }

  function parseUiaa(grade) {
    if (!grade) return 5;
    const s = String(grade);
    const fr = s.match(/\b([4-8])([abc])\+?\b/i);
    if (fr && !/UIAA/i.test(s)) {
      const n = Number(fr[1]);
      const letter = fr[2].toLowerCase();
      const bump = letter === "a" ? 0 : letter === "b" ? 0.33 : 0.67;
      return n + bump + (s.includes("+") ? 0.15 : 0);
    }
    const parts = [...s.matchAll(/(\d)([+\-−])?/g)].map((m) => {
      const n = Number(m[1]);
      if (m[2] === "+") return n + 0.33;
      if (m[2] === "-" || m[2] === "−") return n - 0.33;
      return n;
    });
    if (!parts.length) return 5;
    return Math.max(...parts);
  }

  function parsePitches(r) {
    if (r && Number.isFinite(r.pitchCount)) return r.pitchCount;
    const s = String((r && r.pitches) || r || "");
    if (/scramble|hike|via.?ferrata|klettersteig/i.test(s)) return 1;
    const slash = s.match(/~?\s*(\d+)\s*(?:[–−+-]\s*(\d+))?\s*\//);
    if (slash) {
      const n = Math.max(Number(slash[1]), slash[2] ? Number(slash[2]) : Number(slash[1]));
      if (n <= 30) return n;
    }
    const range = s.match(/^\s*~?\s*(\d+)\s*[–−-]\s*(\d+)/);
    if (range) {
      const n = Math.max(Number(range[1]), Number(range[2]));
      if (n <= 20) return n;
    }
    const plus = s.match(/^\s*(\d+)\+/);
    if (plus && Number(plus[1]) <= 20) return Number(plus[1]) + 1;
    const height = parseHeight(s);
    if (/short|kurz/i.test(s)) return 3;
    if (/several/i.test(s)) return 6;
    if (/^\s*~?\d+\s*m/i.test(s) || /wall/i.test(s)) {
      if (height >= 320) return 12;
      if (height >= 200) return 8;
      if (height >= 80) return 4;
      return 3;
    }
    if (/long|ridge|lang|multi-pitch alpine/i.test(s)) return height >= 300 ? 12 : 8;
    return 6;
  }

  function overPitchCap(r, sel) {
    const n = parsePitches(r);
    const cap = (selOf(sel).maxPitches) || 10;
    return n > cap;
  }

  function parseHeight(pitches) {
    const m = String(pitches || "").match(/(\d{2,4})\s*m/i);
    return m ? Number(m[1]) : 0;
  }

  function aspectKey(aspect) {
    return String(aspect || "")
      .toUpperCase()
      .replace(/\s+/g, "")
      .replace(/NORD/g, "N")
      .replace(/OST/g, "E")
      .replace(/SÜD|SUED/g, "S")
      .replace(/WEST/g, "W");
  }

  function aspectScore(aspect) {
    const a = aspectKey(aspect);
    if (a === "N") return 100;
    if (a === "NW" || a === "NE" || a === "N/NE" || a === "N/NW") return 88;
    if (a.includes("N") && !a.includes("S")) return 80;
    if (a === "E" || a === "W") return 48;
    if (a === "MIXED" || a.includes("/")) return 42;
    if (a === "S" || a === "SW" || a === "SE" || a.includes("S")) return 8;
    return 40;
  }

  function gradeScore(r, uiaa, sel) {
    const S = selOf(sel);
    if (r.overGrade === true) return 8;
    if (uiaa > S.maxGrade + 0.05) return 12;
    if (r.overGrade === "partial") return 55;
    const lo = S.preferGradeLo;
    const hi = S.preferGradeHi;
    if (uiaa >= lo && uiaa <= hi) return 100;
    if (uiaa < lo) return 78 - Math.min(24, (lo - uiaa) * 14);
    if (uiaa <= S.maxGrade) return 86 - (uiaa - hi) * 18;
    return 20;
  }

  function driveScore(min, sel) {
    const S = selOf(sel);
    const cap = S.maxDriveMin;
    const sweet = S.sweetDriveMin;
    if (cap == null) return 70;
    if (min <= sweet) return 100;
    if (min <= 70) return 100 - ((min - sweet) / (70 - sweet)) * 24;
    if (min <= cap) return Math.max(32, 76 - ((min - 70) / (cap - 70)) * 44);
    return Math.max(8, 28 - (min - cap) / 4);
  }

  function approachScore(r) {
    const min = Number.isFinite(r.approachMin)
      ? r.approachMin
      : parseDriveMin(r.drive || r.approach);
    if (min <= 20) return 100;
    if (min <= 45) return 88;
    if (min <= 75) return 70;
    if (min <= 120) return 48;
    return 28;
  }

  function protScore(p) {
    const key = String(p || "").toLowerCase();
    if (key === "plaisir") return 100;
    if (key === "alpine-bolted") return 84;
    if (key === "plaisir + alpine") return 78;
    if (key === "mixed") return 56;
    if (key === "via-ferrata") return 18;
    if (key === "alpine") return 40;
    return 50;
  }

  function styleScore(r, pitchN) {
    if (String(r.protection).includes("via-ferrata")) return 10;
    if (r.sportCrag) return 88;
    if (pitchN >= 3) return 100;
    if (pitchN === 2) return 78;
    return 28;
  }

  function ebikeScore(r) {
    const L = window.routeLogistics && window.routeLogistics(r.id);
    if (!L || !L.ebike) return 40;
    const e = L.ebike;
    if (e.kind === "forest" && e.saveMin >= 40) return 100;
    if ((e.kind === "forest" || e.kind === "hut") && e.saveMin >= 20) return 86;
    if (e.kind === "hut" && e.saveMin >= 10) return 70;
    if (e.kind === "skip") return 48;
    if (e.kind === "bahn") return 42;
    if (e.kind === "none") return 22;
    return 40;
  }

  function dayScore(r, pitchN, height) {
    if (r.sportCrag) return r.day === "sun" ? 100 : 70;
    const long = pitchN >= 8 || height >= 280;
    const short = pitchN <= 4 || (height > 0 && height <= 120);
    if (r.day === "sat") return long ? 100 : short ? 62 : 84;
    if (r.day === "sun") return short ? 100 : long ? 38 : 70;
    return 70;
  }

  function weighted(parts, sel) {
    const W = selOf(sel).weights;
    let sum = 0;
    let wsum = 0;
    Object.keys(W).forEach((k) => {
      sum += ((parts[k] || 0) / 100) * W[k];
      wsum += W[k];
    });
    return Math.round((sum / wsum) * 100);
  }

  window.matchScore = function matchScore(r, sel) {
    const S = selOf(sel);
    const W = S.weights;
    const min = r.driveMin || parseDriveMin(r.drive);
    const uiaa = r.gradeUiaa || parseUiaa(r.grade);
    const pitchN = parsePitches(r);
    const height = parseHeight(r.pitches);
    const parts = {
      aspect: aspectScore(r.aspect),
      grade: gradeScore(r, uiaa, S),
      protection: protScore(r.protection),
      style: styleScore(r, pitchN),
      day: dayScore(r, pitchN, height)
    };
    if ("drive" in W) parts.drive = driveScore(min, S);
    if ("ebike" in W) parts.ebike = ebikeScore(r);
    if ("approach" in W) parts.approach = approachScore(r);
    let total = weighted(parts, S);
    if (S.heat && aspectScore(r.aspect) <= 10) total = Math.min(total, 38);
    if (r.overGrade === true) total = Math.min(total, 42);
    if (overPitchCap(r, S)) total = Math.min(total, 36);
    return {
      total,
      parts,
      driveMin: Math.round(min),
      uiaa: Math.round(uiaa * 10) / 10,
      pitches: pitchN,
      tooLong: overPitchCap(r, S)
    };
  };

  window.pitchCount = parsePitches;
  window.overPitchCap = overPitchCap;

  window.scoreAll = function scoreAll(routes, sel) {
    return (routes || window.ROUTES)
      .map((r) => {
        const match = window.matchScore(r, sel);
        return { r, match };
      })
      .sort((a, b) => b.match.total - a.match.total || (a.r.rank || 99) - (b.r.rank || 99));
  };
})();
