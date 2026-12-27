import type { DirNode, PageNode, TocEntry } from "../../shared/src/build";
import { escapeHtml } from "./layout";

function pageHeader(title: string): string {
  return `<h1 class="page-header">${escapeHtml(title)}</h1>`;
}

export function homePage(root: DirNode): string {
  return `${pageHeader(root.title)}
<div class="prose">${root.html}</div>`;
}

export function devSectionPage(dev: DirNode): string {
  const pages = dev.children.filter((c): c is PageNode => c.kind === "page");
  const items = pages
    .map((p) => {
      const tags = (p.extra?.tags ?? []).slice(0, 4);
      return `<li class="card">
  <a class="card-title" href="/classic${p.path}/">${escapeHtml(p.title)}</a>
  ${p.description ? `<p class="card-desc">${escapeHtml(p.description)}</p>` : ""}
  ${tags.length ? `<div class="card-tags">${tags.map((t: string) => `<span class="tag">#${escapeHtml(t)}</span>`).join(" ")}</div>` : ""}
</li>`;
    })
    .join("\n");

  return `${pageHeader(dev.title)}
${dev.html ? `<div class="prose">${dev.html}</div>` : ""}
<ul class="cards">${items}</ul>
<div class="section-link">
  <a href="/classic/dev/experience/">Career &amp; Experience →</a>
</div>`;
}

export function experiencePage(experience: DirNode): string {
  const entries = experience.children.filter((c): c is PageNode => c.kind === "page");
  const cards = entries
    .map((p) => {
      const extra = p.extra ?? {};
      const tags: string[] = extra.tags ?? [];
      const searchable = escapeHtml(
        [p.title, extra.company, tags.join(" "), p.html.replace(/<[^>]*>/g, " ")]
          .filter(Boolean)
          .join(" ")
          .toLowerCase(),
      );
      return `<li class="timeline-card" data-search="${searchable}">
  <div class="timeline-header">
    <div>
      <h3 class="timeline-title">${escapeHtml(p.title)}</h3>
      <div class="timeline-company">
        ${extra.company_url ? `<a href="${extra.company_url}" target="_blank" rel="noopener">${escapeHtml(extra.company ?? "")}</a>` : escapeHtml(extra.company ?? "")}
      </div>
    </div>
    <div class="timeline-meta">
      <span>${escapeHtml(extra.dates ?? "")}</span>
      <span>${extra.location?.toLowerCase() === "remote" ? "🏠" : "📍"} ${escapeHtml(extra.location ?? "")}</span>
    </div>
  </div>
  <div class="timeline-body">${p.html}</div>
  ${tags.length ? `<div class="card-tags">${tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join(" ")}</div>` : ""}
</li>`;
    })
    .join("\n");

  return `${pageHeader("Career & Experience")}
<p class="intro">A chronological overview of my professional journey, technical expertise, and education.</p>
<input id="timeline-filter" type="text" placeholder="Filter experience…" autocomplete="off" />
<ul class="timeline">${cards}</ul>`;
}

function tocHtml(toc: TocEntry[]): string | undefined {
  if (!toc.length) return undefined;
  return `<div class="toc"><div class="toc-title">Contents</div><ul>${toc
    .map((t) => `<li class="toc-${t.level}"><a href="#${t.id}">${escapeHtml(t.title)}</a></li>`)
    .join("")}</ul></div>`;
}

export function articlePage(page: PageNode): { body: string; aside?: string } {
  const extra = page.extra ?? {};
  const meta: string[] = [];
  if (page.date) meta.push(`Posted on <time>${escapeHtml(page.date)}</time>`);
  const links: string[] = [];
  if (extra.github) links.push(`<a class="btn" href="${extra.github}" target="_blank" rel="noopener">GitHub</a>`);
  if (extra.demo) links.push(`<a class="btn" href="${extra.demo}" target="_blank" rel="noopener">Website</a>`);

  const body = `<article>
${pageHeader(page.title)}
<div class="meta">
  ${links.length ? `<span class="article-links">${links.join(" ")}</span>` : ""}
  ${meta.join(" :: ")}
  ${page.topics?.length ? `<span>${page.topics.map((t) => `<a class="post-tag" href="/classic/topics/${encodeURIComponent(t)}/">${escapeHtml(t)}</a>`).join(" ")}</span>` : ""}
</div>
<section class="prose">${page.html}</section>
</article>`;
  return { body, aside: tocHtml(page.toc) };
}

export function topicsIndexPage(topics: Record<string, string[]>): string {
  const names = Object.keys(topics).sort();
  const items = names
    .map((name) => `<li><a href="/classic/topics/${encodeURIComponent(name)}/">${escapeHtml(name)}</a> (${topics[name].length})</li>`)
    .join("");
  return `${pageHeader("Topics")}
<ul class="topic-list">${items || "<li>(no topics)</li>"}</ul>`;
}

export function topicTermPage(name: string, pages: PageNode[]): string {
  const items = pages
    .map((p) => `<li><a href="/classic${p.path}/">${escapeHtml(p.title)}</a></li>`)
    .join("");
  return `${pageHeader(`Topic: ${name}`)}
<ul class="topic-pages">${items}</ul>`;
}

export function notFoundPage(): string {
  return `${pageHeader("404")}
<p>Page not found :(</p>`;
}
