# Dreamer Swimming Foundation — website

Plain HTML/CSS/JS on GitHub Pages, with a student and staff portal on Google Firebase.

## Pages
| Page | Who | What |
|---|---|---|
| `index.html`, `admission.html`, `fees.html`, `notices.html`, `magazine.html`, `privacy.html` | Everyone | Public site |
| `student.html` | Students / parents | Google sign-in → apply → pay admission fee → (after approval) ID card, attendance, notices, certificates, fees, my data |
| `admin.html` | Staff | Administrators: applications, payments, students, attendance + check-in QR, certificates, trainers, notices, settings. Trainers: attendance + check-in QR, notices |
| `attend.html` | Students | Opened by scanning the check-in QR at the pool |
| `verify.html` | Everyone | Check a certificate number |

## Files you edit
- `config.js` — Firebase keys, UPI ID, `portalReady`, magazine photos.
- `firestore.rules` — paste into Firebase (step 5). Don't edit it unless you know Firestore rules.

---

## One-time Firebase setup (about 20 minutes, free Spark plan)

> **Use a separate Firebase project for the swimming foundation.** Don't use the BDSF project:
> the rules below replace the whole ruleset and would break the BDSF app. A separate project
> also keeps swimmers' personal data apart from another organisation's data.

1. **Create the project** at https://console.firebase.google.com → **Add project** (for example `dreamer-swimming`). Google Analytics is not needed.
2. **Turn on Google sign-in**: Build → **Authentication** → Get started → Sign-in method → **Google** → Enable → Save.
   Don't enable Email/Password.
3. **Allow the website address**: Authentication → **Settings** → **Authorized domains** → Add domain → `dreamerswimmingfoundation.org`, `www.dreamerswimmingfoundation.org` and `dreamerswimmingfoundation.github.io`.
4. **Create the database**: Build → **Firestore Database** → Create database → **production mode** → location `asia-south1 (Mumbai)`.
5. **Publish the rules**: Firestore → **Rules** tab → delete everything there → paste the whole of `firestore.rules` → **Publish**.
6. **Make yourself the first administrator**: Firestore → **Data** → Start collection `staff` →
   Document ID = **your Gmail address in lowercase** (e.g. `yourname@gmail.com`) → fields:
   - `name` (string): your name
   - `role` (string): `admin`
   - `active` (boolean): `true`
7. **Get the web keys**: Project settings (gear) → General → Your apps → **Web** (`</>`) → register app (no hosting) →
   copy `apiKey` and `projectId`.
8. **Edit `config.js`** and upload it:
   ```js
   firebase: { apiKey: "AIza…", projectId: "dreamer-swimming" },
   portalReady: true,
   ```
   Until `portalReady` is `true`, the portal pages only say "Online accounts are opening soon"
   and collect no data.
9. **Sign in** at `admin.html` with that Gmail. Then:
   - **Settings**: enter the admission and monthly fees.
   - **Trainers**: add each trainer's Gmail address.
10. **Restrict the API key** (recommended): Google Cloud Console → APIs & Services → Credentials →
    "Browser key (auto created by Firebase)" → Application restrictions → **Websites** → add **both**:
    - `https://dreamerswimmingfoundation.org/*`
    - `https://www.dreamerswimmingfoundation.org/*`
    - `https://dreamerswimmingfoundation.github.io/*`
    - `https://YOUR-PROJECT-ID.firebaseapp.com/*` (Google sign-in runs on this page)

    Then Save and wait about 5 minutes. If the firebaseapp.com line is missing, the sign-in pop-up says
    "The requested action is invalid".

### If sign-in shows "The requested action is invalid"
Check these in order:
1. API key website restrictions include `https://YOUR-PROJECT-ID.firebaseapp.com/*` (step 10).
2. Authentication → Sign-in method → **Google** is **Enabled**, and a **support email** is selected.
3. The `apiKey` and `projectId` in `config.js` come from the **same** project (Project settings → General).

### Quick test after setup
- Open `student.html` in a private window, sign in with a different Gmail, apply, and submit a test fee.
- In `admin.html` → Applications, approve it. The student now sees the ID card.
- Attendance → **Open check-in QR**, scan it with the student's phone at the pool → "You're checked in".
- In the Firebase console **Rules Playground** (Firestore → Rules → Rules Playground), confirm these are **denied**:
  - `get /students/<another uid>` signed in as a different user
  - `get /students/<uid>` signed in as a trainer
  - `create /attendance/<uid>_<date>` with a wrong `code`
- Then delete the test student from admin.html → Students → open → Delete all data.

## Daily use: payments and attendance

**UPI payments.** Students enter the 12-digit UTR (Google Pay "UPI transaction ID", PhonePe "UTR", Paytm "UPI Ref No") and can attach a screenshot. Each UPI payment is stored under its UTR, so the same UTR can never be submitted twice. In **Staff portal → Payments**, paste your bank's credit SMS or statement lines into *Match with your bank statement*: every matching payment is highlighted and can be verified in one click. You can also search by name or UTR, tick several payments and use *Verify selected*. An *Expected ₹…* badge warns when an amount differs from the fee in Settings.

**Attendance.** Only the Staff portal shows the check-in QR (Attendance → *Show check-in QR*; it changes every 30 seconds). Students open their Student portal and tap **Scan QR to mark present**; the camera opens inside the portal, and the check-in only counts at the pool. Students see a full history (date, day, time, batch, arrival, method). Staff see each day's list and, under *Student attendance history*, every session of any student with CSV export.

**Separate logins.** A staff Gmail can't sign in to the Student portal and a student can't sign in to the Staff portal. After signing in, the website hides the other portal's login links on that device.

**After updating the website, re-publish `firestore.rules`** (Firebase console → Firestore Database → Rules → paste → Publish). The new rules enforce the 12-digit UTR, one payment per UTR, and the optional screenshot.

## Admission form, receipts and the attendance QR

- **Admission form** has the same fields as the printed BDSF form, plus an age proof (Aadhaar card, birth certificate, voter card or driving licence, as a photo or a PDF up to 700 KB). Swimmers must be 5 or older; the database enforces this too. Students and admins can download the filled form as a PDF in the same layout as the paper form. Admins see the age proof in **Applications** and can delete it after checking (privacy).
- **Receipts**: payments use the bill-book heads (Admission Fees, Subscription, Development Fund, Donation, Swimmer Development Fund, Annual Meet, Service Charge). Verifying a payment gives it the next bill number and the student can download the receipt in the bill-book layout. Set **Settings → Next bill number** once to continue from the paper book.
- **Attendance QR**: Staff portal → Attendance → **Create check-in QR** (once), then stand next to where the poster will hang and tap **Set check-in point here**. Download the poster PDF and put it up. Students scan it from the Student portal; it counts only within 20 m of that point. Use **Replace QR** if the poster is copied.

## Packages, office charges and staff letters (v3.3)

- **Batch packages** (Settings → Payments → *Batch packages*): e.g. *3 days a week* and *5 days a week*, each with its own admission and monthly fees and its own batch times (one per line, e.g. `Tue · Thu · Sat — Morning 7:20 AM`, `Sunday — Morning 6:00 AM`). Applicants choose a package and then one of its batches; the admission fee follows the package. The Resi No. field is no longer asked.
- **Age proof** can also be a **driving licence**.
- **Office charges** (Payments → *Charge a student / record a payment at the office*): Certificate Issue, ID Card Re-issue, Experience Certificate and Other Charges, alongside Development Fund, Donation, Swimmer Development Fund, Annual Meet and Service Charge. Add a **due** for one student, a batch or everyone (the student sees *To pay* in the portal with a Pay button), or record a payment **received now** (gets the next bill number and receipt). Unpaid dues are listed with *Received (cash)*, WhatsApp reminder and *Waive*.
- **Staff** (Staff → *Add new staff* / *Profile & letters*): designation, joining date, birth date, address, qualification, experience, salary, blood group, photo and **CV upload**. Generate the **Joining (appointment) letter**, **Experience certificate**, **Relieving letter** (reference numbers DSF/HR/year/no., kept in a register) and a **Staff ID card**. Salary, address and CV are visible to administrators and that staff member only.

**Re-publish `firestore.rules` after this update** (Firebase console → Firestore → Rules → paste → Publish). Until then new admission forms, dues and staff profiles are refused by the old rules.

## বাংলা, swimming progress and trial classes (v4.0)

**Re-publish `firestore.rules` after this update** (Firebase console → Firestore → Rules → paste → Publish). Until then the Skills and Trials tabs say so, and nothing new is saved.

- **বাংলা / English** button in the header (next to the menu on phones). The choice is remembered on that device. English text lives in the pages; Bengali is in `i18n-bn.js` (exact English sentence → Bengali). If you change an English sentence, change its line in `i18n-bn.js` too, or that sentence simply stays in English. The Bengali fonts and dictionary load only for people who pick বাংলা. The privacy policy stays in English on purpose.
- **Student portal → My swimming progress**: the skills of the student's program with ticks and dates, a progress bar and the next skill to work on, plus a **tip of the week** (changes every Monday) and more tips for their level, in English or বাংলা. Skills and tips are in `swim-guide.js`; keep each skill's `id` unchanged, because ticks are saved against it.
- **Staff portal → Skills** (trainers: their own batches; admins: everyone): tap *Update skills*, tick what the swimmer can do on their own, Save. Saved in `skills/{student}`; students and parents see it at once.
- **Book a trial class** (`/trial`): shows how many places each batch has left (counts only, never names), the next open days (no Mondays, holidays or Sunday evenings) and a short form. Visitors sign in with Google, so each person holds one booking they can change or cancel. **Staff portal → Trials**: new requests, a WhatsApp confirmation button, status (confirmed, came, didn't come, joined, cancelled) and a switch to pause bookings. Free places are refreshed whenever an admin opens the portal, and every morning by Autopilot, which also deletes bookings 6 months after the trial day.
- **Install app**: the website footer shows an *Install app* button where the phone offers it (Android, Chrome, Edge) and the Add to Home Screen steps on iPhone.
- **Faster pages**: the QR library loads only on portal pages, and the logo and share image are smaller.

## Batches, trainers and going live (v3.4)

- **Batches tab** (admins): every batch time with its student limit (20 by default, change it per batch), the trainers who take it, and its student list. Full batches can't be chosen when approving an admission or moving a student. Students can ask to change batch from the Student portal; requests appear at the top of the Batches tab.
- **Packages** (Settings → Payments) now hold only the name and fees.
- **Trainer portal**: a trainer's Staff login opens *My dashboard* — QR check-in (same poster, same 20 m rule as students), a monthly attendance calendar and their batches. Admins see each trainer's days in the Staff tab (and can mark someone present).
- **Going live**: Settings → Start fresh → tick *Test payments and receipts* (and *Restart application / Student ID and bill numbers*). This is possible once; after it, receipts can never be deleted and Bill No. / Student ID start from 1.

## Google reviews (daily)

`.github/workflows/reviews.yml` runs every morning (about 6:15 AM) and updates the rating, review count and latest reviews on the website (`assets/reviews.json` and the numbers in the pages). It uses the first source that works:

1. **Google Business Profile API — free and automatic (recommended).**
   - Google Cloud (project *bdsf-website-database*) → enable **My Business Account Management API**, **My Business Business Information API** and **Business Profile Reviews API**.
   - Apply for API access with Google's *Business Profile APIs access request* form (use the Google account that owns the Business Profile; approval takes a few days — until then the quota is 0).
   - APIs & Services → OAuth consent screen → publish the app (**In production**), otherwise the token stops working after 7 days.
   - Credentials → Create OAuth client ID → *Web application*, redirect URI `https://developers.google.com/oauthplayground`.
   - OAuth Playground (⚙ → use your own client ID/secret) → scope `https://www.googleapis.com/auth/business.manage` → sign in with the business owner's account → *Exchange authorization code for tokens* → copy the **refresh token**.
   - GitHub → Settings → Secrets → Actions: `GBP_CLIENT_ID`, `GBP_CLIENT_SECRET`, `GBP_REFRESH_TOKEN`.
2. **Places API (New)** — automatic but needs a Google Cloud billing account: secret `GOOGLE_PLACES_API_KEY` (+ optional `GOOGLE_PLACE_ID`).
3. **Typed in the portal** — free: Settings → Google reviews → rating, number of reviews and up to 3 reviews. The website picks them up the next morning.

If nothing works the site keeps its last numbers and the job still finishes green; Settings → Google reviews shows the last check and the reason. Reading Google Maps pages directly (scraping) is not used: it is against Google's terms and breaks without warning.

## SEO pages

Landing pages: `swimming-classes-barasat`, `kids-swimming-lessons`, `adult-swimming-lessons`, `competitive-swimming`, `lifeguard-first-aid-training`, `service-areas`, `about` — each with its own title, description, breadcrumbs and Service / FAQ structured data, linked from the footer and listed in `sitemap.xml`. After a deploy, submit the sitemap in Google Search Console.

## Custom domain (dreamerswimmingfoundation.org)

1. **Buy the domain** (`.org` recommended for a foundation) at any registrar.
2. **DNS records** at the registrar:
   - `A` for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `AAAA` for `@` → `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - `CNAME` for `www` → `dreamerswimmingfoundation.github.io`
3. **GitHub** → this repo → Settings → Pages → *Custom domain* → `dreamerswimmingfoundation.org` → Save. When the certificate is ready (up to a day), tick **Enforce HTTPS**.
4. **Firebase console** → Authentication → Settings → *Authorized domains* → add `dreamerswimmingfoundation.org` and `www.dreamerswimmingfoundation.org`. Sign-in fails on the new domain until this is done.
5. **Google Cloud** → APIs & Services → Credentials → the web API key → *Website restrictions* → add `https://dreamerswimmingfoundation.org/*` and `https://www.dreamerswimmingfoundation.org/*`.
6. Rebuild the pages with `DSF_SITE_URL=https://dreamerswimmingfoundation.org/` so the canonical links, sitemap and Google data use the new address. Add the repository variable `SITE_URL` with the same value so Autopilot's emails link there too.
7. **Google Search Console**: add the domain and submit `sitemap.xml`. Update the website field in the Google Business Profile.

The old `github.io` address keeps working and forwards to the new domain automatically.

## Autopilot (automatic daily maintenance)

Autopilot runs every morning at about 6:30 AM on GitHub Actions. It's free for public repositories and needs no server. What it may do is chosen in **Staff portal → Settings → Autopilot**:

- marks students inactive when their "valid till" date has passed
- closes the session after its end date plus grace days (admissions and QR check-in switch off)
- sends monthly subscription reminders (once a month, only to students who haven't paid)
- sends renewal reminders 7 days before "valid till"
- reminds everyone the day before a parents' or trainers' meeting
- sends birthday wishes
- removes past holidays from the website and clears notifications older than 4 months
- deletes age-proof documents some days after admission (privacy)
- writes a daily summary for admins (🔔, Overview, Activity log and, optionally, email)
- **checks every record** (Student IDs, trainers' list, bill numbers, fee heads, certificates, attendance) and lists problems under **Overview → Data health**
- **repairs safe problems by itself** (re-syncs the trainers' list, fills a missing "valid till" from the session, deletes age proofs that belong to no one); every repair is written in the Activity log
- **seals the Activity log** every day with a SHA-256 fingerprint and raises an alarm if an old entry is ever altered
- checks on students who haven't come for 10+ days and reminds applicants who haven't paid the admission fee
- sends admins a **weekly report** (Mondays) and **monthly accounts** (1st of the month: receipts, bill-number range, fee-head totals, cancelled receipts)
- sends **phone notifications** (see below)

Reminders go to the student's 🔔 in the portal, and by email if you connect Gmail. The same reminder is never sent twice.

**Connect it (one time):**
1. Firebase console → ⚙ **Project settings → Service accounts → Generate new private key**. A `.json` file downloads. Treat it like a password and never commit it.
2. GitHub → this repository → **Settings → Secrets and variables → Actions → New repository secret**. Name `FIREBASE_SERVICE_ACCOUNT`, value = the whole contents of the `.json` file.
3. GitHub → **Actions → Autopilot → Run workflow**. Within a minute the Staff portal shows **Autopilot: Working**.
4. *Optional email:* create a Gmail **app password** (Google Account → Security → 2-Step Verification → App passwords). Add the secrets `SMTP_USER` (the Gmail address) and `SMTP_PASS` (the app password).

### Phone notifications (one time, 2 minutes)

Notices, reminders, meetings and reports can pop up on phones, like an app. Workflow `.github/workflows/notify.yml` delivers new messages every 15 minutes (it does nothing until Autopilot is connected).

1. Firebase console → ⚙ **Project settings → Cloud Messaging → Web Push certificates → Generate key pair**. Copy the long key.
2. In `config.js` add one line inside `window.DSF = { … }`: `vapidKey: "PASTE-THE-KEY",` and upload `config.js`.
3. Students and staff tap **Turn on notifications** in the portal. On iPhone, they must first add the site to the Home Screen (Share → Add to Home Screen) and open it from there.

### ✨ AI insights (optional, free, 3 minutes)

Autopilot can ask Google Gemini for a short daily analysis (busy or empty batches, attendance trends, fee collection, backlog) with one action per point, in English, বাংলা or both (Settings → Autopilot). It appears on the Overview and in the admins' daily summary.

1. Open https://aistudio.google.com/apikey with the office Google account → **Create API key**.
2. GitHub → **Settings → Secrets and variables → Actions → New repository secret**: name `GEMINI_API_KEY`, value the key.
3. Optional: a repository *variable* `GEMINI_MODEL` picks another model (default `gemini-flash-latest`, which always points to Google's current Flash model).

**Privacy:** only totals are sent (counts per batch, amounts, trends). Names, phone numbers, Student IDs, emails, photos and documents never leave Firebase. An automatic test checks this on every change.

### After moving to a new web address

Phones that turned on notifications on the old address (raja2025-tech.github.io) stop getting them; Autopilot removes those sign-ups by itself. Each person opens the portal at **dreamerswimmingfoundation.org** and taps **🔔 Get notifications on this phone** once again. (Only addresses listed in the optional `PUSH_ORIGINS` repository variable — by default `https://dreamerswimmingfoundation.org` — receive notifications.)

### Timing

GitHub delays scheduled jobs when it is busy, so Autopilot is scheduled twice each morning (about 6:11 and 8:53 AM); the second run does nothing if the first already worked. Phone notifications are delivered at :07, :22, :37 and :52 past each hour — usually within 15 minutes, sometimes up to an hour. **Actions → Phone notifications → Run workflow** sends waiting ones immediately. Settings → Phone notifications → *Send me a test notification* checks your phone.

GitHub pauses scheduled jobs in repositories with no activity for 60 days and emails you first. If the Overview says Autopilot "hasn't run", open Actions → Autopilot → **Enable workflow**.

## Record keeping (audit)

The portal keeps records the way an auditor expects:

- **Receipts are never deleted.** A wrong receipt is *cancelled* with a reason; it stays in the books marked CANCELLED and its bill number is never reused. The database itself refuses deletion of payments, even by an admin.
- **Bill numbers have no gaps** and can't be set back to a number already used. Start fresh keeps payments and continues the numbering.
- **Every change has a history.** Editing a student, approving, verifying, rejecting or cancelling writes who changed what, when, from what to what (*Change history* buttons). History can't be edited or deleted.
- **Activity log**: every staff action, searchable and filterable by person, type and date, exportable to CSV, sealed daily by Autopilot.
- **8-year retention of accounts.** Erasing a student on request deletes their form, photo, age proof, attendance, certificates and history, but keeps their payments without the name or screenshot.
- Monthly accounts summary and **Payments → Export CSV** give the auditor everything in one place.

## Messages, meetings and re-admission

- **Messages tab (staff):** send an announcement, a reminder, or call a **parents' meeting** (all students or one batch) or a **trainers' meeting** (admins only). It appears in the 🔔 of everyone invited. Meetings have *I'll attend / Maybe / Can't attend* buttons and *Add to calendar*. Staff see who replied. After sending, admins get a ready WhatsApp text and one-tap links for each parent.
- **Re-admission:** a former (inactive) student signs in and taps **Apply for re-admission**. They confirm their details and choose a batch, and the request appears in **Applications** marked *Re-admission*. Approving it keeps the same Student ID and history.

## Automatic tests

Every change to the database rules, Autopilot or tests runs `.github/workflows/tests.yml`. It starts the official Firebase emulator, checks over 110 security rules (who can read and change what) and runs Autopilot on sample data. Results are saved to the `ci-results` branch.

## Lists, filters and reports (v3.1)

- All dates are shown as **DD/MM/YYYY** (date pickers follow the phone's own language setting).
- Applications, students and staff are **numbered 1, 2, 3…** with totals.
- **Payment history** filters: search (name, Student ID, UTR, bill no.), date range, *This month / Last month / This year*, status (verified, cancelled, rejected), UPI or cash, fee head — with the total received; *Export CSV* exports what you see.
- **Attendance**: one student's history filters by date range and QR/manual; the **Attendance register** shows everyone for any period by batch or program, with present / open days and % (under 50% highlighted), and exports CSV.
- *Add new staff*, *Upload to the Magazine* and *Post a notice* stay folded until you tap them.
- **Monthly subscription** is off by default (Settings → Payments). When off, the Overview doesn't list unpaid months and Autopilot sends no subscription reminders.

## Sessions and easy maintenance

- **Settings → Session**: open a new session every year (name, start date, length — 6 months by default). **Extend** adds 1–6 months and can push students' "valid till" with it. **Close** stops admissions and QR check-in and can set all active students to inactive. Past sessions stay listed.
- **Renewals**: when the next session opens, Students → filter *Inactive* → **Renew all** (or renew one student from their page). Renewed students are valid till the session end.
- **Settings → Website**: an announcement banner for every page, and pool holidays (the home page shows "Closed today" and QR check-in is blocked on those days).
- **Overview → Needs attention**: students who haven't paid this month's subscription, memberships ending within 30 days and today's birthdays, each with a ready-made WhatsApp message.
- **Settings → Backup**: one-click download of all records (without age proofs or payment screenshots).
- The home page water now animates on every computer; visitors can pause it with the button in the corner.

## Settings, security and starting fresh

**Settings tab (admins)** is grouped into sections:
- **Admissions**: open or close new applications (with your own message), default membership length, auto-delete age proofs after approval.
- **Payments**: admission and monthly fees, UPI ID and payee name (no need to edit `config.js`), next bill number.
- **Attendance**: switch QR check-in off on holidays; optionally allow it only during batch hours.
- **Security**: automatic staff sign-out after inactivity, and whether trainers may post notices and magazine items.
- **Activity log**: who did what and when. Entries can't be edited or deleted, even by admins.
- Settings open **folded**; tap a section (or a status tile) to open it, or *Show all*. Sections you open stay open next time.
- **Clear past session history** (Settings → Session) removes closed sessions from the list and from the website. Students, payments and attendance are not touched.
- **Start fresh**: deletes test data (students, attendance, certificates, notices, magazine, messages) after you type START FRESH. Staff, settings, the QR, the log and all payments and receipts (books of account) are kept; bill numbers continue.

The database rules enforce these switches, so they can't be bypassed from a browser. **Re-publish `firestore.rules` after every update.**

**Recommended extra protection** (in the Firebase / Google Cloud console):
1. Turn on **2-Step Verification** for every staff Google account.
2. Restrict the web API key to your site (`dreamerswimmingfoundation.org/*`, `www.dreamerswimmingfoundation.org/*`, `*.firebaseapp.com/*`).
3. Turn on **App Check** with reCAPTCHA v3 and put the site key in `config.js` as `appCheckSiteKey`.
4. After a fresh start, optionally remove old test sign-ins under Authentication → Users.

## How privacy is protected
- Students see only their own record. Administrators see student records. Trainers see only a
  roster (name, ID, program, batch) and attendance, never addresses, birthdays, phones, photos or payments.
- Location is checked only at check-in, stored rounded to ~100 m, and must be within ~440 m of the pool.
- The check-in QR changes every 30 s and expires after 90 s. The database itself rejects old codes and far-away locations.
- Public certificate verification shows only name, certificate type, date and status.
- Students can download all their data or request deletion. Administrators see deletion requests on the Overview tab.
- Privacy policy: `privacy.html`.

## Security notes
- **No secret keys in this repository.** The Firebase `apiKey` in `config.js` is a public identifier that every
  Firebase website ships to the browser. The data is protected by `firestore.rules`, not by hiding the key.
  Keep the key's **website restrictions** (step 10) so other sites can't use it.
- **Old BDSF key in git history:** an earlier `config.js` contained the BDSF project's key (`AIzaSyClx…`).
  It is public in this repo's history. In the **BDSF** Google Cloud project, restrict that key to the BDSF
  app's own domains or packages (APIs & Services → Credentials), and make sure BDSF's Firestore rules are strict.
- **Never commit** service-account JSON files, private keys, payment-gateway secrets or passwords. This site needs none.
- Every page carries a Content-Security-Policy that only allows scripts from this site, Google/Firebase and cdnjs,
  and the portal refuses to run inside another site's frame.
- Certificate numbers end in a random code (e.g. `DSF-C-2026-0003-7KQ2MX`), so the public verification
  page can't be used to list students by guessing numbers.

### Optional: App Check (blocks bots and copied API keys)
1. Create a **reCAPTCHA v3** key at https://www.google.com/recaptcha/admin for `dreamerswimmingfoundation.org`.
2. Firebase console → **App Check** → your web app → reCAPTCHA v3 → paste the **secret key** there (it stays in Firebase).
3. Put only the **site key** in `config.js`: `appCheckSiteKey: "6Lc…",`
4. Wait a day, check App Check → Metrics shows "verified" requests, then click **Enforce** for Cloud Firestore and Authentication.

## Installable app
The site can be installed on phones ("Add to Home screen" / "Install app"). It opens on the Student portal.
Public pages work offline from the last visit. Student data is never stored offline.

## Third-party code

`vendor/jspdf.umd.min.js` — jsPDF 2.5.1, MIT License (self-hosted, used for the PDF forms, receipts and certificates).

`vendor/jsQR.js` — jsQR 1.4.0 by Cosmo Wolfe, Apache License 2.0 (QR scanning on phones without a built-in barcode reader).

## Limits
- Payments are verified by staff against your bank or UPI app; the site doesn't confirm UPI payments automatically
  (that needs a payment gateway and a server).
- A determined person can fake their phone's location. The rotating QR, which has to be on screen at the pool, is the main protection.
- Photos are stored as small compressed images (~25 KB) inside Firestore, so no paid Storage plan is needed.

## Automatic updates

- **Node for GitHub jobs** — every workflow uses `node-version: lts/*`, so it moves to each new Node LTS by itself.
- **Autopilot and test packages** (`autopilot/`, `tests/`) and **GitHub Actions** — Dependabot (`.github/dependabot.yml`) opens update pull requests every week (Actions: monthly). `.github/workflows/dependency-updates.yml` runs the security-rule and Autopilot tests on each one and merges patch/minor updates that pass. Major updates, or anything that fails, stay open and GitHub emails the owner.
- **Browser libraries** — `.github/workflows/library-updates.yml` (2nd of every month) runs `tools/libcheck.mjs`: jsPDF (`vendor/jspdf.umd.min.js`) and the Firebase web SDK (`firebasejs/<version>` URLs) are updated within their major version (jsPDF smoke-tested first) and the service-worker cache is bumped. A new major version opens a GitHub issue instead, because it needs testing (sign-in, payments, attendance, every PDF).
- Not covered automatically: `vendor/qrcode.js`, `vendor/jsQR.js` and `firebase-tools` in the test jobs (pinned; update by hand when needed).
