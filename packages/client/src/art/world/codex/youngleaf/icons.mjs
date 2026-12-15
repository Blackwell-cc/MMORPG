// สร้างโดย tools/sync-visual-youngleaf.mjs จาก c2d4bbc · ห้ามแก้มือ
/** ไอคอนดรอปทุ่งใบอ่อน (อนุมัติแล้ว) · ชื่อไทย = label ใน manifest · content = สัดส่วนความสูงตัวภาพต่อขนาดไฟล์ */
export const ICONS = [
  {
    "id": "hibiscus",
    "label": "กลีบชบาแดง",
    "file": "hibiscus.png",
    "content": 0.766
  },
  {
    "id": "bluebell",
    "label": "ดอกระฆังฟ้า",
    "file": "bluebell.png",
    "content": 0.773
  },
  {
    "id": "clear-seed",
    "label": "เมล็ดใส",
    "file": "clear-seed.png",
    "content": 0.766
  },
  {
    "id": "dew",
    "label": "หยดน้ำค้าง",
    "file": "dew.png",
    "content": 0.828
  },
  {
    "id": "jelly-pearl",
    "label": "ไข่มุกวุ้น",
    "file": "jelly-pearl.png",
    "content": 0.809
  },
  {
    "id": "cap-chip",
    "label": "สะเก็ดหมวกเห็ด",
    "file": "cap-chip.png",
    "content": 0.676
  },
  {
    "id": "spores",
    "label": "สปอร์เรืองแสง",
    "file": "spores.png",
    "content": 0.828
  },
  {
    "id": "glass-shroom",
    "label": "เห็ดแก้วจิ๋ว",
    "file": "glass-shroom.png",
    "content": 0.82
  },
  {
    "id": "fluff",
    "label": "ปุยขนนุ่ม",
    "file": "fluff.png",
    "content": 0.801
  },
  {
    "id": "grass-braid",
    "label": "ดอกหญ้าถัก",
    "file": "grass-braid.png",
    "content": 0.805
  },
  {
    "id": "clover",
    "label": "โคลเวอร์สี่แฉก",
    "file": "clover.png",
    "content": 0.828
  },
  {
    "id": "wave-pebble",
    "label": "กรวดลายคลื่น",
    "file": "wave-pebble.png",
    "content": 0.711
  },
  {
    "id": "rainbow-shell",
    "label": "เปลือกหอยลายรุ้ง",
    "file": "rainbow-shell.png",
    "content": 0.742
  },
  {
    "id": "stream-pearl",
    "label": "มุกลำธาร",
    "file": "stream-pearl.png",
    "content": 0.828
  },
  {
    "id": "resin",
    "label": "เศษยางไม้",
    "file": "resin.png",
    "content": 0.762
  },
  {
    "id": "jade-wing",
    "label": "ปีกเหลือบเขียว",
    "file": "jade-wing.png",
    "content": 0.785
  },
  {
    "id": "gold-acorn",
    "label": "ลูกโอ๊กทอง",
    "file": "gold-acorn.png",
    "content": 0.832
  },
  {
    "id": "copper-button",
    "label": "กระดุมทองแดง",
    "file": "copper-button.png",
    "content": 0.816
  },
  {
    "id": "camp-pin",
    "label": "เข็มกลัดค่ายเก่า",
    "file": "camp-pin.png",
    "content": 0.832
  },
  {
    "id": "silver-badge",
    "label": "ตรายามเงิน",
    "file": "silver-badge.png",
    "content": 0.723
  },
  {
    "id": "amber",
    "label": "แหวนอำพัน",
    "file": "amber.png",
    "content": 0.75
  },
  {
    "id": "leaf",
    "label": "ใบอ่อน",
    "file": "leaf.png",
    "content": 0.656
  },
  {
    "id": "violet",
    "label": "เห็ดม่วง",
    "file": "violet.png",
    "content": 0.742
  }
];
/** ป้ายชั่วคราวของ Codex (previews/youngleaf-hunt/loot-art.mjs) สำหรับของที่ยังไม่มีภาพ · SVG viewBox 64 */
export const BADGES = [
  {
    "label": "เศษกระดองหิน",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\"><g stroke=\"#392738\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#74738c\" d=\"M6 41L17 20 35 9 52 18 59 40 43 55 20 53Z\"/><path fill=\"#bbbcca\" d=\"M6 41L17 20 35 9 52 18 40 38 26 44Z\"/><path fill=\"#92cae2\" d=\"M40 38L52 18 59 40Z\"/><path d=\"M17 20L31 25 26 44 20 53M31 25L35 9M26 44L43 55\" fill=\"none\"/><path d=\"M20 17L33 10\" stroke=\"#ffefbb\"/></g></svg>"
  },
  {
    "label": "เปลือกลูกโอ๊ก",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\"><g stroke=\"#392738\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#a2572d\" d=\"M7 25Q29 40 54 13L57 24Q56 46 34 54L28 59 25 52Q10 49 7 25Z\"/><path fill=\"#ffbc59\" d=\"M7 25L15 18 22 20 25 12 39 17 46 10 54 13Q39 38 7 25Z\"/><path fill=\"none\" stroke=\"#e99641\" d=\"M14 32Q18 42 27 46M48 28Q45 41 37 45\"/></g></svg>"
  },
  {
    "label": "เศษผ้าเก่า",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\"><g stroke=\"#392738\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#b85846\" d=\"M8 18L44 7 57 36 52 50 44 44 34 56 28 49 17 54Z\"/><path fill=\"#e68960\" d=\"M8 18L44 7 30 27 17 54Z\"/><path d=\"M21 37L38 24 51 27M35 34L39 39M38 31L43 35\" stroke=\"#ffe3ac\" fill=\"none\"/></g></svg>"
  }
];
