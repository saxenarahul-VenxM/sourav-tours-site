// Hero globe: the whole earth turns to India, then the vehicles drive out from Delhi.
// Drawn with d3-geo (loaded before this file). Map: world.json, simplified from Natural Earth.
// Everything sits inside one function so its names cannot clash with chat.js.
(function () {
  const stage = document.getElementById("globe-stage");
  if (!window.d3 || !d3.geoOrthographic) return; // library did not load: the hero stays text-only

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("globe");
  const tip = document.getElementById("globe-tip");
  const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DELHI = [77.21, 28.61];
  // Unnamed points across India (the business document names no destinations)
  const ENDS = [[76.6, 32.2], [72.6, 26.4], [73.0, 19.1], [77.6, 13.0], [76.9, 9.2], [88.3, 22.6], [91.7, 26.2], [81.8, 21.3], [85.8, 20.3]];
  // Colour and shape per vehicle; names, passengers and rates come from the fares table below.
  const LOOK = {
    "Innova Crysta": ["#F97316", false], "Innova Hycross": ["#FFFFFF", false], "Kia Carens": ["#38BDF8", false],
    "Ertiga": ["#4ADE80", false], "Tempo Traveller": ["#FACC15", true], "Urbania": ["#E2E8F0", true], "Fortuner": ["#1F2937", false],
  };
  const VEHICLES = [...document.querySelectorAll("tr[data-vehicle]")].map((row) => ({
    name: row.dataset.vehicle,
    pax: row.cells[1].textContent.trim(),
    rate: parseInt(row.cells[2].textContent.replace(/\D/g, ""), 10),
    color: (LOOK[row.dataset.vehicle] || ["#FFFFFF"])[0],
    van: (LOOK[row.dataset.vehicle] || [])[1] || false,
  }));

  // Views: lon/lat at the middle of the globe, radius, and where the globe's centre sits.
  // FOCUS puts the centre low and India above it, so India is big and fills the stage.
  const FOCUS = { lon: 80, lat: -2, r: 1500, cx: 480, cy: 1010 };  // cx > 400: a little right of the stage centre
  const START = { lon: -60, lat: 10, r: 300, cx: 400, cy: 400 }; // whole globe, Americas facing us
  const projection = d3.geoOrthographic().clipAngle(90).precision(0.4);
  const path = d3.geoPath(projection);
  let view = { ...START };
  const applyView = () => projection.scale(view.r).translate([view.cx, view.cy]).rotate([-view.lon, -view.lat]);
  const onFront = (ll) => d3.geoDistance(ll, [view.lon, view.lat]) <= Math.PI / 2;

  const stars = document.getElementById("globe-stars");
  for (let i = 0; i < 90; i++) {
    stars.insertAdjacentHTML("beforeend", `<circle cx="${(Math.random() * 1000 - 100).toFixed(0)}" cy="${(Math.random() * 900 - 50).toFixed(0)}" r="${(Math.random() * 1.2 + 0.3).toFixed(1)}" opacity="${(Math.random() * 0.6 + 0.2).toFixed(2)}"/>`);
  }

  const countries = [];
  let indiaFeature = null;
  const routes = [];
  const cars = [];

  function addRoute(to, fresh) {
    const el = document.createElementNS(NS, "path");
    el.setAttribute("class", fresh ? "route new" : "route");
    const end = document.createElementNS(NS, "circle");
    end.setAttribute("class", "end");
    end.setAttribute("r", 3.5);
    document.getElementById("globe-routes").append(el, end);
    const route = { to, el, end, interp: d3.geoInterpolate(DELHI, to), km: d3.geoDistance(DELHI, to) * 6371 };
    routes.push(route);
    drawRoute(route);
    return route;
  }
  function drawRoute(r) {
    r.el.setAttribute("d", path({ type: "LineString", coordinates: [DELHI, r.to] }) || "");
    const p = projection(r.to);
    r.end.setAttribute("cx", p[0]);
    r.end.setAttribute("cy", p[1]);
    r.end.style.display = onFront(r.to) ? "" : "none";
  }

  function carShape(v) {
    // Top-down car pointing right (+x). Vans are longer.
    const L = v.van ? 32 : 24, W = v.van ? 14 : 12;
    return `<rect class="halo" x="${-L / 2 - 5}" y="${-W / 2 - 5}" width="${L + 10}" height="${W + 10}" rx="9"/>
      <rect class="body" x="${-L / 2}" y="${-W / 2}" width="${L}" height="${W}" rx="4" fill="${v.color}"/>
      <rect x="${L / 2 - 9}" y="${-W / 2 + 2}" width="4" height="${W - 4}" rx="1.5" fill="#0B1B3F" opacity=".75"/>
      <rect x="${-L / 2 + 3}" y="${-W / 2 + 2}" width="3" height="${W - 4}" rx="1.5" fill="#0B1B3F" opacity=".55"/>
      <circle cx="${L / 2 - 1}" cy="${-W / 2 + 2.5}" r="1.4" fill="#FEF9C3"/><circle cx="${L / 2 - 1}" cy="${W / 2 - 2.5}" r="1.4" fill="#FEF9C3"/>`;
  }

  function addCar(v, route, temporary) {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "car");
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", `${v.name}, ${v.pax} passengers, from ₹${v.rate}/km. Book this vehicle`);
    g.innerHTML = carShape(v);
    document.getElementById("globe-cars").append(g);
    const car = { g, v, route, t: temporary ? 0 : (CALM ? 0.5 : Math.random() * 0.7), dir: 1, wait: 0, held: false, temporary };
    const show = () => { car.held = true; showTip(car); };
    const hide = () => { car.held = false; tip.hidden = true; };
    g.addEventListener("mouseenter", show);
    g.addEventListener("focus", show);
    g.addEventListener("mouseleave", hide);
    g.addEventListener("blur", hide);
    // Opens the chat's booking form with this vehicle chosen (openChat is in chat.js)
    const book = () => openChat(g, { book: "1", vehicle: v.name });
    g.addEventListener("click", book);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); book(); } });
    cars.push(car);
    placeCar(car);
    return car;
  }

  function placeCar(car) {
    const ll = car.route.interp(car.t);
    const ahead = car.route.interp(Math.min(1, Math.max(0, car.t + car.dir * 0.02)));
    const p = projection(ll), q = projection(ahead);
    car.g.style.display = onFront(ll) ? "" : "none"; // far side of the globe while it spins
    if (q[0] !== p[0] || q[1] !== p[1]) car.angle = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
    car.x = p[0];
    car.y = p[1];
    car.g.setAttribute("transform", `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(car.angle || 0).toFixed(1)})`);
  }

  function drawGlobe() {
    applyView();
    const sphere = path({ type: "Sphere" });
    for (const id of ["globe-atmo", "globe-ocean", "globe-shade"]) document.getElementById(id).setAttribute("d", sphere);
    document.getElementById("globe-grat").setAttribute("d", path(d3.geoGraticule10()));
    for (const c of countries) c.el.setAttribute("d", path(c.f) || "");
    document.getElementById("globe-india").setAttribute("d", path(indiaFeature) || "");
    routes.forEach(drawRoute);
    const d = projection(DELHI);
    const delhi = document.getElementById("globe-delhi");
    delhi.setAttribute("transform", `translate(${d[0]} ${d[1]})`);
    delhi.style.display = onFront(DELHI) ? "" : "none";
  }

  // The globe flies from START to FOCUS, then cars drive. After a drag it turns back to India.
  const SPEED_KM = 900; // map km per second (an animation, not a timetable)
  let flight = null;
  let dragging = null;
  let pinch = null; // distance between two fingers at the last move
  let idleSince = performance.now();
  const flyTo = (to, dur) => { flight = { from: { ...view }, to, t0: performance.now(), dur }; };
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(now - last, 50) / 1000;
    last = now;
    if (flight) {
      const k = Math.min(1, (now - flight.t0) / flight.dur), e = ease(k);
      for (const key of ["lon", "lat", "r", "cx", "cy"]) view[key] = flight.from[key] + (flight.to[key] - flight.from[key]) * e;
      if (k === 1) flight = null;
      drawGlobe();
    } else if (!dragging && !pinch && now - idleSince > 3000 && (Math.abs(view.lon - FOCUS.lon) > 0.1 || Math.abs(view.lat - FOCUS.lat) > 0.1)) {
      flyTo({ ...view, lon: FOCUS.lon, lat: FOCUS.lat }, 1600); // back to India, keeping the zoom
    }
    for (const car of [...cars]) {
      if (!car.held && !CALM) {
        if (car.wait > 0) car.wait -= dt;
        else {
          car.t += (car.dir * SPEED_KM * dt) / Math.max(car.route.km, 50);
          if (car.t >= 1) { car.t = 1; car.dir = -1; car.wait = 0.8; } // reached the end: turn round
          if (car.t <= 0) { // back in Delhi
            car.t = 0; car.dir = 1; car.wait = 0.6;
            if (car.temporary) { retire(car); continue; }
            car.route = routes[Math.floor(Math.random() * ENDS.length)];
          }
        }
      }
      placeCar(car);
    }
    requestAnimationFrame(tick);
  }
  function retire(car) {
    cars.splice(cars.indexOf(car), 1);
    car.g.classList.add("leaving");
    setTimeout(() => car.g.remove(), 700);
  }

  // Zoom changes the radius; the centre moves with it so the middle of the stage stays put.
  const R_MIN = 280, R_MAX = 4000;
  function zoomBy(factor) {
    flight = null;
    const k = (view.cy - 400) / view.r;
    view.r = Math.max(R_MIN, Math.min(R_MAX, view.r * factor));
    view.cy = 400 + k * view.r;
    idleSince = performance.now();
    tip.hidden = true;
    drawGlobe();
  }

  // One finger or the mouse spins the globe; two fingers pinch to zoom.
  // CSS touch-action: pan-y leaves up/down swipes to the page, so phones can still scroll past.
  const pointers = new Map();
  const fingerGap = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  svg.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".car")) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { svg.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    flight = null;
    if (pointers.size === 1) dragging = { x: e.clientX, y: e.clientY, lon: view.lon, lat: view.lat, moved: false };
    if (pointers.size === 2) { dragging = null; pinch = fingerGap(); }
  });
  svg.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size >= 2) {
      const gap = fingerGap();
      if (gap > 0) zoomBy(gap / pinch);
      pinch = gap;
      return;
    }
    if (!dragging) return;
    const k = 180 / Math.PI / view.r * (800 / svg.getBoundingClientRect().width);
    const dx = e.clientX - dragging.x, dy = e.clientY - dragging.y;
    if (Math.hypot(dx, dy) > 4) { dragging.moved = true; svg.classList.add("dragging"); tip.hidden = true; }
    view.lon = dragging.lon - dx * k;
    view.lat = Math.max(-60, Math.min(60, dragging.lat + dy * k));
    drawGlobe();
  });
  function pointerEnd(e) {
    if (!pointers.delete(e.pointerId)) return;
    const wasClick = e.type === "pointerup" && dragging && !dragging.moved && !pinch;
    if (pointers.size < 2) pinch = null;
    dragging = null;
    idleSince = performance.now();
    svg.classList.remove("dragging");
    if (wasClick) clickMap(e);
  }
  svg.addEventListener("pointerup", pointerEnd);
  svg.addEventListener("pointercancel", pointerEnd);
  // A laptop trackpad pinch arrives as a wheel event with ctrlKey; a plain wheel still scrolls the page.
  svg.addEventListener("wheel", (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    zoomBy(Math.exp(-e.deltaY * 0.01));
  }, { passive: false });
  document.getElementById("globe-zoom-in").addEventListener("click", () => zoomBy(1.25));
  document.getElementById("globe-zoom-out").addEventListener("click", () => zoomBy(0.8));
  document.getElementById("globe-home").addEventListener("click", () => flyTo(FOCUS, 1400));

  // Click inside India: a new road appears and a car drives there and back.
  let pick = 0;
  function clickMap(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const ll = projection.invert([p.x, p.y]);
    if (!ll || !d3.geoContains(indiaFeature, ll) || d3.geoDistance(ll, DELHI) * 6371 < 60) return;
    const route = addRoute(ll, true);
    if (cars.length < 14) addCar(VEHICLES[pick++ % VEHICLES.length], route, true);
    setTimeout(() => route.el.classList.remove("new"), 4000);
  }

  function showTip(car) {
    const pt = new DOMPoint(car.x, car.y).matrixTransform(svg.getScreenCTM());
    const box = stage.getBoundingClientRect();
    tip.innerHTML = `<strong>${car.v.name}</strong>${car.v.pax} passengers · <span>from ₹${car.v.rate}/km</span>`;
    tip.style.left = pt.x - box.left + "px";
    tip.style.top = pt.y - box.top + "px";
    tip.hidden = false;
  }

  fetch("world.json")
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((world) => {
      const lands = document.getElementById("globe-lands");
      for (const f of world.features) {
        // d3 wants clockwise outer rings; flip any ring that would cover more than half the earth
        for (const poly of f.geometry.coordinates) {
          if (d3.geoArea({ type: "Polygon", coordinates: [poly[0]] }) > 2 * Math.PI) poly[0].reverse();
        }
        if (f.id === "IND") { indiaFeature = f; continue; }
        const el = document.createElementNS(NS, "path");
        el.setAttribute("class", "land");
        lands.append(el);
        countries.push({ f, el });
      }
      ENDS.forEach((end) => addRoute(end, false));
      if (CALM) view = { ...FOCUS };
      stage.hidden = false;
      drawGlobe();
      VEHICLES.forEach((v, i) => addCar(v, routes[i % routes.length], false));
      if (!CALM) { flyTo(FOCUS, 3200); requestAnimationFrame(tick); }
    })
    .catch(() => { stage.hidden = true; }); // no map: the hero stays text-only
})();
