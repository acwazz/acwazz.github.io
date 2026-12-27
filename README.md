# emanueleaddis.it

Personal website, single Bun/TypeScript package, one shared content source, two UIs:

- `src/common/` — shared content pipeline used by both UIs: `build.ts` (parses
  `src/content/` into a content tree + Fuse.js search index) and `search-keys.ts`.
- `src/content/` — Markdown + TOML frontmatter (source of truth for both UIs).
- `src/assets/` — fonts/favicon shared by both UIs.
- `src/terminal/` — SolidJS terminal UX. Default UI, served at `/`.
- `src/classic/` — a small framework-free static site generator (plain HTML strings,
  Fuse.js search, `feed`/`sitemap` for feeds and sitemap). Served at `/classic/`.
- `scripts/` — build scripts for both UIs (`build-terminal*.ts`, `build-classic.ts`,
  `solid-plugin.ts`).

Mode preference is remembered in `localStorage` (`ui-mode`); terminal has a `classic`
command, classic has a `[>_ terminal]` link.

## Dev setup

1. `just install` (or `bun install`).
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
