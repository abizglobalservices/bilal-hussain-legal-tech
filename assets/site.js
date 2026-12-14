/* Bilal Hussain Legal Tech interaction layer v2.
   Framer appear states: word spans start at opacity .001 + blur + translateY;
   containers start at opacity 0 + translate/scale. This layer animates them in
   with the same easing. Cards wait until fully in view (Sardar scroll rule);
   a safety timer guarantees content is never left blank. */
(function () {
  "use strict";
  var EASE = "cubic-bezier(.22,1,.36,1)";
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn(e); } }

  function reveal(el, delay) {
    var r0 = el.getBoundingClientRect();
    if (!r0.width && !r0.height) {
      var kid = el.querySelector("*");
      var kr = kid ? kid.getBoundingClientRect() : null;
      if (!kr || (!kr.width && !kr.height)) return;
    }
    var mobile = window.innerWidth <= 809;
    if (mobile) {
      el.style.transition = "opacity .45s " + EASE + " " + (delay || 0) + "ms, transform .45s " + EASE + " " + (delay || 0) + "ms, filter .45s " + EASE + " " + (delay || 0) + "ms";
      el.style.opacity = "1";
      el.style.transform = "none";
      el.style.filter = "none";
      return;
    }
    var dur = ".9s";
    el.style.transition = "opacity " + dur + " " + EASE + " " + (delay || 0) + "ms, transform " + dur + " " + EASE + " " + (delay || 0) + "ms, filter " + dur + " " + EASE + " " + (delay || 0) + "ms";
    el.style.opacity = "1";
    el.style.transform = "none";
    el.style.filter = "none";
    el.dataset.bhShown = "1";
  }
  function fullyInView(el) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    if (r.height > vh) return r.top < vh * 0.5;
    return r.top >= -2 && r.bottom <= vh + 2;
  }
  function isCard(el) {
    var n = el.getAttribute("data-framer-name") || "";
    return (el.id && el.id.indexOf("practice-area-item-") === 0) || /FAQ Item|Step|Card/.test(n);
  }

  safe(function () {
    var wordSpans = [], containers = [];
    document.querySelectorAll("[style]").forEach(function (el) {
      var s = el.getAttribute("style") || "";
      if (/opacity:\s*0\.001/.test(s)) wordSpans.push(el);
      else if (/opacity:\s*0(?![\d.])/.test(s) || el.hasAttribute("data-framer-appear-id")) containers.push(el);
    });
    // Group word spans by heading/paragraph parent for stagger
    var groups = new Map();
    wordSpans.forEach(function (sp) {
      var p = sp.closest("h1,h2,h3,h4,p") || sp.parentNode;
      if (!groups.has(p)) groups.set(p, []);
      groups.get(p).push(sp);
    });
    var pending = [];
    groups.forEach(function (spans, parent) { pending.push({ el: parent, spans: spans, card: false, seenAt: 0 }); });
    containers.forEach(function (el) { pending.push({ el: el, spans: null, card: isCard(el), seenAt: 0 }); });

    function show(item) {
      if (item.done) return;
      item.done = true;
      var STAG = window.innerWidth <= 809 ? 16 : 45;
      if (item.spans) {
        item.spans.forEach(function (sp, i) { reveal(sp, i * STAG); });
        // after the stagger animation, return word spans to normal inline flow
        // so paragraph lines align cleanly (inline-block spans leave ragged gaps)
        setTimeout(function () {
          item.spans.forEach(function (sp) {
            if (sp.getClientRects().length) sp.style.display = "inline";
            sp.style.transform = "none";
          });
        }, item.spans.length * STAG + 1000);
      } else reveal(item.el, 0);
    }
    function rectOf(item) {
      var r = item.el.getBoundingClientRect();
      if (r.height === 0 && r.width === 0 && item.spans && item.spans.length) r = item.spans[0].getBoundingClientRect();
      return r;
    }
    function check() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var now = Date.now();
      pending.forEach(function (item) {
        if (item.done) return;
        var r = rectOf(item);
        if (r.height === 0 && r.width === 0) return; // hidden variant
        var inView = r.bottom > 0 && r.top < vh;
        if (!inView) return;
        if (!item.seenAt) item.seenAt = now;
        if (item.card) {
          var mobile = window.innerWidth <= 809;
          var ready = mobile ? (r.top < vh * 0.85 && r.bottom > vh * 0.1) : (fullyInView(item.el) || fullyInView(item.spans && item.spans[0] ? item.spans[0] : item.el));
          if (ready) show(item);
          else if (now - item.seenAt > (mobile ? 600 : 1500)) show(item); // seen long enough, never leave blank
        } else if (r.top < vh * 0.92) show(item);
      });
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function () { check(); }, { threshold: [0, 0.25, 0.6, 0.9, 1] });
      pending.forEach(function (item) { io.observe(item.el); });
    }
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    setTimeout(check, 250);
    setInterval(check, 500);
    // Word-span safety: never leave visible words invisible
    setInterval(function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      wordSpans.forEach(function (sp) {
        if (sp.dataset.bhShown) return;
        var r = sp.getBoundingClientRect();
        if ((r.height || r.width) && r.bottom > 0 && r.top < vh) reveal(sp, 0);
      });
    }, 2000);
    // Final safety: reveal only what is on screen right now, never below-fold content
    setTimeout(function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      pending.forEach(function (item) {
        if (item.done) return;
        var r = rectOf(item);
        if ((r.height || r.width) && r.bottom > 0 && r.top < vh) show(item);
      });
    }, 15000);
  });

  /* Counters */
  safe(function () {
    function animate(el) {
      var target = el.getAttribute("data-target");
      if (!/^\d+$/.test(target)) { el.textContent = target; return; }
      var end = parseInt(target, 10), start = null;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / 1500, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    var counters = Array.prototype.slice.call(document.querySelectorAll(".bh-counter"));
    function checkC() {
      counters.forEach(function (el) {
        if (el.dataset.done) return;
        var r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < (window.innerHeight || 800)) { el.dataset.done = "1"; animate(el); }
      });
    }
    window.addEventListener("scroll", checkC, { passive: true });
    setTimeout(checkC, 500);
    setInterval(checkC, 600);
  });

  /* FAQ accordion */
  safe(function () {
    document.querySelectorAll('[data-framer-name="FAQ Item"]').forEach(function (item, i) {
      var content = item.querySelector('[data-framer-name="Content"]');
      var title = item.querySelector('[data-framer-name="Title"]');
      if (!content || !title) return;
      title.style.cursor = "pointer";
      content.style.transition = "opacity .4s ease";
      function setOpen(open) {
        var n = content;
        while (n && n !== item) {
          n.style.display = open ? "block" : (n === content ? "none" : n.style.display);
          n.style.height = open ? "auto" : n.style.height;
          n.style.maxHeight = open ? "none" : n.style.maxHeight;
          n.style.overflow = open ? "visible" : n.style.overflow;
          n.style.opacity = "1";
          n.style.transform = "none";
          n.style.filter = "none";
          if (open) n.style.position = "static";
          n = n.parentElement;
        }
        content.style.height = open ? "auto" : "0";
        content.style.maxHeight = open ? "none" : "0";
        content.style.overflow = open ? "visible" : "hidden";
        content.style.opacity = open ? "1" : "0";
        item.style.height = "auto";
        item.style.overflow = "visible";
        item.dataset.bhOpen = open ? "1" : "";
      }
      setOpen(i === 0);
      title.addEventListener("click", function () { setOpen(!item.dataset.bhOpen); });
    });
  });

  // Practice hover image swap (desktop large image follows hovered area)
  safe(function () {
    if (window.innerWidth < 810) return;
    var sec = document.querySelector('[data-framer-name="Practice Areas Section"]') || document.querySelector('[data-framer-name="Practice Area Section"]');
    if (!sec) return;
    var big = sec.querySelector('img[alt="Courts of Pakistan"]');
    if (!big) return;
    var links = sec.querySelectorAll('a[href*="service="]');
    links.forEach(function (a) {
      var img = a.querySelector("img");
      if (!img) return;
      a.addEventListener("mouseenter", function () {
        if (big.getAttribute("src") !== img.getAttribute("src")) {
          big.style.transition = "opacity .35s ease";
          big.style.opacity = "0.35";
          var src = img.getAttribute("src");
          var alt = img.getAttribute("alt") || "";
          setTimeout(function () {
            big.setAttribute("src", src);
            big.setAttribute("alt", alt);
            big.style.opacity = "1";
          }, 160);
        }
      });
    });
  });

  /* Footer practice items navigate */
  safe(function () {
    document.addEventListener("click", function (e) {
      var li = e.target.closest && e.target.closest("[data-href]");
      if (li && !e.target.closest("a")) window.location.href = li.getAttribute("data-href");
    });
  });

  /* Mobile restructure: stacked process steps, stacked guidance cards, text fit */
  safe(function () {
    if (window.innerWidth > 809) return;
    // Drop breakpoint variants Framer hides at this width so nothing duplicates
    document.querySelectorAll(".ssr-variant").forEach(function (v) {
      if (window.getComputedStyle(v).display === "none") v.remove();
    });
    // Mobile footer: replace the distorted Framer footer with a clean stacked one
    var ftr = document.querySelector('[data-framer-name="Footer Block"]');
    if (ftr && !document.querySelector(".bh-mfooter")) {
      var mf = document.createElement("div");
      mf.className = "bh-mfooter";
      mf.innerHTML =
        '<img class="bh-mfooter-logo" src="assets/logo.jpg" alt="Bilal Hussain Legal Tech">' +
        '<div class="bh-mfooter-name">BILAL HUSSAIN LEGAL TECH</div>' +
        '<div class="bh-mfooter-sec"><h4>QUICK LINKS</h4><a href="index.html">Home</a><a href="about.html">About</a><a href="practice-areas.html">Practice Areas</a><a href="amnesty.html">Amnesty &amp; Immigration</a><a href="contact.html">Contact</a></div>' +
        '<div class="bh-mfooter-sec"><h4>PRACTICE AREAS</h4><a href="practice-areas.html">FIA Matters</a><a href="practice-areas.html">Overseas Issues</a><a href="practice-areas.html">Criminal Matters</a><a href="practice-areas.html">Family Matters</a><a href="practice-areas.html">Taxation Matters</a></div>' +
        '<div class="bh-mfooter-sec"><h4>TALK TO US</h4><a href="tel:+923008455549">+92 300 8455549</a><a href="mailto:bilaladvocate.sc@gmail.com">bilaladvocate.sc@gmail.com</a><span>Suit No. 01, 2nd Commercial Street, Phase II Ext., DHA, Karachi</span></div>' +
        '<div class="bh-mfooter-sec"><h4>LEGAL</h4><a href="terms.html">Terms &amp; Conditions</a><a href="privacy.html">Privacy Policy</a></div>' +
        '<div class="bh-mfooter-copy">© 2026 Bilal Hussain Legal Tech. All rights reserved.</div>' +
        '<div class="bh-mfooter-credit">Designed &amp; Developed By <a href="https://abizglobalservices.com" target="_blank" rel="noopener">ABIZ GLOBAL SERVICES</a></div>';
      document.querySelectorAll('[data-framer-name="Footer Block"]').forEach(function (b) { b.style.display = "none"; });
      ftr.parentNode.insertBefore(mf, ftr);
    }
    // Hero buttons: add them if the phone variant has none visible
    var bannerImg = null;
    document.querySelectorAll('[data-framer-name="Banner Image"]').forEach(function (b) {
      if (!bannerImg && b.getBoundingClientRect().width > 0) bannerImg = b;
    });
    if (bannerImg && !document.querySelector(".bh-hero-btns")) {
      var wrap = document.createElement("div");
      wrap.className = "bh-hero-btns";
      wrap.innerHTML = '<a href="#case-review">Get free case review</a><a class="bh-hero-btns-alt" href="https://wa.me/923008455549" target="_blank" rel="noopener">WhatsApp Us</a>';
      bannerImg.parentNode.insertBefore(wrap, bannerImg.nextSibling);
    }
    // Process: rebuild absolute-positioned steps as stacked blocks
    var bb = document.querySelector('[data-framer-name="Process Bottom Block"]');
    if (bb) {
      var track = bb.querySelector(".framer-1atygnk-container > div > div > div");
      if (track && track.children.length >= 4) {
        var kids = Array.prototype.slice.call(track.children);
        track.style.height = "auto";
        track.style.width = "100%";
        track.style.maxWidth = "100%";
        track.style.display = "flex";
        track.style.flexDirection = "column";
        track.style.alignItems = "center";
        track.style.gap = "44px";
        track.style.padding = "24px 16px";
        kids.forEach(function (k) {
          k.style.cssText += ";position:static !important;display:flex !important;flex-direction:column !important;align-items:center !important;gap:10px;width:100% !important;max-width:340px !important;height:auto !important;text-align:center;opacity:1 !important;transform:none !important";
          k.querySelectorAll("*").forEach(function (d) {
            d.style.position = "static";
            d.style.transform = "none";
            d.style.left = "auto";
            d.style.top = "auto";
            if (d.style.borderRadius && d.style.borderRadius.indexOf("50%") >= 0) {
              d.style.width = "52px";
              d.style.height = "52px";
              d.style.flex = "none";
              d.style.aspectRatio = "1/1";
            } else {
              d.style.width = "auto";
            }
            d.style.maxWidth = "100%";
            d.style.margin = "0 auto";
            d.style.opacity = "1";
            d.style.whiteSpace = "normal";
            d.style.textAlign = "center";
          });
        });
        var holder = track.parentElement;
        if (holder) { holder.style.height = "auto"; holder.style.overflow = "visible"; holder.style.width = "100%"; holder.style.maxWidth = "100%"; }
        if (holder && holder.parentElement) { holder.parentElement.style.width = "100%"; holder.parentElement.style.maxWidth = "100%"; holder.parentElement.style.overflow = "visible"; }
        bb.style.height = "auto";
        bb.style.overflow = "visible";
        var cont = bb.querySelector(".framer-1atygnk-container");
        if (cont) { cont.style.height = "auto"; cont.style.overflow = "visible"; }
      }
    }
    // Guidance: stack slider articles vertically
    var slider = document.querySelector('[data-framer-name="Responsive Review Slider Section"]');
    if (slider) {
      var arts = Array.prototype.slice.call(slider.querySelectorAll("article"));
      var host = slider.querySelector(".framer-1yt63n9-container") || slider;
      arts.forEach(function (a) {
        a.style.cssText += ";position:static !important;transform:none !important;opacity:1 !important;visibility:visible !important;display:block !important;width:100% !important;max-width:100% !important;margin:0 0 18px !important";
        host.appendChild(a);
      });
      host.style.cssText += ";height:auto !important;overflow:visible !important;display:block !important";
    }
    // Why Choose Us: remove spacer media, collapse gaps
    var why = document.querySelector('[data-framer-name="Why Choose Us Section"]');
    if (why) {
      why.querySelectorAll('[data-framer-name="Center"],[data-framer-name="Image Bg"],[data-framer-name="Image"]').forEach(function (el) { el.style.display = "none"; });
      why.querySelectorAll('[data-framer-name="Line"]').forEach(function (el) { el.style.height = "1px"; el.style.margin = "6px 0"; });
      var part = why.querySelector('[data-framer-name="Why Choose Us Part"]');
      if (part) { part.style.gap = "0"; part.style.rowGap = "0"; }
      why.querySelectorAll("*").forEach(function (el) {
        if (el.style && el.style.minHeight && parseInt(el.style.minHeight, 10) > 120) el.style.minHeight = "0";
      });
    }
    // Text fit: no paragraph wider than the screen
    document.querySelectorAll("p").forEach(function (p) {
      p.style.width = "100%";
      p.style.maxWidth = "100%";
      p.style.whiteSpace = "normal";
      var n = p.parentElement, depth = 0;
      while (n && depth < 6) {
        if (n.offsetWidth > window.innerWidth) {
          n.style.width = "auto";
          n.style.maxWidth = "100%";
          n.style.overflow = "visible";
        }
        n = n.parentElement;
        depth++;
      }
    });
  });

  /* Mobile menu: own panel, works on every page */
  safe(function () {
    var links = [
      ["Home", "index.html"], ["About", "about.html"], ["Practice Areas", "practice-areas.html"],
      ["Amnesty & Immigration", "amnesty.html"], ["Contact", "contact.html"]
    ];
    var panel = document.createElement("nav");
    panel.className = "bh-mobile-menu";
    panel.setAttribute("aria-label", "Mobile menu");
    links.forEach(function (l) {
      var a = document.createElement("a");
      a.href = l[1];
      a.textContent = l[0];
      panel.appendChild(a);
    });
    document.body.appendChild(panel);
    function toggle(open) {
      panel.classList.toggle("bh-mobile-menu-open", open);
    }
    document.querySelectorAll('[data-framer-name="Humberger Block"]').forEach(function (btn) {
      btn.style.cursor = "pointer";
      btn.setAttribute("role", "button");
      btn.setAttribute("aria-label", "Open menu");
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        toggle(!panel.classList.contains("bh-mobile-menu-open"));
      });
    });
    panel.addEventListener("click", function (e) {
      if (e.target.closest("a")) toggle(false);
    });
    document.addEventListener("click", function (e) {
      if (panel.classList.contains("bh-mobile-menu-open") && !panel.contains(e.target)) toggle(false);
    });
  });

  /* Hero buttons on desktop too (mobile adds its own in the restructure block) */
  if (window.innerWidth > 809) {
    var dBanner = null;
    document.querySelectorAll('[data-framer-name="Banner Image"]').forEach(function (b) {
      if (!dBanner && b.getBoundingClientRect().width > 0) dBanner = b;
    });
    var dBtn = document.querySelector('[data-framer-name="Button Block"]');
    var dBtnVisible = dBtn && dBtn.getBoundingClientRect().width > 0 && dBtn.getBoundingClientRect().height > 0;
    if (dBanner && !dBtnVisible && !document.querySelector(".bh-hero-btns")) {
      var dw = document.createElement("div");
      dw.className = "bh-hero-btns bh-hero-btns-desktop";
      dw.innerHTML = '<a href="#case-review">Get free case review</a><a class="bh-hero-btns-alt" href="https://wa.me/923008455549" target="_blank" rel="noopener">WhatsApp Us</a>';
      dBanner.parentNode.insertBefore(dw, dBanner.nextSibling);
    }
  }

  /* WhatsApp button fades out when the footer credit is on screen */
  (function () {
    var wa = document.querySelector(".bh-wa");
    if (!wa || !("IntersectionObserver" in window)) return;
    var credits = document.querySelectorAll(".bh-mfooter-credit,.bh-footer-credit");
    if (!credits.length) return;
    var io = new IntersectionObserver(function (entries) {
      var anyVisible = entries.some(function (e) { return e.isIntersecting; });
      wa.classList.toggle("bh-wa-hidden", anyVisible);
    }, { threshold: 0.15 });
    credits.forEach(function (c) { io.observe(c); });
  })();

  /* Navbar: fixed glass-blur bar over the page, no white strip */
  safe(function () {
    document.querySelectorAll('[data-framer-name="Header Block"]').forEach(function (hb) {
      var n = hb;
      for (var i = 0; i < 6 && n; i++) {
        n = n.parentElement;
        if (!n) break;
        if (Array.prototype.some.call(n.classList || [], function (c) { return c.slice(-10) === "-container"; })) {
          n.classList.add("bh-header-fixed");
          break;
        }
      }
    });
  });

  /* Equal card heights within each card row, across the whole site */
  safe(function () {
    var SECTIONS = ["Our Attorneys Section", "Blog Section", "Case Results Section", "Case Result Filter Section", "Why Choose Us Section", "No Win No Fee Section", "Review Section", "Responsive Review Slider Section", "Community Section"];
    function isVariant(el) {
      return el.classList && (el.classList.contains("ssr-variant") || Array.prototype.some.call(el.classList, function (c) { return c.indexOf("hidden-") === 0; }));
    }
    function cardUnit(img, section) {
      var n = img;
      for (var i = 0; i < 10 && n && n.parentElement && n !== section; i++) {
        var p = n.parentElement;
        if (isVariant(n)) { n = p; continue; }
        var sibs = Array.prototype.filter.call(p.children, function (c) { return !isVariant(c) && c.querySelector && c.querySelector("img"); });
        if (sibs.length >= 3) return n;
        n = p;
      }
      return null;
    }
    function equalize() {
      if (window.innerWidth <= 809) return; // stacked mobile cards keep natural height
      var groups = [];
      function groupFor(parent) {
        for (var i = 0; i < groups.length; i++) if (groups[i].parent === parent) return groups[i];
        var g = { parent: parent, units: [] };
        groups.push(g);
        return g;
      }
      SECTIONS.forEach(function (name) {
        document.querySelectorAll('[data-framer-name="' + name + '"]').forEach(function (section) {
          section.querySelectorAll("img").forEach(function (img) {
            if (img.classList.contains("bh-logo") || img.classList.contains("bh-logo-header")) return;
            var u = cardUnit(img, section);
            if (!u || !u.parentElement || isVariant(u)) return;
            var g = groupFor(u.parentElement);
            if (g.units.indexOf(u) === -1) g.units.push(u);
          });
        });
      });
      groups.forEach(function (g) {
        var units = g.units.filter(function (u) { return u.offsetParent !== null && u.offsetHeight > 0; });
        if (units.length < 2) return;
        units.forEach(function (u) {
          u.style.minHeight = ""; u.style.height = "";
          var c = u;
          for (var i = 0; i < 4 && c.children.length === 1; i++) { c = c.children[0]; c.style.height = ""; c.style.minHeight = ""; }
        });
        var max = 0;
        units.forEach(function (u) { max = Math.max(max, u.offsetHeight, u.scrollHeight); });
        if (max > 0) {
          units.forEach(function (u) {
            u.style.height = max + "px";
            var c = u;
            for (var i = 0; i < 4 && c.children.length === 1; i++) { c = c.children[0]; c.style.height = "100%"; }
          });
          var max2 = max;
          units.forEach(function (u) { max2 = Math.max(max2, u.scrollHeight); });
          if (max2 > max) units.forEach(function (u) { u.style.height = max2 + "px"; });
        }
      });
      // practice items (text rows with hover images)
      var rows = {};
      document.querySelectorAll('[id^="practice-area-item-"]').forEach(function (el) {
        if (!el.parentElement) return;
        var key = el.parentElement;
        if (!rows[key]) rows[key] = { parent: key, units: [] };
        rows[key].units.push(el);
      });
      Object.keys(rows).forEach(function (k) {
        var units = rows[k].units.filter(function (u) { return u.offsetParent !== null && u.offsetHeight > 0; });
        if (units.length < 2) return;
        units.forEach(function (u) { u.style.minHeight = ""; });
        var max = 0;
        units.forEach(function (u) { max = Math.max(max, u.offsetHeight); });
        if (max > 0) units.forEach(function (u) { u.style.minHeight = max + "px"; });
      });
    }
    equalize();
    setTimeout(equalize, 800);
    setTimeout(equalize, 2500);
    var rT;
    window.addEventListener("resize", function () { clearTimeout(rT); rT = setTimeout(equalize, 200); });
    window.addEventListener("load", equalize);
  });

  /* Enquiry forms -> WhatsApp (capture phase, before any other handler) */
  safe(function () {
    var AREAS = ["FIA Matters", "NCCIA (Cyber Crime) Matters", "Overseas Legal Issues", "Family Matters", "Criminal Matters", "Civil Matters", "Service Matters", "Revenue Matters", "Banking Matters", "Taxation Matters", "Amnesty & Immigration", "Other"];
    document.querySelectorAll("form").forEach(function (form) {
      var existingSelect = form.querySelector("select");
      var select;
      if (existingSelect) {
        select = existingSelect;
        select.innerHTML = "<option value=''>Select practice area</option>" + AREAS.map(function (o) { return "<option>" + o + "</option>"; }).join("");
      } else {
        select = document.createElement("select");
        select.className = "bh-select"; select.name = "Practice Area";
        select.innerHTML = "<option value=''>Select practice area</option>" + AREAS.map(function (o) { return "<option>" + o + "</option>"; }).join("");
      }
      var matter = null, nameI = null, phoneI = null, emailI = null;
      // preselect practice area when arriving from a practice-area click (?service=...)
      try {
        var svc = new URLSearchParams(window.location.search).get("service");
        if (svc && AREAS.indexOf(svc) > -1) {
          select.value = svc;
          setTimeout(function () { form.scrollIntoView({ behavior: "smooth", block: "center" }); }, 400);
        }
      } catch (e) {}
      form.querySelectorAll("input,textarea").forEach(function (i) {
        var ph = (i.getAttribute("placeholder") || "").toLowerCase();
        if (ph.indexOf("describe your matter") > -1 || i.name === "Text" || ph.indexOf("case details") > -1 || ph.indexOf("what happened") > -1) matter = i;
        if (i.name === "Name" || ph.indexOf("your name") > -1) nameI = i;
        if (i.type === "tel" || i.name === "Phone Number") phoneI = i;
        if (i.type === "email") emailI = i;
      });
      if (!existingSelect && matter && matter.parentNode) {
        var selLabel0 = matter.closest("label");
        if (selLabel0) {
          var selLabel = selLabel0.cloneNode(true);
          var oldInput = selLabel.querySelector("input");
          select.className = (oldInput ? oldInput.className : "framer-form-input") + " bh-select";
          if (oldInput) oldInput.parentNode.replaceChild(select, oldInput); else selLabel.appendChild(select);
          selLabel0.parentNode.insertBefore(selLabel, selLabel0);
        } else {
          var wrapS = document.createElement("div"); wrapS.className = "bh-field";
          matter.parentNode.insertBefore(wrapS, matter); wrapS.appendChild(select);
        }
      }
      if (!emailI && matter && matter.parentNode) {
        var matterLabel = matter.closest("label");
        if (matterLabel) {
          var emailLabel = matterLabel.cloneNode(true);
          emailI = emailLabel.querySelector("input");
          emailI.type = "email"; emailI.name = "Email"; emailI.placeholder = "Email (optional)"; emailI.removeAttribute("required"); emailI.value = "";
          matterLabel.parentNode.insertBefore(emailLabel, matterLabel.nextSibling);
        } else {
          emailI = document.createElement("input");
          emailI.type = "email"; emailI.name = "Email"; emailI.placeholder = "Email (optional)";
          emailI.className = matter.className || "framer-form-input";
          var wrapE = document.createElement("div"); wrapE.className = "bh-field";
          matter.parentNode.insertBefore(wrapE, matter.nextSibling); wrapE.appendChild(emailI);
        }
      }
      form.style.height = "auto";
      form.style.overflow = "visible";
      // fields must never stay hidden behind appear states
      form.querySelectorAll("input,select,textarea,button").forEach(function (el) {
        el.style.opacity = "1"; el.style.visibility = "visible"; el.style.display = el.tagName === "INPUT" && el.type === "hidden" ? "none" : "";
        var p = el.parentElement;
        for (var i = 0; i < 4 && p; i++) { p.style.opacity = "1"; p.style.transform = "none"; p.style.filter = "none"; p = p.parentElement; }
      });
      var note = document.createElement("div");
      note.className = "bh-form-note";
      note.textContent = "Submitting opens WhatsApp with your enquiry ready to send.";
      form.appendChild(note);
      function send(e) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        var lines = ["Assalamualaikum, I need legal advice.", ""];
        if (nameI && nameI.value) lines.push("Name: " + nameI.value);
        if (phoneI && phoneI.value) lines.push("Phone: " + phoneI.value);
        if (emailI && emailI.value) lines.push("Email: " + emailI.value);
        if (select.value) lines.push("Practice area: " + select.value);
        if (matter && matter.value) lines.push("My matter: " + matter.value);
        window.open("https://wa.me/923008455549?text=" + encodeURIComponent(lines.join("\n")), "_blank");
      }
      form.addEventListener("submit", send, true);
      form.querySelectorAll('button[type="submit"],input[type="submit"]').forEach(function (b) {
        b.addEventListener("click", function (e) { e.preventDefault(); send(e); }, true);
      });
    });
  });

  /* Amnesty filters: matched by normalized visible text on smallest elements */
  safe(function () {
    function normT(s) { return (s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
    var LABELS = { "all": "all", "amnestysteps": "steps", "fiamatters": "fia", "overseas": "overseas", "documents": "documents" };
    function smallestByText(map) {
      var out = [];
      document.querySelectorAll("p,span,div,a,li").forEach(function (el) {
        var t = normT(el.textContent);
        if (!map.hasOwnProperty(t)) return;
        var hasSameChild = false;
        el.querySelectorAll("p,span,div,a,li").forEach(function (c) { if (normT(c.textContent) === t) hasSameChild = true; });
        if (!hasSameChild) out.push(el);
      });
      return out;
    }
    var chips = smallestByText(LABELS);
    if (!chips.length) return;
    function cardOf(el) {
      var n = el;
      for (var i = 0; i < 10 && n; i++) {
        n = n.parentElement;
        if (n && n.getAttribute && n.getAttribute("data-cat")) return n;
        if (n && Array.prototype.some.call(n.classList || [], function (c) { return c.slice(-10) === "-container"; })) return n;
      }
      return null;
    }
    var CARDS = { "step1": "steps", "step2": "steps", "step3": "documents", "step4": "documents", "ecl": "fia", "visa": "overseas" };
    var cards = [];
    smallestByText(CARDS).forEach(function (el) {
      var c = cardOf(el);
      if (c && !cards.some(function (x) { return x.el === c; })) cards.push({ el: c, cat: (c.getAttribute && c.getAttribute("data-cat")) || CARDS[normT(el.textContent)] });
    });
    function pillOf(chip) {
      var n = chip;
      for (var i = 0; i < 6 && n; i++) {
        n = n.parentElement;
        if (!n) break;
        var nm = n.getAttribute && n.getAttribute("data-framer-name");
        if (nm === "Active" || nm === "Inactive" || nm === "Default") return n;
        if (n.classList && n.classList.contains("framer-tl695")) return n;
      }
      n = chip;
      for (var j = 0; j < 5 && n; j++) {
        n = n.parentElement;
        if (!n) break;
        if (Array.prototype.some.call(n.classList || [], function (c) { return c.slice(-10) === "-container"; })) return n;
      }
      return chip.parentElement || chip;
    }
    chips.forEach(function (chip) {
      chip.style.cursor = "pointer";
      chip.addEventListener("click", function () {
        var f = LABELS[normT(chip.textContent)];
        chips.forEach(function (c) {
          c.classList.remove("bh-chip-active");
          var p0 = pillOf(c);
          p0.classList.remove("bh-chip-active");
          p0.style.setProperty("background-color", "#fff", "important");
          p0.style.setProperty("background-image", "none", "important");
          p0.style.color = "rgb(0,45,92)";
          c.style.color = "rgb(0,45,92)";
          c.style.setProperty("--extracted-r6o4lv", "rgb(0,45,92)");
          if (c.parentElement) c.parentElement.style.setProperty("--extracted-r6o4lv", "rgb(0,45,92)");
          c.querySelectorAll("p,span").forEach(function (t) { t.style.color = "rgb(0,45,92)"; });
        });
        chip.classList.add("bh-chip-active");
        var pill = pillOf(chip);
        pill.classList.add("bh-chip-active");
        pill.style.setProperty("background-color", "rgb(219,141,20)", "important");
        pill.style.setProperty("background-image", "none", "important");
        pill.style.color = "#fff";
        chip.style.color = "#fff";
        chip.style.setProperty("--extracted-r6o4lv", "rgb(255,255,255)");
        if (chip.parentElement) chip.parentElement.style.setProperty("--extracted-r6o4lv", "rgb(255,255,255)");
        chip.querySelectorAll("p,span").forEach(function (t) { t.style.color = "#fff"; });
        var shown = 0;
        cards.forEach(function (card) {
          var show = f === "all" || card.cat === f || (f === "steps" && card.cat === "documents");
          card.el.classList.toggle("bh-card-hidden", !show);
          if (show) shown++;
        });
        document.querySelectorAll("p,span,div").forEach(function (el) {
          if ((el.textContent || "").trim() === "Showing") {
            var box = el;
            for (var i = 0; i < 3 && box.parentElement; i++) box = box.parentElement;
            var walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
            var node;
            while ((node = walker.nextNode())) {
              if (/^\d+$/.test(node.textContent.trim())) { node.textContent = String(shown); break; }
            }
          }
        });
      });
    });
  });

  /* Process section: pinned, scroll drives the gold arcs and step reveals */
  safe(function () {
    var section = document.querySelector('[data-framer-name="Process Section"]');
    if (!section) return;
    var arcs = Array.prototype.slice.call(section.querySelectorAll("svg path")).filter(function (p) {
      return (p.getAttribute("stroke") || "").indexOf("220, 142, 20") > -1 || (p.getAttribute("stroke") || "").indexOf("220,142,20") > -1;
    });
    if (!arcs.length) return;
    arcs.forEach(function (p) { p.setAttribute("pathLength", "1"); p.style.strokeDasharray = "0 1"; });
    // step units: highest ancestor containing exactly one Step pill
    function pillCount(el) {
      var t = el.textContent || "", c = 0;
      for (var i = 1; i <= 4; i++) if (t.indexOf("Step " + i) > -1) c++;
      return c;
    }
    var units = [];
    section.querySelectorAll("p,span,div").forEach(function (el) {
      if (/^Step [1-4]$/.test((el.textContent || "").trim())) {
        var u = el;
        while (u.parentElement && pillCount(u.parentElement) === 1) u = u.parentElement;
        if (units.indexOf(u) === -1) units.push(u);
      }
    });
    units = units.slice(0, 8);
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var desktop = window.innerWidth >= 810;
    if (desktop) units = units.filter(function (u) { return u.offsetParent !== null; }).slice(0, 4);
    var wrap = null;
    if (desktop && !reduced) {
      wrap = document.createElement("div");
      wrap.className = "bh-pin-wrap";
      wrap.style.height = "150vh";
      wrap.style.width = "100%";
      section.parentNode.insertBefore(wrap, section);
      wrap.appendChild(section);
      section.classList.add("bh-pinned");
      section.style.width = "100%";
    }
    units.forEach(function (u) { u.style.opacity = "0"; u.style.transform = "translateY(26px)"; u.style.transition = "none"; });
    function clamp01(x) { return Math.max(0, Math.min(1, x)); }
    function easeOut(x) { return 1 - Math.pow(1 - x, 3); }
    function pop(x) { var c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
    function render() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var p;
      if (reduced) p = 1;
      else if (wrap) {
        var wr = wrap.getBoundingClientRect();
        p = clamp01(-wr.top / Math.max(1, wr.height - vh));
      } else {
        var r = section.getBoundingClientRect();
        p = clamp01((vh * 0.9 - r.top) / Math.max(1, r.height * 0.75));
      }
      arcs.forEach(function (path, i) {
        var pi = clamp01(p * 4 - i);
        path.style.strokeDasharray = pi + " 1";
      });
      units.forEach(function (u, i) {
        var pi;
        if (wrap || reduced) {
          pi = clamp01(p * 4 - i);
        } else {
          // mobile: each step animates as it scrolls into view
          var ur = u.getBoundingClientRect();
          pi = clamp01((vh * 0.88 - ur.top) / Math.max(1, ur.height * 0.55));
          var arc = u.querySelector('path[stroke*="220"]');
          if (arc) arc.style.strokeDasharray = pi + " 1";
        }
        var fade = easeOut(clamp01(pi * 2.5));
        u.style.opacity = String(fade);
        u.style.transform = "translateY(" + (26 * (1 - fade)) + "px)";
        var icon = null;
        u.querySelectorAll("svg").forEach(function (sv) {
          if (!icon && !sv.querySelector('path[stroke*="220"]')) icon = sv;
        });
        if (icon) {
          var ip = clamp01(pi * 2);
          icon.style.transform = "scale(" + (ip <= 0 ? 0.4 : 0.4 + 0.6 * pop(ip)) + ")";
          icon.style.transformOrigin = "center";
        }
      });
    }
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { render(); ticking = false; });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    render();
    // safety: never leave the process section blank or collapsed
    setTimeout(function () {
      var bad = section.getBoundingClientRect().width < 200;
      if (bad && wrap) {
        wrap.parentNode.insertBefore(section, wrap);
        wrap.remove();
        wrap = null;
        section.classList.remove("bh-pinned");
        section.style.width = "";
      }
      var r = section.getBoundingClientRect();
      var vh2 = window.innerHeight || document.documentElement.clientHeight;
      var anyHidden = units.some(function (u) { return parseFloat(u.style.opacity || "1") < 0.05; });
      if (anyHidden && r.bottom > 0 && r.top < vh2) {
        arcs.forEach(function (path) { path.style.strokeDasharray = "1 1"; });
        units.forEach(function (u) { u.style.opacity = "1"; u.style.transform = "none"; });
      }
    }, 6000);
  });
  window.__bhReady = true;
})();
