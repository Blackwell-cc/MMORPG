import type { FirstClass } from "./novice.ts";

export const CLASS_QUEST_ACTION = "classQuestAction";
export const CLASS_QUEST_STATE = "classQuest";
export const CLASS_QUEST_RESULT = "classQuestResult";
// Existing hunter actor from town-v69; its image and feet position are unchanged.
export const CLASS_TRAINER = { id: "class-trainer", label: "นาเดีย · ครูฝึกอาชีพ", mapId: "town-01", x: 3597, y: 1459 } as const;
export const classTrialId = (job: FirstClass) => "class-trial-" + job;
export const classTrainingId = (job: FirstClass) => "class-training-" + job;
export const CLASS_WEAPONS = { warrior: "weapon.training-sword", mage: "weapon.training-staff", archer: "weapon.training-bow" } as const;

export interface ClassQuestAction {
  requestId: string;
  action: "accept" | "change" | "accept-training" | "submit-training";
  jobId: FirstClass;
}
export interface ClassQuestGoal {
  key: string;
  label: string;
  progress: number;
  goal: number;
  typeId: string;
  minLevel: number;
  maxLevel: number;
  mapId: string;
}
export interface ClassQuestView {
  /** Only an explicit, successful NPC interaction opens the panel. */
  open?: boolean;
  level: number;
  jobId: string;
  status: "locked" | "available" | "active" | "ready" | "complete" | "training-available" | "training-active" | "training-ready";
  selectedJob?: FirstClass;
  trainer: typeof CLASS_TRAINER;
  goals: ClassQuestGoal[];
  canChange: boolean;
  dialogue: string[];
  weapon?: string;
  reward?: { baseExp: number; jobExp: number; coins: number; items: { itemTypeId: string; qty: number }[] };
}
export interface ClassQuestResult {
  requestId: string;
  ok: boolean;
  reason?: string;
  repeated?: boolean;
  view: ClassQuestView;
}
