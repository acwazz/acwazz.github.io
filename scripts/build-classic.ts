import { mkdir, writeFile, cp, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { Feed } from "feed";
import { SitemapStream, streamToPromise } from "sitemap";
import { buildContentModel } from "../src/common/build";
import type { DirNode, PageNode } from "../src/common/build";
import { layout } from "../src/classic/layout";
import {
  homePage,
  devSectionPage,
  experiencePage,
  articlePage,
  topicsIndexPage,
  topicTermPage,
  notFoundPage,
} from "../src/classic/pages";
function findNode(root: DirNode, path: string): DirNode | PageNode | undefined {
  if (path === "/") return root;
  let node: DirNode | PageNode = root;
  for (const seg of path.slice(1).split("/")) {
    if (node.kind !== "dir") return undefined;
    const next: DirNode | PageNode | undefined = node.children.find((c) => c.name === seg);
    if (!next) return undefined;
    node = next;
  }
  return node;
}

const repoRoot = resolve(import.meta.dir, "..");
const appDir = resolve(repoRoot, "src/classic");
const contentDir = resolve(repoRoot, "src/content");
const dist = resolve(repoRoot, "dist/classic");
const baseUrl = process.env.BASE_URL ?? "https://emanueleaddis.it/classic";

const model = await buildContentModel(contentDir);

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

async function writePage(path: string, html: string) {
  const dir = path === "/" ? dist : resolve(dist, path.replace(/^\//, ""));
  await mkdir(dir, { recursive: true });
  await writeFile(resolve(dir, "index.html"), html);
}

function findDir(path: string): DirNode | undefined {
  const node = findNode(model.root, path);
  return node?.kind === "dir" ? node : undefined;
}

// Home
await writePage("/", layout({ title: "", description: model.root.description, path: "/", body: homePage(model.root) }));

// Dev section
const dev = findDir("/dev");
if (dev) {
  await writePage("/dev", layout({ title: dev.title, path: "/dev", body: devSectionPage(dev) }));

  for (const child of dev.children) {
    if (child.kind === "page") {
      const { body, aside } = articlePage(child);
      await writePage(
        child.path,
        layout({ title: child.title, description: child.description, path: child.path, body, aside }),
      );
    }
  }

  const experience = findDir("/dev/experience");
  if (experience) {
    await writePage(
      "/dev/experience",
      layout({ title: "Career & Experience", path: "/dev/experience", body: experiencePage(experience) }),
    );
    for (const child of experience.children) {
      if (child.kind === "page") {
        const { body, aside } = articlePage(child);
        await writePage(
          child.path,
          layout({ title: child.title, description: child.description, path: child.path, body, aside }),
        );
      }
    }
  }
}

// Topics taxonomy
await writePage("/topics", layout({ title: "Topics", path: "/topics", body: topicsIndexPage(model.topics) }));
for (const [name, paths] of Object.entries(model.topics)) {
  const pages = paths
    .map((p) => findNode(model.root, p))
    .filter((n): n is PageNode => !!n && n.kind === "page");
  await writePage(
    `/topics/${name}`,
    layout({ title: `Topic: ${name}`, path: `/topics/${name}`, body: topicTermPage(name, pages) }),
  );
}

// 404
await writeFile(resolve(dist, "404.html"), layout({ title: "404", path: "/404", body: notFoundPage() }));

// robots.txt
await writeFile(resolve(dist, "robots.txt"), `Sitemap: ${baseUrl}/sitemap.xml\n`);

// sitemap.xml
function collectPaths(node: DirNode, acc: string[]) {
  acc.push(node.path === "/" ? "/" : `${node.path}/`);
  for (const child of node.children) {
    if (child.kind === "dir") collectPaths(child, acc);
    else acc.push(`${child.path}/`);
  }
}
const allPaths: string[] = [];
collectPaths(model.root, allPaths);
const sitemapStream = new SitemapStream();
for (const p of allPaths) sitemapStream.write({ url: p === "/" ? baseUrl + "/" : `${baseUrl}${p}` });
sitemapStream.end();
const sitemapXml = await streamToPromise(sitemapStream);
await writeFile(resolve(dist, "sitemap.xml"), sitemapXml);

// Feeds (atom.xml / rss.xml) — only real, dated pages across the site
const feed = new Feed({
  title: "Emanuele Addis",
  description: "My personal website!",
  id: baseUrl,
  link: baseUrl,
  language: "en",
  copyright: "Emanuele Addis",
});
function collectDatedPages(node: DirNode, acc: PageNode[]) {
  for (const child of node.children) {
    if (child.kind === "dir") collectDatedPages(child, acc);
    else if (child.date) acc.push(child);
  }
}
const datedPages: PageNode[] = [];
collectDatedPages(model.root, datedPages);
datedPages.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
for (const page of datedPages) {
  feed.addItem({
    title: page.title,
    id: `${baseUrl}${page.path}/`,
    link: `${baseUrl}${page.path}/`,
    description: page.description ?? "",
    date: new Date(page.date!),
  });
}
await writeFile(resolve(dist, "atom.xml"), feed.atom1());
await writeFile(resolve(dist, "rss.xml"), feed.rss2());

// Search data for the client bundle + static assets
await writeFile(
  resolve(appDir, "search-data.generated.json"),
  JSON.stringify({ index: model.searchIndex, docs: model.searchDocs }),
);

const bundle = await Bun.build({
  entrypoints: [resolve(appDir, "app.client.ts")],
  outdir: dist,
  naming: "app.js",
  minify: true,
  target: "browser",
});
if (!bundle.success) {
  for (const log of bundle.logs) console.error(log);
  process.exit(1);
}

await cp(resolve(repoRoot, "src/assets/css/classic.css"), resolve(dist, "style.css"));
await cp(resolve(repoRoot, "src/assets/fonts/CascadiaMono"), resolve(dist, "fonts/CascadiaMono"), {
  recursive: true,
});
await mkdir(resolve(dist, "imgs"), { recursive: true });
await cp(resolve(repoRoot, "src/assets/imgs/favicon.png"), resolve(dist, "imgs/favicon.png"));

console.log(`Built classic → ${dist}`);
