# Terminal mode — design & implementation plan

Add a second way to browse the site: a browser terminal that renders the same content as the
current static website, but as a shell, with Markdown formatting shown in terminal style
(bold, italic, colors). The terminal is the default landing view; the current site stays
one switch away.

The site becomes a monorepo with one shared content source and two independent UIs:

```
repo root
├── content/        # shared source of truth for every UX (Markdown + frontmatter)
├── classic/        # Zola website (the current static site)
├── terminal/       # terminal UX — SolidJS app, compiled with Bun
├── docs/           # plans and docs (this file)
└── justfile        # root task runner: build both UIs, deploy output
```

## Goals

- Two UIs over the same content:
  1. **Classic** (`classic/`) — the current Zola static site.
  2. **Terminal** (`terminal/`) — a full-screen browser terminal for navigating and reading
     content.
- `content/` is the single source of truth; adding a Markdown page there shows up in both
  UIs after a build.
- Terminal output respects Markdown: headings, **bold**, *italic*, inline code, code blocks
  (syntax-colored), links, lists, quotes, tables — styled like opencode's terminal output.
- Landing defaults to **terminal**.
- Switching is possible from a **switch button** in classic and from the `classic` command
  in terminal (plus a button in terminal to classic / a link in classic to terminal).
- The choice persists across pages and visits.

## Non-goals

- No new content authoring format; content stays Markdown + TOML frontmatter as today.
- Not a real PTY / shell: terminal commands only browse content and switch UX.
- No framework reuse between UIs: they are separate builds sharing only `content/` (and
  visual assets where convenient).

## Shared content contract

- `content/` keeps the exact Zola layout and frontmatter (`+++` TOML: `title`,
  `description`, `template`, `sort_by`, `weight`, `date`, `draft`, `[extra]`).
- Both UIs read the same files; neither owns or rewrites them.
- Images/assets referenced by content stay with the content they belong to as today.

## Classic (Zola) changes

Zola always reads `<root>/content`, so:

- Move the current Zola project into `classic/`: `config.toml`, `templates/`, `static/`,
  `themes/` (the `apollo` submodule), and its build config.
- Before each Zola build, mirror the shared `content/` into `classic/content/` (a
  build-step copy; `classic/content` is gitignored). This is the reliable path; a symlink
  is an unverified optimization.
- Serve classic under `/classic/` (so the terminal can own `/`):
  - `base_url = "https://emanueleaddis.it/classic/"` (verify Zola's handling of a base
    path; expected to prefix generated URLs/feeds).
  - Build output goes to the deploy directory's `classic/` subfolder.
- Add a small "terminal" switch link (e.g. `[>_ terminal]`) linking to the equivalent
  terminal route for the current page. Implemented in the theme/template override.

## Terminal app (`terminal/`) — SolidJS + Bun

### Stack

- **SolidJS** UI with TypeScript, bundled by **Bun** (`Bun.build` with
  `bun-plugin-solid` for the Solid JSX transform).
- Static output (no server): `index.html` + hashed JS/CSS assets, deployed at `/`.
- Dev/build scripts live in `terminal/package.json`; Bun is the package manager and
  runtime. Vite is not required.

### Content build step (Bun)

- `terminal/scripts/build-content.ts` runs before the app build:
  - Reads `../content/**/*.md`, parses TOML frontmatter (e.g. `smol-toml`), respects
    `draft` and section ordering/weights.
  - Parses Markdown (e.g. `markdown-it`) into a terminal-friendly block/inline tree
    (headings, paragraph, strong, em, code, code block, link, list, quote, table, hr).
  - Syntax-highlights fenced code at build time (e.g. Shiki, using themes matching the
    current ayu-dark / everforest-light palette) and stores colored tokens, so the
    terminal keeps highlighted code without a runtime highlighter.
  - Emits a generated module/JSON (e.g. `terminal/src/content.generated.json`, gitignored)
    consumed and bundled by the app.
- The virtual filesystem for navigation is derived from the same content tree: sections
  are directories, pages are leaves, titles come from frontmatter.

### Terminal UI

- Full-screen, monospace (`Cascadia Mono`, copied/reused from the existing fonts), prompt
  line such as `visitor@emanueleaddis.it:~$ `.
- Dark/light follows the site's existing theme; colors reuse the giallo/overrides palette.
- Startup output: short banner + hints (`help`, `classic`), then prompt.
- Commands:

  | Command | Behavior |
  |---|---|
  | `help` | List commands and usage. |
  | `ls [path]` | Sections as `/dir`, pages by title. |
  | `cd <path>` | Move in the content tree; prompt updates. `cd` / `cd /` → home. |
  | `cat <file>` | Print a page with terminal Markdown formatting. |
  | `classic` | Navigate to the classic UI for the same page. |
  | `pwd` | Show the current virtual path. |
  | `clear` | Clear the screen. |

  Plus history (Up/Down), Tab completion, Ctrl+L clear, unknown-command error pointing at
  `help`.
- Keyboard-first and focused on load; output region `aria-live="polite"`; labeled input;
  visible focus ring.
- Markdown rendering maps the parsed tree to Solid-rendered styled spans: bold, italic,
  accent-colored headings/code/links, lists and quotes with terminal markers, code blocks
  with the build-time highlight colors, images as `[image: alt]` + URL.

### Routes and switching

- Terminal owns `/` as a client-side SPA. Routes are **hash-based**
  (`/#/dev/experience/1-globant-l3`), so GitHub Pages needs no rewrite/404 fallback and a
  page can be linked directly.
- `classic` in terminal navigates to the classic URL for the current page
  (`/classic/<path>/`), falling back to `/classic/` when the page has no classic route.
- Classic's switch link navigates to the terminal route for the same path
  (`/#/<path>`), falling back to `/`.
- Mode preference in `localStorage` (`ui-mode`: `terminal` | `classic`): first visit with
  no value lands in terminal; if the stored value is `classic`, visiting `/` redirects to
  `/classic/` (and the switch back sets it to `terminal`). Storage blocked → default each
  load; switching still works.

## Build, deploy, and tooling

- Root `justfile` orchestrates:
  - `sync-content`: copy `content/` → `classic/content/`.
  - `build-classic`: sync, then build Zola (pinned v0.22.1 image) into
    `dist/classic/`.
  - `build-terminal`: Bun content build + Solid build into `dist/`.
  - `build`: both, into one `dist/` (terminal at `/`, classic at `/classic/`), plus
    `CNAME` / static root files.
- Deployment stays release-driven via GitHub Actions, updated to run Bun and Zola and
  publish `dist/`.
- The `themes/apollo` submodule path moves to `classic/themes/apollo` (update
  `.gitmodules`).
- Optional shared assets: fonts/favicon live in `classic/static` today; the terminal build
  copies what it needs, or they move to a small shared `assets/` later.

## Edge cases & risks

- **Zola base path**: verify `base_url` with `/classic/` subpath; if it misbehaves, keep
  classic at root and move terminal to a subpath instead — decide during step 1.
- **Duplicate URLs / SEO**: classic and terminal expose the same content under two URLs;
  set canonical links (classic pages point to their canonical location) and keep
  `sitemap.xml` sensible.
- **Content sync drift**: `classic/content` must stay gitignored and always be synced by
  the build, never edited by hand.
- **Beta dependencies**: `bun-plugin-solid` is a small community plugin; if it proves
  unmaintained, fall back to a tiny local Bun plugin wrapping `babel-preset-solid`.
- **Accessibility**: terminal is keyboard-first with labeled input and `aria-live`; the
  classic UI remains the full semantic path.
- **No-JS**: classic still works without JS; terminal requires JS (it is an app).
- **Mobile**: terminal works with the soft keyboard; classic switch is always reachable;
  the classic UX stays available.
- **Theme parity**: terminal colors keyed off the existing light/dark palette; check
  contrast.
- **Hash routes and classic pages**: map path → classic URL and back; handle taxonomy
  pages (`/topics/`) and pages without a terminal equivalent.

## Phases

1. **Monorepo scaffolding**: create `classic/` (move Zola files, submodule, config) and
   `terminal/` (SolidJS + Bun skeleton); wire content sync, root `justfile`, and both
   builds into `dist/`; verify classic still builds and serves unchanged under
   `/classic/`.
2. **Terminal shell**: Solid terminal UI, prompt, input, history, `help`, `clear`,
   `classic` navigation, route handling, mode preference and redirects.
3. **Content pipeline + navigation**: Bun content build (frontmatter + Markdown AST +
   virtual FS); `ls`, `cd`, `pwd`, `cat`.
4. **Markdown rendering**: styled blocks/inlines (bold, italic, headings, links, lists,
   quotes, tables, images) and build-time code highlighting.
5. **Switch UX + polish**: classic switch link, theme colors, accessibility, mobile,
   canonical links.
6. **Verify**: `just build`; check `/` terminal, `/classic/`, several content pages in
   both UIs, both themes, phone width, and a direct hash link.

## Open questions

- Terminal under `/` with classic under `/classic/` (proposed) — or classic at root and
  terminal under a subpath?
- Hash-based terminal routes (proposed, no host rewrites) vs clean URLs with a 404
  fallback?
- Should `/topics/` taxonomy pages appear in the terminal tree?
- File names in terminal: slugs (`cd dev/experience`, `cat 1-globant-l3`) or friendlier
  title-based names?
