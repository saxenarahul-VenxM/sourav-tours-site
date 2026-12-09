// MOCKUP ONLY: adds the 11 theme ideas to a copy of the homepage (mockup-site.html).
// Runs after chat.js and globe.js. Each idea gets a yellow number tag; the legend lists them.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  // Same colours as the cars on the globe (globe.js)
  const COLOR = { "Innova Crysta": "#F97316", "Innova Hycross": "#FFFFFF", "Kia Carens": "#38BDF8", "Ertiga": "#4ADE80",
                  "Tempo Traveller": "#FACC15", "Urbania": "#E2E8F0", "Fortuner": "#1F2937" };
  const dot = (name) => `<i class="vdot" style="--v:${COLOR[name]}" aria-hidden="true"></i>`;

  function tag(el, n, where = "top:-12px;right:-12px") {
    if (getComputedStyle(el).position === "static") el.classList.add("has-tag");
    el.insertAdjacentHTML("beforeend", `<span class="idea-tag" id="idea-${n}" style="${where}" aria-hidden="true">${n}</span>`);
  }

  // ---- Idea 1: background (CSS only) ----
  tag($("#services .wrap"), 1, "top:-2.5rem;right:1.25rem");

  // ---- Idea 2: one colour per vehicle ----
  for (const th of $$("tr[data-vehicle] th")) th.insertAdjacentHTML("afterbegin", dot(th.parentElement.dataset.vehicle));
  for (const card of $$(".vcard[data-card-vehicle]")) {
    const name = card.dataset.cardVehicle;
    card.style.setProperty("--v", COLOR[name]);
    card.querySelector(".vinfo strong").insertAdjacentHTML("afterbegin", dot(name));
  }
  tag($(".table-wrap"), 2);

  // ---- Idea 3: office open / closed (hours as in core/cases.py: 9 AM to 6 PM, India time) ----
  const hero = $(".hero");
  const office = $("#office");
  const istHour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()));
  function setOffice(open) {
    hero.classList.toggle("night", !open);
    office.querySelector("span").textContent = open
      ? "Our team is online now. Chat or call us."
      : "Office closed. The chat still answers; our team replies from 9 AM.";
    $$("[data-office]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.office === (open ? "open" : "closed"))));
  }
  setOffice(istHour >= 9 && istHour < 18);
  $$("[data-office]").forEach((b) => b.addEventListener("click", () => setOffice(b.dataset.office === "open")));
  tag(office, 3, "top:-14px;right:-18px");

  // ---- Idea 5: service icons as little routes from Delhi ----
  const ICONS = [
    // Local: Delhi with a dashed ring around it
    '<circle class="dot" cx="12" cy="12" r="2.6"/><circle class="dash" cx="12" cy="12" r="8"/>',
    // Airport / railway: Delhi to a terminal
    '<circle class="dot" cx="4" cy="18" r="2.4"/><path class="dash" d="M6.5 16.5C10 14 12 10 15 8"/><rect x="15" y="3" width="6" height="7" rx="1.2"/><path d="M17 5.5h2M17 7.5h2"/>',
    // Outstation: a long road to a far pin
    '<circle class="dot" cx="4" cy="19" r="2.4"/><path class="dash" d="M6 18c6-1 3-8 9-9"/><path d="M18 11s3-2.8 3-5.2a3 3 0 0 0-6 0C15 8.2 18 11 18 11z"/>',
    // Corporate / event: several cars to one place
    '<circle class="dot" cx="4" cy="5" r="2"/><circle class="dot" cx="4" cy="12" r="2"/><circle class="dot" cx="4" cy="19" r="2"/><path class="dash" d="M6 5.5 17 11M6 12h11M6 18.5 17 13"/><path d="M19 9v6"/>',
  ];
  $$("#services .card-icon").forEach((icon, i) => { icon.innerHTML = `<svg class="route-icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[i]}</svg>`; });
  tag($("#services .cards"), 5);

  // ---- Idea 6: payments as three stops on one trip ----
  const paybar = $(".paybar");
  paybar.insertAdjacentHTML("afterend", `
    <div class="trip" aria-hidden="true">
      <div class="leg"><strong>20%</strong>to confirm</div>
      <div class="leg"><strong>20%</strong>after pickup</div>
      <div class="leg"><strong>60%</strong>after the trip</div>
      <svg class="end-flag" viewBox="0 0 24 30"><path d="M3 29V2" stroke="#fff" stroke-width="2.5"/><path d="M4 3h16l-4 5 4 5H4z" fill="#047857" stroke="#fff" stroke-width="1.5"/></svg>
      <svg class="trip-car" viewBox="0 0 34 22"><rect x="1" y="3" width="32" height="16" rx="5" fill="#FDBA74" stroke="#0B1B3F" stroke-opacity=".6"/><rect x="22" y="5.5" width="5" height="11" rx="2" fill="#0B1B3F" opacity=".75"/><rect x="5" y="5.5" width="4" height="11" rx="2" fill="#0B1B3F" opacity=".55"/></svg>
    </div>`);
  paybar.remove();
  tag($(".trip"), 6, "top:-26px;left:0");
  // The booking intro stays pinned (like the car list) while scrolling drives the car;
  // each payment card drops in at its stop, and the page moves on only after all three are in
  const trip = $(".trip"), tripCar = $(".trip-car", trip), payCards = $$(".steps li");
  const P = [0, 0.1, 0.45, 0.8, 1], X = [0, 2, 18, 38, 94]; // scroll progress -> car left (%)
  const CARD_AT = [0.1, 0.45, 0.8]; // progress at the 20% / 20% / 60% stops
  const payScroll = document.createElement("div");
  const payNotes = $(".pay-notes");
  function driveTrip() {
    const r = payScroll.getBoundingClientRect();
    const p = Math.min(Math.max(-r.top / (r.height - innerHeight), 0), 1);
    let k = 1; while (k < P.length - 1 && p > P[k]) k++;
    tripCar.style.left = X[k - 1] + (X[k] - X[k - 1]) * (p - P[k - 1]) / (P[k] - P[k - 1]) + "%";
    const last = CARD_AT.filter((a) => p >= a).length - 1; // phone shows only this one
    payCards.forEach((li, i) => { li.classList.toggle("got", p >= CARD_AT[i]); li.classList.toggle("cur", i === last); });
    payNotes.classList.toggle("got", p >= 0.88); // cancel/refund note only after all three payments
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) payCards.forEach((li) => li.classList.add("got", "cur")), payNotes.classList.add("got");
  else {
    const parts = [$("#booking .eyebrow"), $("#booking h2"), trip, $("#booking .steps"), $(".pay-notes")];
    payScroll.className = "pay-scroll";
    payScroll.innerHTML = '<div class="pay-stick"></div>';
    parts[0].before(payScroll);
    payScroll.firstChild.append(...parts);
    let tripTick = false;
    addEventListener("scroll", () => { if (!tripTick) { tripTick = true; requestAnimationFrame(() => { tripTick = false; driveTrip(); }); } }, { passive: true });
    driveTrip();
  }

  // ---- Idea 8: footer night sky ----
  const footer = $(".footer");
  let stars = "";
  for (let i = 0; i < 60; i++) stars += `<circle cx="${(Math.random() * 100).toFixed(1)}%" cy="${(Math.random() * 100).toFixed(1)}%" r="${(Math.random() * 1.1 + 0.3).toFixed(1)}" fill="#fff" opacity="${(Math.random() * 0.6 + 0.2).toFixed(2)}"/>`;
  footer.insertAdjacentHTML("afterbegin", `
    <svg class="footer-stars" aria-hidden="true">${stars}</svg>
    <svg class="footer-arc" viewBox="0 0 1400 110" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="arc-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E3A8A"/><stop offset="1" stop-color="#050B1F"/></linearGradient>
        <filter id="arc-blur"><feGaussianBlur stdDeviation="6"/></filter></defs>
      <path d="M0 0H1400V30C1100 95 300 95 0 30Z" fill="url(#arc-fill)"/>
      <path d="M0 30C300 95 1100 95 1400 30" fill="none" stroke="#60A5FA" stroke-width="10" stroke-opacity=".35" filter="url(#arc-blur)"/>
      <path d="M0 30C300 95 1100 95 1400 30" fill="none" stroke="#93C5FD" stroke-width="1.5" stroke-opacity=".7"/>
    </svg>`);
  tag($(".footer .wrap"), 8, "top:-2rem;right:1.25rem");

  // ---- Idea 9: globe animation pauses when the hero is off screen (status shown in the legend) ----
  const state = $(".globe-state");
  new IntersectionObserver(([e]) => {
    state.classList.toggle("paused", !e.isIntersecting);
    state.querySelector("b").textContent = e.isIntersecting ? "running" : "paused (off screen)";
  }).observe(hero);
  const stage = $("#globe-stage");
  const tagStage = () => tag(stage, 9, "top:0.5rem;left:0.5rem");
  if (stage.hidden) new MutationObserver((_, obs) => { if (!stage.hidden) { obs.disconnect(); tagStage(); } }).observe(stage, { attributes: true });
  else tagStage();

  // ---- Idea 10: chat button with the Delhi pin ----
  const fab = $(".chat-fab");
  fab.querySelector("svg").outerHTML = '<span class="pin" aria-hidden="true"><b></b></span>';
  fab.insertAdjacentHTML("beforeend", '<span class="idea-tag" id="idea-10" style="top:-14px;left:-10px" aria-hidden="true">10</span>');

  // ---- Idea 11: staff dashboard picture ----
  const contact = $("#contact");
  contact.insertAdjacentHTML("afterend", `
    <section class="section" id="dash-idea">
      <div class="wrap">
        <p class="eyebrow">Mockup only · not on the website</p>
        <h2>Staff dashboard in the <em>same colours</em></h2>
        <div class="dash" aria-label="Picture of the staff dashboard header">
          <div class="dash-top"><span class="lock">Staff only</span><h3>Staff dashboard</h3></div>
          <div class="dash-kpis">
            <div><small>New</small><strong>3</strong></div><div><small>Open</small><strong>8</strong></div>
            <div><small>High priority</small><strong>2</strong></div><div><small>Waiting on customer</small><strong>1</strong></div>
            <div><small>Reminders</small><strong>1</strong></div>
          </div>
          <div class="dash-row"><span class="badge b-blue">New</span><span class="badge b-red">High priority</span><span class="badge b-violet">Assigned</span><span class="badge b-green">Resolved</span></div>
        </div>
        <p class="dash-note">Sample numbers. Same cards and badges as today; only the header and accents take the navy and orange of the globe.</p>
      </div>
    </section>`);
  tag($("#dash-idea .dash"), 11);

  // ---- Idea 12: the vehicle list as one screen that changes car as you scroll (replaces the sideways carousel) ----
  const seen = new Set();
  const cars = $$("#track .vcard").filter((c) => !seen.has(c.dataset.cardVehicle) && seen.add(c.dataset.cardVehicle)).map((c) => ({
    name: c.dataset.cardVehicle,
    img: c.querySelector("img")?.getAttribute("src"),
    seats: c.querySelector(".seats").textContent,
    rate: c.querySelector(".vinfo span").textContent,
  }));
  const N = cars.length;
  $("#vehicles").insertAdjacentHTML("afterend", `
    <section class="carscroll" id="car-scroll" aria-label="Our vehicles" style="height:calc(${N} * 55svh + 100svh)">
      <div class="cs-stick">
        <div class="cs-text">
          <p class="eyebrow">Our vehicles · <span class="cs-count"></span></p>
          <h2 class="cs-name"></h2>
          <ul class="cs-facts"><li class="cs-seats"></li><li class="cs-rate"></li></ul>
          <div class="cs-actions">
            <button class="pill pill-primary cs-book" type="button">Book this car</button>
            <a class="link-arrow" href="#fares">All fares <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></a>
          </div>
          <ol class="cs-list">${cars.map((c, i) => `<li><button type="button" data-i="${i}">${dot(c.name)}${c.name}</button></li>`).join("")}</ol>
          <p class="cs-note">Seats exclude the driver.</p>
        </div>
        <div class="cs-stage">${cars.map((c) => c.img ? `<img src="${c.img}" alt="" onerror="this.remove()">` : "<span></span>").join("")}</div>
        <div class="cs-bar" aria-hidden="true"><i></i></div>
      </div>
    </section>`);
  const cs = $("#car-scroll");
  const shots = $$(".cs-stage > *", cs);
  let shown = -1;
  function showCar() {
    const r = cs.getBoundingClientRect();
    const p = Math.min(Math.max(-r.top / (r.height - innerHeight), 0), 0.9999);
    $(".cs-bar i", cs).style.width = (p * 100).toFixed(1) + "%";
    const i = Math.floor(p * N);
    if (i === shown) return;
    shown = i;
    const c = cars[i];
    cs.style.setProperty("--v", COLOR[c.name]);
    $(".cs-count", cs).textContent = `${String(i + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")}`;
    $(".cs-name", cs).textContent = c.name;
    $(".cs-seats", cs).textContent = c.seats;
    $(".cs-rate", cs).textContent = c.rate;
    shots.forEach((el, k) => { el.classList.toggle("on", k === i); el.classList.toggle("past", k < i); });
    $$(".cs-list button", cs).forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
  }
  // A click on a name scrolls to the middle of that car's stretch
  $$(".cs-list button", cs).forEach((b) => b.addEventListener("click", () => {
    const top = cs.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (Number(b.dataset.i) + 0.5) / N * (cs.offsetHeight - innerHeight), behavior: "smooth" });
  }));
  $(".cs-book", cs).addEventListener("click", (e) => openChat(e.currentTarget, { book: "1", vehicle: cars[shown].name }));
  let ticking = false;
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; showCar(); }); } }, { passive: true });
  showCar();
  tag($(".cs-text", cs), 12, "top:-2.5rem;right:0");


  // ---- Idea 13: the hero globe itself carries on behind "What we do" (one globe, not a copy) ----
  // Hero, enquiry bar and services share one box, so the globe is cut off at the end of services
  const zone = document.createElement("div");
  zone.className = "globe-zone";
  hero.before(zone);
  zone.append(hero, $(".enquiry-wrap"), $("#services"));
  tag($("#services .wrap"), 13, "top:-2.5rem;right:4rem");

  // Fares: "See all charges" opens the full details at the end of Booking
  $(".fares-lead a").addEventListener("click", () => { $("#fare-details").open = true; });
})();
