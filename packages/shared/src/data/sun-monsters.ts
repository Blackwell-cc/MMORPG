// G6.104 · W-02 · coord/sun-ruins-52/balance.json and drops/plan.json
import type {MonsterTypeDef} from './slime.ts';
import type {MoveDef} from './moves.ts';
export const SUN_SPECIES = [
  {
    "key": "sr-seal",
    "name": "ผนึกอัคนีตื่น",
    "element": "fire",
    "period": 2790,
    "windup": 460,
    "reach": 83,
    "move": "ผนึกทะลวง",
    "effect": "เมื่อเริ่มไล่จากนอกระยะกัด พุ่งตรงไปยังจุดที่เห็นเป้าหมายด้วยความเร็ว 1.65 เท่า สูงสุด 145 หน่วย หยุดเมื่อถึงระยะกัดหรือชนฉาก พุ่งได้ครั้งเดียวต่อการไล่และเว้นอย่างน้อย 8 วิ",
    "counter": "หลบข้างเมื่อผนึกแยก พุ่งไม่ทำดาเมจ ยังต้องง้างกัดตามปกติ",
    "recovery": 500,
    "speed": 144,
    "shape": "rect",
    "width": 54,
    "spread": 90,
    "xy": [
      5967,
      1598
    ],
    "ratio": 0.65,
    "xywh": [
      0,
      0,
      324,
      288
    ],
    "profiles": [
      {
        "level": 42,
        "hp": 2275,
        "shield": 540,
        "exp": 168,
        "parts": [
          88
        ],
        "stunMs": 622,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "sr-seal-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-seal-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-seal-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-seal-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 43,
        "hp": 2335,
        "shield": 550,
        "exp": 175,
        "parts": [
          91
        ],
        "stunMs": 614,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "sr-seal-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-seal-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-seal-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-seal-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 44,
        "hp": 2440,
        "shield": 625,
        "exp": 182,
        "parts": [
          92
        ],
        "stunMs": 606,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "sr-seal-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-seal-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-seal-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-seal-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ]
  },
  {
    "key": "sr-column",
    "name": "โกเลมเสาหัก",
    "element": "earth",
    "period": 4040,
    "windup": 900,
    "reach": 117,
    "move": "ตั้งฐานศิลา",
    "effect": "ขณะง้างหมัดและยังมีโล่ ลดระยะที่ถูกผลัก 60% ล็อกทิศตั้งแต่ยกหมัด ทุบเป็นพัดด้านหน้า 100° ไม่มีการลดดาเมจเพิ่ม",
    "counter": "เดินอ้อมหลังหรือทุบโล่ให้แตกก่อนหมัดลง",
    "recovery": 500,
    "speed": 97,
    "shape": "cone",
    "width": 0,
    "spread": 100,
    "xy": [
      4262,
      1558
    ],
    "ratio": 1.08,
    "xywh": [
      0,
      0,
      324,
      278
    ],
    "profiles": [
      {
        "level": 43,
        "hp": 2595,
        "shield": 665,
        "exp": 183,
        "parts": [
          131
        ],
        "stunMs": 614,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "sr-column-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-column-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-column-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-column-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 44,
        "hp": 2710,
        "shield": 755,
        "exp": 190,
        "parts": [
          132
        ],
        "stunMs": 606,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "sr-column-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-column-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-column-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-column-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 45,
        "hp": 2795,
        "shield": 765,
        "exp": 197,
        "parts": [
          135
        ],
        "stunMs": 598,
        "bonusPct": 15,
        "drops": [
          {
            "itemTypeId": "sr-column-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-column-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-column-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-column-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-body",
            "pool": "equipment",
            "chance": 0.00048,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ]
  },
  {
    "key": "sr-vine",
    "name": "บุปผาคัมภีร์โบราณ",
    "element": "plant",
    "period": 3310,
    "windup": 680,
    "reach": 164,
    "move": "เถาเกี่ยวข้อเท้า",
    "effect": "กัดโดนช่วงปลายเถา ระยะ 110–164 หน่วย ลดความเร็วเดิน 18% นาน 1.3 วิ เว้น 6 วิต่อเป้าหมาย ไม่ซ้อนหรือยืดเวลาเดิม",
    "counter": "ประชิดให้ใกล้กว่า 110 หน่วยเพื่อเลี่ยงสโลว์ หรือก้าวพ้นแนวงับ",
    "recovery": 500,
    "speed": 110,
    "shape": "rect",
    "width": 55,
    "spread": 90,
    "xy": [
      4973,
      879
    ],
    "ratio": 0.86,
    "xywh": [
      0,
      0,
      316,
      324
    ],
    "profiles": [
      {
        "level": 45,
        "hp": 2610,
        "shield": 670,
        "exp": 193,
        "parts": [
          112
        ],
        "stunMs": 598,
        "bonusPct": 15,
        "drops": [
          {
            "itemTypeId": "sr-vine-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-vine-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-vine-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-vine-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-head",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-legs",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 46,
        "hp": 2690,
        "shield": 680,
        "exp": 198,
        "parts": [
          114
        ],
        "stunMs": 590,
        "bonusPct": 15,
        "drops": [
          {
            "itemTypeId": "sr-vine-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-vine-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-vine-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-vine-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-head",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-legs",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 47,
        "hp": 2740,
        "shield": 700,
        "exp": 202,
        "parts": [
          117
        ],
        "stunMs": 582,
        "bonusPct": 15,
        "drops": [
          {
            "itemTypeId": "sr-vine-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-vine-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-vine-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-vine-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-head",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-legs",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ]
  },
  {
    "key": "sr-codex",
    "name": "มีมิคคัมภีร์ต้องห้าม",
    "element": "normal",
    "period": 3740,
    "windup": 620,
    "reach": 151,
    "move": "หมึกกระชาก",
    "effect": "ตวัดลิ้น 35% หากโดนจะดึงเข้าไม่เกิน 38 หน่วยโดยไม่ข้ามสิ่งกีดขวาง จากนั้นอีก 0.52 วิงับ 65% ในทิศเดิม ระยะ 115 หน่วย ตรวจโดนแยกสองครั้ง",
    "counter": "หลังโดนลิ้นยังเดินหนีด้านข้างได้ การดึงไม่สตันและไม่ทำดาเมจเพิ่ม",
    "recovery": 500,
    "speed": 107,
    "shape": "rect",
    "width": 65,
    "spread": 90,
    "xy": [
      1563,
      1159
    ],
    "ratio": 0.85,
    "xywh": [
      0,
      0,
      324,
      279
    ],
    "profiles": [
      {
        "level": 46,
        "hp": 2785,
        "shield": 730,
        "exp": 200,
        "parts": [
          46,
          84
        ],
        "stunMs": 590,
        "bonusPct": 15,
        "drops": [
          {
            "itemTypeId": "sr-codex-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-codex-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-codex-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-codex-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-left-hand",
            "pool": "equipment",
            "chance": 0.00072,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 47,
        "hp": 2835,
        "shield": 755,
        "exp": 204,
        "parts": [
          47,
          86
        ],
        "stunMs": 582,
        "bonusPct": 15,
        "drops": [
          {
            "itemTypeId": "sr-codex-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-codex-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-codex-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-codex-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-left-hand",
            "pool": "equipment",
            "chance": 0.00072,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 48,
        "hp": 2970,
        "shield": 800,
        "exp": 209,
        "parts": [
          47,
          88
        ],
        "stunMs": 574,
        "bonusPct": 15,
        "drops": [
          {
            "itemTypeId": "sr-codex-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-codex-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-codex-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-codex-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-left-hand",
            "pool": "equipment",
            "chance": 0.00072,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ]
  },
  {
    "key": "sr-lotus",
    "name": "ภูตธาราโมเสก",
    "element": "water",
    "period": 3540,
    "windup": 730,
    "reach": 198,
    "move": "กระแสเลียบฝั่ง",
    "effect": "หลังปาดคลื่นเป็นพัด 85° ลื่นออกด้านข้าง 62 หน่วยใน 0.34 วิ สลับซ้ายขวาตามรอบ หยุดตรงขอบทางเดิน ไม่เกิดฮิตเพิ่มและยังถูกตีได้",
    "counter": "ดักตำแหน่งถัดไปหรือบีบให้ชิดสิ่งกีดขวาง",
    "recovery": 500,
    "speed": 125,
    "shape": "cone",
    "width": 0,
    "spread": 85,
    "xy": [
      1563,
      2757
    ],
    "ratio": 0.94,
    "xywh": [
      0,
      0,
      324,
      305
    ],
    "profiles": [
      {
        "level": 48,
        "hp": 2825,
        "shield": 730,
        "exp": 205,
        "parts": [
          127
        ],
        "stunMs": 574,
        "bonusPct": 15,
        "drops": [
          {
            "itemTypeId": "sr-lotus-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-lotus-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-lotus-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-lotus-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-right-hand",
            "pool": "equipment",
            "chance": 0.00048,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 49,
        "hp": 2950,
        "shield": 785,
        "exp": 208,
        "parts": [
          130
        ],
        "stunMs": 566,
        "bonusPct": 15,
        "drops": [
          {
            "itemTypeId": "sr-lotus-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-lotus-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-lotus-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-lotus-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-right-hand",
            "pool": "equipment",
            "chance": 0.00048,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 50,
        "hp": 3220,
        "shield": 885,
        "exp": 216,
        "parts": [
          132
        ],
        "stunMs": 558,
        "bonusPct": 14,
        "drops": [
          {
            "itemTypeId": "sr-lotus-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-lotus-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-lotus-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-lotus-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-45-right-hand",
            "pool": "equipment",
            "chance": 0.00048,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-50-head",
            "pool": "equipment",
            "chance": 0.0008,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-50-left-hand",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ]
  },
  {
    "key": "sr-dial",
    "name": "จักรพิทักษ์สุริยะ",
    "element": "wind",
    "period": 4110,
    "windup": 820,
    "reach": 157,
    "move": "คราสสองคม",
    "effect": "กวาดคมคู่ 55% และ 45% ห่างกัน 0.48 วิ พัดละ 110° เอียงซ้ายและขวาจากแนวเล็งข้างละ 35° สลับด้านเริ่มทุกรอบ ล็อกแนวตอนง้าง",
    "counter": "อ้อมหลังหรือออกจากแนวกลางที่ซ้อนกัน 40° จะหลบอย่างน้อยหนึ่งคม",
    "recovery": 500,
    "speed": 130,
    "shape": "cone",
    "width": 0,
    "spread": 110,
    "xy": [
      2984,
      1838
    ],
    "ratio": 1.03,
    "xywh": [
      0,
      0,
      324,
      287
    ],
    "profiles": [
      {
        "level": 50,
        "hp": 3420,
        "shield": 985,
        "exp": 216,
        "parts": [
          88,
          72
        ],
        "stunMs": 558,
        "bonusPct": 14,
        "drops": [
          {
            "itemTypeId": "sr-dial-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-dial-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-dial-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-dial-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-50-body",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-50-legs",
            "pool": "equipment",
            "chance": 0.0008,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-50-right-hand",
            "pool": "equipment",
            "chance": 0.0005,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 51,
        "hp": 3565,
        "shield": 1025,
        "exp": 221,
        "parts": [
          91,
          74
        ],
        "stunMs": 550,
        "bonusPct": 14,
        "drops": [
          {
            "itemTypeId": "sr-dial-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-dial-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-dial-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-dial-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-50-body",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-50-legs",
            "pool": "equipment",
            "chance": 0.0008,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-50-right-hand",
            "pool": "equipment",
            "chance": 0.0005,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 52,
        "hp": 3770,
        "shield": 1050,
        "exp": 227,
        "parts": [
          92,
          76
        ],
        "stunMs": 542,
        "bonusPct": 14,
        "drops": [
          {
            "itemTypeId": "sr-dial-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-dial-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-dial-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-dial-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-50-body",
            "pool": "equipment",
            "chance": 0.0006,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-50-legs",
            "pool": "equipment",
            "chance": 0.0008,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "sr-50-right-hand",
            "pool": "equipment",
            "chance": 0.0005,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ]
  }
] as const;
export const SUN_TYPES:MonsterTypeDef[]=[];
export const SUN_MOVES:MoveDef[]=[];
export const SUN_ART=SUN_SPECIES.flatMap((m,i)=>m.profiles.map(p=>{
 const typeId='hollow.'+m.key+'.'+p.level;
 const echo=m.key==='sr-codex'?520:m.key==='sr-dial'?480:0;
 const move:MoveDef={moveId:typeId+'.attack1',name:m.move,actor:'monster',targeting:m.shape,spread:m.spread*Math.PI/180,telegraphed:true,
  durationMs:m.windup+echo+m.recovery,cooldownMs:m.period,width:m.width,
  beats:p.parts.map((damage,j)=>({atMs:m.windup+j*echo,damage,reach:m.key==='sr-codex'&&j===1?115:m.reach,push:0,hitStopMs:40,lunge:0}))};
 SUN_MOVES.push(move);
 SUN_TYPES.push({typeId,codexKey:m.key,element:m.element,name:m.name,level:p.level,maxHp:p.hp,exp:p.exp,
  bodyRadius:Math.round(30*m.ratio),wanderSpeed:42,wanderRadius:40,idleMinMs:3000,idleMaxMs:5000,chaseSpeed:m.speed,
  aggroRadius:Math.max(200,m.reach+40),loseInterestDistance:620,leashRadius:780,
  attackCycle:[{move,triggerRange:m.reach}],respawnMs:20000,shield:{max:p.shield,stunMs:p.stunMs,bonusPct:p.bonusPct},drops:p.drops.map(d=>({...d}))});
 return {typeId,key:m.key,xywh:m.xywh,ratio:m.ratio,area:m.shape==='rect'?'rect':'circle',lift:[0,4,5].includes(i)?10:0,right:false} as const;
}));
