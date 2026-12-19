// Daily Google review check (run by .github/workflows/reviews.yml).
// Writes assets/reviews.json for the home page and keeps the rating in the pages and search data the same.
// Where the numbers come from (first one that works):
//   1. Google Business Profile API — FREE, automatic. Secrets GBP_CLIENT_ID, GBP_CLIENT_SECRET, GBP_REFRESH_TOKEN (README → Google reviews).
//   2. Places API (New) — automatic, needs a Google Cloud billing account. Secret GOOGLE_PLACES_API_KEY (+ optional GOOGLE_PLACE_ID).
//   3. What the admin typed in the portal (Settings → Website → Google reviews) — free, by hand. Uses FIREBASE_SERVICE_ACCOUNT.
// If none works the website keeps its last numbers and the job still finishes green; the reason is shown in the portal.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";

const JSON_PATH = "assets/reviews.json";
const NAME = "Dreamer Swimming Foundation Barasat";
const env = process.env;
const old = existsSync(JSON_PATH) ? JSON.parse(readFileSync(JSON_PATH, "utf8")) : {};
const tried = [];
const clean = (t, n = 600) => String(t || "").replace(/\(Translated by Google\)[\s\S]*$/, "").replace(/\(Original\)\s*/g, "").trim().slice(0, n);

// ---------- 1. Google Business Profile API (free; owner's OAuth refresh token)
async function fromBusinessProfile() {
  if (!(env.GBP_CLIENT_ID && env.GBP_CLIENT_SECRET && env.GBP_REFRESH_TOKEN)) return null;
  const tk = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.GBP_CLIENT_ID, client_secret: env.GBP_CLIENT_SECRET, refresh_token: env.GBP_REFRESH_TOKEN, grant_type: "refresh_token" }) }).then((r) => r.json());
  if (!tk.access_token) throw new Error(`sign-in failed (${tk.error || "no token"}${tk.error === "invalid_grant" ? " — make a new GBP_REFRESH_TOKEN; set the OAuth consent screen to “In production” so it doesn't expire after 7 days" : ""})`);
  const get = async (url) => {
    const r = await fetch(url, { headers: { Authorization: "Bearer " + tk.access_token } }); const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`${r.status} ${(j.error && j.error.message) || r.statusText}${r.status === 429 || /quota/i.test(JSON.stringify(j)) ? " — Business Profile API access is not approved yet (quota 0). Apply with Google's access request form." : ""}${r.status === 403 && /not been used|disabled/i.test(JSON.stringify(j)) ? " — enable the Business Profile APIs (Account Management, Business Information, Business Profile Reviews) in Google Cloud." : ""}`);
    return j;
  };
  let loc = env.GBP_LOCATION || ""; // "accounts/123/locations/456" or "locations/456" (optional — found automatically)
  if (!loc) {
    const acc = await get("https://mybusinessaccountmanagement.googleapis.com/v1/accounts");
    for (const a of acc.accounts || []) {
      const ls = await get(`https://mybusinessbusinessinformation.googleapis.com/v1/${a.name}/locations?readMask=name,title&pageSize=100`);
      const hit = (ls.locations || []).find((l) => /dreamer/i.test(l.title || "")) || (ls.locations || [])[0];
      if (hit) { loc = `${a.name}/${hit.name}`; console.log(`reviews: Business Profile “${hit.title}” (${loc})`); break; }
    }
    if (!loc) throw new Error("no business found in this Google account — sign in with the account that owns/manages the Business Profile");
  }
  const STARS = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
  const toReview = (r) => ({ author: (r.reviewer || {}).isAnonymous ? "Google user" : (r.reviewer || {}).displayName || "Google user", authorUrl: "",
    photo: (r.reviewer || {}).profilePhotoUri || (r.reviewer || {}).profilePhotoUrl || "", rating: typeof r.starRating === "number" ? r.starRating : STARS[r.starRating] || 0,
    text: clean(r.comment), when: "", time: r.createTime || "", url: "" });
  // New Business Profile Reviews API (v1alpha, “Business Profile Reviews API” in the API Library); the older v4.9 method is the fallback.
  const short = loc.replace(/^accounts\/[^/]+\//, "");
  try {
    const R = "https://businessprofilereviews.googleapis.com/v1alpha/";
    const [sum, list] = await Promise.all([get(`${R}${short}/reviewSummary`), get(`${R}${short}/reviews?pageSize=50&orderBy=updateTime%20desc`)]);
    if (!(sum.averageRating > 0)) throw new Error("Google returned no rating");
    return { source: "Business Profile", rating: sum.averageRating, count: sum.reviewCount || list.totalSize || 0, reviews: (list.reviews || []).map(toReview) };
  } catch (e) {
    console.log("reviews: Business Profile Reviews API —", e.message, "— trying the older reviews method");
    if (!/^accounts\//.test(loc)) throw e;
  }
  const j = await get(`https://mybusiness.googleapis.com/v4/${loc}/reviews?pageSize=50&orderBy=updateTime%20desc`);
  if (!(j.averageRating > 0)) throw new Error("Google returned no rating");
  return { source: "Business Profile", rating: j.averageRating, count: j.totalReviewCount || 0, reviews: (j.reviews || []).map(toReview) };
}

// ---------- 2. Places API (New) (needs billing)
async function fromPlaces() {
  const KEY = env.GOOGLE_PLACES_API_KEY || ""; if (!KEY) return null;
  const api = async (url, opt = {}, fields) => {
    const r = await fetch(url, Object.assign({}, opt, { headers: { "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": fields, "Content-Type": "application/json" } }));
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`${r.status} ${(j.error && j.error.message) || r.statusText}${r.status === 403 ? " — usually: billing not active in Google Cloud, or the key is restricted (Application restrictions must be None)" : ""}`);
    return j;
  };
  let placeId = env.GOOGLE_PLACE_ID || old.placeId || "";
  if (!placeId) {
    const s = await api("https://places.googleapis.com/v1/places:searchText", { method: "POST", body: JSON.stringify({ textQuery: NAME, regionCode: "IN" }) }, "places.id,places.displayName");
    const hit = (s.places || []).find((p) => /dreamer/i.test((p.displayName || {}).text || "")) || (s.places || [])[0];
    if (!hit) throw new Error("business not found — set GOOGLE_PLACE_ID"); placeId = hit.id;
  }
  const p = await api(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en`, {}, "id,rating,userRatingCount,googleMapsUri,reviews");
  if (!(p.rating > 0)) throw new Error("Google returned no rating");
  return {
    source: "Places API", placeId, rating: p.rating, count: p.userRatingCount || 0, url: p.googleMapsUri,
    reviews: (p.reviews || []).map((r) => ({ author: (r.authorAttribution || {}).displayName || "Google user", authorUrl: (r.authorAttribution || {}).uri || "",
      photo: (r.authorAttribution || {}).photoUri || "", rating: r.rating, text: clean(r.text && r.text.text), when: r.relativePublishTimeDescription || "", time: r.publishTime || "", url: r.googleMapsUri || "" })),
  };
}

// ---------- 3. Typed by the admin in the portal (settings/reviews)
let db = null;
function firestore() {
  if (db !== null) return db;
  db = false;
  if (!env.FIREBASE_SERVICE_ACCOUNT) return db;
  try {
    const req = createRequire(new URL("../autopilot/package.json", import.meta.url));
    const { initializeApp, cert } = req("firebase-admin/app"), { getFirestore } = req("firebase-admin/firestore");
    initializeApp({ credential: cert(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)) }); db = getFirestore();
  } catch (e) { console.log("reviews: could not open the database —", e.message); }
  return db;
}
async function fromPortal() {
  const d = firestore(); if (!d) return null;
  const s = (await d.doc("settings/reviews").get()).data() || {};
  const rating = +s.rating, count = Math.round(+s.count);
  if (!(rating >= 1 && rating <= 5 && count >= 1)) return null;
  return { source: "typed in the portal", rating, count,
    reviews: (Array.isArray(s.reviews) ? s.reviews : []).slice(0, 6).map((r) => ({ author: String(r.author || "Google user").slice(0, 60), authorUrl: "", photo: "", rating: Math.min(5, Math.max(1, Math.round(+r.rating || 5))), text: clean(r.text, 600), when: "", time: "", url: "" })) };
}

let got = null;
for (const [name, fn] of [["Business Profile API", fromBusinessProfile], ["Places API", fromPlaces], ["portal", fromPortal]]) {
  try { const r = await fn(); if (r) { got = r; break; } tried.push(`${name}: not set up`); }
  catch (e) { tried.push(`${name}: ${e.message}`); console.log(`reviews: ${name} didn't work — ${e.message}`); }
}

const status = { lastCheck: new Date().toISOString(), ok: !!got, source: got ? got.source : "", note: got ? "" : tried.join(" · ").slice(0, 900) };
if (firestore()) await db.doc("settings/reviews").set({ auto: status }, { merge: true }).catch((e) => console.log("reviews: could not save the status —", e.message));
if (!got) { console.log("reviews: no source worked — the website keeps its current numbers.\n  " + tried.join("\n  ")); process.exit(0); }

const reviews = got.reviews.filter((r) => r.rating >= 4 && r.text).slice(0, 6);
const out = {
  placeId: got.placeId || old.placeId || env.GOOGLE_PLACE_ID || "",
  rating: Math.round(got.rating * 10) / 10, count: got.count,
  url: got.url || old.url || "https://maps.app.goo.gl/32pV247XxzBk8F5F8",
  reviews: reviews.length ? reviews : old.reviews || [],
  source: got.source,
  checked: status.lastCheck,
};
const same = old.rating === out.rating && old.count === out.count && JSON.stringify(old.reviews || []) === JSON.stringify(out.reviews);
out.updated = same ? old.updated || out.checked : out.checked;
// only touch the file when something changed, so the daily run doesn't make an empty commit
if (!same || old.source !== out.source) writeFileSync(JSON_PATH, JSON.stringify(out, null, 2) + "\n");

// keep the numbers in the pages (and Google's search data) the same as on Google Maps
const R = out.rating.toFixed(1), N = out.count;
const files = ["index.html", "fees.html", "admission.html", "notices.html", "magazine.html", "about.html", "swimming-classes-barasat.html", "kids-swimming-lessons.html",
  "competitive-swimming.html", "lifeguard-first-aid-training.html", "adult-swimming-lessons.html", "service-areas.html"].filter((f) => existsSync(f));
let changed = 0;
for (const f of files) {
  const before = readFileSync(f, "utf8");
  const after = before
    .replace(/\d\.\d★ on Google/g, `${R}★ on Google`)
    .replace(/(<div class="rating-big">)\d\.\d(<span>)/g, `$1${R}$2`)
    .replace(/Rated \d\.\d out of 5 on Google/g, `Rated ${R} out of 5 on Google`)
    .replace(/Based on [\d,]+ reviews/g, `Based on ${N} reviews`)
    .replace(/(<span class="stat-num">)\d\.\d(<span class="stat-star">)/g, `$1${R}$2`)
    .replace(/(Google rating<br>)[\d,]+ reviews/g, `$1${N} reviews`)
    .replace(/"aggregateRating":\{"@type":"AggregateRating","ratingValue":"[\d.]+","reviewCount":"\d+"/g, `"aggregateRating":{"@type":"AggregateRating","ratingValue":"${R}","reviewCount":"${N}"`);
  if (after !== before) { writeFileSync(f, after); changed++; }
}
console.log(`reviews: ${R}★ from ${N} Google reviews (${got.source}), ${out.reviews.length} shown; ${same ? "no change" : "updated"}; ${changed} page(s) updated.`);
process.exit(0);
