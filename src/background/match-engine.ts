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
