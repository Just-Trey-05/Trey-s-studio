/* ============================================================
   JUST TREY — script.js
   Set ONE of these or the forms will not send anything:
   formEndpoint  -> Formspree / Web3Forms / Getform URL (best option)
   whatsappNumber-> "263771234567" (no +, no spaces)
   contactEmail  -> opens the visitor's mail app (weakest option)
   ============================================================ */
const CONFIG = {
  formEndpoint: "",
  whatsappNumber: "",   // e.g. "263771234567" (no +, no spaces) - also powers the chat button
  whatsappMessage: "Hi, I'd like to book a session.",
  instagram: "",        // full profile URLs, e.g. "https://instagram.com/yourhandle"
  facebook: "",
  x: "",
  contactEmail: "",
  businessName: "JUST TREY",
};

/* ---------- Theme ---------- */
(function theme() {
  const KEY = "jt-theme", root = document.documentElement;
  const current = () => (root.getAttribute("data-theme") === "dark" ? "dark" : "light");
  const stored = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
  const paint = (m) => {
    root.setAttribute("data-theme", m);
    document.querySelectorAll(".theme-toggle").forEach((b) => {
      b.setAttribute("aria-pressed", String(m === "dark"));
      b.setAttribute("aria-label", m === "dark" ? "Switch to light mode" : "Switch to dark mode");
    });
  };
  paint(current());
  document.querySelectorAll(".theme-toggle").forEach((b) =>
    b.addEventListener("click", () => {
      const m = current() === "dark" ? "light" : "dark";
      paint(m);
      try { localStorage.setItem(KEY, m); } catch (_) {}
    })
  );
  // Follow the OS only while the visitor hasn't picked a theme themselves.
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (!stored()) paint(e.matches ? "dark" : "light");
  });
})();

/* ---------- Island: shrink / expand ----------
   Scroll down = shrink to just the Book button. Scroll up = expand again.
   Desktop also expands after hovering for PEEK_DELAY.
   The island's width is animated between two measured pixel values, and Book sits in the
   exact centre of both, so it never moves. */
(function island() {
  const h = document.querySelector(".site-header");
  const isl = h && h.querySelector(".island");
  const bar = isl && isl.querySelector(".island__bar");
  if (!bar) return;
  const left = bar.querySelector(".side--left"), right = bar.querySelector(".side--right");
  const cta = bar.querySelector(".nav-cta");
  if (!left || !right || !cta) return;
  const mobile = matchMedia("(max-width: 899px)");
  const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

  /* -- scroll direction: needs a real swipe in one direction, so tiny wobbles don't flip it -- */
  let last = scrollY, run = 0, ticking = false;
  const update = () => {
    ticking = false;
    const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight)); // ignore iOS rubber-band
    const dy = y - last;
    last = y;
    h.classList.toggle("is-scrolled", y > 24);
    if (y < 120) { run = 0; h.classList.remove("is-compact"); return; }
    if (dy === 0) return;
    if (Math.sign(dy) !== Math.sign(run)) run = 0;
    run += dy;
    if (run > 24) h.classList.add("is-compact");
    else if (run < -16) h.classList.remove("is-compact");
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();

  /* -- widths -- */
  let FULL = 0;
  const kids = (el) => [...el.children].reduce((w, c) => w + c.offsetWidth, 0);

  const apply = () => {
    let focused = false;
    try { focused = isl.matches(":has(:focus-visible)"); } catch (_) {}
    const shrunk = h.classList.contains("is-compact") && !isl.classList.contains("is-open") &&
                   !isl.classList.contains("is-peek") && !focused;
    isl.classList.toggle("is-shrunk", shrunk);
    const small = cta.offsetWidth + rem() * 0.7 + 2;          // Book + 0.35rem padding each side + borders
    isl.style.width = (shrunk ? small : FULL) + "px";
  };

  const measure = () => {
    h.classList.remove("is-tight", "is-cramped");
    const gutter = parseFloat(getComputedStyle(h).paddingLeft) * 2;
    const cap = mobile.matches ? Math.min(460, h.clientWidth - gutter) : h.clientWidth - gutter;
    // two equal sides + Book + column gaps (0.75rem x2) + bar padding (0.6rem x2) + borders
    const natural = () => 2 * Math.max(kids(left), kids(right)) + cta.offsetWidth + rem() * 1.5 + rem() * 1.2 + 2;
    let w = natural();
    if (w > cap) { h.classList.add("is-tight"); w = natural(); }      // smaller logo / padding
    if (w > cap) { h.classList.add("is-cramped"); }                   // last resort: Book centred between the two sides
    FULL = mobile.matches || h.classList.contains("is-cramped") ? cap : Math.min(w, cap);
    apply();
  };
  // re-measure without animating (window resize, fonts, images)
  const remeasure = () => {
    isl.style.transition = "none";
    measure();
    void isl.offsetWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => { isl.style.transition = ""; }));
  };

  const watch = { attributes: true, attributeFilter: ["class"] };
  new MutationObserver(apply).observe(h, watch);
  new MutationObserver(apply).observe(isl, watch);
  isl.addEventListener("focusin", apply);
  isl.addEventListener("focusout", () => setTimeout(apply));
  addEventListener("resize", remeasure);
  addEventListener("load", remeasure);
  mobile.addEventListener("change", remeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  h.querySelectorAll("img").forEach((img) => { if (!img.complete) img.addEventListener("load", remeasure); });
  remeasure();

  /* -- desktop: hovering the shrunk pill only expands it after the cursor has stayed put -- */
  const PEEK_DELAY = 2000; // milliseconds
  let timer;
  isl.addEventListener("mouseenter", () => {
    if (!h.classList.contains("is-compact")) return;
    clearTimeout(timer);
    timer = setTimeout(() => isl.classList.add("is-peek"), PEEK_DELAY);
  });
  isl.addEventListener("mouseleave", () => {
    clearTimeout(timer);
    isl.classList.remove("is-peek");
  });
})();

/* ---------- Mobile menu ---------- */
(function mobileMenu() {
  const isl = document.querySelector(".island"), toggle = document.querySelector(".nav-toggle");
  if (!isl || !toggle) return;
  const set = (open) => {
    isl.classList.toggle("is-open", open);
    toggle.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", () => set(!isl.classList.contains("is-open")));
  isl.querySelectorAll(".mobile-menu a").forEach((a) => a.addEventListener("click", () => set(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  document.addEventListener("click", (e) => { if (!isl.contains(e.target)) set(false); });
  matchMedia("(min-width: 900px)").addEventListener("change", (e) => { if (e.matches) set(false); });
})();

/* ---------- Active link ---------- */
(function activeNav() {
  const strip = (s) => s.replace(/\.html$/, "");
  const here = strip(location.pathname.split("/").pop() || "index") || "index";
  document.querySelectorAll(".nav-links a, .mobile-menu a:not(.btn)").forEach((a) => {
    const h = strip(a.getAttribute("href") || "");
    if (h === here || (here === "service-wedding" && h === "services")) {
      a.classList.add("is-active");
      a.setAttribute("aria-current", "page");
    }
  });
})();

/* ---------- Island: sliding hover pill ---------- */
(function navPill() {
  const bar = document.querySelector(".island__bar");
  const pill = bar && bar.querySelector(".nav-pill");
  if (!pill) return;
  const move = (a) => {
    const b = bar.getBoundingClientRect(), r = a.getBoundingClientRect();
    pill.style.width = r.width + "px";
    pill.style.transform = `translateX(${r.left - b.left}px)`;
    pill.classList.add("is-on");
  };
  const rest = () => {
    const act = bar.querySelector(".nav-links a.is-active");
    act ? move(act) : pill.classList.remove("is-on");
  };
  bar.querySelectorAll(".nav-links a").forEach((a) => {
    a.addEventListener("mouseenter", () => move(a));
    a.addEventListener("focus", () => move(a));
  });
  bar.querySelectorAll(".nav-links").forEach((n) => {
    n.addEventListener("mouseleave", rest);
    n.addEventListener("focusout", rest);
  });
  addEventListener("resize", rest);
  // links shift while the island changes width, so re-seat the pill once it settles
  const isl = document.querySelector(".island");
  if (isl) isl.addEventListener("transitionend", (e) => { if (e.propertyName === "width") rest(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rest);
  rest();
})();

/* ---------- Pointer effects: magnetic buttons + card spotlight (mouse only) ---------- */
(function pointerFx() {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".btn:not(.btn--wide)").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty("--tx", ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px");
      b.style.setProperty("--ty", ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + "px");
    });
    b.addEventListener("pointerleave", () => {
      b.style.removeProperty("--tx");
      b.style.removeProperty("--ty");
    });
  });
  document.querySelectorAll(".service-card, .price-card").forEach((c) =>
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", e.clientX - r.left + "px");
      c.style.setProperty("--my", e.clientY - r.top + "px");
    })
  );
})();

/* ---------- Scroll reveal ---------- */
(function scrollReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;
  if (!("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("is-visible")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  els.forEach((el) => io.observe(el));
})();

/* ---------- Portfolio filter ---------- */
(function portfolioFilter() {
  const grid = document.querySelector(".portfolio-grid");
  const buttons = document.querySelectorAll(".filter-btn");
  if (!grid || !buttons.length) return;
  buttons.forEach((btn) =>
    btn.addEventListener("click", () => {
      buttons.forEach((b) => { b.classList.remove("is-active"); b.setAttribute("aria-pressed", "false"); });
      btn.classList.add("is-active");
      btn.setAttribute("aria-pressed", "true");
      const f = btn.dataset.filter;
      grid.querySelectorAll(".portfolio-item").forEach((item) => {
        item.style.display = f === "all" || item.dataset.category === f ? "" : "none";
      });
    })
  );
})();

/* ---------- Lightbox (only for <button> items; homepage teasers are links and just navigate) ---------- */
(function lightbox() {
  const items = [...document.querySelectorAll("button.portfolio-item")];
  if (!items.length) return;
  const box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Image viewer");
  box.innerHTML = `
    <button class="lightbox__close" aria-label="Close">&times;</button>
    <button class="lightbox__prev" aria-label="Previous">&#8249;</button>
    <button class="lightbox__next" aria-label="Next">&#8250;</button>
    <p class="lightbox__count"></p>
    <img class="lightbox__img" alt="" />
    <p class="lightbox__caption"></p>`;
  document.body.appendChild(box);
  const $ = (s) => box.querySelector(s);
  const img = $(".lightbox__img"), cap = $(".lightbox__caption"), count = $(".lightbox__count");
  let index = 0, visible = [], opener = null, x0 = null;

  const show = (i) => {
    visible = items.filter((it) => it.style.display !== "none");
    if (!visible.length) return;
    index = (i + visible.length) % visible.length;
    const el = visible[index], im = el.querySelector("img");
    img.src = im.dataset.full || im.src;
    img.alt = el.dataset.title || "";
    cap.textContent = el.dataset.title || "";
    count.textContent = `${index + 1} / ${visible.length}`;
    [index - 1, index + 1].forEach((n) => {
      const t = visible[(n + visible.length) % visible.length].querySelector("img");
      new Image().src = t.dataset.full || t.src;
    });
  };
  const open = (el) => {
    opener = el;
    visible = items.filter((it) => it.style.display !== "none");
    show(visible.indexOf(el));
    box.classList.add("is-open");
    document.body.style.overflow = "hidden";
    $(".lightbox__close").focus();
  };
  const close = () => {
    box.classList.remove("is-open");
    document.body.style.overflow = "";
    if (opener) opener.focus();
  };
  items.forEach((el) => el.addEventListener("click", () => open(el)));
  $(".lightbox__close").addEventListener("click", close);
  $(".lightbox__prev").addEventListener("click", () => show(index - 1));
  $(".lightbox__next").addEventListener("click", () => show(index + 1));
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
  box.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  document.addEventListener("keydown", (e) => {
    if (!box.classList.contains("is-open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });
})();

/* ---------- Forms (booking + contact share one handler) ---------- */
(function forms() {
  const setError = (field, msg) => {
    const wrap = field.closest(".field");
    if (!wrap) return;
    wrap.classList.toggle("has-error", Boolean(msg));
    let err = wrap.querySelector(".error");
    if (!err) { err = document.createElement("span"); err.className = "error"; wrap.appendChild(err); }
    err.textContent = msg || "";
  };
  const validate = (form) => {
    let ok = true, first = null;
    form.querySelectorAll("[required]").forEach((f) => {
      const v = f.value.trim();
      let m = "";
      if (!v) m = "This field is required.";
      else if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) m = "Enter a valid email address.";
      else if (f.type === "tel" && !/^[0-9+\-\s()]{7,}$/.test(v)) m = "Enter a valid phone number.";
      setError(f, m);
      if (m) { ok = false; first = first || f; }
    });
    if (first) first.focus();
    return ok;
  };

  const wire = (sel, okSel, title) => {
    const form = document.querySelector(sel);
    if (!form) return;
    const okEl = document.querySelector(okSel);
    const errEl = document.createElement("div");
    errEl.className = "form-error";
    errEl.setAttribute("role", "alert");
    (okEl || form).after(errEl);
    const btn = form.querySelector('[type="submit"]');

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (okEl) okEl.classList.remove("is-visible");
      errEl.classList.remove("is-visible");
      if (!validate(form)) return;

      const data = Object.fromEntries(new FormData(form));
      const text = [`${title} — ${CONFIG.businessName}`, ""]
        .concat(Object.entries(data).filter(([, v]) => String(v).trim()).map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)}: ${v}`))
        .join("\n");

      let sent = false;
      try {
        if (CONFIG.formEndpoint) {
          if (btn) btn.disabled = true;
          const r = await fetch(CONFIG.formEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ ...data, _subject: title }),
          });
          if (!r.ok) throw new Error(r.status);
          sent = true;
        } else if (CONFIG.whatsappNumber) {
          window.open(`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
          sent = true;
        } else if (CONFIG.contactEmail) {
          location.href = `mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`;
          sent = true;
        }
      } catch (_) { sent = false; }
      if (btn) btn.disabled = false;

      if (sent) {
        form.reset();
        if (okEl) { okEl.classList.add("is-visible"); okEl.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
      } else {
        const configured = CONFIG.formEndpoint || CONFIG.whatsappNumber || CONFIG.contactEmail;
        errEl.textContent = configured
          ? "That didn't send. Check your connection and try again, or message us directly."
          : "Sending isn't set up yet. Please contact us directly.";
        errEl.classList.add("is-visible");
        console.warn("[Just Trey] Set CONFIG.formEndpoint, whatsappNumber or contactEmail in js/script.js.");
      }
    });
  };
  wire("#booking-form", "#booking-success", "New booking enquiry");
  wire("#contact-form", "#contact-success", "New enquiry");
})();

/* ---------- Booking: prefill from ?service= / ?package= ---------- */
(function bookingPrefill() {
  if (!document.querySelector("#booking-form")) return;
  const params = new URLSearchParams(location.search);
  ["service", "package"].forEach((id) => {
    const v = params.get(id), sel = document.getElementById(id);
    if (!v || !sel) return;
    const m = [...sel.options].find((o) => o.value.toLowerCase() === v.toLowerCase());
    if (m) sel.value = m.value;
  });
})();

/* ---------- Social: floating chat buttons + footer links ----------
   Only links you've filled in under CONFIG are shown. Empty ones are skipped. */
(function social() {
  const svg = (inner, extra = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"') =>
    `<svg viewBox="0 0 24 24" ${extra} aria-hidden="true">${inner}</svg>`;
  const ICON = {
    whatsapp: svg('<path d="M3 21l1.6-4.8A9 9 0 1 1 8 19.5L3 21z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2.2-1-.9.8c-1-.4-2-1.4-2.4-2.4l.8-.9-1-2.2L9 8.5z"/>'),
    instagram: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none"/>'),
    facebook: svg('<path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z"/>', 'fill="currentColor"'),
    x: svg('<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>', 'fill="currentColor"'),
  };
  const wa = CONFIG.whatsappNumber
    ? `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(CONFIG.whatsappMessage || "")}` : "";
  const all = [
    { key: "whatsapp", label: "Chat on WhatsApp", url: wa },
    { key: "instagram", label: "Instagram", url: CONFIG.instagram },
    { key: "facebook", label: "Facebook", url: CONFIG.facebook },
    { key: "x", label: "X", url: CONFIG.x },
  ].filter((l) => l.url);
  if (!all.length) { console.warn("[Just Trey] Fill in CONFIG.whatsappNumber / instagram / facebook / x in js/script.js."); return; }

  const link = (l, cls) =>
    `<a class="${cls} ${cls}--${l.key}" href="${l.url}" target="_blank" rel="noopener noreferrer" aria-label="${l.label}" title="${l.label}">${ICON[l.key]}</a>`;

  const foot = document.querySelector(".footer-brand");
  if (foot) foot.insertAdjacentHTML("beforeend", `<ul class="social">${all.map((l) => `<li>${link(l, "social__link")}</li>`).join("")}</ul>`);

  const fab = ["instagram", "whatsapp"].map((k) => all.find((l) => l.key === k)).filter(Boolean);
  if (fab.length) document.body.insertAdjacentHTML("beforeend", `<div class="fab">${fab.map((l) => link(l, "fab__btn")).join("")}</div>`);
})();

/* ---------- Hero: crossfade when the browser swaps to a different <picture> source ---------- */
(function heroCrossfade() {
  const media = document.querySelector(".hero__media");
  const img = media && media.querySelector("picture img");
  if (!img) return;
  img.decoding = "async"; // decode off the main thread so the swap doesn't stutter

  // Warm the cache for the other sizes so crossing a breakpoint is instant.
  // Mouse devices only: phones rarely resize, so they shouldn't spend data on this.
  if (matchMedia("(pointer: fine)").matches) {
    const warm = () => media.querySelectorAll("picture source[srcset]").forEach((src) => {
      const pre = new Image();
      pre.decoding = "async";
      pre.src = src.getAttribute("srcset").trim().split(/\s+/)[0];
      if (pre.decode) pre.decode().catch(() => {});
    });
    addEventListener("load", () => ("requestIdleCallback" in window ? requestIdleCallback(warm) : setTimeout(warm, 1500)), { once: true });
  }

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let last = img.currentSrc;
  img.addEventListener("load", () => {
    const now = img.currentSrc;
    if (!last || now === last) { last = now; return; }
    // keep a copy of the old photo on top, then fade it out to reveal the new one
    const ghost = new Image();
    ghost.className = "hero__ghost";
    ghost.alt = "";
    ghost.setAttribute("aria-hidden", "true");
    ghost.src = last;
    ghost.style.transform = getComputedStyle(img).transform; // match the slow-zoom state
    last = now;
    const show = () => {
      media.appendChild(ghost);
      requestAnimationFrame(() => requestAnimationFrame(() => ghost.classList.add("is-out")));
      setTimeout(() => ghost.remove(), 1000);
    };
    ghost.decode ? ghost.decode().then(show, show) : show();
  });
})();

/* ---------- Photo tags (Instagram-style) ----------
   Click/tap a dot to show the account; click the label to open their Instagram. */
(function photoTags() {
  const tags = [...document.querySelectorAll(".photo-tag")];
  if (!tags.length) return;

  // keep the label on screen when a tag sits near the left/right edge
  const place = (tag) => {
    const label = tag.querySelector(".photo-tag__label"), dot = tag.querySelector(".photo-tag__dot");
    if (!label || !dot) return;
    tag.style.setProperty("--shift", "0px");
    const r = dot.getBoundingClientRect(), cx = r.left + r.width / 2, half = label.offsetWidth / 2;
    const w = document.documentElement.clientWidth, m = 12;
    const shift = cx - half < m ? m - (cx - half) : cx + half > w - m ? w - m - (cx + half) : 0;
    tag.style.setProperty("--shift", shift + "px");
  };
  const setOpen = (tag, open) => {
    tag.classList.toggle("is-open", open);
    const dot = tag.querySelector(".photo-tag__dot");
    if (dot) dot.setAttribute("aria-expanded", String(open));
    if (open) place(tag);
  };
  const closeAll = () => tags.forEach((t) => setOpen(t, false));

  tags.forEach((tag) => {
    tag.querySelector(".photo-tag__dot").addEventListener("click", (e) => {
      e.stopPropagation();
      const open = !tag.classList.contains("is-open");
      closeAll();
      setOpen(tag, open);
    });
    tag.addEventListener("mouseenter", () => place(tag));
    tag.addEventListener("focusin", () => place(tag));
  });
  document.addEventListener("click", closeAll);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
  addEventListener("resize", () => tags.forEach(place));

  // Placement helper: open index.html?tagpos, wait ~15s for the slow zoom to settle, click the photo.
  // It prints the CSS variables for the current screen size.
  if (/[?&]tagpos\b/.test(location.search)) {
    const hero = document.querySelector(".hero");
    const out = document.createElement("div");
    out.className = "tagpos";
    out.textContent = "Click the photo where the tag should sit";
    document.body.appendChild(out);
    hero.addEventListener("click", (e) => {
      const r = hero.getBoundingClientRect();
      const x = (((e.clientX - r.left) / r.width) * 100).toFixed(1);
      const y = (((e.clientY - r.top) / r.height) * 100).toFixed(1);
      const sfx = innerWidth <= 640 ? "-sm" : innerWidth <= 1024 ? "-md" : "";
      out.textContent = `--x${sfx}: ${x}%; --y${sfx}: ${y}%;`;
      console.log(out.textContent);
    });
  }
})();

/* ---------- Footer year ---------- */
document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });