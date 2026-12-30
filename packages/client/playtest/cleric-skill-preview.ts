import { createClericBoard } from "./cleric-board.ts";
import { ensureStyle as ensureSkillStyle } from "../src/ui/skill-window.ts";
import { ensureStyle as ensureD2Style } from "../src/ui/shop-d2.ts";
import field from "../../../previews/assassin-skill-board/field.png?url";
ensureD2Style();
ensureSkillStyle();
document.querySelector<HTMLElement>("#field")!.style.backgroundImage = `url("${field}")`;
const stage = document.querySelector<HTMLElement>("#stage")!,
  reopen = document.querySelector<HTMLButtonElement>("#reopen")!;
const ui = createClericBoard(stage, () => {
  ui.frame.hidden = true;
  reopen.hidden = false;
});
reopen.onclick = () => {
  ui.frame.hidden = false;
  reopen.hidden = true;
};
function fit() {
  const scale = Math.min(innerWidth / 1320, innerHeight / 748);
  stage.style.transform = `translate(${(innerWidth - 1440 * scale) / 2}px,${(innerHeight - 706 * scale) / 2}px) scale(${scale})`;
}
addEventListener("resize", fit);
fit();

addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!ui.planPanel.hidden) ui.planPanel.hidden = true;
    else {
      ui.frame.hidden = !ui.frame.hidden;
      reopen.hidden = !ui.frame.hidden;
    }
  }
});
