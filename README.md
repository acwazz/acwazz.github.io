# emanueleaddis.it

Monorepo for my personal website. One shared content source, two UIs:

- `shared/src/` — shared implementation: `content/` (Markdown + TOML frontmatter, source
  of truth for both UIs), `assets/` (fonts, favicon shared across UIs), and the content +
  search-index build pipeline (`build.ts`, `search-keys.ts`).
- `terminal/` — SolidJS terminal UX, built with Bun. Default UI, served at `/`.
- `classic/` — [Zola](https://getzola.org) site with the
  [Apollo](https://github.com/not-matthias/apollo) theme (git submodule). Served at
  `/classic/`.

Mode preference is remembered in `localStorage` (`ui-mode`); terminal has a `classic`
command, classic has a `[>_ terminal]` link.

## Dev setup

1. `git submodule update --init` — required first, the Zola theme is a submodule.
2. `just install` — pulls the Zola image and runs `bun install` in `terminal/`.
3. `just -l` to see all available commands.

## Commands

Run from the repo root:

- `just build` — builds both UIs into `dist/` (terminal at `/`, classic at `/classic/`).
- `just build-terminal` — content pipeline + SolidJS build into `dist/`.
- `just build-classic` — syncs `shared/src/content/` and `shared/src/assets/` into
  `classic/`, then builds Zola into `dist/classic/`.
- `just rundev` — builds and serves `dist/` on `http://localhost:8000`.

There are no tests, linters, or formatters. Verify changes by building.

## Deploy

Publishing is release-driven: `.github/workflows/publish.yml` runs on a published GitHub
release (or manual dispatch), builds both UIs, and deploys `dist/` to GitHub Pages.

## Roadmap

Zola is planned to be replaced by a second SolidJS/Bun build so both UIs share one
content pipeline and one toolchain. See [`docs/classic-solidjs.md`](docs/classic-solidjs.md)
for the migration plan.
