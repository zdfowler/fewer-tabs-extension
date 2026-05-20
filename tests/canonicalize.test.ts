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
