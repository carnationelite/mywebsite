// Website check. Run with: npm test
// Reads the files only: no network, no dependencies, changes nothing.
// Exits 1 when a page has a problem a visitor or Google would hit.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const SITE = "https://carnationelite.com";
const SKIP_DIRS = new Set(["node_modules", ".git", "__pycache__"]);
// Leftovers that are not real pages: font files saved as .html, and the old backup.
const isPage = (f) => f.endsWith(".html") && !f.startsWith("assets/") && !f.includes("_oldbackup");

const files = new Set();
(function walk(dir) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir ? dir + "/" + e.name : e.name;
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(rel); }
    else if (e.isFile()) files.add(rel);
  }
})("");

const problems = [];
const fail = (file, text) => problems.push(file + ": " + text);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

// The file a site path serves, or null. Exact upper and lower case, because the live server is strict.
function serves(p) {
  p = p.replace(/^\/+/, "");
  const tries = p === "" || p.endsWith("/") ? [p + "index.html"] : [p, p + ".html", p + "/index.html"];
  return tries.find((t) => files.has(t)) || null;
}

function checkLink(page, raw) {
  const link = raw.trim().replace(/&amp;/g, "&");
  let url;
  try { url = new URL(link, SITE + "/" + page); } catch { return fail(page, "unreadable link " + raw); }
  if (url.origin !== SITE) return; // other sites, tel:, mailto:, javascript:
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { return fail(page, "unreadable link " + raw); }
  if (p.startsWith("/cdn-cgi/")) return; // added by Cloudflare
  if (!serves(p)) fail(page, "broken link or missing file " + raw);
}

const pages = [...files].filter(isPage).sort();
for (const page of pages) {
  const html = read(page);
  if (/^(<{7} |={7}\r?$|>{7} )/m.test(html)) fail(page, "merge conflict markers left in the page");
  const live = html.replace(/<!--[\s\S]*?-->/g, "");
  if (!/<title[^>]*>\s*\S[\s\S]*?<\/title>/i.test(live)) fail(page, "no page title");
  if (!/<\/html>\s*$/i.test(live)) fail(page, "page is cut off, no closing </html>");

  for (const m of live.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const [, attrs, code] = m;
    const type = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs) || [])[1] || "";
    if (!code.trim()) continue;
    if (/ld\+json/i.test(type)) {
      try { JSON.parse(code); } catch (e) { fail(page, "structured data is not valid JSON, " + e.message.split("\n")[0]); }
    } else if (!type || /^(text|application)\/javascript$/i.test(type)) {
      try { new vm.Script(code); } catch (e) { fail(page, "inline script error, " + e.message); }
    }
  }

  const markup = live.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, "$1");
  const links = new Set();
  for (const m of markup.matchAll(/<[a-z][^>]*>/gi)) {
    for (const a of m[0].matchAll(/\s(?:href|src|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) links.add(a[1] ?? a[2]);
    for (const a of m[0].matchAll(/\ssrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/gi))
      for (const part of (a[1] ?? a[2]).split(/,\s+/)) if (part.trim()) links.add(part.trim().split(/\s+/)[0]);
  }
  for (const l of links) if (l) checkLink(page, l);
}

for (const f of files) {
  if (!f.startsWith("assets/js/") || !f.endsWith(".js")) continue;
  try { new vm.Script(read(f)); } catch (e) { fail(f, "script error, " + e.message); }
}

if (!files.has("sitemap.xml")) fail("sitemap.xml", "missing");
else for (const m of read("sitemap.xml").matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)) checkLink("sitemap.xml", m[1]);

for (const p of problems) console.log("FAIL  " + p);
console.log((problems.length ? problems.length + " problem(s)" : "PASS") + ", " + pages.length + " pages checked");
process.exit(problems.length || !pages.length ? 1 : 0);
