// =====================================================================
//  Dreamer Swimming Foundation — Student & Staff portal (Firebase)
//  Pages: student.html, admin.html, attend.html, verify.html
//  Data access is enforced by firestore.rules; this file is only the UI.
// =====================================================================
const SDK = "https://www.gstatic.com/firebasejs/10.14.1/";
const CFG = window.DSF || {};
const FBC = CFG.firebase || {};
const root = document.getElementById("app");
const KIND = root ? root.dataset.portal : "";

const APP_VERSION = "4.0.1";
const RULES_VERSION = "v4-0";   // must match match /rulescheck/{v} in firestore.rules
// addresses the site used before dreamerswimmingfoundation.org (printed QR posters still point there)
const OLD_ORIGINS = ["https://raja2025-tech.github.io", "https://dreamerswimmingfoundation.github.io"];
const CHANGELOG = [
  ["4.0.1", "Maintenance: newer PDF library (jsPDF 4.2.1, same documents), newer Firebase Admin for the Autopilot, GitHub jobs on the current Node LTS, and automatic updates from now on — small updates are tested and installed by themselves, big ones wait for a check."],
  ["4.0.0", "বাংলা / English switch on the website. Student portal: swimming progress (skills checklist your coach ticks, progress bar, next skill) and a swimming tip of the week, in English or বাংলা. Staff portal: new Skills tab for coaches and a Trials tab for trial-class bookings. New Book a trial page shows free places per batch. Faster pages. Re-publish firestore.rules after this update."],
  ["3.7.0", "Water feel on the website: slow moving waves and rising bubbles in the page headers, a soft water ripple when buttons and cards are tapped, a gentle aqua glow on “Apply now” and sections that fade in as you scroll. All motion switches off for visitors who choose “Reduce motion” on their phone or computer."],
  ["3.6.0", "New designs: staff ID card in the same style as the Membership Card, a more formal certificate (top colour line kept, gold seal, Director signature), the student data report on the official letterhead, and a blank A4 letterhead PDF in Settings → Website."],
  ["3.5.5", "Small fixes in downloads: a table heading in “My data” no longer sits alone at the bottom of a page; certificates always show their heading."],
  ["3.5.4", "Fee head spelled “Swimmer Development Fund” on receipts, dues and payment forms (older receipts show the new spelling too)."],
  ["3.5.3", "Student ID is now the Membership Card, same layout as the printed card (name, guardian, address, date of birth, admission date, roll no., time, section, renewal date). “Rs. 30/-” removed from the admission form. Director’s signature line is black on every card, form, receipt, letter and certificate."],
  ["3.5.2", "Google reviews without paying: the daily check can read them free through the Google Business Profile API, or use the rating and reviews typed in Settings → Google reviews. The check never fails the day — Settings shows when it last ran and from where."],
  ["3.5.1", "WhatsApp: after approving an admission, verifying or rejecting a payment, recording a cash payment or changing a batch, a ready message for the parent pops up — one tap opens WhatsApp. Coral buttons are darker so their text is easier to read."],
  ["3.5.0", "Built to last: lists load only current students and the last 13 months of payments (older ones on request), so the portal stays fast and within the free Firebase limits as years of data build up. Autopilot trims screenshots of settled payments after 90 days and keeps student names out of the public run logs."],
  ["3.4.6", "Sign-in inside other apps' browsers (QR-scanner apps, WhatsApp, Facebook): the page now says so and offers Open in Chrome / Copy link, instead of Google's “The requested action is invalid”."],
  ["3.4.0", "Batches tab: up to 20 students per batch (changeable), trainers assigned to batches, batch confirmed at approval and change requests from students. Trainer portal with QR check-in and attendance calendar; trainer attendance in the Staff tab. Packages hold only fees. Number boxes no longer change with the mouse wheel. Test payments can be cleared once before going live."],
  ["3.3.0", "3-day / 5-day batch packages with their own fees and custom batch times, driving licence as age proof, office charges (certificate, ID card re-issue, experience certificate and more) with dues for students, staff profiles with CV, joining letter, experience and relieving letters and staff ID card."],
  ["3.2.1", "AI insights wait and retry when Google Gemini is busy, then try a lighter model; a busy Gemini no longer marks Autopilot as failed."],
  ["3.2.0", "New address dreamerswimmingfoundation.org with clean page addresses (no .html), clearer phone notifications for students, trainers and admins, old QR posters keep working."],
  ["3.1.0", "Dates as DD/MM/YYYY everywhere, serial numbers in lists, payment and attendance filters with an attendance register, settings folded by default, clear past sessions, monthly subscription off by default, AI insights from Autopilot."],
  ["3.0.0", "Audit-ready records: receipts are cancelled, never deleted; every change keeps its old version; daily sealed activity log. Smarter Autopilot with data-health checks and phone notifications."],
  ["2.6.0", "Re-admission, notification bell, parents' and trainers' meetings with replies, Autopilot."],
  ["2.5.0", "Sessions, website banner and holidays, needs-attention panel, backup."],
  ["2.4.0", "Settings controls, activity log, start fresh, separate staff and student sign-in."],
  ["2.3.0", "Paper-style admission form, bill-book receipts, fixed QR attendance within 20 m."],
];
const POOL = { lat: 22.7258249, lng: 88.476228 };      // default check-in point until an admin sets it at the pool
const CHECKIN_RADIUS_M = 20;                            // keep in sync with firestore.rules
// fee heads, exactly as printed in the BDSF bill book
const BILL_HEADS = ["Admission Fees", "Subscription", "Development Fund", "Donation", "Swimmer Development Fund", "Annual Meet", "Service Charge"];
// office charges added in 3.3 (keep in sync with firestore.rules)
const EXTRA_HEADS = ["Certificate Issue Charge", "ID Card Re-issue Charge", "Experience Certificate Charge", "Other Charges"];
const HEADS = BILL_HEADS.concat(EXTRA_HEADS);
const PROOF_TYPES = ["Aadhaar card", "Birth certificate", "Voter card", "Driving licence"];
const ORG = {
  name: "DREAMER SWIMMING FOUNDATION",
  aff: "Affiliated to North 24 Paraganas District & B.S. Sport Association",
  addr1: "Barrackpur Road, (Singha Garh), P.O. - Nabapally P.S. - Barasat",
  addr2: "Dist. - 24 P.G.S. (N) Kolkata - 700 126",
  cin: "CIN : U85300WB2022NPL257843",
  mail: "dreamerswimmingfoundation@gmail.com",
  web: "www.dreamerswimmingfoundation.org",
};
ORG.contact = `E-mail: ${ORG.mail}   |   Website: ${ORG.web}`;
const PROGRAMS = ["Novice Training", "Semi-Advance Training", "Advance Training", "Competitive Swimmer Training",
  "First Aid Training", "Lifesaving & Lifeguard Training"];
const LEVELS = PROGRAMS.slice(0, 4);
const BATCHES = ["Morning 6:00 AM", "Morning 6:40 AM", "Morning 7:20 AM", "Evening 4:00 PM", "Evening 4:40 PM",
  "Evening 5:20 PM", "Night 8:00 PM"];
const BUILTIN_BATCHES = BATCHES.slice();
// batch packages (Settings → Payments): a name and its own fees; these are used until the office saves its own
const DEFAULT_PACKAGES = [{ name: "3 days a week", days: 3 }, { name: "5 days a week", days: 5 }];
function pkgList(fees) {
  const f = fees || {};
  if (Array.isArray(f.packages) && f.packages.length) return f.packages.filter((x) => x && x.name);
  return DEFAULT_PACKAGES.map((x) => Object.assign({ admission: f.admission || null, monthly: f.monthly || null }, x));
}
const pkgOf = (fees, name) => pkgList(fees).find((x) => x.name === name) || null;
// what a student pays: their package's fee, else the general fee
function feeFor(fees, pkgName, kind) { const k = pkgOf(fees, pkgName); return (k && +k[kind] > 0 ? +k[kind] : +((fees || {})[kind]) || 0) || null; }
// ---------- batches (Staff portal → Batches): each batch time has a limit (20 by default) and its trainers
const BATCH_CAP = 20;
let BATCH_CFG = null;
function defaultBatchCfg(fees) {
  const names = BUILTIN_BATCHES.slice();
  pkgList(fees).forEach((k) => (k.batches || []).forEach((b) => { if (b && !names.includes(b)) names.push(b); }));   // batch times saved with packages in 3.3
  return names.map((name) => ({ name, cap: BATCH_CAP, trainers: [] }));
}
function setBatchCfg(list) {
  BATCH_CFG = list.filter((b) => b && b.name).map((b) => ({ name: String(b.name), cap: +b.cap > 0 ? Math.round(+b.cap) : BATCH_CAP, trainers: Array.isArray(b.trainers) ? b.trainers : [] }));
  BATCHES.splice(0, BATCHES.length, ...BATCH_CFG.map((b) => b.name));
  return BATCH_CFG;
}
async function loadBatches(fees) {
  let d = null;
  try { const snap = await F.getDoc(F.doc(db, "settings", "batches")); d = snap.exists() ? snap.data() : null; } catch (e) { /* use defaults */ }
  return setBatchCfg(d && Array.isArray(d.list) && d.list.length ? d.list : defaultBatchCfg(fees));
}
function syncBatches(fees) { if (!BATCH_CFG) setBatchCfg(defaultBatchCfg(fees)); }
const pkgBatches = () => BATCHES;
const batchInfo = (name) => (BATCH_CFG || []).find((b) => b.name === name) || { name, cap: BATCH_CAP, trainers: [] };
// how many active students are in each batch (leaving one student out, when moving that student)
function batchCounts(stl, exceptId) {
  const c = {}; (stl || []).forEach((x) => { if (x.status === "active" && x.batch && x.id !== exceptId) c[x.batch] = (c[x.batch] || 0) + 1; }); return c;
}
// <option>s with "12/20" and full batches switched off (the student's own batch always stays choosable)
function batchOpts(sel, counts, blank) {
  const list = BATCHES.slice(); if (sel && !list.includes(sel)) list.push(sel);
  return (blank ? `<option value="">${esc(blank)}</option>` : "") + list.map((b) => {
    const n = counts[b] || 0, cap = batchInfo(b).cap, full = n >= cap && b !== sel;
    return `<option value="${esc(b)}"${b === sel ? " selected" : ""}${full ? " disabled" : ""}>${esc(b)} · ${n}/${cap}${full ? " full" : ""}</option>`;
  }).join("");
}
function batchFull(name, counts) { return !!name && (counts[name] || 0) >= batchInfo(name).cap; }
const BLOOD = ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"];
const MAG_CATS = ["Programs", "Competitions", "Events", "Magazine"];
const JSPDF_URL = "vendor/jspdf.umd.min.js";   // self-hosted (no third-party script)
const CERT_KINDS = {
  level: { label: "Level completion", heading: "Certificate of Completion" },
  firstaid: { label: "First Aid Training", heading: "Certificate of Completion", title: "First Aid Training" },
  lifeguard: { label: "Lifesaving & Lifeguard Training", heading: "Certificate of Completion", title: "Lifesaving & Lifeguard Training" },
  achievement: { label: "Competition / achievement", heading: "Certificate of Achievement" },
  participation: { label: "Participation", heading: "Certificate of Participation" },
};

let F = {};          // Firebase functions
let auth, db, user;
let blockedMsg = "";   // shown on the sign-in screen after a wrong-portal sign-in
const setRole = (r) => { try { if (r) localStorage.setItem("dsf_role", r); else localStorage.removeItem("dsf_role"); } catch (e) { /* private mode */ } };

// ------------------------------------------------------------------ helpers
const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
const opts = (list, sel, blank) => (blank ? `<option value="">${esc(blank)}</option>` : "") +
  list.map((o) => `<option${o === sel ? " selected" : ""}>${esc(o)}</option>`).join("");
// number boxes are plain text boxes (a mouse wheel can't change them); keep only digits as people type
if (typeof document !== "undefined") document.addEventListener("input", (e) => {
  const t = e.target;
  if (t && t.matches && t.matches('input[inputmode="numeric"]:not([type="tel"])')) { const v = t.value.replace(/\D/g, ""); if (v !== t.value) t.value = v; }
});
const pad = (n, w = 4) => String(n).padStart(w, "0");
const istDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
const plusMonths = (iso, m) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() + (+m || 12)); return d.toISOString().slice(0, 10); };
// admin-controlled switches (Settings tab); safe defaults when nothing is saved yet
const PORTAL_DEFAULTS = { sessionId: "", admissionsOpen: true, admissionsNote: "", checkinOpen: true, checkinHoursOnly: false, trainersPublish: true,
  autoDeleteProof: false, staffIdleMin: 30, validityMonths: 12, upiId: "", upiName: "", monthlySub: false };
async function getPortal() {
  try { const d = await F.getDoc(F.doc(db, "settings", "portal")); return Object.assign({}, PORTAL_DEFAULTS, d.exists() ? d.data() : {}); }
  catch (e) { return Object.assign({}, PORTAL_DEFAULTS); }
}
function applyPortal(pt) { if (pt.upiId) { CFG.upiId = pt.upiId; CFG.upiName = pt.upiName || CFG.upiName; } }
// ---------- sessions (one swimming season, usually 6 months; can be extended)
const lastDayBefore = (iso) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
const sessionEnd = (start, months) => lastDayBefore(plusMonths(start, months));
const monthSpan = (a, b) => `${fmtDate(a)} – ${fmtDate(b)}`;
async function getSession(pt) {
  const id = (pt || A.portal || S.portal || {}).sessionId; if (!id) return null;
  try { const d = await F.getDoc(F.doc(db, "sessions", id)); return d.exists() ? Object.assign({ id }, d.data()) : null; } catch (e) { return null; }
}
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const sessionOpen = (ss) => !!(ss && ss.status === "open");
// the small public document the website reads (banner, holidays, session) — nothing private goes here
async function publishSite(extra = {}) {
  const pt = A.portal || {}, ss = A.session;
  const base = { sessionName: ss ? ss.name : "", sessionStart: ss ? ss.start : "", sessionEnd: ss ? ss.end : "", sessionOpen: sessionOpen(ss),
    admissionsOpen: pt.admissionsOpen !== false, updatedAt: F.serverTimestamp() };
  await F.setDoc(F.doc(db, "public", "site"), Object.assign(base, extra), { merge: true });
}
async function getSite() { try { const d = await F.getDoc(F.doc(db, "public", "site")); return d.exists() ? d.data() : {}; } catch (e) { return {}; } }
const waLink = (phone, text) => `https://wa.me/91${String(phone || "").replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(text)}`;
const PORTAL_URL = "https://dreamerswimmingfoundation.org/student";
const waOk = (phone) => String(phone || "").replace(/\D/g, "").length >= 10;
// After an admin action: a small card offering a ready WhatsApp message to the parent (one tap; the admin presses Send in WhatsApp).
function waPrompt(s, text, title) {
  if (!s || !waOk(s.phone)) return;
  let c = $("#waPrompt");
  if (!c) { c = document.createElement("div"); c.id = "waPrompt"; c.className = "wa-prompt"; c.setAttribute("role", "dialog"); c.setAttribute("aria-label", "Send on WhatsApp"); document.body.appendChild(c); }
  c.innerHTML = `<button type="button" class="wa-x" aria-label="Close">×</button><b>${esc(title || "Tell the parent on WhatsApp")}</b><small>${esc(s.name)} · ${esc(s.phone)}</small>
    <p class="wa-text">${esc(text)}</p><div class="cta-row"><a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="${waLink(s.phone, text)}">Send on WhatsApp</a><button type="button" class="btn-link" data-wacopy>Copy text</button></div>`;
  c.hidden = false;
  const close = () => { c.hidden = true; clearTimeout(waPrompt._t); };
  $(".wa-x", c).onclick = close; $("a", c).addEventListener("click", () => setTimeout(close, 300));
  $("[data-wacopy]", c).onclick = (ev) => navigator.clipboard && navigator.clipboard.writeText(text).then(() => { ev.target.textContent = "Copied"; });
  clearTimeout(waPrompt._t); waPrompt._t = setTimeout(close, 45000);
}
const WA_SIGN = "\n\n— Dreamer Swimming Foundation, Barasat";


// ---------- version history: every staff change keeps the old values (audit trail, cannot be edited or deleted)
const HIDE_IN_HISTORY = new Set(["photo", "shot", "updatedAt", "createdAt", "verifiedAt", "approvedAt", "readmitAt"]);
function diffFields(before, after) {
  const out = {};
  Object.keys(after || {}).forEach((k) => {
    if (HIDE_IN_HISTORY.has(k)) { if (k === "photo" && before && before.photo !== after.photo) out.photo = { from: "(old photo)", to: "(new photo)" }; return; }
    const a = before ? before[k] : undefined, b = after[k];
    if (b && typeof b === "object" && !Array.isArray(b) && !(b instanceof Date) && typeof b.toDate !== "function" && !Object.keys(b).length) return;
    const str = (v) => (v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v)).slice(0, 200);
    if (str(a) !== str(b)) out[k] = { from: str(a), to: str(b) };
  });
  return out;
}
function addHistory(writer, col, id, before, after, reason) {
  const changes = diffFields(before, after);
  if (!Object.keys(changes).length) return;
  writer.set(F.doc(F.collection(db, col, id, "history")), { at: F.serverTimestamp(), by: (user.email || "").toLowerCase(), changes, reason: String(reason || "").slice(0, 200), version: APP_VERSION });
}
async function showHistory(col, id, title) {
  let rows = [];
  try { rows = (await F.getDocs(F.collection(db, col, id, "history"))).docs.map((d) => d.data()).sort(byNewest("at")); } catch (e) { return toast(errText(e), "error"); }
  modal(`<h3>Change history</h3><p class="form-note">${esc(title)} · every change is kept and can't be edited or deleted.</p>
    ${rows.length ? rows.map((r) => `<div class="hist-row"><p><b>${fmtDate(r.at)} ${fmtTime(r.at)}</b> · ${esc(r.by)}${r.reason ? ` · <i>${esc(r.reason)}</i>` : ""}</p><ul class="plain-list">${Object.entries(r.changes || {}).map(([k, v]) => `<li><b>${esc(k)}</b>: <s>${esc(v.from || "—")}</s> → ${esc(v.to || "—")}</li>`).join("")}</ul></div>`).join("") : `<p class="empty">No changes recorded yet.</p>`}`);
}

// tamper-proof activity log (staff can add entries, nobody can edit or delete them)
function logAct(action, target = "", detail = "") {
  try {
    F.addDoc(F.collection(db, "audit"), { at: F.serverTimestamp(), by: (user.email || "").toLowerCase(), action: String(action).slice(0, 60), target: String(target || "").slice(0, 120), detail: String(detail || "").slice(0, 300) }).catch(() => {});
  } catch (e) { /* logging never blocks the work */ }
}
const plusYear = (iso) => (parseInt(iso.slice(0, 4), 10) + 1) + iso.slice(4);
function toDate(v) {
  if (!v) return null;
  if (typeof v.toDate === "function") return v.toDate();
  if (typeof v === "string") return /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + "T00:00:00+05:30") : new Date(v);
  return v instanceof Date ? v : null;
}
// every date on the site is shown as DD/MM/YYYY (India time)
const fmtDate = (v) => { const d = toDate(v); if (!d || isNaN(d)) return "—"; const [y, m, dd] = istDay(d).split("-"); return `${dd}/${m}/${y}`; };
const fmtDay = (iso) => `${new Date(iso + "T12:00:00Z").toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" })}, ${fmtDate(iso)}`;
const fmtTime = (v) => { const d = toDate(v); return d ? d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "—"; };
// Only a JPEG data URL produced by compressPhoto() is ever put into the page
const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const safePhoto = (v) => (typeof v === "string" && PHOTO_RE.test(v) ? v : "");
const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
function ageOn(dob) {
  if (!dob) return NaN;
  const t = istDay(), y = +t.slice(0, 4) - +dob.slice(0, 4);
  return t.slice(5) >= dob.slice(5) ? y : y - 1;
}
// a payment's fee heads ({head: rupees}); older payments only have a purpose text
function payItems(p) {
  // receipts made before v3.5.4 used the misspelt head "Swimer Development Fund"
  if (p.items && typeof p.items === "object") { if (!("Swimer Development Fund" in p.items)) return p.items; const o = {}; for (const [k, v] of Object.entries(p.items)) o[k === "Swimer Development Fund" ? "Swimmer Development Fund" : k] = v; return o; }
  const head = /^Admission/i.test(p.purpose || "") ? "Admission Fees" : /^(Monthly|Subscription)/i.test(p.purpose || "") ? "Subscription" : "Service Charge";
  return { [head]: p.amount };
}
const isAdmissionPay = (p) => !!(payItems(p)["Admission Fees"] > 0);
const normPhone = (v) => String(v || "").replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
function distanceM(a, b) {
  const R = 6371000, r = (x) => (x * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function qrSvg(text) {
  try { const q = window.qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
  catch (e) { return ""; }
}
function upiLink(amount, note) {
  if (!CFG.upiId) return "";
  return "upi://pay?pa=" + encodeURIComponent(CFG.upiId) + "&pn=" + encodeURIComponent(CFG.upiName || "") +
    (amount ? "&am=" + Number(amount).toFixed(2) : "") + "&cu=INR&tn=" + encodeURIComponent(String(note || "").slice(0, 60));
}
function loadImage(src) {
  return new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
}
async function compressPhoto(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error("Please choose a photo (JPG or PNG).");
  if (file.size > 15 * 1024 * 1024) throw new Error("That photo is too large. Please choose one under 15 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const W = 300, H = 375, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"), k = Math.max(W / img.width, H / img.height);
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    g.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
    for (let q = 0.8; q >= 0.4; q -= 0.1) { const d = c.toDataURL("image/jpeg", q); if (d.length <= 70000) return d; }
    return c.toDataURL("image/jpeg", 0.35);
  } finally { URL.revokeObjectURL(url); }
}
function download(name, blobOrUrl) {
  const a = document.createElement("a");
  a.href = typeof blobOrUrl === "string" ? blobOrUrl : URL.createObjectURL(blobOrUrl);
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
function printImage(dataUrl, title, size) {
  const w = window.open("", "_blank");
  if (!w) return toast("Allow pop-ups for this site to print.", "error");
  w.document.write(`<title>${esc(title)}</title><style>@page{size:${size};margin:0}body{margin:0}img{width:100%;display:block}</style><img src="${dataUrl}" alt="">`);
  w.document.close();
  const img = w.document.querySelector("img");
  const go = () => { w.focus(); w.print(); };
  if (img.complete) setTimeout(go, 100); else img.onload = go;
}
function toast(msg, kind = "ok") {
  let t = $("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.className = "toast " + kind; t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 4200);
}
function errText(e) {
  const c = (e && e.code) || "";
  if (c === "permission-denied" || c === "firestore/permission-denied") return "You don't have permission to do that. If this keeps happening, contact the office.";
  if (c.includes("unavailable") || c.includes("network")) return "No connection. Check your internet and try again.";
  if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return "Sign-in was cancelled.";
  if (c === "auth/popup-blocked") return "Your browser blocked the sign-in window. Allow pop-ups for this site, or open the page in Chrome / Safari, and try again.";
  if (c === "auth/operation-not-supported-in-this-environment" || c === "auth/web-storage-unsupported") return "Google sign-in doesn't work in this app's browser. Open the page in Chrome or Safari.";
  if (c === "auth/unauthorized-domain") return "This website address is not yet allowed to sign in. The site admin must add it in Firebase: Authentication → Settings → Authorized domains.";
  if (c === "auth/operation-not-allowed") return "Google sign-in is not switched on yet. The site admin must enable it in Firebase: Authentication → Sign-in method.";
  if (c === "auth/network-request-failed") return "No connection. Check your internet and try again.";
  if (c === "auth/permission-denied-on-the-service" || c.startsWith("auth/requests-from-referer") || c.startsWith("auth/requests-to-this-api"))
    return `Sign-in is blocked for this website address (${location.hostname}). The site admin must allow it: Google Cloud console → APIs & Services → Credentials → Browser key → add https://${location.hostname}/* under Website restrictions (and allow Identity Toolkit API), and add ${location.hostname} in Firebase → Authentication → Settings → Authorized domains. [${c}]`;
  return (e && e.message) || "Something went wrong. Please try again.";
}
async function busy(btn, label, fn) {
  const old = btn.textContent; btn.disabled = true; btn.textContent = label;
  try { return await fn(); } finally { btn.disabled = false; btn.textContent = old; }
}
function formError(form, msg) {
  if (!form.__clearOnInput) { form.__clearOnInput = true; form.addEventListener("input", () => { const e = $(".form-error", form); if (e) e.hidden = true; }); }
  let p = $(".form-error", form);
  if (!p) { p = document.createElement("p"); p.className = "form-error"; p.setAttribute("role", "alert"); form.appendChild(p); }
  p.textContent = msg || ""; p.hidden = !msg;
  if (msg) p.scrollIntoView({ block: "center", behavior: "smooth" });
}
const badge = (status) => {
  const map = { applied: ["Application received", "info"], fee_submitted: ["Fee submitted", "info"], active: ["Active", "ok"],
    inactive: ["Inactive", "muted"], rejected: ["Not approved", "bad"], not_verified: ["Not verified", "bad"], pending: ["Awaiting check", "warn"],
    verified: ["Verified", "ok"], void: ["Cancelled", "bad"], readmit: ["Re-admission", "info"], valid: ["Valid", "ok"], revoked: ["Revoked", "bad"], qr: ["QR", "info"], manual: ["Manual", "muted"] };
  const [t, k] = map[status] || [status, "muted"];
  return `<span class="badge ${k}">${esc(t)}</span>`;
};

// ------------------------------------------------------------------ boot
async function boot() {
  // never run the portal inside someone else's frame (clickjacking)
  if (window.top !== window.self) { try { window.top.location = window.location.href; } catch (e) { document.body.innerHTML = ""; } return; }
  if (!root) return;
  if (KIND === "notices" && (!FBC.apiKey || !FBC.projectId || CFG.portalReady !== true)) return noticesPage(null);
  if (KIND === "magazine" && (!FBC.apiKey || !FBC.projectId || CFG.portalReady !== true)) return magazinePage(null);
  // The portal stays closed until the admin has published firestore.rules and set portalReady: true in config.js,
  // so no personal data is collected before the privacy rules are in place.
  if (!FBC.apiKey || !FBC.projectId || CFG.portalReady !== true) {
    root.innerHTML = `<div class="form-card"><h3>Online accounts are opening soon</h3><p class="form-note">Meanwhile, to apply, pay fees or ask anything, please call or WhatsApp us on <a href="tel:+918777292030">+91 87772 92030</a>.</p></div>`;
    return;
  }
  try {
    const [a, b, c] = await Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js"), import(SDK + "firebase-firestore.js")]);
    F = Object.assign({}, a, b, c);
  } catch (e) {
    root.innerHTML = `<div class="form-card"><h3>Could not load</h3><p class="form-note">Check your internet connection and reload the page.</p></div>`;
    return;
  }
  const fbOpts = { apiKey: FBC.apiKey, projectId: FBC.projectId, authDomain: FBC.authDomain || FBC.projectId + ".firebaseapp.com" };
  ["appId", "messagingSenderId", "storageBucket"].forEach((k) => { if (FBC[k]) fbOpts[k] = String(FBC[k]); });   // needed for phone notifications
  const app = F.initializeApp(fbOpts);
  // Optional App Check (blocks scripts and bots that copy the API key). See README.
  if (CFG.appCheckSiteKey) {
    try {
      const ac = await import(SDK + "firebase-app-check.js");
      ac.initializeAppCheck(app, { provider: new ac.ReCaptchaV3Provider(CFG.appCheckSiteKey), isTokenAutoRefreshEnabled: true });
    } catch (e) { console.warn("App Check not started", e); }
  }
  db = F.getFirestore(app);
  if (KIND === "verify") return verifyPage();
  if (KIND === "magazine") return magazinePage(db);
  if (KIND === "notices") return noticesPage(db);
  auth = F.getAuth(app);
  F.onAuthStateChanged(auth, async (u) => {
    user = u;
    try {
      if (KIND === "trial") return await trialPage();
      if (!u) return signInView();
      if (KIND === "student") await studentPortal();
      else if (KIND === "admin") await staffPortal();
      else if (KIND === "attend") await attendPage();
    } catch (e) {
      console.error(e);
      root.innerHTML = `<div class="form-card"><h3>Something went wrong</h3><p class="form-note">${esc(errText(e))}</p><div class="cta-row"><button class="btn btn-outline" type="button" id="retry">Reload</button></div></div>`;
      $("#retry").onclick = () => location.reload();
    }
  });
}

const G_LOGO = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.2z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.8-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-10l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;

// Google sign-in doesn't work inside apps' built-in browsers (QR-scanner apps, WhatsApp, Facebook, Instagram…):
// the sign-in window opens but Firebase shows "The requested action is invalid". Detect them and send people to Chrome / Safari.
function inAppBrowser() {
  const ua = navigator.userAgent || "";
  if (/FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|Snapchat|Twitter|LinkedInApp|MicroMessenger|Telegram|Truecaller|GSA\/|; wv\)/i.test(ua)) return true;
  if (/Android/i.test(ua) && /Version\/[\d.]+/.test(ua) && /Chrome\/[\d.]+/.test(ua)) return true;          // Android WebView
  if (/iPhone|iPad|iPod/i.test(ua) && !/Safari\//.test(ua)) return true;                                     // iOS in-app WebView
  return false;
}
function openOutsideHtml() {
  const android = /Android/i.test(navigator.userAgent || "");
  const here = location.href, intent = `intent://${location.host}${location.pathname}${location.search}${location.hash}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(here)};end`;
  return `<div class="callout warn open-out"><b>Open this page in ${android ? "Chrome" : "Safari"} to sign in.</b>
    <p>You're inside another app's built-in browser (for example a QR-scanner app or WhatsApp). Google doesn't allow sign-in there.</p>
    <div class="cta-row">${android ? `<a class="btn btn-coral" href="${esc(intent)}">Open in Chrome</a>` : ""}<button type="button" class="btn btn-outline" data-copylink>Copy link</button></div>
    <p class="form-note">${android ? "Or tap ⋮ (top right) → “Open in Chrome / browser”." : "Or tap the ⋯ / share button → “Open in Safari”."} Next time, scan the QR code with your phone's camera or Google Lens instead of a QR-scanner app.</p></div>`;
}
function wireOpenOutside(box) {
  $$("[data-copylink]", box).forEach((b) => (b.onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); toast("Link copied. Paste it in Chrome or Safari."); }
    catch (e) { prompt("Copy this link and open it in Chrome or Safari:", location.href); }
  }));
}
function signInView() {
  const t = {
    student: ["Sign in to the Student portal", "New students can apply after signing in. Existing students can download their ID card, see attendance and pay fees."],
    admin: ["Staff sign in", "Use the Google account your administrator added as staff."],
    attend: ["Sign in to check in", "Sign in with the Google account you applied with. After signing in, your attendance is marked automatically."],
  }[KIND];
  const inApp = inAppBrowser();
  root.innerHTML = `
    <div class="form-card signin-card">
      <h3>${esc(t[0])}</h3>
      <p class="form-note">${esc(t[1])}</p>
      ${blockedMsg ? `<p class="callout bad" role="alert">${blockedMsg}</p>` : ""}
      <div id="openOut">${inApp ? openOutsideHtml() : ""}</div>
      <button type="button" class="gbtn${inApp ? " gbtn-quiet" : ""}" id="gSignIn">${G_LOGO}<span>${inApp ? "Try to sign in here anyway" : "Continue with Google"}</span></button>
      ${KIND === "admin" ? `<label class="keep"><input type="checkbox" id="keepIn"> Keep me signed in on this device <span class="hint">(only on your own phone or computer)</span></label>` : ""}
      <p class="form-note small">We only use your Google name and email to sign you in. See our <a href="privacy">Privacy policy</a>.</p>
    </div>`;
  // staff: signed out when the browser closes, unless "Keep me signed in" is ticked.
  // Set here (not on click) so the Google popup opens immediately and isn't blocked.
  const persist = () => { if (KIND === "admin" && F.setPersistence) F.setPersistence(auth, $("#keepIn") && $("#keepIn").checked ? F.browserLocalPersistence : F.browserSessionPersistence).catch(() => {}); };
  persist(); if ($("#keepIn")) $("#keepIn").onchange = persist;
  $("#gSignIn").onclick = async (ev) => {
    const btn = ev.currentTarget;   // read before any await: currentTarget is cleared afterwards
    const p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
    blockedMsg = "";
    // if Google's window shows "The requested action is invalid", it's a Firebase / API-key setting, not the site
    const slow = setTimeout(() => { const c = $(".signin-card"); if (c && !$(".signin-help", c)) c.insertAdjacentHTML("beforeend", `<p class="form-note signin-help">Sign-in window says <b>“The requested action is invalid”</b>? ${KIND === "admin" ? "In Google Cloud → APIs &amp; Services → Credentials → the Browser key: Website restrictions must include <code>https://bdsf-website-database.firebaseapp.com/*</code>, and API restrictions must include <b>Identity Toolkit API</b> (or “Don't restrict key”)." : "Please tell the office — a sign-in setting needs fixing."}</p>`); }, 12000);
    try { await busy(btn, "Opening Google…", () => F.signInWithPopup(auth, p)); clearTimeout(slow); }
    catch (e) {
      clearTimeout(slow);
      const c = String(e.code || "");
      // sign-in can't work in this browser: show how to open the page in Chrome / Safari
      if (/operation-not-supported|web-storage-unsupported|popup-blocked|internal-error|disallowed/.test(c) || inAppBrowser()) {
        $("#openOut").innerHTML = openOutsideHtml(); wireOpenOutside($("#openOut"));
        $("#openOut").scrollIntoView({ block: "center" });
      }
      formError($(".signin-card"), errText(e));
    }
  };
  wireOpenOutside(root);
}

function accountBar(extra = "", name = null, isNew = false) {
  const full = name || user.displayName || "";
  const w = full.trim().split(/\s+/)[0] || "";
  const first = w === w.toUpperCase() ? w.charAt(0) + w.slice(1).toLowerCase() : w;   // names are saved in block letters
  const hello = first ? `${isNew ? "Welcome" : "Welcome back"}, ${first}` : "Welcome";
  const key = "dsf_welcomed_" + user.uid;
  try { if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, "1"); setTimeout(() => toast(hello + "!"), 50); } } catch (e) { /* private mode */ }
  return `<div class="account-bar"><span class="acc-who">${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : ""}<span><b class="hello">${esc(hello)}</b><small>${esc(user.email || "")}</small></span></span>
    <span class="acc-actions"><small class="app-ver" title="Portal version">v${APP_VERSION}</small>${bellHtml()}${extra}<button type="button" class="btn btn-outline btn-sm" data-signout>Sign out</button></span></div>`;
}
function wireSignOut() {
  $$("[data-signout]").forEach((b) => (b.onclick = async () => { try { sessionStorage.removeItem("dsf_welcomed_" + user.uid); } catch (e) { /* ignore */ } setRole(null); await F.signOut(auth); if (location.search.includes("from=staff")) history.replaceState(null, "", location.pathname); }));
}

async function getStaff() {
  if (!user || !user.email) return null;
  try {
    const s = await F.getDoc(F.doc(db, "staff", user.email.toLowerCase()));
    return s.exists() && s.data().active === true ? s.data() : null;
  } catch (e) { return null; }
}
async function getFees() {
  try { const s = await F.getDoc(F.doc(db, "settings", "fees")); return s.exists() ? s.data() : {}; } catch (e) { return {}; }
}
async function myList(col) {
  const s = await F.getDocs(F.query(F.collection(db, col), F.where("uid", "==", user.uid)));
  return s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
}
async function noticesList(n = 5) {
  try {
    const s = await F.getDocs(F.query(F.collection(db, "notices"), F.orderBy("createdAt", "desc"), F.limit(n)));
    return s.docs.map((d) => d.data());
  } catch (e) { return []; }
}

// =====================================================================
//  STUDENT PORTAL
// =====================================================================
const S = { me: null, fees: {}, staff: null };

async function studentPortal() {
  root.innerHTML = `<p class="form-note">Loading your account…</p>`;
  // One login, two dashboards: staff accounts always go to the staff dashboard
  const staff = await getStaff();
  if (staff) {
    // staff accounts can't use the Student portal
    blockedMsg = `${esc(user.email)} is a staff account and can't sign in to the Student portal. Please use the <a href="admin">Staff login</a>.`;
    setRole("staff"); await F.signOut(auth); return;
  }
  setRole("student");
  const [snap, fees, portal] = await Promise.all([F.getDoc(F.doc(db, "students", user.uid)), getFees(), getPortal()]);
  S.portal = portal; applyPortal(portal);
  [S.session, S.site] = await Promise.all([getSession(portal), getSite()]);
  S.me = snap.exists() ? Object.assign({ id: snap.id }, snap.data()) : null;
  S.fees = fees; S.staff = staff; await loadBatches(fees);
  renderStudent();
}

function timeline(status) {
  const steps = ["Applied", "Fee submitted", "Admission confirmed"];
  const at = { applied: 0, fee_submitted: 1, active: 2 }[status] ?? 0;
  return `<ol class="timeline">${steps.map((t, i) => `<li class="${i < at ? "done" : i === at ? "current" : ""}"><span>${i < at ? "✓" : i + 1}</span>${esc(t)}</li>`).join("")}</ol>`;
}

function renderStudent(view) {
  const me = S.me, staffLink = "";
  const notStaffNote = "";
  let body = "";
  if (!me && !S.portal.admissionsOpen) body = `<div class="form-card wide"><h3>Admissions are closed right now</h3><p class="form-note">${esc(S.portal.admissionsNote || "New admissions will open again soon.")}</p><p class="form-note">For any question, call or WhatsApp us on <a href="tel:+918777292030">+91 87772 92030</a>.</p></div>`;
  else if (view === "readmit" && me && me.status === "inactive") body = readmitForm(me);
  else if (view === "edit" || !me) body = applicationForm(me);
  else if (me.status === "applied") body = feeStep();
  else if (me.status === "fee_submitted") body = waitingStep();
  else if (me.status === "rejected") body = rejectedStep();
  else body = dashboard();
  root.innerHTML = accountBar(staffLink, me ? me.name : null, !me) + notStaffNote + body;
  wireSignOut(); if (me) wireInbox(); else { const b = $("#bell"); if (b) b.remove(); }
  $$("[data-admform]").forEach((b) => (b.onclick = () => busy(b, "Preparing…", async () => {
    const pays = await myList("payments").catch(() => []);
    await admissionFormPdf(S.me, admissionBill(pays));
  }).catch((e) => toast(errText(e), "error"))));
  if (view === "edit" || !me) wireApplication();
  else if (me.status === "applied") wireFeeForm();
  else if (me.status === "rejected") $("#reapply").onclick = () => renderStudent("edit");
  else if (me.status === "fee_submitted") {
    $("#editApp").onclick = () => renderStudent("edit");
    loadMyPayments().then((list) => {
      const adm = list.filter(isAdmissionPay);
      if (adm.length && adm.every((p) => p.status === "rejected")) {
        const r = $("#repay"); r.hidden = false; r.open = true;
        r.insertAdjacentHTML("beforebegin", `<p class="callout bad">Your admission fee payment could not be verified. Please check the details and submit it again, or contact us on WhatsApp.</p>`);
      }
    });
    wirePayForm("adm2", "admission", async (pay, ref) => { await F.setDoc(ref, pay); toast("Payment details submitted."); await studentPortal(); });
  }
  else if (view === "readmit" && me.status === "inactive") wireReadmit();
  else wireDashboard();
}

// ---------- application
function applicationForm(me) {
  const d = me || {};
  const q = new URLSearchParams(location.search);
  const prog = d.program || (PROGRAMS.includes(q.get("program")) ? q.get("program") : "");
  const today = istDay(), maxDob = (+today.slice(0, 4) - 5) + today.slice(4);
  const needProof = !me || !me.proofType;
  return `
    ${me ? "" : `<div class="portal-intro"><h2>Admission form</h2><p>The same form as our printed admission form. Fill in the swimmer's details, upload a photo and one age proof, then pay the admission fee. Our team confirms the admission.</p></div>`}
    ${me && me.status === "rejected" && me.rejectReason ? `<p class="callout bad"><b>Previous application was not approved:</b> ${esc(me.rejectReason)}</p>` : ""}
    <form class="form-card wide adm-form" id="appForm" novalidate>
      <div class="adm-head"><span class="adm-tag">Admission form</span><h3>${me ? "Edit admission form" : "Dreamer Swimming Foundation"}</h3><p class="form-note">Fields marked * are required.</p></div>
      <div class="form-grid">
        <div class="field full"><label for="a_name">Name of applicant (block letters) *</label><input id="a_name" class="caps" maxlength="80" autocomplete="name" value="${esc(d.name || (me ? "" : user.displayName || ""))}"></div>
        <div class="field"><label for="a_guardian">Father's / Guardian name *</label><input id="a_guardian" maxlength="80" value="${esc(d.guardian || "")}"></div>
        <div class="field"><label for="a_mother">Mother's name</label><input id="a_mother" maxlength="80" value="${esc(d.mother || "")}"></div>
        <div class="field full"><label for="a_addr">Postal address (block letters) *</label><textarea id="a_addr" class="caps" rows="2" maxlength="300" placeholder="House / road / para">${esc(d.address || "")}</textarea></div>
        <div class="field"><label for="a_po">P.O. *</label><input id="a_po" maxlength="60" value="${esc(d.po || "")}"></div>
        <div class="field"><label for="a_ps">P.S. *</label><input id="a_ps" maxlength="60" value="${esc(d.ps || "")}"></div>
        <div class="field"><label for="a_dist">Dist. *</label><input id="a_dist" maxlength="60" value="${esc(d.dist || "North 24 Parganas")}"></div>
        <div class="field"><label for="a_pin">Pin code *</label><input id="a_pin" inputmode="numeric" maxlength="6" value="${esc(d.pin || "")}"></div>
        <div class="field"><label for="a_phone">Mobile No. (WhatsApp) *</label><input id="a_phone" type="tel" inputmode="numeric" maxlength="14" placeholder="10-digit mobile number" value="${esc(d.phone || "")}"></div>
        <div class="field"><label for="a_emerg">Emergency contact No. *</label><input id="a_emerg" type="tel" inputmode="numeric" maxlength="14" value="${esc(d.emergency || "")}"></div>
        <div class="field"><label for="a_dob">Date of birth * <span class="hint">(5 years or older)</span></label><input id="a_dob" type="date" min="1930-01-01" max="${maxDob}" value="${esc(d.dob || "")}"></div>
        <div class="field"><label for="a_age">Age</label><input id="a_age" readonly tabindex="-1" placeholder="From date of birth"></div>
        <div class="field"><label for="a_gender">Sex (M/F) *</label><select id="a_gender">${opts(["Male", "Female"], d.gender, "Select")}</select></div>
        <div class="field"><label for="a_height">Height <span class="hint">(cm)</span></label><input id="a_height" inputmode="decimal" maxlength="10" value="${esc(d.height || "")}"></div>
        <div class="field"><label for="a_weight">Weight <span class="hint">(kg)</span></label><input id="a_weight" inputmode="decimal" maxlength="10" value="${esc(d.weight || "")}"></div>
        <div class="field"><label for="a_blood">Blood group</label><select id="a_blood">${opts(BLOOD, d.blood, "Select")}</select></div>
        <div class="field"><label for="a_level">Novice / Swimmer *</label><select id="a_level">${opts(["Novice", "Swimmer"], d.level, "Select")}</select></div>
        <div class="field"><label for="a_occ">Parents' occupation</label><input id="a_occ" maxlength="80" value="${esc(d.occupation || "")}"></div>
        <div class="field"><label for="a_program">Program *</label><select id="a_program">${opts(PROGRAMS, prog, "Select a program")}</select></div>
        <div class="field"><label for="a_pkg">Package *</label><select id="a_pkg">${pkgOpts(S.fees, d.package)}</select><p class="form-note" id="a_pkgFee"></p></div>
        <div class="field"><label for="a_batch">Preferred batch (time / day)</label><select id="a_batch">${opts(pkgBatches(S.fees, d.package), d.batch, "No preference")}</select></div>
        <div class="field full photo-field">
          <label for="a_photo">Passport-size photo *</label>
          <div class="photo-row"><img id="a_prev" class="photo-prev" alt="Photo preview" ${safePhoto(d.photo) ? `src="${safePhoto(d.photo)}"` : "hidden"}>
          <div><input id="a_photo" type="file" accept="image/*"><p class="form-note">A clear, front-facing photo. It goes on the admission form and ID card.</p></div></div>
        </div>
        <fieldset class="field full proof-field"><legend>Age proof ${needProof ? "*" : `<span class="hint">(on file: ${esc(d.proofType)}; upload again only to replace it)</span>`}</legend>
          <div class="form-grid">
            <div class="field"><label for="a_ptype">Document</label><select id="a_ptype">${opts(PROOF_TYPES, d.proofType, "Choose one")}</select></div>
            <div class="field"><label for="a_proof">Photo or PDF</label><input id="a_proof" type="file" accept="image/*,application/pdf"></div>
          </div>
          <div id="a_pprev" class="proof-prev" hidden></div>
          <p class="form-note">Any one: Aadhaar card, birth certificate, voter card or driving licence. A photo, or a PDF up to 700 KB. For Aadhaar you may cover the first 8 digits (masked Aadhaar). Only the office can see it, and you can ask us to delete it after admission.</p>
        </fieldset>
        <div class="field full declaration">
          <p class="decl-title">Declaration</p>
          <p>I here by affirm that the details given above by me are true and I am joinning the swimming class on my own desire. I also confirm that I will not hold either the institution / teacher / trainer or fellow students responsible for any untoward mishap / loss / damage or accident that may occur to me during the course of my training. I agree to abide by the rules &amp; regulation of the Club.</p>
          <p class="nb"><b>N.B.:</b> 1. AT ANY CIRCUMSTANCES THE ADMISSION FEES ARE NON-REFUNDABLE.<br>2. IF ANY KIND OF DISEASE INFORM US MANDATORY.</p>
        </div>
        <div class="field full check"><label><input type="checkbox" id="a_consent" ${d.consent ? "checked" : ""}> <span>I accept the declaration above and agree to the <a href="privacy" target="_blank">Privacy policy</a>. This counts as the applicant's signature. *</span></label></div>
        <div class="field full check"><label><input type="checkbox" id="a_gconsent" ${d.guardianConsent ? "checked" : ""}> <span>I am the swimmer's parent or guardian and I accept the declaration on the swimmer's behalf (guardian's signature). *</span></label></div>
      </div>
      <div class="cta-row"><button class="btn btn-coral" type="submit">${me ? "Save admission form" : "Submit admission form"}</button>${me ? `<button type="button" class="btn btn-outline" id="cancelEdit">Cancel</button>` : ""}</div>
    </form>`;
}

// package <select> options, and a batch <select> that follows the chosen package
function pkgOpts(fees, sel) {
  const list = pkgList(fees);
  return `<option value="">Choose package</option>` + list.map((k) => `<option value="${esc(k.name)}"${k.name === sel ? " selected" : ""}>${esc(k.name)}${+k.admission > 0 ? ` · admission ${money(k.admission)}` : ""}</option>`).join("")
    + (sel && !list.some((k) => k.name === sel) ? `<option selected>${esc(sel)}</option>` : "");
}
function wirePkgBatch(pkgSel, batchSel, noteEl, fees, blank = "No preference") {
  if (!pkgSel) return;
  if (noteEl) {
    const k = pkgOf(fees, pkgSel.value);
    noteEl.textContent = k ? [+k.admission > 0 ? `Admission ${money(k.admission)}` : "", +k.monthly > 0 ? `${money(k.monthly)} a month` : ""].filter(Boolean).join(" · ") : "";
  }
}
async function readProof(file, what = "Age proof") {
  if (!file) return null;
  if (file.type === "application/pdf") {
    if (file.size > 700 * 1024) throw new Error("This PDF is larger than 700 KB. Upload a photo of the document instead (it is compressed automatically), or a smaller PDF.");
    return { mime: "application/pdf", name: file.name.slice(0, 120), data: "data:application/pdf;base64," + await fileToBase64(file) };
  }
  if (!/^image\//.test(file.type)) throw new Error(what + " must be a photo or a PDF.");
  if (file.size > 20 * 1024 * 1024) throw new Error("That photo is too large. Please choose one under 20 MB.");
  return { mime: "image/jpeg", name: file.name.slice(0, 120), data: await resizeImage(file, 1600, 0.85, 700000) };
}

function wireApplication() {
  const form = $("#appForm"); if (!form) return;
  let photo = safePhoto(S.me && S.me.photo), proof = null;
  const syncAge = () => {
    const a = ageOn($("#a_dob").value);
    $("#a_age").value = isNaN(a) ? "" : a + (a === 1 ? " year" : " years");
    $("#a_gconsent").closest(".field").hidden = !(a < 18);
  };
  $("#a_dob").addEventListener("change", syncAge); $("#a_dob").addEventListener("input", syncAge); syncAge();
  const syncPkg = () => wirePkgBatch($("#a_pkg"), $("#a_batch"), $("#a_pkgFee"), S.fees);
  $("#a_pkg").addEventListener("change", syncPkg); syncPkg();
  $("#a_photo").addEventListener("change", async (e) => {
    formError(form, "");
    try { photo = await compressPhoto(e.target.files[0]); $("#a_prev").src = photo; $("#a_prev").hidden = false; }
    catch (err) { e.target.value = ""; formError(form, err.message); }
  });
  $("#a_proof").addEventListener("change", async (e) => {
    formError(form, ""); const box = $("#a_pprev");
    try {
      proof = await readProof(e.target.files[0]);
      box.hidden = !proof;
      if (proof) box.innerHTML = proof.mime === "application/pdf" ? `<span class="pdf-chip">PDF</span> ${esc(proof.name)} · ${Math.round(e.target.files[0].size / 1024)} KB` : `<img src="${proof.data}" alt="Age proof preview">`;
    } catch (err) { e.target.value = ""; proof = null; box.hidden = true; formError(form, err.message); }
  });
  if ($("#cancelEdit")) $("#cancelEdit").onclick = () => renderStudent();
  // draft autosave for new applications (text fields only, kept on this device until submitted)
  const DK = "dsf_draft_" + user.uid, TEXT = ["a_name", "a_guardian", "a_mother", "a_addr", "a_po", "a_ps", "a_dist", "a_pin", "a_phone", "a_emerg", "a_dob", "a_gender", "a_height", "a_weight", "a_blood", "a_level", "a_occ", "a_program", "a_pkg", "a_batch", "a_ptype"];
  if (!S.me) {
    try {
      const saved = JSON.parse(localStorage.getItem(DK) || "null");
      if (saved) { TEXT.forEach((k) => { if (saved[k] && $("#" + k)) { $("#" + k).value = saved[k]; if (k === "a_pkg") syncPkg(); } }); syncAge(); const n = $(".adm-head .form-note"); if (n) n.textContent = "Your unfinished form was restored. Fields marked * are required."; }
    } catch (e) { /* ignore */ }
    let tmr = null;
    form.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(() => { try { const o = {}; TEXT.forEach((k) => (o[k] = $("#" + k).value)); localStorage.setItem(DK, JSON.stringify(o)); } catch (e) { /* ignore */ } }, 600); });
  }
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(form, "");
    const v = (id) => $(id).value.trim();
    const data = {
      name: v("#a_name").toUpperCase(), guardian: v("#a_guardian"), mother: v("#a_mother"), address: v("#a_addr").toUpperCase(),
      po: v("#a_po"), ps: v("#a_ps"), dist: v("#a_dist"), pin: v("#a_pin").replace(/\D/g, ""),
      phone: normPhone(v("#a_phone")), emergency: normPhone(v("#a_emerg")),
      dob: v("#a_dob"), gender: v("#a_gender"), height: v("#a_height"), weight: v("#a_weight"), blood: v("#a_blood"),
      level: v("#a_level"), occupation: v("#a_occ"), program: v("#a_program"), package: v("#a_pkg"), batch: v("#a_batch"),
      proofType: v("#a_ptype"), photo, consent: $("#a_consent").checked, guardianConsent: $("#a_gconsent").checked, email: user.email || "",
    };
    const age = ageOn(data.dob), minor = age < 18;
    const fail = (sel, msg) => { $(sel).focus(); formError(form, msg); };
    if (data.name.length < 2) return fail("#a_name", "Please enter the applicant's name in block letters.");
    if (data.guardian.length < 2) return fail("#a_guardian", "Please enter the father's or guardian's name.");
    if (data.address.length < 5) return fail("#a_addr", "Please enter the postal address.");
    if (data.po.length < 2) return fail("#a_po", "Please enter the post office (P.O.).");
    if (data.ps.length < 2) return fail("#a_ps", "Please enter the police station (P.S.).");
    if (data.dist.length < 2) return fail("#a_dist", "Please enter the district.");
    if (!/^[1-9]\d{5}$/.test(data.pin)) return fail("#a_pin", "Please enter the 6-digit pin code.");
    if (!/^[6-9]\d{9}$/.test(data.phone)) return fail("#a_phone", "Please enter a valid 10-digit mobile number.");
    if (!/^[6-9]\d{9}$/.test(data.emergency)) return fail("#a_emerg", "Please enter a valid 10-digit emergency contact number.");
    if (!data.dob || isNaN(age) || age > 100) return fail("#a_dob", "Please enter the date of birth.");
    if (age < 5) return fail("#a_dob", "The swimmer must be at least 5 years old to apply.");
    if (!data.gender) return fail("#a_gender", "Please choose Sex (M/F).");
    if (!data.level) return fail("#a_level", "Please choose Novice or Swimmer.");
    if (!data.program) return fail("#a_program", "Please choose a program.");
    if (!data.package) return fail("#a_pkg", "Please choose the package (how many days a week).");
    if (!photo) return fail("#a_photo", "Please add a passport-size photo.");
    if (!data.proofType) return fail("#a_ptype", "Please choose which age proof you are uploading.");
    if (!proof && (!S.me || !S.me.proofType)) return fail("#a_proof", "Please upload the age proof (Aadhaar card, birth certificate, voter card or driving licence).");
    if (!data.consent) return fail("#a_consent", "Please accept the declaration.");
    if (minor && !data.guardianConsent) return fail("#a_gconsent", "For swimmers under 18, a parent or guardian must accept the declaration.");
    if (!minor) data.guardianConsent = false;
    const ref = F.doc(db, "students", user.uid);
    try {
      await busy(form.querySelector("[type=submit]"), "Saving…", async () => {
        if (proof) await F.setDoc(F.doc(db, "proofs", user.uid), Object.assign({ type: data.proofType, at: F.serverTimestamp() }, proof));
        if (!S.me) await F.setDoc(ref, Object.assign(data, { status: "applied", createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() }));
        else await F.updateDoc(ref, Object.assign(data, { status: S.me.status === "fee_submitted" ? "fee_submitted" : "applied", updatedAt: F.serverTimestamp() }));
      });
      try { localStorage.removeItem("dsf_draft_" + user.uid); } catch (e) { /* ignore */ }
      toast(S.me ? "Admission form saved." : "Admission form submitted.");
      await studentPortal(); window.scrollTo({ top: root.offsetTop - 100, behavior: "smooth" });
    } catch (e) { formError(form, errText(e)); }
  });
}

// ---------- fee payment (admission + later fees)
function payForm(mode, idPrefix = "p", preset = null) {
  const upi = !!CFG.upiId, adm = mode === "admission", fees = S.fees || {};
  const subOn = ((A && A.portal) || (S && S.portal) || {}).monthlySub === true;
  const rd = !!(S.me && S.me.status === "readmit"), pk = S.me && (rd && S.me.readmitPackage ? S.me.readmitPackage : S.me.package), admFee = feeFor(fees, pk, "admission"), monFee = feeFor(fees, pk, "monthly");
  const def = (h) => (h === "Admission Fees" && (adm || rd) ? admFee : h === "Subscription" && !adm && !rd && subOn ? monFee : "") || "";
  const shownHeads = preset ? Object.keys(preset.items || {}) : (adm || rd ? HEADS : HEADS.filter((h) => h !== "Admission Fees"));
  const rows = shownHeads.map((h) => {
    const fixed = (adm && h === "Admission Fees" && admFee) || !!preset;
    return `<div class="head-row"><label for="${idPrefix}_h${HEADS.indexOf(h)}">${esc(h)}${adm && h === "Admission Fees" ? " *" : ""}</label>
      <span class="rs"><i>₹</i><input id="${idPrefix}_h${HEADS.indexOf(h)}" data-head="${esc(h)}" type="text" inputmode="numeric" autocomplete="off" placeholder="0" value="${esc(preset ? preset.items[h] : def(h))}"${fixed ? " readonly" : ""}></span></div>
      ${h === "Subscription" && !preset ? `<div class="head-row sub-month" id="${idPrefix}_monthWrap" hidden><label for="${idPrefix}_month">Subscription for month</label><input id="${idPrefix}_month" type="month" value="${istDay().slice(0, 7)}"></div>` : ""}`;
  }).join("");
  return `
    <form class="pay-form" id="${idPrefix}Form" novalidate${preset && preset.chargeId ? ` data-charge="${esc(preset.chargeId)}"` : ""}>
      <div class="heads"><p class="heads-title">Payment for <span class="hint">(enter the amount next to each item you are paying)</span></p>${rows}
        <div class="head-row total"><span>Total</span><b id="${idPrefix}_total">₹0</b></div></div>
      <div class="form-grid">
        <fieldset class="field full method"><legend>How did you pay? *</legend>
          <label><input type="radio" name="${idPrefix}_method" value="upi" ${upi ? "checked" : ""}> UPI</label>
          <label><input type="radio" name="${idPrefix}_method" value="cash" ${upi ? "" : "checked"}> Cash at the pool</label>
        </fieldset>
      </div>
      <div class="upi-box" id="${idPrefix}_upi">
        ${upi ? `<div class="pay-row"><div class="qr-wrap"><div class="qr" id="${idPrefix}_qr" role="img" aria-label="UPI payment QR code"></div><p class="form-note">Scan with any UPI app</p></div>
          <div class="pay-side"><a class="btn btn-solid" id="${idPrefix}_link" href="#">Open UPI app</a><p class="form-note">Paying to <b>${esc(CFG.upiId)}</b> (${esc(CFG.upiName || "")}). Check the name in your UPI app before paying.</p></div></div>`
        : `<p class="form-note">Ask our team on WhatsApp for UPI payment details.</p>`}
        <div class="field"><label for="${idPrefix}_utr">12-digit UTR / UPI reference number *</label><input id="${idPrefix}_utr" inputmode="numeric" maxlength="14" autocomplete="off" placeholder="e.g. 431234567890"></div>
        <details class="utr-help"><summary>Where do I find the UTR?</summary><ul class="plain-list"><li><b>Google Pay:</b> open the payment → "UPI transaction ID".</li><li><b>PhonePe:</b> History → the payment → "UTR".</li><li><b>Paytm:</b> the payment → "UPI Ref No".</li><li><b>BHIM / bank app:</b> "UPI Ref" or "RRN" (12 digits).</li></ul></details>
        <div class="field"><label for="${idPrefix}_shot">Payment screenshot <span class="hint">(optional, helps us verify faster)</span></label><input id="${idPrefix}_shot" type="file" accept="image/*"><img id="${idPrefix}_shotPrev" class="shot-prev" alt="Screenshot preview" hidden></div>
      </div>
      <div class="cta-row"><button class="btn btn-coral" type="submit">Submit payment details</button></div>
      <p class="form-note">Our team checks every payment. Once it is verified you can download the money receipt (bill) here.</p>
    </form>`;
}

function wirePayForm(idPrefix, mode, onDone) {
  const form = $("#" + idPrefix + "Form"); if (!form) return;
  const box = $("#" + idPrefix + "_upi"), adm = mode === "admission";
  const method = () => (form.querySelector(`[name=${idPrefix}_method]:checked`) || {}).value;
  const items = () => { const o = {}; $$("[data-head]", form).forEach((i) => { const n = Math.round(+i.value || 0); if (n > 0) o[i.dataset.head] = n; }); return o; };
  const total = () => Object.values(items()).reduce((a, b) => a + b, 0);
  const monthLabel = () => { const m = $("#" + idPrefix + "_month"); return m && m.value ? new Date(m.value + "-15").toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : ""; };
  const purpose = () => {
    const ks = Object.keys(items()).map((k) => (k === "Subscription" && monthLabel() ? `Subscription (${monthLabel()})` : k));
    const t = ks.join(" + "); return t.length <= 60 ? t : ks[0].slice(0, 40) + ` + ${ks.length - 1} more`;
  };
  const refreshQr = () => {
    box.hidden = method() !== "upi";
    const sub = $("#" + idPrefix + "_monthWrap"); if (sub) sub.hidden = !(items().Subscription > 0);
    $("#" + idPrefix + "_total").textContent = money(total());
    const q = $("#" + idPrefix + "_qr"); if (!q) return;
    const link = upiLink(total(), (purpose() || "Fees") + " " + (S.me && (S.me.studentId || S.me.name) || ""));
    q.innerHTML = total() > 0 ? qrSvg(link) : `<p class="form-note">Enter the amount to show the QR code.</p>`;
    $("#" + idPrefix + "_link").href = link || "#";
  };
  form.addEventListener("input", refreshQr); form.addEventListener("change", refreshQr); refreshQr();
  let shot = "";
  const shotIn = $("#" + idPrefix + "_shot");
  if (shotIn) shotIn.addEventListener("change", async (e) => {
    const f = e.target.files[0], prev = $("#" + idPrefix + "_shotPrev");
    if (!f) { shot = ""; prev.hidden = true; return; }
    try { shot = await resizeImage(f, 900, 0.7, 160000); prev.src = shot; prev.hidden = false; }
    catch (err) { e.target.value = ""; shot = ""; formError(form, "That file isn't a picture. Choose a screenshot image."); }
  });
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(form, "");
    const it = items(), amount = total(), m = method(), utr = ($("#" + idPrefix + "_utr").value || "").replace(/\D/g, "");
    if (adm && !(it["Admission Fees"] > 0)) { $("[data-head='Admission Fees']", form).focus(); return formError(form, "Please enter the admission fees amount."); }
    if (!(amount >= 1 && amount <= 100000)) { const f1 = $("[data-head]", form); if (f1) f1.focus(); return formError(form, "Enter the amount next to what you are paying for."); }
    if (m === "upi" && !/^\d{12}$/.test(utr)) { $("#" + idPrefix + "_utr").focus(); return formError(form, "Enter the 12-digit UTR / UPI reference number from your UPI app (see “Where do I find the UTR?”)."); }
    const pay = { uid: user.uid, name: S.me.name, studentId: S.me.studentId || "", purpose: purpose(), items: it, amount, method: m, status: "pending", createdAt: F.serverTimestamp() };
    if (form.dataset.charge) pay.chargeId = form.dataset.charge;
    if (m === "upi") { pay.utr = utr; if (shot) pay.shot = shot; }
    // a UPI payment's document id is its UTR, so the database itself refuses the same UTR twice
    const ref = m === "upi" ? F.doc(db, "payments", "upi_" + utr) : F.doc(F.collection(db, "payments"));
    try {
      await busy(form.querySelector("[type=submit]"), "Submitting…", () => onDone(pay, ref));
    } catch (e) {
      formError(form, m === "upi" && String(e.code || "").includes("permission-denied")
        ? "This UTR has already been submitted. Check the number in your UPI app, or contact us on WhatsApp if you think this is a mistake."
        : errText(e));
    }
  });
}

function feeStep() {
  const fee = feeFor(S.fees, S.me && S.me.package, "admission");
  return `${timeline("applied")}
    <div class="portal-grid">
      <section class="form-card">
        <h3>Pay the admission fee</h3>
        <p class="form-note">${fee ? `The admission fees${S.me && S.me.package ? ` for <b>${esc(S.me.package)}</b>` : ""} are <b>${money(fee)}</b>. You can pay other items (such as the first month's subscription) together.` : "Our team will tell you the admission fees if you don't know them yet."}</p>
        ${payForm("admission", "adm")}
      </section>
      ${appSummary()}
    </div>`;
}
function wireFeeForm() {
  $("#editApp").onclick = () => renderStudent("edit");
  wirePayForm("adm", "admission", async (pay, ref) => {
    const b = F.writeBatch(db);
    b.set(ref, pay);
    b.update(F.doc(db, "students", user.uid), { status: "fee_submitted", updatedAt: F.serverTimestamp() });
    await b.commit();
    toast("Payment details submitted."); await studentPortal();
  });
}
function appSummary() {
  const me = S.me;
  return `<section class="form-card summary">
      <h3>Your application</h3>
      <div class="summary-head">${safePhoto(me.photo) ? `<img src="${safePhoto(me.photo)}" alt="" class="avatar-lg">` : ""}<div><b>${esc(me.name)}</b><span>${esc(me.program)}</span><span>${esc([me.package, me.batch || "No batch preference"].filter(Boolean).join(" · "))}</span></div></div>
      <dl class="info-grid"><dt>Date of birth</dt><dd>${fmtDate(me.dob)} (age ${ageOn(me.dob)})</dd><dt>Mobile</dt><dd>${esc(me.phone)}</dd><dt>Emergency</dt><dd>${esc(me.emergency)}</dd>${me.guardian ? `<dt>Father / guardian</dt><dd>${esc(me.guardian)}</dd>` : ""}<dt>Age proof</dt><dd>${esc(me.proofType || "Not uploaded")}</dd></dl>
      <div class="cta-row"><button type="button" class="btn btn-outline btn-sm" id="editApp">Edit admission form</button><button type="button" class="btn btn-outline btn-sm" data-admform>Download admission form (PDF)</button></div>
    </section>`;
}
function waitingStep() {
  return `${timeline("fee_submitted")}
    <div class="portal-grid">
      <section class="form-card">
        <h3>Waiting for confirmation</h3>
        <p>Thank you. Our team will check your application and payment, then confirm your admission and batch. You'll see your Student ID and ID card here once it's confirmed.</p>
        <h4 class="mini-h">Your payments</h4><div id="myPayments" class="mini-list"><p class="form-note">Loading…</p></div>
        <details class="pay-details" id="repay" hidden><summary class="btn btn-coral btn-sm">Submit the payment again</summary>${payForm("admission", "adm2")}</details>
      </section>
      ${appSummary()}
    </div>`;
}
function rejectedStep() {
  return `<section class="form-card"><h3>Your application was not approved</h3>
    ${S.me.rejectReason ? `<p class="callout bad">${esc(S.me.rejectReason)}</p>` : ""}
    <p class="form-note">You can update your application and send it again, or message us on WhatsApp.</p>
    <div class="cta-row"><button class="btn btn-coral" type="button" id="reapply">Update and re-apply</button></div></section>`;
}
async function loadMyPayments() {
  const box = $("#myPayments"); if (!box) return;
  try {
    const list = (await myList("payments")).sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0));
    box.innerHTML = list.length ? list.map((p) => `<div class="mini-row"><span><b>${esc(p.purpose)}</b><small>${fmtDate(p.createdAt)} · ${p.method === "upi" ? "UPI " + esc(p.utr || "") : "Cash"}${p.billNo ? " · Bill No. " + esc(p.billNo) : ""}</small></span><span>${money(p.amount)} ${badge(p.status)}${p.status === "verified" ? ` <button type="button" class="btn btn-outline btn-sm" data-rcpt="${esc(p.id)}">Receipt</button>` : ""}</span></div>`).join("")
      : `<p class="form-note">No payments yet.</p>`;
    $$("[data-rcpt]", box).forEach((b) => (b.onclick = () => busy(b, "…", () => receiptPdf(list.find((x) => x.id === b.dataset.rcpt), S.me)).catch((e) => toast(errText(e), "error"))));
    return list;
  } catch (e) { box.innerHTML = `<p class="form-note">${esc(errText(e))}</p>`; return []; }
}

// ---------- dues the office has charged (certificate, ID card re-issue, Annual Meet…)
async function loadMyDues(pays) {
  const box = $("#myDues"); if (!box) return;
  let dues = [];
  try { dues = (await myList("charges")).filter((c) => c.status === "due").sort((a, b) => (toDate(b.at) || 0) - (toDate(a.at) || 0)); } catch (e) { box.innerHTML = ""; return; }
  const sent = new Set((pays || []).filter((x) => x.chargeId && x.status === "pending").map((x) => x.chargeId));
  box.innerHTML = dues.length ? `<div class="dues"><p class="heads-title">To pay</p>${dues.map((c) => `<div class="mini-row due-row"><span><b>${esc(Object.keys(c.items || {}).join(" + "))}</b><small>${c.note ? esc(c.note) + " · " : ""}${fmtDate(c.at)}</small></span><span>${money(c.amount)} ${sent.has(c.id) ? `<span class="badge info">Sent, being checked</span>` : `<button type="button" class="btn btn-coral btn-sm" data-paydue="${esc(c.id)}">Pay</button>`}</span></div>`).join("")}</div>` : "";
  $$("[data-paydue]", box).forEach((b) => (b.onclick = () => {
    const c = dues.find((x) => x.id === b.dataset.paydue);
    const dlg = modal(`<h3>Pay ${money(c.amount)}</h3><p class="form-note">${esc(Object.keys(c.items || {}).join(" + "))}${c.note ? " · " + esc(c.note) : ""}</p>${payForm("other", "due", { items: c.items, chargeId: c.id })}`);
    wirePayForm("due", "other", async (pay, ref) => { await F.setDoc(ref, pay); dlg.close(); toast("Payment details submitted."); const l = await loadMyPayments(); loadMyDues(l); });
  }));
}

// ---------- dashboard

// ---------- re-admission form (inactive students)
function readmitForm(me) {
  return `<form class="form-card wide adm-form" id="rdForm" novalidate>
    <div class="adm-head"><span class="adm-tag">Re-admission</span><h3>${esc(me.name)} · ${esc(me.studentId || "")}</h3><p class="form-note">Update anything that has changed. Name and date of birth stay as on your first admission form.</p></div>
    <div class="form-grid">
      <div class="field"><label for="r_program">Program</label><select id="r_program">${opts(PROGRAMS, me.program)}</select></div>
      <div class="field"><label for="r_pkg">Package *</label><select id="r_pkg">${pkgOpts(S.fees, me.package)}</select><p class="form-note" id="r_pkgFee"></p></div>
      <div class="field"><label for="r_batch">Preferred batch</label><select id="r_batch">${opts(pkgBatches(S.fees, me.package), me.batch, "No preference")}</select></div>
      <div class="field"><label for="r_phone">Mobile No. (WhatsApp) *</label><input id="r_phone" type="tel" inputmode="numeric" maxlength="14" value="${esc(me.phone || "")}"></div>
      <div class="field"><label for="r_emerg">Emergency contact No. *</label><input id="r_emerg" type="tel" inputmode="numeric" maxlength="14" value="${esc(me.emergency || "")}"></div>
      <div class="field"><label for="r_guardian">Father's / Guardian name</label><input id="r_guardian" maxlength="80" value="${esc(me.guardian || "")}"></div>
      <div class="field"><label for="r_occ">Parents' occupation</label><input id="r_occ" maxlength="80" value="${esc(me.occupation || "")}"></div>
      <div class="field full"><label for="r_addr">Postal address</label><textarea id="r_addr" class="caps" rows="2" maxlength="300">${esc(me.address || "")}</textarea></div>
      <div class="field"><label for="r_height">Height (cm)</label><input id="r_height" inputmode="decimal" maxlength="10" value="${esc(me.height || "")}"></div>
      <div class="field"><label for="r_weight">Weight (kg)</label><input id="r_weight" inputmode="decimal" maxlength="10" value="${esc(me.weight || "")}"></div>
      <div class="field full check"><label><input type="checkbox" id="r_consent"> <span>I confirm these details and accept the declaration of the admission form again. *</span></label></div>
    </div>
    <div class="cta-row"><button class="btn btn-coral" type="submit">Send re-admission request</button><button type="button" class="btn btn-outline" id="rdCancel">Cancel</button></div></form>`;
}
function wireReadmit() {
  const f = $("#rdForm"); if (!f) return;
  $("#rdCancel").onclick = () => renderStudent();
  const syncPkg = () => wirePkgBatch($("#r_pkg"), $("#r_batch"), $("#r_pkgFee"), S.fees);
  $("#r_pkg").onchange = syncPkg; syncPkg();
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(f, "");
    const v = (id) => $(id).value.trim();
    const d = { phone: normPhone(v("#r_phone")), emergency: normPhone(v("#r_emerg")), guardian: v("#r_guardian"), occupation: v("#r_occ"), address: v("#r_addr").toUpperCase(),
      height: v("#r_height"), weight: v("#r_weight"), readmitProgram: v("#r_program"), readmitPackage: v("#r_pkg"), readmitBatch: v("#r_batch"), consent: true, status: "readmit", readmitAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() };
    if (!/^[6-9]\d{9}$/.test(d.phone)) { $("#r_phone").focus(); return formError(f, "Please enter a valid 10-digit mobile number."); }
    if (!/^[6-9]\d{9}$/.test(d.emergency)) { $("#r_emerg").focus(); return formError(f, "Please enter a valid emergency contact number."); }
    if (!d.readmitPackage) { $("#r_pkg").focus(); return formError(f, "Please choose the package."); }
    if (!$("#r_consent").checked) return formError(f, "Please confirm your details and accept the declaration.");
    try { await busy(f.querySelector("[type=submit]"), "Sending…", () => F.updateDoc(F.doc(db, "students", user.uid), d)); toast("Re-admission request sent."); await studentPortal(); }
    catch (e) { formError(f, String(e.code || "").includes("permission-denied") ? "Re-admissions are closed right now. Please contact the office." : errText(e)); }
  });
}

function dashboard() {
  const me = S.me;
  return `
    ${me.status === "inactive" && S.portal.admissionsOpen ? `<section class="form-card wide readmit-cta"><div><h3>Come back for ${sessionOpen(S.session) ? esc(S.session.name) : "the new session"}</h3><p class="form-note">Re-admission keeps your Student ID (${esc(me.studentId || "")}), attendance history and certificates. Check your details, choose a batch and send the request.</p></div><button type="button" class="btn btn-coral" id="readmitGo">Apply for re-admission</button></section>` : ""}
    ${me.status === "readmit" ? `<section class="form-card wide readmit-cta"><div><h3>Re-admission requested</h3><p class="form-note">Sent ${fmtDate(me.readmitAt)} · ${esc(me.readmitProgram || me.program)} · ${esc([me.readmitPackage, me.readmitBatch || "any batch"].filter(Boolean).join(", "))}. Pay the re-admission fee below (Pay a fee → Admission Fees); the office will confirm.</p></div><button type="button" class="btn btn-outline btn-sm" id="readmitCancel">Cancel request</button></section>` : ""}
    ${me.status === "inactive" ? `<p class="callout warn">Your membership is inactive${me.session && S.session && me.session !== S.session.id ? " (your last session has ended)" : ""}. ${sessionOpen(S.session) ? `<b>${esc(S.session.name)}</b> is open (${monthSpan(S.session.start, S.session.end)}). Contact the office or pay the subscription below to renew.` : "Contact the office to renew when the next session opens."}</p>` : ""}
    ${me.status === "active" ? `<div class="push-row">${pushButton()}</div>` : ""}
    ${me.status === "active" && S.session ? `<p class="session-chip"><span>${esc(S.session.name)}</span> ${monthSpan(S.session.start, S.session.end)} · membership valid till ${fmtDate(me.validTill)}</p>` : ""}
    ${me.dob && me.dob.slice(5) === istDay().slice(5) ? `<div class="bday" role="status"><span class="bday-cake" aria-hidden="true">🎂</span><div><b>Happy birthday, ${esc(String(me.name).split(/\s+/)[0].charAt(0) + String(me.name).split(/\s+/)[0].slice(1).toLowerCase())}!</b><p>Everyone at Dreamer Swimming Foundation wishes you a wonderful year in the water.</p></div><span class="confetti" aria-hidden="true">${"<i></i>".repeat(14)}</span></div>` : ""}
    <nav class="jump" aria-label="Sections"><a href="#d-today">Today</a><a href="#d-att">Attendance</a><a href="#d-progress">Progress</a><a href="#d-notices">Notices</a><a href="#d-certs">Certificates</a><a href="#payments">Payments</a><a href="#d-profile">My profile</a><a href="#d-privacy">My data</a></nav>
    <section class="id-hero">
      <div class="id-person">${safePhoto(me.photo) ? `<img src="${safePhoto(me.photo)}" alt="" class="avatar-lg">` : ""}
        <div><p class="eyebrow">Student ID</p><h2>${esc(me.studentId || "—")}</h2><p><b>${esc(me.name)}</b> · ${esc(me.program)}</p><p class="form-note">${esc([me.package, me.batch || "Batch to be assigned"].filter(Boolean).join(" · "))} · Valid till ${fmtDate(me.validTill)}</p>${me.status === "active" ? `<p class="form-note">${me.batchReq ? `Asked to move to <b>${esc(me.batchReq)}</b> · waiting for the office · ` : ""}<button type="button" class="btn-link" id="batchReq">${me.batchReq ? "Change or cancel request" : "Change batch time"}</button></p>` : ""}</div></div>
      <div class="id-card-wrap"><canvas id="idCanvas" width="1232" height="963" class="id-canvas" aria-label="Your membership card (student ID)"></canvas>
        <div class="cta-row"><button class="btn btn-solid btn-sm" id="idDl" type="button">Download membership card</button><button class="btn btn-outline btn-sm" id="idPrint" type="button">Print</button></div></div>
    </section>
    <div class="portal-grid">
      <section class="form-card" id="d-today"><h3>Today's check-in</h3><div id="todayBox"><p class="form-note">Loading…</p></div><div id="nextBatch" class="next-batch" hidden></div></section>
      <section class="form-card" id="d-notices"><h3>Notice board</h3><div id="noticeBox" class="mini-list"><p class="form-note">Loading…</p></div><a class="lane-link" href="notices">All notices <span aria-hidden="true">→</span></a></section>
    </div>
    <section class="form-card wide" id="d-att"><div class="sec-head"><h3>Attendance</h3><div class="cal-nav"><button type="button" class="btn btn-outline btn-sm" id="calPrev" aria-label="Previous month">‹</button><b id="calLabel"></b><button type="button" class="btn btn-outline btn-sm" id="calNext" aria-label="Next month">›</button></div></div>
      <div class="streak-row" id="streakRow"></div>
      <div class="att-wrap"><div id="calendar" class="calendar"></div><div><p class="att-stat"><b id="attCount">0</b> days this month</p><div id="attList"></div></div></div>
      <h4 class="mini-h">Badges</h4><div class="badges" id="badgeRow"></div></section>
    <section class="form-card wide progress-card" id="d-progress" aria-live="polite"><p class="form-note">Loading…</p></section>
    <div class="portal-grid">
      <section class="form-card" id="d-certs"><h3>Certificates</h3><div id="certBox" class="mini-list"><p class="form-note">Loading…</p></div></section>
      <section class="form-card" id="payments"><h3>Payments</h3><div id="myDues"></div><div id="myPayments" class="mini-list"><p class="form-note">Loading…</p></div>
        <details class="pay-details"><summary class="btn btn-coral btn-sm">Pay a fee</summary>${payForm("other", "fee")}</details></section>
    </div>
    <section class="form-card wide" id="d-profile"><div class="sec-head"><h3>My profile</h3><span class="toolbar"><button type="button" class="btn btn-outline btn-sm" data-admform>Admission form (PDF)</button><button type="button" class="btn btn-outline btn-sm" id="profEdit">Edit details</button></span></div>
      <div id="profBox">${profileView(me)}</div></section>
    <section class="form-card wide" id="d-privacy"><h3>My data &amp; privacy</h3>
      <p class="form-note">Download a PDF of everything we hold about you, or ask us to delete it. See the <a href="privacy">Privacy policy</a>.</p>
      ${me.deleteRequested ? `<p class="callout warn">You asked us to delete your data on ${fmtDate(me.deleteRequestedAt)}. Our team will contact you and complete it within 30 days.</p>` : ""}
      <div class="cta-row"><button type="button" class="btn btn-outline btn-sm" id="myData">Download my data (PDF)</button>${me.deleteRequested ? "" : `<button type="button" class="btn btn-outline btn-sm danger" id="delReq">Request deletion</button>`}</div></section>`;
}

async function wireDashboard() {
  if ($("#batchReq")) $("#batchReq").onclick = () => batchReqDialog(S.me, () => renderStudent());
  if ($("#readmitGo")) $("#readmitGo").onclick = () => renderStudent("readmit");
  wirePushButtons();
  if ($("#readmitCancel")) $("#readmitCancel").onclick = (ev) => busy(ev.currentTarget, "…", () => F.updateDoc(F.doc(db, "students", user.uid), { status: "inactive", updatedAt: F.serverTimestamp() })).then(() => studentPortal()).catch((e) => toast(errText(e), "error"));
  const me = S.me;
  const logo = await loadImage("assets/dsf-logo.png").catch(() => null);
  const photo = safePhoto(me.photo) ? await loadImage(me.photo).catch(() => null) : null;
  drawIdCard($("#idCanvas"), me, logo, photo);
  $("#idDl").onclick = () => $("#idCanvas").toBlob((b) => download((me.studentId || "student-id") + ".png", b), "image/png");
  $("#idPrint").onclick = () => printImage($("#idCanvas").toDataURL("image/png"), me.studentId, ID_PRINT);
  wirePayForm("fee", "other", async (pay, ref) => { await F.setDoc(ref, pay); toast("Payment details submitted."); $(".pay-details").open = false; loadMyPayments(); });
  loadMyPayments().then(loadMyDues);
  mountProgress(me);

  // attendance
  let att = [];
  try { att = await myList("attendance"); } catch (e) { $("#attList").innerHTML = `<p class="form-note">${esc(errText(e))}</p>`; }
  const days = new Map(att.map((a) => [a.day, a]));
  const today = days.get(istDay());
  $("#todayBox").innerHTML = today
    ? `<p class="checked"><span aria-hidden="true">✓</span> Checked in at ${fmtTime(today.at)}</p>`
    : me.status === "active"
      ? `<p>At the pool, scan the <b>check-in QR code</b> shown on the trainer's screen. Allow camera and location when asked.</p><div class="cta-row"><button type="button" class="btn btn-coral" id="scanBtn">Scan QR to mark present</button></div><p class="form-note">Report 10 minutes before your batch for free-hand exercise.</p>`
      : `<p class="form-note">Check-in is available for active students.</p>`;
  let month = istDay().slice(0, 7);
  const draw = () => {
    const [y, m] = month.split("-").map(Number), first = new Date(Date.UTC(y, m - 1, 1)), n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    $("#calLabel").textContent = first.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
    let h = ["M", "T", "W", "T", "F", "S", "S"].map((d) => `<span class="cal-h">${d}</span>`).join("");
    for (let i = 0; i < (first.getUTCDay() + 6) % 7; i++) h += `<span></span>`;
    let count = 0;
    for (let d = 1; d <= n; d++) {
      const key = `${month}-${pad(d, 2)}`, hit = days.has(key); if (hit) count++;
      h += `<span class="cal-d${hit ? " hit" : ""}${key === istDay() ? " today" : ""}" ${hit ? `title="Present, ${esc(fmtTime(days.get(key).at))}"` : ""}>${d}</span>`;
    }
    $("#calendar").innerHTML = h; $("#attCount").textContent = count;
    const list = att.filter((a) => a.day.startsWith(month)).sort((a, b) => b.day.localeCompare(a.day));
    $("#attList").innerHTML = list.length ? attTable(list, false) : `<p class="form-note">No attendance this month.</p>`;
  };
  const shift = (k) => { const [y, m] = month.split("-").map(Number), d = new Date(Date.UTC(y, m - 1 + k, 1)); month = d.toISOString().slice(0, 7); draw(); };
  renderStreaks(att);
  if ($("#scanBtn")) $("#scanBtn").onclick = openScanner;
  if (me.status === "active") nextBatchBox(me.batch);
  $("#calPrev").onclick = () => shift(-1); $("#calNext").onclick = () => shift(1); draw();

  // notices
  const notes = await noticesList(5);
  $("#noticeBox").innerHTML = notes.length ? notes.map((n) => `<div class="mini-row notice-mini${n.important ? " imp" : ""}"><span><b>${esc(n.title)}</b><small>${fmtDate(n.createdAt)}</small></span></div>`).join("") : `<p class="form-note">No notices right now.</p>`;

  // certificates
  let certs = [];
  try { certs = (await myList("certificates")).filter((c) => c.status === "valid").sort((a, b) => b.issuedOn.localeCompare(a.issuedOn)); } catch (e) { /* shown below */ }
  $("#certBox").innerHTML = certs.length ? certs.map((c, i) => `<div class="mini-row"><span><b>${esc(c.title)}</b><small>${esc(c.heading)} · ${fmtDate(c.issuedOn)} · ${esc(c.id)}</small></span><button type="button" class="btn btn-outline btn-sm" data-cert="${i}">Download</button></div>`).join("") : `<p class="form-note">Certificates issued to you will appear here.</p>`;
  $$("[data-cert]").forEach((b) => (b.onclick = () => downloadCertificate(certs[+b.dataset.cert])));

  // privacy
  $("#myData").onclick = async (ev) => {
    try {
      await busy(ev.currentTarget, "Preparing PDF…", async () => {
        const pay = await myList("payments").catch(() => []);
        const allCerts = await myList("certificates").catch(() => []);
        const skills = await F.getDoc(F.doc(db, "skills", user.uid)).then((d) => (d.exists() ? d.data().done || {} : {})).catch(() => ({}));
        const trial = await F.getDoc(F.doc(db, "trials", user.uid)).then((d) => (d.exists() ? d.data() : null)).catch(() => null);
        await myDataPdf(me, att, pay, allCerts, skills, trial);
      });
    } catch (e) { toast(e.message === "pdf-lib" ? "Couldn't load the PDF maker. Check your internet and try again." : errText(e), "error"); }
  };
  $("#profEdit").onclick = () => editMyProfile();
  if ($("#delReq")) $("#delReq").onclick = async (ev) => {
    const b = ev.currentTarget;
    if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Tap again to confirm"; return; }
    try { await F.updateDoc(F.doc(db, "students", user.uid), { deleteRequested: true, deleteRequestedAt: F.serverTimestamp() }); toast("Deletion requested."); await studentPortal(); }
    catch (e) { toast(errText(e), "error"); }
  };
  if (location.hash) { const t = $(location.hash); if (t) t.scrollIntoView(); }
}


// ---------- student profile (view + self edit)
function profileView(me) {
  const row = (k, v) => `<dt>${k}</dt><dd>${esc(v || "—")}</dd>`;
  return `<dl class="info-grid">${row("Name", me.name)}<dt>Date of birth</dt><dd>${fmtDate(me.dob)} (age ${ageOn(me.dob)})</dd>${row("Sex", me.gender)}${row("Program", me.program)}${row("Package", me.package)}${row("Batch", me.batch)}${row("Novice / Swimmer", me.level)}
    ${row("Father / guardian", me.guardian)}${row("Mother", me.mother)}${row("Parents' occupation", me.occupation)}${row("Mobile", me.phone)}${row("Emergency", me.emergency)}
    ${row("Postal address", me.address)}${row("P.O. / P.S.", [me.po, me.ps].filter(Boolean).join(" / "))}${row("Dist. / Pin", [me.dist, me.pin].filter(Boolean).join(" - "))}
    ${row("Height / Weight", [me.height && me.height + " cm", me.weight && me.weight + " kg"].filter(Boolean).join(" / "))}${row("Blood group", me.blood)}${row("Age proof", me.proofType)}${row("Email", me.email || user.email)}</dl>
    <p class="form-note">To change your name, date of birth, program, package or batch, contact the office.</p>`;
}
function editMyProfile() {
  const me = S.me; let photo = safePhoto(me.photo);
  const dlg = modal(`<h3>Edit my details</h3><form id="myProf" class="form-grid" novalidate>
    <div class="field"><label for="m_phone">Phone (WhatsApp) *</label><input id="m_phone" type="tel" inputmode="numeric" maxlength="14" value="${esc(me.phone)}"></div>
    <div class="field"><label for="m_emerg">Emergency contact *</label><input id="m_emerg" type="tel" inputmode="numeric" maxlength="14" value="${esc(me.emergency)}"></div>
    <div class="field"><label for="m_guardian">Parent / guardian</label><input id="m_guardian" maxlength="80" value="${esc(me.guardian || "")}"></div>
    <div class="field"><label for="m_blood">Blood group</label><select id="m_blood">${opts(BLOOD, me.blood, "Select")}</select></div>
    <div class="field full"><label for="m_addr">Address</label><textarea id="m_addr" rows="2" maxlength="300">${esc(me.address || "")}</textarea></div>
    <div class="field full"><label for="m_photo">Photo</label><div class="photo-row"><img id="m_prev" class="photo-prev" alt="" ${photo ? `src="${photo}"` : "hidden"}><input id="m_photo" type="file" accept="image/*"></div></div>
    <div class="cta-row full"><button class="btn btn-coral" type="submit">Save details</button></div></form>`);
  const f = $("#myProf", dlg);
  $("#m_photo", dlg).onchange = async (e) => { try { photo = await compressPhoto(e.target.files[0]); $("#m_prev", dlg).src = photo; $("#m_prev", dlg).hidden = false; } catch (err) { e.target.value = ""; formError(f, err.message); } };
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(f, "");
    const d = { phone: normPhone($("#m_phone", dlg).value), emergency: normPhone($("#m_emerg", dlg).value), guardian: $("#m_guardian", dlg).value.trim(),
      blood: $("#m_blood", dlg).value, address: $("#m_addr", dlg).value.trim(), photo };
    if (!/^[6-9]\d{9}$/.test(d.phone)) return formError(f, "Please enter a valid 10-digit mobile number.");
    if (!/^[6-9]\d{9}$/.test(d.emergency)) return formError(f, "Please enter a valid 10-digit emergency contact number.");
    if (ageOn(me.dob) < 18 && d.guardian.length < 2) return formError(f, "Please enter the parent or guardian's name.");
    if (!photo) return formError(f, "Please add a photo.");
    try {
      await busy(f.querySelector("[type=submit]"), "Saving…", () => F.updateDoc(F.doc(db, "students", user.uid), Object.assign({ updatedAt: F.serverTimestamp() }, d)));
      dlg.close(); toast("Details saved."); await studentPortal(); location.hash = "#d-profile";
    } catch (e) { formError(f, errText(e)); }
  });
}


// =====================================================================
//  PRINTED FORMS (same layout as the BDSF paper admission form and bill book)
// =====================================================================
async function pdfKit() { if (!window.jspdf) await loadScript(JSPDF_URL); return window.jspdf.jsPDF; }
const pdfTxt = (v) => String(v == null ? "" : v).replace(/₹/g, "Rs. ").replace(/\s*·\s*/g, ", ").replace(/[–—−]/g, "-").replace(/[^\x20-\x7E]/g, "").trim();
function pdfDots(doc, x1, x2, y) {
  doc.setLineDashPattern([0.4, 1.6], 0); doc.setLineWidth(0.8); doc.setLineCap("round");
  doc.line(x1, y + 1.6, x2, y + 1.6); doc.setLineDashPattern([], 0); doc.setLineCap("butt");
}
// label, dotted leader to x2, and the filled-in value written over the dots in "ink"
function pdfField(doc, label, x, y, x2, value, o = {}) {
  doc.setFont("helvetica", "normal"); doc.setFontSize(o.size || 9.4); doc.setTextColor(25, 25, 25);
  if (label) doc.text(label, x, y);
  const start = x + (label ? doc.getTextWidth(label) + 2 : 0);
  pdfDots(doc, start, x2, y);
  const v = pdfTxt(value); if (!v) return;
  doc.setFont("helvetica", "bold"); doc.setTextColor(16, 42, 120);
  let fs = o.size || 9.4; doc.setFontSize(fs);
  while (doc.getTextWidth(v) > x2 - start - 6 && fs > 5.5) { fs -= 0.3; doc.setFontSize(fs); }
  doc.text(v, start + 4, y - 1); doc.setTextColor(25, 25, 25);
}
function pdfTitle(doc, x1, x2, y) {
  doc.setFont("times", "bold"); doc.setFontSize(20);
  doc.setFontSize(20 * (x2 - x1) / doc.getTextWidth(ORG.name)); doc.text(ORG.name, x1, y);
}
async function pdfLogo(doc, x, y, w, h, lw = 0.9) {
  const logo = await imgToDataUrl("assets/dsf-logo.png").catch(() => null);
  doc.setDrawColor(40, 40, 40); doc.setLineWidth(lw); doc.rect(x, y, w, h);
  if (logo) { const lh = h - 4, lw = Math.min(w - 4, lh * 240 / 145); doc.addImage(logo, "PNG", x + (w - lw) / 2, y + 2, lw, lh); }
}
// Office letterhead used on letters, the blank letterhead and the data report (A4 portrait). Returns the y below the rules.
async function pdfLetterhead(doc, k = 1) {
  const K = [25, 25, 25], INK = [16, 42, 120], L = 56 * k, R = 539 * k, C = 297.6 * k;
  await pdfLogo(doc, L, 40 * k, 74 * k, 45 * k, 0.9 * k);
  doc.setTextColor(...K); pdfTitle(doc, L + 88 * k, R, 62 * k);
  doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.text(ORG.aff, (L + 88 * k + R) / 2, 76 * k, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.6); doc.text(`${ORG.addr1}, ${ORG.addr2}`, C, 100 * k, { align: "center" });
  doc.setFont("helvetica", "bold"); doc.setFontSize(8.2); doc.text(ORG.cin, C, 112 * k, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.8); doc.text(ORG.contact + "   |   Phone: +91 87772 92030", C, 123 * k, { align: "center" });
  doc.setDrawColor(...INK); doc.setLineWidth(1.6 * k); doc.line(L, 132 * k, R, 132 * k); doc.setLineWidth(0.5 * k); doc.line(L, 135 * k, R, 135 * k);
  doc.setTextColor(...K); doc.setDrawColor(...K);
  return 135 * k;
}
// thin navy rule and contact line at the foot of the page (letterhead pages)
function pdfLetterFoot(doc, k = 1) {
  const INK = [16, 42, 120];
  doc.setDrawColor(...INK); doc.setLineWidth(0.5 * k); doc.line(56 * k, 800 * k, 539 * k, 800 * k);
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.4); doc.setTextColor(90, 90, 90);
  doc.text(`${ORG.web}   |   ${ORG.mail}   |   +91 87772 92030 / 94328 40524`, 297.6 * k, 812 * k, { align: "center" });
  doc.setTextColor(25, 25, 25);
}
async function blankLetterheadPdf() {
  const J = await pdfKit(), doc = new J({ unit: "pt", format: "a4" });
  await pdfLetterhead(doc); pdfLetterFoot(doc);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(25, 25, 25);
  doc.text("Ref. No.: ____________________", 56, 160); doc.text("Date: ________________", 539, 160, { align: "right" });
  doc.save("dsf-letterhead.pdf");
}
const serialOf = (sid) => (/-(\d+)$/.exec(sid || "") || [])[1] ? String(+/-(\d+)$/.exec(sid)[1]) : "";
function admissionBill(pays) {
  const p = (pays || []).filter((x) => isAdmissionPay(x) && x.status === "verified").sort((a, b) => (a.billNo || 0) - (b.billNo || 0))[0];
  return { billNo: p && p.billNo ? p.billNo : "" };
}

async function admissionFormPdf(st, opt = {}) {
  const J = await pdfKit();
  const doc = new J({ unit: "pt", format: [457.8, 792] });
  const L = 18, R = 440, K = [25, 25, 25];
  doc.setTextColor(...K); doc.setDrawColor(...K);
  // top line: No. · ADMISSION FORM
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.text("No.", L, 36);
  const no = serialOf(st.studentId);
  if (no) { doc.setFont("helvetica", "bold"); doc.setFontSize(14); doc.setTextColor(16, 42, 120); doc.text(no, 46, 47); doc.setTextColor(...K); }
  doc.setLineWidth(0.9); doc.roundedRect(180, 29, 98, 14.5, 3, 3);
  doc.setFont("helvetica", "bold"); doc.setFontSize(8.8); doc.text("ADMISSION FORM", 229, 39.5, { align: "center" });
  await pdfLogo(doc, 21, 56, 48, 29);
  pdfTitle(doc, 80, 419, 73);
  doc.setFont("helvetica", "bold"); doc.setFontSize(7.4); doc.text(ORG.aff, 249, 85, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.1); doc.text(ORG.addr1, 249, 99, { align: "center" }); doc.text(ORG.addr2, 249, 109, { align: "center" });
  doc.setFont("helvetica", "bold"); doc.text(ORG.cin, 249, 120, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.text(ORG.contact, 185, 133, { align: "center" });
  // photo box
  doc.setLineWidth(0.9); doc.rect(360, 124, 67, 73.5);
  const ph = safePhoto(st.photo);
  if (ph) { const h = 70.5, w = h * 0.8; doc.addImage(ph, "JPEG", 360 + (67 - w) / 2, 125.5, w, h); }
  else { doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.text("Attached Photo", 378, 180, { angle: 45 }); }
  // details
  const addr = doc.splitTextToSize(pdfTxt(st.address).toUpperCase(), 250);
  const age = st.dob ? ageOn(st.dob) : "";
  pdfField(doc, "Name of Applicant (Block Letter)", L, 228, R, pdfTxt(st.name).toUpperCase());
  pdfField(doc, "Father's / Guardian Name", L, 246.5, R, st.guardian);
  pdfField(doc, "Mother's Name", L, 264, R, st.mother);
  pdfField(doc, "Postal Address (Block Letter)", L, 282, R, addr[0] || "");
  pdfField(doc, "", L, 300, R, addr.slice(1).join(" "));
  pdfField(doc, "P.O.-", L, 318, 171, st.po); pdfField(doc, "P.S.-", 175, 318, 318, st.ps); pdfField(doc, "Dist.", 322, 318, R, st.dist);
  pdfField(doc, "Pin Code", L, 335, 171, st.pin); pdfField(doc, "Mobile No.", 175, 335, R, st.phone);
  pdfField(doc, "Date of Birth", L, 352, 262, st.dob ? fmtDate(st.dob) : ""); pdfField(doc, "Age", 266, 352, R, age === "" || isNaN(age) ? "" : age + " years");
  pdfField(doc, "Sex (M/F)", L, 369.5, 137, st.gender ? st.gender[0] : ""); pdfField(doc, "Height", 142.5, 369.5, 224, st.height ? st.height + " cm" : "");
  pdfField(doc, "Weight", 229, 369.5, 312, st.weight ? st.weight + " kg" : ""); pdfField(doc, "Blood Group", 316.5, 369.5, R, st.blood ? st.blood.replace("−", "-") : "");
  pdfField(doc, "Novice / Swimmer", L, 387.5, 239, st.level); pdfField(doc, "Parents Occupation", 243, 387.5, R, st.occupation);
  doc.setLineWidth(0.9); doc.line(L, 403.5, R, 403.5);
  // declaration
  doc.setLineWidth(1); doc.rect(180.5, 409, 97.5, 14);
  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setCharSpace(1); doc.text("DECLARATION", 229.2, 419.4, { align: "center" }); doc.setCharSpace(0);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5);
  doc.text("                I here by affirm that the details given above by me are true and I am joinning the swimming class on my own desire. I also confirm that I will not hold either the institution / teacher / trainer or fellow students responsible for any untoward mishap / loss / damage or accident that may occur to me during the course of my training. I agree to abide by the rules & regulation of the Club.",
    L + 8, 438, { maxWidth: R - L - 8, align: "justify", lineHeightFactor: 1.55 });
  doc.setLineWidth(1); doc.rect(39, 492, 381, 31);
  doc.setFont("helvetica", "bold"); doc.setFontSize(7.6);
  doc.text("N.B. : 1. AT ANY CIRCUMSTANCES THE ADMISSION FEES ARE NON-REFUNDABLE.", 46, 504);
  doc.text("2. IF ANY KIND OF DISEASE INFORM US MANDATORY.", 69, 516);
  // signatures (accepted online)
  doc.setLineWidth(0.7); doc.line(39, 558, 167, 558); doc.line(294, 558, 420, 558);
  doc.setFont("helvetica", "italic"); doc.setFontSize(9.2); doc.text("Signature of Applicant", 103, 571, { align: "center" }); doc.text("Signature of Guardian", 357, 571, { align: "center" });
  doc.setFontSize(7.2); doc.setTextColor(16, 42, 120);
  const on = fmtDate(st.updatedAt || st.createdAt);
  if (st.consent) doc.text(`Accepted online · ${on}`, 103, 553, { align: "center" });
  if (st.guardianConsent) doc.text(`${pdfTxt(st.guardian)} · accepted online`, 357, 553, { align: "center" });
  doc.setTextColor(...K);
  doc.setLineDashPattern([4, 3], 0); doc.setLineWidth(0.8); doc.line(L, 594, R, 594); doc.setLineDashPattern([], 0);
  // office use
  doc.setFont("helvetica", "bold"); doc.setFontSize(9.6); doc.setCharSpace(0.4); doc.text("FOR OFFICE USE ONLY", 229, 616, { align: "center" }); doc.setCharSpace(0);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.4);
  doc.text("1. Novice", L, 662.5); doc.text("/ Swimmer", L + 61, 662.5);
  if (st.status === "active" && st.level) {
    doc.setDrawColor(16, 42, 120); doc.setLineWidth(0.9);
    const w1 = doc.getTextWidth("1. "), wn = doc.getTextWidth("Novice"), ws = doc.getTextWidth("Swimmer");
    if (st.level === "Novice") doc.ellipse(L + w1 + wn / 2 + 1, 659, wn / 2 + 2.5, 8); else doc.ellipse(L + 61 + doc.getTextWidth("/ ") + ws / 2, 659, ws / 2 + 3, 8);
    doc.setDrawColor(...K);
  }
  const act = st.status === "active";
  pdfField(doc, "2. Time / Day", 263, 662.5, 435, act ? [st.package, st.batch].filter(Boolean).join(", ") : "");
  pdfField(doc, "3. Membership No.", L, 688, 191, act ? st.studentId : ""); pdfField(doc, "4. Bill No.", 263, 688, 435, act ? opt.billNo : "");
  pdfField(doc, "5. Date", L, 715, 191, act && st.approvedAt ? fmtDate(st.approvedAt) : ""); pdfField(doc, "6. Renewal Date", 263, 715, 435, act && st.validTill ? fmtDate(st.validTill) : "");
  doc.setDrawColor(0, 0, 0); doc.setTextColor(0, 0, 0);
  doc.setLineWidth(0.7); doc.line(41, 757, 166, 757); doc.line(294, 757, 420, 757);
  doc.setFont("helvetica", "italic"); doc.setFontSize(9.2); doc.text("Office in Charge", 103, 768, { align: "center" }); doc.text("Director", 357, 768, { align: "center" });
  doc.setDrawColor(...K); doc.setTextColor(...K);
  doc.setFont("helvetica", "normal"); doc.setFontSize(6); doc.setTextColor(120, 120, 120);
  doc.text(`Submitted online${st.email ? " by " + pdfTxt(st.email) : ""} · Age proof: ${pdfTxt(st.proofType || "-")}`, 229, 784, { align: "center" });
  doc.save(`admission-form-${st.studentId || pdfTxt(st.name).replace(/\s+/g, "-") || "dsf"}.pdf`);
}

async function receiptPdf(p, st) {
  if (!p) return;
  const J = await pdfKit();
  const doc = new J({ unit: "pt", format: [612, 374], orientation: "landscape" });
  const K = [25, 25, 25], INK = [16, 42, 120];
  doc.setTextColor(...K); doc.setDrawColor(...K);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.text("No.", 31, 33);
  if (p.billNo) { doc.setFont("helvetica", "bold"); doc.setFontSize(18); doc.setTextColor(...INK); doc.text(String(p.billNo), 52, 34); doc.setTextColor(...K); }
  doc.setFont("helvetica", "bold"); doc.setFontSize(11.5); doc.text("BILL BOOK", 321, 37, { align: "center" });
  const bw = doc.getTextWidth("BILL BOOK"); doc.setLineWidth(0.8); doc.line(321 - bw / 2, 39.5, 321 + bw / 2, 39.5);
  pdfField(doc, "Date", 438, 31, 579, fmtDate(p.verifiedAt || p.createdAt), { size: 9.8 });
  await pdfLogo(doc, 36, 46, 69, 38);
  pdfTitle(doc, 143, 537, 67);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.2); doc.text(ORG.addr1, 339, 84, { align: "center" }); doc.text(ORG.addr2, 339, 99.5, { align: "center" });
  doc.setFont("helvetica", "bold"); doc.text(ORG.cin, 339, 114, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.2); doc.text(ORG.contact, 339, 127, { align: "center" });
  const s = st || {};
  const address = [s.address, s.po && "P.O. " + s.po, s.ps && "P.S. " + s.ps, s.dist, s.pin].filter(Boolean).join(", ");
  pdfField(doc, "Name", 46, 148, 579, pdfTxt(s.name || p.name).toUpperCase() + (p.studentId ? `  (${p.studentId})` : ""), { size: 10 });
  pdfField(doc, "Address", 46, 173, 579, address.toUpperCase(), { size: 10 });
  // table
  doc.setLineWidth(0.9); doc.rect(46, 181, 533, 138);
  doc.line(484, 181, 484, 319); doc.line(556, 181, 556, 319); doc.line(484, 199, 579, 199);
  if (Object.keys(payItems(p)).every((h) => BILL_HEADS.includes(h))) doc.line(484, 296.5, 579, 296.5);
  doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); doc.text("Rs.", 520, 194, { align: "center" }); doc.text("P.", 567.5, 194, { align: "center" });
  // the seven printed bill-book heads, then any office charge on this receipt (rows get closer when there are more)
  const items = payItems(p), rowsH = BILL_HEADS.concat(Object.keys(items).filter((h) => !BILL_HEADS.includes(h) && items[h] > 0));
  const step = Math.min(16.33, 116 / rowsH.length), fs = rowsH.length > 7 ? Math.max(7.4, 9.6 - (rowsH.length - 7) * 0.5) : 9.6;
  rowsH.forEach((h, i) => {
    const y = 209.5 + i * step;
    doc.setFont("helvetica", "normal"); doc.setFontSize(fs); doc.setTextColor(...K); doc.text(h, 53, y);
    pdfDots(doc, 53 + doc.getTextWidth(h) + 2, 481, y);
    const v = items[h];
    if (v > 0) { doc.setFont("helvetica", "bold"); doc.setFontSize(fs + 0.4); doc.setTextColor(...INK); doc.text(Number(v).toLocaleString("en-IN"), 550, y, { align: "right" }); doc.text("00", 567.5, y, { align: "center" }); }
  });
  doc.setTextColor(...K);
  doc.setDrawColor(0, 0, 0); doc.setTextColor(0, 0, 0);
  doc.setLineWidth(0.7); doc.line(63, 337, 173, 337); doc.line(458, 337, 563, 337);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.text("Director", 118, 349, { align: "center" }); doc.text("Collector", 510, 349, { align: "center" });
  if (p.verifierName || p.verifiedBy) { doc.setFont("helvetica", "italic"); doc.setFontSize(8); doc.setTextColor(...INK); doc.text(pdfTxt(p.verifierName || p.verifiedBy), 510, 332, { align: "center" }); }
  doc.setFont("helvetica", "normal"); doc.setFontSize(6.8); doc.setTextColor(110, 110, 110);
  doc.text(`Total Rs. ${Number(p.amount || 0).toLocaleString("en-IN")}.00 · Paid by ${p.method === "upi" ? "UPI, UTR " + (p.utr || "") : "cash"} on ${fmtDate(p.createdAt)} · Verified ${fmtDate(p.verifiedAt)} · Computer-generated receipt`, 306, 366, { align: "center" });
  if (p.status === "void") {
    doc.setTextColor(200, 40, 40); doc.setFont("helvetica", "bold"); doc.setFontSize(54);
    doc.text("CANCELLED", 306, 250, { align: "center", angle: 18 });
    doc.setFontSize(9); doc.text(`Reason: ${pdfTxt(p.voidReason || "")}`, 306, 357, { align: "center" });
  }
  doc.save(`receipt-${p.billNo || p.id}${p.status === "void" ? "-cancelled" : ""}.pdf`);
}

async function qrPosterPdf(url) {
  const J = await pdfKit();
  const doc = new J({ unit: "mm", format: "a4" });
  await pdfLogo(doc, 85, 14, 40, 24);
  doc.setTextColor(25, 25, 25); pdfTitle(doc, 25, 185, 52);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.text(ORG.addr1 + ", " + ORG.addr2, 105, 60, { align: "center" });
  doc.setFontSize(9); doc.text(ORG.contact, 105, 66, { align: "center" });
  doc.setFont("helvetica", "bold"); doc.setFontSize(26); doc.text("SCAN FOR ATTENDANCE", 105, 80, { align: "center" });
  const q = window.qrcode(0, "M"); q.addData(url); q.make();
  const n = q.getModuleCount(), size = 130, cell = size / (n + 8), x0 = 105 - size / 2, y0 = 90;
  doc.setFillColor(255, 255, 255); doc.rect(x0, y0, size, size, "F"); doc.setFillColor(0, 0, 0);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) doc.rect(x0 + (c + 4) * cell, y0 + (r + 4) * cell, cell + 0.02, cell + 0.02, "F");
  doc.setFont("helvetica", "normal"); doc.setFontSize(13);
  doc.text(["1. Open the Dreamer Student portal and sign in.", "2. Tap \"Scan QR to mark present\" and scan this code.", `3. Allow location. It works only within ${CHECKIN_RADIUS_M} metres of this poster.`], 32, 236);
  doc.setFontSize(9); doc.setTextColor(120, 120, 120); doc.text("Students only, once a day. Staff mark swimmers without a phone from the Staff portal.", 105, 280, { align: "center" });
  doc.text(ORG.contact, 105, 287, { align: "center" });
  doc.save("dsf-attendance-qr.pdf");
}

// ---------- "My data" as a PDF
function loadScript(src) {
  return new Promise((ok, bad) => { const t = document.createElement("script"); t.src = src; t.onload = ok; t.onerror = () => bad(new Error("pdf-lib")); document.head.appendChild(t); });
}
async function imgToDataUrl(src, type = "image/png") {
  const i = await loadImage(src); const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight;
  const g = c.getContext("2d"); if (type === "image/jpeg") { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); } g.drawImage(i, 0, 0); return c.toDataURL(type, 0.9);
}
async function myDataPdf(me, att, pay, certs, skills = {}, trial = null) {
  if (!window.jspdf) await loadScript(JSPDF_URL);
  const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
  const k = 25.4 / 72, W = 210, M = 56 * k, R = W - M, INK = [16, 42, 120], K = [25, 25, 25], GREY = [95, 95, 95];
  const txt = (v) => String(v == null || v === "" ? "-" : v).replace(/₹/g, "Rs. ").replace(/[–—]/g, "-").replace(/−/g, "-");
  const STATUS = { active: "Active", inactive: "Inactive", applied: "Application received", fee_submitted: "Fee submitted", rejected: "Not approved", pending: "Awaiting check", verified: "Verified", valid: "Valid", revoked: "Revoked", void: "Cancelled" };
  const st = (v) => STATUS[v] || v;
  let y = 0;
  // page 1: full letterhead; later pages: a slim running head
  const runHead = () => {
    doc.setFont("times", "bold"); doc.setFontSize(12); doc.setTextColor(...K); doc.text(ORG.name, M, 16);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...GREY); doc.text(`Student data report · ${txt(me.name)} · ${txt(me.studentId)}`, R, 16, { align: "right" });
    doc.setDrawColor(...INK); doc.setLineWidth(0.5); doc.line(M, 19, R, 19); doc.setLineWidth(0.18); doc.line(M, 20, R, 20);
    y = 30;
  };
  const ensure = (h) => { if (y + h > 278) { doc.addPage(); runHead(); } };
  const section = (title) => {
    ensure(30); y += 3;
    doc.setFillColor(...INK); doc.rect(M, y - 4.6, 2.2, 6.4, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(11.5); doc.setTextColor(...INK); doc.text(title.toUpperCase(), M + 4.5, y);
    y += 2.6; doc.setDrawColor(...INK); doc.setLineWidth(0.3); doc.line(M, y, R, y); y += 6; doc.setTextColor(...K);
  };
  const table = (cols, rows, widths) => {
    const tw = widths.reduce((a, b) => a + b, 0);
    const line = (cells, head, shade) => {
      doc.setFont("helvetica", head ? "bold" : "normal"); doc.setFontSize(9);
      const wrapped = cells.map((c, i) => doc.splitTextToSize(txt(c), widths[i] - 3));
      const h = Math.max(...wrapped.map((w) => w.length)) * 4.2 + 2.6;
      ensure(head ? h + 14 : h);   // a header row never sits alone at the bottom of a page
      if (head) { doc.setFillColor(232, 236, 248); doc.rect(M, y - 4.4, tw, h, "F"); doc.setTextColor(...INK); }
      else if (shade) { doc.setFillColor(248, 249, 252); doc.rect(M, y - 4.4, tw, h, "F"); doc.setTextColor(...K); }
      else doc.setTextColor(...K);
      let x = M + 1.5; wrapped.forEach((w, i) => { doc.text(w, x, y); x += widths[i]; });
      y += h; doc.setDrawColor(210, 214, 226); doc.setLineWidth(0.15); doc.line(M, y - 4.4, M + tw, y - 4.4);
    };
    line(cols, true);
    if (!rows.length) { doc.setFont("helvetica", "italic"); doc.setFontSize(9); doc.setTextColor(...GREY); doc.text("None yet", M + 1.5, y); y += 6; return; }
    rows.forEach((r, n) => line(r, false, n % 2));
  };
  y = await pdfLetterhead(doc, k) + 9;
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...K);
  doc.text(`Ref.: ${txt(me.studentId)}`, M, y); doc.text(`Date: ${fmtDate(new Date())}`, R, y, { align: "right" }); y += 11;
  const title = "STUDENT DATA REPORT";
  doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.text(title, W / 2, y, { align: "center" });
  const tw0 = doc.getTextWidth(title); doc.setLineWidth(0.3); doc.setDrawColor(...K); doc.line(W / 2 - tw0 / 2, y + 1.2, W / 2 + tw0 / 2, y + 1.2); y += 6;
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...GREY);
  doc.text(`Generated on ${fmtDate(new Date())} at ${fmtTime(new Date())} for ${txt(user.email)}`, W / 2, y, { align: "center" }); y += 6;
  section("Student profile");
  const top = y;
  const fields = [["Name", me.name], ["Student ID", me.studentId], ["Status", st(me.status)], ["Program", me.program], ["Package", me.package], ["Batch", me.batch], ["Valid till", me.validTill && fmtDate(me.validTill)],
    ["Date of birth", fmtDate(me.dob)], ["Sex", me.gender], ["Novice / Swimmer", me.level], ["Mobile", me.phone], ["Emergency contact", me.emergency], ["Father / guardian", me.guardian], ["Mother", me.mother], ["Parents' occupation", me.occupation],
    ["P.O. / P.S.", [me.po, me.ps].filter(Boolean).join(" / ")], ["Dist. / Pin", [me.dist, me.pin].filter(Boolean).join(" - ")], ["Height / weight", [me.height && me.height + " cm", me.weight && me.weight + " kg"].filter(Boolean).join(" / ")], ["Age proof", me.proofType],
    ["Guardian consent", me.guardianConsent ? "Given" : "-"], ["Blood group", me.blood], ["Address", me.address], ["Email", me.email], ["Applied on", fmtDate(me.createdAt)]];
  fields.forEach(([key, v], n) => {
    const w = doc.splitTextToSize(txt(v), 82), h = w.length * 4.4 + 1.6;
    if (n % 2) { doc.setFillColor(248, 249, 252); doc.rect(M, y - 4, 128, h, "F"); }
    doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(...INK); doc.text(key, M + 1.5, y);
    doc.setFont("helvetica", "normal"); doc.setTextColor(...K); doc.text(w, M + 44, y); y += h;
  });
  const ph = safePhoto(me.photo), bx = R - 34;
  doc.setDrawColor(...INK); doc.setLineWidth(0.4); doc.rect(bx, top - 4, 34, 42.5);
  if (ph) doc.addImage(ph, "JPEG", bx + 0.8, top - 3.2, 32.4, 40.9);
  else { doc.setFontSize(8); doc.setTextColor(...GREY); doc.text("Photo", bx + 17, top + 17, { align: "center" }); }
  doc.setFontSize(7.5); doc.setTextColor(...GREY); doc.text("Photo on file", bx + 17, top + 43, { align: "center" });
  y = Math.max(y, top + 48);
  section(`Attendance (${att.length} day${att.length === 1 ? "" : "s"})`);
  table(["Date", "Time", "How"], att.slice().sort((a, b) => b.day.localeCompare(a.day)).map((a) => [fmtDate(a.day), fmtTime(a.at), a.method === "qr" ? "QR check-in" : "Marked by staff"]), [56, 46, R - M - 102]);
  section("Payments");
  table(["Date", "For", "Amount", "Method", "Status"], pay.slice().sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0)).map((p) =>
    [fmtDate(p.createdAt), p.purpose + (p.billNo ? " (Bill " + p.billNo + ")" : ""), "Rs. " + Number(p.amount || 0).toLocaleString("en-IN"), p.method === "upi" ? "UPI " + (p.utr || "") : "Cash", st(p.status)]), [26, 52, 24, 42, R - M - 144]);
  section("Certificates");
  table(["Number", "Certificate", "Issued", "Status"], certs.map((c) => [c.id, `${c.heading || (CERT_KINDS[c.kind] || {}).heading || "Certificate"}: ${c.title}`, fmtDate(c.issuedOn), st(c.status)]), [44, 80, 26, R - M - 150]);
  const sk = skillList(me.program).filter((x) => skills[x.id]);
  section(`Swimming progress (${sk.length} skill${sk.length === 1 ? "" : "s"})`);
  table(["Skill", "Achieved on"], sk.map((x) => [x.en, fmtDate(skills[x.id])]), [R - M - 34, 34]);
  if (trial) {
    section("Trial class booking");
    table(["Swimmer", "Batch", "Day", "Mobile", "Status"], [[`${trial.name} (age ${trial.age})`, trial.batch, fmtDate(trial.day), trial.phone, (TRIAL_STATUS[trial.status] || [trial.status])[0]]], [44, 46, 24, 26, R - M - 140]);
  }
  section("How we use this data");
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...K);
  const note = doc.splitTextToSize(`We use these details only to run your training: admission, fees, attendance, certificates and emergencies. Trainers see only your name, student ID, program, batch and attendance. Location is checked only when you scan the check-in QR, and a check-in is saved only when you are within ${CHECKIN_RADIUS_M} m of the pool. Full policy: ` + new URL("privacy", location.href).href, R - M);
  ensure(note.length * 4.6); doc.text(note, M, y); y += note.length * 4.6;
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setDrawColor(...INK); doc.setLineWidth(0.18); doc.line(M, 283, R, 283);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(...GREY);
    doc.text("Computer-generated record · contains personal information, keep it private.", M, 288); doc.text(`Page ${i} of ${n}`, R, 288, { align: "right" });
  }
  doc.save(`my-data-${me.studentId || "dsf"}.pdf`);
}



// ---------- in-portal QR scanner (camera → the staff portal's check-in QR)
async function openScanner() {
  const ov = document.createElement("div"); ov.className = "kiosk scanner"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Scan check-in QR");
  ov.innerHTML = `<div class="kiosk-inner"><p class="eyebrow">Attendance</p><h2>Scan the check-in QR</h2>
    <div class="scan-frame"><video id="scanVid" playsinline muted></video><span class="scan-corners" aria-hidden="true"></span><span class="scan-line" aria-hidden="true"></span></div>
    <p class="kiosk-sub" id="scanMsg">Point your camera at the QR code on the trainer's screen.</p><button type="button" class="btn btn-outline" id="scanClose">Cancel</button></div>`;
  document.body.appendChild(ov); document.body.style.overflow = "hidden";
  const vid = $("#scanVid", ov), msg = $("#scanMsg", ov);
  let stream = null, alive = true, detector = null;
  const close = () => { alive = false; if (stream) stream.getTracks().forEach((t) => t.stop()); document.body.style.overflow = ""; ov.remove(); };
  $("#scanClose", ov).onclick = close;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }); }
  catch (e) { msg.textContent = e && e.name === "NotAllowedError" ? "Camera permission was denied. Allow camera for this site in your browser settings and try again." : "Couldn't open the camera on this device."; return; }
  vid.srcObject = stream; await vid.play().catch(() => {});
  if ("BarcodeDetector" in window) { try { detector = new window.BarcodeDetector({ formats: ["qr_code"] }); } catch (e) { detector = null; } }
  if (!detector && !window.jsQR) { try { await loadScript("vendor/jsQR.js"); } catch (e) { msg.textContent = "Couldn't start the scanner. Check your internet and try again."; return; } }
  const cv = document.createElement("canvas"), g = cv.getContext("2d", { willReadFrequently: true });
  const handle = (text) => {
    let u; try { u = new URL(text); } catch (e) { return false; }
    const here = new URL("attend", location.href);
    const ours = u.origin === here.origin || OLD_ORIGINS.includes(u.origin);
    if (!ours || !/\/attend(\.html)?$/.test(u.pathname) || !u.searchParams.get("c")) { msg.textContent = "That isn't a Dreamer check-in QR. Scan the code on the trainer's screen."; return false; }
    msg.textContent = "Got it! Marking you present…"; close(); location.href = here.pathname + "?c=" + encodeURIComponent(u.searchParams.get("c")); return true;
  };
  const scan = async () => {
    if (!alive) return;
    if (vid.readyState >= 2 && vid.videoWidth) {
      try {
        if (detector) { const r = await detector.detect(vid); if (r[0] && handle(r[0].rawValue)) return; }
        else {
          const w = Math.min(640, vid.videoWidth), h = Math.round((vid.videoHeight * w) / vid.videoWidth); cv.width = w; cv.height = h;
          g.drawImage(vid, 0, 0, w, h); const r = window.jsQR(g.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
          if (r && handle(r.data)) return;
        }
      } catch (e) { /* keep scanning */ }
    }
    setTimeout(scan, 180);
  };
  scan();
}


// ---------- attendance history table (student + staff)
const WEEKDAY = (iso) => new Date(iso + "T12:00:00+05:30").toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" });
function attHow(a, staffView) {
  if (a.method === "qr") return `<span class="badge info">QR at pool</span>`;
  return `<span class="badge muted">Marked by staff</span>${staffView && a.markedBy ? `<small class="by">${esc(a.markedBy)}</small>` : ""}`;
}
function lateness(a) {
  const start = batchMinutes(a.batch), t = toDate(a.at); if (start == null || !t) return "";
  const p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(t).forEach((x) => (p[x.type] = x.value));
  const m = +p.hour * 60 + +p.minute;
  if (m < start - 90 || m > start + 60) return `<span class="badge muted">Outside batch time</span>`;
  if (m <= start - 10) return `<span class="badge ok">On time</span>`;
  if (m <= start + 5) return `<span class="badge warn">Just in time</span>`;
  return `<span class="badge bad">Late ${m - start} min</span>`;
}
function attTable(rows, staffView) {
  return `<div class="table-wrap"><table class="table att-table"><thead><tr><th>Date</th><th>Day</th><th>Time</th><th>Batch</th><th>Arrival</th><th>How</th></tr></thead><tbody>${rows.map((a) =>
    `<tr><td data-l="Date"><b>${fmtDate(a.day)}</b></td><td data-l="Day">${WEEKDAY(a.day)}</td><td data-l="Time">${fmtTime(a.at)}</td><td data-l="Batch">${esc(a.batch || "—")}</td><td data-l="Arrival">${lateness(a)}</td><td data-l="How">${attHow(a, staffView)}</td></tr>`).join("")}</tbody></table></div>`;
}


// =====================================================================
//  INBOX: messages, reminders and meetings (bell icon)
// =====================================================================
const MSG_KINDS = { summary: "Daily summary", report: "Report", health: "Data health", absent: "We miss you", stale: "Application", message: "Message", parents_meeting: "Parents' meeting", trainers_meeting: "Trainers' meeting", reminder: "Reminder", fee: "Fee reminder", renewal: "Renewal", birthday: "Birthday" };
const isMeeting = (m) => /_meeting$/.test(m.kind || "");
const audienceLabel = (m) => ({ admins: "For admins", staff: "For trainers & staff", students: "For all students", batch: `For ${m.batch || "a"} batch`, student: "Personal", everyone: "For everyone" }[m.audience] || "");
function msgBodyHtml(body) {
  const lines = String(body || "").split(/\n/).map((l) => l.replace(/\s+$/, "")).filter((l) => l.trim() && !/^[\s—–-]+$/.test(l));
  let html = "", list = [];
  const flush = () => { if (list.length) { html += `<ul class="msg-list">${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`; list = []; } };
  lines.forEach((l) => { const b = /^\s*[•*·-]\s+(.*)$/.exec(l); if (b) list.push(b[1]); else if (/^\s{2,}\S/.test(l) && list.length) list[list.length - 1] += " · " + l.trim(); else { flush(); html += `<p>${esc(l.trim())}</p>`; } });
  flush();
  return html;
}
async function myMessages() {
  const q = (...w) => F.getDocs(F.query(F.collection(db, "messages"), ...w)).then((x) => x.docs.map((d) => Object.assign({ id: d.id }, d.data()))).catch(() => []);
  let lists;
  if (KIND === "admin") lists = [await q(F.where("audience", "in", A.role === "admin" ? ["staff", "everyone", "admins"] : ["staff", "everyone"]))];
  else {
    const me = S.me || {};
    lists = await Promise.all([q(F.where("audience", "in", ["students", "everyone"])), q(F.where("audience", "==", "student"), F.where("uid", "==", user.uid)),
      me.batch ? q(F.where("audience", "==", "batch"), F.where("batch", "==", me.batch)) : Promise.resolve([])]);
  }
  const seen = new Set(), out = [];
  lists.flat().forEach((m) => { if (!seen.has(m.id)) { seen.add(m.id); out.push(m); } });
  return out.sort(byNewest("at")).slice(0, 60);
}
const seenKey = () => "dsf_inbox_" + (user && user.uid);
function bellHtml() { return `<button type="button" class="bell" id="bell" aria-label="Notifications"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5-6.71V3.5a2 2 0 0 0-4 0v.79A7 7 0 0 0 5 11v5l-2 2v1h18v-1z"/></svg><span class="bell-n" hidden>0</span></button>`; }
async function wireInbox() {
  const bell = $("#bell"); if (!bell) return;
  const msgs = await myMessages(); let last = 0;
  try { last = +localStorage.getItem(seenKey()) || 0; } catch (e) { /* ignore */ }
  const unread = msgs.filter((m) => (toDate(m.at) || 0) > last).length, n = $(".bell-n", bell);
  n.hidden = !unread; n.textContent = unread > 9 ? "9+" : unread;
  bell.setAttribute("aria-label", unread ? `Notifications, ${unread} new` : "Notifications");
  bell.onclick = () => openInbox(msgs, last);
  // a meeting today or tomorrow is shown on the dashboard too
  const soon = msgs.filter((m) => isMeeting(m) && m.meetDate && m.meetDate >= istDay() && m.meetDate <= plusDays(istDay(), 1));
  if (soon.length && $("#d-today")) $("#d-today").insertAdjacentHTML("beforebegin", soon.map((m) => `<p class="callout info meet-soon"><b>${esc(MSG_KINDS[m.kind])}${m.meetDate === istDay() ? " today" : " tomorrow"}</b> at ${esc(m.meetTime || "")} · ${esc(m.place || "")} — ${esc(m.title)} <button type="button" class="btn-link" data-inbox>Details</button></p>`).join(""));
  $$("[data-inbox]").forEach((b) => (b.onclick = () => openInbox(msgs, last)));
}
const plusDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function meetLine(m) {
  if (!isMeeting(m)) return "";
  return `<p class="meet-when"><b>${m.meetDate ? fmtDay(m.meetDate) : ""}${m.meetTime ? ", " + esc(fmt12(m.meetTime)) : ""}</b>${m.place ? " · " + esc(m.place) : ""}${/^https:\/\//.test(m.link || "") ? ` · <a href="${esc(m.link)}" target="_blank" rel="noopener">Join online</a>` : ""}</p>`;
}
const fmt12 = (t) => { const [h, mi] = String(t).split(":").map(Number); return isNaN(h) ? t : `${((h + 11) % 12) + 1}:${String(mi || 0).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
function icsFor(m) {
  const d = m.meetDate.replace(/-/g, ""), [h, mi] = (m.meetTime || "10:00").split(":"), start = `${d}T${h.padStart(2, "0")}${(mi || "00").padStart(2, "0")}00`;
  const endH = String(Math.min(23, +h + 1)).padStart(2, "0"), end = `${d}T${endH}${(mi || "00").padStart(2, "0")}00`;
  const clean = (x) => String(x || "").replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Dreamer Swimming Foundation//EN", "BEGIN:VEVENT", `UID:${m.id}@dsf`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;TZID=Asia/Kolkata:${start}`, `DTEND;TZID=Asia/Kolkata:${end}`, `SUMMARY:${clean(m.title)}`, `LOCATION:${clean(m.place || m.link || "")}`, `DESCRIPTION:${clean(m.body)}`,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:Reminder", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
async function openInbox(msgs, last) {
  try { localStorage.setItem(seenKey(), String(Date.now())); } catch (e) { /* ignore */ }
  const n = $(".bell-n"); if (n) n.hidden = true;
  const mine = {};
  await Promise.all(msgs.filter(isMeeting).map((m) => F.getDoc(F.doc(db, "messages", m.id, "rsvp", user.uid)).then((d) => { if (d.exists()) mine[m.id] = d.data().answer; }).catch(() => {})));
  const dlg = modal(`<h3>Notifications</h3>${msgs.length ? msgs.map((m) => `<article class="msg ${(toDate(m.at) || 0) > last ? "new" : ""}" data-m="${esc(m.id)}">
      <p class="msg-kind"><span class="badge ${isMeeting(m) ? "info" : m.kind === "fee" || m.kind === "renewal" ? "warn" : "muted"}">${esc(MSG_KINDS[m.kind] || "Message")}</span> ${audienceLabel(m) ? `<span class="msg-aud">${esc(audienceLabel(m))}</span>` : ""} <small>${fmtDate(m.at)} ${fmtTime(m.at)}</small></p>
      <h4>${esc(m.title)}</h4>${meetLine(m)}<div class="msg-body">${msgBodyHtml(m.body)}</div>
      ${isMeeting(m) && m.meetDate >= istDay() ? `<div class="rsvp" role="group" aria-label="Will you attend?">${[["yes", "I'll attend"], ["maybe", "Maybe"], ["no", "Can't attend"]].map(([v, l]) => `<button type="button" class="btn btn-sm ${mine[m.id] === v ? "btn-solid" : "btn-outline"}" data-rsvp="${v}">${l}</button>`).join("")}<button type="button" class="btn-link" data-ics>Add to calendar</button></div>` : ""}
    </article>`).join("") : `<p class="empty">No notifications yet.</p>`}`);
  $$("[data-rsvp]", dlg).forEach((b) => (b.onclick = async () => {
    const id = b.closest("[data-m]").dataset.m, me = S.me || {};
    try {
      await F.setDoc(F.doc(db, "messages", id, "rsvp", user.uid), { name: me.name || (A.staff && A.staff.name) || user.displayName || "", studentId: me.studentId || "", answer: b.dataset.rsvp, at: F.serverTimestamp() });
      $$("[data-rsvp]", b.parentElement).forEach((x) => { x.classList.toggle("btn-solid", x === b); x.classList.toggle("btn-outline", x !== b); });
      toast("Thanks, your reply was sent.");
    } catch (e) { toast(errText(e), "error"); }
  }));
  $$("[data-ics]", dlg).forEach((b) => (b.onclick = () => { const m = msgs.find((x) => x.id === b.closest("[data-m]").dataset.m); download(`meeting-${m.meetDate}.ics`, new Blob([icsFor(m)], { type: "text/calendar" })); }));
}

// ---------- streaks, badges and next-batch countdown
const BADGES = [[1, "First splash", "Your first session"], [10, "Water friend", "10 sessions"], [25, "Lane regular", "25 sessions"],
  [50, "Pool pro", "50 sessions"], [100, "Century swimmer", "100 sessions"]];
const isOpenDay = (iso) => new Date(iso + "T12:00:00+05:30").getUTCDay() !== 1;          // closed on Mondays
function prevOpenDay(iso) { let d = new Date(iso + "T12:00:00+05:30"); do { d = new Date(d.getTime() - 86400000); } while (d.getUTCDay() === 1); return istDay(d); }
function renderStreaks(att) {
  const days = new Set(att.map((a) => a.day)), sorted = [...days].sort();
  let cur = 0, d = days.has(istDay()) ? istDay() : prevOpenDay(istDay());
  while (days.has(d)) { cur++; d = prevOpenDay(d); }
  let best = 0, run = 0, last = null;
  sorted.forEach((x) => { run = last && prevOpenDay(x) === last ? run + 1 : 1; best = Math.max(best, run); last = x; });
  $("#streakRow").innerHTML = `<div class="streak"><b>${cur}</b><span>day streak${cur ? " 🔥" : ""}</span></div><div class="streak"><b>${best}</b><span>best streak</span></div><div class="streak"><b>${days.size}</b><span>sessions in total</span></div>`;
  $("#badgeRow").innerHTML = BADGES.map(([n, name, sub]) => `<div class="medal${days.size >= n ? " won" : ""}" title="${esc(sub)}"><span class="medal-disc" aria-hidden="true">${n}</span><b>${esc(name)}</b><small>${days.size >= n ? "Earned" : `${n - days.size} to go`}</small></div>`).join("");
}
function batchMinutes(b) {
  const m = /(\d+):(\d+) (AM|PM)/.exec(b || ""); if (!m) return null;
  return ((+m[1] % 12) + (m[3] === "PM" ? 12 : 0)) * 60 + (+m[2]);
}
function nextBatchBox(batch) {
  const box = $("#nextBatch"), start = batchMinutes(batch); if (start == null || !box) return;
  const morning = /Morning/.test(batch);
  // custom batch times may name their days ("Tue · Thu · Sat — Morning 7:20 AM"); otherwise every open day
  const named = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (new RegExp("\\b" + d, "i").test(String(batch).replace(/\d+:\d+.*$/, "")) ? i : -1)).filter((i) => i >= 0);
  const runs = (dow) => named.length ? named.includes(dow) : dow !== 1 && (dow !== 0 || morning);   // Sunday: morning batches only
  const tick = () => {
    const now = new Date(), p = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).forEach((x) => (p[x.type] = x.value));
    const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), mins = +p.hour * 60 + +p.minute;
    let text;
    if (runs(dow) && mins >= start && mins < start + 40) text = `<b>In the pool now</b> · ${esc(batch)} batch until ${fmtClock(start + 40)}`;
    else {
      let k = 0; while (!(runs((dow + k) % 7) && (k > 0 || mins < start))) k++;
      const when = k === 0 ? "Today" : k === 1 ? "Tomorrow" : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][(dow + k) % 7];
      const left = k * 1440 + start - mins;
      text = `<span class="nb-label">Next batch</span><b>${when}, ${fmtClock(start)}</b><span>Report by ${fmtClock(start - 10)}${left <= 720 ? ` · in ${left >= 60 ? Math.floor(left / 60) + " h " : ""}${left % 60} min` : ""}</span>`;
    }
    box.innerHTML = text; box.hidden = false;
  };
  tick(); clearInterval(nextBatchBox._t); nextBatchBox._t = setInterval(tick, 30000);
}
function fmtClock(m) { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60; return `${h % 12 || 12}:${pad(mm, 2)} ${h >= 12 ? "PM" : "AM"}`; }

// ---------- public Notice Board (notices.html)
async function noticesPage(dbOrNull) {
  const list = $("#noticeList") || root;
  let items = [];
  if (dbOrNull) {
    try {
      const s = await F.getDocs(F.query(F.collection(db, "notices"), F.orderBy("createdAt", "desc"), F.limit(50)));
      items = s.docs.map((d) => d.data()).map((n) => ({ title: n.title, text: n.text, important: n.important, date: fmtDate(n.createdAt) }));
    } catch (e) { list.innerHTML = `<p class="form-note">Notices could not be loaded. Check your connection and reload the page.</p>`; return; }
  } else items = window.NOTICES || [];
  if (!items.length) { list.innerHTML = `<p class="form-note">No notices right now. Please check back later.</p>`; return; }
  list.innerHTML = items.map((n) => `<article class="notice-card${n.important ? " important" : ""}"><span class="notice-date">${esc(n.date || "")}${n.important ? " · Important" : ""}</span><h3>${esc(n.title)}</h3><p>${esc(n.text)}</p></article>`).join("");
}

// ---------- ID card + certificate drawing
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function fitText(g, text, maxW, size, weight, family) {
  let s = size; do { g.font = `${weight} ${s}px ${family}`; s -= 2; } while (g.measureText(text).width > maxW && s > 14);
}
// Cards follow the office's printed MEMBERSHIP CARD: yellow top with a wave, logo, red title pill, address, photo,
// dotted fields filled in, phone numbers in red and the Director's signature line in black.
const ID_W = 1232, ID_H = 963, ID_PRINT = "95mm 74.3mm";
function drawDsfCard(cv, logo, photo, pill, rows) {
  cv.width = ID_W; cv.height = ID_H;
  const g = cv.getContext("2d"), W = ID_W, H = ID_H, SANS = "Arial, Helvetica, sans-serif", NAVY = "#25348C", INKV = "#0A0A0A";
  g.save(); rr(g, 0, 0, W, H, 26); g.clip();
  g.fillStyle = "#E4F2EC"; g.fillRect(0, 0, W, H);
  const yg = g.createLinearGradient(0, 0, 0, 420); yg.addColorStop(0, "#F3EAA6"); yg.addColorStop(1, "#EADB72");
  g.fillStyle = yg; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 412);
  g.bezierCurveTo(900, 392, 560, 318, 300, 352); g.bezierCurveTo(160, 370, 60, 380, 0, 382); g.closePath(); g.fill();
  g.fillStyle = "#fff"; g.fillRect(48, 45, 130, 78); g.strokeStyle = "#2F6FB5"; g.lineWidth = 4; g.strokeRect(48, 45, 130, 78);
  if (logo) { const lh = Math.min(66, (112 * logo.naturalHeight) / logo.naturalWidth), w2 = (lh * logo.naturalWidth) / logo.naturalHeight; g.drawImage(logo, 113 - w2 / 2, 84 - lh / 2, w2, lh); }
  g.fillStyle = "#22307A"; rr(g, 388, 58, 446, 56, 14); g.fill();
  g.fillStyle = "#C8202F"; rr(g, 380, 50, 446, 56, 14); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = 3; rr(g, 386, 56, 434, 44, 10); g.stroke();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `700 40px ${SANS}`; const mw = g.measureText(pill).width;
  g.save(); g.translate(603, 93); g.scale(Math.min(1, 400 / mw), 1); g.fillText(pill, 0, 0); g.restore();
  g.font = `900 54px ${SANS}`; g.fillStyle = NAVY; const tn = "DREAMER SWIMMING FOUNDATION", tw = g.measureText(tn).width;
  g.save(); g.translate(585, 168); g.scale(Math.min(1, 700 / tw), 1); g.fillText(tn, 0, 0); g.restore();
  g.fillStyle = "#151515"; g.font = `400 34px ${SANS}`;
  ["Barrackpur Road, (Singha Garh)", "P.O. : Nabapally, P.S. : Barasat", "Dist. : 24 Pgs. (N), Kolkata - 700 126"].forEach((t, k) => g.fillText(t, 585, 214 + k * 44));
  g.fillStyle = "#2E1F5E"; g.font = `700 36px ${SANS}`; g.fillText("CIN : U85300WB2022NPL257843", 585, 346);
  g.textAlign = "left";
  const px = 968, py = 52, pw = 198, ph = 262;
  g.fillStyle = "#fff"; g.fillRect(px, py, pw, ph);
  if (photo) { g.save(); g.beginPath(); g.rect(px + 4, py + 4, pw - 8, ph - 8); g.clip(); const r = Math.max((pw - 8) / photo.width, (ph - 8) / photo.height); g.drawImage(photo, px + pw / 2 - (photo.width * r) / 2, py + ph / 2 - (photo.height * r) / 2, photo.width * r, photo.height * r); g.restore(); }
  g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1.5; g.strokeRect(px, py, pw, ph);
  const dots = (x1, x2, y) => { g.fillStyle = NAVY; for (let x = x1; x < x2; x += 9) g.fillRect(x, y - 2, 2.6, 2.6); };
  const field = (label, value, x, y, x2) => {
    g.font = `400 33px ${SANS}`; g.fillStyle = NAVY; let lx = x;
    if (label) { g.fillText(label, x, y); lx = x + g.measureText(label).width + 10; }
    dots(lx, x2, y); const v = String(value || ""); if (!v) return;
    let fs = 30; do { g.font = `700 ${fs}px ${SANS}`; fs -= 1; } while (g.measureText(v).width > x2 - lx - 8 && fs > 16);
    g.fillStyle = INKV; g.fillText(v, lx + 6, y - 9);
  };
  // rows: [[label, value], [label, value]?] — one or two fields per line; an "address" row wraps onto the next line
  const R = 1158, C2 = 557; let y = 448;
  for (const row of rows) {
    if (row.address !== undefined) {
      g.font = `700 30px ${SANS}`; const a = String(row.address || "").toUpperCase(); let a1 = a, a2 = "";
      if (g.measureText(a).width > 930) { const w = a.split(" "); a1 = ""; while (w.length && g.measureText((a1 + " " + w[0]).trim()).width <= 930) a1 = (a1 + " " + w.shift()).trim(); a2 = w.join(" "); }
      field(row.label, a1, 48, y, R); y += 58; field("", a2, 48, y, R); y += 58; continue;
    }
    if (row.length === 1) field(row[0][0], row[0][1], 48, y, R);
    else { field(row[0][0], row[0][1], 48, y, C2 - 10); field(row[1][0], row[1][1], C2, y, R); }
    y += 58;
  }
  g.fillStyle = "#A3262A"; g.font = `400 33px ${SANS}`; g.fillText("Phone : 8777292030", 44, 868); g.fillText("9432840524", 164, 910);
  g.fillStyle = "#000"; g.fillRect(840, 880, 316, 4);
  g.font = `400 33px ${SANS}`; g.textAlign = "center"; g.fillText("Director", 998, 922); g.textAlign = "left";
  g.restore();
}
// Student ID = the MEMBERSHIP CARD
function drawIdCard(cv, st, logo, photo) {
  drawDsfCard(cv, logo, photo, "MEMBERSHIP CARD", [
    [["Name", (st.name || "").toUpperCase()]],
    [["Guardian's Name", st.guardian]],
    { label: "Address", address: [st.address, st.po && "P.O. " + st.po, st.ps && "P.S. " + st.ps, st.dist, st.pin].filter(Boolean).join(", ") },
    [["Date of Birth", st.dob ? fmtDate(st.dob) : ""], ["Date of Admission", st.approvedAt || st.createdAt ? fmtDate(st.approvedAt || st.createdAt) : ""]],
    [["Roll No.", st.studentId], ["Time", st.batch]],
    [["Section", [st.program, st.package].filter(Boolean).join(" · ")], ["Renewal Dt.", st.validTill ? fmtDate(st.validTill) : ""]],
  ]);
}

async function downloadCertificate(c) {
  const cv = document.createElement("canvas"); cv.width = 2000; cv.height = 1414;
  const g = cv.getContext("2d"), W = cv.width, H = cv.height, SERIF = "Georgia, 'Times New Roman', serif", F1 = "Inter, Arial, sans-serif";
  const NAVY = "#1E2B6E", GOLD = "#B8912F", INK = "#1A1A1A";
  // paper and frame: navy outer border, gold inner rule, corner ornaments
  const bg = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 1250); bg.addColorStop(0, "#FFFEF9"); bg.addColorStop(1, "#F6F0DE");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = NAVY; g.lineWidth = 16; g.strokeRect(46, 46, W - 92, H - 92);
  g.strokeStyle = GOLD; g.lineWidth = 3; g.strokeRect(76, 76, W - 152, H - 152); g.lineWidth = 1.5; g.strokeRect(86, 86, W - 172, H - 172);
  g.fillStyle = GOLD; [[86, 86], [W - 86, 86], [86, H - 86], [W - 86, H - 86]].forEach(([x, y]) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-13, -13, 26, 26); g.restore(); });
  // top colour line (kept as before)
  for (let x = 120; x < W - 120; x += 56) { g.fillStyle = (x / 56) % 2 < 1 ? "#FF6B4D" : "#0B6E82"; g.beginPath(); g.ellipse(x, 130, 14, 8, 0, 0, Math.PI * 2); g.fill(); }
  const logo = await loadImage("assets/dsf-logo.png").catch(() => null);
  // faint logo watermark
  if (logo) { const ww = 900, wh = (ww * logo.naturalHeight) / logo.naturalWidth; g.globalAlpha = 0.05; g.drawImage(logo, (W - ww) / 2, 560, ww, wh); g.globalAlpha = 1; }
  if (logo) { const lw = 190, lh = (lw * logo.naturalHeight) / logo.naturalWidth; g.drawImage(logo, (W - lw) / 2, 168, lw, lh); }
  g.textAlign = "center"; g.fillStyle = NAVY;
  g.font = `700 56px ${SERIF}`; g.fillText("DREAMER SWIMMING FOUNDATION", W / 2, 340);
  g.font = `600 22px ${F1}`; g.fillStyle = "#333"; g.fillText("Affiliated to North 24 Paraganas District & B.S. Sport Association", W / 2, 378);
  g.font = `400 21px ${F1}`; g.fillStyle = "#555"; g.fillText("Barrackpur Road, (Singha Garh), Nabapally, Barasat, Kolkata - 700 126  ·  CIN : U85300WB2022NPL257843", W / 2, 410);
  // heading between gold rules
  const heading = c.heading || (CERT_KINDS[c.kind] || {}).heading || "Certificate";
  g.font = `italic 700 84px ${SERIF}`; g.fillStyle = NAVY; g.fillText(heading, W / 2, 530);
  const hw = g.measureText(heading).width; g.strokeStyle = GOLD; g.lineWidth = 3;
  [[W / 2 - hw / 2 - 170, W / 2 - hw / 2 - 30], [W / 2 + hw / 2 + 30, W / 2 + hw / 2 + 170]].forEach(([a, b]) => { g.beginPath(); g.moveTo(a, 506); g.lineTo(b, 506); g.stroke(); });
  g.font = `italic 400 34px ${SERIF}`; g.fillStyle = "#444"; g.fillText("This is to certify that", W / 2, 620);
  fitText(g, c.name, W - 420, 96, 700, SERIF); g.fillStyle = INK; g.fillText(c.name, W / 2, 730);
  g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 520, 760); g.lineTo(W / 2 + 520, 760); g.stroke();
  const line = c.kind === "achievement" ? "for" : c.kind === "participation" ? "for taking part in" : "has successfully completed";
  g.font = `italic 400 34px ${SERIF}`; g.fillStyle = "#444"; g.fillText(line, W / 2, 830);
  fitText(g, c.title, W - 420, 58, 700, SERIF); g.fillStyle = NAVY; g.fillText(c.title, W / 2, 905);
  if (c.studentId) { g.font = `400 26px ${F1}`; g.fillStyle = "#555"; g.fillText("Student ID " + c.studentId, W / 2, 960); }
  // gold seal
  const sx = W / 2, sy = 1135;
  g.fillStyle = GOLD; g.beginPath(); for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2, r = k % 2 ? 92 : 104; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } g.closePath(); g.fill();
  g.fillStyle = "#D9B44A"; g.beginPath(); g.arc(sx, sy, 84, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#FFF6D8"; g.lineWidth = 3; g.beginPath(); g.arc(sx, sy, 72, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#FFFDF2"; g.font = `700 40px ${SERIF}`; g.fillText("DSF", sx, sy + 8); g.font = `600 15px ${F1}`; g.fillText("BARASAT", sx, sy + 36); g.fillText("EST. 2022", sx, sy - 34);
  // issue details, Director (black), QR
  g.textAlign = "left"; g.font = `400 27px ${F1}`; g.fillStyle = INK;
  g.fillText("Date of issue: " + fmtDate(c.issuedOn), 200, 1150); g.fillText("Certificate no.: " + c.id, 200, 1195);
  g.textAlign = "center"; g.strokeStyle = "#000"; g.fillStyle = "#000"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(W - 660, 1150); g.lineTo(W - 360, 1150); g.stroke();
  g.font = `400 28px ${F1}`; g.fillText("Director", W - 510, 1190);
  const url = new URL("verify?c=" + encodeURIComponent(c.id), location.href).href;
  const svg = qrSvg(url);
  if (svg) {
    const qi = await loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)).catch(() => null);
    if (qi) { g.fillStyle = "#fff"; g.fillRect(W - 330, 1040, 200, 200); g.drawImage(qi, W - 325, 1045, 190, 190); g.textAlign = "center"; g.font = `400 20px ${F1}`; g.fillStyle = "#555"; g.fillText("Scan to verify", W - 230, 1268); }
  }
  cv.toBlob((b) => download(c.id + ".png", b), "image/png");
}

// =====================================================================
//  ATTENDANCE CHECK-IN (attend?c=CODE)
// =====================================================================
// best GPS fix within 25 s; resolves as soon as the phone is within the check-in radius
function locateNear(point) {
  return new Promise((ok, bad) => {
    if (!navigator.geolocation) return bad({ code: 0 });
    let best = null, done = false;
    const finish = (v, err) => { if (done) return; done = true; navigator.geolocation.clearWatch(w); clearTimeout(t); v ? ok(v) : bad(err); };
    const w = navigator.geolocation.watchPosition((p) => {
      const c = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0) };
      c.dist = distanceM(c, point);
      if (!best || c.dist < best.dist) best = c;
      const live = $("#locLive"); if (live) live.textContent = `About ${Math.round(c.dist)} m from the check-in point (GPS accuracy ±${c.acc} m)`;
      if (c.dist <= CHECKIN_RADIUS_M) finish(c);
    }, (e) => { if (e.code === 1 || !best) finish(null, e); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 25000 });
    const t = setTimeout(() => (best ? finish(best) : finish(null, { code: 3 })), 25000);
  });
}
async function attendPage() {
  const code = new URLSearchParams(location.search).get("c") || "";
  const shell = (title, body, kind = "") => { root.innerHTML = accountBar("", S.me && S.me.name) + `<section class="form-card checkin ${kind}"><h3>${title}</h3>${body}</section>`; wireSignOut(); };
  if (!code) { shell("Scan the QR code at the pool", `<p>Ask your trainer to show the check-in QR code, then scan it here.</p><div class="cta-row"><button type="button" class="btn btn-coral" id="scanBtn">Scan QR to mark present</button></div>`); $("#scanBtn").onclick = openScanner; return; }
  root.innerHTML = `<p class="form-note">Checking your account…</p>`;
  if (await getStaff()) return staffCheckIn(code, shell, locateNear);
  const snap = await F.getDoc(F.doc(db, "students", user.uid));
  const me = snap.exists() ? snap.data() : null;
  S.me = me;
  if (!me) return shell("No student account found", `<p>This Google account hasn't applied yet. Sign in with the account you applied with, or <a href="student">apply now</a>.</p>`, "bad");
  if (me.status !== "active") return shell("Check-in not available", `<p>Check-in is available once your admission is confirmed and your membership is active.</p><p><a href="student">Open the Student portal</a></p>`, "bad");
  const day = istDay(), ref = F.doc(db, "attendance", user.uid + "_" + day);
  const prior = await F.getDoc(ref).catch(() => null);
  if (prior && prior.exists()) return shell("Already checked in today", `<p class="checked"><span aria-hidden="true">✓</span> ${esc(me.name)}, you checked in at ${fmtTime(prior.data().at)}.</p><p><a href="student#d-att">See your attendance</a></p>`, "ok");
  const [pt, portal, site] = await Promise.all([F.getDoc(F.doc(db, "settings", "checkin")).then((d) => (d.exists() ? d.data() : null)).catch(() => null), getPortal(), getSite()]);
  if (!pt) return shell("Check-in isn't set up yet", `<p>Please ask your trainer to mark you present today.</p>`, "bad");
  const hol = (site.holidays || []).find((h) => h.slice(0, 10) === day);
  if (hol) return shell("The pool is closed today", `<p>${esc(hol.slice(11) || "Holiday")}. No check-in today. See you at the next batch!</p>`, "bad");
  if (portal.checkinOpen === false) return shell("QR check-in is switched off", `<p>The office has paused QR check-in (for example between sessions). Your trainer can mark you present.</p>`, "bad");
  if (portal.checkinHoursOnly) { const t = new Date(Date.now() + 330 * 60000), m = t.getUTCHours() * 60 + t.getUTCMinutes(); if (!((m >= 330 && m <= 510) || (m >= 930 && m <= 1110) || (m >= 1170 && m <= 1275))) return shell("Check-in opens near batch time", `<p>QR check-in works 5:30–8:30 AM, 3:30–6:30 PM and 7:30–9:15 PM.</p>`, "bad"); }
  const point = { lat: pt.lat, lng: pt.lng };
  const locate = () => locateNear(point);
  const tryCheckIn = async () => {
    shell("Confirming you're at the pool…", `<p>Please allow location access when your phone asks. It's used only for this check-in.</p><p class="form-note" id="locLive">Finding your position…</p><div class="spinner" aria-hidden="true"></div>`);
    let here;
    try { here = await locate(); }
    catch (e) {
      return shell("Location needed", `<p>${e.code === 1 ? "Location permission was denied. Allow location for this site in your browser settings, then try again." : "We couldn't get your location. Turn on location (precise location on iPhone) and try again."}</p><div class="cta-row"><button type="button" class="btn btn-coral" id="retryLoc">Try again</button></div>`, "bad"), ($("#retryLoc").onclick = tryCheckIn);
    }
    if (here.dist > CHECKIN_RADIUS_M) {
      shell("Move closer to the QR poster", `<p>You're about <b>${here.dist >= 1000 ? (here.dist / 1000).toFixed(1) + " km" : Math.round(here.dist) + " m"}</b> from the check-in point. Attendance counts only within <b>${CHECKIN_RADIUS_M} m</b> of the QR code at the pool.</p>${here.acc > CHECKIN_RADIUS_M ? `<p class="form-note">Your phone's GPS is only accurate to ±${here.acc} m right now. Step into the open for a few seconds, and make sure precise location is on.</p>` : ""}<div class="cta-row"><button type="button" class="btn btn-coral" id="retryLoc">Try again</button></div>`, "bad");
      $("#retryLoc").onclick = tryCheckIn; return;
    }
    try {
      await F.setDoc(ref, {
        uid: user.uid, name: me.name, studentId: me.studentId || "", program: me.program || "", batch: me.batch || "",
        day, code, at: F.serverTimestamp(), lat: Math.round(here.lat * 1e6) / 1e6, lng: Math.round(here.lng * 1e6) / 1e6, acc: here.acc, method: "qr",
      });
      history.replaceState(null, "", "attend");
      shell("You're checked in", `<p class="checked big"><span aria-hidden="true">✓</span> ${esc(me.name)}</p><p>${fmtDate(day)}, ${fmtTime(new Date())}. Have a great swim!</p><p><a href="student#d-att">See your attendance</a></p>`, "ok");
    } catch (e) {
      const denied = (e.code || "").includes("permission-denied");
      shell("Check-in failed", `<p>${denied ? `This QR code isn't valid any more, or you're more than ${CHECKIN_RADIUS_M} m from the check-in point. Scan the QR poster at the pool again.` : esc(errText(e))}</p>`, "bad");
    }
  };
  tryCheckIn();
}

// =====================================================================
//  CERTIFICATE VERIFICATION (public)
// =====================================================================
function verifyPage() {
  const q = new URLSearchParams(location.search).get("c") || "";
  root.innerHTML = `<form class="form-card" id="vForm" novalidate><div class="form-grid"><div class="field full"><label for="v_no">Certificate number</label><input id="v_no" placeholder="DSF-C-2026-0001-7KQ2MX" value="${esc(q)}" autocomplete="off" autocapitalize="characters"></div></div>
    <div class="cta-row"><button class="btn btn-solid" type="submit">Verify</button></div></form><div id="vOut" aria-live="polite"></div>`;
  const run = async () => {
    const no = $("#v_no").value.trim().toUpperCase(), out = $("#vOut");
    if (!/^DSF-C-\d{4}-\d{4,}(-[A-Z0-9]{6})?$/.test(no)) { out.innerHTML = `<p class="callout bad">Enter the full certificate number, like DSF-C-2026-0001-7KQ2MX.</p>`; return; }
    out.innerHTML = `<p class="form-note">Checking…</p>`;
    try {
      const s = await F.getDoc(F.doc(db, "cert_public", no));
      if (!s.exists()) out.innerHTML = `<div class="verify-result bad"><h3>Not found</h3><p>No certificate with number ${esc(no)} was issued by Dreamer Swimming Foundation.</p></div>`;
      else {
        const c = s.data(), ok = c.status === "valid";
        out.innerHTML = `<div class="verify-result ${ok ? "ok" : "bad"}"><h3>${ok ? "✓ Genuine certificate" : "This certificate has been revoked"}</h3>
          <dl class="info-grid"><dt>Name</dt><dd>${esc(c.name)}</dd><dt>Certificate</dt><dd>${esc(c.heading)}: ${esc(c.title)}</dd><dt>Issued on</dt><dd>${fmtDate(c.issuedOn)}</dd><dt>Number</dt><dd>${esc(no)}</dd></dl></div>`;
      }
    } catch (e) { out.innerHTML = `<p class="callout bad">${esc(errText(e))}</p>`; }
  };
  $("#vForm").addEventListener("submit", (e) => { e.preventDefault(); run(); });
  if (q) run();
}

// =====================================================================
//  STAFF PORTAL
// =====================================================================
const A = { staff: null, role: "", tab: "", students: null, payments: null, staffList: null, certs: null, roster: null };
// in the order of the office's work: people → money → staff → communication → settings
const TABS_ADMIN = [["overview", "Overview"], ["applications", "Applications"], ["trials", "Trials"], ["students", "Students"], ["batches", "Batches"], ["attendance", "Attendance"], ["skills", "Skills"],
  ["payments", "Payments"], ["certificates", "Certificates"], ["trainers", "Staff"], ["messages", "Messages"], ["notices", "Notices"], ["magazine", "Magazine"], ["settings", "Settings"]];
// trainers see only their own dashboard (check-in, attendance calendar, their batches) and the notice board (read only)
const TABS_TRAINER = [["home", "My dashboard"], ["skills", "Skills"], ["notices", "Notices"]];
const trainerTabs = () => TABS_TRAINER;


// ---------- automatic sign-out for staff after inactivity (Settings → Security)
let idleTimer = null;
function startIdleGuard(min) {
  if (idleTimer) clearInterval(idleTimer);
  if (!(min > 0)) return;
  let last = Date.now();
  const bump = () => (last = Date.now());
  ["pointerdown", "keydown", "scroll", "touchstart"].forEach((e) => window.addEventListener(e, bump, { passive: true }));
  idleTimer = setInterval(async () => {
    if (Date.now() - last < min * 60000 || !user) return;
    clearInterval(idleTimer); idleTimer = null;
    blockedMsg = `You were signed out after ${min} minutes without activity, to keep student data safe.`;
    try { sessionStorage.removeItem("dsf_welcomed_" + user.uid); } catch (e) { /* ignore */ }
    await F.signOut(auth);
  }, 20000);
}

async function staffPortal() {
  root.innerHTML = `<p class="form-note">Checking staff access…</p>`;
  A.staff = await getStaff();
  if (!A.staff) {
    // students (and anyone not on the staff list) can't use the Staff portal
    blockedMsg = `${esc(user.email)} is not a staff account and can't sign in here. Students please use the <a href="student">Student login</a>.`;
    await F.signOut(auth); return;
  }
  setRole("staff");
  A.role = A.staff.role;
  A.portal = await getPortal(); applyPortal(A.portal); A.session = await getSession(A.portal);
  A.fees = await getFees(); S.fees = A.fees; await loadBatches(A.fees);
  startIdleGuard(+A.portal.staffIdleMin || 0);
  try { if (!sessionStorage.getItem("dsf_logged_" + user.uid)) { sessionStorage.setItem("dsf_logged_" + user.uid, "1"); logAct("Signed in", A.role); } } catch (e) { /* ignore */ }
  // published Firestore rules older than this app? (then new features are refused with "permission denied")
  A.rulesOld = await F.getDoc(F.doc(db, "rulescheck", RULES_VERSION)).then(() => false).catch((e) => String(e.code || "").includes("permission-denied"));
  const tabs = A.role === "admin" ? TABS_ADMIN : trainerTabs();
  const want = location.hash.slice(1);
  A.tab = tabs.some((t) => t[0] === want) ? want : tabs[0][0];
  // trainers get their own Trainer portal (only their dashboard, their students' attendance, messages)
  if (A.role !== "admin") { const h = document.querySelector(".page-title"); if (h) h.textContent = "Trainer portal"; document.title = "Trainer portal — Dreamer Swimming Foundation"; }
  root.innerHTML = accountBar(`<span class="badge ${A.role === "admin" ? "ok" : "info"}">${A.role === "admin" ? "Administrator" : "Trainer"}</span><button type="button" class="btn btn-outline btn-sm" id="myStaffProf">My profile</button>`, A.staff.name) +
    `<nav class="tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === A.tab}">${l}</button>`).join("")}</nav><div id="panel" class="panel"></div>`;
  wireSignOut(); wireInbox();
  $$("[data-tab]").forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
  $("#myStaffProf").onclick = () => editStaff(Object.assign({ id: user.email.toLowerCase() }, A.staff), true, () => staffPortal());
  showTab(A.tab);
}
async function showTab(t) {
  A.tab = t; history.replaceState(null, "", "#" + t);
  $$("[data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === t));
  const sel = $(`[data-tab="${t}"]`); if (sel && sel.scrollIntoView) try { sel.scrollIntoView({ block: "nearest", inline: "center" }); } catch (e) { /* old browsers */ }
  const p = $("#panel"); p.innerHTML = `<p class="form-note">Loading…</p>`;
  const warn = () => { if (A.rulesOld && A.role === "admin" && !$(".rules-warn", p)) p.insertAdjacentHTML("afterbegin", `<p class="callout bad rules-warn"><b>The Firestore security rules are out of date.</b> New features (adding staff with profile and CV, batches, dues, trainer check-in) are refused until the latest rules are published: Firebase console → Firestore Database → Rules → paste <a href="https://github.com/DreamerSwimmingFoundation/Dreamer-Swimming-Foundation/blob/main/firestore.rules" target="_blank" rel="noopener">firestore.rules</a> → Publish. Then reload this page.</p>`); };
  try { await ({ overview: tOverview, applications: tApplications, payments: tPayments, students: tStudents, batches: tBatches, home: tHome, skills: tSkills, trials: tTrials, attendance: tAttendance, certificates: tCertificates, trainers: tTrainers, magazine: tMagazine, notices: tNotices, messages: tMessages, settings: tSettings })[t](p); }
  catch (e) { console.error(e); p.innerHTML = `<p class="callout bad">${esc(errText(e))}</p>`; }
  if (A.tab === t) warn();
}
const all = async (col) => (await F.getDocs(F.collection(db, col))).docs.map((d) => Object.assign({ id: d.id }, d.data()));
// Data that grows every year is read in parts, so the portal stays quick (and inside Firebase's free daily reads) for years:
// - students(): current students and applicants; former (inactive / not approved) students only when asked for
// - payments(): the last PAY_DAYS days plus everything still waiting; allPayments() when older ones are needed
const FORMER = ["inactive", "rejected"], PAY_DAYS = 400;
const docsOf = (r) => r.docs.map((d) => Object.assign({ id: d.id }, d.data()));
async function students(force) {
  if (force || !A.students) { A.students = docsOf(await F.getDocs(F.query(F.collection(db, "students"), F.where("status", "not-in", FORMER)))); publishSeats(A.students); }
  return A.students;
}
async function formerStudents(force) {
  if (force || !A.former) A.former = docsOf(await F.getDocs(F.query(F.collection(db, "students"), F.where("status", "in", FORMER))));
  return A.former;
}
async function allStudents(force) { const [a, b] = await Promise.all([students(force), formerStudents(force)]); return a.concat(b); }
async function findStudent(id) {
  const hit = (A.students || []).concat(A.former || []).find((x) => x.id === id);
  if (hit) return hit;
  const d = await F.getDoc(F.doc(db, "students", id)).catch(() => null);
  return d && d.exists() ? Object.assign({ id: d.id }, d.data()) : null;
}
async function payments(force) {
  if (force || !A.payments) {
    const since = new Date(Date.now() - PAY_DAYS * 86400000), col = F.collection(db, "payments");
    const [recent, waiting] = await Promise.all([F.getDocs(F.query(col, F.where("createdAt", ">=", since))), F.getDocs(F.query(col, F.where("status", "==", "pending")))]);
    const m = new Map(); docsOf(recent).concat(docsOf(waiting)).forEach((x) => m.set(x.id, x));
    A.payments = [...m.values()]; A.payAll = false;
  }
  return A.payments;
}
async function allPayments() { A.payments = await all("payments"); A.payAll = true; return A.payments; }
// highest bill number ever used (receipt numbers are never reused)
async function maxBill() {
  const r = await F.getDocs(F.query(F.collection(db, "payments"), F.orderBy("billNo", "desc"), F.limit(1))).catch(() => null);
  return r && r.docs.length ? +r.docs[0].data().billNo || 0 : 0;
}
const byNewest = (k) => (a, b) => (toDate(b[k]) || 0) - (toDate(a[k]) || 0);


// ---------- erase one student's data (privacy request) and "start fresh"
async function deleteRefs(refs, onProgress) {
  for (let i = 0; i < refs.length; i += 400) {
    const b = F.writeBatch(db); refs.slice(i, i + 400).forEach((r) => b.delete(r)); await b.commit();
    if (onProgress) onProgress(Math.min(i + 400, refs.length), refs.length);
  }
}
const whereRefs = async (col, field, val) => (await F.getDocs(F.query(F.collection(db, col), F.where(field, "==", val)))).docs.map((d) => d.ref);
async function eraseStudent(st) {
  const refs = [F.doc(db, "students", st.id), F.doc(db, "roster", st.id), F.doc(db, "proofs", st.id), F.doc(db, "skills", st.id), F.doc(db, "trials", st.id)];
  const [pays, atts, certs, dues] = await Promise.all([whereRefs("payments", "uid", st.id), whereRefs("attendance", "uid", st.id), F.getDocs(F.query(F.collection(db, "certificates"), F.where("uid", "==", st.id))), whereRefs("charges", "uid", st.id).catch(() => [])]);
  refs.push(...dues);
  certs.docs.forEach((d) => { refs.push(d.ref, F.doc(db, "cert_public", d.id)); });
  const hist = (await F.getDocs(F.collection(db, "students", st.id, "history")).catch(() => ({ docs: [] }))).docs.map((d) => d.ref);
  await deleteRefs(refs.concat(atts));
  await deleteRefs(hist);   // the change history holds personal details too; it can only go once the student record is gone
  // accounts must be kept for 8 years: payments stay, but without the person's name, screenshot or links to them
  for (let i = 0; i < pays.length; i += 200) {
    const b = F.writeBatch(db);
    pays.slice(i, i + 200).forEach((r) => b.update(r, { name: "Erased on request", shot: F.deleteField ? F.deleteField() : "", uid: "erased", erasedAt: F.serverTimestamp() }));
    await b.commit();
  }
  logAct("Erased student data", st.studentId || "applicant", `${atts.length} check-ins and ${certs.size} certificates deleted; ${pays.length} payment record(s) kept for accounts without the name`);
  A.students = null; A.former = null; A.payments = null;
}
function wireErase(p, list, after) {
  $$("[data-erase]", p).forEach((b) => (b.onclick = async () => {
    const st = list.find((x) => x.id === b.dataset.erase); if (!st) return;
    if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Tap again to erase everything"; return; }
    try { await busy(b, "Erasing…", () => eraseStudent(st)); toast("Student data erased."); after(); } catch (e) { toast(errText(e), "error"); }
  }));
}
const FRESH = [
  ["students", "Students, applications, age proofs, dues and swimming progress", ["students", "roster", "proofs", "charges", "skills"]],
  ["trials", "Trial class bookings", ["trials"]],
  ["attendance", "Attendance (students and trainers)", ["attendance", "staff_attendance"]],
  ["certificates", "Certificates", ["certificates", "cert_public"]],
  ["notices", "Notices", ["notices"]],
  ["magazine", "Magazine photos and PDFs", ["magazine"]],
  ["messages", "Messages, meetings and replies", ["messages"]],
];
async function startFresh(keys, counters, out) {
  let total = 0;
  for (const [k, label, cols] of FRESH) {
    if (!keys.includes(k)) continue;
    for (const col of cols) {
      out.textContent = `Clearing ${label.toLowerCase()}…`;
      const docs = (await F.getDocs(F.collection(db, col))).docs;
      let refs = docs.map((d) => d.ref), after = [];
      if (col === "students") for (const d of docs) after = after.concat((await F.getDocs(F.collection(db, "students", d.id, "history")).catch(() => ({ docs: [] }))).docs.map((x) => x.ref));
      if (col === "magazine") for (const d of docs) { const n = d.data().parts || 0; for (let i = 0; i < n; i++) refs.push(F.doc(db, "magazine", d.id, "parts", String(i))); }
      if (col === "messages") for (const d of docs) refs = refs.concat((await F.getDocs(F.collection(db, "messages", d.id, "rsvp")).catch(() => ({ docs: [] }))).docs.map((x) => x.ref));
      await deleteRefs(refs, (n, t) => (out.textContent = `Clearing ${label.toLowerCase()}… ${n}/${t}`));
      await deleteRefs(after);
      total += docs.length;
    }
  }
  if (keys.includes("payments")) {
    // test payments (allowed only before the site goes live)
    out.textContent = "Clearing test payments…";
    const docs = (await F.getDocs(F.collection(db, "payments"))).docs;
    const hist = [];
    for (const d of docs) hist.push(...(await F.getDocs(F.collection(db, "payments", d.id, "history")).catch(() => ({ docs: [] }))).docs.map((x) => x.ref));
    await deleteRefs(docs.map((d) => d.ref), (n, t) => (out.textContent = `Clearing test payments… ${n}/${t}`));
    await deleteRefs(hist).catch(() => {});
    total += docs.length;
    // from now on receipts are real: they can never be deleted again
    await F.setDoc(F.doc(db, "settings", "portal"), { liveSince: F.serverTimestamp() }, { merge: true });
    if (A.portal) A.portal.liveSince = new Date();
  }
  if (counters) {
    // receipts that are kept keep their numbers: bills restart after the last one still on file (from 1 when none are left);
    // student / application numbers restart from 1; staff numbers and letter references continue
    const lastBill = Math.max(0, ...(await F.getDocs(F.collection(db, "payments"))).docs.map((d) => +d.data().billNo || 0));
    const old = await F.getDoc(F.doc(db, "meta", "counters")).then((d) => (d.exists() ? d.data() : {})).catch(() => ({}));
    const keep = {}; Object.keys(old).forEach((k) => { if (k === "st" || /^l\d{4}$/.test(k)) keep[k] = old[k]; });
    if (lastBill) keep.bill = lastBill;
    await F.setDoc(F.doc(db, "meta", "counters"), keep);
  }
  logAct("Start fresh", keys.join(", ") + (counters ? ", counters" : ""), `${total} records removed`);
  A.students = null; A.former = null; A.payments = null;
  return total;
}


function attentionPanel(st, pay) {
  const today = istDay(), month = today.slice(0, 7), soon = plusMonths(today, 1);
  const label = new Date(today + "T12:00:00Z").toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });
  const act = st.filter((s) => s.status === "active");
  const paidSub = new Set(pay.filter((x) => !["rejected", "void"].includes(x.status) && payItems(x).Subscription > 0 && (String(x.purpose || "").includes(label) || (!/\(/.test(x.purpose || "") && istDay(toDate(x.createdAt) || new Date()).slice(0, 7) === month))).map((x) => x.uid));
  const due = act.filter((s) => !paidSub.has(s.id));
  const ending = act.filter((s) => s.validTill && s.validTill >= today && s.validTill <= soon).sort((a, b) => a.validTill.localeCompare(b.validTill));
  const bday = act.filter((s) => s.dob && s.dob.slice(5) === today.slice(5));
  const fee = (S.fees && S.fees.monthly) || "";
  // (monthly reminders only when the monthly subscription is switched on)
  const row = (s, extra, msg) => `<div class="mini-row"><span><b>${esc(s.name)}</b><small>${esc(s.studentId || "")} · ${esc(s.batch || "—")}${extra ? " · " + extra : ""}</small></span><span class="row-actions">${s.phone ? `<a class="btn btn-outline btn-sm wa" target="_blank" rel="noopener" href="${waLink(s.phone, msg)}">WhatsApp</a>` : ""}<button type="button" class="btn-link" data-open="${s.id}">Open</button></span></div>`;
  const box = (id, title, list, render, empty) => `<details class="attn" id="${id}" ${list.length ? "open" : ""}><summary><b>${title}</b> <span class="badge ${list.length ? "warn" : "ok"}">${list.length}</span></summary>${list.length ? list.slice(0, 50).map(render).join("") + (list.length > 50 ? `<p class="form-note">…and ${list.length - 50} more.</p>` : "") : `<p class="form-note">${empty}</p>`}</details>`;
  const subOn = A.portal && A.portal.monthlySub === true;
  return `<section class="form-card wide"><h3>Needs attention</h3>
    ${subOn ? "" : `<p class="form-note">Monthly subscription is off (Settings → Payments), so unpaid months aren't tracked.</p>`}
    ${!subOn ? "" : box("attDue", `Subscription not received for ${label}`, due, (s) => row(s, "", `Hello ${s.name}, this is a gentle reminder from Dreamer Swimming Foundation that the subscription${fee ? ` of Rs. ${fee}` : ""} for ${label} is due. You can pay by UPI from the Student portal. Thank you!`), "Everyone has paid this month. 🎉")}
    ${box("attEnd", "Membership ending in the next 30 days", ending, (s) => row(s, "valid till " + fmtDate(s.validTill), `Hello ${s.name}, your Dreamer Swimming Foundation membership is valid till ${fmtDate(s.validTill)}. Please contact us to renew. Thank you!`), "No memberships ending soon.")}
    ${(() => { const rq = act.filter((s) => s.batchReq); return rq.length ? `<p class="callout warn attn-link"><b>${plural(rq.length, "batch change request")}</b> waiting · <a href="#batches" data-go="batches">Open Batches</a></p>` : ""; })()}
    ${bday.length ? box("attBday", "Birthdays today", bday, (s) => row(s, "turns " + ageOn(s.dob), `Happy birthday, ${s.name}! 🎂 Wishing you a wonderful year in and out of the water. — Dreamer Swimming Foundation`), "") : ""}
  </section>`;
}

async function setupChecklist() {
  const [fees, kiosk, pt, cnt] = await Promise.all([getFees(), F.getDoc(F.doc(db, "kiosk", "current")), F.getDoc(F.doc(db, "settings", "checkin")), F.getDoc(F.doc(db, "meta", "counters"))].map((x) => x.catch(() => null)));
  const items = [
    [!!(fees && (fees.admission || pkgList(fees).some((k) => +k.admission > 0))), "Set the admission fees", "settings"],
    [!!(CFG.upiId), "Add your UPI ID so students see a payment QR", "settings"],
    [!!(cnt && cnt.exists() && typeof cnt.data().bill === "number"), "Set the next bill (receipt) number (Settings → Payments → Save)", "settings"],
    [!!(kiosk && kiosk.exists() && kiosk.data().code && !kiosk.data().day), "Create the check-in QR", "attendance"],
    [!!(pt && pt.exists() && typeof pt.data().lat === "number"), "Set the check-in point at the pool", "attendance"],
  ];
  if (items.every((x) => x[0])) return pt && pt.exists() && !pt.data().acc ? `<p class="callout info">Tip: the check-in point uses the Google Maps pin. For the most accurate ${CHECKIN_RADIUS_M} m check, stand next to the QR poster and tap <b>Attendance → Set check-in point here</b>.</p>` : "";
  return `<section class="form-card wide setup"><h3>Finish setting up</h3><ul class="checklist">${items.map(([ok, t, tab]) => `<li class="${ok ? "done" : ""}"><span aria-hidden="true">${ok ? "✓" : "○"}</span> ${ok ? esc(t) : `<a href="#${tab}" data-go="${tab}">${esc(t)}</a>`}</li>`).join("")}</ul></section>`;
}


function aiBox(ai) {
  if (!ai || !ai.text) return "";
  const lines = String(ai.text).split(/\n+/).map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim()).filter(Boolean).slice(0, 12);
  return `<section class="form-card wide ai-box"><div class="sec-head"><h3>✨ AI insights</h3><small class="form-note">${fmtDate(ai.at)} · ${esc(ai.model || "Gemini")}</small></div>
    <ul class="ai-list">${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
    <p class="form-note">Written by AI from totals only (no names or phone numbers are shared). Check before acting.</p></section>`;
}
async function tOverview(p) {
  const [st, pay, att] = await Promise.all([students(true), payments(true), F.getDocs(F.query(F.collection(db, "attendance"), F.where("day", "==", istDay())))]);
  const apps = st.filter((s) => ["applied", "fee_submitted"].includes(s.status)).length;
  const pend = pay.filter((x) => x.status === "pending").length;
  const act = st.filter((s) => s.status === "active").length;
  const del = st.filter((s) => s.deleteRequested);
  const setup = await setupChecklist().catch(() => "");
  const ap = A.role === "admin" ? await getAutopilot().catch(() => null) : null;
  const apLine = ap ? `<p class="ap-line"><b>Autopilot</b> ${apStatusLine(ap.status)} ${ap.status ? "" : `· <a href="#settings" data-go="settings">connect it</a>`}</p>` : "";
  S.fees = await getFees().catch(() => ({}));
  const ss = A.session;
  const sessBox = ss ? `<p class="session-chip"><span>${esc(ss.name)}</span> ${monthSpan(ss.start, ss.end)} · ${sessionOpen(ss) ? (today_ => today_ > ss.end ? `<b class="warn-t">ended ${fmtDate(ss.end)}: extend or close it in Settings</b>` : `${Math.max(0, Math.round((new Date(ss.end) - new Date(today_)) / 86400000))} days left`)(istDay()) : "closed"}</p>` : (A.role === "admin" ? `<p class="session-chip"><a href="#settings" data-go="settings">Open a session in Settings</a></p>` : "");
  const health = ap && ap.status && ap.status.health ? ap.status.health : [];
  const healthBox = health.length ? `<details class="form-card wide health"${health.some((h) => h.level === "error") ? " open" : ""}><summary><b>Data health</b> <span class="badge ${health.some((h) => h.level === "error") ? "bad" : "warn"}">${health.length} to check</span> <small>found by Autopilot ${fmtDate(ap.status.lastRun)}</small></summary><ul class="plain-list">${health.slice(0, 30).map((h) => `<li class="h-${h.level}">${h.level === "error" ? "⛔" : "⚠️"} ${esc(h.text)}</li>`).join("")}</ul></details>` : "";
  p.innerHTML = `${setup}${apLine}${healthBox}${ap && ap.status ? aiBox(ap.status.ai) : ""}${sessBox}<div class="push-row">${pushButton()}</div><div class="stat-grid">
      <button type="button" class="stat" data-go="applications"><b>${apps}</b><span>Applications waiting</span></button>
      <button type="button" class="stat" data-go="payments"><b>${pend}</b><span>Payments to verify</span></button>
      <button type="button" class="stat" data-go="students"><b>${act}</b><span>Active students</span></button>
      <button type="button" class="stat" data-go="attendance"><b>${att.size}</b><span>Checked in today</span></button>
    </div>
    ${del.length ? `<section class="form-card wide"><h3>Data deletion requests</h3><p class="form-note">The Privacy policy promises to delete these within 30 days. <b>Erase</b> removes the student's form, age proof, payments, attendance and certificates. It can't be undone.</p>${del.map((s) => `<div class="mini-row"><span><b>${esc(s.name)}</b><small>${esc(s.studentId || "Applicant")} · requested ${fmtDate(s.deleteRequestedAt)}</small></span><span class="row-actions"><button type="button" class="btn btn-outline btn-sm" data-open="${s.id}">Open</button><button type="button" class="btn btn-outline btn-sm danger" data-erase="${s.id}">Erase…</button></span></div>`).join("")}</section>` : ""}
    <div class="cta-row"><button type="button" class="btn btn-coral" id="ovKiosk">Open check-in QR</button></div>
    <section class="form-card wide"><div class="sec-head"><h3>Attendance, last 30 days</h3><span class="form-note" id="chartSum"></span></div><div id="attChart" class="chart"><p class="form-note">Loading…</p></div></section>
    <section class="form-card wide"><h3>Today by batch</h3><div class="batch-bars">${batchBars(att.docs.map((d) => d.data()))}</div></section>`;
  attendanceChart();
  $$("[data-go]", p).forEach((b) => (b.onclick = () => showTab(b.dataset.go)));
  $$("[data-open]", p).forEach((b) => (b.onclick = () => openStudent(b.dataset.open)));
  $("#ovKiosk").onclick = openKiosk;
  wirePushButtons();
  if (A.role === "admin") { p.insertAdjacentHTML("beforeend", attentionPanel(st, pay)); $$(".attn [data-open]", p).forEach((b) => (b.onclick = () => openStudent(b.dataset.open))); $$(".attn-link [data-go]", p).forEach((b) => (b.onclick = (e) => { e.preventDefault(); showTab(b.dataset.go); })); }
  wireErase(p, del, () => tOverview(p));
}


function batchBars(rows) {
  const by = {}; rows.forEach((r) => { const k = r.batch || "No batch"; by[k] = (by[k] || 0) + 1; });
  const keys = BATCHES.filter((b) => by[b]).concat(Object.keys(by).filter((k) => !BATCHES.includes(k)));
  if (!keys.length) return `<p class="empty">No one has checked in yet today.</p>`;
  const max = Math.max(...keys.map((k) => by[k]));
  return keys.map((k) => `<div class="bb-row"><span>${esc(k)}</span><span class="bb-track"><span class="bb-fill" style="width:${Math.round((by[k] / max) * 100)}%"></span></span><b>${by[k]}</b></div>`).join("");
}
async function attendanceChart() {
  const box = $("#attChart"); if (!box) return;
  const days = []; for (let i = 29; i >= 0; i--) days.push(istDay(new Date(Date.now() - i * 86400000)));
  let rows = [];
  try { rows = (await F.getDocs(F.query(F.collection(db, "attendance"), F.where("day", ">=", days[0])))).docs.map((d) => d.data()); }
  catch (e) { box.innerHTML = `<p class="form-note">${esc(errText(e))}</p>`; return; }
  const count = {}; rows.forEach((r) => (count[r.day] = (count[r.day] || 0) + 1));
  const max = Math.max(1, ...days.map((d) => count[d] || 0)), W = 600, H = 160, bw = W / days.length;
  const bars = days.map((d, i) => {
    const v = count[d] || 0, h = Math.round((v / max) * (H - 24)), closed = !isOpenDay(d);
    return `<g><title>${esc(fmtDate(d))}: ${v} present${closed ? " (closed)" : ""}</title><rect x="${(i * bw + 2).toFixed(1)}" y="${H - 18 - h}" width="${(bw - 4).toFixed(1)}" height="${Math.max(h, v ? 2 : 0)}" rx="3" class="${d === istDay() ? "bar today" : "bar"}"></rect>${closed ? `<rect x="${(i * bw + 2).toFixed(1)}" y="${H - 20}" width="${(bw - 4).toFixed(1)}" height="2" class="closed"></rect>` : ""}${i % 5 === 4 || i === 29 ? `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle">${+d.slice(8)}</text>` : ""}</g>`;
  }).join("");
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily attendance for the last 30 days">${bars}</svg>`;
  const open = days.filter(isOpenDay).length;
  $("#chartSum").textContent = `${rows.length} check-ins · ${Math.round(rows.length / Math.max(open, 1))} per open day`;
}

// ---------- applications
async function tApplications(p) {
  const [st, pay] = await Promise.all([students(true), payments(true)]);
  await loadBatches(A.fees);
  const list = st.filter((s) => ["applied", "fee_submitted", "readmit"].includes(s.status)).sort(byNewest("createdAt"));
  if (!list.length) { p.innerHTML = `<p class="empty">No applications waiting.</p>`; return; }
  p.innerHTML = `<p class="list-count">${plural(list.length, "application")} waiting</p>` + list.map((s, i) => {
    const adm = pay.filter((x) => x.uid === s.id && isAdmissionPay(x));
    return `<article class="app-card" data-id="${s.id}">
      ${s.status === "readmit" ? `<p class="readmit-tag"><span class="badge info">Re-admission</span> ${esc(s.studentId || "")} · requested ${fmtDate(s.readmitAt)} · wants ${esc(s.readmitProgram || s.program)} / ${esc([s.readmitPackage, s.readmitBatch || "any batch"].filter(Boolean).join(", "))}</p>` : ""}
      <div class="app-head">${safePhoto(s.photo) ? `<img src="${safePhoto(s.photo)}" alt="" class="avatar-lg">` : ""}<div><h3><span class="sl">${i + 1}</span>${esc(s.name)}</h3><p>${esc(s.program)} · ${esc([s.package, s.batch || "No batch preference"].filter(Boolean).join(" · "))}</p><p class="form-note">Applied ${fmtDate(s.createdAt)} · ${badge(s.status)}</p></div></div>
      <dl class="info-grid"><dt>Age</dt><dd>${ageOn(s.dob)} (born ${fmtDate(s.dob)})${ageOn(s.dob) < 5 ? ` <span class="badge bad">Under 5</span>` : ""}</dd><dt>Sex</dt><dd>${esc(s.gender || "—")}</dd><dt>Novice / Swimmer</dt><dd>${esc(s.level || "—")}</dd><dt>Mobile</dt><dd><a href="tel:${esc(s.phone)}">${esc(s.phone)}</a></dd><dt>Emergency</dt><dd>${esc(s.emergency)}</dd>
        <dt>Father / guardian</dt><dd>${esc(s.guardian || "—")}${s.guardianConsent ? " (accepted declaration)" : ""}</dd><dt>Mother</dt><dd>${esc(s.mother || "—")}</dd><dt>Blood group</dt><dd>${esc(s.blood || "—")}</dd><dt>Height / weight</dt><dd>${esc([s.height && s.height + " cm", s.weight && s.weight + " kg"].filter(Boolean).join(" / ") || "—")}</dd>
        <dt>Address</dt><dd>${esc([s.address, s.po && "P.O. " + s.po, s.ps && "P.S. " + s.ps, s.dist, s.pin].filter(Boolean).join(", ") || "—")}</dd><dt>Email</dt><dd>${esc(s.email || "—")}</dd>
        <dt>Age proof</dt><dd>${s.proofType ? `${esc(s.proofType)} <button type="button" class="btn-link" data-proof="${s.id}">View</button>` : `<span class="badge warn">Not uploaded</span>`}</dd>
        <dt>Admission fee</dt><dd>${adm.length ? adm.map((x) => `${money(x.amount)} · ${x.method === "upi" ? "UPI " + esc(x.utr) : "Cash"} ${badge(x.status)}`).join("<br>") : "Not submitted yet"}</dd></dl>
      <form class="approve-form" novalidate>
        <div class="form-grid">
          <div class="field"><label>Program</label><select name="program">${opts(PROGRAMS, s.program)}</select></div>
          <div class="field"><label>Package *</label><select name="pkg">${pkgOpts(A.fees, (s.status === "readmit" && s.readmitPackage) || s.package)}</select><small class="form-note" data-pkgfee></small></div>
          <div class="field"><label>Batch time * <span class="hint">(students in batch / limit)</span></label><select name="batch">${batchOpts((() => { const w = (s.status === "readmit" && s.readmitBatch) || s.batch; return w && !batchFull(w, batchCounts(st, s.id)) ? w : ""; })(), batchCounts(st, s.id), "Confirm batch time")}</select>${(() => { const w = (s.status === "readmit" && s.readmitBatch) || s.batch; return w && batchFull(w, batchCounts(st, s.id)) ? `<small class="form-note warn-t">Wanted ${esc(w)}, but it is full. Choose another batch.</small>` : ""; })()}</div>
          <div class="field"><label>Valid till ${sessionOpen(A.session) ? `<span class="hint">(end of ${esc(A.session.name)})</span>` : ""}</label><input type="date" name="validTill" value="${sessionOpen(A.session) ? A.session.end : plusMonths(istDay(), A.portal.validityMonths)}"></div>
          ${adm.some((x) => x.status === "pending") ? `<div class="field check"><label><input type="checkbox" name="verifyFee" checked> Mark admission fee as received</label></div>` : ""}
        </div>
        <div class="cta-row"><button class="btn btn-coral" type="submit">Approve admission</button><button class="btn btn-outline" type="button" data-reject>Reject…</button><button class="btn btn-outline" type="button" data-form="${s.id}">Admission form (PDF)</button></div>
        <div class="reject-box" hidden><div class="field"><label>Reason (shown to the applicant)</label><input name="reason" maxlength="200" placeholder="e.g. Batch full, please choose another"></div><button class="btn btn-outline btn-sm danger" type="button" data-reject-go>Confirm rejection</button></div>
      </form></article>`;
  }).join("");
  $$(".app-card", p).forEach((card) => {
    const s = list.find((x) => x.id === card.dataset.id), f = $("form", card);
    const syncPkg = () => wirePkgBatch(f.pkg, f.batch, $("[data-pkgfee]", f), A.fees, "Choose batch");
    f.pkg.onchange = syncPkg; syncPkg();
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault(); formError(f, "");
      if (!f.pkg.value) return formError(f, "Choose the package (3 days, 5 days…).");
      if (!f.batch.value) return formError(f, "Confirm the batch time for this student.");
      const cnt = batchCounts(await students(true), s.id);
      if (batchFull(f.batch.value, cnt)) return formError(f, `${f.batch.value} already has ${cnt[f.batch.value]} students (limit ${batchInfo(f.batch.value).cap}). Choose another batch, or raise the limit in Batches.`);
      try {
        const sid = await busy(f.querySelector("[type=submit]"), "Approving…", () => approve(s, { program: f.program.value, pkg: f.pkg.value, batch: f.batch.value, validTill: f.validTill.value || (sessionOpen(A.session) ? A.session.end : plusMonths(istDay(), A.portal.validityMonths)) }, f.verifyFee && f.verifyFee.checked));
        toast(s.name + " approved."); tApplications(p);
        waPrompt({ name: s.name, phone: s.phone }, `Hello ${s.name}, your admission at Dreamer Swimming Foundation is approved. 🎉\nStudent ID: ${sid || "-"}\nBatch: ${f.batch.value}\nOpen your portal for your ID card, fees and attendance: ${PORTAL_URL}${WA_SIGN}`, "Admission approved — tell the parent");
      } catch (e) { formError(f, errText(e)); }
    });
    $("[data-reject]", card).onclick = () => { $(".reject-box", card).hidden = false; f.reason.focus(); };
    const pb = $("[data-proof]", card); if (pb) pb.onclick = () => viewProof(s);
    $("[data-form]", card).onclick = (ev) => busy(ev.currentTarget, "Preparing…", () => admissionFormPdf(s, admissionBill(pay.filter((x) => x.uid === s.id)))).catch((e) => toast(errText(e), "error"));
    $("[data-reject-go]", card).onclick = async (ev) => {
      logAct("Rejected application", s.name, f.reason.value);
      try { await busy(ev.currentTarget, "Saving…", () => F.updateDoc(F.doc(db, "students", s.id), { status: "rejected", rejectReason: f.reason.value.trim(), reviewedBy: user.email, updatedAt: F.serverTimestamp() })); toast("Application rejected."); tApplications(p);
        waPrompt({ name: s.name, phone: s.phone }, `Hello ${s.name}, we could not approve your application right now.${f.reason.value.trim() ? "\nReason: " + f.reason.value.trim() : ""}\nYou can update it and send it again from ${PORTAL_URL}, or reply here.${WA_SIGN}`, "Application rejected — tell the applicant"); }
      catch (e) { formError(f, errText(e)); }
    };
  });
}


// verifying a payment gives it the next bill (receipt) number, like the paper bill book
async function verifyPayment(id) {
  return F.runTransaction(db, async (tx) => {
    const cRef = F.doc(db, "meta", "counters"), pRef = F.doc(db, "payments", id);
    const c = await tx.get(cRef), pd = await tx.get(pRef);
    if (!pd.exists()) return null;
    if (pd.data().status === "verified" && pd.data().billNo) return pd.data().billNo;
    const chRef = pd.data().chargeId ? F.doc(db, "charges", pd.data().chargeId) : null, ch = chRef ? await tx.get(chRef) : null;
    if (ch && ch.exists() && ch.data().status === "due") tx.update(chRef, { status: "paid", paymentId: id, paidAt: F.serverTimestamp() });
    const n = ((c.exists() && c.data().bill) || 0) + 1;
    tx.set(cRef, { bill: n }, { merge: true });
    addHistory(tx, "payments", id, pd.data(), { status: "verified", billNo: n }, "Payment verified, receipt issued");
    tx.update(pRef, { status: "verified", billNo: n, verifiedBy: user.email, verifierName: (A.staff && A.staff.name) || "", verifiedAt: F.serverTimestamp() });
    return n;
  });
}
// ---------- office charges: dues raised by an admin (certificate, ID card re-issue, Annual Meet…) and payments received at the office
async function chargesBlock(box, stl, reload) {
  const dues = (await all("charges").catch(() => [])).filter((c) => c.status === "due").sort(byNewest("at"));
  const act = stl.filter((x) => x.studentId && ["active", "inactive", "readmit"].includes(x.status)).sort((a, b) => String(a.name).localeCompare(b.name));
  const batches = [...new Set(stl.filter((x) => x.status === "active" && x.batch).map((x) => x.batch))].sort();
  const heads = HEADS.map((h, i) => `<div class="head-row"><label for="cg_h${i}">${esc(h)}</label><span class="rs"><i>₹</i><input id="cg_h${i}" data-head="${esc(h)}" type="text" inputmode="numeric" autocomplete="off" placeholder="0"></span></div>`).join("");
  const itemsTxt = (it) => Object.entries(it || {}).map(([k, v]) => `${k} ${money(v)}`).join(" + ");
  box.innerHTML = `<details class="form-card wide fold" id="chgFold"><summary class="fold-sum"><span class="fold-plus" aria-hidden="true">＋</span> Charge a student / record a payment at the office</summary>
    <form id="chgForm" novalidate><p class="form-note">For certificate issue, ID card re-issue, experience certificate, Development Fund, Donation, Swimmer Development Fund, Annual Meet, Service Charge and other charges. A <b>due</b> appears in the student's portal with a Pay button; a payment <b>received now</b> gets the next bill number and receipt straight away.</p>
      <div class="form-grid">
        <div class="field"><label for="cg_who">Charge</label><select id="cg_who"><option value="one">One student</option><option value="all">All active students</option>${batches.map((b) => `<option value="batch:${esc(b)}">Active students of ${esc(b)}</option>`).join("")}</select></div>
        <div class="field" id="cg_stuWrap"><label for="cg_stu">Student *</label><input id="cg_q" type="search" placeholder="Type name or Student ID" aria-label="Find student"><select id="cg_stu" size="1"><option value="">Choose student</option>${act.map((x) => `<option value="${x.id}">${esc(x.name)} (${esc(x.studentId)})</option>`).join("")}</select></div>
        <div class="field full"><label for="cg_note">Note <span class="hint">(optional, shown to the student — e.g. Annual Meet 2026, duplicate ID card)</span></label><input id="cg_note" maxlength="120"></div>
      </div>
      <div class="heads"><p class="heads-title">Amounts</p>${heads}<div class="head-row total"><span>Total per student</span><b id="cg_total">₹0</b></div></div>
      <fieldset class="field full method"><legend>What to do</legend>
        <label><input type="radio" name="cg_mode" value="due" checked> Add as a due — the student pays from the Student portal</label>
        <label id="cg_nowLbl"><input type="radio" name="cg_mode" value="now"> Received now at the office (issue the receipt)</label></fieldset>
      <div class="form-grid" id="cg_nowBox" hidden>
        <div class="field"><label for="cg_m">Paid by</label><select id="cg_m"><option value="cash">Cash</option><option value="upi">UPI</option></select></div>
        <div class="field" id="cg_utrWrap" hidden><label for="cg_utr">12-digit UTR *</label><input id="cg_utr" inputmode="numeric" maxlength="14" autocomplete="off"></div>
      </div>
      <div class="cta-row"><button class="btn btn-coral" type="submit" id="cg_go">Add due</button></div></form></details>
    <section class="form-card wide"><div class="sec-head"><h3>Dues not paid yet (${dues.length})</h3><input type="search" id="dueQ" placeholder="Search name or charge" aria-label="Search dues"></div>
      <div id="dueList">${dues.length ? dues.map((c) => `<div class="mini-row" data-due="${esc(c.id)}"><span><b>${esc(c.name)}</b><small>${esc(c.studentId || "")} · ${esc(itemsTxt(c.items))}${c.note ? " · " + esc(c.note) : ""} · ${fmtDate(c.at)}</small></span>
        <span class="row-actions"><b>${money(c.amount)}</b><button type="button" class="btn btn-solid btn-sm" data-dpaid>Received (cash)</button><button type="button" class="btn btn-outline btn-sm" data-dwa>WhatsApp</button><button type="button" class="btn-link danger-t" data-dwaive>Waive…</button></span></div>`).join("") : `<p class="empty">No dues waiting.</p>`}</div></section>`;
  const f = $("#chgForm", box), mode = () => $("[name=cg_mode]:checked", f).value;
  const items = () => { const o = {}; $$("[data-head]", f).forEach((i) => { const n = Math.round(+i.value || 0); if (n > 0) o[i.dataset.head] = n; }); return o; };
  const total = () => Object.values(items()).reduce((a, b) => a + b, 0);
  const sync = () => {
    const one = $("#cg_who").value === "one";
    $("#cg_stuWrap").hidden = !one; $("#cg_nowLbl").hidden = !one;
    if (!one && mode() === "now") $("[name=cg_mode][value=due]", f).checked = true;
    $("#cg_nowBox").hidden = mode() !== "now"; $("#cg_utrWrap").hidden = $("#cg_m").value !== "upi";
    $("#cg_total").textContent = money(total());
    $("#cg_go").textContent = mode() === "now" ? "Record payment and issue receipt" : one ? "Add due" : "Add due for each student";
  };
  f.addEventListener("input", sync); f.addEventListener("change", sync); sync();
  $("#cg_q").oninput = () => { const q = $("#cg_q").value.trim().toLowerCase(); let first = null; $$("#cg_stu option", f).forEach((o) => { const ok = !o.value || !q || o.textContent.toLowerCase().includes(q); o.hidden = !ok; if (ok && o.value && !first) first = o; }); if (first && q) $("#cg_stu").value = first.value; };
  const purposeOf = (it, note) => { const t = (note ? note + ": " : "") + Object.keys(it).join(" + "); return t.length <= 60 ? t : t.slice(0, 57) + "…"; };
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(f, "");
    const it = items(), amount = total(), note = $("#cg_note").value.trim(), who = $("#cg_who").value;
    if (!(amount >= 1 && amount <= 100000)) return formError(f, "Enter the amount next to at least one charge.");
    const targets = who === "one" ? act.filter((x) => x.id === $("#cg_stu").value) : stl.filter((x) => x.status === "active" && x.studentId && (who === "all" || x.batch === who.slice(6)));
    if (!targets.length) return formError(f, who === "one" ? "Choose the student." : "No active students in that group.");
    try {
      if (mode() === "now") {
        const s0 = targets[0], m = $("#cg_m").value, utr = $("#cg_utr").value.replace(/\D/g, "");
        if (m === "upi" && !/^\d{12}$/.test(utr)) return formError(f, "Enter the 12-digit UTR of the UPI payment.");
        const ref = m === "upi" ? F.doc(db, "payments", "upi_" + utr) : F.doc(F.collection(db, "payments"));
        const pay = { uid: s0.id, name: s0.name, studentId: s0.studentId || "", purpose: purposeOf(it, note), items: it, amount, method: m, status: "pending", recordedBy: (user.email || "").toLowerCase(), createdAt: F.serverTimestamp() };
        if (m === "upi") pay.utr = utr;
        const bill = await busy($("#cg_go"), "Saving…", async () => { await F.setDoc(ref, pay); return verifyPayment(ref.id); });
        logAct("Recorded office payment", `${s0.name} (${s0.studentId})`, `${pay.purpose} · ${money(amount)} · Bill No. ${bill}`);
        toast(`Payment recorded · Bill No. ${bill}.`);
        waPrompt(s0, `Hello ${s0.name}, we have received ${money(amount)} (${pay.purpose}). Bill No. ${bill}. Thank you! The receipt is in your portal: ${PORTAL_URL}${WA_SIGN}`, "Payment received — send the receipt note");
        A.payments = null; const x = Object.assign({ id: ref.id }, pay, { status: "verified", billNo: bill, verifiedAt: new Date(), createdAt: new Date(), verifierName: (A.staff && A.staff.name) || "" });
        await receiptPdf(x, s0).catch(() => {});
      } else {
        await busy($("#cg_go"), "Adding…", async () => {
          for (let i = 0; i < targets.length; i += 400) {
            const b = F.writeBatch(db);
            targets.slice(i, i + 400).forEach((x) => b.set(F.doc(F.collection(db, "charges")), { uid: x.id, name: x.name, studentId: x.studentId || "", items: it, amount, note, status: "due", by: (user.email || "").toLowerCase(), at: F.serverTimestamp() }));
            await b.commit();
          }
        });
        logAct("Added dues", who === "one" ? `${targets[0].name} (${targets[0].studentId})` : `${targets.length} students`, `${purposeOf(it, note)} · ${money(amount)} each`);
        toast(targets.length === 1 ? "Due added. The student sees it in the portal." : `Due added for ${targets.length} students.`);
      }
      reload();
    } catch (e) { formError(f, String(e.code || "").includes("permission-denied") && mode() === "now" ? "This UTR is already recorded, or you don't have permission." : errText(e)); }
  });
  $("#dueQ").oninput = () => { const q = $("#dueQ").value.trim().toLowerCase(); $$("[data-due]", box).forEach((r) => (r.hidden = !!q && !r.textContent.toLowerCase().includes(q))); };
  $$("[data-due]", box).forEach((r) => {
    const c = dues.find((x) => x.id === r.dataset.due), st = stl.find((x) => x.id === c.uid) || {};
    $("[data-dwa]", r).onclick = () => { if (!st.phone) return toast("No phone number for this student.", "error"); window.open(waLink(st.phone, `Hello ${c.name}, a payment of Rs. ${c.amount} (${Object.keys(c.items || {}).join(", ")}${c.note ? " — " + c.note : ""}) is due at Dreamer Swimming Foundation. You can pay from the Student portal → Payments. Thank you!`), "_blank", "noopener"); };
    $("[data-dpaid]", r).onclick = async (ev) => {
      const b = ev.currentTarget; if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = `Confirm ${money(c.amount)} cash`; return; }
      try {
        const ref = F.doc(F.collection(db, "payments"));
        const pay = { uid: c.uid, name: c.name, studentId: c.studentId || "", purpose: purposeOf(c.items, c.note), items: c.items, amount: c.amount, method: "cash", status: "pending", chargeId: c.id, recordedBy: (user.email || "").toLowerCase(), createdAt: F.serverTimestamp() };
        const bill = await busy(b, "Saving…", async () => { await F.setDoc(ref, pay); return verifyPayment(ref.id); });
        logAct("Recorded office payment", `${c.name} (${c.studentId})`, `${pay.purpose} · ${money(c.amount)} · Bill No. ${bill}`); toast(`Received · Bill No. ${bill}.`); waPrompt({ name: c.name, phone: st.phone }, `Hello ${c.name}, we have received ${money(c.amount)} in cash (${pay.purpose}). Bill No. ${bill}. Thank you!${WA_SIGN}`, "Payment received — send the receipt note"); A.payments = null; reload();
      } catch (e) { toast(errText(e), "error"); }
    };
    $("[data-dwaive]", r).onclick = async (ev) => {
      const b = ev.currentTarget; if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Tap again to waive"; return; }
      try { await F.updateDoc(F.doc(db, "charges", c.id), { status: "waived", waivedBy: (user.email || "").toLowerCase(), waivedAt: F.serverTimestamp() }); logAct("Waived due", `${c.name} (${c.studentId})`, `${itemsTxt(c.items)}`); toast("Due waived."); reload(); }
      catch (e) { toast(errText(e), "error"); }
    };
  });
}
async function verifyMany(ids) { for (const id of ids) { const n = await verifyPayment(id); logAct("Verified payment", id, n ? "Bill No. " + n : ""); } }

async function approve(s, { program, pkg, batch, validTill }, verifyFee) {
  const year = istDay().slice(0, 4);
  const sid = await F.runTransaction(db, async (tx) => {
    const cRef = F.doc(db, "meta", "counters"), c = await tx.get(cRef);
    let id = s.studentId;
    if (!id) { const n = ((c.exists() && c.data()["s" + year]) || 0) + 1; tx.set(cRef, { ["s" + year]: n }, { merge: true }); id = `DSF-${year}-${pad(n)}`; }
    addHistory(tx, "students", s.id, s, { status: "active", studentId: id, program, package: pkg || "", batch, validTill }, s.status === "readmit" ? "Re-admission approved" : "Admission approved");
    tx.update(F.doc(db, "students", s.id), { status: "active", studentId: id, program, package: pkg || "", batch, validTill, session: (A.session && A.session.id) || "", batchReq: "", approvedAt: F.serverTimestamp(), approvedBy: user.email, updatedAt: F.serverTimestamp() });
    tx.set(F.doc(db, "roster", s.id), { name: s.name, studentId: id, program, batch, status: "active" });
    return id;
  });
  if (verifyFee) {
    const pend = (await payments(true)).filter((x) => x.uid === s.id && isAdmissionPay(x) && x.status === "pending");
    await verifyMany(pend.map((x) => x.id));
  }
  if (A.portal && A.portal.autoDeleteProof) await F.deleteDoc(F.doc(db, "proofs", s.id)).catch(() => {});
  A.students = null; A.former = null;
  logAct(s.status === "readmit" ? "Approved re-admission" : "Approved admission", `${s.name} (${sid})`, `${program} · ${[pkg, batch || "no batch"].filter(Boolean).join(", ")} · valid till ${validTill}`);
  return sid;
}


// ---------- age proof (admin only; students upload it with the admission form)
async function viewProof(s, after) {
  let d;
  try { const snap = await F.getDoc(F.doc(db, "proofs", s.id)); d = snap.exists() ? snap.data() : null; }
  catch (e) { return toast(errText(e), "error"); }
  if (!d) return toast("No age proof on file.", "error");
  const isPdf = d.mime === "application/pdf";
  const blob = () => { const b = atob(d.data.split(",")[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: d.mime }); };
  const dlg = modal(`<h3>Age proof: ${esc(s.name)}</h3><p class="form-note">${esc(d.type)} · uploaded ${fmtDate(d.at)} · born ${fmtDate(s.dob)} (age ${ageOn(s.dob)})</p>
    ${isPdf ? `<p><span class="pdf-chip">PDF</span> ${esc(d.name || "document.pdf")}</p>` : `<img class="shot-full" src="${/^data:image\/jpeg;base64,/.test(d.data) ? d.data : ""}" alt="Age proof">`}
    <div class="cta-row">${isPdf ? `<button type="button" class="btn btn-solid btn-sm" id="pfOpen">Open PDF</button>` : ""}<button type="button" class="btn btn-outline btn-sm" id="pfDl">Download</button>
    ${s.status === "active" ? `<button type="button" class="btn btn-outline btn-sm danger" id="pfDel">Delete after checking</button>` : ""}</div>
    <p class="form-note">Privacy: once the admission is confirmed you can delete the document; the form keeps only the document type.</p>`);
  if ($("#pfOpen", dlg)) $("#pfOpen", dlg).onclick = () => { const u = URL.createObjectURL(blob()); window.open(u, "_blank", "noopener"); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  $("#pfDl", dlg).onclick = () => download(`age-proof-${s.studentId || s.id}.${isPdf ? "pdf" : "jpg"}`, blob());
  if ($("#pfDel", dlg)) $("#pfDel", dlg).onclick = async (ev) => {
    const b = ev.currentTarget; if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Tap again to delete"; return; }
    try { await F.deleteDoc(F.doc(db, "proofs", s.id)); logAct("Deleted age proof", s.name); toast("Age proof deleted."); dlg.close(); if (after) after(); } catch (e) { toast(errText(e), "error"); }
  };
}

// ---------- payments
async function tPayments(p, older) {
  const [pay, fees, stl] = await Promise.all([older || A.payAll ? allPayments() : payments(true), getFees(), students().catch(() => [])]);
  A.fees = fees;
  const pkgByUid = Object.fromEntries(stl.map((x) => [x.id, x.status === "readmit" && x.readmitPackage ? x.readmitPackage : x.package]));
  pay.sort(byNewest("createdAt"));
  const pend = pay.filter((x) => x.status === "pending"), done = pay.filter((x) => x.status !== "pending");
  const utrCount = {}; pay.forEach((x) => { if (x.utr) utrCount[x.utr] = (utrCount[x.utr] || 0) + 1; });
  const offFee = (x) => {
    const it = payItems(x), adm = feeFor(fees, pkgByUid[x.uid], "admission"), mon = feeFor(fees, pkgByUid[x.uid], "monthly");
    return (adm && it["Admission Fees"] && +it["Admission Fees"] !== +adm) ? ["Admission Fees", adm] : (mon && it.Subscription && it.Subscription % mon) ? ["Subscription", mon] : null;
  };
  const row = (x, pending) => {
    const off = pending && offFee(x);
    const hd = pending ? "" : ` data-st="${esc(x.status)}" data-m="${esc(x.method || "")}" data-day="${istDay(toDate(x.verifiedAt) || toDate(x.createdAt) || new Date())}" data-heads="${esc(Object.keys(payItems(x)).join("|"))}" data-amt="${+x.amount || 0}"`;
    return `<div class="pay-card${pending ? "" : " done"}" data-id="${esc(x.id)}" data-utr="${esc(x.utr || "")}"${hd}>${pending ? "" : `<span class="sl"></span>`}
      ${pending ? `<input type="checkbox" class="pay-sel" aria-label="Select payment of ${esc(x.name)}">` : ""}
      <span class="pay-main"><b>${esc(x.name)}</b> <small>${esc(x.studentId || "Applicant")} · ${esc(x.purpose)} · ${fmtDate(x.createdAt)} ${fmtTime(x.createdAt)}</small>
        <span class="pay-utr">${x.method === "upi" ? `UTR <code>${esc(x.utr || "—")}</code> <button type="button" class="btn-link" data-copy="${esc(x.utr || "")}">Copy</button>` : "Cash at the pool"}
        ${off ? `<span class="badge warn">${esc(off[0])} should be ${money(off[1])}</span>` : ""}${x.billNo ? `<span class="badge info">Bill No. ${esc(x.billNo)}</span>` : ""}${x.utr && utrCount[x.utr] > 1 ? `<span class="badge bad">UTR used ${utrCount[x.utr]}×</span>` : ""}<span class="match-flag badge ok" hidden>Found in statement</span></span></span>
      ${safePhoto(x.shot) ? `<button type="button" class="shot-thumb" data-shot="${esc(x.id)}" aria-label="View payment screenshot"><img src="${safePhoto(x.shot)}" alt=""></button>` : ""}
      <span class="row-actions"><b>${money(x.amount)}</b> ${pending ? `<button type="button" class="btn btn-solid btn-sm" data-ok>Verify</button><button type="button" class="btn btn-outline btn-sm" data-no>Reject</button>` : badge(x.status) + (["verified", "void"].includes(x.status) ? ` <button type="button" class="btn btn-outline btn-sm" data-rc="${esc(x.id)}">Receipt</button>` : "") + (x.status === "verified" ? ` <button type="button" class="btn-link danger-t" data-void="${esc(x.id)}">Cancel…</button>` : "") + ` <button type="button" class="btn-link" data-ph="${esc(x.id)}">History</button>`}</span></div>`;
  };
  p.innerHTML = `<div id="chgBox"></div><section class="form-card wide"><div class="sec-head"><h3>Awaiting check (${pend.length})</h3><span class="toolbar"><input type="search" id="payQ" placeholder="Search name or UTR" aria-label="Search payments"></span></div>
      ${pend.length ? `<details class="bank-match" open><summary>Match with your bank statement</summary>
        <p class="form-note">Paste UPI credit SMS messages or lines copied from your bank statement / UPI business app. Every 12-digit UTR in the text is matched to the payments below.</p>
        <textarea id="bankText" rows="4" placeholder="e.g. Rs 1500 credited to A/c XX1234 by UPI Ref 431234567890 …"></textarea>
        <div class="cta-row"><button type="button" class="btn btn-outline btn-sm" id="bankGo">Find matches</button><button type="button" class="btn btn-solid btn-sm" id="bankVerify" hidden>Verify matched</button><span class="form-note" id="bankOut" aria-live="polite"></span></div></details>` : ""}
      <div id="pendList">${pend.map((x) => row(x, true)).join("") || `<p class="empty">Nothing to verify.</p>`}</div>
      ${pend.length ? `<div class="cta-row"><button type="button" class="btn btn-outline btn-sm" id="selAll">Select all</button><button type="button" class="btn btn-solid btn-sm" id="verifySel" disabled>Verify selected</button></div>` : ""}</section>
    <section class="form-card wide"><div class="sec-head"><h3>Payment history</h3><button type="button" class="btn btn-outline btn-sm" id="payCsv">Export CSV</button></div>
      <div class="filters" id="payFilters">
        <input type="search" id="hpQ" placeholder="Name, Student ID, UTR or bill no." aria-label="Search payment history">
        <label>From <input type="date" id="hpFrom"></label><label>To <input type="date" id="hpTo" max="${istDay()}"></label>
        <select id="hpSt" aria-label="Status"><option value="">Any status</option><option value="verified">Verified</option><option value="void">Cancelled</option><option value="rejected">Rejected</option></select>
        <select id="hpM" aria-label="Method"><option value="">UPI + cash</option><option value="upi">UPI</option><option value="cash">Cash</option></select>
        <select id="hpH" aria-label="Fee head"><option value="">All fee heads</option>${HEADS.map((h) => `<option>${esc(h)}</option>`).join("")}</select>
        <span class="chip-row"><button type="button" class="chip" data-range="month">This month</button><button type="button" class="chip" data-range="last">Last month</button><button type="button" class="chip" data-range="year">This year</button><button type="button" class="chip" data-range="">All</button></span>
      </div>
      <p class="list-count" id="hpSum"></p>
      <div id="payHist">${done.map((x) => row(x, false)).join("") || `<p class="empty">No payments yet.</p>`}</div>
      <p class="form-note" id="hpMore"></p>
      ${A.payAll ? "" : `<div class="cta-row"><button type="button" class="btn btn-outline btn-sm" id="payOlder">Load payments older than ${Math.round(PAY_DAYS / 30)} months</button></div>`}</section>`;
  const setStatus = (ids, ok) => (ok ? verifyMany(ids) : (ids.forEach((id) => logAct("Rejected payment", id)), Promise.all(ids.map((id) => { const b = F.writeBatch(db); addHistory(b, "payments", id, pay.find((y) => y.id === id), { status: "rejected" }, "Payment rejected"); b.update(F.doc(db, "payments", id), { status: "rejected", verifiedBy: user.email, verifiedAt: F.serverTimestamp() }); return b.commit(); }))));
  $$("[data-ph]", p).forEach((b) => (b.onclick = () => { const x = pay.find((y) => y.id === b.dataset.ph); showHistory("payments", x.id, `${x.name} · ${money(x.amount)}${x.billNo ? " · Bill No. " + x.billNo : ""}`); }));
  $$("[data-void]", p).forEach((b) => (b.onclick = () => {
    const x = pay.find((y) => y.id === b.dataset.void);
    const dlg = modal(`<h3>Cancel receipt</h3><p class="form-note">${esc(x.name)} · ${money(x.amount)} · Bill No. ${esc(x.billNo || "—")}</p>
      <p class="callout warn">Audit rule: a receipt is never deleted. It stays in the books marked <b>CANCELLED</b>, with your reason, and its bill number is not reused.</p>
      <form id="voidForm" novalidate><div class="field"><label for="v_reason">Reason *</label><input id="v_reason" maxlength="200" placeholder="e.g. Entered twice by mistake / refund given"></div>
      <div class="cta-row"><button class="btn btn-outline danger" type="submit">Cancel this receipt</button></div></form>`);
    $("#voidForm", dlg).addEventListener("submit", async (ev) => {
      ev.preventDefault(); const f = ev.target, reason = $("#v_reason", dlg).value.trim();
      if (reason.length < 5) return formError(f, "Write the reason (at least a few words).");
      try {
        await busy(f.querySelector("[type=submit]"), "Saving…", () => { const bt = F.writeBatch(db); addHistory(bt, "payments", x.id, x, { status: "void", voidReason: reason }, "Receipt cancelled: " + reason); bt.update(F.doc(db, "payments", x.id), { status: "void", voidReason: reason, voidBy: user.email, voidAt: F.serverTimestamp() }); return bt.commit(); });
        logAct("Cancelled receipt", `Bill No. ${x.billNo || "—"} · ${x.name}`, reason); toast("Receipt cancelled."); dlg.close(); tPayments(p);
      } catch (e) { formError(f, errText(e)); }
    });
  }));
  $$("[data-rc]", p).forEach((b) => (b.onclick = () => busy(b, "…", async () => { const x = pay.find((y) => y.id === b.dataset.rc); const st = await findStudent(x.uid); await receiptPdf(x, st); }).catch((e) => toast(errText(e), "error"))));
  $$("[data-ok],[data-no]", p).forEach((b) => (b.onclick = async () => {
    const id = b.closest("[data-id]").dataset.id, ok = b.hasAttribute("data-ok");
    try {
      await busy(b, "…", () => setStatus([id], ok)); toast(ok ? "Payment verified." : "Payment rejected."); tPayments(p);
      const x = pay.find((y) => y.id === id), st = x && await findStudent(x.uid).catch(() => null);
      if (x && st) waPrompt({ name: x.name, phone: st.phone }, ok
        ? `Hello ${x.name}, we have received your payment of ${money(x.amount)}${x.purpose ? " (" + x.purpose + ")" : ""}. Thank you! Your receipt is ready in the portal: ${PORTAL_URL}${WA_SIGN}`
        : `Hello ${x.name}, we could not verify your payment of ${money(x.amount)}${x.utr ? " (UTR " + x.utr + ")" : ""}. Please check it in your UPI app and submit again from ${PORTAL_URL}, or reply here.${WA_SIGN}`,
        ok ? "Payment verified — send a thank-you" : "Payment rejected — tell the parent");
    }
    catch (e) { toast(errText(e), "error"); }
  }));
  $$("[data-copy]", p).forEach((b) => (b.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(b.dataset.copy).then(() => { b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1500); }); }));
  $$("[data-shot]", p).forEach((b) => (b.onclick = () => { const x = pay.find((y) => y.id === b.dataset.shot); modal(`<h3>Payment screenshot</h3><p class="form-note">${esc(x.name)} · ${money(x.amount)} · UTR ${esc(x.utr || "")}</p><img class="shot-full" src="${safePhoto(x.shot)}" alt="Payment screenshot">`); }));
  const sels = () => $$(".pay-sel:checked", p);
  const syncSel = () => { const v = $("#verifySel"); if (v) { v.disabled = !sels().length; v.textContent = sels().length ? `Verify selected (${sels().length})` : "Verify selected"; } };
  $$(".pay-sel", p).forEach((c) => (c.onchange = syncSel));
  if ($("#selAll")) $("#selAll").onclick = () => { const all = $$(".pay-sel", p).filter((c) => !c.closest(".pay-card").hidden); const on = !all.every((c) => c.checked); all.forEach((c) => (c.checked = on)); syncSel(); };
  if ($("#verifySel")) $("#verifySel").onclick = async (ev) => {
    const ids = sels().map((c) => c.closest("[data-id]").dataset.id);
    try { await busy(ev.currentTarget, "Verifying…", () => setStatus(ids, true)); toast(`${ids.length} payment${ids.length > 1 ? "s" : ""} verified.`); tPayments(p); } catch (e) { toast(errText(e), "error"); }
  };
  $("#payQ").oninput = () => { const q = $("#payQ").value.trim().toLowerCase(); $$("#pendList .pay-card", p).forEach((c) => (c.hidden = !!q && !c.textContent.toLowerCase().includes(q))); };
  let matched = [];
  if ($("#bankGo")) $("#bankGo").onclick = () => {
    const found = new Set(($("#bankText").value.match(/(?<!\d)\d{12}(?!\d)/g) || []));
    matched = pend.filter((x) => x.utr && found.has(x.utr));
    $$("#pendList .pay-card", p).forEach((c) => { const hit = found.has(c.dataset.utr); $(".match-flag", c).hidden = !hit; c.classList.toggle("matched", hit); });
    $("#bankOut").textContent = found.size ? `${found.size} UTR${found.size > 1 ? "s" : ""} in the text · ${matched.length} match${matched.length === 1 ? "es" : ""} a pending payment` : "No 12-digit UTR numbers found in the text.";
    $("#bankVerify").hidden = !matched.length; $("#bankVerify").textContent = `Verify ${matched.length} matched`;
  };
  if ($("#bankVerify")) $("#bankVerify").onclick = async (ev) => {
    try { await busy(ev.currentTarget, "Verifying…", () => setStatus(matched.map((x) => x.id), true)); toast(`${matched.length} matched payment${matched.length > 1 ? "s" : ""} verified.`); tPayments(p); } catch (e) { toast(errText(e), "error"); }
  };
  const histShown = () => { const ids = new Set($$("#payHist .pay-card", p).filter((c) => c.dataset.match === "1").map((c) => c.dataset.id)); return done.filter((x) => ids.has(x.id)); };
  const drawHist = () => {
    const q = $("#hpQ").value.trim().toLowerCase(), a = $("#hpFrom").value, b = $("#hpTo").value, stt = $("#hpSt").value, m = $("#hpM").value, h = $("#hpH").value;
    let n = 0, sum = 0;
    // totals count every matching payment; with no filter the list shows the latest 150 to stay quick
    const filtered = !!(q || a || b || stt || m || h), CAP = 150;
    $$("#payHist .pay-card", p).forEach((c) => {
      const ok = (!q || c.textContent.toLowerCase().includes(q)) && (!a || c.dataset.day >= a) && (!b || c.dataset.day <= b) && (!stt || c.dataset.st === stt) && (!m || c.dataset.m === m) && (!h || c.dataset.heads.split("|").includes(h));
      if (ok) { n++; $(".sl", c).textContent = n; if (c.dataset.st === "verified") sum += +c.dataset.amt; }
      c.dataset.match = ok ? "1" : ""; c.hidden = !ok || (!filtered && n > CAP);
    });
    $("#hpMore").textContent = !filtered && n > CAP ? `Showing the latest ${CAP} of ${n}. Search or choose dates to see the rest.` : "";
    $("#hpSum").textContent = `${plural(n, "payment")} shown · ${money(sum)} received${a || b ? ` (${a ? fmtDate(a) : "start"} – ${b ? fmtDate(b) : "today"})` : ""}`;
  };
  $$("#payFilters input, #payFilters select", p).forEach((el) => (el.oninput = drawHist));
  $$("[data-range]", p).forEach((c) => (c.onclick = () => {
    const t = istDay(), y = t.slice(0, 4), mo = t.slice(0, 7), r = c.dataset.range;
    const lastM = plusMonths(mo + "-01", -1).slice(0, 7);
    $("#hpFrom").value = r === "month" ? mo + "-01" : r === "last" ? lastM + "-01" : r === "year" ? y + "-01-01" : "";
    $("#hpTo").value = r === "last" ? lastDayBefore(mo + "-01") : "";
    $$("[data-range]", p).forEach((x) => x.classList.toggle("on", x === c)); drawHist();
  }));
  drawHist();
  if ($("#payOlder")) $("#payOlder").onclick = (ev) => busy(ev.currentTarget, "Loading…", () => tPayments(p, true)).catch((e) => toast(errText(e), "error"));
  chargesBlock($("#chgBox"), stl, () => tPayments(p)).catch((e) => ($("#chgBox").innerHTML = `<p class="callout bad">${esc(errText(e))}</p>`));
  $("#payCsv").onclick = () => csv("payments.csv", [["Date", "Bill No.", "Student ID", "Name"].concat(HEADS, ["Total", "Method", "UTR", "Status", "Verified by"])].concat(pend.concat(histShown()).map((x) => { const it = payItems(x); return [fmtDate(x.createdAt), x.billNo || "", x.studentId, x.name].concat(HEADS.map((h) => it[h] || ""), [x.amount, x.method, x.utr || "", x.status, x.verifiedBy || ""]); })));
}
function csv(name, rows) {
  const q = (v) => { v = String(v == null ? "" : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  download(name, new Blob(["﻿" + rows.map((r) => r.map(q).join(",")).join("\n")], { type: "text/csv" }));
}

// ---------- students

// ---------- renew students for the current session
async function renewStudents(list) {
  const ss = A.session; if (!sessionOpen(ss)) throw new Error("Open a session first (Settings → Session).");
  for (let i = 0; i < list.length; i += 200) {
    const b = F.writeBatch(db);
    list.slice(i, i + 200).forEach((x) => {
      b.update(F.doc(db, "students", x.id), { status: "active", session: ss.id, validTill: ss.end, updatedAt: F.serverTimestamp() });
      if (x.studentId) b.set(F.doc(db, "roster", x.id), { name: x.name, studentId: x.studentId, program: x.program || "", batch: x.batch || "", status: "active" });
    });
    await b.commit();
  }
  logAct("Renewed students", ss.name, `${list.length} student(s)`); A.students = null; A.former = null;
}

async function tStudents(p) {
  let st = await students(true), withFormer = false;
  p.innerHTML = `${A.session ? `<p class="session-chip"><span>${esc(A.session.name)}</span> ${monthSpan(A.session.start, A.session.end)} · ${sessionOpen(A.session) ? "open" : "closed"}</p>` : ""}<div class="toolbar"><button type="button" class="btn btn-coral btn-sm" id="renewAll" hidden>Renew</button><input type="search" id="sQ" placeholder="Search name, ID or phone" aria-label="Search students"><select id="sF" aria-label="Filter by status"><option value="active">Active</option><option value="inactive">Inactive</option><option value="rejected">Not approved</option><option value="">All</option></select></div><p class="list-count" id="sCount"></p><div id="sList" class="student-list"></div>`;
  const draw = async () => {
    const q = $("#sQ").value.trim().toLowerCase(), f = $("#sF").value;
    // former students are read only when the list asks for them (Inactive, Not approved, All, or a search)
    if (!withFormer && f !== "active") {
      withFormer = true; $("#sCount").textContent = "Loading former students…";
      try { st = st.concat(await formerStudents(true)); } catch (e) { toast(errText(e), "error"); }
    }
    const list = st.filter((s) => (!f || s.status === f) && (!q || [s.name, s.studentId, s.phone].some((v) => String(v || "").toLowerCase().includes(q))))
      .sort((a, b) => String(a.name).localeCompare(b.name));
    $("#sCount").textContent = `${plural(list.length, "student")}${f ? " · " + ($("#sF").selectedOptions[0] || {}).textContent : ""} · ${st.filter((x) => x.status === "active").length} active in total`;
    $("#sList").innerHTML = list.length ? list.map((s, i) => `<button type="button" class="student-row" data-open="${s.id}"><span class="sl">${i + 1}</span>${safePhoto(s.photo) ? `<img src="${safePhoto(s.photo)}" alt="" class="avatar">` : `<span class="avatar"></span>`}
      <span class="sr-info"><b>${esc(s.name)}</b><small>${esc([s.studentId || "—", s.program, s.package, s.batch || "no batch"].filter(Boolean).join(" · "))}</small></span><span class="sr-badges">${badge(s.status)}${s.batchReq ? ` <span class="badge info">Batch change asked</span>` : ""}${s.deleteRequested ? ` <span class="badge bad">Deletion requested</span>` : ""}</span></button>`).join("")
      : `<p class="empty">No students match.</p>`;
    $$("[data-open]", p).forEach((b) => (b.onclick = () => openStudent(b.dataset.open)));
    const rb = $("#renewAll"), ren = list.filter((x) => x.status === "inactive" && x.studentId);
    rb.hidden = !(sessionOpen(A.session) && ren.length && f === "inactive");
    rb.textContent = `Renew ${ren.length} for ${A.session ? A.session.name : "this session"}`;
    rb.onclick = async () => {
      if (rb.dataset.confirm !== "1") { rb.dataset.confirm = "1"; rb.textContent = `Tap again to renew ${ren.length} student(s)`; return; }
      rb.dataset.confirm = "";
      try { await busy(rb, "Renewing…", () => renewStudents(ren)); toast(`${ren.length} student(s) renewed.`); tStudents(p); } catch (e) { toast(errText(e), "error"); }
    };
  };
  $("#sQ").oninput = draw; $("#sF").onchange = draw; draw();
}

async function openStudent(id) {
  const s = await findStudent(id); if (!s) return;
  const [att, pay, certs] = await Promise.all([
    F.getDocs(F.query(F.collection(db, "attendance"), F.where("uid", "==", id))).then((r) => r.docs.map((d) => d.data())).catch(() => []),
    F.getDocs(F.query(F.collection(db, "payments"), F.where("uid", "==", id))).then(docsOf).catch(() => []),
    F.getDocs(F.query(F.collection(db, "certificates"), F.where("uid", "==", id))).then((r) => r.docs.map((d) => Object.assign({ id: d.id }, d.data()))).catch(() => []),
  ]);
  const dlg = modal(`<div class="app-head">${safePhoto(s.photo) ? `<img src="${safePhoto(s.photo)}" alt="" class="avatar-lg">` : ""}<div><h3>${esc(s.name)}</h3><p>${esc(s.studentId || "No ID yet")} ${badge(s.status)}</p></div></div>
    ${s.deleteRequested ? `<p class="callout warn">Asked for data deletion on ${fmtDate(s.deleteRequestedAt)}.</p>` : ""}
    <dl class="info-grid"><dt>Born</dt><dd>${fmtDate(s.dob)} (age ${ageOn(s.dob)})</dd><dt>Phone</dt><dd><a href="tel:${esc(s.phone)}">${esc(s.phone)}</a></dd><dt>Emergency</dt><dd>${esc(s.emergency)}</dd><dt>Guardian</dt><dd>${esc(s.guardian || "—")}</dd>
      <dt>Package</dt><dd>${esc([s.package, s.batch].filter(Boolean).join(" · ") || "—")}</dd><dt>Blood</dt><dd>${esc(s.blood || "—")}</dd><dt>Address</dt><dd>${esc(s.address || "—")}</dd><dt>Attendance</dt><dd>${att.length} days total</dd>
      <dt>Payments</dt><dd>${pay.length ? pay.map((x) => `${esc(x.purpose)}: ${money(x.amount)} ${badge(x.status)}${x.billNo ? ` · Bill ${esc(x.billNo)}` : ""}`).join("<br>") : "None"}</dd><dt>Age proof</dt><dd>${s.proofType ? `${esc(s.proofType)} <button type="button" class="btn-link" id="msProof">View</button>` : "—"}</dd><dt>Certificates</dt><dd>${certs.length ? certs.map((c) => `${esc(c.title)} (${esc(c.id)})`).join("<br>") : "None"}</dd><dt>Email</dt><dd>${esc(s.email || "—")}</dd></dl>
    <div class="cta-row"><button type="button" class="btn btn-outline btn-sm" id="msForm">Admission form (PDF)</button><button type="button" class="btn btn-outline btn-sm" id="msHist">Change history</button>${s.status === "inactive" && s.studentId && sessionOpen(A.session) ? `<button type="button" class="btn btn-coral btn-sm" id="msRenew">Renew for ${esc(A.session.name)}</button>` : ""}${s.phone ? `<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="${waLink(s.phone, `Hello ${s.name}, `)}">WhatsApp</a>` : ""}</div>
    ${att.length ? `<h4 class="mini-h">Recent attendance</h4>${attTable(att.slice().sort((a, b) => b.day.localeCompare(a.day)).slice(0, 10), true)}` : ""}
    <form id="editStu" class="form-grid" novalidate>
      <h4 class="full mini-h">Edit details</h4>
      <div class="field full"><label>Full name *</label><input name="name" maxlength="80" value="${esc(s.name)}"></div>
      <div class="field"><label>Date of birth *</label><input type="date" name="dob" value="${esc(s.dob)}"></div>
      <div class="field"><label>Gender</label><select name="gender">${opts(["Male", "Female", "Other", "Prefer not to say"], s.gender, "Select")}</select></div>
      <div class="field"><label>Phone *</label><input name="phone" type="tel" inputmode="numeric" maxlength="14" value="${esc(s.phone)}"></div>
      <div class="field"><label>Emergency *</label><input name="emergency" type="tel" inputmode="numeric" maxlength="14" value="${esc(s.emergency)}"></div>
      <div class="field"><label>Parent / guardian</label><input name="guardian" maxlength="80" value="${esc(s.guardian || "")}"></div>
      <div class="field"><label>Blood group</label><select name="blood">${opts(BLOOD, s.blood, "Select")}</select></div>
      <div class="field full"><label>Address</label><textarea name="address" rows="2" maxlength="300">${esc(s.address || "")}</textarea></div>
      <div class="field"><label>Program</label><select name="program">${opts(PROGRAMS, s.program)}</select></div>
      <div class="field"><label>Package</label><select name="pkg">${pkgOpts(A.fees, s.package)}</select></div>
      <div class="field"><label>Batch time <span class="hint">(students / limit)</span></label><select name="batch">${batchOpts(s.batch, batchCounts(A.students, s.id), "No batch")}</select>${s.batchReq ? `<small class="form-note warn-t">Asked to move to ${esc(s.batchReq)}</small>` : ""}</div>
      ${s.studentId ? `<div class="field"><label>Valid till</label><input type="date" name="validTill" value="${esc(s.validTill || "")}"></div>
      <div class="field"><label>Status</label><select name="status"><option value="active"${s.status === "active" ? " selected" : ""}>Active</option><option value="inactive"${s.status === "inactive" ? " selected" : ""}>Inactive</option></select></div>` : ""}
      <div class="field full"><label>Photo</label><div class="photo-row"><img class="photo-prev" id="e_prev" alt="" ${safePhoto(s.photo) ? `src="${safePhoto(s.photo)}"` : "hidden"}><input type="file" accept="image/*" id="e_photo"></div></div>
      <div class="cta-row full"><button class="btn btn-solid btn-sm" type="submit">Save changes</button>${s.studentId ? `<button class="btn btn-outline btn-sm" type="button" id="stuCard">Download membership card</button><button class="btn btn-outline btn-sm" type="button" id="stuCert">Issue certificate</button>` : ""}</div></form>`);
  $("#msForm", dlg).onclick = (ev) => busy(ev.currentTarget, "Preparing…", () => admissionFormPdf(s, admissionBill(pay))).catch((e) => toast(errText(e), "error"));
  if ($("#msProof", dlg)) $("#msProof", dlg).onclick = () => viewProof(s);
  $("#msHist", dlg).onclick = () => showHistory("students", s.id, `${s.name} (${s.studentId || "applicant"})`);
  if ($("#msRenew", dlg)) $("#msRenew", dlg).onclick = (ev) => busy(ev.currentTarget, "Renewing…", () => renewStudents([s])).then(() => { toast("Renewed."); dlg.close(); showTab(A.tab); }).catch((e) => toast(errText(e), "error"));
  const f = $("#editStu", dlg); let photo = safePhoto(s.photo);
  f.pkg.onchange = () => wirePkgBatch(f.pkg, f.batch, null, A.fees, "No batch");
  $("#e_photo", dlg).onchange = async (e) => { try { photo = await compressPhoto(e.target.files[0]); $("#e_prev", dlg).src = photo; $("#e_prev", dlg).hidden = false; } catch (err) { e.target.value = ""; formError(f, err.message); } };
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(f, "");
    const d = { name: f.name.value.trim(), dob: f.dob.value, gender: f.gender.value, phone: normPhone(f.phone.value), emergency: normPhone(f.emergency.value),
      guardian: f.guardian.value.trim(), blood: f.blood.value, address: f.address.value.trim(), program: f.program.value, package: f.pkg.value, batch: f.batch.value, photo };
    if (s.studentId) { d.validTill = f.validTill.value; d.status = f.status.value; }
    if (d.name.length < 2) return formError(f, "Enter the student's name.");
    if (!d.dob || ageOn(d.dob) < 3) return formError(f, "Check the date of birth.");
    if (!/^[6-9]\d{9}$/.test(d.phone) || !/^[6-9]\d{9}$/.test(d.emergency)) return formError(f, "Enter valid 10-digit phone numbers.");
    if (d.batch !== s.batch && (d.status || s.status) === "active") {
      const cnt = batchCounts(await students(true), id);
      if (batchFull(d.batch, cnt)) return formError(f, `${d.batch} already has ${cnt[d.batch]} students (limit ${batchInfo(d.batch).cap}). Choose another batch, or raise the limit in Batches.`);
    }
    if (d.batch === s.batchReq) d.batchReq = "";
    try {
      await busy(f.querySelector("[type=submit]"), "Saving…", async () => {
        const bt = F.writeBatch(db);
        addHistory(bt, "students", id, s, d, "Edited by office");
        bt.update(F.doc(db, "students", id), Object.assign({ updatedAt: F.serverTimestamp() }, d));
        if (s.studentId) bt.set(F.doc(db, "roster", id), { name: d.name, studentId: s.studentId, program: d.program, batch: d.batch, status: d.status });
        await bt.commit();
      });
      Object.assign(s, d); logAct("Edited student", `${s.name} (${s.studentId || s.id})`); toast("Saved."); dlg.close(); showTab(A.tab);
    } catch (e) { formError(f, errText(e)); }
  });
  if (s.studentId) {
    $("#stuCard", dlg).onclick = async () => {
      const cv = document.createElement("canvas");
      drawIdCard(cv, s, await loadImage("assets/dsf-logo.png").catch(() => null), safePhoto(s.photo) ? await loadImage(s.photo).catch(() => null) : null);
      cv.toBlob((b) => download(s.studentId + ".png", b), "image/png");
    };
    $("#stuCert", dlg).onclick = () => { A.certFor = id; dlg.close(); showTab("certificates"); };
  }
}
function modal(html) {
  const d = document.createElement("dialog"); d.className = "dlg";
  d.innerHTML = `<button type="button" class="dlg-x" aria-label="Close">×</button><div class="dlg-body">${html}</div>`;
  document.body.appendChild(d); d.showModal();
  $(".dlg-x", d).onclick = () => d.close();
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  d.addEventListener("close", () => d.remove());
  return d;
}

// ---------- attendance + kiosk
async function rosterList() {
  if (A.role === "admin") return (await students()).filter((s) => s.status === "active").map((s) => ({ id: s.id, name: s.name, studentId: s.studentId, program: s.program, batch: s.batch }));
  if (!A.roster) A.roster = (await all("roster")).filter((s) => s.status === "active");
  return A.roster;
}
async function tAttendance(p) {
  const day = A.attDay || istDay();
  p.innerHTML = `<section class="form-card wide qr-card" id="qrCard"><p class="form-note">Loading check-in QR…</p></section>
    <section class="form-card wide"><div class="sec-head"><h3>Attendance</h3><div class="toolbar"><input type="date" id="attDay" value="${day}" max="${istDay()}" aria-label="Date"><button type="button" class="btn btn-outline btn-sm" id="attCsv">Export month (CSV)</button></div></div>
      <div id="attOut"><p class="form-note">Loading…</p></div>
      <form id="manual" class="manual" novalidate><label for="mSel">Mark present manually <span class="hint">(for swimmers without a phone)</span></label><div class="toolbar"><select id="mSel"><option value="">Choose student</option></select><button class="btn btn-solid btn-sm" type="submit">Mark present</button></div></form></section>
    <section class="form-card wide"><div class="sec-head"><h3>Student attendance history</h3><div class="toolbar"><select id="hSel" aria-label="Choose student"><option value="">Choose student</option></select><button type="button" class="btn btn-outline btn-sm" id="hCsv" disabled>Export CSV</button></div></div><div class="filters" id="hFilters"><label>From <input type="date" id="hFrom"></label><label>To <input type="date" id="hTo" max="${istDay()}"></label><select id="hMeth" aria-label="How"><option value="">QR + manual</option><option value="qr">QR at the pool</option><option value="manual">Marked by staff</option></select></div><div id="hOut"><p class="form-note">Choose a student to see every check-in with time, batch and arrival.</p></div></section>
    <section class="form-card wide" id="attRegister"><div class="sec-head"><h3>Attendance register</h3><button type="button" class="btn btn-outline btn-sm" id="rCsv" disabled>Export CSV</button></div>
      <p class="form-note">Everyone's attendance for any period, by batch or program. Low attendance (under 50% of open days) is highlighted.</p>
      <div class="filters"><label>From <input type="date" id="rFrom" value="${istDay().slice(0, 8)}01"></label><label>To <input type="date" id="rTo" value="${istDay()}" max="${istDay()}"></label>
        <select id="rBatch" aria-label="Batch"><option value="">All batches</option>${BATCHES.map((b) => `<option>${esc(b)}</option>`).join("")}</select>
        <select id="rProg" aria-label="Program"><option value="">All programs</option>${PROGRAMS.map((b) => `<option>${esc(b)}</option>`).join("")}</select>
        <select id="rMeth" aria-label="How"><option value="">QR + manual</option><option value="qr">QR at the pool</option><option value="manual">Marked by staff</option></select>
        <input type="search" id="rQ" placeholder="Name or Student ID" aria-label="Search register">
        <button type="button" class="btn btn-solid btn-sm" id="rGo">Show register</button></div>
      <div id="rOut"></div></section>`;
  qrCard();
  const load = async () => {
    const d = $("#attDay").value || istDay(); A.attDay = d;
    const snap = await F.getDocs(F.query(F.collection(db, "attendance"), F.where("day", "==", d)));
    const rows = snap.docs.map((x) => x.data()).sort((a, b) => (toDate(a.at) || 0) - (toDate(b.at) || 0));
    $("#attOut").innerHTML = `<p class="att-stat"><b>${rows.length}</b> present on ${fmtDate(d)}</p>` + (rows.length ? `<div class="table-wrap"><table class="table att-table"><thead><tr><th>Time</th><th>Student</th><th>ID</th><th>Batch</th><th>Arrival</th><th>How</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${fmtTime(r.at)}</td><td>${esc(r.name)}</td><td>${esc(r.studentId)}</td><td>${esc(r.batch || "—")}</td><td>${lateness(r)}</td><td>${attHow(r, true)}</td></tr>`).join("")}</tbody></table></div>` : "");
    const present = new Set(rows.map((r) => r.uid));
    const ro = await rosterList().catch(() => []);
    $("#mSel").innerHTML = `<option value="">Choose student</option>` + ro.filter((r) => !present.has(r.id)).sort((a, b) => a.name.localeCompare(b.name)).map((r) => `<option value="${r.id}">${esc(r.name)} (${esc(r.studentId)})</option>`).join("");
  };
  $("#attDay").onchange = load;
  rosterList().then((ro) => {
    $("#hSel").innerHTML = `<option value="">Choose student</option>` + ro.slice().sort((a, b) => a.name.localeCompare(b.name)).map((r) => `<option value="${esc(r.id)}">${esc(r.name)} (${esc(r.studentId)})</option>`).join("");
  }).catch(() => {});
  let hist = [], histAll = [];
  $$("#hFilters input, #hFilters select", p).forEach((el) => (el.onchange = () => $("#hSel").onchange()));
  $("#hSel").onchange = async () => {
    const id = $("#hSel").value, out = $("#hOut"); $("#hCsv").disabled = true; if (!id) { out.innerHTML = ""; return; }
    out.innerHTML = `<p class="form-note">Loading…</p>`;
    try {
      histAll = (await F.getDocs(F.query(F.collection(db, "attendance"), F.where("uid", "==", id)))).docs.map((d) => d.data()).sort((a, b) => b.day.localeCompare(a.day));
      const fa = $("#hFrom").value, fb = $("#hTo").value, fm = $("#hMeth").value;
      hist = histAll.filter((a) => (!fa || a.day >= fa) && (!fb || a.day <= fb) && (!fm || (fm === "qr" ? a.method === "qr" : a.method !== "qr")));
      const month = istDay().slice(0, 7), thisMonth = hist.filter((a) => a.day.startsWith(month)).length;
      out.innerHTML = `<div class="streak-row"><div class="streak"><b>${hist.length}</b><span>${$("#hFrom").value || $("#hTo").value || $("#hMeth").value ? "matching the filters" : "sessions in total"}</span></div><div class="streak"><b>${thisMonth}</b><span>this month</span></div><div class="streak"><b>${hist[0] ? fmtDate(hist[0].day) : "—"}</b><span>last session</span></div></div>` + (hist.length ? attTable(hist, true) : `<p class="empty">No attendance yet.</p>`);
      $("#hCsv").disabled = !hist.length;
    } catch (e) { out.innerHTML = `<p class="callout bad">${esc(errText(e))}</p>`; }
  };
  $("#hCsv").onclick = () => { const r = hist[0] || {}; csv(`attendance-${r.studentId || "student"}.csv`, [["Date", "Day", "Time", "Batch", "How", "Marked by"]].concat(hist.map((a) => [a.day, WEEKDAY(a.day), fmtTime(a.at), a.batch, a.method === "qr" ? "QR at pool" : "Marked by staff", a.markedBy || ""]))); };
  $("#manual").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const id = $("#mSel").value, d = $("#attDay").value || istDay(); if (!id) return;
    const r = (await rosterList()).find((x) => x.id === id);
    try {
      await busy(ev.target.querySelector("[type=submit]"), "Saving…", () => F.setDoc(F.doc(db, "attendance", id + "_" + d), { uid: id, name: r.name, studentId: r.studentId || "", program: r.program || "", batch: r.batch || "", day: d, at: F.serverTimestamp(), method: "manual", markedBy: (user.email || "").toLowerCase() }));
      logAct("Marked present", r.name, d);
      toast(r.name + " marked present."); load();
    } catch (e) { toast(errText(e), "error"); }
  });
  $("#attCsv").onclick = async () => {
    const m = ($("#attDay").value || istDay()).slice(0, 7);
    const snap = await F.getDocs(F.query(F.collection(db, "attendance"), F.where("day", ">=", m + "-01"), F.where("day", "<=", m + "-31")));
    const rows = snap.docs.map((x) => x.data()).sort((a, b) => a.day.localeCompare(b.day) || String(a.name).localeCompare(b.name));
    csv(`attendance-${m}.csv`, [["Date", "Time", "Student ID", "Name", "Program", "Batch", "Method"]].concat(rows.map((r) => [fmtDate(r.day), fmtTime(r.at), r.studentId, r.name, r.program, r.batch, r.method])));
  };
  let reg = [];
  $("#rGo").onclick = (ev) => busy(ev.currentTarget, "Loading…", async () => {
    const a = $("#rFrom").value, b = $("#rTo").value || istDay(), out = $("#rOut");
    if (!a || a > b) { out.innerHTML = `<p class="callout warn">Choose a start date before the end date.</p>`; return; }
    const [snap, ro] = await Promise.all([F.getDocs(F.query(F.collection(db, "attendance"), F.where("day", ">=", a), F.where("day", "<=", b))), A.role === "admin" ? students().then((l) => l.map((x) => ({ id: x.id, name: x.name, studentId: x.studentId, batch: x.batch, program: x.program, status: x.status }))) : all("roster").catch(() => [])]);
    const meth = $("#rMeth").value, bt = $("#rBatch").value, pg = $("#rProg").value, q = $("#rQ").value.trim().toLowerCase();
    const rows = snap.docs.map((d) => d.data()).filter((r) => !meth || (meth === "qr" ? r.method === "qr" : r.method !== "qr"));
    const days = []; for (let d = a; d <= b; d = plusDays(d, 1)) days.push(d);
    const openDays = Math.max(1, days.filter(isOpenDay).length);
    const by = {}; rows.forEach((r) => { (by[r.uid] = by[r.uid] || []).push(r.day); });
    const people = ro.filter((r) => r.status === "active" || by[r.id]).map((r) => ({ id: r.id, name: r.name, studentId: r.studentId, batch: r.batch, program: r.program, n: (by[r.id] || []).length, last: (by[r.id] || []).sort().pop() || "" }))
      .filter((r) => (!bt || r.batch === bt) && (!pg || r.program === pg) && (!q || [r.name, r.studentId].some((v) => String(v || "").toLowerCase().includes(q))))
      .sort((x, y) => String(x.name).localeCompare(y.name));
    reg = people.map((r) => Object.assign(r, { pct: Math.round((r.n / openDays) * 100) }));
    const total = reg.reduce((x, r) => x + r.n, 0), low = reg.filter((r) => r.pct < 50).length;
    out.innerHTML = `<div class="streak-row"><div class="streak"><b>${reg.length}</b><span>students</span></div><div class="streak"><b>${total}</b><span>check-ins</span></div><div class="streak"><b>${openDays}</b><span>open days</span></div><div class="streak"><b>${low}</b><span>below 50%</span></div></div>`
      + (reg.length ? `<div class="table-wrap"><table class="table reg-table"><thead><tr><th>#</th><th>Student</th><th>ID</th><th>Batch</th><th>Present</th><th>%</th><th>Last came</th></tr></thead><tbody>${reg.map((r, i) => `<tr class="${r.pct < 50 ? "low" : ""}"><td data-l="#">${i + 1}</td><td data-l="Student"><b>${esc(r.name)}</b></td><td data-l="ID">${esc(r.studentId || "—")}</td><td data-l="Batch">${esc(r.batch || "—")}</td><td data-l="Present">${r.n} / ${openDays}</td><td data-l="%"><span class="pct"><span style="width:${Math.min(100, r.pct)}%"></span></span> ${r.pct}%</td><td data-l="Last came">${r.last ? fmtDate(r.last) : "—"}</td></tr>`).join("")}</tbody></table></div>` : `<p class="empty">No students match these filters.</p>`);
    $("#rCsv").disabled = !reg.length;
  }).catch((e) => toast(errText(e), "error"));
  $("#rCsv").onclick = () => csv(`attendance-register-${$("#rFrom").value}-to-${$("#rTo").value}.csv`, [["#", "Name", "Student ID", "Program", "Batch", "Present", "Percent", "Last came"]].concat(reg.map((r, i) => [i + 1, r.name, r.studentId, r.program, r.batch, r.n, r.pct + "%", r.last ? fmtDate(r.last) : ""])));
  load();
}


// ---------- the fixed check-in QR (printed once and kept at the pool)
const checkinUrl = (code) => new URL("attend?c=" + encodeURIComponent(code), location.href).href;
async function getKiosk() { const d = await F.getDoc(F.doc(db, "kiosk", "current")); return d.exists() && d.data().code && !d.data().day ? d.data() : null; }
function newCode() { const a = new Uint8Array(18); crypto.getRandomValues(a); return Array.from(a, (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join(""); }
async function getCheckin() { const d = await F.getDoc(F.doc(db, "settings", "checkin")).catch(() => null); return d && d.exists() ? d.data() : null; }
async function qrCard() {
  const box = $("#qrCard"); if (!box) return;
  const admin = A.role === "admin";
  let k = null, pt = null;
  try { [k, pt] = await Promise.all([getKiosk(), getCheckin()]); } catch (e) { box.innerHTML = `<p class="callout bad">${esc(errText(e))}</p>`; return; }
  if (!k) {
    box.innerHTML = `<h3>Check-in QR</h3><p class="form-note">Create one fixed QR code, print it and put it up at the pool. Students scan it from the Student portal; it works only within ${CHECKIN_RADIUS_M} m of the check-in point.</p>
      ${admin ? `<div class="cta-row"><button type="button" class="btn btn-coral" id="qrNew">Create check-in QR</button></div>` : `<p class="callout warn">An administrator needs to create the check-in QR.</p>`}`;
    if (admin) $("#qrNew").onclick = (ev) => busy(ev.currentTarget, "Creating…", async () => {
      const b = F.writeBatch(db);
      b.set(F.doc(db, "kiosk", "current"), { code: newCode(), at: F.serverTimestamp(), by: user.email });
      if (!pt) b.set(F.doc(db, "settings", "checkin"), { lat: POOL.lat, lng: POOL.lng, acc: null, setBy: "default (Google Maps pin)", setAt: F.serverTimestamp() });
      await b.commit(); logAct("Created check-in QR"); toast("Check-in QR created."); qrCard();
    }).catch((e) => toast(errText(e), "error"));
    return;
  }
  const url = checkinUrl(k.code);
  box.innerHTML = `<div class="qr-fixed"><div class="qr-fixed-code" role="img" aria-label="Check-in QR code">${qrSvg(url)}</div>
    <div><h3>Check-in QR</h3><p class="form-note">This code stays the same. Print it and keep it at the pool. A check-in counts only within <b>${CHECKIN_RADIUS_M} m</b> of the check-in point, once a day per student.</p>
      <p class="form-note">Check-in point: ${pt ? `${pt.lat.toFixed(6)}, ${pt.lng.toFixed(6)} · ${pt.acc ? `set at the pool (±${pt.acc} m)` : esc(pt.setBy || "")} · ${fmtDate(pt.setAt)}` : `<b>not set</b>`}</p>
      ${pt && !pt.acc ? `<p class="callout warn">For the ${CHECKIN_RADIUS_M} m check to be accurate, stand next to the QR poster with location on and tap <b>Set check-in point here</b>.</p>` : ""}
      <div class="cta-row"><button type="button" class="btn btn-coral btn-sm" id="qrPrint">Download poster (PDF)</button><button type="button" class="btn btn-outline btn-sm" id="kioskGo">Show full screen</button>
      ${admin ? `<button type="button" class="btn btn-outline btn-sm" id="qrPoint">Set check-in point here</button><button type="button" class="btn btn-outline btn-sm danger" id="qrReplace">Replace QR…</button>` : ""}</div>
      <p class="form-note" id="qrMsg" aria-live="polite"></p></div></div>`;
  $("#qrPrint").onclick = (ev) => busy(ev.currentTarget, "Preparing…", () => qrPosterPdf(url)).catch((e) => toast(errText(e), "error"));
  $("#kioskGo").onclick = openKiosk;
  if (!admin) return;
  $("#qrReplace").onclick = async (ev) => {
    const b = ev.currentTarget; if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Old poster stops working. Tap to confirm"; return; }
    try { await F.setDoc(F.doc(db, "kiosk", "current"), { code: newCode(), at: F.serverTimestamp(), by: user.email }); logAct("Replaced check-in QR"); toast("New QR created. Print the new poster."); qrCard(); }
    catch (e) { toast(errText(e), "error"); }
  };
  $("#qrPoint").onclick = (ev) => {
    const b = ev.currentTarget, msg = $("#qrMsg");
    if (!navigator.geolocation) { msg.textContent = "This device can't share its location."; return; }
    b.disabled = true; msg.textContent = "Getting an accurate position… stay next to the QR poster.";
    let best = null;
    const w = navigator.geolocation.watchPosition((pos) => {
      const c = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: Math.round(pos.coords.accuracy || 999) };
      if (!best || c.acc < best.acc) best = c;
      msg.textContent = `Best so far: ±${best.acc} m${best.acc <= 10 ? " — good" : ""}`;
    }, (e) => { msg.textContent = e.code === 1 ? "Location permission denied." : "Couldn't get a position."; }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    setTimeout(async () => {
      navigator.geolocation.clearWatch(w); b.disabled = false;
      if (!best) return;
      const d = distanceM(best, POOL);
      if (d > 500) { msg.textContent = `This position is ${Math.round(d)} m from the pool on Google Maps. Set the point while you are at the pool.`; return; }
      try {
        await F.setDoc(F.doc(db, "settings", "checkin"), { lat: Math.round(best.lat * 1e6) / 1e6, lng: Math.round(best.lng * 1e6) / 1e6, acc: best.acc, setBy: user.email, setAt: F.serverTimestamp() });
        logAct("Set check-in point", `${best.lat.toFixed(6)}, ${best.lng.toFixed(6)}`, `±${best.acc} m`); toast(`Check-in point saved (±${best.acc} m).`); qrCard();
      } catch (e) { msg.textContent = errText(e); }
    }, 12000);
  };
}

async function openKiosk() {
  let k = null; try { k = await getKiosk(); } catch (e) { /* shown below */ }
  if (!k) { toast(A.role === "admin" ? "Create the check-in QR first (Attendance tab)." : "An administrator needs to create the check-in QR first.", "error"); if (A.tab !== "attendance") showTab("attendance"); return; }
  const ov = document.createElement("div"); ov.className = "kiosk"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Check-in QR code");
  ov.innerHTML = `<div class="kiosk-inner"><p class="eyebrow">Dreamer Swimming Foundation</p><h2>Scan to check in</h2><div class="kiosk-qr" id="kQr">${qrSvg(checkinUrl(k.code))}</div>
    <p class="kiosk-sub">Open the Student portal → “Scan QR to mark present”. Works within ${CHECKIN_RADIUS_M} m of the pool.</p>
    <p class="kiosk-meta"><b id="kCount">0</b> checked in today</p><button type="button" class="btn btn-outline" id="kExit">Close</button></div>`;
  document.body.appendChild(ov); document.body.style.overflow = "hidden";
  let lock = null; try { lock = await navigator.wakeLock.request("screen"); } catch (e) { /* optional */ }
  const count = async () => { try { const s = await F.getDocs(F.query(F.collection(db, "attendance"), F.where("day", "==", istDay()))); $("#kCount", ov).textContent = s.size; } catch (e) { /* ignore */ } };
  count(); const tick = setInterval(count, 20000);
  const close = () => { clearInterval(tick); if (lock) lock.release().catch(() => {}); document.body.style.overflow = ""; ov.remove(); document.removeEventListener("keydown", esc_); if (A.tab === "attendance") showTab("attendance"); };
  const esc_ = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc_);
  $("#kExit", ov).onclick = close;
}

// ---------- certificates
async function tCertificates(p) {
  const [st, certs] = await Promise.all([allStudents(), all("certificates")]);
  A.certs = certs.sort((a, b) => b.id.localeCompare(a.id));
  const active = st.filter((s) => s.studentId).sort((a, b) => a.name.localeCompare(b.name));
  p.innerHTML = `<form class="form-card wide" id="certForm" novalidate><h3>Issue a certificate</h3><div class="form-grid">
      <div class="field"><label for="c_stu">Student *</label><select id="c_stu"><option value="">Choose student</option>${active.map((s) => `<option value="${s.id}"${A.certFor === s.id ? " selected" : ""}>${esc(s.name)} (${esc(s.studentId)})</option>`).join("")}</select></div>
      <div class="field"><label for="c_kind">Type *</label><select id="c_kind">${Object.entries(CERT_KINDS).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join("")}</select></div>
      <div class="field" id="c_levelWrap"><label for="c_level">Level completed</label><select id="c_level">${opts(LEVELS)}</select></div>
      <div class="field full" id="c_detWrap" hidden><label for="c_det">Details * <span class="hint">(printed on the certificate)</span></label><input id="c_det" maxlength="90" placeholder="e.g. 1st place, 50 m freestyle, District Swimming Meet 2026"></div>
      <div class="field"><label for="c_date">Date of issue</label><input id="c_date" type="date" value="${istDay()}" max="${istDay()}"></div>
    </div><div class="cta-row"><button class="btn btn-coral" type="submit">Issue certificate</button></div></form>
    <section class="form-card wide"><h3>Issued certificates (${A.certs.length})</h3><div id="certList"></div></section>`;
  A.certFor = null;
  const sync = () => { const k = $("#c_kind").value; $("#c_levelWrap").hidden = k !== "level"; $("#c_detWrap").hidden = !["achievement", "participation"].includes(k); };
  $("#c_kind").onchange = sync; sync();
  const drawList = () => {
    $("#certList").innerHTML = A.certs.length ? A.certs.map((c, i) => `<div class="mini-row"><span><b>${esc(c.name)}</b> <small>${esc(c.studentId)}</small><small>${esc(c.heading)}: ${esc(c.title)} · ${fmtDate(c.issuedOn)} · ${esc(c.id)}</small></span>
      <span class="row-actions">${badge(c.status)}<button type="button" class="btn btn-outline btn-sm" data-dl="${i}">Download</button><button type="button" class="btn btn-outline btn-sm" data-rv="${i}">${c.status === "valid" ? "Revoke" : "Restore"}</button></span></div>`).join("") : `<p class="empty">No certificates yet.</p>`;
    $$("[data-dl]", p).forEach((b) => (b.onclick = () => downloadCertificate(A.certs[+b.dataset.dl])));
    $$("[data-rv]", p).forEach((b) => (b.onclick = async () => {
      const c = A.certs[+b.dataset.rv], status = c.status === "valid" ? "revoked" : "valid";
      try {
        await busy(b, "…", async () => { const bt = F.writeBatch(db); bt.update(F.doc(db, "certificates", c.id), { status }); bt.update(F.doc(db, "cert_public", c.id), { status }); await bt.commit(); });
        c.status = status; drawList(); toast(status === "valid" ? "Certificate restored." : "Certificate revoked.");
      } catch (e) { toast(errText(e), "error"); }
    }));
  };
  drawList();
  $("#certForm").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = ev.target; formError(f, "");
    const s = active.find((x) => x.id === $("#c_stu").value), kind = $("#c_kind").value, K = CERT_KINDS[kind], det = $("#c_det").value.trim();
    if (!s) return formError(f, "Choose the student.");
    if (!K.title && kind !== "level" && det.length < 3) return formError(f, "Enter the details to print on the certificate.");
    const title = kind === "level" ? $("#c_level").value : K.title || det, issuedOn = $("#c_date").value || istDay();
    try {
      const no = await busy(f.querySelector("[type=submit]"), "Issuing…", () => F.runTransaction(db, async (tx) => {
        const cRef = F.doc(db, "meta", "counters"), c = await tx.get(cRef), y = issuedOn.slice(0, 4);
        // random suffix so certificate numbers can't be guessed on the public verification page
        const rnd = Array.from(crypto.getRandomValues(new Uint8Array(6)), (v) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[v % 32]).join("");
        const n = ((c.exists() && c.data()["c" + y]) || 0) + 1, id = `DSF-C-${y}-${pad(n)}-${rnd}`;
        tx.set(cRef, { ["c" + y]: n }, { merge: true });
        tx.set(F.doc(db, "certificates", id), { uid: s.id, name: s.name, studentId: s.studentId, kind, heading: K.heading, title, issuedOn, status: "valid", issuedBy: user.email, createdAt: F.serverTimestamp() });
        tx.set(F.doc(db, "cert_public", id), { name: s.name, heading: K.heading, title, issuedOn, status: "valid" });
        return id;
      }));
      logAct("Issued certificate", no); toast(`Certificate ${no} issued.`); tCertificates(p);
    } catch (e) { formError(f, errText(e)); }
  });
}

// ---------- trainers / staff
async function tTrainers(p) {
  const list = (await all("staff")).sort((a, b) => String(a.name).localeCompare(b.name));
  const month = istDay().slice(0, 7), today = istDay();
  const att = await F.getDocs(F.query(F.collection(db, "staff_attendance"), F.where("day", ">=", month + "-01"), F.where("day", "<=", month + "-31"))).then((r) => r.docs.map((d) => d.data())).catch(() => []);
  const attN = (m) => att.filter((a) => a.mail === m).length, attToday = (m) => att.find((a) => a.mail === m && a.day === today);
  await loadBatches(A.fees);
  const theirBatches = (m) => BATCH_CFG.filter((b) => b.trainers.includes(m)).map((b) => b.name);
  p.innerHTML = `<details class="form-card wide fold" id="staffFold"><summary class="fold-sum"><span class="fold-plus" aria-hidden="true">＋</span> Add new staff</summary><form id="staffForm" novalidate><h3>Add a trainer or administrator</h3><p class="form-note">They sign in with this Google account. Trainers can open the check-in QR, see attendance and post notices. Administrators can do everything.</p><div class="form-grid">
      <div class="field"><label for="t_email">Gmail address *</label><input id="t_email" type="email" autocomplete="off" placeholder="name@gmail.com"></div>
      <div class="field"><label for="t_name">Name *</label><input id="t_name" maxlength="60"></div>
      <div class="field"><label for="t_phone">Phone</label><input id="t_phone" type="tel" inputmode="numeric" maxlength="14"></div>
      <div class="field"><label for="t_spec">Speciality</label><input id="t_spec" maxlength="60" placeholder="e.g. Beginners, Competitive, Lifeguard"></div>
      <div class="field"><label for="t_role">Role</label><select id="t_role"><option value="trainer">Trainer</option><option value="admin">Administrator</option></select></div>
      ${staffProfileFields({}, {}, "t")}
    </div><div class="cta-row"><button class="btn btn-coral" type="submit">Add staff member</button></div></form></details>
    <section class="form-card wide"><h3>Staff (${list.length})</h3><p class="form-note">${plural(list.filter((t) => t.active).length, "active member")} · ${plural(list.filter((t) => t.role === "admin").length, "administrator")}. To change someone's Gmail address, add them again with the new address and remove the old entry.</p>${list.map((t, i) => `<div class="mini-row staff-row" data-id="${esc(t.id)}"><span><span class="sl">${i + 1}</span>${safePhoto(t.photo) ? `<img src="${safePhoto(t.photo)}" alt="" class="avatar">` : ""}<b>${esc(t.name)}</b> ${badge(t.active ? "active" : "inactive")} <small>${[t.staffNo, t.designation, t.id, t.phone, t.speciality, t.joinDate && "joined " + fmtDate(t.joinDate)].filter(Boolean).map(esc).join(" · ")}</small><small class="att-line">${attToday(t.id) ? `<span class="badge ok">In today ${fmtTime(attToday(t.id).at)}</span>` : t.active ? `<span class="badge">Not in today</span>` : ""} ${attN(t.id)} day${attN(t.id) === 1 ? "" : "s"} this month${theirBatches(t.id).length ? " · Batches: " + esc(theirBatches(t.id).join(", ")) : ""}</small></span>
      <span class="staff-acts"><select data-role aria-label="Role"${t.id === user.email.toLowerCase() ? " disabled" : ""}><option value="trainer"${t.role === "trainer" ? " selected" : ""}>Trainer</option><option value="admin"${t.role === "admin" ? " selected" : ""}>Administrator</option></select>
      ${t.active && !attToday(t.id) ? `<button type="button" class="btn btn-outline btn-sm" data-here>Mark present</button>` : `<span class="act-gap" aria-hidden="true"></span>`}<button type="button" class="btn btn-solid btn-sm" data-prof>Profile &amp; letters</button>
      ${t.id === user.email.toLowerCase() ? `<span class="you-tag">You</span>` : `<details class="more-menu"><summary class="btn btn-outline btn-sm" aria-label="More actions for ${esc(t.name)}">⋯</summary><div class="more-pop"><button type="button" data-act>${t.active ? "Deactivate" : "Activate"}</button><button type="button" class="danger-t" data-del>Remove from staff</button></div></details>`}</span></div>`).join("")}</section>`;
  const addFiles = wireStaffFiles("t", $("#staffForm"));
  $("#staffForm").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = ev.target; formError(f, "");
    const email = $("#t_email").value.trim().toLowerCase(), name = $("#t_name").value.trim(), phone = normPhone($("#t_phone").value);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return formError(f, "Enter a valid Google email address.");
    if (list.some((x) => x.id === email)) return formError(f, "This Gmail address is already on the staff list. Use Profile to change their details.");
    if (name.length < 2) return formError(f, "Enter the staff member's name.");
    if (phone && !/^[6-9]\d{9}$/.test(phone)) return formError(f, "Enter a valid 10-digit phone number, or leave it blank.");
    const pr = readStaffProfile("t", f); if (!pr) return;
    try {
      await busy(f.querySelector("[type=submit]"), "Adding…", async () => {
        const staffNo = await nextStaffNo();
        const pub = Object.assign({ name, phone, speciality: $("#t_spec").value.trim(), role: $("#t_role").value, active: true, email, staffNo, createdAt: F.serverTimestamp() }, pr.pub);
        if (addFiles.photo) pub.photo = addFiles.photo;
        await F.setDoc(F.doc(db, "staff", email), pub);
        await F.setDoc(F.doc(db, "staff_private", email), Object.assign({ updatedAt: F.serverTimestamp() }, pr.priv));
        if (addFiles.cv) await F.setDoc(F.doc(db, "staff_cv", email), Object.assign({ at: F.serverTimestamp(), by: (user.email || "").toLowerCase() }, addFiles.cv));
      });
      logAct("Added staff", email, `${$("#t_role").value}${pr.pub.designation ? " · " + pr.pub.designation : ""}${addFiles.cv ? " · CV uploaded" : ""}`);
      toast(name + " added. Open Profile to make the joining letter."); tTrainers(p);
    } catch (e) { formError(f, String(e.code || "").includes("permission-denied") && A.rulesOld ? "Not saved: the Firestore rules in Firebase are older than this app. Publish the latest firestore.rules (see the red note at the top), reload and try again." : errText(e)); }
  });
  $$("[data-id]", p).forEach((row) => {
    const id = row.dataset.id, t = list.find((x) => x.id === id);
    const upd = async (data, msg) => { try { await F.updateDoc(F.doc(db, "staff", id), data); logAct("Changed staff", id, msg); toast(msg); tTrainers(p); } catch (e) { toast(errText(e), "error"); } };
    const r = $("[data-role]", row); if (r) r.onchange = () => upd({ role: r.value }, "Role updated.");
    if ($("[data-here]", row)) $("[data-here]", row).onclick = (ev) => busy(ev.currentTarget, "…", () => markStaffPresent(t)).then(() => { toast(`${t.name} marked present today.`); tTrainers(p); }).catch((e) => toast(errText(e), "error"));
    $("[data-prof]", row).onclick = () => openStaff(t, () => (t.id === user.email.toLowerCase() ? staffPortal() : tTrainers(p)));
    const a = $("[data-act]", row); if (a) a.onclick = () => upd({ active: !t.active }, t.active ? "Deactivated." : "Activated.");
    const d = $("[data-del]", row); if (d) d.onclick = async () => {
      if (d.dataset.confirm !== "1") { d.dataset.confirm = "1"; d.textContent = "Tap to confirm"; return; }
      try { await F.deleteDoc(F.doc(db, "staff", id)); await Promise.all(["staff_private", "staff_cv"].map((c) => F.deleteDoc(F.doc(db, c, id)).catch(() => {}))); logAct("Removed staff", id); toast("Removed."); tTrainers(p); } catch (e) { toast(errText(e), "error"); }
    };
  });
}


// ---------- month calendar of attendance (trainers' own and in the Staff tab)
// days: Map "YYYY-MM-DD" → record; closed on Mondays; holidays: Map day → name
function attCalendarHtml(month, days, holidays) {
  const [y, m] = month.split("-").map(Number), first = new Date(Date.UTC(y, m - 1, 1)), n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7, today = istDay();
  let cells = "", worked = 0, open = 0;
  for (let i = 0; i < lead; i++) cells += `<span class="scal-d empty"></span>`;
  for (let d = 1; d <= n; d++) {
    const day = `${month}-${pad(d, 2)}`, dow = new Date(day + "T12:00:00Z").getUTCDay(), rec = days.get(day), hol = holidays.get(day);
    const closed = dow === 1 || !!hol, future = day > today || (day === today && !rec);   // today isn't "absent" until it's over
    if (rec) worked++;
    if (!closed && (!future || rec)) open++;
    const cls = rec ? "present" : closed ? "closed" : future ? "future" : "absent";
    const tip = rec ? `Present ${fmtTime(rec.at)}${rec.method === "manual" ? " (marked by office)" : ""}` : hol ? hol : dow === 1 ? "Closed (Monday)" : future ? "" : "Absent";
    cells += `<span class="scal-d ${cls}${day === today ? " today" : ""}" title="${esc(tip)}"><b>${d}</b>${rec ? `<i>${esc(fmtTime(rec.at).replace(/\s?[ap]m$/i, ""))}</i>` : hol ? `<i>Hol</i>` : ""}</span>`;
  }
  const name = first.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
  return { html: `<div class="scal"><div class="scal-head"><button type="button" class="btn btn-outline btn-sm" data-cal="-1" aria-label="Previous month">‹</button><b>${name}</b><button type="button" class="btn btn-outline btn-sm" data-cal="1" aria-label="Next month"${month >= today.slice(0, 7) ? " disabled" : ""}>›</button></div>
    <div class="scal-grid">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => `<span class="scal-w">${w}</span>`).join("")}${cells}</div>
    <p class="scal-sum"><span class="scal-key present"></span> Present <b>${worked}</b> of ${open} working days <span class="scal-key absent"></span> Absent <span class="scal-key closed"></span> Closed</p></div>`, worked, open };
}
const shiftMonth = (month, k) => { const [y, m] = month.split("-").map(Number), d = new Date(Date.UTC(y, m - 1 + k, 1)); return d.toISOString().slice(0, 7); };
async function staffAttMonth(mail, month) {
  // one filter only (no composite index needed); the month is picked out here
  const snap = await F.getDocs(F.query(F.collection(db, "staff_attendance"), F.where("mail", "==", mail)));
  return new Map(snap.docs.map((d) => d.data()).filter((x) => String(x.day || "").startsWith(month + "-")).map((x) => [x.day, x]));
}
async function holidayMap() { const site = await getSite(); return new Map((site.holidays || []).map((h) => [h.slice(0, 10), h.slice(11) || "Holiday"])); }
// draws the calendar into box and lets the user move between months
async function mountStaffCalendar(box, mail, month = istDay().slice(0, 7)) {
  box.innerHTML = `<p class="form-note">Loading attendance…</p>`;
  try {
    const [days, hol] = await Promise.all([staffAttMonth(mail, month), holidayMap()]);
    box.innerHTML = attCalendarHtml(month, days, hol).html;
    $$("[data-cal]", box).forEach((b) => (b.onclick = () => mountStaffCalendar(box, mail, shiftMonth(month, +b.dataset.cal))));
  } catch (e) { box.innerHTML = `<p class="callout bad">${esc(errText(e))}</p>`; }
}
async function markStaffPresent(t, day = istDay()) {
  await F.setDoc(F.doc(db, "staff_attendance", t.id + "_" + day), { mail: t.id, name: t.name || "", day, at: F.serverTimestamp(), method: "manual", markedBy: (user.email || "").toLowerCase() });
  logAct("Marked trainer present", t.name || t.id, fmtDate(day));
}

// ---------- Batches tab (admins): batch times, how many students each may take, trainers on duty, change requests
async function tBatches(p) {
  const [stl, staff] = await Promise.all([students(true), all("staff")]);
  await loadBatches(A.fees);
  const cfg = BATCH_CFG.map((b) => Object.assign({}, b, { trainers: b.trainers.slice() }));
  const trainers = staff.filter((t) => t.active).sort((a, b) => String(a.name).localeCompare(b.name));
  const tName = (m) => (staff.find((t) => t.id === m) || {}).name || m;
  const counts = batchCounts(stl);
  const reqs = stl.filter((x) => x.status === "active" && x.batchReq).sort(byNewest("batchReqAt"));
  const draw = () => {
    p.innerHTML = `${reqs.length ? `<section class="form-card wide"><h3>Batch change requests (${reqs.length})</h3><div class="mini-list">${reqs.map((x) => {
      const full = batchFull(x.batchReq, batchCounts(stl, x.id));
      return `<div class="mini-row" data-req="${esc(x.id)}"><span><b>${esc(x.name)}</b><small>${esc(x.studentId || "")} · ${esc(x.batch || "no batch")} → <b>${esc(x.batchReq)}</b> (${counts[x.batchReq] || 0}/${batchInfo(x.batchReq).cap}) · asked ${fmtDate(x.batchReqAt)}${x.batchReqNote ? " · “" + esc(x.batchReqNote) + "”" : ""}</small></span>
        <span class="row-actions">${full ? `<span class="badge warn">Batch full</span>` : `<button type="button" class="btn btn-solid btn-sm" data-ok>Move</button>`}<button type="button" class="btn btn-outline btn-sm" data-no>Decline</button></span></div>`;
    }).join("")}</div></section>` : ""}
    <section class="form-card wide"><div class="sec-head"><h3>Batches (${cfg.length})</h3><span class="form-note">${plural(Object.values(counts).reduce((a, b) => a + b, 0), "active student")}</span></div>
      <p class="form-note">Each batch takes at most the number of students you set (20 if not changed). Full batches can't be chosen when approving an admission or moving a student. Tick the trainers who take each batch — they see it in their Trainer portal.</p>
      <div class="batch-list">${cfg.map((b, i) => {
        const n = counts[b.name] || 0, pct = Math.min(100, Math.round((n / b.cap) * 100));
        return `<fieldset class="batch-card" data-i="${i}"><div class="batch-top"><input data-bk="name" value="${esc(b.name)}" maxlength="60" aria-label="Batch name">
          <label class="inline-num">Max <input data-bk="cap" type="text" inputmode="numeric" value="${esc(b.cap)}" maxlength="3" aria-label="Maximum students"></label></div>
          <div class="batch-bar${n >= b.cap ? " full" : ""}"><span style="width:${pct}%"></span></div>
          <p class="form-note"><b>${n}</b> of ${b.cap} students${n >= b.cap ? ` · <b class="warn-t">full</b>` : ` · ${b.cap - n} places left`}</p>
          <div class="batch-tr"><span class="hint">Trainers:</span>${trainers.length ? trainers.map((t) => `<label class="chip-check"><input type="checkbox" data-tr="${esc(t.id)}"${b.trainers.includes(t.id) ? " checked" : ""}> ${esc(t.name)}</label>`).join("") : `<span class="form-note">Add trainers in the Staff tab.</span>`}
            ${b.trainers.filter((m) => !trainers.some((t) => t.id === m)).map((m) => `<label class="chip-check"><input type="checkbox" data-tr="${esc(m)}" checked> ${esc(tName(m))} (inactive)</label>`).join("")}</div>
          <div class="cta-row"><button type="button" class="btn btn-outline btn-sm" data-list>Students (${n})</button><button type="button" class="btn-link danger-t" data-rm${n ? ` disabled title="Move its ${n} students first"` : ""}>Remove batch</button></div></fieldset>`;
      }).join("")}</div>
      <div class="form-grid add-batch"><div class="field"><label for="nb_name">New batch time</label><input id="nb_name" maxlength="60" placeholder="e.g. Tue · Thu · Sat — Morning 7:20 AM"></div>
        <div class="field"><label for="nb_cap">Max students</label><input id="nb_cap" type="text" inputmode="numeric" maxlength="3" value="${BATCH_CAP}"></div></div>
      <div class="cta-row"><button type="button" class="btn btn-outline btn-sm" id="nbAdd">＋ Add batch</button><button type="button" class="btn btn-coral" id="bSave">Save batches</button></div><p class="form-error" id="bErr" role="alert"></p></section>`;
    const read = () => $$(".batch-card", p).forEach((c) => {
      const b = cfg[+c.dataset.i];
      b.newName = $("[data-bk=name]", c).value.trim(); b.capTxt = $("[data-bk=cap]", c).value.trim();
      b.trainers = $$("[data-tr]:checked", c).map((x) => x.dataset.tr);
    });
    $$(".batch-card", p).forEach((c) => {
      const b = cfg[+c.dataset.i];
      $("[data-list]", c).onclick = () => {
        const l = stl.filter((x) => x.status === "active" && x.batch === b.name).sort((a, z) => String(a.name).localeCompare(z.name));
        modal(`<h3>${esc(b.name)}</h3><p class="form-note">${l.length} of ${b.cap} students · Trainers: ${esc(b.trainers.map(tName).join(", ") || "none yet")}</p>${l.length ? `<ol class="plain-ol">${l.map((x) => `<li><b>${esc(x.name)}</b> <small>${esc(x.studentId || "")} · ${esc(x.package || "")} · ${esc(x.phone || "")}</small></li>`).join("")}</ol>` : `<p class="empty">No students in this batch.</p>`}`);
      };
      $("[data-rm]", c).onclick = () => { read(); cfg.splice(+c.dataset.i, 1); draw(); };
    });
    $("#nbAdd").onclick = () => {
      read(); const name = $("#nb_name").value.trim(), cap = Math.round(+$("#nb_cap").value);
      if (name.length < 3) return ($("#bErr").textContent = "Write the new batch time, e.g. Sunday — Morning 6:00 AM.");
      if (cfg.some((b) => (b.newName || b.name) === name)) return ($("#bErr").textContent = "That batch is already in the list.");
      cfg.push({ name, cap: cap > 0 ? cap : BATCH_CAP, trainers: [] }); draw();
    };
    $("#bSave").onclick = async (ev) => {
      read(); $("#bErr").textContent = "";
      const out = [], renamed = [];
      for (const b of cfg) {
        const name = b.newName != null ? b.newName : b.name, cap = b.capTxt != null ? Math.round(+b.capTxt) : b.cap;
        if (name.length < 3) return ($("#bErr").textContent = "Every batch needs a time / name.");
        if (out.some((x) => x.name === name)) return ($("#bErr").textContent = `“${name}” is in the list twice.`);
        if (!(cap >= 1 && cap <= 200)) return ($("#bErr").textContent = `${name}: max students must be 1 to 200.`);
        if (cap < (counts[b.name] || 0)) return ($("#bErr").textContent = `${name} already has ${counts[b.name]} students. Move some out before lowering the limit to ${cap}.`);
        if (name !== b.name) renamed.push([b.name, name]);
        out.push({ name, cap, trainers: b.trainers });
      }
      if (out.length > 40) return ($("#bErr").textContent = "Up to 40 batches.");
      try {
        await busy(ev.currentTarget, "Saving…", async () => {
          await F.setDoc(F.doc(db, "settings", "batches"), { list: out, by: (user.email || "").toLowerCase(), at: F.serverTimestamp() });
          // a renamed batch keeps its students
          for (const [from, to] of renamed) {
            const moving = stl.filter((x) => x.batch === from);
            for (let i = 0; i < moving.length; i += 200) {
              const bt = F.writeBatch(db);
              moving.slice(i, i + 200).forEach((x) => { bt.update(F.doc(db, "students", x.id), { batch: to, updatedAt: F.serverTimestamp() }); if (x.studentId) bt.set(F.doc(db, "roster", x.id), { batch: to }, { merge: true }); });
              await bt.commit();
            }
          }
        });
        setBatchCfg(out); A.students = null; A.former = null; A.roster = null;
        logAct("Changed batches", `${out.length} batches`, out.map((b) => `${b.name} max ${b.cap}${b.trainers.length ? " · " + b.trainers.map(tName).join(", ") : ""}`).join("; ").slice(0, 900));
        toast("Batches saved."); tBatches(p);
      } catch (e) { $("#bErr").textContent = errText(e); }
    };
    $$("[data-req]", p).forEach((r) => {
      const x = reqs.find((y) => y.id === r.dataset.req);
      const ok = $("[data-ok]", r);
      if (ok) ok.onclick = (ev) => busy(ev.currentTarget, "Moving…", async () => {
        const fresh = await students(true), cnt = batchCounts(fresh, x.id);
        if (batchFull(x.batchReq, cnt)) throw new Error(`${x.batchReq} is full (${cnt[x.batchReq]}/${batchInfo(x.batchReq).cap}).`);
        const bt = F.writeBatch(db), d = { batch: x.batchReq, batchReq: "" };
        addHistory(bt, "students", x.id, x, d, "Batch change requested by student");
        bt.update(F.doc(db, "students", x.id), Object.assign({ updatedAt: F.serverTimestamp() }, d));
        if (x.studentId) bt.set(F.doc(db, "roster", x.id), { batch: x.batchReq }, { merge: true });
        await bt.commit();
        logAct("Changed batch", `${x.name} (${x.studentId})`, `${x.batch || "-"} → ${x.batchReq}`);
      }).then(() => { toast(`${x.name} moved to ${x.batchReq}.`); waPrompt(x, `Hello ${x.name}, your batch is changed to ${x.batchReq} as you asked. Please come at the new time from your next class.${WA_SIGN}`, "Batch changed — tell the parent"); tBatches(p); }).catch((e) => toast(errText(e), "error"));
      $("[data-no]", r).onclick = (ev) => busy(ev.currentTarget, "…", () => F.updateDoc(F.doc(db, "students", x.id), { batchReq: "", updatedAt: F.serverTimestamp() }))
        .then(() => { logAct("Declined batch change", `${x.name} (${x.studentId})`, x.batchReq); toast("Request declined."); tBatches(p); }).catch((e) => toast(errText(e), "error"));
    });
  };
  draw();
}

// ---------- Trainer portal home: my check-in today, my attendance calendar, my batches and their students
async function tHome(p) {
  const me = (user.email || "").toLowerCase();
  await loadBatches(A.fees);
  const mine = BATCH_CFG.filter((b) => b.trainers.includes(me));
  const today = await F.getDoc(F.doc(db, "staff_attendance", me + "_" + istDay())).catch(() => null);
  const roster = mine.length ? (await all("roster").catch(() => [])).filter((x) => x.status === "active") : [];
  p.innerHTML = `<section class="form-card wide trainer-hello"><div><h3>Hello, ${esc(A.staff.name || "")}</h3><p class="form-note">${esc([A.staff.staffNo, A.staff.designation || "Trainer"].filter(Boolean).join(" · "))}</p></div>
      ${today && today.exists() ? `<p class="checked"><span aria-hidden="true">✓</span> Checked in today at ${fmtTime(today.data().at)}</p>` : `<div><p class="form-note">Scan the check-in QR poster at the pool to mark your attendance (within ${CHECKIN_RADIUS_M} m).</p><button type="button" class="btn btn-coral" id="meScan">Scan QR to check in</button></div>`}</section>
    <section class="form-card wide"><h3>My attendance</h3><div id="myCal"></div></section>
    <section class="form-card wide"><h3>My batches (${mine.length})</h3>${mine.length ? mine.map((b) => {
      const l = roster.filter((x) => x.batch === b.name).sort((a, z) => String(a.name).localeCompare(z.name));
      return `<details class="fold my-batch"><summary class="fold-sum"><b>${esc(b.name)}</b> <span class="form-note">${l.length}/${b.cap} students</span></summary>${l.length ? `<ol class="plain-ol">${l.map((x) => `<li>${esc(x.name)} <small>${esc(x.studentId || "")} · ${esc(x.program || "")}</small></li>`).join("")}</ol>` : `<p class="empty">No students yet.</p>`}</details>`;
    }).join("") : `<p class="form-note">The office hasn't assigned you to a batch yet.</p>`}</section>`;
  if ($("#meScan")) $("#meScan").onclick = openScanner;
  mountStaffCalendar($("#myCal"), me);
}

// ---------- staff QR check-in (same poster and 20 m rule as students)
async function staffCheckIn(code, shell, locate) {
  const me = (user.email || "").toLowerCase(), st = await getStaff(), day = istDay(), ref = F.doc(db, "staff_attendance", me + "_" + day);
  const prior = await F.getDoc(ref).catch(() => null);
  if (prior && prior.exists()) return shell("Already checked in today", `<p class="checked"><span aria-hidden="true">✓</span> ${esc(st.name)}, you checked in at ${fmtTime(prior.data().at)}.</p><p><a href="admin#home">Open the Trainer portal</a></p>`, "ok");
  const [pt, portal, site] = await Promise.all([F.getDoc(F.doc(db, "settings", "checkin")).then((d) => (d.exists() ? d.data() : null)).catch(() => null), getPortal(), getSite()]);
  if (!pt) return shell("Check-in isn't set up yet", `<p>An administrator needs to set up the check-in point first.</p>`, "bad");
  const hol = (site.holidays || []).find((h) => h.slice(0, 10) === day);
  if (hol) return shell("The pool is closed today", `<p>${esc(hol.slice(11) || "Holiday")}.</p>`, "bad");
  if (portal.checkinOpen === false) return shell("QR check-in is switched off", `<p>Ask the office to mark you present.</p>`, "bad");
  const go = async () => {
    shell("Confirming you're at the pool…", `<p>Please allow location access when your phone asks.</p><p class="form-note" id="locLive">Finding your position…</p><div class="spinner" aria-hidden="true"></div>`);
    let here;
    try { here = await locate({ lat: pt.lat, lng: pt.lng }); }
    catch (e) { shell("Location needed", `<p>Turn on location (precise location on iPhone), allow it for this site and try again.</p><div class="cta-row"><button type="button" class="btn btn-coral" id="retryLoc">Try again</button></div>`, "bad"); $("#retryLoc").onclick = go; return; }
    if (here.dist > CHECKIN_RADIUS_M) { shell("Move closer to the QR poster", `<p>You're about <b>${Math.round(here.dist)} m</b> away. Attendance counts only within <b>${CHECKIN_RADIUS_M} m</b>.</p><div class="cta-row"><button type="button" class="btn btn-coral" id="retryLoc">Try again</button></div>`, "bad"); $("#retryLoc").onclick = go; return; }
    try {
      await F.setDoc(ref, { mail: me, name: st.name || "", day, code, at: F.serverTimestamp(), lat: Math.round(here.lat * 1e6) / 1e6, lng: Math.round(here.lng * 1e6) / 1e6, acc: here.acc, method: "qr" });
      history.replaceState(null, "", "attend");
      shell("You're checked in", `<p class="checked big"><span aria-hidden="true">✓</span> ${esc(st.name)}</p><p>${fmtDate(day)}, ${fmtTime(new Date())}. Have a good session!</p><p><a href="admin#home">Open the Trainer portal</a></p>`, "ok");
    } catch (e) { shell("Check-in failed", `<p>${(e.code || "").includes("permission-denied") ? "This QR code isn't valid any more, or you're too far from the pool. Scan the poster again." : esc(errText(e))}</p>`, "bad"); }
  };
  go();
}

// ---------- student asks to move to another batch (the office decides; batches are limited)
function batchReqDialog(me, after) {
  const dlg = modal(`<h3>Change batch time</h3><p class="form-note">Now: <b>${esc(me.batch || "no batch")}</b>. The office moves you if the batch has a free place (each batch takes a limited number of swimmers).</p>
    <form id="brForm" novalidate><div class="field"><label for="br_b">New batch time *</label><select id="br_b">${opts(BATCHES.filter((b) => b !== me.batch), me.batchReq || "", "Choose batch")}</select></div>
    <div class="field"><label for="br_n">Reason <span class="hint">(optional)</span></label><input id="br_n" maxlength="120" placeholder="e.g. school timing changed"></div>
    <div class="cta-row"><button class="btn btn-coral" type="submit">Send request</button>${me.batchReq ? `<button type="button" class="btn btn-outline" id="brCancel">Cancel my request</button>` : ""}</div></form>`);
  const f = $("#brForm", dlg);
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(f, "");
    const b = $("#br_b", dlg).value; if (!b) return formError(f, "Choose the batch you want.");
    try {
      await busy(f.querySelector("[type=submit]"), "Sending…", () => F.updateDoc(F.doc(db, "students", user.uid), { batchReq: b, batchReqNote: $("#br_n", dlg).value.trim(), batchReqAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() }));
      Object.assign(me, { batchReq: b }); dlg.close(); toast("Request sent to the office."); after();
    } catch (e) { formError(f, errText(e)); }
  });
  if ($("#brCancel", dlg)) $("#brCancel", dlg).onclick = (ev) => busy(ev.currentTarget, "…", () => F.updateDoc(F.doc(db, "students", user.uid), { batchReq: "", batchReqNote: "", batchReqAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() }))
    .then(() => { me.batchReq = ""; dlg.close(); toast("Request cancelled."); after(); }).catch((e) => toast(errText(e), "error"));
}

// ---------- staff profile, CV and HR letters (admins)
const DESIGNATIONS = ["Head Coach", "Swimming Trainer", "Assistant Trainer", "Lifeguard", "First Aid Instructor", "Office Assistant", "Accountant", "Administrator"];
const LETTERS = {
  joining: { label: "Joining letter", title: "APPOINTMENT / JOINING LETTER" },
  experience: { label: "Experience certificate", title: "EXPERIENCE CERTIFICATE" },
  relieving: { label: "Relieving letter", title: "RELIEVING LETTER" },
};
// public part (staff/{gmail}: every staff member can read it) and private part (staff_private/{gmail}: admins and the person only)
function staffProfileFields(pub, priv, x) {
  const des = pub.designation || "";
  return `<div class="field"><label for="${x}_des">Designation</label><input id="${x}_des" list="${x}_desList" maxlength="60" value="${esc(des)}" placeholder="e.g. Swimming Trainer"><datalist id="${x}_desList">${DESIGNATIONS.map((d) => `<option value="${esc(d)}">`).join("")}</datalist></div>
    <div class="field"><label for="${x}_join">Date of joining</label><input id="${x}_join" type="date" value="${esc(pub.joinDate || "")}"></div>
    <div class="field"><label for="${x}_dob">Date of birth</label><input id="${x}_dob" type="date" max="${istDay()}" value="${esc(priv.dob || "")}"></div>
    <div class="field"><label for="${x}_grd">Father's / husband's name</label><input id="${x}_grd" maxlength="80" value="${esc(priv.guardian || "")}"></div>
    <div class="field"><label for="${x}_qual">Qualification / certificates</label><input id="${x}_qual" maxlength="150" value="${esc(priv.qualification || "")}" placeholder="e.g. NIS swimming coach, lifeguard certificate"></div>
    <div class="field"><label for="${x}_exp">Experience</label><input id="${x}_exp" maxlength="150" value="${esc(priv.experience || "")}" placeholder="e.g. 4 years at a district club"></div>
    <div class="field"><label for="${x}_sal">Monthly salary (₹)</label><input id="${x}_sal" type="text" inputmode="numeric" autocomplete="off" min="0" step="1" value="${esc(priv.salary || "")}"></div>
    <div class="field"><label for="${x}_blood">Blood group</label><select id="${x}_blood">${opts(BLOOD, priv.blood, "Select")}</select></div>
    <div class="field full"><label for="${x}_addr">Address</label><textarea id="${x}_addr" rows="2" maxlength="300">${esc(priv.address || "")}</textarea></div>
    <div class="field full photo-field"><label for="${x}_photo">Profile photo</label><div class="photo-row"><img id="${x}_prev" class="photo-prev" alt="" ${safePhoto(pub.photo) ? `src="${safePhoto(pub.photo)}"` : "hidden"}><input id="${x}_photo" type="file" accept="image/*"></div></div>
    <div class="field full"><label for="${x}_cv">CV / resume <span class="hint">(PDF up to 700 KB, or a photo)</span></label><input id="${x}_cv" type="file" accept="application/pdf,image/*"><p class="form-note" id="${x}_cvNote"></p></div>`;
}
function wireStaffFiles(x, form) {
  const out = { photo: "", cv: null };
  $("#" + x + "_photo", form).onchange = async (e) => { formError(form, ""); try { out.photo = await compressPhoto(e.target.files[0]); $("#" + x + "_prev", form).src = out.photo; $("#" + x + "_prev", form).hidden = false; } catch (err) { e.target.value = ""; formError(form, err.message); } };
  $("#" + x + "_cv", form).onchange = async (e) => {
    formError(form, ""); const f = e.target.files[0];
    try { out.cv = await readProof(f, "The CV"); $("#" + x + "_cvNote", form).textContent = out.cv ? `${out.cv.mime === "application/pdf" ? "PDF" : "Photo"} ready · ${Math.round(f.size / 1024)} KB` : ""; }
    catch (err) { e.target.value = ""; out.cv = null; formError(form, err.message); }
  };
  return out;
}
function readStaffProfile(x, form) {
  const g = (k) => $("#" + x + "_" + k, form).value.trim();
  const sal = g("sal") === "" ? null : Math.round(+g("sal"));
  if (sal != null && !(sal >= 0 && sal <= 1000000)) { formError(form, "Check the monthly salary."); return null; }
  if (g("dob") && ageOn(g("dob")) < 16) { formError(form, "Check the date of birth (staff must be 16 or older)."); return null; }
  return { pub: { designation: g("des"), joinDate: g("join") }, priv: { dob: g("dob"), guardian: g("grd"), qualification: g("qual"), experience: g("exp"), salary: sal, blood: g("blood"), address: g("addr") } };
}
async function nextStaffNo() {
  return F.runTransaction(db, async (tx) => {
    const cRef = F.doc(db, "meta", "counters"), c = await tx.get(cRef), n = ((c.exists() && c.data().st) || 0) + 1;
    tx.set(cRef, { st: n }, { merge: true }); return `DSF-ST-${pad(n, 3)}`;
  });
}
async function nextLetterRef() {
  const y = istDay().slice(0, 4);
  return F.runTransaction(db, async (tx) => {
    const cRef = F.doc(db, "meta", "counters"), c = await tx.get(cRef), n = ((c.exists() && c.data()["l" + y]) || 0) + 1;
    tx.set(cRef, { ["l" + y]: n }, { merge: true }); return `DSF/HR/${y}/${pad(n, 3)}`;
  });
}
function docBlob(d) { const b = atob(d.data.split(",")[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: d.mime }); }

async function openStaff(t, after) {
  const self = t.id === user.email.toLowerCase();
  const [privS, cvS, letS] = await Promise.all([
    F.getDoc(F.doc(db, "staff_private", t.id)).catch(() => null),
    F.getDoc(F.doc(db, "staff_cv", t.id)).catch(() => null),
    F.getDocs(F.query(F.collection(db, "staff_letters"), F.where("mail", "==", t.id))).catch(() => null)]);
  const priv = privS && privS.exists() ? privS.data() : {}, cv = cvS && cvS.exists() ? cvS.data() : null;
  const letters = letS ? letS.docs.map((d) => Object.assign({ id: d.id }, d.data())).sort(byNewest("at")) : [];
  const row = (k, v) => `<dt>${k}</dt><dd>${esc(v || "—")}</dd>`;
  const dlg = modal(`<div class="app-head">${safePhoto(t.photo) ? `<img src="${safePhoto(t.photo)}" alt="" class="avatar-lg">` : ""}<div><h3>${esc(t.name)}</h3><p>${esc([t.staffNo, t.designation || (t.role === "admin" ? "Administrator" : "Trainer")].filter(Boolean).join(" · "))} ${badge(t.active ? "active" : "inactive")}</p><p class="form-note">${esc(t.id)}</p></div></div>
    <dl class="info-grid">${row("Phone", t.phone)}${row("Speciality", t.speciality)}${row("Joined", t.joinDate && fmtDate(t.joinDate))}${row("Born", priv.dob && `${fmtDate(priv.dob)} (age ${ageOn(priv.dob)})`)}${row("Father / husband", priv.guardian)}${row("Qualification", priv.qualification)}${row("Experience", priv.experience)}${row("Salary", priv.salary ? money(priv.salary) + " a month" : "")}${row("Blood group", priv.blood)}${row("Address", priv.address)}
      <dt>CV</dt><dd>${cv ? `${cv.mime === "application/pdf" ? `<span class="pdf-chip">PDF</span>` : "Photo"} ${esc(cv.name || "")} · ${fmtDate(cv.at)} <button type="button" class="btn-link" id="cvOpen">Open</button> <button type="button" class="btn-link" id="cvDl">Download</button>` : "Not uploaded"}</dd></dl>
    <h4 class="mini-h">Attendance</h4><div id="stCal"></div>
    <div class="cta-row"><label class="inline-num">Mark present on <input type="date" id="stDay" max="${istDay()}" value="${istDay()}"></label><button type="button" class="btn btn-outline btn-sm" id="stMark">Mark present</button></div>
    <h4 class="mini-h">Letters &amp; ID card</h4>
    <div class="cta-row">${Object.entries(LETTERS).map(([k, v]) => `<button type="button" class="btn btn-outline btn-sm" data-letter="${k}">${v.label}</button>`).join("")}<button type="button" class="btn btn-outline btn-sm" id="stCard">Staff ID card</button></div>
    ${letters.length ? `<div class="mini-list">${letters.map((l, i) => `<div class="mini-row"><span><b>${esc((LETTERS[l.kind] || {}).label || l.kind)}</b><small>${esc(l.ref)} · ${fmtDate(l.date)} · by ${esc(l.by)}</small></span><button type="button" class="btn btn-outline btn-sm" data-relet="${i}">Download</button></div>`).join("")}</div>` : `<p class="form-note">No letters issued yet. Each letter gets a reference number (DSF/HR/year/no.) and is listed here.</p>`}
    <form id="stFull" class="form-grid" novalidate><h4 class="full mini-h">Edit profile</h4>
      <div class="field"><label for="sf_name">Name *</label><input id="sf_name" maxlength="60" value="${esc(t.name || "")}"></div>
      <div class="field"><label for="sf_phone">Phone</label><input id="sf_phone" type="tel" inputmode="numeric" maxlength="14" value="${esc(t.phone || "")}"></div>
      <div class="field"><label for="sf_spec">Speciality</label><input id="sf_spec" maxlength="60" value="${esc(t.speciality || "")}"></div>
      ${self ? "" : `<div class="field"><label for="sf_role">Role</label><select id="sf_role"><option value="trainer"${t.role === "trainer" ? " selected" : ""}>Trainer</option><option value="admin"${t.role === "admin" ? " selected" : ""}>Administrator</option></select></div>
      <div class="field"><label for="sf_active">Status</label><select id="sf_active"><option value="1"${t.active ? " selected" : ""}>Active</option><option value="0"${t.active ? "" : " selected"}>Inactive</option></select></div>`}
      ${staffProfileFields(t, priv, "sf")}
      <div class="cta-row full"><button class="btn btn-coral" type="submit">Save profile</button></div></form>`);
  const blob = () => docBlob(cv);
  if ($("#cvOpen", dlg)) $("#cvOpen", dlg).onclick = () => { const u = URL.createObjectURL(blob()); window.open(u, "_blank", "noopener"); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  if ($("#cvDl", dlg)) $("#cvDl", dlg).onclick = () => download(`cv-${t.staffNo || t.name}.${cv.mime === "application/pdf" ? "pdf" : "jpg"}`, blob());
  const files = wireStaffFiles("sf", $("#stFull", dlg));
  mountStaffCalendar($("#stCal", dlg), t.id);
  $("#stMark", dlg).onclick = (ev) => { const d = $("#stDay", dlg).value; if (!d || d > istDay()) return toast("Choose a date up to today.", "error");
    busy(ev.currentTarget, "…", () => markStaffPresent(t, d)).then(() => { toast("Marked present."); mountStaffCalendar($("#stCal", dlg), t.id, d.slice(0, 7)); }).catch((e) => toast(errText(e), "error")); };
  $("#stCard", dlg).onclick = (ev) => busy(ev.currentTarget, "…", async () => {
    if (!t.staffNo) { t.staffNo = await nextStaffNo(); await F.updateDoc(F.doc(db, "staff", t.id), { staffNo: t.staffNo }); }
    const cvs = document.createElement("canvas");
    drawStaffCard(cvs, t, priv, await loadImage("assets/dsf-logo.png").catch(() => null), safePhoto(t.photo) ? await loadImage(t.photo).catch(() => null) : null);
    await new Promise((ok) => cvs.toBlob((b) => { download(`${t.staffNo}-id-card.png`, b); ok(); }, "image/png"));
    logAct("Made staff ID card", `${t.name} (${t.staffNo})`);
  }).catch((e) => toast(errText(e), "error"));
  $$("[data-relet]", dlg).forEach((b) => (b.onclick = () => busy(b, "…", () => letterPdf(letters[+b.dataset.relet], t, priv)).catch((e) => toast(errText(e), "error"))));
  $$("[data-letter]", dlg).forEach((b) => (b.onclick = () => letterDialog(b.dataset.letter, t, priv, () => { dlg.close(); openStaff(t, after); })));
  const f = $("#stFull", dlg);
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(f, "");
    const d = { name: $("#sf_name", dlg).value.trim(), phone: normPhone($("#sf_phone", dlg).value), speciality: $("#sf_spec", dlg).value.trim() };
    if (d.name.length < 2) return formError(f, "Enter a name.");
    if (d.phone && !/^[6-9]\d{9}$/.test(d.phone)) return formError(f, "Enter a valid 10-digit phone number, or leave it blank.");
    if (!self) { d.role = $("#sf_role", dlg).value; d.active = $("#sf_active", dlg).value === "1"; }
    const pr = readStaffProfile("sf", f); if (!pr) return;
    Object.assign(d, pr.pub); if (files.photo) d.photo = files.photo;
    try {
      await busy(f.querySelector("[type=submit]"), "Saving…", async () => {
        await F.updateDoc(F.doc(db, "staff", t.id), d);
        await F.setDoc(F.doc(db, "staff_private", t.id), Object.assign({ updatedAt: F.serverTimestamp() }, pr.priv));
        if (files.cv) await F.setDoc(F.doc(db, "staff_cv", t.id), Object.assign({ at: F.serverTimestamp(), by: (user.email || "").toLowerCase() }, files.cv));
      });
      logAct("Changed staff", t.id, `profile${files.cv ? ", new CV" : ""}${files.photo ? ", new photo" : ""}`);
      dlg.close(); toast("Profile saved."); if (self) Object.assign(A.staff, d); after();
    } catch (e) { formError(f, errText(e)); }
  });
}

// ask for the few details a letter needs, prefilled from the profile, then save it with a reference number and download it
function letterDialog(kind, t, priv, after) {
  const L = LETTERS[kind], des = t.designation || (t.role === "admin" ? "Administrator" : "Swimming Trainer");
  const body = {
    joining: `<div class="field"><label for="lt_des">Designation *</label><input id="lt_des" maxlength="60" value="${esc(des)}"></div>
      <div class="field"><label for="lt_join">Date of joining *</label><input id="lt_join" type="date" value="${esc(t.joinDate || istDay())}"></div>
      <div class="field"><label for="lt_sal">Monthly salary (₹)</label><input id="lt_sal" type="text" inputmode="numeric" autocomplete="off" min="0" value="${esc(priv.salary || "")}"><p class="form-note">Leave blank to leave it out of the letter.</p></div>
      <div class="field"><label for="lt_prob">Probation (months)</label><input id="lt_prob" type="text" inputmode="numeric" autocomplete="off" min="0" max="12" value="3"></div>
      <div class="field"><label for="lt_notice">Notice period (days)</label><input id="lt_notice" type="text" inputmode="numeric" autocomplete="off" min="0" max="90" value="30"></div>
      <div class="field full"><label for="lt_duty">Duty / batch timings</label><input id="lt_duty" maxlength="160" value="Morning and evening batches as assigned by the Director"></div>
      <div class="field full"><label for="lt_extra">Other terms <span class="hint">(one per line, optional)</span></label><textarea id="lt_extra" rows="3" maxlength="800"></textarea></div>`,
    experience: `<div class="field"><label for="lt_des">Designation *</label><input id="lt_des" maxlength="60" value="${esc(des)}"></div>
      <div class="field"><label for="lt_join">Worked from *</label><input id="lt_join" type="date" value="${esc(t.joinDate || "")}"></div>
      <div class="field"><label for="lt_to">Worked till</label><input id="lt_to" type="date" value=""><p class="form-note">Leave blank if still working here.</p></div>
      <div class="field"><label for="lt_conduct">Conduct</label><select id="lt_conduct">${opts(["excellent", "very good", "good", "satisfactory"], "very good")}</select></div>
      <div class="field full"><label for="lt_duty">Main duties</label><input id="lt_duty" maxlength="160" value="${esc(t.speciality ? "training swimmers (" + t.speciality + ") and pool safety" : "training swimmers and pool safety")}"></div>`,
    relieving: `<div class="field"><label for="lt_des">Designation *</label><input id="lt_des" maxlength="60" value="${esc(des)}"></div>
      <div class="field"><label for="lt_join">Date of joining</label><input id="lt_join" type="date" value="${esc(t.joinDate || "")}"></div>
      <div class="field"><label for="lt_to">Last working day *</label><input id="lt_to" type="date" value="${istDay()}"></div>
      <div class="field"><label for="lt_resign">Resignation dated</label><input id="lt_resign" type="date"></div>`,
  }[kind];
  const dlg = modal(`<h3>${esc(L.label)}</h3><p class="form-note">${esc(t.name)} · ${esc(t.id)}</p><form id="ltForm" class="form-grid" novalidate>${body}
    <div class="cta-row full"><button class="btn btn-coral" type="submit">Issue and download PDF</button></div></form>`);
  const f = $("#ltForm", dlg);
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(f, "");
    const g = (id) => { const el = $("#" + id, dlg); return el ? el.value.trim() : ""; };
    const data = { designation: g("lt_des"), join: g("lt_join"), to: g("lt_to"), salary: g("lt_sal"), probation: g("lt_prob"), notice: g("lt_notice"), duty: g("lt_duty"), extra: g("lt_extra"), conduct: g("lt_conduct"), resign: g("lt_resign") };
    Object.keys(data).forEach((k) => { if (!data[k]) delete data[k]; });
    if (!data.designation) return formError(f, "Enter the designation.");
    if (kind !== "relieving" && !data.join) return formError(f, "Enter the date of joining.");
    if (kind === "relieving" && !data.to) return formError(f, "Enter the last working day.");
    if (data.join && data.to && data.to < data.join) return formError(f, "The end date is before the joining date.");
    try {
      const rec = await busy(f.querySelector("[type=submit]"), "Issuing…", async () => {
        const ref = await nextLetterRef();
        const r = { mail: t.id, name: t.name, kind, ref, date: istDay(), data, by: (user.email || "").toLowerCase(), at: F.serverTimestamp() };
        await F.addDoc(F.collection(db, "staff_letters"), r);
        if (kind === "joining" && data.join && data.join !== t.joinDate) await F.updateDoc(F.doc(db, "staff", t.id), { joinDate: data.join, designation: data.designation }).then(() => Object.assign(t, { joinDate: data.join, designation: data.designation })).catch(() => {});
        return r;
      });
      await letterPdf(rec, t, priv);
      logAct("Issued staff letter", `${t.name} · ${L.label}`, rec.ref); toast(`${L.label} ${rec.ref} issued.`); dlg.close(); after();
    } catch (e) { formError(f, errText(e)); }
  });
}

async function letterPdf(rec, t, priv) {
  const J = await pdfKit(), doc = new J({ unit: "pt", format: "a4" }), K = [25, 25, 25], INK = [16, 42, 120];
  const L = 56, R = 539, Wd = R - L, d = rec.data || {}, name = pdfTxt(rec.name || t.name).toUpperCase();
  // letterhead, as on the admission form
  await pdfLetterhead(doc);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...K);
  doc.text(`Ref. No.: ${rec.ref}`, L, 160); doc.text(`Date: ${fmtDate(rec.date)}`, R, 160, { align: "right" });
  const title = (LETTERS[rec.kind] || {}).title || "LETTER";
  doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.text(title, 297, 192, { align: "center" });
  const tw = doc.getTextWidth(title); doc.setLineWidth(0.8); doc.setDrawColor(...K); doc.line(297 - tw / 2, 195, 297 + tw / 2, 195);
  let y = 222;
  const para = (txt, o = {}) => { const fs = o.size || 10.6; doc.setFont("helvetica", o.bold ? "bold" : "normal"); doc.setFontSize(fs); const ls = doc.splitTextToSize(pdfTxt(txt), Wd - (o.indent || 0)); if (y + ls.length * fs * 1.4 > 790) { doc.addPage(); y = 80; } doc.text(ls, L + (o.indent || 0), y, { lineHeightFactor: 1.4, maxWidth: Wd - (o.indent || 0), align: o.justify === false ? "left" : "justify" }); y += ls.length * fs * 1.4 + (o.gap == null ? 7 : o.gap); };
  const des = pdfTxt(d.designation), org = "Dreamer Swimming Foundation, Barasat";
  const addrLines = doc.splitTextToSize(pdfTxt(priv.address || ""), 260);
  if (rec.kind === "joining" || rec.kind === "relieving") {
    doc.setFont("helvetica", "normal"); doc.setFontSize(10.6); doc.text("To,", L, y); y += 15;
    doc.setFont("helvetica", "bold"); doc.text(name, L, y); y += 14;
    doc.setFont("helvetica", "normal"); if (priv.guardian) { doc.text(`C/o ${pdfTxt(priv.guardian)}`, L, y); y += 14; }
    addrLines.slice(0, 3).forEach((l) => { doc.text(l, L, y); y += 14; });
    if (t.phone) { doc.text(`Mobile: ${t.phone}`, L, y); y += 14; }
    y += 10; doc.setFont("helvetica", "bold"); doc.text(`Subject: ${rec.kind === "joining" ? "Appointment as " + des : "Relieving from the post of " + des}`, L, y); y += 22;
    doc.setFont("helvetica", "normal"); doc.text(`Dear ${pdfTxt(rec.name || t.name)},`, L, y); y += 20;
  }
  if (rec.kind === "joining") {
    para(`With reference to your application and the interview held with us, we are pleased to appoint you as ${des} at ${org}, with effect from ${fmtDate(d.join)}, on the following terms and conditions:`);
    const terms = [
      `Position: ${des}${t.speciality ? " (" + pdfTxt(t.speciality) + ")" : ""}.`,
      `Date of joining: ${fmtDate(d.join)}. Place of work: the Foundation's swimming pool at Singha Garh, Nabapally, Barasat.`,
      `Duty: ${pdfTxt(d.duty || "batches as assigned by the Director")}. You will report at least 15 minutes before your batch.`,
      d.salary ? `Remuneration: Rs. ${Number(d.salary).toLocaleString("en-IN")}/- (Rupees ${inWords(+d.salary)} only) per month, paid by the 10th of the following month.` : "",
      +d.probation ? `Probation: ${d.probation} months from the date of joining. On satisfactory performance your appointment will be confirmed in writing.` : "",
      "You will follow the safety rules of the pool at all times, supervise swimmers in your batch closely and report every accident or incident to the office the same day.",
      "Swimmers' personal details, photographs and records are confidential and must not be shared or used outside the Foundation.",
      `Either party may end this appointment by giving ${d.notice || 30} days' notice in writing.`,
    ].concat(String(d.extra || "").split(/\n+/).map((x) => x.trim()).filter(Boolean)).filter(Boolean);
    terms.forEach((x, i) => { const y0 = y; para(x, { indent: 24, size: 10.2, gap: 3 }); doc.setFont("helvetica", "normal"); doc.setFontSize(10.2); doc.text(`${i + 1}.`, L + 6, y0 > y ? 80 : y0); });
    y += 6; para("Please sign the duplicate copy of this letter as a token of your acceptance and return it to the office. We welcome you to the Dreamer Swimming Foundation family and wish you a long and rewarding association with us.");
  } else if (rec.kind === "experience") {
    doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.text("TO WHOM IT MAY CONCERN", 297, y, { align: "center" }); y += 30;
    const who = `${name}${priv.guardian ? ", C/o " + pdfTxt(priv.guardian) : ""}${addrLines.length ? ", residing at " + pdfTxt(priv.address) : ""}`;
    para(`This is to certify that ${who}, has worked with ${org} as ${des} ${d.to ? `from ${fmtDate(d.join)} to ${fmtDate(d.to)}` : `since ${fmtDate(d.join)} and is working with us till date`}.`);
    if (d.duty) para(`During this period the main responsibilities included ${pdfTxt(d.duty)}.`);
    para(`We found ${pdfTxt(rec.name || t.name)} sincere, punctual and dependable, with ${d.conduct || "very good"} conduct and character throughout the period of service.`);
    para(`We wish ${pdfTxt(rec.name || t.name)} every success in the future.`);
  } else {
    para(`This is with reference to ${d.resign ? `your letter of resignation dated ${fmtDate(d.resign)}` : "your request to be relieved"}. Your resignation has been accepted, and you are relieved from your duties as ${des} at ${org} with effect from the close of working hours on ${fmtDate(d.to)}.`);
    if (d.join) para(`Your period of service with us was from ${fmtDate(d.join)} to ${fmtDate(d.to)}.`);
    para("We confirm that you have handed over all charge, records and Foundation property in your possession, and that nothing is due from you to the Foundation.");
    para("We thank you for your contribution to our swimmers and wish you all the best for the future.");
  }
  // signatures
  // signatures stay together on the page; a long letter moves them to a second page
  y = Math.max(y + 20, 650);
  if (y > 742) { doc.addPage(); y = 90; }
  doc.setTextColor(...K); doc.setFont("helvetica", "normal"); doc.setFontSize(10.4); doc.text("For Dreamer Swimming Foundation", R, y, { align: "right" });
  doc.setLineWidth(0.6); doc.setDrawColor(0, 0, 0); doc.setTextColor(0, 0, 0); doc.line(R - 150, y + 40, R, y + 40); doc.text("Director", R - 75, y + 53, { align: "center" }); doc.setDrawColor(...K); doc.setTextColor(...K);
  if (rec.kind === "joining") { doc.line(L, y + 40, L + 170, y + 40); doc.text("Accepted: signature of employee", L + 85, y + 53, { align: "center" }); doc.setFontSize(9); doc.text("Date: ____________", L, y + 70); }
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i); doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(120, 120, 120);
    doc.text(`${rec.ref}${t.staffNo ? " · " + t.staffNo : ""} · computer-generated letter, valid with the Director's signature and seal${pages > 1 ? ` · page ${i} of ${pages}` : ""}`, 297, 826, { align: "center" });
  }
  doc.save(`${rec.kind}-letter-${pdfTxt(rec.name || t.name).replace(/\s+/g, "-")}-${rec.ref.replace(/\//g, "-")}.pdf`);
}
// rupees in words (Indian system) for the appointment letter
function inWords(n) {
  n = Math.floor(+n || 0); if (!n) return "Zero";
  const a = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (x) => (x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? " " + a[x % 10] : ""));
  const three = (x) => (x >= 100 ? a[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " + two(x % 100) : "") : two(x));
  const parts = []; const cr = Math.floor(n / 1e7), lk = Math.floor((n % 1e7) / 1e5), th = Math.floor((n % 1e5) / 1000), rest = n % 1000;
  if (cr) parts.push(three(cr) + " Crore"); if (lk) parts.push(two(lk) + " Lakh"); if (th) parts.push(two(th) + " Thousand"); if (rest) parts.push(three(rest));
  return parts.join(" ");
}
function drawStaffCard(cv, t, priv, logo, photo) {
  priv = priv || {};
  drawDsfCard(cv, logo, photo, "STAFF ID CARD", [
    [["Name", (t.name || "").toUpperCase()]],
    [["Father's / Husband's Name", priv.guardian]],
    { label: "Address", address: priv.address || "" },
    [["Date of Birth", priv.dob ? fmtDate(priv.dob) : ""], ["Date of Joining", t.joinDate ? fmtDate(t.joinDate) : ""]],
    [["Staff No.", t.staffNo], ["Designation", t.designation || (t.role === "admin" ? "Administrator" : "Swimming Trainer")]],
    [["Blood Group", priv.blood], ["Mobile", t.phone]],
  ]);
}

function editStaff(t, self, after) {
  const admin = A.role === "admin";
  const dlg = modal(`<h3>${self ? "My profile" : "Edit staff member"}</h3><p class="form-note">${esc(t.id)}</p><form id="stEdit" class="form-grid" novalidate>
    <div class="field"><label for="se_name">Name *</label><input id="se_name" maxlength="60" value="${esc(t.name || "")}"></div>
    <div class="field"><label for="se_phone">Phone</label><input id="se_phone" type="tel" inputmode="numeric" maxlength="14" value="${esc(t.phone || "")}"></div>
    <div class="field full"><label for="se_spec">Speciality</label><input id="se_spec" maxlength="60" value="${esc(t.speciality || "")}"></div>
    ${admin && !self ? `<div class="field"><label for="se_role">Role</label><select id="se_role"><option value="trainer"${t.role === "trainer" ? " selected" : ""}>Trainer</option><option value="admin"${t.role === "admin" ? " selected" : ""}>Administrator</option></select></div>
    <div class="field"><label for="se_active">Status</label><select id="se_active"><option value="1"${t.active ? " selected" : ""}>Active</option><option value="0"${t.active ? "" : " selected"}>Inactive</option></select></div>` : ""}
    <div class="cta-row full"><button class="btn btn-coral" type="submit">Save</button></div></form>`);
  const f = $("#stEdit", dlg);
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(f, "");
    const d = { name: $("#se_name", dlg).value.trim(), phone: normPhone($("#se_phone", dlg).value), speciality: $("#se_spec", dlg).value.trim() };
    if (d.name.length < 2) return formError(f, "Enter a name.");
    if (d.phone && !/^[6-9]\d{9}$/.test(d.phone)) return formError(f, "Enter a valid 10-digit phone number, or leave it blank.");
    if (admin && !self) { d.role = $("#se_role", dlg).value; d.active = $("#se_active", dlg).value === "1"; }
    try { await busy(f.querySelector("[type=submit]"), "Saving…", () => F.updateDoc(F.doc(db, "staff", t.id), d)); dlg.close(); toast("Saved."); if (self) Object.assign(A.staff, d); after(); }
    catch (e) { formError(f, errText(e)); }
  });
}


// ---------- magazine: images & PDFs stored in Firestore (works on the free Spark plan)
const CHUNK = 700000;                // characters of base64 per document (Firestore limit is ~1 MB)
const MAX_PDF = 10 * 1024 * 1024;
async function resizeImage(file, maxSide, quality, maxChars) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url), k = Math.min(1, maxSide / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    for (let q = quality; q >= 0.4; q -= 0.08) { const d = c.toDataURL("image/jpeg", q); if (d.length <= maxChars) return d; }
    return c.toDataURL("image/jpeg", 0.35);
  } finally { URL.revokeObjectURL(url); }
}
const fileToBase64 = (file) => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = bad; r.readAsDataURL(file); });
async function magFull(item) {
  const parts = [];
  for (let i = 0; i < item.parts; i++) {
    const p = await F.getDoc(F.doc(db, "magazine", item.id, "parts", String(i)));
    if (!p.exists()) throw new Error("This file is incomplete. Ask the office to upload it again.");
    parts.push(p.data().data);
  }
  return parts.join("");
}
async function magList() {
  const s = await F.getDocs(F.query(F.collection(db, "magazine"), F.orderBy("createdAt", "desc"), F.limit(200)));
  return s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
}
async function openMagPdf(item, win) {
  const b64 = await magFull(item);
  const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([u8], { type: "application/pdf" }));
  if (win && !win.closed) win.location.href = url; else download((item.title || "magazine") + ".pdf", url);
}

async function tMagazine(p) {
  const list = await magList();
  p.innerHTML = `<details class="form-card wide fold" id="magFold"><summary class="fold-sum"><span class="fold-plus" aria-hidden="true">＋</span> Upload to the Magazine</summary><form id="magForm" novalidate>
      <p class="form-note">Photos (JPG/PNG) are resized automatically. PDFs up to 10 MB. Only upload photos of children with their parents' permission.</p>
      <div class="form-grid">
        <div class="field"><label for="g_title">Title / caption *</label><input id="g_title" maxlength="120" placeholder="e.g. Annual competition 2026"></div>
        <div class="field"><label for="g_cat">Category</label><select id="g_cat">${opts(MAG_CATS, "Events")}</select></div>
        <div class="field full"><label for="g_files">Photos or PDF *</label><input id="g_files" type="file" accept="image/*,application/pdf" multiple></div>
      </div>
      <p class="form-note" id="g_prog" aria-live="polite"></p>
      <div class="cta-row"><button class="btn btn-coral" type="submit">Upload</button><a class="btn btn-outline" href="magazine" target="_blank">View Magazine</a></div></form></details>
    <section class="form-card wide"><h3>Published (${list.length})</h3><div class="mag-admin">${list.map((m) => `<div class="mag-a-item" data-id="${esc(m.id)}">
      ${m.type === "pdf" ? `<span class="mag-pdf-ico" aria-hidden="true">PDF</span>` : `<img src="${safePhoto(m.thumb)}" alt="">`}
      <span><b>${esc(m.title)}</b><small>${esc(m.category)} · ${fmtDate(m.createdAt)}${m.type === "pdf" ? " · " + (m.size / 1048576).toFixed(1) + " MB" : ""}</small></span>
      <button type="button" class="btn btn-outline btn-sm danger" data-del>Delete</button></div>`).join("") || `<p class="empty">Nothing uploaded yet.</p>`}</div></section>`;
  $("#magForm").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = ev.target; formError(f, "");
    const title = $("#g_title").value.trim(), cat = $("#g_cat").value, files = Array.from($("#g_files").files || []), prog = $("#g_prog");
    if (title.length < 2) return formError(f, "Enter a title or caption.");
    if (!files.length) return formError(f, "Choose at least one photo or PDF.");
    const bad = files.find((x) => !(/^image\//.test(x.type) || x.type === "application/pdf"));
    if (bad) return formError(f, `${bad.name} is not a photo or PDF.`);
    const big = files.find((x) => x.type === "application/pdf" && x.size > MAX_PDF);
    if (big) return formError(f, `${big.name} is larger than 10 MB. Compress the PDF and try again.`);
    try {
      await busy(f.querySelector("[type=submit]"), "Uploading…", async () => {
        for (let i = 0; i < files.length; i++) {
          const file = files[i], ref = F.doc(F.collection(db, "magazine"));
          prog.textContent = `Uploading ${i + 1} of ${files.length}: ${file.name}`;
          let chunks, meta;
          if (file.type === "application/pdf") {
            const b64 = await fileToBase64(file); chunks = [];
            for (let k = 0; k < b64.length; k += CHUNK) chunks.push(b64.slice(k, k + CHUNK));
            meta = { type: "pdf", size: file.size };
          } else {
            const full = await resizeImage(file, 1600, 0.85, CHUNK), thumb = await resizeImage(file, 520, 0.75, 90000);
            chunks = [full.split(",")[1]]; meta = { type: "image", thumb };
          }
          for (let k = 0; k < chunks.length; k++) {
            prog.textContent = `Uploading ${i + 1} of ${files.length}: ${file.name} (${Math.round(((k + 1) / chunks.length) * 100)}%)`;
            await F.setDoc(F.doc(db, "magazine", ref.id, "parts", String(k)), { data: chunks[k] });
          }
          await F.setDoc(ref, Object.assign({ title: files.length > 1 && meta.type === "image" ? title : title, category: cat, parts: chunks.length, by: user.email, createdAt: F.serverTimestamp() }, meta));
        }
      });
      prog.textContent = ""; logAct("Magazine upload", title, files.length + " file(s)"); toast(files.length > 1 ? `${files.length} files uploaded.` : "Uploaded."); tMagazine(p);
    } catch (e) { prog.textContent = ""; formError(f, errText(e)); }
  });
  $$("[data-del]", p).forEach((b) => (b.onclick = async () => {
    if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Tap to confirm"; return; }
    const id = b.closest("[data-id]").dataset.id, m = list.find((x) => x.id === id);
    try {
      await busy(b, "Deleting…", async () => {
        await F.deleteDoc(F.doc(db, "magazine", id));
        for (let k = 0; k < (m.parts || 0); k++) await F.deleteDoc(F.doc(db, "magazine", id, "parts", String(k)));
      });
      logAct("Magazine delete", m.title); toast("Deleted."); tMagazine(p);
    } catch (e) { toast(errText(e), "error"); }
  }));
}

async function magazinePage(dbOrNull) {
  const grid = $("#magGrid"), empty = $("#magEmpty"), filters = $("#magFilters");
  const lb = $("#lightbox"), lbImg = $("#lbImg"), lbCap = $("#lbCap");
  const items = (window.MAGAZINE || []).map((m) => ({ type: "image", title: m.caption || "", category: m.category || "Events", src: m.src, thumbSrc: m.src, static: true }));
  if (dbOrNull) {
    try { (await magList()).forEach((m) => items.push(Object.assign(m, { thumbSrc: safePhoto(m.thumb) }))); }
    catch (e) { grid.insertAdjacentHTML("beforebegin", `<p class="form-note">Some items could not be loaded. Please reload the page.</p>`); }
  }
  grid.innerHTML = "";
  if (!items.length) { empty.hidden = false; filters.hidden = true; return; }
  const cats = ["All"].concat(MAG_CATS.filter((c) => items.some((i) => i.category === c)));
  let active = "All";
  const close = () => { lb.classList.remove("open"); lbImg.removeAttribute("src"); };
  const render = () => {
    grid.innerHTML = "";
    items.filter((i) => active === "All" || i.category === active).forEach((i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "mag-item" + (i.type === "pdf" ? " mag-pdf" : "");
      if (i.type === "pdf") b.innerHTML = `<span class="mag-pdf-ico" aria-hidden="true">PDF</span><span class="mag-cap"><b>${esc(i.title)}</b><br>Tap to open · ${(i.size / 1048576).toFixed(1)} MB</span>`;
      else b.innerHTML = `<img src="${i.static ? esc(i.thumbSrc) : i.thumbSrc}" alt="${esc(i.title)}" loading="lazy">${i.title ? `<span class="mag-cap">${esc(i.title)}</span>` : ""}`;
      b.onclick = async () => {
        if (i.type === "pdf") {
          const w = window.open("", "_blank"); if (w) w.document.write("<p style='font-family:sans-serif;padding:20px'>Opening PDF…</p>");
          const old = b.querySelector(".mag-cap").innerHTML; b.querySelector(".mag-cap").innerHTML = `<b>${esc(i.title)}</b><br>Opening…`;
          try { await openMagPdf(i, w); } catch (e) { if (w) w.close(); toast(errText(e), "error"); }
          b.querySelector(".mag-cap").innerHTML = old; return;
        }
        lbImg.src = i.thumbSrc; lbImg.alt = i.title; lbCap.textContent = i.title; lb.classList.add("open");
        if (!i.static && !i.full) { try { i.full = "data:image/jpeg;base64," + (await magFull(i)); } catch (e) { /* keep preview */ } }
        if (i.full && lb.classList.contains("open") && lbCap.textContent === i.title) lbImg.src = i.full;
      };
      grid.appendChild(b);
    });
  };
  filters.innerHTML = "";
  cats.forEach((c) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "chip" + (c === active ? " active" : ""); b.textContent = c;
    b.onclick = () => { active = c; Array.from(filters.children).forEach((x) => x.classList.toggle("active", x.textContent === c)); render(); };
    filters.appendChild(b);
  });
  $("#lbClose").onclick = close; lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  render();
}

// ---------- notices
async function tNotices(p) {
  const s = await F.getDocs(F.query(F.collection(db, "notices"), F.orderBy("createdAt", "desc"), F.limit(50)));
  const list = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
  if (A.role !== "admin") {
    p.innerHTML = `<section class="form-card wide"><div class="sec-head"><h3>Notice board</h3><a class="btn btn-outline btn-sm" href="notices" target="_blank" rel="noopener">Open public page</a></div>${list.length ? list.map((n) => `<article class="notice-view${n.important ? " imp" : ""}"><p class="form-note">${fmtDate(n.createdAt)}${n.important ? ` <span class="badge warn">Important</span>` : ""}</p><h4>${esc(n.title)}</h4>${msgBodyHtml(n.text)}</article>`).join("") : `<p class="empty">No notices yet.</p>`}</section>`;
    return;
  }
  p.innerHTML = `<details class="form-card wide fold" id="noticeFold"><summary class="fold-sum"><span class="fold-plus" aria-hidden="true">＋</span> Post a notice</summary><form id="noticeForm" novalidate><div class="form-grid">
      <div class="field full"><label for="n_title">Title *</label><input id="n_title" maxlength="120"></div>
      <div class="field full"><label for="n_text">Message *</label><textarea id="n_text" rows="4" maxlength="2000"></textarea></div>
      <div class="field full check"><label><input type="checkbox" id="n_imp"> Mark as important</label></div></div>
      <div class="cta-row"><button class="btn btn-coral" type="submit">Post notice</button><a class="btn btn-outline" href="notices" target="_blank">View Notice Board</a></div></form></details>
    <section class="form-card wide"><h3>Posted notices</h3>${list.map((n) => `<div class="mini-row${n.important ? " notice-mini imp" : ""}" data-id="${n.id}"><span><b>${esc(n.title)}</b><small>${fmtDate(n.createdAt)}${n.by ? " · " + esc(n.by) : ""}</small><small class="clip">${esc(n.text)}</small></span><button type="button" class="btn btn-outline btn-sm danger" data-del>Delete</button></div>`).join("") || `<p class="empty">No notices yet.</p>`}</section>`;
  $("#noticeForm").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = ev.target; formError(f, "");
    const title = $("#n_title").value.trim(), text = $("#n_text").value.trim();
    if (!title || !text) return formError(f, "Enter both a title and a message.");
    try { await busy(f.querySelector("[type=submit]"), "Posting…", () => F.addDoc(F.collection(db, "notices"), { title, text, important: $("#n_imp").checked, by: (user.email || "").toLowerCase(), createdAt: F.serverTimestamp() })); logAct("Posted notice", title); toast("Notice posted."); tNotices(p); }
    catch (e) { formError(f, errText(e)); }
  });
  $$("[data-del]", p).forEach((b) => (b.onclick = async () => {
    if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Tap to confirm"; return; }
    try { await F.deleteDoc(F.doc(db, "notices", b.closest("[data-id]").dataset.id)); toast("Deleted."); tNotices(p); } catch (e) { toast(errText(e), "error"); }
  }));
}

// ---------- settings



// ---------- Settings: status board, search, show / hide sections
async function settingsBoard(box, fees) {
  const [ap, ss] = await Promise.all([getAutopilot().catch(() => ({})), getSession(A.portal)]);
  A.apStatus = ap.status || null;
  const health = (ap.status && ap.status.health) || [], errs = health.filter((h) => h.level === "error").length;
  const days = ss && sessionOpen(ss) ? Math.round((new Date(ss.end) - new Date(istDay())) / 86400000) : null;
  const tile = (id, icon, label, value, tone) => `<a class="set-tile tone-${tone}" href="#set-${id}" data-jump><span class="st-ico" aria-hidden="true">${icon}</span><span class="st-l">${label}</span><b>${value}</b></a>`;
  box.innerHTML = [
    tile("autopilot", "🤖", "Autopilot", ap.status ? (ap.status.ok === false ? "Problem" : "Working") : "Not connected", ap.status ? (ap.status.ok === false ? "bad" : "ok") : "warn"),
    tile("autopilot", "🩺", "Data health", ap.status ? (health.length ? `${health.length} to check` : "All good") : "—", errs ? "bad" : health.length ? "warn" : "ok"),
    tile("session", "📅", "Session", ss ? (sessionOpen(ss) ? `${esc(ss.name)} · ${days} days left` : `${esc(ss.name)} closed`) : "None open", ss && sessionOpen(ss) ? (days < 0 ? "warn" : "ok") : "warn"),
    tile("admissions", "📝", "Admissions", A.portal.admissionsOpen ? "Open" : "Closed", A.portal.admissionsOpen ? "ok" : "muted"),
    tile("attendance", "📍", "QR check-in", A.portal.checkinOpen ? "On" : "Off", A.portal.checkinOpen ? "ok" : "muted"),
    (() => { const ks = pkgList(fees).filter((k) => +k.admission > 0), any = (fees && fees.admission) || ks.length;
      return tile("payments", "💳", "Fees", ks.length ? ks.map((k) => `<span class="st-row">${esc(k.name)} <i>₹${Number(k.admission).toLocaleString("en-IN")}</i></span>`).join("") : fees && fees.admission ? `₹${Number(fees.admission).toLocaleString("en-IN")}${A.portal.monthlySub ? ` · ₹${fees.monthly || "—"}/month` : " · no monthly"}` : "Not set", any ? "ok" : "warn"); })(),
    tile("autopilot", "✨", "AI insights", ap.cfg && ap.cfg.ai === false ? "Off" : ap.status && (ap.status.aiKey || (ap.status.ai && ap.status.ai.text)) ? (ap.status.aiNote && !(ap.status.ai && ap.status.ai.text) ? "Waiting for Gemini" : "On") : "Not connected", ap.cfg && ap.cfg.ai === false ? "muted" : ap.status && (ap.status.aiKey || (ap.status.ai && ap.status.ai.text)) ? "ok" : "muted"),
    tile("notifications", "🔔", "Phone alerts", pushConfigured() ? "Ready" : "Not set up", pushConfigured() ? "ok" : "warn"),
  ].join("");
  $$("[data-jump]", box).forEach((a) => (a.onclick = (e) => { e.preventDefault(); const t = $(a.getAttribute("href")); if (t) { if (t.classList.contains("collapsed")) { const tb = t.querySelector(".sec-toggle"); if (tb) tb.click(); else t.classList.remove("collapsed"); } t.scrollIntoView({ behavior: "smooth", block: "start" }); } }));
}
function wireSettingsUX(p) {
  // folded by default; only the sections someone opened stay open next time
  let open = {};
  try { open = JSON.parse(localStorage.getItem("dsf_set_open") || "{}"); } catch (e) { /* ignore */ }
  const closed = new Proxy({}, { get: (_, id) => open[id] !== true, set: (_, id, v) => { if (v) delete open[id]; else open[id] = true; return true; } });
  const save = () => { try { localStorage.setItem("dsf_set_open", JSON.stringify(open)); } catch (e) { /* ignore */ } };
  const setup = (sec) => {
    if (sec.dataset.ux) return;
    const head = Array.from(sec.children).find((c) => c.matches("h3, .sec-head")); if (!head) return;
    sec.dataset.ux = "1"; sec.classList.add("set-sec"); head.classList.add("set-head");
    const b = document.createElement("button"); b.type = "button"; b.className = "sec-toggle";
    const sync = () => { const c = sec.classList.contains("collapsed"); b.textContent = c ? "Show" : "Hide"; b.setAttribute("aria-expanded", String(!c)); };
    b.onclick = () => { sec.classList.toggle("collapsed"); closed[sec.id] = sec.classList.contains("collapsed"); save(); sync(); };
    sec._sync = sync;
    head.appendChild(b);
    if (closed[sec.id]) sec.classList.add("collapsed");
    sync();
  };
  const all = () => $$("section[id^=set-], form[id^=set-]", p);
  all().forEach(setup);
  // sections that render later (Autopilot, Session, Website, Notifications)
  new MutationObserver(() => all().forEach(setup)).observe(p, { childList: true, subtree: true });
  const allBtn = $("#setAll");
  if (allBtn) allBtn.onclick = () => {
    const anyClosed = all().some((x) => x.classList.contains("collapsed"));
    all().forEach((x) => { x.classList.toggle("collapsed", !anyClosed); closed[x.id] = !anyClosed; if (x._sync) x._sync(); });
    save(); allBtn.textContent = anyClosed ? "Hide all" : "Show all";
  };
  $("#setQ").oninput = () => {
    const q = $("#setQ").value.trim().toLowerCase();
    all().forEach((sec) => { const hit = !q || sec.textContent.toLowerCase().includes(q); sec.hidden = !hit; if (q && hit) { sec.classList.remove("collapsed"); if (sec._sync) sec._sync(); } });
  };
}

// ---------- phone notifications (web push through Firebase Cloud Messaging)
const pushSupported = () => !!(pushConfigured() && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && window.isSecureContext);
async function sha256hex(t) { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, "0")).join(""); }
function pushConfigured() { return !!(CFG.vapidKey && FBC.appId && FBC.messagingSenderId); }
async function enablePush() {
  if (!pushSupported()) throw new Error("This phone or browser can't receive notifications. On iPhone, first add the site to the Home Screen (Share → Add to Home Screen) and open it from there.");
  if (!pushConfigured()) throw new Error("Phone notifications aren't set up yet: config.js needs appId, messagingSenderId and vapidKey (see Settings → Phone notifications).");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("Notifications are blocked. Allow them for this site in your browser settings.");
  const M = await import(`https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js`);
  if (!(await M.isSupported())) throw new Error("This browser doesn't support notifications.");
  const reg = await navigator.serviceWorker.ready;
  const token = await M.getToken(M.getMessaging(), { vapidKey: CFG.vapidKey, serviceWorkerRegistration: reg });
  if (!token) throw new Error("Couldn't turn on notifications. Try again.");
  // origin = which web address this phone signed up on; Autopilot only notifies the current address
  await F.setDoc(F.doc(db, "pushTokens", await sha256hex(token)), { token, uid: user.uid, email: (user.email || "").toLowerCase(), at: F.serverTimestamp(), ua: navigator.userAgent.slice(0, 120), origin: location.origin });
  try { localStorage.setItem("dsf_push_" + user.uid, "1"); } catch (e) { /* ignore */ }
}
// already allowed on this phone: quietly refresh the sign-up (tokens change, and after a move to a new address)
async function refreshPush() {
  try {
    if (!pushSupported() || !pushConfigured() || Notification.permission !== "granted") return;
    const k = "dsf_push_at_" + user.uid, last = +(localStorage.getItem(k) || 0);
    if (Date.now() - last < 7 * 86400000 && localStorage.getItem("dsf_push_origin") === location.origin) return;
    await enablePush();
    localStorage.setItem(k, String(Date.now())); localStorage.setItem("dsf_push_origin", location.origin);
  } catch (e) { /* stays as it was; the button is still there */ }
}
function pushButton() {
  if (!pushSupported()) return "";
  let on = false; try { on = localStorage.getItem("dsf_push_" + user.uid) === "1" && Notification.permission === "granted"; } catch (e) { /* ignore */ }
  return on ? `<p class="push-on">🔔 Notifications are on for this phone</p>` : `<button type="button" class="btn btn-solid btn-sm" data-push>🔔 Get notifications on this phone</button>`;
}
function wirePushButtons() {
  refreshPush();
  $$("[data-push]").forEach((b) => (b.onclick = () => busy(b, "Turning on…", enablePush).then(() => { b.outerHTML = `<p class="push-on">🔔 Notifications are on for this phone</p>`; toast("Notifications turned on."); logAct && KIND === "admin" && logAct("Turned on phone notifications"); }).catch((e) => toast(e.message || errText(e), "error"))));
}
async function pushSection(box) {
  if (!box) return;
  let devices = "—";
  try { devices = (await F.getDocs(F.collection(db, "pushTokens"))).size; } catch (e) { /* ignore */ }
  box.innerHTML = `<h3>Phone notifications</h3>
    <p class="form-note">Messages, meeting calls and Autopilot reminders can pop up on students', parents' and staff phones, even when the website is closed. New messages go out within about 15 minutes.</p>
    <p>${pushConfigured() ? `<span class="badge ok">Ready</span> ${devices} device${devices === 1 ? "" : "s"} signed up` : `<span class="badge warn">Not set up yet</span>`}</p>
    ${pushConfigured() ? pushButton() + `<div class="cta-row"><button type="button" class="btn btn-outline btn-sm" id="pushTest">Send me a test notification</button></div>
      <p class="form-note">The phone alert arrives with the next delivery run — usually within 15 minutes, sometimes up to an hour when GitHub is busy. The 🔔 bell inside the portal shows messages immediately.</p>` : `<details class="ap-setup" open><summary><b>Set up (one time, 2 minutes)</b></summary><ol class="steps">
      ${FBC.appId && FBC.messagingSenderId ? "" : `<li>Firebase console → ⚙ Project settings → <i>Your apps</i> → Web app → copy <b>appId</b> and <b>messagingSenderId</b> into the <code>firebase: { … }</code> part of <code>config.js</code>.</li>`}
      <li>Firebase console → ⚙ Project settings → <b>Cloud Messaging</b> → <i>Web Push certificates</i> → <b>Generate key pair</b>.</li>
      <li>Copy the key and add it to <code>config.js</code> as <code>vapidKey: "…"</code>, then upload <code>config.js</code> again.</li>
      <li>Autopilot must be connected (it sends the notifications).</li>
      <li>Ask students to tap <b>Get notifications on this phone</b> in their portal. On iPhone they first add the site to the Home Screen.</li></ol></details>`}`;
  wirePushButtons();
  const pt = $("#pushTest", box);
  if (pt) pt.onclick = () => busy(pt, "Sending…", async () => {
    await F.addDoc(F.collection(db, "messages"), { kind: "message", audience: "student", uid: user.uid, title: "Test notification", body: "If you can see this on your phone, notifications work. 🎉 — Dreamer Swimming Foundation", by: (user.email || "").toLowerCase(), at: F.serverTimestamp() });
    logAct("Sent a test notification", user.email || "");
    toast("Test queued. It will pop up on your phone with the next delivery run.");
  }).catch((e) => toast(errText(e), "error"));
}

// ---------- Settings → Autopilot (daily automatic maintenance, runs free on GitHub)
const AP_DEFAULTS = { enabled: true, expireMembers: true, closeSession: true, graceDays: 7, feeReminders: true, feeDay: 5, renewalReminders: true,
  meetingReminders: true, birthdayWishes: true, cleanHolidays: true, deleteProofs: true, proofDays: 30, cleanMessages: true, email: true, dailySummary: true,
  dataHealth: true, autoFix: true, sealLog: true, absenceAlerts: true, absenceDays: 10, staleApplications: true, weeklyReport: true, monthlyReport: true, push: true,
  ai: true, aiLanguage: "both", trendAlerts: true };
async function getAutopilot() {
  const [cfg, st] = await Promise.all([F.getDoc(F.doc(db, "settings", "autopilot")).catch(() => null), F.getDoc(F.doc(db, "autopilot", "status")).catch(() => null)]);
  return { cfg: Object.assign({}, AP_DEFAULTS, cfg && cfg.exists() ? cfg.data() : {}), status: st && st.exists() ? st.data() : null };
}
function apStatusLine(status) {
  if (!status) return `<span class="badge warn">Not connected yet</span>`;
  const t = toDate(status.lastRun), hrs = t ? (Date.now() - t) / 3600000 : 99;
  return `${status.ok === false ? `<span class="badge bad">Last run had a problem</span>` : hrs > 30 ? `<span class="badge warn">Hasn't run for ${Math.round(hrs / 24)} day(s)</span>` : `<span class="badge ok">Working</span>`} last ran ${fmtDate(status.lastRun)} ${fmtTime(status.lastRun)}`;
}
async function autopilotSection(box) {
  const { cfg, status } = await getAutopilot();
  const sw = (id, label, hint, extra = "") => `<label class="switch"><input type="checkbox" data-ap="${id}" ${cfg[id] ? "checked" : ""}><span class="sw" aria-hidden="true"></span><span><b>${label}</b><small>${hint}</small>${extra}</span></label>`;
  box.innerHTML = `<div class="sec-head"><h3>Autopilot</h3><span>${apStatusLine(status)}</span></div>
    <p class="form-note">Autopilot does the routine work for you every morning at about 6:30 AM, even when nobody is signed in. Choose what it may do:</p>
    <form id="apForm" novalidate>
      ${sw("enabled", "Autopilot on", "Master switch. When off, nothing below runs.")}
      <div class="ap-grid">
        ${sw("expireMembers", "Expire memberships", "Students whose “valid till” date has passed become inactive.")}
        ${sw("closeSession", "Close the session when it ends", "After the session's end date plus the grace days below, admissions and check-in close.", `<span class="inline-num">Grace days <input type="text" inputmode="numeric" autocomplete="off" id="ap_grace" min="0" max="60" value="${esc(cfg.graceDays)}"></span>`)}
        ${sw("feeReminders", "Monthly subscription reminders", "Students who haven't paid this month get a reminder in their 🔔 (and email).", `<span class="inline-num">On day <input type="text" inputmode="numeric" autocomplete="off" id="ap_feeday" min="1" max="28" value="${esc(cfg.feeDay)}"> of the month</span>`)}
        ${sw("renewalReminders", "Membership renewal reminders", "7 days before “valid till”.")}
        ${sw("meetingReminders", "Meeting reminders", "Everyone invited is reminded the day before a parents' or trainers' meeting.")}
        ${sw("birthdayWishes", "Birthday wishes", "A happy-birthday note to each swimmer on the day.")}
        ${sw("cleanHolidays", "Tidy the holiday list", "Past holidays are removed from the website.")}
        ${sw("deleteProofs", "Delete age proofs after admission", "Privacy: removes Aadhaar / birth certificate copies of approved students.", `<span class="inline-num">after <input type="text" inputmode="numeric" autocomplete="off" id="ap_proofdays" min="1" max="365" value="${esc(cfg.proofDays)}"> days</span>`)}
        ${sw("cleanMessages", "Clear old notifications", "Messages older than 4 months are removed.")}
        ${sw("dataHealth", "Check all records every day", "Student IDs, trainers' list, bill numbers, fee heads, certificates and attendance are checked; problems appear in Overview → Data health.")}
        ${sw("autoFix", "Repair safe problems by itself", "Re-syncs the trainers' list, fills a missing “valid till” from the session, deletes age proofs that belong to no one. Every repair is written in the Activity log.")}
        ${sw("sealLog", "Seal the activity log daily", "Audit: each day's log gets a fingerprint (SHA-256). If anyone alters an old entry, Autopilot raises an alarm.")}
        ${sw("absenceAlerts", "Check on absent students", "A friendly “we miss you” note (at most once a week) to active swimmers with no check-in.", `<span class="inline-num">after <input type="text" inputmode="numeric" autocomplete="off" id="ap_absent" min="3" max="60" value="${esc(cfg.absenceDays)}"> days</span>`)}
        ${sw("staleApplications", "Follow up unfinished admissions", "Applicants who haven't paid the admission fee after a week get one reminder; after 60 days admins are told.")}
        ${sw("weeklyReport", "Weekly report (Mondays)", "Check-ins, new students and fees received last week, for admins.")}
        ${sw("monthlyReport", "Monthly accounts (1st of the month)", "Receipts, bill-number range, fee-head totals and cancelled receipts — ready for the auditor.")}
        ${sw("trendAlerts", "Spot unusual trends", "Warns when attendance or fee collection drops sharply compared with the week or month before.")}
        ${sw("ai", "✨ AI insights (Google Gemini)", `A short daily analysis and suggestions for the office, from totals only — no names or phone numbers leave the system. ${status && (status.aiKey || (status.ai && status.ai.text)) ? `<b class="ok-t">Connected</b>${status.aiNote ? ` <small>· ${esc(status.aiNote)}</small>` : ""}` : `Needs the free <code>GEMINI_API_KEY</code> secret (see setup below).`}`, `<span class="inline-num">Language <select id="ap_lang"><option value="both"${cfg.aiLanguage === "both" ? " selected" : ""}>English + বাংলা</option><option value="en"${cfg.aiLanguage === "en" ? " selected" : ""}>English</option><option value="bn"${cfg.aiLanguage === "bn" ? " selected" : ""}>বাংলা</option></select></span>`)}
        ${sw("push", "Phone notifications", "Every reminder, notice and meeting also pops up on phones that turned on notifications (checked every 15 minutes).")}
        ${sw("dailySummary", "Daily summary for admins", "New applications, payments to check and yesterday's attendance, in the Activity log and by email.")}
        ${sw("email", "Also send emails", "Needs the email step in the setup guide. Students get reminders at their Google email.")}
      </div>
      <div class="cta-row"><button class="btn btn-coral" type="submit">Save Autopilot</button></div></form>
    ${status && status.actions && status.actions.length ? `<details class="ap-last"><summary>What Autopilot did last time (${status.actions.length})</summary><ul class="plain-list">${status.actions.slice(0, 40).map((a) => `<li>${esc(a)}</li>`).join("")}</ul></details>` : ""}
    ${status ? "" : `<details class="ap-setup" open><summary><b>Connect Autopilot (one time, about 5 minutes)</b></summary><ol class="steps">
      <li>Firebase console → ⚙ Project settings → <b>Service accounts</b> → <b>Generate new private key</b>. A .json file downloads. Keep it secret.</li>
      <li>GitHub → your repository → <b>Settings → Secrets and variables → Actions → New repository secret</b>. Name: <code>FIREBASE_SERVICE_ACCOUNT</code>. Value: paste the whole .json file. Save.</li>
      <li>GitHub → <b>Actions</b> tab → <b>Autopilot</b> → <b>Run workflow</b>. After a minute this box shows <b>Working</b>.</li>
      <li>Optional email: add two more secrets, <code>SMTP_USER</code> (a Gmail address) and <code>SMTP_PASS</code> (a Gmail <i>app password</i>).</li></ol>
      <p class="form-note">The README in the repository has the same steps with pictures of where to click.</p></details>`}
    ${status && !status.aiKey && !(status.ai && status.ai.text) ? `<details class="ap-setup"><summary><b>Turn on ✨ AI insights (free, 3 minutes)</b></summary><ol class="steps">
      <li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio → API keys</a> with the office Google account and tap <b>Create API key</b>.</li>
      <li>GitHub → repository → <b>Settings → Secrets and variables → Actions → New repository secret</b>. Name: <code>GEMINI_API_KEY</code>. Value: the key. Save.</li>
      <li>Next morning's run (or <b>Actions → Autopilot → Run workflow</b>) adds the AI insights card to the Overview.</li></ol>
      <p class="form-note">Only totals are sent (counts, amounts, trends) — never names, phone numbers, photos or documents. On the free tier Google may use requests to improve its products, which is why nothing personal is included.</p></details>` : ""}`;
  $("#apForm").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = ev.target; formError(f, "");
    const d = {}; $$("[data-ap]", f).forEach((c) => (d[c.dataset.ap] = c.checked));
    const clamp = (id, lo, hi, dflt) => { const v = Math.round(+$(id).value); return Number.isFinite(v) && $(id).value !== "" ? Math.min(hi, Math.max(lo, v)) : dflt; };
    d.graceDays = clamp("#ap_grace", 0, 60, 7); d.feeDay = clamp("#ap_feeday", 1, 28, 5); d.proofDays = clamp("#ap_proofdays", 1, 365, 30); d.absenceDays = clamp("#ap_absent", 3, 60, 7); d.aiLanguage = $("#ap_lang").value;
    if (!(d.absenceDays >= 3 && d.absenceDays <= 60)) return formError(f, "Absence days must be 3 to 60.");
    if (!(d.graceDays >= 0 && d.graceDays <= 60)) return formError(f, "Grace days must be 0 to 60.");
    if (!(d.feeDay >= 1 && d.feeDay <= 28)) return formError(f, "Reminder day must be 1 to 28.");
    if (!(d.proofDays >= 1 && d.proofDays <= 365)) return formError(f, "Days must be 1 to 365.");
    try { await busy(f.querySelector("[type=submit]"), "Saving…", () => F.setDoc(F.doc(db, "settings", "autopilot"), d)); logAct("Changed settings", "Autopilot", JSON.stringify(d).slice(0, 280)); toast("Autopilot saved."); }
    catch (e) { formError(f, errText(e)); }
  });
}

// ---------- Settings → Session
async function sessionSection(box, settingsPanel) {
  const ss = A.session = await getSession(A.portal);
  const pastSnap = await F.getDocs(F.collection(db, "sessions")).catch(() => null);
  const past = pastSnap ? pastSnap.docs.map((d) => Object.assign({ id: d.id }, d.data())).filter((x) => !ss || x.id !== ss.id).sort((a, b) => String(b.start).localeCompare(a.start)) : [];
  const st = await students();
  const today = istDay(), open = sessionOpen(ss);
  const inSess = ss ? st.filter((x) => x.status === "active" && x.session === ss.id).length : 0;
  const activeAll = st.filter((x) => x.status === "active").length;
  const y = +today.slice(0, 4), nextStart = (today.slice(5, 7) === "12" ? (y + 1) + "-01" : y + "-" + String(+today.slice(5, 7) + 1).padStart(2, "0")) + "-01";
  box.innerHTML = `<h3>Session</h3><p class="form-note">Each year open a new swimming session (usually 6 months). You can extend it month by month, and close it at the end of the season.</p>
    ${ss ? `<div class="session-card ${open ? "open" : ""}"><div><b>${esc(ss.name)}</b> ${open ? `<span class="badge ok">Open</span>` : `<span class="badge muted">Closed</span>`}
        <p>${fmtDate(ss.start)} – ${fmtDate(ss.end)} · ${ss.months} month${ss.months > 1 ? "s" : ""}${open ? (today > ss.end ? ` · <b class="warn-t">end date passed</b>` : today < ss.start ? ` · starts in ${plural(Math.round((new Date(ss.start) - new Date(today)) / 86400000), "day")}` : ` · ${plural(Math.round((new Date(ss.end) - new Date(today)) / 86400000), "day")} left`) : ""}</p>
        <p class="form-note">${inSess} active student${inSess === 1 ? "" : "s"} in this session${activeAll > inSess ? ` · ${activeAll - inSess} other active` : ""}</p></div></div>` : `<p class="callout warn">No session yet. Open the first one below.</p>`}
    ${open ? `
      <details class="sess-act"><summary class="btn btn-outline btn-sm">Extend session…</summary><form id="sessExt" class="form-grid" novalidate>
        <div class="field"><label for="se_m">Extend by</label><select id="se_m">${[1, 2, 3, 4, 5, 6].map((m) => `<option value="${m}">${m} month${m > 1 ? "s" : ""} (till ${fmtDate(sessionEnd(ss.start, ss.months + m))})</option>`).join("")}</select></div>
        <label class="keep full"><input type="checkbox" id="se_valid" checked> Also extend “valid till” for students in this session</label>
        <div class="cta-row full"><button class="btn btn-coral btn-sm" type="submit">Extend</button></div></form></details>
      <details class="sess-act"><summary class="btn btn-outline btn-sm danger">Close session…</summary><form id="sessClose" class="form-grid" novalidate>
        <p class="form-note full">Closing stops new admissions and QR check-in. Records are kept.</p>
        <label class="keep full"><input type="checkbox" id="sc_inact" checked> Mark all ${activeAll} active students as inactive (renew them when the next session opens)</label>
        <div class="cta-row full"><button class="btn btn-outline btn-sm danger" type="submit" id="scGo">Close ${esc(ss.name)}</button></div></form></details>`
    : `<details class="sess-act" ${ss ? "" : "open"}><summary class="btn btn-coral btn-sm">Open new session…</summary><form id="sessOpen" class="form-grid" novalidate>
        <div class="field"><label for="so_name">Name</label><input id="so_name" maxlength="40" value="Session ${nextStart.slice(0, 4)}"></div>
        <div class="field"><label for="so_start">Starts on</label><input id="so_start" type="date" value="${nextStart}"></div>
        <div class="field"><label for="so_m">Length</label><select id="so_m">${[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => `<option value="${m}"${m === 6 ? " selected" : ""}>${m} months</option>`).join("")}</select></div>
        <p class="form-note full" id="so_end"></p>
        <label class="keep full"><input type="checkbox" id="so_adm" checked> Open admissions</label>
        <label class="keep full"><input type="checkbox" id="so_cin" checked> Allow QR check-in</label>
        <div class="cta-row full"><button class="btn btn-coral btn-sm" type="submit">Open session</button></div></form></details>`}
    ${past.length || (ss && !open) ? `<details class="sess-act"><summary class="btn btn-outline btn-sm danger">Clear past session history…</summary><form id="sessClear" class="form-grid" novalidate>
        <p class="form-note full">Removes ${plural(past.length + (ss && !open ? 1 : 0), "closed session")} from this list${ss && !open ? `, and ${esc(ss.name)} stops showing on the website and Overview` : ""}. Students, payments and attendance are not touched. This is written in the Activity log.</p>
        <div class="cta-row full"><button class="btn btn-outline btn-sm danger" type="submit">Clear past sessions</button></div></form></details>` : ""}
    ${past.length ? `<h4 class="mini-h">Past sessions</h4><div class="table-wrap"><table class="table"><thead><tr><th>Session</th><th>Dates</th><th>Months</th><th>Students at close</th></tr></thead><tbody>${past.map((x) => `<tr><td>${esc(x.name)}</td><td>${fmtDate(x.start)} – ${fmtDate(x.end)}</td><td>${esc(x.months)}</td><td>${esc(x.students ?? "—")}</td></tr>`).join("")}</tbody></table></div>` : ""}`;
  const reload = async () => { await sessionSection(box, settingsPanel); const ad = $("#p_open"); if (ad) ad.checked = A.portal.admissionsOpen; const ci = $("#p_cin"); if (ci) ci.checked = A.portal.checkinOpen; };
  const sClr = $("#sessClear", box);
  if (sClr) sClr.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(sClr, "");
    const gone = past.filter((x) => x.status === "closed").concat(ss && !open ? [ss] : []);
    try {
      await busy(sClr.querySelector("[type=submit]"), "Clearing…", async () => {
        const b = F.writeBatch(db);
        gone.forEach((x) => b.delete(F.doc(db, "sessions", x.id)));
        if (ss && !open) b.set(F.doc(db, "settings", "portal"), { sessionId: "" }, { merge: true });
        await b.commit();
        if (ss && !open) { A.portal.sessionId = ""; A.session = null; await publishSite(); }
      });
      logAct("Cleared past sessions", gone.map((x) => x.name).join(", ").slice(0, 200), `${gone.length} session(s)`);
      toast(`${plural(gone.length, "past session")} cleared.`); reload();
    } catch (e) { formError(sClr, errText(e)); }
  });
  const so = $("#sessOpen", box);
  if (so) {
    const sync = () => { const st0 = $("#so_start").value; $("#so_end").textContent = st0 ? `Runs ${fmtDate(st0)} – ${fmtDate(sessionEnd(st0, +$("#so_m").value))}` : ""; };
    so.addEventListener("input", sync); sync();
    so.addEventListener("submit", async (ev) => {
      ev.preventDefault(); formError(so, "");
      const name = $("#so_name").value.trim(), start = $("#so_start").value, months = +$("#so_m").value;
      if (name.length < 3) return formError(so, "Give the session a name, e.g. Session 2027.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return formError(so, "Choose the start date.");
      const id = "S" + start.slice(0, 7), end = sessionEnd(start, months);
      if (past.some((x) => x.id === id)) return formError(so, "A session starting that month already exists.");
      try {
        await busy(so.querySelector("[type=submit]"), "Opening…", async () => {
          const b = F.writeBatch(db), flags = { sessionId: id, admissionsOpen: $("#so_adm").checked, checkinOpen: $("#so_cin").checked };
          b.set(F.doc(db, "sessions", id), { name, start, months, end, status: "open", openedBy: user.email, openedAt: F.serverTimestamp() });
          b.set(F.doc(db, "settings", "portal"), flags, { merge: true });
          await b.commit();
          Object.assign(A.portal, flags); A.session = { id, name, start, months, end, status: "open" };
          await publishSite();
        });
        logAct("Opened session", name, `${start} to ${end}`); toast(`${name} is open.`); reload();
      } catch (e) { formError(so, errText(e)); }
    });
  }
  const se = $("#sessExt", box);
  if (se) se.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(se, "");
    const add = +$("#se_m").value, months = ss.months + add, end = sessionEnd(ss.start, months), oldEnd = ss.end;
    try {
      let n = 0;
      await busy(se.querySelector("[type=submit]"), "Extending…", async () => {
        await F.updateDoc(F.doc(db, "sessions", ss.id), { months, end, extendedBy: user.email, extendedAt: F.serverTimestamp() });
        A.session = Object.assign({}, ss, { months, end });
        if ($("#se_valid").checked) {
          const list = st.filter((x) => x.status === "active" && x.session === ss.id && (!x.validTill || x.validTill <= oldEnd));
          for (let i = 0; i < list.length; i += 400) { const b = F.writeBatch(db); list.slice(i, i + 400).forEach((x) => b.update(F.doc(db, "students", x.id), { validTill: end, updatedAt: F.serverTimestamp() })); await b.commit(); }
          n = list.length; A.students = null; A.former = null;
        }
        await publishSite();
      });
      logAct("Extended session", ss.name, `+${add} month(s), now ends ${end}; ${n} membership(s) extended`); toast(`${ss.name} now ends ${fmtDate(end)}.`); reload();
    } catch (e) { formError(se, errText(e)); }
  });
  const sc = $("#sessClose", box);
  if (sc) sc.addEventListener("submit", async (ev) => {
    ev.preventDefault(); formError(sc, ""); const b0 = $("#scGo", sc);
    if (b0.dataset.confirm !== "1") { b0.dataset.confirm = "1"; b0.textContent = "Tap again to close the session"; return; }
    try {
      const act = st.filter((x) => x.status === "active");
      await busy(b0, "Closing…", async () => {
        const b = F.writeBatch(db), flags = { admissionsOpen: false, checkinOpen: false };
        b.update(F.doc(db, "sessions", ss.id), { status: "closed", closedBy: user.email, closedAt: F.serverTimestamp(), students: inSess });
        b.set(F.doc(db, "settings", "portal"), flags, { merge: true });
        await b.commit();
        Object.assign(A.portal, flags); A.session = Object.assign({}, ss, { status: "closed" });
        if ($("#sc_inact").checked) for (let i = 0; i < act.length; i += 200) {
          const bb = F.writeBatch(db);
          act.slice(i, i + 200).forEach((x) => { bb.update(F.doc(db, "students", x.id), { status: "inactive", updatedAt: F.serverTimestamp() }); if (x.studentId) bb.set(F.doc(db, "roster", x.id), { name: x.name, studentId: x.studentId, program: x.program || "", batch: x.batch || "", status: "inactive" }); });
          await bb.commit();
        }
        A.students = null; A.former = null;
        await publishSite();
      });
      logAct("Closed session", ss.name, $("#sc_inact").checked ? `${act.length} student(s) set inactive` : "students unchanged"); toast(`${ss.name} closed.`); reload();
    } catch (e) { formError(sc, errText(e)); }
  });
}

// ---------- Settings → Website (banner + pool holidays, shown on the public site)
async function websiteSection(box) {
  const site = await getSite();
  const hol = (site.holidays || []).join("\n");
  box.innerHTML = `<h3>Website</h3><form id="webForm" novalidate>
    <label class="switch"><input type="checkbox" id="w_on" ${site.bannerOn ? "checked" : ""}><span class="sw" aria-hidden="true"></span><span><b>Show an announcement banner</b><small>A strip at the top of every page, e.g. “Admissions open for Session 2027 — limited seats”.</small></span></label>
    <div class="form-grid"><div class="field full"><label for="w_text">Banner text</label><input id="w_text" maxlength="200" value="${esc(site.banner || "")}"></div>
      <div class="field"><label for="w_tone">Style</label><select id="w_tone">${[["info", "Blue (information)"], ["warn", "Orange (important)"], ["ok", "Green (good news)"]].map(([v, l]) => `<option value="${v}"${site.bannerTone === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>
      <div class="field"><label for="w_link">Banner link <span class="hint">(optional)</span></label><select id="w_link">${[["", "No link"], ["admission", "Admission page"], ["notices", "Notice board"], ["#visit", "Contact / map"]].map(([v, l]) => `<option value="${v}"${(site.bannerLink || "").replace(/\.html$/, "") === v ? " selected" : ""}>${l}</option>`).join("")}</select></div></div>
    <div class="field"><label for="w_hol">Pool closed on (holidays)</label><textarea id="w_hol" rows="4" placeholder="2026-12-25 Christmas&#10;2027-01-26 Republic Day">${esc(hol)}</textarea>
      <p class="form-note">One per line: date, then the reason. The website shows “Closed today” and QR check-in is switched off on these days. Past dates are removed automatically.</p></div>
    <div class="cta-row"><button class="btn btn-coral" type="submit">Save website</button><a class="btn btn-outline" href="./" target="_blank" rel="noopener">View website</a></div></form>
    <h4 class="mini-h">Office stationery</h4><p class="form-note">The foundation's letterhead on a blank A4 page, ready to print or type on.</p>
    <div class="cta-row"><button type="button" class="btn btn-outline btn-sm" id="lhDl">Blank letterhead (PDF)</button></div>`;
  $("#lhDl").onclick = (ev) => busy(ev.currentTarget, "Preparing…", () => blankLetterheadPdf()).catch((e) => toast(errText(e), "error"));
  $("#webForm").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = ev.target; formError(f, "");
    const today = istDay(), lines = $("#w_hol").value.split(/\n+/).map((x) => x.trim()).filter(Boolean), holidays = [];
    for (const l of lines) {
      const m = /^(\d{4}-\d{2}-\d{2})\s*[-–,:]?\s*(.*)$/.exec(l);
      if (!m || isNaN(new Date(m[1]))) return formError(f, `“${l}” — start each line with a date like 2026-12-25.`);
      if (m[1] >= today) holidays.push((m[1] + " " + m[2].slice(0, 60)).trim());
    }
    holidays.sort();
    const text = $("#w_text").value.trim();
    if ($("#w_on").checked && text.length < 3) return formError(f, "Write the banner text.");
    try {
      await busy(f.querySelector("[type=submit]"), "Saving…", () => publishSite({ bannerOn: $("#w_on").checked, banner: text, bannerTone: $("#w_tone").value, bannerLink: $("#w_link").value, holidays: holidays.slice(0, 60), holidayDates: holidays.slice(0, 60).map((h) => h.slice(0, 10)) }));
      $("#w_hol").value = holidays.join("\n");
      logAct("Changed website", text ? "Banner: " + text.slice(0, 60) : "Banner off", `${holidays.length} holiday(s)`); toast("Website updated.");
    } catch (e) { formError(f, errText(e)); }
  });
}

// ---------- Settings → Website → Google reviews (rating on the website; a daily job copies it, see tools/reviews.mjs)
async function reviewsSection(box) {
  const [cur, rv] = await Promise.all([fetch("assets/reviews.json", { cache: "no-cache" }).then((r) => r.json()).catch(() => ({})),
    F.getDoc(F.doc(db, "settings", "reviews")).then((d) => (d.exists() ? d.data() : {})).catch(() => ({}))]);
  const au = rv.auto || {}, list = Array.isArray(rv.reviews) ? rv.reviews : [];
  const when = au.lastCheck ? fmtDate(new Date(au.lastCheck)) + " " + new Date(au.lastCheck).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "";
  const stat = !au.lastCheck ? `<p class="callout info">The daily check hasn't run yet. It runs every morning at about 6:15 AM.</p>`
    : au.ok && au.source !== "typed in the portal" ? `<p class="callout ok">✓ Automatic: last checked ${esc(when)} from Google (${esc(au.source)}). Nothing to do here.</p>`
    : `<p class="callout ${au.ok ? "info" : "warn"}">Last checked ${esc(when)}. ${au.ok ? "Using the numbers typed below." : "Automatic check is not set up, so the website keeps its last numbers."} Type the numbers from Google Maps below — the website updates the next morning.${au.note ? `<br><small>${esc(au.note)}</small>` : ""}</p>`;
  const row = (r = {}, i) => `<fieldset class="rv-card"><div class="form-grid"><div class="field"><label>Name</label><input data-rk="author" maxlength="60" value="${esc(r.author || "")}" placeholder="Reviewer's name"></div>
    <div class="field"><label>Stars</label><select data-rk="rating">${[5, 4].map((n) => `<option value="${n}"${+r.rating === n ? " selected" : ""}>${"★".repeat(n)}</option>`).join("")}</select></div>
    <div class="field full"><label>Review</label><textarea data-rk="text" rows="2" maxlength="600" placeholder="Copy the review text from Google Maps">${esc(r.text || "")}</textarea></div></div></fieldset>`;
  box.innerHTML = `<h3>Google reviews</h3>
    <p class="form-note">On the website now: <b>${esc(cur.rating || "—")}★ from ${esc(cur.count || "—")} reviews</b>${cur.updated ? ` · updated ${fmtDate(new Date(cur.updated))}` : ""}.</p>${stat}
    <form id="rvForm" novalidate><div class="form-grid"><div class="field"><label for="rv_r">Google rating</label><input id="rv_r" type="text" inputmode="decimal" autocomplete="off" maxlength="3" value="${esc(rv.rating || cur.rating || "")}" placeholder="4.9"></div>
      <div class="field"><label for="rv_n">Number of reviews</label><input id="rv_n" type="text" inputmode="numeric" autocomplete="off" maxlength="6" value="${esc(rv.count || cur.count || "")}" placeholder="278"></div></div>
      <details class="fold"><summary class="fold-sum"><b>Reviews to show on the home page</b> <span class="form-note">(optional, up to 3)</span></summary><div id="rvList">${[0, 1, 2].map((i) => row(list[i], i)).join("")}</div></details>
      <div class="cta-row"><button class="btn btn-coral" type="submit">Save reviews</button><a class="btn btn-outline" href="https://maps.app.goo.gl/32pV247XxzBk8F5F8" target="_blank" rel="noopener">Open on Google Maps</a></div></form>`;
  $("#rvForm").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = ev.target; formError(f, "");
    const rating = Math.round(parseFloat($("#rv_r").value.replace(",", ".")) * 10) / 10, count = Math.round(+$("#rv_n").value.replace(/\D/g, ""));
    if (!(rating >= 1 && rating <= 5)) return formError(f, "Rating must be between 1.0 and 5.0, e.g. 4.9.");
    if (!(count >= 1 && count <= 999999)) return formError(f, "Enter the number of reviews shown on Google Maps.");
    const reviews = $$(".rv-card", f).map((c) => ({ author: $("[data-rk=author]", c).value.trim(), rating: +$("[data-rk=rating]", c).value, text: $("[data-rk=text]", c).value.trim() })).filter((r) => r.text.length >= 5).map((r) => Object.assign(r, { author: r.author || "Google user" }));
    try {
      await busy(f.querySelector("[type=submit]"), "Saving…", () => F.setDoc(F.doc(db, "settings", "reviews"), { rating, count, reviews, by: (user.email || "").toLowerCase(), at: F.serverTimestamp() }, { merge: true }));
      logAct("Changed website", "Google reviews", `${rating}★ · ${count} reviews`); toast("Saved. The website updates tomorrow morning.");
    } catch (e) { formError(f, errText(e)); }
  });
}

// ---------- Settings → Backup
async function backup(photos, out) {
  const cols = ["students", "roster", "payments", "attendance", "certificates", "cert_public", "notices", "magazine", "staff", "staff_private", "staff_letters", "staff_attendance", "charges", "settings", "sessions", "meta", "public"];
  const data = { app: "Dreamer Swimming Foundation", exportedAt: new Date().toISOString(), exportedBy: user.email, collections: {} };
  for (const c of cols) {
    out.textContent = `Reading ${c}…`;
    const snap = await F.getDocs(F.collection(db, c));
    data.collections[c] = {};
    snap.docs.forEach((d) => {
      const v = Object.assign({}, d.data());
      if (c === "students" && !photos) delete v.photo;
      if (c === "payments") delete v.shot;
      if (c === "magazine") delete v.thumb;
      Object.keys(v).forEach((k) => { const t = toDate(v[k]); if (t && v[k] && typeof v[k] === "object") v[k] = t.toISOString(); });
      data.collections[c][d.id] = v;
    });
  }
  const n = Object.values(data.collections).reduce((a, x) => a + Object.keys(x).length, 0);
  download(`dsf-backup-${istDay()}.json`, new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
  out.textContent = `Backup downloaded: ${n} records.`;
  logAct("Downloaded backup", `${n} records`, photos ? "with photos" : "");
}


// ---------- staff: messages, reminders and meetings
async function tMessages(p) {
  const admin = A.role === "admin";
  const list = (await all("messages")).sort(byNewest("at"));
  p.innerHTML = `<form class="form-card wide" id="msgForm" novalidate><h3>Send a message or call a meeting</h3>
      <div class="form-grid">
        <div class="field"><label for="m_kind">Type</label><select id="m_kind">${[["message", "Message / announcement"], ["parents_meeting", "Parents' meeting"], ["trainers_meeting", "Trainers' meeting"], ["reminder", "Reminder"]].filter(([k]) => admin || k !== "trainers_meeting").map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></div>
        <div class="field"><label for="m_aud">Send to</label><select id="m_aud"><option value="students">All students &amp; parents</option>${BATCHES.map((b) => `<option value="batch:${esc(b)}">Batch: ${esc(b)}</option>`).join("")}<option value="staff">All staff (trainers &amp; admins)</option><option value="everyone">Everyone</option></select></div>
        <div class="field full"><label for="m_title">Title *</label><input id="m_title" maxlength="120" placeholder="e.g. Parents' meeting about the annual meet"></div>
        <div class="field full"><label for="m_body">Details</label><textarea id="m_body" rows="4" maxlength="2000" placeholder="What it's about, what to bring…"></textarea></div>
        <div class="field meet-f"><label for="m_date">Date *</label><input id="m_date" type="date" min="${istDay()}"></div>
        <div class="field meet-f"><label for="m_time">Time *</label><input id="m_time" type="time" value="10:00"></div>
        <div class="field meet-f"><label for="m_place">Place</label><input id="m_place" maxlength="120" value="Dreamer Swimming Foundation, pool side"></div>
        <div class="field meet-f"><label for="m_link">Online link <span class="hint">(optional, https://…)</span></label><input id="m_link" maxlength="300" placeholder="https://meet.google.com/…"></div>
      </div>
      <p class="form-note">It appears in the bell (🔔) of everyone it's sent to.${admin ? " After sending you also get a ready WhatsApp text and one-tap links for each parent." : ""} Autopilot reminds everyone the day before a meeting.</p>
      <div class="cta-row"><button class="btn btn-coral" type="submit">Send</button></div></form>
    <div id="msgShare"></div>
    <section class="form-card wide"><h3>Sent</h3><div id="msgList">${list.length ? "" : `<p class="empty">Nothing sent yet.</p>`}</div></section>`;
  const sync = () => { const meet = /_meeting$/.test($("#m_kind").value); $$(".meet-f", p).forEach((x) => (x.hidden = !meet)); if ($("#m_kind").value === "trainers_meeting") $("#m_aud").value = "staff"; };
  $("#m_kind").onchange = sync; sync();
  $("#msgForm").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = ev.target; formError(f, "");
    const kind = $("#m_kind").value, audv = $("#m_aud").value, meet = /_meeting$/.test(kind);
    const m = { kind, title: $("#m_title").value.trim(), body: $("#m_body").value.trim(), audience: audv.startsWith("batch:") ? "batch" : audv, by: (user.email || "").toLowerCase(), at: F.serverTimestamp() };
    if (audv.startsWith("batch:")) m.batch = audv.slice(6);
    if (m.title.length < 3) return formError(f, "Write a title.");
    if (meet) {
      Object.assign(m, { meetDate: $("#m_date").value, meetTime: $("#m_time").value, place: $("#m_place").value.trim(), link: $("#m_link").value.trim() });
      if (!m.meetDate || m.meetDate < istDay()) return formError(f, "Choose the meeting date (today or later).");
      if (!/^\d{2}:\d{2}$/.test(m.meetTime)) return formError(f, "Choose the meeting time.");
      if (m.link && !/^https:\/\/[^\s]+$/.test(m.link)) return formError(f, "The online link must start with https://");
      if (!m.link) delete m.link;
    }
    try {
      const ref = await busy(f.querySelector("[type=submit]"), "Sending…", () => F.addDoc(F.collection(db, "messages"), m));
      logAct("Sent message", MSG_KINDS[kind], m.title); toast("Sent.");
      m.id = ref.id; m.at = new Date(); f.reset(); sync();
      if (admin) shareBox(m); tMessagesList(p, [m].concat(list));
    } catch (e) { formError(f, errText(e)); }
  });
  tMessagesList(p, list);
}
function waText(m) {
  const k = MSG_KINDS[m.kind] || "Message", head = m.title.toLowerCase().startsWith(k.toLowerCase()) ? m.title : `${k}: ${m.title}`;
  return `*${head}*` + (isMeeting(m) ? `\n📅 ${fmtDay(m.meetDate)}, ${fmt12(m.meetTime)}${m.place ? "\n📍 " + m.place : ""}${m.link ? "\n🔗 " + m.link : ""}` : "")
    + (m.body ? "\n\n" + m.body : "") + `\n\nPlease reply in the Dreamer Student portal (🔔).\n— Dreamer Swimming Foundation`;
}
async function shareBox(m) {
  const box = $("#msgShare"); if (!box) return;
  const txt = waText(m);
  let parents = [];
  if (["students", "everyone", "batch"].includes(m.audience)) parents = (await students()).filter((s) => s.status === "active" && s.phone && (m.audience !== "batch" || s.batch === m.batch));
  box.innerHTML = `<section class="form-card wide share"><h3>Share on WhatsApp</h3><p class="form-note">Paste into your WhatsApp group, or send one by one${parents.length ? ` to ${parents.length} parent${parents.length > 1 ? "s" : ""}` : ""}.</p>
    <textarea readonly rows="6" id="waTxt">${esc(txt)}</textarea>
    <div class="cta-row"><button type="button" class="btn btn-solid btn-sm" id="waCopy">Copy text</button><a class="btn btn-outline btn-sm wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Open WhatsApp</a></div>
    ${parents.length ? `<details><summary>One-tap links for each parent (${parents.length})</summary><div class="wa-grid">${parents.map((s) => `<a class="btn btn-outline btn-sm wa" target="_blank" rel="noopener" href="${waLink(s.phone, txt)}">${esc(s.name)}</a>`).join("")}</div></details>` : ""}</section>`;
  $("#waCopy").onclick = () => navigator.clipboard && navigator.clipboard.writeText(txt).then(() => toast("Copied."));
}
async function tMessagesList(p, list) {
  const box = $("#msgList", p); if (!box || !list.length) return;
  const rs = {};
  await Promise.all(list.filter((m) => isMeeting(m) && m.id).map((m) => F.getDocs(F.collection(db, "messages", m.id, "rsvp")).then((x) => (rs[m.id] = x.docs.map((d) => d.data()))).catch(() => (rs[m.id] = []))));
  const aud = (m) => m.audience === "batch" ? "Batch " + m.batch : m.audience === "student" ? "One student" : { students: "All students & parents", staff: "All staff", everyone: "Everyone" }[m.audience] || m.audience;
  box.innerHTML = list.map((m) => {
    const r = rs[m.id] || [], c = (a) => r.filter((x) => x.answer === a).length;
    return `<article class="msg-row" data-m="${esc(m.id)}"><div><p class="msg-kind"><span class="badge ${isMeeting(m) ? "info" : "muted"}">${esc(MSG_KINDS[m.kind] || "Message")}</span> <small>${fmtDate(m.at)} · to ${esc(aud(m))}${m.auto ? " · sent by Autopilot" : ""}</small></p><b>${esc(m.title)}</b>${meetLine(m)}
      ${isMeeting(m) ? `<p class="rsvp-sum"><span class="badge ok">${c("yes")} attending</span> <span class="badge warn">${c("maybe")} maybe</span> <span class="badge bad">${c("no")} can't</span>${r.length ? ` <button type="button" class="btn-link" data-who>Who replied</button>` : ""}</p>` : ""}</div>
      <span class="row-actions">${A.role === "admin" ? `<button type="button" class="btn btn-outline btn-sm" data-share>WhatsApp</button>` : ""}${A.role === "admin" || m.by === (user.email || "").toLowerCase() ? `<button type="button" class="btn btn-outline btn-sm danger" data-del>Delete</button>` : ""}</span></article>`;
  }).join("");
  $$("[data-who]", box).forEach((b) => (b.onclick = () => { const id = b.closest("[data-m]").dataset.m, r = rs[id] || []; modal(`<h3>Replies</h3>${["yes", "maybe", "no"].map((a) => `<h4 class="mini-h">${{ yes: "Attending", maybe: "Maybe", no: "Can't attend" }[a]} (${r.filter((x) => x.answer === a).length})</h4><p>${r.filter((x) => x.answer === a).map((x) => esc(x.name) + (x.studentId ? ` <small>(${esc(x.studentId)})</small>` : "")).join(", ") || "—"}</p>`).join("")}`); }));
  $$("[data-share]", box).forEach((b) => (b.onclick = () => { shareBox(list.find((x) => x.id === b.closest("[data-m]").dataset.m)); $("#msgShare").scrollIntoView({ behavior: "smooth" }); }));
  $$("[data-del]", box).forEach((b) => (b.onclick = async () => {
    if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Tap again"; return; }
    const id = b.closest("[data-m]").dataset.m;
    try { await F.deleteDoc(F.doc(db, "messages", id)); logAct("Deleted message", id); b.closest(".msg-row").remove(); toast("Deleted."); } catch (e) { toast(errText(e), "error"); }
  }));
}

async function tSettings(p) {
  const [fees, cnt, pt] = await Promise.all([getFees(), F.getDoc(F.doc(db, "meta", "counters")).then((d) => (d.exists() ? d.data() : {})).catch(() => ({})), getPortal()]);
  A.portal = pt;
  const chk = (id, on, label, hint) => `<label class="switch"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><span class="sw" aria-hidden="true"></span><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ""}</span></label>`;
  p.innerHTML = `<div class="set-board" id="setBoard"></div>
    <div class="set-search"><input type="search" id="setQ" placeholder="Search settings — e.g. UPI, holiday, reminder, QR" aria-label="Search settings"><button type="button" class="btn btn-outline btn-sm" id="setAll">Show all</button></div>
    <div class="settings-nav" role="navigation" aria-label="Settings sections">${["Autopilot", "Notifications", "Session", "Admissions", "Payments", "Attendance", "Website", "Google reviews", "Security", "Backup", "Activity log", "Start fresh", "About"].map((t) => `<a href="#set-${t.toLowerCase().replace(/\s+/g, "-")}" data-jump>${t}</a>`).join("")}</div>
    <section class="form-card wide" id="set-autopilot"><p class="form-note">Loading Autopilot…</p></section>
    <section class="form-card wide" id="set-notifications"></section>
    <section class="form-card wide" id="set-session"><p class="form-note">Loading session…</p></section>
    <form class="form-card wide" id="set-admissions" novalidate><h3>Admissions</h3>
      ${chk("p_open", pt.admissionsOpen, "Accept new applications", "When off, new students see a “closed” message. Students who already applied are not affected.")}
      <div class="field"><label for="p_note">Message when closed</label><input id="p_note" maxlength="300" value="${esc(pt.admissionsNote)}" placeholder="e.g. New batches open on 1 April. Call us to join the waiting list."></div>
      <div class="form-grid"><div class="field"><label for="p_valid">Membership valid for (months)</label><input id="p_valid" type="text" inputmode="numeric" autocomplete="off" min="1" max="24" value="${esc(pt.validityMonths)}"><p class="form-note">Default “valid till” date when you approve an admission.</p></div></div>
      ${chk("p_proof", pt.autoDeleteProof, "Delete age proof automatically after approval", "Recommended for privacy. The form keeps only the document type.")}
      <div class="cta-row"><button class="btn btn-coral" type="submit">Save admissions</button></div></form>
    <form class="form-card wide" id="set-payments" novalidate><h3>Payments</h3>
      ${chk("p_sub", pt.monthlySub === true, "Collect a monthly subscription", "Off by default. When on, the Overview lists students who haven't paid this month and Autopilot can send reminders.")}<div class="form-grid">
      <div class="field"><label for="s_adm">Admission Fees (₹)</label><input id="s_adm" type="text" inputmode="numeric" autocomplete="off" min="0" step="1" value="${esc(fees.admission || "")}"></div>
      <div class="field"><label for="s_mon">Subscription, per month (₹)</label><input id="s_mon" type="text" inputmode="numeric" autocomplete="off" min="0" step="1" value="${esc(fees.monthly || "")}"></div>
      <div class="field"><label for="p_upi">UPI ID</label><input id="p_upi" maxlength="60" autocomplete="off" value="${esc(pt.upiId || CFG.upiId || "")}" placeholder="name@okhdfcbank"></div>
      <div class="field"><label for="p_upiname">Name shown to payer</label><input id="p_upiname" maxlength="60" value="${esc(pt.upiName || CFG.upiName || "")}"></div>
      <div class="field"><label for="s_bill">Next bill (receipt) number</label><input id="s_bill" type="text" inputmode="numeric" autocomplete="off" min="1" step="1" value="${esc((cnt.bill || 0) + 1)}"><p class="form-note">Continue from your paper bill book.</p></div></div>
      <p class="form-note">Leave a fee blank if the amount varies. Students then enter the amount you tell them. A package's own fees (below) come first; these are used when a package has none.</p>
      <h4 class="mini-h">Packages</h4>
      <p class="form-note">Students choose a package on the admission form (each student can have a different one). Write the package name and its fees. Batch times, their student limit and trainers are set in the <a href="#batches" data-go="batches">Batches</a> tab.</p>
      <div id="pkgList" class="pkg-list"></div>
      <div class="cta-row"><button type="button" class="btn btn-outline btn-sm" id="pkgAdd">＋ Add package</button></div>
      <div class="cta-row"><button class="btn btn-coral" type="submit">Save payments</button></div></form>
    <form class="form-card wide" id="set-attendance" novalidate><h3>Attendance</h3>
      ${chk("p_cin", pt.checkinOpen, "Allow QR check-in", "Turn off on holidays or when the pool is closed. Staff can still mark students by hand.")}
      ${chk("p_hours", pt.checkinHoursOnly, "Only during batch hours", "Check-in works 5:30–8:30 AM, 3:30–6:30 PM and 7:30–9:15 PM (India time).")}
      <p class="form-note">Students must be within ${CHECKIN_RADIUS_M} m of the check-in point. Set the point and print the QR in the Attendance tab.</p>
      <div class="cta-row"><button class="btn btn-coral" type="submit">Save attendance</button></div></form>
    <form class="form-card wide" id="set-security" novalidate><h3>Security</h3>
      <div class="form-grid"><div class="field"><label for="p_idle">Sign staff out after inactivity (minutes)</label><input id="p_idle" type="text" inputmode="numeric" autocomplete="off" min="0" max="240" value="${esc(pt.staffIdleMin)}"><p class="form-note">0 = never. Recommended: 15–30.</p></div></div>
      ${chk("p_tpub", pt.trainersPublish, "Trainers can post notices and magazine items", "When off, trainers only see Attendance.")}
      <ul class="plain-list sec-list"><li>Staff are signed out when the browser closes unless they tick “Keep me signed in”.</li><li>Only active students can check in, once a day, within ${CHECKIN_RADIUS_M} m; the database rejects everything else.</li><li>Age proofs and student contact details are visible to administrators only.</li><li>Every important staff action is recorded in the Activity log, which nobody can edit or delete.</li></ul>
      <div class="cta-row"><button class="btn btn-coral" type="submit">Save security</button></div></form>
    <section class="form-card wide" id="set-website"><p class="form-note">Loading…</p></section>
    <section class="form-card wide" id="set-google-reviews"><p class="form-note">Loading…</p></section>
    <section class="form-card wide" id="set-backup"><h3>Backup</h3><p class="form-note">Download a copy of all records (students, payments, attendance, certificates, notices, staff, settings, sessions) as one file. Age-proof documents and payment screenshots are left out for privacy. Keep the file somewhere safe — it contains personal data.</p>
      <div class="cta-row"><button type="button" class="btn btn-coral" id="bkGo">Download backup</button><label class="keep"><input type="checkbox" id="bkPhotos"> Include student photos (bigger file)</label></div><p class="form-note" id="bkOut" aria-live="polite"></p></section>
    <section class="form-card wide" id="set-activity-log"><div class="sec-head"><h3>Activity log</h3><span id="logSeal"></span></div>
      <p class="form-note">Every sign-in, approval, payment, receipt, settings change and deletion, with who and when. Nobody — not even an admin — can edit or delete an entry, and Autopilot seals each day's log so any tampering is detected.</p>
      <div class="log-tools"><input type="search" id="logQ" placeholder="Search person, action or detail" aria-label="Search activity log">
        <select id="logWho" aria-label="Person"><option value="">Everyone</option></select>
        <select id="logKind" aria-label="Type"><option value="">All actions</option><option value="pay|receipt|bill">Payments &amp; receipts</option><option value="admission|student|erase|renew|proof">Students</option><option value="settings|session|website|autopilot|qr|check-in">Settings</option><option value="staff|signed in">Staff &amp; sign-ins</option><option value="message|notice|magazine">Messages &amp; notices</option><option value="start fresh|deleted|erased|cancel">Deletions &amp; cancellations</option></select>
        <label class="inline-num">From <input type="date" id="logFrom"></label><label class="inline-num">To <input type="date" id="logTo"></label></div>
      <div class="cta-row"><button type="button" class="btn btn-solid btn-sm" id="logLoad">Show activity log</button><button type="button" class="btn btn-outline btn-sm" id="logHide" hidden>Hide</button><button type="button" class="btn btn-outline btn-sm" id="logCsv" disabled>Export CSV</button></div>
      <div id="logOut"></div><div class="cta-row"><button type="button" class="btn btn-outline btn-sm" id="logMore" hidden>Load more</button></div></section>
    <section class="form-card wide danger-zone" id="set-start-fresh"><h3>Start fresh</h3>
      <p class="form-note">Removes test or old records so you can start the real season. Staff accounts, settings, fees, the check-in QR and the Activity log are kept. <b>This can't be undone.</b> Download CSV exports first if you need them.</p>
      <div class="fresh-list">${FRESH.map(([k, l]) => `<label><input type="checkbox" data-fresh="${k}" checked> ${esc(l)}</label>`).join("")}${A.portal.liveSince ? "" : `<label><input type="checkbox" data-fresh="payments"> <b>Test payments and receipts</b> — only possible once, before going live. After this, Bill No. starts again from 1 and real receipts can never be deleted.</label>`}<label><input type="checkbox" id="freshCnt" checked> Restart application / Student ID and bill numbers from 1</label></div>
      <div class="field"><label for="freshTxt">Type <b>START FRESH</b> to confirm</label><input id="freshTxt" autocomplete="off" spellcheck="false"></div>
      <div class="cta-row"><button type="button" class="btn btn-outline danger" id="freshGo" disabled>Delete selected data</button></div><p class="form-note" id="freshOut" aria-live="polite"></p>
      <p class="form-note"><b>Not included, by law:</b> ${A.portal.liveSince ? `real payments and receipts (live since ${fmtDate(A.portal.liveSince)}; books of account are kept for 8 years)` : "real payments once you go live (books of account are kept for 8 years)"} and the Activity log. Cancel a wrong receipt from Payments instead.</p></section>
    <section class="form-card wide" id="set-about"><h3>About this app</h3>
      <p><b>Dreamer Swimming Foundation portal</b> · version ${APP_VERSION}</p>
      <p class="form-note">Designed, developed and maintained by <a href="https://sriparnainfotech.com/" target="_blank" rel="noopener"><b>SRIPARNA INFOTECH</b></a>, Barasat.</p>
      <h4 class="mini-h">What's new</h4><ul class="plain-list changelog">${CHANGELOG.map(([v, t]) => `<li><b>${v}</b> — ${esc(t)}</li>`).join("")}</ul>
      <h4 class="mini-h">Record keeping</h4><ul class="plain-list"><li>Receipts are numbered without gaps and are cancelled, never deleted.</li><li>Every change to a student or payment keeps the old values (Change history).</li><li>The Activity log can't be edited or deleted and is sealed daily by Autopilot.</li><li>Payment records are kept 8 years; personal data is erased on request (names removed from kept accounts).</li></ul></section>`;
  autopilotSection($("#set-autopilot"));
  pushSection($("#set-notifications"));
  settingsBoard($("#setBoard"), fees);
  wireSettingsUX(p);
  sessionSection($("#set-session"), p);
  websiteSection($("#set-website"));
  reviewsSection($("#set-google-reviews")).catch(() => { $("#set-google-reviews").hidden = true; });
  $("#bkGo").onclick = (ev) => busy(ev.currentTarget, "Preparing…", () => backup($("#bkPhotos").checked, $("#bkOut"))).catch((e) => toast(errText(e), "error"));
  $$("[data-jump]", p).forEach((a) => (a.onclick = (e) => { e.preventDefault(); const t = $(a.getAttribute("href")); if (t) { if (t.classList.contains("collapsed")) { const tb = t.querySelector(".sec-toggle"); if (tb) tb.click(); else t.classList.remove("collapsed"); } t.scrollIntoView({ behavior: "smooth", block: "start" }); } }));
  const savePortal = async (f, data, msg) => {
    formError(f, "");
    try {
      await busy(f.querySelector("[type=submit]"), "Saving…", () => F.setDoc(F.doc(db, "settings", "portal"), data, { merge: true }));
      Object.assign(A.portal, data); applyPortal(A.portal); publishSite().catch(() => {}); logAct("Changed settings", msg, JSON.stringify(data).slice(0, 280)); toast(msg + " saved.");
    } catch (e) { formError(f, errText(e)); }
  };
  $("#set-admissions").addEventListener("submit", (ev) => {
    ev.preventDefault(); const v = Math.round(+$("#p_valid").value);
    if (!(v >= 1 && v <= 24)) return formError(ev.target, "Membership validity must be 1 to 24 months.");
    savePortal(ev.target, { admissionsOpen: $("#p_open").checked, admissionsNote: $("#p_note").value.trim(), validityMonths: v, autoDeleteProof: $("#p_proof").checked }, "Admissions");
  });
  const pkgCard = (k = {}) => `<fieldset class="pkg-card"><div class="form-grid">
      <div class="field"><label>Package name *</label><input data-k="name" maxlength="40" value="${esc(k.name || "")}" placeholder="e.g. 3 days a week"></div>
      <div class="field"><label>Days a week</label><input data-k="days" type="text" inputmode="numeric" autocomplete="off" min="1" max="7" value="${esc(k.days || "")}"></div>
      <div class="field"><label>Admission fees (₹)</label><input data-k="admission" type="text" inputmode="numeric" autocomplete="off" min="0" step="1" value="${esc(k.admission || "")}"></div>
      <div class="field"><label>Monthly fees (₹)</label><input data-k="monthly" type="text" inputmode="numeric" autocomplete="off" min="0" step="1" value="${esc(k.monthly || "")}"></div>
    </div><div class="cta-row"><button type="button" class="btn-link danger-t" data-pkgdel>Remove this package</button></div></fieldset>`;
  $("#pkgList").innerHTML = pkgList(fees).map(pkgCard).join("");
  $$("[data-go]", p).forEach((b) => (b.onclick = (e) => { e.preventDefault(); showTab(b.dataset.go); }));
  const wirePkgDel = () => $$("[data-pkgdel]", p).forEach((b) => (b.onclick = () => b.closest(".pkg-card").remove()));
  wirePkgDel();
  $("#pkgAdd").onclick = () => { $("#pkgList").insertAdjacentHTML("beforeend", pkgCard({})); wirePkgDel(); $("#pkgList .pkg-card:last-child [data-k=name]").focus(); };
  $("#set-payments").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = ev.target; formError(f, "");
    const n = (v) => (v === "" ? null : Math.max(0, Math.round(+v)));
    const packages = [];
    for (const c of $$(".pkg-card", f)) {
      const g = (k) => $(`[data-k=${k}]`, c).value.trim();
      const k = { name: g("name"), days: n(g("days")), admission: n(g("admission")), monthly: n(g("monthly")) };
      if (!k.name && k.admission == null && k.monthly == null) continue;
      if (k.name.length < 2) return formError(f, "Every package needs a name (for example “3 days a week”).");
      if (packages.some((x) => x.name === k.name)) return formError(f, `Two packages are called “${k.name}”. Give each a different name.`);
      if (k.days != null && !(k.days >= 1 && k.days <= 7)) return formError(f, `${k.name}: days a week must be 1 to 7.`);
      packages.push(k);
    }
    const upi = $("#p_upi").value.trim(), upiName = $("#p_upiname").value.trim(), bill = Math.round(+$("#s_bill").value);
    if (upi && !/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/.test(upi)) return formError(f, "That doesn't look like a UPI ID (for example name@okhdfcbank).");
    if (!(bill >= 1)) return formError(f, "Next bill number must be 1 or more.");
    const usedBill = await maxBill();
    if (bill <= usedBill) return formError(f, `Bill No. ${usedBill} is already used. The next number must be ${usedBill + 1} or more — receipt numbers are never reused.`);
    try {
      await busy(f.querySelector("[type=submit]"), "Saving…", async () => {
        const b = F.writeBatch(db);
        b.set(F.doc(db, "settings", "fees"), { admission: n($("#s_adm").value), monthly: n($("#s_mon").value), packages });
        b.set(F.doc(db, "settings", "portal"), { upiId: upi, upiName, monthlySub: $("#p_sub").checked }, { merge: true });
        if (typeof cnt.bill !== "number" || bill !== cnt.bill + 1) b.set(F.doc(db, "meta", "counters"), { bill: bill - 1 }, { merge: true });
        await b.commit();
      });
      Object.assign(A.portal, { upiId: upi, upiName, monthlySub: $("#p_sub").checked }); applyPortal(A.portal); cnt.bill = bill - 1;
      A.fees = { admission: n($("#s_adm").value), monthly: n($("#s_mon").value), packages }; S.fees = A.fees;
      logAct("Changed settings", "Payments", `fees ${$("#s_adm").value}/${$("#s_mon").value}, packages ${packages.map((k) => `${k.name} ${k.admission || "-"}/${k.monthly || "-"}`).join("; ")}, UPI ${upi || "-"}, next bill ${bill}`); toast("Payments saved.");
    } catch (e) { formError(f, errText(e)); }
  });
  $("#set-attendance").addEventListener("submit", (ev) => { ev.preventDefault(); savePortal(ev.target, { checkinOpen: $("#p_cin").checked, checkinHoursOnly: $("#p_hours").checked }, "Attendance"); });
  $("#set-security").addEventListener("submit", (ev) => {
    ev.preventDefault(); const m = Math.round(+$("#p_idle").value);
    if (!(m >= 0 && m <= 240)) return formError(ev.target, "Enter 0 to 240 minutes.");
    savePortal(ev.target, { staffIdleMin: m, trainersPublish: $("#p_tpub").checked }, "Security").then(() => startIdleGuard(m));
  });
  let log = [], last = null, more = false;
  const kindOk = (x) => { const k = $("#logKind").value; return !k || new RegExp(k, "i").test(`${x.action} ${x.target}`); };
  const shown = () => { const q = $("#logQ").value.trim().toLowerCase(), who = $("#logWho").value; return log.filter((x) => (!who || x.by === who) && kindOk(x) && (!q || `${x.by} ${x.action} ${x.target} ${x.detail}`.toLowerCase().includes(q))); };
  const drawLog = () => {
    const rows = shown();
    $("#logOut").innerHTML = rows.length ? `<p class="form-note">${rows.length} of ${log.length} loaded entries</p><div class="table-wrap"><table class="table log-table"><thead><tr><th>When</th><th>Who</th><th>What</th><th>Details</th></tr></thead><tbody>${rows.map((x) => `<tr class="${/delet|erase|cancel|fresh|reject/i.test(x.action) ? "log-warn" : ""}"><td>${fmtDate(x.at)} ${fmtTime(x.at)}</td><td>${esc(x.by)}</td><td><b>${esc(x.action)}</b></td><td>${esc([x.target, x.detail].filter(Boolean).join(" · "))}</td></tr>`).join("")}</tbody></table></div>` : `<p class="empty">No matching activity.</p>`;
    $("#logCsv").disabled = !rows.length; $("#logMore").hidden = !more;
    const people = [...new Set(log.map((x) => x.by))].sort(), sel = $("#logWho"), cur = sel.value;
    sel.innerHTML = `<option value="">Everyone</option>` + people.map((x) => `<option${x === cur ? " selected" : ""}>${esc(x)}</option>`).join("");
  };
  const loadLog = async (reset) => {
    if (reset) { log = []; last = null; }
    const w = [F.orderBy("at", "desc")];
    const from = $("#logFrom").value, to = $("#logTo").value;
    if (to) w.push(F.where("at", "<", new Date(new Date(to + "T00:00:00+05:30").getTime() + 86400000)));
    if (from) w.push(F.where("at", ">=", new Date(from + "T00:00:00+05:30")));
    if (last) w.push(F.startAfter(last));
    const snap = await F.getDocs(F.query(F.collection(db, "audit"), ...w, F.limit(150)));
    log = log.concat(snap.docs.map((d) => d.data())); last = snap.docs[snap.docs.length - 1] || last; more = snap.size === 150;
    drawLog();
  };
  const showLog = (on) => {
    $("#logOut").hidden = !on; $("#logHide").hidden = !on; $("#logLoad").textContent = on ? "Refresh" : "Show activity log"; if (!on) $("#logMore").hidden = true;
    try { localStorage.setItem("dsf_log_open", on ? "1" : "0"); } catch (e) { /* ignore */ }
  };
  $("#logLoad").onclick = (ev) => busy(ev.currentTarget, "Loading…", () => loadLog(true)).then(() => showLog(true)).catch((e) => toast(errText(e), "error"));
  $("#logHide").onclick = () => showLog(false);
  $("#logMore").onclick = (ev) => busy(ev.currentTarget, "Loading…", () => loadLog(false)).catch((e) => toast(errText(e), "error"));
  ["#logQ", "#logWho", "#logKind"].forEach((k) => ($(k).oninput = $(k).onchange = () => log.length && drawLog()));
  ["#logFrom", "#logTo"].forEach((k) => ($(k).onchange = () => !$("#logOut").hidden && log.length && loadLog(true).catch((e) => toast(errText(e), "error"))));
  $("#logCsv").onclick = () => csv("activity-log.csv", [["Date", "Time", "Who", "Action", "Target", "Details"]].concat(shown().map((x) => [fmtDate(x.at), fmtTime(x.at), x.by, x.action, x.target, x.detail])));
  try { if (localStorage.getItem("dsf_log_open") === "1") $("#logLoad").click(); } catch (e) { /* ignore */ }
  F.getDocs(F.query(F.collection(db, "audit_seals"), F.orderBy("day", "desc"), F.limit(1))).then((x) => {
    const d = x.docs[0] && x.docs[0].data(), st = A.apStatus || {}, broken = (st.health || []).some((h) => /activity log/i.test(h.text) && h.level === "error");
    $("#logSeal").innerHTML = broken ? `<span class="badge bad">Tampering detected — see Data health</span>` : d ? `<span class="badge ok">Sealed up to ${fmtDate(d.day)}</span>` : `<span class="badge muted">Not sealed yet (needs Autopilot)</span>`;
  }).catch(() => {});
  const fresh = () => { $("#freshGo").disabled = $("#freshTxt").value.trim().toUpperCase() !== "START FRESH" || !$$("[data-fresh]:checked", p).length; };
  $("#freshTxt").oninput = fresh; $$("[data-fresh]", p).forEach((c) => (c.onchange = fresh));
  $("#freshGo").onclick = async (ev) => {
    const keys = $$("[data-fresh]:checked", p).map((c) => c.dataset.fresh), out = $("#freshOut");
    try {
      const n = await busy(ev.currentTarget, "Deleting…", () => startFresh(keys, $("#freshCnt").checked, out));
      out.textContent = `Done. ${n} records removed. You're starting fresh.`; $("#freshTxt").value = ""; fresh(); toast("Fresh start complete.");
    } catch (e) { out.textContent = `Stopped: ${out.textContent.replace(/….*$/, "")} — ${errText(e)} Nothing else was changed after this step; you can run it again.`; toast(errText(e), "error"); }
  };
}

// =====================================================================
//  v4.0 — swimming progress, tip of the week, Skills tab, trial classes
//  Student-facing parts follow the বাংলা / English switch (i18n.js).
// =====================================================================
const GUIDE = () => window.DSF_GUIDE || { skills: {}, tips: [], tipGroups: {} };
const LANG = () => (window.DSF_I18N && window.DSF_I18N.lang() === "bn" ? "bn" : "en");
const L = (en, bn) => (LANG() === "bn" && bn ? bn : en);
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const num = (n) => (LANG() === "bn" ? String(n).replace(/\d/g, (d) => BN_DIGITS[d]) : String(n));
const BN_PROG = { "Novice Training": "নোভিস ট্রেনিং", "Semi-Advance Training": "সেমি-অ্যাডভান্স ট্রেনিং", "Advance Training": "অ্যাডভান্স ট্রেনিং",
  "Competitive Swimmer Training": "কম্পিটিটিভ সুইমার ট্রেনিং", "First Aid Training": "ফার্স্ট এইড ট্রেনিং", "Lifesaving & Lifeguard Training": "লাইফসেভিং ও লাইফগার্ড ট্রেনিং" };
const progName = (p) => L(p, BN_PROG[p]);
const skillList = (program) => (GUIDE().skills || {})[program] || [];
function onLang(fn) { if (window.DSF_I18N) window.DSF_I18N.on(fn); }
// whole weeks since Monday 5 Jan 2026 (India time), so the tip changes every Monday for everyone
function weekNo(d = new Date()) {
  const day = istDay(d), t = Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10));
  return Math.floor((t - Date.UTC(2026, 0, 5)) / (7 * 86400000));
}
function tipsFor(program) {
  const g = (GUIDE().tipGroups || {})[program] || ["all", "safety"];
  return (GUIDE().tips || []).filter((t) => g.includes(t.g));
}
const progressCount = (program, done) => { const l = skillList(program); return { n: l.filter((x) => done && done[x.id]).length, total: l.length }; };
function progressBar(n, total, label) {
  const pct = total ? Math.round((n / total) * 100) : 0;
  return `<div class="skill-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${n}" aria-label="${esc(label || "")}"><span style="width:${pct}%"></span></div>`;
}

// ---------- Student portal: progress + tip of the week
async function mountProgress(me) {
  const box = $("#d-progress"); if (!box) return;
  let done = {}, failed = false;
  try { const d = await F.getDoc(F.doc(db, "skills", user.uid)); if (d.exists()) done = d.data().done || {}; }
  catch (e) { failed = true; }   // rules not published yet: tips still show
  const draw = () => { const b = $("#d-progress"); if (b) b.innerHTML = progressHtml(me, done, failed); };
  draw();
  if (!mountProgress.hooked) { mountProgress.hooked = true; onLang(() => { if (mountProgress.redraw) mountProgress.redraw(); }); }
  mountProgress.redraw = draw;
}
function progressHtml(me, done, failed) {
  const skills = skillList(me.program), { n, total } = progressCount(me.program, done);
  const next = skills.find((x) => !done[x.id]);
  const tips = tipsFor(me.program), k = tips.length ? ((weekNo() % tips.length) + tips.length) % tips.length : -1;
  const tip = k >= 0 ? (tips[k][LANG()] || tips[k].en) : null;
  const lang = LANG();
  const head = `<div class="sec-head"><h3>${L("My swimming progress", "আমার সাঁতারের অগ্রগতি")}</h3><span class="form-note">${esc(progName(me.program))}</span></div>`;
  let skillsHtml;
  if (me.status !== "active") skillsHtml = `<p class="form-note">${L("Your progress appears here once your admission is active.", "ভর্তি চালু হলে এখানে আপনার অগ্রগতি দেখা যাবে।")}</p>`;
  else if (!total) skillsHtml = `<p class="form-note">${L("Your coach will add the skills for this program soon.", "এই প্রোগ্রামের স্কিলের তালিকা কোচ শিগগিরই যোগ করবেন।")}</p>`;
  else {
    skillsHtml = `
      <div class="prog-top"><p class="prog-count"><b>${num(n)}</b> / ${num(total)} <span>${L("skills done", "স্কিল শেখা হয়েছে")}</span></p>
        ${progressBar(n, total, L(`${n} of ${total} skills done`, `${num(total)}টির মধ্যে ${num(n)}টি স্কিল শেখা হয়েছে`))}</div>
      ${n === total ? `<p class="callout ok">${L("Every skill on this level is done. Well swum! Ask your coach about the next level.", "এই ধাপের সব স্কিল শেখা হয়ে গেছে। দারুণ! পরের ধাপ নিয়ে কোচের সঙ্গে কথা বলুন।")}</p>`
        : `<p class="next-skill"><span class="hint">${L("Next to work on", "এবার যেটা শিখবেন")}</span><b>${esc(next[lang] || next.en)}</b></p>`}
      <details class="fold skill-fold"${n ? "" : " open"}><summary class="fold-sum">${L("All skills on this level", "এই ধাপের সব স্কিল")} (${num(total)})</summary>
        <ul class="skill-list">${skills.map((x) => `<li class="${done[x.id] ? "is-done" : ""}"><span class="sk-mark" aria-hidden="true">${done[x.id] ? "✓" : ""}</span><span>${esc(x[lang] || x.en)}${done[x.id] ? `<small>${L("Done", "শেখা হয়েছে")} ${esc(num(String(done[x.id]).split("-").reverse().join("/")))}</small>` : `<span class="sr-only"> — ${L("not yet", "এখনও বাকি")}</span>`}</span></li>`).join("")}</ul>
      </details>
      <p class="form-note">${failed ? L("Progress couldn't be loaded right now.", "এই মুহূর্তে অগ্রগতি দেখানো যাচ্ছে না।") + " " : ""}${L("Your coach ticks a skill when you can do it on your own in the pool.", "পুলে নিজে নিজে পারলে কোচ স্কিলে টিক দেন।")}</p>`;
  }
  const tipHtml = tip ? `
    <article class="tip-card">
      <p class="eyebrow">${L("Tip of the week", "এই সপ্তাহের টিপস")}</p>
      <h4>${esc(tip.t)}</h4><p>${esc(tip.b)}</p>
      ${tip.d ? `<p class="tip-drill"><b>${L("Try this:", "করে দেখুন:")}</b> ${esc(tip.d)}</p>` : ""}
    </article>
    <details class="fold"><summary class="fold-sum">${L("More tips for your level", "আপনার ধাপের আরও টিপস")} (${num(tips.length)})</summary>
      <div class="tip-list">${tips.map((x) => { const v = x[lang] || x.en; return `<div class="tip-item"><b>${esc(v.t)}</b><p>${esc(v.b)}</p>${v.d ? `<p class="tip-drill"><b>${L("Try this:", "করে দেখুন:")}</b> ${esc(v.d)}</p>` : ""}</div>`; }).join("")}</div>
    </details>
    <p class="form-note small">${L("General tips only — at the pool, always follow your coach.", "এগুলো সাধারণ পরামর্শ — পুলে সবসময় কোচের কথা মেনে চলুন।")}</p>` : "";
  return head + `<div class="progress-grid"><div>${skillsHtml}</div><div>${tipHtml}</div></div>`;
}

// ---------- Staff portal: Skills tab (trainers: their batches; admins: everyone)
async function tSkills(p) {
  const me = (user.email || "").toLowerCase();
  await loadBatches(A.fees);
  const roster = (await rosterList()).filter((x) => x.status === undefined || x.status === "active");
  const mine = A.role === "admin" ? BATCH_CFG.map((b) => b.name) : BATCH_CFG.filter((b) => b.trainers.includes(me)).map((b) => b.name);
  let prog = {}, rulesOk = true;
  try { (await all("skills")).forEach((d) => (prog[d.id] = d.done || {})); } catch (e) { rulesOk = false; }
  if (!mine.length && A.role !== "admin") { p.innerHTML = `<section class="form-card wide"><h3>Skills</h3><p class="form-note">The office hasn't assigned you to a batch yet. Once it does, your students appear here.</p></section>`; return; }
  const batches = A.role === "admin" ? ["", ...mine] : mine;
  if (A.skillBatch == null || !batches.includes(A.skillBatch)) A.skillBatch = batches[A.role === "admin" && mine.length ? 1 : 0] || "";
  const draw = () => {
    const list = roster.filter((x) => (A.skillBatch ? x.batch === A.skillBatch : (A.role === "admin" || mine.includes(x.batch))))
      .sort((a, z) => String(a.name).localeCompare(z.name));
    const q = (A.skillQ || "").toLowerCase();
    const shown = q ? list.filter((x) => `${x.name} ${x.studentId}`.toLowerCase().includes(q)) : list;
    p.innerHTML = `<section class="form-card wide"><div class="sec-head"><h3>Swimming skills</h3><span class="form-note">${plural(list.length, "student")}</span></div>
      <p class="form-note">Tick a skill when the swimmer can do it on their own. Students and parents see their progress and a weekly tip in the Student portal (English or বাংলা).</p>
      ${rulesOk ? "" : `<p class="callout warn">Progress can't be saved until the new <b>firestore.rules</b> are published in Firebase (Firestore → Rules → paste → Publish).</p>`}
      <div class="filters"><label>Batch <select id="skBatch">${batches.map((b) => `<option value="${esc(b)}"${b === A.skillBatch ? " selected" : ""}>${b ? esc(b) : "All batches"}</option>`).join("")}</select></label>
        <label>Search <input id="skQ" type="search" placeholder="Name or Student ID" value="${esc(A.skillQ || "")}"></label></div>
      ${shown.length ? `<ol class="skill-roster">${shown.map((x) => {
        const { n, total } = progressCount(x.program, prog[x.id]);
        return `<li><div class="sr-who"><b>${esc(x.name)}</b><small>${esc([x.studentId, x.program, A.skillBatch ? "" : x.batch].filter(Boolean).join(" · "))}</small></div>
          <div class="sr-bar">${total ? `${progressBar(n, total, `${n} of ${total}`)}<small>${n}/${total}</small>` : `<small>No skill list for this program</small>`}</div>
          <button type="button" class="btn btn-outline btn-sm" data-sk="${esc(x.id)}"${total && rulesOk ? "" : " disabled"}>Update skills</button></li>`;
      }).join("")}</ol>` : `<p class="form-note">${list.length ? "No student matches." : "No active students in this batch."}</p>`}
    </section>`;
    $("#skBatch").onchange = (e) => { A.skillBatch = e.target.value; draw(); };
    $("#skQ").oninput = (e) => { A.skillQ = e.target.value; const pos = e.target.selectionStart; draw(); const i = $("#skQ"); i.focus(); try { i.setSelectionRange(pos, pos); } catch (er) { /* ok */ } };
    $$("[data-sk]", p).forEach((b) => (b.onclick = () => skillDialog(roster.find((x) => x.id === b.dataset.sk), prog, draw)));
  };
  draw();
}
function skillDialog(st, prog, after) {
  if (!st) return;
  const skills = skillList(st.program), done = Object.assign({}, prog[st.id] || {});
  const dlg = modal(`<h3>${esc(st.name)}</h3><p class="form-note">${esc([st.studentId, st.program, st.batch].filter(Boolean).join(" · "))}</p>
    <form id="skForm" class="skill-form">${skills.map((x) => `<label class="chip-check sk-row"><input type="checkbox" value="${esc(x.id)}"${done[x.id] ? " checked" : ""}> <span>${esc(x.en)}${done[x.id] ? ` <small class="hint">since ${esc(String(done[x.id]).split("-").reverse().join("/"))}</small>` : ""}</span></label>`).join("")}
      <div class="cta-row"><button type="submit" class="btn btn-coral">Save</button><button type="button" class="btn btn-outline" id="skCancel">Cancel</button></div><p class="form-error" role="alert" hidden></p></form>`);
  $("#skCancel", dlg).onclick = () => dlg.close();
  $("#skForm", dlg).onsubmit = async (e) => {
    e.preventDefault();
    const today = istDay(), next = {};
    $$("input[type=checkbox]", dlg).forEach((c) => { if (c.checked) next[c.value] = done[c.value] || today; });
    // keep ticks for skills that are no longer on this level's list (e.g. after a program change)
    Object.keys(done).forEach((k) => { if (!skills.some((x) => x.id === k)) next[k] = done[k]; });
    try {
      await busy(e.submitter || $("button[type=submit]", dlg), "Saving…", () => F.setDoc(F.doc(db, "skills", st.id), { done: next, by: (user.email || "").toLowerCase(), at: F.serverTimestamp() }));
      prog[st.id] = next;
      const { n, total } = progressCount(st.program, next);
      logAct("Updated swimming skills", st.name, `${n}/${total} skills`);
      toast("Skills saved."); dlg.close(); after();
    } catch (err) { formError($("#skForm", dlg), errText(err)); }
  };
}

// ---------- free places per batch, published for the trial-class page (counts only, no names)
let seatsSig = null;
async function publishSeats(stl, open) {
  if (A.role !== "admin" || !BATCH_CFG || !stl) return;
  if (open == null) {
    if (A.trialsOpen == null) { try { const d = await F.getDoc(F.doc(db, "public", "seats")); A.trialsOpen = !(d.exists() && d.data().open === false); } catch (e) { A.trialsOpen = true; } }
    open = A.trialsOpen;
  }
  const counts = batchCounts(stl);
  const list = BATCH_CFG.map((b) => ({ name: b.name, cap: b.cap, taken: Math.min(counts[b.name] || 0, b.cap) }));
  const sig = JSON.stringify([list, open]);
  if (sig === seatsSig) return;
  try { await F.setDoc(F.doc(db, "public", "seats"), { list, open: !!open, updatedAt: F.serverTimestamp() }); seatsSig = sig; A.trialsOpen = !!open; }
  catch (e) { /* rules not yet published */ }
}

// ---------- Staff portal: Trials tab (admins)
const TRIAL_STATUS = { requested: ["New request", "warn"], confirmed: ["Confirmed", "info"], attended: ["Came for trial", "ok"], no_show: ["Didn't come", "muted"], cancelled: ["Cancelled", "bad"], joined: ["Joined", "ok"] };
const TRIAL_LEVEL = { new: "Can't swim yet", little: "Swims a little", confident: "Swims confidently" };
async function tTrials(p) {
  let list = [], rulesOk = true;
  try { list = await all("trials"); } catch (e) { rulesOk = false; }
  const stl = await students();
  await publishSeats(stl);
  const counts = batchCounts(stl);
  const today = istDay();
  const filt = A.trialFilter || "open";
  const keep = (t) => filt === "all" ? true : filt === "open" ? ["requested", "confirmed"].includes(t.status) && t.day >= today : filt === "past" ? t.day < today || !["requested", "confirmed"].includes(t.status) : true;
  const rows = list.filter(keep).sort((a, z) => (filt === "open" ? String(a.day).localeCompare(z.day) : String(z.day).localeCompare(a.day)));
  const newCount = list.filter((t) => t.status === "requested").length;
  const fmtDay = (d) => { try { return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "2-digit", month: "short", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z")); } catch (e) { return d; } };
  p.innerHTML = `<section class="form-card wide"><div class="sec-head"><h3>Trial classes</h3><span class="form-note">${plural(newCount, "new request")}</span></div>
    ${rulesOk ? "" : `<p class="callout warn">Trial bookings need the new <b>firestore.rules</b>. Publish them in Firebase (Firestore → Rules → paste → Publish).</p>`}
    <label class="chip-check"><input type="checkbox" id="trOpen"${A.trialsOpen !== false ? " checked" : ""}> Accept trial bookings on the website (<a href="trial" target="_blank" rel="noopener">Book a trial page</a>)</label>
    <p class="form-note">The page shows how many places each batch has left (from the Batches tab) and never shows names. Visitors sign in with Google, so each person can hold one booking.</p>
    <details class="fold"><summary class="fold-sum">Free places shown on the website</summary><div class="mini-list">${(BATCH_CFG || []).map((b) => { const n = counts[b.name] || 0; return `<div class="mini-row"><span><b>${esc(b.name)}</b><small>${n}/${b.cap} students</small></span><span class="badge ${n >= b.cap ? "bad" : "ok"}">${n >= b.cap ? "Full" : `${b.cap - n} free`}</span></div>`; }).join("")}</div></details>
    <div class="filters" role="group" aria-label="Show">${[["open", "Upcoming"], ["past", "Past and closed"], ["all", "All"]].map(([k, l]) => `<button type="button" class="chip${filt === k ? " active" : ""}" data-tf="${k}" aria-pressed="${filt === k}">${l}</button>`).join("")}</div>
    ${rows.length ? `<ol class="trial-list">${rows.map((t) => {
      const st = TRIAL_STATUS[t.status] || [t.status, "muted"];
      const wa = `https://wa.me/91${encodeURIComponent(t.phone)}?text=${encodeURIComponent(`Hello ${t.name}, your trial class at Dreamer Swimming Foundation is confirmed for ${fmtDay(t.day)}, ${t.batch}. Please come 10 minutes early with swimwear, a towel, and a cap and goggles if you have them. — Dreamer Swimming Foundation, +91 87772 92030`)}`;
      return `<li class="trial-row" data-tr="${esc(t.id)}"><div class="tr-main"><b>${esc(t.name)}</b> <small>age ${esc(t.age)} · ${esc(TRIAL_LEVEL[t.level] || t.level)}</small>
          <p class="form-note"><b>${esc(fmtDay(t.day))}</b> · ${esc(t.batch)} · <a href="tel:+91${esc(t.phone)}">${esc(t.phone)}</a>${t.lang === "bn" ? " · prefers বাংলা" : ""}</p>
          ${t.note ? `<p class="form-note">“${esc(t.note)}”</p>` : ""}<p class="form-note small">Booked ${fmtDate(t.createdAt)}${t.by ? ` · last change by ${esc(t.by)}` : ""}</p></div>
        <div class="tr-side"><span class="badge ${st[1]}">${esc(st[0])}</span>
          <select data-ts aria-label="Change status">${Object.entries(TRIAL_STATUS).map(([k, v]) => `<option value="${k}"${k === t.status ? " selected" : ""}>${v[0]}</option>`).join("")}</select>
          <a class="btn btn-outline btn-sm" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp confirmation</a>
          <button type="button" class="btn-link danger-t" data-tdel>Delete</button></div></li>`;
    }).join("")}</ol>` : `<p class="form-note">${filt === "open" ? "No upcoming trial classes." : "Nothing here yet."}</p>`}
  </section>`;
  $("#trOpen").onchange = async (e) => { const on = e.target.checked; try { await publishSeats(stl, on); toast(on ? "Trial bookings are open." : "Trial bookings are paused."); logAct(on ? "Opened trial bookings" : "Paused trial bookings"); } catch (er) { toast(errText(er), "error"); } };
  $$("[data-tf]", p).forEach((b) => (b.onclick = () => { A.trialFilter = b.dataset.tf; tTrials(p); }));
  $$(".trial-row", p).forEach((row) => {
    const t = list.find((x) => x.id === row.dataset.tr);
    $("[data-ts]", row).onchange = async (e) => {
      try { await F.updateDoc(F.doc(db, "trials", t.id), { status: e.target.value, by: (user.email || "").toLowerCase(), updatedAt: F.serverTimestamp() }); logAct("Trial class " + (TRIAL_STATUS[e.target.value] || [e.target.value])[0].toLowerCase(), t.name, `${t.day} ${t.batch}`); toast("Saved."); tTrials(p); }
      catch (er) { toast(errText(er), "error"); e.target.value = t.status; }
    };
    $("[data-tdel]", row).onclick = async (e) => {
      const b = e.currentTarget;
      if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Tap again to delete"; return; }
      try { await F.deleteDoc(F.doc(db, "trials", t.id)); logAct("Deleted trial booking", t.name, t.day); toast("Deleted."); tTrials(p); } catch (er) { toast(errText(er), "error"); }
    };
  });
}

// ---------- public page: Book a trial class (trial.html) — English / বাংলা
const TR = { pick: null, day: null, saving: false, view: null };
function trialDays(batch, site) {
  const out = [], hol = new Set([].concat((site && site.holidayDates) || [], ((site && site.holidays) || []).map((h) => String(h).slice(0, 10))));
  const names = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const toks = (String(batch).toLowerCase().match(/\b(sun|mon|tue|wed|thu|fri|sat)/g) || []);
  const evening = /evening|night|\bpm\b/i.test(batch);
  for (let i = 0; i < 15 && out.length < 10; i++) {
    const d = new Date(Date.now() + i * 86400000), iso = istDay(d);
    const wd = new Date(iso + "T00:00:00Z").getUTCDay();
    if (wd === 1) continue;                                  // closed on Monday
    if (wd === 0 && evening) continue;                       // Sunday: morning batches only
    if (toks.length && !toks.includes(names[wd])) continue;  // batch runs on named days only
    if (hol.has(iso)) continue;
    if (site && site.sessionEnd && iso > site.sessionEnd && site.sessionOpen !== true) continue;
    out.push(iso);
  }
  return out;
}
function fmtDayL(iso) {
  try { return new Intl.DateTimeFormat(LANG() === "bn" ? "bn-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z")); }
  catch (e) { return iso.split("-").reverse().join("/"); }
}
function batchL(name) {
  if (LANG() !== "bn") return name;
  return String(name).replace(/^Morning\b/, "সকাল").replace(/^Evening\b/, "বিকেল").replace(/^Night\b/, "রাত");
}
async function trialPage() {
  if (TR.saving) return;
  const [seatsDoc, site] = await Promise.all([F.getDoc(F.doc(db, "public", "seats")).catch(() => null), getSite()]);
  const seats = seatsDoc && seatsDoc.exists() ? seatsDoc.data() : null;
  let mine = null, stu = null;
  if (user) {
    [mine, stu] = await Promise.all([
      F.getDoc(F.doc(db, "trials", user.uid)).then((d) => (d.exists() ? d.data() : null)).catch(() => null),
      F.getDoc(F.doc(db, "students", user.uid)).then((d) => (d.exists() ? d.data() : null)).catch(() => null)]);
  }
  TR.ctx = { seats, site, mine, stu };
  if (!trialPage.hooked) { trialPage.hooked = true; onLang(() => { trialKeepForm(); drawTrial(); }); }
  drawTrial();
}
// remember what was typed, so changing language or batch never wipes the form
function trialKeepForm() { if (!$("#t_name")) return; TR.form = { name: $("#t_name").value, age: $("#t_age").value, phone: $("#t_phone").value, note: $("#t_note").value, level: ($("input[name=t_level]:checked") || {}).value }; }
function drawTrial(view) {
  if (view) TR.view = view;
  const { seats, site, mine, stu } = TR.ctx || {};
  const list = seats && Array.isArray(seats.list) && seats.list.length ? seats.list : BUILTIN_BATCHES.map((name) => ({ name, cap: null, taken: null }));
  const closed = seats && seats.open === false;
  const call = `<a href="tel:+918777292030">+91 87772 92030</a>`;
  let html = "";
  if (closed) {
    html = `<div class="form-card wide"><h3>${L("Trial bookings are paused right now", "এই মুহূর্তে ট্রায়াল বুকিং বন্ধ আছে")}</h3><p class="form-note">${L("Please call or WhatsApp us on", "ফোন বা হোয়াটসঅ্যাপ করুন:")} ${call}.</p></div>`;
  } else if (stu && stu.status === "active") {
    html = `<div class="form-card wide"><h3>${L("You're already a Dreamer swimmer", "আপনি তো ইতিমধ্যেই ড্রিমারের সাঁতারু")}</h3><p class="form-note">${L("Your classes, attendance and progress are in the Student portal.", "আপনার ক্লাস, অ্যাটেনডেন্স আর অগ্রগতি স্টুডেন্ট পোর্টালে আছে।")}</p><div class="cta-row"><a class="btn btn-solid" href="student">${L("Open Student portal", "স্টুডেন্ট পোর্টাল খুলুন")}</a></div></div>`;
  } else if (mine && TR.view !== "edit") {
    const stMap = { requested: [L("Request sent — the office will confirm on WhatsApp", "অনুরোধ পাঠানো হয়েছে — অফিস হোয়াটসঅ্যাপে নিশ্চিত করবে"), "info"],
      confirmed: [L("Confirmed — see you at the pool", "নিশ্চিত — পুলে দেখা হবে"), "ok"], attended: [L("Thanks for coming to the trial class", "ট্রায়াল ক্লাসে আসার জন্য ধন্যবাদ"), "ok"],
      no_show: [L("We missed you at the trial class", "ট্রায়াল ক্লাসে আপনাকে পাইনি"), "muted"], cancelled: [L("This trial was cancelled", "এই ট্রায়াল বাতিল হয়েছে"), "bad"], joined: [L("Welcome to Dreamer!", "ড্রিমারে স্বাগত!"), "ok"] };
    const s = stMap[mine.status] || [mine.status, "muted"];
    const wa = `${L("Trial class request", "ট্রায়াল ক্লাসের অনুরোধ")}: ${mine.name}, ${L("age", "বয়স")} ${mine.age}, ${mine.batch}, ${mine.day.split("-").reverse().join("/")}`;
    html = `<div class="form-card wide trial-done"><p class="eyebrow">${L("Your trial class", "আপনার ট্রায়াল ক্লাস")}</p>
      <h3>${esc(fmtDayL(mine.day))} · ${esc(batchL(mine.batch))}</h3>
      <p><span class="badge ${s[1]}">${esc(s[0])}</span></p>
      <p class="form-note">${esc(mine.name)} · ${L("age", "বয়স")} ${num(mine.age)} · ${esc(mine.phone)}</p>
      <p class="form-note">${L("Come 10 minutes early with swimwear, a towel, and a cap and goggles if you have them.", "সুইমিং কস্টিউম, তোয়ালে আর থাকলে ক্যাপ ও গগলস নিয়ে ১০ মিনিট আগে আসুন।")}</p>
      <div class="cta-row">${mine.status === "requested" ? `<button type="button" class="btn btn-outline" id="trEdit">${L("Change date or time", "দিন বা সময় বদলান")}</button>` : ""}
        ${["requested", "confirmed"].includes(mine.status) ? `<button type="button" class="btn-link danger-t" id="trCancel">${L("Cancel booking", "বুকিং বাতিল করুন")}</button>` : `<button type="button" class="btn btn-outline" id="trNew">${L("Book another trial", "আরেকটা ট্রায়াল বুক করুন")}</button>`}
        <a class="btn btn-outline" href="https://wa.me/${esc(CFG.whatsapp || "918777292030")}?text=${encodeURIComponent(wa)}">${L("Message us on WhatsApp", "হোয়াটসঅ্যাপে মেসেজ করুন")}</a></div>
      ${["attended", "joined"].includes(mine.status) ? `<div class="cta-row"><a class="btn btn-coral" href="admission">${L("Apply for admission", "ভর্তির আবেদন করুন")}</a></div>` : ""}</div>`;
  } else {
    const pick = TR.pick && list.some((b) => b.name === TR.pick) ? TR.pick : (mine && TR.view === "edit" ? mine.batch : null);
    const days = pick ? trialDays(pick, site) : [];
    const day = TR.day && days.includes(TR.day) ? TR.day : (mine && TR.view === "edit" && days.includes(mine.day) ? mine.day : null);
    const v = (k, d = "") => esc((TR.form && TR.form[k] != null ? TR.form[k] : (mine && TR.view === "edit" ? mine[k] : d)) || "");
    html = `<form class="form-card wide trial-form" id="trForm" novalidate>
      <div class="trial-step"><h3><span class="step-no">1</span>${L("Choose a batch", "ব্যাচ বেছে নিন")}</h3>
        ${seats ? `<p class="form-note">${L("Free places are updated by the office.", "খালি সিটের সংখ্যা অফিস আপডেট করে।")}</p>` : `<p class="form-note">${L("Pick the time that suits you; the office confirms the place.", "আপনার সুবিধামতো সময় বাছুন; অফিস জায়গা নিশ্চিত করবে।")}</p>`}
        <div class="seat-grid" role="radiogroup" aria-label="${L("Batch", "ব্যাচ")}">${list.map((b) => {
          const free = b.cap != null ? Math.max(0, b.cap - (b.taken || 0)) : null, full = free === 0;
          const pct = b.cap ? Math.round(((b.taken || 0) / b.cap) * 100) : 0;
          return `<button type="button" role="radio" class="seat-card${pick === b.name ? " active" : ""}${full ? " full" : ""}" data-batch="${esc(b.name)}" aria-checked="${pick === b.name}"${full ? " disabled" : ""}>
            <b>${esc(batchL(b.name))}</b>
            ${free == null ? "" : `<span class="seat-bar"><span style="width:${pct}%"></span></span><small>${full ? L("Full", "সিট নেই") : free <= 3 ? L(`Only ${free} left`, `মাত্র ${num(free)}টি বাকি`) : L(`${free} free places`, `${num(free)}টি সিট খালি`)}</small>`}</button>`;
        }).join("")}</div></div>
      <div class="trial-step"${pick ? "" : " hidden"}><h3><span class="step-no">2</span>${L("Choose a day", "দিন বেছে নিন")}</h3>
        ${days.length ? `<div class="day-grid" role="radiogroup" aria-label="${L("Day", "দিন")}">${days.map((d) => `<button type="button" role="radio" class="chip${day === d ? " active" : ""}" data-day="${d}" aria-checked="${day === d}">${esc(fmtDayL(d))}</button>`).join("")}</div>`
          : `<p class="form-note">${L("No open days for this batch in the next two weeks. Please choose another batch or call us.", "আগামী দু'সপ্তাহে এই ব্যাচের কোনও দিন খালি নেই। অন্য ব্যাচ বাছুন বা ফোন করুন।")}</p>`}
        <p class="form-note">${L("Closed on Mondays and holidays. Sunday has morning batches only.", "সোমবার আর ছুটির দিন বন্ধ। রবিবার শুধু সকালের ব্যাচ।")}</p></div>
      <div class="trial-step"${day ? "" : " hidden"}><h3><span class="step-no">3</span>${L("Swimmer's details", "সাঁতারুর তথ্য")}</h3>
        <div class="form-grid">
          <div class="field"><label for="t_name">${L("Swimmer's name", "সাঁতারুর নাম")} *</label><input id="t_name" maxlength="80" autocomplete="name" value="${v("name", user && !mine ? user.displayName || "" : "")}"></div>
          <div class="field"><label for="t_age">${L("Age", "বয়স")} *</label><input id="t_age" type="text" inputmode="numeric" maxlength="2" value="${v("age")}"><p class="form-note">${L("5 years or older.", "৫ বছর বা তার বেশি।")}</p></div>
          <div class="field"><label for="t_phone">${L("Mobile number (WhatsApp)", "মোবাইল নম্বর (হোয়াটসঅ্যাপ)")} *</label><input id="t_phone" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel" placeholder="${L("10-digit mobile number", "১০ সংখ্যার মোবাইল নম্বর")}" value="${v("phone")}"></div>
          <fieldset class="field full"><legend>${L("How comfortable is the swimmer in water?", "সাঁতারু জলে কতটা স্বচ্ছন্দ?")} *</legend><div class="radio-row">
            ${[["new", L("Can't swim yet", "এখনও সাঁতার জানে না")], ["little", L("Swims a little", "অল্প সাঁতার পারে")], ["confident", L("Swims confidently", "ভালো সাঁতার পারে")]].map(([k, l]) => `<label class="chip-check"><input type="radio" name="t_level" value="${k}"${v("level") === k ? " checked" : ""}> ${l}</label>`).join("")}</div></fieldset>
          <div class="field full"><label for="t_note">${L("Anything the coach should know? (optional)", "কোচের কিছু জানা দরকার? (ঐচ্ছিক)")}</label><textarea id="t_note" rows="2" maxlength="300" placeholder="${L("For example a health condition, or a fear of water", "যেমন কোনও শারীরিক সমস্যা, বা জলে ভয়")}">${v("note")}</textarea></div>
        </div>
        <div id="openOut">${!user && inAppBrowser() ? openOutsideHtml() : ""}</div>
        <div class="cta-row"><button type="submit" class="btn btn-coral">${mine && TR.view === "edit" ? L("Save changes", "পরিবর্তন সেভ করুন") : user ? L("Book trial class", "ট্রায়াল ক্লাস বুক করুন") : L("Continue with Google to book", "বুক করতে গুগল দিয়ে এগোন")}</button>
          ${mine && TR.view === "edit" ? `<button type="button" class="btn btn-outline" id="trBack">${L("Back", "ফিরে যান")}</button>` : ""}</div>
        <p class="form-note small">${user ? L(`Signed in as ${esc(user.email || "")}.`, `${esc(user.email || "")} দিয়ে সাইন ইন করা আছে।`) : L("Google sign-in keeps one booking per person and lets you change or cancel it later. We only use your name and email for this.", "গুগল সাইন-ইন করলে একজনের একটাই বুকিং থাকে, আর পরে বদলানো বা বাতিল করা যায়। এর জন্য শুধু আপনার নাম আর ইমেল ব্যবহার করি।")} <a href="privacy">${L("Privacy policy", "গোপনীয়তা নীতি")}</a></p>
      </div>
    </form>`;
  }
  root.innerHTML = html;
  wireOpenOutside(root);
  const keepForm = trialKeepForm;
  $$("[data-batch]").forEach((b) => (b.onclick = () => { keepForm(); TR.pick = b.dataset.batch; TR.day = null; drawTrial(); const s = $$(".trial-step")[1]; if (s) s.scrollIntoView({ block: "nearest", behavior: "smooth" }); }));
  $$("[data-day]").forEach((b) => (b.onclick = () => { keepForm(); if (!TR.pick && TR.ctx.mine) TR.pick = TR.ctx.mine.batch; TR.day = b.dataset.day; drawTrial(); const s = $$(".trial-step")[2]; if (s) { s.scrollIntoView({ block: "nearest", behavior: "smooth" }); const i = $("#t_name"); if (i && !i.value) i.focus({ preventScroll: true }); } }));
  if ($("#trEdit")) $("#trEdit").onclick = () => { TR.pick = TR.ctx.mine.batch; TR.day = TR.ctx.mine.day; TR.form = null; drawTrial("edit"); };
  if ($("#trBack")) $("#trBack").onclick = () => { TR.form = null; drawTrial("view"); };
  if ($("#trNew")) $("#trNew").onclick = async (e) => {
    try { await busy(e.currentTarget, "…", () => F.deleteDoc(F.doc(db, "trials", user.uid))); TR.ctx.mine = null; TR.pick = TR.day = null; TR.form = null; drawTrial("form"); } catch (er) { toast(errText(er), "error"); }
  };
  if ($("#trCancel")) $("#trCancel").onclick = async (e) => {
    const b = e.currentTarget;
    if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = L("Tap again to cancel", "বাতিল করতে আবার ট্যাপ করুন"); return; }
    try { await busy(b, "…", () => F.deleteDoc(F.doc(db, "trials", user.uid))); TR.ctx.mine = null; TR.pick = TR.day = null; TR.form = null; toast(L("Booking cancelled.", "বুকিং বাতিল হয়েছে।")); drawTrial("form"); }
    catch (er) { toast(errText(er), "error"); }
  };
  const form = $("#trForm");
  if (form) form.onsubmit = async (e) => {
    e.preventDefault(); keepForm();
    const btn = $("button[type=submit]", form);
    const f = TR.form, phone = String(f.phone || "").replace(/\D/g, "").replace(/^(91|0)(?=[6-9]\d{9}$)/, ""), age = parseInt(f.age, 10);
    const pick = TR.pick || (TR.ctx.mine && TR.ctx.mine.batch), day = TR.day || (TR.ctx.mine && TR.ctx.mine.day);
    if (!pick || !day) return formError(form, L("Choose a batch and a day.", "ব্যাচ আর দিন বেছে নিন।"));
    if (String(f.name || "").trim().length < 2) return formError(form, L("Write the swimmer's name.", "সাঁতারুর নাম লিখুন।"));
    if (!(age >= 5 && age <= 90)) return formError(form, L("Swimmers must be 5 years or older. Write the age in years.", "সাঁতারুর বয়স অন্তত ৫ বছর হতে হবে। বয়স বছরে লিখুন।"));
    if (!/^[6-9]\d{9}$/.test(phone)) return formError(form, L("Write a 10-digit mobile number.", "১০ সংখ্যার মোবাইল নম্বর লিখুন।"));
    if (!f.level) return formError(form, L("Choose how comfortable the swimmer is in water.", "সাঁতারু জলে কতটা স্বচ্ছন্দ বেছে নিন।"));
    TR.saving = true;
    try {
      if (!user) {
        const prov = new F.GoogleAuthProvider(); prov.setCustomParameters({ prompt: "select_account" });
        await busy(btn, L("Opening Google…", "গুগল খুলছে…"), () => F.signInWithPopup(auth, prov));
        user = auth.currentUser;
      }
      const ref = F.doc(db, "trials", user.uid);
      const prior = await F.getDoc(ref).then((d) => (d.exists() ? d.data() : null)).catch(() => null);
      const data = { name: String(f.name).trim().slice(0, 80), age, phone, batch: pick, day, level: f.level, note: String(f.note || "").trim().slice(0, 300), email: String(user.email || "").toLowerCase().slice(0, 120), lang: LANG() };
      await busy(btn, L("Booking…", "বুক হচ্ছে…"), async () => {
        if (prior && prior.status === "requested") await F.updateDoc(ref, Object.assign({}, data, { updatedAt: F.serverTimestamp() }));
        else if (prior) throw new Error(L("You already have a trial booking. Cancel it first to book another.", "আপনার একটা ট্রায়াল বুকিং আগে থেকেই আছে। নতুন বুক করতে আগেরটা বাতিল করুন।"));
        else await F.setDoc(ref, Object.assign({}, data, { status: "requested", createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() }));
      });
      TR.saving = false; TR.form = null; TR.view = "view";
      toast(L("Trial class booked. The office will confirm on WhatsApp.", "ট্রায়াল ক্লাস বুক হয়েছে। অফিস হোয়াটসঅ্যাপে নিশ্চিত করবে।"));
      await trialPage();
      root.scrollIntoView({ block: "start", behavior: "smooth" });
    } catch (er) {
      TR.saving = false;
      const c = String(er.code || "");
      if (/popup-closed|cancelled-popup/.test(c)) return;
      if (/operation-not-supported|web-storage-unsupported|popup-blocked|internal-error|disallowed/.test(c) || inAppBrowser()) { const o = $("#openOut"); if (o) { o.innerHTML = openOutsideHtml(); wireOpenOutside(o); } }
      formError(form, errText(er));
    }
  };
}

boot();
