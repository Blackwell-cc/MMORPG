import type { SparState } from "./sparring.ts";

export const INTERACT = "playerInteraction";
export const INTERACTION_STATE = "playerInteractionState";
export const TRADE_MIN_LEVEL = 30;
export const TRADE_LINES = 5;
export const TRADE_QTY = 99;
export type InteractionKind = "trade" | "duel";
export type Line = {
  itemTypeId: string;
  qty: number;
  stackId?: string;
  forgeLevel?: number;
  quality?: import("./data/meadow-quality.ts").Quality;
};
export type Pair<T> = [T, T];
export type InteractionRequest =
  | { action: "invite"; targetId: string; kind: InteractionKind }
  | { action: "accept" | "cancel"; id: string }
  | { action: "offer"; id: string; lines: Line[]; coins: number; revision: number }
  | { action: "confirm"; id: string; tradeVersion: 2; revision: number };

export type InteractionView = {
  id: string;
  kind: InteractionKind;
  names: Pair<string>;
  me: 0 | 1;
  now: number;
  end: number;
} & (
  // (G11.61) อาชีพ ทรง และชุดจริงของทั้งสองคน (avatar.ts) · ช่วงประลองไม่ส่งซ้ำ เครื่องผู้เล่นจำจากคำเชิญ
  | { phase: "invite"; avatars?: Pair<string>; levels?: Pair<number> }
  | { phase: "duel"; spar: SparState }
  | {
      phase: "trade";
      offers: Pair<Line[]>;
      bag: Line[];
      wallet: number;
      coins: Pair<number>;
      levels: Pair<number>;
      looks: Pair<string>;
      avatars?: Pair<string>;
      revision: number;
      confirmed: Pair<boolean>;
    }
);
export type InteractionEvent = InteractionView | { phase: "end" | "notice"; id: string; text: string };
