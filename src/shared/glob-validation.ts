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
  const segments = path.split("/").filter((s) => s.length > 0);
  return segments.length;
}
