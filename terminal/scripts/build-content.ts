import { readdir, readFile, writeFile } from "node:fs/promises";
import { resolve, basename } from "node:path";
import { parse as parseToml } from "smol-toml";
import MarkdownIt from "markdown-it";
import { createHighlighter, bundledLanguages } from "shiki";

type Frontmatter = Record<string, any>;

type PageNode = {
  kind: "page";
  name: string;
  path: string;
  title: string;
  description?: string;
  date?: string;
  tags?: string[];
  weight?: number;
  extra?: Record<string, any>;
  html: string;
};

type DirNode = {
  kind: "dir";
  name: string;
  path: string;
  title: string;
  description?: string;
  weight?: number;
  html: string;
  children: Array<DirNode | PageNode>;
};

const contentDir = resolve(import.meta.dir, "../../content");
const outFile = resolve(import.meta.dir, "../src/content.generated.json");

function parseDoc(raw: string): { fm: Frontmatter; body: string } {
  const m = raw.match(/^\+\+\+\s*\r?\n([\s\S]*?)\r?\n\+\+\+\s*\r?\n?/);
  if (!m) return { fm: {}, body: raw };
  let fm: Frontmatter = {};
  try {
    fm = parseToml(m[1]) as Frontmatter;
  } catch (err) {
    console.warn(`Failed to parse frontmatter: ${err}`);
  }
  return { fm, body: raw.slice(m[0].length) };
}

async function collectLanguages(dir: string, langs: Set<string>): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const abs = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      await collectLanguages(abs, langs);
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      const raw = await readFile(abs, "utf8");
      for (const m of raw.matchAll(/^```([A-Za-z0-9_+-]+)/gm)) {
        const lang = m[1].toLowerCase();
        if (bundledLanguages[lang]) langs.add(lang);
      }
    }
  }
}

const langs = new Set<string>(["text"]);
await collectLanguages(contentDir, langs);

const highlighter = await createHighlighter({
  themes: ["ayu-dark", "everforest-light"],
  langs: [...langs],
});

const md = new MarkdownIt({ html: true, linkify: true });

md.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx];
  const info = (token.info || "").trim().split(/\s+/)[0].toLowerCase();
  const lang = info && bundledLanguages[info] ? info : "text";
  const html = highlighter.codeToHtml(token.content, {
    lang,
    themes: { light: "everforest-light", dark: "ayu-dark" },
    defaultColor: false,
  });
  return `<div class="term-codeblock">${html}</div>\n`;
};

md.renderer.rules.image = (tokens, idx) => {
  const token = tokens[idx];
  const alt = md.utils.escapeHtml(token.content || "");
  const src = md.utils.escapeHtml(token.attrGet("src") || "");
  return `<span class="term-image">[image: ${alt}] ${src}</span>`;
};

const render = (body: string): string => md.render(body);

function formatDate(value: any): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

function joinPath(parent: string, name: string): string {
  return parent === "/" ? `/${name}` : `${parent}/${name}`;
}

function sortChildren(children: Array<DirNode | PageNode>, sortBy?: string) {
  const byTitle = (a: DirNode | PageNode, b: DirNode | PageNode) =>
    a.title.localeCompare(b.title);
  switch (sortBy) {
    case "title":
      children.sort(byTitle);
      break;
    case "weight":
      children.sort(
        (a, b) => (a.weight ?? 0) - (b.weight ?? 0) || byTitle(a, b),
      );
      break;
    case "date":
      children.sort((a, b) => {
        const ad = a.kind === "page" ? a.date ?? "" : "";
        const bd = b.kind === "page" ? b.date ?? "" : "";
        return bd.localeCompare(ad) || byTitle(a, b);
      });
      break;
    default:
      children.sort(byTitle);
  }
}

async function buildDir(absDir: string, relDir: string): Promise<DirNode | null> {
  const entries = await readdir(absDir, { withFileTypes: true });

  let sectionFm: Frontmatter = {};
  let sectionHtml = "";
  const indexEntry = entries.find(
    (e) => e.isFile() && e.name === "_index.md",
  );
  if (indexEntry) {
    const { fm, body } = parseDoc(
      await readFile(resolve(absDir, indexEntry.name), "utf8"),
    );
    if (fm.draft === true) return null;
    sectionFm = fm;
    sectionHtml = render(body);
  }

  const node: DirNode = {
    kind: "dir",
    name: relDir ? basename(absDir) : "",
    path: relDir ? `/${relDir}` : "/",
    title: sectionFm.title || (relDir ? basename(absDir) : "home"),
    description: sectionFm.description,
    weight: typeof sectionFm.weight === "number" ? sectionFm.weight : undefined,
    html: sectionHtml,
    children: [],
  };

  for (const entry of entries) {
    if (entry.isDirectory()) {
      const child = await buildDir(
        resolve(absDir, entry.name),
        relDir ? `${relDir}/${entry.name}` : entry.name,
      );
      if (child) node.children.push(child);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    if (entry.name === "_index.md") continue;

    const { fm, body } = parseDoc(
      await readFile(resolve(absDir, entry.name), "utf8"),
    );
    if (fm.draft === true) continue;

    const name = entry.name.replace(/\.md$/, "");
    node.children.push({
      kind: "page",
      name,
      path: joinPath(node.path, name),
      title: fm.title || name,
      description: fm.description,
      date: formatDate(fm.date),
      tags: Array.isArray(fm.extra?.tags) ? fm.extra.tags : undefined,
      weight: typeof fm.weight === "number" ? fm.weight : undefined,
      extra: fm.extra && typeof fm.extra === "object" ? fm.extra : undefined,
      html: render(body),
    });
  }

  sortChildren(node.children, sectionFm.sort_by);
  return node;
}

const root = await buildDir(contentDir, "");
if (!root) throw new Error("Root content/_index.md is missing or draft");

await writeFile(
  outFile,
  JSON.stringify({ generatedAt: new Date().toISOString(), root }, null, 2),
);

console.log(`Built terminal content → ${outFile}`);
