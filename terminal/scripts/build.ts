import { solidPlugin } from "./solid-plugin";
import { cp, mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";

const appDir = resolve(import.meta.dir, "..");
const repoRoot = resolve(appDir, "..");
const dist = resolve(repoRoot, "dist");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

const result = await Bun.build({
  entrypoints: [resolve(appDir, "index.html")],
  outdir: dist,
  plugins: [solidPlugin()],
  minify: true,
  target: "browser",
  define: { "process.env.NODE_ENV": '"production"' },
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

await cp(
  resolve(repoRoot, "shared/src/assets/fonts/CascadiaMono"),
  resolve(dist, "fonts/CascadiaMono"),
  { recursive: true },
);
await mkdir(resolve(dist, "imgs"), { recursive: true });
await cp(
  resolve(repoRoot, "shared/src/assets/imgs/favicon.png"),
  resolve(dist, "imgs/favicon.png"),
);

console.log("Built terminal → dist");
