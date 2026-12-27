// Runs autopilot/run.mjs against the Firebase emulator with sample data and checks every job.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

process.env.GCLOUD_PROJECT = "demo-dsf";
initializeApp({ projectId: "demo-dsf" });
const db = getFirestore();
const istDay = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
const NOW = new Date("2027-03-06T03:00:00Z");            // 6 March 2027, 8:30 AM India time
const TODAY = istDay(NOW), add = (n) => istDay(new Date(NOW.getTime() + n * 86400000));
const results = [];
const t = (name, ok, extra = "") => results.push([ok ? "PASS" : "FAIL", name + (ok ? "" : " — " + extra)]);

await fetch("http://127.0.0.1:8080/emulator/v1/projects/demo-dsf/databases/(default)/documents", { method: "DELETE" });
const set = (p, d) => db.doc(p).set(d);
const base = { program: "Novice Training", batch: "Morning 6:00 AM", phone: "9830012345", approvedAt: Timestamp.fromDate(new Date(NOW.getTime() - 40 * 86400000)) };
await set("settings/autopilot", { enabled: true, expireMembers: true, closeSession: true, graceDays: 7, feeReminders: true, feeDay: 5, renewalReminders: true, meetingReminders: true,
  birthdayWishes: true, cleanHolidays: true, deleteProofs: true, proofDays: 30, cleanMessages: true, email: false, dailySummary: true });
await set("settings/portal", { sessionId: "S2026-09", admissionsOpen: true, checkinOpen: true, monthlySub: true });
await set("settings/fees", { admission: 1500, monthly: 800 });
await set("sessions/S2026-09", { name: "Session 2026", start: "2026-09-01", months: 6, end: "2027-02-20", status: "open" });
await set("public/site", { sessionOpen: true, holidays: ["2027-01-26 Republic Day", add(3) + " Holi"], holidayDates: ["2027-01-26", add(3)] });
await set("students/expired", Object.assign({ name: "EXPIRED ONE", status: "active", validTill: add(-1), dob: "2014-01-01", email: "e@x.com" }, base));
await set("students/due", Object.assign({ name: "DUE TWO", status: "active", validTill: add(60), dob: "2014-01-02", email: "d@x.com" }, base));
await set("students/paid", Object.assign({ name: "PAID THREE", status: "active", validTill: add(60), dob: "2014-01-03", email: "p@x.com" }, base));
await set("students/renew", Object.assign({ name: "RENEW FOUR", status: "active", validTill: add(7), dob: "2014-01-04", email: "r@x.com" }, base));
await set("students/bday", Object.assign({ name: "BDAY FIVE", status: "active", validTill: add(60), dob: "2015" + TODAY.slice(4), email: "b@x.com" }, base));
await set("students/applicant", { name: "NEW SIX", status: "applied" });
await set("payments/p1", { uid: "paid", items: { Subscription: 800 }, purpose: "Subscription (Mar 2027)", amount: 800, status: "pending", createdAt: Timestamp.fromDate(NOW) });
await set("proofs/due", { type: "Aadhaar card", data: "x" });
await set("proofs/applicant", { type: "Aadhaar card", data: "x" });
await set("messages/meet1", { kind: "parents_meeting", audience: "students", title: "Annual meet planning", meetDate: add(1), meetTime: "10:00", place: "Pool side", by: "admin@gmail.com", at: Timestamp.fromDate(NOW) });
await set("messages/old", { kind: "message", audience: "students", title: "Very old", by: "admin@gmail.com", at: Timestamp.fromDate(new Date(NOW.getTime() - 200 * 86400000)) });
await set("messages/old/rsvp/due", { answer: "yes" });
await set("staff/admin@gmail.com", { name: "Raja", role: "admin", active: true });
await set("trials/oldtrial", { name: "Old Trial", age: 10, phone: "9830012300", batch: "Morning 6:00 AM", day: add(-200), level: "new", status: "attended" });
await set("trials/newtrial", { name: "New Trial", age: 10, phone: "9830012301", batch: "Morning 6:00 AM", day: add(2), level: "new", status: "requested" });
await set("public/seats", { list: [], open: false });

const run = (extra = {}) => execFileSync("node", ["autopilot/run.mjs"], { env: Object.assign({}, process.env, { AUTOPILOT_NOW: NOW.toISOString() }, extra), encoding: "utf8" });
let log1 = "", log2 = "";
try { log1 = run(); t("Autopilot runs without problems", true); } catch (e) { t("Autopilot runs without problems", false, (e.stdout || "") + (e.stderr || "")); }
const g = async (p) => (await db.doc(p).get()).data() || {};

t("expired membership becomes inactive", (await g("students/expired")).status === "inactive");
t("…and the roster too", (await g("roster/expired")).status === "inactive");
t("valid memberships stay active", (await g("students/due")).status === "active");
const ss = await g("sessions/S2026-09"), pt = await g("settings/portal"), site = await g("public/site");
t("session closed after end date + 7 grace days", ss.status === "closed" && ss.closedBy === "autopilot", JSON.stringify(ss));
t("admissions and check-in switched off", pt.admissionsOpen === false && pt.checkinOpen === false);
t("website shows the session has ended", site.sessionOpen === false);
const fee = await g("messages/auto_fee_due_2027-03");
t("unpaid student gets a subscription reminder", fee.audience === "student" && fee.uid === "due" && /Mar 2027/.test(fee.title), JSON.stringify(fee));
t("student who paid gets no reminder", !(await db.doc("messages/auto_fee_paid_2027-03").get()).exists);
t("expired student gets no fee reminder", !(await db.doc("messages/auto_fee_expired_2027-03").get()).exists);
t("renewal reminder 7 days before", (await db.doc(`messages/auto_renew_renew_${add(7)}`).get()).exists);
t("meeting reminder the day before", (await g("messages/auto_meet_meet1")).audience === "students");
t("birthday wish on the day", (await db.doc(`messages/auto_bday_bday_${TODAY.slice(0, 4)}`).get()).exists);
t("past holidays removed, future kept", JSON.stringify(site.holidayDates) === JSON.stringify([add(3)]), JSON.stringify(site.holidayDates));
t("age proof deleted 30+ days after admission", !(await db.doc("proofs/due").get()).exists);
t("applicant's age proof kept", (await db.doc("proofs/applicant").get()).exists);
t("old notifications cleared (with replies)", !(await db.doc("messages/old").get()).exists && !(await db.doc("messages/old/rsvp/due").get()).exists);
const seats = await g("public/seats"), m6 = (seats.list || []).find((b) => b.name === "Morning 6:00 AM");
t("free places published for the trial page (counts only)", m6 && m6.cap === 20 && m6.taken === 4 && !("names" in m6), JSON.stringify(seats).slice(0, 300));
t("…keeping the office's choice to pause trial bookings", seats.open === false);
t("trial bookings older than 6 months deleted", !(await db.doc("trials/oldtrial").get()).exists);
t("upcoming trial bookings kept", (await db.doc("trials/newtrial").get()).exists);
const st = await g("autopilot/status");
t("status written for the admin", st.ok === true && st.today === TODAY && st.actions.length >= 6, JSON.stringify(st).slice(0, 300));
t("daily summary counts", st.summary && st.summary.applications === 1 && st.summary.paymentsToCheck === 1, JSON.stringify(st.summary));
t("run recorded in the activity log", !(await db.collection("audit").where("by", "==", "autopilot").get()).empty);

let log0 = ""; try { log0 = run(); } catch (e) { log0 = String(e.stdout || e); }
t("a second scheduled run the same day does nothing", /already ran today/.test(log0), log0);
try { log2 = run({ AUTOPILOT_FORCE: "1" }); } catch (e) { log2 = String(e.stdout || e); }
const count = (await db.collection("messages").get()).docs.filter((d) => d.id.startsWith("auto_")).length;
t("running again sends nothing twice", count === 7 && !/reminder\(s\)/.test(log2), `${count} auto messages; second run: ${log2}`);

await db.doc("settings/autopilot").set({ enabled: false }, { merge: true });
await set("students/expired2", Object.assign({ name: "X", status: "active", validTill: add(-3) }, base));
run({ AUTOPILOT_FORCE: "1" });
t("switched off = does nothing", (await g("students/expired2")).status === "active");

// ---------- scenario 2: Monday 1 March 2027 — data health, seals, follow-ups, reports, push
await fetch("http://127.0.0.1:8080/emulator/v1/projects/demo-dsf/databases/(default)/documents", { method: "DELETE" });
const N2 = new Date("2027-03-01T03:00:00Z"), d2 = (n) => istDay(new Date(N2.getTime() + n * 86400000)), ago = (n) => Timestamp.fromDate(new Date(N2.getTime() - n * 86400000));
await set("settings/autopilot", { enabled: true, email: false });
await set("settings/portal", { sessionId: "S2027-01", admissionsOpen: true, checkinOpen: true });
await set("sessions/S2027-01", { name: "Session 2027", start: "2027-01-01", months: 6, end: "2027-06-30", status: "open" });
await set("staff/admin@gmail.com", { name: "Raja", role: "admin", active: true });
const st2 = (id, o) => set(`students/${id}`, Object.assign({ program: "Novice Training", batch: "Morning 6:00 AM", status: "active", validTill: "2027-06-30", approvedAt: ago(40), email: id + "@x.com" }, o));
await st2("s_ok", { name: "OK ONE", studentId: "DSF-2027-0001" });
await st2("s_absent", { name: "AWAY TWO", studentId: "DSF-2027-0002" });
await st2("s_noval", { name: "NOVAL THREE", studentId: "DSF-2027-0003", validTill: null });
await st2("s_dup", { name: "DUP FOUR", studentId: "DSF-2027-0001" });
await set("students/s_stale", { name: "STALE FIVE", status: "applied", createdAt: ago(10) });
await set("students/s_old", { name: "OLD SIX", status: "applied", createdAt: ago(90) });
for (const id of ["s_noval", "s_dup"]) await set(`attendance/${id}_${d2(-1)}`, { uid: id, day: d2(-1) });
await set(`attendance/s_ok_${d2(-1)}`, { uid: "s_ok", day: d2(-1) });
await set("roster/s_ok", { name: "OK ONE", studentId: "DSF-2027-0001", program: "Novice Training", batch: "Night 8:00 PM", status: "active" });
await set("roster/ghost", { name: "GONE", studentId: "DSF-2026-0099", status: "active" });
await set("proofs/ghost", { type: "Aadhaar card", data: "x" });
const pay2 = (id, o) => set(`payments/${id}`, Object.assign({ uid: "s_ok", name: "OK ONE", items: { Subscription: 800 }, amount: 800, method: "upi", status: "verified", createdAt: ago(20), verifiedAt: ago(15) }, o));
await pay2("b1", { billNo: 1 }); await pay2("b2", { billNo: 2, amount: 900 }); await pay2("b4", { billNo: 4, method: "cash" });
await pay2("b5", { billNo: 5, status: "void", voidReason: "Entered twice", voidAt: ago(10) });
await pay2("pend", { status: "pending", createdAt: ago(5), verifiedAt: null });
await set("audit/y1", { at: Timestamp.fromDate(new Date(d2(-1) + "T10:00:00+05:30")), by: "admin@gmail.com", action: "Verified payment", target: "b1", detail: "" });
await set("audit/y2", { at: Timestamp.fromDate(new Date(d2(-1) + "T11:00:00+05:30")), by: "admin@gmail.com", action: "Signed in", target: "", detail: "" });
await set(`audit_seals/${d2(-2)}`, { day: d2(-2), count: 3, hash: "0".repeat(64) });   // does not match: 0 entries that day
const ORIGIN = "https://dreamerswimmingfoundation.org";
await set("pushTokens/t_admin", { token: "tokA", uid: "adminuid", email: "admin@gmail.com", origin: ORIGIN });
await set("pushTokens/t_ok", { token: "tokS", uid: "s_ok", email: "s_ok@x.com", origin: ORIGIN });
await set("pushTokens/t_old", { token: "tokOld", uid: "s_ok", email: "s_ok@x.com" });   // signed up on the old github.io address
await set("messages/n1", { kind: "message", audience: "students", title: "Pool closed Friday", by: "admin@gmail.com", at: ago(0.05) });
// a stand-in for the Gemini API that records exactly what Autopilot sends
const { createServer } = await import("node:http");
let aiReq = "", gemMode = "busyOnce", gemCalls = 0; const gemUrls = [];
const gem = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { gemCalls++; gemUrls.push(req.url); aiReq = req.url + "\n" + JSON.stringify(req.headers) + "\n" + b; res.setHeader("Content-Type", "application/json");
  if (gemMode === "busy" || (gemMode === "busyOnce" && gemCalls === 1)) { res.statusCode = 503; return res.end(JSON.stringify({ error: { code: 503, message: "This model is currently experiencing high demand.", status: "UNAVAILABLE" } })); } res.end(JSON.stringify({ modelVersion: "gemini-test", candidates: [{ content: { parts: [{ text: "- Morning 6:00 AM is the busiest batch.\n- Verify the waiting payment today." }] } }] })); }); });
await new Promise((r) => gem.listen(8099, "127.0.0.1", r));
let log3 = "";
// asynchronous, so the stand-in AI server in this process can answer while Autopilot runs
const { execFile } = await import("node:child_process"), { promisify } = await import("node:util");
const run2 = async (args = [], extra = {}) => { try { return (await promisify(execFile)("node", ["autopilot/run.mjs", ...args], { env: Object.assign({}, process.env, { AUTOPILOT_NOW: N2.toISOString(), GEMINI_API_KEY: "test-key", GEMINI_ENDPOINT: "http://127.0.0.1:8099", GEMINI_WAITS: "0,0" }, extra), encoding: "utf8" })).stdout; } catch (e) { e.stdout = e.stdout || ""; throw e; } };
try { log3 = await run2(); t("advanced Autopilot runs without problems", true); } catch (e) { t("advanced Autopilot runs without problems", false, (e.stdout || "") + (e.stderr || "")); }
const s2 = await g("autopilot/status"), H = (s2.health || []).map((h) => h.level + ": " + h.text).join("\n");
t("finds a gap in bill numbers", /Gap in bill numbers: 3 missing/.test(H), H);
t("finds a duplicate Student ID", /DSF-2027-0001 is used by 2 students/.test(H), H);
t("finds a payment that doesn't add up", /doesn't add up/.test(H), H);
t("flags payments waiting over 3 days", /waited more than 3 days/.test(H), H);
t("flags an application stuck for 60+ days", /OLD SIX's application has waited/.test(H), H);
t("detects a sealed log that was altered", /altered after it was sealed/.test(H), H);
t("repairs a missing 'valid till' from the session", (await g("students/s_noval")).validTill === "2027-06-30");
t("re-syncs the trainers' list", (await g("roster/s_ok")).batch === "Morning 6:00 AM" && (await g("roster/s_noval")).studentId === "DSF-2027-0003");
t("removes trainers' list entries with no student", !(await db.doc("roster/ghost").get()).exists);
t("deletes age proofs that belong to no one", !(await db.doc("proofs/ghost").get()).exists);
const seal = await g(`audit_seals/${d2(-1)}`);
t("seals yesterday's activity log", seal.count === 2 && /^[0-9a-f]{64}$/.test(seal.hash || ""), JSON.stringify(seal));
const msgs = (await db.collection("messages").get()).docs.map((d) => Object.assign({ id: d.id }, d.data()));
t("checks on a student absent for 10+ days", msgs.some((m) => m.kind === "absent" && m.uid === "s_absent"));
t("doesn't bother students who came", !msgs.some((m) => m.kind === "absent" && m.uid === "s_ok"));
t("reminds an applicant to finish admission", msgs.some((m) => m.id === "auto_stale_s_stale" && m.uid === "s_stale"));
const wk = msgs.find((m) => m.id === `auto_week_${d2(0)}`), mo = msgs.find((m) => m.id === "auto_month_2027-02");
t("weekly report for admins on Monday", wk && wk.audience === "admins" && /Check-ins: 3/.test(wk.body), JSON.stringify(wk));
t("monthly accounts on the 1st", mo && /Receipts: 3 \(Bill No\. 1 to 4\)/.test(mo.body) && /Cancelled receipts: 1/.test(mo.body) && /cash Rs\. 800/.test(mo.body), mo && mo.body);
t("daily summary also goes to the admins' bell", msgs.some((m) => m.id === `auto_summary_${d2(0)}` && m.audience === "admins"));
const n1 = await g("messages/n1");
t("phone notification goes to the right devices", n1.pushed === true && n1.pushCount === 1, JSON.stringify(n1));
t("admin reports reach the admin's phone", wk && wk.pushCount === 1, JSON.stringify(wk));
t("phones signed up on the old web address are dropped", !(await db.doc("pushTokens/t_old").get()).exists);
t("notification layout: icon + title, then type · who, then the lines", /^📊 Weekly report/.test(wk.pushTitle || "") && /^Report · Admins\nWeek /.test(wk.pushBody || "") && /Check-ins: 3/.test(wk.pushBody) && !/^\s*[•—]/m.test(wk.pushBody), JSON.stringify([wk.pushTitle, wk.pushBody]));
t("student notification says it is for them", /^✉️ Pool closed Friday/.test(n1.pushTitle || "") && /^Message · All students/.test(n1.pushBody || ""), JSON.stringify([n1.pushTitle, n1.pushBody]));
await set("messages/n2", { kind: "message", audience: "everyone", title: "Holiday tomorrow", by: "admin@gmail.com", at: Timestamp.fromDate(N2) });
try { await run2(["--notify"]); } catch (e) { t("15-minute notify run", false, String(e.stdout || e)); }
const n2 = await g("messages/n2");
t("15-minute run sends new messages to everyone", n2.pushed === true && n2.pushCount === 2, JSON.stringify(n2));
t("15-minute run doesn't resend old ones", (await g("messages/n1")).pushCount === 1);
t("✨ AI insights saved for the Overview", s2.ai && /busiest batch/.test(s2.ai.text) && s2.ai.model === "gemini-test", JSON.stringify(s2.ai));
t("AI request uses the key header and the flash model", /gemini-flash-latest:generateContent/.test(aiReq) && /"x-goog-api-key":"test-key"/.test(aiReq), aiReq.slice(0, 300));
t("PRIVACY: no names, emails or IDs are sent to the AI", aiReq.length > 200 && !/OK ONE|AWAY TWO|STALE FIVE|@x\.com|DSF-2027|s_ok|admin@gmail/.test(aiReq), aiReq.slice(0, 600));
t("AI insights go into the admins' daily summary", /AI insights/.test((msgs.find((m) => m.id === `auto_summary_${d2(0)}`) || {}).body || ""));
t("no subscription reminders while monthly subscription is off", !msgs.some((m) => m.kind === "fee"));
t("trends are recorded", Array.isArray(s2.trends));
t("Gemini busy once: Autopilot waits and tries again", gemCalls >= 2 && s2.ok === true, `${gemCalls} calls`);
gemMode = "busy"; gemCalls = 0;
try { await run2([], { AUTOPILOT_FORCE: "1" }); } catch (e) { t("a busy Gemini doesn't fail the run", false, String(e.stdout || e)); }
const s3 = await g("autopilot/status");
t("Gemini busy all day: not a problem, last insights kept, retried and tried the lighter model", s3.ok === true && /busy/.test(s3.aiNote || "") && /busiest batch/.test((s3.ai || {}).text || "") && gemCalls >= 6 && gemUrls.some((u) => /flash-lite/.test(u)), JSON.stringify({ ok: s3.ok, note: s3.aiNote, gemCalls }));
t("settings know the AI key is connected", s3.aiKey === true);
gem.close();
log1 += "\n--- advanced run ---\n" + log3;

const fails = results.filter((r) => r[0] === "FAIL");
const out = "\n--- first run ---\n" + log1 + "\n" + results.map((r) => r.join("  ")).join("\n") + `\n\nAUTOPILOT: ${results.length - fails.length} passed, ${fails.length} failed\n`;
console.log(out); appendFileSync("test-results.txt", out);
process.exit(fails.length ? 1 : 0);
