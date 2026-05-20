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
