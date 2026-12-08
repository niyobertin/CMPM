// Bundles the API (and @cmp/shared) into dist/server.js, and the seed into dist/seed.js so it can run
// inside the production image (`node dist/seed.js`). Node packages stay external.
import { build } from "esbuild";
import { readFileSync } from "node:fs";

const { dependencies } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
const external = Object.keys(dependencies).filter((name) => !name.startsWith("@cmp/"));

await build({
  entryPoints: { server: "src/server.ts", seed: "scripts/seed.ts" },
  outdir: "dist",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  sourcemap: true,
  external,
  banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" },
});
console.log("Built dist/server.js and dist/seed.js");
