// G6.168 W-05 · Approved coord/pollen-bells-44/{balance,drops/plan}.json
import type {MonsterTypeDef} from './slime.ts';
import type {MoveDef} from './moves.ts';
export const PB40_SPECIES = [
  {
    "key": "pb40-clapper",
    "name": "กระดิ่งเขี้ยวทอง",
    "element": "plant",
    "period": 2540,
    "windup": 480,
    "reach": 98,
    "move": "ลูกตุ้มสะบัด",
    "effect": "เอนดอกก่อนเหวี่ยงเกสรเป็นพัด 100° เฉพาะปลายวงระยะ 70–98 ผลักออก 24 หน่วย ซ้ำเป้าเดิมได้ทุก 5 วิ",
    "counter": "ขยับชิดเพื่อกันแรงผลัก หรือเดินอ้อมหลังเพื่อหลบทั้งฮิต",
    "recovery": 420,
    "speed": 108,
    "spread": 100,
    "xy": [
      860,
      1760
    ],
    "ratio": 0.68,
    "xywh": [
      0,
      0,
      430,
      440
    ],
    "gap": 0,
    "profiles": [
      {
        "level": 35,
        "hp": 1705,
        "shield": 375,
        "exp": 133,
        "parts": [
          74
        ],
        "stunMs": 678,
        "bonusPct": 17,
        "drops": [
          {
            "itemTypeId": "pb40-clapper-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-clapper-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-clapper-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-clapper-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 36,
        "hp": 1790,
        "shield": 400,
        "exp": 139,
        "parts": [
          75
        ],
        "stunMs": 670,
        "bonusPct": 17,
        "drops": [
          {
            "itemTypeId": "pb40-clapper-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-clapper-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-clapper-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-clapper-3",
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
    "key": "pb40-shears",
    "name": "เคียวหมอกม่วง",
    "element": "wind",
    "period": 2990,
    "windup": 530,
    "reach": 122,
    "move": "กลีบเคียวไขว้",
    "effect": "กลีบซ้ายและขวากวาดห่างกัน 420 ms พัดข้างละ 100° เอียงจากแนวเดิมข้างละ 30° ตรงกลางโดนได้สองฮิต 45% และ 55%",
    "counter": "ออกด้านที่เคียวแรกกวาดผ่าน หรือทำโล่แตกระหว่างสองจังหวะ",
    "recovery": 510,
    "speed": 133,
    "spread": 100,
    "xy": [
      1740,
      2770
    ],
    "ratio": 0.76,
    "xywh": [
      0,
      0,
      480,
      420
    ],
    "gap": 420,
    "profiles": [
      {
        "level": 36,
        "hp": 1840,
        "shield": 420,
        "exp": 140,
        "parts": [
          41,
          50
        ],
        "stunMs": 670,
        "bonusPct": 17,
        "drops": [
          {
            "itemTypeId": "pb40-shears-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-shears-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-shears-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-shears-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 37,
        "hp": 1925,
        "shield": 445,
        "exp": 145,
        "parts": [
          41,
          51
        ],
        "stunMs": 662,
        "bonusPct": 17,
        "drops": [
          {
            "itemTypeId": "pb40-shears-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-shears-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-shears-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-shears-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 38,
        "hp": 2015,
        "shield": 475,
        "exp": 151,
        "parts": [
          42,
          52
        ],
        "stunMs": 654,
        "bonusPct": 17,
        "drops": [
          {
            "itemTypeId": "pb40-shears-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-shears-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-shears-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-shears-3",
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
    "key": "pb40-lotus",
    "name": "บัวงับหยาดลวง",
    "element": "water",
    "period": 3160,
    "windup": 640,
    "reach": 146,
    "move": "หยาดเหนียว",
    "effect": "ยื่นหยดน้ำก่อนหุบกลีบ 74° ผู้ถูกงับในระยะ 96–146 เดินช้าลง 20% นาน 1.2 วิ ซ้ำเป้าเดิมได้ทุก 6 วิ",
    "counter": "เลี่ยงออกข้างตอนหยดน้ำยืด เข้าชิดจะโดนดาเมจแต่ไม่ติดช้า",
    "recovery": 435,
    "speed": 92,
    "spread": 74,
    "xy": [
      1990,
      1160
    ],
    "ratio": 0.82,
    "xywh": [
      0,
      0,
      456,
      410
    ],
    "gap": 0,
    "profiles": [
      {
        "level": 38,
        "hp": 2040,
        "shield": 485,
        "exp": 152,
        "parts": [
          97
        ],
        "stunMs": 654,
        "bonusPct": 17,
        "drops": [
          {
            "itemTypeId": "pb40-lotus-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lotus-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lotus-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lotus-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 39,
        "hp": 2130,
        "shield": 510,
        "exp": 157,
        "parts": [
          98
        ],
        "stunMs": 646,
        "bonusPct": 17,
        "drops": [
          {
            "itemTypeId": "pb40-lotus-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lotus-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lotus-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lotus-3",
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
    "key": "pb40-root",
    "name": "ศิลารากหนาม",
    "element": "earth",
    "period": 3580,
    "windup": 830,
    "reach": 112,
    "move": "หยั่งรากค้ำศิลา",
    "effect": "ปักรากระหว่างง้างกระแทกพื้นเป็นพัด 112° ขณะมีโล่ระยะถูกผลักเหลือ 35% เฉพาะตอนง้าง ยังรับดาเมจและเสียโล่เต็ม",
    "counter": "เดินอ้อมขณะรากตรึงตัว หรือทุบโล่ให้แตกเพื่อถอนรากและหยุดท่า",
    "recovery": 590,
    "speed": 80,
    "spread": 112,
    "xy": [
      3300,
      2610
    ],
    "ratio": 0.88,
    "xywh": [
      0,
      0,
      466,
      443
    ],
    "gap": 0,
    "profiles": [
      {
        "level": 39,
        "hp": 2170,
        "shield": 555,
        "exp": 161,
        "parts": [
          110
        ],
        "stunMs": 646,
        "bonusPct": 17,
        "drops": [
          {
            "itemTypeId": "pb40-root-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-root-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-root-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-root-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 40,
        "hp": 2260,
        "shield": 585,
        "exp": 166,
        "parts": [
          111
        ],
        "stunMs": 638,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "pb40-root-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-root-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-root-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-root-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-mage-body",
            "pool": "equipment",
            "chance": 0.00056,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-mage-legs",
            "pool": "equipment",
            "chance": 0.00072,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-legs",
            "pool": "equipment",
            "chance": 0.00072,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 41,
        "hp": 2345,
        "shield": 610,
        "exp": 172,
        "parts": [
          112
        ],
        "stunMs": 630,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "pb40-root-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-root-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-root-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-root-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-mage-body",
            "pool": "equipment",
            "chance": 0.00056,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-mage-legs",
            "pool": "equipment",
            "chance": 0.00072,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-legs",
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
    "key": "pb40-lance",
    "name": "หอกเกสรอำพัน",
    "element": "wind",
    "period": 3250,
    "windup": 780,
    "reach": 225,
    "move": "ปักเงาเกสร",
    "effect": "ผลึกรวมปลายเป็นหอก ล็อกจุดที่ผู้เล่นยืนหลังเริ่มง้าง 220 ms แล้วตกใส่จุดนั้นครั้งเดียวในรัศมี 46 หน่วย ไม่ตามเป้าหลังล็อก",
    "counter": "เมื่อปลายหอกหุบ ให้เดินพ้นจุดเดิมใน 560 ms แล้วสวนกลับ",
    "recovery": 500,
    "speed": 105,
    "spread": 360,
    "xy": [
      4120,
      1020
    ],
    "ratio": 0.79,
    "xywh": [
      0,
      0,
      452,
      417
    ],
    "gap": 0,
    "profiles": [
      {
        "level": 41,
        "hp": 2285,
        "shield": 570,
        "exp": 168,
        "parts": [
          107
        ],
        "stunMs": 630,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "pb40-lance-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lance-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lance-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lance-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-mage-left-hand",
            "pool": "equipment",
            "chance": 0.00064,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-head",
            "pool": "equipment",
            "chance": 0.0007,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-body",
            "pool": "equipment",
            "chance": 0.00056,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-right-hand",
            "pool": "equipment",
            "chance": 0.00048,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 42,
        "hp": 2370,
        "shield": 595,
        "exp": 174,
        "parts": [
          108
        ],
        "stunMs": 622,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "pb40-lance-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lance-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lance-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lance-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-mage-left-hand",
            "pool": "equipment",
            "chance": 0.00064,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-head",
            "pool": "equipment",
            "chance": 0.0007,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-body",
            "pool": "equipment",
            "chance": 0.00056,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-right-hand",
            "pool": "equipment",
            "chance": 0.00048,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 43,
        "hp": 2460,
        "shield": 625,
        "exp": 179,
        "parts": [
          109
        ],
        "stunMs": 614,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "pb40-lance-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lance-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lance-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-lance-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-mage-left-hand",
            "pool": "equipment",
            "chance": 0.00064,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-head",
            "pool": "equipment",
            "chance": 0.0007,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-body",
            "pool": "equipment",
            "chance": 0.00056,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-right-hand",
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
    "key": "pb40-horn",
    "name": "อสูรแตรกลืนเสียง",
    "element": "plant",
    "period": 3820,
    "windup": 710,
    "reach": 150,
    "move": "เสียงเรียกเข้าปากแตร",
    "effect": "กระดิ่งคู่สั่นเป็นพัด 92° ฮิตแรก 30% ดึง 32 หน่วยได้ทุก 7 วิ ต่อเป้า อีก 600 ms งับ 70% ในพัด 65° ระยะ 118 แนวเดิม",
    "counter": "หลังถูกดึงยังเดินได้ ให้ถอยหรือหลบข้างก่อนปากแตรงับ ฮิตสองตรวจตำแหน่งใหม่",
    "recovery": 600,
    "speed": 95,
    "spread": 92,
    "xy": [
      5370,
      1940
    ],
    "ratio": 1.01,
    "xywh": [
      0,
      0,
      482,
      461
    ],
    "gap": 600,
    "profiles": [
      {
        "level": 43,
        "hp": 2535,
        "shield": 645,
        "exp": 182,
        "parts": [
          38,
          89
        ],
        "stunMs": 614,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "pb40-horn-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-horn-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-horn-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-horn-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-mage-head",
            "pool": "equipment",
            "chance": 0.0007,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-mage-right-hand",
            "pool": "equipment",
            "chance": 0.00048,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-left-hand",
            "pool": "equipment",
            "chance": 0.00064,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      },
      {
        "level": 44,
        "hp": 2625,
        "shield": 670,
        "exp": 188,
        "parts": [
          38,
          90
        ],
        "stunMs": 606,
        "bonusPct": 16,
        "drops": [
          {
            "itemTypeId": "pb40-horn-0",
            "pool": "trade",
            "chance": 0.3,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-horn-1",
            "pool": "trade",
            "chance": 0.24,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-horn-2",
            "pool": "material",
            "chance": 0.26,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-horn-3",
            "pool": "material",
            "chance": 0.1,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-mage-head",
            "pool": "equipment",
            "chance": 0.0007,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-mage-right-hand",
            "pool": "equipment",
            "chance": 0.00048,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          },
          {
            "itemTypeId": "pb40-archer-left-hand",
            "pool": "equipment",
            "chance": 0.00064,
            "min": 1,
            "max": 1,
            "selection": "exclusive"
          }
        ]
      }
    ]
  }
] as const;
export const PB40_TYPES:MonsterTypeDef[]=[];
export const PB40_MOVES:MoveDef[]=[];
export const PB40_ART=PB40_SPECIES.flatMap((m,i)=>m.profiles.map(p=>{
 const typeId='hollow.'+m.key+'.'+p.level;
 const echo=m.gap;
 const move:MoveDef={moveId:typeId+'.attack1',name:m.move,actor:'monster',targeting:m.key==='pb40-lance'?'circle':'cone',spread:m.spread*Math.PI/180,telegraphed:true,
  durationMs:m.windup+echo+m.recovery,cooldownMs:m.period,width:0,
  beats:p.parts.map((damage,j)=>({atMs:m.windup+j*echo,damage,reach:m.key==='pb40-horn'&&j===1?118:m.key==='pb40-lance'?46:m.reach,push:0,hitStopMs:40,lunge:0}))};
 PB40_MOVES.push(move);
 PB40_TYPES.push({typeId,codexKey:m.key,element:m.element,name:m.name,level:p.level,maxHp:p.hp,exp:p.exp,
  bodyRadius:Math.round(30*m.ratio),wanderSpeed:42,wanderRadius:40,idleMinMs:3000,idleMaxMs:5000,chaseSpeed:m.speed,
  aggroRadius:Math.max(200,m.reach+40),loseInterestDistance:620,leashRadius:780,
  attackCycle:[{move,triggerRange:m.reach}],respawnMs:20000,shield:{max:p.shield,stunMs:p.stunMs,bonusPct:p.bonusPct},drops:p.drops.map(d=>({...d}))});
 return {typeId,key:m.key,xywh:m.xywh,ratio:m.ratio,area:'circle',lift:[0,1,4].includes(i)?10:0,right:false} as const;
}));
