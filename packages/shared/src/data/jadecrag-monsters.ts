// G6.191 · Accepted profiles; Lv.50 armor rows wait for class-2 eligibility.
import type {MonsterTypeDef} from "./slime.ts";
import type {MoveDef} from "./moves.ts";
export const JADECRAG_SPECIES = [
  {
    "key": "jc-fang",
    "name": "เศษศิลาเขี้ยวทมิฬ",
    "element": "earth",
    "ratio": 0.6,
    "xy": [
      1120,
      2490
    ],
    "xywh": [
      0,
      0,
      283,
      296
    ],
    "skill": "เขี้ยวลอยวาบ",
    "passive": "แรงผลึกสะสม · เริ่มไล่เร็วขึ้น 35% ไม่เกิน 0.75 วิเมื่อพบเป้าครั้งแรก ยุติเมื่อเริ่มง้างหรือ BREAK",
    "details": "เศษหินล้อมกรามก่อนล็อกเส้นพุ่ง 150 หน่วย โดนครั้งเดียว ไม่ติดตามเป้าระหว่างพุ่ง",
    "delay": 540,
    "period": 2700,
    "reach": 150,
    "recovery": 500,
    "echo": 0,
    "speed": 128,
    "profiles": [
      {
        "level": 43,
        "hp": 2350,
        "shield": 515,
        "hit": 92,
        "exp": 175,
        "stun": 614,
        "bonus": 16,
        "split": [
          92
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-0",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-0",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-0",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-0",
            "pool": "equipment",
            "chance": 0.0008,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      },
      {
        "level": 44,
        "hp": 2435,
        "shield": 580,
        "hit": 99,
        "exp": 183,
        "stun": 606,
        "bonus": 16,
        "split": [
          99
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-0",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-0",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-0",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-0",
            "pool": "equipment",
            "chance": 0.0008,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      }
    ]
  },
  {
    "key": "jc-root",
    "name": "รากมารฉีกผา",
    "element": "plant",
    "ratio": 0.85,
    "xy": [
      2950,
      2770
    ],
    "xywh": [
      0,
      0,
      545,
      386
    ],
    "skill": "รากไขว้ฉีกศิลา",
    "passive": "ยางรากคำสาป · เดินช้าลง 30% 0.7 วิเมื่อฮิตโดน ไม่สะสม",
    "details": "ยกรากคมขึ้นก่อนกวาดรูปกรวย 130 หน่วย ถ้าโดนเดินช้าลง 30% เป็นเวลา 0.7 วิ ไม่ซ้อนกับตัวเดียวกัน",
    "delay": 700,
    "period": 3250,
    "reach": 130,
    "recovery": 750,
    "echo": 0,
    "speed": 88,
    "profiles": [
      {
        "level": 44,
        "hp": 2565,
        "shield": 660,
        "hit": 112,
        "exp": 187,
        "stun": 606,
        "bonus": 16,
        "split": [
          112
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-1",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-1",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-0",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-2",
            "pool": "equipment",
            "chance": 0.0008,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      },
      {
        "level": 45,
        "hp": 2645,
        "shield": 660,
        "hit": 115,
        "exp": 192,
        "stun": 598,
        "bonus": 15,
        "split": [
          115
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-1",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-1",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-0",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-2",
            "pool": "equipment",
            "chance": 0.0008,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      },
      {
        "level": 46,
        "hp": 2730,
        "shield": 680,
        "hit": 122,
        "exp": 198,
        "stun": 590,
        "bonus": 15,
        "split": [
          122
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-1",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-1",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-0",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-2",
            "pool": "equipment",
            "chance": 0.0008,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      }
    ]
  },
  {
    "key": "jc-eye",
    "name": "เนตรผนึกบรรพกาล",
    "element": "normal",
    "ratio": 1,
    "xy": [
      4630,
      2250
    ],
    "xywh": [
      0,
      0,
      478,
      412
    ],
    "skill": "เนตรผนึกส่องคำสาป",
    "passive": "วงผนึกตั้งระยะ · เมื่อเป้าอยู่ชิด ถอยไม่เกิน 60 หน่วยก่อนเริ่มรอบโจมตี หยุดที่ขอบชน",
    "details": "แผ่นผนึกหมุนเข้าหาดวงตาแล้วฉายลำแสงเส้นตรง 250 หน่วย ล็อกแนวตั้งแต่เริ่มง้าง โดนครั้งเดียว",
    "delay": 850,
    "period": 3550,
    "reach": 250,
    "recovery": 750,
    "echo": 0,
    "speed": 90,
    "profiles": [
      {
        "level": 45,
        "hp": 2535,
        "shield": 700,
        "hit": 122,
        "exp": 192,
        "stun": 598,
        "bonus": 15,
        "split": [
          122
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-2",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-2",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-1",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-3",
            "pool": "equipment",
            "chance": 0.0006,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      },
      {
        "level": 46,
        "hp": 2620,
        "shield": 720,
        "hit": 129,
        "exp": 198,
        "stun": 590,
        "bonus": 15,
        "split": [
          129
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-2",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-2",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-1",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-3",
            "pool": "equipment",
            "chance": 0.0006,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      },
      {
        "level": 47,
        "hp": 2715,
        "shield": 725,
        "hit": 133,
        "exp": 202,
        "stun": 582,
        "bonus": 15,
        "split": [
          133
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-2",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-2",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-1",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-3",
            "pool": "equipment",
            "chance": 0.0006,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      }
    ]
  },
  {
    "key": "jc-current",
    "name": "อสูรวังวนหยก",
    "element": "water",
    "ratio": 1.15,
    "xy": [
      1940,
      3650
    ],
    "xywh": [
      0,
      0,
      355,
      531
    ],
    "skill": "กระแสย้อนผนึก",
    "passive": "ร่างน้ำไหล · หลังคลื่นย้อนจบ ลอยเฉียงไม่เกิน 45 หน่วยในช่วงพัก หยุดเมื่อชนวัตถุ และยังถูกตีได้",
    "details": "คลื่นพุ่งออกแล้วไหลย้อนตามเส้นเดิม แยกฮิต 45% และ 55% ของดาเมจรวม ฮิตย้อนช้ากว่าฮิตแรก 0.65 วิ",
    "delay": 700,
    "period": 3750,
    "reach": 190,
    "recovery": 700,
    "echo": 650,
    "speed": 98,
    "profiles": [
      {
        "level": 46,
        "hp": 2675,
        "shield": 665,
        "hit": 132,
        "exp": 198,
        "stun": 590,
        "bonus": 15,
        "split": [
          59,
          73
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-3",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-3",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-1",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-4",
            "pool": "equipment",
            "chance": 0.0008,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      },
      {
        "level": 47,
        "hp": 2770,
        "shield": 670,
        "hit": 135,
        "exp": 202,
        "stun": 582,
        "bonus": 15,
        "split": [
          61,
          74
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-3",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-3",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-1",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-4",
            "pool": "equipment",
            "chance": 0.0008,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      },
      {
        "level": 48,
        "hp": 2860,
        "shield": 700,
        "hit": 139,
        "exp": 206,
        "stun": 574,
        "bonus": 15,
        "split": [
          63,
          76
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-3",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-3",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-1",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-4",
            "pool": "equipment",
            "chance": 0.0008,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      }
    ]
  },
  {
    "key": "jc-executioner",
    "name": "เพชฌฆาตศิลาหยก",
    "element": "earth",
    "ratio": 1.45,
    "xy": [
      6900,
      2180
    ],
    "xywh": [
      0,
      0,
      519,
      511
    ],
    "skill": "คมผาศิลา",
    "passive": "เกราะคมหยก · ลดดาเมจด้านหน้า 20% นาน 0.6 วิขณะชูแขนและมีโล่",
    "details": "ยกแขนคมหยกกันด้านหน้า 120° ลดดาเมจเข้า 20% ขณะมีโล่ 0.6 วิ แล้วฟันกรวยกว้าง ฮิตเดียว โล่แตกยกเลิกการ์ดและท่าที่ค้างทันที",
    "delay": 930,
    "period": 4050,
    "reach": 145,
    "recovery": 800,
    "echo": 0,
    "speed": 78,
    "profiles": [
      {
        "level": 48,
        "hp": 3065,
        "shield": 840,
        "hit": 144,
        "exp": 210,
        "stun": 574,
        "bonus": 15,
        "split": [
          144
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-4",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-4",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-2",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-1",
            "pool": "equipment",
            "chance": 0.0006,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      },
      {
        "level": 49,
        "hp": 3190,
        "shield": 930,
        "hit": 147,
        "exp": 214,
        "stun": 566,
        "bonus": 15,
        "split": [
          147
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-4",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-4",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-2",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-1",
            "pool": "equipment",
            "chance": 0.0006,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": []
      },
      {
        "level": 50,
        "hp": 3290,
        "shield": 955,
        "hit": 151,
        "exp": 216,
        "stun": 558,
        "bonus": 14,
        "split": [
          151
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-4",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-4",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-2",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-1",
            "pool": "equipment",
            "chance": 0.0006,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": [
          {
            "itemTypeId": "jc-rift50-0",
            "pool": "equipment",
            "chance": 0.0007,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-rift50-2",
            "pool": "equipment",
            "chance": 0.0007,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ]
      },
      {
        "level": 51,
        "hp": 3390,
        "shield": 980,
        "hit": 156,
        "exp": 221,
        "stun": 550,
        "bonus": 14,
        "split": [
          156
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-4",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-4",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-2",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-seal45-1",
            "pool": "equipment",
            "chance": 0.0006,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": [
          {
            "itemTypeId": "jc-rift50-0",
            "pool": "equipment",
            "chance": 0.0007,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-rift50-2",
            "pool": "equipment",
            "chance": 0.0007,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ]
      }
    ]
  },
  {
    "key": "jc-rift",
    "name": "มฤตยูรอยแยกหยก",
    "element": "normal",
    "ratio": 1.55,
    "xy": [
      6660,
      1120
    ],
    "xywh": [
      0,
      0,
      595,
      529
    ],
    "skill": "รอยแยกกรงเล็บคู่",
    "passive": "แรงดันรอยแยก · ขณะมีโล่เคลื่อนที่เข้าประชิดแล้วล็อกแขนโจมตีสองแนว เมื่อโล่แตกยกเลิกกรงเล็บที่ยังไม่โดน",
    "details": "ลิ่มศิลาด้านข้างกางออกแล้วแทงลงสองแนวที่ล็อกตั้งแต่เริ่มง้าง ฮิตแรก 40% ฮิตสอง 60% ตามหลัง 0.7 วิ ไม่มีดาเมจต่อเนื่องหรืออมตะ",
    "delay": 800,
    "period": 4400,
    "reach": 175,
    "recovery": 900,
    "echo": 700,
    "speed": 92,
    "profiles": [
      {
        "level": 50,
        "hp": 3450,
        "shield": 945,
        "hit": 159,
        "exp": 216,
        "stun": 558,
        "bonus": 14,
        "split": [
          64,
          95
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-5",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-5",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-2",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-portal",
            "pool": "mapRare",
            "chance": 0.0001,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": [
          {
            "itemTypeId": "jc-rift50-1",
            "pool": "equipment",
            "chance": 0.0005,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ]
      },
      {
        "level": 51,
        "hp": 3555,
        "shield": 970,
        "hit": 164,
        "exp": 221,
        "stun": 550,
        "bonus": 14,
        "split": [
          66,
          98
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-5",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-5",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-2",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-portal",
            "pool": "mapRare",
            "chance": 0.0001,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": [
          {
            "itemTypeId": "jc-rift50-1",
            "pool": "equipment",
            "chance": 0.0005,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ]
      },
      {
        "level": 52,
        "hp": 3660,
        "shield": 995,
        "hit": 169,
        "exp": 227,
        "stun": 542,
        "bonus": 14,
        "split": [
          68,
          101
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-5",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-5",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-2",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-portal",
            "pool": "mapRare",
            "chance": 0.0001,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": [
          {
            "itemTypeId": "jc-rift50-1",
            "pool": "equipment",
            "chance": 0.0005,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ]
      },
      {
        "level": 53,
        "hp": 3760,
        "shield": 1020,
        "hit": 173,
        "exp": 232,
        "stun": 534,
        "bonus": 14,
        "split": [
          69,
          104
        ],
        "drops": [
          {
            "itemTypeId": "jc-trade-5",
            "pool": "trade",
            "chance": 0.44,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-material-5",
            "pool": "material",
            "chance": 0.39,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-collect-2",
            "pool": "collectible",
            "chance": 0.03,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          },
          {
            "itemTypeId": "jc-portal",
            "pool": "mapRare",
            "chance": 0.0001,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ],
        "pendingArmor": [
          {
            "itemTypeId": "jc-rift50-1",
            "pool": "equipment",
            "chance": 0.0005,
            "selection": "exclusive",
            "min": 1,
            "max": 1
          }
        ]
      }
    ]
  }
] as const;
export const JADECRAG_MOVES:MoveDef[]=[];
export const JADECRAG_TYPES:MonsterTypeDef[]=[];
export const JADECRAG_ART=JADECRAG_SPECIES.flatMap((m,i)=>m.profiles.map(p=>{
  const typeId="hollow."+m.key+"."+p.level;
  const straight=[0,2,3,5].includes(i);
  const move:MoveDef={
    moveId:typeId+".attack1",name:m.skill,actor:"monster",targeting:straight?"rect":"cone",
    spread:(i===4?120:110)*Math.PI/180,telegraphed:true,
    durationMs:m.delay+m.echo+m.recovery,cooldownMs:m.period,width:[58,80,54,66,105,68][i],
    beats:p.split.map((damage,j)=>({atMs:m.delay+j*m.echo,damage,reach:m.reach,push:0,hitStopMs:40,lunge:0})),
  };
  JADECRAG_MOVES.push(move);
  JADECRAG_TYPES.push({typeId,codexKey:m.key,element:m.element,name:m.name,level:p.level,maxHp:p.hp,exp:p.exp,
    bodyRadius:Math.round(30*m.ratio),wanderSpeed:42,wanderRadius:40,idleMinMs:3000,idleMaxMs:5000,
    chaseSpeed:m.speed,aggroRadius:Math.max(200,m.reach+40),loseInterestDistance:620,leashRadius:780,
    attackCycle:[{move,triggerRange:m.reach}],respawnMs:20000,
    shield:{max:p.shield,stunMs:p.stun,bonusPct:p.bonus},drops:p.drops.map(d=>({...d}))});
  return {typeId,key:m.key,xywh:m.xywh,ratio:m.ratio,area:straight?"rect":"circle",lift:[15,0,20,0,0,8][i],right:false} as const;
}));
export const JADECRAG_ACCESSORY_GROUP={mapId:"jadecrag-valley-01",typeIds:JADECRAG_TYPES.map(t=>t.typeId),rows:[["acc-jade-sky",100]] as const};
