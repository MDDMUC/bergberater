/* Simple site password gate. Session-only; not real DRM for direct asset URLs. */
(function () {
  const KEY = "sx-gate-v1";
  // Change this string if you want a different password.
  const PASS = "strawberry";

  function unlocked() {
    try {
      return sessionStorage.getItem(KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function unlock() {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch (_) {}
    document.documentElement.classList.remove("gate-locked");
    document.documentElement.classList.add("gate-open");
    const el = document.getElementById("sx-gate");
    if (el) el.remove();
  }

  function lockUi() {
    document.documentElement.classList.add("gate-locked");
    document.documentElement.classList.remove("gate-open");
  }

  function build() {
    if (document.getElementById("sx-gate")) return;
    const gate = document.createElement("div");
    gate.id = "sx-gate";
    gate.setAttribute("role", "dialog");
    gate.setAttribute("aria-modal", "true");
    gate.setAttribute("aria-labelledby", "sx-gate-title");
    gate.innerHTML =
      '<div class="sx-gate-card">' +
      '<img class="sx-gate-logo" src="assets/logo.png" alt="" width="72" height="76">' +
      '<p class="sx-gate-kicker">Strawberry Express</p>' +
      '<h1 id="sx-gate-title">Private trip board</h1>' +
      "<p class=\"sx-gate-lede\">Password required. Guidebook photos stay behind this gate.</p>" +
      '<form id="sx-gate-form" autocomplete="current-password">' +
      '<label class="sx-gate-label" for="sx-gate-input">Password</label>' +
      '<input id="sx-gate-input" name="password" type="password" autocomplete="current-password" required autofocus>' +
      '<p class="sx-gate-err" id="sx-gate-err" hidden>Wrong password.</p>' +
      '<button type="submit" class="sx-gate-btn">Open</button>' +
      "</form>" +
      "</div>";
    document.body.appendChild(gate);

    const form = document.getElementById("sx-gate-form");
    const input = document.getElementById("sx-gate-input");
    const err = document.getElementById("sx-gate-err");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const val = (input.value || "").trim();
      if (val === PASS) {
        unlock();
        return;
      }
      err.hidden = false;
      input.value = "";
      input.focus();
    });
  }

  if (unlocked()) {
    document.documentElement.classList.remove("gate-locked");
    document.documentElement.classList.add("gate-open");
    return;
  }

  lockUi();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", build);
  } else {
    build();
  }
})();
