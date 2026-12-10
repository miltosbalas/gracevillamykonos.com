/* =========================================================
   GRACE VILLA MYKONOS — main.js
   ========================================================= */

/* ---------- SETTINGS (edit these) ----------
   BOOKING_URL   Leave "" to use the on-site booking form (emails you).
                 Or paste a booking-engine link; the chosen dates are
                 added as ?checkin=YYYY-MM-DD&checkout=YYYY-MM-DD
   INSTAGRAM_URL Your Instagram profile. Currently Roomers Collection's
                 account; replace with Grace Villa's own if you have one.
---------------------------------------------- */
const BOOKING_URL     = "";
const CONTACT_EMAIL   = "book@gracevillamykonos.com";
const CC_EMAIL        = "gracevilla@roomerscollection.com";
const INSTAGRAM_URL   = "https://www.instagram.com/roomerscollection/";
const INSTAGRAM_LABEL = "@roomerscollection";
const CONSENT_KEY     = "gv_consent"; // stores "accepted" or "declined"

(() => {
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const MON = MONTHS.map(m => m.slice(0, 3));

  /* ---------- small storage helpers (storage can be blocked) ---------- */
  const store = {
    get(k){ try { return localStorage.getItem(k); } catch { return null; } },
    set(k,v){ try { localStorage.setItem(k, v); } catch {} },
    del(k){ try { localStorage.removeItem(k); } catch {} }
  };

  /* ---------- dates ---------- */
  const today = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const sameDay = (a, b) => a && b && a.getTime() === b.getTime();
  const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const pretty = d => `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
  const parseIso = s => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return null;
    const [y,m,dd] = s.split("-").map(Number);
    const d = new Date(y, m-1, dd);
    return (d.getMonth() === m-1 && d.getDate() === dd) ? d : null;
  };

  const state = { in: null, out: null };

  function renderBars(){
    $$('[data-out="in"]').forEach(el => el.textContent = state.in ? pretty(state.in) : "—");
    $$('[data-out="out"]').forEach(el => el.textContent = state.out ? pretty(state.out) : "—");
    if (state.in && state.out) $("#bk-date-error").hidden = true;
  }

  /* ================= INTRO ================= */
  const body = document.body;
  const introStart = performance.now();
  let introDone = false;
  const afterIntro = [];
  function endIntro(){
    if (introDone) return;
    introDone = true;
    body.classList.remove("is-intro");
    afterIntro.forEach(fn => fn());
  }
  const finishIntro = () => setTimeout(endIntro, Math.max(0, 1300 - (performance.now() - introStart)));
  if (document.readyState === "complete") finishIntro();
  else window.addEventListener("load", finishIntro);
  setTimeout(endIntro, 2600); // never block the page

  /* ================= HEADER ================= */
  const header = $("#header");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const burger = $("#burger"), nav = $("#nav");
  const setMenu = open => {
    burger.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    body.style.overflow = open ? "hidden" : "";
  };
  burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
  $$("a", nav).forEach(a => a.addEventListener("click", () => setMenu(false)));

  // active link
  const navLinks = $$('.nav a[href^="#"]');
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("section[id]").forEach(s => spy.observe(s));

  /* ================= HERO SLIDESHOW ================= */
  const slides = $$(".hero-slide");
  const dotsWrap = $(".hero-dots");
  let current = 0, timer;
  slides.forEach((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Image ${i+1}`);
    b.addEventListener("click", () => { go(i); restart(); });
    dotsWrap.appendChild(b);
  });
  const dots = $$("button", dotsWrap);
  function go(i){
    slides[current].classList.remove("is-active"); dots[current].classList.remove("is-active");
    current = i;
    slides[current].classList.add("is-active"); dots[current].classList.add("is-active");
  }
  const restart = () => { clearInterval(timer); timer = setInterval(() => go((current + 1) % slides.length), 6500); };
  dots[0].classList.add("is-active");
  restart();

  /* ================= REVEAL ================= */
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting){ e.target.classList.add("is-in"); reveal.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach(el => reveal.observe(el));

  /* ================= DATE PICKER ================= */
  const picker = $("#picker");
  const pTitle = $(".picker-title", picker), pGrid = $(".picker-grid", picker), pHint = $(".picker-hint", picker);
  const pPrev = $('[data-step="-1"]', picker), pNext = $('[data-step="1"]', picker);
  let pField = null, pAnchor = null, pView = null;

  function minFor(field){ return field === "out" && state.in ? addDays(state.in, 1) : (field === "out" ? addDays(today(), 1) : today()); }

  function drawPicker(){
    const y = pView.getFullYear(), m = pView.getMonth();
    pTitle.textContent = `${MONTHS[m]} ${y}`;
    const min = minFor(pField), t = today();
    pPrev.disabled = (y < min.getFullYear()) || (y === min.getFullYear() && m <= min.getMonth());
    pHint.textContent = pField === "in" ? "Select check-in" : "Select check-out";
    let html = ["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => `<span class="picker-dow">${d}</span>`).join("");
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m+1, 0).getDate();
    for (let i = 0; i < first; i++) html += "<span></span>";
    for (let d = 1; d <= days; d++){
      const date = new Date(y, m, d);
      const cls = ["picker-day"];
      if (sameDay(date, t)) cls.push("is-today");
      if (sameDay(date, state.in)) cls.push("is-start");
      if (sameDay(date, state.out)) cls.push("is-end");
      if (state.in && state.out && date > state.in && date < state.out) cls.push("in-range");
      html += `<button type="button" class="${cls.join(" ")}" data-date="${iso(date)}" ${date < min ? "disabled" : ""} aria-label="${pretty(date)}">${d}</button>`;
    }
    pGrid.innerHTML = html;
  }

  function placePicker(){
    if (!pAnchor) return;
    const r = pAnchor.getBoundingClientRect();
    const w = picker.offsetWidth, h = picker.offsetHeight;
    let left = r.left + window.scrollX;
    left = Math.min(left, window.scrollX + document.documentElement.clientWidth - w - 12);
    left = Math.max(window.scrollX + 12, left);
    const below = r.bottom + 8, above = r.top - h - 8;
    const top = (below + h > window.innerHeight && above > 0) ? above : below;
    picker.style.left = left + "px";
    picker.style.top = (top + window.scrollY) + "px";
  }

  function openPicker(trigger, field){
    if (field === "out" && !state.in){
      const inBtn = $('[data-field="in"]', trigger.closest(".booking-bar"));
      return openPicker(inBtn, "in");
    }
    closePicker();
    pField = field; pAnchor = trigger;
    const base = (field === "in" ? state.in : state.out) || minFor(field);
    pView = new Date(base.getFullYear(), base.getMonth(), 1);
    trigger.setAttribute("aria-expanded", "true");
    picker.hidden = false;
    drawPicker(); placePicker();
    const focusEl = $(".is-start:not(:disabled), .is-end:not(:disabled), .picker-day:not(:disabled)", pGrid);
    if (focusEl) focusEl.focus({ preventScroll: true });
  }
  function closePicker(){
    if (pAnchor) pAnchor.setAttribute("aria-expanded", "false");
    picker.hidden = true; pAnchor = null; pField = null;
  }

  picker.addEventListener("click", e => e.stopPropagation()); // re-rendered days must not count as "outside" clicks
  pPrev.addEventListener("click", () => { pView.setMonth(pView.getMonth() - 1); drawPicker(); placePicker(); });
  pNext.addEventListener("click", () => { pView.setMonth(pView.getMonth() + 1); drawPicker(); placePicker(); });
  $(".picker-clear", picker).addEventListener("click", () => { state.in = state.out = null; renderBars(); const a = pAnchor; closePicker(); openPicker($('[data-field="in"]', a.closest(".booking-bar")), "in"); });
  pGrid.addEventListener("click", e => {
    const b = e.target.closest("[data-date]"); if (!b || b.disabled) return;
    const d = parseIso(b.dataset.date);
    const bar = pAnchor.closest(".booking-bar");
    if (pField === "in"){
      state.in = d;
      if (state.out && state.out <= d) state.out = null;
      renderBars();
      closePicker();
      openPicker($('[data-field="out"]', bar), "out");
    } else {
      state.out = d; renderBars(); closePicker();
      const go = $(".js-continue", bar); if (go) go.focus({ preventScroll: true });
    }
  });

  document.addEventListener("click", e => {
    const trig = e.target.closest(".bb-trigger");
    if (trig){ e.stopPropagation(); if (pAnchor === trig) closePicker(); else openPicker(trig, trig.dataset.field); return; }
    if (!picker.hidden && !picker.contains(e.target)) closePicker();
  });
  window.addEventListener("resize", () => { if (!picker.hidden) placePicker(); });
  $$(".modal-box").forEach(m => m.addEventListener("scroll", closePicker));

  /* ================= MODALS ================= */
  let lastFocus = null;
  function openModal(id){
    closePicker(); setMenu(false);
    const m = $("#" + id);
    lastFocus = document.activeElement;
    m.hidden = false;
    requestAnimationFrame(() => m.classList.add("is-open"));
    body.style.overflow = "hidden";
    const f = $("input:not([type=hidden])", m);
    setTimeout(() => f && f.focus({ preventScroll: true }), 60);
  }
  function closeModal(m){
    if (!m || m.hidden) return;
    closePicker();
    m.classList.remove("is-open");
    setTimeout(() => {
      m.hidden = true;
      const form = $("form", m), ok = $(".modal-success", m);
      if (ok && !ok.hidden){ ok.hidden = true; form.hidden = false; form.reset(); }
    }, 300);
    if (!$$(".modal").some(x => x !== m && !x.hidden)) body.style.overflow = "";
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  $$(".modal").forEach(m => {
    m.addEventListener("click", e => { if (e.target === m || e.target.closest("[data-close]")) closeModal(m); });
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!picker.hidden) return closePicker();
    if (!$("#lightbox").hidden) return closeLightbox();
    $$(".modal").forEach(closeModal);
    setMenu(false);
  });

  function openBooking(note){
    if (note){
      const c = $("#bk-comments");
      if (!c.value.includes(note)) c.value = (c.value ? c.value + "\n" : "") + "Offer: " + note;
    }
    openModal("bookingModal");
  }

  $$(".js-book").forEach(b => b.addEventListener("click", () => openBooking()));
  $$(".js-offer").forEach(b => b.addEventListener("click", () => openBooking(b.dataset.offer)));
  $$(".js-pm").forEach(b => b.addEventListener("click", () => openModal("pmModal")));

  $$(".js-continue").forEach(btn => btn.addEventListener("click", e => {
    e.stopPropagation();
    const bar = btn.closest(".booking-bar");
    if (!state.in) return openPicker($('[data-field="in"]', bar), "in");
    if (!state.out) return openPicker($('[data-field="out"]', bar), "out");
    if (BOOKING_URL){
      const u = new URL(BOOKING_URL);
      u.searchParams.set("checkin", iso(state.in)); u.searchParams.set("checkout", iso(state.out));
      window.open(u.toString(), "_blank", "noopener");
    } else openBooking();
  }));

  function mailto(subject, text){
    const cc = CC_EMAIL ? `&cc=${encodeURIComponent(CC_EMAIL)}` : "";
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}${cc}&body=${encodeURIComponent(text)}`;
  }

  /* booking form */
  $("#bookingForm").addEventListener("submit", e => {
    e.preventDefault();
    if (!state.in || !state.out){
      $("#bk-date-error").hidden = false;
      openPicker($('#bookingModal [data-field="in"]'), state.in ? "out" : "in");
      return;
    }
    const v = id => $("#" + id).value.trim();
    const nights = Math.round((state.out - state.in) / 86400000);
    mailto(`Booking request — Grace Villa Mykonos (${pretty(state.in)} – ${pretty(state.out)})`,
`Hello Grace Villa Mykonos,

I would like to request a booking:

Check-in: ${pretty(state.in)}
Check-out: ${pretty(state.out)} (${nights} night${nights === 1 ? "" : "s"})
Guests: ${v("bk-guests")}

Name: ${v("bk-name")}
Email: ${v("bk-email")}
Phone: ${v("bk-phone")}

Comments: ${v("bk-comments") || "—"}
`);
    $("#bookingForm").hidden = true; $("#bookingSuccess").hidden = false;
  });

  /* property management form */
  $("#pmForm").addEventListener("submit", e => {
    e.preventDefault();
    const v = id => $("#" + id).value.trim();
    mailto(`Property management enquiry — ${v("pm-name")}`,
`Hello,

My name is ${v("pm-name")} and I own a property in ${v("pm-location")} with ${v("pm-bedrooms")} bedroom(s).
It is currently: ${v("pm-rented") === "yes" ? "Already rented out" : "Not yet rented"}

Email: ${v("pm-email")}
Phone: ${v("pm-phone")}

Comments: ${v("pm-comments") || "—"}
`);
    $("#pmForm").hidden = true; $("#pmSuccess").hidden = false;
  });

  /* quick message */
  $("#quickForm").addEventListener("submit", e => {
    e.preventDefault();
    const v = id => $("#" + id).value.trim();
    mailto(`Website enquiry — ${v("qc-name")}`, `Name: ${v("qc-name")}\nEmail: ${v("qc-email")}\n\n${v("qc-message")}`);
    e.target.reset();
  });

  /* ================= DATES FROM URL (Roomers Collection links here) ================= */
  (() => {
    const q = new URLSearchParams(location.search);
    const ci = parseIso(q.get("checkin")), co = parseIso(q.get("checkout"));
    const g = parseInt(q.get("guests") || q.get("adults"), 10);
    if (g >= 1 && g <= 11) $("#bk-guests").value = String(g);
    if (ci && ci >= today()){
      state.in = ci;
      if (co && co > ci) state.out = co;
      renderBars();
      afterIntro.push(() => setTimeout(() => openBooking(), 250));
    }
  })();

  /* ================= LIGHTBOX ================= */
  const lb = $("#lightbox"), lbImg = $("img", lb);
  const shots = $$("[data-lightbox]");
  let shot = 0;
  const showShot = i => { shot = (i + shots.length) % shots.length; lbImg.src = shots[shot].href; lbImg.alt = $("img", shots[shot]).alt; };
  function closeLightbox(){ lb.hidden = true; body.style.overflow = ""; }
  shots.forEach((a, i) => a.addEventListener("click", e => { e.preventDefault(); showShot(i); lb.hidden = false; body.style.overflow = "hidden"; }));
  $(".lb-close", lb).addEventListener("click", closeLightbox);
  $(".lb-prev", lb).addEventListener("click", () => showShot(shot - 1));
  $(".lb-next", lb).addEventListener("click", () => showShot(shot + 1));
  lb.addEventListener("click", e => { if (e.target === lb) closeLightbox(); });
  document.addEventListener("keydown", e => {
    if (lb.hidden) return;
    if (e.key === "ArrowLeft") showShot(shot - 1);
    if (e.key === "ArrowRight") showShot(shot + 1);
  });

  /* ================= VIDEO (plays only when visible) ================= */
  const video = $("#expVideo");
  if (video && !matchMedia("(prefers-reduced-motion: reduce)").matches){
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting){ video.preload = "auto"; video.play().catch(() => {}); }
      else video.pause();
    }, { threshold: 0.2 }).observe(video);
  }

  /* ================= COOKIES & MAP ================= */
  const cookie = $("#cookie");
  function loadMap(){
    const map = $("#map");
    if (!map || $("iframe", map)) return;
    const f = document.createElement("iframe");
    f.src = "https://www.google.com/maps?q=Ornos,Mykonos,Greece&output=embed";
    f.loading = "lazy"; f.title = "Grace Villa Mykonos location";
    f.referrerPolicy = "no-referrer-when-downgrade"; f.allowFullscreen = true;
    map.appendChild(f);
    $(".map-placeholder", map).hidden = true;
  }
  function setConsent(v){
    store.set(CONSENT_KEY, v);
    cookie.hidden = true;
    if (v === "accepted") loadMap();
  }
  $$("[data-consent]", cookie).forEach(b => b.addEventListener("click", () => setConsent(b.dataset.consent)));
  $$(".js-map-load").forEach(b => b.addEventListener("click", () => setConsent("accepted")));
  $$(".js-cookie-settings").forEach(b => b.addEventListener("click", () => { store.del(CONSENT_KEY); cookie.hidden = false; }));
  const consent = store.get(CONSENT_KEY);
  if (consent === "accepted") loadMap();
  if (!consent) afterIntro.push(() => setTimeout(() => { cookie.hidden = false; }, 600));

  /* ================= MISC ================= */
  $$(".js-instagram").forEach(a => a.href = INSTAGRAM_URL);
  $$(".js-instagram-handle").forEach(a => a.textContent = INSTAGRAM_LABEL);
  const y = $("#year"); if (y) y.textContent = new Date().getFullYear();
  renderBars();
})();
