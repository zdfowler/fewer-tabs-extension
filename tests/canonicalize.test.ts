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
