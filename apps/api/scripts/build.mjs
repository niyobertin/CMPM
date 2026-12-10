// Bundles the API (and @cmp/shared) into dist/server.js, plus the seed (dist/seed.js) and the off-site
// backup (dist/backup.js) so they can run inside the production image. Node packages stay external.
import { build } from "esbuild";
import { readFileSync } from "node:fs";

const { dependencies } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
const external = Object.keys(dependencies).filter((name) => !name.startsWith("@cmp/"));

await build({
  entryPoints: { server: "src/server.ts", seed: "scripts/seed.ts", backup: "scripts/backup.ts" },
  outdir: "dist",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  sourcemap: true,
  external,
  banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" },
});
console.log("Built dist/server.js, dist/seed.js and dist/backup.js");
