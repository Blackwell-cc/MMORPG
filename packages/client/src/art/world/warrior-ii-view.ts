import type { RigActor } from "./warrior-rig.ts";
import type { Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";

// Optional renderer registration, only the local class playtest imports the atlases.
export interface ClassFrame {
  actor: RigActor;
  attack: RigActor["action"];
  pose: Rig;
  moving: boolean;
  rolling: boolean;
  distance: number;
  dt: number;
  now: number;
  calm: boolean;
}
export type ClassPainter = (ctx: CanvasRenderingContext2D, frame: ClassFrame) => void;
export let warriorClassPainter: ClassPainter | undefined;
export function installWarriorClass(paint: ClassPainter): void {
  warriorClassPainter = paint;
}
