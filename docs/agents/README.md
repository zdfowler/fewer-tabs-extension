# Agent References

Longer-form reference material for agents (and humans) working on this repo. Short, durable guidance lives in `AGENTS.md` at the repo root; this folder is where the deeper material goes.

## Contents

- *(empty — add docs as they're written)*

## Intended contents (populated as PRs land)

- `webextensions-gotchas.md` — Firefox API quirks, MV2↔MV3 differences, webRequest timing notes, content-script injection edge cases.
- `decisions.md` — running log of architectural decisions with dates and reasons, complementary to the spec.
- `match-engine-deep-dive.md` — worked examples of canonicalization and match resolution for every `MatchPattern` kind.
- `schema-migration-playbook.md` — how to bump `Config.version` safely and write migrations in `src/shared/storage.ts`.

## Conventions

- One topic per file. Keep files under ~500 lines; split if they grow.
- Every file starts with a one-paragraph summary and a "Last updated" date.
- Cross-link to relevant code via `path/to/file.ts:line` references.
- Link to the design spec for anything that's a product-level decision, not an implementation detail.
