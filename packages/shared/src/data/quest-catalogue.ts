// Add non-story teaching quests without regenerating or changing the approved story packs.
import {MAIN_QUEST_DATA,MAIN_QUEST_CUES} from "./main-quests.ts";
import {FORGE_TUTORIAL_QUEST,FORGE_TUTORIAL_CUES} from "./forge-tutorial.ts";
import {CLASS_POWER_QUEST} from "./class-power-quest.ts";
export const QUEST_CATALOGUE=[...MAIN_QUEST_DATA,FORGE_TUTORIAL_QUEST,CLASS_POWER_QUEST] as const;
export const QUEST_CUES=[...MAIN_QUEST_CUES,...FORGE_TUTORIAL_CUES] as const;
