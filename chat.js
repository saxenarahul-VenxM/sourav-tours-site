// Chat widget: opens the Streamlit chatbot (app.py) inside a panel.
// CHAT_BASE = the live Streamlit app; when this site itself runs on this laptop, use the local app.
const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
const CHAT_BASE = LOCAL ? "http://localhost:8501/" : "https://sourav-tours.streamlit.app/";
// embed=true hides Streamlit's own menu; light_theme matches this website;
// widget=1 tells app.py to hide its title and the staff login button.
const CHAT_PARAMS = { embed: "true", embed_options: "light_theme", widget: "1" };

// Footer "Staff login" opens the staff dashboard of the same Streamlit app (it asks for the passcode).
document.querySelector("[data-staff-link]").href = CHAT_BASE + "staff";

const panel = document.getElementById("chat-panel");
const frame = panel.querySelector("iframe");
const fab = document.querySelector(".chat-fab");
const closeBtn = panel.querySelector(".chat-close");
let lastFocus = null;

function chatUrl(extra) {
  return CHAT_BASE + "?" + new URLSearchParams({ ...CHAT_PARAMS, ...extra });
}

function openChat(opener, extra) {
  lastFocus = opener;
  // Load on first open. The enquiry bar loads a fresh chat with the booking form pre-filled.
  if (extra || !frame.src) frame.src = chatUrl(extra);
  panel.hidden = false;
  fab.setAttribute("aria-expanded", "true");
  closeBtn.focus();
}

function closeChat() {
  panel.hidden = true; // hiding keeps the iframe, so the conversation survives
  fab.setAttribute("aria-expanded", "false");
  if (lastFocus) lastFocus.focus();
}

document.querySelectorAll("[data-open-chat]").forEach((btn) =>
  btn.addEventListener("click", (e) => openChat(e.currentTarget)));
closeBtn.addEventListener("click", closeChat);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !panel.hidden) closeChat();
});

// Enquiry bar -> average fare from "Where from" to "Where to" under the bar, then "Book this trip"
// opens the booking form in the chat (app.py checks every value again). Distances: distances.json
// (road km from Delhi + coordinates; the chat bot reads the same file); rates: the fares table below.
const enquiry = document.getElementById("enquiry");
const quote = document.getElementById("quote");
enquiry.date.min = new Date().toISOString().slice(0, 10);
let distances = {};
fetch("distances.json").then((r) => r.json()).then((d) => {
  distances = d;
  for (const place of Object.keys(d)) enquiry.querySelector("#places").append(new Option(place));
}).catch(() => {}); // no distances: "Get a quote" simply opens the chat as before

function placesIn(text) {
  // Known places in the order they are written: "Jaipur to Agra" -> ["Jaipur", "Agra"]
  const t = text.toLowerCase();
  const found = [];
  for (const p of Object.keys(distances).sort((a, b) => b.length - a.length)) {
    const m = new RegExp("\\b" + p.toLowerCase() + "\\b").exec(t);
    if (m && !found.some((f) => m.index >= f.i && m.index < f.end)) found.push({ p, i: m.index, end: m.index + p.length });
  }
  return found.sort((a, b) => a.i - b.i).map((f) => f.p);
}

function roadKm(a, b) {
  if (a === "Delhi") return distances[b].km;
  if (b === "Delhi") return distances[a].km;
  // shortcut: straight line x 1.2 (the median road/straight ratio of the Delhi list); can be ~20% off
  // in the hills. Upgrade: add real road km for popular pairs to distances.json.
  const rad = Math.PI / 180, p = distances[a], q = distances[b];
  const h = Math.sin((q.lat - p.lat) * rad / 2) ** 2
    + Math.cos(p.lat * rad) * Math.cos(q.lat * rad) * Math.sin((q.lon - p.lon) * rad / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 1.2);
}

const rupees = (n) => "₹" + n.toLocaleString("en-IN");

function showQuote(from, place, extra) {
  const round = enquiry.trip.value === "Round trip";
  const km = roadKm(from, place) * (round ? 2 : 1);
  // An area we do not know ("Karol Bagh") is taken as a pickup point in Delhi
  const start = from === "Delhi" && extra.from && !placesIn(extra.from).length ? `Delhi (${extra.from})` : from;
  const pax = Number(enquiry.pax.value) || 0;
  const all = [...document.querySelectorAll("tr[data-vehicle]")]
    .map((row) => ({ name: row.dataset.vehicle,
                     seats: Math.max(...row.cells[1].textContent.match(/\d+/g).map(Number)),
                     rate: parseInt(row.cells[2].textContent.replace(/\D/g, ""), 10) }));
  const fit = all.filter((v) => (extra.vehicle ? v.name === extra.vehicle : v.seats >= pax));
  const rows = fit.length ? fit : all; // more people than any one vehicle seats: show every vehicle
  const h = document.createElement("h3"); // textContent: "Where from" is typed by the visitor
  h.textContent = `${start} → ${place}${round ? ` → ${from}` : ""}: `
    + `${round ? "round trip" : "one way"}, about ${km.toLocaleString("en-IN")} km`;
  quote.innerHTML = `<table><thead><tr><th scope="col">Vehicle</th><th scope="col">Average base fare</th></tr></thead>
    <tbody>${rows.map((v) => `<tr><th scope="row">${v.name}</th><td>${rupees(km * v.rate)}</td></tr>`).join("")}</tbody></table>
    <small>${round ? `Round trip = ${from} to ${place}, your tour there, and back to ${from} on your return day. ` : "One way = drop only. "}
      Average base fare = approximate road distance × rate per km. Sightseeing km, tolls, parking,
      state taxes, driver allowance and GST are extra. Our team confirms the final quote.</small>
    <button class="pill pill-primary" type="button">Book this trip</button>`;
  quote.prepend(h);
  quote.querySelector("button").addEventListener("click", (e) => openChat(e.currentTarget, extra));
  quote.hidden = false;
}

enquiry.addEventListener("submit", (e) => {
  e.preventDefault();
  const extra = { book: "1" };
  for (const name of ["from", "dest", "date", "pax", "vehicle"]) {
    const value = enquiry[name].value.trim();
    if (value) extra[name] = value;
  }
  const to = placesIn(extra.dest || "");
  const place = to[to.length - 1]; // "Delhi to Manali" in Where to: the last place is the destination
  const from = placesIn(extra.from || "")[0] || (to.length > 1 ? to[0] : "Delhi");
  if (place && place !== from) showQuote(from, place, extra);
  else openChat(enquiry.querySelector("button"), extra); // place not in our list: the team quotes in chat
});

const track = document.getElementById("track");

// Header is see-through over the blue hero and turns solid white once the page scrolls.
const topbar = document.querySelector(".topbar");
const setTopbar = () => topbar.classList.toggle("clear", window.scrollY < 40);
window.addEventListener("scroll", setTopbar, { passive: true });
setTopbar();

// Cards rise in one after another when the section scrolls into view.
// The hiding class is added here, so without JavaScript the cards simply show.
if ("IntersectionObserver" in window) {
  track.querySelectorAll(".vcard").forEach((card, i) => card.style.setProperty("--d", i * 80 + "ms"));
  track.classList.add("reveal");
  new IntersectionObserver((entries, obs) => {
    if (entries[0].isIntersecting) {
      track.classList.add("in");
      obs.disconnect();
    }
  }, { threshold: 0.2 }).observe(track);
}

// Vehicle carousel that never ends. The cards are copied once (copies are hidden from screen
// readers). Both sets look the same, so jumping back by exactly one set is invisible: the loop
// has no seam. It drifts slowly on its own and pauses on hover, focus, touch, the pause button,
// and for people who ask their system for reduced motion.
const originals = [...track.children];
for (const card of originals) {
  const copy = card.cloneNode(true);
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  track.append(copy);
}
track.classList.add("looping"); // turns off scroll-snap, which would fight the drift
const setWidth = () => track.children[originals.length].offsetLeft - originals[0].offsetLeft;
const cardStep = () => originals[0].offsetWidth + 16; // card + 1rem gap

const SPEED = 40; // px per second
let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let hovered = false;
let visible = false;
let holdUntil = 0; // after an arrow click or a swipe, wait before drifting again
let pos = 0;
let last = performance.now();

function driftStep(now) {
  const dt = Math.min(now - last, 50);
  last = now;
  if (playing && !hovered && visible && now > holdUntil) {
    pos += (SPEED * dt) / 1000;
    if (pos >= setWidth()) pos -= setWidth();
    track.scrollLeft = pos;
  } else {
    pos = track.scrollLeft;
  }
  requestAnimationFrame(driftStep);
}
requestAnimationFrame(driftStep);

for (const [cls, dir] of [["prev", -1], ["next", 1]]) {
  document.querySelector(".nav-btn." + cls).addEventListener("click", () => {
    const w = setWidth();
    const step = cardStep();
    // Jump to the same view in the other set first, so there is always room to scroll.
    if (dir > 0 && track.scrollLeft >= w) track.scrollLeft -= w;
    if (dir < 0 && track.scrollLeft < step) track.scrollLeft += w;
    holdUntil = performance.now() + 3000;
    track.scrollBy({ left: dir * step, behavior: "smooth" });
  });
}

// Swipes and wheel: once the user's own scroll settles, move back into the first set if it went
// past it. Only for the user's scrolls: our own jumps also fire scrollend, and wrapping then would
// cancel an arrow's smooth scroll.
let userScroll = false;
track.addEventListener("scrollend", () => {
  if (!userScroll) return;
  userScroll = false;
  const w = setWidth();
  if (track.scrollLeft >= w) track.scrollLeft -= w;
});
track.addEventListener("touchstart", () => { userScroll = true; holdUntil = performance.now() + 4000; }, { passive: true });
track.addEventListener("wheel", () => { userScroll = true; holdUntil = performance.now() + 3000; }, { passive: true });
const wrapEl = track.parentElement;
wrapEl.addEventListener("mouseenter", () => { hovered = true; });
wrapEl.addEventListener("mouseleave", () => { hovered = false; });
wrapEl.addEventListener("focusin", () => { hovered = true; });
wrapEl.addEventListener("focusout", () => { hovered = false; });
new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }).observe(track);

const loopBtn = document.querySelector(".loop-toggle");
function showLoopState() {
  loopBtn.setAttribute("aria-label", playing ? "Pause the vehicle slideshow" : "Play the vehicle slideshow");
  loopBtn.innerHTML = playing
    ? '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>'
    : '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>';
}
loopBtn.addEventListener("click", () => { playing = !playing; showLoopState(); });
showLoopState();

// Fare estimate: base fare = agreed km x the vehicle's standard rate, read from the fares table
// so the page keeps one copy of every rate. Extras (tolls, GST ...) are named, not guessed.
const estimator = document.getElementById("estimator");
const rateRows = [...document.querySelectorAll("tr[data-vehicle]")];
for (const row of rateRows) {
  const rate = parseInt(row.cells[2].textContent.replace(/\D/g, ""), 10);
  estimator.vehicle.add(new Option(`${row.dataset.vehicle} (₹${rate}/km)`, rate));
}
function showEstimate() {
  const km = Number(estimator.km.value);
  const ok = Number.isInteger(km) && km >= 1 && km <= 20000;
  estimator.total.value = ok
    ? "₹" + (km * Number(estimator.vehicle.value)).toLocaleString("en-IN")
    : "Enter 1 to 20,000 km";
}
estimator.addEventListener("input", showEstimate);
showEstimate();
estimator.hidden = false;

// Cards, panels and the table rise in as they scroll into view.
if ("IntersectionObserver" in window) {
  const revealer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        revealer.unobserve(entry.target);
        setTimeout(() => { entry.target.style.transitionDelay = ""; }, 1000); // so hover lifts start at once
      }
    }
  }, { threshold: 0.15 });
  document.querySelectorAll(".card, .panel, .steps li, .table-wrap, .estimator, .paybar, .promo, .stats").forEach((el, i) => {
    el.classList.add("rv");
    el.style.transitionDelay = (i % 4) * 90 + "ms";
    revealer.observe(el);
  });
}
