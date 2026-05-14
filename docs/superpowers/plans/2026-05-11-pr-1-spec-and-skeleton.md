# PR 1: Spec + Repo Skeleton — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Land the design spec and the minimal repo skeleton (build config, manifest, empty source tree, baseline docs) in a reviewable PR so subsequent PRs have something to build against.

**Architecture:** No runtime behavior yet. PR 1 is scaffolding only: package.json + tsconfig + manifest + empty `src/` directories + README / AGENTS.md / docs index. Validation is "the scaffolding is parseable and internally consistent" — not "the extension runs." Every later PR will add code and tests against this skeleton.

**Tech Stack:** Node 20+, TypeScript 5.x, esbuild (bundler), vitest (tests), web-ext (Firefox dev/packaging), Firefox MV2 WebExtension.

**Spec reference:** `docs/superpowers/specs/2026-05-11-no-more-tabs-design.md` (already written, will be committed in this PR).

**Branch:** `pr-1-spec-and-skeleton` off `main`. Remote: `origin` (`github.com/zdfowler/fewer-tabs-extension`).

---

### Task 1: Create branch and verify starting state

**Files:** none modified.

- [ ] **Step 1: Confirm we're in the repo root and on `main` with a clean tree (other than the already-written spec).**

Run: `cd /Users/zac.fowler/Code/no-more-tabs && git status`
Expected: on branch `main`, no commits yet, `docs/superpowers/specs/2026-05-11-no-more-tabs-design.md` shown as untracked.

- [ ] **Step 2: Create the working branch.**

Run: `git checkout -b pr-1-spec-and-skeleton`
Expected: `Switched to a new branch 'pr-1-spec-and-skeleton'`.

---

### Task 2: Add `.gitignore`

**Files:**
- Create: `.gitignore`

- [ ] **Step 1: Write `.gitignore` with the exact content below.**

```gitignore
# Node / build
node_modules/
dist/
web-ext-artifacts/
*.xpi

# Editors / OS
.DS_Store
.idea/
.vscode/
*.swp

# Test / coverage
coverage/
.vitest-cache/

# Env
.env
.env.*
```

- [ ] **Step 2: Verify it's present.**

Run: `cat .gitignore | head -5`
Expected: first five lines shown (starting with `# Node / build`).

---

### Task 3: Add `LICENSE` (MIT)

**Files:**
- Create: `LICENSE`

- [ ] **Step 1: Write the MIT license with the exact content below.**

```
MIT License

Copyright (c) 2026 Zac Fowler

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

- [ ] **Step 2: Verify.**

Run: `head -1 LICENSE`
Expected: `MIT License`.

---

### Task 4: Add `package.json`

**Files:**
- Create: `package.json`

- [ ] **Step 1: Write `package.json` with the exact content below.**

```json
{
  "name": "no-more-tabs",
  "version": "0.0.1",
  "private": true,
  "description": "Firefox extension that prevents duplicate tabs for protected sites by focusing the existing tab instead.",
  "license": "MIT",
  "author": "Zac Fowler",
  "repository": {
    "type": "git",
    "url": "https://github.com/zdfowler/fewer-tabs-extension.git"
  },
  "type": "module",
  "engines": {
    "node": ">=20"
  },
  "scripts": {
    "build": "node scripts/build.mjs",
    "dev": "web-ext run --source-dir=dist",
    "package": "web-ext build --source-dir=dist --artifacts-dir=web-ext-artifacts --overwrite-dest",
    "lint:manifest": "web-ext lint --source-dir=dist",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@types/firefox-webext-browser": "^120.0.0",
    "esbuild": "^0.24.0",
    "typescript": "^5.6.0",
    "vitest": "^2.1.0",
    "web-ext": "^8.3.0"
  }
}
```

- [ ] **Step 2: Install dependencies and verify the lockfile is produced.**

Run: `npm install`
Expected: installs without errors; `package-lock.json` is created. (Warnings about peer deps are OK; hard errors are not.)

- [ ] **Step 3: Add `package-lock.json` to the list of files that will be committed (no action needed beyond noting it; it's tracked by default).**

---

### Task 5: Add `tsconfig.json`

**Files:**
- Create: `tsconfig.json`

- [ ] **Step 1: Write `tsconfig.json` with the exact content below.**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable", "WebWorker"],
    "types": ["firefox-webext-browser", "vitest/globals"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "forceConsistentCasingInFileNames": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "allowJs": false,
    "noEmit": true,
    "baseUrl": ".",
    "paths": {
      "@shared/*": ["src/shared/*"],
      "@background/*": ["src/background/*"]
    }
  },
  "include": ["src/**/*", "tests/**/*", "scripts/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 2: Run the typecheck to confirm tsconfig is valid (expect zero errors because there's no source yet).**

Run: `npm run typecheck`
Expected: no output, exit 0. (If tsc complains about "no inputs found," that's fine for now — the task below adds placeholder files that satisfy the `include` glob.)

---

### Task 6: Create empty `src/` tree with placeholder files

Git doesn't track empty directories. Each placeholder is a TypeScript module with a single `export {}` to satisfy `isolatedModules` and keep `tsc --noEmit` happy. Real implementation lands in PR 2+.

**Files:**
- Create: `src/background/index.ts`
- Create: `src/background/canonicalize.ts`
- Create: `src/background/match-engine.ts`
- Create: `src/background/block-decider.ts`
- Create: `src/background/open-tab-index.ts`
- Create: `src/background/override-registry.ts`
- Create: `src/background/protected-sites.ts`
- Create: `src/content/index.ts`
- Create: `src/options/options.ts`
- Create: `src/popup/popup.ts`
- Create: `src/shared/types.ts`
- Create: `src/shared/messages.ts`
- Create: `src/shared/storage.ts`

- [ ] **Step 1: For each file above, write the exact single-line content:**

```ts
export {};
```

- [ ] **Step 2: Run typecheck to verify the tree compiles.**

Run: `npm run typecheck`
Expected: exit 0, no errors.

---

### Task 7: Add `manifest.json` (MV2)

**Files:**
- Create: `manifest.json`

- [ ] **Step 1: Write `manifest.json` with the exact content below.**

```json
{
  "manifest_version": 2,
  "name": "No More Tabs",
  "short_name": "NoMoreTabs",
  "version": "0.0.1",
  "description": "Prevents duplicate tabs for protected sites by focusing the existing tab instead of opening a new one.",
  "browser_specific_settings": {
    "gecko": {
      "id": "no-more-tabs@zdfowler.github",
      "strict_min_version": "115.0"
    }
  },
  "incognito": "not_allowed",
  "permissions": [
    "tabs",
    "storage",
    "webRequest",
    "webRequestBlocking",
    "<all_urls>"
  ],
  "background": {
    "scripts": ["background/index.js"],
    "persistent": false
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content/index.js"],
      "run_at": "document_idle",
      "all_frames": false
    }
  ],
  "options_ui": {
    "page": "options/options.html",
    "open_in_tab": true
  },
  "browser_action": {
    "default_title": "No More Tabs",
    "default_popup": "popup/popup.html"
  }
}
```

- [ ] **Step 2: Verify it parses as JSON.**

Run: `node --input-type=module -e "import fs from 'fs'; JSON.parse(fs.readFileSync('manifest.json','utf8')); console.log('ok');"`
Expected: `ok`.

---

### Task 8: Create `docs/agents/README.md`

**Files:**
- Create: `docs/agents/README.md`

- [ ] **Step 1: Write the content below.**

```markdown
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
```

---

### Task 9: Create `AGENTS.md`

**Files:**
- Create: `AGENTS.md`

- [ ] **Step 1: Write the content below.**

````markdown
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
- No comments explaining *what* the code does. Comments only for non-obvious *why* (see repo root `CLAUDE.md`/`AGENTS.md` for Claude-specific rules).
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
````

---

### Task 10: Create `README.md` (skeleton)

The full install/dev walkthrough lands in PR 7 once everything actually runs. For PR 1, the README gives a reader enough to know what this is and where to look.

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write the content below.**

````markdown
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
````

---

### Task 11: Validate the skeleton

- [ ] **Step 1: Typecheck the whole tree.**

Run: `npm run typecheck`
Expected: exit 0, no errors.

- [ ] **Step 2: Run the test suite (no tests yet, vitest should report zero tests and exit cleanly).**

Run: `npm test`
Expected: vitest reports "No test files found" OR runs zero tests and exits 0. (If vitest exits non-zero because it considers "no tests" a failure, note it and move on — we'll fix by adding a placeholder test.)

- [ ] **Step 3: If Step 2 failed with "no tests found" as an error, add the placeholder below.**

File: `tests/placeholder.test.ts`

```ts
import { describe, it, expect } from "vitest";

describe("placeholder", () => {
  it("runs", () => {
    expect(true).toBe(true);
  });
});
```

Then re-run `npm test` and expect 1 passing test.

- [ ] **Step 4: Validate `manifest.json` parses.**

Run: `node --input-type=module -e "import fs from 'fs'; const m = JSON.parse(fs.readFileSync('manifest.json','utf8')); if (m.manifest_version !== 2) throw new Error('wrong mv'); console.log('ok');"`
Expected: `ok`.

---

### Task 12: Commit and open PR

- [ ] **Step 1: Review what will be committed.**

Run: `git status`
Expected: untracked files include `.gitignore`, `LICENSE`, `README.md`, `AGENTS.md`, `manifest.json`, `package.json`, `package-lock.json`, `tsconfig.json`, `docs/`, `src/`, and (if added in Task 11) `tests/placeholder.test.ts`.

- [ ] **Step 2: Stage files explicitly (avoid `git add .`).**

```bash
git add .gitignore LICENSE README.md AGENTS.md manifest.json package.json package-lock.json tsconfig.json
git add docs/ src/
# Only if Task 11 Step 3 was needed:
git add tests/placeholder.test.ts 2>/dev/null || true
```

- [ ] **Step 3: Verify nothing sensitive was staged.**

Run: `git diff --cached --stat`
Expected: reasonable file list, no `.env`, no `node_modules/`, no `dist/`.

- [ ] **Step 4: Create the commit.**

```bash
git commit -m "$(cat <<'EOF'
chore: initial repo skeleton and design spec

Lands the design spec, MV2 manifest, TypeScript/esbuild/vitest tooling,
empty src/ tree, and baseline docs (README, AGENTS.md, docs/agents/).

No runtime behavior yet — subsequent PRs add the background decision
core, content script, options page, and popup.

Spec: docs/superpowers/specs/2026-05-11-no-more-tabs-design.md

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

Expected: one commit on branch `pr-1-spec-and-skeleton`.

- [ ] **Step 5: Push the branch and set upstream.**

Run: `git push -u origin pr-1-spec-and-skeleton`
Expected: branch pushed to `origin`.

- [ ] **Step 6: Open the PR via `gh`.**

```bash
gh pr create --base main --head pr-1-spec-and-skeleton --title "PR 1: Spec + repo skeleton" --body "$(cat <<'EOF'
## Summary

- Lands the design spec at `docs/superpowers/specs/2026-05-11-no-more-tabs-design.md`.
- Adds the minimal repo skeleton: `package.json`, `tsconfig.json`, `manifest.json` (MV2), empty `src/` tree, baseline docs.
- No runtime behavior yet — this PR exists so subsequent PRs have something to build against.

## What's in this PR

- Design spec (approved via brainstorming).
- MV2 manifest with `webRequestBlocking`, `tabs`, `storage`, `<all_urls>` permissions; `incognito: not_allowed`.
- TypeScript strict config with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- devDependencies: esbuild, vitest, typescript, web-ext, firefox-webext-browser types.
- `README.md` stub (build/install instructions land with PR 3/7 when the extension actually runs).
- `AGENTS.md` with repo conventions.
- `docs/agents/README.md` as the index for longer-form references.

## What's NOT in this PR

- No behavior. `src/**/*.ts` files are `export {}` placeholders.
- No build pipeline (`scripts/build.mjs` not yet present). `npm run build` will fail until PR 2/3.
- No loadable `.xpi`.

## Test plan

- [ ] `npm install` succeeds.
- [ ] `npm run typecheck` exits 0.
- [ ] `npm test` passes (placeholder test only, if present).
- [ ] `manifest.json` parses as valid JSON.
- [ ] Spec renders correctly on GitHub.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```

Expected: PR URL printed. Copy it and report back.

---

## Self-Review

**Spec coverage check:**

The spec has sections: Purpose, Goals/Non-Goals, User-Visible Behavior, Architecture, Data Model, Match Engine, Block Decision Flow, UI Components, Error Handling, Testing, Repo Layout, Build & Install, Documentation Plan, Implementation Plan. PR 1 is scoped to the **Repo Layout**, **Build & Install** (stubs), **Documentation Plan** (scaffolding), and committing the spec itself. All other spec sections are explicitly deferred to PRs 2–7 per the spec's own PR breakdown. Coverage is correct for PR 1's scope.

**Placeholder scan:** No "TBD", "TODO", or hand-wavy instructions. Every file has exact contents. Every command has an expected result.

**Type consistency:** No types defined across tasks — `src/shared/types.ts` is a placeholder in PR 1 and real types land in PR 2. The `package.json` scripts referenced in `AGENTS.md` and `README.md` all exist in the `package.json` written in Task 4 (`build`, `dev`, `package`, `lint:manifest`, `test`, `test:watch`, `typecheck`). Manifest paths (`background/index.js`, `content/index.js`, `options/options.html`, `popup/popup.html`) reference files that will be produced by the build in later PRs — noted in the README stub and the PR description so reviewers don't expect them to exist yet.

One edge: the manifest references `background/index.js` as a path relative to the extension root, implying the build will output `dist/background/index.js`. PR 3 wires up the esbuild config to produce that. Documented in the README stub.
