// Luskavex — small, dependency-free enhancements.
// No innerHTML, no storage, no third-party requests. The page works without this file.
(function () {
  "use strict";
  var d = document, w = window;
  d.documentElement.classList.add("js");
  var yr = d.getElementById("yr"); if (yr) yr.textContent = String(new Date().getFullYear());

  // services: accessible tabs (click, hover on desktop, arrow keys)
  var tabs = Array.prototype.slice.call(d.querySelectorAll('[role="tab"]'));
  function select(t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", String(on));
      x.tabIndex = on ? 0 : -1;
      var p = d.getElementById(x.getAttribute("aria-controls"));
      if (p) p.classList.toggle("on", on);
    });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.tabIndex = i === 0 ? 0 : -1;
    t.addEventListener("click", function () { select(t); });
    t.addEventListener("mouseenter", function () { if (w.matchMedia("(hover: hover)").matches) select(t); });
    t.addEventListener("keydown", function (e) {
      var k = e.key, n = tabs.length, j = -1;
      if (k === "ArrowDown" || k === "ArrowRight") j = (i + 1) % n;
      else if (k === "ArrowUp" || k === "ArrowLeft") j = (i - 1 + n) % n;
      else if (k === "Home") j = 0; else if (k === "End") j = n - 1;
      if (j >= 0) { e.preventDefault(); select(tabs[j], true); }
    });
  });

  // hero: live measurement of this very page (real numbers from the browser)
  function set(id, text, good) {
    var el = d.getElementById(id); if (!el) return;
    el.textContent = text; if (good) el.classList.add("good");
  }
  function measure() {
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    var res = performance.getEntriesByType ? performance.getEntriesByType("resource") : [];
    var ms = nav ? Math.round(nav.loadEventEnd || nav.domComplete || nav.duration) : 0;
    set("m-load", ms > 0 ? ms + " ms" : "—", ms > 0);
    var bytes = (nav ? nav.transferSize || 0 : 0), ext = 0;
    res.forEach(function (r) { bytes += r.transferSize || 0; if (r.name.indexOf(location.origin) !== 0) ext++; });
    set("m-req", (res.length + 1) + (bytes ? " · " + (bytes / 1024).toFixed(1) + " KB" : ""), true);
    set("m-cookie", d.cookie ? String(d.cookie.split(";").length) : "0", !d.cookie);
    set("m-ext", String(ext), ext === 0);
  }
  if (d.readyState === "complete") setTimeout(measure, 0); else w.addEventListener("load", function () { setTimeout(measure, 0); });

  // hero: the security headers this server actually sent (same-origin HEAD request)
  if (location.protocol === "http:" || location.protocol === "https:") {
    fetch(location.pathname, { method: "HEAD", cache: "no-store" }).then(function (r) {
      var names = ["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy"];
      var ul = d.getElementById("m-head"), found = 0;
      names.forEach(function (n) {
        var v = r.headers.get(n); if (!v) return;
        if (!found) ul.textContent = "";
        found++;
        var li = d.createElement("li"), b = d.createElement("b"), s = d.createElement("span");
        b.textContent = n; s.textContent = v; li.appendChild(b); li.appendChild(s); ul.appendChild(li);
      });
    }).catch(function () {});
  }
})();
