# AGENTS.md

Guidance for AI coding agents (and humans) working on this repo. This file is authoritative for repo conventions. Design intent lives in `docs/superpowers/specs/`.

## What this repo is

A Firefox (MV2) WebExtension that prevents duplicate tabs for a user-defined set of "protected" sites. When a user tries to open a duplicate, the existing tab is focused instead. Source of truth for behavior: `docs/superpowers/specs/2026-05-11-no-more-tabs-design.md`.

Locally-installed, low-maintenance-cadence tool. Documentation density is deliberate.

## Layout

| Path | What lives there |
|---|---|
| `src/background/` | Event-driven brain. Listens on `webRequest`, `tabs.*`, `storage.onChanged`. |
| `src/content/` | Per-page script: modifier-click tagging, toast rendering. |
| `src/options/` | Options page (allow-list CRUD, modifier key, snooze). |
| `src/popup/` | Toolbar popup (quick toggles, per-site protect button). |
| `src/shared/` | Types, runtime-message contracts, `storage.local` wrapper. |
| `tests/` | Vitest unit tests. No browser required. |
| `scripts/` | Build (`build.mjs`) and packaging (`package.mjs`). |
| `docs/agents/` | Longer-form references (API gotchas, decisions, migration playbooks). |
| `docs/superpowers/specs/` | Design specs. Filename: `YYYY-MM-DD-<topic>-design.md`. |
| `docs/superpowers/plans/` | Implementation plans per PR. Filename: `YYYY-MM-DD-<feature>.md`. |

## Workflow

- **One PR per main section.** See the implementation plan for the decomposition. Don't bundle unrelated work.
- **TDD where there's behavior.** Pure functions (canonicalization, match engine, block decider) get unit tests first. UI and integration wiring use `web-ext run` for manual smoke.
- **Frequent small commits** within a PR. Each task in a plan is commit-sized.
- **Update the spec** if implementation reveals the design was wrong. Don't silently diverge.

## Conventions

- TypeScript strict. `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` are on — don't fight them.
- No comments explaining *what* the code does. Comments only for non-obvious *why*.
- Keep files focused. If a file in `src/background/` grows past ~300 lines, consider splitting.
- Runtime messages go through typed contracts in `src/shared/messages.ts`. Never send untyped strings.
- `storage.local` access goes through `src/shared/storage.ts` — never call `browser.storage.local.*` directly from components.
- Firefox API calls that can race with tab lifecycle (tab closed, window gone) must be wrapped; on error, fall through to allowing the navigation.

## How to run things

- `npm install` — set up once.
- `npm run build` — bundles TypeScript to `dist/` via esbuild.
- `npm run typecheck` — fast feedback, no emit.
- `npm test` — vitest.
- `npm run dev` — launches a dev Firefox with the extension loaded; watches for rebuilds.
- `npm run package` — produces an unsigned `.xpi` in `web-ext-artifacts/`.
- `npm run lint:manifest` — validates `dist/manifest.json`.

## When adding a new `MatchPattern` kind

1. Extend the union in `src/shared/types.ts`.
2. Add a case in `matches()` in `src/background/match-engine.ts`.
3. Update `canonicalKey` derivation if the new kind participates in index lookups.
4. Add validation in the options-page form.
5. Write unit tests covering match/non-match pairs for the new kind.
6. Update `docs/agents/match-engine-deep-dive.md`.

## Don't do

- Don't call `browser.storage.*` from components directly.
- Don't block the user's navigation on extension-internal errors — always fail open.
- Don't add features that require the extension to be enabled in private browsing. The manifest explicitly disables that.
- Don't silently widen match rules beyond what the user configured (no "smart" fuzzy matching).
- Don't add cloud sync without an explicit spec update — `storage.local` only, per design.

## References

- Spec: `docs/superpowers/specs/2026-05-11-no-more-tabs-design.md`
- Agent deep-dives: `docs/agents/README.md`
- Firefox WebExtensions docs: https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions
