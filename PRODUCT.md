# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A mix of visitors arriving from a shared link, a search, or a social profile: recruiters and hiring managers checking credibility, fellow developers reading technical notes, and listeners discovering the music. Each should leave with a quick, coherent picture of who Emanuele Addis is.

## Product Purpose

A single personal home for Emanuele Addis that shows the whole person in one place — career, technical writing, and music — in his own voice, in a way a plain CV or LinkedIn profile cannot.

## Positioning

One owned site where a developer's career timeline, technical writing, and music sit together under one name; the combined picture is what a CV, a code host, or a streaming profile each show only a slice of.

## Capabilities and Constraints

- Two static UIs sharing one content source, deployed to GitHub Pages at `emanueleaddis.it`: a SolidJS terminal UX at `/` and a hand-written Bun/TypeScript "classic" site at `/classic/`.
- Sections: home, `/dev` (technical writing plus a career-experience timeline), and a blog section (currently not shown in the menu).
- Content may evolve freely; the name, domain, and socials are fixed (see Brand Commitments).
- Publishing is release-driven via GitHub Actions, not on push.

## Brand Commitments

- Name and domain are fixed: Emanuele Addis, `emanueleaddis.it`.
- Socials: GitHub, SoundCloud, Spotify, RSS.
- Tone and content are free to change.

## Evidence on Hand

- Real career timeline entries under `shared/src/content/dev/experience/`.
- Real technical writing under `shared/src/content/dev/` and `shared/src/content/blog/`.
- Existing brand assets (favicon) and social links.

## Product Principles

- One person, one place: career, writing, and music belong together, not in separate silos.
- Own the identity: express the person in his own voice, on his own domain.
- Keep it real: only genuine content, no invented claims.
