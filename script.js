// Luskavex — small, dependency-free enhancements.
// No innerHTML, no storage, no third-party requests. The page works without this file.
(function () {
  "use strict";
  var d = document, w = window;
  d.documentElement.classList.add("js");
  var yr = d.getElementById("yr"); if (yr) yr.textContent = String(new Date().getFullYear());

  // ---------- helpers ----------
  function $(id) { return d.getElementById(id); }
  function each(sel, fn, root) { Array.prototype.forEach.call((root || d).querySelectorAll(sel), fn); }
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
  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = el("a"); a.href = url; a.download = name; d.body.appendChild(a); a.click(); d.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  var TR = { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" };
  function trKey(s) {
    return String(s).toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, function (c) { return TR[c]; });
  }
  function nf(n, dec) { return n.toLocaleString("tr-TR", { maximumFractionDigits: dec || 0, minimumFractionDigits: 0 }); }
  function goTo(id) {
    var t = $(id); if (!t) return;
    // offsetTop ignores the reveal transform, so the target lands exactly under the nav
    var y = 0, e = t; while (e) { y += e.offsetTop; e = e.offsetParent; }
    w.scrollTo({ top: Math.max(0, y - 80), behavior: reduce ? "auto" : "smooth" });
    if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");
    t.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, "", "#" + id);
  }
  // relative luminance (WCAG)
  function hex(v) {
    v = String(v).trim().toLowerCase(); if (v.charAt(0) !== "#") v = "#" + v;
    if (/^#[0-9a-f]{3}$/.test(v)) v = "#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    return /^#[0-9a-f]{6}$/.test(v) ? v : null;
  }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function lumRgb(c) {
    c = c.map(function (x) { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function lum(h) { return lumRgb(rgb(h)); }
  function ratio(a, b) { return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }

  // ---------- hero: real numbers from this page ----------
  function measure() {
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    var ms = nav ? Math.round(nav.loadEventEnd || nav.domComplete || nav.duration) : 0;
    var ld = $("m-load"); if (ld) ld.textContent = ms > 0 ? nf(ms / 1000, 2) + " sn" : "—";
    var ck = $("m-cookie"); if (ck) ck.textContent = d.cookie ? String(d.cookie.split(";").length) : "0";
  }
  if (d.readyState === "complete") setTimeout(measure, 0); else w.addEventListener("load", function () { setTimeout(measure, 0); });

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
    w.addEventListener("resize", function () { if (w.innerWidth > 1080) setMenu(false); });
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
    var groups = [".sec-head", ".svc-grid", ".demo-card", ".job", ".steps li", ".rules p", ".plan", ".toolbox", ".faq details", ".how", ".gh"];
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("seen"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    groups.forEach(function (sel) {
      each(sel, function (e, i) {
        if (e.closest(".hero")) return;
        e.classList.add("rv");
        e.style.transitionDelay = (i % 4) * 70 + "ms";
        io.observe(e);
      });
    });
  }

  // ---------- toolbox tabs ----------
  var tbTabs = Array.prototype.slice.call(d.querySelectorAll(".tb-tabs [role=tab]"));
  function selectTool(t, focus) {
    tbTabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", String(on));
      x.tabIndex = on ? 0 : -1;
      var p = $(x.getAttribute("aria-controls"));
      if (p) p.classList.toggle("on", on);
    });
    if (focus) t.focus();
  }
  function openTool(panelId) {
    var t = tbTabs.filter(function (x) { return x.getAttribute("aria-controls") === panelId; })[0];
    if (!t) return false;
    selectTool(t); goTo("araclar"); t.focus({ preventScroll: true });
    return true;
  }
  tbTabs.forEach(function (t, i) {
    t.tabIndex = i === 0 ? 0 : -1;
    t.addEventListener("click", function () { selectTool(t); });
    t.addEventListener("keydown", function (e) {
      var k = e.key, n = tbTabs.length, j = -1;
      if (k === "ArrowRight" || k === "ArrowDown") j = (i + 1) % n;
      else if (k === "ArrowLeft" || k === "ArrowUp") j = (i - 1 + n) % n;
      else if (k === "Home") j = 0; else if (k === "End") j = n - 1;
      if (j >= 0) { e.preventDefault(); selectTool(tbTabs[j], true); }
    });
  });
  // links like href="#onizle" open the right tool
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var id = a.getAttribute("href").slice(1), p = $(id);
    if (p && p.classList.contains("tb-panel")) { e.preventDefault(); openTool(id); }
  });
  if (location.hash && $(location.hash.slice(1)) && $(location.hash.slice(1)).classList.contains("tb-panel")) {
    var t0 = tbTabs.filter(function (x) { return "#" + x.getAttribute("aria-controls") === location.hash; })[0];
    if (t0) selectTool(t0);
  }

  // ---------- project planner ----------
  var plan = $("plan"), build = function () {};
  var pAd = $("pl-ad"), pNe = $("pl-ne"), pSart = $("pl-sart");
  if (plan) {
    var pOut = $("pl-out"), pBoy = $("pl-boy"), pBoyP = $("pl-boy-p"), pBox = plan.querySelector(".plan-out"), pStat = $("pl-stat");
    var SIZES = [null,
      ["Küçük", "Tek parça, net bir iş. Genelde hızlı biter."],
      ["Orta", "Birkaç parçalı bir iş. Önce çalışan ilk sürüm, sonra eklemeler."],
      ["Büyük", "Çok parçalı bir ürün. Parçalara bölüp her parçayı ayrı teslim etmek en sağlıklısı."]];
    var checked = function (name) { return Array.prototype.slice.call(plan.querySelectorAll('input[name="' + name + '"]:checked')); };
    var lines = function (v) { return v.split(/\r?\n/).map(function (x) { return x.trim().replace(/^[-*•]\s*/, ""); }).filter(Boolean); };
    build = function () {
      var tur = checked("tur")[0], oz = checked("oz"), zaman = checked("zaman")[0];
      var score = (tur ? +tur.getAttribute("data-w") : 1) + oz.reduce(function (a, x) { return a + (+x.getAttribute("data-w")); }, 0);
      var n = score <= 3 ? 1 : score <= 7 ? 2 : 3;
      var turAd = tur ? tur.nextElementSibling.textContent : "—";
      pBox.setAttribute("data-boy", String(n));
      pBoy.textContent = SIZES[n][0];
      pBoyP.textContent = SIZES[n][1] + " Bu bir fiyat teklifi değil; kesin plan konuştuktan sonra yazılır.";
      var t = ["# " + (pAd.value.trim() || "Proje özeti"), "",
        "- Ne: " + turAd,
        "- Ne zamana: " + (zaman ? zaman.value : "—"),
        "- Büyüklük: " + SIZES[n][0], "",
        "## Ne yapsın", pNe.value.trim() || "(henüz yazılmadı)", "",
        "## Neler olsun"];
      if (oz.length) oz.forEach(function (x) { t.push("- " + x.nextElementSibling.textContent); }); else t.push("- Temel sürüm yeterli");
      var must = lines(pSart.value);
      if (must.length) { t.push("", "## Mutlaka olsun"); must.forEach(function (x) { t.push("- " + x); }); }
      t.push("", "---", "Luskavex planlayıcısıyla hazırlandı · " + new Date().toLocaleDateString("tr-TR"));
      pOut.textContent = t.join("\n");
    };
    plan.addEventListener("input", build);
    plan.addEventListener("change", build);
    $("pl-kopya").addEventListener("click", function () { copy(pOut.textContent, pStat); });
    $("pl-indir").addEventListener("click", function () {
      var name = trKey(pAd.value.trim()).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "proje-ozeti";
      download(new Blob([pOut.textContent + "\n"], { type: "text/markdown;charset=utf-8" }), name + ".md");
      flash(pStat, name + ".md indirildi");
    });
    $("pl-sil").addEventListener("click", function () {
      each("input,textarea", function (i) {
        if (i.type === "radio" || i.type === "checkbox") i.checked = i.defaultChecked; else i.value = "";
      }, plan);
      build(); flash(pStat, "Temizlendi");
    });
    build();
  }
  // fill the planner from anywhere on the page
  function setPlan(tur, ad, ne) {
    if (!plan) return;
    each('input[name="tur"]', function (r) { r.checked = r.value === tur; }, plan);
    if (ad != null && !pAd.value.trim()) pAd.value = ad;
    if (ne && !pNe.value.trim()) pNe.value = ne;
    build();
    goTo("planla");
  }
  each("[data-plan]", function (b) {
    b.addEventListener("click", function () { setPlan(b.getAttribute("data-plan")); });
  });

  // ---------- quick jump palette (Ctrl+K or /) ----------
  var kp = $("kp"), kq = $("kp-q"), kl = $("kp-list");
  if (kp && kq && kl) {
    var ITEMS = [
      { t: "Ne yapıyoruz?", k: "bölüm", go: "hizmetler", x: "hizmetler" },
      { t: "Web sitesi", k: "hizmet", plan: "Web sitesi", x: "site" },
      { t: "Telefon uygulaması", k: "hizmet", plan: "Mobil uygulama", x: "mobil android ios" },
      { t: "Otomasyon", k: "hizmet", plan: "Otomasyon / betik", x: "excel rapor" },
      { t: "Size özel program", k: "hizmet", plan: "Masaüstü / komut satırı aracı", x: "yazılım" },
      { t: "Programları bağlama", k: "hizmet", plan: "API / entegrasyon", x: "api entegrasyon" },
      { t: "Deneyin", k: "bölüm", go: "dene", x: "demo randevu önce sonra otomasyon" },
      { t: "Örnekler", k: "bölüm", go: "isler", x: "işler projeler" },
      { t: "Nasıl çalışır?", k: "bölüm", go: "surec", x: "süreç adımlar" },
      { t: "Proje başlat", k: "bölüm", go: "planla", x: "planlayıcı özet teklif" },
      { t: "Site önizleme", k: "araç", tool: "onizle", x: "tasarım örnek" },
      { t: "QR kod", k: "araç", tool: "qr", x: "karekod wifi menü kartvizit" },
      { t: "Zaman hesabı", k: "araç", tool: "zaman", x: "saat otomasyon" },
      { t: "Fiyat listesi", k: "araç", tool: "menu-yap", x: "menü yazdır pdf" },
      { t: "Site adı bulucu", k: "araç", tool: "adres", x: "alan adı domain" },
      { t: "Şifre üretici", k: "araç", tool: "parola", x: "parola güvenlik" },
      { t: "Renk okunuyor mu?", k: "araç", tool: "kontrast", x: "kontrast renk" },
      { t: "Sorular", k: "bölüm", go: "sss", x: "sss fiyat süre" },
      { t: "İletişim", k: "bölüm", go: "iletisim", x: "ulaş github" }
    ];
    ITEMS.forEach(function (it) { it.s = trKey(it.t + " " + it.k + " " + (it.x || "")); });
    var shown = [], sel = 0, lastFocus = null;
    var render = function () {
      var words = trKey(kq.value).split(/\s+/).filter(Boolean);
      shown = ITEMS.filter(function (it) { return words.every(function (wd) { return it.s.indexOf(wd) >= 0; }); });
      sel = Math.min(sel, Math.max(0, shown.length - 1));
      kl.textContent = "";
      if (!shown.length) { kl.appendChild(el("li", "none", "Sonuç yok")); kq.removeAttribute("aria-activedescendant"); return; }
      shown.forEach(function (it, i) {
        var li = el("li"); li.id = "kp-" + i; li.setAttribute("role", "option");
        li.appendChild(el("span", null, it.t)); li.appendChild(el("small", null, it.k));
        li.addEventListener("mousemove", function () { if (sel !== i) { sel = i; mark(); } });
        li.addEventListener("click", function () { run(it); });
        kl.appendChild(li);
      });
      mark();
    };
    var mark = function () {
      Array.prototype.forEach.call(kl.children, function (li, i) { li.setAttribute("aria-selected", String(i === sel)); });
      var cur = $("kp-" + sel);
      if (cur) { kq.setAttribute("aria-activedescendant", cur.id); cur.scrollIntoView({ block: "nearest" }); }
    };
    var openKp = function () {
      if (!kp.hidden) return;
      lastFocus = d.activeElement; setMenu(false);
      kp.hidden = false; kq.value = ""; sel = 0; render(); kq.focus();
      d.documentElement.style.overflow = "hidden";
    };
    var closeKp = function (restore) {
      if (kp.hidden) return;
      kp.hidden = true; d.documentElement.style.overflow = "";
      if (restore && lastFocus && lastFocus.focus) lastFocus.focus();
    };
    var run = function (it) {
      closeKp(false);
      if (it.tool) openTool(it.tool);
      else if (it.plan) setPlan(it.plan);
      else goTo(it.go);
    };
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
  }

  // ---------- tool: site preview ----------
  var sp = $("sp");
  if (sp) {
    var SP = {
      kafe: { ad: "Kafe / restoran", eb: "Kafe · Restoran", t: "Taze kahve, sıcak sohbet.", s: "Menümüze göz atın, masanızı önceden ayırtın.", b: "Menüyü gör",
        l: ["Menü", "Hakkımızda", "İletişim"], c: [["Menü", "Fiyatlarıyla bütün ürünler, fotoğraflı."], ["Yol tarifi", "Haritada tek dokunuşla yol."], ["Rezervasyon", "Masanızı telefondan ayırtın."]] },
      kuafor: { ad: "Kuaför / güzellik", eb: "Kuaför · Güzellik", t: "Randevunuzu iki dokunuşla alın.", s: "Boş saatleri görün, sıra beklemeden gelin.", b: "Randevu al",
        l: ["Hizmetler", "Fiyatlar", "Randevu"], c: [["Hizmetler", "Saç, bakım, makyaj ve dahası."], ["Fiyat listesi", "Sürpriz yok, hepsi açıkça yazılı."], ["Hatırlatma", "Randevudan önce mesajla haber."]] },
      magaza: { ad: "Mağaza", eb: "Mağaza", t: "Aradığınız ürün bir tık uzağınızda.", s: "Ürünlere bakın, sepete ekleyin, kapınıza gelsin.", b: "Ürünlere bak",
        l: ["Ürünler", "Kampanyalar", "Sepet"], c: [["Ürünler", "Fotoğraflı, fiyatlı, stok bilgili."], ["Güvenli ödeme", "Kartla ya da kapıda ödeme."], ["Kargo takibi", "Siparişiniz nerede, anında görün."]] },
      ofis: { ad: "Ofis / danışman", eb: "Danışmanlık · Ofis", t: "İşinizi güvenle bize bırakın.", s: "Kim olduğumuzu ve ne yaptığımızı tek sayfada görün.", b: "Görüşme ayarla",
        l: ["Hizmetler", "Ekibimiz", "İletişim"], c: [["Hizmetlerimiz", "Ne yaptığımız, sade bir dille."], ["Ekibimiz", "Kiminle çalışacağınızı tanıyın."], ["Ön görüşme", "Takvimden size uyan saati seçin."]] },
      spor: { ad: "Spor salonu", eb: "Spor salonu", t: "Hedefinize birlikte yürüyelim.", s: "Ders programına bakın, yerinizi önceden ayırtın.", b: "Ders programı",
        l: ["Dersler", "Üyelik", "Program"], c: [["Dersler", "Pilates, fitness, yoga…"], ["Üyelik", "Paketleri yan yana karşılaştırın."], ["Yer ayırtma", "Derse yerinizi önceden alın."]] },
      diger: { ad: "Diğer", eb: "Hoş geldiniz", t: "Bizi internette bulmak artık kolay.", s: "Ne yaptığımızı, nerede olduğumuzu ve nasıl ulaşacağınızı görün.", b: "Bize ulaşın",
        l: ["Hakkımızda", "Hizmetler", "İletişim"], c: [["Hakkımızda", "Kimiz, ne yapıyoruz."], ["Hizmetler", "Sunduklarımız tek bakışta."], ["İletişim", "Telefon, adres, harita."]] }
    };
    var spAd = $("sp-ad"), spOzel = $("sp-ozel"), spCustom = spOzel.closest(".sw-custom"), spColor = "#2e7d52";
    var darkFor = function (h) { // a version of the colour that stays readable on white
      var c = rgb(h);
      for (var i = 0; i < 20 && ratio(lumRgb(c), 1) < 4.5; i++) c = c.map(function (x) { return Math.round(x * 0.88); });
      return "#" + c.map(function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    };
    var slug = function (s) { return trKey(s).replace(/[^a-z0-9]+/g, ""); };
    var spRender = function () {
      var r = sp.parentNode.parentNode.querySelector('input[name="sp-tur"]:checked'), k = r ? r.value : "kafe", D = SP[k];
      var name = spAd.value.trim() || "İşletmenizin adı";
      $("sp-logo").textContent = name;
      $("sp-url").textContent = (slug(name) || "sizinsiteniz") + ".com";
      $("sp-eyebrow").textContent = D.eb;
      $("sp-title").textContent = D.t;
      $("sp-sub").textContent = D.s;
      $("sp-btn").textContent = D.b;
      var ln = $("sp-links"); ln.textContent = "";
      D.l.forEach(function (x) { ln.appendChild(el("span", null, x)); });
      var cs = $("sp-cards"); cs.textContent = "";
      D.c.forEach(function (x) { var c = el("div"); c.appendChild(el("b", null, x[0])); c.appendChild(el("span", null, x[1])); cs.appendChild(c); });
      $("sp-foot").textContent = "© " + new Date().getFullYear() + " " + name + " · örnek tasarım";
      sp.style.setProperty("--c", spColor);
      var dark = darkFor(spColor);
      sp.style.setProperty("--ct", ratio(lum(spColor), 1) >= 3 ? "#fff" : "#111");
      sp.querySelector(".sp-nav b").style.color = dark;
      $("sp-eyebrow").style.color = dark;
    };
    each('input[name="sp-tur"]', function (r) { r.addEventListener("change", spRender); });
    each('input[name="sp-renk"]', function (r) {
      r.addEventListener("change", function () { spColor = r.value; spCustom.classList.remove("on"); spRender(); });
    });
    spOzel.addEventListener("input", function () {
      spColor = spOzel.value; spCustom.classList.add("on");
      each('input[name="sp-renk"]', function (r) { r.checked = false; });
      spRender();
    });
    spAd.addEventListener("input", spRender);
    var spPc = $("sp-pc"), spTel = $("sp-tel");
    var dev = function (tel) {
      sp.setAttribute("data-dev", tel ? "tel" : "pc");
      spPc.setAttribute("aria-pressed", String(!tel)); spTel.setAttribute("aria-pressed", String(tel));
    };
    spPc.addEventListener("click", function () { dev(false); });
    spTel.addEventListener("click", function () { dev(true); });
    $("sp-plan").addEventListener("click", function () {
      var r = d.querySelector('input[name="sp-tur"]:checked');
      setPlan("Web sitesi", spAd.value.trim(), (r ? SP[r.value].ad : "İşletmem") + " için web sitesi. Site önizlemesindeki taslağa benzer olsun, ana renk " + spColor + ".");
    });
    spRender();
  }

  // ---------- QR code encoder (byte mode, error correction M, versions 1–20) ----------
  var QR = (function () {
    var ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];
    var BLK = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
    var MAXV = 20;
    function rawModules(v) {
      var r = (16 * v + 128) * v + 64;
      if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
      return r;
    }
    function dataCw(v) { return Math.floor(rawModules(v) / 8) - ECC[v] * BLK[v]; }
    function gmul(x, y) {
      var z = 0;
      for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
      return z;
    }
    function rsDiv(deg) {
      var r = [], i, j, root = 1;
      for (i = 0; i < deg - 1; i++) r.push(0);
      r.push(1);
      for (i = 0; i < deg; i++) {
        for (j = 0; j < deg; j++) { r[j] = gmul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; }
        root = gmul(root, 2);
      }
      return r;
    }
    function rsRem(data, div) {
      var r = div.map(function () { return 0; });
      data.forEach(function (b) {
        var f = b ^ r.shift(); r.push(0);
        for (var i = 0; i < div.length; i++) r[i] ^= gmul(div[i], f);
      });
      return r;
    }
    function alignPos(v, size) {
      if (v === 1) return [];
      var n = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, res = [6];
      for (var p = size - 7; res.length < n; p -= step) res.splice(1, 0, p);
      return res;
    }
    function maskBit(k, x, y) {
      switch (k) {
        case 0: return (x + y) % 2 === 0;
        case 1: return y % 2 === 0;
        case 2: return x % 3 === 0;
        case 3: return (x + y) % 3 === 0;
        case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
        case 5: return x * y % 2 + x * y % 3 === 0;
        case 6: return (x * y % 2 + x * y % 3) % 2 === 0;
        default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
      }
    }
    function encode(bytes) {
      var v, i, j;
      for (v = 1; v <= MAXV; v++) if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= dataCw(v) * 8) break;
      if (v > MAXV) return null;
      // bit stream
      var bits = [], cap = dataCw(v) * 8;
      var put = function (val, len) { for (var k = len - 1; k >= 0; k--) bits.push((val >>> k) & 1); };
      put(4, 4); put(bytes.length, v < 10 ? 8 : 16);
      bytes.forEach(function (b) { put(b, 8); });
      put(0, Math.min(4, cap - bits.length));
      put(0, (8 - bits.length % 8) % 8);
      for (var pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
      var data = [];
      for (i = 0; i < bits.length; i += 8) { var by = 0; for (j = 0; j < 8; j++) by = (by << 1) | bits[i + j]; data.push(by); }
      // error correction + interleave
      var nb = BLK[v], el2 = ECC[v], raw = Math.floor(rawModules(v) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
      var div = rsDiv(el2), blocks = [], k = 0;
      for (i = 0; i < nb; i++) {
        var dl = shortLen - el2 + (i < nShort ? 0 : 1), dat = data.slice(k, k + dl); k += dl;
        var ecc = rsRem(dat, div);
        if (i < nShort) dat.push(0);
        blocks.push(dat.concat(ecc));
      }
      var cw = [];
      for (i = 0; i < blocks[0].length; i++) for (j = 0; j < nb; j++) if (i !== shortLen - el2 || j >= nShort) cw.push(blocks[j][i]);
      // matrix with function patterns
      var size = v * 4 + 17, m = [], fn = [];
      for (i = 0; i < size; i++) { m.push([]); fn.push([]); for (j = 0; j < size; j++) { m[i].push(false); fn[i].push(false); } }
      var set = function (x, y, dk) { m[y][x] = dk; fn[y][x] = true; };
      for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
      [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
        for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
          var x = c[0] + dx, y = c[1] + dy;
          if (x >= 0 && x < size && y >= 0 && y < size) { var dist = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, dist !== 2 && dist !== 4); }
        }
      });
      var ap = alignPos(v, size), na = ap.length;
      for (i = 0; i < na; i++) for (j = 0; j < na; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
        for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) set(ap[i] + ax, ap[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
      }
      var drawFormat = function (mask) {
        var dt = mask, r = dt, q; // level M = 00
        for (q = 0; q < 10; q++) r = (r << 1) ^ ((r >>> 9) * 0x537);
        var b = ((dt << 10) | r) ^ 0x5412, g = function (n) { return ((b >>> n) & 1) !== 0; };
        for (q = 0; q <= 5; q++) set(8, q, g(q));
        set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
        for (q = 9; q < 15; q++) set(14 - q, 8, g(q));
        for (q = 0; q < 8; q++) set(size - 1 - q, 8, g(q));
        for (q = 8; q < 15; q++) set(8, size - 15 + q, g(q));
        set(8, size - 8, true);
      };
      drawFormat(0);
      if (v >= 7) {
        var rv = v;
        for (i = 0; i < 12; i++) rv = (rv << 1) ^ ((rv >>> 11) * 0x1f25);
        var vb = (v << 12) | rv;
        for (i = 0; i < 18; i++) { var bit = ((vb >>> i) & 1) !== 0, a = size - 11 + i % 3, bb = Math.floor(i / 3); set(a, bb, bit); set(bb, a, bit); }
      }
      // place data in the zigzag
      var idx = 0;
      for (var right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (var vert = 0; vert < size; vert++) for (j = 0; j < 2; j++) {
          var x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
          if (!fn[y][x] && idx < cw.length * 8) { m[y][x] = ((cw[idx >>> 3] >>> (7 - (idx & 7))) & 1) !== 0; idx++; }
        }
      }
      var applyMask = function (mk) {
        for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (!fn[y][x] && maskBit(mk, x, y)) m[y][x] = !m[y][x];
      };
      var penalty = function () {
        var p = 0, x, y, dark = 0;
        for (var pass = 0; pass < 2; pass++) for (var a = 0; a < size; a++) {
          var line = "", run = 1;
          for (var b = 0; b < size; b++) line += (pass ? m[b][a] : m[a][b]) ? "1" : "0";
          for (b = 1; b < size; b++) {
            if (line[b] === line[b - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
          }
          var s = "0000" + line + "0000", f;
          f = -1; while ((f = s.indexOf("10111010000", f + 1)) >= 0) p += 40;
          f = -1; while ((f = s.indexOf("00001011101", f + 1)) >= 0) p += 40;
        }
        for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) {
          var c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3;
        }
        for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (m[y][x]) dark++;
        var total = size * size;
        p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
        return p;
      };
      var best = 0, bestP = Infinity;
      for (var mk = 0; mk < 8; mk++) {
        applyMask(mk); drawFormat(mk);
        var pp = penalty(); if (pp < bestP) { bestP = pp; best = mk; }
        applyMask(mk);
      }
      applyMask(best); drawFormat(best);
      return { size: size, version: v, mods: m };
    }
    return { encode: encode, max: dataCw(MAXV) - 3 };
  })();

  // ---------- tool: QR code UI ----------
  var qrBox = $("qr-box");
  if (qrBox) {
    var qrMode = "link", qrCur = null, qrInfo = $("qr-info"), qrStat = $("qr-stat"), NS = "http://www.w3.org/2000/svg";
    var wifiEsc = function (s) { return s.replace(/([\\;,":])/g, "\\$1"); };
    var qrText = function () {
      if (qrMode === "wifi") {
        var ss = $("qr-ssid").value, pw = $("qr-pass").value;
        if (!ss) return "";
        return "WIFI:T:" + (pw ? "WPA" : "nopass") + ";S:" + wifiEsc(ss) + ";" + (pw ? "P:" + wifiEsc(pw) + ";" : "") + ";";
      }
      if (qrMode === "kart") {
        var ad = $("qr-k-ad").value.trim(), tel = $("qr-k-tel").value.replace(/[^\d+]/g, ""), ml = $("qr-k-mail").value.trim(), fr = $("qr-k-firma").value.trim();
        if (!ad && !tel) return "";
        var ve = function (x) { return x.replace(/([\\;,])/g, "\\$1"); }, parts = ad.split(/\s+/).filter(Boolean), soy = parts.length > 1 ? parts.pop() : "";
        var v = ["BEGIN:VCARD", "VERSION:3.0", "N:" + ve(soy) + ";" + ve(parts.join(" ")) + ";;;", "FN:" + ve(ad || tel)];
        if (fr) v.push("ORG:" + ve(fr));
        if (tel) v.push("TEL;TYPE=CELL:" + tel);
        if (ml) v.push("EMAIL:" + ve(ml));
        v.push("END:VCARD");
        return v.join("\r\n");
      }
      if (qrMode === "metin") return $("qr-metin").value;
      var v = $("qr-link").value.trim();
      if (v && !/^[a-z][a-z0-9+.-]*:/i.test(v) && /^[^\s]+\.[^\s]{2,}$/.test(v)) v = "https://" + v;
      return v;
    };
    var pathFor = function (q, quiet) {
      var p = [];
      for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++) if (q.mods[y][x]) p.push("M" + (x + quiet) + " " + (y + quiet) + "h1v1h-1z");
      return p.join("");
    };
    var qrRender = function () {
      var txt = qrText();
      qrBox.textContent = ""; qrCur = null;
      if (!txt) { qrBox.appendChild(el("p", null, qrMode === "wifi" ? "Wi-Fi adını yazın, kod burada belirsin." : qrMode === "kart" ? "Adınızı ve telefonunuzu yazın, kod burada belirsin." : "Bir şey yazın, kod burada belirsin.")); qrInfo.textContent = ""; return; }
      var bytes = Array.prototype.slice.call(new TextEncoder().encode(txt));
      var q = QR.encode(bytes);
      if (!q) { qrBox.appendChild(el("p", null, "Bu çok uzun. Biraz kısaltın (" + bytes.length + " / " + QR.max + ").")); qrInfo.textContent = ""; return; }
      qrCur = { q: q, txt: txt };
      var n = q.size + 8, svg = d.createElementNS(NS, "svg"), bg = d.createElementNS(NS, "rect"), path = d.createElementNS(NS, "path");
      svg.setAttribute("viewBox", "0 0 " + n + " " + n); svg.setAttribute("shape-rendering", "crispEdges");
      svg.setAttribute("role", "img"); svg.setAttribute("aria-label", qrMode === "kart" ? "QR kod: kartvizit" : "QR kod: " + txt);
      bg.setAttribute("width", n); bg.setAttribute("height", n); bg.setAttribute("fill", "#fff");
      path.setAttribute("d", pathFor(q, 4)); path.setAttribute("fill", "#000");
      svg.appendChild(bg); svg.appendChild(path); qrBox.appendChild(svg);
      qrInfo.textContent = (qrMode === "wifi" ? "Telefon kamerasıyla okutunca şifre yazmadan Wi-Fi'a bağlanır. " : qrMode === "kart" ? "Okutan kişi sizi tek dokunuşla rehberine kaydeder. " : "") + "Önce kendi telefonunuzla okutup deneyin.";
    };
    each("[data-qm]", function (b) {
      b.addEventListener("click", function () {
        qrMode = b.getAttribute("data-qm");
        each("[data-qm]", function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        each("[data-qm-p]", function (p) { p.hidden = p.getAttribute("data-qm-p") !== qrMode; });
        qrRender();
      });
    });
    ["qr-link", "qr-ssid", "qr-pass", "qr-metin", "qr-k-ad", "qr-k-tel", "qr-k-mail", "qr-k-firma"].forEach(function (id) { $(id).addEventListener("input", qrRender); });
    $("qr-png").addEventListener("click", function () {
      if (!qrCur) { flash(qrStat, "Önce bir şey yazın"); return; }
      var q = qrCur.q, s = 12, n = q.size + 8, cv = el("canvas"), cx;
      cv.width = cv.height = n * s; cx = cv.getContext("2d");
      cx.fillStyle = "#fff"; cx.fillRect(0, 0, n * s, n * s); cx.fillStyle = "#000";
      for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++) if (q.mods[y][x]) cx.fillRect((x + 4) * s, (y + 4) * s, s, s);
      cv.toBlob(function (b) { if (b) { download(b, "qr-kod.png"); flash(qrStat, "İndirildi ✓"); } }, "image/png");
    });
    $("qr-svg").addEventListener("click", function () {
      if (!qrCur) { flash(qrStat, "Önce bir şey yazın"); return; }
      var n = qrCur.q.size + 8;
      var src = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + " " + n + '" shape-rendering="crispEdges"><rect width="' + n + '" height="' + n + '" fill="#fff"/><path fill="#000" d="' + pathFor(qrCur.q, 4) + '"/></svg>\n';
      download(new Blob([src], { type: "image/svg+xml" }), "qr-kod.svg");
      flash(qrStat, "İndirildi ✓");
    });
    qrRender();
  }

  // ---------- tool: time spent on manual work ----------
  var zhSaat = $("zh-saat");
  if (zhSaat) {
    var zhKisi = $("zh-kisi"), zhUcret = $("zh-ucret");
    var zhUpdate = function () {
      var s = Math.max(0, parseFloat(zhSaat.value) || 0), k = Math.max(1, parseInt(zhKisi.value, 10) || 1), u = Math.max(0, parseFloat(zhUcret.value) || 0);
      var yil = s * k * 48, gun = yil / 8, ay = gun / 22;
      $("zh-yil").textContent = nf(yil);
      $("zh-gun").textContent = nf(gun, 1);
      $("zh-ay").textContent = nf(ay, 1);
      $("zh-para-li").hidden = !(u > 0);
      $("zh-para").textContent = nf(yil * u) + " ₺";
      $("zh-fill").style.width = Math.min(100, yil / 1920 * 100) + "%";
    };
    [zhSaat, zhKisi, zhUcret].forEach(function (i) { i.addEventListener("input", zhUpdate); });
    $("zh-plan").addEventListener("click", function () {
      setPlan("Otomasyon / betik", "", "Her hafta elle yapılan bir iş var, toplam yaklaşık " + nf(parseFloat(zhSaat.value) || 0, 1) + " saat × " + (parseInt(zhKisi.value, 10) || 1) + " kişi. Bu iş: ");
    });
    zhUpdate();
  }

  // ---------- tool: domain name ideas ----------
  var adAd = $("ad-ad");
  if (adAd) {
    var adSehir = $("ad-sehir"), adList = $("ad-list"), adTips = $("ad-tips"), adStat = $("ad-stat");
    var adUpdate = function () {
      var raw = adAd.value.trim(), words = trKey(raw).split(/[^a-z0-9]+/).filter(Boolean);
      var city = trKey(adSehir.value.trim()).replace(/[^a-z0-9]+/g, "");
      var one = words.join(""), dash = words.join("-");
      adList.textContent = ""; adTips.textContent = "";
      if (!one) { adList.appendChild(el("li", "none", "Önce işletmenizin adını yazın.")); return; }
      var ideas = [[one, ".com", "en bilinen"], [one, ".com.tr", "Türkiye'ye özel"]];
      if (words.length > 1) ideas.push([dash, ".com", "okunması kolay"]);
      if (city) ideas.push([one + city, ".com", "şehirle birlikte"]);
      ideas.push([one, ".net", ".com doluysa"]);
      ideas.forEach(function (it) {
        var li = el("li"), code = el("code"), btn = el("button", null, "Kopyala");
        code.appendChild(d.createTextNode(it[0])); code.appendChild(el("b", null, it[1]));
        btn.type = "button";
        btn.addEventListener("click", function () { copy(it[0] + it[1], adStat); });
        li.appendChild(code); li.appendChild(el("small", null, it[2])); li.appendChild(btn);
        adList.appendChild(li);
      });
      var tip = function (ok, t) { adTips.appendChild(el("li", ok ? null : "no", t)); };
      tip(one.length <= 15, one.length <= 15 ? "Kısa ve akılda kalıcı." : "Biraz uzun (" + one.length + " harf). Kısaltmayı düşünün.");
      if (/[çğıöşüâîû]/i.test(raw)) tip(true, "Türkçe harfleri (ç, ş, ğ…) adreste kullanmayın; sizin yerinize düzelttik.");
      if (/[0-9]/.test(one)) tip(false, "Rakam karışıklık yaratır: “beş” mi, “5” mi? Telefonda söylerken zorlanırsınız.");
      tip(true, "Telefonda tek seferde söyleyebiliyorsanız iyi bir adrestir.");
    };
    adAd.addEventListener("input", adUpdate);
    adSehir.addEventListener("input", adUpdate);
    adUpdate();
  }

  // ---------- text size toggle ----------
  var fs = $("fs");
  if (fs) {
    fs.hidden = false;
    fs.addEventListener("click", function () {
      var on = !d.documentElement.classList.contains("big");
      d.documentElement.classList.toggle("big", on);
      fs.setAttribute("aria-pressed", String(on));
      fs.setAttribute("aria-label", on ? "Yazıları küçült" : "Yazıları büyüt");
      fs.title = fs.getAttribute("aria-label");
      queue();
    });
  }

  // ---------- demo: appointment app ----------
  var rdDays = $("rd-days");
  if (rdDays) {
    var rdSlots = $("rd-slots"), rdOk = $("rd-ok"), rdForm = $("rd-form"), rdDone = $("rd-done");
    var SLOTS = ["09:00", "10:00", "11:00", "12:30", "14:00", "15:00", "16:30", "17:30", "18:30"];
    var days = [], day = 0, slot = -1, base = new Date();
    for (var di = 0; di < 5; di++) { var dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + di + 1); days.push(dt); }
    var pick = function (group, btn) {
      each("button", function (b) { b.setAttribute("aria-checked", String(b === btn)); b.tabIndex = b === btn ? 0 : -1; }, group);
    };
    var drawSlots = function () {
      rdSlots.textContent = ""; slot = -1;
      SLOTS.forEach(function (s, i) {
        var b = el("button", null, s); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
        if ((day * 5 + i * 3) % 4 === 0) { b.disabled = true; b.setAttribute("aria-label", s + ", dolu"); }
        b.addEventListener("click", function () { slot = i; pick(rdSlots, b); rdOk.disabled = false; rdOk.textContent = "Randevuyu onayla"; });
        rdSlots.appendChild(b);
      });
      rdOk.disabled = true; rdOk.textContent = "Önce saat seçin";
    };
    days.forEach(function (dt, i) {
      var b = el("button"); b.type = "button"; b.setAttribute("role", "radio");
      b.appendChild(el("small", null, dt.toLocaleDateString("tr-TR", { weekday: "short" })));
      b.appendChild(d.createTextNode(String(dt.getDate())));
      b.setAttribute("aria-label", dt.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" }));
      b.addEventListener("click", function () { day = i; pick(rdDays, b); drawSlots(); });
      rdDays.appendChild(b);
    });
    pick(rdDays, rdDays.firstChild); drawSlots();
    rdOk.addEventListener("click", function () {
      if (slot < 0) return;
      $("rd-sum").textContent = days[day].toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" }) + " · " + SLOTS[slot];
      rdForm.hidden = true; rdDone.hidden = false; $("rd-again").focus();
    });
    $("rd-again").addEventListener("click", function () {
      rdDone.hidden = true; rdForm.hidden = false; drawSlots(); rdDays.querySelector('[aria-checked="true"]').focus();
    });
  }

  // ---------- demo: one-click file sorting ----------
  var autoFiles = $("auto-files");
  if (autoFiles) {
    var autoGo = $("auto-go"), autoReset = $("auto-reset"), autoStat = $("auto-stat"), autoN = $("auto-n");
    var folds = Array.prototype.slice.call(d.querySelectorAll("#auto .fold"));
    var original = Array.prototype.slice.call(autoFiles.children), running = false;
    var counts = function () {
      folds.forEach(function (f) { f.querySelector("b").textContent = String(f.querySelector("ul").children.length); });
      autoN.textContent = autoFiles.children.length + " dosya";
    };
    autoGo.addEventListener("click", function () {
      if (running) return; running = true; autoGo.disabled = true;
      var list = Array.prototype.slice.call(autoFiles.children), i = 0;
      var step = function () {
        if (i >= list.length) {
          running = false; autoGo.hidden = true; autoReset.hidden = false; autoGo.disabled = false;
          flash(autoStat, "Bitti ✓ " + list.length + " dosya yerine kondu"); autoReset.focus(); return;
        }
        var li = list[i++], f = folds[+li.getAttribute("data-f")];
        li.classList.add("go");
        setTimeout(function () {
          li.classList.remove("go");
          f.querySelector("ul").appendChild(li);
          f.classList.add("hit"); setTimeout(function () { f.classList.remove("hit"); }, 300);
          counts(); step();
        }, reduce ? 0 : 230);
      };
      step();
    });
    autoReset.addEventListener("click", function () {
      original.forEach(function (li) { autoFiles.appendChild(li); });
      counts(); autoReset.hidden = true; autoGo.hidden = false; autoGo.focus(); autoStat.textContent = "";
    });
  }

  // ---------- demo: before / after slider ----------
  var ba = $("ba"), baRange = $("ba-range");
  if (ba && baRange) {
    var setP = function (v) { ba.style.setProperty("--p", v + "%"); };
    var touched = false;
    baRange.addEventListener("input", function () { touched = true; setP(baRange.value); });
    // one gentle sweep the first time it scrolls into view, so people see it moves
    if (!reduce && "IntersectionObserver" in w) {
      var baIo = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        baIo.disconnect();
        var t0 = null;
        var tick = function (ts) {
          if (touched) return;
          if (t0 === null) t0 = ts;
          var t = (ts - t0) / 1800; if (t >= 1) { setP(50); baRange.value = 50; return; }
          var v = 50 + 28 * Math.sin(t * Math.PI * 2) * (1 - t);
          setP(v.toFixed(1)); baRange.value = String(Math.round(v));
          w.requestAnimationFrame(tick);
        };
        setTimeout(function () { w.requestAnimationFrame(tick); }, 400);
      }, { threshold: 0.6 });
      baIo.observe(ba);
    }
  }

  // ---------- tool: price list maker ----------
  var mnListe = $("mn-liste");
  if (mnListe) {
    var mnPaper = $("mn-paper"), mnList = $("mn-list");
    var mnRender = function () {
      $("mn-t").textContent = $("mn-bas").value.trim() || "Başlık";
      $("mn-a").textContent = $("mn-alt").value.trim();
      mnList.textContent = "";
      var n = 0;
      mnListe.value.split(/\r?\n/).forEach(function (line) {
        line = line.trim(); if (!line) return;
        if (/:$/.test(line)) { mnList.appendChild(el("p", "mn-cat", line.slice(0, -1).trim())); return; }
        var m = line.match(/^(.*?)\s*[-–—:|.]*\s*(\d+(?:[.,]\d{1,2})?)\s*(?:₺|tl)?$/i), row = el("p", "mn-row");
        row.appendChild(el("span", null, m && m[1] ? m[1] : line));
        if (m && m[1]) { row.appendChild(el("i")); row.appendChild(el("b", null, m[2] + " ₺")); }
        mnList.appendChild(row); n++;
      });
      if (!n && !mnList.children.length) mnList.appendChild(el("p", "mn-empty", "Soldaki kutuya ürünleri yazın."));
    };
    ["mn-bas", "mn-alt", "mn-liste"].forEach(function (id) { $(id).addEventListener("input", mnRender); });
    each("[data-mn]", function (b) {
      if (b === mnPaper) return;
      b.addEventListener("click", function () {
        mnPaper.setAttribute("data-mn", b.getAttribute("data-mn"));
        each("button[data-mn]", function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      });
    });
    $("mn-yaz").addEventListener("click", function () {
      d.documentElement.classList.add("print-menu");
      w.print();
    });
    w.addEventListener("afterprint", function () { d.documentElement.classList.remove("print-menu"); });
    mnRender();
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
      pwEnt.textContent = bits < 60 ? "zayıf" : bits < 80 ? "iyi" : bits < 128 ? "güçlü" : "çok güçlü";
    };
    pwLen.addEventListener("input", gen);
    ["pw-buyuk", "pw-rakam", "pw-sembol"].forEach(function (id) { $(id).addEventListener("change", gen); });
    $("pw-yeni").addEventListener("click", gen);
    $("pw-kopya").addEventListener("click", function () { copy(pwOut.textContent, pwStat); });
    gen();
  }

  // ---------- tool: colour contrast (WCAG 2.2) ----------
  var kFg = $("kc-fg"), kBg = $("kc-bg");
  if (kFg && kBg) {
    var kFgT = $("kc-fg-t"), kBgT = $("kc-bg-t"), kPrev = $("kc-prev"), kOran = $("kc-oran"), kVer = $("kc-verdict");
    var kBadges = Array.prototype.slice.call(d.querySelectorAll("#kc-badges li"));
    var kUpdate = function () {
      var f = hex(kFg.value), b = hex(kBg.value); if (!f || !b) return;
      var r = ratio(lum(f), lum(b));
      // never round a failing ratio up to a threshold
      var shownR = Math.round(r * 100) / 100;
      [3, 4.5, 7].forEach(function (t) { if (r < t && shownR >= t) shownR = Math.floor(r * 100) / 100; });
      kOran.textContent = shownR.toFixed(2).replace(/\.?0+$/, "") + ":1";
      kPrev.style.color = f; kPrev.style.background = b;
      kVer.textContent = r >= 7 ? "Çok rahat okunur." : r >= 4.5 ? "Rahat okunur." : r >= 3 ? "Sadece büyük başlıklar okunur." : "Okunması zor, değiştirin.";
      kVer.className = "kc-verdict " + (r >= 4.5 ? "ok" : "no");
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
})();
