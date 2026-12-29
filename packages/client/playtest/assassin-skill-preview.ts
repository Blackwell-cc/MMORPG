import { createAssassinBoard } from "../src/ui/assassin-skill-board.ts";
import { ensureStyle as ensureSkillStyle } from "../src/ui/skill-window.ts";
import { ensureStyle as ensureD2Style } from "../src/ui/shop-d2.ts";
import field from "../../../previews/assassin-skill-board/field.png?url";
ensureD2Style();ensureSkillStyle();
document.querySelector<HTMLElement>("#field")!.style.backgroundImage=`url("${field}")`;
const stage=document.querySelector<HTMLElement>("#stage")!, reopen=document.querySelector<HTMLButtonElement>("#reopen")!;
const ui=createAssassinBoard(stage,()=>{ui.frame.hidden=true;reopen.hidden=false});
reopen.onclick=()=>{ui.frame.hidden=false;reopen.hidden=true};
function fit(){
 const scale=Math.min(innerWidth/1440,innerHeight/810);
 stage.style.transform=`translate(${(innerWidth-1440*scale)/2}px,${(innerHeight-810*scale)/2}px) scale(${scale})`;
}
addEventListener("resize",fit);fit();
