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
