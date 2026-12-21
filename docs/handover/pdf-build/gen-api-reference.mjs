// Generates docs/handover/05-api-reference.md from the route files. Run: node docs/handover/pdf-build/gen-api-reference.mjs
import fs from "node:fs";
import path from "node:path";
const root = new URL("../../../apps/api/src/modules/", import.meta.url).pathname;
const rows = [];
for (const dir of fs.readdirSync(root)) {
  for (const file of fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".routes.ts"))) {
    const src = fs.readFileSync(path.join(root, dir, file), "utf8");
    const aliases = {};
    for (const m of src.matchAll(/const (\w+)\s*=\s*requirePermission\("([^"]+)"\)/g)) aliases[m[1]] = m[2];
    for (const m of src.matchAll(/export const (\w+)\s*=\s*Router\(\)/g)) {}
    const re = /(\w+Routes|router)\.(get|post|put|patch|delete)\(\s*"([^"]+)"([^\n]*)/g;
    for (const m of src.matchAll(re)) {
      const [, router, method, p, rest] = m;
      let area, prefix, auth;
      if (/^admin/.test(router) || (router === "router")) { area = "staff"; prefix = "/api/v1/admin"; }
      else if (router === "authRoutes") { area = "staff-auth"; prefix = "/api/v1/auth"; }
      else if (/^sponsor(Portal|Profile|Notification)/.test(router) || /^sponsorAuth/.test(router)) { area = "sponsor"; prefix = "/api/v1"; }
      else { area = "public"; prefix = "/api/v1"; }
      let perm = Object.entries(aliases).find(([k]) => new RegExp("\\b" + k + "\\b").test(rest))?.[1];
      const inline = rest.match(/requirePermission\("([^"]+)"\)/)?.[1];
      perm = inline ?? perm;
      if (area === "staff") auth = perm ? `Staff · \`${perm}\`` : "Staff session";
      else if (area === "staff-auth") auth = /requireAuth/.test(rest) ? "Staff session" : "Public (sign-in)";
      else if (area === "sponsor") auth = /\/sponsor\/(register|password-login|login|session|link|forgot|reset|google|logout)/.test(p) && !/logout/.test(p) ? "Public (sponsor sign-in)" : "Sponsor session";
      else auth = /requireInternalKey/.test(rest) ? "Website server (internal key)" : /webhook/.test(p) ? "Provider signature" : "Public";
      rows.push({ module: dir, method: method.toUpperCase(), url: prefix + p, auth });
    }
  }
}
const order = ["public", "sponsor", "staff"];
const groups = {};
for (const r of rows) (groups[r.module] ??= []).push(r);
let md = `# CMP Ministries Platform — API Reference\n\nGenerated from the route files in \`apps/api/src/modules\` (${new Date().toISOString().slice(0, 10)}). Base URL: the API host (for example \`https://api.comfortmypeopleglobal.com\`). All bodies are JSON unless stated. Staff and sponsor sessions are sent as \`Authorization: Bearer <token>\`. Requests from the website server also carry \`x-internal-key\`. Errors are \`{ "error": "message", "fields": { "field": "message" } }\` with the usual HTTP status (400 validation, 401 not signed in, 403 role not allowed, 404 not found, 429 rate limited).\n\nSystem endpoint: \`GET /health\` → \`{"status":"ok","database":"up and running..."}\`.\n\nThe "Access" column says who may call it. Staff permissions (\`content:write\`, \`donations:read\` …) are granted to roles as listed in the System documentation, section "Roles and permissions".\n\n`;
for (const mod of Object.keys(groups).sort()) {
  md += `## ${mod[0].toUpperCase() + mod.slice(1)}\n\n| Method | Path | Access |\n| --- | --- | --- |\n`;
  const seen = new Set();
  for (const r of groups[mod]) { const k = r.method + r.url; if (seen.has(k)) continue; seen.add(k); md += `| ${r.method} | \`${r.url}\` | ${r.auth} |\n`; }
  md += "\n";
}
fs.writeFileSync(new URL("../05-api-reference.md", import.meta.url), md);
console.log(rows.length, "routes");
