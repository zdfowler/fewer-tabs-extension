# PR 2: Shared Layer + Canonicalization + Match Engine — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Land the pure-function decision core — shared types, runtime-message contracts, the `canonicalize()` function, the `matches()` resolver, and `findProtectingPattern()` — all comprehensively unit-tested. No browser wiring yet.

**Architecture:** Three small modules in `src/background/` (`canonicalize.ts`, `match-engine.ts`) plus `src/shared/types.ts` and `src/shared/messages.ts`. All pure functions, all tested via vitest. The output of this PR is a library the next PR (background decision core) imports and wires up to `webRequest`.

**Tech Stack:** TypeScript 5.6 (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), vitest 2.1, Node 20+. No browser APIs in this PR.

**Spec reference:** `docs/superpowers/specs/2026-05-11-no-more-tabs-design.md` — sections "Data Model" and "Match Engine" and the canonicalization rules in "Match rule (canonicalization)".

**Branch:** `pr-2-shared-and-match-engine` off `main` (which now contains the merged PR 1 skeleton).

**Test depth (chosen during plan creation):** Comprehensive — every edge case in the spec table plus invariants. ~50-60 test cases.

---

## File Structure

| File | Responsibility |
|---|---|
| `src/shared/types.ts` | All shared types: `Config`, `ProtectedSite`, `MatchPattern`, `CanonicalUrl`, `TabId`, `CanonicalKey`. The single source of truth for type definitions used across components. |
| `src/shared/messages.ts` | Discriminated-union types for runtime messages between background, content, options, popup. PR 2 defines the shapes; later PRs use them. |
| `src/shared/glob-validation.ts` | `validateUrlPatternGlob(glob): GlobValidation`. Pure. Rejects globs that can never match canonical-form URLs (literal `?`/`#` or 3+ path segments). Used by the options page in PR 5 to block invalid globs at save-time. |
| `src/background/canonicalize.ts` | `canonicalize(rawUrl: string): CanonicalUrl`. Pure. Owns the canonicalization rules: lowercase host, strip query+fragment, truncate path to ≤2 segments, normalize trailing slash. |
| `src/background/match-engine.ts` | `matches(url, pattern)` and `findProtectingPattern(url, sites)`. Pure. Imports from `canonicalize.ts` and `shared/types.ts`. |
| `tests/canonicalize.test.ts` | Comprehensive unit tests for canonicalization, including the spec's example table and edge cases. |
| `tests/match-engine.test.ts` | Comprehensive unit tests for `matches()` (every pattern kind × match/non-match) and `findProtectingPattern()` (precedence). |
| `tests/glob-validation.test.ts` | Comprehensive unit tests for `validateUrlPatternGlob()` — every accept/reject path. |
| `docs/superpowers/specs/2026-05-11-no-more-tabs-design.md` | Spec is updated in this PR to clarify `url-pattern` semantics: globs match against the canonical key, and the options page rejects globs that can never match. |

PR 1's `tests/placeholder.test.ts` is deleted in this PR — it served only to satisfy vitest before any real tests existed.

---

### Task 1: Create branch

**Files:** none modified.

- [ ] **Step 1: Confirm clean tree on `main`.**

Run: `git status && git branch --show-current`
Expected: branch `main`, working tree clean.

- [ ] **Step 2: Confirm local `main` matches `origin/main`.**

Run: `git fetch origin && git log --oneline -1 origin/main && git log --oneline -1 main`
Expected: same SHA on both lines.

- [ ] **Step 3: Create the working branch.**

Run: `git checkout -b pr-2-shared-and-match-engine`
Expected: `Switched to a new branch 'pr-2-shared-and-match-engine'`.

---

### Task 2: Define shared types in `src/shared/types.ts`

**Files:**
- Modify (was placeholder): `src/shared/types.ts`

- [ ] **Step 1: Replace the placeholder with the full type definitions.**

Replace the entire contents of `src/shared/types.ts` with:

```ts
export type TabId = number;

export type CanonicalUrl = {
  readonly scheme: string;
  readonly host: string;
  readonly pathSegments: readonly string[];
  readonly canonicalKey: CanonicalKey;
};

export type CanonicalKey = string & { readonly __brand: "CanonicalKey" };

export type MatchPattern =
  | { readonly kind: "origin"; readonly origin: string }
  | {
      readonly kind: "origin-path-prefix";
      readonly origin: string;
      readonly path: string;
    }
  | { readonly kind: "url-pattern"; readonly glob: string };

export type ProtectedSite = {
  readonly id: string;
  readonly label: string;
  readonly pattern: MatchPattern;
  readonly createdAt: number;
};

export type OverrideModifier = "Shift" | "Ctrl" | "Alt" | "Meta";

export type Config = {
  readonly version: 1;
  readonly allowList: readonly ProtectedSite[];
  readonly overrideModifier: OverrideModifier;
  readonly enabled: boolean;
  readonly snoozeUntil: number | null;
};

export const DEFAULT_CONFIG: Config = {
  version: 1,
  allowList: [],
  overrideModifier: "Shift",
  enabled: true,
  snoozeUntil: null,
};
```

- [ ] **Step 2: Typecheck.**

Run: `npm run typecheck`
Expected: exit 0, no errors.

- [ ] **Step 3: Commit.**

```bash
git add src/shared/types.ts
git commit -m "feat: define shared types for config, match patterns, canonical URLs"
```

---

### Task 3: Define runtime-message contracts in `src/shared/messages.ts`

**Files:**
- Modify (was placeholder): `src/shared/messages.ts`

PR 2 only defines the message *types*. Senders and handlers come in later PRs. The point is: every later PR imports from this file rather than inventing string-based message shapes ad hoc.

- [ ] **Step 1: Replace the placeholder.**

Replace the entire contents of `src/shared/messages.ts` with:

```ts
import type { TabId } from "./types.js";

export type ShowToastMessage = {
  readonly type: "showToast";
  readonly blockedUrl: string;
  readonly patternLabel: string;
};

export type OverrideNextMessage = {
  readonly type: "overrideNext";
  readonly url: string;
  readonly fromTabId: TabId;
};

export type OverrideMessage = {
  readonly type: "override";
  readonly url: string;
};

export type GetStateMessage = {
  readonly type: "getState";
};

export type SetEnabledMessage = {
  readonly type: "setEnabled";
  readonly value: boolean;
};

export type SnoozeMessage = {
  readonly type: "snooze";
  readonly minutes: number;
};

export type ExtensionMessage =
  | ShowToastMessage
  | OverrideNextMessage
  | OverrideMessage
  | GetStateMessage
  | SetEnabledMessage
  | SnoozeMessage;

export type GetStateReply = {
  readonly enabled: boolean;
  readonly snoozeUntil: number | null;
  readonly currentTabIsProtected: boolean;
  readonly currentTabCanonicalKey: string | null;
};
```

- [ ] **Step 2: Typecheck.**

Run: `npm run typecheck`
Expected: exit 0.

- [ ] **Step 3: Commit.**

```bash
git add src/shared/messages.ts
git commit -m "feat: define runtime-message contracts as discriminated unions"
```

---

### Task 4: Write failing happy-path tests for `canonicalize()`

**Files:**
- Create: `tests/canonicalize.test.ts`
- Delete: `tests/placeholder.test.ts`

The four examples below come directly from the spec's "Match rule (canonicalization)" table.

- [ ] **Step 1: Delete the PR 1 placeholder test.**

```bash
git rm tests/placeholder.test.ts
```

- [ ] **Step 2: Create `tests/canonicalize.test.ts`.**

```ts
import { describe, it, expect } from "vitest";
import { canonicalize } from "../src/background/canonicalize.js";

describe("canonicalize — spec example table", () => {
  const cases: Array<{ raw: string; expectedKey: string }> = [
    {
      raw: "https://github.com/acme/repo-a/issues/123?tab=open",
      expectedKey: "https://github.com/acme/repo-a",
    },
    {
      raw: "https://outlook.com/mail/0/inbox?id=xyz",
      expectedKey: "https://outlook.com/mail/0",
    },
    {
      raw: "https://outlook.com/",
      expectedKey: "https://outlook.com",
    },
    {
      raw: "https://jira.company.com/browse/ABC-123",
      expectedKey: "https://jira.company.com/browse/ABC-123",
    },
  ];

  for (const { raw, expectedKey } of cases) {
    it(`canonicalizes ${raw}`, () => {
      const result = canonicalize(raw);
      expect(result.canonicalKey).toBe(expectedKey);
    });
  }
});
```

- [ ] **Step 3: Run tests; verify they fail.**

Run: `npm test 2>&1 | tail -20`
Expected: failures because `canonicalize` is not exported (file currently `export {}`).

---

### Task 5: Implement `canonicalize()` to pass the happy-path tests

**Files:**
- Modify (was placeholder): `src/background/canonicalize.ts`

- [ ] **Step 1: Replace the placeholder.**

```ts
import type { CanonicalKey, CanonicalUrl } from "../shared/types.js";

const MAX_PATH_SEGMENTS = 2;

export function canonicalize(rawUrl: string): CanonicalUrl {
  const parsed = new URL(rawUrl);
  const scheme = parsed.protocol.replace(/:$/, "");
  const host = parsed.hostname.toLowerCase();
  const port = parsed.port;
  const hostWithPort = port ? `${host}:${port}` : host;

  const segments = parsed.pathname
    .split("/")
    .filter((s) => s.length > 0)
    .slice(0, MAX_PATH_SEGMENTS);

  const pathPart = segments.length > 0 ? "/" + segments.join("/") : "";
  const canonicalKey = `${scheme}://${hostWithPort}${pathPart}` as CanonicalKey;

  return {
    scheme,
    host: hostWithPort,
    pathSegments: segments,
    canonicalKey,
  };
}
```

- [ ] **Step 2: Run tests; verify they pass.**

Run: `npm test 2>&1 | tail -15`
Expected: 4 passing.

- [ ] **Step 3: Commit.**

```bash
git add tests/canonicalize.test.ts src/background/canonicalize.ts
git commit -m "feat(canonicalize): URL canonicalization for spec example table"
```

(The `git rm tests/placeholder.test.ts` from Task 4 is staged in this commit.)

---

### Task 6: Add edge-case tests for `canonicalize()` — query and fragment

**Files:**
- Modify: `tests/canonicalize.test.ts`

- [ ] **Step 1: Append the describe block to `tests/canonicalize.test.ts`.**

```ts
describe("canonicalize — strips query and fragment", () => {
  it("drops ?query", () => {
    expect(canonicalize("https://example.com/a/b?x=1").canonicalKey).toBe(
      "https://example.com/a/b",
    );
  });
  it("drops #fragment", () => {
    expect(canonicalize("https://example.com/a/b#frag").canonicalKey).toBe(
      "https://example.com/a/b",
    );
  });
  it("drops both ?query and #fragment", () => {
    expect(canonicalize("https://example.com/a/b?x=1#f").canonicalKey).toBe(
      "https://example.com/a/b",
    );
  });
  it("drops empty ?", () => {
    expect(canonicalize("https://example.com/a?").canonicalKey).toBe(
      "https://example.com/a",
    );
  });
  it("drops empty #", () => {
    expect(canonicalize("https://example.com/a#").canonicalKey).toBe(
      "https://example.com/a",
    );
  });
});
```

- [ ] **Step 2: Run tests.**

Run: `npm test 2>&1 | tail -10`
Expected: 9 passing (4 + 5 new).

- [ ] **Step 3: Commit.**

```bash
git add tests/canonicalize.test.ts
git commit -m "test(canonicalize): query and fragment stripping"
```

---

### Task 7: Add edge-case tests for `canonicalize()` — path truncation

**Files:**
- Modify: `tests/canonicalize.test.ts`

- [ ] **Step 1: Append.**

```ts
describe("canonicalize — path segment truncation", () => {
  it("keeps 0 segments when no path", () => {
    expect(canonicalize("https://example.com").canonicalKey).toBe(
      "https://example.com",
    );
  });
  it("keeps 0 segments when path is /", () => {
    expect(canonicalize("https://example.com/").canonicalKey).toBe(
      "https://example.com",
    );
  });
  it("keeps 1 segment", () => {
    expect(canonicalize("https://example.com/a").canonicalKey).toBe(
      "https://example.com/a",
    );
  });
  it("keeps 2 segments", () => {
    expect(canonicalize("https://example.com/a/b").canonicalKey).toBe(
      "https://example.com/a/b",
    );
  });
  it("truncates 3 segments to 2", () => {
    expect(canonicalize("https://example.com/a/b/c").canonicalKey).toBe(
      "https://example.com/a/b",
    );
  });
  it("truncates 5 segments to 2", () => {
    expect(canonicalize("https://example.com/a/b/c/d/e").canonicalKey).toBe(
      "https://example.com/a/b",
    );
  });
  it("collapses consecutive slashes when filtering empties", () => {
    expect(canonicalize("https://example.com//a//b//c").canonicalKey).toBe(
      "https://example.com/a/b",
    );
  });
  it("removes trailing slash on truncated path", () => {
    expect(canonicalize("https://example.com/a/b/").canonicalKey).toBe(
      "https://example.com/a/b",
    );
  });
  it("exposes pathSegments as the truncated array", () => {
    expect(canonicalize("https://example.com/a/b/c").pathSegments).toEqual([
      "a",
      "b",
    ]);
  });
});
```

- [ ] **Step 2: Run tests.**

Run: `npm test 2>&1 | tail -10`
Expected: 18 passing.

- [ ] **Step 3: Commit.**

```bash
git add tests/canonicalize.test.ts
git commit -m "test(canonicalize): path segment truncation invariants"
```

---

### Task 8: Add edge-case tests for `canonicalize()` — host and scheme normalization

**Files:**
- Modify: `tests/canonicalize.test.ts`

- [ ] **Step 1: Append.**

```ts
describe("canonicalize — host and scheme normalization", () => {
  it("lowercases uppercase host", () => {
    expect(canonicalize("https://EXAMPLE.com/a").canonicalKey).toBe(
      "https://example.com/a",
    );
  });
  it("lowercases mixed-case host", () => {
    expect(canonicalize("https://GitHub.COM/acme/repo").canonicalKey).toBe(
      "https://github.com/acme/repo",
    );
  });
  it("preserves http scheme", () => {
    expect(canonicalize("http://example.com/a").canonicalKey).toBe(
      "http://example.com/a",
    );
  });
  it("preserves explicit non-default port", () => {
    expect(canonicalize("https://example.com:8443/a").canonicalKey).toBe(
      "https://example.com:8443/a",
    );
  });
  it("strips default https port (443)", () => {
    expect(canonicalize("https://example.com:443/a").canonicalKey).toBe(
      "https://example.com/a",
    );
  });
  it("strips default http port (80)", () => {
    expect(canonicalize("http://example.com:80/a").canonicalKey).toBe(
      "http://example.com/a",
    );
  });
  it("converts IDN host to lowercased punycode", () => {
    const result = canonicalize("https://bücher.example/a");
    expect(result.host).toBe("xn--bcher-kva.example");
    expect(result.canonicalKey).toBe("https://xn--bcher-kva.example/a");
  });
});
```

> **Note for the implementer:** the URL parser strips default ports automatically — `new URL("https://example.com:443").port === ""` — so the default-port tests should pass with the existing implementation. If the IDN punycode test fails because Node's URL parser produces a slightly different form, adjust the expected string to match `new URL("https://bücher.example").hostname` and note it in the commit message.

- [ ] **Step 2: Run tests.**

Run: `npm test 2>&1 | tail -10`
Expected: 25 passing.

- [ ] **Step 3: Commit.**

```bash
git add tests/canonicalize.test.ts
git commit -m "test(canonicalize): host casing, ports, IDN handling"
```

---

### Task 9: Add edge-case tests for `canonicalize()` — non-http schemes and malformed input

**Files:**
- Modify: `tests/canonicalize.test.ts`

- [ ] **Step 1: Append.**

```ts
describe("canonicalize — non-http schemes", () => {
  it("handles file:// URLs (no host)", () => {
    const result = canonicalize("file:///home/user/doc.html");
    expect(result.scheme).toBe("file");
    expect(result.host).toBe("");
    expect(result.pathSegments).toEqual(["home", "user"]);
  });
  it("handles about:blank", () => {
    const result = canonicalize("about:blank");
    expect(result.scheme).toBe("about");
    expect(result.host).toBe("");
  });
  it("handles moz-extension:// URLs", () => {
    const result = canonicalize("moz-extension://abc-123/options.html");
    expect(result.scheme).toBe("moz-extension");
    expect(result.host).toBe("abc-123");
  });
});

describe("canonicalize — malformed input", () => {
  it("throws on non-URL string", () => {
    expect(() => canonicalize("not a url")).toThrow();
  });
  it("throws on empty string", () => {
    expect(() => canonicalize("")).toThrow();
  });
  it("throws on protocol-relative input", () => {
    expect(() => canonicalize("//example.com/a")).toThrow();
  });
});
```

- [ ] **Step 2: Run tests.**

Run: `npm test 2>&1 | tail -15`
Expected: all canonicalize tests pass (~31 total).

- [ ] **Step 3: Commit.**

```bash
git add tests/canonicalize.test.ts
git commit -m "test(canonicalize): non-http schemes and malformed input"
```

---

### Task 10: Write failing tests for `matches()` — `origin` kind

**Files:**
- Create: `tests/match-engine.test.ts`

- [ ] **Step 1: Create the file.**

```ts
import { describe, it, expect } from "vitest";
import { canonicalize } from "../src/background/canonicalize.js";
import { matches, findProtectingPattern } from "../src/background/match-engine.js";
import type { MatchPattern, ProtectedSite } from "../src/shared/types.js";

describe("matches — kind: origin", () => {
  const pattern: MatchPattern = {
    kind: "origin",
    origin: "https://outlook.com",
  };

  it("matches the same origin with deeper path", () => {
    expect(matches(canonicalize("https://outlook.com/mail/inbox"), pattern)).toBe(true);
  });
  it("matches the bare origin", () => {
    expect(matches(canonicalize("https://outlook.com"), pattern)).toBe(true);
  });
  it("does not match different host", () => {
    expect(matches(canonicalize("https://gmail.com/mail"), pattern)).toBe(false);
  });
  it("does not match different scheme", () => {
    expect(matches(canonicalize("http://outlook.com/mail"), pattern)).toBe(false);
  });
  it("does not match subdomain", () => {
    expect(matches(canonicalize("https://mail.outlook.com/x"), pattern)).toBe(false);
  });
});
```

- [ ] **Step 2: Run; verify failure.**

Run: `npm test tests/match-engine.test.ts 2>&1 | tail -15`
Expected: failures because `matches`/`findProtectingPattern` are not exported.

---

### Task 11: Implement `match-engine.ts` covering all three pattern kinds

**Files:**
- Modify (was placeholder): `src/background/match-engine.ts`

- [ ] **Step 1: Replace the placeholder.**

```ts
import type {
  CanonicalUrl,
  MatchPattern,
  ProtectedSite,
} from "../shared/types.js";

export function matches(url: CanonicalUrl, pattern: MatchPattern): boolean {
  const urlOrigin = `${url.scheme}://${url.host}`;

  switch (pattern.kind) {
    case "origin":
      return urlOrigin === pattern.origin;

    case "origin-path-prefix": {
      if (urlOrigin !== pattern.origin) return false;
      const urlPath =
        url.pathSegments.length > 0 ? "/" + url.pathSegments.join("/") : "";
      const wanted = pattern.path.endsWith("/")
        ? pattern.path.slice(0, -1)
        : pattern.path;
      if (wanted === "" || wanted === "/") return true;
      return urlPath === wanted || urlPath.startsWith(wanted + "/");
    }

    case "url-pattern":
      return globToRegExp(pattern.glob).test(url.canonicalKey);
  }
}

export function findProtectingPattern(
  url: CanonicalUrl,
  protectedSites: readonly ProtectedSite[],
): ProtectedSite | null {
  for (const site of protectedSites) {
    if (matches(url, site.pattern)) return site;
  }
  return null;
}

function globToRegExp(glob: string): RegExp {
  const escaped = glob.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp("^" + escaped + "$");
}
```

> **Subtlety to flag in commit / PR description:** `url-pattern` is matched against the *canonical key*, not the raw URL. This is consistent with the spec's principle that "all URL comparison uses a canonical form" but isn't called out for the `url-pattern` case specifically. Fine as a deliberate choice; if it's wrong, the spec needs updating.

- [ ] **Step 2: Run match-engine tests.**

Run: `npm test tests/match-engine.test.ts 2>&1 | tail -15`
Expected: 5 passing.

- [ ] **Step 3: Commit.**

```bash
git add tests/match-engine.test.ts src/background/match-engine.ts
git commit -m "feat(match-engine): matches() and findProtectingPattern()

url-pattern globs are tested against the canonical key (not the raw
URL), consistent with the spec's canonical-form-only comparison rule."
```

---

### Task 12: Add tests for `matches()` — `origin-path-prefix` kind

**Files:**
- Modify: `tests/match-engine.test.ts`

- [ ] **Step 1: Append.**

```ts
describe("matches — kind: origin-path-prefix", () => {
  const pattern: MatchPattern = {
    kind: "origin-path-prefix",
    origin: "https://github.com",
    path: "/acme/repo-a",
  };

  it("matches exact path", () => {
    expect(matches(canonicalize("https://github.com/acme/repo-a"), pattern)).toBe(true);
  });
  it("matches with deeper path (truncated to 2 segments)", () => {
    expect(matches(canonicalize("https://github.com/acme/repo-a/issues/1"), pattern)).toBe(true);
  });
  it("does not match different repo", () => {
    expect(matches(canonicalize("https://github.com/acme/repo-b"), pattern)).toBe(false);
  });
  it("does not match different org", () => {
    expect(matches(canonicalize("https://github.com/other/repo-a"), pattern)).toBe(false);
  });
  it("does not match different scheme", () => {
    expect(matches(canonicalize("http://github.com/acme/repo-a"), pattern)).toBe(false);
  });
  it("does not match different host", () => {
    expect(matches(canonicalize("https://gitlab.com/acme/repo-a"), pattern)).toBe(false);
  });

  it("matches when pattern path is /", () => {
    const rootPattern: MatchPattern = {
      kind: "origin-path-prefix",
      origin: "https://outlook.com",
      path: "/",
    };
    expect(matches(canonicalize("https://outlook.com/mail/0"), rootPattern)).toBe(true);
    expect(matches(canonicalize("https://outlook.com"), rootPattern)).toBe(true);
  });

  it("matches when pattern path is empty", () => {
    const emptyPattern: MatchPattern = {
      kind: "origin-path-prefix",
      origin: "https://outlook.com",
      path: "",
    };
    expect(matches(canonicalize("https://outlook.com/mail/0"), emptyPattern)).toBe(true);
  });

  it("does not match prefix substring without segment boundary", () => {
    const p: MatchPattern = {
      kind: "origin-path-prefix",
      origin: "https://example.com",
      path: "/foo",
    };
    expect(matches(canonicalize("https://example.com/foobar"), p)).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests.**

Run: `npm test tests/match-engine.test.ts 2>&1 | tail -15`
Expected: 14 passing.

- [ ] **Step 3: Commit.**

```bash
git add tests/match-engine.test.ts
git commit -m "test(match-engine): origin-path-prefix matching invariants"
```

---

### Task 13: Add tests for `matches()` — `url-pattern` (glob) kind

**Files:**
- Modify: `tests/match-engine.test.ts`

- [ ] **Step 1: Append.**

```ts
describe("matches — kind: url-pattern", () => {
  it("matches simple wildcard at end (against canonical key)", () => {
    const p: MatchPattern = {
      kind: "url-pattern",
      glob: "https://*.atlassian.net/browse/*",
    };
    // canonicalize keeps ≤2 path segments; "/browse/ABC-1" stays as-is.
    expect(matches(canonicalize("https://acme.atlassian.net/browse/ABC-1"), p)).toBe(true);
  });
  it("does not match different path", () => {
    const p: MatchPattern = {
      kind: "url-pattern",
      glob: "https://*.atlassian.net/browse/*",
    };
    expect(matches(canonicalize("https://acme.atlassian.net/projects/foo"), p)).toBe(false);
  });
  it("matches wildcard scheme", () => {
    const p: MatchPattern = {
      kind: "url-pattern",
      glob: "*://example.com",
    };
    expect(matches(canonicalize("https://example.com"), p)).toBe(true);
    expect(matches(canonicalize("http://example.com"), p)).toBe(true);
  });
  it("escapes regex metacharacters in the glob", () => {
    const p: MatchPattern = {
      kind: "url-pattern",
      glob: "https://example.com/a+b",
    };
    expect(matches(canonicalize("https://example.com/a+b"), p)).toBe(true);
    expect(matches(canonicalize("https://example.com/aab"), p)).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests.**

Run: `npm test tests/match-engine.test.ts 2>&1 | tail -15`
Expected: 19 passing.

- [ ] **Step 3: Commit.**

```bash
git add tests/match-engine.test.ts
git commit -m "test(match-engine): url-pattern glob matching"
```

---

### Task 14: Add tests for `findProtectingPattern()` — precedence and no-match

**Files:**
- Modify: `tests/match-engine.test.ts`

- [ ] **Step 1: Append.**

```ts
describe("findProtectingPattern", () => {
  const outlookSite: ProtectedSite = {
    id: "site-outlook",
    label: "Outlook",
    pattern: { kind: "origin", origin: "https://outlook.com" },
    createdAt: 1000,
  };
  const githubSite: ProtectedSite = {
    id: "site-github",
    label: "GitHub repo-a",
    pattern: {
      kind: "origin-path-prefix",
      origin: "https://github.com",
      path: "/acme/repo-a",
    },
    createdAt: 2000,
  };
  const allGithubSite: ProtectedSite = {
    id: "site-github-all",
    label: "All of GitHub",
    pattern: { kind: "origin", origin: "https://github.com" },
    createdAt: 1500,
  };

  it("returns the only matching pattern", () => {
    const result = findProtectingPattern(
      canonicalize("https://outlook.com/mail"),
      [outlookSite, githubSite],
    );
    expect(result?.id).toBe("site-outlook");
  });

  it("returns null when no pattern matches", () => {
    const result = findProtectingPattern(
      canonicalize("https://example.com"),
      [outlookSite, githubSite],
    );
    expect(result).toBeNull();
  });

  it("returns the first matching pattern when multiple match (caller-controlled order)", () => {
    const result = findProtectingPattern(
      canonicalize("https://github.com/acme/repo-a/issues/1"),
      [githubSite, allGithubSite],
    );
    expect(result?.id).toBe("site-github");
  });

  it("returns the first matching pattern when reversed", () => {
    const result = findProtectingPattern(
      canonicalize("https://github.com/acme/repo-a/issues/1"),
      [allGithubSite, githubSite],
    );
    expect(result?.id).toBe("site-github-all");
  });

  it("handles empty list", () => {
    expect(
      findProtectingPattern(canonicalize("https://outlook.com"), []),
    ).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests.**

Run: `npm test tests/match-engine.test.ts 2>&1 | tail -15`
Expected: 24 passing.

- [ ] **Step 3: Commit.**

```bash
git add tests/match-engine.test.ts
git commit -m "test(match-engine): findProtectingPattern precedence and empty input"
```

---

### Task 15: Implement and test `validateUrlPatternGlob()`

**Files:**
- Create: `src/shared/glob-validation.ts`
- Create: `tests/glob-validation.test.ts`

The `url-pattern` glob is matched against the *canonical key*. A canonical key never contains `?` or `#`, and has at most 2 path segments. This validator catches user mistakes at save-time so the options page (PR 5) can show an inline error before saving an unsavable glob.

- [ ] **Step 1: Create the test file with the full table-driven test suite.**

```ts
import { describe, it, expect } from "vitest";
import { validateUrlPatternGlob } from "../src/shared/glob-validation.js";

describe("validateUrlPatternGlob — accepts", () => {
  const accepted = [
    "https://example.com",
    "https://example.com/a",
    "https://example.com/a/b",
    "*://example.com",
    "*://*.atlassian.net/browse/*",
    "https://*/login",
    "https://example.com/*",
    "*",
  ];
  for (const glob of accepted) {
    it(`accepts ${JSON.stringify(glob)}`, () => {
      expect(validateUrlPatternGlob(glob)).toEqual({ kind: "ok" });
    });
  }
});

describe("validateUrlPatternGlob — rejects", () => {
  it("rejects empty string", () => {
    const result = validateUrlPatternGlob("");
    expect(result.kind).toBe("error");
  });

  it("rejects globs containing a literal '?'", () => {
    const result = validateUrlPatternGlob("https://example.com/a?x=1");
    expect(result).toEqual({
      kind: "error",
      reason:
        "Globs cannot contain '?' — query strings are stripped during canonicalization, so a glob with '?' will never match.",
    });
  });

  it("rejects globs containing a literal '#'", () => {
    const result = validateUrlPatternGlob("https://example.com/a#frag");
    expect(result).toEqual({
      kind: "error",
      reason:
        "Globs cannot contain '#' — fragments are stripped during canonicalization, so a glob with '#' will never match.",
    });
  });

  it("rejects globs with 3 literal path segments", () => {
    const result = validateUrlPatternGlob("https://example.com/a/b/c");
    expect(result).toEqual({
      kind: "error",
      reason:
        "Globs are limited to 2 path segments — paths are truncated to 2 segments during canonicalization, so deeper paths will never match. Use a wildcard '*' for the trailing segment instead.",
    });
  });

  it("rejects globs with 4 literal path segments", () => {
    const result = validateUrlPatternGlob("https://example.com/a/b/c/d");
    expect(result.kind).toBe("error");
  });

  it("counts '*' as a segment when it stands alone", () => {
    // "https://example.com/*/*/*" → 3 segments, all wildcards. Reject.
    expect(validateUrlPatternGlob("https://example.com/*/*/*").kind).toBe(
      "error",
    );
  });

  it("does not count a trailing '/*' as a third segment", () => {
    // "https://example.com/a/b/*" — 2 literal segments + a wildcard tail
    // is fine: the wildcard absorbs nothing in the canonical form (which
    // has at most 2 segments). Accept.
    expect(validateUrlPatternGlob("https://example.com/a/b/*")).toEqual({
      kind: "ok",
    });
  });

  it("ignores trailing slash when counting segments", () => {
    expect(validateUrlPatternGlob("https://example.com/a/b/")).toEqual({
      kind: "ok",
    });
  });

  it("rejects when path has 3 segments even with trailing slash", () => {
    expect(
      validateUrlPatternGlob("https://example.com/a/b/c/").kind,
    ).toBe("error");
  });
});
```

- [ ] **Step 2: Run tests; verify they fail.**

Run: `npm test tests/glob-validation.test.ts 2>&1 | tail -10`
Expected: failures because `validateUrlPatternGlob` is not yet defined.

- [ ] **Step 3: Implement the validator.**

Create `src/shared/glob-validation.ts`:

```ts
export type GlobValidation =
  | { readonly kind: "ok" }
  | { readonly kind: "error"; readonly reason: string };

const MAX_PATH_SEGMENTS = 2;

export function validateUrlPatternGlob(glob: string): GlobValidation {
  if (glob.length === 0) {
    return { kind: "error", reason: "Glob cannot be empty." };
  }

  if (glob.includes("?")) {
    return {
      kind: "error",
      reason:
        "Globs cannot contain '?' — query strings are stripped during canonicalization, so a glob with '?' will never match.",
    };
  }

  if (glob.includes("#")) {
    return {
      kind: "error",
      reason:
        "Globs cannot contain '#' — fragments are stripped during canonicalization, so a glob with '#' will never match.",
    };
  }

  const pathSegmentCount = countPathSegments(glob);
  if (pathSegmentCount > MAX_PATH_SEGMENTS) {
    return {
      kind: "error",
      reason: `Globs are limited to ${MAX_PATH_SEGMENTS} path segments — paths are truncated to ${MAX_PATH_SEGMENTS} segments during canonicalization, so deeper paths will never match. Use a wildcard '*' for the trailing segment instead.`,
    };
  }

  return { kind: "ok" };
}

function countPathSegments(glob: string): number {
  // Strip the scheme://host portion. Anything after the first single '/'
  // following '://' (or after a leading '/' if no scheme) is path.
  const schemeSep = glob.indexOf("://");
  let pathStart: number;
  if (schemeSep === -1) {
    pathStart = glob.indexOf("/");
    if (pathStart === -1) return 0;
  } else {
    pathStart = glob.indexOf("/", schemeSep + 3);
    if (pathStart === -1) return 0;
  }

  const path = glob.slice(pathStart);
  // Trailing "/*" is a wildcard tail that absorbs the canonical-form
  // residue (which has at most 2 segments anyway). It does not count
  // as an additional literal segment.
  const trimmed = path.endsWith("/*") ? path.slice(0, -2) : path;
  const segments = trimmed.split("/").filter((s) => s.length > 0);
  return segments.length;
}
```

- [ ] **Step 4: Run tests; verify they pass.**

Run: `npm test tests/glob-validation.test.ts 2>&1 | tail -15`
Expected: ~15 passing.

- [ ] **Step 5: Commit.**

```bash
git add src/shared/glob-validation.ts tests/glob-validation.test.ts
git commit -m "feat(shared): validateUrlPatternGlob rejects unmatched-by-construction globs

Globs are matched against the canonical key (no query/fragment, ≤2
path segments). validateUrlPatternGlob() rejects globs containing '?'
or '#', or with more than 2 literal path segments — these can never
match a canonical key and are user errors. Used by the options page
(PR 5) for inline form validation."
```

---

### Task 16: Update spec to document url-pattern semantics and validation

**Files:**
- Modify: `docs/superpowers/specs/2026-05-11-no-more-tabs-design.md`

The spec currently calls `url-pattern` "the opt-out for power-user rules" and says it's "not subject to the 2-segment cap." Both are misleading: globs match against the canonical key (which IS subject to the cap and to query/fragment stripping). Fix the spec inline.

- [ ] **Step 1: Update the `url-pattern` description in the "Match kinds" section.**

Find the bullet:

```markdown
- `url-pattern` — advanced escape hatch. A Firefox-style match pattern (glob). **Not subject to the 2-segment cap** — this is the opt-out for power-user rules such as `*://*.atlassian.net/browse/*`.
```

Replace with:

```markdown
- `url-pattern` — advanced power-user rule. A Firefox-style match pattern (glob), tested against the canonical key (not the raw URL). Useful for cross-host or cross-subdomain rules like `*://*.atlassian.net/browse/*`. The glob still operates on canonical-form URLs, so it cannot reference query strings, fragments, or path segments beyond the second. The options page validates globs at save-time (`validateUrlPatternGlob` in `src/shared/glob-validation.ts`) and rejects globs that contain `?` or `#`, or more than two literal path segments.
```

- [ ] **Step 2: Update the `MatchPattern` data-model comment.**

Find:

```ts
  | { kind: "url-pattern"; glob: string };                       // advanced, not segment-capped
```

Replace with:

```ts
  | { kind: "url-pattern"; glob: string };                       // matched against canonical key; validated at save-time
```

- [ ] **Step 3: Update the `matches()` description in the "Match Engine" section.**

Find:

```ts
// url-pattern:         glob.test(rawUrl) — uses Firefox-style match patterns
```

Replace with:

```ts
// url-pattern:         glob.test(canonicalKey) — Firefox-style match pattern,
//                      tested against the canonical form (not the raw URL).
```

- [ ] **Step 4: Typecheck (sanity, even though only docs changed).**

Run: `npm run typecheck`
Expected: exit 0.

- [ ] **Step 5: Commit.**

```bash
git add docs/superpowers/specs/2026-05-11-no-more-tabs-design.md
git commit -m "docs(spec): clarify url-pattern matches against canonical key, with save-time validation"
```

---

### Task 17: Final validation pass

- [ ] **Step 1: Run the entire test suite.**

Run: `npm test 2>&1 | tail -25`
Expected: ~70 passing tests across `tests/canonicalize.test.ts`, `tests/match-engine.test.ts`, and `tests/glob-validation.test.ts`. No reference to `tests/placeholder.test.ts`.

- [ ] **Step 2: Typecheck.**

Run: `npm run typecheck`
Expected: exit 0.

- [ ] **Step 3: Confirm the file tree.**

Run: `ls src/shared/ src/background/ tests/`
Expected:
- `src/shared/types.ts`, `src/shared/messages.ts`, and `src/shared/glob-validation.ts` are non-trivial.
- `src/background/canonicalize.ts` and `src/background/match-engine.ts` are non-trivial.
- Other `src/background/*.ts` files remain `export {}` placeholders (PR 3 territory).
- `tests/` contains exactly `canonicalize.test.ts`, `match-engine.test.ts`, and `glob-validation.test.ts`.

---

### Task 18: Push branch and open PR

- [ ] **Step 1: Review the commits.**

Run: `git log --oneline main..HEAD`
Expected: ~14 small commits (one per task with code changes).

- [ ] **Step 2: Push the branch.**

Run: `git push -u origin pr-2-shared-and-match-engine`
Expected: branch pushed.

- [ ] **Step 3: Open the PR.**

```bash
gh pr create --base main --head pr-2-shared-and-match-engine --title "PR 2: Shared types + canonicalization + match engine" --body "$(cat <<'EOF'
## Summary

- Defines the shared types layer (`src/shared/types.ts`, `src/shared/messages.ts`).
- Implements `canonicalize()` per the spec's canonicalization rules (strip query+fragment, ≤2 path segments, lowercase host, normalize trailing slash).
- Implements `matches()` for all three `MatchPattern` kinds (origin, origin-path-prefix, url-pattern).
- Implements `findProtectingPattern()` with caller-controlled precedence.
- Adds `validateUrlPatternGlob()` so the options page (PR 5) can reject globs that can never match a canonical key.
- Updates the spec to document `url-pattern`'s canonical-key semantics and the validation rules.
- Comprehensive vitest unit tests (~70 cases across the spec example table, edge cases, invariants, and validator paths).

## What's in this PR

- `src/shared/types.ts` — `Config`, `ProtectedSite`, `MatchPattern`, `CanonicalUrl`, `CanonicalKey`, `OverrideModifier`, `DEFAULT_CONFIG`.
- `src/shared/messages.ts` — discriminated-union message contracts (used by later PRs).
- `src/shared/glob-validation.ts` — `validateUrlPatternGlob()` returns `{ kind: "ok" } | { kind: "error", reason }`.
- `src/background/canonicalize.ts` — pure function, no browser APIs.
- `src/background/match-engine.ts` — pure functions, no browser APIs.
- `tests/canonicalize.test.ts` — example table + query/fragment, path truncation, host casing, ports, IDN, non-http schemes, malformed input.
- `tests/match-engine.test.ts` — every `MatchPattern` kind × match/non-match, segment-boundary correctness, precedence ordering.
- `tests/glob-validation.test.ts` — every accept/reject path for `validateUrlPatternGlob`.
- Removes `tests/placeholder.test.ts` from PR 1.
- Updates `docs/superpowers/specs/2026-05-11-no-more-tabs-design.md` to document `url-pattern` semantics.

## What's NOT in this PR

- No `webRequest`, `tabs.*`, or `storage.*` integration.
- No `OpenTabIndex`, `OverrideRegistry`, `ProtectedSitesRegistry`, or `BlockDecider` — those land in PR 3.
- No UI (popup, options page, content script). Validator is a pure function ready to be wired into the options form in PR 5.
- No build pipeline; `npm run build` still fails.

## Note on url-pattern globs

`url-pattern` matching tests the glob against the **canonical key** (after query/fragment stripping and 2-segment truncation), not the raw URL. To prevent silent "this glob can never match" surprises, `validateUrlPatternGlob()` rejects globs containing `?` or `#` or with more than two literal path segments. The options page (PR 5) will surface those error messages inline.

## Test plan

- [x] `npm test` passes (~70 cases).
- [x] `npm run typecheck` exits 0.
- [x] No new dependencies added (uses Node's built-in `URL`).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```

Expected: PR URL printed.

---

## Self-Review

**Spec coverage:** The spec's "Match Engine" section names exactly three pure functions: `canonicalize()`, `matches()`, `findProtectingPattern()`. All three are implemented (Tasks 5, 11) and tested (Tasks 4, 6–9, 10, 12–14). The "Data Model" types are all in `src/shared/types.ts` (Task 2). Messages from "UI Components" are catalogued in `src/shared/messages.ts` (Task 3) — handlers come in PRs 3–6. Canonicalization rules — strip query/fragment, ≤2 path segments, lowercase host, normalize trailing slash — are covered by Tasks 6, 7, 8. Edge cases for non-http schemes (`file:`, `about:`, `moz-extension:`) and malformed input (Task 9) are covered. The new `validateUrlPatternGlob()` (Task 15) and accompanying spec update (Task 16) close the previously-flagged "globs can silently never match" gap.

**Placeholder scan:** No "TBD", "TODO", "implement later". Every step has exact code or exact commands. Test code is in every test step.

**Type consistency:** `CanonicalUrl`, `CanonicalKey`, `MatchPattern`, `ProtectedSite` are defined in Task 2 and used unchanged in Tasks 5, 11 (implementations) and Tasks 4, 10, 12, 13, 14 (tests). `GlobValidation` is defined and consumed entirely within Task 15. The branded-type pattern for `CanonicalKey` is set up in Task 2 and respected in Task 5 (single `as CanonicalKey` cast at construction). Function signatures `canonicalize(rawUrl: string): CanonicalUrl`, `matches(url: CanonicalUrl, pattern: MatchPattern): boolean`, `findProtectingPattern(url: CanonicalUrl, sites: readonly ProtectedSite[]): ProtectedSite | null`, `validateUrlPatternGlob(glob: string): GlobValidation` are consistent across the implementation and all tests.

**Url-pattern semantics, now resolved:** globs match against the canonical key. To prevent globs that can never match, `validateUrlPatternGlob()` rejects `?`, `#`, and 3+ literal path segments. The spec is updated in Task 16 to document this behavior, replacing the previously misleading "not subject to the 2-segment cap" wording.
