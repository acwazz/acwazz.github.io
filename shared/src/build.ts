// Shared content pipeline, used by every UI that builds from `content/`.
// Parses frontmatter + Markdown once and produces one typed content tree plus a
// Lunr search index, so each UI (terminal, and the future Solid classic) renders
// from the same model instead of re-implementing parsing.
import { readdir, readFile } from "node:fs/promises";
import { resolve, basename } from "node:path";
import { parse as parseToml } from "smol-toml";
import MarkdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import { createHighlighter, bundledLanguages } from "shiki";
import Fuse from "fuse.js";
import { SEARCH_KEYS, type SearchDoc } from "./search-keys";

export type Frontmatter = Record<string, any>;

export type TocEntry = { id: string; title: string; level: number };

export type PageNode = {
  kind: "page";
  name: string;
  path: string;
  title: string;
  description?: string;
  date?: string;
  tags?: string[];
  topics?: string[];
  draft: boolean;
  weight?: number;
  extra?: Record<string, any>;
  html: string;
  /** flat list of h2/h3 headings with anchor ids, in document order */
  toc: TocEntry[];
};

export type DirNode = {
  kind: "dir";
  name: string;
  path: string;
  title: string;
  description?: string;
  weight?: number;
  draft: boolean;
  html: string;
  children: Array<DirNode | PageNode>;
};

export type ContentModel = {
  generatedAt: string;
  root: DirNode;
  /** topic (taxonomy term) -> page paths, mirrors Zola's `taxonomies.topics` */
  topics: Record<string, string[]>;
  /** Fuse.js documents, one per page */
  searchDocs: SearchDoc[];
  /** Fuse.js index serialized with `Fuse.createIndex(...).toJSON()`, for fast client load */
  searchIndex: object;
};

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
      children.sort((a, b) => (a.weight ?? 0) - (b.weight ?? 0) || byTitle(a, b));
      break;
    case "date":
      children.sort((a, b) => {
        const ad = a.kind === "page" ? (a.date ?? "") : "";
        const bd = b.kind === "page" ? (b.date ?? "") : "";
        return bd.localeCompare(ad) || byTitle(a, b);
      });
      break;
    default:
      children.sort(byTitle);
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Builds the shared content model from a `content/` directory.
 * @param contentDir absolute path to the content root.
 * @param includeDrafts set true to include `draft = true` pages/sections
 *   (mirrors Zola's `zola build --drafts`); defaults to false (production parity).
 */
export async function buildContentModel(
  contentDir: string,
  includeDrafts = false,
): Promise<ContentModel> {
  const langs = new Set<string>(["text"]);
  await collectLanguages(contentDir, langs);

  const highlighter = await createHighlighter({
    themes: ["ayu-dark", "everforest-light"],
    langs: [...langs],
  });

  const md = new MarkdownIt({ html: true, linkify: true });
  md.use(markdownItAnchor, { level: [2, 3] });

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

  function render(body: string): { html: string; toc: TocEntry[] } {
    const tokens = md.parse(body, {});
    const toc: TocEntry[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (token.type !== "heading_open") continue;
      const id = token.attrGet("id");
      const inline = tokens[i + 1];
      if (id && inline?.type === "inline") {
        toc.push({
          id,
          title: inline.content.replace(/<[^>]*>/g, "").trim(),
          level: Number(token.tag.slice(1)),
        });
      }
    }
    return { html: md.renderer.render(tokens, md.options, {}), toc };
  }

  const topics: Record<string, string[]> = {};
  const searchDocs: SearchDoc[] = [];

  function recordPage(page: PageNode) {
    for (const topic of page.topics ?? []) {
      (topics[topic] ??= []).push(page.path);
    }
    searchDocs.push({
      path: page.path,
      title: page.title,
      description: page.description,
      body: stripHtml(page.html),
      tags: [...(page.tags ?? []), ...(page.topics ?? [])],
    });
  }

  async function buildDir(absDir: string, relDir: string): Promise<DirNode | null> {
    const entries = await readdir(absDir, { withFileTypes: true });

    let sectionFm: Frontmatter = {};
    let sectionHtml = "";
    const indexEntry = entries.find((e) => e.isFile() && e.name === "_index.md");
    if (indexEntry) {
      const { fm, body } = parseDoc(await readFile(resolve(absDir, indexEntry.name), "utf8"));
      const draft = fm.draft === true;
      if (draft && !includeDrafts) return null;
      sectionFm = fm;
      sectionHtml = render(body).html;
    }

    const node: DirNode = {
      kind: "dir",
      name: relDir ? basename(absDir) : "",
      path: relDir ? `/${relDir}` : "/",
      title: sectionFm.title || (relDir ? basename(absDir) : "home"),
      description: sectionFm.description,
      weight: typeof sectionFm.weight === "number" ? sectionFm.weight : undefined,
      draft: sectionFm.draft === true,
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

      const { fm, body } = parseDoc(await readFile(resolve(absDir, entry.name), "utf8"));
      const draft = fm.draft === true;
      if (draft && !includeDrafts) continue;

      const name = entry.name.replace(/\.md$/, "");
      const rendered = render(body);
      const page: PageNode = {
        kind: "page",
        name,
        path: joinPath(node.path, name),
        title: fm.title || name,
        description: fm.description,
        date: formatDate(fm.date),
        tags: Array.isArray(fm.extra?.tags) ? fm.extra.tags : undefined,
        topics: Array.isArray(fm.taxonomies?.topics) ? fm.taxonomies.topics : undefined,
        draft,
        weight: typeof fm.weight === "number" ? fm.weight : undefined,
        extra: fm.extra && typeof fm.extra === "object" ? fm.extra : undefined,
        html: rendered.html,
        toc: rendered.toc,
      };
      node.children.push(page);
      recordPage(page);
    }

    sortChildren(node.children, sectionFm.sort_by);
    return node;
  }

  const root = await buildDir(contentDir, "");
  if (!root) throw new Error("Root content/_index.md is missing or draft");

  const searchIndex = Fuse.createIndex(SEARCH_KEYS, searchDocs);

  return {
    generatedAt: new Date().toISOString(),
    root,
    topics,
    searchDocs,
    searchIndex: searchIndex.toJSON(),
  };
}
