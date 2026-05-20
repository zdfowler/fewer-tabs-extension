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
    "https://example.com/a/*",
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

  it("rejects glob with 3 wildcard segments", () => {
    expect(validateUrlPatternGlob("https://example.com/*/*/*").kind).toBe(
      "error",
    );
  });

  it("rejects 2 literal segments followed by trailing '/*' (3 total)", () => {
    // Canonical keys have at most 2 path segments and no trailing slash,
    // so a glob requiring a third segment can never match.
    expect(validateUrlPatternGlob("https://example.com/a/b/*").kind).toBe(
      "error",
    );
  });

  it("accepts trailing slash with 2 segments", () => {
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
