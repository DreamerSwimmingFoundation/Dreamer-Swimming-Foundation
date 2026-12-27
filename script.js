// ---------- security: never run inside another site's frame (clickjacking) ----------
if (window.top !== window.self) {
  document.documentElement.style.display = "none";
  try { window.top.location = window.self.location.href; } catch (e) { /* cross-origin parent: stay hidden */ }
}
// Dreamer Swimming Foundation — interactions

// clean web addresses: show /admission instead of /admission.html (both open the same page)
(function () {
  var p = location.pathname;
  if (/\.html$/.test(p) && !/\/404\.html$/.test(p) && !/\/offline\.html$/.test(p)) {
    try { history.replaceState(history.state, "", p.replace(/index\.html$/, "").replace(/\.html$/, "") + location.search + location.hash); } catch (e) { /* ignore */ }
  }
})();

document.getElementById('year').textContent = new Date().getFullYear();

// Nav background on scroll
const nav = document.getElementById('nav');
const onScroll = () => {
  if (window.scrollY > 40) nav.classList.add('scrolled');
  else nav.classList.remove('scrolled');
};
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Mobile menu toggle
const toggle = document.getElementById('navToggle');
const menu = document.getElementById('mobileMenu');
toggle.addEventListener('click', () => {
  const isOpen = menu.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(isOpen));
});
menu.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    menu.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  });
});

// Scroll reveal
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
  revealEls.forEach(el => io.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('is-visible'));
}

// ===== PAGE MODULES (each one runs only on the page that has its elements) =====
var DSF = window.DSF || {};
function $id(id) { return document.getElementById(id); }
function showMsg(el, msg) { el.textContent = msg || ""; el.hidden = !msg; if (msg) el.scrollIntoView({ block: "center", behavior: "smooth" }); }
function openWhatsApp(text) {
  // Same-tab navigation: pop-up blockers on mobile browsers stop window.open().
  window.location.href = "https://wa.me/" + (DSF.whatsapp || "918777292030") + "?text=" + encodeURIComponent(text);
}

// ---------- Admission page: carry a chosen program through to the portal ----------
(function () {
  var cta = $id("applyCta"); if (!cta) return;
  var p = new URLSearchParams(location.search).get("program");
  if (p) cta.href = "student?program=" + encodeURIComponent(p);
})();

// ---------- public site info set by the office (Settings → Website / Session) ----------
var siteReady = (function () {
  var C = window.DSF || {}, fb = C.firebase || {};
  if (!C.portalReady || !fb.projectId || !fb.apiKey || !window.fetch) return Promise.resolve(null);
  try { var c = JSON.parse(sessionStorage.getItem("dsf_site") || "null"); if (c && Date.now() - c.t < 5 * 60000) return Promise.resolve(window.DSF_SITE = c.v); } catch (e) { /* ignore */ }
  function val(v) {
    if (!v) return null;
    if ("stringValue" in v) return v.stringValue;
    if ("booleanValue" in v) return v.booleanValue;
    if ("integerValue" in v) return +v.integerValue;
    if ("arrayValue" in v) return (v.arrayValue.values || []).map(val);
    return null;
  }
  var url = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(fb.projectId) + "/databases/(default)/documents/public/site?key=" + encodeURIComponent(fb.apiKey);
  return fetch(url, { credentials: "omit" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !j.fields) return null;
    var o = {}; Object.keys(j.fields).forEach(function (k) { o[k] = val(j.fields[k]); });
    try { sessionStorage.setItem("dsf_site", JSON.stringify({ t: Date.now(), v: o })); } catch (e) { /* ignore */ }
    return (window.DSF_SITE = o);
  }).catch(function () { return null; });
})();
siteReady.then(function (site) {
  if (!site || !site.bannerOn || !site.banner) return;
  var link = ["admission", "notices", "#visit", "admission", "notices"].indexOf(site.bannerLink) >= 0 ? String(site.bannerLink).replace(/\.html$/, "") : "";   // only our own pages
  var b = document.createElement(link ? "a" : "div");
  b.className = "site-banner tone-" + (["info", "warn", "ok"].indexOf(site.bannerTone) >= 0 ? site.bannerTone : "info");
  if (link) b.href = link;
  b.textContent = site.banner;
  document.body.insertBefore(b, document.body.firstChild);
  var root = document.documentElement;
  function fit() { root.style.setProperty("--banner-h", b.offsetHeight + "px"); }
  root.classList.add("has-banner"); fit(); window.addEventListener("resize", fit);
});

// ---------- Home: live pool status + today's batches (India time) ----------
(function () {
  var pill = $id("poolStatus"), rows = document.querySelectorAll(".b-row");
  if (!pill && !rows.length) return;
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MORNING = [["Morning", 360], ["Morning", 400], ["Morning", 440]];
  var ALL = MORNING.concat([["Evening", 960], ["Evening", 1000], ["Evening", 1040], ["Night", 1200]]);
  function plan(d) { return d === 1 ? [] : d === 0 ? MORNING : ALL; }       // Mon closed, Sun mornings only
  function clock(m) { var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return h + ":" + (mm < 10 ? "0" : "") + mm + " " + ap; }
  function ist() {
    var p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), min: (+p.hour) * 60 + (+p.minute) };
  }
  function inMins(n) { var h = Math.floor(n / 60), m = n % 60; return (h ? h + " h " : "") + (m ? m + " min" : (h ? "" : "under a minute")); }
  function update() {
    var t = ist(), today = plan(t.day), now = null, next = null, text, state;
    today.forEach(function (b) { if (t.min >= b[1] && t.min < b[1] + 40) now = b; if (!next && b[1] > t.min) next = b; });
    if (now) { state = "live"; text = "In the pool now: " + now[0].toLowerCase() + " " + clock(now[1]) + " batch, until " + clock(now[1] + 40); }
    else if (next) {
      var gap = next[1] - t.min;
      state = gap <= 10 ? "live" : "soon";
      text = gap <= 10 ? "Reporting now for the " + clock(next[1]) + " batch" :
             "Next batch " + clock(next[1]) + (gap <= 180 ? ", in " + inMins(gap) : "") + " · report by " + clock(next[1] - 10);
    } else {
      state = "closed";
      for (var k = 1; k <= 7; k++) { var d = (t.day + k) % 7; if (plan(d).length) { next = plan(d)[0]; break; } }
      var when = k === 1 ? "tomorrow" : DAYS[(t.day + k) % 7];
      text = (t.day === 1 ? "Closed today (Monday)" : "Done for today") + " · next batch " + when + " " + clock(next[1]);
      next = null;
    }
    var site = window.DSF_SITE, todayIso = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
    if (site) {
      var hol = (site.holidays || []).filter(function (h) { return String(h).slice(0, 10) === todayIso; })[0];
      if (site.sessionName && site.sessionOpen === false) { state = "closed"; text = "Season break · " + site.sessionName + " has ended · see the notice board for the next session"; }
      else if (site.sessionStart && todayIso < site.sessionStart) { state = "closed"; text = site.sessionName + " starts " + site.sessionStart.split("-").reverse().join("/"); }
      else if (hol) { state = "closed"; text = "Closed today" + (String(hol).slice(11) ? " (" + String(hol).slice(11) + ")" : " (holiday)"); }
    }
    if (pill) { pill.hidden = false; pill.dataset.state = state; $id("poolStatusText").textContent = text; }
    Array.prototype.forEach.call(rows, function (r) {
      var st = r.dataset.start.match(/(\d+):(\d+) (AM|PM)/), m = (+st[1] % 12 + (st[3] === "PM" ? 12 : 0)) * 60 + (+st[2]);
      var isToday = today.some(function (b) { return b[1] === m; });
      var tag = !isToday ? "" : (now && now[1] === m) ? "now" : (next && next[1] === m) ? "next" : (m + 40 <= t.min) ? "done" : "";
      r.dataset.tag = tag;
    });
  }
  update(); setInterval(update, 30000); siteReady.then(update);
})();

// ---------- Home: program finder ----------
(function () {
  var f = $id("finder"); if (!f) return;
  var goalQ = f.querySelector('[data-step="goal"]'), levelQ = f.querySelector('[data-step="level"]'), res = $id("finderResult");
  var R = {
    0: ["Novice Training", "Starting from zero is exactly what this level is for. Coaches work one-on-one with hesitant swimmers, so fear of water is not a problem."],
    1: ["Semi-Advance Training", "The basics are in place, so the next step is cleaner technique, better breathing and more endurance."],
    2: ["Advance Training", "A confident swimmer is ready for sharper technique, more speed and longer sessions."],
    compete: ["Competitive Swimmer Training", "Complete support for competition: technique, conditioning and race-readiness. Our team checks the swimmer's current level when you apply."],
    aid: ["First Aid Training", "Practical first aid for water-related emergencies. Open to swimmers, parents and anyone who wants to be prepared."],
    life: ["Lifesaving & Lifeguard Training", "Rescue technique, water safety and emergency response. Our team checks the swimmer's current level when you apply."]
  };
  function pick(group, btn) { Array.prototype.forEach.call(group.querySelectorAll(".chip"), function (c) { c.classList.toggle("active", c === btn); c.setAttribute("aria-pressed", c === btn); }); }
  function show(key) {
    var r = R[key]; $id("finderName").textContent = r[0]; $id("finderWhy").textContent = r[1];
    $id("finderApply").href = "admission?program=" + encodeURIComponent(r[0]);
    res.hidden = false; res.classList.remove("pop"); void res.offsetWidth; res.classList.add("pop");
  }
  goalQ.addEventListener("click", function (e) {
    var b = e.target.closest(".chip"); if (!b) return; pick(goalQ, b);
    var g = b.dataset.goal;
    if (g === "swim") { levelQ.hidden = false; res.hidden = true; pick(levelQ, null); }
    else { levelQ.hidden = true; show(g); }
  });
  levelQ.addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (!b) return; pick(levelQ, b); show(b.dataset.level); });
  $id("finderReset").addEventListener("click", function () { pick(goalQ, null); pick(levelQ, null); levelQ.hidden = true; res.hidden = true; goalQ.querySelector(".chip").focus(); });
})();

// ---------- login links: staff never see Student login, students never see Staff login ----------
(function () {
  var role = null;
  try { role = localStorage.getItem("dsf_role"); } catch (e) { /* private mode */ }
  if (role !== "staff" && role !== "student") return;
  var hideSel = role === "staff" ? '[data-login="student"],[data-hide-for="staff"]' : '[data-login="staff"]';
  document.querySelectorAll(hideSel).forEach(function (el) { el.hidden = true; el.setAttribute("aria-hidden", "true"); el.style.display = "none"; });
  if (role === "staff") document.querySelectorAll('[data-login="staff"]').forEach(function (el) { el.hidden = false; el.style.display = ""; });
  else document.querySelectorAll('.nav-cta [data-login="student"], .mobile-menu [data-login="student"]').forEach(function (el) { el.textContent = "My account"; });
})();

// ---------- Home: swimming-pool water (WebGL) ----------
(function () {
  var cv0 = $id("water"); if (!cv0) return;
  function later(fn) { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 700 }); else setTimeout(fn, 120); }
  if (document.readyState === "complete") later(initWater); else window.addEventListener("load", function () { later(initWater); });
})();
function initWater() {
  var cv = $id("water"); if (!cv) return;
  var hero = cv.closest(".hero"), gl = null;
  try { gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" }); } catch (e) {}
  if (!gl) return;                       // older devices keep the simpler built-in effect

  var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH", "precision highp float;", "#else", "precision mediump float;", "#endif",
    "uniform vec2 r; uniform float t;",
    "const float TAU = 6.28318530718;",
    // light network that sunlight draws on a pool floor
    "float caustic(vec2 uv, float time){",
    "  vec2 p = mod(uv*TAU, TAU) - 250.0; vec2 i = p; float c = 1.0; float inten = 0.005;",
    "  for (int n = 0; n < 4; n++) {",
    "    float tt = time * (1.0 - (3.5 / float(n + 1)));",
    "    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));",
    "    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));",
    "  }",
    "  c /= 4.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.0);",
    "}",
    "void main(){",
    "  vec2 uv = gl_FragCoord.xy / r; float asp = r.x / r.y;",
    "  vec2 q = vec2(uv.x * asp, uv.y) * (r.y / 520.0);",          // same ripple size on every screen
    "  vec2 wob = 0.02 * vec2(sin(q.y * 7.0 + t * 0.8) + sin(q.x * 5.0 - t * 0.55), cos(q.x * 6.5 + t * 0.65) + cos(q.y * 4.0 + t * 0.45));",
    "  vec2 pq = q + wob;",
    // pool-floor tiles, bent by the moving surface
    "  vec2 g = abs(fract(pq * 4.0) - 0.5);",
    "  float grout = smoothstep(0.455, 0.5, max(g.x, g.y));",
    "  float c = caustic(pq * 0.9, t * 0.42) * 0.8 + caustic(pq * 1.7 + 2.3, t * 0.3) * 0.35;",
    "  vec3 deep = vec3(0.012, 0.115, 0.16); vec3 lit = vec3(0.03, 0.42, 0.55);",
    "  float d = smoothstep(0.0, 1.0, uv.y);",
    "  vec3 col = mix(deep, lit, d * 0.9 + 0.05);",
    "  col += vec3(0.25, 0.75, 0.8) * grout * 0.07 * (0.3 + d);",
    "  col += vec3(0.55, 1.0, 0.95) * c * (0.22 + 0.6 * d);",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; }
  var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS); if (!v || !f) return;
  var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var uR = gl.getUniformLocation(pr, "r"), uT = gl.getUniformLocation(pr, "t");

  hero.classList.add("has-water");
  function size() {
    // drawn at reduced resolution: water is soft anyway, and phones stay cool
    var k = Math.min(window.devicePixelRatio || 1, 2) * 0.5;
    var w = Math.max(2, Math.round(cv.clientWidth * k)), h = Math.max(2, Math.round(cv.clientHeight * k));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uR, w, h);
  }
  function draw(sec) { gl.uniform1f(uT, sec); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  // "reduce motion" (e.g. Windows with animation effects off): keep the water, just slower and calmer
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var speed = calm ? 0.35 : 1, paused = false;
  try { paused = localStorage.getItem("dsf_water") === "off"; } catch (e) { /* private mode */ }
  var visible = true, raf = 0, last = 0, clock = 3, prev = 0;
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden || paused) return;
    if (now - last >= 33) {                       // about 30 frames a second
      clock += speed * Math.min(now - (prev || now), 100) / 1000; prev = now; last = now;
      draw(clock);
    }
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && !paused) { prev = 0; raf = requestAnimationFrame(frame); } }
  size(); draw(clock); start();
  // pause / play control (WCAG 2.2.2) — remembered on this device
  var tb = document.createElement("button");
  tb.type = "button"; tb.className = "water-toggle";
  function label() { hero.classList.toggle("motion-paused", paused); tb.setAttribute("aria-label", paused ? "Play background animation" : "Pause background animation"); tb.setAttribute("aria-pressed", paused ? "true" : "false"); tb.innerHTML = paused ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'; }
  tb.addEventListener("click", function () { paused = !paused; try { localStorage.setItem("dsf_water", paused ? "off" : "on"); } catch (e) { /* ignore */ } label(); start(); });
  label(); hero.appendChild(tb);
  // reveal the canvas only once a real frame is on it
  requestAnimationFrame(function () { requestAnimationFrame(function () { cv.classList.add("ready"); }); });
  window.addEventListener("resize", function () { size(); draw(clock); });
  document.addEventListener("visibilitychange", start);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; start(); }).observe(hero);
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); cv.classList.remove("ready"); hero.classList.remove("has-water"); visible = false; });
}

// ===== Installable app: offline-friendly service worker (network first, so updates show immediately) =====
if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
}

// ---------- site-wide motion: scroll progress, staggered reveals, count-up numbers ----------
(function () {
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // thin progress bar at the top of long pages
  var bar = document.createElement("div"); bar.className = "scroll-progress"; bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  var ticking = false;
  function prog() { ticking = false; var h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, scrollY / h) : 0) + ")"; }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(prog); } }, { passive: true }); prog();
  // cards in the same grid appear one after another
  document.querySelectorAll(".reveal").forEach(function (el) {
    var sib = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains("reveal"); }) : [];
    var i = sib.indexOf(el); if (i > 0 && !el.style.transitionDelay) el.style.transitionDelay = Math.min(i, 6) * 80 + "ms";
  });
  // numbers count up the first time they come into view
  if (calm || !("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      var el = e.target, node = el.firstChild; if (!node || node.nodeType !== 3) return;
      var end = parseFloat(node.nodeValue), dec = (node.nodeValue.split(".")[1] || "").length, t0 = performance.now();
      if (isNaN(end)) return;
      (function step(t) { var k = Math.min(1, (t - t0) / 1100), v = end * (1 - Math.pow(1 - k, 3)); node.nodeValue = v.toFixed(dec); if (k < 1) requestAnimationFrame(step); })(t0);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll(".stat-num").forEach(function (el) { io.observe(el); });
})();

// ---------- home: latest notices and magazine photos, straight from the database ----------
(function () {
  var box = document.getElementById("live"), C = window.DSF || {}, fb = C.firebase || {};
  if (!box || !C.portalReady || !fb.projectId || !fb.apiKey || !window.fetch) return;
  var base = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(fb.projectId) + "/databases/(default)/documents:runQuery?key=" + encodeURIComponent(fb.apiKey);
  function q(col, n) {
    return fetch(base, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ structuredQuery: { from: [{ collectionId: col }], orderBy: [{ field: { fieldPath: "createdAt" }, direction: "DESCENDING" }], limit: n } }) })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) { return (rows || []).filter(function (r) { return r.document; }).map(function (r) { var f = r.document.fields || {}, o = {}; Object.keys(f).forEach(function (k) { var v = f[k]; o[k] = "stringValue" in v ? v.stringValue : "booleanValue" in v ? v.booleanValue : "timestampValue" in v ? v.timestampValue : "integerValue" in v ? +v.integerValue : null; }); return o; }); })
      .catch(function () { return []; });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  Promise.all([q("notices", 3), q("magazine", 8)]).then(function (res) {
    var notices = res[0], photos = res[1].filter(function (m) { return m.type === "image" && /^data:image\/jpeg;base64,/.test(m.thumb || ""); }).slice(0, 6);
    if (!notices.length && !photos.length) return;
    var nb = document.getElementById("liveNotices"), pb = document.getElementById("livePhotos");
    notices.forEach(function (n) {
      var a = el("a", "live-notice" + (n.important ? " important" : "")); a.href = "notices";
      a.appendChild(el("span", "live-date", n.createdAt ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(n.createdAt)).split("-").reverse().join("/") : ""));
      a.appendChild(el("b", "", n.title || "Notice"));
      a.appendChild(el("span", "live-text", String(n.text || "").slice(0, 110) + (String(n.text || "").length > 110 ? "…" : "")));
      nb.appendChild(a);
    });
    if (!notices.length) nb.appendChild(el("p", "form-note", "No notices right now."));
    photos.forEach(function (m) { var a = el("a", "live-thumb"); a.href = "magazine"; var i = el("img"); i.src = m.thumb; i.alt = m.title || "Photo from Dreamer Swimming Foundation"; i.loading = "lazy"; a.appendChild(i); pb.appendChild(a); });
    if (!photos.length) pb.closest(".live-photos").hidden = true;
    box.hidden = false;
    box.querySelectorAll(".reveal").forEach(function (r) { r.classList.add("is-visible"); });
  });
})();

// ---------- Google reviews: rating and latest reviews, refreshed every morning by .github/workflows/reviews.yml
(function () {
  var box = document.getElementById('gReviews');
  if (!box || !window.fetch) return;
  fetch('assets/reviews.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !(j.rating > 0)) return;
    var R = Number(j.rating).toFixed(1), N = Number(j.count).toLocaleString('en-IN');
    var set = function (sel, html) { document.querySelectorAll(sel).forEach(function (el) { el.innerHTML = html; }); };
    set('.rating-big', R + '<span>★</span>');
    set('.rating-title', 'Rated ' + R + ' out of 5 on Google');
    set('.rating-sub', 'Based on ' + N + ' reviews from swimmers and parents in Barasat.');
    document.querySelectorAll('.stat-num').forEach(function (el) { if (el.querySelector('.stat-star')) el.innerHTML = R + '<span class="stat-star">★</span>'; });
    document.querySelectorAll('.stat-label').forEach(function (el) { if (/Google rating/.test(el.textContent)) el.innerHTML = 'Google rating<br>' + N + ' reviews'; });
    if (j.url) { var a = document.getElementById('gReviewsLink'); if (a) a.href = j.url; }
    var list = (j.reviews || []).slice(0, 6);
    if (!list.length) return;
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var safeUrl = function (u) { return /^https:\/\//.test(u || '') ? u : ''; };
    box.innerHTML = list.map(function (r) {
      var photo = /^https:\/\/[a-z0-9.-]*(googleusercontent|ggpht)\.com\//.test(r.photo || '') ? r.photo : '';
      return '<figure class="g-review">' +
        '<div class="g-who">' + (photo ? '<img src="' + esc(photo) + '" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer">' : '<span class="g-ini" aria-hidden="true">' + esc((r.author || '?').charAt(0)) + '</span>') +
        '<div><b>' + (safeUrl(r.authorUrl) ? '<a href="' + esc(r.authorUrl) + '" target="_blank" rel="noopener nofollow">' + esc(r.author) + '</a>' : esc(r.author)) + '</b>' +
        '<span class="g-stars" aria-label="' + esc(r.rating) + ' out of 5 stars">' + '★★★★★'.slice(0, Math.round(r.rating)) + '<i>' + '★★★★★'.slice(0, 5 - Math.round(r.rating)) + '</i></span>' +
        '<small>' + esc(r.when || (r.time ? new Date(r.time).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '')) + '</small></div></div>' +
        '<blockquote>' + esc(r.text) + '</blockquote></figure>';
    }).join('');
    box.hidden = false;
    var at = document.getElementById('gAttrib'); if (at) at.hidden = false;
  }).catch(function () { /* keep the numbers already in the page */ });
})();

// ---------- v3.7 water motion: page-header waves and bubbles, tap ripple, scroll reveals (all skipped with “Reduce motion”)
(function () {
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm) return;
  // waves + a few bubbles at the bottom of every inner page header
  var W = "M0,50 C240,85 480,15 720,50 C960,85 1200,15 1440,50 C1680,85 1920,15 2160,50 C2400,85 2640,15 2880,50 L2880,100 L0,100 Z";
  var W2 = "M0,45 C200,15 520,80 720,45 C920,15 1240,80 1440,45 C1640,15 1960,80 2160,45 C2360,15 2680,80 2880,45 L2880,100 L0,100 Z";
  document.querySelectorAll(".page-header").forEach(function (h) {
    if (h.querySelector(".hero-waves")) return;
    var b = document.createElement("div"); b.className = "bubbles"; b.setAttribute("aria-hidden", "true");
    b.innerHTML = "<span></span><span></span><span></span><span></span><span></span>";
    var w = document.createElement("div"); w.className = "hero-waves"; w.setAttribute("aria-hidden", "true");
    w.innerHTML = '<svg class="hw hw1" viewBox="0 0 2880 100" preserveAspectRatio="none"><path d="' + W2 + '"/></svg>' +
      '<svg class="hw hw3" viewBox="0 0 2880 100" preserveAspectRatio="none"><path d="' + W + '"/></svg>';
    h.insertBefore(b, h.firstChild); h.appendChild(w);
  });
  // water ripple where a button or card is tapped
  var SEL = ".btn, .ab-main, .program-card, .why-card, .stat-card, .seo-card, .notice-card, .set-tile, .tab, [role=tab]";
  document.addEventListener("pointerdown", function (e) {
    var el = e.target.closest && e.target.closest(SEL);
    if (!el || el.disabled) return;
    var cs = getComputedStyle(el);
    if (cs.position === "static") el.style.position = "relative";
    el.classList.add("rip-host");
    if (!/btn-(coral|solid)|ab-main/.test(el.className) && !el.closest(".hero, .page-header")) el.classList.add("light");
    var r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = document.createElement("span");
    s.className = "rip"; s.style.width = s.style.height = d + "px";
    s.style.left = (e.clientX - r.left - d / 2) + "px"; s.style.top = (e.clientY - r.top - d / 2) + "px";
    el.appendChild(s); setTimeout(function () { s.remove(); }, 700);
  }, { passive: true });
  // scroll reveals on the other pages too (the home page marks its own); only things below the first screen
  if (!("IntersectionObserver" in window) || document.querySelector('script[src="portal.js"]')) return;
  var list = [];
  document.querySelectorAll("main .section .container > *, main .section [class*='grid'] > *").forEach(function (el) {
    if (el.closest(".reveal") || el.classList.contains("reveal") || el.querySelector(".reveal")) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.95) return;
    list.push(el);
  });
  var io2 = new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-visible"); io2.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  list.forEach(function (el) {
    if (list.indexOf(el.parentElement) !== -1) return;           // the parent already fades in
    var sib = Array.prototype.indexOf.call(el.parentElement.children, el);
    el.classList.add("reveal"); if (/grid/.test(el.parentElement.className)) el.classList.add("rv-" + (sib % 4));
    io2.observe(el);
  });
})();

// ---------- v7 home sections: gallery, coaches, achievements (from config.js), social links on every page
// Each section stays hidden until config.js has a line for it. ?preview=1 shows marked sample cards to check the layout.
(function () {
  var preview = /[?&]preview=1\b/.test(location.search);
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function localSrc(s) { s = String(s || ""); return /^gallery\/[\w.\-\/ ]+\.(jpe?g|png|webp|avif|gif|mp4|webm)$/i.test(s) && s.indexOf("..") === -1 ? s : ""; }
  function list(name) { var a = window[name]; return Array.isArray(a) ? a.filter(Boolean) : []; }
  function sampleTag(card) { card.classList.add("is-sample"); card.appendChild(el("span", "sample-tag", "Sample — replace in config.js")); }
  function showSection(id) {
    var s = document.getElementById(id); if (!s) return;
    s.hidden = false;
    document.querySelectorAll('[data-show-with="' + id + '"]').forEach(function (a) { a.hidden = false; });
  }
  function initials(name) { return String(name || "?").trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join(""); }

  // ----- Gallery + lightbox
  var gGrid = document.getElementById("galleryGrid");
  if (gGrid) {
    var items = list("GALLERY").map(function (g) { return { src: localSrc(g.src), poster: localSrc(g.poster), caption: String(g.caption || "") }; }).filter(function (g) { return g.src; });
    var samples = !items.length && preview;
    if (samples) items = [1, 2, 3, 4, 5, 6].map(function (n) { return { src: "", caption: "Photo or video " + n }; });
    if (items.length) {
      var lb = document.getElementById("lightbox"), lbMedia = document.getElementById("lbMedia"), lbCap = document.getElementById("lbCap");
      var open = function (g) {
        if (!lb || !g.src || typeof lb.showModal !== "function") return;
        lbMedia.textContent = "";
        var m;
        if (/\.(mp4|webm)$/i.test(g.src)) { m = el("video"); m.controls = true; m.autoplay = true; m.playsInline = true; if (g.poster) m.poster = g.poster; }
        else { m = el("img"); m.alt = g.caption || "Photo from Dreamer Swimming Foundation"; }
        m.src = g.src; lbMedia.appendChild(m); lbCap.textContent = g.caption; lb.showModal();
      };
      if (lb) {
        document.getElementById("lbClose").addEventListener("click", function () { lb.close(); });
        lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });
        lb.addEventListener("close", function () { lbMedia.textContent = ""; });
      }
      items.forEach(function (g, i) {
        var b = el("button", "g-tile" + (i === 0 && items.length > 4 ? " g-wide" : "")); b.type = "button";
        if (!g.src) { b.appendChild(el("span", "g-ph", g.caption)); sampleTag(b); b.disabled = true; }
        else if (/\.(mp4|webm)$/i.test(g.src)) {
          if (g.poster) { var pi = el("img"); pi.src = g.poster; pi.alt = ""; pi.loading = "lazy"; b.appendChild(pi); } else b.appendChild(el("span", "g-ph", "Video"));
          b.appendChild(el("span", "g-play")); b.setAttribute("aria-label", "Play video" + (g.caption ? ": " + g.caption : ""));
        } else { var im = el("img"); im.src = g.src; im.alt = g.caption || "Photo from Dreamer Swimming Foundation"; im.loading = "lazy"; im.decoding = "async"; b.appendChild(im); }
        if (g.caption && g.src) b.appendChild(el("span", "g-cap", g.caption));
        if (g.src) b.addEventListener("click", function () { open(g); });
        gGrid.appendChild(b);
      });
      showSection("gallery");
    }
  }

  // ----- Coaches
  var cGrid = document.getElementById("coachGrid");
  if (cGrid) {
    var coaches = list("COACHES").filter(function (c) { return c.name; });
    var cs = !coaches.length && preview;
    if (cs) coaches = [{ name: "Coach name", role: "Role, e.g. Head Coach", years: "", certs: ["Certificate", "Certificate"] }, { name: "Coach name", role: "Role", years: "", certs: ["Certificate"] }, { name: "Coach name", role: "Role", years: "", certs: ["Certificate"] }];
    coaches.forEach(function (c) {
      var card = el("article", "coach-card"), ph = localSrc(c.photo);
      var pic = el("div", "coach-photo");
      if (ph) { var im = el("img"); im.src = ph; im.alt = "Photo of " + c.name; im.loading = "lazy"; pic.appendChild(im); } else pic.appendChild(el("span", "coach-ini", cs ? "?" : initials(c.name)));
      card.appendChild(pic);
      var body = el("div", "coach-body");
      body.appendChild(el("h3", "", c.name));
      if (c.role) body.appendChild(el("p", "coach-role", c.role));
      var y = parseInt(c.years, 10);
      if (y > 0) body.appendChild(el("p", "coach-years", y + (y === 1 ? " year" : " years") + " coaching"));
      var certs = Array.isArray(c.certs) ? c.certs.filter(Boolean) : [];
      if (certs.length) { var ul = el("ul", "coach-certs"); certs.forEach(function (t) { ul.appendChild(el("li", "", t)); }); body.appendChild(ul); }
      card.appendChild(body);
      if (cs) sampleTag(card);
      cGrid.appendChild(card);
    });
    if (coaches.length) showSection("coaches");
  }

  // ----- Achievements
  var aGrid = document.getElementById("achieveGrid");
  if (aGrid) {
    var wins = list("ACHIEVEMENTS").filter(function (a) { return a.title; });
    var as = !wins.length && preview;
    if (as) wins = [{ title: "Result or medal", detail: "Competition name and event", year: "Year" }, { title: "Result or medal", detail: "Competition name and event", year: "Year" }, { title: "Swimmer milestone", detail: "What the swimmer achieved", year: "Year" }];
    wins.forEach(function (a) {
      var card = el("article", "achieve-card"), ph = localSrc(a.photo);
      if (ph) { var im = el("img", "achieve-photo"); im.src = ph; im.alt = a.title; im.loading = "lazy"; card.appendChild(im); }
      var body = el("div", "achieve-body");
      if (a.year) body.appendChild(el("span", "achieve-year", String(a.year)));
      body.appendChild(el("h3", "", a.title));
      if (a.detail) body.appendChild(el("p", "", a.detail));
      card.appendChild(body);
      if (as) sampleTag(card);
      aGrid.appendChild(card);
    });
    if (wins.length) showSection("achievements");
  }

  // ----- Written reviews: sample cards in preview only (real ones come from assets/reviews.json)
  var gr = document.getElementById("gReviews");
  if (gr && preview) setTimeout(function () {
    if (!gr.hidden) return;
    [1, 2, 3].forEach(function () { var f = el("figure", "g-review"); f.appendChild(el("blockquote", "", "A real Google review appears here once it is added in the Staff portal: Settings → Google reviews.")); sampleTag(f); gr.appendChild(f); });
    gr.hidden = false;
  }, 1500);

  // ----- Instagram / YouTube next to Facebook, on every page
  var S = (window.DSF || {}).social || {};
  var ICON = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path fill="currentColor" d="M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM12 4.6c2.4 0 2.7 0 3.6.1 2.4.1 3.6 1.3 3.7 3.7.1.9.1 1.2.1 3.6s0 2.7-.1 3.6c-.1 2.4-1.3 3.6-3.7 3.7-.9.1-1.2.1-3.6.1s-2.7 0-3.6-.1c-2.4-.1-3.6-1.3-3.7-3.7-.1-.9-.1-1.2-.1-3.6s0-2.7.1-3.6c.1-2.4 1.3-3.6 3.7-3.7.9-.1 1.2-.1 3.6-.1ZM12 3c-2.4 0-2.8 0-3.7.1C5 3.2 3.2 5 3.1 8.3 3 9.2 3 9.6 3 12s0 2.8.1 3.7c.1 3.3 1.9 5.1 5.2 5.2.9.1 1.3.1 3.7.1s2.8 0 3.7-.1c3.3-.1 5.1-1.9 5.2-5.2.1-.9.1-1.3.1-3.7s0-2.8-.1-3.7C20.8 5 19 3.2 15.7 3.1 14.8 3 14.4 3 12 3Z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path fill="currentColor" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z"/></svg>'
  };
  var OK = { instagram: /^https:\/\/(www\.)?instagram\.com\/[\w.\-\/?=&%]+$/i, youtube: /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/[\w.@\-\/?=&%]+$/i };
  var NAME = { instagram: "Instagram", youtube: "YouTube" };
  document.querySelectorAll(".footer-social").forEach(function (fb) {
    var after = fb;
    ["instagram", "youtube"].forEach(function (k) {
      var u = String(S[k] || "").trim(); if (!OK[k].test(u)) return;
      var a = document.createElement("a"); a.className = "footer-social"; a.href = u; a.target = "_blank"; a.rel = "noopener";
      a.setAttribute("aria-label", "Dreamer Swimming Foundation on " + NAME[k]);
      a.innerHTML = ICON[k] + " " + NAME[k];
      after.insertAdjacentElement("afterend", a); after = a;
    });
  });
})();

// ---------- v4.0 install as an app: a real Install button where the browser offers it (Android, desktop Chrome/Edge),
// and the two-step how-to on iPhone/iPad Safari. Hidden once installed or when opened from the home screen.
(function () {
  var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  var spot = document.querySelector(".footer-brand");
  if (standalone || !spot) return;
  var ua = navigator.userAgent || "";
  var ios = /iPhone|iPad|iPod/.test(ua) && /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  var box = null, prompt = null;
  function make(html) {
    if (box) box.remove();
    box = document.createElement("div"); box.className = "install-app"; box.innerHTML = html;
    spot.appendChild(box);
    return box;
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); prompt = e;
    var b = make('<button type="button" class="btn btn-glass btn-sm install-btn"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M5 21h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Install app</span></button><p class="install-note">Notices, ID card and attendance in one tap.</p>');
    b.querySelector("button").addEventListener("click", function () {
      if (!prompt) return;
      prompt.prompt();
      prompt.userChoice.then(function () { prompt = null; if (box) box.remove(); }).catch(function () {});
    });
  });
  window.addEventListener("appinstalled", function () { prompt = null; if (box) box.remove(); });
  if (ios) make('<p class="install-note"><b>Install on iPhone:</b> tap the Share button, then Add to Home Screen.</p>');
})();

// ---------- v4.0 home: free places next to each batch time (counts published by the office; never names)
(function () {
  var rows = document.querySelectorAll(".b-row[data-start][data-sess]");
  var C = window.DSF || {}, fb = C.firebase || {};
  if (!rows.length || !C.portalReady || !fb.projectId || !fb.apiKey || !window.fetch) return;
  var url = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(fb.projectId) + "/databases/(default)/documents/public/seats?key=" + encodeURIComponent(fb.apiKey);
  function num(v) { return v ? +(v.integerValue != null ? v.integerValue : v.doubleValue || 0) : 0; }
  fetch(url, { credentials: "omit" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !j.fields || !j.fields.list) return;
    if (j.fields.open && j.fields.open.booleanValue === false) return;
    var list = ((j.fields.list.arrayValue || {}).values || []).map(function (v) {
      var f = (v.mapValue || {}).fields || {};
      return { name: f.name && f.name.stringValue, cap: num(f.cap), taken: num(f.taken) };
    });
    Array.prototype.forEach.call(rows, function (r) {
      var b = list.filter(function (x) { return x.name === r.dataset.sess + " " + r.dataset.start; })[0];
      if (!b || !b.cap) return;
      var free = Math.max(0, b.cap - b.taken);
      var tag = document.createElement(free ? "a" : "span");
      tag.className = "b-seats" + (free ? (free <= 3 ? " low" : "") : " full");
      if (free) { tag.href = "trial"; }
      tag.textContent = free ? free + (free === 1 ? " place left" : " places left") : "Full";
      r.appendChild(tag);
    });
  }).catch(function () { /* the timings still show without the counts */ });
})();
