# emanueleaddis.it

Monorepo for my personal website. One shared content source, two UIs:

- `shared/src/` — shared implementation: `content/` (Markdown + TOML frontmatter, source
  of truth for both UIs), `assets/` (fonts, favicon shared across UIs), and the content +
  search-index build pipeline (`build.ts`, `search-keys.ts`).
- `terminal/` — SolidJS terminal UX, built with Bun. Default UI, served at `/`.
- `classic/` — a small framework-free Bun/TypeScript static site generator (plain HTML
  strings, Fuse.js search, `feed`/`sitemap` for feeds and sitemap). Served at `/classic/`.

Mode preference is remembered in `localStorage` (`ui-mode`); terminal has a `classic`
command, classic has a `[>_ terminal]` link.

## Dev setup

1. `just install` (or `bun install` at the repo root) — Bun workspaces (`terminal`,
   `classic`) share one lockfile.
2. `just -l` to see all available commands.

## Commands

Run from the repo root:

- `just build` — builds both UIs into `dist/` (terminal at `/`, classic at `/classic/`).
- `just build-terminal` — content pipeline + SolidJS build into `dist/`. Must run before
  `build-classic` since it clears `dist/`.
- `just build-classic` — runs the classic static site generator into `dist/classic/`.
- `just rundev` — builds and serves `dist/` on `http://localhost:8000`.

There are no tests, linters, or formatters. Verify changes by building.

## Deploy

Publishing is release-driven: `.github/workflows/publish.yml` runs on a published GitHub
release (or manual dispatch), builds both UIs, and deploys `dist/` to GitHub Pages.
