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

describe("matches — kind: url-pattern", () => {
  it("matches simple wildcard at end (against canonical key)", () => {
    const p: MatchPattern = {
      kind: "url-pattern",
      glob: "https://*.atlassian.net/browse/*",
    };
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
