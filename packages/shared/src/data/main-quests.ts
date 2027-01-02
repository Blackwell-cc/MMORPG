// Generated integration catalogue from approved G10.29 data. Server is authoritative.
import { NPC_BY_ID } from "./npcs.ts";
import { placed } from "./survey-places.ts";
export const MAIN_QUEST_STATE = "mainQuest";
export const MAIN_QUEST_ACTION = "mainQuestAction";
export const MAIN_QUEST_RESULT = "mainQuestResult";
/** (แชมป์ 17 ธ.ค.) ระยะ (px) จากจุดเควสที่รับ ส่ง หรือสำรวจได้ · เซิร์ฟเวอร์ตัดสินด้วยค่านี้ หน้าจอใช้ค่าเดียวกันแสดงปุ่ม */
export const MAIN_QUEST_REACH = 140;
export interface MainQuestPoint { id:string;mapId:string;x:number;y:number;label:string }
export interface MainQuestRoute { marker?: { point: MainQuestPoint; kind: "accept" | "report" }; lane:string;questId:string;title:string;mapName:string;category:string;status:"locked"|"available"|"active"|"ready"|"complete";minLevel:number;maxLevel:number;trackable:boolean }
export interface MainQuestView {
 forgePreparation?:{ore:number;common:number;coins:number;gear:boolean;reviewExisting:boolean};
 lane?:string;category?:string;routes?:MainQuestRoute[];completedQuestIds?:string[];
 questId:string;episode:number;title:string;status:"locked"|"available"|"active"|"ready"|"complete";
 objective?:{key:string;label:string;progress:number;goal:number;target:MainQuestPoint};
 /** (G10.86) ตอนถัดไปของเควสหลักรับได้ที่เลเวลนี้ (เลเวลยังไม่ถึง) */
 nextStory?:{title:string;level:number};
 npc:MainQuestPoint;dialogue:Array<{speaker:string;text:string}>;canAccept:boolean;canSubmit:boolean;
}
export interface MainQuestAction {requestId:string;questId:string;action:"accept"|"interact"|"submit"|"track";objectiveKey?:string}
export interface MainQuestResult {requestId:string;ok:boolean;reason?:string;completedDialogue?:Array<{speaker:string;text:string}>}
export const MAIN_QUEST_GOALS: Readonly<Record<string, number>> = {
  "episode02.monsterGoal": 5,
  "episode03.monsterGoal": 5,
  "episode04.monsterGoal": 6,
  "episode05.monsterGoal": 5,
  "episode06.monsterGoal": 3,
  "episode07.monsterGoal": 15,
  "episode08.monsterGoal": 20,
  "episode09.monsterGoal": 20,
  "episode10.monsterGoal": 25,
  "episode11.monsterGoal": 25,
  "episode12.monsterGoal": 30,
  "episode13.monsterGoal": 18,
  "episode14.monsterGoal": 23,
  "episode15.monsterGoal": 23,
  "episode16.monsterGoal": 28,
  "episode17.monsterGoal": 28,
  "episode18.monsterGoal": 33,
  "episode19.monsterGoal": 21,
  "episode20.monsterGoal": 26,
  "episode21.monsterGoal": 26,
  "episode22.monsterGoal": 31,
  "episode23.monsterGoal": 31,
  "episode24.monsterGoal": 36,
  "episode25.monsterGoal": 24,
  "episode26.monsterGoal": 29,
  "episode27.monsterGoal": 29,
  "episode28.monsterGoal": 34,
  "episode29.monsterGoal": 34,
  "episode30.monsterGoal": 39,
  "episode31.monsterGoal": 27,
  "episode32.monsterGoal": 32,
  "episode33.monsterGoal": 32,
  "episode34.monsterGoal": 37,
  "episode35.monsterGoal": 37,
  "episode36.monsterGoal": 42,
  "episode37.monsterGoal": 30,
  "episode38.monsterGoal": 35,
  "episode39.monsterGoal": 35,
  "episode40.monsterGoal": 40,
  "episode41.monsterGoal": 40,
  "episode42.monsterGoal": 45,
  "regional.crystal-cavern-01.1.goal": 20,
  "regional.crystal-cavern-01.2.goal": 25,
  "regional.crystal-cavern-01.3.goal": 30,
  "regional.pollen-bells-01.1.goal": 20,
  "regional.pollen-bells-01.2.goal": 25,
  "regional.pollen-bells-01.3.goal": 30,
  "regional.wind-rise-01.1.goal": 20,
  "regional.wind-rise-01.2.goal": 25,
  "regional.wind-rise-01.3.goal": 30,
  "regional.bell-pines-01.1.goal": 20,
  "regional.bell-pines-01.2.goal": 25,
  "regional.bell-pines-01.3.goal": 30,
  "regional.moon-mirror-01.1.goal": 20,
  "regional.moon-mirror-01.2.goal": 25,
  "regional.moon-mirror-01.3.goal": 30,
  "regional.plum-ridge-01.1.goal": 20,
  "regional.plum-ridge-01.2.goal": 25,
  "regional.plum-ridge-01.3.goal": 30,
  "regional.sun-ruins-01.1.goal": 20,
  "regional.sun-ruins-01.2.goal": 25,
  "regional.sun-ruins-01.3.goal": 30,
  "regional.wildwood-01.1.goal": 20,
  "regional.wildwood-01.2.goal": 25,
  "regional.wildwood-01.3.goal": 30,
  "regional.thunder-plateau-01.1.goal": 20,
  "regional.thunder-plateau-01.2.goal": 25,
  "regional.thunder-plateau-01.3.goal": 30,
  "regional.embercliff-flats-01.1.goal": 20,
  "regional.embercliff-flats-01.2.goal": 25,
  "regional.embercliff-flats-01.3.goal": 30,
  "regional.ironwhorl-quarry-01.1.goal": 20,
  "regional.ironwhorl-quarry-01.2.goal": 25,
  "regional.ironwhorl-quarry-01.3.goal": 30,
  "regional.spirit-wreck-01.1.goal": 20,
  "regional.spirit-wreck-01.2.goal": 25,
  "regional.spirit-wreck-01.3.goal": 30,
  "regional.frostglass-basin-01.1.goal": 20,
  "regional.frostglass-basin-01.2.goal": 25,
  "regional.frostglass-basin-01.3.goal": 30,
  "regional.shadowveil-pavilion-01.1.goal": 20,
  "regional.shadowveil-pavilion-01.2.goal": 25,
  "regional.shadowveil-pavilion-01.3.goal": 30,
  "regional.jadecrag-valley-01.1.goal": 20,
  "regional.jadecrag-valley-01.2.goal": 25,
  "regional.jadecrag-valley-01.3.goal": 30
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
          "quantity": 5,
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
          "quantity": 5,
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
          "quantity": 6,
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
          "quantity": 5,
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
          "quantity": 3,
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
      "unlock": null,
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
    "mapName": "ป่าโพรงไม้",
    "about": "มีนาให้ล่าเกาลัดหนาม Lv 10–12 ที่ป่าโพรงไม้ แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      10,
      12
    ],
    "prerequisites": [
      "main-return-06"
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
          "mapId": "hollowwood-01",
          "typeId": "hollow.thorn-chestnut.10",
          "typeIds": [
            "hollow.thorn-chestnut.10",
            "hollow.thorn-chestnut.11",
            "hollow.thorn-chestnut.12"
          ],
          "monsterDataKey": "thorn-chestnut",
          "minLevel": 10,
          "maxLevel": 12,
          "quantity": 15,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode07.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-7",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C07-01",
      "C07-02",
      "C07-03"
    ],
    "readyCues": [
      "C07-05",
      "C07-06"
    ],
    "completedCues": [
      "C07-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C07-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-08",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 1650,
      "jobExperience": 825,
      "coins": 65,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-07"
    ]
  },
  {
    "id": "main-return-08",
    "episode": 8,
    "title": "เสียงปีกเหนือดงเบิร์ช",
    "mapName": "ป่าโพรงไม้",
    "about": "ไคให้ล่าแตนปีกยาว Lv 11–13 ที่ป่าโพรงไม้ แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      11,
      13
    ],
    "prerequisites": [
      "main-return-07"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "hollowwood-01",
          "typeId": "hollow.longwing-hornet.11",
          "typeIds": [
            "hollow.longwing-hornet.11",
            "hollow.longwing-hornet.12",
            "hollow.longwing-hornet.13"
          ],
          "monsterDataKey": "longwing-hornet",
          "minLevel": 11,
          "maxLevel": 13,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode08.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-8",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C08-01",
      "C08-02",
      "C08-03"
    ],
    "readyCues": [
      "C08-05",
      "C08-06"
    ],
    "completedCues": [
      "C08-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C08-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-09",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 1900,
      "jobExperience": 950,
      "coins": 75,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-08"
    ]
  },
  {
    "id": "main-return-09",
    "episode": 9,
    "title": "ทางข้ามริมตลิ่ง",
    "mapName": "ป่าโพรงไม้",
    "about": "ลูน่าให้ล่าปลาครีบค้ำ Lv 12–14 ที่ป่าโพรงไม้ แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      12,
      14
    ],
    "prerequisites": [
      "main-return-08"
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
          "mapId": "hollowwood-01",
          "typeId": "hollow.bank-finskip.12",
          "typeIds": [
            "hollow.bank-finskip.12",
            "hollow.bank-finskip.13",
            "hollow.bank-finskip.14"
          ],
          "monsterDataKey": "bank-finskip",
          "minLevel": 12,
          "maxLevel": 14,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode09.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-9",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C09-01",
      "C09-02",
      "C09-03"
    ],
    "readyCues": [
      "C09-05",
      "C09-06"
    ],
    "completedCues": [
      "C09-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C09-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-10",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 2100,
      "jobExperience": 1050,
      "coins": 85,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-09"
    ]
  },
  {
    "id": "main-return-10",
    "episode": 10,
    "title": "เสียงใต้ขอนไม้",
    "mapName": "ป่าโพรงไม้",
    "about": "มีนาให้ล่าหนอนขอนไม้ Lv 13–15 ที่ป่าโพรงไม้ แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      13,
      15
    ],
    "prerequisites": [
      "main-return-09"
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
          "mapId": "hollowwood-01",
          "typeId": "hollow.log-grub.13",
          "typeIds": [
            "hollow.log-grub.13",
            "hollow.log-grub.14",
            "hollow.log-grub.15"
          ],
          "monsterDataKey": "log-grub",
          "minLevel": 13,
          "maxLevel": 15,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode10.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-10",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C10-01",
      "C10-02",
      "C10-03"
    ],
    "readyCues": [
      "C10-05",
      "C10-06"
    ],
    "completedCues": [
      "C10-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C10-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-11",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 2450,
      "jobExperience": 1225,
      "coins": 95,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-10"
    ]
  },
  {
    "id": "main-return-11",
    "episode": 11,
    "title": "ก่อนขึ้นบันไดป่า",
    "mapName": "ป่าโพรงไม้",
    "about": "ไคให้ล่าตัวนิ่มเกล็ดหิน Lv 14–16 ที่ป่าโพรงไม้ แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      14,
      16
    ],
    "prerequisites": [
      "main-return-10"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "hollowwood-01",
          "typeId": "hollow.slate-pangolin.14",
          "typeIds": [
            "hollow.slate-pangolin.14",
            "hollow.slate-pangolin.15",
            "hollow.slate-pangolin.16"
          ],
          "monsterDataKey": "slate-pangolin",
          "minLevel": 14,
          "maxLevel": 16,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode11.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-11",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C11-01",
      "C11-02",
      "C11-03"
    ],
    "readyCues": [
      "C11-05",
      "C11-06"
    ],
    "completedCues": [
      "C11-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C11-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-12",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 2750,
      "jobExperience": 1375,
      "coins": 105,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-11"
    ]
  },
  {
    "id": "main-return-12",
    "episode": 12,
    "title": "รากที่งับซ้ำ",
    "mapName": "ป่าโพรงไม้",
    "about": "ลูน่าให้ล่าเขี้ยวเมเปิล Lv 15–17 ที่ป่าโพรงไม้ แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      15,
      17
    ],
    "prerequisites": [
      "main-return-11"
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
          "mapId": "hollowwood-01",
          "typeId": "hollow.maple-fang.15",
          "typeIds": [
            "hollow.maple-fang.15",
            "hollow.maple-fang.16",
            "hollow.maple-fang.17"
          ],
          "monsterDataKey": "maple-fang",
          "minLevel": 15,
          "maxLevel": 17,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode12.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-12",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C12-01",
      "C12-02",
      "C12-03"
    ],
    "readyCues": [
      "C12-05",
      "C12-06"
    ],
    "completedCues": [
      "C12-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C12-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-13",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 3150,
      "jobExperience": 1575,
      "coins": 115,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-s",
          "qty": 2
        },
        {
          "itemTypeId": "service.bag-expansion",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-12"
    ]
  },
  {
    "id": "main-return-13",
    "episode": 13,
    "title": "ผลไม้ข้างทางขึ้น",
    "mapName": "บันไดป่า",
    "about": "มีนาให้ล่าแพร์เขี้ยวซ่อน Lv 16–18 ที่บันไดป่า แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      16,
      18
    ],
    "prerequisites": [
      "main-return-12"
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
          "mapId": "forest-stairs-01",
          "typeId": "hollow.stairs-hidden-pear.16",
          "typeIds": [
            "hollow.stairs-hidden-pear.16",
            "hollow.stairs-hidden-pear.17",
            "hollow.stairs-hidden-pear.18"
          ],
          "monsterDataKey": "stairs-hidden-pear",
          "minLevel": 16,
          "maxLevel": 18,
          "quantity": 18,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode13.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-13",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C13-01",
      "C13-02",
      "C13-03"
    ],
    "readyCues": [
      "C13-05",
      "C13-06"
    ],
    "completedCues": [
      "C13-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C13-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-14",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 3950,
      "jobExperience": 1975,
      "coins": 125,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-13"
    ]
  },
  {
    "id": "main-return-14",
    "episode": 14,
    "title": "รอยหางบนขั้นหิน",
    "mapName": "บันไดป่า",
    "about": "ไคให้ล่าชะมดหางปล้อง Lv 17–18 ที่บันไดป่า แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      17,
      18
    ],
    "prerequisites": [
      "main-return-13"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "forest-stairs-01",
          "typeId": "hollow.stairs-ringtail-civet.17",
          "typeIds": [
            "hollow.stairs-ringtail-civet.17",
            "hollow.stairs-ringtail-civet.18"
          ],
          "monsterDataKey": "stairs-ringtail-civet",
          "minLevel": 17,
          "maxLevel": 18,
          "quantity": 23,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode14.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-14",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C14-01",
      "C14-02",
      "C14-03"
    ],
    "readyCues": [
      "C14-05",
      "C14-06"
    ],
    "completedCues": [
      "C14-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C14-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-15",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 4300,
      "jobExperience": 2150,
      "coins": 135,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-14"
    ]
  },
  {
    "id": "main-return-15",
    "episode": 15,
    "title": "ลำธารข้างบันได",
    "mapName": "บันไดป่า",
    "about": "ลูน่าให้ล่าอสรพิษครีบคลื่น Lv 18–19 ที่บันไดป่า แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      18,
      19
    ],
    "prerequisites": [
      "main-return-14"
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
          "mapId": "forest-stairs-01",
          "typeId": "hollow.stairs-wavefin-viper.18",
          "typeIds": [
            "hollow.stairs-wavefin-viper.18",
            "hollow.stairs-wavefin-viper.19"
          ],
          "monsterDataKey": "stairs-wavefin-viper",
          "minLevel": 18,
          "maxLevel": 19,
          "quantity": 23,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode15.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-15",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C15-01",
      "C15-02",
      "C15-03"
    ],
    "readyCues": [
      "C15-05",
      "C15-06"
    ],
    "completedCues": [
      "C15-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C15-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-16",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 4500,
      "jobExperience": 2250,
      "coins": 145,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-15"
    ]
  },
  {
    "id": "main-return-16",
    "episode": 16,
    "title": "เถ้าร้อนใต้ต้นสน",
    "mapName": "บันไดป่า",
    "about": "มีนาให้ล่ากระรอกสนไฟ Lv 19–20 ที่บันไดป่า แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      19,
      20
    ],
    "prerequisites": [
      "main-return-15"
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
          "mapId": "forest-stairs-01",
          "typeId": "hollow.stairs-ember-squirrel.19",
          "typeIds": [
            "hollow.stairs-ember-squirrel.19",
            "hollow.stairs-ember-squirrel.20"
          ],
          "monsterDataKey": "stairs-ember-squirrel",
          "minLevel": 19,
          "maxLevel": 20,
          "quantity": 28,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode16.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-16",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C16-01",
      "C16-02",
      "C16-03"
    ],
    "readyCues": [
      "C16-05",
      "C16-06"
    ],
    "completedCues": [
      "C16-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C16-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-17",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 4850,
      "jobExperience": 2425,
      "coins": 155,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-16"
    ]
  },
  {
    "id": "main-return-17",
    "episode": 17,
    "title": "เงาปีกเหนือทางแคบ",
    "mapName": "บันไดป่า",
    "about": "ไคให้ล่าเหยี่ยวปีกวายุ Lv 20 ที่บันไดป่า แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      20,
      20
    ],
    "prerequisites": [
      "main-return-16"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "forest-stairs-01",
          "typeId": "hollow.stairs-gale-hawk.20",
          "typeIds": [
            "hollow.stairs-gale-hawk.20"
          ],
          "monsterDataKey": "stairs-gale-hawk",
          "minLevel": 20,
          "maxLevel": 20,
          "quantity": 28,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode17.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-17",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C17-01",
      "C17-02",
      "C17-03"
    ],
    "readyCues": [
      "C17-05",
      "C17-06"
    ],
    "completedCues": [
      "C17-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C17-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-18",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 5350,
      "jobExperience": 2675,
      "coins": 165,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-17"
    ]
  },
  {
    "id": "main-return-18",
    "episode": 18,
    "title": "ทางขึ้นที่เปิดอีกครั้ง",
    "mapName": "บันไดป่า",
    "about": "ลูน่าให้ล่าแกะเขาสุริยัน Lv 21 ที่บันไดป่า แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      21,
      21
    ],
    "prerequisites": [
      "main-return-17"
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
          "mapId": "forest-stairs-01",
          "typeId": "hollow.stairs-sunhorn-ram.21",
          "typeIds": [
            "hollow.stairs-sunhorn-ram.21"
          ],
          "monsterDataKey": "stairs-sunhorn-ram",
          "minLevel": 21,
          "maxLevel": 21,
          "quantity": 33,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode18.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-18",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C18-01",
      "C18-02",
      "C18-03"
    ],
    "readyCues": [
      "C18-05",
      "C18-06"
    ],
    "completedCues": [
      "C18-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C18-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-19",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 6250,
      "jobExperience": 3125,
      "coins": 175,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-18"
    ]
  },
  {
    "id": "main-return-19",
    "episode": 19,
    "title": "เคียวขาวข้างหอคอย",
    "mapName": "หอคอย",
    "about": "มีนาให้ล่าตั๊กแตนเคียวดอกขาว Lv 21–22 ที่หอคอย แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      21,
      22
    ],
    "prerequisites": [
      "main-return-18"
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
          "mapId": "watchtower-01",
          "typeId": "hollow.tower-blossom-mantis.21",
          "typeIds": [
            "hollow.tower-blossom-mantis.21",
            "hollow.tower-blossom-mantis.22"
          ],
          "monsterDataKey": "tower-blossom-mantis",
          "minLevel": 21,
          "maxLevel": 22,
          "quantity": 21,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode19.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-19",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C19-01",
      "C19-02",
      "C19-03"
    ],
    "readyCues": [
      "C19-05",
      "C19-06"
    ],
    "completedCues": [
      "C19-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C19-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-20",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 6300,
      "jobExperience": 3150,
      "coins": 185,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-19"
    ]
  },
  {
    "id": "main-return-20",
    "episode": 20,
    "title": "เสียงจากบ่อหิน",
    "mapName": "หอคอย",
    "about": "ไคให้ล่าคางคกบ่อหิน Lv 23 ที่หอคอย แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      23,
      23
    ],
    "prerequisites": [
      "main-return-19"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "watchtower-01",
          "typeId": "hollow.tower-cistern-toad.23",
          "typeIds": [
            "hollow.tower-cistern-toad.23"
          ],
          "monsterDataKey": "tower-cistern-toad",
          "minLevel": 23,
          "maxLevel": 23,
          "quantity": 26,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode20.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-20",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C20-01",
      "C20-02",
      "C20-03"
    ],
    "readyCues": [
      "C20-05",
      "C20-06"
    ],
    "completedCues": [
      "C20-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C20-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-21",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 8150,
      "jobExperience": 4075,
      "coins": 195,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-20"
    ]
  },
  {
    "id": "main-return-21",
    "episode": 21,
    "title": "ธงที่ขยับกลางคืน",
    "mapName": "หอคอย",
    "about": "ลูน่าให้ล่าค้างคาวปีกธง Lv 23–24 ที่หอคอย แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      23,
      24
    ],
    "prerequisites": [
      "main-return-20"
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
          "mapId": "watchtower-01",
          "typeId": "hollow.tower-pennant-bat.23",
          "typeIds": [
            "hollow.tower-pennant-bat.23",
            "hollow.tower-pennant-bat.24"
          ],
          "monsterDataKey": "tower-pennant-bat",
          "minLevel": 23,
          "maxLevel": 24,
          "quantity": 26,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode21.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-21",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C21-01",
      "C21-02",
      "C21-03"
    ],
    "readyCues": [
      "C21-05",
      "C21-06"
    ],
    "completedCues": [
      "C21-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C21-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-22",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 8200,
      "jobExperience": 4100,
      "coins": 205,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-21"
    ]
  },
  {
    "id": "main-return-22",
    "episode": 22,
    "title": "หลังคาที่ไม่เงียบ",
    "mapName": "หอคอย",
    "about": "มีนาให้ล่าตุ่นเกราะกระเบื้อง Lv 24–25 ที่หอคอย แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      24,
      25
    ],
    "prerequisites": [
      "main-return-21"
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
          "mapId": "watchtower-01",
          "typeId": "hollow.tower-roof-mole.24",
          "typeIds": [
            "hollow.tower-roof-mole.24",
            "hollow.tower-roof-mole.25"
          ],
          "monsterDataKey": "tower-roof-mole",
          "minLevel": 24,
          "maxLevel": 25,
          "quantity": 31,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode22.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-22",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C22-01",
      "C22-02",
      "C22-03"
    ],
    "readyCues": [
      "C22-05",
      "C22-06"
    ],
    "completedCues": [
      "C22-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C22-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-23",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 9100,
      "jobExperience": 4550,
      "coins": 215,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-22"
    ]
  },
  {
    "id": "main-return-23",
    "episode": 23,
    "title": "เกี่ยวรวงริมกำแพง",
    "mapName": "หอคอย",
    "about": "ไคให้ล่าหุ่นฟางเคียวรวง Lv 25 ที่หอคอย แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      25,
      25
    ],
    "prerequisites": [
      "main-return-22"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "watchtower-01",
          "typeId": "hollow.tower-sheaf-reaper.25",
          "typeIds": [
            "hollow.tower-sheaf-reaper.25"
          ],
          "monsterDataKey": "tower-sheaf-reaper",
          "minLevel": 25,
          "maxLevel": 25,
          "quantity": 31,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode23.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-23",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C23-01",
      "C23-02",
      "C23-03"
    ],
    "readyCues": [
      "C23-05",
      "C23-06"
    ],
    "completedCues": [
      "C23-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C23-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-24",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 9800,
      "jobExperience": 4900,
      "coins": 225,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-23"
    ]
  },
  {
    "id": "main-return-24",
    "episode": 24,
    "title": "ไฟที่หน้าทางออก",
    "mapName": "หอคอย",
    "about": "ลูน่าให้ล่าหมูป่าแผงเพลิง Lv 26 ที่หอคอย แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      26,
      26
    ],
    "prerequisites": [
      "main-return-23"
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
          "mapId": "watchtower-01",
          "typeId": "hollow.tower-hearth-boar.26",
          "typeIds": [
            "hollow.tower-hearth-boar.26"
          ],
          "monsterDataKey": "tower-hearth-boar",
          "minLevel": 26,
          "maxLevel": 26,
          "quantity": 36,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode24.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-24",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C24-01",
      "C24-02",
      "C24-03"
    ],
    "readyCues": [
      "C24-05",
      "C24-06"
    ],
    "completedCues": [
      "C24-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C24-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-25",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 10500,
      "jobExperience": 5250,
      "coins": 235,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-24"
    ]
  },
  {
    "id": "main-return-25",
    "episode": 25,
    "title": "เสบียงที่หายไป",
    "mapName": "ค่ายกระโจม",
    "about": "มีนาให้ล่าหนูฉกเสบียง Lv 26–28 ที่ค่ายกระโจม แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      26,
      28
    ],
    "prerequisites": [
      "main-return-24"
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
          "mapId": "caravan-camp-01",
          "typeId": "hollow.camp-provision-rat.26",
          "typeIds": [
            "hollow.camp-provision-rat.26",
            "hollow.camp-provision-rat.27",
            "hollow.camp-provision-rat.28"
          ],
          "monsterDataKey": "camp-provision-rat",
          "minLevel": 26,
          "maxLevel": 28,
          "quantity": 24,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode25.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-25",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C25-01",
      "C25-02",
      "C25-03"
    ],
    "readyCues": [
      "C25-05",
      "C25-06"
    ],
    "completedCues": [
      "C25-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C25-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-26",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 10550,
      "jobExperience": 5275,
      "coins": 245,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-25"
    ]
  },
  {
    "id": "main-return-26",
    "episode": 26,
    "title": "หมัดคลื่นข้างค่าย",
    "mapName": "ค่ายกระโจม",
    "about": "ไคให้ล่าภูตหมัดคลื่น Lv 27–28 ที่ค่ายกระโจม แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      27,
      28
    ],
    "prerequisites": [
      "main-return-25"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "caravan-camp-01",
          "typeId": "hollow.camp-undertow.27",
          "typeIds": [
            "hollow.camp-undertow.27",
            "hollow.camp-undertow.28"
          ],
          "monsterDataKey": "camp-undertow",
          "minLevel": 27,
          "maxLevel": 28,
          "quantity": 29,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode26.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-26",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C26-01",
      "C26-02",
      "C26-03"
    ],
    "readyCues": [
      "C26-05",
      "C26-06"
    ],
    "completedCues": [
      "C26-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C26-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-27",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 11300,
      "jobExperience": 5650,
      "coins": 255,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-26"
    ]
  },
  {
    "id": "main-return-27",
    "episode": 27,
    "title": "ดอกไม้ริมทางเกวียน",
    "mapName": "ค่ายกระโจม",
    "about": "ลูน่าให้ล่าบุปผางับเหยื่อ Lv 28–29 ที่ค่ายกระโจม แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      28,
      29
    ],
    "prerequisites": [
      "main-return-26"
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
          "mapId": "caravan-camp-01",
          "typeId": "hollow.camp-pollen-maw.28",
          "typeIds": [
            "hollow.camp-pollen-maw.28",
            "hollow.camp-pollen-maw.29"
          ],
          "monsterDataKey": "camp-pollen-maw",
          "minLevel": 28,
          "maxLevel": 29,
          "quantity": 29,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode27.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-27",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C27-01",
      "C27-02",
      "C27-03"
    ],
    "readyCues": [
      "C27-05",
      "C27-06"
    ],
    "completedCues": [
      "C27-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C27-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-28",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 12050,
      "jobExperience": 6025,
      "coins": 265,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-27"
    ]
  },
  {
    "id": "main-return-28",
    "episode": 28,
    "title": "ถ่านที่ยังไม่ดับ",
    "mapName": "ค่ายกระโจม",
    "about": "มีนาให้ล่าหม้อเขมือบถ่าน Lv 29–30 ที่ค่ายกระโจม แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      29,
      30
    ],
    "prerequisites": [
      "main-return-27"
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
          "mapId": "caravan-camp-01",
          "typeId": "hollow.camp-coal-pot.29",
          "typeIds": [
            "hollow.camp-coal-pot.29",
            "hollow.camp-coal-pot.30"
          ],
          "monsterDataKey": "camp-coal-pot",
          "minLevel": 29,
          "maxLevel": 30,
          "quantity": 34,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode28.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-28",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C28-01",
      "C28-02",
      "C28-03"
    ],
    "readyCues": [
      "C28-05",
      "C28-06"
    ],
    "completedCues": [
      "C28-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C28-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-29",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 12900,
      "jobExperience": 6450,
      "coins": 275,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-28"
    ]
  },
  {
    "id": "main-return-29",
    "episode": 29,
    "title": "ล้อที่ออกนอกทาง",
    "mapName": "ค่ายกระโจม",
    "about": "ไคให้ล่ากงล้อวายุ Lv 30–31 ที่ค่ายกระโจม แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      30,
      31
    ],
    "prerequisites": [
      "main-return-28"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "caravan-camp-01",
          "typeId": "hollow.camp-gale-wheel.30",
          "typeIds": [
            "hollow.camp-gale-wheel.30",
            "hollow.camp-gale-wheel.31"
          ],
          "monsterDataKey": "camp-gale-wheel",
          "minLevel": 30,
          "maxLevel": 31,
          "quantity": 34,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode29.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-29",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C29-01",
      "C29-02",
      "C29-03"
    ],
    "readyCues": [
      "C29-05",
      "C29-06"
    ],
    "completedCues": [
      "C29-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C29-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-30",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 13750,
      "jobExperience": 6875,
      "coins": 285,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-29"
    ]
  },
  {
    "id": "main-return-30",
    "episode": 30,
    "title": "คืนทางให้ขบวนเกวียน",
    "mapName": "ค่ายกระโจม",
    "about": "ลูน่าให้ล่ากระทิงผาแดง Lv 31–32 ที่ค่ายกระโจม แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      31,
      32
    ],
    "prerequisites": [
      "main-return-29"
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
          "mapId": "caravan-camp-01",
          "typeId": "hollow.camp-red-bluff-bison.31",
          "typeIds": [
            "hollow.camp-red-bluff-bison.31",
            "hollow.camp-red-bluff-bison.32"
          ],
          "monsterDataKey": "camp-red-bluff-bison",
          "minLevel": 31,
          "maxLevel": 32,
          "quantity": 39,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode30.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-30",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C30-01",
      "C30-02",
      "C30-03"
    ],
    "readyCues": [
      "C30-05",
      "C30-06"
    ],
    "completedCues": [
      "C30-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C30-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-31",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 14600,
      "jobExperience": 7300,
      "coins": 295,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-30"
    ]
  },
  {
    "id": "main-return-31",
    "episode": 31,
    "title": "กระสอบที่ขยับเอง",
    "mapName": "กังหันกลางผา",
    "about": "มีนาให้ล่ากระสอบงับแป้ง Lv 31–33 ที่กังหันกลางผา แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      31,
      33
    ],
    "prerequisites": [
      "main-return-30"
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
          "mapId": "windmill-bluff-01",
          "typeId": "hollow.mill-flour-mimic.31",
          "typeIds": [
            "hollow.mill-flour-mimic.31",
            "hollow.mill-flour-mimic.32",
            "hollow.mill-flour-mimic.33"
          ],
          "monsterDataKey": "mill-flour-mimic",
          "minLevel": 31,
          "maxLevel": 33,
          "quantity": 27,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode31.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-31",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C31-01",
      "C31-02",
      "C31-03"
    ],
    "readyCues": [
      "C31-05",
      "C31-06"
    ],
    "completedCues": [
      "C31-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C31-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-32",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 14650,
      "jobExperience": 7325,
      "coins": 305,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-31"
    ]
  },
  {
    "id": "main-return-32",
    "episode": 32,
    "title": "รอยเท้าบนผาหิน",
    "mapName": "กังหันกลางผา",
    "about": "ไคให้ล่าตุ๊กแกหางผา Lv 32–33 ที่กังหันกลางผา แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      32,
      33
    ],
    "prerequisites": [
      "main-return-31"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "windmill-bluff-01",
          "typeId": "hollow.mill-shale-gecko.32",
          "typeIds": [
            "hollow.mill-shale-gecko.32",
            "hollow.mill-shale-gecko.33"
          ],
          "monsterDataKey": "mill-shale-gecko",
          "minLevel": 32,
          "maxLevel": 33,
          "quantity": 32,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode32.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-32",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C32-01",
      "C32-02",
      "C32-03"
    ],
    "readyCues": [
      "C32-05",
      "C32-06"
    ],
    "completedCues": [
      "C32-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C32-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-33",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 15400,
      "jobExperience": 7700,
      "coins": 315,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-32"
    ]
  },
  {
    "id": "main-return-33",
    "episode": 33,
    "title": "ก้ามเมเปิลริมทาง",
    "mapName": "กังหันกลางผา",
    "about": "ลูน่าให้ล่าแมงป่องก้ามเมเปิล Lv 33 ที่กังหันกลางผา แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      33,
      33
    ],
    "prerequisites": [
      "main-return-32"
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
          "mapId": "windmill-bluff-01",
          "typeId": "hollow.mill-samara-scorpion.33",
          "typeIds": [
            "hollow.mill-samara-scorpion.33"
          ],
          "monsterDataKey": "mill-samara-scorpion",
          "minLevel": 33,
          "maxLevel": 33,
          "quantity": 32,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode33.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-33",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C33-01",
      "C33-02",
      "C33-03"
    ],
    "readyCues": [
      "C33-05",
      "C33-06"
    ],
    "completedCues": [
      "C33-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C33-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-34",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 16450,
      "jobExperience": 8225,
      "coins": 325,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-33"
    ]
  },
  {
    "id": "main-return-34",
    "episode": 34,
    "title": "เงาว่าวเหนือหน้าผา",
    "mapName": "กังหันกลางผา",
    "about": "มีนาให้ล่ากระเบนว่าว Lv 34–35 ที่กังหันกลางผา แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      34,
      35
    ],
    "prerequisites": [
      "main-return-33"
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
          "mapId": "windmill-bluff-01",
          "typeId": "hollow.mill-wind-kite.34",
          "typeIds": [
            "hollow.mill-wind-kite.34",
            "hollow.mill-wind-kite.35"
          ],
          "monsterDataKey": "mill-wind-kite",
          "minLevel": 34,
          "maxLevel": 35,
          "quantity": 37,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode34.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-34",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C34-01",
      "C34-02",
      "C34-03"
    ],
    "readyCues": [
      "C34-05",
      "C34-06"
    ],
    "completedCues": [
      "C34-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C34-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-35",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 17500,
      "jobExperience": 8750,
      "coins": 335,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-34"
    ]
  },
  {
    "id": "main-return-35",
    "episode": 35,
    "title": "หมอกที่เคลื่อนเข้ามา",
    "mapName": "กังหันกลางผา",
    "about": "ไคให้ล่าแมวป่าหยาดหมอก Lv 35–36 ที่กังหันกลางผา แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      35,
      36
    ],
    "prerequisites": [
      "main-return-34"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "windmill-bluff-01",
          "typeId": "hollow.mill-dew-lynx.35",
          "typeIds": [
            "hollow.mill-dew-lynx.35",
            "hollow.mill-dew-lynx.36"
          ],
          "monsterDataKey": "mill-dew-lynx",
          "minLevel": 35,
          "maxLevel": 36,
          "quantity": 37,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode35.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-35",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C35-01",
      "C35-02",
      "C35-03"
    ],
    "readyCues": [
      "C35-05",
      "C35-06"
    ],
    "completedCues": [
      "C35-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C35-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-36",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 18650,
      "jobExperience": 9325,
      "coins": 345,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-35"
    ]
  },
  {
    "id": "main-return-36",
    "episode": 36,
    "title": "เสียงหมัดจากกังหัน",
    "mapName": "กังหันกลางผา",
    "about": "ลูน่าให้ล่าหุ่นกังหันหมัดไม้ Lv 36–37 ที่กังหันกลางผา แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      36,
      37
    ],
    "prerequisites": [
      "main-return-35"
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
          "mapId": "windmill-bluff-01",
          "typeId": "hollow.mill-mill-fist.36",
          "typeIds": [
            "hollow.mill-mill-fist.36",
            "hollow.mill-mill-fist.37"
          ],
          "monsterDataKey": "mill-mill-fist",
          "minLevel": 36,
          "maxLevel": 37,
          "quantity": 42,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode36.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-36",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C36-01",
      "C36-02",
      "C36-03"
    ],
    "readyCues": [
      "C36-05",
      "C36-06"
    ],
    "completedCues": [
      "C36-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C36-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-37",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 19750,
      "jobExperience": 9875,
      "coins": 355,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-36"
    ]
  },
  {
    "id": "main-return-37",
    "episode": 37,
    "title": "แสงโคมใต้รากไม้",
    "mapName": "ป่ารากอำพัน",
    "about": "มีนาให้ล่าแมงกะพรุนโคมปลา Lv 36–38 ที่ป่ารากอำพัน แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      36,
      38
    ],
    "prerequisites": [
      "main-return-36"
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
          "mapId": "amber-root-01",
          "typeId": "hollow.grove-goldfish-bell.36",
          "typeIds": [
            "hollow.grove-goldfish-bell.36",
            "hollow.grove-goldfish-bell.37",
            "hollow.grove-goldfish-bell.38"
          ],
          "monsterDataKey": "grove-goldfish-bell",
          "minLevel": 36,
          "maxLevel": 38,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode37.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-37",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C37-01",
      "C37-02",
      "C37-03"
    ],
    "readyCues": [
      "C37-05",
      "C37-06"
    ],
    "completedCues": [
      "C37-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C37-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-38",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 19800,
      "jobExperience": 9900,
      "coins": 365,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-37"
    ]
  },
  {
    "id": "main-return-38",
    "episode": 38,
    "title": "ช่องผาที่งับปิด",
    "mapName": "ป่ารากอำพัน",
    "about": "ไคให้ล่าผางับตาอำพัน Lv 37–38 ที่ป่ารากอำพัน แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      37,
      38
    ],
    "prerequisites": [
      "main-return-37"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "amber-root-01",
          "typeId": "hollow.grove-amber-cleft.37",
          "typeIds": [
            "hollow.grove-amber-cleft.37",
            "hollow.grove-amber-cleft.38"
          ],
          "monsterDataKey": "grove-amber-cleft",
          "minLevel": 37,
          "maxLevel": 38,
          "quantity": 35,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode38.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-38",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C38-01",
      "C38-02",
      "C38-03"
    ],
    "readyCues": [
      "C38-05",
      "C38-06"
    ],
    "completedCues": [
      "C38-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C38-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-39",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 20750,
      "jobExperience": 10375,
      "coins": 375,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-38"
    ]
  },
  {
    "id": "main-return-39",
    "episode": 39,
    "title": "เสียงเลื่อยในดงไม้",
    "mapName": "ป่ารากอำพัน",
    "about": "ลูน่าให้ล่าโจรหน้าตอ Lv 38–39 ที่ป่ารากอำพัน แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      38,
      39
    ],
    "prerequisites": [
      "main-return-38"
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
          "mapId": "amber-root-01",
          "typeId": "hollow.grove-timber-sawyer.38",
          "typeIds": [
            "hollow.grove-timber-sawyer.38",
            "hollow.grove-timber-sawyer.39"
          ],
          "monsterDataKey": "grove-timber-sawyer",
          "minLevel": 38,
          "maxLevel": 39,
          "quantity": 35,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode39.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-39",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C39-01",
      "C39-02",
      "C39-03"
    ],
    "readyCues": [
      "C39-05",
      "C39-06"
    ],
    "completedCues": [
      "C39-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C39-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-40",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 21700,
      "jobExperience": 10850,
      "coins": 385,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-39"
    ]
  },
  {
    "id": "main-return-40",
    "episode": 40,
    "title": "ทำนองข้างต้นเบิร์ช",
    "mapName": "ป่ารากอำพัน",
    "about": "มีนาให้ล่าภูตขลุ่ยเบิร์ช Lv 39–40 ที่ป่ารากอำพัน แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      39,
      40
    ],
    "prerequisites": [
      "main-return-39"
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
          "mapId": "amber-root-01",
          "typeId": "hollow.grove-birch-whistler.39",
          "typeIds": [
            "hollow.grove-birch-whistler.39",
            "hollow.grove-birch-whistler.40"
          ],
          "monsterDataKey": "grove-birch-whistler",
          "minLevel": 39,
          "maxLevel": 40,
          "quantity": 40,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode40.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-40",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C40-01",
      "C40-02",
      "C40-03"
    ],
    "readyCues": [
      "C40-05",
      "C40-06"
    ],
    "completedCues": [
      "C40-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C40-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-41",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 22700,
      "jobExperience": 11350,
      "coins": 395,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-40"
    ]
  },
  {
    "id": "main-return-41",
    "episode": 41,
    "title": "รอยเพลิงบนทางเก่า",
    "mapName": "ป่ารากอำพัน",
    "about": "ไคให้ล่ากวางศิลาเขาเพลิง Lv 40–41 ที่ป่ารากอำพัน แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      40,
      41
    ],
    "prerequisites": [
      "main-return-40"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "amber-root-01",
          "typeId": "hollow.grove-cinder-stag.40",
          "typeIds": [
            "hollow.grove-cinder-stag.40",
            "hollow.grove-cinder-stag.41"
          ],
          "monsterDataKey": "grove-cinder-stag",
          "minLevel": 40,
          "maxLevel": 41,
          "quantity": 40,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode41.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-41",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C41-01",
      "C41-02",
      "C41-03"
    ],
    "readyCues": [
      "C41-05",
      "C41-06"
    ],
    "completedCues": [
      "C41-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C41-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "main-return-42",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 23700,
      "jobExperience": 11850,
      "coins": 405,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-41"
    ]
  },
  {
    "id": "main-return-42",
    "episode": 42,
    "title": "รายงานครบเส้นทาง",
    "mapName": "ป่ารากอำพัน",
    "about": "ลูน่าให้ล่าภูตรากหัวใจอำพัน Lv 41–42 ที่ป่ารากอำพัน แล้วสำรวจจุดล่า",
    "recommendedLevel": [
      41,
      42
    ],
    "prerequisites": [
      "main-return-41"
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
          "mapId": "amber-root-01",
          "typeId": "hollow.grove-heartroot-wraith.41",
          "typeIds": [
            "hollow.grove-heartroot-wraith.41",
            "hollow.grove-heartroot-wraith.42"
          ],
          "monsterDataKey": "grove-heartroot-wraith",
          "minLevel": 41,
          "maxLevel": 42,
          "quantity": 45,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "episode42.monsterGoal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "continuation-inspect-42",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "acceptCues": [
      "C42-01",
      "C42-02",
      "C42-03"
    ],
    "readyCues": [
      "C42-05",
      "C42-06"
    ],
    "completedCues": [
      "C42-07"
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "C42-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "reward": {
      "kind": "configured",
      "experience": 24800,
      "jobExperience": 12400,
      "coins": 415,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    },
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "main-return-42"
    ]
  },
  {
    "id": "regional-crystal-cavern-01-01",
    "episode": 43,
    "lane": "crystal-cavern-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "ถ้ำผลึก",
    "recommendedLevel": [
      10,
      12
    ],
    "minPlayerLevel": 10,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG43-01",
      "RG43-02",
      "RG43-03"
    ],
    "readyCues": [
      "RG43-05",
      "RG43-06"
    ],
    "completedCues": [
      "RG43-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-crystal-cavern-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-crystal-cavern-01-01"
    ],
    "about": "มีนา · ถ้ำผลึก · ล่าด้วงมอสแร่ Lv10–12 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "crystal-cavern-01",
          "typeId": "hollow.cave-moss-scarab.10",
          "typeIds": [
            "hollow.cave-moss-scarab.10",
            "hollow.cave-moss-scarab.11",
            "hollow.cave-moss-scarab.12"
          ],
          "monsterDataKey": "cave-moss-scarab",
          "minLevel": 10,
          "maxLevel": 12,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.crystal-cavern-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-crystal-cavern-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG43-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 690,
      "jobExperience": 345,
      "coins": 85,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-s",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-crystal-cavern-01-02",
    "episode": 44,
    "lane": "crystal-cavern-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "ถ้ำผลึก",
    "recommendedLevel": [
      13,
      15
    ],
    "minPlayerLevel": 12,
    "prerequisites": [
      "regional-crystal-cavern-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG44-01",
      "RG44-02",
      "RG44-03"
    ],
    "readyCues": [
      "RG44-05",
      "RG44-06"
    ],
    "completedCues": [
      "RG44-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-crystal-cavern-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-crystal-cavern-01-02"
    ],
    "about": "ไค · ถ้ำผลึก · ล่าภูตโคมเหมือง Lv13–15 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "crystal-cavern-01",
          "typeId": "hollow.cave-lantern-mimic.13",
          "typeIds": [
            "hollow.cave-lantern-mimic.13",
            "hollow.cave-lantern-mimic.14",
            "hollow.cave-lantern-mimic.15"
          ],
          "monsterDataKey": "cave-lantern-mimic",
          "minLevel": 13,
          "maxLevel": 15,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.crystal-cavern-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-crystal-cavern-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG44-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 1312,
      "jobExperience": 656,
      "coins": 115,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-s",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-crystal-cavern-01-03",
    "episode": 45,
    "lane": "crystal-cavern-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "ถ้ำผลึก",
    "recommendedLevel": [
      15,
      17
    ],
    "minPlayerLevel": 14,
    "prerequisites": [
      "regional-crystal-cavern-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG45-01",
      "RG45-02",
      "RG45-03"
    ],
    "readyCues": [
      "RG45-05",
      "RG45-06"
    ],
    "completedCues": [
      "RG45-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-crystal-cavern-01-03"
    ],
    "about": "ลูน่า · ถ้ำผลึก · ล่าเมล็ดอำพันตื่น Lv15–17 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "crystal-cavern-01",
          "typeId": "hollow.cave-amber-seed.15",
          "typeIds": [
            "hollow.cave-amber-seed.15",
            "hollow.cave-amber-seed.16",
            "hollow.cave-amber-seed.17"
          ],
          "monsterDataKey": "cave-amber-seed",
          "minLevel": 15,
          "maxLevel": 17,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.crystal-cavern-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-crystal-cavern-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG45-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 2025,
      "jobExperience": 1012,
      "coins": 140,
      "items": [
        {
          "itemTypeId": "potion.hp-s",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-s",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-pollen-bells-01-01",
    "episode": 46,
    "lane": "pollen-bells-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "ทุ่งกระดิ่งเกสร",
    "recommendedLevel": [
      35,
      36
    ],
    "minPlayerLevel": 34,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG46-01",
      "RG46-02",
      "RG46-03"
    ],
    "readyCues": [
      "RG46-05",
      "RG46-06"
    ],
    "completedCues": [
      "RG46-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-pollen-bells-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-pollen-bells-01-01"
    ],
    "about": "มีนา · ทุ่งกระดิ่งเกสร · ล่ากระดิ่งเขี้ยวทอง Lv35–36 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "pollen-bells-01",
          "typeId": "hollow.pb40-clapper.35",
          "typeIds": [
            "hollow.pb40-clapper.35",
            "hollow.pb40-clapper.36"
          ],
          "monsterDataKey": "pb40-clapper",
          "minLevel": 35,
          "maxLevel": 36,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.pollen-bells-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-pollen-bells-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG46-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 7980,
      "jobExperience": 3990,
      "coins": 210,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-pollen-bells-01-02",
    "episode": 47,
    "lane": "pollen-bells-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "ทุ่งกระดิ่งเกสร",
    "recommendedLevel": [
      36,
      38
    ],
    "minPlayerLevel": 35,
    "prerequisites": [
      "regional-pollen-bells-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG47-01",
      "RG47-02",
      "RG47-03"
    ],
    "readyCues": [
      "RG47-05",
      "RG47-06"
    ],
    "completedCues": [
      "RG47-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-pollen-bells-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-pollen-bells-01-02"
    ],
    "about": "ไค · ทุ่งกระดิ่งเกสร · ล่าเคียวหมอกม่วง Lv36–38 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "pollen-bells-01",
          "typeId": "hollow.pb40-shears.36",
          "typeIds": [
            "hollow.pb40-shears.36",
            "hollow.pb40-shears.37",
            "hollow.pb40-shears.38"
          ],
          "monsterDataKey": "pb40-shears",
          "minLevel": 36,
          "maxLevel": 38,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.pollen-bells-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-pollen-bells-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG47-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 10575,
      "jobExperience": 5287,
      "coins": 230,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-pollen-bells-01-03",
    "episode": 48,
    "lane": "pollen-bells-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "ทุ่งกระดิ่งเกสร",
    "recommendedLevel": [
      38,
      39
    ],
    "minPlayerLevel": 37,
    "prerequisites": [
      "regional-pollen-bells-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG48-01",
      "RG48-02",
      "RG48-03"
    ],
    "readyCues": [
      "RG48-05",
      "RG48-06"
    ],
    "completedCues": [
      "RG48-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-pollen-bells-01-03"
    ],
    "about": "ลูน่า · ทุ่งกระดิ่งเกสร · ล่าบัวงับหยาดลวง Lv38–39 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "pollen-bells-01",
          "typeId": "hollow.pb40-lotus.38",
          "typeIds": [
            "hollow.pb40-lotus.38",
            "hollow.pb40-lotus.39"
          ],
          "monsterDataKey": "pb40-lotus",
          "minLevel": 38,
          "maxLevel": 39,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.pollen-bells-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-pollen-bells-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG48-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 13950,
      "jobExperience": 6975,
      "coins": 255,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-wind-rise-01-01",
    "episode": 49,
    "lane": "wind-rise-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "เนินรวงลม",
    "recommendedLevel": [
      36,
      38
    ],
    "minPlayerLevel": 35,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG49-01",
      "RG49-02",
      "RG49-03"
    ],
    "readyCues": [
      "RG49-05",
      "RG49-06"
    ],
    "completedCues": [
      "RG49-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-wind-rise-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-wind-rise-01-01"
    ],
    "about": "มีนา · เนินรวงลม · ล่าเมล็ดวิ่งใบพัด Lv36–38 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "wind-rise-01",
          "typeId": "hollow.wr-oat.36",
          "typeIds": [
            "hollow.wr-oat.36",
            "hollow.wr-oat.37",
            "hollow.wr-oat.38"
          ],
          "monsterDataKey": "wr-oat",
          "minLevel": 36,
          "maxLevel": 38,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.wind-rise-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-wind-rise-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG49-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 8460,
      "jobExperience": 4230,
      "coins": 215,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-wind-rise-01-02",
    "episode": 50,
    "lane": "wind-rise-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "เนินรวงลม",
    "recommendedLevel": [
      38,
      40
    ],
    "minPlayerLevel": 37,
    "prerequisites": [
      "regional-wind-rise-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG50-01",
      "RG50-02",
      "RG50-03"
    ],
    "readyCues": [
      "RG50-05",
      "RG50-06"
    ],
    "completedCues": [
      "RG50-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-wind-rise-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-wind-rise-01-02"
    ],
    "about": "ไค · เนินรวงลม · ล่าปูเข็มทิศ Lv38–40 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "wind-rise-01",
          "typeId": "hollow.wr-crab.38",
          "typeIds": [
            "hollow.wr-crab.38",
            "hollow.wr-crab.39",
            "hollow.wr-crab.40"
          ],
          "monsterDataKey": "wr-crab",
          "minLevel": 38,
          "maxLevel": 40,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.wind-rise-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-wind-rise-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG50-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 11625,
      "jobExperience": 5812,
      "coins": 240,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-wind-rise-01-03",
    "episode": 51,
    "lane": "wind-rise-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "เนินรวงลม",
    "recommendedLevel": [
      40,
      42
    ],
    "minPlayerLevel": 39,
    "prerequisites": [
      "regional-wind-rise-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG51-01",
      "RG51-02",
      "RG51-03"
    ],
    "readyCues": [
      "RG51-05",
      "RG51-06"
    ],
    "completedCues": [
      "RG51-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-wind-rise-01-03"
    ],
    "about": "ลูน่า · เนินรวงลม · ล่าแกะเขาศิลา Lv40–42 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "wind-rise-01",
          "typeId": "hollow.wr-ram.40",
          "typeIds": [
            "hollow.wr-ram.40",
            "hollow.wr-ram.41",
            "hollow.wr-ram.42"
          ],
          "monsterDataKey": "wr-ram",
          "minLevel": 40,
          "maxLevel": 42,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.wind-rise-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-wind-rise-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG51-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 15210,
      "jobExperience": 7605,
      "coins": 265,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-bell-pines-01-01",
    "episode": 52,
    "lane": "bell-pines-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "หุบสนระฆังเก่า",
    "recommendedLevel": [
      36,
      37
    ],
    "minPlayerLevel": 35,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG52-01",
      "RG52-02",
      "RG52-03"
    ],
    "readyCues": [
      "RG52-05",
      "RG52-06"
    ],
    "completedCues": [
      "RG52-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-bell-pines-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-bell-pines-01-01"
    ],
    "about": "มีนา · หุบสนระฆังเก่า · ล่าหอยเกราะลูกสน Lv36–37 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "bell-pines-01",
          "typeId": "hollow.bp-pine-snail.36",
          "typeIds": [
            "hollow.bp-pine-snail.36",
            "hollow.bp-pine-snail.37"
          ],
          "monsterDataKey": "bp-pine-snail",
          "minLevel": 36,
          "maxLevel": 37,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.bell-pines-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-bell-pines-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG52-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 8460,
      "jobExperience": 4230,
      "coins": 215,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-bell-pines-01-02",
    "episode": 53,
    "lane": "bell-pines-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "หุบสนระฆังเก่า",
    "recommendedLevel": [
      39,
      40
    ],
    "minPlayerLevel": 38,
    "prerequisites": [
      "regional-bell-pines-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG53-01",
      "RG53-02",
      "RG53-03"
    ],
    "readyCues": [
      "RG53-05",
      "RG53-06"
    ],
    "completedCues": [
      "RG53-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-bell-pines-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-bell-pines-01-02"
    ],
    "about": "ไค · หุบสนระฆังเก่า · ล่าแมงมุมยางอำพัน Lv39–40 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "bell-pines-01",
          "typeId": "hollow.bp-resin-spider.39",
          "typeIds": [
            "hollow.bp-resin-spider.39",
            "hollow.bp-resin-spider.40"
          ],
          "monsterDataKey": "bp-resin-spider",
          "minLevel": 39,
          "maxLevel": 40,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.bell-pines-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-bell-pines-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG53-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 12150,
      "jobExperience": 6075,
      "coins": 245,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-bell-pines-01-03",
    "episode": 54,
    "lane": "bell-pines-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "หุบสนระฆังเก่า",
    "recommendedLevel": [
      40,
      42
    ],
    "minPlayerLevel": 39,
    "prerequisites": [
      "regional-bell-pines-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG54-01",
      "RG54-02",
      "RG54-03"
    ],
    "readyCues": [
      "RG54-05",
      "RG54-06"
    ],
    "completedCues": [
      "RG54-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-bell-pines-01-03"
    ],
    "about": "ลูน่า · หุบสนระฆังเก่า · ล่าเต่าระฆังโบราณ Lv40–42 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "bell-pines-01",
          "typeId": "hollow.bp-bell-tortoise.40",
          "typeIds": [
            "hollow.bp-bell-tortoise.40",
            "hollow.bp-bell-tortoise.41",
            "hollow.bp-bell-tortoise.42"
          ],
          "monsterDataKey": "bp-bell-tortoise",
          "minLevel": 40,
          "maxLevel": 42,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.bell-pines-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-bell-pines-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG54-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 15210,
      "jobExperience": 7605,
      "coins": 265,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-moon-mirror-01-01",
    "episode": 55,
    "lane": "moon-mirror-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "แอ่งจันทร์สะท้อน",
    "recommendedLevel": [
      38,
      39
    ],
    "minPlayerLevel": 37,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG55-01",
      "RG55-02",
      "RG55-03"
    ],
    "readyCues": [
      "RG55-05",
      "RG55-06"
    ],
    "completedCues": [
      "RG55-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-moon-mirror-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-moon-mirror-01-01"
    ],
    "about": "มีนา · แอ่งจันทร์สะท้อน · ล่าภูตลักไฟ Lv38–39 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "moon-mirror-01",
          "typeId": "hollow.mm-ember-thief.38",
          "typeIds": [
            "hollow.mm-ember-thief.38",
            "hollow.mm-ember-thief.39"
          ],
          "monsterDataKey": "mm-ember-thief",
          "minLevel": 38,
          "maxLevel": 39,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.moon-mirror-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-moon-mirror-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG55-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 9300,
      "jobExperience": 4650,
      "coins": 225,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-moon-mirror-01-02",
    "episode": 56,
    "lane": "moon-mirror-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "แอ่งจันทร์สะท้อน",
    "recommendedLevel": [
      40,
      42
    ],
    "minPlayerLevel": 39,
    "prerequisites": [
      "regional-moon-mirror-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG56-01",
      "RG56-02",
      "RG56-03"
    ],
    "readyCues": [
      "RG56-05",
      "RG56-06"
    ],
    "completedCues": [
      "RG56-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-moon-mirror-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-moon-mirror-01-02"
    ],
    "about": "ไค · แอ่งจันทร์สะท้อน · ล่าระลอกแฝด Lv40–42 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "moon-mirror-01",
          "typeId": "hollow.mm-twin-tide.40",
          "typeIds": [
            "hollow.mm-twin-tide.40",
            "hollow.mm-twin-tide.41",
            "hollow.mm-twin-tide.42"
          ],
          "monsterDataKey": "mm-twin-tide",
          "minLevel": 40,
          "maxLevel": 42,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.moon-mirror-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-moon-mirror-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG56-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 12675,
      "jobExperience": 6337,
      "coins": 250,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-moon-mirror-01-03",
    "episode": 57,
    "lane": "moon-mirror-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "แอ่งจันทร์สะท้อน",
    "recommendedLevel": [
      44,
      46
    ],
    "minPlayerLevel": 43,
    "prerequisites": [
      "regional-moon-mirror-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG57-01",
      "RG57-02",
      "RG57-03"
    ],
    "readyCues": [
      "RG57-05",
      "RG57-06"
    ],
    "completedCues": [
      "RG57-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-moon-mirror-01-03"
    ],
    "about": "ลูน่า · แอ่งจันทร์สะท้อน · ล่าปากเหวกลืนแสง Lv44–46 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "moon-mirror-01",
          "typeId": "hollow.mm-light-maw.44",
          "typeIds": [
            "hollow.mm-light-maw.44",
            "hollow.mm-light-maw.45",
            "hollow.mm-light-maw.46"
          ],
          "monsterDataKey": "mm-light-maw",
          "minLevel": 44,
          "maxLevel": 46,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.moon-mirror-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-moon-mirror-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG57-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 18180,
      "jobExperience": 9090,
      "coins": 285,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-plum-ridge-01-01",
    "episode": 58,
    "lane": "plum-ridge-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "เนินเหมยชายสน",
    "recommendedLevel": [
      40,
      42
    ],
    "minPlayerLevel": 39,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG58-01",
      "RG58-02",
      "RG58-03"
    ],
    "readyCues": [
      "RG58-05",
      "RG58-06"
    ],
    "completedCues": [
      "RG58-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-plum-ridge-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-plum-ridge-01-01"
    ],
    "about": "มีนา · เนินเหมยชายสน · ล่าเมล็ดเหมยจอมงับ Lv40–42 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "plum-ridge-01",
          "typeId": "hollow.pr-seed.40",
          "typeIds": [
            "hollow.pr-seed.40",
            "hollow.pr-seed.41",
            "hollow.pr-seed.42"
          ],
          "monsterDataKey": "pr-seed",
          "minLevel": 40,
          "maxLevel": 42,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.plum-ridge-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-plum-ridge-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG58-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 10140,
      "jobExperience": 5070,
      "coins": 235,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-plum-ridge-01-02",
    "episode": 59,
    "lane": "plum-ridge-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "เนินเหมยชายสน",
    "recommendedLevel": [
      44,
      46
    ],
    "minPlayerLevel": 43,
    "prerequisites": [
      "regional-plum-ridge-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG59-01",
      "RG59-02",
      "RG59-03"
    ],
    "readyCues": [
      "RG59-05",
      "RG59-06"
    ],
    "completedCues": [
      "RG59-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-plum-ridge-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-plum-ridge-01-02"
    ],
    "about": "ไค · เนินเหมยชายสน · ล่าหอยทากเปลือกสน Lv44–46 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "plum-ridge-01",
          "typeId": "hollow.pr-snail.44",
          "typeIds": [
            "hollow.pr-snail.44",
            "hollow.pr-snail.45",
            "hollow.pr-snail.46"
          ],
          "monsterDataKey": "pr-snail",
          "minLevel": 44,
          "maxLevel": 46,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.plum-ridge-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-plum-ridge-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG59-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 15150,
      "jobExperience": 7575,
      "coins": 270,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-plum-ridge-01-03",
    "episode": 60,
    "lane": "plum-ridge-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "เนินเหมยชายสน",
    "recommendedLevel": [
      47,
      49
    ],
    "minPlayerLevel": 46,
    "prerequisites": [
      "regional-plum-ridge-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG60-01",
      "RG60-02",
      "RG60-03"
    ],
    "readyCues": [
      "RG60-05",
      "RG60-06"
    ],
    "completedCues": [
      "RG60-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-plum-ridge-01-03"
    ],
    "about": "ลูน่า · เนินเหมยชายสน · ล่าตอเหมยศิลา Lv47–49 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "plum-ridge-01",
          "typeId": "hollow.pr-stump.47",
          "typeIds": [
            "hollow.pr-stump.47",
            "hollow.pr-stump.48",
            "hollow.pr-stump.49"
          ],
          "monsterDataKey": "pr-stump",
          "minLevel": 47,
          "maxLevel": 49,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.plum-ridge-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-plum-ridge-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG60-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 20070,
      "jobExperience": 10035,
      "coins": 300,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-sun-ruins-01-01",
    "episode": 61,
    "lane": "sun-ruins-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "ซากนครสุริยศิลา",
    "recommendedLevel": [
      42,
      44
    ],
    "minPlayerLevel": 41,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG61-01",
      "RG61-02",
      "RG61-03"
    ],
    "readyCues": [
      "RG61-05",
      "RG61-06"
    ],
    "completedCues": [
      "RG61-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-sun-ruins-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-sun-ruins-01-01"
    ],
    "about": "มีนา · ซากนครสุริยศิลา · ล่าผนึกอัคนีตื่น Lv42–44 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "sun-ruins-01",
          "typeId": "hollow.sr-seal.42",
          "typeIds": [
            "hollow.sr-seal.42",
            "hollow.sr-seal.43",
            "hollow.sr-seal.44"
          ],
          "monsterDataKey": "sr-seal",
          "minLevel": 42,
          "maxLevel": 44,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.sun-ruins-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-sun-ruins-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG61-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 11100,
      "jobExperience": 5550,
      "coins": 245,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-sun-ruins-01-02",
    "episode": 62,
    "lane": "sun-ruins-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "ซากนครสุริยศิลา",
    "recommendedLevel": [
      46,
      48
    ],
    "minPlayerLevel": 45,
    "prerequisites": [
      "regional-sun-ruins-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG62-01",
      "RG62-02",
      "RG62-03"
    ],
    "readyCues": [
      "RG62-05",
      "RG62-06"
    ],
    "completedCues": [
      "RG62-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-sun-ruins-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-sun-ruins-01-02"
    ],
    "about": "ไค · ซากนครสุริยศิลา · ล่ามีมิคคัมภีร์ต้องห้าม Lv46–48 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "sun-ruins-01",
          "typeId": "hollow.sr-codex.46",
          "typeIds": [
            "hollow.sr-codex.46",
            "hollow.sr-codex.47",
            "hollow.sr-codex.48"
          ],
          "monsterDataKey": "sr-codex",
          "minLevel": 46,
          "maxLevel": 48,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.sun-ruins-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-sun-ruins-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG62-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 16200,
      "jobExperience": 8100,
      "coins": 280,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-sun-ruins-01-03",
    "episode": 63,
    "lane": "sun-ruins-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "ซากนครสุริยศิลา",
    "recommendedLevel": [
      50,
      52
    ],
    "minPlayerLevel": 49,
    "prerequisites": [
      "regional-sun-ruins-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG63-01",
      "RG63-02",
      "RG63-03"
    ],
    "readyCues": [
      "RG63-05",
      "RG63-06"
    ],
    "completedCues": [
      "RG63-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-sun-ruins-01-03"
    ],
    "about": "ลูน่า · ซากนครสุริยศิลา · ล่าจักรพิทักษ์สุริยะ Lv50–52 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "sun-ruins-01",
          "typeId": "hollow.sr-dial.50",
          "typeIds": [
            "hollow.sr-dial.50",
            "hollow.sr-dial.51",
            "hollow.sr-dial.52"
          ],
          "monsterDataKey": "sr-dial",
          "minLevel": 50,
          "maxLevel": 52,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.sun-ruins-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-sun-ruins-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG63-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 21330,
      "jobExperience": 10665,
      "coins": 315,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-wildwood-01-01",
    "episode": 64,
    "lane": "wildwood-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "ป่าพฤกษาบรรพกาล",
    "recommendedLevel": [
      16,
      17
    ],
    "minPlayerLevel": 15,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG64-01",
      "RG64-02",
      "RG64-03"
    ],
    "readyCues": [
      "RG64-05",
      "RG64-06"
    ],
    "completedCues": [
      "RG64-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-wildwood-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-wildwood-01-01"
    ],
    "about": "มีนา · ป่าพฤกษาบรรพกาล · ล่าเขี้ยวเมเปิล Lv16–17 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "wildwood-01",
          "typeId": "hollow.maple-fang.16",
          "typeIds": [
            "hollow.maple-fang.16",
            "hollow.maple-fang.17"
          ],
          "monsterDataKey": "maple-fang",
          "minLevel": 16,
          "maxLevel": 17,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.wildwood-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-wildwood-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG64-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 1680,
      "jobExperience": 840,
      "coins": 115,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-wildwood-01-02",
    "episode": 65,
    "lane": "wildwood-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "ป่าพฤกษาบรรพกาล",
    "recommendedLevel": [
      18,
      19
    ],
    "minPlayerLevel": 17,
    "prerequisites": [
      "regional-wildwood-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG65-01",
      "RG65-02",
      "RG65-03"
    ],
    "readyCues": [
      "RG65-05",
      "RG65-06"
    ],
    "completedCues": [
      "RG65-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-wildwood-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-wildwood-01-02"
    ],
    "about": "ไค · ป่าพฤกษาบรรพกาล · ล่าเหยี่ยวปีกวายุ Lv18–19 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "wildwood-01",
          "typeId": "hollow.stairs-gale-hawk.18",
          "typeIds": [
            "hollow.stairs-gale-hawk.18",
            "hollow.stairs-gale-hawk.19"
          ],
          "monsterDataKey": "stairs-gale-hawk",
          "minLevel": 18,
          "maxLevel": 19,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.wildwood-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-wildwood-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG65-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 2400,
      "jobExperience": 1200,
      "coins": 140,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-wildwood-01-03",
    "episode": 66,
    "lane": "wildwood-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "ป่าพฤกษาบรรพกาล",
    "recommendedLevel": [
      20,
      20
    ],
    "minPlayerLevel": 19,
    "prerequisites": [
      "regional-wildwood-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG66-01",
      "RG66-02",
      "RG66-03"
    ],
    "readyCues": [
      "RG66-05",
      "RG66-06"
    ],
    "completedCues": [
      "RG66-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-wildwood-01-03"
    ],
    "about": "ลูน่า · ป่าพฤกษาบรรพกาล · ล่าแกะเขาสุริยัน Lv20 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "wildwood-01",
          "typeId": "hollow.stairs-sunhorn-ram.20",
          "typeIds": [
            "hollow.stairs-sunhorn-ram.20"
          ],
          "monsterDataKey": "stairs-sunhorn-ram",
          "minLevel": 20,
          "maxLevel": 20,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.wildwood-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-wildwood-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG66-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 3420,
      "jobExperience": 1710,
      "coins": 165,
      "items": [
        {
          "itemTypeId": "potion.hp-m",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-m",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-thunder-plateau-01-01",
    "episode": 67,
    "lane": "thunder-plateau-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "ที่ราบอัสนีบาต",
    "recommendedLevel": [
      39,
      40
    ],
    "minPlayerLevel": 38,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG67-01",
      "RG67-02",
      "RG67-03"
    ],
    "readyCues": [
      "RG67-05",
      "RG67-06"
    ],
    "completedCues": [
      "RG67-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-thunder-plateau-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-thunder-plateau-01-01"
    ],
    "about": "มีนา · ที่ราบอัสนีบาต · ล่าธงพรายหางคู่ Lv39–40 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "thunder-plateau-01",
          "typeId": "hollow.tp-pennant.39",
          "typeIds": [
            "hollow.tp-pennant.39",
            "hollow.tp-pennant.40"
          ],
          "monsterDataKey": "tp-pennant",
          "minLevel": 39,
          "maxLevel": 40,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.thunder-plateau-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-thunder-plateau-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG67-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 9720,
      "jobExperience": 4860,
      "coins": 230,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-thunder-plateau-01-02",
    "episode": 68,
    "lane": "thunder-plateau-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "ที่ราบอัสนีบาต",
    "recommendedLevel": [
      41,
      43
    ],
    "minPlayerLevel": 40,
    "prerequisites": [
      "regional-thunder-plateau-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG68-01",
      "RG68-02",
      "RG68-03"
    ],
    "readyCues": [
      "RG68-05",
      "RG68-06"
    ],
    "completedCues": [
      "RG68-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-thunder-plateau-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-thunder-plateau-01-02"
    ],
    "about": "ไค · ที่ราบอัสนีบาต · ล่าขดเด้งล่อฟ้า Lv41–43 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "thunder-plateau-01",
          "typeId": "hollow.tp-coil.41",
          "typeIds": [
            "hollow.tp-coil.41",
            "hollow.tp-coil.42",
            "hollow.tp-coil.43"
          ],
          "monsterDataKey": "tp-coil",
          "minLevel": 41,
          "maxLevel": 43,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.thunder-plateau-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-thunder-plateau-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG68-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 13275,
      "jobExperience": 6637,
      "coins": 255,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-thunder-plateau-01-03",
    "episode": 69,
    "lane": "thunder-plateau-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "ที่ราบอัสนีบาต",
    "recommendedLevel": [
      46,
      48
    ],
    "minPlayerLevel": 45,
    "prerequisites": [
      "regional-thunder-plateau-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG69-01",
      "RG69-02",
      "RG69-03"
    ],
    "readyCues": [
      "RG69-05",
      "RG69-06"
    ],
    "completedCues": [
      "RG69-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-thunder-plateau-01-03"
    ],
    "about": "ลูน่า · ที่ราบอัสนีบาต · ล่าทวารกลืนพายุ Lv46–48 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "thunder-plateau-01",
          "typeId": "hollow.tp-arch.46",
          "typeIds": [
            "hollow.tp-arch.46",
            "hollow.tp-arch.47",
            "hollow.tp-arch.48"
          ],
          "monsterDataKey": "tp-arch",
          "minLevel": 46,
          "maxLevel": 48,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.thunder-plateau-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-thunder-plateau-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG69-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 19440,
      "jobExperience": 9720,
      "coins": 295,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-embercliff-flats-01-01",
    "episode": 70,
    "lane": "embercliff-flats-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "ลานผาอัคนี",
    "recommendedLevel": [
      47,
      48
    ],
    "minPlayerLevel": 46,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG70-01",
      "RG70-02",
      "RG70-03"
    ],
    "readyCues": [
      "RG70-05",
      "RG70-06"
    ],
    "completedCues": [
      "RG70-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-embercliff-flats-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-embercliff-flats-01-01"
    ],
    "about": "มีนา · ลานผาอัคนี · ล่าเมล็ดถ่านอัคนี Lv47–48 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "embercliff-flats-01",
          "typeId": "hollow.ec-seed.47",
          "typeIds": [
            "hollow.ec-seed.47",
            "hollow.ec-seed.48"
          ],
          "monsterDataKey": "ec-seed",
          "minLevel": 47,
          "maxLevel": 48,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.embercliff-flats-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-embercliff-flats-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG70-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 13380,
      "jobExperience": 6690,
      "coins": 270,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-embercliff-flats-01-02",
    "episode": 71,
    "lane": "embercliff-flats-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "ลานผาอัคนี",
    "recommendedLevel": [
      48,
      50
    ],
    "minPlayerLevel": 47,
    "prerequisites": [
      "regional-embercliff-flats-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG71-01",
      "RG71-02",
      "RG71-03"
    ],
    "readyCues": [
      "RG71-05",
      "RG71-06"
    ],
    "completedCues": [
      "RG71-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-embercliff-flats-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-embercliff-flats-01-02"
    ],
    "about": "ไค · ลานผาอัคนี · ล่าบุปผาเถ้าร้อน Lv48–50 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "embercliff-flats-01",
          "typeId": "hollow.ec-bloom.48",
          "typeIds": [
            "hollow.ec-bloom.48",
            "hollow.ec-bloom.49",
            "hollow.ec-bloom.50"
          ],
          "monsterDataKey": "ec-bloom",
          "minLevel": 48,
          "maxLevel": 50,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.embercliff-flats-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-embercliff-flats-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG71-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 17250,
      "jobExperience": 8625,
      "coins": 290,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-embercliff-flats-01-03",
    "episode": 72,
    "lane": "embercliff-flats-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "ลานผาอัคนี",
    "recommendedLevel": [
      50,
      52
    ],
    "minPlayerLevel": 49,
    "prerequisites": [
      "regional-embercliff-flats-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG72-01",
      "RG72-02",
      "RG72-03"
    ],
    "readyCues": [
      "RG72-05",
      "RG72-06"
    ],
    "completedCues": [
      "RG72-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-embercliff-flats-01-03"
    ],
    "about": "ลูน่า · ลานผาอัคนี · ล่าภูตไอน้ำเดือด Lv50–52 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "embercliff-flats-01",
          "typeId": "hollow.ec-steam.50",
          "typeIds": [
            "hollow.ec-steam.50",
            "hollow.ec-steam.51",
            "hollow.ec-steam.52"
          ],
          "monsterDataKey": "ec-steam",
          "minLevel": 50,
          "maxLevel": 52,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.embercliff-flats-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-embercliff-flats-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG72-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 21330,
      "jobExperience": 10665,
      "coins": 315,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-ironwhorl-quarry-01-01",
    "episode": 73,
    "lane": "ironwhorl-quarry-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "เหมืองเกลียวเหล็ก",
    "recommendedLevel": [
      36,
      37
    ],
    "minPlayerLevel": 35,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG73-01",
      "RG73-02",
      "RG73-03"
    ],
    "readyCues": [
      "RG73-05",
      "RG73-06"
    ],
    "completedCues": [
      "RG73-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-ironwhorl-quarry-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-ironwhorl-quarry-01-01"
    ],
    "about": "มีนา · เหมืองเกลียวเหล็ก · ล่าภูตเศษกลึง Lv36–37 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "ironwhorl-quarry-01",
          "typeId": "hollow.iq-turn.36",
          "typeIds": [
            "hollow.iq-turn.36",
            "hollow.iq-turn.37"
          ],
          "monsterDataKey": "iq-turn",
          "minLevel": 36,
          "maxLevel": 37,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.ironwhorl-quarry-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-ironwhorl-quarry-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG73-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 8460,
      "jobExperience": 4230,
      "coins": 215,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-ironwhorl-quarry-01-02",
    "episode": 74,
    "lane": "ironwhorl-quarry-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "เหมืองเกลียวเหล็ก",
    "recommendedLevel": [
      38,
      40
    ],
    "minPlayerLevel": 37,
    "prerequisites": [
      "regional-ironwhorl-quarry-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG74-01",
      "RG74-02",
      "RG74-03"
    ],
    "readyCues": [
      "RG74-05",
      "RG74-06"
    ],
    "completedCues": [
      "RG74-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-ironwhorl-quarry-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-ironwhorl-quarry-01-02"
    ],
    "about": "ไค · เหมืองเกลียวเหล็ก · ล่ารอกตาโซ่ Lv38–40 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "ironwhorl-quarry-01",
          "typeId": "hollow.iq-hook.38",
          "typeIds": [
            "hollow.iq-hook.38",
            "hollow.iq-hook.39",
            "hollow.iq-hook.40"
          ],
          "monsterDataKey": "iq-hook",
          "minLevel": 38,
          "maxLevel": 40,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.ironwhorl-quarry-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-ironwhorl-quarry-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG74-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 11625,
      "jobExperience": 5812,
      "coins": 240,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-ironwhorl-quarry-01-03",
    "episode": 75,
    "lane": "ironwhorl-quarry-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "เหมืองเกลียวเหล็ก",
    "recommendedLevel": [
      42,
      44
    ],
    "minPlayerLevel": 41,
    "prerequisites": [
      "regional-ironwhorl-quarry-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG75-01",
      "RG75-02",
      "RG75-03"
    ],
    "readyCues": [
      "RG75-05",
      "RG75-06"
    ],
    "completedCues": [
      "RG75-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-ironwhorl-quarry-01-03"
    ],
    "about": "ลูน่า · เหมืองเกลียวเหล็ก · ล่าเขี้ยวเกลียวบรรพกาล Lv42–44 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "ironwhorl-quarry-01",
          "typeId": "hollow.iq-spiral.42",
          "typeIds": [
            "hollow.iq-spiral.42",
            "hollow.iq-spiral.43",
            "hollow.iq-spiral.44"
          ],
          "monsterDataKey": "iq-spiral",
          "minLevel": 42,
          "maxLevel": 44,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.ironwhorl-quarry-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-ironwhorl-quarry-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG75-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 16650,
      "jobExperience": 8325,
      "coins": 275,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-spirit-wreck-01-01",
    "episode": 76,
    "lane": "spirit-wreck-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "สุสานเรือวิญญาณ",
    "recommendedLevel": [
      39,
      40
    ],
    "minPlayerLevel": 38,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG76-01",
      "RG76-02",
      "RG76-03"
    ],
    "readyCues": [
      "RG76-05",
      "RG76-06"
    ],
    "completedCues": [
      "RG76-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-spirit-wreck-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-spirit-wreck-01-01"
    ],
    "about": "มีนา · สุสานเรือวิญญาณ · ล่าพรายโคมหลงท่า Lv39–40 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "spirit-wreck-01",
          "typeId": "hollow.sw-lamp.39",
          "typeIds": [
            "hollow.sw-lamp.39",
            "hollow.sw-lamp.40"
          ],
          "monsterDataKey": "sw-lamp",
          "minLevel": 39,
          "maxLevel": 40,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.spirit-wreck-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-spirit-wreck-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG76-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 9720,
      "jobExperience": 4860,
      "coins": 230,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-spirit-wreck-01-02",
    "episode": 77,
    "lane": "spirit-wreck-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "สุสานเรือวิญญาณ",
    "recommendedLevel": [
      41,
      43
    ],
    "minPlayerLevel": 40,
    "prerequisites": [
      "regional-spirit-wreck-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG77-01",
      "RG77-02",
      "RG77-03"
    ],
    "readyCues": [
      "RG77-05",
      "RG77-06"
    ],
    "completedCues": [
      "RG77-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-spirit-wreck-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-spirit-wreck-01-02"
    ],
    "about": "ไค · สุสานเรือวิญญาณ · ล่าระฆังกลืนเสียง Lv41–43 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "spirit-wreck-01",
          "typeId": "hollow.sw-bell.41",
          "typeIds": [
            "hollow.sw-bell.41",
            "hollow.sw-bell.42",
            "hollow.sw-bell.43"
          ],
          "monsterDataKey": "sw-bell",
          "minLevel": 41,
          "maxLevel": 43,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.spirit-wreck-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-spirit-wreck-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG77-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 13275,
      "jobExperience": 6637,
      "coins": 255,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-spirit-wreck-01-03",
    "episode": 78,
    "lane": "spirit-wreck-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "สุสานเรือวิญญาณ",
    "recommendedLevel": [
      43,
      46
    ],
    "minPlayerLevel": 42,
    "prerequisites": [
      "regional-spirit-wreck-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG78-01",
      "RG78-02",
      "RG78-03"
    ],
    "readyCues": [
      "RG78-05",
      "RG78-06"
    ],
    "completedCues": [
      "RG78-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-spirit-wreck-01-03"
    ],
    "about": "ลูน่า · สุสานเรือวิญญาณ · ล่าสมอฉีกภพ Lv43–46 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "spirit-wreck-01",
          "typeId": "hollow.sw-anchor.43",
          "typeIds": [
            "hollow.sw-anchor.43",
            "hollow.sw-anchor.44",
            "hollow.sw-anchor.45",
            "hollow.sw-anchor.46"
          ],
          "monsterDataKey": "sw-anchor",
          "minLevel": 43,
          "maxLevel": 46,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.spirit-wreck-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-spirit-wreck-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG78-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 17415,
      "jobExperience": 8707,
      "coins": 280,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-frostglass-basin-01-01",
    "episode": 79,
    "lane": "frostglass-basin-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "แอ่งเกลือเหมันต์",
    "recommendedLevel": [
      42,
      43
    ],
    "minPlayerLevel": 41,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG79-01",
      "RG79-02",
      "RG79-03"
    ],
    "readyCues": [
      "RG79-05",
      "RG79-06"
    ],
    "completedCues": [
      "RG79-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-frostglass-basin-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-frostglass-basin-01-01"
    ],
    "about": "มีนา · แอ่งเกลือเหมันต์ · ล่าละอองเกลือหลงแสง Lv42–43 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "frostglass-basin-01",
          "typeId": "hollow.fg-spark.42",
          "typeIds": [
            "hollow.fg-spark.42",
            "hollow.fg-spark.43"
          ],
          "monsterDataKey": "fg-spark",
          "minLevel": 42,
          "maxLevel": 43,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.frostglass-basin-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-frostglass-basin-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG79-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 11100,
      "jobExperience": 5550,
      "coins": 245,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-frostglass-basin-01-02",
    "episode": 80,
    "lane": "frostglass-basin-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "แอ่งเกลือเหมันต์",
    "recommendedLevel": [
      44,
      46
    ],
    "minPlayerLevel": 43,
    "prerequisites": [
      "regional-frostglass-basin-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG80-01",
      "RG80-02",
      "RG80-03"
    ],
    "readyCues": [
      "RG80-05",
      "RG80-06"
    ],
    "completedCues": [
      "RG80-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-frostglass-basin-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-frostglass-basin-01-02"
    ],
    "about": "ไค · แอ่งเกลือเหมันต์ · ล่าวังวนน้ำค้าง Lv44–46 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "frostglass-basin-01",
          "typeId": "hollow.fg-dew.44",
          "typeIds": [
            "hollow.fg-dew.44",
            "hollow.fg-dew.45",
            "hollow.fg-dew.46"
          ],
          "monsterDataKey": "fg-dew",
          "minLevel": 44,
          "maxLevel": 46,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.frostglass-basin-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-frostglass-basin-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG80-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 15150,
      "jobExperience": 7575,
      "coins": 270,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-frostglass-basin-01-03",
    "episode": 81,
    "lane": "frostglass-basin-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "แอ่งเกลือเหมันต์",
    "recommendedLevel": [
      47,
      49
    ],
    "minPlayerLevel": 46,
    "prerequisites": [
      "regional-frostglass-basin-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG81-01",
      "RG81-02",
      "RG81-03"
    ],
    "readyCues": [
      "RG81-05",
      "RG81-06"
    ],
    "completedCues": [
      "RG81-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-frostglass-basin-01-03"
    ],
    "about": "ลูน่า · แอ่งเกลือเหมันต์ · ล่ากังวานร้าว Lv47–49 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "frostglass-basin-01",
          "typeId": "hollow.fg-chime.47",
          "typeIds": [
            "hollow.fg-chime.47",
            "hollow.fg-chime.48",
            "hollow.fg-chime.49"
          ],
          "monsterDataKey": "fg-chime",
          "minLevel": 47,
          "maxLevel": 49,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.frostglass-basin-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-frostglass-basin-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG81-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 20070,
      "jobExperience": 10035,
      "coins": 300,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-shadowveil-pavilion-01-01",
    "episode": 82,
    "lane": "shadowveil-pavilion-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "ศาลาม่านเงา",
    "recommendedLevel": [
      45,
      47
    ],
    "minPlayerLevel": 44,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG82-01",
      "RG82-02",
      "RG82-03"
    ],
    "readyCues": [
      "RG82-05",
      "RG82-06"
    ],
    "completedCues": [
      "RG82-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-shadowveil-pavilion-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-shadowveil-pavilion-01-01"
    ],
    "about": "มีนา · ศาลาม่านเงา · ล่าโคมกลืนแสง Lv45–47 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "shadowveil-pavilion-01",
          "typeId": "hollow.sv-lamp.45",
          "typeIds": [
            "hollow.sv-lamp.45",
            "hollow.sv-lamp.46",
            "hollow.sv-lamp.47"
          ],
          "monsterDataKey": "sv-lamp",
          "minLevel": 45,
          "maxLevel": 47,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.shadowveil-pavilion-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-shadowveil-pavilion-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG82-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 12540,
      "jobExperience": 6270,
      "coins": 260,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-shadowveil-pavilion-01-02",
    "episode": 83,
    "lane": "shadowveil-pavilion-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "ศาลาม่านเงา",
    "recommendedLevel": [
      47,
      49
    ],
    "minPlayerLevel": 46,
    "prerequisites": [
      "regional-shadowveil-pavilion-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG83-01",
      "RG83-02",
      "RG83-03"
    ],
    "readyCues": [
      "RG83-05",
      "RG83-06"
    ],
    "completedCues": [
      "RG83-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-shadowveil-pavilion-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-shadowveil-pavilion-01-02"
    ],
    "about": "ไค · ศาลาม่านเงา · ล่าซุ้มศิลาเขมือบ Lv47–49 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "shadowveil-pavilion-01",
          "typeId": "hollow.sv-gate.47",
          "typeIds": [
            "hollow.sv-gate.47",
            "hollow.sv-gate.48",
            "hollow.sv-gate.49"
          ],
          "monsterDataKey": "sv-gate",
          "minLevel": 47,
          "maxLevel": 49,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.shadowveil-pavilion-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-shadowveil-pavilion-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG83-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 16725,
      "jobExperience": 8362,
      "coins": 285,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-shadowveil-pavilion-01-03",
    "episode": 84,
    "lane": "shadowveil-pavilion-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "ศาลาม่านเงา",
    "recommendedLevel": [
      49,
      51
    ],
    "minPlayerLevel": 48,
    "prerequisites": [
      "regional-shadowveil-pavilion-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG84-01",
      "RG84-02",
      "RG84-03"
    ],
    "readyCues": [
      "RG84-05",
      "RG84-06"
    ],
    "completedCues": [
      "RG84-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-shadowveil-pavilion-01-03"
    ],
    "about": "ลูน่า · ศาลาม่านเงา · ล่าแพรคมธาร Lv49–51 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "shadowveil-pavilion-01",
          "typeId": "hollow.sv-silk.49",
          "typeIds": [
            "hollow.sv-silk.49",
            "hollow.sv-silk.50",
            "hollow.sv-silk.51"
          ],
          "monsterDataKey": "sv-silk",
          "minLevel": 49,
          "maxLevel": 51,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.shadowveil-pavilion-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-shadowveil-pavilion-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG84-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 21330,
      "jobExperience": 10665,
      "coins": 310,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-jadecrag-valley-01-01",
    "episode": 95,
    "lane": "jadecrag-valley-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "เปิดทางล่า",
    "mapName": "หุบเขาศิลาหยก",
    "recommendedLevel": [
      43,
      44
    ],
    "minPlayerLevel": 42,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG95-01",
      "RG95-02",
      "RG95-03"
    ],
    "readyCues": [
      "RG95-05",
      "RG95-06"
    ],
    "completedCues": [
      "RG95-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-jadecrag-valley-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-jadecrag-valley-01-01"
    ],
    "about": "มีนา · หุบเขาศิลาหยก · ล่าเศษศิลาเขี้ยวทมิฬ Lv43–44 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "jadecrag-valley-01",
          "typeId": "hollow.jc-fang.43",
          "typeIds": [
            "hollow.jc-fang.43",
            "hollow.jc-fang.44"
          ],
          "monsterDataKey": "jc-fang",
          "minLevel": 43,
          "maxLevel": 44,
          "quantity": 20,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.jadecrag-valley-01.1.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-jadecrag-valley-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG95-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 11610,
      "jobExperience": 5805,
      "coins": 250,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 2
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 1
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-jadecrag-valley-01-02",
    "episode": 96,
    "lane": "jadecrag-valley-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "ตรวจแนวกลาง",
    "mapName": "หุบเขาศิลาหยก",
    "recommendedLevel": [
      45,
      47
    ],
    "minPlayerLevel": 44,
    "prerequisites": [
      "regional-jadecrag-valley-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG96-01",
      "RG96-02",
      "RG96-03"
    ],
    "readyCues": [
      "RG96-05",
      "RG96-06"
    ],
    "completedCues": [
      "RG96-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "regional-jadecrag-valley-01-03",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-jadecrag-valley-01-02"
    ],
    "about": "ไค · หุบเขาศิลาหยก · ล่าเนตรผนึกบรรพกาล Lv45–47 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "jadecrag-valley-01",
          "typeId": "hollow.jc-eye.45",
          "typeIds": [
            "hollow.jc-eye.45",
            "hollow.jc-eye.46",
            "hollow.jc-eye.47"
          ],
          "monsterDataKey": "jc-eye",
          "minLevel": 45,
          "maxLevel": 47,
          "quantity": 25,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.jadecrag-valley-01.2.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-jadecrag-valley-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG96-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 15675,
      "jobExperience": 7837,
      "coins": 275,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 3
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 2
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "regional-jadecrag-valley-01-03",
    "episode": 97,
    "lane": "jadecrag-valley-01",
    "category": "regional",
    "displayCategory": "เควสภูมิภาค",
    "title": "สำรวจแนวลึก",
    "mapName": "หุบเขาศิลาหยก",
    "recommendedLevel": [
      46,
      48
    ],
    "minPlayerLevel": 45,
    "prerequisites": [
      "regional-jadecrag-valley-01-02"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "RG97-01",
      "RG97-02",
      "RG97-03"
    ],
    "readyCues": [
      "RG97-05",
      "RG97-06"
    ],
    "completedCues": [
      "RG97-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "regional-jadecrag-valley-01-03"
    ],
    "about": "ลูน่า · หุบเขาศิลาหยก · ล่าอสูรวังวนหยก Lv46–48 แล้วตรวจแนวล่า",
    "objectives": [
      {
        "key": "hunt",
        "kind": "kill",
        "goal": null,
        "after": [],
        "readLevelFrom": "server-monster-definition-at-credited-kill",
        "target": {
          "mapId": "jadecrag-valley-01",
          "typeId": "hollow.jc-current.46",
          "typeIds": [
            "hollow.jc-current.46",
            "hollow.jc-current.47",
            "hollow.jc-current.48"
          ],
          "monsterDataKey": "jc-current",
          "minLevel": 46,
          "maxLevel": 48,
          "quantity": 30,
          "enforceLevelFilter": true
        },
        "credit": "server-confirmed-after-accept",
        "goalParameter": "regional.jadecrag-valley-01.3.goal"
      },
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [
          "hunt"
        ],
        "target": "regional-inspect-jadecrag-valley-01-3",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "RG97-04"
        ],
        "trigger": "accepted-and-hunt-complete-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": [
          "hunt"
        ]
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 19440,
      "jobExperience": 9720,
      "coins": 295,
      "items": [
        {
          "itemTypeId": "potion.hp-l",
          "qty": 4
        },
        {
          "itemTypeId": "potion.mp-l",
          "qty": 3
        }
      ],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "survey-winterstorm-pass-01-01",
    "episode": 85,
    "lane": "winterstorm-pass-01",
    "category": "survey",
    "displayCategory": "เควสสำรวจ",
    "title": "ตรวจทางเข้า",
    "mapName": "ช่องผาพายุเหมันต์",
    "recommendedLevel": [
      44,
      49
    ],
    "minPlayerLevel": 44,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "SV85-01",
      "SV85-02",
      "SV85-03"
    ],
    "readyCues": [
      "SV85-05",
      "SV85-06"
    ],
    "completedCues": [
      "SV85-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "survey-winterstorm-pass-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "survey-winterstorm-pass-01-01"
    ],
    "levelBasis": "existing client paint-meadow suggested range; no live monsters",
    "about": "มีนา · ช่องผาพายุเหมันต์ · ตรวจจุดพักหน้าประตูแล้วกลับมารายงาน",
    "objectives": [
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [],
        "target": "survey-inspect-winterstorm-pass-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "SV85-04"
        ],
        "trigger": "accepted-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": []
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 80,
      "jobExperience": 40,
      "coins": 15,
      "items": [],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "survey-winterstorm-pass-01-02",
    "episode": 86,
    "lane": "winterstorm-pass-01",
    "category": "survey",
    "displayCategory": "เควสสำรวจ",
    "title": "ตรวจทางต่อ",
    "mapName": "ช่องผาพายุเหมันต์",
    "recommendedLevel": [
      44,
      49
    ],
    "minPlayerLevel": 44,
    "prerequisites": [
      "survey-winterstorm-pass-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "SV86-01",
      "SV86-02",
      "SV86-03"
    ],
    "readyCues": [
      "SV86-05",
      "SV86-06"
    ],
    "completedCues": [
      "SV86-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "survey-winterstorm-pass-01-02"
    ],
    "levelBasis": "existing client paint-meadow suggested range; no live monsters",
    "about": "ไค · ช่องผาพายุเหมันต์ · ตรวจจุดพักหน้าประตูแล้วกลับมารายงาน",
    "objectives": [
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [],
        "target": "survey-inspect-winterstorm-pass-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "SV86-04"
        ],
        "trigger": "accepted-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": []
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 120,
      "jobExperience": 60,
      "coins": 20,
      "items": [],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "survey-cloudwing-ridge-01-01",
    "episode": 87,
    "lane": "cloudwing-ridge-01",
    "category": "survey",
    "displayCategory": "เควสสำรวจ",
    "title": "ตรวจทางเข้า",
    "mapName": "สันเขาวิหคเมฆา",
    "recommendedLevel": [
      11,
      15
    ],
    "minPlayerLevel": 11,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "SV87-01",
      "SV87-02",
      "SV87-03"
    ],
    "readyCues": [
      "SV87-05",
      "SV87-06"
    ],
    "completedCues": [
      "SV87-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "survey-cloudwing-ridge-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "survey-cloudwing-ridge-01-01"
    ],
    "levelBasis": "survey access threshold from live bell-pines entry band; map monster level not assigned",
    "about": "ไค · สันเขาวิหคเมฆา · ตรวจจุดพักหน้าประตูแล้วกลับมารายงาน",
    "objectives": [
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [],
        "target": "survey-inspect-cloudwing-ridge-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "SV87-04"
        ],
        "trigger": "accepted-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": []
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 80,
      "jobExperience": 40,
      "coins": 15,
      "items": [],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "survey-cloudwing-ridge-01-02",
    "episode": 88,
    "lane": "cloudwing-ridge-01",
    "category": "survey",
    "displayCategory": "เควสสำรวจ",
    "title": "ตรวจทางต่อ",
    "mapName": "สันเขาวิหคเมฆา",
    "recommendedLevel": [
      11,
      15
    ],
    "minPlayerLevel": 11,
    "prerequisites": [
      "survey-cloudwing-ridge-01-01"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "SV88-01",
      "SV88-02",
      "SV88-03"
    ],
    "readyCues": [
      "SV88-05",
      "SV88-06"
    ],
    "completedCues": [
      "SV88-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "survey-cloudwing-ridge-01-02"
    ],
    "levelBasis": "survey access threshold from live bell-pines entry band; map monster level not assigned",
    "about": "ลูน่า · สันเขาวิหคเมฆา · ตรวจจุดพักหน้าประตูแล้วกลับมารายงาน",
    "objectives": [
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [],
        "target": "survey-inspect-cloudwing-ridge-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "SV88-04"
        ],
        "trigger": "accepted-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": []
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 120,
      "jobExperience": 60,
      "coins": 20,
      "items": [],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "survey-jadecrag-valley-01-01",
    "episode": 89,
    "lane": "jadecrag-valley-01",
    "category": "survey",
    "displayCategory": "เควสสำรวจ",
    "title": "ตรวจทางเข้า",
    "mapName": "หุบเขาศิลาหยก",
    "recommendedLevel": [
      43,
      53
    ],
    "minPlayerLevel": 42,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "luna",
    "submitTo": "luna",
    "mode": "sequential-objectives",
    "acceptCues": [
      "SV89-01",
      "SV89-02",
      "SV89-03"
    ],
    "readyCues": [
      "SV89-05",
      "SV89-06"
    ],
    "completedCues": [
      "SV89-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "survey-jadecrag-valley-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "survey-jadecrag-valley-01-01"
    ],
    "levelBasis": "live native crowd band (jadecrag-population.ts)",
    "about": "ลูน่า · หุบเขาศิลาหยก · ตรวจจุดพักหน้าประตูแล้วกลับมารายงาน",
    "objectives": [
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [],
        "target": "survey-inspect-jadecrag-valley-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "SV89-04"
        ],
        "trigger": "accepted-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": []
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 80,
      "jobExperience": 40,
      "coins": 15,
      "items": [],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "survey-jadecrag-valley-01-02",
    "episode": 90,
    "lane": "jadecrag-valley-01",
    "category": "survey",
    "displayCategory": "เควสสำรวจ",
    "title": "ตรวจทางต่อ",
    "mapName": "หุบเขาศิลาหยก",
    "recommendedLevel": [
      43,
      53
    ],
    "minPlayerLevel": 42,
    "prerequisites": [
      "survey-jadecrag-valley-01-01"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "SV90-01",
      "SV90-02",
      "SV90-03"
    ],
    "readyCues": [
      "SV90-05",
      "SV90-06"
    ],
    "completedCues": [
      "SV90-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "survey-jadecrag-valley-01-02"
    ],
    "levelBasis": "live native crowd band (jadecrag-population.ts)",
    "about": "มีนา · หุบเขาศิลาหยก · ตรวจจุดพักหน้าประตูแล้วกลับมารายงาน",
    "objectives": [
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [],
        "target": "survey-inspect-jadecrag-valley-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "SV90-04"
        ],
        "trigger": "accepted-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": []
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 120,
      "jobExperience": 60,
      "coins": 20,
      "items": [],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "survey-whitecrown-glacier-01-01",
    "episode": 91,
    "lane": "whitecrown-glacier-01",
    "category": "survey",
    "displayCategory": "เควสสำรวจ",
    "title": "ตรวจทางเข้า",
    "mapName": "ธารน้ำแข็งมงกุฎขาว",
    "recommendedLevel": [
      44,
      49
    ],
    "minPlayerLevel": 44,
    "prerequisites": [
      "main-return-06"
    ],
    "acceptor": "mina",
    "submitTo": "mina",
    "mode": "sequential-objectives",
    "acceptCues": [
      "SV91-01",
      "SV91-02",
      "SV91-03"
    ],
    "readyCues": [
      "SV91-05",
      "SV91-06"
    ],
    "completedCues": [
      "SV91-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": "survey-whitecrown-glacier-01-02",
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "survey-whitecrown-glacier-01-01"
    ],
    "levelBasis": "survey access threshold from existing winterstorm suggested range; map monster level not assigned",
    "about": "มีนา · ธารน้ำแข็งมงกุฎขาว · ตรวจจุดพักหน้าประตูแล้วกลับมารายงาน",
    "objectives": [
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [],
        "target": "survey-inspect-whitecrown-glacier-01-1",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "SV91-04"
        ],
        "trigger": "accepted-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": []
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 80,
      "jobExperience": 40,
      "coins": 15,
      "items": [],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
  },
  {
    "id": "survey-whitecrown-glacier-01-02",
    "episode": 92,
    "lane": "whitecrown-glacier-01",
    "category": "survey",
    "displayCategory": "เควสสำรวจ",
    "title": "ตรวจทางต่อ",
    "mapName": "ธารน้ำแข็งมงกุฎขาว",
    "recommendedLevel": [
      44,
      49
    ],
    "minPlayerLevel": 44,
    "prerequisites": [
      "survey-whitecrown-glacier-01-01"
    ],
    "acceptor": "kai-return",
    "submitTo": "kai-return",
    "mode": "sequential-objectives",
    "acceptCues": [
      "SV92-01",
      "SV92-02",
      "SV92-03"
    ],
    "readyCues": [
      "SV92-05",
      "SV92-06"
    ],
    "completedCues": [
      "SV92-07"
    ],
    "repeatRules": [],
    "completionEffect": {
      "unlock": null,
      "showTutorialFlag": false,
      "changeClass": false
    },
    "recommendedLevelIsGate": false,
    "minPlayerLevelIsGate": true,
    "replayable": false,
    "acceptPolicy": "explicit-accept-after-prerequisites-and-min-player-level",
    "submitPolicy": "explicit-confirm-after-all-objectives; server-persists-before-success",
    "stepsProposedForIntegration": false,
    "navigationSiteIds": [
      "survey-whitecrown-glacier-01-02"
    ],
    "levelBasis": "survey access threshold from existing winterstorm suggested range; map monster level not assigned",
    "about": "ไค · ธารน้ำแข็งมงกุฎขาว · ตรวจจุดพักหน้าประตูแล้วกลับมารายงาน",
    "objectives": [
      {
        "key": "inspect-region",
        "kind": "inspect-confirm",
        "goal": 1,
        "after": [],
        "target": "survey-inspect-whitecrown-glacier-01-2",
        "credit": "server-confirmed-after-accept"
      }
    ],
    "scenes": [
      {
        "key": "inspect-region",
        "cues": [
          "SV92-04"
        ],
        "trigger": "accepted-explicit-confirm",
        "repeatable": true,
        "objective": "inspect-region",
        "requires": []
      }
    ],
    "reward": {
      "kind": "configured",
      "experience": 120,
      "jobExperience": 60,
      "coins": 20,
      "items": [],
      "approval": {
        "status": "owner-directed-playtest-balance",
        "task": "G10.73"
      },
      "grantOnceOnSubmit": true,
      "authority": "server/quest-completion"
    }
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
    "text": "ล่าสไลม์ใบไม้ 3 ตัวที่ทุ่งใบอ่อน ขายเยลลี่ให้โทบี้ 1 ชิ้น แล้วกลับมาส่งเควสเพื่อรับรางวัลนะคะ"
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
    "id": "C07-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าเกาลัดหนาม15ตัวที่ป่าโพรงไม้ แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C07-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C07-03",
    "speaker": "มีนา",
    "text": "หลบออกด้านข้างตอนมันพุ่งหนาม ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C07-04",
    "speaker": "ระบบ",
    "text": "รอยบนทางไปกับทางกลับหันคนละด้าน"
  },
  {
    "id": "C07-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C07-06",
    "speaker": "ผู้เล่น",
    "text": "รอยบนทางไปกับทางกลับหันคนละด้าน ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C07-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C08-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าแตนปีกยาว20ตัวที่ป่าโพรงไม้ แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C08-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C08-03",
    "speaker": "ไค",
    "text": "อย่าวิ่งตามเข้าไปกลางฝูงแตน ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C08-04",
    "speaker": "ระบบ",
    "text": "แนวบินบังเครื่องหมายที่อยู่ข้างทาง"
  },
  {
    "id": "C08-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C08-06",
    "speaker": "ผู้เล่น",
    "text": "แนวบินบังเครื่องหมายที่อยู่ข้างทาง ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C08-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C09-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าปลาครีบค้ำ20ตัวที่ป่าโพรงไม้ แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C09-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C09-03",
    "speaker": "ลูน่า",
    "text": "ยืนดูจากฝั่ง ไม่ต้องลงน้ำ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C09-04",
    "speaker": "ระบบ",
    "text": "แนวตลิ่งยังมีทางเดินบนฝั่ง"
  },
  {
    "id": "C09-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C09-06",
    "speaker": "ผู้เล่น",
    "text": "แนวตลิ่งยังมีทางเดินบนฝั่ง ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C09-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C10-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าหนอนขอนไม้25ตัวที่ป่าโพรงไม้ แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C10-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C10-03",
    "speaker": "มีนา",
    "text": "รอจังหวะมันโผล่แล้วค่อยเข้าโจมตี ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C10-04",
    "speaker": "ระบบ",
    "text": "ใต้ขอนไม้มีรอยผ่านมาจากทางเดิม"
  },
  {
    "id": "C10-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C10-06",
    "speaker": "ผู้เล่น",
    "text": "ใต้ขอนไม้มีรอยผ่านมาจากทางเดิม ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C10-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C11-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าตัวนิ่มเกล็ดหิน25ตัวที่ป่าโพรงไม้ แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C11-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C11-03",
    "speaker": "ไค",
    "text": "ทำลายโล่แล้วค่อยใช้จังหวะโจมตีต่อ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C11-04",
    "speaker": "ระบบ",
    "text": "รอยเท้าหยุดตรงเชิงทางขึ้น"
  },
  {
    "id": "C11-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C11-06",
    "speaker": "ผู้เล่น",
    "text": "รอยเท้าหยุดตรงเชิงทางขึ้น ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C11-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C12-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าเขี้ยวเมเปิล30ตัวที่ป่าโพรงไม้ แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C12-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C12-03",
    "speaker": "ลูน่า",
    "text": "มันมีจังหวะงับตาม อย่ารีบกลับเข้าไป ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C12-04",
    "speaker": "ระบบ",
    "text": "เครื่องหมายชุดนี้ชี้ต่อไปยังบันไดป่า"
  },
  {
    "id": "C12-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C12-06",
    "speaker": "ผู้เล่น",
    "text": "เครื่องหมายชุดนี้ชี้ต่อไปยังบันไดป่า ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C12-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลแถวนี้ครบแล้ว เดี๋ยวเราต่อเส้นทางไปบันไดป่ากัน"
  },
  {
    "id": "C13-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าแพร์เขี้ยวซ่อน18ตัวที่บันไดป่า แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C13-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C13-03",
    "speaker": "มีนา",
    "text": "ระวังจังหวะมันพุ่งออกจากพุ่ม ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C13-04",
    "speaker": "ระบบ",
    "text": "พุ่มไม้ไม่ได้บังขั้นแรกของทางขึ้นแล้ว"
  },
  {
    "id": "C13-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C13-06",
    "speaker": "ผู้เล่น",
    "text": "พุ่มไม้ไม่ได้บังขั้นแรกของทางขึ้นแล้ว ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C13-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C14-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าชะมดหางปล้อง23ตัวที่บันไดป่า แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C14-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C14-03",
    "speaker": "ไค",
    "text": "อย่ายืนรับการตวัดซ้ำ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C14-04",
    "speaker": "ระบบ",
    "text": "รอยบนขั้นหินยังเห็นชัดจากด้านล่าง"
  },
  {
    "id": "C14-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C14-06",
    "speaker": "ผู้เล่น",
    "text": "รอยบนขั้นหินยังเห็นชัดจากด้านล่าง ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C14-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C15-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าอสรพิษครีบคลื่น23ตัวที่บันไดป่า แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C15-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C15-03",
    "speaker": "ลูน่า",
    "text": "หลบแนวโจมตีแล้วเว้นทางถอยไว้ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C15-04",
    "speaker": "ระบบ",
    "text": "ริมทางยังมีพื้นที่เดินพ้นแนวน้ำ"
  },
  {
    "id": "C15-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C15-06",
    "speaker": "ผู้เล่น",
    "text": "ริมทางยังมีพื้นที่เดินพ้นแนวน้ำ ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C15-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C16-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่ากระรอกสนไฟ28ตัวที่บันไดป่า แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C16-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C16-03",
    "speaker": "มีนา",
    "text": "ถอยจากพื้นร้อนก่อนค่อยกลับเข้าไป ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C16-04",
    "speaker": "ระบบ",
    "text": "รอยไหม้หยุดอยู่ก่อนทางเลี้ยว"
  },
  {
    "id": "C16-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C16-06",
    "speaker": "ผู้เล่น",
    "text": "รอยไหม้หยุดอยู่ก่อนทางเลี้ยว ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C16-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C17-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าเหยี่ยวปีกวายุ28ตัวที่บันไดป่า แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C17-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C17-03",
    "speaker": "ไค",
    "text": "มองเงาและจังหวะพุ่ง ไม่ไล่ตามตรง ๆ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C17-04",
    "speaker": "ระบบ",
    "text": "จุดแคบมีที่ให้หลบข้างทาง"
  },
  {
    "id": "C17-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C17-06",
    "speaker": "ผู้เล่น",
    "text": "จุดแคบมีที่ให้หลบข้างทาง ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C17-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C18-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าแกะเขาสุริยัน33ตัวที่บันไดป่า แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C18-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C18-03",
    "speaker": "ลูน่า",
    "text": "มันง้างแรงกว่าตัวก่อนหน้า รอให้จบท่าก่อน ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C18-04",
    "speaker": "ระบบ",
    "text": "รอยทางบนยอดบันไดพาต่อไปทางหอคอย"
  },
  {
    "id": "C18-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C18-06",
    "speaker": "ผู้เล่น",
    "text": "รอยทางบนยอดบันไดพาต่อไปทางหอคอย ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C18-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลแถวนี้ครบแล้ว เดี๋ยวเราต่อเส้นทางไปหอคอยกัน"
  },
  {
    "id": "C19-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าตั๊กแตนเคียวดอกขาว21ตัวที่หอคอย แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C19-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C19-03",
    "speaker": "มีนา",
    "text": "ถอยให้พ้นแนวเคียวแล้วค่อยเข้าตี ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C19-04",
    "speaker": "ระบบ",
    "text": "ทางรอบฐานหอคอยยังเดินอ้อมได้"
  },
  {
    "id": "C19-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C19-06",
    "speaker": "ผู้เล่น",
    "text": "ทางรอบฐานหอคอยยังเดินอ้อมได้ ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C19-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C20-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าคางคกบ่อหิน26ตัวที่หอคอย แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C20-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C20-03",
    "speaker": "ไค",
    "text": "อย่ายืนค้างในวงโจมตี ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C20-04",
    "speaker": "ระบบ",
    "text": "พื้นรอบบ่อมีทางเดินแห้งอยู่ด้านหนึ่ง"
  },
  {
    "id": "C20-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C20-06",
    "speaker": "ผู้เล่น",
    "text": "พื้นรอบบ่อมีทางเดินแห้งอยู่ด้านหนึ่ง ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C20-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C21-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าค้างคาวปีกธง26ตัวที่หอคอย แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C21-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C21-03",
    "speaker": "ลูน่า",
    "text": "ระวังจังหวะบินย้อนกลับ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C21-04",
    "speaker": "ระบบ",
    "text": "เสาธงยังมองเห็นจากทางกลับ"
  },
  {
    "id": "C21-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C21-06",
    "speaker": "ผู้เล่น",
    "text": "เสาธงยังมองเห็นจากทางกลับ ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C21-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C22-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าตุ่นเกราะกระเบื้อง31ตัวที่หอคอย แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C22-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C22-03",
    "speaker": "มีนา",
    "text": "เกราะหนา ค่อย ๆ เปิดช่องหลังทำลายโล่ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C22-04",
    "speaker": "ระบบ",
    "text": "รอยกระเบื้องพาไปถึงจุดตรวจถัดไป"
  },
  {
    "id": "C22-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C22-06",
    "speaker": "ผู้เล่น",
    "text": "รอยกระเบื้องพาไปถึงจุดตรวจถัดไป ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C22-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C23-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าหุ่นฟางเคียวรวง31ตัวที่หอคอย แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C23-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C23-03",
    "speaker": "ไค",
    "text": "ระวังจังหวะเกี่ยวซ้ำหลังท่าแรก ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C23-04",
    "speaker": "ระบบ",
    "text": "แนวกำแพงมีช่องให้ถอยออกจากการโจมตี"
  },
  {
    "id": "C23-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C23-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกำแพงมีช่องให้ถอยออกจากการโจมตี ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C23-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C24-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าหมูป่าแผงเพลิง36ตัวที่หอคอย แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C24-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C24-03",
    "speaker": "ลูน่า",
    "text": "อย่ารับการพุ่งตรง ๆ เปิดทางถอยไว้ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C24-04",
    "speaker": "ระบบ",
    "text": "ทางฝั่งค่ายกระโจมไม่ถูกฝูงมอนขวางแล้ว"
  },
  {
    "id": "C24-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C24-06",
    "speaker": "ผู้เล่น",
    "text": "ทางฝั่งค่ายกระโจมไม่ถูกฝูงมอนขวางแล้ว ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C24-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลแถวนี้ครบแล้ว เดี๋ยวเราต่อเส้นทางไปค่ายกระโจมกัน"
  },
  {
    "id": "C25-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าหนูฉกเสบียง24ตัวที่ค่ายกระโจม แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C25-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C25-03",
    "speaker": "มีนา",
    "text": "อย่าไล่เข้าไปกลางฝูงเพราะมันเคลื่อนที่เร็ว ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C25-04",
    "speaker": "ระบบ",
    "text": "ข้างทางเกวียนยังมีรอยขนเสบียง"
  },
  {
    "id": "C25-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C25-06",
    "speaker": "ผู้เล่น",
    "text": "ข้างทางเกวียนยังมีรอยขนเสบียง ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C25-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C26-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าภูตหมัดคลื่น29ตัวที่ค่ายกระโจม แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C26-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C26-03",
    "speaker": "ไค",
    "text": "มันมีหมัดตาม เว้นระยะหลังหลบท่าแรก ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C26-04",
    "speaker": "ระบบ",
    "text": "ริมค่ายมีทางเลี่ยงพื้นที่โจมตี"
  },
  {
    "id": "C26-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C26-06",
    "speaker": "ผู้เล่น",
    "text": "ริมค่ายมีทางเลี่ยงพื้นที่โจมตี ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C26-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C27-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าบุปผางับเหยื่อ29ตัวที่ค่ายกระโจม แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C27-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C27-03",
    "speaker": "ลูน่า",
    "text": "หลบแนวงับก่อนเข้าโจมตี ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C27-04",
    "speaker": "ระบบ",
    "text": "ฝั่งทางเดินไม่มีพุ่มบังทางถอยแล้ว"
  },
  {
    "id": "C27-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C27-06",
    "speaker": "ผู้เล่น",
    "text": "ฝั่งทางเดินไม่มีพุ่มบังทางถอยแล้ว ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C27-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C28-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าหม้อเขมือบถ่าน34ตัวที่ค่ายกระโจม แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C28-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C28-03",
    "speaker": "มีนา",
    "text": "ออกจากพื้นที่ไฟก่อน ไม่ต้องรีบแลกดาเมจ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C28-04",
    "speaker": "ระบบ",
    "text": "บริเวณกองถ่านยังมีที่ให้เดินอ้อม"
  },
  {
    "id": "C28-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C28-06",
    "speaker": "ผู้เล่น",
    "text": "บริเวณกองถ่านยังมีที่ให้เดินอ้อม ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C28-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C29-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่ากงล้อวายุ34ตัวที่ค่ายกระโจม แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C29-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C29-03",
    "speaker": "ไค",
    "text": "มองทิศการหมุนและถอยออกจากแนวพุ่ง ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C29-04",
    "speaker": "ระบบ",
    "text": "รอยล้อกลับมาตรงกับทางเกวียน"
  },
  {
    "id": "C29-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C29-06",
    "speaker": "ผู้เล่น",
    "text": "รอยล้อกลับมาตรงกับทางเกวียน ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C29-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C30-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่ากระทิงผาแดง39ตัวที่ค่ายกระโจม แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C30-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C30-03",
    "speaker": "ลูน่า",
    "text": "อย่าขวางทางพุ่งของมัน เก็บสกิลไว้ตอนเสียจังหวะ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C30-04",
    "speaker": "ระบบ",
    "text": "ทางไปกังหันกลางผาเปิดให้ตรวจต่อได้"
  },
  {
    "id": "C30-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C30-06",
    "speaker": "ผู้เล่น",
    "text": "ทางไปกังหันกลางผาเปิดให้ตรวจต่อได้ ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C30-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลแถวนี้ครบแล้ว เดี๋ยวเราต่อเส้นทางไปกังหันกลางผากัน"
  },
  {
    "id": "C31-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่ากระสอบงับแป้ง27ตัวที่กังหันกลางผา แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C31-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C31-03",
    "speaker": "มีนา",
    "text": "รอมันเผยตัวแล้วค่อยโจมตี ไม่ยืนชิดค้าง ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C31-04",
    "speaker": "ระบบ",
    "text": "รอบที่วางกระสอบไม่มีฝูงขวางแล้ว"
  },
  {
    "id": "C31-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C31-06",
    "speaker": "ผู้เล่น",
    "text": "รอบที่วางกระสอบไม่มีฝูงขวางแล้ว ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C31-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C32-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าตุ๊กแกหางผา32ตัวที่กังหันกลางผา แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C32-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C32-03",
    "speaker": "ไค",
    "text": "อย่าถอยจนติดขอบผา ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C32-04",
    "speaker": "ระบบ",
    "text": "รอยเท้ายังพาเลียบผาได้จากพื้นดิน"
  },
  {
    "id": "C32-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C32-06",
    "speaker": "ผู้เล่น",
    "text": "รอยเท้ายังพาเลียบผาได้จากพื้นดิน ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C32-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C33-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าแมงป่องก้ามเมเปิล32ตัวที่กังหันกลางผา แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C33-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C33-03",
    "speaker": "ลูน่า",
    "text": "หลบแนวก้ามก่อนใช้สกิลหนัก ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C33-04",
    "speaker": "ระบบ",
    "text": "จุดเลี้ยวมีพื้นที่ให้หลบด้านข้าง"
  },
  {
    "id": "C33-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C33-06",
    "speaker": "ผู้เล่น",
    "text": "จุดเลี้ยวมีพื้นที่ให้หลบด้านข้าง ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C33-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C34-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่ากระเบนว่าว37ตัวที่กังหันกลางผา แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C34-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C34-03",
    "speaker": "มีนา",
    "text": "อย่าวิ่งตามเงาเข้าใกล้ขอบผา ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C34-04",
    "speaker": "ระบบ",
    "text": "ทางเลียบผามองเห็นจากทางกลับ"
  },
  {
    "id": "C34-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C34-06",
    "speaker": "ผู้เล่น",
    "text": "ทางเลียบผามองเห็นจากทางกลับ ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C34-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C35-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าแมวป่าหยาดหมอก37ตัวที่กังหันกลางผา แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C35-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C35-03",
    "speaker": "ไค",
    "text": "ระวังจังหวะตามซ้ำในหมอก ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C35-04",
    "speaker": "ระบบ",
    "text": "พ้นแนวหมอกแล้วเห็นจุดพักถัดไป"
  },
  {
    "id": "C35-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C35-06",
    "speaker": "ผู้เล่น",
    "text": "พ้นแนวหมอกแล้วเห็นจุดพักถัดไป ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C35-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C36-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าหุ่นกังหันหมัดไม้42ตัวที่กังหันกลางผา แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C36-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C36-03",
    "speaker": "ลูน่า",
    "text": "ท่าหมัดเป็นวงกว้าง ถอยให้พ้นก่อนกลับเข้าไป ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C36-04",
    "speaker": "ระบบ",
    "text": "ทางผ่านกังหันพาไปถึงป่ารากอำพัน"
  },
  {
    "id": "C36-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C36-06",
    "speaker": "ผู้เล่น",
    "text": "ทางผ่านกังหันพาไปถึงป่ารากอำพัน ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C36-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลแถวนี้ครบแล้ว เดี๋ยวเราต่อเส้นทางไปป่ารากอำพันกัน"
  },
  {
    "id": "C37-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าแมงกะพรุนโคมปลา30ตัวที่ป่ารากอำพัน แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C37-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C37-03",
    "speaker": "มีนา",
    "text": "ออกจากพื้นที่ฝนโจมตีแล้วค่อยเข้าทำดาเมจ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C37-04",
    "speaker": "ระบบ",
    "text": "แนวแสงยังมองเห็นจากจุดทางเข้า"
  },
  {
    "id": "C37-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C37-06",
    "speaker": "ผู้เล่น",
    "text": "แนวแสงยังมองเห็นจากจุดทางเข้า ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C37-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C38-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าผางับตาอำพัน35ตัวที่ป่ารากอำพัน แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C38-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C38-03",
    "speaker": "ไค",
    "text": "อย่ายืนตรงปากผาค้างนาน ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C38-04",
    "speaker": "ระบบ",
    "text": "ช่องผามีทางเดินอ้อมจากด้านข้าง"
  },
  {
    "id": "C38-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C38-06",
    "speaker": "ผู้เล่น",
    "text": "ช่องผามีทางเดินอ้อมจากด้านข้าง ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C38-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C39-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าโจรหน้าตอ35ตัวที่ป่ารากอำพัน แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C39-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C39-03",
    "speaker": "ลูน่า",
    "text": "เผื่อระยะตอนมันเหวี่ยงอาวุธกลับ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C39-04",
    "speaker": "ระบบ",
    "text": "รอยตอไม้ทำให้รู้ว่าทางเก่าอยู่ตรงไหน"
  },
  {
    "id": "C39-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C39-06",
    "speaker": "ผู้เล่น",
    "text": "รอยตอไม้ทำให้รู้ว่าทางเก่าอยู่ตรงไหน ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C39-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C40-01",
    "speaker": "มีนา",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าภูตขลุ่ยเบิร์ช40ตัวที่ป่ารากอำพัน แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C40-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C40-03",
    "speaker": "มีนา",
    "text": "ระวังพื้นที่โจมตีต่อเนื่อง ไม่ฝืนยืนตี ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C40-04",
    "speaker": "ระบบ",
    "text": "ทางเดินยังออกจากแนวเสียงได้สองด้าน"
  },
  {
    "id": "C40-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C40-06",
    "speaker": "ผู้เล่น",
    "text": "ทางเดินยังออกจากแนวเสียงได้สองด้าน ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C40-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C41-01",
    "speaker": "ไค",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่ากวางศิลาเขาเพลิง40ตัวที่ป่ารากอำพัน แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C41-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C41-03",
    "speaker": "ไค",
    "text": "หลบท่าเพลิงก่อนใช้จังหวะหลังโจมตี ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C41-04",
    "speaker": "ระบบ",
    "text": "รอยไหม้หยุดก่อนจุดตรวจสุดท้าย"
  },
  {
    "id": "C41-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C41-06",
    "speaker": "ผู้เล่น",
    "text": "รอยไหม้หยุดก่อนจุดตรวจสุดท้าย ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C41-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"
  },
  {
    "id": "C42-01",
    "speaker": "ลูน่า",
    "text": "รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่าภูตรากหัวใจอำพัน45ตัวที่ป่ารากอำพัน แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"
  },
  {
    "id": "C42-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"
  },
  {
    "id": "C42-03",
    "speaker": "ลูน่า",
    "text": "มีจังหวะตามหลายครั้ง แบ่งสกิลและยาไว้ให้พอ ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"
  },
  {
    "id": "C42-04",
    "speaker": "ระบบ",
    "text": "รอยทางทั้งหกแผนที่ต่อกันครบโดยยังไม่รู้ว่าใครทำไว้"
  },
  {
    "id": "C42-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"
  },
  {
    "id": "C42-06",
    "speaker": "ผู้เล่น",
    "text": "รอยทางทั้งหกแผนที่ต่อกันครบโดยยังไม่รู้ว่าใครทำไว้ ผมจดตำแหน่งไว้แล้วครับ"
  },
  {
    "id": "C42-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ รายงานทั้งหกพื้นที่ต่อกันแล้ว ส่วนคนที่ทำเครื่องหมายไว้ เรายังต้องหาคำตอบกันต่อ"
  },
  {
    "id": "RG43-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าด้วงมอสแร่ 20 ตัวที่ถ้ำผลึก แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG43-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG43-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG43-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG43-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG43-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG43-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG44-01",
    "speaker": "ไค",
    "text": "ช่วยล่าภูตโคมเหมือง 25 ตัวที่ถ้ำผลึก แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG44-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG44-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG44-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG44-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG44-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG44-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG45-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าเมล็ดอำพันตื่น 30 ตัวที่ถ้ำผลึก แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG45-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG45-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG45-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG45-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG45-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG45-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG46-01",
    "speaker": "มีนา",
    "text": "ช่วยล่ากระดิ่งเขี้ยวทอง 20 ตัวที่ทุ่งกระดิ่งเกสร แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG46-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG46-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG46-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG46-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG46-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG46-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG47-01",
    "speaker": "ไค",
    "text": "ช่วยล่าเคียวหมอกม่วง 25 ตัวที่ทุ่งกระดิ่งเกสร แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG47-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG47-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG47-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG47-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG47-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG47-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG48-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าบัวงับหยาดลวง 30 ตัวที่ทุ่งกระดิ่งเกสร แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG48-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG48-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG48-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG48-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG48-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG48-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG49-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าเมล็ดวิ่งใบพัด 20 ตัวที่เนินรวงลม แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG49-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG49-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG49-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG49-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG49-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG49-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG50-01",
    "speaker": "ไค",
    "text": "ช่วยล่าปูเข็มทิศ 25 ตัวที่เนินรวงลม แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG50-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG50-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG50-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG50-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG50-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG50-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG51-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าแกะเขาศิลา 30 ตัวที่เนินรวงลม แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG51-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG51-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG51-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG51-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG51-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG51-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG52-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าหอยเกราะลูกสน 20 ตัวที่หุบสนระฆังเก่า แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG52-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG52-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG52-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG52-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG52-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG52-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG53-01",
    "speaker": "ไค",
    "text": "ช่วยล่าแมงมุมยางอำพัน 25 ตัวที่หุบสนระฆังเก่า แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG53-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG53-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG53-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG53-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG53-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG53-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG54-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าเต่าระฆังโบราณ 30 ตัวที่หุบสนระฆังเก่า แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG54-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG54-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG54-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG54-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG54-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG54-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG55-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าภูตลักไฟ 20 ตัวที่แอ่งจันทร์สะท้อน แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG55-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG55-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG55-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG55-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG55-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG55-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG56-01",
    "speaker": "ไค",
    "text": "ช่วยล่าระลอกแฝด 25 ตัวที่แอ่งจันทร์สะท้อน แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG56-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG56-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG56-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG56-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG56-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG56-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG57-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าปากเหวกลืนแสง 30 ตัวที่แอ่งจันทร์สะท้อน แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG57-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG57-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG57-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG57-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG57-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG57-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG58-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าเมล็ดเหมยจอมงับ 20 ตัวที่เนินเหมยชายสน แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG58-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG58-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG58-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG58-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG58-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG58-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG59-01",
    "speaker": "ไค",
    "text": "ช่วยล่าหอยทากเปลือกสน 25 ตัวที่เนินเหมยชายสน แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG59-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG59-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG59-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG59-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG59-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG59-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG60-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าตอเหมยศิลา 30 ตัวที่เนินเหมยชายสน แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG60-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG60-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG60-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG60-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG60-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG60-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG61-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าผนึกอัคนีตื่น 20 ตัวที่ซากนครสุริยศิลา แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG61-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG61-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG61-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG61-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG61-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG61-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG62-01",
    "speaker": "ไค",
    "text": "ช่วยล่ามีมิคคัมภีร์ต้องห้าม 25 ตัวที่ซากนครสุริยศิลา แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG62-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG62-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG62-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG62-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG62-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG62-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG63-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าจักรพิทักษ์สุริยะ 30 ตัวที่ซากนครสุริยศิลา แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG63-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG63-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG63-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG63-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG63-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG63-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG64-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าเขี้ยวเมเปิล 20 ตัวที่ป่าพฤกษาบรรพกาล แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG64-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG64-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG64-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG64-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG64-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG64-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG65-01",
    "speaker": "ไค",
    "text": "ช่วยล่าเหยี่ยวปีกวายุ 25 ตัวที่ป่าพฤกษาบรรพกาล แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG65-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG65-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG65-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG65-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG65-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG65-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG66-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าแกะเขาสุริยัน 30 ตัวที่ป่าพฤกษาบรรพกาล แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG66-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG66-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG66-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG66-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG66-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG66-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG67-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าธงพรายหางคู่ 20 ตัวที่ที่ราบอัสนีบาต แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG67-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG67-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG67-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG67-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG67-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG67-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG68-01",
    "speaker": "ไค",
    "text": "ช่วยล่าขดเด้งล่อฟ้า 25 ตัวที่ที่ราบอัสนีบาต แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG68-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG68-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG68-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG68-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG68-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG68-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG69-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าทวารกลืนพายุ 30 ตัวที่ที่ราบอัสนีบาต แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG69-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG69-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG69-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG69-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG69-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG69-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG70-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าเมล็ดถ่านอัคนี 20 ตัวที่ลานผาอัคนี แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG70-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG70-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG70-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG70-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG70-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG70-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG71-01",
    "speaker": "ไค",
    "text": "ช่วยล่าบุปผาเถ้าร้อน 25 ตัวที่ลานผาอัคนี แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG71-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG71-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG71-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG71-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG71-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG71-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG72-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าภูตไอน้ำเดือด 30 ตัวที่ลานผาอัคนี แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG72-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG72-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG72-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG72-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG72-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG72-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG73-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าภูตเศษกลึง 20 ตัวที่เหมืองเกลียวเหล็ก แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG73-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG73-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG73-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG73-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG73-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG73-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG74-01",
    "speaker": "ไค",
    "text": "ช่วยล่ารอกตาโซ่ 25 ตัวที่เหมืองเกลียวเหล็ก แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG74-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG74-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG74-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG74-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG74-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG74-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG75-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าเขี้ยวเกลียวบรรพกาล 30 ตัวที่เหมืองเกลียวเหล็ก แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG75-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG75-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG75-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG75-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG75-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG75-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG76-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าพรายโคมหลงท่า 20 ตัวที่สุสานเรือวิญญาณ แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG76-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG76-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG76-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG76-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG76-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG76-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG77-01",
    "speaker": "ไค",
    "text": "ช่วยล่าระฆังกลืนเสียง 25 ตัวที่สุสานเรือวิญญาณ แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG77-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG77-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG77-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG77-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG77-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG77-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG78-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าสมอฉีกภพ 30 ตัวที่สุสานเรือวิญญาณ แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG78-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG78-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG78-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG78-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG78-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG78-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG79-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าละอองเกลือหลงแสง 20 ตัวที่แอ่งเกลือเหมันต์ แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG79-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG79-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG79-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG79-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG79-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG79-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG80-01",
    "speaker": "ไค",
    "text": "ช่วยล่าวังวนน้ำค้าง 25 ตัวที่แอ่งเกลือเหมันต์ แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG80-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG80-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG80-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG80-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG80-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG80-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG81-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่ากังวานร้าว 30 ตัวที่แอ่งเกลือเหมันต์ แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG81-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG81-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG81-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG81-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG81-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG81-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG82-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าโคมกลืนแสง 20 ตัวที่ศาลาม่านเงา แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG82-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG82-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG82-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG82-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG82-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG82-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG83-01",
    "speaker": "ไค",
    "text": "ช่วยล่าซุ้มศิลาเขมือบ 25 ตัวที่ศาลาม่านเงา แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG83-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG83-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG83-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG83-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG83-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG83-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG84-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าแพรคมธาร 30 ตัวที่ศาลาม่านเงา แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG84-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG84-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG84-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG84-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG84-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG84-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "RG95-01",
    "speaker": "มีนา",
    "text": "ช่วยล่าเศษศิลาเขี้ยวทมิฬ 20 ตัวที่หุบเขาศิลาหยก แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG95-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG95-03",
    "speaker": "มีนา",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG95-04",
    "speaker": "ระบบ",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม"
  },
  {
    "id": "RG95-05",
    "speaker": "มีนา",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG95-06",
    "speaker": "ผู้เล่น",
    "text": "แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิมครับ"
  },
  {
    "id": "RG95-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG96-01",
    "speaker": "ไค",
    "text": "ช่วยล่าเนตรผนึกบรรพกาล 25 ตัวที่หุบเขาศิลาหยก แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG96-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG96-03",
    "speaker": "ไค",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG96-04",
    "speaker": "ระบบ",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้"
  },
  {
    "id": "RG96-05",
    "speaker": "ไค",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG96-06",
    "speaker": "ผู้เล่น",
    "text": "แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้ครับ"
  },
  {
    "id": "RG96-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน"
  },
  {
    "id": "RG97-01",
    "speaker": "ลูน่า",
    "text": "ช่วยล่าอสูรวังวนหยก 30 ตัวที่หุบเขาศิลาหยก แล้วตรวจแนวล่าด้วยนะ"
  },
  {
    "id": "RG97-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะดูทางกลับไว้ด้วย"
  },
  {
    "id": "RG97-03",
    "speaker": "ลูน่า",
    "text": "เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้"
  },
  {
    "id": "RG97-04",
    "speaker": "ระบบ",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว"
  },
  {
    "id": "RG97-05",
    "speaker": "ลูน่า",
    "text": "กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง"
  },
  {
    "id": "RG97-06",
    "speaker": "ผู้เล่น",
    "text": "แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัวครับ"
  },
  {
    "id": "RG97-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย"
  },
  {
    "id": "SV85-01",
    "speaker": "มีนา",
    "text": "ช่วยไปดูจุดพักหน้าประตูศาลาม่านเงาที่ช่องผาพายุเหมันต์ให้หน่อย"
  },
  {
    "id": "SV85-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะจดทางกลับไว้ด้วย"
  },
  {
    "id": "SV85-03",
    "speaker": "มีนา",
    "text": "แถวนั้นยังไม่มีงานล่า แค่ไปดูทางแล้วกลับมารายงานก็พอ"
  },
  {
    "id": "SV85-04",
    "speaker": "ระบบ",
    "text": "จุดพักหน้าประตูศาลาม่านเงายังเดินถึงได้"
  },
  {
    "id": "SV85-05",
    "speaker": "มีนา",
    "text": "ไปถึงจุดพักแล้วใช่ไหม ทางเดินเป็นยังไงบ้าง"
  },
  {
    "id": "SV85-06",
    "speaker": "ผู้เล่น",
    "text": "จุดพักหน้าประตูศาลาม่านเงายังเดินถึงได้ครับ"
  },
  {
    "id": "SV85-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ คราวหน้าช่วยดูทางถัดไปอีกจุดนะ"
  },
  {
    "id": "SV86-01",
    "speaker": "ไค",
    "text": "ช่วยไปดูจุดพักหน้าประตูธารน้ำแข็งมงกุฎขาวที่ช่องผาพายุเหมันต์ให้หน่อย"
  },
  {
    "id": "SV86-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะจดทางกลับไว้ด้วย"
  },
  {
    "id": "SV86-03",
    "speaker": "ไค",
    "text": "แถวนั้นยังไม่มีงานล่า แค่ไปดูทางแล้วกลับมารายงานก็พอ"
  },
  {
    "id": "SV86-04",
    "speaker": "ระบบ",
    "text": "จุดพักหน้าประตูธารน้ำแข็งมงกุฎขาวยังเดินถึงได้"
  },
  {
    "id": "SV86-05",
    "speaker": "ไค",
    "text": "ไปถึงจุดพักแล้วใช่ไหม ทางเดินเป็นยังไงบ้าง"
  },
  {
    "id": "SV86-06",
    "speaker": "ผู้เล่น",
    "text": "จุดพักหน้าประตูธารน้ำแข็งมงกุฎขาวยังเดินถึงได้ครับ"
  },
  {
    "id": "SV86-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ เส้นทางสำรวจตรงนี้ครบแล้ว"
  },
  {
    "id": "SV87-01",
    "speaker": "ไค",
    "text": "ช่วยไปดูจุดพักหน้าประตูหุบสนระฆังเก่าที่สันเขาวิหคเมฆาให้หน่อย"
  },
  {
    "id": "SV87-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะจดทางกลับไว้ด้วย"
  },
  {
    "id": "SV87-03",
    "speaker": "ไค",
    "text": "แถวนั้นยังไม่มีงานล่า แค่ไปดูทางแล้วกลับมารายงานก็พอ"
  },
  {
    "id": "SV87-04",
    "speaker": "ระบบ",
    "text": "จุดพักหน้าประตูหุบสนระฆังเก่ายังเดินถึงได้"
  },
  {
    "id": "SV87-05",
    "speaker": "ไค",
    "text": "ไปถึงจุดพักแล้วใช่ไหม ทางเดินเป็นยังไงบ้าง"
  },
  {
    "id": "SV87-06",
    "speaker": "ผู้เล่น",
    "text": "จุดพักหน้าประตูหุบสนระฆังเก่ายังเดินถึงได้ครับ"
  },
  {
    "id": "SV87-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ คราวหน้าช่วยดูทางถัดไปอีกจุดนะ"
  },
  {
    "id": "SV88-01",
    "speaker": "ลูน่า",
    "text": "ช่วยไปดูจุดพักหน้าประตูธารน้ำแข็งมงกุฎขาวที่สันเขาวิหคเมฆาให้หน่อย"
  },
  {
    "id": "SV88-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะจดทางกลับไว้ด้วย"
  },
  {
    "id": "SV88-03",
    "speaker": "ลูน่า",
    "text": "แถวนั้นยังไม่มีงานล่า แค่ไปดูทางแล้วกลับมารายงานก็พอ"
  },
  {
    "id": "SV88-04",
    "speaker": "ระบบ",
    "text": "จุดพักหน้าประตูธารน้ำแข็งมงกุฎขาวยังเดินถึงได้"
  },
  {
    "id": "SV88-05",
    "speaker": "ลูน่า",
    "text": "ไปถึงจุดพักแล้วใช่ไหม ทางเดินเป็นยังไงบ้าง"
  },
  {
    "id": "SV88-06",
    "speaker": "ผู้เล่น",
    "text": "จุดพักหน้าประตูธารน้ำแข็งมงกุฎขาวยังเดินถึงได้ครับ"
  },
  {
    "id": "SV88-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ เส้นทางสำรวจตรงนี้ครบแล้ว"
  },
  {
    "id": "SV89-01",
    "speaker": "ลูน่า",
    "text": "ช่วยไปดูจุดพักหน้าประตูหุบสนระฆังเก่าที่หุบเขาศิลาหยกให้หน่อย"
  },
  {
    "id": "SV89-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะจดทางกลับไว้ด้วย"
  },
  {
    "id": "SV89-03",
    "speaker": "ลูน่า",
    "text": "แค่ไปดูทางแล้วกลับมารายงานก็พอ ระวังมอนระหว่างทางด้วยนะ"
  },
  {
    "id": "SV89-04",
    "speaker": "ระบบ",
    "text": "จุดพักหน้าประตูหุบสนระฆังเก่ายังเดินถึงได้"
  },
  {
    "id": "SV89-05",
    "speaker": "ลูน่า",
    "text": "ไปถึงจุดพักแล้วใช่ไหม ทางเดินเป็นยังไงบ้าง"
  },
  {
    "id": "SV89-06",
    "speaker": "ผู้เล่น",
    "text": "จุดพักหน้าประตูหุบสนระฆังเก่ายังเดินถึงได้ครับ"
  },
  {
    "id": "SV89-07",
    "speaker": "ลูน่า",
    "text": "ขอบคุณนะ คราวหน้าช่วยดูทางถัดไปอีกจุดนะ"
  },
  {
    "id": "SV90-01",
    "speaker": "มีนา",
    "text": "ช่วยไปดูจุดพักหน้าประตูทางตะวันออกที่หุบเขาศิลาหยกให้หน่อย"
  },
  {
    "id": "SV90-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะจดทางกลับไว้ด้วย"
  },
  {
    "id": "SV90-03",
    "speaker": "มีนา",
    "text": "แค่ไปดูทางแล้วกลับมารายงานก็พอ ระวังมอนระหว่างทางด้วยนะ"
  },
  {
    "id": "SV90-04",
    "speaker": "ระบบ",
    "text": "จุดพักหน้าประตูทางตะวันออกยังเดินถึงได้"
  },
  {
    "id": "SV90-05",
    "speaker": "มีนา",
    "text": "ไปถึงจุดพักแล้วใช่ไหม ทางเดินเป็นยังไงบ้าง"
  },
  {
    "id": "SV90-06",
    "speaker": "ผู้เล่น",
    "text": "จุดพักหน้าประตูทางตะวันออกยังเดินถึงได้ครับ"
  },
  {
    "id": "SV90-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ เส้นทางสำรวจตรงนี้ครบแล้ว"
  },
  {
    "id": "SV91-01",
    "speaker": "มีนา",
    "text": "ช่วยไปดูจุดพักหน้าประตูช่องผาพายุเหมันต์ที่ธารน้ำแข็งมงกุฎขาวให้หน่อย"
  },
  {
    "id": "SV91-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะจดทางกลับไว้ด้วย"
  },
  {
    "id": "SV91-03",
    "speaker": "มีนา",
    "text": "แถวนั้นยังไม่มีงานล่า แค่ไปดูทางแล้วกลับมารายงานก็พอ"
  },
  {
    "id": "SV91-04",
    "speaker": "ระบบ",
    "text": "จุดพักหน้าประตูช่องผาพายุเหมันต์ยังเดินถึงได้"
  },
  {
    "id": "SV91-05",
    "speaker": "มีนา",
    "text": "ไปถึงจุดพักแล้วใช่ไหม ทางเดินเป็นยังไงบ้าง"
  },
  {
    "id": "SV91-06",
    "speaker": "ผู้เล่น",
    "text": "จุดพักหน้าประตูช่องผาพายุเหมันต์ยังเดินถึงได้ครับ"
  },
  {
    "id": "SV91-07",
    "speaker": "มีนา",
    "text": "ขอบคุณนะ คราวหน้าช่วยดูทางถัดไปอีกจุดนะ"
  },
  {
    "id": "SV92-01",
    "speaker": "ไค",
    "text": "ช่วยไปดูจุดพักหน้าประตูสันเขาวิหคเมฆาที่ธารน้ำแข็งมงกุฎขาวให้หน่อย"
  },
  {
    "id": "SV92-02",
    "speaker": "ผู้เล่น",
    "text": "ได้ครับ ผมจะจดทางกลับไว้ด้วย"
  },
  {
    "id": "SV92-03",
    "speaker": "ไค",
    "text": "แถวนั้นยังไม่มีงานล่า แค่ไปดูทางแล้วกลับมารายงานก็พอ"
  },
  {
    "id": "SV92-04",
    "speaker": "ระบบ",
    "text": "จุดพักหน้าประตูสันเขาวิหคเมฆายังเดินถึงได้"
  },
  {
    "id": "SV92-05",
    "speaker": "ไค",
    "text": "ไปถึงจุดพักแล้วใช่ไหม ทางเดินเป็นยังไงบ้าง"
  },
  {
    "id": "SV92-06",
    "speaker": "ผู้เล่น",
    "text": "จุดพักหน้าประตูสันเขาวิหคเมฆายังเดินถึงได้ครับ"
  },
  {
    "id": "SV92-07",
    "speaker": "ไค",
    "text": "ขอบคุณนะ เส้นทางสำรวจตรงนี้ครบแล้ว"
  }
] as const;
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
export const MAIN_QUEST_REGIONAL_POINTS: Readonly<Record<string, MainQuestPoint>> = {
  "continuation-inspect-7": {
    "id": "continuation-inspect-7",
    "mapId": "hollowwood-01",
    "x": 6944,
    "y": 1120,
    "label": "จุดสำรวจเกาลัดหนาม"
  },
  "continuation-inspect-8": {
    "id": "continuation-inspect-8",
    "mapId": "hollowwood-01",
    "x": 7136,
    "y": 544,
    "label": "จุดสำรวจแตนปีกยาว"
  },
  "continuation-inspect-9": {
    "id": "continuation-inspect-9",
    "mapId": "hollowwood-01",
    "x": 1888,
    "y": 1376,
    "label": "จุดสำรวจปลาครีบค้ำ"
  },
  "continuation-inspect-10": {
    "id": "continuation-inspect-10",
    "mapId": "hollowwood-01",
    "x": 3424,
    "y": 1504,
    "label": "จุดสำรวจหนอนขอนไม้"
  },
  "continuation-inspect-11": {
    "id": "continuation-inspect-11",
    "mapId": "hollowwood-01",
    "x": 4256,
    "y": 3296,
    "label": "จุดสำรวจตัวนิ่มเกล็ดหิน"
  },
  "continuation-inspect-12": {
    "id": "continuation-inspect-12",
    "mapId": "hollowwood-01",
    "x": 1952,
    "y": 3168,
    "label": "จุดสำรวจเขี้ยวเมเปิล"
  },
  "continuation-inspect-13": {
    "id": "continuation-inspect-13",
    "mapId": "forest-stairs-01",
    "x": 2784,
    "y": 672,
    "label": "จุดสำรวจแพร์เขี้ยวซ่อน"
  },
  "continuation-inspect-14": {
    "id": "continuation-inspect-14",
    "mapId": "forest-stairs-01",
    "x": 4768,
    "y": 416,
    "label": "จุดสำรวจชะมดหางปล้อง"
  },
  "continuation-inspect-15": {
    "id": "continuation-inspect-15",
    "mapId": "forest-stairs-01",
    "x": 1248,
    "y": 608,
    "label": "จุดสำรวจอสรพิษครีบคลื่น"
  },
  "continuation-inspect-16": {
    "id": "continuation-inspect-16",
    "mapId": "forest-stairs-01",
    "x": 2592,
    "y": 1248,
    "label": "จุดสำรวจกระรอกสนไฟ"
  },
  "continuation-inspect-17": {
    "id": "continuation-inspect-17",
    "mapId": "forest-stairs-01",
    "x": 5664,
    "y": 2784,
    "label": "จุดสำรวจเหยี่ยวปีกวายุ"
  },
  "continuation-inspect-18": {
    "id": "continuation-inspect-18",
    "mapId": "forest-stairs-01",
    "x": 1632,
    "y": 3040,
    "label": "จุดสำรวจแกะเขาสุริยัน"
  },
  "continuation-inspect-19": {
    "id": "continuation-inspect-19",
    "mapId": "watchtower-01",
    "x": 2912,
    "y": 1312,
    "label": "จุดสำรวจตั๊กแตนเคียวดอกขาว"
  },
  "continuation-inspect-20": {
    "id": "continuation-inspect-20",
    "mapId": "watchtower-01",
    "x": 608,
    "y": 1056,
    "label": "จุดสำรวจคางคกบ่อหิน"
  },
  "continuation-inspect-21": {
    "id": "continuation-inspect-21",
    "mapId": "watchtower-01",
    "x": 3616,
    "y": 352,
    "label": "จุดสำรวจค้างคาวปีกธง"
  },
  "continuation-inspect-22": {
    "id": "continuation-inspect-22",
    "mapId": "watchtower-01",
    "x": 1952,
    "y": 2080,
    "label": "จุดสำรวจตุ่นเกราะกระเบื้อง"
  },
  "continuation-inspect-23": {
    "id": "continuation-inspect-23",
    "mapId": "watchtower-01",
    "x": 3424,
    "y": 672,
    "label": "จุดสำรวจหุ่นฟางเคียวรวง"
  },
  "continuation-inspect-24": {
    "id": "continuation-inspect-24",
    "mapId": "watchtower-01",
    "x": 1696,
    "y": 2080,
    "label": "จุดสำรวจหมูป่าแผงเพลิง"
  },
  "continuation-inspect-25": {
    "id": "continuation-inspect-25",
    "mapId": "caravan-camp-01",
    "x": 736,
    "y": 544,
    "label": "จุดสำรวจหนูฉกเสบียง"
  },
  "continuation-inspect-26": {
    "id": "continuation-inspect-26",
    "mapId": "caravan-camp-01",
    "x": 2976,
    "y": 1312,
    "label": "จุดสำรวจภูตหมัดคลื่น"
  },
  "continuation-inspect-27": {
    "id": "continuation-inspect-27",
    "mapId": "caravan-camp-01",
    "x": 2080,
    "y": 2528,
    "label": "จุดสำรวจบุปผางับเหยื่อ"
  },
  "continuation-inspect-28": {
    "id": "continuation-inspect-28",
    "mapId": "caravan-camp-01",
    "x": 4448,
    "y": 1888,
    "label": "จุดสำรวจหม้อเขมือบถ่าน"
  },
  "continuation-inspect-29": {
    "id": "continuation-inspect-29",
    "mapId": "caravan-camp-01",
    "x": 4896,
    "y": 544,
    "label": "จุดสำรวจกงล้อวายุ"
  },
  "continuation-inspect-30": {
    "id": "continuation-inspect-30",
    "mapId": "caravan-camp-01",
    "x": 7136,
    "y": 2656,
    "label": "จุดสำรวจกระทิงผาแดง"
  },
  "continuation-inspect-31": {
    "id": "continuation-inspect-31",
    "mapId": "windmill-bluff-01",
    "x": 352,
    "y": 2080,
    "label": "จุดสำรวจกระสอบงับแป้ง"
  },
  "continuation-inspect-32": {
    "id": "continuation-inspect-32",
    "mapId": "windmill-bluff-01",
    "x": 1952,
    "y": 2464,
    "label": "จุดสำรวจตุ๊กแกหางผา"
  },
  "continuation-inspect-33": {
    "id": "continuation-inspect-33",
    "mapId": "windmill-bluff-01",
    "x": 2080,
    "y": 672,
    "label": "จุดสำรวจแมงป่องก้ามเมเปิล"
  },
  "continuation-inspect-34": {
    "id": "continuation-inspect-34",
    "mapId": "windmill-bluff-01",
    "x": 4768,
    "y": 1440,
    "label": "จุดสำรวจกระเบนว่าว"
  },
  "continuation-inspect-35": {
    "id": "continuation-inspect-35",
    "mapId": "windmill-bluff-01",
    "x": 3808,
    "y": 736,
    "label": "จุดสำรวจแมวป่าหยาดหมอก"
  },
  "continuation-inspect-36": {
    "id": "continuation-inspect-36",
    "mapId": "windmill-bluff-01",
    "x": 2400,
    "y": 1888,
    "label": "จุดสำรวจหุ่นกังหันหมัดไม้"
  },
  "continuation-inspect-37": {
    "id": "continuation-inspect-37",
    "mapId": "amber-root-01",
    "x": 2912,
    "y": 3232,
    "label": "จุดสำรวจแมงกะพรุนโคมปลา"
  },
  "continuation-inspect-38": {
    "id": "continuation-inspect-38",
    "mapId": "amber-root-01",
    "x": 5728,
    "y": 2976,
    "label": "จุดสำรวจผางับตาอำพัน"
  },
  "continuation-inspect-39": {
    "id": "continuation-inspect-39",
    "mapId": "amber-root-01",
    "x": 6176,
    "y": 2272,
    "label": "จุดสำรวจโจรหน้าตอ"
  },
  "continuation-inspect-40": {
    "id": "continuation-inspect-40",
    "mapId": "amber-root-01",
    "x": 5472,
    "y": 992,
    "label": "จุดสำรวจภูตขลุ่ยเบิร์ช"
  },
  "continuation-inspect-41": {
    "id": "continuation-inspect-41",
    "mapId": "amber-root-01",
    "x": 1120,
    "y": 992,
    "label": "จุดสำรวจกวางศิลาเขาเพลิง"
  },
  "continuation-inspect-42": {
    "id": "continuation-inspect-42",
    "mapId": "amber-root-01",
    "x": 4576,
    "y": 1312,
    "label": "จุดสำรวจภูตรากหัวใจอำพัน"
  },
  "regional-inspect-crystal-cavern-01-1": {
    "id": "regional-inspect-crystal-cavern-01-1",
    "mapId": "crystal-cavern-01",
    "x": 420,
    "y": 1080,
    "label": "แนวล่าด้วงมอสแร่"
  },
  "regional-inspect-crystal-cavern-01-2": {
    "id": "regional-inspect-crystal-cavern-01-2",
    "mapId": "crystal-cavern-01",
    "x": 3300,
    "y": 1160,
    "label": "แนวล่าภูตโคมเหมือง"
  },
  "regional-inspect-crystal-cavern-01-3": {
    "id": "regional-inspect-crystal-cavern-01-3",
    "mapId": "crystal-cavern-01",
    "x": 3140,
    "y": 2040,
    "label": "แนวล่าเมล็ดอำพันตื่น"
  },
  "regional-inspect-pollen-bells-01-1": {
    "id": "regional-inspect-pollen-bells-01-1",
    "mapId": "pollen-bells-01",
    "x": 560,
    "y": 330,
    "label": "แนวล่ากระดิ่งเขี้ยวทอง"
  },
  "regional-inspect-pollen-bells-01-2": {
    "id": "regional-inspect-pollen-bells-01-2",
    "mapId": "pollen-bells-01",
    "x": 3380,
    "y": 2090,
    "label": "แนวล่าเคียวหมอกม่วง"
  },
  "regional-inspect-pollen-bells-01-3": {
    "id": "regional-inspect-pollen-bells-01-3",
    "mapId": "pollen-bells-01",
    "x": 2240,
    "y": 430,
    "label": "แนวล่าบัวงับหยาดลวง"
  },
  "regional-inspect-wind-rise-01-1": {
    "id": "regional-inspect-wind-rise-01-1",
    "mapId": "wind-rise-01",
    "x": 520,
    "y": 2410,
    "label": "แนวล่าเมล็ดวิ่งใบพัด"
  },
  "regional-inspect-wind-rise-01-2": {
    "id": "regional-inspect-wind-rise-01-2",
    "mapId": "wind-rise-01",
    "x": 1660,
    "y": 1970,
    "label": "แนวล่าปูเข็มทิศ"
  },
  "regional-inspect-wind-rise-01-3": {
    "id": "regional-inspect-wind-rise-01-3",
    "mapId": "wind-rise-01",
    "x": 500,
    "y": 490,
    "label": "แนวล่าแกะเขาศิลา"
  },
  "regional-inspect-bell-pines-01-1": {
    "id": "regional-inspect-bell-pines-01-1",
    "mapId": "bell-pines-01",
    "x": 4380,
    "y": 3480,
    "label": "แนวล่าหอยเกราะลูกสน"
  },
  "regional-inspect-bell-pines-01-2": {
    "id": "regional-inspect-bell-pines-01-2",
    "mapId": "bell-pines-01",
    "x": 4280,
    "y": 2100,
    "label": "แนวล่าแมงมุมยางอำพัน"
  },
  "regional-inspect-bell-pines-01-3": {
    "id": "regional-inspect-bell-pines-01-3",
    "mapId": "bell-pines-01",
    "x": 2620,
    "y": 880,
    "label": "แนวล่าเต่าระฆังโบราณ"
  },
  "regional-inspect-moon-mirror-01-1": {
    "id": "regional-inspect-moon-mirror-01-1",
    "mapId": "moon-mirror-01",
    "x": 4960,
    "y": 400,
    "label": "แนวล่าภูตลักไฟ"
  },
  "regional-inspect-moon-mirror-01-2": {
    "id": "regional-inspect-moon-mirror-01-2",
    "mapId": "moon-mirror-01",
    "x": 380,
    "y": 460,
    "label": "แนวล่าระลอกแฝด"
  },
  "regional-inspect-moon-mirror-01-3": {
    "id": "regional-inspect-moon-mirror-01-3",
    "mapId": "moon-mirror-01",
    "x": 6420,
    "y": 2640,
    "label": "แนวล่าปากเหวกลืนแสง"
  },
  "regional-inspect-plum-ridge-01-1": {
    "id": "regional-inspect-plum-ridge-01-1",
    "mapId": "plum-ridge-01",
    "x": 5060,
    "y": 2580,
    "label": "แนวล่าเมล็ดเหมยจอมงับ"
  },
  "regional-inspect-plum-ridge-01-2": {
    "id": "regional-inspect-plum-ridge-01-2",
    "mapId": "plum-ridge-01",
    "x": 3320,
    "y": 1880,
    "label": "แนวล่าหอยทากเปลือกสน"
  },
  "regional-inspect-plum-ridge-01-3": {
    "id": "regional-inspect-plum-ridge-01-3",
    "mapId": "plum-ridge-01",
    "x": 1420,
    "y": 1440,
    "label": "แนวล่าตอเหมยศิลา"
  },
  "regional-inspect-sun-ruins-01-1": {
    "id": "regional-inspect-sun-ruins-01-1",
    "mapId": "sun-ruins-01",
    "x": 6120,
    "y": 900,
    "label": "แนวล่าผนึกอัคนีตื่น"
  },
  "regional-inspect-sun-ruins-01-2": {
    "id": "regional-inspect-sun-ruins-01-2",
    "mapId": "sun-ruins-01",
    "x": 1940,
    "y": 1180,
    "label": "แนวล่ามีมิคคัมภีร์ต้องห้าม"
  },
  "regional-inspect-sun-ruins-01-3": {
    "id": "regional-inspect-sun-ruins-01-3",
    "mapId": "sun-ruins-01",
    "x": 2640,
    "y": 1800,
    "label": "แนวล่าจักรพิทักษ์สุริยะ"
  },
  "regional-inspect-wildwood-01-1": {
    "id": "regional-inspect-wildwood-01-1",
    "mapId": "wildwood-01",
    "x": 8620,
    "y": 1420,
    "label": "แนวล่าเขี้ยวเมเปิล"
  },
  "regional-inspect-wildwood-01-2": {
    "id": "regional-inspect-wildwood-01-2",
    "mapId": "wildwood-01",
    "x": 7060,
    "y": 1180,
    "label": "แนวล่าเหยี่ยวปีกวายุ"
  },
  "regional-inspect-wildwood-01-3": {
    "id": "regional-inspect-wildwood-01-3",
    "mapId": "wildwood-01",
    "x": 660,
    "y": 1980,
    "label": "แนวล่าแกะเขาสุริยัน"
  },
  "regional-inspect-thunder-plateau-01-1": {
    "id": "regional-inspect-thunder-plateau-01-1",
    "mapId": "thunder-plateau-01",
    "x": 4350,
    "y": 300,
    "label": "แนวล่าธงพรายหางคู่"
  },
  "regional-inspect-thunder-plateau-01-2": {
    "id": "regional-inspect-thunder-plateau-01-2",
    "mapId": "thunder-plateau-01",
    "x": 510,
    "y": 300,
    "label": "แนวล่าขดเด้งล่อฟ้า"
  },
  "regional-inspect-thunder-plateau-01-3": {
    "id": "regional-inspect-thunder-plateau-01-3",
    "mapId": "thunder-plateau-01",
    "x": 6110,
    "y": 340,
    "label": "แนวล่าทวารกลืนพายุ"
  },
  "regional-inspect-embercliff-flats-01-1": {
    "id": "regional-inspect-embercliff-flats-01-1",
    "mapId": "embercliff-flats-01",
    "x": 7270,
    "y": 410,
    "label": "แนวล่าเมล็ดถ่านอัคนี"
  },
  "regional-inspect-embercliff-flats-01-2": {
    "id": "regional-inspect-embercliff-flats-01-2",
    "mapId": "embercliff-flats-01",
    "x": 5110,
    "y": 330,
    "label": "แนวล่าบุปผาเถ้าร้อน"
  },
  "regional-inspect-embercliff-flats-01-3": {
    "id": "regional-inspect-embercliff-flats-01-3",
    "mapId": "embercliff-flats-01",
    "x": 1390,
    "y": 3450,
    "label": "แนวล่าภูตไอน้ำเดือด"
  },
  "regional-inspect-ironwhorl-quarry-01-1": {
    "id": "regional-inspect-ironwhorl-quarry-01-1",
    "mapId": "ironwhorl-quarry-01",
    "x": 4700,
    "y": 330,
    "label": "แนวล่าภูตเศษกลึง"
  },
  "regional-inspect-ironwhorl-quarry-01-2": {
    "id": "regional-inspect-ironwhorl-quarry-01-2",
    "mapId": "ironwhorl-quarry-01",
    "x": 3560,
    "y": 2090,
    "label": "แนวล่ารอกตาโซ่"
  },
  "regional-inspect-ironwhorl-quarry-01-3": {
    "id": "regional-inspect-ironwhorl-quarry-01-3",
    "mapId": "ironwhorl-quarry-01",
    "x": 560,
    "y": 330,
    "label": "แนวล่าเขี้ยวเกลียวบรรพกาล"
  },
  "regional-inspect-spirit-wreck-01-1": {
    "id": "regional-inspect-spirit-wreck-01-1",
    "mapId": "spirit-wreck-01",
    "x": 2680,
    "y": 380,
    "label": "แนวล่าพรายโคมหลงท่า"
  },
  "regional-inspect-spirit-wreck-01-2": {
    "id": "regional-inspect-spirit-wreck-01-2",
    "mapId": "spirit-wreck-01",
    "x": 420,
    "y": 440,
    "label": "แนวล่าระฆังกลืนเสียง"
  },
  "regional-inspect-spirit-wreck-01-3": {
    "id": "regional-inspect-spirit-wreck-01-3",
    "mapId": "spirit-wreck-01",
    "x": 6420,
    "y": 800,
    "label": "แนวล่าสมอฉีกภพ"
  },
  "regional-inspect-frostglass-basin-01-1": {
    "id": "regional-inspect-frostglass-basin-01-1",
    "mapId": "frostglass-basin-01",
    "x": 1380,
    "y": 490,
    "label": "แนวล่าละอองเกลือหลงแสง"
  },
  "regional-inspect-frostglass-basin-01-2": {
    "id": "regional-inspect-frostglass-basin-01-2",
    "mapId": "frostglass-basin-01",
    "x": 5060,
    "y": 410,
    "label": "แนวล่าวังวนน้ำค้าง"
  },
  "regional-inspect-frostglass-basin-01-3": {
    "id": "regional-inspect-frostglass-basin-01-3",
    "mapId": "frostglass-basin-01",
    "x": 2240,
    "y": 1090,
    "label": "แนวล่ากังวานร้าว"
  },
  "regional-inspect-shadowveil-pavilion-01-1": {
    "id": "regional-inspect-shadowveil-pavilion-01-1",
    "mapId": "shadowveil-pavilion-01",
    "x": 5580,
    "y": 2600,
    "label": "แนวล่าโคมกลืนแสง"
  },
  "regional-inspect-shadowveil-pavilion-01-2": {
    "id": "regional-inspect-shadowveil-pavilion-01-2",
    "mapId": "shadowveil-pavilion-01",
    "x": 860,
    "y": 860,
    "label": "แนวล่าซุ้มศิลาเขมือบ"
  },
  "regional-inspect-shadowveil-pavilion-01-3": {
    "id": "regional-inspect-shadowveil-pavilion-01-3",
    "mapId": "shadowveil-pavilion-01",
    "x": 7020,
    "y": 2620,
    "label": "แนวล่าแพรคมธาร"
  },
  "regional-inspect-jadecrag-valley-01-1": {
    "id": "regional-inspect-jadecrag-valley-01-1",
    "mapId": "jadecrag-valley-01",
    "x": 1350,
    "y": 310,
    "label": "แนวล่าเศษศิลาเขี้ยวทมิฬ"
  },
  "regional-inspect-jadecrag-valley-01-2": {
    "id": "regional-inspect-jadecrag-valley-01-2",
    "mapId": "jadecrag-valley-01",
    "x": 3670,
    "y": 350,
    "label": "แนวล่าเนตรผนึกบรรพกาล"
  },
  "regional-inspect-jadecrag-valley-01-3": {
    "id": "regional-inspect-jadecrag-valley-01-3",
    "mapId": "jadecrag-valley-01",
    "x": 1750,
    "y": 4310,
    "label": "แนวล่าอสูรวังวนหยก"
  },
  "survey-inspect-winterstorm-pass-01-1": {
    "id": "survey-inspect-winterstorm-pass-01-1",
    "mapId": "winterstorm-pass-01",
    "x": 4748,
    "y": 4132,
    "label": "จุดพักหน้าประตูศาลาม่านเงา"
  },
  "survey-inspect-winterstorm-pass-01-2": {
    "id": "survey-inspect-winterstorm-pass-01-2",
    "mapId": "winterstorm-pass-01",
    "x": 4270,
    "y": 552,
    "label": "จุดพักหน้าประตูธารน้ำแข็งมงกุฎขาว"
  },
  "survey-inspect-cloudwing-ridge-01-1": {
    "id": "survey-inspect-cloudwing-ridge-01-1",
    "mapId": "cloudwing-ridge-01",
    "x": 6091,
    "y": 6124,
    "label": "จุดพักหน้าประตูหุบสนระฆังเก่า"
  },
  "survey-inspect-cloudwing-ridge-01-2": {
    "id": "survey-inspect-cloudwing-ridge-01-2",
    "mapId": "cloudwing-ridge-01",
    "x": 11235,
    "y": 3565,
    "label": "จุดพักหน้าประตูธารน้ำแข็งมงกุฎขาว"
  },
  "survey-inspect-jadecrag-valley-01-1": {
    "id": "survey-inspect-jadecrag-valley-01-1",
    "mapId": "jadecrag-valley-01",
    "x": 588,
    "y": 2228,
    "label": "จุดพักหน้าประตูหุบสนระฆังเก่า"
  },
  "survey-inspect-jadecrag-valley-01-2": {
    "id": "survey-inspect-jadecrag-valley-01-2",
    "mapId": "jadecrag-valley-01",
    "x": 7619,
    "y": 1396,
    "label": "จุดพักหน้าประตูทางตะวันออก"
  },
  "survey-inspect-whitecrown-glacier-01-1": {
    "id": "survey-inspect-whitecrown-glacier-01-1",
    "mapId": "whitecrown-glacier-01",
    "x": 6279,
    "y": 6269,
    "label": "จุดพักหน้าประตูช่องผาพายุเหมันต์"
  },
  "survey-inspect-whitecrown-glacier-01-2": {
    "id": "survey-inspect-whitecrown-glacier-01-2",
    "mapId": "whitecrown-glacier-01",
    "x": 887,
    "y": 3640,
    "label": "จุดพักหน้าประตูสันเขาวิหคเมฆา"
  }
} as const;
export const MAIN_QUEST_REGIONAL_TARGETS: Readonly<Record<string, MainQuestPoint>> = {
  "main-return-07": {
    "id": "hunt-main-return-07",
    "mapId": "hollowwood-01",
    "x": 6944,
    "y": 1120,
    "label": "เกาลัดหนาม Lv10–12"
  },
  "main-return-08": {
    "id": "hunt-main-return-08",
    "mapId": "hollowwood-01",
    "x": 7136,
    "y": 544,
    "label": "แตนปีกยาว Lv11–13"
  },
  "main-return-09": {
    "id": "hunt-main-return-09",
    "mapId": "hollowwood-01",
    "x": 1888,
    "y": 1376,
    "label": "ปลาครีบค้ำ Lv12–14"
  },
  "main-return-10": {
    "id": "hunt-main-return-10",
    "mapId": "hollowwood-01",
    "x": 3424,
    "y": 1504,
    "label": "หนอนขอนไม้ Lv13–15"
  },
  "main-return-11": {
    "id": "hunt-main-return-11",
    "mapId": "hollowwood-01",
    "x": 4256,
    "y": 3296,
    "label": "ตัวนิ่มเกล็ดหิน Lv14–16"
  },
  "main-return-12": {
    "id": "hunt-main-return-12",
    "mapId": "hollowwood-01",
    "x": 1952,
    "y": 3168,
    "label": "เขี้ยวเมเปิล Lv15–17"
  },
  "main-return-13": {
    "id": "hunt-main-return-13",
    "mapId": "forest-stairs-01",
    "x": 2784,
    "y": 672,
    "label": "แพร์เขี้ยวซ่อน Lv16–18"
  },
  "main-return-14": {
    "id": "hunt-main-return-14",
    "mapId": "forest-stairs-01",
    "x": 4768,
    "y": 416,
    "label": "ชะมดหางปล้อง Lv17–18"
  },
  "main-return-15": {
    "id": "hunt-main-return-15",
    "mapId": "forest-stairs-01",
    "x": 1248,
    "y": 608,
    "label": "อสรพิษครีบคลื่น Lv18–19"
  },
  "main-return-16": {
    "id": "hunt-main-return-16",
    "mapId": "forest-stairs-01",
    "x": 2592,
    "y": 1248,
    "label": "กระรอกสนไฟ Lv19–20"
  },
  "main-return-17": {
    "id": "hunt-main-return-17",
    "mapId": "forest-stairs-01",
    "x": 5664,
    "y": 2784,
    "label": "เหยี่ยวปีกวายุ Lv20"
  },
  "main-return-18": {
    "id": "hunt-main-return-18",
    "mapId": "forest-stairs-01",
    "x": 1632,
    "y": 3040,
    "label": "แกะเขาสุริยัน Lv21"
  },
  "main-return-19": {
    "id": "hunt-main-return-19",
    "mapId": "watchtower-01",
    "x": 2912,
    "y": 1312,
    "label": "ตั๊กแตนเคียวดอกขาว Lv21–22"
  },
  "main-return-20": {
    "id": "hunt-main-return-20",
    "mapId": "watchtower-01",
    "x": 608,
    "y": 1056,
    "label": "คางคกบ่อหิน Lv23"
  },
  "main-return-21": {
    "id": "hunt-main-return-21",
    "mapId": "watchtower-01",
    "x": 3616,
    "y": 352,
    "label": "ค้างคาวปีกธง Lv23–24"
  },
  "main-return-22": {
    "id": "hunt-main-return-22",
    "mapId": "watchtower-01",
    "x": 1952,
    "y": 2080,
    "label": "ตุ่นเกราะกระเบื้อง Lv24–25"
  },
  "main-return-23": {
    "id": "hunt-main-return-23",
    "mapId": "watchtower-01",
    "x": 3424,
    "y": 672,
    "label": "หุ่นฟางเคียวรวง Lv25"
  },
  "main-return-24": {
    "id": "hunt-main-return-24",
    "mapId": "watchtower-01",
    "x": 1696,
    "y": 2080,
    "label": "หมูป่าแผงเพลิง Lv26"
  },
  "main-return-25": {
    "id": "hunt-main-return-25",
    "mapId": "caravan-camp-01",
    "x": 736,
    "y": 544,
    "label": "หนูฉกเสบียง Lv26–28"
  },
  "main-return-26": {
    "id": "hunt-main-return-26",
    "mapId": "caravan-camp-01",
    "x": 2976,
    "y": 1312,
    "label": "ภูตหมัดคลื่น Lv27–28"
  },
  "main-return-27": {
    "id": "hunt-main-return-27",
    "mapId": "caravan-camp-01",
    "x": 2080,
    "y": 2528,
    "label": "บุปผางับเหยื่อ Lv28–29"
  },
  "main-return-28": {
    "id": "hunt-main-return-28",
    "mapId": "caravan-camp-01",
    "x": 4448,
    "y": 1888,
    "label": "หม้อเขมือบถ่าน Lv29–30"
  },
  "main-return-29": {
    "id": "hunt-main-return-29",
    "mapId": "caravan-camp-01",
    "x": 4896,
    "y": 544,
    "label": "กงล้อวายุ Lv30–31"
  },
  "main-return-30": {
    "id": "hunt-main-return-30",
    "mapId": "caravan-camp-01",
    "x": 7136,
    "y": 2656,
    "label": "กระทิงผาแดง Lv31–32"
  },
  "main-return-31": {
    "id": "hunt-main-return-31",
    "mapId": "windmill-bluff-01",
    "x": 352,
    "y": 2080,
    "label": "กระสอบงับแป้ง Lv31–33"
  },
  "main-return-32": {
    "id": "hunt-main-return-32",
    "mapId": "windmill-bluff-01",
    "x": 1952,
    "y": 2464,
    "label": "ตุ๊กแกหางผา Lv32–33"
  },
  "main-return-33": {
    "id": "hunt-main-return-33",
    "mapId": "windmill-bluff-01",
    "x": 2080,
    "y": 672,
    "label": "แมงป่องก้ามเมเปิล Lv33"
  },
  "main-return-34": {
    "id": "hunt-main-return-34",
    "mapId": "windmill-bluff-01",
    "x": 4768,
    "y": 1440,
    "label": "กระเบนว่าว Lv34–35"
  },
  "main-return-35": {
    "id": "hunt-main-return-35",
    "mapId": "windmill-bluff-01",
    "x": 3808,
    "y": 736,
    "label": "แมวป่าหยาดหมอก Lv35–36"
  },
  "main-return-36": {
    "id": "hunt-main-return-36",
    "mapId": "windmill-bluff-01",
    "x": 2400,
    "y": 1888,
    "label": "หุ่นกังหันหมัดไม้ Lv36–37"
  },
  "main-return-37": {
    "id": "hunt-main-return-37",
    "mapId": "amber-root-01",
    "x": 2912,
    "y": 3232,
    "label": "แมงกะพรุนโคมปลา Lv36–38"
  },
  "main-return-38": {
    "id": "hunt-main-return-38",
    "mapId": "amber-root-01",
    "x": 5728,
    "y": 2976,
    "label": "ผางับตาอำพัน Lv37–38"
  },
  "main-return-39": {
    "id": "hunt-main-return-39",
    "mapId": "amber-root-01",
    "x": 6176,
    "y": 2272,
    "label": "โจรหน้าตอ Lv38–39"
  },
  "main-return-40": {
    "id": "hunt-main-return-40",
    "mapId": "amber-root-01",
    "x": 5472,
    "y": 992,
    "label": "ภูตขลุ่ยเบิร์ช Lv39–40"
  },
  "main-return-41": {
    "id": "hunt-main-return-41",
    "mapId": "amber-root-01",
    "x": 1120,
    "y": 992,
    "label": "กวางศิลาเขาเพลิง Lv40–41"
  },
  "main-return-42": {
    "id": "hunt-main-return-42",
    "mapId": "amber-root-01",
    "x": 4576,
    "y": 1312,
    "label": "ภูตรากหัวใจอำพัน Lv41–42"
  },
  "regional-crystal-cavern-01-01": {
    "id": "hunt-regional-crystal-cavern-01-01",
    "mapId": "crystal-cavern-01",
    "x": 420,
    "y": 1080,
    "label": "ด้วงมอสแร่ Lv10–12"
  },
  "regional-crystal-cavern-01-02": {
    "id": "hunt-regional-crystal-cavern-01-02",
    "mapId": "crystal-cavern-01",
    "x": 3300,
    "y": 1160,
    "label": "ภูตโคมเหมือง Lv13–15"
  },
  "regional-crystal-cavern-01-03": {
    "id": "hunt-regional-crystal-cavern-01-03",
    "mapId": "crystal-cavern-01",
    "x": 3140,
    "y": 2040,
    "label": "เมล็ดอำพันตื่น Lv15–17"
  },
  "regional-pollen-bells-01-01": {
    "id": "hunt-regional-pollen-bells-01-01",
    "mapId": "pollen-bells-01",
    "x": 560,
    "y": 330,
    "label": "กระดิ่งเขี้ยวทอง Lv35–36"
  },
  "regional-pollen-bells-01-02": {
    "id": "hunt-regional-pollen-bells-01-02",
    "mapId": "pollen-bells-01",
    "x": 3380,
    "y": 2090,
    "label": "เคียวหมอกม่วง Lv36–38"
  },
  "regional-pollen-bells-01-03": {
    "id": "hunt-regional-pollen-bells-01-03",
    "mapId": "pollen-bells-01",
    "x": 2240,
    "y": 430,
    "label": "บัวงับหยาดลวง Lv38–39"
  },
  "regional-wind-rise-01-01": {
    "id": "hunt-regional-wind-rise-01-01",
    "mapId": "wind-rise-01",
    "x": 520,
    "y": 2410,
    "label": "เมล็ดวิ่งใบพัด Lv36–38"
  },
  "regional-wind-rise-01-02": {
    "id": "hunt-regional-wind-rise-01-02",
    "mapId": "wind-rise-01",
    "x": 1660,
    "y": 1970,
    "label": "ปูเข็มทิศ Lv38–40"
  },
  "regional-wind-rise-01-03": {
    "id": "hunt-regional-wind-rise-01-03",
    "mapId": "wind-rise-01",
    "x": 500,
    "y": 490,
    "label": "แกะเขาศิลา Lv40–42"
  },
  "regional-bell-pines-01-01": {
    "id": "hunt-regional-bell-pines-01-01",
    "mapId": "bell-pines-01",
    "x": 4380,
    "y": 3480,
    "label": "หอยเกราะลูกสน Lv36–37"
  },
  "regional-bell-pines-01-02": {
    "id": "hunt-regional-bell-pines-01-02",
    "mapId": "bell-pines-01",
    "x": 4280,
    "y": 2100,
    "label": "แมงมุมยางอำพัน Lv39–40"
  },
  "regional-bell-pines-01-03": {
    "id": "hunt-regional-bell-pines-01-03",
    "mapId": "bell-pines-01",
    "x": 2620,
    "y": 880,
    "label": "เต่าระฆังโบราณ Lv40–42"
  },
  "regional-moon-mirror-01-01": {
    "id": "hunt-regional-moon-mirror-01-01",
    "mapId": "moon-mirror-01",
    "x": 4960,
    "y": 400,
    "label": "ภูตลักไฟ Lv38–39"
  },
  "regional-moon-mirror-01-02": {
    "id": "hunt-regional-moon-mirror-01-02",
    "mapId": "moon-mirror-01",
    "x": 380,
    "y": 460,
    "label": "ระลอกแฝด Lv40–42"
  },
  "regional-moon-mirror-01-03": {
    "id": "hunt-regional-moon-mirror-01-03",
    "mapId": "moon-mirror-01",
    "x": 6420,
    "y": 2640,
    "label": "ปากเหวกลืนแสง Lv44–46"
  },
  "regional-plum-ridge-01-01": {
    "id": "hunt-regional-plum-ridge-01-01",
    "mapId": "plum-ridge-01",
    "x": 5060,
    "y": 2580,
    "label": "เมล็ดเหมยจอมงับ Lv40–42"
  },
  "regional-plum-ridge-01-02": {
    "id": "hunt-regional-plum-ridge-01-02",
    "mapId": "plum-ridge-01",
    "x": 3320,
    "y": 1880,
    "label": "หอยทากเปลือกสน Lv44–46"
  },
  "regional-plum-ridge-01-03": {
    "id": "hunt-regional-plum-ridge-01-03",
    "mapId": "plum-ridge-01",
    "x": 1420,
    "y": 1440,
    "label": "ตอเหมยศิลา Lv47–49"
  },
  "regional-sun-ruins-01-01": {
    "id": "hunt-regional-sun-ruins-01-01",
    "mapId": "sun-ruins-01",
    "x": 6120,
    "y": 900,
    "label": "ผนึกอัคนีตื่น Lv42–44"
  },
  "regional-sun-ruins-01-02": {
    "id": "hunt-regional-sun-ruins-01-02",
    "mapId": "sun-ruins-01",
    "x": 1940,
    "y": 1180,
    "label": "มีมิคคัมภีร์ต้องห้าม Lv46–48"
  },
  "regional-sun-ruins-01-03": {
    "id": "hunt-regional-sun-ruins-01-03",
    "mapId": "sun-ruins-01",
    "x": 2640,
    "y": 1800,
    "label": "จักรพิทักษ์สุริยะ Lv50–52"
  },
  "regional-wildwood-01-01": {
    "id": "hunt-regional-wildwood-01-01",
    "mapId": "wildwood-01",
    "x": 8620,
    "y": 1420,
    "label": "เขี้ยวเมเปิล Lv16–17"
  },
  "regional-wildwood-01-02": {
    "id": "hunt-regional-wildwood-01-02",
    "mapId": "wildwood-01",
    "x": 7060,
    "y": 1180,
    "label": "เหยี่ยวปีกวายุ Lv18–19"
  },
  "regional-wildwood-01-03": {
    "id": "hunt-regional-wildwood-01-03",
    "mapId": "wildwood-01",
    "x": 660,
    "y": 1980,
    "label": "แกะเขาสุริยัน Lv20"
  },
  "regional-thunder-plateau-01-01": {
    "id": "hunt-regional-thunder-plateau-01-01",
    "mapId": "thunder-plateau-01",
    "x": 4350,
    "y": 300,
    "label": "ธงพรายหางคู่ Lv39–40"
  },
  "regional-thunder-plateau-01-02": {
    "id": "hunt-regional-thunder-plateau-01-02",
    "mapId": "thunder-plateau-01",
    "x": 510,
    "y": 300,
    "label": "ขดเด้งล่อฟ้า Lv41–43"
  },
  "regional-thunder-plateau-01-03": {
    "id": "hunt-regional-thunder-plateau-01-03",
    "mapId": "thunder-plateau-01",
    "x": 6110,
    "y": 340,
    "label": "ทวารกลืนพายุ Lv46–48"
  },
  "regional-embercliff-flats-01-01": {
    "id": "hunt-regional-embercliff-flats-01-01",
    "mapId": "embercliff-flats-01",
    "x": 7270,
    "y": 410,
    "label": "เมล็ดถ่านอัคนี Lv47–48"
  },
  "regional-embercliff-flats-01-02": {
    "id": "hunt-regional-embercliff-flats-01-02",
    "mapId": "embercliff-flats-01",
    "x": 5110,
    "y": 330,
    "label": "บุปผาเถ้าร้อน Lv48–50"
  },
  "regional-embercliff-flats-01-03": {
    "id": "hunt-regional-embercliff-flats-01-03",
    "mapId": "embercliff-flats-01",
    "x": 1390,
    "y": 3450,
    "label": "ภูตไอน้ำเดือด Lv50–52"
  },
  "regional-ironwhorl-quarry-01-01": {
    "id": "hunt-regional-ironwhorl-quarry-01-01",
    "mapId": "ironwhorl-quarry-01",
    "x": 4700,
    "y": 330,
    "label": "ภูตเศษกลึง Lv36–37"
  },
  "regional-ironwhorl-quarry-01-02": {
    "id": "hunt-regional-ironwhorl-quarry-01-02",
    "mapId": "ironwhorl-quarry-01",
    "x": 3560,
    "y": 2090,
    "label": "รอกตาโซ่ Lv38–40"
  },
  "regional-ironwhorl-quarry-01-03": {
    "id": "hunt-regional-ironwhorl-quarry-01-03",
    "mapId": "ironwhorl-quarry-01",
    "x": 560,
    "y": 330,
    "label": "เขี้ยวเกลียวบรรพกาล Lv42–44"
  },
  "regional-spirit-wreck-01-01": {
    "id": "hunt-regional-spirit-wreck-01-01",
    "mapId": "spirit-wreck-01",
    "x": 2680,
    "y": 380,
    "label": "พรายโคมหลงท่า Lv39–40"
  },
  "regional-spirit-wreck-01-02": {
    "id": "hunt-regional-spirit-wreck-01-02",
    "mapId": "spirit-wreck-01",
    "x": 420,
    "y": 440,
    "label": "ระฆังกลืนเสียง Lv41–43"
  },
  "regional-spirit-wreck-01-03": {
    "id": "hunt-regional-spirit-wreck-01-03",
    "mapId": "spirit-wreck-01",
    "x": 6420,
    "y": 800,
    "label": "สมอฉีกภพ Lv43–46"
  },
  "regional-frostglass-basin-01-01": {
    "id": "hunt-regional-frostglass-basin-01-01",
    "mapId": "frostglass-basin-01",
    "x": 1380,
    "y": 490,
    "label": "ละอองเกลือหลงแสง Lv42–43"
  },
  "regional-frostglass-basin-01-02": {
    "id": "hunt-regional-frostglass-basin-01-02",
    "mapId": "frostglass-basin-01",
    "x": 5060,
    "y": 410,
    "label": "วังวนน้ำค้าง Lv44–46"
  },
  "regional-frostglass-basin-01-03": {
    "id": "hunt-regional-frostglass-basin-01-03",
    "mapId": "frostglass-basin-01",
    "x": 2240,
    "y": 1090,
    "label": "กังวานร้าว Lv47–49"
  },
  "regional-shadowveil-pavilion-01-01": {
    "id": "hunt-regional-shadowveil-pavilion-01-01",
    "mapId": "shadowveil-pavilion-01",
    "x": 5580,
    "y": 2600,
    "label": "โคมกลืนแสง Lv45–47"
  },
  "regional-shadowveil-pavilion-01-02": {
    "id": "hunt-regional-shadowveil-pavilion-01-02",
    "mapId": "shadowveil-pavilion-01",
    "x": 860,
    "y": 860,
    "label": "ซุ้มศิลาเขมือบ Lv47–49"
  },
  "regional-shadowveil-pavilion-01-03": {
    "id": "hunt-regional-shadowveil-pavilion-01-03",
    "mapId": "shadowveil-pavilion-01",
    "x": 7020,
    "y": 2620,
    "label": "แพรคมธาร Lv49–51"
  },
  "regional-jadecrag-valley-01-01": {
    "id": "hunt-regional-jadecrag-valley-01-01",
    "mapId": "jadecrag-valley-01",
    "x": 1350,
    "y": 310,
    "label": "เศษศิลาเขี้ยวทมิฬ Lv43–44"
  },
  "regional-jadecrag-valley-01-02": {
    "id": "hunt-regional-jadecrag-valley-01-02",
    "mapId": "jadecrag-valley-01",
    "x": 3670,
    "y": 350,
    "label": "เนตรผนึกบรรพกาล Lv45–47"
  },
  "regional-jadecrag-valley-01-03": {
    "id": "hunt-regional-jadecrag-valley-01-03",
    "mapId": "jadecrag-valley-01",
    "x": 1750,
    "y": 4310,
    "label": "อสูรวังวนหยก Lv46–48"
  },
  "survey-winterstorm-pass-01-01": {
    "id": "hunt-survey-winterstorm-pass-01-01",
    "mapId": "winterstorm-pass-01",
    "x": 4748,
    "y": 4132,
    "label": "จุดพักหน้าประตูศาลาม่านเงา"
  },
  "survey-winterstorm-pass-01-02": {
    "id": "hunt-survey-winterstorm-pass-01-02",
    "mapId": "winterstorm-pass-01",
    "x": 4270,
    "y": 552,
    "label": "จุดพักหน้าประตูธารน้ำแข็งมงกุฎขาว"
  },
  "survey-cloudwing-ridge-01-01": {
    "id": "hunt-survey-cloudwing-ridge-01-01",
    "mapId": "cloudwing-ridge-01",
    "x": 6091,
    "y": 6124,
    "label": "จุดพักหน้าประตูหุบสนระฆังเก่า"
  },
  "survey-cloudwing-ridge-01-02": {
    "id": "hunt-survey-cloudwing-ridge-01-02",
    "mapId": "cloudwing-ridge-01",
    "x": 11235,
    "y": 3565,
    "label": "จุดพักหน้าประตูธารน้ำแข็งมงกุฎขาว"
  },
  "survey-jadecrag-valley-01-01": {
    "id": "hunt-survey-jadecrag-valley-01-01",
    "mapId": "jadecrag-valley-01",
    "x": 588,
    "y": 2228,
    "label": "จุดพักหน้าประตูหุบสนระฆังเก่า"
  },
  "survey-jadecrag-valley-01-02": {
    "id": "hunt-survey-jadecrag-valley-01-02",
    "mapId": "jadecrag-valley-01",
    "x": 7619,
    "y": 1396,
    "label": "จุดพักหน้าประตูทางตะวันออก"
  },
  "survey-whitecrown-glacier-01-01": {
    "id": "hunt-survey-whitecrown-glacier-01-01",
    "mapId": "whitecrown-glacier-01",
    "x": 6279,
    "y": 6269,
    "label": "จุดพักหน้าประตูช่องผาพายุเหมันต์"
  },
  "survey-whitecrown-glacier-01-02": {
    "id": "hunt-survey-whitecrown-glacier-01-02",
    "mapId": "whitecrown-glacier-01",
    "x": 887,
    "y": 3640,
    "label": "จุดพักหน้าประตูสันเขาวิหคเมฆา"
  }
} as const;
const clerk=NPC_BY_ID.get("guild-clerk")!;
// (G10.64 แชมป์ 25 ธ.ค.) ลูน่าและไคเป็นคนที่ยืนอยู่จริง (npcs.ts) · ป้ายเก่าอยู่ตรงป้ายไม้ที่วาดในทุ่ง (ของประกอบ sign ที่ 4041, 3476
// ข้างจุดปูหินและกระต่ายใบอ่อน ตามบท "พวกปูตรงป้าย") · เดิมจุด 5050, 3700 ไม่มีป้ายในภาพ · เทสต์ main-quest-points ตรวจทุกจุด
const luna=NPC_BY_ID.get("luna")!,kai=NPC_BY_ID.get("kai")!;
// จุดยืนอยู่หน้าป้าย 40 px (ตัวป้ายชน ยืนบนฐานป้ายไม่ได้ · room-bands ตรวจว่าจุดไม่อยู่ในที่ชน)
const OLD_SIGN={x:4041,y:3476+40};
export const MAIN_QUEST_POINTS:Record<string,MainQuestPoint>={
 ...placed<MainQuestPoint>(MAIN_QUEST_REGIONAL_POINTS), // (G10.95) จุดสำรวจย้ายไปริมป่า
 smith:{id:"smith",mapId:NPC_BY_ID.get("smith")!.mapId,x:NPC_BY_ID.get("smith")!.x,y:NPC_BY_ID.get("smith")!.y,label:NPC_BY_ID.get("smith")!.name},
 mina:{id:"mina",mapId:"town-01",x:clerk.x,y:clerk.y,label:"มีนา · เจ้าหน้าที่กิลด์"},
 luna:{id:"luna",mapId:luna.mapId,x:luna.x,y:luna.y,label:luna.name},
 "kai-return":{id:"kai-return",mapId:kai.mapId,x:kai.x,y:kai.y,label:kai.name},
 "old-sign-front":{id:"old-sign-front",mapId:"meadow-01",...OLD_SIGN,label:"ป้ายเก่า"},
 "old-sign-back":{id:"old-sign-back",mapId:"meadow-01",...OLD_SIGN,label:"ด้านหลังป้าย"},
 "return-route-observation":{id:"return-route-observation",mapId:"meadow-01",x:4276,y:2922,label:"ทางอ้อม"},
 "guild-original-report":{id:"guild-original-report",mapId:"town-01",x:clerk.x,y:clerk.y,label:"ต้นฉบับรายงาน"},
 "guild-revised-report":{id:"guild-revised-report",mapId:"town-01",x:clerk.x,y:clerk.y,label:"รายงานฉบับใหม่"}
};
export function mainQuestPoint(ref:string){const p=MAIN_QUEST_POINTS[ref];if(!p)throw new Error("Unknown quest point "+ref);return p}
