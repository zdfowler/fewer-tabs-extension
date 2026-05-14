# no-more-tabs

A Firefox extension that prevents duplicate tabs for a user-defined set of "protected" sites. Instead of opening a new tab for a site you already have open, it focuses the existing tab and shows a brief toast. Built to kill reflexive `Ctrl+T` for sites you re-open all day (webmail, calendar, GitHub repo pages, ticket trackers).

> **Status:** Early development. The extension is being built in stages; see the [implementation plans](docs/superpowers/plans/) for the PR breakdown. The sections below will be filled in as the corresponding PRs land.

## How it works (in brief)

- **Protected sites** come from two sources: your currently pinned tabs (automatic) and an explicit allow-list you manage in the options page.
- **Matching** uses a canonical form of the URL: query strings and fragments are stripped, the path is truncated to at most two segments.
- **Blocking** cancels the new-tab navigation before it loads, focuses the existing tab, and shows a toast with an "Open anyway" button.
- **Override** via a configurable modifier key (default `Shift`) when clicking a link, or via the toast's "Open anyway" button for non-click cases.

Full design: [`docs/superpowers/specs/2026-05-11-no-more-tabs-design.md`](docs/superpowers/specs/2026-05-11-no-more-tabs-design.md).

## Build & install (local)

> Filled in when PR 3 (background core) lands. For now:
>
> ```
> npm install
> npm run typecheck
> npm test
> ```
>
> `npm run build`, `npm run dev`, and `npm run package` exist in `package.json` but won't produce a loadable extension until later PRs add the bundler config and source code.

## Development

- `npm install` — install dependencies.
- `npm run typecheck` — fast TypeScript check, no emit.
- `npm test` — run unit tests with vitest.
- `npm run dev` — launches a dev Firefox with the extension loaded (once PR 3 lands).
- `npm run package` — produces an unsigned `.xpi` (once the build is wired up).

## Repo layout

- `src/background/` — decision core (webRequest hook, tab index, match engine, block decider).
- `src/content/` — per-page script for modifier-click tagging and toast rendering.
- `src/options/` — options page (allow-list CRUD, modifier key, snooze).
- `src/popup/` — toolbar popup.
- `src/shared/` — types, message contracts, storage wrapper.
- `tests/` — vitest unit tests.
- `docs/agents/` — longer-form agent references.
- `docs/superpowers/specs/` — design specs.
- `docs/superpowers/plans/` — per-PR implementation plans.
- `AGENTS.md` — conventions for AI agents working on this repo.

## License

MIT. See [LICENSE](LICENSE).
