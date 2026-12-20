// ชนิดข้อมูลของโมดูล Codex V99g ที่คัดไบต์ตรง (tools/sync-visual-v99g.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
import type { Rig } from "../warrior-rig-v99/skeleton.mjs";
/** ภาพที่ชุดใช้: face = หน้า V8 (idle.png) · parts = rig.png · shield = โล่หมาป่าคราม */
export interface WardrobeImages { customHead?: import("../../../character-look.ts").CharacterHead; face: CanvasImageSource; parts: CanvasImageSource; shield: CanvasImageSource }
/** วาดทุกชิ้นบนโครง (พิกัดภาพ เท้าที่ 0,0) · bits: 1 เสื้อ 2 กางเกง 4 มือขวา 8 มือซ้าย = ชิ้นหมาป่าคราม */
export function dress(c: CanvasRenderingContext2D, img: WardrobeImages, rig: Rig, bits: number): void;
