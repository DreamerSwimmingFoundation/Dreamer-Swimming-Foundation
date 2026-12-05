// =====================================================================
//  Dreamer Swimming Foundation — Autopilot
//  Runs every morning on GitHub Actions (free) and does the routine work:
//  expire memberships, close finished sessions, send reminders and birthday
//  wishes, tidy holidays and old messages, delete age proofs after admission,
//  and write a daily summary. What it may do is chosen in
//  Staff portal → Settings → Autopilot.
//
//  Needs the GitHub secret FIREBASE_SERVICE_ACCOUNT (see README).
//  Optional: SMTP_USER + SMTP_PASS (Gmail app password) to also send emails.
//  No secrets are stored in this file.
// =====================================================================
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";

const DEFAULTS = { enabled: true, expireMembers: true, closeSession: true, graceDays: 7, feeReminders: true, feeDay: 5, renewalReminders: true,
  meetingReminders: true, birthdayWishes: true, cleanHolidays: true, deleteProofs: true, proofDays: 30, cleanMessages: true, email: true, dailySummary: true };
const SITE = process.env.SITE_URL || "https://raja2025-tech.github.io/Dreamer-Swimming-Foundation/";   // set the SITE_URL repository variable after moving to the custom domain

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
const nice = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const toDate = (v) => (v && typeof v.toDate === "function" ? v.toDate() : v ? new Date(v) : null);
const fmt12 = (t) => { const [h, m] = String(t || "").split(":").map(Number); return isNaN(h) ? (t || "") : `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

const actions = [], problems = [], mails = [];
const say = (t) => { actions.push(t); console.log("•", t); };

// ---------- helpers
async function all(col) { return (await db.collection(col).get()).docs.map((d) => Object.assign({ id: d.id }, d.data())); }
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

// ---------- load everything once
const cfgSnap = await db.doc("settings/autopilot").get();
const cfg = Object.assign({}, DEFAULTS, cfgSnap.exists ? cfgSnap.data() : {});
const portalSnap = await db.doc("settings/portal").get();
const portal = portalSnap.exists ? portalSnap.data() : {};
const feesSnap = await db.doc("settings/fees").get();
const fees = feesSnap.exists ? feesSnap.data() : {};

if (!cfg.enabled) {
  await db.doc("autopilot/status").set({ lastRun: FieldValue.serverTimestamp(), ok: true, actions: ["Autopilot is switched off in Settings."], today });
  console.log("Autopilot is switched off in Settings."); process.exit(0);
}

const students = await all("students");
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
  say(`${gone.length} membership(s) expired: ${gone.map((s) => s.name).slice(0, 10).join(", ")}${gone.length > 10 ? "…" : ""}`);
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
await job("Fee reminders", cfg.feeReminders, async () => {
  if (+today.slice(8, 10) < (+cfg.feeDay || 5)) return;
  const month = today.slice(0, 7);
  const pays = await all("payments");
  const paid = new Set(pays.filter((p) => p.status !== "rejected" && p.items && p.items.Subscription > 0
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
  if (names.length) say(`Sent birthday wishes to ${names.join(", ")}.`);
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

// 9. clear notifications older than 4 months
await job("Clear old messages", cfg.cleanMessages, async () => {
  const old = await db.collection("messages").where("at", "<", Timestamp.fromDate(new Date(now.getTime() - 120 * 86400000))).get();
  for (const d of old.docs) await db.recursiveDelete(d.ref);
  if (old.size) say(`Cleared ${old.size} old notification(s).`);
});

// 10. daily summary for admins
let summary = null;
await job("Daily summary", cfg.dailySummary, async () => {
  const pays = await all("payments");
  const att = await db.collection("attendance").where("day", "==", yesterday).get();
  summary = {
    applications: students.filter((s) => ["applied", "fee_submitted", "readmit"].includes(s.status)).length,
    paymentsToCheck: pays.filter((p) => p.status === "pending").length,
    attendanceYesterday: att.size,
    activeStudents: students.filter((s) => s.status === "active").length,
    deletionRequests: students.filter((s) => s.deleteRequested).length,
  };
  const text = `Good morning! Here is today's summary (${nice(today)}):\n\n• New applications / re-admissions waiting: ${summary.applications}\n• Payments to check: ${summary.paymentsToCheck}\n• Students who came yesterday: ${summary.attendanceYesterday}\n• Active students: ${summary.activeStudents}\n${summary.deletionRequests ? `• Data deletion requests: ${summary.deletionRequests} (please handle within 30 days)\n` : ""}\nWhat Autopilot did today:\n${actions.length ? actions.map((a) => "• " + a).join("\n") : "• Nothing needed today."}\n\nOpen the Staff portal: ${SITE}admin.html`;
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

// ---------- status + activity log
await db.doc("autopilot/status").set({ lastRun: FieldValue.serverTimestamp(), ok: problems.length === 0, today, actions: actions.concat(problems.map((p) => "Problem — " + p)), summary, emails: sent });
await db.collection("audit").add({ at: FieldValue.serverTimestamp(), by: "autopilot", action: "Autopilot run", target: `${actions.length} action(s)`, detail: (actions.concat(problems)).join(" | ").slice(0, 300) });
console.log(problems.length ? `Finished with ${problems.length} problem(s).` : "Finished.");
process.exit(problems.length ? 1 : 0);
