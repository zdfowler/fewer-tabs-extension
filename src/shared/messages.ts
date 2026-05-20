import type { TabId } from "./types.js";

export type ShowToastMessage = {
  readonly type: "showToast";
  readonly blockedUrl: string;
  readonly patternLabel: string;
};

export type OverrideNextMessage = {
  readonly type: "overrideNext";
  readonly url: string;
  readonly fromTabId: TabId;
};

export type OverrideMessage = {
  readonly type: "override";
  readonly url: string;
};

export type GetStateMessage = {
  readonly type: "getState";
};

export type SetEnabledMessage = {
  readonly type: "setEnabled";
  readonly value: boolean;
};

export type SnoozeMessage = {
  readonly type: "snooze";
  readonly minutes: number;
};

export type ExtensionMessage =
  | ShowToastMessage
  | OverrideNextMessage
  | OverrideMessage
  | GetStateMessage
  | SetEnabledMessage
  | SnoozeMessage;

export type GetStateReply = {
  readonly enabled: boolean;
  readonly snoozeUntil: number | null;
  readonly currentTabIsProtected: boolean;
  readonly currentTabCanonicalKey: string | null;
};
