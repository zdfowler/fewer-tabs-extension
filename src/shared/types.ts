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
