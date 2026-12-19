// Daily Google review check (run by .github/workflows/reviews.yml).
// Reads the Google Business rating, review count and latest reviews with the Places API (New),
// writes assets/reviews.json for the home page and updates the rating shown in the pages and search data.
// Needs the repository secret GOOGLE_PLACES_API_KEY; GOOGLE_PLACE_ID is optional (found by name otherwise).
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const KEY = process.env.GOOGLE_PLACES_API_KEY || "";
const JSON_PATH = "assets/reviews.json";
const NAME = "Dreamer Swimming Foundation Barasat";
if (!KEY) { console.log("reviews: skipped — add the GOOGLE_PLACES_API_KEY secret to turn on the daily Google review update."); process.exit(0); }

const old = existsSync(JSON_PATH) ? JSON.parse(readFileSync(JSON_PATH, "utf8")) : {};
const api = async (url, opt = {}, fields) => {
  const r = await fetch(url, Object.assign({}, opt, { headers: Object.assign({ "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": fields, "Content-Type": "application/json" }, opt.headers || {}) }));
  const j = await r.json().catch(() => ({}));
  const HINT = {
    403: "Check the API key in Google Cloud → Credentials: Application restrictions = None (not Websites/IP), API restrictions = only “Places API (New)”, and “Places API (New)” is ENABLED with billing linked in the SAME project as the key.",
    400: "The API key or GOOGLE_PLACE_ID secret looks wrong. Copy the key again, and the Place ID (starts with ChIJ…) from Google's Place ID Finder.",
    404: "GOOGLE_PLACE_ID was not found. Copy it again from Google's Place ID Finder, or delete that secret to find the business by name.",
  };
  if (!r.ok) throw new Error(`Places API ${r.status}: ${(j.error && j.error.message) || r.statusText}${HINT[r.status] ? "\n→ " + HINT[r.status] : ""}`);
  return j;
};

let placeId = process.env.GOOGLE_PLACE_ID || old.placeId || "";
if (!placeId) {
  const s = await api("https://places.googleapis.com/v1/places:searchText", { method: "POST", body: JSON.stringify({ textQuery: NAME, regionCode: "IN" }) }, "places.id,places.displayName,places.formattedAddress");
  const hit = (s.places || []).find((p) => /dreamer/i.test((p.displayName || {}).text || "")) || (s.places || [])[0];
  if (!hit) throw new Error("reviews: the business was not found on Google Maps. Set the GOOGLE_PLACE_ID secret.");
  placeId = hit.id;
  console.log(`reviews: found ${(hit.displayName || {}).text} — ${hit.formattedAddress} (${placeId})`);
}
const p = await api(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en`, {}, "id,displayName,rating,userRatingCount,googleMapsUri,reviews");
if (!(p.rating > 0) || !(p.userRatingCount > 0)) throw new Error("reviews: Google returned no rating — nothing changed.");

const reviews = (p.reviews || []).filter((r) => r.rating >= 4 && r.text && r.text.text).map((r) => ({
  author: (r.authorAttribution || {}).displayName || "Google user",
  authorUrl: (r.authorAttribution || {}).uri || "",
  photo: (r.authorAttribution || {}).photoUri || "",
  rating: r.rating,
  text: String(r.text.text).trim().slice(0, 600),
  when: r.relativePublishTimeDescription || "",
  time: r.publishTime || "",
  url: r.googleMapsUri || "",
}));
const out = {
  placeId, rating: Math.round(p.rating * 10) / 10, count: p.userRatingCount,
  url: p.googleMapsUri || old.url || "https://maps.app.goo.gl/32pV247XxzBk8F5F8",
  reviews: reviews.length ? reviews : old.reviews || [],
  checked: new Date().toISOString(),
};
const same = old.rating === out.rating && old.count === out.count && JSON.stringify(old.reviews || []) === JSON.stringify(out.reviews);
if (!same) out.updated = out.checked; else out.updated = old.updated || out.checked;
writeFileSync(JSON_PATH, JSON.stringify(out, null, 2) + "\n");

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
console.log(`reviews: ${R}★ from ${N} Google reviews, ${out.reviews.length} shown on the site${same ? " (no change)" : " (updated)"}; ${changed} page(s) updated.`);
