/**
 * Crawls a running copy of the site the way a search engine would and reports SEO faults.
 *   pnpm --filter web seo:check http://localhost:3000
 * Canonical addresses may name another host (SITE_URL); each is fetched from the address given here.
 */
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/+$/, "");
const privatePaths = ["/admin", "/admin/login", "/en/sponsor/my", "/en/donate/receipt/x", "/en/donate/thank-you/x", "/en/newsletter/unsubscribe"];
const failures = [];
const fail = (where, problem) => failures.push(`${where}: ${problem}`);

const get = (path) => fetch(`${base}${path}`, { redirect: "manual", headers: { "user-agent": "Googlebot" } });
const pathOf = (url) => new URL(url, base).pathname + new URL(url, base).search;
const decode = (text) => text.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const attribute = (tag, name) => decode(tag.match(new RegExp(`\\s${name}="([^"]*)"`, "i"))?.[1] ?? "");
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) ?? [];
const meta = (html, key) => attribute(tags(html, "meta").find((tag) => attribute(tag, "name") === key || attribute(tag, "property") === key) ?? "", "content");

async function checkRobots() {
  const response = await get("/robots.txt");
  if (response.status !== 200) return fail("/robots.txt", `status ${response.status}`);
  const text = await response.text();
  for (const rule of ["Disallow: /admin", "Disallow: /api", "Sitemap: "]) if (!text.includes(rule)) fail("/robots.txt", `missing "${rule}"`);
}

async function sitemapUrls() {
  const response = await get("/sitemap.xml");
  if (response.status !== 200) return fail("/sitemap.xml", `status ${response.status}`) ?? [];
  const urls = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => decode(match[1]));
  if (!urls.length) fail("/sitemap.xml", "no addresses");
  if (new Set(urls).size !== urls.length) fail("/sitemap.xml", "repeated addresses");
  for (const url of urls) if (/\/(admin|api|sponsor\/my|sponsor\/child|receipt|thank-you|newsletter)(\/|$)/.test(url)) fail("/sitemap.xml", `private address ${url}`);
  return urls;
}

function checkJsonLd(path, html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const types = [];
  for (const [, json] of blocks) {
    try {
      const data = JSON.parse(json);
      types.push(...(data["@graph"] ?? [data]).map((node) => node["@type"]));
    } catch {
      fail(path, "structured data is not valid JSON");
    }
  }
  if (!types.includes("NGO")) fail(path, "no Organization structured data");
  if (/\/news\/.+/.test(path) && !types.includes("BlogPosting")) fail(path, "no BlogPosting structured data");
}

function checkTags(url, path, html) {
  if (!html.match(/<title>[^<]+<\/title>/)) fail(path, "no title");
  if (!meta(html, "description")) fail(path, "no description");
  const canonical = attribute(tags(html, "link").find((tag) => attribute(tag, "rel") === "canonical") ?? "", "href");
  if (canonical !== url) fail(path, `canonical is "${canonical}"`);
  if (/noindex/.test(meta(html, "robots"))) fail(path, "listed in the sitemap but marked noindex");
  for (const key of ["og:title", "og:description", "og:image", "og:url", "og:site_name", "twitter:card", "twitter:title", "twitter:image"]) if (!meta(html, key)) fail(path, `no ${key}`);
  const headings = tags(html, "h1").length;
  if (headings !== 1) fail(path, `${headings} h1 headings`);
  for (const image of tags(html, "img")) if (!/\salt="/.test(image)) fail(path, `image without alt: ${attribute(image, "src")}`);
}

/** Returns the page's title, description and internal links for the whole-site checks. */
async function checkPage(url) {
  const path = pathOf(url);
  const response = await get(path);
  if (response.status !== 200) return fail(path, `status ${response.status}`);
  if (/noindex/.test(response.headers.get("x-robots-tag") ?? "")) fail(path, "noindex header on a public page");
  const html = await response.text();
  checkTags(url, path, html);
  checkJsonLd(path, html);
  const links = tags(html, "a").map((tag) => attribute(tag, "href").split("#")[0]).filter((href) => href.startsWith("/") && !href.startsWith("//"));
  return { path, title: html.match(/<title>([^<]*)<\/title>/)?.[1], description: meta(html, "description"), links };
}

function checkDuplicates(pages, key) {
  const seen = new Map();
  for (const page of pages) {
    if (seen.has(page[key])) fail(page.path, `same ${key} as ${seen.get(page[key])}`);
    else seen.set(page[key], page.path);
  }
}

async function checkLinks(pages) {
  const known = new Set(pages.map((page) => page.path));
  const links = new Map(pages.flatMap((page) => page.links.map((link) => [link, page.path])));
  for (const [link, from] of links) {
    if (known.has(link)) continue;
    let response = await get(link);
    for (let hop = 0; hop < 3 && response.status >= 300 && response.status < 400; hop++) response = await get(pathOf(response.headers.get("location")));
    const soft404 = response.status === 200 && (await response.text()).includes("NEXT_HTTP_ERROR_FALLBACK;404");
    if (response.status >= 400 || soft404) fail(from, `broken link ${link}`);
  }
}

async function checkPrivate() {
  for (const path of privatePaths) {
    const response = await get(path);
    if (!/noindex/.test(response.headers.get("x-robots-tag") ?? "")) fail(path, "private address without a noindex header");
  }
}

async function checkStatusCodes() {
  const missing = await get("/en/no-such-page");
  if (missing.status !== 404) fail("/en/no-such-page", `status ${missing.status}, expected 404`);
  const region = await get("/rwanda/en/about");
  if (region.status !== 308) fail("/rwanda/en/about", `status ${region.status}, expected 308`);
}

await checkRobots();
const urls = await sitemapUrls();
const pages = (await Promise.all(urls.map(checkPage))).filter(Boolean);
checkDuplicates(pages, "title");
checkDuplicates(pages, "description");
await checkLinks(pages);
await checkPrivate();
await checkStatusCodes();

console.log(`Checked ${pages.length} of ${urls.length} sitemap pages at ${base}`);
console.log(failures.length ? `${failures.length} problem(s):\n  ${failures.join("\n  ")}` : "No problems found.");
process.exit(failures.length ? 1 : 0);
