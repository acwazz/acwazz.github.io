// Minimal, framework-free HTML shell for the classic site. Deliberately not using
// Apollo/Zola templates or CSS — a fresh, simplified layout sharing only the visual
// language (palette, fonts) already established by the terminal UI.
export type NavLink = { label: string; href: string };

export const SOCIALS: NavLink[] = [
  { label: "github", href: "https://github.com/acwazz" },
  { label: "soundcloud", href: "https://soundcloud.com/emanuele-addis" },
  {
    label: "spotify",
    href: "https://open.spotify.com/intl-it/artist/32KsSdutnnbkiefiTeAeTT?si=At8nJehVSIah63-VW1-2lQ",
  },
  { label: "rss", href: "/classic/atom.xml" },
];

export const MENU: NavLink[] = [
  { label: "home", href: "/classic/" },
  { label: "dev", href: "/classic/dev/" },
];

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export type LayoutOptions = {
  title: string;
  description?: string;
  path: string; // absolute site path, e.g. "/classic/dev/experience/"
  body: string; // inner <main> html
  aside?: string; // optional right-rail html (e.g. table of contents)
};

export function layout(opts: LayoutOptions): string {
  const title = opts.title ? `${opts.title} — Emanuele Addis` : "Emanuele Addis";
  const description = escapeHtml(opts.description ?? "My personal website!");
  return `<!doctype html>
<html lang="en" class="dark light">
<head>
<meta charset="UTF-8" />
<meta http-equiv="X-UA-Compatible" content="IE=edge" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="description" content="${description}" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${description}" />
<title>${escapeHtml(title)}</title>
<link rel="icon" type="image/png" href="/classic/imgs/favicon.png" />
<link rel="alternate" type="application/atom+xml" href="/classic/atom.xml" />
<link rel="stylesheet" href="/classic/style.css" />
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
${nav()}
<div class="layout">
<main id="main">
${opts.body}
</main>
${opts.aside ? `<aside class="aside">${opts.aside}</aside>` : ""}
</div>
${footer()}
<script src="/classic/app.js" defer></script>
</body>
</html>`;
}

function nav(): string {
  const socials = SOCIALS.map(
    (s) => `<a class="nav-link" href="${s.href}" target="_blank" rel="me noopener noreferrer">${s.label}</a>`,
  ).join("");
  const menu = MENU.map((m) => `<a class="nav-link" href="${m.href}">&lt;${m.label}&gt;</a>`).join("");
  return `<nav class="nav">
  <div class="nav-group">
    <a class="nav-brand" href="/classic/">Emanuele Addis</a>
    ${socials}
  </div>
  <div class="nav-group">
    ${menu}
    <button class="nav-link" id="search-button" type="button" title="Search (Ctrl+K)">search</button>
    <button class="nav-link" id="theme-button" type="button">theme</button>
  </div>
</nav>
<div id="search-modal" class="search-modal" hidden>
  <div class="search-box" role="dialog" aria-label="Search">
    <input id="search-input" type="text" placeholder="Search..." autocomplete="off" spellcheck="false" />
    <div id="search-results" class="search-results"></div>
  </div>
</div>`;
}

function footer(): string {
  return `<a class="term-switch" href="/#/"
   onclick="try{localStorage.setItem('ui-mode','terminal')}catch(e){}; var p=location.pathname.replace(/^\\/classic/, '')||'/'; window.location.href='/#'.concat(p); return false;">[&gt;_ terminal]</a>`;
}
