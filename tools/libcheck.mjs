// Monthly check of the libraries the website loads in the browser (run by .github/workflows/library-updates.yml).
//  - jsPDF (vendor/jspdf.umd.min.js): a newer version with the same major number is downloaded from npm, smoke-tested
//    and swapped in automatically. A new major version opens an issue for a person to check.
//  - Firebase web SDK (the gstatic firebasejs/<version> URLs): a newer version with the same major number replaces the
//    old one everywhere automatically. A new major version opens an issue.
// When something changes, the service-worker cache name is bumped so visitors get the new files.
import { readFileSync, writeFileSync, readdirSync, mkdtempSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = { changed: [], issues: [] };
const semver = (v) => v.split(".").map(Number);
const newer = (a, b) => { const x = semver(a), y = semver(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
async function versions(pkg) {
  const r = await fetch(`https://registry.npmjs.org/${pkg}`, { headers: { Accept: "application/vnd.npm.install-v1+json" } });
  if (!r.ok) throw new Error(`npm registry ${r.status} for ${pkg}`);
  const j = await r.json();
  return { latest: j["dist-tags"].latest, all: Object.keys(j.versions).filter((v) => /^\d+\.\d+\.\d+$/.test(v)) };
}
const bestSameMajor = (cur, all) => all.filter((v) => semver(v)[0] === semver(cur)[0] && newer(v, cur)).sort((a, b) => (newer(a, b) ? -1 : 1))[0];

// ---------- jsPDF
{
  const FILE = "vendor/jspdf.umd.min.js";
  const cur = (readFileSync(FILE, "utf8").slice(0, 400).match(/Version (\d+\.\d+\.\d+)/) || [])[1];
  const { latest, all } = await versions("jspdf");
  const pick = cur && bestSameMajor(cur, all);
  if (pick) {
    const dir = mkdtempSync(join(tmpdir(), "jspdf-"));
    execFileSync("npm", ["pack", `jspdf@${pick}`, "--silent"], { cwd: dir });
    execFileSync("tar", ["xzf", `jspdf-${pick}.tgz`], { cwd: dir });
    const f = join(dir, "package/dist/jspdf.umd.min.js");
    const { jsPDF } = createRequire(import.meta.url)(f);
    const d = new jsPDF({ unit: "pt", format: "a4" }); d.setFont("helvetica", "bold"); d.text("Smoke test", 40, 40); d.addPage(); d.rect(10, 10, 50, 50);
    const pdf = new Uint8Array(d.output("arraybuffer"));
    if (String.fromCharCode(...pdf.slice(0, 5)) !== "%PDF-" || d.getNumberOfPages() !== 2) throw new Error(`jsPDF ${pick} failed the smoke test`);
    copyFileSync(f, FILE); out.changed.push(`jsPDF ${cur} → ${pick}`);
  }
  if (cur && semver(latest)[0] > semver(cur)[0]) out.issues.push({ title: `jsPDF ${latest} is available (website uses ${pick || cur})`, body: `A new major version of jsPDF (the library that makes the admission form, receipts, letters and reports) is out. Major versions can change how PDFs are made, so it is not installed automatically. Check every PDF after updating vendor/jspdf.umd.min.js — or ask Claude to do it.` });
}

// ---------- Firebase web SDK
{
  const files = readdirSync(".").filter((f) => /\.(html|js)$/.test(f));
  const found = new Set();
  for (const f of files) for (const m of readFileSync(f, "utf8").matchAll(/firebasejs\/(\d+\.\d+\.\d+)\//g)) found.add(m[1]);
  const cur = [...found].sort((a, b) => (newer(a, b) ? -1 : 1))[0];
  if (cur) {
    const { latest, all } = await versions("firebase");
    const pick = bestSameMajor(cur, all);
    if (pick) {
      for (const f of files) { const s = readFileSync(f, "utf8"), t = s.split(`firebasejs/${cur}/`).join(`firebasejs/${pick}/`); if (t !== s) writeFileSync(f, t); }
      out.changed.push(`Firebase web SDK ${cur} → ${pick}`);
    }
    if (semver(latest)[0] > semver(cur)[0]) out.issues.push({ title: `Firebase web SDK ${latest} is available (website uses ${pick || cur})`, body: `A new major version of the Firebase JavaScript SDK is out. Major versions can change sign-in or database behaviour, so it is not installed automatically. Update the firebasejs/<version> URLs in portal.js and test admin, trainer and student sign-in, payments and attendance on a test branch first — or ask Claude to do it.` });
  }
}

// ---------- refresh visitors' cached files
if (out.changed.length) {
  const sw = readFileSync("sw.js", "utf8");
  writeFileSync("sw.js", sw.replace(/CACHE = "dsf-v(\d+)"/, (_, n) => `CACHE = "dsf-v${+n + 1}"`));
}
writeFileSync("libcheck.json", JSON.stringify(out, null, 2));
console.log(out.changed.length ? "Updated: " + out.changed.join("; ") : "Browser libraries: nothing to update automatically.");
out.issues.forEach((i) => console.log("Needs a person: " + i.title));
