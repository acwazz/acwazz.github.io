# Impeccable design review — findings

Run: delegated read-only Impeccable review (Assessment A inline + Assessment B via
`detect --json`; `measure align` on all pages). Target: whole site — `templates/*.html`,
`content/**`, `static/css/*`, theme `themes/apollo`; rendered pages `/`, `/dev/`,
`/dev/experience/`, `/dev/fastapi-response-schema/` at 1440×900, 1280×800 and 390×844.
Local Zola v0.22.1 build used (the live domain was unreachable from the review
environment).

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | No "no results" state on experience search (`F8`); no active-section indicator in nav |
| 2 | Match System / Real World | 2 | Literal markdown hashes `### ` on every heading (`F7`); slug title `fastapi-responseschema` (`F14`); `<home>` / `<dev>` labels |
| 3 | User Control and Freedom | 3 | Escape/back/toggle exist; search-clear is a non-focusable `<span>`, so keyboard users can't clear (`F9`) |
| 4 | Consistency and Standards | 2 | Page titles are `<div>`, not `h1` (`F1`); home has no structure while section pages do; heading-level skips |
| 5 | Error Prevention | 3 | Little input surface; no destructive actions; low risk by design |
| 6 | Recognition Rather Than Recall | 2 | Icon-only socials with no visible/labelled affordance (`F13`); heading riddle `### ` (`F7`) |
| 7 | Flexibility and Efficiency | 3 | `Ctrl+K` search shortcut works; keyboard focus works; no power-user extras (fine at this scale) |
| 8 | Aesthetic and Minimalist Design | 2 | Home is empty rather than minimal (`F4`); ~108-char body lines (`F6`); failing secondary/code contrast (`F2`,`F3`); side-tab slop (`F12`) |
| 9 | Error Recovery | 2 | No feedback path when a search matches nothing (`F8`) |
| 10 | Help and Documentation | n/a | No in-product help surface; the content itself is the product |
| **Total** | | **21/36** | **Acceptable (58%)** |

Applicable max is 36 (heuristic 10 marked n/a: no help surface on a static personal site).

## Design Specificity Verdict

**Partially authored, structurally generic exactly where it matters most.** The visual world
is genuinely this person's: Recursive Casual headings, a burnt-orange (light) / green (dark)
palette set via `overrides.css`, Cascadia Mono code, and a code-flavored "developer CLI"
grammar (angle-bracket menu, `# ` heading markers, icon nav). That reads as *authored for a
developer*, not default Apollo.

But the **home page is category-interchangeable**: "Hello there!" plus one paragraph, then
~700px of blank space and nothing else. PRODUCT.md's positioning — "career timeline,
technical writing, and music sit together" — is visible on `/dev` and `/dev/experience/` but
**not on the front door**, and the music half of the identity exists only as a 16px Spotify
icon. The biggest opportunity is making the home a real hub.

**Deterministic scan:** source scan (`templates` + `public`) = 4 `side-tab`, 3
`skipped-heading`, 2 `overused-font`. URL scan surfaced the real weight the source scan
can't see: `low-contrast` ×11+ (light `--text-2` and the entire light code theme), `side-tab`
×5 on experience, `undersized-ui-text` ×4 (card tags 10.3px at 390px), `line-length` ×1
(home), `flat-type-hierarchy` ×1 (article), `straggler` ×3. **False positives to discard:**
`overused-font` "Space Grotesk" — `overrides.css` repoints `--text-font`/`--header-font` to
Recursive, so Space Grotesk is declared but never applied. `measure align` returned 0
findings on all four pages — the layout grid itself is sound.

**Visual overlays:** none — no browser-automation injection was available in this run;
screenshots were captured with `impeccable shot`.

## Overall Impression

A likable, personal, code-flavored shell wrapped around three thin content pages. The career
page is the real asset and mostly works; the home page and the accessibility floor are where
it loses people. The craft gap is not decoration — it's that the front door doesn't sell the
person, and the light theme fails WCAG AA on its most-used secondary text and every code
block.

## What's Working

1. **A real identity, not a template.** Recursive Casual + burnt orange/green + monospace
   code gives the site a voice you can't mistake for a default theme. The `<home>`/`<dev>`
   menu is odd but it *is* memorable and on-brand for a developer.
2. **The experience timeline is genuinely good.** Collapsible cards with "Show Details", a
   live search over title/company/tags/content, and click-a-tag-to-filter is a
   content-aware pattern that serves both a recruiter skimming and an engineer reading
   detail.
3. **A solid reading base for articles.** 1.5 line-height, a right-rail TOC,
   copy-to-clipboard code buttons, and separate light/dark syntax themes — the bones are
   right; the light code theme's contrast is the only thing sinking it.

## Priority Issues

- **[F1 · P1] Page titles are `<div class="page-header">`, not headings.**
  **Why it matters:** Every page's title is invisible to the document outline; the only
  `<h1>` on each page is the hidden search modal ("Search"). Screen-reader users hear
  "Search" as the page's top heading, then jump to `h3` job titles — the
  `skipped-heading` findings are this bug's symptom.
  **Fix:** Render the page header as a real `<h1>` (keep the `.page-header` styling) and
  give the search modal's heading a lower level or `role="dialog"` label scope.
  **Suggested command:** `/impeccable harden`

- **[F2 · P1] Light-theme secondary text fails AA (2.7–2.8:1).**
  **Why it matters:** `--text-2` (#A89984) paints job locations, the `dev-subsection`
  label/description, and the experience intro accents. At 2.7:1 on `#fafafa` it's
  unreadable for low-vision users and fails WCAG AA outright.
  **Fix:** Darken light `--text-2` to ≈ `#6b6257` (≥4.5:1 on both `#fff` and `#fafafa`);
  keep the darker value out of placeholder-only roles.
  **Suggested command:** `/impeccable colorize`

- **[F3 · P1] The light code theme fails AA across nearly every token.**
  **Why it matters:** `giallo-light` (everforest-light) renders keywords, strings, comments,
  and types at 2.2–3.2:1 on `#fafafa`. Since the whole `/dev` section is code-heavy, the
  site's most valuable content is the least legible in light mode (the default).
  **Fix:** Swap to a higher-contrast light syntax theme (≥4.5:1 tokens) in `config.toml`,
  or ship a custom `giallo-light.css`.
  **Suggested command:** `/impeccable colorize`

- **[F4 · P1] The home page doesn't deliver the product's promise.**
  **Why it matters:** PRODUCT.md positions the site as career + writing + music in one
  place. The home shows one paragraph about music/homebrewing and a dusty icon row — no link
  to the career timeline, no projects, no music, no professional framing. A recruiter
  arriving from a shared link learns almost nothing before having to guess at `<dev>`.
  **Fix:** Turn home into a hub: a one-line professional positioning, and 3–4 entry points
  (Career & Experience, Writing/Projects, Music, contact). Reuse the existing
  `dev-subsection-btn` component — it already fits.
  **Suggested command:** `/impeccable shape`

- **[F6 · P2] Body line length ≈ 108 characters.**
  **Why it matters:** On the 920px page width the home paragraph runs ~108 chars/line, well
  past the 65–75ch comfort range; the eye loses its place. Same width caps article prose.
  **Fix:** Give body copy a `max-width: 70ch` (or reduce `--page-width` for prose
  containers). Keep cards/tables full width.
  **Suggested command:** `/impeccable layout`

## Persona Red Flags

- **Jordan (first-timer).** Sees "Hello there!" and no next step. `<home>` / `<dev>` read as
  literal HTML, not navigation. On articles, headings start with `### ` and look like broken
  Markdown (`F7`). The four social icons are unlabelled glyphs — Jordan can't tell Spotify
  from SoundCloud (`F13`). No confirmation anywhere that the search "worked" (`F8`).
- **Sam (accessibility).** Page titles aren't headings (`F1`) and heading levels skip
  `h1→h3` — screen-reader navigation is broken. Secondary text and code fail AA in light
  mode (`F2`,`F3`). The experience "clear search" × is a `<span>` with no tab stop, so
  keyboard-only users can't clear a query (`F9`). Focus rings are the 1px UA default —
  present but weak on the coloured primary.
- **Casey (mobile, one-handed).** Nav wraps onto two rows with the socials above the menu.
  Tap targets are all under the 44px minimum: socials 16×36, theme toggle 19.2², search 20²,
  experience tags 62×25.6, "Show Details" 136×27.2 (`F10`). Nothing is thumb-reachable at
  the bottom (acceptable for a read-only site, but the tag/toggle targets still need
  padding).
- **Giulia (project persona — recruiter/hiring manager).** Lands on home, reads a pleasant
  hobby paragraph, sees no employer, no role, no years, no CV link. She has to *guess* that
  `<dev>` leads somewhere, then hunt into Career & Experience. The "Download CV" button
  exists in CSS (`.download-cv-btn`) but is not rendered on the experience page — a
  ready-made affordance left unused.
- **Marco (project persona — music listener).** Arrives from the Spotify profile. Home
  mentions producing music but links nowhere; the only music affordances are two tiny icons.
  PRODUCT.md says music belongs here; the site treats it as an afterthought (`F4`).

## Minor Observations

- Article title `fastapi-responseschema` renders lowercase; inconsistent with all other
  titles (`F14`).
- Experience intro and section copy promise "education", but no education section renders —
  the `.education-card` CSS (`components.css` ~line 330) is orphaned (`F11`).
- `card-body` collapses to `max-height: 1200px` when expanded; a very long entry could clip
  (`F15`).
- Straggler one-word last lines in article/experience copy; `text-wrap: pretty` isn't set on
  body (`F17`).
- `overrides.css` font `@font-face` src uses `url(...), local("ttf")` with no `format()` —
  works, but the pattern is wrong and fragile (`F17`).
- Theme fonts (Space Grotesk / Zed / Jetbrains Mono) are declared while `overrides.css`
  repoints every variable to Recursive/Cascadia; harmless but dead weight (`F16`).

## Questions to Consider

- If the home page is the one page every recruiter sees, why is it the emptiest page on the
  site?
- The site claims "career, writing, and music together," but music is a 16px icon. What
  would it look like to give music the same seriousness as the career timeline?
- The `### ` heading prefix, the `<home>`/`<dev>` menu, and the icon-only socials all assume
  a reader who speaks "developer CLI." Is that the reader you want to reach, or an in-joke
  that costs you the recruiter?
- Light is the default and the default is the broken one (contrast). Should dark be first,
  or should light be fixed this week?

## All Findings

| ID | P | H | Where | What | Fix |
|----|---|----|-------|------|-----|
| F1 | P1 | 4 | `templates/*.html`, all pages | Page titles are `<div class="page-header">`; only `<h1>` is the search modal | Render titles as `<h1>` |
| F2 | P1 | 8 | `overrides.css` `:root.light --text-2` | #A89984 on #fafafa = 2.7:1 (job-location, dev labels) | Darken light `--text-2` to ≥4.5:1 |
| F3 | P1 | 8 | `giallo-light.css` (everforest-light) | Code tokens 2.2–3.2:1 on #fafafa | Swap light syntax theme |
| F4 | P1 | 8 | `content/_index.md` + `homepage.html` | Home has no links to career/writing/music; no professional framing | Build a home hub |
| F5 | P2 | 8 | `_header.scss` `.meta` | #999 on #fff = 2.8:1 (article byline) | Use an AA-passing token |
| F6 | P2 | 8 | Home & article prose | ~108 chars/line (target <80) | `max-width: 70ch` on prose |
| F7 | P2 | 2/4 | `_header.scss` h1–h6 `::before` | Literal `# `/`### ` prefixes look like broken Markdown | Remove or replace with anchors |
| F8 | P2 | 1/9 | `experience.html` search JS | No "no results" state; blank page on no match | Show an empty-state message |
| F9 | P2 | 3 | `experience.html` `#search-clear` | Clear control is a non-focusable `<span>` | Make it a labelled `<button>` |
| F10 | P2 | 8 | Nav socials/toggle/search, tags, toggle | Targets 16–27px, below 44px minimum | Pad interactive targets to ≥44px |
| F11 | P2 | 4 | `experience.html` copy + `components.css` | Copy promises "education"; no education section, dead `.education-card` CSS | Add the section or fix the copy |
| F12 | P2 | 8 | `components.css` `.experience-card/.education-card/.dev-subsection-btn::before` | 4px side-tab stripe (detector slop, ×5 rendered) | Use full border / tint / leading icon |
| F13 | P2 | 6 | `themes/apollo/.../nav.html` socials | Icon-only links, no visible label | Add `title`/`aria-label` (alt exists) |
| F14 | P3 | 2 | `content/dev/fastapi-response-schema.md` | Title lowercase slug | Title-case the front matter |
| F15 | P3 | — | `components.css` `.card-body.expanded` | Hard `max-height: 1200px` can clip | `grid-template-rows: 0fr→1fr` or none |
| F16 | P3 | — | `fonts.css` + `overrides.css` | Unused font families declared | Drop unused `@font-face` |
| F17 | P3 | 8 | `overrides.css`, prose | Wrong `src: url(), local("ttf")`; stragglers; no `text-wrap: pretty` | Add `format()`, `text-wrap: pretty` |

**Total: 17 findings — 4 P1, 9 P2, 4 P3, 0 P0.**

## Run Notes

- Delegated read-only run: Assessment A inline and Assessment B via `detect --json`; no
  sub-agents spawned, no live-server/overlay injection.
- Browser checks used a plain `python3 -m http.server` on the local build for rendered
  `detect` (URLs) and `impeccable shot`; server stopped, temp files deleted.
- `emanueleaddis.it` was unreachable from the review environment
  (`ERR_NAME_NOT_RESOLVED`), so the local Zola build was used as the render target.
- `detect` source scan exit 2 (findings); URL scans exit 2. `measure align` clean at all four
  pages/viewports. Alignment crops not needed (0 hits).
- Snapshot persistence skipped (delegated read-only run); slug `emanueleaddis-it` resolved.
- `detect --changed` not run — no UI edits were made.
