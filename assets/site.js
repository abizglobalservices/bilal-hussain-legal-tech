/* Bilal Hussain Legal Tech interaction layer.
   Pinned-scroll rule: a card animates only after it is fully in view.
   Flicker is fixed by smooth easing, never by disabling animation. */
(function () {
  var EASE = "cubic-bezier(.22,1,.36,1)";

  function fullyInView(el) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    return r.top >= -4 && r.bottom <= vh + 4;
  }
  function partlyInView(el, ratio) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var visible = Math.min(r.bottom, vh) - Math.max(r.top, 0);
    return visible > 0 && visible / Math.min(r.height, vh) >= ratio;
  }

  /* --- Reveal animations (copied initial states: opacity 0 + translate/scale) --- */
  var revealEls = [];
  document.querySelectorAll("[style]").forEach(function (el) {
    var s = el.getAttribute("style") || "";
    if (/opacity:\s*0(?![\d.])/.test(s) && /transform/.test(s)) revealEls.push(el);
  });
  // Practice + process cards wait for full view; everything else at 35% visible.
  function isCard(el) {
    return (el.id && el.id.indexOf("practice-area-item-") === 0) ||
      /Step|Card|Item/.test(el.getAttribute("data-framer-name") || "");
  }
  revealEls.forEach(function (el) {
    el.classList.add("bh-reveal");
    var delay = (revealEls.indexOf(el) % 4) * 70;
    el.style.transitionDelay = delay + "ms";
  });
  function checkReveals() {
    revealEls.forEach(function (el) {
      if (el.classList.contains("bh-in")) return;
      var ok = isCard(el) ? (fullyInView(el) || partlyInView(el, 0.85)) : partlyInView(el, 0.3);
      if (ok) el.classList.add("bh-in");
    });
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(function () { checkReveals(); ticking = false; }); }
  }, { passive: true });
  window.addEventListener("resize", checkReveals);
  // Hero elements animate on load in sequence
  setTimeout(checkReveals, 120);
  setTimeout(checkReveals, 600);

  /* --- Counters --- */
  function animateCounter(el) {
    var target = el.getAttribute("data-target");
    if (!/^\d+$/.test(target)) { el.textContent = target; return; }
    var end = parseInt(target, 10), start = null, dur = 1600;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * eased).toLocaleString("en-US").replace(/,/g, end >= 10000 ? "," : "");
      if (end === 2018) el.textContent = Math.round(end * eased);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll(".bh-counter");
  function checkCounters() {
    counters.forEach(function (el) {
      if (!el.dataset.done && partlyInView(el, 0.5)) { el.dataset.done = "1"; animateCounter(el); }
    });
  }
  window.addEventListener("scroll", checkCounters, { passive: true });
  setTimeout(checkCounters, 400);

  /* --- FAQ accordion --- */
  document.querySelectorAll('[data-framer-name="Open"],[data-framer-name="Closed"]').forEach(function (item, i) {
    var content = item.querySelector('[data-framer-name="Content"]');
    var title = item.querySelector('[data-framer-name="Title"]');
    if (!content || !title) return;
    content.classList.add("bh-faq-content");
    title.classList.add("bh-faq-title");
    if (i > 0) item.classList.add("bh-faq-closed");
    title.addEventListener("click", function () { item.classList.toggle("bh-faq-closed"); });
  });

  /* --- Mobile menu --- */
  var menuBtn = document.querySelector('[data-framer-name*="Hamburger"],[data-framer-name*="Menu Button"],[data-framer-name*="Burger"]');
  var menuBlock = document.querySelector('[data-framer-name="Header Menu Block"]');
  if (menuBtn && menuBlock) {
    menuBtn.style.cursor = "pointer";
    menuBtn.addEventListener("click", function () { menuBlock.classList.toggle("bh-menu-open"); });
  }

  /* --- Enquiry form -> WhatsApp --- */
  document.querySelectorAll("form").forEach(function (form) {
    // add practice-area select + email if missing
    var inputs = form.querySelectorAll("input");
    var matter = null, nameI = null, phoneI = null;
    inputs.forEach(function (i) {
      if ((i.getAttribute("placeholder") || "").indexOf("describe your matter") > -1) matter = i;
      if (i.name === "Name") nameI = i;
      if (i.name === "Phone Number") phoneI = i;
    });
    var select = document.createElement("select");
    select.className = "bh-select"; select.name = "Practice Area";
    select.innerHTML = "<option value=''>Select practice area</option>" +
      ["FIA Matters", "NCCIA (Cyber Crime) Matters", "Overseas Legal Issues", "Family Matters", "Criminal Matters", "Civil Matters", "Service Matters", "Revenue Matters", "Banking Matters", "Taxation Matters", "Amnesty & Immigration", "Other"].map(function (o) { return "<option>" + o + "</option>"; }).join("");
    var email = document.createElement("input");
    email.type = "email"; email.name = "Email"; email.placeholder = "Email (optional)";
    email.className = matter ? matter.className : "framer-form-input";
    var anchor = matter || inputs[0];
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(select, anchor);
      anchor.parentNode.insertBefore(email, anchor.nextSibling);
    }
    var note = document.createElement("div");
    note.className = "bh-form-note";
    note.textContent = "Submitting opens WhatsApp with your enquiry ready to send.";
    form.appendChild(note);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var lines = ["Assalamualaikum, I need legal advice.", ""];
      if (nameI && nameI.value) lines.push("Name: " + nameI.value);
      if (phoneI && phoneI.value) lines.push("Phone: " + phoneI.value);
      if (email.value) lines.push("Email: " + email.value);
      if (select.value) lines.push("Practice area: " + select.value);
      if (matter && matter.value) lines.push("My matter: " + matter.value);
      window.open("https://wa.me/923008455549?text=" + encodeURIComponent(lines.join("\n")), "_blank");
    });
  });

  /* --- Amnesty page filters --- */
  var chips = document.querySelectorAll(".bh-filter-chip");
  if (chips.length) {
    chips.forEach(function (chip) {
      chip.style.cursor = "pointer";
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.classList.remove("bh-chip-active"); });
        chip.classList.add("bh-chip-active");
        var f = chip.getAttribute("data-filter");
        document.querySelectorAll("[data-cat]").forEach(function (card) {
          card.classList.toggle("bh-card-hidden", f !== "all" && card.getAttribute("data-cat") !== f);
        });
      });
    });
  }
})();
