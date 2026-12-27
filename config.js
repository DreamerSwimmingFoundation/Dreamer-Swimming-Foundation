// =====================================================================
//  SETTINGS — this is the only file you normally need to edit.
// =====================================================================
window.DSF = {
  // WhatsApp number that receives admission forms and payment confirmations
  whatsapp: "918777292030",

  // ---- Fee payment (Pay Fees page) ----
  // Put your UPI ID here to switch on the QR code and "Open UPI app" button.
  upiId: "9748792539@upi",                               // e.g. "dreamerswimming@okhdfcbank"
  upiName: "Dreamer Swimming Foundation",  // name shown to the payer

  // ---- Admin login + Notice Board (see README.md, "Admin login setup") ----
  firebase: {
    apiKey: "AIzaSyBXGRjN-8EAweCjgIPFn2Z0SzDBeDIL6dg",                            // Firebase console > Project settings > Web API key
    projectId: "bdsf-website-database",                          // Firebase console > Project settings > Project ID
    authDomain: "bdsf-website-database.firebaseapp.com",
    storageBucket: "bdsf-website-database.firebasestorage.app",
    messagingSenderId: "243170793920",                         // needed for phone notifications
    appId: "1:243170793920:web:b4c87ab981a141549f9025"          // needed for phone notifications
  },

  vapidKey: "BJEEmTc0nJ5MaoxPZU3GIAXm2GTV_4ocG9zRmF-i5XQPxVlqqy-873B8u7qKwfMjeyPllA-fGx_gUh-75e7spLQ",

  // ---- Student & staff portal ----
  // Keep false until firestore.rules is published in Firebase (README.md, "One-time Firebase setup").
  // While false, the portal pages show "opening soon" and collect no personal data.
  portalReady: true,

  // ---- Social pages (footer on every page) ----
  // Paste the full page address to show the icon; leave "" to hide it.
  social: {
    instagram: "",   // e.g. "https://www.instagram.com/your_page/"
    youtube: ""      // e.g. "https://www.youtube.com/@your_channel"
  }
};

// Shown on the Notice Board only until admin login is set up.
window.NOTICES = [
  { date: "Welcome", title: "This is where we post updates",
    text: "Batch timing changes, holiday closures and other announcements will appear here.", important: false }
];

// Magazine photos: upload the image into the "gallery" folder, then add a line.
// category: "Programs", "Competitions" or "Events"
window.MAGAZINE = [
  // { src: "gallery/relay-2026.jpg", caption: "District relay, October 2026", category: "Competitions" },
];

// ---------------------------------------------------------------------
//  HOME PAGE SECTIONS — each section stays hidden until it has a line.
//  To see the layout with sample cards first, open the home page with ?preview=1
//  (for example https://dreamerswimmingfoundation.org/?preview=1). Samples never show without it.
// ---------------------------------------------------------------------

// Gallery: upload photos (JPG/WebP, about 1600px wide) or short MP4 videos into the "gallery" folder, then add a line.
window.GALLERY = [
  // { src: "gallery/morning-batch.jpg", caption: "Morning batch, Novice Training" },
  // { src: "gallery/race-start.mp4", poster: "gallery/race-start.jpg", caption: "Practice race start" },
];

// Coaches: real name, photo in the "gallery" folder, role, years of coaching and certificates.
window.COACHES = [
  // { name: "Coach's full name", photo: "gallery/coach-name.jpg", role: "Head Coach", years: 8,
  //   certs: ["Certificate name", "Another certificate"] },
];

// Achievements: competition results, medals and swimmer milestones. photo is optional.
window.ACHIEVEMENTS = [
  // { title: "2 gold medals", detail: "District swimming championship, 50m freestyle", year: "2026", photo: "gallery/district-2026.jpg" },
];
