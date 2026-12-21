// Generated integration catalogue from approved G10.29 data. Server is authoritative.
import { NPC_BY_ID } from "./npcs.ts";
export const MAIN_QUEST_STATE = "mainQuest";
export const MAIN_QUEST_ACTION = "mainQuestAction";
export const MAIN_QUEST_RESULT = "mainQuestResult";
export interface MainQuestPoint { id:string;mapId:string;x:number;y:number;label:string }
export interface MainQuestView {
 questId:string;episode:number;title:string;status:"locked"|"available"|"active"|"ready"|"complete";
 objective?:{key:string;label:string;progress:number;goal:number;target:MainQuestPoint};
 npc:MainQuestPoint;dialogue:Array<{speaker:string;text:string}>;canAccept:boolean;canSubmit:boolean;
}
export interface MainQuestAction {requestId:string;questId:string;action:"accept"|"interact"|"submit";objectiveKey?:string}
export interface MainQuestResult {requestId:string;ok:boolean;reason?:string;completedDialogue?:Array<{speaker:string;text:string}>}
export const MAIN_QUEST_GOALS: Readonly<Record<string, number>> = {
  "episode02.monsterGoal": 10,
  "episode03.monsterGoal": 10,
  "episode04.monsterGoal": 15,
  "episode05.monsterGoal": 15,
  "episode06.monsterGoal": 20,
  "episode07.monsterGoal": 10,
  "episode08.monsterGoal": 15,
  "episode09.monsterGoal": 20,
  "episode10.monsterGoal": 10,
  "episode11.monsterGoal": 10,
  "episode12.monsterGoal": 10
};
export const MAIN_QUEST_DATA = [
  {
    "id": "main-return-02",
    "episode": 2,
    "title": "คนที่ออกประตูผิด",
    "recommendedLevel": [
      2,
      3
    ],
    "prerequisites": [
      "main-return-01"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "meadow-01",
          "typeId": "puffcap.sleepy",
          "monsterDataKey": "puffcap",
          "minLevel": 2,
          "maxLevel": 3,
          "quantity": 10,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode02.monsterGoal"
      },
      {
        "key": "hear-return-route",
        "kind": "interaction-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "kai-return",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "E2-01",
      "E2-02",
      "E2-03",
      "E2-04"
    ],
    "readyCues": [
      "E2-19",
      "E2-20",
      "E2-21",
      "E2-22",
      "E2-23"
    ],
    "completedCues": [
      "E2-24"
    ],
    "scenes": [
      {
        "key": "kai-introduction",
        "cues": [
          "E2-05",
          "E2-06",
          "E2-07",
          "E2-08",
          "E2-09",
          "E2-10",
          "E2-11",
          "E2-12"
        ],
        "trigger": "optional-first-meet-at-town-gate",
        "repeatable": false,
        "onceGroup": "kai-introduction",
        "previousSceneAliases": [
          "IK"
        ],
        "fallbackText": "วันนี้ฉันยืนถูกฝั่งแล้ว ไปทุ่งเหมือนกันใช่ไหม",
        "alternativeWithoutKen": [
          "E2-05",
          "E2-06",
          "E2-07",
          "E2-08",
          "E2-09",
          "E2-12"
        ]
      },
      {
        "key": "kai-return",
        "cues": [
          "E2-13",
          "E2-14",
          "E2-15",
          "E2-16",
          "E2-17",
          "E2-18"
        ],
        "trigger": "hunt-done-and-interact-kai-return",
        "repeatable": true,
        "objective": "hear-return-route",
        "progressOn": "explicit-interaction-confirm",
        "canSkipLines": true
      }
    ],
    "repeatRules": [
      {
        "cue": "R2-01",
        "condition": "available"
      },
      {
        "cue": "R2-02",
        "condition": "hunt-incomplete"
      },
      {
        "cue": "R2-03",
        "condition": "hunt-done-hear-return-route-incomplete"
      },
      {
        "cue": "R2-04",
        "condition": "ready"
      },
      {
        "cue": "R2-05",
        "condition": "completed"
      }
    ],
    "completionEffect": {
      "unlock": "main-return-03"
    },
    "blockers": [
      "kai-binding",
      "kai-town-gate",
      "kai-return",
      "guild-group-scene-policy",
      "G6.28-level-variant-integration",
      "G6.35-balance-baseline-check"
    ],
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 80,
      "jobExperience": 40,
      "coins": 18,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-approved",
        "date": "2026-12-16",
        "task": "G10.26"
      },
      "grantOnceOnSubmit": true,
      "authority": "G10.22/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": true,
    "navigationSiteIds": [
      "m2",
      "m10",
      "m31"
    ]
  },
  {
    "id": "main-return-03",
    "episode": 3,
    "title": "สมุดที่อ่านกลับหัว",
    "recommendedLevel": [
      4,
      5
    ],
    "prerequisites": [
      "main-return-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "meadow-01",
          "typeId": "bun.sprout",
          "monsterDataKey": "sprout-bun",
          "minLevel": 4,
          "maxLevel": 5,
          "quantity": 10,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode03.monsterGoal"
      },
      {
        "key": "inspect-front",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "old-sign-front",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "E3-01",
      "E3-02",
      "E3-03",
      "E3-04",
      "E3-05",
      "E3-06",
      "E3-07",
      "E3-08",
      "E3-09",
      "E3-10",
      "E3-11",
      "E3-12"
    ],
    "readyCues": [
      "E3-15",
      "E3-16",
      "E3-17",
      "E3-18",
      "E3-19",
      "E3-20"
    ],
    "completedCues": [
      "E3-21",
      "E3-22"
    ],
    "scenes": [
      {
        "key": "luna-introduction",
        "cues": [
          "E3-02",
          "E3-03",
          "E3-04",
          "E3-05",
          "E3-06",
          "E3-07",
          "E3-08",
          "E3-09",
          "E3-10"
        ],
        "trigger": "inside-accept-scene-only-if-first-meet",
        "repeatable": false,
        "onceGroup": "luna-introduction",
        "previousSceneAliases": [
          "IL"
        ],
        "fallbackText": "จำสมุดที่ฉันหมุนไปมาได้ไหม ลองดูป้ายเก่าให้หน่อยนะ อยากรู้ว่าตำแหน่งตรงกับที่วาดไว้ไหม",
        "neverPlayBothVersions": true
      },
      {
        "key": "sign-front",
        "cues": [
          "E3-13",
          "E3-14"
        ],
        "trigger": "inspect-front-interaction",
        "repeatable": true,
        "objective": "inspect-front",
        "progressOn": "explicit-interaction-confirm",
        "canSkipLines": true,
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [
      {
        "cue": "R3-01",
        "condition": "available"
      },
      {
        "cue": "R3-02",
        "condition": "inspect-front-incomplete"
      },
      {
        "cue": "R3-03",
        "condition": "ready-outside-guild"
      },
      {
        "cue": "R3-04",
        "condition": "ready-at-luna"
      },
      {
        "cue": "R3-05",
        "condition": "completed"
      }
    ],
    "completionEffect": {
      "unlock": "main-return-04"
    },
    "blockers": [
      "luna-binding",
      "luna-guild",
      "old-sign-front",
      "sign-art-or-approved-existing-prop",
      "G6.28-level-variant-integration",
      "G6.35-balance-baseline-check"
    ],
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 100,
      "jobExperience": 50,
      "coins": 12,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-approved",
        "date": "2026-12-16",
        "task": "G10.26"
      },
      "grantOnceOnSubmit": true,
      "authority": "G10.22/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": true,
    "navigationSiteIds": [
      "m13",
      "m14"
    ]
  },
  {
    "id": "main-return-04",
    "episode": 4,
    "title": "ทางลัดที่ไม่ควรรีบ",
    "recommendedLevel": [
      6,
      7
    ],
    "prerequisites": [
      "main-return-03"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "objective-dag",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "meadow-01",
          "typeId": "crab.pebble",
          "monsterDataKey": "pebble-crab",
          "minLevel": 6,
          "maxLevel": 7,
          "quantity": 15,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode04.monsterGoal"
      },
      {
        "key": "inspect-back",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "old-sign-back",
        "credit": "server-confirmed-after-accept"
      },
      {
        "key": "survey-return",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "inspect-back"
        ],
        "target": "return-route-observation",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "E4-01",
      "E4-02",
      "E4-03",
      "E4-04",
      "E4-05",
      "E4-06"
    ],
    "readyCues": [
      "E4-25",
      "E4-26",
      "E4-27",
      "E4-28",
      "E4-29",
      "E4-30"
    ],
    "completedCues": [
      "E4-31"
    ],
    "scenes": [
      {
        "key": "zen-introduction",
        "cues": [
          "E4-07",
          "E4-08",
          "E4-09",
          "E4-10",
          "E4-11",
          "E4-12",
          "E4-13",
          "E4-14",
          "E4-15",
          "E4-16",
          "E4-17",
          "E4-18",
          "E4-19"
        ],
        "trigger": "optional-interact-zen-after-hunt",
        "repeatable": false,
        "onceGroup": "zen-introduction",
        "previousSceneAliases": [
          "IZ"
        ],
        "fallbackText": "อ่านด้านหลังแล้วใช่ไหม มีคำเตือนที่รายงานไม่ได้เขียนไว้",
        "doesNotComplete": "inspect-back"
      },
      {
        "key": "sign-warning",
        "cues": [],
        "trigger": "inspect-back-interaction",
        "repeatable": true,
        "objective": "inspect-back",
        "progressOn": "explicit-interaction-confirm",
        "text": "มีมอนอยู่ชิดทาง อย่าฝืนฝ่าเป็นกลุ่ม",
        "requiredTextAvailableWithoutZen": true
      },
      {
        "key": "survey-return",
        "cues": [],
        "trigger": "survey-return-interaction",
        "repeatable": true,
        "objective": "survey-return",
        "progressOn": "explicit-interaction-confirm",
        "text": "รอบนี้กลับทางอ้อมได้ ไม่ต้องผ่านพวกปูตรงป้าย"
      },
      {
        "key": "zen-parting",
        "cues": [
          "E4-20",
          "E4-21",
          "E4-22",
          "E4-23",
          "E4-24"
        ],
        "trigger": "optional-explicit-zen-interaction-after-inspect-back-and-survey-return",
        "repeatable": false
      }
    ],
    "repeatRules": [
      {
        "cue": "R4-01",
        "condition": "available"
      },
      {
        "cue": "R4-02",
        "condition": "any-objective-incomplete"
      },
      {
        "cue": "R4-03",
        "condition": "zen-met-and-inspect-back-incomplete"
      },
      {
        "cue": "R4-04",
        "condition": "ready"
      },
      {
        "cue": "R4-05",
        "condition": "completed"
      }
    ],
    "completionEffect": {
      "unlock": "main-return-05"
    },
    "blockers": [
      "zen-binding",
      "zen-sign-rest",
      "old-sign-back",
      "return-route-observation",
      "scene-monster-positions",
      "guild-group-scene-policy",
      "G6.28-level-variant-integration",
      "G6.35-balance-baseline-check"
    ],
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 180,
      "jobExperience": 90,
      "coins": 30,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-approved",
        "date": "2026-12-16",
        "task": "G10.26"
      },
      "grantOnceOnSubmit": true,
      "authority": "G10.22/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": true,
    "navigationSiteIds": [
      "m17",
      "m18"
    ]
  },
  {
    "id": "main-return-05",
    "episode": 5,
    "title": "รายงานที่ขาดครึ่งหลัง",
    "recommendedLevel": [
      8,
      9
    ],
    "prerequisites": [
      "main-return-04"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "meadow-01",
          "typeId": "beetle.acorn",
          "monsterDataKey": "acorn-beetle",
          "minLevel": 8,
          "maxLevel": 8,
          "quantity": 15,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode05.monsterGoal"
      },
      {
        "key": "compare-report",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "guild-original-report",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "E5-01",
      "E5-02",
      "E5-03"
    ],
    "readyCues": [
      "E5-13",
      "E5-14",
      "E5-15"
    ],
    "completedCues": [
      "E5-16",
      "E5-17",
      "E5-18",
      "E5-19",
      "E5-20"
    ],
    "scenes": [
      {
        "key": "compare-report",
        "cues": [
          "E5-04",
          "E5-05",
          "E5-06",
          "E5-07",
          "E5-08",
          "E5-09",
          "E5-10",
          "E5-11",
          "E5-12"
        ],
        "trigger": "compare-report-interaction",
        "repeatable": true,
        "objective": "compare-report",
        "progressOn": "explicit-interaction-confirm",
        "canSkipLines": true,
        "noQuiz": true,
        "requires": [
          "hunt"
        ]
      },
      {
        "key": "fresh-annotation",
        "cues": [
          "E5-21",
          "E5-22",
          "E5-23",
          "E5-24"
        ],
        "trigger": "optional-explicit-conversation-after-completion",
        "repeatable": true,
        "factKey": "notebook-annotation-known",
        "factOn": "explicit-interaction-confirm",
        "text": "กลับมาตรวจแล้ว"
      }
    ],
    "repeatRules": [
      {
        "cue": "R5-01",
        "condition": "available"
      },
      {
        "cue": "R5-02",
        "condition": "compare-report-incomplete"
      },
      {
        "cue": "R5-03",
        "condition": "ready"
      },
      {
        "cue": "R5-04",
        "condition": "completed"
      }
    ],
    "completionEffect": {
      "unlock": "main-return-06",
      "scope": "per-character",
      "sharedWorldMutation": false
    },
    "blockers": [
      "guild-original-report",
      "guild-group-scene-policy",
      "report-art-or-existing-panel",
      "G6.28-level-variant-integration",
      "G6.35-balance-baseline-check"
    ],
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 160,
      "jobExperience": 80,
      "coins": 20,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-approved",
        "date": "2026-12-16",
        "task": "G10.26"
      },
      "grantOnceOnSubmit": true,
      "authority": "G10.22/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": true,
    "navigationSiteIds": [
      "m21"
    ]
  },
  {
    "id": "main-return-06",
    "episode": 6,
    "title": "ช่องว่างหลังชื่อ",
    "recommendedLevel": [
      9,
      10
    ],
    "prerequisites": [
      "main-return-05"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "meadow-01",
          "typeId": "goblin.rookie",
          "monsterDataKey": "rookie-goblin",
          "minLevel": 9,
          "maxLevel": 9,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode06.monsterGoal"
      },
      {
        "key": "review-report",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "guild-revised-report",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "R6-01",
      "E6-01"
    ],
    "readyCues": [
      "R6-02"
    ],
    "completedCues": [
      "E6-11",
      "E6-12",
      "E6-13",
      "E6-14"
    ],
    "scenes": [
      {
        "key": "review-report",
        "cues": [
          "E6-02",
          "E6-03",
          "E6-04",
          "E6-05",
          "E6-06",
          "E6-07",
          "E6-08",
          "E6-09",
          "E6-10"
        ],
        "trigger": "accepted-and-review-report-interaction",
        "repeatable": true,
        "objective": "review-report",
        "progressOn": "explicit-interaction-confirm",
        "canSkipLines": true,
        "containsSubmitPrompt": "E6-10",
        "submitAllowedOnlyAfterObjectiveConfirmed": true,
        "requires": [
          "hunt"
        ]
      },
      {
        "key": "ready-repeat",
        "cues": [
          "R6-02"
        ],
        "trigger": "ready-explicit-clerk-conversation",
        "repeatable": true
      },
      {
        "key": "nadia-coda",
        "cues": [
          "E6-15",
          "E6-16",
          "E6-17",
          "E6-18",
          "E6-19",
          "E6-20",
          "E6-21"
        ],
        "trigger": "optional-interact-nadia-after-completion",
        "repeatable": true,
        "progressionEffect": "none",
        "choice": "E6-22 if authoritative class eligibility is true, E6-23 otherwise; follow with nadia-counsel",
        "neverLearnEligibilityFromBaseLevel": true
      },
      {
        "key": "nadia-eligible",
        "cues": [
          "E6-22"
        ],
        "trigger": "authoritative-class-eligibility-true",
        "repeatable": true
      },
      {
        "key": "nadia-not-eligible",
        "cues": [
          "E6-23"
        ],
        "trigger": "authoritative-class-eligibility-false",
        "repeatable": true
      },
      {
        "key": "nadia-counsel",
        "cues": [
          "E6-24"
        ],
        "trigger": "optional-after-nadia-eligible-or-nadia-not-eligible",
        "repeatable": true
      },
      {
        "key": "luna-coda",
        "cues": [
          "E6-25",
          "E6-26",
          "E6-27"
        ],
        "trigger": "optional-interact-luna-after-completion",
        "repeatable": true,
        "requiresFact": "notebook-annotation-known",
        "ifMissing": "offer-main-return-05/fresh-annotation-before-coda",
        "factKey": "ask-zen-about-notebook",
        "factOn": "explicit-interaction-confirm"
      },
      {
        "key": "zen-coda",
        "cues": [
          "E6-28",
          "E6-29",
          "E6-30",
          "E6-31"
        ],
        "trigger": "optional-interact-zen-after-completion",
        "repeatable": false,
        "requiresFact": "ask-zen-about-notebook",
        "factKey": "zen-notebook-coda-seen",
        "factOn": "explicit-interaction-confirm",
        "fallbackCue": "R6-06"
      },
      {
        "key": "offer-goblin-check",
        "repeatable": true,
        "trigger": "available-before-accept",
        "cues": [
          "R6-01",
          "E6-01"
        ]
      }
    ],
    "repeatRules": [
      {
        "cue": "R6-01",
        "condition": "available"
      },
      {
        "cue": "R6-02",
        "condition": "accepted-or-ready"
      },
      {
        "cue": "R6-03",
        "condition": "completed"
      },
      {
        "cue": "R6-04",
        "condition": "nadia-coda-seen"
      },
      {
        "cue": "R6-05",
        "condition": "zen-met-before-notebook-question"
      },
      {
        "cue": "R6-06",
        "condition": "zen-notebook-coda-seen"
      }
    ],
    "completionEffect": {
      "unlock": "main-return-07",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "blockers": [
      "guild-revised-report",
      "guild-group-scene-policy",
      "report-art-or-existing-panel",
      "G6.28-level-variant-integration",
      "G6.35-balance-baseline-check"
    ],
    "optionalSceneBlockers": [
      "nadia-binding",
      "nadia-training",
      "class-eligibility-adapter",
      "luna-binding",
      "zen-binding"
    ],
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 250,
      "jobExperience": 125,
      "coins": 40,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-approved",
        "date": "2026-12-16",
        "task": "G10.26"
      },
      "grantOnceOnSubmit": true,
      "authority": "G10.22/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": true,
    "navigationSiteIds": [
      "m24"
    ]
  },
  {
    "id": "main-return-07",
    "episode": 7,
    "title": "รอยหนามที่ชายป่า",
    "recommendedLevel": [
      10,
      11
    ],
    "recommendedLevelIsGate": false,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "goalParameter": "episode07.monsterGoal",
        "after": [],
        "target": {
          "mapId": "hollowwood-01",
          "monsterDataKey": "thorn-chestnut",
          "monsterName": "เกาลัดหนาม",
          "minLevel": 10,
          "maxLevel": 10,
          "quantity": 10,
          "typeId": "hollow.thorn-chestnut.10",
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept"
      },
      {
        "key": "inspect-return-mark",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "forest-mark-07",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "E7-01",
      "E7-02",
      "E7-03",
      "E7-04"
    ],
    "readyCues": [
      "E7-06",
      "E7-07"
    ],
    "completedCues": [
      "E7-08",
      "E7-09"
    ],
    "reward": {
      "kind": "configured",
      "experience": 160,
      "jobExperience": 80,
      "coins": 12,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-approved-playtest",
        "date": "2026-12-21",
        "task": "G10.55"
      },
      "grantOnceOnSubmit": true,
      "authority": "server-main-quest"
    },
    "scenes": [
      {
        "key": "inspect",
        "objective": "inspect-return-mark",
        "cues": [
          "E7-05"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-08"
    },
    "replayable": false
  },
  {
    "id": "main-return-08",
    "episode": 8,
    "title": "เสียงปีกเหนือดงเบิร์ช",
    "recommendedLevel": [
      11,
      12
    ],
    "recommendedLevelIsGate": false,
    "prerequisites": [
      "main-return-07"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "goalParameter": "episode08.monsterGoal",
        "after": [],
        "target": {
          "mapId": "hollowwood-01",
          "monsterDataKey": "longwing-hornet",
          "monsterName": "แตนปีกยาว",
          "minLevel": 11,
          "maxLevel": 11,
          "quantity": 15,
          "typeId": "hollow.longwing-hornet.11",
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept"
      },
      {
        "key": "inspect-return-mark",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "forest-mark-08",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "E8-01",
      "E8-02",
      "E8-03",
      "E8-04"
    ],
    "readyCues": [
      "E8-06",
      "E8-07"
    ],
    "completedCues": [
      "E8-08",
      "E8-09"
    ],
    "reward": {
      "kind": "configured",
      "experience": 180,
      "jobExperience": 90,
      "coins": 14,
      "items": [
        {
          "itemTypeId": "potion.mp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-approved-playtest",
        "date": "2026-12-21",
        "task": "G10.55"
      },
      "grantOnceOnSubmit": true,
      "authority": "server-main-quest"
    },
    "scenes": [
      {
        "key": "inspect",
        "objective": "inspect-return-mark",
        "cues": [
          "E8-05"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-09"
    },
    "replayable": false
  },
  {
    "id": "main-return-09",
    "episode": 9,
    "title": "ทางข้ามริมตลิ่ง",
    "recommendedLevel": [
      12,
      13
    ],
    "recommendedLevelIsGate": false,
    "prerequisites": [
      "main-return-08"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "goalParameter": "episode09.monsterGoal",
        "after": [],
        "target": {
          "mapId": "hollowwood-01",
          "monsterDataKey": "bank-finskip",
          "monsterName": "ปลาครีบค้ำ",
          "minLevel": 12,
          "maxLevel": 12,
          "quantity": 20,
          "typeId": "hollow.bank-finskip.12",
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept"
      },
      {
        "key": "inspect-return-mark",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "forest-mark-09",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "E9-01",
      "E9-02",
      "E9-03",
      "E9-04"
    ],
    "readyCues": [
      "E9-06",
      "E9-07"
    ],
    "completedCues": [
      "E9-08",
      "E9-09"
    ],
    "reward": {
      "kind": "configured",
      "experience": 210,
      "jobExperience": 105,
      "coins": 16,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-approved-playtest",
        "date": "2026-12-21",
        "task": "G10.55"
      },
      "grantOnceOnSubmit": true,
      "authority": "server-main-quest"
    },
    "scenes": [
      {
        "key": "inspect",
        "objective": "inspect-return-mark",
        "cues": [
          "E9-05"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-10"
    },
    "replayable": false
  },
  {
    "id": "main-return-10",
    "episode": 10,
    "title": "เสียงใต้ขอนไม้",
    "recommendedLevel": [
      13,
      14
    ],
    "recommendedLevelIsGate": false,
    "prerequisites": [
      "main-return-09"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "goalParameter": "episode10.monsterGoal",
        "after": [],
        "target": {
          "mapId": "hollowwood-01",
          "monsterDataKey": "log-grub",
          "monsterName": "หนอนขอนไม้",
          "minLevel": 13,
          "maxLevel": 13,
          "quantity": 10,
          "typeId": "hollow.log-grub.13",
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept"
      },
      {
        "key": "inspect-return-mark",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "forest-mark-10",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "E10-01",
      "E10-02",
      "E10-03",
      "E10-04"
    ],
    "readyCues": [
      "E10-06",
      "E10-07"
    ],
    "completedCues": [
      "E10-08",
      "E10-09"
    ],
    "reward": {
      "kind": "configured",
      "experience": 230,
      "jobExperience": 115,
      "coins": 18,
      "items": [
        {
          "itemTypeId": "potion.mp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-approved-playtest",
        "date": "2026-12-21",
        "task": "G10.55"
      },
      "grantOnceOnSubmit": true,
      "authority": "server-main-quest"
    },
    "scenes": [
      {
        "key": "inspect",
        "objective": "inspect-return-mark",
        "cues": [
          "E10-05"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-11"
    },
    "replayable": false
  },
  {
    "id": "main-return-11",
    "episode": 11,
    "title": "ก่อนขึ้นบันไดป่า",
    "recommendedLevel": [
      14,
      15
    ],
    "recommendedLevelIsGate": false,
    "prerequisites": [
      "main-return-10"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "goalParameter": "episode11.monsterGoal",
        "after": [],
        "target": {
          "mapId": "hollowwood-01",
          "monsterDataKey": "slate-pangolin",
          "monsterName": "ตัวนิ่มเกล็ดหิน",
          "minLevel": 14,
          "maxLevel": 14,
          "quantity": 10,
          "typeId": "hollow.slate-pangolin.14",
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept"
      },
      {
        "key": "inspect-return-mark",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "forest-mark-11",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "E11-01",
      "E11-02",
      "E11-03",
      "E11-04"
    ],
    "readyCues": [
      "E11-06",
      "E11-07"
    ],
    "completedCues": [
      "E11-08",
      "E11-09"
    ],
    "reward": {
      "kind": "configured",
      "experience": 260,
      "jobExperience": 130,
      "coins": 20,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-approved-playtest",
        "date": "2026-12-21",
        "task": "G10.55"
      },
      "grantOnceOnSubmit": true,
      "authority": "server-main-quest"
    },
    "scenes": [
      {
        "key": "inspect",
        "objective": "inspect-return-mark",
        "cues": [
          "E11-05"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-12"
    },
    "replayable": false
  },
  {
    "id": "main-return-12",
    "episode": 12,
    "title": "รากที่งับซ้ำ",
    "recommendedLevel": [
      15,
      16
    ],
    "recommendedLevelIsGate": false,
    "prerequisites": [
      "main-return-11"
    ],
    "acceptor": "luna",
    "submitTo": "mina",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "goalParameter": "episode12.monsterGoal",
        "after": [],
        "target": {
          "mapId": "hollowwood-01",
          "monsterDataKey": "maple-fang",
          "monsterName": "เขี้ยวเมเปิล",
          "minLevel": 15,
          "maxLevel": 15,
          "quantity": 10,
          "typeId": "hollow.maple-fang.15",
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept"
      },
      {
        "key": "inspect-return-mark",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "forest-mark-12",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "E12-01",
      "E12-02",
      "E12-03",
      "E12-04"
    ],
    "readyCues": [
      "E12-06",
      "E12-07"
    ],
    "completedCues": [
      "E12-08",
      "E12-09"
    ],
    "reward": {
      "kind": "configured",
      "experience": 300,
      "jobExperience": 150,
      "coins": 24,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 1
        },
        {
          "itemTypeId": "potion.mp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-approved-playtest",
        "date": "2026-12-21",
        "task": "G10.55"
      },
      "grantOnceOnSubmit": true,
      "authority": "server-main-quest"
    },
    "scenes": [
      {
        "key": "inspect",
        "objective": "inspect-return-mark",
        "cues": [
          "E12-05"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null
    },
    "replayable": false
  }
] as const;
export const MAIN_QUEST_CUES = [
  {
    "id": "E1-01",
    "speaker": "มีนา",
    "text": "สวัสดีค่ะ ฉันมีนา มีเควสแรกให้ลองฝึกออกล่าค่ะ"
  },
  {
    "id": "E1-02",
    "speaker": "ผู้เล่น",
    "text": "ต้องทำอะไรบ้าง"
  },
  {
    "id": "E1-03",
    "speaker": "มีนา",
    "text": "ใช้ชุดที่ใส่อยู่ตอนนี้ออกล่าได้เลยค่ะ"
  },
  {
    "id": "E1-04",
    "speaker": "มีนา",
    "text": "ล่าสไลม์ใบไม้ 5 ตัวที่ทุ่งใบอ่อน ขายเยลลี่ให้โทบี้ 1 ชิ้น แล้วกลับมาส่งเควสเพื่อรับรางวัลนะคะ"
  },
  {
    "id": "E1-05",
    "speaker": "ผู้เล่น",
    "text": "ฟังดูพอไหว"
  },
  {
    "id": "E1-06",
    "speaker": "มีนา",
    "text": "ถ้าพร้อมแล้ว กดรับเควสได้เลยค่ะ"
  },
  {
    "id": "E1-07",
    "speaker": "มีนา",
    "text": "รับเควสแล้วค่ะ ออกทางประตูทิศเหนือได้เลย"
  },
  {
    "id": "E1-08",
    "speaker": "มีนา",
    "text": "ถ้าหลงทาง กดนำทางที่เป้าหมายเควสได้นะคะ"
  },
  {
    "id": "E1-09",
    "speaker": "พริม",
    "text": "จะออกทุ่งครั้งแรกเหรอจ๊ะ มาดูยาก่อนสิ"
  },
  {
    "id": "E1-10",
    "speaker": "ผู้เล่น",
    "text": "ยังไม่รู้จะเลือกขวดไหนดี"
  },
  {
    "id": "E1-11",
    "speaker": "พริม",
    "text": "ลองยาฟื้นพลังขวดเล็กดูจ้ะ ก่อนซื้อดูราคากับจำนวนอีกทีนะ"
  },
  {
    "id": "E1-12",
    "speaker": "พริม",
    "text": "เก็บไว้ตรงที่หยิบง่าย ๆ นะ เวลาจะใช้จะได้ไม่ต้องค้นทั้งกระเป๋า"
  },
  {
    "id": "E1-13",
    "speaker": "เคน",
    "text": "ทางนี้ไปทุ่งใบอ่อนครับ ตอนกลับก็ใช้ประตูเดิมได้เลย"
  },
  {
    "id": "E1-14",
    "speaker": "โทบี้",
    "text": "อ้อ เยลลี่สไลม์! ผมรับครับ"
  },
  {
    "id": "E1-15",
    "speaker": "ผู้เล่น",
    "text": "ขายตรงไหน"
  },
  {
    "id": "E1-16",
    "speaker": "โทบี้",
    "text": "เลือกของกับจำนวนในกระเป๋าได้เลยครับ ดูยอดเงินก่อนยืนยันด้วยนะ"
  },
  {
    "id": "E1-17",
    "speaker": "โทบี้",
    "text": "นี่ครับ เงินค่าเยลลี่ แวะไปบอกที่กิลด์ด้วยนะว่าเสร็จงานแล้ว"
  },
  {
    "id": "E1-18",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว! ออกทุ่งครั้งแรกเป็นยังไงบ้างคะ"
  },
  {
    "id": "E1-19",
    "speaker": "ผู้เล่น",
    "text": "ตอนแรกมองเห็นแต่ใบไม้ พอเดินเข้าไปมันขยับมาหาเลย"
  },
  {
    "id": "E1-20",
    "speaker": "มีนา",
    "text": "สไลม์ใบไม้เลยค่ะ ทีนี้ก็จำหน้ากันได้แล้วนะ"
  },
  {
    "id": "E1-21",
    "speaker": "มีนา",
    "text": "กดส่งเควสเพื่อรับยาฟื้นพลังขวดเล็ก 10 ขวด ยาฟื้นมานาขวดเล็ก 10 ขวด และเงิน 60 เหรียญ เก็บไว้ใช้ตอนออกล่านะคะ"
  },
  {
    "id": "E1-22",
    "speaker": "มีนา",
    "text": "งานแรกผ่านแล้วค่ะ ยินดีด้วยนะคะ {ชื่อผู้เล่น}"
  },
  {
    "id": "E1-23",
    "speaker": "มีนา",
    "text": "คราวหน้าเห็นอะไรแปลก ๆ จดกลับมาด้วยนะคะ คนที่ออกตามหลังคุณอาจต้องใช้มัน"
  },
  {
    "id": "E2-01",
    "speaker": "มีนา",
    "text": "วันนี้จะออกทุ่งอีกไหมคะ คราวนี้ช่วยล่าเห็ดปุ๊กปิ๊กให้หน่อยค่ะ"
  },
  {
    "id": "E2-02",
    "speaker": "ผู้เล่น",
    "text": "มีอะไรต้องระวังบ้าง"
  },
  {
    "id": "E2-03",
    "speaker": "มีนา",
    "text": "เอารายงานทางนี้ไปดูได้ค่ะ มีคนจดทางลัดกลับเมืองไว้"
  },
  {
    "id": "E2-04",
    "speaker": "มีนา",
    "text": "ถ้าของจริงไม่เหมือนที่เขียน กลับมาบอกฉันด้วยนะคะ"
  },
  {
    "id": "E2-05",
    "speaker": "ไค",
    "text": "จะออกทุ่งใช่ไหม ฉันรอตั้งนานแล้ว"
  },
  {
    "id": "E2-06",
    "speaker": "ผู้เล่น",
    "text": "รอใครเหรอ"
  },
  {
    "id": "E2-07",
    "speaker": "ไค",
    "text": "คนที่ยังใหม่เหมือนกันน่ะ ไปสองคนก็น่าจะหลงยากขึ้น"
  },
  {
    "id": "E2-08",
    "speaker": "ผู้เล่น",
    "text": "เคยหลงเหรอ"
  },
  {
    "id": "E2-09",
    "speaker": "ไค",
    "text": "ยัง วันนี้ฉันยังไม่ได้ออกไปเลย"
  },
  {
    "id": "E2-10",
    "speaker": "เคน",
    "text": "เมื่อกี้เธอไปยืนประตูอีกฝั่งอยู่นานเลยนี่"
  },
  {
    "id": "E2-11",
    "speaker": "ไค",
    "text": "ก็เลยยังไม่ได้ออกไงครับ"
  },
  {
    "id": "E2-12",
    "speaker": "ไค",
    "text": "ฉันชื่อไค เพิ่งรับเควสเหมือนกัน ไว้เจอกันในทุ่งนะ"
  },
  {
    "id": "E2-13",
    "speaker": "ไค",
    "text": "กลับมาแล้วเหรอ ฉันเพิ่งเดินอ้อมมา ขาแทบลาก"
  },
  {
    "id": "E2-14",
    "speaker": "ผู้เล่น",
    "text": "ไปทางไหนมา"
  },
  {
    "id": "E2-15",
    "speaker": "ไค",
    "text": "ทางลัดข้างป้ายเก่าในรายงานนั่นแหละ มีมอนอยู่ชิดทางจนต้องเดินอ้อม"
  },
  {
    "id": "E2-16",
    "speaker": "ไค",
    "text": "กว่าจะหาทางอ้อมได้ คนที่เดินทางปกติเข้าประตูไปก่อนฉันอีก"
  },
  {
    "id": "E2-17",
    "speaker": "ผู้เล่น",
    "text": "ไปบอกมีนากันไหม"
  },
  {
    "id": "E2-18",
    "speaker": "ไค",
    "text": "ไปสิ ก่อนมีใครเดินตามฉันอีก"
  },
  {
    "id": "E2-19",
    "speaker": "มีนา",
    "text": "งานล่าเห็ดเรียบร้อยแล้วนะคะ แล้วทางกลับเป็นยังไงบ้าง"
  },
  {
    "id": "E2-20",
    "speaker": "ไค",
    "text": "ทางลัดไม่ค่อยลัดครับ ผมต้องอ้อมหนีมอน"
  },
  {
    "id": "E2-21",
    "speaker": "มีนา",
    "text": "ขอดูหน่อยค่ะ… ใบนี้คัดจากรายงานเก่า ตอนนี้ทางอาจเปลี่ยนไปแล้ว"
  },
  {
    "id": "E2-22",
    "speaker": "ผู้เล่น",
    "text": "งั้นควรไปดูใหม่ไหม"
  },
  {
    "id": "E2-23",
    "speaker": "มีนา",
    "text": "ดีเลยค่ะ มีคนกำลังช่วยอ่านต้นฉบับอยู่ ฉันจะให้เขาดูเรื่องป้ายด้วย"
  },
  {
    "id": "E2-24",
    "speaker": "มีนา",
    "text": "บันทึกแล้วค่ะ ขอบคุณที่กลับมาบอกนะคะ คราวหน้าฉันจะได้เตือนคนอื่นทัน"
  },
  {
    "id": "E3-01",
    "speaker": "มีนา",
    "text": "ลูน่า คนนี้เพิ่งกลับจากทุ่งค่ะ เรื่องทางลัดที่เล่าให้ฟังเมื่อกี้"
  },
  {
    "id": "E3-02",
    "speaker": "ลูน่า",
    "text": "ดีเลย ขอถามหน่อยนะ เคยสังเกตป้ายไม้เก่า ๆ ข้างทางไหม"
  },
  {
    "id": "E3-03",
    "speaker": "ผู้เล่น",
    "text": "ป้ายมีอะไรเหรอ"
  },
  {
    "id": "E3-04",
    "speaker": "ลูน่า",
    "text": "ในสมุดวาดไว้ข้างทาง แต่ฉันวางยังไงมันก็ไม่ตรง"
  },
  {
    "id": "E3-05",
    "speaker": "ผู้เล่น",
    "text": "ลองหมุนอีกด้านหรือยัง"
  },
  {
    "id": "E3-06",
    "speaker": "ลูน่า",
    "text": "หมุนแล้ว สามรอบ… เดี๋ยวนะ อีกทีนึง"
  },
  {
    "id": "E3-07",
    "speaker": "ลูน่า",
    "text": "อ๋อ เขาวาดตอนเดินกลับเมือง ฉันมัวแต่คิดว่าเดินออกไป"
  },
  {
    "id": "E3-08",
    "speaker": "มีนา",
    "text": "งั้นตรงที่คิดว่าเป็นทางออก…"
  },
  {
    "id": "E3-09",
    "speaker": "ลูน่า",
    "text": "เป็นทางกลับค่ะ ฉันอ่านผิดเอง"
  },
  {
    "id": "E3-10",
    "speaker": "ลูน่า",
    "text": "ฉันลูน่านะ กำลังช่วยมีนาอ่านบันทึกเก่าอยู่"
  },
  {
    "id": "E3-11",
    "speaker": "ลูน่า",
    "text": "ช่วยล่ากระต่ายใบอ่อนตามงานนี้ แล้วแวะดูป้ายให้หน่อยนะ อยากรู้ว่าของจริงตรงกับในสมุดไหม"
  },
  {
    "id": "E3-12",
    "speaker": "ลูน่า",
    "text": "กระต่ายขยับตัวไวหน่อย ลองดูจังหวะตอนมันพับหูนะ ไม่ต้องรีบตามเข้าไป"
  },
  {
    "id": "E3-13",
    "speaker": "ผู้เล่น",
    "text": "ป้ายยังอยู่ แต่ตัวหนังสือซีดไปเยอะแล้ว"
  },
  {
    "id": "E3-14",
    "speaker": "ผู้เล่น",
    "text": "จากตรงนี้เห็นทางกลับประตูเมืองเหมือนในแผนที่เลย"
  },
  {
    "id": "E3-15",
    "speaker": "ลูน่า",
    "text": "งานกระต่ายเรียบร้อยแล้วนะ แล้วเจอป้ายไหม"
  },
  {
    "id": "E3-16",
    "speaker": "ผู้เล่น",
    "text": "เจอแล้ว ตำแหน่งตรงกับในสมุด แต่ข้อความด้านหน้าซีดมาก"
  },
  {
    "id": "E3-17",
    "speaker": "ลูน่า",
    "text": "งั้นแผนที่ยังใช้เทียบตำแหน่งได้ เรามาถูกจุดแล้ว"
  },
  {
    "id": "E3-18",
    "speaker": "ผู้เล่น",
    "text": "แล้วเรื่องทางลัดล่ะ"
  },
  {
    "id": "E3-19",
    "speaker": "ลูน่า",
    "text": "ในหน้านี้บอกให้เดินเลียบป้าย แต่ไม่ได้บอกว่ามีอะไรข้างทาง"
  },
  {
    "id": "E3-20",
    "speaker": "ลูน่า",
    "text": "ฉันขอเปิดดูหน้าที่เหลือก่อนนะ อาจมีคำอธิบายอีก"
  },
  {
    "id": "E3-21",
    "speaker": "ลูน่า",
    "text": "จดตำแหน่งไว้แล้ว ขอบคุณนะ ถ้าไม่ได้ไปดูของจริง ฉันคงยังนั่งหมุนสมุดอยู่"
  },
  {
    "id": "E3-22",
    "speaker": "มีนา",
    "text": "เรื่องทางลัดยังอย่าเพิ่งแนะนำคนอื่นนะคะ ขอเราตรวจให้ครบก่อน"
  },
  {
    "id": "E4-01",
    "speaker": "มีนา",
    "text": "จะรบกวนให้ช่วยดูทางกลับอีกครั้งได้ไหมคะ"
  },
  {
    "id": "E4-02",
    "speaker": "มีนา",
    "text": "งานรอบนี้เป็นปูหินลำธารค่ะ ลองดูทางอ้อมใกล้ตลิ่งแล้วกลับมาบอกฉันด้วยนะคะ"
  },
  {
    "id": "E4-03",
    "speaker": "ผู้เล่น",
    "text": "แถวป้ายเก่าใช่ไหม"
  },
  {
    "id": "E4-04",
    "speaker": "ลูน่า",
    "text": "ใช่ ถ้าดูได้ ลองอ่านอีกด้านของป้ายด้วยนะ หน้าในสมุดเหมือนจะมีลูกศรชี้ไปด้านหลัง"
  },
  {
    "id": "E4-05",
    "speaker": "ไค",
    "text": "ฉันลองอ้อมทางด้านนอกมาแล้ว เดินไกลขึ้นหน่อย แต่เว้นจากพวกปูตรงตลิ่งได้"
  },
  {
    "id": "E4-06",
    "speaker": "มีนา",
    "text": "ดูตามที่เจอในรอบนี้ก็พอค่ะ ไม่ต้องฝืนผ่านจุดที่สู้ไม่ไหว"
  },
  {
    "id": "E4-07",
    "speaker": "เซน",
    "text": "ถ้าจะกลับเมือง เดินอ้อมออกมาหน่อย"
  },
  {
    "id": "E4-08",
    "speaker": "ผู้เล่น",
    "text": "ทางข้างป้ายไปไม่ได้เหรอ"
  },
  {
    "id": "E4-09",
    "speaker": "เซน",
    "text": "ไปได้ แต่วันนี้ปูอยู่ชิดทางแถวนั้น ฉันเพิ่งเดินผ่านมา"
  },
  {
    "id": "E4-10",
    "speaker": "ผู้เล่น",
    "text": "กิลด์ให้มาดูทางนี้พอดี นายก็มาดูป้ายเหรอ"
  },
  {
    "id": "E4-11",
    "speaker": "เซน",
    "text": "ดูรอยเขียน ไม้เก่าแล้ว แต่หมึกตรงนี้ยังเข้มอยู่"
  },
  {
    "id": "E4-12",
    "speaker": "ผู้เล่น",
    "text": "เป็นคนเขียนหรือเปล่า"
  },
  {
    "id": "E4-13",
    "speaker": "เซน",
    "text": "ฉันมาอ่านช้าไปหน่อย คนเขียนไปแล้ว"
  },
  {
    "id": "E4-14",
    "speaker": "ผู้เล่น",
    "text": "เขาเขียนว่าอะไร"
  },
  {
    "id": "E4-15",
    "speaker": "เซน",
    "text": "มีมอนอยู่ชิดทาง อย่าฝืนฝ่าเป็นกลุ่ม"
  },
  {
    "id": "E4-16",
    "speaker": "ผู้เล่น",
    "text": "ในรายงานที่กิลด์ให้มาไม่มีประโยคนี้"
  },
  {
    "id": "E4-17",
    "speaker": "เซน",
    "text": "งั้นเอากลับไปบอกด้วย เขาจะได้เปิดดูใหม่"
  },
  {
    "id": "E4-18",
    "speaker": "ผู้เล่น",
    "text": "นายชื่ออะไร"
  },
  {
    "id": "E4-19",
    "speaker": "เซน",
    "text": "เซน"
  },
  {
    "id": "E4-20",
    "speaker": "ผู้เล่น",
    "text": "นายเคยใช้ทางนี้มาก่อนเหรอ"
  },
  {
    "id": "E4-21",
    "speaker": "เซน",
    "text": "เคย ตอนนั้นยังไม่มีป้าย"
  },
  {
    "id": "E4-22",
    "speaker": "ผู้เล่น",
    "text": "แล้วรู้ได้ยังไงว่าต้องไปทางไหน"
  },
  {
    "id": "E4-23",
    "speaker": "เซน",
    "text": "เพราะเคยหลง"
  },
  {
    "id": "E4-24",
    "speaker": "เซน",
    "text": "กลับไปบอกตามที่เห็นก็พอ ส่วนที่ยังไม่รู้ ไม่ต้องเติม"
  },
  {
    "id": "E4-25",
    "speaker": "มีนา",
    "text": "เจออะไรเพิ่มบ้างคะ"
  },
  {
    "id": "E4-26",
    "speaker": "ผู้เล่น",
    "text": "หลังป้ายมีคำเตือนให้เว้นจากมอน แต่ในรายงานไม่มี"
  },
  {
    "id": "E4-27",
    "speaker": "ลูน่า",
    "text": "มีข้อความด้านหลังจริงด้วย… งั้นต้องเทียบกับต้นฉบับทั้งหน้า"
  },
  {
    "id": "E4-28",
    "speaker": "ไค",
    "text": "แล้วทางอ้อมที่ฉันบอกล่ะ"
  },
  {
    "id": "E4-29",
    "speaker": "ผู้เล่น",
    "text": "รอบนี้กลับทางอ้อมได้ ไม่ต้องผ่านพวกปูตรงป้าย"
  },
  {
    "id": "E4-30",
    "speaker": "มีนา",
    "text": "งั้นฉันจะลงไว้ว่าเป็นทางที่ตรวจแล้วในรอบนี้ค่ะ"
  },
  {
    "id": "E4-31",
    "speaker": "มีนา",
    "text": "รับรายงานแล้วค่ะ ฉันจะหยุดแจกใบทางลัดไว้ก่อน ระหว่างเทียบข้อความให้ครบ"
  },
  {
    "id": "E5-01",
    "speaker": "มีนา",
    "text": "ก่อนแก้รายงาน ช่วยตรวจช่วงทางตะวันตกอีกหน่อยค่ะ มีงานล่าด้วงลูกโอ๊กอยู่ด้วย"
  },
  {
    "id": "E5-02",
    "speaker": "มีนา",
    "text": "ล่าให้ครบแล้วกลับมาช่วยเทียบต้นฉบับกับทางที่ไปมานะคะ จะได้แก้ประกาศให้ครบทีเดียว"
  },
  {
    "id": "E5-03",
    "speaker": "ผู้เล่น",
    "text": "ได้เลย เริ่มตรงไหน"
  },
  {
    "id": "E5-04",
    "speaker": "ลูน่า",
    "text": "ใบที่แจกเขียนว่า “ขากลับใช้ทางเลียบป้าย” แล้วก็จบเลย"
  },
  {
    "id": "E5-05",
    "speaker": "ลูน่า",
    "text": "แต่ต้นฉบับมีต่อข้างล่าง “มีมอนอยู่ชิดทาง อย่าฝืนฝ่าเป็นกลุ่ม”"
  },
  {
    "id": "E5-06",
    "speaker": "ผู้เล่น",
    "text": "ประโยคเดียวกับหลังป้ายเลย"
  },
  {
    "id": "E5-07",
    "speaker": "มีนา",
    "text": "ตอนคัดคงเห็นส่วนล่างเป็นหมายเหตุ เลยไม่ได้เอามาด้วย"
  },
  {
    "id": "E5-08",
    "speaker": "มีนา",
    "text": "ฉันเองก็ไม่ได้เปิดเทียบต้นฉบับ ขอโทษด้วยนะคะ"
  },
  {
    "id": "E5-09",
    "speaker": "ไค",
    "text": "ถึงว่าตามกระดาษแล้วไปเจอสไลม์เฉยเลย"
  },
  {
    "id": "E5-10",
    "speaker": "ผู้เล่น",
    "text": "งั้นเพิ่มคำเตือนกับทางอ้อมที่ไปดูมาได้ไหม"
  },
  {
    "id": "E5-11",
    "speaker": "มีนา",
    "text": "ได้ค่ะ แล้วฉันจะใส่วันที่ตรวจไว้ด้วย จะได้รู้ว่าข้อมูลเก่าแค่ไหน"
  },
  {
    "id": "E5-12",
    "speaker": "ลูน่า",
    "text": "ฉันจะวาดทางอ้อมเพิ่ม ให้เห็นคู่กับป้ายเดิม"
  },
  {
    "id": "E5-13",
    "speaker": "มีนา",
    "text": "ขอเช็กอีกทีนะคะ ป้ายยังอยู่ที่เดิม ข้างป้ายมีคำเตือน และรอบนี้กลับทางอ้อมได้"
  },
  {
    "id": "E5-14",
    "speaker": "ผู้เล่น",
    "text": "ตามนั้นเลย"
  },
  {
    "id": "E5-15",
    "speaker": "มีนา",
    "text": "งั้นยืนยันรายงานตรงนี้ได้เลยค่ะ ฉันจะใช้ข้อมูลนี้แก้ใบใหม่"
  },
  {
    "id": "E5-16",
    "speaker": "มีนา",
    "text": "แก้แล้วค่ะ ต่อไปคนที่รับรายงานจะได้อ่านคำเตือนครบ"
  },
  {
    "id": "E5-17",
    "speaker": "ไค",
    "text": "งั้นดีเลย คนต่อไปจะได้ไม่เดินตามฉัน"
  },
  {
    "id": "E5-18",
    "speaker": "ลูน่า",
    "text": "เขาก็เดินตามรายงานสิ"
  },
  {
    "id": "E5-19",
    "speaker": "ไค",
    "text": "ใช่ แต่ฉันหมายถึง… เอาเป็นว่าไม่ต้องอ้อมแบบงง ๆ แล้ว"
  },
  {
    "id": "E5-20",
    "speaker": "มีนา",
    "text": "ขอบคุณทั้งสามคนนะคะ ฉันจะลงชื่อคนตรวจไว้ในรายงานฉบับนี้"
  },
  {
    "id": "E5-21",
    "speaker": "ลูน่า",
    "text": "ยังมีอีกอย่าง ตรงขอบสมุดมีคนเขียนต่อไว้ด้วย"
  },
  {
    "id": "E5-22",
    "speaker": "ผู้เล่น",
    "text": "เขียนว่าอะไร"
  },
  {
    "id": "E5-23",
    "speaker": "ลูน่า",
    "text": "“กลับมาตรวจแล้ว” หมึกดูใหม่กว่าส่วนอื่น ฉันยังไม่รู้ว่าใครเขียน"
  },
  {
    "id": "E5-24",
    "speaker": "มีนา",
    "text": "งั้นจดแยกไว้ก่อนค่ะ ในรายงานทางกลับใช้เฉพาะเรื่องที่เราตรวจแล้ว"
  },
  {
    "id": "E6-01",
    "speaker": "มีนา",
    "text": "รายงานฉบับใหม่พร้อมแล้วค่ะ ช่วยตรวจจุดท้ายทางที่มีกอบลินก่อน แล้วกลับมาดูด้วยกันนะคะ"
  },
  {
    "id": "E6-02",
    "speaker": "ผู้เล่น",
    "text": "ใส่ชื่อฉันไว้ด้วยเหรอ"
  },
  {
    "id": "E6-03",
    "speaker": "มีนา",
    "text": "ค่ะ คุณเป็นคนออกไปตรวจมาเองนี่"
  },
  {
    "id": "E6-04",
    "speaker": "ไค",
    "text": "ฉันขอลงชื่อด้วยได้ไหม ตรงคนที่หลงทางคนแรกก็ได้"
  },
  {
    "id": "E6-05",
    "speaker": "ลูน่า",
    "text": "งั้นเผื่อที่ให้ฉันด้วย คนที่อ่านแผนที่กลับหัว"
  },
  {
    "id": "E6-06",
    "speaker": "มีนา",
    "text": "จะให้เขียนแบบนั้นจริง ๆ เหรอคะ"
  },
  {
    "id": "E6-07",
    "speaker": "ไค",
    "text": "ไม่เอาก็ได้ครับ เขียนแค่ว่าช่วยตรวจทางก็พอ"
  },
  {
    "id": "E6-08",
    "speaker": "ผู้เล่น",
    "text": "ตอนรับเควสแรกยังไม่คิดเลยว่าจะได้มานั่งแก้แผนที่"
  },
  {
    "id": "E6-09",
    "speaker": "มีนา",
    "text": "ฉันก็ไม่คิดว่าจะลืมตรวจข้อความข้างล่างเหมือนกันค่ะ"
  },
  {
    "id": "E6-10",
    "speaker": "มีนา",
    "text": "อ่านแล้วตรงกับที่เห็นไหมคะ ถ้าตรง กดยืนยันรายงานได้เลย"
  },
  {
    "id": "E6-11",
    "speaker": "มีนา",
    "text": "บันทึกเรียบร้อยแล้วค่ะ"
  },
  {
    "id": "E6-12",
    "speaker": "มีนา",
    "text": "ตอนรับเควสแรก ตรงนี้มีแค่ชื่อคุณ ตอนนี้มีเรื่องที่คนอื่นใช้ต่อได้แล้วนะคะ"
  },
  {
    "id": "E6-13",
    "speaker": "ผู้เล่น",
    "text": "เดี๋ยวออกไปดูมาอีก"
  },
  {
    "id": "E6-14",
    "speaker": "มีนา",
    "text": "ได้ค่ะ แล้วกลับมาเล่าให้ฟังด้วยนะ"
  },
  {
    "id": "E6-15",
    "speaker": "นาเดีย",
    "text": "มีนาบอกว่าได้คนช่วยแก้รายงานแล้ว ฝีมือเรานี่เอง"
  },
  {
    "id": "E6-16",
    "speaker": "ผู้เล่น",
    "text": "ทีแรกแค่ออกไปล่าสไลม์น่ะ"
  },
  {
    "id": "E6-17",
    "speaker": "นาเดีย",
    "text": "แล้วก็กลับมามองเห็นอะไรเพิ่มสินะ"
  },
  {
    "id": "E6-18",
    "speaker": "ผู้เล่น",
    "text": "คราวนี้อย่างน้อยก็จำทางกลับได้แล้ว"
  },
  {
    "id": "E6-19",
    "speaker": "นาเดีย",
    "text": "ดีเลย ครูจะได้ไม่ต้องออกไปตาม"
  },
  {
    "id": "E6-20",
    "speaker": "นาเดีย",
    "text": "เรื่องสายอาชีพ อยากลองดูหรือยัง"
  },
  {
    "id": "E6-21",
    "speaker": "ผู้เล่น",
    "text": "ขอรู้ก่อนว่าแต่ละสายเป็นยังไง"
  },
  {
    "id": "E6-22",
    "speaker": "นาเดีย",
    "text": "ได้สิ มาดูสายที่เลือกได้ตอนนี้กัน"
  },
  {
    "id": "E6-23",
    "speaker": "นาเดีย",
    "text": "ยังมีเงื่อนไขที่ต้องฝึกให้ครบอีกหน่อย ลองดูตรงนี้นะ พร้อมเมื่อไหร่ค่อยมาหาครู"
  },
  {
    "id": "E6-24",
    "speaker": "นาเดีย",
    "text": "ไม่ต้องรีบเลือกเพราะใครหรอก ลองดูว่าเราชอบสู้แบบไหน"
  },
  {
    "id": "E6-25",
    "speaker": "ลูน่า",
    "text": "จำคำว่า “กลับมาตรวจแล้ว” ในสมุดได้ไหม ฉันยังติดใจอยู่"
  },
  {
    "id": "E6-26",
    "speaker": "ผู้เล่น",
    "text": "คนเขียนอาจยังอยู่แถวนี้ก็ได้"
  },
  {
    "id": "E6-27",
    "speaker": "ลูน่า",
    "text": "ถ้าเจอเซนอีก ลองถามดูได้ไหม เขาเหมือนจะสนใจรอยเขียนพวกนี้เหมือนกัน"
  },
  {
    "id": "E6-28",
    "speaker": "ผู้เล่น",
    "text": "สมุดที่กิลด์ก็มีคนเขียนเพิ่ม นายรู้ไหมว่าใคร"
  },
  {
    "id": "E6-29",
    "speaker": "เซน",
    "text": "ยังมีคนเขียนต่ออยู่งั้นเหรอ"
  },
  {
    "id": "E6-30",
    "speaker": "ผู้เล่น",
    "text": "ถ้าจะตามหา ควรเริ่มตรงไหน"
  },
  {
    "id": "E6-31",
    "speaker": "เซน",
    "text": "คราวหน้าอย่าดูแค่ทางไป"
  },
  {
    "id": "R1-01",
    "speaker": "มีนา",
    "text": "พร้อมรับเควสเมื่อไหร่ แวะมาคุยกับฉันได้เลยค่ะ"
  },
  {
    "id": "R1-02",
    "speaker": "มีนา",
    "text": "ไปที่ประตูทิศเหนือเพื่อออกล่ากันค่ะ"
  },
  {
    "id": "R1-03",
    "speaker": "มีนา",
    "text": "พริมขายยาอยู่ที่ตลาดกลางค่ะ มองหาหมวกสีม่วงนะคะ"
  },
  {
    "id": "R1-04",
    "speaker": "พริม",
    "text": "จะเอาเพิ่มอีกกี่ขวดดีจ๊ะ"
  },
  {
    "id": "R1-05",
    "speaker": "มีนา",
    "text": "ทุ่งใบอ่อนออกทางประตูทิศเหนือค่ะ"
  },
  {
    "id": "R1-06",
    "speaker": "ระบบ",
    "text": "เก็บเยลลี่สไลม์ในทุ่งใบอ่อน"
  },
  {
    "id": "R1-07",
    "speaker": "โทบี้",
    "text": "ส่วนที่ขายไป ผมจดไว้แล้วครับ จะขายเพิ่มอีกไหม"
  },
  {
    "id": "R1-08",
    "speaker": "มีนา",
    "text": "งานพร้อมส่งแล้วค่ะ กดส่งเควสได้เลยนะคะ"
  },
  {
    "id": "R1-09",
    "speaker": "มีนา",
    "text": "วันนี้ไปเจออะไรมาอีกบ้างคะ ฉันเหลาดินสอรอแล้ว"
  },
  {
    "id": "R2-01",
    "speaker": "มีนา",
    "text": "ถ้าวันนี้จะออกทุ่ง มีงานล่าเห็ดปุ๊กปิ๊กอยู่นะคะ"
  },
  {
    "id": "R2-02",
    "speaker": "มีนา",
    "text": "ยังเหลืองานล่าเห็ดค่ะ ดูยอดที่ต้องทำได้ในภารกิจนะคะ"
  },
  {
    "id": "R2-03",
    "speaker": "ไค",
    "text": "กำลังจะไปหามีนาใช่ไหม ฉันมีเรื่องทางลัดอยากเล่า"
  },
  {
    "id": "R2-04",
    "speaker": "มีนา",
    "text": "พร้อมแล้วมาส่งรายงานที่ฉันได้เลยค่ะ"
  },
  {
    "id": "R2-05",
    "speaker": "ไค",
    "text": "คราวนี้ฉันจะจำทั้งทางไปกับทางกลับเลย"
  },
  {
    "id": "R3-01",
    "speaker": "ลูน่า",
    "text": "ถ้าจะออกทุ่งอีก ช่วยงานกระต่ายแล้วแวะดูป้ายให้หน่อยได้ไหม"
  },
  {
    "id": "R3-02",
    "speaker": "ลูน่า",
    "text": "ดูยอดกระต่ายในภารกิจได้เลยนะ แล้วอย่าลืมไปตรวจป้ายข้างทางกลับด้วย"
  },
  {
    "id": "R3-03",
    "speaker": "ระบบ",
    "text": "กลับไปรายงานลูน่าที่กิลด์"
  },
  {
    "id": "R3-04",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้วเหรอ ขอดูสิ่งที่จดไว้อีกทีนะ"
  },
  {
    "id": "R3-05",
    "speaker": "ลูน่า",
    "text": "วันนี้ทำเครื่องหมายด้านบนสมุดไว้แล้ว จะได้ไม่หมุนใหม่ทุกรอบ"
  },
  {
    "id": "R4-01",
    "speaker": "มีนา",
    "text": "ถ้าจะไปล่าปู ช่วยดูทางกลับให้อีกรอบได้ไหมคะ"
  },
  {
    "id": "R4-02",
    "speaker": "มีนา",
    "text": "ลองดูแถวป้ายกับทางอ้อมให้ครบก่อนนะคะ จะได้บอกทางคนอื่นถูก"
  },
  {
    "id": "R4-03",
    "speaker": "เซน",
    "text": "อ่านด้านหลังด้วย จะได้รู้ว่าฉันพูดถึงอะไร"
  },
  {
    "id": "R4-04",
    "speaker": "มีนา",
    "text": "กลับมาแล้วเหรอคะ ฉันรอจดเรื่องทางอยู่พอดี"
  },
  {
    "id": "R4-05",
    "speaker": "เซน",
    "text": "อ่านครบสองด้านแล้วใช่ไหม"
  },
  {
    "id": "R5-01",
    "speaker": "มีนา",
    "text": "ช่วยงานด้วงลูกโอ๊กก่อนนะคะ แล้วมาดูต้นฉบับที่กิลด์ด้วยกัน"
  },
  {
    "id": "R5-02",
    "speaker": "ลูน่า",
    "text": "ดูยอดด้วงในภารกิจก่อนได้เลย พอครบแล้วมาลองอ่านบรรทัดข้างล่างในต้นฉบับด้วยกันนะ"
  },
  {
    "id": "R5-03",
    "speaker": "มีนา",
    "text": "ยืนยันข้อแก้ไขได้เลยค่ะ ฉันจะได้จัดรายงานฉบับใหม่"
  },
  {
    "id": "R5-04",
    "speaker": "ไค",
    "text": "วันนี้ถ้าใครถามทาง ฉันจะให้ดูใบใหม่แน่นอน"
  },
  {
    "id": "R6-01",
    "speaker": "มีนา",
    "text": "งานตรวจช่วงกอบลินอยู่ในภารกิจค่ะ ทำครบแล้วกลับมาดูรายงานฉบับใหม่ด้วยกันนะคะ"
  },
  {
    "id": "R6-02",
    "speaker": "มีนา",
    "text": "ดูเป้าหมายในภารกิจก่อนได้ค่ะ ทำครบแล้วกลับมาดูรายงานด้วยกัน"
  },
  {
    "id": "R6-03",
    "speaker": "มีนา",
    "text": "ใครมารับรายงานตอนนี้ ก็ได้อ่านเรื่องที่คุณช่วยตรวจแล้วค่ะ"
  },
  {
    "id": "R6-04",
    "speaker": "นาเดีย",
    "text": "ออกไปลองมาแล้วเป็นไง ชอบสู้แบบไหนมากที่สุด"
  },
  {
    "id": "R6-05",
    "speaker": "เซน",
    "text": "กลับเมืองทางนี้ เดินดูทางด้วยล่ะ"
  },
  {
    "id": "R6-06",
    "speaker": "เซน",
    "text": "เห็นอะไรเพิ่มเมื่อไหร่ ค่อยเอามาเล่า"
  },
  {
    "id": "E7-01",
    "speaker": "มีนา",
    "text": "รายงานทางกลับที่ช่วยกันแก้ อ่านรู้เรื่องแล้วนะ แต่ตรงทางเข้าป่ายังมีเครื่องหมายที่เราไม่ได้จดไว้"
  },
  {
    "id": "E7-02",
    "speaker": "ผู้เล่น",
    "text": "ให้ไปดูเครื่องหมายนั้นใช่ไหม"
  },
  {
    "id": "E7-03",
    "speaker": "มีนา",
    "text": "ใช่ ช่วยจัดการเกาลัดหนามสิบตัวแถวนั้น แล้วดูรอยบากบนป้ายให้หน่อย ไม่ต้องเก็บของอะไรเพิ่ม"
  },
  {
    "id": "E7-04",
    "speaker": "มีนา",
    "text": "ถ้าพร้อม รับงานได้เลย ถ้ายาใกล้หมดก็แวะร้านพริมก่อนนะ"
  },
  {
    "id": "E7-05",
    "speaker": "ระบบ",
    "text": "รอยบากสามขีดอยู่ด้านที่หันกลับไปทางทุ่ง ไม่ใช่ด้านที่หันเข้าป่า"
  },
  {
    "id": "E7-06",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เห็นรอยบนป้ายไหม"
  },
  {
    "id": "E7-07",
    "speaker": "ผู้เล่น",
    "text": "เห็นครับ รอยมันอยู่ด้านที่คนเดินกลับจะมองเห็นพอดี"
  },
  {
    "id": "E7-08",
    "speaker": "มีนา",
    "text": "ฉันจดไว้แล้ว รอยนี้น่าจะใช้บอกทางกลับเหมือนกัน"
  },
  {
    "id": "E7-09",
    "speaker": "มีนา",
    "text": "ไคเคยเล่าเรื่องรอยคล้าย ๆ กันที่ดงเบิร์ช ลองเอาเรื่องนี้ไปถามเขาต่อสิ"
  },
  {
    "id": "E8-01",
    "speaker": "ไค",
    "text": "มีนาให้มาถามเรื่องรอยบากใช่ไหม ฉันเคยเห็นตรงดงเบิร์ช แต่ตอนนั้นมัวแต่มองทางไป"
  },
  {
    "id": "E8-02",
    "speaker": "ผู้เล่น",
    "text": "รอบนี้ให้ดูทางกลับด้วยใช่ไหม"
  },
  {
    "id": "E8-03",
    "speaker": "ไค",
    "text": "ใช่เลย จัดการแตนปีกยาวสิบห้าตัว แล้วดูต้นเบิร์ชข้างทางหน่อย มองจากพื้นก็พอ ไม่ต้องตามมันเข้าไปกลางฝูง"
  },
  {
    "id": "E8-04",
    "speaker": "ไค",
    "text": "ฉันจะรอฟังตรงนี้ ไม่ต้องรีบวิ่งกลับมาเจ็บ ๆ นะ"
  },
  {
    "id": "E8-05",
    "speaker": "ระบบ",
    "text": "รอยบนต้นเบิร์ชต่อกับเครื่องหมายชายป่า เมื่อมองย้อนกลับจะเห็นลูกศรชี้เข้าทางเดิน"
  },
  {
    "id": "E8-06",
    "speaker": "ไค",
    "text": "เป็นไง รอยที่ฉันจำได้มีจริงไหม"
  },
  {
    "id": "E8-07",
    "speaker": "ผู้เล่น",
    "text": "มีครับ พอมองย้อนกลับ มันต่อกับรอยที่ชายป่าพอดี"
  },
  {
    "id": "E8-08",
    "speaker": "ไค",
    "text": "งั้นฉันไม่ได้จำต้นไม้ผิดทุกต้นสินะ เดี๋ยวจดให้ชัดกว่านี้"
  },
  {
    "id": "E8-09",
    "speaker": "ไค",
    "text": "รอยถัดไปชี้ไปทางตลิ่ง ลูน่ามีรูปเก่าของแถวนั้นอยู่ ลองไปเทียบกับเธอดู"
  },
  {
    "id": "E9-01",
    "speaker": "ลูน่า",
    "text": "รูปในสมุดบอกว่ามีทางข้ามตรงตลิ่ง แต่รูปนี้เก่ามาก ฉันไม่อยากให้ใครเดินตามแล้วติดอยู่กลางทาง"
  },
  {
    "id": "E9-02",
    "speaker": "ผู้เล่น",
    "text": "จะให้ดูว่าตอนนี้ยังข้ามได้ไหม"
  },
  {
    "id": "E9-03",
    "speaker": "ลูน่า",
    "text": "ดูจากฝั่งก็พอ จัดการปลาครีบค้ำยี่สิบตัวแถวนั้น แล้วดูแนวหินกับเครื่องหมายข้างทาง ไม่ต้องลงน้ำ"
  },
  {
    "id": "E9-04",
    "speaker": "ลูน่า",
    "text": "รับงานแล้วค่อยไปนะ ถ้าทางถูกบังให้จำจุดไว้ ไม่ต้องฝืนผ่าน"
  },
  {
    "id": "E9-05",
    "speaker": "ระบบ",
    "text": "แนวหินในรูปหายไปบางส่วน รอยใหม่บนฝั่งชี้ให้เลียบตลิ่ง"
  },
  {
    "id": "E9-06",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ของจริงยังเหมือนในรูปไหม"
  },
  {
    "id": "E9-07",
    "speaker": "ผู้เล่น",
    "text": "ไม่เหมือนครับ แนวหินบางช่วงหายไป แต่มีรอยใหม่บอกให้เลียบฝั่ง"
  },
  {
    "id": "E9-08",
    "speaker": "ลูน่า",
    "text": "ดีที่เราไปดู ฉันจะขีดทางข้ามเก่าออก แล้วใส่คำเตือนให้ชัด"
  },
  {
    "id": "E9-09",
    "speaker": "ลูน่า",
    "text": "ทางเลียบฝั่งไปถึงโคนตอไม้ยักษ์ มีนาอยากรู้ว่ารอยนั้นต่อไปทางไหน"
  },
  {
    "id": "E10-01",
    "speaker": "มีนา",
    "text": "ลูน่าเอาทางเลียบฝั่งมาเพิ่มในรายงานแล้ว เหลือช่วงตอไม้ที่ยังต่อกันไม่ติด"
  },
  {
    "id": "E10-02",
    "speaker": "ผู้เล่น",
    "text": "มีอะไรบังเครื่องหมายอยู่เหรอ"
  },
  {
    "id": "E10-03",
    "speaker": "มีนา",
    "text": "อาจเป็นขอนไม้ที่ล้มลง ช่วยจัดการหนอนขอนไม้สิบตัว แล้วดูด้านหลังขอนจากทางที่เดินถึงได้ ไม่ต้องย้ายหรือทำลายขอน"
  },
  {
    "id": "E10-04",
    "speaker": "มีนา",
    "text": "ถ้าพร้อมก็กดรับได้เลย ดูจังหวะมอนก่อนเข้าไปใกล้นะ"
  },
  {
    "id": "E10-05",
    "speaker": "ระบบ",
    "text": "ด้านหลังขอนไม้มีรอยบากเล็ก ๆ มองเห็นได้จากทางที่เดินกลับมา"
  },
  {
    "id": "E10-06",
    "speaker": "มีนา",
    "text": "เจอรอยที่ตามหาไหม"
  },
  {
    "id": "E10-07",
    "speaker": "ผู้เล่น",
    "text": "เจอครับ มันซ่อนอยู่ด้านหลังขอน พอหันกลับถึงมองเห็น"
  },
  {
    "id": "E10-08",
    "speaker": "มีนา",
    "text": "เหมือนคนทำรอยคิดเผื่อคนที่เดินย้อนกลับมาเลยนะ ฉันจะลงตำแหน่งไว้"
  },
  {
    "id": "E10-09",
    "speaker": "มีนา",
    "text": "ไคเจอแนวหินก่อนบันไดป่า เราน่าจะลองเทียบสองจุดนี้ต่อ"
  },
  {
    "id": "E11-01",
    "speaker": "ไค",
    "text": "ฉันไปไล่ดูในสมุดมาแล้ว มีโขดหินก่อนบันไดที่ยังไม่มีใครจดด้านหลังไว้"
  },
  {
    "id": "E11-02",
    "speaker": "ผู้เล่น",
    "text": "คิดว่ามีเครื่องหมายอีกอันเหรอ"
  },
  {
    "id": "E11-03",
    "speaker": "ไค",
    "text": "น่าจะมี ช่วยจัดการตัวนิ่มเกล็ดหินสิบตัว แล้วดูโขดหินก่อนบันไดก็พอ ยังไม่ต้องขึ้นไปพื้นที่อื่น"
  },
  {
    "id": "E11-04",
    "speaker": "ไค",
    "text": "ค่อย ๆ ไปนะ ทางแคบก็อย่าเข้าไปยืนกลางกลุ่ม"
  },
  {
    "id": "E11-05",
    "speaker": "ระบบ",
    "text": "รอยบนโขดหินหันไปทางตีนบันไดและทางกลับ ไม่ได้ชวนให้เดินขึ้นไปต่อ"
  },
  {
    "id": "E11-06",
    "speaker": "ไค",
    "text": "รอยนั้นต่อกับเส้นที่เราจดไว้ไหม"
  },
  {
    "id": "E11-07",
    "speaker": "ผู้เล่น",
    "text": "ต่อครับ ถ้ายืนด้านทางกลับจะมองเห็นชัดที่สุด"
  },
  {
    "id": "E11-08",
    "speaker": "ไค",
    "text": "งั้นคราวหน้าฉันจะเลิกดูแค่ข้างหน้าบ้างแล้ว"
  },
  {
    "id": "E11-09",
    "speaker": "ไค",
    "text": "เหลือรอยใกล้ขอนไม้ในดงเห็ดแดง ลูน่าบอกว่าถ้าได้จุดนั้น เราจะต่อแผนที่ส่วนนี้ครบ"
  },
  {
    "id": "E12-01",
    "speaker": "ลูน่า",
    "text": "เราใกล้ต่อแผนที่ครบแล้ว เหลือรอยตรงขอนไม้ในดงเห็ดแดงอีกจุด"
  },
  {
    "id": "E12-02",
    "speaker": "ผู้เล่น",
    "text": "ที่มีรากขยับนั่นใช่ไหม"
  },
  {
    "id": "E12-03",
    "speaker": "ลูน่า",
    "text": "ใช่ เขี้ยวเมเปิลอยู่แถวนั้น จัดการสิบตัวแล้วค่อยดูรอยบนขอน อย่าคิดว่ามันจบท่าแล้วทันทีนะ ดูจังหวะต่อให้ดี"
  },
  {
    "id": "E12-04",
    "speaker": "ลูน่า",
    "text": "เสร็จแล้วเอารายงานไปส่งมีนาได้เลย ไม่ต้องย้อนมาหาฉันก่อน"
  },
  {
    "id": "E12-05",
    "speaker": "ระบบ",
    "text": "รอยสุดท้ายต่อกับจุดที่บันทึกไว้ครบทั้งทางไปและทางกลับ แต่ช่องชื่อคนสำรวจยังว่างอยู่"
  },
  {
    "id": "E12-06",
    "speaker": "มีนา",
    "text": "ลูน่าฝากรายงานฉบับสุดท้ายมาด้วยใช่ไหม"
  },
  {
    "id": "E12-07",
    "speaker": "ผู้เล่น",
    "text": "ครับ คราวนี้มีทั้งเส้นทางไปกับรอยบอกทางกลับครบแล้ว"
  },
  {
    "id": "E12-08",
    "speaker": "มีนา",
    "text": "ฉันบันทึกให้แล้ว คนที่ออกตามหลังเราจะได้ไม่ต้องเดาทางจากรูปเก่าอีก"
  },
  {
    "id": "E12-09",
    "speaker": "มีนา",
    "text": "ส่วนคนที่ทำรอยพวกนี้ เรายังไม่รู้ว่าเป็นใคร เก็บสมุดหน้านี้ไว้ก่อนนะ วันหนึ่งมันอาจพาเราไปเจอเขา"
  }
] as const;
export const MAIN_QUEST_FOREST_SITES = [
  {
    "id": "forest-7",
    "key": "thorn-chestnut",
    "typeId": "hollow.thorn-chestnut.10",
    "level": 10,
    "mapId": "hollowwood-01",
    "x": 6752.654657436669,
    "y": 1783.9005403334752
  },
  {
    "id": "forest-8",
    "key": "longwing-hornet",
    "typeId": "hollow.longwing-hornet.11",
    "level": 11,
    "mapId": "hollowwood-01",
    "x": 5560,
    "y": 1021
  },
  {
    "id": "forest-9",
    "key": "bank-finskip",
    "typeId": "hollow.bank-finskip.12",
    "level": 12,
    "mapId": "hollowwood-01",
    "x": 1902,
    "y": 750
  },
  {
    "id": "forest-10",
    "key": "log-grub",
    "typeId": "hollow.log-grub.13",
    "level": 13,
    "mapId": "hollowwood-01",
    "x": 2910,
    "y": 1936
  },
  {
    "id": "forest-11",
    "key": "slate-pangolin",
    "typeId": "hollow.slate-pangolin.14",
    "level": 14,
    "mapId": "hollowwood-01",
    "x": 4150,
    "y": 3286
  },
  {
    "id": "forest-12",
    "key": "maple-fang",
    "typeId": "hollow.maple-fang.15",
    "level": 15,
    "mapId": "hollowwood-01",
    "x": 1740,
    "y": 3271
  }
] as const;
export const MAIN_QUEST_FOREST_POINTS = {
  "forest-mark-07": {
    "id": "forest-mark-07",
    "mapId": "hollowwood-01",
    "x": 6752,
    "y": 1792,
    "label": "รอยบากบนป้ายชายป่า"
  },
  "forest-mark-08": {
    "id": "forest-mark-08",
    "mapId": "hollowwood-01",
    "x": 5568,
    "y": 1024,
    "label": "รอยบากบนต้นเบิร์ชข้างทาง"
  },
  "forest-mark-09": {
    "id": "forest-mark-09",
    "mapId": "hollowwood-01",
    "x": 1920,
    "y": 736,
    "label": "แนวหินและรอยบากบนฝั่งตลิ่ง"
  },
  "forest-mark-10": {
    "id": "forest-mark-10",
    "mapId": "hollowwood-01",
    "x": 2912,
    "y": 1952,
    "label": "ด้านหลังขอนไม้ใกล้ตอไม้ยักษ์"
  },
  "forest-mark-11": {
    "id": "forest-mark-11",
    "mapId": "hollowwood-01",
    "x": 4160,
    "y": 3296,
    "label": "เครื่องหมายบนโขดหินก่อนบันได"
  },
  "forest-mark-12": {
    "id": "forest-mark-12",
    "mapId": "hollowwood-01",
    "x": 1728,
    "y": 3264,
    "label": "รอยสุดท้ายบนขอนไม้ดงเห็ดแดง"
  }
} as const;
export const MAIN_QUEST_SITES = [
  {
    "id": "m1",
    "key": "leaf-slime",
    "level": 1,
    "x": 5330,
    "y": 3670
  },
  {
    "id": "m2",
    "key": "puffcap",
    "level": 2,
    "x": 5760,
    "y": 3380
  },
  {
    "id": "m3",
    "key": "sprout-bun",
    "level": 3,
    "x": 4940,
    "y": 3180
  },
  {
    "id": "m4",
    "key": "pebble-crab",
    "level": 4,
    "x": 4540,
    "y": 3340
  },
  {
    "id": "m5",
    "key": "acorn-beetle",
    "level": 6,
    "x": 3510,
    "y": 2700
  },
  {
    "id": "m6",
    "key": "rookie-goblin",
    "level": 8,
    "x": 2360,
    "y": 2860
  },
  {
    "id": "m7",
    "key": "leaf-slime",
    "level": 2,
    "x": 5230,
    "y": 3310
  },
  {
    "id": "m8",
    "key": "leaf-slime",
    "level": 3,
    "x": 4910,
    "y": 3540
  },
  {
    "id": "m9",
    "key": "leaf-slime",
    "level": 4,
    "x": 4650,
    "y": 3020
  },
  {
    "id": "m10",
    "key": "puffcap",
    "level": 3,
    "x": 5450,
    "y": 3000
  },
  {
    "id": "m11",
    "key": "puffcap",
    "level": 4,
    "x": 4850,
    "y": 2760
  },
  {
    "id": "m12",
    "key": "puffcap",
    "level": 5,
    "x": 4790,
    "y": 2560
  },
  {
    "id": "m13",
    "key": "sprout-bun",
    "level": 4,
    "x": 4650,
    "y": 3460
  },
  {
    "id": "m14",
    "key": "sprout-bun",
    "level": 5,
    "x": 3940,
    "y": 3780
  },
  {
    "id": "m15",
    "key": "sprout-bun",
    "level": 6,
    "x": 3500,
    "y": 2970
  },
  {
    "id": "m16",
    "key": "pebble-crab",
    "level": 5,
    "x": 3980,
    "y": 3250
  },
  {
    "id": "m17",
    "key": "pebble-crab",
    "level": 6,
    "x": 4130,
    "y": 2770
  },
  {
    "id": "m18",
    "key": "pebble-crab",
    "level": 7,
    "x": 4070,
    "y": 1850
  },
  {
    "id": "m19",
    "key": "pebble-crab",
    "level": 8,
    "x": 4420,
    "y": 1480
  },
  {
    "id": "m20",
    "key": "acorn-beetle",
    "level": 7,
    "x": 2990,
    "y": 2660
  },
  {
    "id": "m21",
    "key": "acorn-beetle",
    "level": 8,
    "x": 2590,
    "y": 2160
  },
  {
    "id": "m22",
    "key": "acorn-beetle",
    "level": 9,
    "x": 2130,
    "y": 1890
  },
  {
    "id": "m23",
    "key": "acorn-beetle",
    "level": 10,
    "x": 1720,
    "y": 2350
  },
  {
    "id": "m24",
    "key": "rookie-goblin",
    "level": 9,
    "x": 1850,
    "y": 3000
  },
  {
    "id": "m25",
    "key": "rookie-goblin",
    "level": 10,
    "x": 1520,
    "y": 2670
  },
  {
    "id": "m26",
    "key": "rookie-goblin",
    "level": 11,
    "x": 1210,
    "y": 2420
  },
  {
    "id": "m27",
    "key": "rookie-goblin",
    "level": 12,
    "x": 895,
    "y": 1830
  },
  {
    "id": "m28",
    "key": "leaf-slime",
    "level": 1,
    "x": 5490,
    "y": 3500
  },
  {
    "id": "m29",
    "key": "leaf-slime",
    "level": 1,
    "x": 5810,
    "y": 3760
  },
  {
    "id": "m30",
    "key": "leaf-slime",
    "level": 2,
    "x": 5940,
    "y": 3550
  },
  {
    "id": "m31",
    "key": "puffcap",
    "level": 3,
    "x": 5630,
    "y": 3140
  },
  {
    "id": "m32",
    "key": "acorn-beetle",
    "level": 7,
    "x": 2880,
    "y": 2330
  }
] as const;
const clerk=NPC_BY_ID.get("guild-clerk")!;
export const MAIN_QUEST_POINTS:Record<string,MainQuestPoint>={
 ...MAIN_QUEST_FOREST_POINTS,
 mina:{id:"mina",mapId:"town-01",x:clerk.x,y:clerk.y,label:"มีนา · เจ้าหน้าที่กิลด์"},
 luna:{id:"luna",mapId:"town-01",x:clerk.x-90,y:clerk.y,label:"ลูน่า"},
 "kai-return":{id:"kai-return",mapId:"town-01",x:clerk.x+90,y:clerk.y,label:"ไค"},
 "old-sign-front":{id:"old-sign-front",mapId:"meadow-01",x:5050,y:3700,label:"ป้ายเก่า"},
 "old-sign-back":{id:"old-sign-back",mapId:"meadow-01",x:5050,y:3700,label:"ด้านหลังป้าย"},
 "return-route-observation":{id:"return-route-observation",mapId:"meadow-01",x:4276,y:2922,label:"ทางอ้อม"},
 "guild-original-report":{id:"guild-original-report",mapId:"town-01",x:clerk.x,y:clerk.y,label:"ต้นฉบับรายงาน"},
 "guild-revised-report":{id:"guild-revised-report",mapId:"town-01",x:clerk.x,y:clerk.y,label:"รายงานฉบับใหม่"}
};
export function mainQuestPoint(ref:string){const p=MAIN_QUEST_POINTS[ref];if(!p)throw new Error("Unknown quest point "+ref);return p}
