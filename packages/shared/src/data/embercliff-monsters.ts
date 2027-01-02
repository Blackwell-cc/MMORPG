// G6.225 · Generated from accepted profiles and drops; 19 level profiles.
import type {MonsterTypeDef} from './slime.ts';
import type {MoveDef} from './moves.ts';
export const EMBERCLIFF_SPECIES = [
  {
    "key": "ec-seed",
    "name": "เมล็ดถ่านอัคนี",
    "lo": 47,
    "hi": 48,
    "element": "fire",
    "role": "จู่โจมเร็ว",
    "hpFactor": 0.94,
    "shieldFactor": 0.84,
    "dpsFactor": 0.96,
    "period": 3000,
    "windup": 540,
    "reach": 132,
    "width": 56,
    "shape": "rect",
    "speed": 122,
    "recovery": 500,
    "move": "หน่อถ่านพุ่งกัด",
    "passive": "เชื้อไฟคุกรุ่น",
    "trigger": "รอบที่ 3 ของชีวิตมอน แล้ววนทุก 3 รอบ นับเมื่อเริ่มง้าง ไม่รีเซ็ตเมื่อพลาดหรือ BREAK",
    "effect": "ฮิตเดียวดาเมจ 120% ของฮิตปกติ ง้าง 700 ms (ปกติ 540 ms) รักษารอบ 3 วิ; เฉลี่ยรวมจากทั้งสามรอบแล้วในตาราง",
    "counter": "ดูท่าหน่อไฟเอนตัวช่วงง้างแล้วหลบออกข้าง ระวังรอบที่ง้างนานขึ้น",
    "charge": {
      "every": 3,
      "multiplier": 1.2,
      "windup": 700
    },
    "profiles": [
      {
        "level": 47,
        "hp": 2635,
        "shield": 605,
        "armor": 47,
        "hit": 98,
        "chargeHit": 118,
        "avgHit": 104.66666666666667,
        "split": [
          98
        ],
        "exp": 202,
        "job": 101,
        "netExp": 151,
        "netJob": 75,
        "period": 3000,
        "stunMs": 582,
        "bonusPct": 15,
        "dps": 34.88888888888889,
        "peakDps": 39.333333333333336,
        "trials": [
          {
            "hits": 39,
            "ms": 19000,
            "firstBreak": 10,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 24,
            "ms": 12650,
            "firstBreak": 6,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 16,
            "ms": 10500,
            "firstBreak": 4,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 24,
          "ms": 12650,
          "firstBreak": 6,
          "breaks": 2,
          "damagePct": 100
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-1",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-7",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-13",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-19",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 48,
        "hp": 2760,
        "shield": 645,
        "armor": 48,
        "hit": 101,
        "chargeHit": 121,
        "avgHit": 107.66666666666667,
        "split": [
          101
        ],
        "exp": 207,
        "job": 103,
        "netExp": 155,
        "netJob": 77,
        "period": 3000,
        "stunMs": 574,
        "bonusPct": 15,
        "dps": 35.88888888888889,
        "peakDps": 40.333333333333336,
        "trials": [
          {
            "hits": 41,
            "ms": 20000,
            "firstBreak": 10,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 26,
            "ms": 13750,
            "firstBreak": 7,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 17,
            "ms": 11200,
            "firstBreak": 5,
            "breaks": 1,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 26,
          "ms": 13750,
          "firstBreak": 7,
          "breaks": 2,
          "damagePct": 100
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-1",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-7",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-13",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-19",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ],
    "xy": [
      6500,
      1150
    ],
    "ratio": 0.68,
    "xywh": [
      0,
      0,
      461,
      474
    ]
  },
  {
    "key": "ec-bloom",
    "name": "บุปผาเถ้าร้อน",
    "lo": 48,
    "hi": 50,
    "element": "plant",
    "role": "คุมพื้นที่",
    "hpFactor": 0.99,
    "shieldFactor": 0.96,
    "dpsFactor": 0.99,
    "period": 3500,
    "windup": 720,
    "reach": 145,
    "spread": 125,
    "shape": "cone",
    "speed": 94,
    "recovery": 650,
    "move": "กลีบหนามกวาดพื้น",
    "passive": "เกสรเถ้าหน่วงเท้า",
    "trigger": "ฮิตเข้า HP จริง ตรวจหลังการหลบ/การป้องกัน",
    "effect": "ชะลอเดิน 20% นาน 0.8 วิ ใช้คูลดาวน์ต่อผู้เล่นร่วมกันทุกตัวของชนิดนี้ 5 วิ ไม่ซ้อนกับ slow เดิม ใช้ตัวที่แรงกว่า ไม่มีดาเมจเพิ่มหรือพิษ",
    "counter": "ถอยจากกรวยก่อนกลีบกวาด หรืออ้อมหลังเมื่อรากปักพื้น",
    "slow": {
      "factor": 0.8,
      "duration": 800,
      "targetCooldown": 5000
    },
    "profiles": [
      {
        "level": 48,
        "hp": 2905,
        "shield": 735,
        "armor": 48,
        "hit": 130,
        "chargeHit": 130,
        "avgHit": 130,
        "split": [
          130
        ],
        "exp": 207,
        "job": 103,
        "netExp": 155,
        "netJob": 77,
        "period": 3500,
        "stunMs": 574,
        "bonusPct": 15,
        "dps": 37.142857142857146,
        "peakDps": 37.142857142857146,
        "trials": [
          {
            "hits": 44,
            "ms": 21500,
            "firstBreak": 12,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 28,
            "ms": 14850,
            "firstBreak": 8,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 18,
            "ms": 11900,
            "firstBreak": 5,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 28,
          "ms": 14850,
          "firstBreak": 8,
          "breaks": 2,
          "damagePct": 100
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-2",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-8",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-14",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-20",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 49,
        "hp": 3040,
        "shield": 810,
        "armor": 49,
        "hit": 132,
        "chargeHit": 132,
        "avgHit": 132,
        "split": [
          132
        ],
        "exp": 210,
        "job": 105,
        "netExp": 157,
        "netJob": 78,
        "period": 3500,
        "stunMs": 566,
        "bonusPct": 15,
        "dps": 37.714285714285715,
        "peakDps": 37.714285714285715,
        "trials": [
          {
            "hits": 47,
            "ms": 23000,
            "firstBreak": 13,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 29,
            "ms": 15400,
            "firstBreak": 8,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 20,
            "ms": 13300,
            "firstBreak": 6,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 29,
          "ms": 15400,
          "firstBreak": 8,
          "breaks": 2,
          "damagePct": 100
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-2",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-8",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-14",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-20",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 50,
        "hp": 3320,
        "shield": 900,
        "armor": 50,
        "hit": 133,
        "chargeHit": 133,
        "avgHit": 133,
        "split": [
          133
        ],
        "exp": 216,
        "job": 108,
        "netExp": 162,
        "netJob": 81,
        "period": 3500,
        "stunMs": 558,
        "bonusPct": 14,
        "dps": 38,
        "peakDps": 38,
        "trials": [
          {
            "hits": 53,
            "ms": 26000,
            "firstBreak": 14,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 32,
            "ms": 17050,
            "firstBreak": 9,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 21,
            "ms": 14000,
            "firstBreak": 6,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 32,
          "ms": 17050,
          "firstBreak": 9,
          "breaks": 2,
          "damagePct": 100
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-2",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-8",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-14",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-20",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-0",
            "pool": "equipment",
            "chance": 0.0008,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ],
    "xy": [
      5600,
      850
    ],
    "ratio": 0.84,
    "xywh": [
      0,
      0,
      494,
      472
    ]
  },
  {
    "key": "ec-steam",
    "name": "ภูตไอน้ำเดือด",
    "lo": 50,
    "hi": 52,
    "element": "water",
    "role": "โจมตีระยะกลางสองฮิต",
    "hpFactor": 0.96,
    "shieldFactor": 0.94,
    "dpsFactor": 1.04,
    "period": 3450,
    "windup": 680,
    "reach": 205,
    "width": 68,
    "shape": "rect",
    "speed": 108,
    "recovery": 650,
    "offset": 500,
    "split": [
      0.55,
      0.45
    ],
    "move": "กรงเล็บไอเดือดย้อน",
    "passive": "แรงดันแฝด",
    "trigger": "ทุกการเริ่มโจมตีล็อกเส้นตรงจากตำแหน่งและทิศเริ่มง้าง",
    "effect": "ฮิตที่หนึ่ง 55% ที่ 680 ms ฮิตสอง 45% ที่ 1180 ms ตามเส้นเดิม ตรวจการโดนแยกครั้งเดียวต่อฮิต; BREAK ตัดฮิตที่ยังไม่เกิด",
    "counter": "หลบพ้นเส้นและรอกรงเล็บย้อนผ่านก่อนกลับเข้าแนว",
    "profiles": [
      {
        "level": 50,
        "hp": 3220,
        "shield": 880,
        "armor": 50,
        "hit": 138,
        "chargeHit": 138,
        "avgHit": 138,
        "split": [
          76,
          62
        ],
        "exp": 216,
        "job": 108,
        "netExp": 162,
        "netJob": 81,
        "period": 3450,
        "stunMs": 558,
        "bonusPct": 14,
        "dps": 40,
        "peakDps": 40,
        "trials": [
          {
            "hits": 50,
            "ms": 24500,
            "firstBreak": 14,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 31,
            "ms": 16500,
            "firstBreak": 9,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 21,
            "ms": 14000,
            "firstBreak": 6,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 31,
          "ms": 16500,
          "firstBreak": 9,
          "breaks": 2,
          "damagePct": 100
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-3",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-9",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-15",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-21",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-2",
            "pool": "equipment",
            "chance": 0.0008,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 51,
        "hp": 3320,
        "shield": 910,
        "armor": 51,
        "hit": 140,
        "chargeHit": 140,
        "avgHit": 140,
        "split": [
          77,
          63
        ],
        "exp": 221,
        "job": 110,
        "netExp": 165,
        "netJob": 82,
        "period": 3450,
        "stunMs": 550,
        "bonusPct": 14,
        "dps": 40.57971014492754,
        "peakDps": 40.57971014492754,
        "trials": [
          {
            "hits": 54,
            "ms": 26500,
            "firstBreak": 14,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 33,
            "ms": 17600,
            "firstBreak": 9,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 21,
            "ms": 14000,
            "firstBreak": 6,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 33,
          "ms": 17600,
          "firstBreak": 9,
          "breaks": 2,
          "damagePct": 100
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-3",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-9",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-15",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-21",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-2",
            "pool": "equipment",
            "chance": 0.0008,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 52,
        "hp": 3475,
        "shield": 930,
        "armor": 52,
        "hit": 142,
        "chargeHit": 142,
        "avgHit": 142,
        "split": [
          78,
          64
        ],
        "exp": 227,
        "job": 113,
        "netExp": 170,
        "netJob": 84,
        "period": 3450,
        "stunMs": 542,
        "bonusPct": 14,
        "dps": 41.15942028985507,
        "peakDps": 41.15942028985507,
        "trials": [
          {
            "hits": 56,
            "ms": 27500,
            "firstBreak": 15,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 34,
            "ms": 18150,
            "firstBreak": 9,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 22,
            "ms": 14700,
            "firstBreak": 6,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 34,
          "ms": 18150,
          "firstBreak": 9,
          "breaks": 2,
          "damagePct": 100
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-3",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-9",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-15",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-21",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-2",
            "pool": "equipment",
            "chance": 0.0008,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ],
    "xy": [
      2500,
      3480
    ],
    "ratio": 0.95,
    "xywh": [
      0,
      0,
      500,
      520
    ]
  },
  {
    "key": "ec-carapace",
    "name": "อสูรเกราะลาวา",
    "lo": 51,
    "hi": 54,
    "element": "earth",
    "role": "เกราะหนัก",
    "hpFactor": 1.06,
    "shieldFactor": 1.12,
    "dpsFactor": 0.98,
    "period": 4100,
    "windup": 930,
    "reach": 145,
    "spread": 100,
    "shape": "cone",
    "speed": 79,
    "recovery": 800,
    "move": "เกราะผาฉีกพื้น",
    "passive": "สันเกราะรับแรง",
    "trigger": "ขณะเริ่มง้างและยังมี Shield; หันตามแนวล็อกของท่า",
    "effect": "ลดดาเมจเข้าจากด้านหน้า 100° ลง 20% ใน 600 ms แรกของช่วงง้าง ไม่ลดเมื่อด้านข้าง/หลัง ไม่มีโล่ หมดเวลา หรือ BREAK; ไม่เติม Shield",
    "counter": "อ้อมด้านหลังในช่วงยกหัวเกราะ หรือทำ Shield แตกแล้วสวน",
    "guard": {
      "multiplier": 0.8,
      "duration": 600,
      "spread": 100
    },
    "profiles": [
      {
        "level": 51,
        "hp": 3665,
        "shield": 1080,
        "armor": 51,
        "hit": 156,
        "chargeHit": 156,
        "avgHit": 156,
        "split": [
          156
        ],
        "exp": 221,
        "job": 110,
        "netExp": 165,
        "netJob": 82,
        "period": 4100,
        "stunMs": 550,
        "bonusPct": 14,
        "dps": 38.048780487804876,
        "peakDps": 38.048780487804876,
        "trials": [
          {
            "hits": 62,
            "ms": 30500,
            "firstBreak": 17,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 37,
            "ms": 19800,
            "firstBreak": 11,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 24,
            "ms": 16100,
            "firstBreak": 7,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": {
          "hits": 38,
          "ms": 20350,
          "firstBreak": 11,
          "breaks": 2,
          "damagePct": 100
        },
        "level50Trial": {
          "hits": 37,
          "ms": 19800,
          "firstBreak": 11,
          "breaks": 2,
          "damagePct": 100
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-4",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-10",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-16",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-22",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-1",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 52,
        "hp": 3835,
        "shield": 1110,
        "armor": 52,
        "hit": 159,
        "chargeHit": 159,
        "avgHit": 159,
        "split": [
          159
        ],
        "exp": 227,
        "job": 113,
        "netExp": 170,
        "netJob": 84,
        "period": 4100,
        "stunMs": 542,
        "bonusPct": 14,
        "dps": 38.78048780487805,
        "peakDps": 38.78048780487805,
        "trials": [
          {
            "hits": 65,
            "ms": 32000,
            "firstBreak": 18,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 38,
            "ms": 20350,
            "firstBreak": 11,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 25,
            "ms": 16800,
            "firstBreak": 7,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": {
          "hits": 39,
          "ms": 20900,
          "firstBreak": 12,
          "breaks": 2,
          "damagePct": 100
        },
        "level50Trial": {
          "hits": 38,
          "ms": 20350,
          "firstBreak": 11,
          "breaks": 2,
          "damagePct": 100
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-4",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-10",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-16",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-22",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-1",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 53,
        "hp": 3945,
        "shield": 1140,
        "armor": 53,
        "hit": 163,
        "chargeHit": 163,
        "avgHit": 163,
        "split": [
          163
        ],
        "exp": 232,
        "job": 116,
        "netExp": 174,
        "netJob": 87,
        "period": 4100,
        "stunMs": 534,
        "bonusPct": 14,
        "dps": 39.75609756097561,
        "peakDps": 39.75609756097561,
        "trials": [
          {
            "hits": 70,
            "ms": 34500,
            "firstBreak": 18,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 39,
            "ms": 20900,
            "firstBreak": 11,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 26,
            "ms": 17500,
            "firstBreak": 8,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": {
          "hits": 40,
          "ms": 21450,
          "firstBreak": 12,
          "breaks": 2,
          "damagePct": 100
        },
        "level50Trial": {
          "hits": 51,
          "ms": 27500,
          "firstBreak": 15,
          "breaks": 2,
          "damagePct": 78
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-4",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-10",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-16",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-22",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-1",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 54,
        "hp": 4100,
        "shield": 1175,
        "armor": 54,
        "hit": 168,
        "chargeHit": 168,
        "avgHit": 168,
        "split": [
          168
        ],
        "exp": 238,
        "job": 119,
        "netExp": 178,
        "netJob": 89,
        "period": 4100,
        "stunMs": 526,
        "bonusPct": 14,
        "dps": 40.97560975609756,
        "peakDps": 40.97560975609756,
        "trials": [
          {
            "hits": 73,
            "ms": 36000,
            "firstBreak": 19,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 41,
            "ms": 22000,
            "firstBreak": 12,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 27,
            "ms": 18200,
            "firstBreak": 8,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": {
          "hits": 42,
          "ms": 22550,
          "firstBreak": 12,
          "breaks": 2,
          "damagePct": 100
        },
        "level50Trial": {
          "hits": 86,
          "ms": 46750,
          "firstBreak": 21,
          "breaks": 3,
          "damagePct": 56
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-4",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-10",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-16",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-22",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-1",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ],
    "xy": [
      4800,
      3070
    ],
    "ratio": 1.08,
    "xywh": [
      0,
      0,
      516,
      459
    ]
  },
  {
    "key": "ec-imp",
    "name": "อิมป์ขวานผลึกไฟ",
    "lo": 53,
    "hi": 56,
    "element": "fire",
    "role": "นักล่าประชิด",
    "hpFactor": 1.01,
    "shieldFactor": 0.99,
    "dpsFactor": 1.06,
    "period": 3800,
    "windup": 760,
    "reach": 158,
    "spread": 100,
    "shape": "cone",
    "speed": 113,
    "recovery": 700,
    "move": "ขวานผลึกกวาดผา",
    "passive": "แรงเหวี่ยงขวาน",
    "trigger": "ฮิตเข้า HP จริง และคูลดาวน์ต่อผู้เล่นพร้อม",
    "effect": "ผลักถอยตามทิศจากตัวมอนไม่เกิน 28 หน่วย ตรวจชนและทางเดินที่เซิร์ฟเวอร์ ไม่มีสตันหรือดาเมจเพิ่ม; เป้าหมายป้องกันผลักซ้ำ 5 วิร่วมทุกตัวชนิดนี้",
    "counter": "หลบพ้นวงกวาด ดึงระยะออกจากแนวขวาน แล้วสวนช่วงพัก",
    "push": {
      "distance": 28,
      "targetCooldown": 5000
    },
    "profiles": [
      {
        "level": 53,
        "hp": 3760,
        "shield": 1010,
        "armor": 53,
        "hit": 164,
        "chargeHit": 164,
        "avgHit": 164,
        "split": [
          164
        ],
        "exp": 232,
        "job": 116,
        "netExp": 174,
        "netJob": 87,
        "period": 3800,
        "stunMs": 534,
        "bonusPct": 14,
        "dps": 43.1578947368421,
        "peakDps": 43.1578947368421,
        "trials": [
          {
            "hits": 65,
            "ms": 32000,
            "firstBreak": 16,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 37,
            "ms": 19800,
            "firstBreak": 10,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 24,
            "ms": 16100,
            "firstBreak": 7,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 48,
          "ms": 25850,
          "firstBreak": 13,
          "breaks": 2,
          "damagePct": 78
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-5",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-11",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-17",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-23",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-3",
            "pool": "equipment",
            "chance": 0.0005,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 54,
        "hp": 3910,
        "shield": 1040,
        "armor": 54,
        "hit": 168,
        "chargeHit": 168,
        "avgHit": 168,
        "split": [
          168
        ],
        "exp": 238,
        "job": 119,
        "netExp": 178,
        "netJob": 89,
        "period": 3800,
        "stunMs": 526,
        "bonusPct": 14,
        "dps": 44.21052631578947,
        "peakDps": 44.21052631578947,
        "trials": [
          {
            "hits": 71,
            "ms": 35000,
            "firstBreak": 16,
            "breaks": 3,
            "damagePct": 100
          },
          {
            "hits": 38,
            "ms": 20350,
            "firstBreak": 10,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 25,
            "ms": 16800,
            "firstBreak": 7,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 79,
          "ms": 42900,
          "firstBreak": 18,
          "breaks": 3,
          "damagePct": 56
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-5",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-11",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-17",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-23",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-3",
            "pool": "equipment",
            "chance": 0.0005,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 55,
        "hp": 4030,
        "shield": 1075,
        "armor": 55,
        "hit": 173,
        "chargeHit": 173,
        "avgHit": 173,
        "split": [
          173
        ],
        "exp": 243,
        "job": 121,
        "netExp": 182,
        "netJob": 90,
        "period": 3800,
        "stunMs": 518,
        "bonusPct": 14,
        "dps": 45.526315789473685,
        "peakDps": 45.526315789473685,
        "trials": [
          {
            "hits": 72,
            "ms": 35500,
            "firstBreak": 17,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 39,
            "ms": 20900,
            "firstBreak": 11,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 26,
            "ms": 17500,
            "firstBreak": 7,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 155,
          "ms": 84700,
          "firstBreak": 31,
          "breaks": 4,
          "damagePct": 34
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-5",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-11",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-17",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-23",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-3",
            "pool": "equipment",
            "chance": 0.0005,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 56,
        "hp": 4280,
        "shield": 1180,
        "armor": 56,
        "hit": 175,
        "chargeHit": 175,
        "avgHit": 175,
        "split": [
          175
        ],
        "exp": 249,
        "job": 124,
        "netExp": 186,
        "netJob": 93,
        "period": 3800,
        "stunMs": 510,
        "bonusPct": 14,
        "dps": 46.05263157894737,
        "peakDps": 46.05263157894737,
        "trials": [
          {
            "hits": 78,
            "ms": 38500,
            "firstBreak": 19,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 42,
            "ms": 22550,
            "firstBreak": 12,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 28,
            "ms": 18900,
            "firstBreak": 8,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 227,
          "ms": 124300,
          "firstBreak": 46,
          "breaks": 4,
          "damagePct": 25
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-5",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-11",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-17",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-23",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-3",
            "pool": "equipment",
            "chance": 0.0005,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ],
    "xy": [
      3320,
      1600
    ],
    "ratio": 1.22,
    "xywh": [
      0,
      0,
      490,
      477
    ]
  },
  {
    "key": "ec-troll",
    "name": "โทรลล์หินหลอม",
    "lo": 56,
    "hi": 58,
    "element": "fire",
    "role": "มอนระดับสูง · กำปั้นสองจังหวะ",
    "hpFactor": 1.06,
    "shieldFactor": 1.1,
    "dpsFactor": 1.02,
    "period": 4600,
    "windup": 960,
    "reach": 180,
    "spread": 140,
    "shape": "cone",
    "speed": 84,
    "recovery": 900,
    "offset": 530,
    "split": [
      0.45,
      0.55
    ],
    "move": "กำปั้นภูอัคคี",
    "passive": "แกนลาวาเดือด",
    "trigger": "HP เหลือ 50% หรือต่ำกว่าเป็นครั้งแรกต่อชีวิต; มีผลเมื่อเริ่มรอบโจมตีถัดไปเท่านั้น",
    "effect": "รอบ 4.6 → 4.3 วิ (ง้างและช่วงพักเดิม) ฮิตแรก 45% ที่ 960 ms ฮิตหลัง 55% ที่ 1490 ms ล็อกกรวยเดิม; ไม่มีดาเมจโบนัสหรือเกราะเพิ่ม ไม่ตัด BREAK และไม่ย่อช่วงพัก; หลังเกิดใหม่รีเซ็ต",
    "counter": "ถอยออกจากกรวยกว้างจนผ่านสองฮิต แล้วสวนช่วงพัก 0.9 วิ ระวังจังหวะรอบถี่ขึ้นเมื่อเลือดครึ่ง",
    "enrage": {
      "hpPct": 50,
      "period": 4300
    },
    "profiles": [
      {
        "level": 56,
        "hp": 4495,
        "shield": 1310,
        "armor": 56,
        "hit": 204,
        "chargeHit": 204,
        "avgHit": 204,
        "split": [
          92,
          112
        ],
        "exp": 249,
        "job": 124,
        "netExp": 186,
        "netJob": 93,
        "period": 4600,
        "stunMs": 510,
        "bonusPct": 14,
        "dps": 44.34782608695652,
        "peakDps": 47.44186046511628,
        "trials": [
          {
            "hits": 84,
            "ms": 41500,
            "firstBreak": 21,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 45,
            "ms": 24200,
            "firstBreak": 13,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 30,
            "ms": 20300,
            "firstBreak": 9,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 244,
          "ms": 133650,
          "firstBreak": 51,
          "breaks": 4,
          "damagePct": 25
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-6",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-12",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-18",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-24",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-4",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 57,
        "hp": 4630,
        "shield": 1355,
        "armor": 57,
        "hit": 209,
        "chargeHit": 209,
        "avgHit": 209,
        "split": [
          94,
          115
        ],
        "exp": 254,
        "job": 127,
        "netExp": 190,
        "netJob": 95,
        "period": 4600,
        "stunMs": 502,
        "bonusPct": 14,
        "dps": 45.43478260869565,
        "peakDps": 48.604651162790695,
        "trials": [
          {
            "hits": 87,
            "ms": 43000,
            "firstBreak": 21,
            "breaks": 3,
            "damagePct": 100
          },
          {
            "hits": 46,
            "ms": 24750,
            "firstBreak": 14,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 30,
            "ms": 20300,
            "firstBreak": 9,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 252,
          "ms": 138050,
          "firstBreak": 53,
          "breaks": 4,
          "damagePct": 25
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-6",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-12",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-18",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-24",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-4",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 58,
        "hp": 4770,
        "shield": 1395,
        "armor": 58,
        "hit": 214,
        "chargeHit": 214,
        "avgHit": 214,
        "split": [
          96,
          118
        ],
        "exp": 260,
        "job": 130,
        "netExp": 195,
        "netJob": 97,
        "period": 4600,
        "stunMs": 494,
        "bonusPct": 14,
        "dps": 46.52173913043478,
        "peakDps": 49.76744186046512,
        "trials": [
          {
            "hits": 90,
            "ms": 44500,
            "firstBreak": 22,
            "breaks": 3,
            "damagePct": 100
          },
          {
            "hits": 50,
            "ms": 26950,
            "firstBreak": 14,
            "breaks": 2,
            "damagePct": 100
          },
          {
            "hits": 31,
            "ms": 21000,
            "firstBreak": 9,
            "breaks": 2,
            "damagePct": 100
          }
        ],
        "guardTrial": null,
        "level50Trial": {
          "hits": 272,
          "ms": 149050,
          "firstBreak": 54,
          "breaks": 4,
          "damagePct": 25
        },
        "drops": [
          {
            "itemTypeId": "ec-loot-6",
            "pool": "trade",
            "chance": 0.27,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-12",
            "pool": "trade",
            "chance": 0.2,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-18",
            "pool": "material",
            "chance": 0.25,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-loot-24",
            "pool": "material",
            "chance": 0.18,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "ec-berserker-4",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ],
    "xy": [
      1100,
      1700
    ],
    "ratio": 1.45,
    "xywh": [
      0,
      0,
      510,
      489
    ]
  }
] as const;
export const EMBERCLIFF_MOVES:MoveDef[]=[];
export const EMBERCLIFF_TYPES:MonsterTypeDef[]=[];
export const EMBERCLIFF_ART=EMBERCLIFF_SPECIES.flatMap((m,i)=>m.profiles.map(p=>{
 const typeId='hollow.'+m.key+'.'+p.level;
 const echo='offset' in m?m.offset:0;
 const move:MoveDef={moveId:typeId+'.attack1',name:m.move,actor:'monster',targeting:m.shape,spread:('spread' in m?m.spread:110)*Math.PI/180,telegraphed:true,durationMs:m.windup+echo+m.recovery,cooldownMs:m.period,width:'width' in m?m.width:86,beats:p.split.map((damage,j)=>({atMs:m.windup+j*echo,damage,reach:m.reach,push:0,hitStopMs:40,lunge:0}))};
 EMBERCLIFF_MOVES.push(move);
 EMBERCLIFF_TYPES.push({typeId,codexKey:m.key,element:m.element,name:m.name,level:p.level,maxHp:p.hp,exp:p.exp,bodyRadius:Math.round(30*m.ratio),wanderSpeed:42,wanderRadius:40,idleMinMs:3000,idleMaxMs:5000,chaseSpeed:m.speed,aggroRadius:Math.max(200,m.reach+40),loseInterestDistance:620,leashRadius:780,attackCycle:[{move,triggerRange:m.reach}],respawnMs:20000,shield:{max:p.shield,stunMs:p.stunMs,bonusPct:p.bonusPct},drops:p.drops.map(d=>({...d}))});
 return {typeId,key:m.key,xywh:m.xywh,ratio:m.ratio,area:m.shape==='rect'?'rect':'circle',lift:i===2?14:0,right:false} as const;
}));
export const EMBERCLIFF_ACCESSORY_GROUP={mapId:'embercliff-flats-01',typeIds:EMBERCLIFF_TYPES.filter(t=>(t.level??0)>=50).map(t=>t.typeId),rows:[['acc-ember-core',100]] as const};
