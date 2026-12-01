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
await set("settings/portal", { sessionId: "S2026-09", admissionsOpen: true, checkinOpen: true });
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

const run = () => execFileSync("node", ["autopilot/run.mjs"], { env: Object.assign({}, process.env, { AUTOPILOT_NOW: NOW.toISOString() }), encoding: "utf8" });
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
const st = await g("autopilot/status");
t("status written for the admin", st.ok === true && st.today === TODAY && st.actions.length >= 6, JSON.stringify(st).slice(0, 300));
t("daily summary counts", st.summary && st.summary.applications === 1 && st.summary.paymentsToCheck === 1, JSON.stringify(st.summary));
t("run recorded in the activity log", !(await db.collection("audit").where("by", "==", "autopilot").get()).empty);

try { log2 = run(); } catch (e) { log2 = String(e.stdout || e); }
const count = (await db.collection("messages").get()).docs.filter((d) => d.id.startsWith("auto_")).length;
t("running again sends nothing twice", count === 6 && !/reminder\(s\)/.test(log2), `${count} auto messages; second run: ${log2}`);

await db.doc("settings/autopilot").set({ enabled: false }, { merge: true });
await set("students/expired2", Object.assign({ name: "X", status: "active", validTill: add(-3) }, base));
run();
t("switched off = does nothing", (await g("students/expired2")).status === "active");

const fails = results.filter((r) => r[0] === "FAIL");
const out = "\n--- first run ---\n" + log1 + "\n" + results.map((r) => r.join("  ")).join("\n") + `\n\nAUTOPILOT: ${results.length - fails.length} passed, ${fails.length} failed\n`;
console.log(out); appendFileSync("test-results.txt", out);
process.exit(fails.length ? 1 : 0);
