// =====================================================================
//  Dreamer Swimming Foundation — Autopilot
//  Runs every morning on GitHub Actions (free) and does the routine work:
//  expire memberships, close finished sessions, send reminders and birthday
//  wishes, tidy holidays and old messages, delete age proofs after admission,
//  check every record for problems (and repair the safe ones), seal the
//  activity log, follow up absent students and stale applications, send
//  weekly and monthly reports, push notifications to phones,
//  and write a daily summary. What it may do is chosen in
//  Staff portal → Settings → Autopilot.
//
//  Needs the GitHub secret FIREBASE_SERVICE_ACCOUNT (see README).
//  Optional: SMTP_USER + SMTP_PASS (Gmail app password) to also send emails.
//  No secrets are stored in this file.
// =====================================================================
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { createHash } from "node:crypto";

// `node run.mjs --notify` only delivers new messages to phones (runs every 15 minutes)
const NOTIFY_ONLY = process.argv.includes("--notify");

const DEFAULTS = { enabled: true, expireMembers: true, closeSession: true, graceDays: 7, feeReminders: true, feeDay: 5, renewalReminders: true,
  meetingReminders: true, birthdayWishes: true, cleanHolidays: true, deleteProofs: true, proofDays: 30, cleanMessages: true, email: true, dailySummary: true,
  dataHealth: true, autoFix: true, sealLog: true, absenceAlerts: true, absenceDays: 10, staleApplications: true, weeklyReport: true, monthlyReport: true, push: true,
  ai: true, aiLanguage: "both", trendAlerts: true };
const BATCHES = ["Morning 6:00 AM", "Morning 6:40 AM", "Morning 7:20 AM", "Evening 4:00 PM", "Evening 4:40 PM", "Evening 5:20 PM", "Night 8:00 PM"];
const SITE = process.env.SITE_URL || "https://dreamerswimmingfoundation.org/";

// ---------- connect
const emulator = !!process.env.FIRESTORE_EMULATOR_HOST;
if (emulator) initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-dsf" });
else {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) { console.log("FIREBASE_SERVICE_ACCOUNT secret is not set — Autopilot is not connected yet. See README → Autopilot."); process.exit(0); }
  let sa; try { sa = JSON.parse(raw); } catch (e) { console.error("FIREBASE_SERVICE_ACCOUNT is not valid JSON. Paste the whole downloaded key file."); process.exit(1); }
  initializeApp({ credential: cert(sa) });
}
const db = getFirestore();

// ---------- dates (India time)
const now = process.env.AUTOPILOT_NOW ? new Date(process.env.AUTOPILOT_NOW) : new Date();
const istDay = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
const today = istDay(now);
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const tomorrow = addDays(today, 1), yesterday = addDays(today, -1);
const monthLabel = new Date(today + "T12:00:00Z").toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });
const nice = (iso) => String(iso || "").slice(0, 10).split("-").reverse().join("/");   // DD/MM/YYYY, like the rest of the site
const toDate = (v) => (v && typeof v.toDate === "function" ? v.toDate() : v ? new Date(v) : null);
const fmt12 = (t) => { const [h, m] = String(t || "").split(":").map(Number); return isNaN(h) ? (t || "") : `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

const actions = [], problems = [], mails = [];
// The repo is public, so Actions logs are public: pass `pub` (no names) for the console; the full text stays in the admin-only report.
const say = (t, pub) => { actions.push(t); console.log("•", pub || t); };

// ---------- helpers
async function all(col) { return (await db.collection(col).get()).docs.map((d) => Object.assign({ id: d.id }, d.data())); }
// payments keep growing for years: the daily jobs read the last 400 days plus everything still waiting
async function recentPayments(days = 400) {
  const since = Timestamp.fromDate(new Date(now.getTime() - days * 86400000));
  const [a, b] = await Promise.all([db.collection("payments").where("createdAt", ">=", since).get(), db.collection("payments").where("status", "==", "pending").get()]);
  const m = new Map(); a.docs.concat(b.docs).forEach((d) => m.set(d.id, Object.assign({ id: d.id }, d.data())));
  return [...m.values()];
}
// idempotent: the same reminder is never sent twice, even if Autopilot runs again
async function sendOnce(id, data) {
  try { await db.collection("messages").doc(id).create(Object.assign({ by: "autopilot", auto: true, at: FieldValue.serverTimestamp() }, data)); return true; }
  catch (e) { if (e.code === 6 || /already exists/i.test(e.message)) return false; throw e; }
}
async function commitInChunks(ops) {
  for (let i = 0; i < ops.length; i += 400) { const b = db.batch(); ops.slice(i, i + 400).forEach((fn) => fn(b)); await b.commit(); }
}
async function job(name, on, fn) {
  if (!on) return;
  try { await fn(); } catch (e) { problems.push(`${name}: ${e.message}`); console.error(`✗ ${name}:`, e); }
}



// ---------- how a message looks as a phone notification (same layout for admins, trainers and students)
const KIND_ICON = { summary: "🗓️", report: "📊", health: "⚠️", absent: "💙", stale: "📝", message: "✉️", parents_meeting: "👪", trainers_meeting: "🧑‍🏫", reminder: "⏰", fee: "💳", renewal: "🔔", birthday: "🎂" };
const KIND_NAME = { summary: "Daily summary", report: "Report", health: "Data health", absent: "We miss you", stale: "Admission", message: "Message", parents_meeting: "Parents' meeting", trainers_meeting: "Trainers' meeting", reminder: "Reminder", fee: "Fee reminder", renewal: "Renewal", birthday: "Birthday" };
const AUD_NAME = { admins: "Admins", staff: "Trainers & staff", students: "All students", student: "For you", everyone: "Everyone" };
function pushLayout(m) {
  const who = m.audience === "batch" ? `${m.batch || ""} batch` : AUD_NAME[m.audience] || "";
  const head = [KIND_NAME[m.kind] || "Message", who].filter(Boolean).join(" · ");
  const meet = m.meetDate ? `📅 ${nice(m.meetDate)}${m.meetTime ? " · " + m.meetTime : ""}${m.place ? " · " + m.place : ""}` : "";
  const lines = String(m.body || "").split("\n").map((l) => l.trim().replace(/^[•*·-]\s+/, "")).filter((l) => l && !/^[—–-]+$/.test(l));
  const shown = lines.slice(0, 5);
  const body = [head, meet, ...shown].filter(Boolean).join("\n") + (lines.length > shown.length ? "\n… open the portal for the full message" : "");
  const title = `${KIND_ICON[m.kind] || "✉️"} ${String(m.title || "Dreamer Swimming Foundation").replace(/\s+/g, " ").trim()}`;
  return { title: title.slice(0, 80), body: body.slice(0, 300) };
}

// ---------- phone notifications: deliver every message that hasn't been pushed yet
async function deliverPush() {
  const since = Timestamp.fromDate(new Date(Math.min(now.getTime(), Date.now()) - 3 * 86400000));   // messages are stamped with the real clock
  const snap = await db.collection("messages").where("at", ">=", since).get();
  const todo = snap.docs.filter((d) => !d.data().pushed);
  if (!todo.length) return { messages: 0, sent: 0 };
  // phones that signed up on an old web address (before the move to the custom domain) are dropped;
  // the portal signs them up again on the current address the next time they open it
  const here = (process.env.PUSH_ORIGINS || "https://dreamerswimmingfoundation.org,https://www.dreamerswimmingfoundation.org").split(",").map((x) => x.trim()).filter(Boolean);
  const allTok = (await db.collection("pushTokens").get()).docs.map((d) => Object.assign({ ref: d.ref }, d.data()));
  for (const t of allTok.filter((x) => !here.includes(x.origin))) await t.ref.delete();
  const tokens = allTok.filter((x) => here.includes(x.origin));
  if (!tokens.length) { await Promise.all(todo.map((d) => d.ref.update({ pushed: true, pushCount: 0 }))); return { messages: todo.length, sent: 0 }; }
  const studs = Object.fromEntries((await db.collection("students").get()).docs.map((d) => [d.id, d.data()]));
  const staffDocs = Object.fromEntries((await db.collection("staff").get()).docs.map((d) => [d.id, d.data()]));
  const isStaff = (t) => staffDocs[t.email] && staffDocs[t.email].active;
  const wants = (m, t) => {
    const st = studs[t.uid];
    switch (m.audience) {
      case "everyone": return true;
      case "students": return !!st && st.status === "active";
      case "batch": return !!st && st.status === "active" && st.batch === m.batch;
      case "student": return t.uid === m.uid;
      case "staff": return !!isStaff(t);
      case "admins": return !!isStaff(t) && staffDocs[t.email].role === "admin";
      default: return false;
    }
  };
  let messaging = null, sent = 0;
  if (!emulator) { const { getMessaging } = await import("firebase-admin/messaging"); messaging = getMessaging(); }
  const dead = new Set();
  for (const d of todo) {
    const m = d.data(), to = tokens.filter((t) => !dead.has(t.token) && wants(m, t));
    const look = pushLayout(m);
    if (messaging && to.length) {
      for (let i = 0; i < to.length; i += 500) {
        const part = to.slice(i, i + 500);
        const res = await messaging.sendEach(part.map((t) => ({ token: t.token, data: Object.assign({ url: isStaff(t) ? "admin" : "student", tag: d.id.slice(0, 60) }, look), webpush: { headers: { Urgency: "high", TTL: "86400" } } })));
        res.responses.forEach((r, k) => { if (r.success) sent++; else if (/registration-token-not-registered|invalid-argument|invalid-registration-token/.test((r.error && r.error.code) || "")) dead.add(part[k].token); });
      }
    } else sent += to.length;   // emulator: count who would receive it
    await d.ref.update({ pushed: true, pushCount: to.length, pushedAt: FieldValue.serverTimestamp(), pushTitle: look.title, pushBody: look.body });
  }
  for (const t of tokens.filter((x) => dead.has(x.token))) await t.ref.delete();
  return { messages: todo.length, sent, removedDevices: dead.size };
}

if (NOTIFY_ONLY) {
  const cfgN = await db.doc("settings/autopilot").get();
  const c = Object.assign({}, DEFAULTS, cfgN.exists ? cfgN.data() : {});
  if (!c.enabled || !c.push) { console.log("Phone notifications are switched off."); process.exit(0); }
  const r = await deliverPush();
  await db.doc("autopilot/push").set({ lastRun: FieldValue.serverTimestamp(), ...r });
  console.log(`Notify: ${r.messages} message(s), ${r.sent} notification(s) sent.`);
  process.exit(0);
}

// ---------- load everything once
const cfgSnap = await db.doc("settings/autopilot").get();
const cfg = Object.assign({}, DEFAULTS, cfgSnap.exists ? cfgSnap.data() : {});
const portalSnap = await db.doc("settings/portal").get();
const portal = portalSnap.exists ? portalSnap.data() : {};
const feesSnap = await db.doc("settings/fees").get();
const fees = feesSnap.exists ? feesSnap.data() : {};
// batch times of the office's packages (Settings → Payments → Batch packages); the portal's defaults until they are saved
const DEFAULT_PKG_BATCHES = ["Tue · Thu · Sat — Morning 7:20 AM", "Sunday — Morning 6:00 AM"];
const KNOWN_BATCHES = new Set(BATCHES.concat(DEFAULT_PKG_BATCHES, ...(Array.isArray(fees.packages) ? fees.packages.map((k) => (k && k.batches) || []) : [])));

if (!cfg.enabled) {
  await db.doc("autopilot/status").set({ lastRun: FieldValue.serverTimestamp(), ok: true, actions: ["Autopilot is switched off in Settings."], today });
  console.log("Autopilot is switched off in Settings."); process.exit(0);
}

// GitHub sometimes delays or skips scheduled runs, so the workflow is scheduled twice a day;
// the second run only does something if the first one didn't happen.
const prev = (await db.doc("autopilot/status").get()).data() || {};
if (prev.today === today && prev.ok !== false && !process.env.AUTOPILOT_FORCE) { console.log(`Autopilot already ran today (${nice(today)}).`); process.exit(0); }

let students = await all("students");
const active = students.filter((s) => s.status === "active");
const staff = await all("staff");

// 1. memberships past their "valid till" date become inactive
await job("Expire memberships", cfg.expireMembers, async () => {
  const gone = active.filter((s) => s.validTill && s.validTill < today);
  if (!gone.length) return;
  await commitInChunks(gone.flatMap((s) => [
    (b) => b.update(db.doc(`students/${s.id}`), { status: "inactive", updatedAt: FieldValue.serverTimestamp() }),
    (b) => b.set(db.doc(`roster/${s.id}`), { status: "inactive" }, { merge: true }),
  ]));
  gone.forEach((s) => (s.status = "inactive"));
  say(`${gone.length} membership(s) expired: ${gone.map((s) => s.name).slice(0, 10).join(", ")}${gone.length > 10 ? "…" : ""}`, `${gone.length} membership(s) expired.`);
});

// 2. close the session after its end date + grace days
await job("Close session", cfg.closeSession, async () => {
  if (!portal.sessionId) return;
  const ref = db.doc(`sessions/${portal.sessionId}`), ss = await ref.get();
  if (!ss.exists || ss.data().status !== "open") return;
  const s = ss.data();
  if (addDays(s.end, +cfg.graceDays || 0) >= today) return;
  const b = db.batch();
  b.update(ref, { status: "closed", closedBy: "autopilot", closedAt: FieldValue.serverTimestamp(), students: students.filter((x) => x.session === portal.sessionId && x.status === "active").length });
  b.set(db.doc("settings/portal"), { admissionsOpen: false, checkinOpen: false }, { merge: true });
  b.set(db.doc("public/site"), { sessionOpen: false, admissionsOpen: false, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  await b.commit();
  say(`${s.name} ended on ${nice(s.end)} — closed it (admissions and QR check-in are off). Open the next session in Settings.`);
});

// 3. monthly subscription reminders (once a month per student)
await job("Fee reminders", cfg.feeReminders && portal.monthlySub === true, async () => {
  if (+today.slice(8, 10) < (+cfg.feeDay || 5)) return;
  const month = today.slice(0, 7);
  const pays = await recentPayments();
  const paid = new Set(pays.filter((p) => !["rejected", "void"].includes(p.status) && p.items && p.items.Subscription > 0
    && (String(p.purpose || "").includes(monthLabel) || (!/\(/.test(p.purpose || "") && istDay(toDate(p.createdAt) || now).slice(0, 7) === month))).map((p) => p.uid));
  let n = 0;
  for (const s of active.filter((x) => x.status === "active" && !paid.has(x.id) && (!x.validTill || x.validTill >= today))) {
    const body = `Hello ${s.name}, this is a gentle reminder that the subscription${fees.monthly ? ` of Rs. ${fees.monthly}` : ""} for ${monthLabel} is due. You can pay by UPI from the Student portal (Payments → Pay a fee). If you have already paid, please ignore this. Thank you!`;
    if (await sendOnce(`auto_fee_${s.id}_${month}`, { kind: "fee", audience: "student", uid: s.id, title: `Subscription for ${monthLabel}`, body })) { n++; mails.push({ to: s.email, subject: `Subscription for ${monthLabel} — Dreamer Swimming Foundation`, text: body }); }
  }
  if (n) say(`Sent ${n} subscription reminder(s) for ${monthLabel}.`);
});

// 4. renewal reminders, 7 days before "valid till"
await job("Renewal reminders", cfg.renewalReminders, async () => {
  const day = addDays(today, 7); let n = 0;
  for (const s of active.filter((x) => x.status === "active" && x.validTill === day)) {
    const body = `Hello ${s.name}, your Dreamer Swimming Foundation membership is valid till ${nice(s.validTill)}. Please contact the office or pay from the Student portal to continue. Thank you!`;
    if (await sendOnce(`auto_renew_${s.id}_${s.validTill}`, { kind: "renewal", audience: "student", uid: s.id, title: "Your membership ends in 7 days", body })) { n++; mails.push({ to: s.email, subject: "Membership renewal — Dreamer Swimming Foundation", text: body }); }
  }
  if (n) say(`Sent ${n} renewal reminder(s).`);
});

// 5. meeting reminders, the day before
await job("Meeting reminders", cfg.meetingReminders, async () => {
  const snap = await db.collection("messages").where("meetDate", "==", tomorrow).get();
  for (const d of snap.docs) {
    const m = d.data(); if (!/_meeting$/.test(m.kind || "")) continue;
    const when = `tomorrow (${nice(m.meetDate)}) at ${fmt12(m.meetTime)}${m.place ? ", " + m.place : ""}`;
    const body = `Reminder: ${m.title} is ${when}.${m.link ? " Online link: " + m.link : ""} Please reply in the 🔔 if you haven't yet.`;
    const data = { kind: "reminder", audience: m.audience, title: `Reminder: ${m.title}`, body, meetDate: m.meetDate, meetTime: m.meetTime || "", place: m.place || "" };
    if (m.batch) data.batch = m.batch;
    if (!(await sendOnce(`auto_meet_${d.id}`, data))) continue;
    const to = m.audience === "staff" ? staff.filter((x) => x.active).map((x) => x.id)
      : active.filter((s) => s.status === "active" && (m.audience !== "batch" || s.batch === m.batch) && m.audience !== "student").map((s) => s.email)
        .concat(m.audience === "everyone" ? staff.filter((x) => x.active).map((x) => x.id) : []);
    to.forEach((e) => mails.push({ to: e, subject: `Reminder: ${m.title}`, text: body }));
    say(`Reminded everyone about “${m.title}” (${nice(m.meetDate)}).`);
  }
});

// 6. birthday wishes
await job("Birthday wishes", cfg.birthdayWishes, async () => {
  const names = [];
  for (const s of active.filter((x) => x.status === "active" && x.dob && x.dob.slice(5) === today.slice(5))) {
    const body = `Happy birthday, ${s.name}! 🎂 Wishing you a wonderful year in and out of the water. — Everyone at Dreamer Swimming Foundation`;
    if (await sendOnce(`auto_bday_${s.id}_${today.slice(0, 4)}`, { kind: "birthday", audience: "student", uid: s.id, title: "Happy birthday! 🎂", body })) { names.push(s.name); mails.push({ to: s.email, subject: "Happy birthday from Dreamer Swimming Foundation 🎂", text: body }); }
  }
  if (names.length) say(`Sent birthday wishes to ${names.join(", ")}.`, `Sent ${names.length} birthday wish(es).`);
});

// 7. remove past holidays from the website
await job("Tidy holidays", cfg.cleanHolidays, async () => {
  const ref = db.doc("public/site"), d = await ref.get(); if (!d.exists) return;
  const h = d.data().holidays || [], keep = h.filter((x) => String(x).slice(0, 10) >= today);
  if (keep.length === h.length) return;
  await ref.update({ holidays: keep, holidayDates: keep.map((x) => String(x).slice(0, 10)) });
  say(`Removed ${h.length - keep.length} past holiday(s) from the website.`);
});

// 8. privacy: delete age proofs some days after admission
await job("Delete age proofs", cfg.deleteProofs, async () => {
  const cutoff = new Date(now.getTime() - (+cfg.proofDays || 30) * 86400000);
  const proofs = await db.collection("proofs").listDocuments();
  const byId = Object.fromEntries(students.map((s) => [s.id, s]));
  const del = proofs.filter((r) => { const s = byId[r.id]; const at = s && toDate(s.approvedAt); return s && ["active", "inactive"].includes(s.status) && at && at < cutoff; });
  if (!del.length) return;
  await commitInChunks(del.map((r) => (b) => b.delete(r)));
  say(`Deleted ${del.length} age-proof document(s) of approved students (privacy).`);
});

// 8b. keep payment records small: drop the UPI screenshot 90 days after a payment was checked
//     (the payment, its UTR and bill number stay in the books; the picture isn't needed any more)
await job("Trim old payment screenshots", cfg.trimShots !== false, async () => {
  const from = Timestamp.fromDate(new Date(now.getTime() - 180 * 86400000)), to = Timestamp.fromDate(new Date(now.getTime() - 90 * 86400000));
  const snap = await db.collection("payments").where("createdAt", ">=", from).where("createdAt", "<", to).get();
  const olds = snap.docs.filter((d) => d.data().shot && d.data().status !== "pending");
  if (!olds.length) return;
  await commitInChunks(olds.map((d) => (b) => b.update(d.ref, { shot: FieldValue.delete() })));
  say(`Removed ${olds.length} old UPI screenshot(s) from checked payments (records kept).`);
});

// 9. clear notifications older than 4 months
await job("Clear old messages", cfg.cleanMessages, async () => {
  const old = await db.collection("messages").where("at", "<", Timestamp.fromDate(new Date(now.getTime() - 120 * 86400000))).get();
  for (const d of old.docs) await db.recursiveDelete(d.ref);
  if (old.size) say(`Cleared ${old.size} old notification(s).`);
});


// 9b. trial classes (v4.0): refresh the free places on the Book a trial page (counts only, no names)
await job("Free places for trial bookings", true, async () => {
  const bs = await db.doc("settings/batches").get();
  const saved = bs.exists && Array.isArray(bs.data().list) && bs.data().list.length ? bs.data().list : [...KNOWN_BATCHES].map((name) => ({ name, cap: 20 }));
  const counts = {}; active.forEach((s) => { if (s.status === "active" && s.batch) counts[s.batch] = (counts[s.batch] || 0) + 1; });   // memberships expired above no longer count
  const list = saved.filter((b) => b && b.name).slice(0, 40).map((b) => { const cap = +b.cap > 0 ? Math.round(+b.cap) : 20; return { name: String(b.name), cap, taken: Math.min(counts[b.name] || 0, cap) }; });
  const ref = db.doc("public/seats"), cur = await ref.get();
  await ref.set({ list, open: !(cur.exists && cur.data().open === false), updatedAt: FieldValue.serverTimestamp() });
});
// 9c. trial bookings are kept for 6 months after the trial day (privacy policy), then deleted
await job("Delete old trial bookings", true, async () => {
  const cutoff = istDay(new Date(now.getTime() - 183 * 86400000));
  const old = await db.collection("trials").where("day", "<", cutoff).get();
  for (const d of old.docs) await d.ref.delete();
  if (old.size) say(`Deleted ${old.size} trial booking(s) older than 6 months.`);
});

// 10. data health: check every record, repair what is safe, list the rest for the office
const health = [];
const warn = (text) => health.push({ level: "warning", text }), err = (text) => health.push({ level: "error", text });
let pays = null;
await job("Data health", cfg.dataHealth, async () => {
  students = await all("students");   // fresh copy: earlier jobs may have changed statuses
  pays = await recentPayments();
  const roster = Object.fromEntries((await all("roster")).map((r) => [r.id, r]));
  const portalNow = (await db.doc("settings/portal").get()).data() || {};
  const ssDoc = portalNow.sessionId ? await db.doc(`sessions/${portalNow.sessionId}`).get() : null;
  const ss = ssDoc && ssDoc.exists ? ssDoc.data() : null;
  const fixes = [];
  // students
  const ids = {};
  for (const s of students) {
    if (s.studentId) (ids[s.studentId] = ids[s.studentId] || []).push(s.name);
    if (s.status === "active" && !s.studentId) err(`${s.name} is active but has no Student ID.`);
    if (s.status === "active" && s.batch && !KNOWN_BATCHES.has(s.batch)) warn(`${s.name} has an unknown batch “${s.batch}”.`);
    if (s.status === "active" && !s.validTill) {
      if (cfg.autoFix && ss && ss.status === "open") { await db.doc(`students/${s.id}`).update({ validTill: ss.end }); fixes.push(`set “valid till” for ${s.name} to the session end`); }
      else warn(`${s.name} is active but has no “valid till” date.`);
    }
    if (s.studentId) {
      const r = roster[s.id], want = { name: s.name, studentId: s.studentId, program: s.program || "", batch: s.batch || "", status: s.status };
      if (!r || ["name", "studentId", "program", "batch", "status"].some((k) => (r[k] || "") !== want[k])) {
        if (cfg.autoFix) { await db.doc(`roster/${s.id}`).set(want); fixes.push(`synced the trainers' list for ${s.name}`); } else warn(`Trainers' list is out of date for ${s.name}.`);
      }
    }
  }
  Object.entries(ids).filter(([, v]) => v.length > 1).forEach(([id, v]) => err(`Student ID ${id} is used by ${v.length} students (${v.join(", ")}).`));
  for (const id of Object.keys(roster)) if (!students.some((s) => s.id === id)) { if (cfg.autoFix) { await db.doc(`roster/${id}`).delete(); fixes.push("removed a trainers' list entry for a deleted student"); } }
  // orphan age proofs
  for (const r of await db.collection("proofs").listDocuments()) if (!students.some((s) => s.id === r.id)) { if (cfg.autoFix) { await r.delete(); fixes.push("deleted an age proof with no student (privacy)"); } else warn("An age proof belongs to no student."); }
  // payments: numbering, amounts, waiting too long
  const billed = pays.filter((p) => p.billNo).map((p) => +p.billNo).sort((a, b) => a - b);
  const dupBills = billed.filter((n, i) => i && n === billed[i - 1]);
  if (dupBills.length) err(`Bill number(s) used twice: ${[...new Set(dupBills)].join(", ")}.`);
  // small gaps mean a receipt went missing; a big jump is the office continuing from a paper bill book
  const missing = []; for (let i = 1; i < billed.length; i++) if (billed[i] - billed[i - 1] <= 20) for (let n = billed[i - 1] + 1; n < billed[i] && missing.length < 20; n++) missing.push(n);
  if (missing.length) err(`Gap in bill numbers: ${missing.join(", ")} missing. Every receipt number must be accounted for (cancel a receipt instead of deleting it).`);
  pays.filter((p) => p.status === "verified" && !p.billNo).forEach((p) => warn(`A verified payment of ${p.name} (Rs. ${p.amount}) has no bill number.`));
  pays.filter((p) => p.items && Object.values(p.items).reduce((a, b) => a + (+b || 0), 0) !== +p.amount).forEach((p) => err(`Payment of ${p.name} (Rs. ${p.amount}) doesn't add up to its fee heads.`));
  const oldPending = pays.filter((p) => p.status === "pending" && toDate(p.createdAt) && now - toDate(p.createdAt) > 3 * 86400000);
  if (oldPending.length) warn(`${oldPending.length} payment(s) have waited more than 3 days for checking.`);
  // certificates and attendance
  const certs = await all("certificates");
  for (const c of certs) if (!(await db.doc(`cert_public/${c.id}`).get()).exists) warn(`Certificate ${c.id} can't be verified publicly (public copy missing).`);
  const recentAtt = await db.collection("attendance").where("day", ">=", addDays(today, -30)).get();
  const known = new Set(students.map((s) => s.id));
  const stray = recentAtt.docs.filter((d) => !known.has(d.data().uid) && d.data().uid !== "erased").length;
  if (stray) warn(`${stray} attendance record(s) in the last 30 days belong to no student.`);
  if (ss && ss.status === "open" && ss.end < addDays(today, -1) && !cfg.closeSession) warn(`${ss.name} ended on ${nice(ss.end)} but is still open.`);
  if (fixes.length) say(`Repaired ${fixes.length} thing(s): ${[...new Set(fixes)].slice(0, 6).join("; ")}.`, `Repaired ${fixes.length} thing(s).`);
  if (health.length) say(`Data health: ${health.length} item(s) need a look (see Overview → Data health).`);
});

// 11. seal yesterday's activity log, and check older seals still match (tamper detection)
await job("Seal activity log", cfg.sealLog, async () => {
  const start = (day) => new Date(day + "T00:00:00+05:30");
  const hashDay = async (day) => {
    const snap = await db.collection("audit").where("at", ">=", Timestamp.fromDate(start(day))).where("at", "<", Timestamp.fromDate(start(addDays(day, 1)))).get();
    const lines = snap.docs.map((d) => { const x = d.data(); return [d.id, toDate(x.at).toISOString(), x.by, x.action, x.target, x.detail].join("|"); }).sort();
    return { count: lines.length, hash: createHash("sha256").update(lines.join("\n")).digest("hex") };
  };
  const ref = db.doc(`audit_seals/${yesterday}`);
  if (!(await ref.get()).exists) { const h = await hashDay(yesterday); await ref.set(Object.assign({ day: yesterday, sealedAt: FieldValue.serverTimestamp() }, h)); say(`Sealed the activity log for ${nice(yesterday)} (${h.count} entries).`); }
  const seals = await db.collection("audit_seals").orderBy("day", "desc").limit(31).get();
  for (const d of seals.docs.slice(1)) {
    const x = d.data(), h = await hashDay(x.day);
    if (h.hash !== x.hash) err(`Activity log for ${nice(x.day)} was altered after it was sealed (${x.count} entries sealed, ${h.count} now). Check who has Firebase console access.`);
  }
});

// 12. students who haven't come for a while
await job("Absence alerts", cfg.absenceAlerts, async () => {
  const days = +cfg.absenceDays || 10, from = addDays(today, -days);
  if (!(portal.sessionId && (await db.doc(`sessions/${portal.sessionId}`).get()).data()?.status === "open")) return;
  const seen = new Set((await db.collection("attendance").where("day", ">=", from).get()).docs.map((d) => d.data().uid));
  const week = today.slice(0, 4) + "-" + Math.ceil((+new Date(today) - +new Date(today.slice(0, 4) + "-01-01")) / 604800000 + 1);
  const away = students.filter((s) => s.status === "active" && !seen.has(s.id) && toDate(s.approvedAt) && now - toDate(s.approvedAt) > days * 86400000);
  let n = 0;
  for (const s of away) {
    const body = `Hello ${s.name}, we haven't seen you at the pool for over ${days} days. Is everything all right? Regular practice keeps the progress going — see you at your batch (${s.batch || "any batch"})! If you need a break or a different batch, just tell the office.`;
    if (await sendOnce(`auto_absent_${s.id}_${week}`, { kind: "absent", audience: "student", uid: s.id, title: "We miss you at the pool", body })) { n++; mails.push({ to: s.email, subject: "We miss you at the pool — Dreamer Swimming Foundation", text: body }); }
  }
  if (n) say(`Checked on ${n} student(s) absent for ${days}+ days: ${away.map((s) => s.name).slice(0, 8).join(", ")}.`, `Checked on ${n} student(s) absent for ${days}+ days.`);
});

// 13. applications that stopped half-way
await job("Stale applications", cfg.staleApplications, async () => {
  let n = 0;
  for (const s of students.filter((x) => x.status === "applied" && toDate(x.createdAt))) {
    const age = (now - toDate(s.createdAt)) / 86400000;
    if (age > 60) { warn(`${s.name}'s application has waited ${Math.round(age)} days without the fee.`); continue; }
    if (age < 7) continue;
    const body = `Hello ${s.name}, your admission form is saved but the admission fee hasn't been paid yet. Open the Student portal to pay by UPI, or contact the office if you need help.`;
    if (await sendOnce(`auto_stale_${s.id}`, { kind: "stale", audience: "student", uid: s.id, title: "Finish your admission", body })) { n++; mails.push({ to: s.email, subject: "Finish your admission — Dreamer Swimming Foundation", text: body }); }
  }
  if (n) say(`Reminded ${n} applicant(s) to finish their admission.`);
});

// 14. weekly report (Mondays) and monthly accounts (1st of the month) for admins
const inRange = (p, a, b) => { const d = toDate(p.verifiedAt); return d && istDay(d) >= a && istDay(d) <= b; };
const byHead = (list) => { const o = {}; list.forEach((p) => Object.entries(p.items || {}).forEach(([k, v]) => (o[k] = (o[k] || 0) + (+v || 0)))); return o; };
const headLines = (o) => Object.entries(o).filter(([, v]) => v > 0).map(([k, v]) => `   ${k}: Rs. ${v.toLocaleString("en-IN")}`).join("\n");
const nReceipts = (n) => `${n} receipt${n === 1 ? "" : "s"}`;
await job("Weekly report", cfg.weeklyReport && new Date(today + "T12:00:00Z").getUTCDay() === 1, async () => {
  const a = addDays(today, -7), b = yesterday;
  pays = pays || await recentPayments();
  const ok = pays.filter((p) => p.status === "verified" && inRange(p, a, b)), total = ok.reduce((x, p) => x + (+p.amount || 0), 0);
  const att = await db.collection("attendance").where("day", ">=", a).where("day", "<=", b).get();
  const joined = students.filter((s) => toDate(s.approvedAt) && istDay(toDate(s.approvedAt)) >= a && istDay(toDate(s.approvedAt)) <= b);
  const body = `Week ${nice(a)} – ${nice(b)}\n\n• Check-ins: ${att.size}\n• New / re-admitted students: ${joined.length}\n• Fees received: Rs. ${total.toLocaleString("en-IN")} (${nReceipts(ok.length)})${headLines(byHead(ok)) ? "\n" + headLines(byHead(ok)) : ""}\n• Active students now: ${students.filter((s) => s.status === "active").length}`;
  if (await sendOnce(`auto_week_${today}`, { kind: "report", audience: "admins", title: `Weekly report: ${att.size} check-ins, Rs. ${total.toLocaleString("en-IN")} received`, body })) {
    staff.filter((x) => x.active && x.role === "admin").forEach((x) => mails.push({ to: x.id, subject: "Weekly report — Dreamer Swimming Foundation", text: body }));
    say("Sent the weekly report to admins.");
  }
});
await job("Monthly accounts", cfg.monthlyReport && today.slice(8, 10) === "01", async () => {
  const b = yesterday, a = b.slice(0, 8) + "01", label = new Date(a + "T12:00:00Z").toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
  pays = pays || await recentPayments();
  const ok = pays.filter((p) => p.status === "verified" && inRange(p, a, b)), voided = pays.filter((p) => p.status === "void" && toDate(p.voidAt) && istDay(toDate(p.voidAt)) >= a && istDay(toDate(p.voidAt)) <= b);
  const nums = ok.map((p) => +p.billNo).filter(Boolean).sort((x, y) => x - y), total = ok.reduce((x, p) => x + (+p.amount || 0), 0);
  const upi = ok.filter((p) => p.method === "upi").reduce((x, p) => x + (+p.amount || 0), 0);
  const body = `Accounts for ${label}\n\n• Receipts: ${ok.length}${nums.length ? ` (Bill No. ${nums[0]} to ${nums[nums.length - 1]})` : ""}\n• Total received: Rs. ${total.toLocaleString("en-IN")} (UPI Rs. ${upi.toLocaleString("en-IN")}, cash Rs. ${(total - upi).toLocaleString("en-IN")})${headLines(byHead(ok)) ? "\n" + headLines(byHead(ok)) : ""}\n• Cancelled receipts: ${voided.length}${voided.length ? " — " + voided.map((p) => `No. ${p.billNo}: ${p.voidReason || ""}`).join("; ") : ""}\n\nDownload the full list from Staff portal → Payments → Export CSV for the auditor.`;
  if (await sendOnce(`auto_month_${a.slice(0, 7)}`, { kind: "report", audience: "admins", title: `${label}: Rs. ${total.toLocaleString("en-IN")} received in ${nReceipts(ok.length)}`, body })) {
    staff.filter((x) => x.active && x.role === "admin").forEach((x) => mails.push({ to: x.id, subject: `Accounts for ${label} — Dreamer Swimming Foundation`, text: body }));
    say(`Sent the ${label} accounts summary to admins.`);
  }
});


// 15. trends: compare with the week / month before and warn about sharp drops
const trends = [];
await job("Trend alerts", cfg.trendAlerts, async () => {
  const att = (await db.collection("attendance").where("day", ">=", addDays(today, -14)).where("day", "<=", yesterday).get()).docs.map((d) => d.data().day);
  const thisWk = att.filter((d) => d > addDays(today, -8)).length, lastWk = att.length - thisWk;
  if (lastWk >= 10) {
    const ch = Math.round(((thisWk - lastWk) / lastWk) * 100);
    trends.push(`Check-ins last 7 days: ${thisWk} (${ch >= 0 ? "+" : ""}${ch}% vs the week before)`);
    if (ch <= -30) warn(`Attendance dropped ${-ch}% this week (${thisWk} check-ins vs ${lastWk}). Check batches, weather or holidays.`);
  }
  pays = pays || await recentPayments();
  const mo = today.slice(0, 7), prevMo = addDays(mo + "-01", -1).slice(0, 7), dayN = +today.slice(8, 10);
  const sumIn = (m, uptoDay) => pays.filter((p) => p.status === "verified" && toDate(p.verifiedAt) && istDay(toDate(p.verifiedAt)).slice(0, 7) === m && +istDay(toDate(p.verifiedAt)).slice(8, 10) <= uptoDay).reduce((a, p) => a + (+p.amount || 0), 0);
  const nowSum = sumIn(mo, dayN), prevSum = sumIn(prevMo, dayN);
  if (prevSum > 0) {
    const ch = Math.round(((nowSum - prevSum) / prevSum) * 100);
    trends.push(`Fees this month so far: Rs. ${nowSum.toLocaleString("en-IN")} (${ch >= 0 ? "+" : ""}${ch}% vs the same days last month)`);
    if (ch <= -40 && dayN >= 10) warn(`Fee collection is ${-ch}% lower than at this point last month.`);
  }
});

// 16. ✨ AI insights (Google Gemini). Privacy: ONLY totals are sent — no names, phone numbers, IDs, photos or documents.
let aiOut = null, aiNote = "";
await job("AI insights", cfg.ai && !!process.env.GEMINI_API_KEY, async () => {
  pays = pays || await recentPayments();
  const att30 = (await db.collection("attendance").where("day", ">=", addDays(today, -30)).where("day", "<=", yesterday).get()).docs.map((d) => d.data());
  const perDay = {}; att30.forEach((a) => (perDay[a.day] = (perDay[a.day] || 0) + 1));
  const perBatch = {}; att30.forEach((a) => (perBatch[a.batch || "none"] = (perBatch[a.batch || "none"] || 0) + 1));
  const act = students.filter((s) => s.status === "active");
  const byBatch = {}; act.forEach((s) => (byBatch[s.batch || "none"] = (byBatch[s.batch || "none"] || 0) + 1));
  const byProg = {}; act.forEach((s) => (byProg[s.program || "none"] = (byProg[s.program || "none"] || 0) + 1));
  const mo = today.slice(0, 7), ver = pays.filter((p) => p.status === "verified" && toDate(p.verifiedAt));
  const facts = {
    date: nice(today), weekday: new Date(today + "T12:00:00Z").toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" }),
    pool_closed_on: "Mondays", active_students: act.length, active_by_batch: byBatch, active_by_program: byProg,
    applications_waiting: students.filter((s) => ["applied", "fee_submitted", "readmit"].includes(s.status)).length,
    payments_waiting_check: pays.filter((p) => p.status === "pending").length,
    fees_received_this_month_rs: ver.filter((p) => istDay(toDate(p.verifiedAt)).slice(0, 7) === mo).reduce((a, p) => a + (+p.amount || 0), 0),
    monthly_subscription_enabled: portal.monthlySub === true,
    checkins_per_day_last_30: perDay, checkins_by_batch_last_30: perBatch,
    students_absent_10_days_or_more: students.filter((s) => s.status === "active").length - new Set(att30.filter((a) => a.day >= addDays(today, -10)).map((a) => a.uid)).size,
    data_health_issue_count: health.length, trends,
  };
  const lang = cfg.aiLanguage === "bn" ? "Bengali (Bangla script)" : cfg.aiLanguage === "en" ? "English" : "English, and then the same points again in Bengali (Bangla script)";
  const prompt = `You are the operations analyst for Dreamer Swimming Foundation, a swimming school in Barasat, India. Using ONLY the JSON facts below, write at most 5 short bullet points for the office: what stands out (attendance patterns, busy or empty batches, money, backlog of applications or payments) and one practical action for each. Be specific with numbers, no greetings, no headings, no markdown symbols other than "- " at the start of each bullet. If everything is normal, say so briefly. Write in ${lang}.\n\nFACTS:\n${JSON.stringify(facts)}`;
  // Google's free tier is sometimes overloaded (503) or rate-limited (429): wait and retry, then try a lighter model.
  // If it is still busy, keep yesterday's insights — that is not a problem with the school's data.
  const models = [process.env.GEMINI_MODEL || "gemini-flash-latest"].concat((process.env.GEMINI_FALLBACK || "gemini-flash-lite-latest,gemini-2.5-flash").split(",").map((x) => x.trim()).filter(Boolean));
  const base = process.env.GEMINI_ENDPOINT || "https://generativelanguage.googleapis.com";
  const waits = (process.env.GEMINI_WAITS || "5,20,45").split(",").map(Number);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let last = "";
  for (const model of [...new Set(models)]) {
    for (let attempt = 0; attempt <= waits.length; attempt++) {
      let res;
      try {
        res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
          body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.4, maxOutputTokens: 900 } }),
          signal: AbortSignal.timeout(45000),
        });
      } catch (e) { last = `network: ${e.message}`; if (attempt < waits.length) { await sleep(waits[attempt] * 1000); continue; } break; }
      if (res.ok) {
        const j = await res.json();
        const text = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map((p) => p.text || "").join("").trim();
        if (!text) { last = "empty answer"; break; }
        aiOut = { text: text.slice(0, 3000), model: j.modelVersion || model, at: Timestamp.fromDate(now) };
        say(`✨ AI insights written (from totals only)${model !== models[0] ? ` using ${model}` : ""}.`);
        return;
      }
      const msg = (await res.text()).slice(0, 160).replace(/\s+/g, " ");
      last = `${res.status} from ${model}`;
      if (res.status === 400 || res.status === 401 || res.status === 403) throw new Error(`Gemini refused the request (${res.status}): ${msg} — check the GEMINI_API_KEY secret.`);
      if (res.status === 404) break;                                               // model not available: try the next one
      if ([429, 500, 502, 503, 504].includes(res.status) && attempt < waits.length) { const ra = +res.headers.get("retry-after"); await sleep((ra > 0 && ra < 90 ? ra : waits[attempt]) * 1000); continue; }
      break;
    }
  }
  aiNote = `Google Gemini was busy (${last}); showing the last insights. It tries again with the next run.`;
  say("✨ AI insights skipped today — Google Gemini was busy. The previous insights stay on the Overview.");
});

// 17. daily summary for admins
let summary = null;
await job("Daily summary", cfg.dailySummary, async () => {
  const pays = await recentPayments();
  const att = await db.collection("attendance").where("day", "==", yesterday).get();
  summary = {
    applications: students.filter((s) => ["applied", "fee_submitted", "readmit"].includes(s.status)).length,
    paymentsToCheck: pays.filter((p) => p.status === "pending").length,
    attendanceYesterday: att.size,
    activeStudents: students.filter((s) => s.status === "active").length,
    deletionRequests: students.filter((s) => s.deleteRequested).length,
    healthItems: health.length,
  };
  const text = `Good morning! Here is today's summary (${nice(today)}):\n\n• New applications / re-admissions waiting: ${summary.applications}\n• Payments to check: ${summary.paymentsToCheck}\n• Students who came yesterday: ${summary.attendanceYesterday}\n• Active students: ${summary.activeStudents}\n${summary.deletionRequests ? `• Data deletion requests: ${summary.deletionRequests} (please handle within 30 days)\n` : ""}\n${health.length ? `Needs a look (${health.length}):\n${health.slice(0, 10).map((h) => (h.level === "error" ? "⛔ " : "⚠️ ") + h.text).join("\n")}\n\n` : ""}${trends.length ? `Trends:\n${trends.map((t) => "• " + t).join("\n")}\n\n` : ""}${aiOut ? `✨ AI insights:\n${aiOut.text}\n\n` : ""}What Autopilot did today:\n${actions.length ? actions.map((a) => "• " + a).join("\n") : "• Nothing needed today."}\n\nOpen the Staff portal: ${SITE}admin`;
  if (summary.applications || summary.paymentsToCheck || health.length || summary.deletionRequests)
    await sendOnce(`auto_summary_${today}`, { kind: "summary", audience: "admins", title: `Today: ${summary.applications} application(s), ${summary.paymentsToCheck} payment(s) to check${health.length ? `, ${health.length} data item(s)` : ""}`, body: text.slice(0, 1900) });
  staff.filter((x) => x.active && x.role === "admin").forEach((a) => mails.push({ to: a.id, subject: `Daily summary — ${summary.applications} applications, ${summary.paymentsToCheck} payments to check`, text }));
});

// ---------- emails (optional)
let sent = 0;
if (cfg.email && process.env.SMTP_USER && process.env.SMTP_PASS && mails.length) {
  try {
    const nodemailer = (await import("nodemailer")).default;
    const tx = nodemailer.createTransport({ service: "gmail", auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
    for (const m of mails.filter((x) => x.to && /@/.test(x.to))) {
      try { await tx.sendMail({ from: `"Dreamer Swimming Foundation" <${process.env.SMTP_USER}>`, to: m.to, subject: m.subject, text: m.text }); sent++; }
      catch (e) { problems.push(`Email to ${m.to}: ${e.message}`); }
    }
    if (sent) say(`Sent ${sent} email(s).`);
  } catch (e) { problems.push("Email: " + e.message); }
}

// ---------- phone notifications for everything created today (and anything staff sent)
let pushRes = null;
await job("Phone notifications", cfg.push, async () => { pushRes = await deliverPush(); if (pushRes.sent) say(`Sent ${pushRes.sent} phone notification(s) for ${pushRes.messages} message(s).`); });

// ---------- status + activity log
await db.doc("autopilot/status").set({ lastRun: FieldValue.serverTimestamp(), ok: problems.length === 0, today, actions: actions.concat(problems.map((p) => "Problem — " + p)), summary, emails: sent, health, trends, push: pushRes, version: "3.2.1", ai: aiOut || (cfg.ai && process.env.GEMINI_API_KEY ? prev.ai || null : null), aiKey: !!process.env.GEMINI_API_KEY, aiNote });
await db.collection("audit").add({ at: FieldValue.serverTimestamp(), by: "autopilot", action: "Autopilot run", target: `${actions.length} action(s)`, detail: (actions.concat(problems)).join(" | ").slice(0, 300) });
console.log(problems.length ? `Finished with ${problems.length} problem(s).` : "Finished.");
process.exit(problems.length ? 1 : 0);
