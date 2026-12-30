import { ITEM } from "@upclass/shared/data/items.ts";
import { FOREST_GEAR } from "../../logic/warrior-look.ts";
import { fieldCodes, meadowHatOn, MEADOW_HANDS, stockOn } from "../../logic/warrior-look.ts";
import { hug } from "./meadow-hands.mjs";
import type { CharacterHead } from "./character-look.ts";
import type { classLayers } from "./class-costume.ts";
import type { makeMageA } from "./mage-a.mjs";
import type { skeleton } from "./codex/mage/mage.mjs";

type Pose = ReturnType<typeof skeleton>;
type Outfit = ReturnType<typeof classLayers>;
type Pieces = ReturnType<typeof makeMageA>;
type Ctx = CanvasRenderingContext2D;
// Forest weapons share the low bits with the basic staff and grimoire.
const codes = (kind: string) => fieldCodes.filter((_,i)=>FOREST_GEAR[i]?.kind===kind);
const staves = codes("staff"), books = codes("spellbook");
export function mageSlots(bits:number){
  return {
    robe: stockOn(bits,"body"),
    hat: meadowHatOn(bits)===ITEM.sporeSage,
    staff: !!(bits & MEADOW_HANDS.staff) && !staves.some(code=>code.matches(bits)),
    book: !!(bits & MEADOW_HANDS.book) && !books.some(code=>code.matches(bits)),
  };
}

// The same layer selection drives the live actor, remote players and portraits.
// Keep personal appearances with the hat off and never write back to player data.
export function mageAppearance(a:Pieces, bits:number, base:Outfit, head:CharacterHead|undefined, bare:CanvasImageSource){
  const slots=mageSlots(bits);
  // The hug painter owns the armored sleeve. Changing the staff alone must never swap the book.
  if(base.guardianCoat && base.book) slots.book=false;
  const classHead=slots.hat || (import.meta.env?.MODE!=="queen-fit" && !head && !base.head && !base.headId);
  const outfit03={...base};
  if(slots.robe) {outfit03.chest=a.chest;outfit03.arm=a.arm}
  if(classHead) outfit03.head=undefined;
  if(slots.staff) outfit03.staff=undefined;
  if(slots.book) outfit03.book=a.book;
  function forPose(r:Pose){
    if(slots.book) Object.assign(r.left,{cover:r.left.hand});
    else if(outfit03.book) hug(r);
    const customHead={
      back(c:Ctx){
        if(slots.robe) a.back(c,r);
        if(!classHead) head?.back(c);
      },
      front(c:Ctx){ if(classHead) a.head(c); else if(head) head.front(c); else c.drawImage(bare,-160,-256) },
    };
    const motion={pose:r,drawHand:slots.staff?a.staff:undefined};
    return {customHead,motion};
  }
  return {outfit03,forPose,classHead};
}
