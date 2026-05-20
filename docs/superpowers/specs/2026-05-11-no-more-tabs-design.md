# no-more-tabs — Design Spec

**Date:** 2026-05-11
**Status:** Approved (pending user review of written doc)
**Repo:** `https://github.com/zdfowler/fewer-tabs-extension`

## Purpose

A locally-installed Firefox extension that prevents duplicate tabs for a user-defined set of "protected" sites. When the user attempts to open a new tab for a site that already has one open, the extension focuses the existing tab and shows a brief toast instead. The goal is to reduce reflexive `Ctrl+T`-and-retype-the-URL behavior for sites the user re-opens constantly (webmail, calendar, GitHub repo pages, ticket trackers, etc.).

## Goals & Non-Goals

**Goals:**
- Transparently dedupe new-tab navigations to a known set of sites.
- Zero friction to protect a site (just pin the tab, or add once to allow-list).
- Fast, keyboard-friendly override for the cases where the user genuinely wants two tabs.
- Documentation-first codebase, optimized for low-cadence maintenance by future agents and humans.

**Non-Goals (for now):**
- Chrome / Chromium / Safari support. Firefox only.
- Add-on store distribution. Local install only, for the foreseeable future.
- Cloud sync of the allow-list. `storage.local` only — per-device configuration.
- Operating on existing duplicates (the extension does not close already-open duplicate tabs on install; it only prevents new duplicates going forward).
- Private-browsing windows. The extension is disabled there to avoid leaking private-tab URLs into its in-memory index.

## User-Visible Behavior

### Protected-site sources

A site is "protected" if it is **either** currently pinned **or** present in the user's explicit allow-list. Pinned tabs are read live; unpinning removes protection with no extra configuration step.

### Match rule (canonicalization)

All URL comparison uses a canonical form:

- Scheme is preserved as-is.
- Host is lowercased.
- Query string (`?...`) and fragment (`#...`) are **always** stripped.
- Path is truncated to the **first two segments at most**.
- Trailing slashes are normalized off.

Examples:

| Raw URL | Canonical |
|---|---|
| `https://github.com/acme/repo-a/issues/123?tab=open` | `https://github.com/acme/repo-a` |
| `https://outlook.com/mail/0/inbox?id=xyz` | `https://outlook.com/mail/0` |
| `https://outlook.com/` | `https://outlook.com` |
| `https://jira.company.com/browse/ABC-123` | `https://jira.company.com/browse/ABC-123` |

### Match kinds

Three `MatchPattern` kinds are supported:

- `origin` — matches any URL with the same scheme + host.
- `origin-path-prefix` (**default**) — matches scheme + host AND the canonical path starts with the configured path. Path field is capped at 2 segments; the options UI enforces this.
- `url-pattern` — advanced power-user rule. A Firefox-style match pattern (glob), tested against the canonical key (not the raw URL). Useful for cross-host or cross-subdomain rules like `*://*.atlassian.net/browse/*`. The glob still operates on canonical-form URLs, so it cannot reference query strings, fragments, or path segments beyond the second. The options page validates globs at save-time (`validateUrlPatternGlob` in `src/shared/glob-validation.ts`) and rejects globs that contain `?` or `#`, or more than two path segments.

Pinned tabs are converted into implicit `origin-path-prefix` patterns at decision time.

### Block behavior

When the user tries to open a tab for a protected site that already has an open tab:

1. The new tab is closed before it finishes loading.
2. The existing tab is focused (its window raised if needed).
3. A small toast ("Switched to existing tab · [Open anyway]") appears in the existing tab, auto-dismissed after 5 seconds.

If the new-tab URL pointed to a different page on the same protected site, that specific URL is dropped — only the existing tab is focused at its current URL. The "Open anyway" button on the toast re-opens the originally-requested URL in a new tab, bypassing the block.

### Override mechanism

Two override paths:

- **Modifier-click** on a link: hold the configured modifier key (default `Shift`) when clicking. Also covers middle-click with modifier. The override modifier is configurable in the options page (`Shift`, `Ctrl`, `Alt`, `Meta`) to avoid keybinding collisions per user preference.
- **Toast "Open anyway"** button: covers non-click cases (address-bar navigation, programmatic `window.open`). The button opens the originally-requested URL in a new tab, tagged as an override.

Overrides are single-use and expire after ~2 seconds to prevent stale override tags from affecting later unrelated navigations.

### Interception scope

The extension intercepts **new tabs with a navigation target**. A blank new tab (`Ctrl+T` with no URL yet) is never blocked — the decision is made only when that tab navigates. This matches the user's intent: the problem is duplication at the *destination*, not the keystroke.

## Architecture

Firefox MV2 extension. Four components:

```
┌──────────────────────────────────────────────────────────────┐
│  Firefox browser                                             │
│                                                              │
│  ┌─────────────┐    ┌────────────────────────────────────┐   │
│  │ Page (tab)  │    │ Background script (event page)     │   │
│  │             │    │                                    │   │
│  │ content.js  │◄──►│  - ProtectedSiteRegistry           │   │
│  │  • tag      │    │  - OpenTabIndex                    │   │
│  │    shift    │    │  - MatchEngine                     │   │
│  │    clicks   │    │  - BlockDecider                    │   │
│  │  • render   │    │  - OverrideRegistry                │   │
│  │    toast    │    │  - webRequest.onBeforeRequest hook │   │
│  └─────────────┘    │  - tabs.* / storage.* hooks        │   │
│                     └────────────────────────────────────┘   │
│         ▲                       ▲                            │
│         │ runtime messages      │ browser.storage.local      │
│         ▼                       ▼                            │
│  ┌─────────────┐        ┌───────────────────┐                │
│  │ Popup       │        │ Options page      │                │
│  │ (toolbar)   │        │  • allow-list CRUD│                │
│  │  • quick    │        │  • per-site rules │                │
│  │    toggles  │        │  • modifier key   │                │
│  └─────────────┘        └───────────────────┘                │
└──────────────────────────────────────────────────────────────┘
```

### Why MV2

Firefox still supports blocking `webRequest` in both MV2 and MV3, so either works functionally. MV2 is chosen because its documentation and tooling are more mature today and the extension is a locally-installed personal tool (no store submission pressures). Migration to MV3 is a future consideration, not a current constraint.

### Why webRequest-based (and not tabs.onCreated)

`webRequest.onBeforeRequest` runs **before** the duplicate tab loads any bytes, so the duplicate never visually appears. Listening on `tabs.onCreated` instead would produce a brief flash as the new tab begins loading before we kill it. `declarativeNetRequest` was considered and rejected because the decision depends on dynamic runtime state (current pinned tabs, current open-tab index) that cannot be expressed as static rules.

## Data Model

All state is in `browser.storage.local`. No sync.

```ts
// storage key: "config"
type Config = {
  version: 1;                         // schema version for future migrations
  allowList: ProtectedSite[];         // explicit, user-managed entries
  overrideModifier: "Shift" | "Ctrl" | "Alt" | "Meta";  // default "Shift"
  enabled: boolean;                   // master kill-switch
  snoozeUntil: number | null;         // epoch ms; if set and in future, extension is paused
};

type ProtectedSite = {
  id: string;                         // stable uuid
  label: string;                      // user-facing, e.g. "Outlook"
  pattern: MatchPattern;
  createdAt: number;
};

type MatchPattern =
  | { kind: "origin"; origin: string }
  | { kind: "origin-path-prefix"; origin: string; path: string } // path: ≤ 2 segments, enforced in UI
  | { kind: "url-pattern"; glob: string };                       // matched against canonical key; validated at save-time
```

**Pinned tabs are not stored** — they are queried live via `browser.tabs.query({ pinned: true })` and converted into implicit `origin-path-prefix` patterns at decision time.

### Open-tab index (in-memory)

Rebuilt at extension startup and maintained by `tabs.*` listeners:

```ts
type OpenTabIndex = Map<CanonicalKey, Set<TabId>>;
// CanonicalKey: e.g. "origin-path-prefix:https://github.com:/acme/repo-a"
```

Updates on `tabs.onCreated`, `tabs.onRemoved`, `tabs.onUpdated` (URL changes), `tabs.onAttached` (cross-window moves).

## Match Engine

Three pure functions. Easy to unit-test without a browser.

```ts
canonicalize(rawUrl: string): CanonicalUrl
// Parses, lowercases host, strips query + fragment,
// truncates path to ≤2 segments, normalizes trailing slash.
// Returns { scheme, host, pathSegments: string[] (≤2), canonicalKey: string }

matches(url: CanonicalUrl, pattern: MatchPattern): boolean
// origin:              url.scheme+host === pattern.origin
// origin-path-prefix:  above AND url path starts with pattern.path
// url-pattern:         glob.test(canonicalKey) — Firefox-style match pattern,
//                      tested against the canonical form (not the raw URL).

findProtectingPattern(
  url: CanonicalUrl,
  protectedSites: ProtectedSite[]
): ProtectedSite | null
// Returns the first pattern that matches, or null.
// Pinned tabs are expanded into implicit ProtectedSite entries before this call.
```

## Block Decision Flow

In `webRequest.onBeforeRequest` (main-frame requests only):

1. If extension disabled OR snoozed → **allow**.
2. If we are within the 10-second post-startup grace period → **allow**. (Session restore fires `webRequest` for every restored tab; 10 seconds gives Firefox time to settle, which matters when there are many open tabs.)
3. If this request is tagged as override (see Override Registry) → **allow**, clear tag.
4. If `details.tabId === -1` (no tab, e.g. service worker request) → **allow**.
5. Canonicalize `details.url`.
6. `pattern = findProtectingPattern(url, pinnedTabs ∪ allowList)`. If null → **allow**.
7. `existingTabs = openTabIndex.get(pattern.canonicalKey) minus details.tabId`. If empty → **allow** (this IS the first tab for this site; register it after load).
8. `target = existingTabs[0]`, where `existingTabs` is sorted by most-recently-focused first. Recency is tracked by a `Map<TabId, number>` updated on `tabs.onActivated` (the value is a monotonic counter, not wall-clock time, to avoid clock-drift issues).
9. Return `{ cancel: true }`.
10. After cancel, post-processing:
    - `browser.tabs.remove(details.tabId)`
    - `browser.windows.update(target.windowId, { focused: true })`
    - `browser.tabs.update(target.id, { active: true })`
    - `browser.tabs.sendMessage(target.id, { type: "showToast", blockedUrl: details.url, patternLabel: pattern.label })`

### Override Registry

Background-memory-only `Map<TabId, { expiresAt: number; reason: string }>`. Set by:

- Content script detecting a modifier+click on a link with `target=_blank` or a middle-click. The source tab is tagged; on the resulting `tabs.onCreated` with matching `openerTabId`, the background copies the tag onto the new tab.
- Toast "Open anyway" button → sends `{type: "override", url}` message; background tags the next navigation to that URL.

Tags expire after ~2 seconds.

### Edge cases

- **Session restore on startup**: 10-second grace period after `runtime.onStartup` during which no blocks fire.
- **Existing tab is discarded / unloaded**: `browser.tabs.update({ active: true })` reloads it automatically — acceptable.
- **Existing tab is in a different Firefox window**: raise that window first, then activate the tab.
- **Private browsing windows**: extension is disabled (manifest `incognito: "not_allowed"`).
- **Pages where content scripts cannot run** (`about:`, `view-source:`, `file:` sometimes): the block still happens; the toast is silently skipped.

## UI Components

### Content script (`content/index.ts`)

Injected into every page via `manifest.content_scripts` (`<all_urls>`):
- Captures `click` in capture phase on `<a>` and any element with `target=_blank`. If the configured override modifier is held, sends `{type: "overrideNext", href}` to background before the click propagates.
- Captures `mousedown` for middle-click (button 1) with modifier.
- Listens for `{type: "showToast", ...}` messages. Renders a toast in the bottom-right of the page via a Shadow-DOM-isolated `<div>` to avoid CSS collisions with the host page.
- Toast content: "Switched to existing tab · [Open anyway]". Auto-dismisses after 5 seconds.
- "Open anyway" → sends `{type: "override", url}` to background and calls `window.open(url)`.

### Options page (`options/`)

Opened via `browser.runtime.openOptionsPage()`. Sections:
- **Allow-list**: table of `ProtectedSite` entries (label, rule kind, canonical form, edit/delete actions). "Add site" opens a form with three sub-forms per `MatchPattern` kind.
- **Override modifier**: radio group (Shift / Ctrl / Alt / Meta). Default Shift.
- **Enabled / snooze**: master toggle + snooze presets (10, 30, 60 min).
- **Pinned tabs preview** (read-only): current pinned tabs with the implicit pattern each would produce.

Validates path-segment cap (≤2) on save for `origin-path-prefix`. Validates `url-pattern` as a well-formed Firefox match pattern. Writes to `browser.storage.local`. Background listens on `storage.onChanged` and rebuilds its in-memory protected-sites cache.

### Popup (`popup/`)

Opens from the toolbar icon:
- Shows current tab's canonical form and whether it's currently protected.
- Primary action: "Protect this site" (adds `origin-path-prefix` entry for current canonical URL) / "Stop protecting this site" (removes the matching entry).
- Master toggle.
- Snooze presets: 10 / 30 / 60 min.
- "Open options" link.

### Background script (`background/index.ts`)

No UI. Message API for the other components:
- `{type: "getState"}` → current config + whether current tab is protected.
- `{type: "overrideNext", url}` → tag next navigation as override.
- `{type: "override", url}` → toast-triggered override.
- `{type: "snooze", minutes}` / `{type: "setEnabled", value}` → toggles.

## Error Handling

- `browser.*` calls that can race with tab lifecycle (tab already closed, window gone) are wrapped in try/catch; failure falls through to allowing the navigation. The extension must never get in the user's way on its own errors.
- Storage corruption on load: log to extension console, reset to defaults, do not crash.
- Unknown `MatchPattern.kind` (future schema rollback): treated as non-matching, logged once.
- Shadow-DOM toast failures (`about:`, `view-source:`, some `file:` pages): silently skipped. The block still succeeds; the user just doesn't see a toast for those pages.

## Testing

- **Unit tests** using `vitest`:
  - `canonicalize()` — table-driven: trailing slash, missing path, query+fragment, deep paths, IDN hosts, uppercase hosts.
  - `matches()` — every kind × match/non-match pairs.
  - `findProtectingPattern()` — precedence when multiple patterns match.
  - `BlockDecider` — given mocked config + open-tab-index, assert allow/block/override.
- **Integration smoke**: manual checklist in README, exercised via `web-ext run`.
- No end-to-end browser automation for now (low-cadence project; the ROI isn't there).

## Repo Layout

```
no-more-tabs/
├── README.md                  # build + install-locally instructions
├── AGENTS.md                  # guidance for future agentic work
├── LICENSE
├── .gitignore
├── package.json               # devDeps: web-ext, vitest, typescript, esbuild
├── tsconfig.json
├── manifest.json              # MV2, copied into dist/ at build
├── src/
│   ├── background/
│   │   ├── index.ts
│   │   ├── canonicalize.ts
│   │   ├── match-engine.ts
│   │   ├── block-decider.ts
│   │   ├── open-tab-index.ts
│   │   ├── override-registry.ts
│   │   └── protected-sites.ts
│   ├── content/
│   │   └── index.ts
│   ├── options/
│   │   ├── options.html
│   │   ├── options.ts
│   │   └── options.css
│   ├── popup/
│   │   ├── popup.html
│   │   ├── popup.ts
│   │   └── popup.css
│   ├── shared/
│   │   ├── types.ts
│   │   ├── messages.ts
│   │   └── storage.ts
│   └── assets/                # icons (16, 32, 48, 96, 128)
├── tests/
│   ├── canonicalize.test.ts
│   ├── match-engine.test.ts
│   ├── block-decider.test.ts
│   └── fixtures/
├── docs/
│   ├── agents/                # longer-form agent references (API gotchas, decisions log)
│   │   └── README.md          # index
│   └── superpowers/
│       └── specs/
│           └── 2026-05-11-no-more-tabs-design.md   # this document
├── scripts/
│   ├── build.mjs              # esbuild pipeline → dist/
│   └── package.mjs            # web-ext build for .xpi
└── dist/                      # build output (gitignored)
```

## Build & Install Workflow

- `npm install`
- `npm run build` — bundles to `dist/`.
- `npm test` — runs vitest.
- `npm run dev` — `web-ext run` launches a dev Firefox with the extension loaded and live-reloads on file changes.
- `npm run package` — builds an unsigned `.xpi`; install via `about:debugging → This Firefox → Load Temporary Add-on`. Permanent unsigned install requires Firefox Developer Edition or Nightly. README spells this out.

## Documentation Plan

- `README.md` — user/dev-facing: build, install, dev loop, troubleshooting.
- `AGENTS.md` — conventions, where things live, how to run tests, how to add new match kinds, coding style, "don't do X" rules discovered during maintenance. References `docs/agents/` for deeper material.
- `docs/agents/` — longer-form: Firefox WebExtensions API gotchas, decisions log, match-engine deep-dive, schema migration playbook.
- `docs/superpowers/specs/` — design docs per initiative, filename `YYYY-MM-DD-<topic>-design.md`.

## Implementation Plan (PR breakdown)

Each PR is scoped to be reviewable on its own.

1. **PR 1 — Spec + repo skeleton.** This spec, `README.md`, `AGENTS.md`, `docs/agents/README.md`, `.gitignore`, `LICENSE`, `package.json`, `tsconfig.json`, empty `src/` tree, `manifest.json` with minimal permissions.
2. **PR 2 — Shared layer + canonicalization + match engine.** `src/shared/*`, `src/background/canonicalize.ts`, `src/background/match-engine.ts`, vitest unit tests. No browser wiring.
3. **PR 3 — Background decision core.** `open-tab-index.ts`, `override-registry.ts`, `protected-sites.ts`, `block-decider.ts`, `background/index.ts` wiring `webRequest` + `tabs.*` events. Exercised via `web-ext run`.
4. **PR 4 — Content script + toast.** Modifier-click tagging, Shadow-DOM toast, "Open anyway" round-trip.
5. **PR 5 — Options page.** Allow-list CRUD, modifier picker, snooze, pinned-tabs preview.
6. **PR 6 — Popup.** Quick toggles, "protect this site", snooze presets.
7. **PR 7 — Polish & docs finalization.** Icons, README screenshots, AGENTS.md refinements learned during build, schema migration playbook.

## Open Questions / Future Work

- MV3 migration when Firefox's MV2 deprecation timeline is known.
- Cloud sync of allow-list (would move from `storage.local` to `storage.sync`). Deferred until there's a second device to justify it.
- Handling of "ephemeral" domains where origin+path-prefix is still too coarse (e.g., identity-provider login flows that bounce through shared hosts) — likely solved by adding an explicit `ignore-list` that wins over match rules. Deferred until a concrete case appears.
- Existing duplicates at install time: currently not collapsed. Could add a "dedupe existing tabs" one-shot action in the popup if the need shows up.
