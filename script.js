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

  // ---------- helpers ----------
  function $(id) { return d.getElementById(id); }
  function el(tag, cls, text) {
    var e = d.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var reduce = w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function flash(node, msg) {
    if (!node) return;
    node.textContent = msg;
    clearTimeout(node._t);
    node._t = setTimeout(function () { node.textContent = ""; }, 2400);
  }
  function copy(text, stat) {
    function fallback() {
      var t = el("textarea", "sr"); t.value = text; t.setAttribute("readonly", "");
      d.body.appendChild(t); t.select();
      var ok = false; try { ok = d.execCommand("copy"); } catch (e) {}
      d.body.removeChild(t);
      flash(stat, ok ? "Kopyalandı ✓" : "Kopyalanamadı, elle seçin");
    }
    if (navigator.clipboard && w.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { flash(stat, "Kopyalandı ✓"); }, fallback);
    } else fallback();
  }
  function trKey(s) {
    return String(s).toLocaleLowerCase("tr").replace(/[çğıöşüâî]/g, function (c) {
      return { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i" }[c];
    });
  }
  function goTo(id) {
    var t = $(id); if (!t) return;
    // offsetTop ignores the reveal transform, so the target lands exactly under the nav
    var y = 0, e = t; while (e) { y += e.offsetTop; e = e.offsetParent; }
    w.scrollTo({ top: Math.max(0, y - 80), behavior: reduce ? "auto" : "smooth" });
    if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");
    t.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, "", "#" + id);
  }

  // ---------- nav: mobile menu ----------
  var nav = d.querySelector(".nav"), burger = $("burger"), menu = $("menu");
  function setMenu(open) {
    if (!burger) return;
    nav.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
  }
  if (burger && menu) {
    burger.hidden = false;
    burger.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    d.addEventListener("click", function (e) { if (nav.classList.contains("open") && !nav.contains(e.target)) setMenu(false); });
    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); burger.focus(); }
    });
    w.addEventListener("resize", function () { if (w.innerWidth > 1020) setMenu(false); });
  }

  // ---------- scroll: progress bar, back-to-top, current section ----------
  var prog = $("prog"), totop = $("totop");
  if (totop) totop.hidden = false;
  var links = menu ? Array.prototype.slice.call(menu.querySelectorAll('a[href^="#"]')) : [];
  var secs = links.map(function (a) { return $(a.getAttribute("href").slice(1)); });
  var ticking = false;
  function onScroll() {
    ticking = false;
    var h = d.documentElement, y = w.scrollY || h.scrollTop, max = h.scrollHeight - h.clientHeight;
    if (prog) prog.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
    if (totop) totop.classList.toggle("on", y > h.clientHeight * 0.9);
    var cur = -1, line = h.clientHeight * 0.35;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) cur = i; });
    if (max > 0 && max - y < 4) cur = secs.length - 1;
    links.forEach(function (a, i) {
      if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  function queue() { if (!ticking) { ticking = true; w.requestAnimationFrame(onScroll); } }
  w.addEventListener("scroll", queue, { passive: true });
  w.addEventListener("resize", queue);
  onScroll();

  // ---------- reveal on scroll ----------
  if ("IntersectionObserver" in w && !reduce) {
    var groups = [".sec-head", ".job", ".steps li", ".rules p", ".plan", ".tool", ".faq details", ".gh"];
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("seen"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    groups.forEach(function (sel) {
      Array.prototype.forEach.call(d.querySelectorAll(sel), function (e, i) {
        if (e.closest(".hero")) return;
        e.classList.add("rv");
        e.style.transitionDelay = (i % 4) * 70 + "ms";
        io.observe(e);
      });
    });
  }

  // ---------- quick jump palette (Ctrl+K or /) ----------
  var kp = $("kp"), kq = $("kp-q"), kl = $("kp-list"), kopen = $("k-open");
  if (kp && kq && kl) {
    var ITEMS = [
      { t: "Hizmetler", k: "bölüm", go: "hizmetler" },
      { t: "Web geliştirme", k: "hizmet", tab: "t1", x: "site" },
      { t: "Mobil uygulama", k: "hizmet", tab: "t2", x: "flutter android ios" },
      { t: "Özel yazılım", k: "hizmet", tab: "t3", x: "masaüstü komut satırı" },
      { t: "Yapay zekâ ve otomasyon", k: "hizmet", tab: "t4", x: "ml betik" },
      { t: "Arayüz tasarımı", k: "hizmet", tab: "t5", x: "ui ux" },
      { t: "API ve entegrasyon", k: "hizmet", tab: "t6", x: "webhook rest" },
      { t: "İşler", k: "bölüm", go: "isler", x: "projeler açık kaynak" },
      { t: "Süreç", k: "bölüm", go: "surec", x: "adımlar" },
      { t: "Proje planlayıcı", k: "araç", go: "planla", x: "özet brief teklif" },
      { t: "Renk kontrastı", k: "araç", go: "kontrast", x: "wcag erişilebilirlik renk" },
      { t: "Sayfa ağırlığı", k: "araç", go: "agirlik", x: "hız yüklenme kb" },
      { t: "Parola üretici", k: "araç", go: "parola", x: "şifre güvenlik" },
      { t: "Sık sorulanlar", k: "bölüm", go: "sss", x: "sss soru fiyat süre" },
      { t: "İletişim", k: "bölüm", go: "iletisim", x: "ulaş" },
      { t: "Paperboard", k: "GitHub", url: "https://github.com/Luskavex/paperboard", x: "kanban pano" },
      { t: "Verdant", k: "GitHub", url: "https://github.com/Luskavex/verdant", x: "tasarım sistemi css" },
      { t: "Tempo", k: "GitHub", url: "https://github.com/Luskavex/tempo", x: "odak nefes flutter" },
      { t: "Shelf", k: "GitHub", url: "https://github.com/Luskavex/shelf", x: "dosya düzenleyici python" },
      { t: "Sift", k: "GitHub", url: "https://github.com/Luskavex/sift", x: "metin sınıflandırıcı naive bayes" },
      { t: "Hookline", k: "GitHub", url: "https://github.com/Luskavex/hookline", x: "webhook" },
      { t: "GitHub profili", k: "GitHub", url: "https://github.com/Luskavex", x: "kod" }
    ];
    ITEMS.forEach(function (it) { it.s = trKey(it.t + " " + it.k + " " + (it.x || "")); });
    var shown = [], sel = 0, lastFocus = null;
    function render() {
      var words = trKey(kq.value).split(/\s+/).filter(Boolean);
      shown = ITEMS.filter(function (it) { return words.every(function (wd) { return it.s.indexOf(wd) >= 0; }); });
      sel = Math.min(sel, Math.max(0, shown.length - 1));
      kl.textContent = "";
      if (!shown.length) { kl.appendChild(el("li", "none", "Sonuç yok")); kq.removeAttribute("aria-activedescendant"); return; }
      shown.forEach(function (it, i) {
        var li = el("li"); li.id = "kp-" + i; li.setAttribute("role", "option");
        li.setAttribute("aria-selected", String(i === sel));
        li.appendChild(el("span", null, it.t)); li.appendChild(el("small", null, it.k));
        li.addEventListener("mousemove", function () { if (sel !== i) { sel = i; mark(); } });
        li.addEventListener("click", function () { run(it); });
        kl.appendChild(li);
      });
      mark();
    }
    function mark() {
      Array.prototype.forEach.call(kl.children, function (li, i) { li.setAttribute("aria-selected", String(i === sel)); });
      var cur = $("kp-" + sel);
      if (cur) { kq.setAttribute("aria-activedescendant", cur.id); cur.scrollIntoView({ block: "nearest" }); }
    }
    function openKp() {
      if (!kp.hidden) return;
      lastFocus = d.activeElement; setMenu(false);
      kp.hidden = false; kq.value = ""; sel = 0; render(); kq.focus();
      d.documentElement.style.overflow = "hidden";
    }
    function closeKp(restore) {
      if (kp.hidden) return;
      kp.hidden = true; d.documentElement.style.overflow = "";
      if (restore && lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function run(it) {
      closeKp(false);
      if (it.url) { location.href = it.url; return; }
      if (it.tab) { var tb = $(it.tab); if (tb) { select(tb); goTo("hizmetler"); tb.focus({ preventScroll: true }); } return; }
      goTo(it.go);
    }
    kq.addEventListener("input", function () { sel = 0; render(); });
    kq.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (shown.length) { sel = (sel + 1) % shown.length; mark(); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (shown.length) { sel = (sel - 1 + shown.length) % shown.length; mark(); } }
      else if (e.key === "Enter") { e.preventDefault(); if (shown[sel]) run(shown[sel]); }
      else if (e.key === "Tab") { e.preventDefault(); }
    });
    kp.addEventListener("click", function (e) { if (e.target === kp) closeKp(true); });
    d.addEventListener("keydown", function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "") || (e.target && e.target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); if (kp.hidden) openKp(); else closeKp(true); }
      else if (e.key === "/" && !typing && kp.hidden) { e.preventDefault(); openKp(); }
      else if (e.key === "Escape" && !kp.hidden) { e.preventDefault(); closeKp(true); }
    });
    if (kopen) { kopen.hidden = false; kopen.addEventListener("click", openKp); }
  }

  // ---------- project planner ----------
  var plan = $("plan");
  if (plan) {
    var pOut = $("pl-out"), pBoy = $("pl-boy"), pBoyP = $("pl-boy-p"), pBox = plan.querySelector(".plan-out"), pStat = $("pl-stat");
    var pAd = $("pl-ad"), pNe = $("pl-ne"), pSart = $("pl-sart");
    var SIZES = [null,
      ["Küçük", "Tek parça, net bir kapsam; kısa döngülerle teslim edilir."],
      ["Orta", "Birkaç parçalı bir iş; önce çalışan bir ilk sürüm, sonra eklemeler."],
      ["Büyük", "Çok parçalı bir ürün; aşamalara bölüp her aşamayı ayrı teslim etmek en sağlıklısı."]];
    var checked = function (name) { return Array.prototype.slice.call(plan.querySelectorAll('input[name="' + name + '"]:checked')); };
    var lines = function (v) { return v.split(/\r?\n/).map(function (x) { return x.trim().replace(/^[-*•]\s*/, ""); }).filter(Boolean); };
    var build = function () {
      var tur = checked("tur")[0], oz = checked("oz"), zaman = checked("zaman")[0];
      var score = (tur ? +tur.getAttribute("data-w") : 1) + oz.reduce(function (a, x) { return a + (+x.getAttribute("data-w")); }, 0);
      var n = score <= 3 ? 1 : score <= 7 ? 2 : 3;
      pBox.setAttribute("data-boy", String(n));
      pBoy.textContent = SIZES[n][0];
      pBoyP.textContent = SIZES[n][1] + " Bu bir teklif değil; kesin plan keşif görüşmesinden sonra yazılır.";
      var t = ["# " + (pAd.value.trim() || "Proje özeti"), "",
        "- Tür: " + (tur ? tur.value : "—"),
        "- Zaman: " + (zaman ? zaman.value : "—"),
        "- Kaba kapsam: " + SIZES[n][0], "",
        "## Ne yapmalı", pNe.value.trim() || "(henüz yazılmadı)", "",
        "## Gerekli özellikler"];
      if (oz.length) oz.forEach(function (x) { t.push("- " + x.value); }); else t.push("- Temel sürüm yeterli");
      var must = lines(pSart.value);
      if (must.length) { t.push("", "## Olmazsa olmazlar"); must.forEach(function (x) { t.push("- " + x); }); }
      t.push("", "---", "Luskavex planlayıcısıyla hazırlandı · " + new Date().toLocaleDateString("tr-TR"));
      pOut.textContent = t.join("\n");
    };
    plan.addEventListener("input", build);
    plan.addEventListener("change", build);
    $("pl-kopya").addEventListener("click", function () { copy(pOut.textContent, pStat); });
    $("pl-indir").addEventListener("click", function () {
      var name = trKey(pAd.value.trim()).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "proje-ozeti";
      var url = URL.createObjectURL(new Blob([pOut.textContent + "\n"], { type: "text/markdown;charset=utf-8" }));
      var a = el("a"); a.href = url; a.download = name + ".md"; d.body.appendChild(a); a.click(); d.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      flash(pStat, name + ".md indirildi");
    });
    $("pl-sil").addEventListener("click", function () {
      Array.prototype.forEach.call(plan.querySelectorAll("input,textarea"), function (i) {
        if (i.type === "radio" || i.type === "checkbox") i.checked = i.defaultChecked; else i.value = "";
      });
      build(); flash(pStat, "Temizlendi");
    });
    build();
  }

  // ---------- tool: colour contrast (WCAG 2.2) ----------
  var kFg = $("kc-fg"), kBg = $("kc-bg");
  if (kFg && kBg) {
    var kFgT = $("kc-fg-t"), kBgT = $("kc-bg-t"), kPrev = $("kc-prev"), kOran = $("kc-oran");
    var kBadges = Array.prototype.slice.call(d.querySelectorAll("#kc-badges li"));
    var hex = function (v) {
      v = String(v).trim().toLowerCase(); if (v.charAt(0) !== "#") v = "#" + v;
      if (/^#[0-9a-f]{3}$/.test(v)) v = "#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
      return /^#[0-9a-f]{6}$/.test(v) ? v : null;
    };
    var lum = function (h) {
      var c = [1, 3, 5].map(function (i) {
        var x = parseInt(h.substr(i, 2), 16) / 255;
        return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    var kUpdate = function () {
      var f = hex(kFg.value), b = hex(kBg.value); if (!f || !b) return;
      var a = lum(f), z = lum(b), r = (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05);
      // show 2 decimals like common checkers, but never round a failing ratio up to a threshold
      var shownR = Math.round(r * 100) / 100;
      [3, 4.5, 7].forEach(function (t) { if (r < t && shownR >= t) shownR = Math.floor(r * 100) / 100; });
      kOran.textContent = shownR.toFixed(2).replace(/\.?0+$/, "") + ":1";
      kPrev.style.color = f; kPrev.style.background = b;
      kBadges.forEach(function (li) {
        var ok = r >= +li.getAttribute("data-min");
        li.classList.toggle("ok", ok); li.classList.toggle("no", !ok);
      });
    };
    var pair = function (picker, text) {
      picker.addEventListener("input", function () { text.value = picker.value; text.classList.remove("bad"); kUpdate(); });
      text.addEventListener("input", function () {
        var h = hex(text.value);
        text.classList.toggle("bad", !h);
        if (h) { picker.value = h; kUpdate(); }
      });
      text.addEventListener("blur", function () { text.value = picker.value; text.classList.remove("bad"); });
    };
    pair(kFg, kFgT); pair(kBg, kBgT);
    $("kc-swap").addEventListener("click", function () {
      var f = kFg.value; kFg.value = kBg.value; kBg.value = f;
      kFgT.value = kFg.value; kBgT.value = kBg.value; kUpdate();
    });
    kUpdate();
  }

  // ---------- tool: page weight -> load time ----------
  var saKb = $("sa-kb");
  if (saKb) {
    var saRows = Array.prototype.slice.call(d.querySelectorAll("#sa-net li"));
    var fmt = function (ms) { return ms < 1000 ? Math.round(ms) + " ms" : (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + " sn"; };
    var saUpdate = function () {
      var kb = parseFloat(saKb.value);
      var ok = kb > 0 && kb <= 100000;
      var times = saRows.map(function (li) {
        var kbps = +li.getAttribute("data-kbps"), rtt = +li.getAttribute("data-rtt");
        return ok ? 3 * rtt + (kb * 8.192 / kbps) * 1000 : 0;
      });
      var max = Math.max.apply(null, times.concat([1]));
      saRows.forEach(function (li, i) {
        li.querySelector("b").textContent = ok ? fmt(times[i]) : "—";
        li.querySelector("u").style.width = ok ? Math.max(2, times[i] / max * 100) + "%" : "0";
        li.classList.toggle("slow", ok && times[i] > 3000);
      });
    };
    saKb.addEventListener("input", saUpdate);
    $("sa-bu").addEventListener("click", function () {
      var nav0 = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
      var all = (performance.getEntriesByType ? performance.getEntriesByType("resource") : []).concat(nav0 ? [nav0] : []);
      var bytes = all.reduce(function (a, r) { return a + (r.transferSize || r.encodedBodySize || 0); }, 0);
      saKb.value = String(Math.max(1, Math.round(bytes / 1024)));
      saUpdate();
    });
    saUpdate();
  }

  // ---------- tool: password generator (crypto.getRandomValues) ----------
  var pwOut = $("pw-out"), cr = w.crypto || w.msCrypto;
  if (pwOut) {
    var pwLen = $("pw-len"), pwLenV = $("pw-len-v"), pwEnt = $("pw-ent"), pwStat = $("pw-stat");
    var SETS = { low: "abcdefghijkmnopqrstuvwxyz", up: "ABCDEFGHJKLMNPQRSTUVWXYZ", dig: "23456789", sym: "!#%&*+-=?@^_" };
    var rand = function (n) { // unbiased integer in [0, n)
      var lim = Math.floor(0x100000000 / n) * n, buf = new Uint32Array(1);
      do { cr.getRandomValues(buf); } while (buf[0] >= lim);
      return buf[0] % n;
    };
    var gen = function () {
      if (!cr || !cr.getRandomValues) { pwOut.textContent = "Tarayıcınız güvenli rastgele sayı üretmiyor."; return; }
      var len = +pwLen.value, sets = [SETS.low];
      if ($("pw-buyuk").checked) sets.push(SETS.up);
      if ($("pw-rakam").checked) sets.push(SETS.dig);
      if ($("pw-sembol").checked) sets.push(SETS.sym);
      var pool = sets.join(""), chars = sets.map(function (s) { return s.charAt(rand(s.length)); });
      while (chars.length < len) chars.push(pool.charAt(rand(pool.length)));
      for (var i = chars.length - 1; i > 0; i--) { var j = rand(i + 1), tmp = chars[i]; chars[i] = chars[j]; chars[j] = tmp; }
      pwOut.textContent = chars.join("");
      pwLenV.textContent = String(len);
      var bits = Math.round(len * Math.log(pool.length) / Math.LN2);
      pwEnt.textContent = "≈ " + bits + " bit · " + (bits < 60 ? "zayıf" : bits < 80 ? "iyi" : bits < 128 ? "güçlü" : "çok güçlü");
    };
    pwLen.addEventListener("input", gen);
    ["pw-buyuk", "pw-rakam", "pw-sembol"].forEach(function (id) { $(id).addEventListener("change", gen); });
    $("pw-yeni").addEventListener("click", gen);
    $("pw-kopya").addEventListener("click", function () { copy(pwOut.textContent, pwStat); });
    gen();
  }
})();
