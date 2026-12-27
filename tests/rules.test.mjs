// Real Firestore security-rules tests (Firebase emulator). Run by .github/workflows/tests.yml
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, getDocs, query, where, serverTimestamp } from "firebase/firestore";

const env = await initializeTestEnvironment({ projectId: "demo-dsf", firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } });
const results = [];
async function t(name, fn) {
  try { await fn(); results.push(["PASS", name]); }
  catch (e) { results.push(["FAIL", name + " — " + String(e && e.message || e).split("\n")[0].slice(0, 220)]); }
}
const istDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
const TODAY = istDay(), YEST = istDay(new Date(Date.now() - 86400000));
const as = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true }).firestore();
const ADM = () => as("adm", "admin@gmail.com"), TRN = () => as("trn", "coach@gmail.com"), STU = () => as("stu1", "kid@gmail.com");
const NEW = () => as("new1", "new@gmail.com"), OLD = () => as("old1", "old@gmail.com"), X = () => as("x", "x@gmail.com"), ANON = () => env.unauthenticatedContext().firestore();
const PHOTO = "data:image/jpeg;base64," + "A".repeat(400);
const app = (o = {}) => Object.assign({ name: "NEW KID", dob: "2015-03-14", gender: "Male", phone: "9830012345", emergency: "9830012346", program: "Novice Training", batch: "Morning 6:00 AM",
  blood: "O+", guardian: "Rina Das", address: "12 NABAPALLY ROAD", photo: PHOTO, consent: true, guardianConsent: true, email: "new@gmail.com", mother: "Mita", po: "Nabapally", ps: "Barasat",
  dist: "North 24 Parganas", pin: "700126", resi: "", height: "120", weight: "25", level: "Novice", occupation: "Teacher", proofType: "Birth certificate",
  status: "applied", createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, o);

// ---------- seed (rules off)
async function seed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const d = c.firestore();
    await setDoc(doc(d, "staff/admin@gmail.com"), { name: "Raja Admin", role: "admin", active: true });
    await setDoc(doc(d, "staff/coach@gmail.com"), { name: "Coach", role: "trainer", active: true });
    await setDoc(doc(d, "students/stu1"), Object.assign(app({ status: "active", studentId: "DSF-2026-0001", name: "AARAV DAS" }), { createdAt: new Date(), updatedAt: new Date() }));
    await setDoc(doc(d, "students/old1"), Object.assign(app({ status: "inactive", studentId: "DSF-2025-0009", name: "OLD SWIMMER", email: "old@gmail.com" }), { createdAt: new Date(), updatedAt: new Date() }));
    await setDoc(doc(d, "roster/stu1"), { name: "AARAV DAS", studentId: "DSF-2026-0001", program: "Novice Training", batch: "Morning 6:00 AM", status: "active" });
    await setDoc(doc(d, "kiosk/current"), { code: "abcdefghjkmnpqrstu", at: new Date(), by: "admin@gmail.com" });
    await setDoc(doc(d, "settings/checkin"), { lat: 22.72585, lng: 88.47625, acc: 5 });
    await setDoc(doc(d, "settings/portal"), { admissionsOpen: true, checkinOpen: true, trainersPublish: true });
    await setDoc(doc(d, "cert_public/DSF-C-2026-0001-ABCDEF"), { name: "AARAV DAS", title: "Novice", status: "valid" });
    await setDoc(doc(d, "messages/m_all"), { kind: "message", audience: "students", title: "Hello all", by: "admin@gmail.com", at: new Date() });
    await setDoc(doc(d, "messages/m_batch"), { kind: "message", audience: "batch", batch: "Morning 6:00 AM", title: "Morning batch", by: "admin@gmail.com", at: new Date() });
    await setDoc(doc(d, "messages/m_other_batch"), { kind: "message", audience: "batch", batch: "Night 8:00 PM", title: "Night batch", by: "admin@gmail.com", at: new Date() });
    await setDoc(doc(d, "messages/m_me"), { kind: "fee", audience: "student", uid: "stu1", title: "Fee", by: "autopilot", at: new Date() });
    await setDoc(doc(d, "messages/m_you"), { kind: "fee", audience: "student", uid: "old1", title: "Fee", by: "autopilot", at: new Date() });
    await setDoc(doc(d, "messages/m_staff"), { kind: "trainers_meeting", audience: "staff", title: "Trainers", by: "admin@gmail.com", at: new Date() });
    await setDoc(doc(d, "autopilot/status"), { lastRun: new Date(), ok: true });
    await setDoc(doc(d, "audit/a1"), { at: new Date(), by: "admin@gmail.com", action: "x", target: "", detail: "" });
  });
}
await seed();

// ---------- students & applications
await t("new student can submit a complete admission form", () => assertSucceeds(setDoc(doc(NEW(), "students/new1"), app())));
await t("under-5 application is refused", async () => { await env.withSecurityRulesDisabled((c) => deleteDoc(doc(c.firestore(), "students/new1"))); await assertFails(setDoc(doc(NEW(), "students/new1"), app({ dob: istDay(new Date(Date.now() - 3 * 365 * 86400000)) }))); });
await t("application without age-proof type is refused", () => assertFails(setDoc(doc(NEW(), "students/new1"), app({ proofType: "Ration card" }))));
await t("application with bad pin code is refused", () => assertFails(setDoc(doc(NEW(), "students/new1"), app({ pin: "12" }))));
await t("nobody can apply while admissions are closed", async () => {
  await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), "settings/portal"), { admissionsOpen: false }));
  await assertFails(setDoc(doc(NEW(), "students/new1"), app()));
  await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), "settings/portal"), { admissionsOpen: true }));
});
await t("a student can't make themself active", () => assertFails(setDoc(doc(as("new2", "n2@gmail.com"), "students/new2"), app({ status: "active", email: "n2@gmail.com" }))));
await t("a student can't read another student", () => assertFails(getDoc(doc(X(), "students/stu1"))));
await t("a student can read their own record", () => assertSucceeds(getDoc(doc(STU(), "students/stu1"))));
await t("an active student can't change their program", () => assertFails(updateDoc(doc(STU(), "students/stu1"), { program: "Advance Training", updatedAt: serverTimestamp() })));
await t("an active student can update their phone", () => assertSucceeds(updateDoc(doc(STU(), "students/stu1"), { phone: "9830099999", updatedAt: serverTimestamp() })));
await t("trainers can't read student contact details", () => assertFails(getDoc(doc(TRN(), "students/stu1"))));
await t("trainers can read the roster", () => assertSucceeds(getDoc(doc(TRN(), "roster/stu1"))));
await t("a student can't list all students", () => assertFails(getDocs(collection(STU(), "students"))));
await t("admin can list students", () => assertSucceeds(getDocs(collection(ADM(), "students"))));

// ---------- re-admission
await t("a former student can ask for re-admission", () => assertSucceeds(updateDoc(doc(OLD(), "students/old1"), { status: "readmit", readmitProgram: "Advance Training", readmitBatch: "Night 8:00 PM", readmitAt: serverTimestamp(), consent: true, phone: "9830077777", updatedAt: serverTimestamp() })));
await t("…and cancel the request", () => assertSucceeds(updateDoc(doc(OLD(), "students/old1"), { status: "inactive", updatedAt: serverTimestamp() })));
await t("a former student can't re-activate themself", () => assertFails(updateDoc(doc(OLD(), "students/old1"), { status: "active", updatedAt: serverTimestamp() })));
await t("re-admission can't change the Student ID", () => assertFails(updateDoc(doc(OLD(), "students/old1"), { status: "readmit", studentId: "DSF-2026-9999", readmitAt: serverTimestamp(), consent: true, updatedAt: serverTimestamp() })));

// ---------- age proof
const PROOF = { type: "Aadhaar card", mime: "image/jpeg", name: "a.jpg", data: "data:image/jpeg;base64," + "B".repeat(500), at: serverTimestamp() };
await t("an applicant can upload their age proof", () => assertSucceeds(setDoc(doc(NEW(), "proofs/new1"), PROOF)));
await t("an age proof must be an image or PDF", () => assertFails(setDoc(doc(NEW(), "proofs/new1"), Object.assign({}, PROOF, { mime: "text/html", data: "data:text/html;base64,AAAA" }))));
await t("nobody else can read an age proof", () => assertFails(getDoc(doc(X(), "proofs/new1"))));
await t("trainers can't read age proofs", () => assertFails(getDoc(doc(TRN(), "proofs/new1"))));
await t("admin can read age proofs", () => assertSucceeds(getDoc(doc(ADM(), "proofs/new1"))));
await t("an active student can't replace their age proof", () => assertFails(setDoc(doc(STU(), "proofs/stu1"), PROOF)));

// ---------- payments
const PAY = (o = {}) => Object.assign({ uid: "stu1", name: "AARAV DAS", studentId: "DSF-2026-0001", purpose: "Subscription", items: { Subscription: 800 }, amount: 800, method: "upi", utr: "431234567890", status: "pending", createdAt: serverTimestamp() }, o);
await t("a student can submit a UPI payment", () => assertSucceeds(setDoc(doc(STU(), "payments/upi_431234567890"), PAY())));
await t("the same UTR can't be submitted twice", () => assertFails(setDoc(doc(STU(), "payments/upi_431234567890"), PAY())));
await t("payment id must match the UTR", () => assertFails(setDoc(doc(STU(), "payments/upi_431234567899"), PAY({ utr: "431234567891" }))));
await t("UTR must be 12 digits", () => assertFails(setDoc(doc(STU(), "payments/upi_12345"), PAY({ utr: "12345" }))));
await t("“Swimmer Development Fund” head is accepted", () => assertSucceeds(setDoc(doc(STU(), "payments/upi_431234567911"), PAY({ utr: "431234567911", purpose: "Swimmer Development Fund", items: { "Swimmer Development Fund": 200 }, amount: 200 }))));
await t("unknown fee head is refused", () => assertFails(setDoc(doc(STU(), "payments/upi_431234567892"), PAY({ utr: "431234567892", items: { Bonus: 5 } }))));
await t("a student can't mark a payment as verified", () => assertFails(setDoc(doc(STU(), "payments/upi_431234567893"), PAY({ utr: "431234567893", status: "verified" }))));
await t("a student can't verify their own payment later", () => assertFails(updateDoc(doc(STU(), "payments/upi_431234567890"), { status: "verified" })));
await t("someone else can't read the payment", () => assertFails(getDoc(doc(X(), "payments/upi_431234567890"))));
await t("admin can verify a payment", () => assertSucceeds(updateDoc(doc(ADM(), "payments/upi_431234567890"), { status: "verified", billNo: 366 })));

// ---------- attendance (fixed QR, 20 m, today, holidays, switch)
const ATT = (o = {}) => Object.assign({ uid: "stu1", name: "AARAV DAS", studentId: "DSF-2026-0001", program: "Novice Training", batch: "Morning 6:00 AM", day: TODAY, code: "abcdefghjkmnpqrstu", at: serverTimestamp(), lat: 22.72586, lng: 88.47626, acc: 6, method: "qr" }, o);
await t("check-in 50 m away is refused", () => assertFails(setDoc(doc(STU(), "attendance/stu1_" + TODAY), ATT({ lat: 22.7263 }))));
await t("check-in with a wrong QR code is refused", () => assertFails(setDoc(doc(STU(), "attendance/stu1_" + TODAY), ATT({ code: "wrongwrongwrongwrong" }))));
await t("check-in for another day is refused", () => assertFails(setDoc(doc(STU(), "attendance/stu1_" + YEST), ATT({ day: YEST }))));
await t("check-in is refused while QR check-in is switched off", async () => {
  await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), "settings/portal"), { checkinOpen: false }));
  await assertFails(setDoc(doc(STU(), "attendance/stu1_" + TODAY), ATT()));
  await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), "settings/portal"), { checkinOpen: true }));
});
await t("check-in is refused on a pool holiday", async () => {
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "public/site"), { holidayDates: [TODAY], holidays: [TODAY + " Test"] }));
  await assertFails(setDoc(doc(STU(), "attendance/stu1_" + TODAY), ATT()));
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "public/site"), { holidayDates: [], holidays: [] }));
});
await t("an inactive student can't check in", () => assertFails(setDoc(doc(OLD(), "attendance/old1_" + TODAY), ATT({ uid: "old1" }))));
await t("an active student within 20 m checks in", () => assertSucceeds(setDoc(doc(STU(), "attendance/stu1_" + TODAY), ATT())));
await t("a second check-in the same day is refused", () => assertFails(setDoc(doc(STU(), "attendance/stu1_" + TODAY), ATT())));
await t("a trainer can mark a student present by hand", () => assertSucceeds(setDoc(doc(TRN(), "attendance/old1_" + TODAY), { uid: "old1", name: "OLD", studentId: "", program: "", batch: "", day: TODAY, at: serverTimestamp(), method: "manual", markedBy: "coach@gmail.com" })));
await t("a trainer can't mark attendance in someone else's name", () => assertFails(setDoc(doc(TRN(), "attendance/x_" + TODAY), { uid: "x", name: "X", studentId: "", program: "", batch: "", day: TODAY, at: serverTimestamp(), method: "manual", markedBy: "admin@gmail.com" })));
await t("students can't read the QR code", () => assertFails(getDoc(doc(STU(), "kiosk/current"))));
await t("trainers can't replace the QR code", () => assertFails(setDoc(doc(TRN(), "kiosk/current"), { code: "zzzzzzzzzzzzzzzzzz", at: serverTimestamp() })));
await t("admin can replace the QR code", () => assertSucceeds(setDoc(doc(ADM(), "kiosk/current"), { code: "zzzzzzzzzzzzzzzzzz", at: serverTimestamp(), by: "admin@gmail.com" })));

// ---------- messages, meetings, RSVP
await t("a student reads messages for all students", () => assertSucceeds(getDocs(query(collection(STU(), "messages"), where("audience", "in", ["students", "everyone"])))));
await t("a student reads messages for their batch", () => assertSucceeds(getDocs(query(collection(STU(), "messages"), where("audience", "==", "batch"), where("batch", "==", "Morning 6:00 AM")))));
await t("a student can't read another batch's messages", () => assertFails(getDocs(query(collection(STU(), "messages"), where("audience", "==", "batch"), where("batch", "==", "Night 8:00 PM")))));
await t("a student reads their own reminders", () => assertSucceeds(getDocs(query(collection(STU(), "messages"), where("audience", "==", "student"), where("uid", "==", "stu1")))));
await t("a student can't read someone else's reminders", () => assertFails(getDoc(doc(STU(), "messages/m_you"))));
await t("a student can't read staff messages", () => assertFails(getDoc(doc(STU(), "messages/m_staff"))));
await t("a stranger can't read student messages", () => assertFails(getDoc(doc(X(), "messages/m_all"))));
await t("admin can call a parents' meeting", () => assertSucceeds(addDoc(collection(ADM(), "messages"), { kind: "parents_meeting", audience: "students", title: "Parents meeting", body: "Annual meet", meetDate: TODAY, meetTime: "10:00", place: "Pool", by: "admin@gmail.com", at: serverTimestamp() })));
await t("a meeting link must be https", () => assertFails(addDoc(collection(ADM(), "messages"), { kind: "parents_meeting", audience: "students", title: "Parents meeting", link: "javascript:alert(1)", by: "admin@gmail.com", at: serverTimestamp() })));
await t("a trainer can't call a trainers' meeting", () => assertFails(addDoc(collection(TRN(), "messages"), { kind: "trainers_meeting", audience: "staff", title: "Meeting", by: "coach@gmail.com", at: serverTimestamp() })));
await t("nobody can send in someone else's name", () => assertFails(addDoc(collection(TRN(), "messages"), { kind: "message", audience: "students", title: "Hello", by: "admin@gmail.com", at: serverTimestamp() })));
await t("students can't send messages", () => assertFails(addDoc(collection(STU(), "messages"), { kind: "message", audience: "students", title: "Hello", by: "kid@gmail.com", at: serverTimestamp() })));
await t("messages can't be edited afterwards", () => assertFails(updateDoc(doc(ADM(), "messages/m_all"), { title: "Changed" })));
await t("a student can reply to a meeting", () => assertSucceeds(setDoc(doc(STU(), "messages/m_all/rsvp/stu1"), { name: "AARAV DAS", studentId: "DSF-2026-0001", answer: "yes", at: serverTimestamp() })));
await t("a student can't reply for someone else", () => assertFails(setDoc(doc(STU(), "messages/m_all/rsvp/old1"), { name: "X", studentId: "", answer: "no", at: serverTimestamp() })));
await t("staff can see the replies", () => assertSucceeds(getDocs(collection(ADM(), "messages/m_all/rsvp"))));

// ---------- settings, sessions, website, autopilot, audit
await t("settings values are validated", () => assertFails(setDoc(doc(ADM(), "settings/portal"), { staffIdleMin: 999 }, { merge: true })));
await t("Autopilot settings are validated", () => assertFails(setDoc(doc(ADM(), "settings/autopilot"), { feeDay: 31 })));
await t("admin can save Autopilot settings", () => assertSucceeds(setDoc(doc(ADM(), "settings/autopilot"), { enabled: true, feeDay: 5, graceDays: 7, proofDays: 30 })));
await t("trainers can't change settings", () => assertFails(setDoc(doc(TRN(), "settings/fees"), { admission: 1 })));
await t("students can read fees", () => assertSucceeds(getDoc(doc(STU(), "settings/portal"))));
await t("anyone can read the public website info", () => assertSucceeds(getDoc(doc(ANON(), "public/site"))));
await t("website info refuses unsafe links", () => assertFails(setDoc(doc(ADM(), "public/site"), { bannerLink: "https://evil.example" }, { merge: true })));
await t("visitors can't change the website info", () => assertFails(setDoc(doc(ANON(), "public/site"), { banner: "hacked" })));
await t("admin can open a session", () => assertSucceeds(setDoc(doc(ADM(), "sessions/S2026-12"), { name: "Session 2027", start: "2026-12-01", months: 6, end: "2027-05-31", status: "open" })));
await t("trainers can't open a session", () => assertFails(setDoc(doc(TRN(), "sessions/S2027-01"), { name: "X", start: "2027-01-01", months: 6, end: "2027-06-30", status: "open" })));
await t("only admins see Autopilot status", async () => { await assertSucceeds(getDoc(doc(ADM(), "autopilot/status"))); await assertFails(getDoc(doc(TRN(), "autopilot/status"))); });
await t("nobody can fake Autopilot status from a browser", () => assertFails(setDoc(doc(ADM(), "autopilot/status"), { ok: true })));
await t("staff can add to the activity log in their own name", () => assertSucceeds(addDoc(collection(TRN(), "audit"), { at: serverTimestamp(), by: "coach@gmail.com", action: "Signed in", target: "", detail: "" })));
await t("the activity log can't be forged", () => assertFails(addDoc(collection(TRN(), "audit"), { at: serverTimestamp(), by: "admin@gmail.com", action: "x", target: "", detail: "" })));
await t("the activity log can't be edited or deleted", async () => { await assertFails(updateDoc(doc(ADM(), "audit/a1"), { action: "y" })); await assertFails(deleteDoc(doc(ADM(), "audit/a1"))); });
await t("trainers can't read the activity log", () => assertFails(getDocs(collection(TRN(), "audit"))));

// ---------- staff, certificates, notices, misc
await t("an admin can't demote themself", () => assertFails(updateDoc(doc(ADM(), "staff/admin@gmail.com"), { role: "trainer" })));
await t("admin can add a trainer", () => assertSucceeds(setDoc(doc(ADM(), "staff/new@gmail.com"), { name: "New Coach", role: "trainer", active: true })));
await t("a trainer can edit their own name", () => assertSucceeds(updateDoc(doc(TRN(), "staff/coach@gmail.com"), { name: "Coach Sen" })));
await t("a trainer can't make themself admin", () => assertFails(updateDoc(doc(TRN(), "staff/coach@gmail.com"), { role: "admin" })));
await t("unverified email can't act as staff", () => assertFails(getDocs(collection(env.authenticatedContext("adm2", { email: "admin@gmail.com", email_verified: false }).firestore(), "roster"))));
await t("anyone can verify a certificate by number", () => assertSucceeds(getDoc(doc(ANON(), "cert_public/DSF-C-2026-0001-ABCDEF"))));
await t("nobody can list certificates publicly", () => assertFails(getDocs(collection(ANON(), "cert_public"))));
await t("visitors can read notices", () => assertSucceeds(getDocs(collection(ANON(), "notices"))));
await t("trainers can't post when publishing is off", async () => {
  await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), "settings/portal"), { trainersPublish: false }));
  await assertFails(addDoc(collection(TRN(), "notices"), { title: "Hi", text: "x", important: false, by: "coach@gmail.com", createdAt: serverTimestamp() }));
});
await t("unknown collections are closed", () => assertFails(setDoc(doc(ADM(), "hacker/x"), { a: 1 })));

// ---------- applicant's normal steps (must stay inside Firestore's evaluation limits)
await t("an applicant can edit their admission form", async () => {
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "students/app1"), Object.assign(app({ email: "a1@gmail.com" }), { createdAt: new Date(), updatedAt: new Date() })));
  await assertSucceeds(updateDoc(doc(as("app1", "a1@gmail.com"), "students/app1"), { address: "NEW ADDRESS ROAD", batch: "Night 8:00 PM", updatedAt: serverTimestamp() }));
});
await t("an applicant pays the admission fee (payment + status together)", async () => {
  const d = as("app1", "a1@gmail.com");
  const { writeBatch } = await import("firebase/firestore");
  const b = writeBatch(d);
  b.set(doc(d, "payments/upi_431234567800"), { uid: "app1", name: "NEW KID", studentId: "", purpose: "Admission Fees", items: { "Admission Fees": 1500 }, amount: 1500, method: "upi", utr: "431234567800", status: "pending", createdAt: serverTimestamp() });
  b.update(doc(d, "students/app1"), { status: "fee_submitted", updatedAt: serverTimestamp() });
  await assertSucceeds(b.commit());
});
await t("a student can ask for their data to be deleted", () => assertSucceeds(updateDoc(doc(STU(), "students/stu1"), { deleteRequested: true, deleteRequestedAt: serverTimestamp() })));
await t("a student can download their own attendance", () => assertSucceeds(getDocs(query(collection(STU(), "attendance"), where("uid", "==", "stu1")))));
await t("a student can list their own payments", () => assertSucceeds(getDocs(query(collection(STU(), "payments"), where("uid", "==", "stu1")))));

// ---------- audit rules (v3): receipts are never deleted, history is permanent, seals and push tokens
await t("once live, a payment can't be deleted, even by an admin", async () => {
  await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), "settings/portal"), { liveSince: new Date() }));
  await assertFails(deleteDoc(doc(ADM(), "payments/upi_431234567890")));
});
await t("admin can cancel a receipt (void with reason)", () => assertSucceeds(updateDoc(doc(ADM(), "payments/upi_431234567890"), { status: "void", voidReason: "Entered twice", voidBy: "admin@gmail.com", voidAt: serverTimestamp() })));
const HIST = (o = {}) => Object.assign({ at: serverTimestamp(), by: "admin@gmail.com", changes: { status: { from: "verified", to: "void" } }, reason: "Entered twice", version: "3.0.0" }, o);
await t("staff change history can be written in your own name", () => assertSucceeds(setDoc(doc(ADM(), "payments/upi_431234567890/history/h1"), HIST())));
await t("history can't be written in someone else's name", () => assertFails(setDoc(doc(TRN(), "students/stu1/history/h2"), HIST())));
await t("history can't be back-dated", () => assertFails(setDoc(doc(ADM(), "students/stu1/history/h3"), HIST({ at: new Date("2020-01-01") }))));
await t("history can't be edited or deleted", async () => { await assertFails(updateDoc(doc(ADM(), "payments/upi_431234567890/history/h1"), { reason: "x" })); await assertFails(deleteDoc(doc(ADM(), "payments/upi_431234567890/history/h1"))); });
await t("a student's history can't be deleted while the student exists", async () => {
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "students/stu1/history/hx"), { at: new Date(), by: "admin@gmail.com", changes: {}, reason: "", version: "3.0.0" }));
  await assertFails(deleteDoc(doc(ADM(), "students/stu1/history/hx")));
});
await t("students can't read change history", () => assertFails(getDocs(collection(STU(), "payments/upi_431234567890/history"))));
await t("trainers can't read change history", () => assertFails(getDocs(collection(TRN(), "students/stu1/history"))));
await t("students can't write change history", () => assertFails(setDoc(doc(STU(), "students/stu1/history/h4"), HIST({ by: "kid@gmail.com" }))));
await t("nobody can write an audit seal from the browser", () => assertFails(setDoc(doc(ADM(), "audit_seals/" + TODAY), { day: TODAY, hash: "x", count: 1 })));
await t("admin can read audit seals", () => assertSucceeds(getDocs(collection(ADM(), "audit_seals"))));
await t("trainers can't read audit seals", () => assertFails(getDocs(collection(TRN(), "audit_seals"))));
const TOK = (o = {}) => Object.assign({ token: "fcm-token-abc", uid: "stu1", email: "kid@gmail.com", at: serverTimestamp(), ua: "Android Chrome" }, o);
await t("a student can turn on phone notifications", () => assertSucceeds(setDoc(doc(STU(), "pushTokens/tokhash1"), TOK())));
await t("a device can't be registered for someone else", () => assertFails(setDoc(doc(X(), "pushTokens/tokhash2"), TOK())));
await t("someone else can't take over a registered device", () => assertFails(setDoc(doc(X(), "pushTokens/tokhash1"), TOK({ uid: "x", email: "x@gmail.com" }))));
await t("someone else can't read a device token", () => assertFails(getDoc(doc(X(), "pushTokens/tokhash1"))));
await t("a device sign-up records which web address it came from", () => assertSucceeds(setDoc(doc(STU(), "pushTokens/tokhash4"), TOK({ origin: "https://dreamerswimmingfoundation.org" }))));
await t("the web address must be short text", () => assertFails(setDoc(doc(STU(), "pushTokens/tokhash5"), TOK({ origin: "x".repeat(200) }))));
await t("extra fields in a device token are refused", () => assertFails(setDoc(doc(STU(), "pushTokens/tokhash3"), TOK({ role: "admin" }))));
await t("admin can see registered devices", () => assertSucceeds(getDoc(doc(ADM(), "pushTokens/tokhash1"))));
await t("Autopilot settings accept the new switches", () => assertSucceeds(setDoc(doc(ADM(), "settings/autopilot"), { enabled: true, dataHealth: true, autoFix: true, sealLog: true, absenceAlerts: true, absenceDays: 10, staleApplications: true, weeklyReport: true, monthlyReport: true, push: true })));
await t("absence days must be sensible", () => assertFails(setDoc(doc(ADM(), "settings/autopilot"), { enabled: true, absenceDays: 1 })));

// ---------- v3.1: clearing past sessions, monthly subscription switch, AI settings
await t("an open session can't be deleted", () => assertFails(deleteDoc(doc(ADM(), "sessions/S2026-12"))));
await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "sessions/S2025-01"), { name: "Session 2025", start: "2025-03-01", months: 6, end: "2025-08-31", status: "closed" }));
await t("trainers can't clear past sessions", () => assertFails(deleteDoc(doc(TRN(), "sessions/S2025-01"))));
await t("admin can clear a closed session", () => assertSucceeds(deleteDoc(doc(ADM(), "sessions/S2025-01"))));
await t("monthly subscription switch saves", () => assertSucceeds(setDoc(doc(ADM(), "settings/portal"), { monthlySub: false }, { merge: true })));
await t("monthly subscription switch must be yes/no", () => assertFails(setDoc(doc(ADM(), "settings/portal"), { monthlySub: "maybe" }, { merge: true })));
await t("AI settings save", () => assertSucceeds(setDoc(doc(ADM(), "settings/autopilot"), { enabled: true, ai: true, aiLanguage: "bn", trendAlerts: true })));
await t("AI language must be a known one", () => assertFails(setDoc(doc(ADM(), "settings/autopilot"), { enabled: true, aiLanguage: "fr" })));

// ---------- v3.3: packages, driving licence, office charges, staff profiles and letters
const app2 = (o = {}) => { const a = app(Object.assign({ email: "p3@gmail.com", package: "3 days a week", batch: "Tue · Thu · Sat — Morning 7:20 AM" }, o)); delete a.resi; return a; };
await t("an application with a package, a custom batch and no Resi No. is accepted", () => assertSucceeds(setDoc(doc(as("p3", "p3@gmail.com"), "students/p3"), app2())));
await t("driving licence is accepted as age proof", () => assertSucceeds(setDoc(doc(as("p4", "p4@gmail.com"), "students/p4"), app2({ email: "p4@gmail.com", proofType: "Driving licence" }))));
await t("a driving licence can be uploaded", () => assertSucceeds(setDoc(doc(as("p4", "p4@gmail.com"), "proofs/p4"), Object.assign({}, PROOF, { type: "Driving licence" }))));
await t("a package name can't be huge", () => assertFails(setDoc(doc(as("p5", "p5@gmail.com"), "students/p5"), app2({ email: "p5@gmail.com", package: "x".repeat(41) }))));
await t("re-admission can choose a package", async () => {
  await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), "students/old1"), { status: "inactive" }));
  await assertSucceeds(updateDoc(doc(OLD(), "students/old1"), { status: "readmit", readmitProgram: "Advance Training", readmitPackage: "5 days a week", readmitBatch: "Night 8:00 PM", readmitAt: serverTimestamp(), consent: true, updatedAt: serverTimestamp() }));
});
const CASH = (o = {}) => { const x = PAY(Object.assign({ method: "cash" }, o)); delete x.utr; return x; };
const CHG = (o = {}) => Object.assign({ uid: "stu1", name: "AARAV DAS", studentId: "DSF-2026-0001", items: { "ID Card Re-issue Charge": 50 }, amount: 50, note: "Lost card", status: "due", by: "admin@gmail.com", at: serverTimestamp() }, o);
await t("admin can raise a due (ID card re-issue)", () => assertSucceeds(setDoc(doc(ADM(), "charges/c1"), CHG())));
await t("a due can't be raised in someone else's name", () => assertFails(setDoc(doc(ADM(), "charges/c2"), CHG({ by: "coach@gmail.com" }))));
await t("trainers can't raise dues", () => assertFails(setDoc(doc(TRN(), "charges/c3"), CHG({ by: "coach@gmail.com" }))));
await t("a due needs a known fee head", () => assertFails(setDoc(doc(ADM(), "charges/c4"), CHG({ items: { Party: 50 } }))));
await t("a student can see their own dues", () => assertSucceeds(getDocs(query(collection(STU(), "charges"), where("uid", "==", "stu1")))));
await t("a student can't see someone else's dues", () => assertFails(getDoc(doc(X(), "charges/c1"))));
await t("a student can't waive their own due", () => assertFails(updateDoc(doc(STU(), "charges/c1"), { status: "waived" })));
await t("a student pays a due with the new fee heads", () => assertSucceeds(setDoc(doc(STU(), "payments/upi_431234567877"), PAY({ utr: "431234567877", purpose: "ID Card Re-issue Charge", items: { "ID Card Re-issue Charge": 50 }, amount: 50, chargeId: "c1" }))));
await t("a student can't pretend the office recorded a payment", () => assertFails(setDoc(doc(STU(), "payments/upi_431234567878"), PAY({ utr: "431234567878", recordedBy: "admin@gmail.com" }))));
await t("admin records a cash payment at the office", () => assertSucceeds(setDoc(doc(ADM(), "payments/cash1"), CASH({ purpose: "Annual Meet", items: { "Annual Meet": 300, "Certificate Issue Charge": 100 }, amount: 400, recordedBy: "admin@gmail.com" }))));
await t("an office payment must be for a real student", () => assertFails(setDoc(doc(ADM(), "payments/cash2"), CASH({ uid: "nobody", recordedBy: "admin@gmail.com" }))));
await t("trainers can't record payments", () => assertFails(setDoc(doc(TRN(), "payments/cash3"), CASH({ recordedBy: "coach@gmail.com" }))));
await t("admin marks a due paid", () => assertSucceeds(updateDoc(doc(ADM(), "charges/c1"), { status: "paid", paymentId: "cash1", paidAt: serverTimestamp() })));
await t("a due's amount can't be changed afterwards", () => assertFails(updateDoc(doc(ADM(), "charges/c1"), { amount: 5 })));
await t("admin adds staff with designation, joining date and photo", () => assertSucceeds(setDoc(doc(ADM(), "staff/new.coach@gmail.com"), { name: "New Coach", phone: "9830011111", speciality: "Beginners", role: "trainer", active: true, email: "new.coach@gmail.com", staffNo: "DSF-ST-003", designation: "Swimming Trainer", joinDate: "2026-12-08", photo: PHOTO, createdAt: serverTimestamp() })));
await t("staff fields outside the list are refused", () => assertFails(setDoc(doc(ADM(), "staff/x.coach@gmail.com"), { name: "X Coach", role: "trainer", active: true, salary: 9000 })));
const PRIV = { dob: "1990-05-01", guardian: "S. Das", qualification: "NIS", experience: "4 years", salary: 12000, blood: "B+", address: "Barasat", updatedAt: serverTimestamp() };
await t("admin saves a staff private profile", () => assertSucceeds(setDoc(doc(ADM(), "staff_private/new.coach@gmail.com"), PRIV)));
await t("trainers can't read another staff member's private profile", () => assertFails(getDoc(doc(TRN(), "staff_private/new.coach@gmail.com"))));
await t("staff can read their own private profile", () => assertSucceeds(getDoc(doc(as("nc", "new.coach@gmail.com"), "staff_private/new.coach@gmail.com"))));
await t("salary must be a whole number", () => assertFails(setDoc(doc(ADM(), "staff_private/new.coach@gmail.com"), Object.assign({}, PRIV, { salary: "lots" }))));
const CV = { mime: "application/pdf", name: "cv.pdf", data: "data:application/pdf;base64," + "C".repeat(500), at: serverTimestamp(), by: "admin@gmail.com" };
await t("admin uploads a staff CV", () => assertSucceeds(setDoc(doc(ADM(), "staff_cv/new.coach@gmail.com"), CV)));
await t("a CV must be a PDF or photo", () => assertFails(setDoc(doc(ADM(), "staff_cv/new.coach@gmail.com"), Object.assign({}, CV, { mime: "text/html", data: "data:text/html;base64,AAAA" }))));
await t("trainers can't read someone else's CV", () => assertFails(getDoc(doc(TRN(), "staff_cv/new.coach@gmail.com"))));
const LET = { mail: "new.coach@gmail.com", name: "New Coach", kind: "joining", ref: "DSF/HR/2026/001", date: TODAY, data: { designation: "Swimming Trainer", join: "2026-12-08", salary: "12000" }, by: "admin@gmail.com", at: serverTimestamp() };
await t("admin issues a joining letter", () => assertSucceeds(setDoc(doc(ADM(), "staff_letters/l1"), LET)));
await t("issued letters can't be edited or deleted", async () => { await assertFails(updateDoc(doc(ADM(), "staff_letters/l1"), { ref: "X" })); await assertFails(deleteDoc(doc(ADM(), "staff_letters/l1"))); });
await t("trainers can't issue letters", () => assertFails(setDoc(doc(TRN(), "staff_letters/l2"), Object.assign({}, LET, { by: "coach@gmail.com" }))));
await t("a letter must be a known kind", () => assertFails(setDoc(doc(ADM(), "staff_letters/l3"), Object.assign({}, LET, { kind: "termination" }))));

// ---------- v3.4: batches, batch requests, trainer attendance, test payments
await t("the go-live date can't be removed", () => assertFails(setDoc(doc(ADM(), "settings/portal"), { admissionsOpen: true })));
await t("the go-live date can't be changed", () => assertFails(updateDoc(doc(ADM(), "settings/portal"), { liveSince: serverTimestamp() })));
await t("other portal settings still save after going live", () => assertSucceeds(setDoc(doc(ADM(), "settings/portal"), { admissionsOpen: true }, { merge: true })));
await t("before going live, test payments can be deleted", async () => {
  await env.withSecurityRulesDisabled(async (c) => { const d = c.firestore(); await setDoc(doc(d, "settings/portal"), { admissionsOpen: true, checkinOpen: true, trainersPublish: true }); await setDoc(doc(d, "payments/test1"), { uid: "stu1", amount: 5000, status: "pending" }); await setDoc(doc(d, "payments/test1/history/h1"), { at: new Date(), by: "admin@gmail.com" }); });
  await assertFails(deleteDoc(doc(ADM(), "payments/test1/history/h1")));   // history only after its payment is gone
  await assertSucceeds(deleteDoc(doc(ADM(), "payments/test1")));
  await assertSucceeds(deleteDoc(doc(ADM(), "payments/test1/history/h1")));
});
await t("trainers can't delete test payments", async () => { await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "payments/test2"), { uid: "stu1", amount: 1, status: "pending" })); await assertFails(deleteDoc(doc(TRN(), "payments/test2"))); });
await t("admin can go live", () => assertSucceeds(setDoc(doc(ADM(), "settings/portal"), { liveSince: serverTimestamp() }, { merge: true })));
await t("after going live, test payments can't be deleted", () => assertFails(deleteDoc(doc(ADM(), "payments/test2"))));
await t("admin saves batches with limits and trainers", () => assertSucceeds(setDoc(doc(ADM(), "settings/batches"), { list: [{ name: "Morning 6:00 AM", cap: 20, trainers: ["coach@gmail.com"] }], by: "admin@gmail.com", at: serverTimestamp() })));
await t("trainers can't change batches", () => assertFails(setDoc(doc(TRN(), "settings/batches"), { list: [] })));
await t("students can read the batch list", () => assertSucceeds(getDoc(doc(STU(), "settings/batches"))));
await t("an active student can ask to change batch", () => assertSucceeds(updateDoc(doc(STU(), "students/stu1"), { batchReq: "Night 8:00 PM", batchReqNote: "school", batchReqAt: serverTimestamp(), updatedAt: serverTimestamp() })));
await t("a student can't move themself to another batch", () => assertFails(updateDoc(doc(STU(), "students/stu1"), { batch: "Night 8:00 PM", batchReq: "", batchReqAt: serverTimestamp(), updatedAt: serverTimestamp() })));
await t("an applicant can't use the batch request", () => assertFails(updateDoc(doc(OLD(), "students/old1"), { batchReq: "Night 8:00 PM", batchReqAt: serverTimestamp(), updatedAt: serverTimestamp() })));
await env.withSecurityRulesDisabled(async (c) => { const d = c.firestore(); await setDoc(doc(d, "kiosk/current"), { code: "abcdefghjkmnpqrstu", at: new Date() }); await updateDoc(doc(d, "settings/portal"), { checkinOpen: true }); await updateDoc(doc(d, "public/site"), { holidayDates: [] }).catch(() => {}); });
const SATT = (o = {}) => Object.assign({ mail: "coach@gmail.com", name: "Coach", day: TODAY, code: "abcdefghjkmnpqrstu", at: serverTimestamp(), lat: 22.72586, lng: 88.47626, acc: 6, method: "qr" }, o);
await t("a trainer checks in with the QR at the pool", () => assertSucceeds(setDoc(doc(TRN(), "staff_attendance/coach@gmail.com_" + TODAY), SATT())));
await t("a trainer can see their own check-in", () => assertSucceeds(getDoc(doc(TRN(), "staff_attendance/coach@gmail.com_" + TODAY))));
await t("a trainer can list their own attendance", () => assertSucceeds(getDocs(query(collection(TRN(), "staff_attendance"), where("mail", "==", "coach@gmail.com")))));
await t("a trainer can't list everyone's attendance", () => assertFails(getDocs(collection(TRN(), "staff_attendance"))));
await t("a trainer can't check in 50 m away", () => assertFails(setDoc(doc(TRN(), "staff_attendance/coach@gmail.com_" + YEST), SATT({ day: YEST, lat: 22.7263 }))));
await t("a trainer can't check in for someone else", () => assertFails(setDoc(doc(TRN(), "staff_attendance/admin@gmail.com_" + TODAY), SATT({ mail: "admin@gmail.com" }))));
await t("a trainer can't check in with a wrong code", () => assertFails(setDoc(doc(as("t2", "coach@gmail.com"), "staff_attendance/coach@gmail.com_" + YEST), SATT({ day: YEST, code: "wrongwrongwrongwr" }))));
await t("students can't use staff check-in", () => assertFails(setDoc(doc(STU(), "staff_attendance/kid@gmail.com_" + TODAY), SATT({ mail: "kid@gmail.com" }))));
await t("admin marks a trainer present by hand", () => assertSucceeds(setDoc(doc(ADM(), "staff_attendance/coach@gmail.com_" + YEST), { mail: "coach@gmail.com", name: "Coach", day: YEST, at: serverTimestamp(), method: "manual", markedBy: "admin@gmail.com" })));
await t("…but not for a future day", () => { const tm = istDay(new Date(Date.now() + 2 * 86400000)); return assertFails(setDoc(doc(ADM(), "staff_attendance/coach@gmail.com_" + tm), { mail: "coach@gmail.com", name: "Coach", day: tm, at: serverTimestamp(), method: "manual", markedBy: "admin@gmail.com" })); });
await t("trainers can't mark themselves by hand", () => assertFails(setDoc(doc(TRN(), "staff_attendance/coach@gmail.com_" + YEST + "x"), { mail: "coach@gmail.com", name: "Coach", day: YEST, at: serverTimestamp(), method: "manual", markedBy: "coach@gmail.com" })));
await t("admin can read all trainer attendance", () => assertSucceeds(getDocs(collection(ADM(), "staff_attendance"))));

// ---------- v4.0: swimming progress (skills) ----------
const SK = (o = {}) => Object.assign({ done: { "nv-face": TODAY, "nv-breath": TODAY }, by: "coach@gmail.com", at: serverTimestamp() }, o);
await t("a trainer ticks a student's skills", () => assertSucceeds(setDoc(doc(TRN(), "skills/stu1"), SK())));
await t("…and the student can see their progress", () => assertSucceeds(getDoc(doc(STU(), "skills/stu1"))));
await t("another student can't see it", () => assertFails(getDoc(doc(X(), "skills/stu1"))));
await t("a student can't tick their own skills", () => assertFails(setDoc(doc(STU(), "skills/stu1"), SK({ by: "kid@gmail.com" }))));
await t("skills must be signed by the staff member who saves them", () => assertFails(setDoc(doc(TRN(), "skills/stu1"), SK({ by: "admin@gmail.com" }))));
await t("skills can't carry other fields", () => assertFails(setDoc(doc(TRN(), "skills/stu1"), SK({ phone: "9830012345" }))));
await t("skills can only be saved for a real student", () => assertFails(setDoc(doc(ADM(), "skills/nobody"), SK({ by: "admin@gmail.com" }))));
await t("staff can list everyone's progress", () => assertSucceeds(getDocs(collection(TRN(), "skills"))));
await t("trainers can't delete progress", () => assertFails(deleteDoc(doc(TRN(), "skills/stu1"))));
await t("admin can delete progress (erasing a student)", () => assertSucceeds(deleteDoc(doc(ADM(), "skills/stu1"))));

// ---------- v4.0: free places and trial class bookings ----------
const TRIAL = (o = {}) => Object.assign({ name: "Rohan Sen", age: 9, phone: "9830012399", batch: "Morning 6:00 AM", day: TODAY, level: "new", note: "", email: "x@gmail.com", lang: "bn",
  status: "requested", createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, o);
await t("anyone can read the free places", () => assertSucceeds(getDoc(doc(ANON(), "public/seats"))));
await t("admin publishes free places", () => assertSucceeds(setDoc(doc(ADM(), "public/seats"), { list: [{ name: "Morning 6:00 AM", cap: 20, taken: 12 }], open: true, updatedAt: serverTimestamp() })));
await t("trainers can't publish free places", () => assertFails(setDoc(doc(TRN(), "public/seats"), { list: [], open: true, updatedAt: serverTimestamp() })));
await t("free places can't carry names", () => assertFails(setDoc(doc(ADM(), "public/seats"), { list: [], open: true, names: ["AARAV"], updatedAt: serverTimestamp() })));
await t("a signed-in visitor books a trial class", () => assertSucceeds(setDoc(doc(X(), "trials/x"), TRIAL())));
await t("…and can read their own booking", () => assertSucceeds(getDoc(doc(X(), "trials/x"))));
await t("nobody else can read a booking", () => assertFails(getDoc(doc(STU(), "trials/x"))));
await t("trainers can't read bookings (phone numbers)", () => assertFails(getDoc(doc(TRN(), "trials/x"))));
await t("visitors can't book for another account", () => assertFails(setDoc(doc(X(), "trials/someone"), TRIAL())));
await t("signed-out visitors can't book", () => assertFails(setDoc(doc(ANON(), "trials/anon"), TRIAL())));
await t("a booking can't start as confirmed", () => assertFails(setDoc(doc(as("y", "y@gmail.com"), "trials/y"), TRIAL({ status: "confirmed" }))));
await t("a booking needs a valid phone", () => assertFails(setDoc(doc(as("y", "y@gmail.com"), "trials/y"), TRIAL({ phone: "12345" }))));
await t("a booking needs age 5 or more", () => assertFails(setDoc(doc(as("y", "y@gmail.com"), "trials/y"), TRIAL({ age: 3 }))));
await t("the visitor can change the date of a request", () => assertSucceeds(updateDoc(doc(X(), "trials/x"), { day: YEST, updatedAt: serverTimestamp() })));
await t("the visitor can't confirm their own booking", () => assertFails(updateDoc(doc(X(), "trials/x"), { status: "confirmed", updatedAt: serverTimestamp() })));
await t("admin lists bookings", () => assertSucceeds(getDocs(collection(ADM(), "trials"))));
await t("admin confirms a booking", () => assertSucceeds(updateDoc(doc(ADM(), "trials/x"), { status: "confirmed", staffNote: "See you at 5:50", by: "admin@gmail.com", updatedAt: serverTimestamp() })));
await t("admin can't change the visitor's details", () => assertFails(updateDoc(doc(ADM(), "trials/x"), { phone: "9830000000", by: "admin@gmail.com", updatedAt: serverTimestamp() })));
await t("after confirmation the visitor can't change it", () => assertFails(updateDoc(doc(X(), "trials/x"), { day: TODAY, updatedAt: serverTimestamp() })));
await t("the visitor can cancel (delete) their booking", () => assertSucceeds(deleteDoc(doc(X(), "trials/x"))));
await t("bookings are refused while the office has closed them", async () => {
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "public/seats"), { list: [], open: false, updatedAt: new Date() }));
  await assertFails(setDoc(doc(X(), "trials/x"), TRIAL()));
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "public/seats"), { list: [], open: true, updatedAt: new Date() }));
});

await t("the portal can see that the current rules are published", () => assertSucceeds(getDoc(doc(ADM(), "rulescheck/v4-0"))));
await t("an old rules version check is refused", () => assertFails(getDoc(doc(ADM(), "rulescheck/v3-5"))));

await env.cleanup();
const fails = results.filter((r) => r[0] === "FAIL");
const out = results.map((r) => r.join("  ")).join("\n") + `\n\nRULES: ${results.length - fails.length} passed, ${fails.length} failed\n`;
console.log(out);
import("node:fs").then((fs) => { fs.appendFileSync("test-results.txt", out); process.exit(fails.length ? 1 : 0); });
