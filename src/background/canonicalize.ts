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
