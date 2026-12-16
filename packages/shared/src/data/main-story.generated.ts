// สร้างอัตโนมัติด้วย tools/sync-main-story.mjs ห้ามแก้มือ
// ที่มา: Codex data/Quest/main-story/quests.json และรหัสคิวจาก data/Quest/main-story/dialogue.json (189 คิว ไม่คัดคำพูด)
// ตรวจและแปลงเป็นชนิดข้อมูลด้วย loadMainStory() ใน main-story.ts

export const MAIN_STORY_QUESTS_SHA256 = "33583f53fc09291b404c4cfde2b109b4b9d2005d270e7f54042384c043882150";
export const MAIN_STORY_DIALOGUE_SHA256 = "eb36cccecc1ae80fc006eebef9ce49cb53eaa9850c1f40d52fb9e118fd5951ba";

/** quests.json ทั้งไฟล์ตามต้นฉบับ (ยังไม่ตรวจ) */
export const MAIN_STORY_RAW: unknown = {
  "formatVersion": 3,
  "packageId": "main-return",
  "status": {
    "story": "owner-approved",
    "dialogue": "owner-approved",
    "integration": "handoff-only",
    "runtimeEnabled": false,
    "balance": "owner-approved",
    "lootGuarantee": "owner-approved",
    "progression": "owner-approved"
  },
  "source": {
    "dialogue": "../main-quest-dialogue.md",
    "story": "../main-story-1-10.md",
    "task": "G10.24",
    "integrationTask": "G10.22",
    "balanceTask": "G10.26",
    "progressionTask": "G10.29"
  },
  "entities": {
    "มีนา": {
      "ref": "mina",
      "npcId": "guild-clerk",
      "mapId": "town-01"
    },
    "พริม": {
      "ref": "prim",
      "npcId": "potion-seller",
      "mapId": "town-01"
    },
    "โทบี้": {
      "ref": "toby",
      "npcId": "town-buyer",
      "mapId": "town-01"
    },
    "เคน": {
      "ref": "ken",
      "npcId": "town-gate-guard-west",
      "mapId": "town-01",
      "interactive": false
    },
    "ไค": {
      "ref": "kai",
      "npcId": null,
      "mapId": null,
      "placement": "ประตูฝั่งเมือง · ขากลับและฉากกิลด์ต้องกำหนดจุดคุยตามขั้น",
      "prototypePointRef": "kai-return"
    },
    "ลูน่า": {
      "ref": "luna",
      "npcId": null,
      "mapId": null,
      "placement": "โต๊ะกิลด์",
      "prototypePointRef": "luna-guild"
    },
    "เซน": {
      "ref": "zen",
      "npcId": null,
      "mapId": null,
      "placement": "จุดพักใกล้ป้ายในทุ่งใบอ่อน",
      "prototypePointRef": "old-sign-back"
    },
    "นาเดีย": {
      "ref": "nadia",
      "npcId": null,
      "mapId": null,
      "placement": "ลานฝึก ตาม G8.17"
    },
    "ผู้เล่น": {
      "ref": "player",
      "npcId": null,
      "optionalLines": true
    },
    "ระบบ": {
      "ref": "system",
      "npcId": null
    }
  },
  "parameters": {
    "episode02.monsterGoal": 5,
    "episode03.monsterGoal": 5,
    "episode04.monsterGoal": 6,
    "episode05.monsterGoal": 5,
    "episode06.monsterGoal": 3
  },
  "points": {
    "kai-town-gate": {
      "mapId": null,
      "x": null,
      "y": null,
      "binding": "kai",
      "status": "needs-placement"
    },
    "kai-return": {
      "mapId": "town-01",
      "x": 4145,
      "y": 1206,
      "binding": "kai",
      "status": "prototype-bound-G10.30",
      "placementApproval": "integration-prototype; final-art-not-selected"
    },
    "luna-guild": {
      "mapId": "town-01",
      "x": 3965,
      "y": 1206,
      "binding": "luna",
      "status": "prototype-bound-G10.30",
      "placementApproval": "integration-prototype; final-art-not-selected"
    },
    "zen-sign-rest": {
      "mapId": null,
      "x": null,
      "y": null,
      "binding": "zen",
      "status": "needs-placement"
    },
    "nadia-training": {
      "mapId": null,
      "x": null,
      "y": null,
      "binding": "nadia",
      "status": "G8.17"
    },
    "old-sign-front": {
      "mapId": "meadow-01",
      "x": 5050,
      "y": 3700,
      "status": "prototype-bound-G10.30",
      "placementApproval": "integration-prototype; final-art-not-selected"
    },
    "old-sign-back": {
      "mapId": "meadow-01",
      "x": 5050,
      "y": 3700,
      "status": "prototype-bound-G10.30",
      "placementApproval": "integration-prototype; final-art-not-selected"
    },
    "return-route-observation": {
      "mapId": "meadow-01",
      "x": 4300,
      "y": 2900,
      "status": "prototype-bound-G10.30",
      "placementApproval": "integration-prototype; final-art-not-selected"
    },
    "guild-original-report": {
      "mapId": "town-01",
      "x": 4055,
      "y": 1206,
      "status": "prototype-bound-G10.30",
      "placementApproval": "integration-prototype; final-art-not-selected"
    },
    "guild-revised-report": {
      "mapId": "town-01",
      "x": 4055,
      "y": 1206,
      "status": "prototype-bound-G10.30",
      "placementApproval": "integration-prototype; final-art-not-selected"
    }
  },
  "quests": [
    {
      "id": "main-return-01",
      "episode": 1,
      "title": "ชื่อแรกในสมุด",
      "recommendedLevel": [
        1,
        2
      ],
      "prerequisites": [],
      "acceptor": "mina",
      "submitTo": "mina",
      "mode": "external-tutorial-adapter",
      "external": {
        "task": "G10.2",
        "questId": "guild-journey",
        "branchCommit": "1818462c1f05d87784f6033573fc2887aef49557",
        "completionFact": "reported",
        "legacyQuestId": "first-steps",
        "legacyDoneDoesNotCompleteEpisode": true,
        "neverGrantStarterItems": true,
        "approvedGoals": {
          "buyPotion": 1,
          "defeatSlime": 3,
          "collectJelly": 1,
          "sellJelly": 1
        },
        "starterGrant": {
          "coins": 12,
          "items": [
            {
              "itemTypeId": "weapon.traveler-sword",
              "qty": 1
            }
          ],
          "onceOnJoin": true,
          "authority": "G10.2",
          "approval": {
            "status": "owner-approved",
            "date": "2026-12-16",
            "task": "G10.26"
          }
        },
        "completionRewardRef": "main-return-01.reward",
        "lootGuaranteeRef": "tutorialJellyGuarantee"
      },
      "objectives": [
        {
          "key": "join-guild",
          "kind": "external-tutorial-step",
          "sourceStep": "join-guild"
        },
        {
          "key": "equip-sword",
          "kind": "external-tutorial-step",
          "sourceStep": "equip-sword"
        },
        {
          "key": "buy-potion",
          "kind": "external-tutorial-step",
          "sourceStep": "buy-potion"
        },
        {
          "key": "go-field",
          "kind": "external-tutorial-step",
          "sourceStep": "go-field"
        },
        {
          "key": "hunt-slime",
          "kind": "external-tutorial-step",
          "sourceStep": "hunt-slime"
        },
        {
          "key": "collect-loot",
          "kind": "external-tutorial-step",
          "sourceStep": "collect-loot"
        },
        {
          "key": "return-town",
          "kind": "external-tutorial-step",
          "sourceStep": "return-town"
        },
        {
          "key": "sell-loot",
          "kind": "external-tutorial-step",
          "sourceStep": "sell-loot"
        },
        {
          "key": "report-guild",
          "kind": "external-tutorial-step",
          "sourceStep": "report-guild"
        }
      ],
      "acceptCues": [
        "E1-01",
        "E1-02",
        "E1-03",
        "E1-04",
        "E1-05",
        "E1-06"
      ],
      "readyCues": [
        "E1-18",
        "E1-19",
        "E1-20",
        "E1-21"
      ],
      "completedCues": [
        "E1-22",
        "E1-23"
      ],
      "reward": {
        "kind": "configured",
        "experience": 30,
        "jobExperience": 15,
        "coins": 8,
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
        "authority": "G10.2/tutorial-completion",
        "additionalGrant": false
      },
      "scenes": [
        {
          "key": "starter-confirmed",
          "cues": [
            "E1-07",
            "E1-08"
          ],
          "trigger": "fresh-tutorial-join-success",
          "repeatable": false,
          "fallback": "explicit-repeat-interaction",
          "mustNotAssertGrantWithoutServerResult": true
        },
        {
          "key": "potion-shop",
          "cues": [
            "E1-09",
            "E1-10",
            "E1-11"
          ],
          "trigger": "current-step-buy-potion-and-open-shop",
          "repeatable": true
        },
        {
          "key": "bought",
          "cues": [
            "E1-12"
          ],
          "trigger": "fresh-buy-result-and-goal-met",
          "repeatable": false
        },
        {
          "key": "departure",
          "cues": [
            "E1-13"
          ],
          "trigger": "optional-ambient-near-gate",
          "repeatable": true,
          "mustNotMakeAmbientGuardInteractive": true
        },
        {
          "key": "sell-shop",
          "cues": [
            "E1-14",
            "E1-15",
            "E1-16"
          ],
          "trigger": "current-step-sell-loot-and-open-shop",
          "repeatable": true
        },
        {
          "key": "sold",
          "cues": [
            "E1-17"
          ],
          "trigger": "fresh-sell-result-and-step-report-guild",
          "repeatable": false
        }
      ],
      "repeatRules": [
        {
          "cue": "R1-01",
          "condition": "available"
        },
        {
          "cue": "R1-02",
          "condition": "equip-sword"
        },
        {
          "cue": "R1-03",
          "condition": "buy-potion"
        },
        {
          "cue": "R1-04",
          "condition": "buy-potion-shop"
        },
        {
          "cue": "R1-05",
          "condition": "go-field"
        },
        {
          "cue": "R1-06",
          "condition": "collect-loot"
        },
        {
          "cue": "R1-07",
          "condition": "sell-loot-partial-and-eligible-stock"
        },
        {
          "cue": "R1-08",
          "condition": "ready"
        },
        {
          "cue": "R1-09",
          "condition": "completed"
        }
      ],
      "completionEffect": {
        "kind": "mirror-external-reported",
        "showTutorialFlag": "only-G10.2-first-success",
        "unlock": "main-return-02"
      },
      "blockers": [
        "G10.2-integration"
      ],
      "recommendedLevelIsGate": false,
      "replayable": false,
      "acceptPolicy": "delegate-G10.2",
      "submitPolicy": "delegate-G10.2",
      "stepsProposedForIntegration": true,
      "navigationSiteIds": [
        "m1",
        "m28",
        "m29"
      ],
      "levelFilterPolicy": "recommend-level-1-sites; tutorial credit and guarantee unchanged"
    },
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
    }
  ],
  "balanceApproval": {
    "status": "owner-approved",
    "date": "2026-12-16",
    "task": "G10.26"
  },
  "tutorialJellyGuarantee": {
    "approval": {
      "status": "owner-approved",
      "date": "2026-12-16",
      "task": "G10.26"
    },
    "questId": "guild-journey",
    "monsterTypeId": "slime.leaf",
    "itemTypeId": "mat.slime-jelly",
    "minimumEligibleQty": 1,
    "withinFirstCreditedKills": 3,
    "start": "after-server-confirmed-guild-join",
    "scope": "per-character-first-tutorial-only",
    "countOnlyUniqueCreditedKills": true,
    "allowCreditBeforeEquipOrBuy": true,
    "naturalDropCounts": true,
    "checkCurrentNaturalRollBeforeTopUp": true,
    "topUpAtKill": 3,
    "topUp": "only-shortfall-to-1",
    "ownership": "entitled-character; another player cannot consume this entitlement",
    "delivery": "world-drop; manual pickup and manual sale remain required",
    "idempotency": "same-character/same-tutorial/same-kill/same-entitlement",
    "persistentEntitlement": true,
    "reconnect": "restore-same-unclaimed-entitlement; never-create-a-second-claim",
    "claim": "atomic-save-inventory-and-consume-entitlement; do-not-mark-collected-at-spawn",
    "onceSatisfied": "no-new-guarantee-even-if-item-sold-consumed-or-lost-after-claim",
    "inventoryFull": "keep-entitlement-unclaimed-until-manual-pickup-succeeds",
    "normalLootTableUnchanged": true,
    "implementationNotes": "approved-balance.md"
  },
  "progressionApproval": {
    "date": "2026-12-17",
    "task": "G10.29",
    "status": "owner-approved"
  },
  "prototypeBindingsTask": "G10.30"
};

/** รหัสคิวทั้งหมดใน dialogue.json เรียงตามต้นฉบับ */
export const MAIN_STORY_CUE_IDS: readonly string[] = ["E1-01","E1-02","E1-03","E1-04","E1-05","E1-06","E1-07","E1-08","E1-09","E1-10","E1-11","E1-12","E1-13","E1-14","E1-15","E1-16","E1-17","E1-18","E1-19","E1-20","E1-21","E1-22","E1-23","E2-01","E2-02","E2-03","E2-04","E2-05","E2-06","E2-07","E2-08","E2-09","E2-10","E2-11","E2-12","E2-13","E2-14","E2-15","E2-16","E2-17","E2-18","E2-19","E2-20","E2-21","E2-22","E2-23","E2-24","E3-01","E3-02","E3-03","E3-04","E3-05","E3-06","E3-07","E3-08","E3-09","E3-10","E3-11","E3-12","E3-13","E3-14","E3-15","E3-16","E3-17","E3-18","E3-19","E3-20","E3-21","E3-22","E4-01","E4-02","E4-03","E4-04","E4-05","E4-06","E4-07","E4-08","E4-09","E4-10","E4-11","E4-12","E4-13","E4-14","E4-15","E4-16","E4-17","E4-18","E4-19","E4-20","E4-21","E4-22","E4-23","E4-24","E4-25","E4-26","E4-27","E4-28","E4-29","E4-30","E4-31","E5-01","E5-02","E5-03","E5-04","E5-05","E5-06","E5-07","E5-08","E5-09","E5-10","E5-11","E5-12","E5-13","E5-14","E5-15","E5-16","E5-17","E5-18","E5-19","E5-20","E5-21","E5-22","E5-23","E5-24","E6-01","E6-02","E6-03","E6-04","E6-05","E6-06","E6-07","E6-08","E6-09","E6-10","E6-11","E6-12","E6-13","E6-14","E6-15","E6-16","E6-17","E6-18","E6-19","E6-20","E6-21","E6-22","E6-23","E6-24","E6-25","E6-26","E6-27","E6-28","E6-29","E6-30","E6-31","R1-01","R1-02","R1-03","R1-04","R1-05","R1-06","R1-07","R1-08","R1-09","R2-01","R2-02","R2-03","R2-04","R2-05","R3-01","R3-02","R3-03","R3-04","R3-05","R4-01","R4-02","R4-03","R4-04","R4-05","R5-01","R5-02","R5-03","R5-04","R6-01","R6-02","R6-03","R6-04","R6-05","R6-06"];
