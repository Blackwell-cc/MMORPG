import type { SparMove, SparState } from "./sparring.ts";

export const INTERACT = "playerInteraction";
export const INTERACTION_STATE = "playerInteractionState";
export const TRADE_MIN_LEVEL = 30;
export const TRADE_LINES = 4;
export const TRADE_QTY = 99;
export type InteractionKind = "trade" | "duel";
export type Line = { itemTypeId: string; qty: number };
export type Pair<T> = [T, T];
export type InteractionRequest =
  | { action: "invite"; targetId: string; kind: InteractionKind }
  | { action: "accept" | "cancel"; id: string }
  | { action: "offer"; id: string; lines: Line[]; revision: number }
  | { action: "confirm"; id: string; revision: number }
  | { action: "move"; id: string; move: SparMove };

export type InteractionView = {
  id: string;
  kind: InteractionKind;
  names: Pair<string>;
  me: 0 | 1;
  now: number;
  end: number;
} & (
  | { phase: "invite" }
  | { phase: "duel"; spar: SparState }
  | { phase: "trade"; offers: Pair<Line[]>; bag: Line[]; revision: number; confirmed: Pair<boolean> }
);
export type InteractionEvent = InteractionView | { phase: "end" | "notice"; id: string; text: string };
