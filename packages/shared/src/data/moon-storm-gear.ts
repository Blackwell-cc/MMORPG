import {PB40_ITEMS,PB40_ROLES,PB40_SETS,PB40_FAMILIES} from "./pb40-gear.ts";
import {SUN_ITEMS,SUN_ROLES,SUN_SETS,SUN_FAMILIES} from "./sun-gear.ts";
import {VEIL_ITEMS,VEIL_GEAR,VEIL_ROLES,VEIL_SET,VEIL_FAMILIES} from "./shadowveil-gear.ts";
import {JADECRAG_ITEMS,JADECRAG_GEAR,JADECRAG_ROLES,JADECRAG_SETS,JADECRAG_FAMILIES} from "./jadecrag-gear.ts";
import {FROST_ITEMS,FROST_GEAR,FROST_ROLES,FROST_SET,FROST_FAMILIES} from "./frostglass-gear.ts";
import {QUARRY_ITEMS,QUARRY_GEAR,QUARRY_ROLES,QUARRY_SET,QUARRY_FAMILIES} from "./ironwhorl-gear.ts";
import {WRECK_ITEMS,WRECK_GEAR,WRECK_ROLES,WRECK_SET,WRECK_FAMILIES} from "./spirit-wreck-gear.ts";
export const RING_ITEMS = [
  ...QUARRY_ITEMS,
  ...WRECK_ITEMS,
  ...FROST_ITEMS,
  ...VEIL_ITEMS,
  ...PB40_ITEMS,...SUN_ITEMS,
  ...JADECRAG_ITEMS,
  {"id":"mm-lunar-mirror","name":"กระจกเก็บเงาจันทร์","pool":"mapRare","sell":3200,"grade":"rare","maxStack":99,"sources":["ภูตลักไฟ","บัวงับจันทร์","ระลอกแฝด","เงาเย็บยิ้ม","พิณครวญจันทร์","ปากเหวกลืนแสง"],"description":"กระจกเก็บเงาจันทร์ · แอ่งจันทร์สะท้อน"},
  {"id":"mm-ember-thief-material","name":"กระเบื้องโคมชาด","pool":"material","sell":20,"grade":"common","maxStack":99,"sources":["ภูตลักไฟ"],"description":"กระเบื้องโคมชาด · แอ่งจันทร์สะท้อน"},
  {"id":"mm-ember-thief-trade","name":"ไส้โคมไหม้","pool":"trade","sell":17,"grade":"common","maxStack":99,"sources":["ภูตลักไฟ"],"description":"ไส้โคมไหม้ · แอ่งจันทร์สะท้อน"},
  {"id":"mm-ember-thief-collectible","name":"จุกโคมทอง","pool":"collectible","sell":46,"grade":"uncommon","maxStack":99,"sources":["ภูตลักไฟ"],"description":"จุกโคมทอง · แอ่งจันทร์สะท้อน"},
  {"id":"mm-ember-thief-treasure","name":"โคมกักเพลิง","pool":"treasure","sell":265,"grade":"uncommon","maxStack":99,"sources":["ภูตลักไฟ"],"description":"โคมกักเพลิง · แอ่งจันทร์สะท้อน"},
  {"id":"mm-moon-lotus-material","name":"เขี้ยวบัวงาชมพู","pool":"material","sell":20,"grade":"common","maxStack":99,"sources":["บัวงับจันทร์"],"description":"เขี้ยวบัวงาชมพู · แอ่งจันทร์สะท้อน"},
  {"id":"mm-moon-lotus-trade","name":"รากบัวขด","pool":"trade","sell":17,"grade":"common","maxStack":99,"sources":["บัวงับจันทร์"],"description":"รากบัวขด · แอ่งจันทร์สะท้อน"},
  {"id":"mm-moon-lotus-collectible","name":"ฝักบัวเจ็ดหลุม","pool":"collectible","sell":48,"grade":"uncommon","maxStack":99,"sources":["บัวงับจันทร์"],"description":"ฝักบัวเจ็ดหลุม · แอ่งจันทร์สะท้อน"},
  {"id":"mm-moon-lotus-treasure","name":"เมล็ดจันทร์แรกแย้ม","pool":"treasure","sell":280,"grade":"uncommon","maxStack":99,"sources":["บัวงับจันทร์"],"description":"เมล็ดจันทร์แรกแย้ม · แอ่งจันทร์สะท้อน"},
  {"id":"mm-twin-tide-material","name":"แก้วคลื่นคม","pool":"material","sell":21,"grade":"common","maxStack":99,"sources":["ระลอกแฝด"],"description":"แก้วคลื่นคม · แอ่งจันทร์สะท้อน"},
  {"id":"mm-twin-tide-trade","name":"ฟองคลื่นเกาะกลุ่ม","pool":"trade","sell":18,"grade":"common","maxStack":99,"sources":["ระลอกแฝด"],"description":"ฟองคลื่นเกาะกลุ่ม · แอ่งจันทร์สะท้อน"},
  {"id":"mm-twin-tide-collectible","name":"หยดน้ำคู่","pool":"collectible","sell":50,"grade":"uncommon","maxStack":99,"sources":["ระลอกแฝด"],"description":"หยดน้ำคู่ · แอ่งจันทร์สะท้อน"},
  {"id":"mm-twin-tide-treasure","name":"มุกเกลียวธาร","pool":"treasure","sell":295,"grade":"uncommon","maxStack":99,"sources":["ระลอกแฝด"],"description":"มุกเกลียวธาร · แอ่งจันทร์สะท้อน"},
  {"id":"mm-sewn-smile-material","name":"หลอดด้ายเย็บเงา","pool":"material","sell":22,"grade":"common","maxStack":99,"sources":["เงาเย็บยิ้ม"],"description":"หลอดด้ายเย็บเงา · แอ่งจันทร์สะท้อน"},
  {"id":"mm-sewn-smile-trade","name":"เศษกระเบื้องลายทอง","pool":"trade","sell":19,"grade":"common","maxStack":99,"sources":["เงาเย็บยิ้ม"],"description":"เศษกระเบื้องลายทอง · แอ่งจันทร์สะท้อน"},
  {"id":"mm-sewn-smile-collectible","name":"เข็มเงินร้อยเงา","pool":"collectible","sell":54,"grade":"uncommon","maxStack":99,"sources":["เงาเย็บยิ้ม"],"description":"เข็มเงินร้อยเงา · แอ่งจันทร์สะท้อน"},
  {"id":"mm-sewn-smile-treasure","name":"หน้ากากยิ้มร้าว","pool":"treasure","sell":315,"grade":"uncommon","maxStack":99,"sources":["เงาเย็บยิ้ม"],"description":"หน้ากากยิ้มร้าว · แอ่งจันทร์สะท้อน"},
  {"id":"mm-moon-harp-material","name":"สายพิณทอง","pool":"material","sell":23,"grade":"common","maxStack":99,"sources":["พิณครวญจันทร์"],"description":"สายพิณทอง · แอ่งจันทร์สะท้อน"},
  {"id":"mm-moon-harp-trade","name":"ริบบิ้นหมอกม่วง","pool":"trade","sell":20,"grade":"common","maxStack":99,"sources":["พิณครวญจันทร์"],"description":"ริบบิ้นหมอกม่วง · แอ่งจันทร์สะท้อน"},
  {"id":"mm-moon-harp-collectible","name":"กระดิ่งปลายสาย","pool":"collectible","sell":57,"grade":"uncommon","maxStack":99,"sources":["พิณครวญจันทร์"],"description":"กระดิ่งปลายสาย · แอ่งจันทร์สะท้อน"},
  {"id":"mm-moon-harp-treasure","name":"พิณเสี้ยวจันทร์","pool":"treasure","sell":340,"grade":"uncommon","maxStack":99,"sources":["พิณครวญจันทร์"],"description":"พิณเสี้ยวจันทร์ · แอ่งจันทร์สะท้อน"},
  {"id":"mm-light-maw-material","name":"เขี้ยวผลึกไพลิน","pool":"material","sell":24,"grade":"common","maxStack":99,"sources":["ปากเหวกลืนแสง"],"description":"เขี้ยวผลึกไพลิน · แอ่งจันทร์สะท้อน"},
  {"id":"mm-light-maw-trade","name":"หินดำคลุมมอส","pool":"trade","sell":21,"grade":"common","maxStack":99,"sources":["ปากเหวกลืนแสง"],"description":"หินดำคลุมมอส · แอ่งจันทร์สะท้อน"},
  {"id":"mm-light-maw-collectible","name":"เนตรอำพันในศิลา","pool":"collectible","sell":60,"grade":"uncommon","maxStack":99,"sources":["ปากเหวกลืนแสง"],"description":"เนตรอำพันในศิลา · แอ่งจันทร์สะท้อน"},
  {"id":"mm-light-maw-treasure","name":"วงเขี้ยวสุญญะ","pool":"treasure","sell":365,"grade":"uncommon","maxStack":99,"sources":["ปากเหวกลืนแสง"],"description":"วงเขี้ยวสุญญะ · แอ่งจันทร์สะท้อน"},
  {"id":"mm-eclipse-warrior-0","name":"หมวกเกราะเขี้ยวคราส","pool":"equipment","sell":850,"grade":"common","maxStack":1,"sources":["ปากเหวกลืนแสง"],"description":"หมวกเกราะเขี้ยวคราส · ผู้พิทักษ์คราส Lv.45 · Warrior"},
  {"id":"mm-eclipse-warrior-1","name":"เกราะเนตรปากเหว","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["ปากเหวกลืนแสง"],"description":"เกราะเนตรปากเหว · ผู้พิทักษ์คราส Lv.45 · Warrior"},
  {"id":"mm-eclipse-warrior-2","name":"สนับขาศิลาเย็บเงา","pool":"equipment","sell":890,"grade":"common","maxStack":1,"sources":["เงาเย็บยิ้ม"],"description":"สนับขาศิลาเย็บเงา · ผู้พิทักษ์คราส Lv.45 · Warrior"},
  {"id":"mm-eclipse-warrior-3","name":"ดาบยาวผ่าคราส","pool":"equipment","sell":1300,"grade":"common","maxStack":1,"sources":["ปากเหวกลืนแสง"],"description":"ดาบยาวผ่าคราส · ผู้พิทักษ์คราส Lv.45 · Warrior"},
  {"id":"mm-eclipse-warrior-4","name":"โล่ปากเหวกลืนแสง","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["ปากเหวกลืนแสง"],"description":"โล่ปากเหวกลืนแสง · ผู้พิทักษ์คราส Lv.45 · Warrior"},
  {"id":"mm-eclipse-mage-0","name":"หมวกเวทจันทร์กังวาน","pool":"equipment","sell":850,"grade":"common","maxStack":1,"sources":["พิณครวญจันทร์"],"description":"หมวกเวทจันทร์กังวาน · ผู้พิทักษ์คราส Lv.45 · Mage"},
  {"id":"mm-eclipse-mage-1","name":"เสื้อคลุมเจ็ดสาย","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["เงาเย็บยิ้ม"],"description":"เสื้อคลุมเจ็ดสาย · ผู้พิทักษ์คราส Lv.45 · Mage"},
  {"id":"mm-eclipse-mage-2","name":"กางเกงชายหมอกม่วง","pool":"equipment","sell":890,"grade":"common","maxStack":1,"sources":["พิณครวญจันทร์"],"description":"กางเกงชายหมอกม่วง · ผู้พิทักษ์คราส Lv.45 · Mage"},
  {"id":"mm-eclipse-mage-3","name":"คทาพิณครวญจันทร์","pool":"equipment","sell":1300,"grade":"common","maxStack":1,"sources":["พิณครวญจันทร์"],"description":"คทาพิณครวญจันทร์ · ผู้พิทักษ์คราส Lv.45 · Mage / Cleric"},
  {"id":"mm-eclipse-mage-4","name":"ตำราสายพิณ","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["พิณครวญจันทร์"],"description":"ตำราสายพิณ · ผู้พิทักษ์คราส Lv.45 · Mage / Cleric"},
  {"id":"mm-eclipse-archer-0","name":"ฮู้ดเกล็ดไพลิน","pool":"equipment","sell":850,"grade":"common","maxStack":1,"sources":["เงาเย็บยิ้ม"],"description":"ฮู้ดเกล็ดไพลิน · ผู้พิทักษ์คราส Lv.45 · Archer"},
  {"id":"mm-eclipse-archer-1","name":"เสื้อพรานม่านเงา","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["เงาเย็บยิ้ม"],"description":"เสื้อพรานม่านเงา · ผู้พิทักษ์คราส Lv.45 · Archer"},
  {"id":"mm-eclipse-archer-2","name":"กางเกงพรานผาคราส","pool":"equipment","sell":890,"grade":"common","maxStack":1,"sources":["ปากเหวกลืนแสง"],"description":"กางเกงพรานผาคราส · ผู้พิทักษ์คราส Lv.45 · Archer"},
  {"id":"mm-eclipse-archer-3","name":"ธนูเขี้ยวไพลิน","pool":"equipment","sell":1300,"grade":"common","maxStack":1,"sources":["ปากเหวกลืนแสง"],"description":"ธนูเขี้ยวไพลิน · ผู้พิทักษ์คราส Lv.45 · Archer"},
  {"id":"mm-eclipse-archer-4","name":"ซองลูกธนูผลึกคราม","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["เงาเย็บยิ้ม"],"description":"ซองลูกธนูผลึกคราม · ผู้พิทักษ์คราส Lv.45 · Archer"},
  {"id":"mm-eclipse-assassin-0","name":"หน้ากากเย็บยิ้ม","pool":"equipment","sell":850,"grade":"common","maxStack":1,"sources":["เงาเย็บยิ้ม"],"description":"หน้ากากเย็บยิ้ม · ผู้พิทักษ์คราส Lv.45 · Assassin"},
  {"id":"mm-eclipse-assassin-1","name":"เสื้อเงาด้ายชาด","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["ปากเหวกลืนแสง"],"description":"เสื้อเงาด้ายชาด · ผู้พิทักษ์คราส Lv.45 · Assassin"},
  {"id":"mm-eclipse-assassin-2","name":"กางเกงย่างเงา","pool":"equipment","sell":890,"grade":"common","maxStack":1,"sources":["เงาเย็บยิ้ม"],"description":"กางเกงย่างเงา · ผู้พิทักษ์คราส Lv.45 · Assassin"},
  {"id":"mm-eclipse-assassin-3","name":"มีดเศษคราส · ขวา","pool":"equipment","sell":1300,"grade":"common","maxStack":1,"sources":["ปากเหวกลืนแสง"],"description":"มีดเศษคราส · ขวา · ผู้พิทักษ์คราส Lv.45 · Assassin"},
  {"id":"mm-eclipse-assassin-4","name":"มีดเศษคราส · ซ้าย","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["เงาเย็บยิ้ม"],"description":"มีดเศษคราส · ซ้าย · ผู้พิทักษ์คราส Lv.45 · Assassin"},
  {"id":"mm-eclipse-cleric-0","name":"หมวกพิธีจันทร์เสี้ยว","pool":"equipment","sell":850,"grade":"common","maxStack":1,"sources":["พิณครวญจันทร์"],"description":"หมวกพิธีจันทร์เสี้ยว · ผู้พิทักษ์คราส Lv.45 · Cleric"},
  {"id":"mm-eclipse-cleric-1","name":"เสื้อคลุมรัศมีจันทร์","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["เงาเย็บยิ้ม"],"description":"เสื้อคลุมรัศมีจันทร์ · ผู้พิทักษ์คราส Lv.45 · Cleric"},
  {"id":"mm-eclipse-cleric-2","name":"กางเกงชายด้ายแดง","pool":"equipment","sell":890,"grade":"common","maxStack":1,"sources":["พิณครวญจันทร์"],"description":"กางเกงชายด้ายแดง · ผู้พิทักษ์คราส Lv.45 · Cleric"},
  {"id":"mm-eclipse-cleric-3","name":"คทาวงแสงไพลิน","pool":"equipment","sell":1300,"grade":"common","maxStack":1,"sources":["พิณครวญจันทร์"],"description":"คทาวงแสงไพลิน · ผู้พิทักษ์คราส Lv.45 · Mage / Cleric"},
  {"id":"mm-eclipse-cleric-4","name":"ตำราวงคราส","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["พิณครวญจันทร์"],"description":"ตำราวงคราส · ผู้พิทักษ์คราส Lv.45 · Mage / Cleric"},
  {"id":"tp-storm-medallion","name":"ตราผนึกใจพายุ","pool":"mapRare","sell":3200,"grade":"rare","maxStack":99,"sources":["ทวารกลืนพายุ"],"description":"ตราผนึกใจพายุ · ที่ราบอัสนีบาต"},
  {"id":"tp-pennant-material","name":"ไหมธงฟ้าผ่า","pool":"material","sell":20,"grade":"common","maxStack":99,"sources":["ธงพรายหางคู่"],"description":"ไหมธงฟ้าผ่า · ที่ราบอัสนีบาต"},
  {"id":"tp-pennant-trade","name":"เศษธงปลายขาด","pool":"trade","sell":17,"grade":"common","maxStack":99,"sources":["ธงพรายหางคู่"],"description":"เศษธงปลายขาด · ที่ราบอัสนีบาต"},
  {"id":"tp-pennant-collectible","name":"ลูกตุ้มยอดธง","pool":"collectible","sell":46,"grade":"uncommon","maxStack":99,"sources":["ธงพรายหางคู่"],"description":"ลูกตุ้มยอดธง · ที่ราบอัสนีบาต"},
  {"id":"tp-pennant-treasure","name":"ตราปีกธงพราย","pool":"treasure","sell":265,"grade":"uncommon","maxStack":99,"sources":["ธงพรายหางคู่"],"description":"ตราปีกธงพราย · ที่ราบอัสนีบาต"},
  {"id":"tp-sheaf-material","name":"ใบเคียวหยก","pool":"material","sell":20,"grade":"common","maxStack":99,"sources":["เคียวรวงหมุน"],"description":"ใบเคียวหยก · ที่ราบอัสนีบาต"},
  {"id":"tp-sheaf-trade","name":"มัดรวงแห้ง","pool":"trade","sell":17,"grade":"common","maxStack":99,"sources":["เคียวรวงหมุน"],"description":"มัดรวงแห้ง · ที่ราบอัสนีบาต"},
  {"id":"tp-sheaf-collectible","name":"เมล็ดวายุ","pool":"collectible","sell":48,"grade":"uncommon","maxStack":99,"sources":["เคียวรวงหมุน"],"description":"เมล็ดวายุ · ที่ราบอัสนีบาต"},
  {"id":"tp-sheaf-treasure","name":"พวงรวงกักลม","pool":"treasure","sell":280,"grade":"uncommon","maxStack":99,"sources":["เคียวรวงหมุน"],"description":"พวงรวงกักลม · ที่ราบอัสนีบาต"},
  {"id":"tp-coil-material","name":"ขดทองแดง","pool":"material","sell":21,"grade":"common","maxStack":99,"sources":["ขดเด้งล่อฟ้า"],"description":"ขดทองแดง · ที่ราบอัสนีบาต"},
  {"id":"tp-coil-trade","name":"เศษลูกถ้วยเคลือบ","pool":"trade","sell":18,"grade":"common","maxStack":99,"sources":["ขดเด้งล่อฟ้า"],"description":"เศษลูกถ้วยเคลือบ · ที่ราบอัสนีบาต"},
  {"id":"tp-coil-collectible","name":"ขั้วล่อฟ้า","pool":"collectible","sell":50,"grade":"uncommon","maxStack":99,"sources":["ขดเด้งล่อฟ้า"],"description":"ขั้วล่อฟ้า · ที่ราบอัสนีบาต"},
  {"id":"tp-coil-treasure","name":"เนตรขดอัสนี","pool":"treasure","sell":295,"grade":"uncommon","maxStack":99,"sources":["ขดเด้งล่อฟ้า"],"description":"เนตรขดอัสนี · ที่ราบอัสนีบาต"},
  {"id":"tp-jaw-material","name":"เขี้ยวหินนิล","pool":"material","sell":22,"grade":"common","maxStack":99,"sources":["เขี้ยวผาเสี้ยวจันทร์"],"description":"เขี้ยวหินนิล · ที่ราบอัสนีบาต"},
  {"id":"tp-jaw-trade","name":"สะเก็ดผาแดง","pool":"trade","sell":19,"grade":"common","maxStack":99,"sources":["เขี้ยวผาเสี้ยวจันทร์"],"description":"สะเก็ดผาแดง · ที่ราบอัสนีบาต"},
  {"id":"tp-jaw-collectible","name":"กลุ่มผลึกอำพัน","pool":"collectible","sell":54,"grade":"uncommon","maxStack":99,"sources":["เขี้ยวผาเสี้ยวจันทร์"],"description":"กลุ่มผลึกอำพัน · ที่ราบอัสนีบาต"},
  {"id":"tp-jaw-treasure","name":"กรามผาจันทร์ดับ","pool":"treasure","sell":315,"grade":"uncommon","maxStack":99,"sources":["เขี้ยวผาเสี้ยวจันทร์"],"description":"กรามผาจันทร์ดับ · ที่ราบอัสนีบาต"},
  {"id":"tp-wraith-material","name":"แก่นไม้ผ่าซีก","pool":"material","sell":23,"grade":"common","maxStack":99,"sources":["พรายไม้ผ่าซีก"],"description":"แก่นไม้ผ่าซีก · ที่ราบอัสนีบาต"},
  {"id":"tp-wraith-trade","name":"เปลือกไม้ไหม้","pool":"trade","sell":20,"grade":"common","maxStack":99,"sources":["พรายไม้ผ่าซีก"],"description":"เปลือกไม้ไหม้ · ที่ราบอัสนีบาต"},
  {"id":"tp-wraith-collectible","name":"ใบทองรอยอัสนี","pool":"collectible","sell":57,"grade":"uncommon","maxStack":99,"sources":["พรายไม้ผ่าซีก"],"description":"ใบทองรอยอัสนี · ที่ราบอัสนีบาต"},
  {"id":"tp-wraith-treasure","name":"ผลึกกลางราก","pool":"treasure","sell":340,"grade":"uncommon","maxStack":99,"sources":["พรายไม้ผ่าซีก"],"description":"ผลึกกลางราก · ที่ราบอัสนีบาต"},
  {"id":"tp-arch-material","name":"เล็บเงาพายุ","pool":"material","sell":24,"grade":"common","maxStack":99,"sources":["ทวารกลืนพายุ"],"description":"เล็บเงาพายุ · ที่ราบอัสนีบาต"},
  {"id":"tp-arch-trade","name":"เศษกระเบื้องซุ้ม","pool":"trade","sell":21,"grade":"common","maxStack":99,"sources":["ทวารกลืนพายุ"],"description":"เศษกระเบื้องซุ้ม · ที่ราบอัสนีบาต"},
  {"id":"tp-arch-collectible","name":"ศิลายอดซุ้ม","pool":"collectible","sell":60,"grade":"uncommon","maxStack":99,"sources":["ทวารกลืนพายุ"],"description":"ศิลายอดซุ้ม · ที่ราบอัสนีบาต"},
  {"id":"tp-arch-treasure","name":"ทวารพายุย่อส่วน","pool":"treasure","sell":365,"grade":"uncommon","maxStack":99,"sources":["ทวารกลืนพายุ"],"description":"ทวารพายุย่อส่วน · ที่ราบอัสนีบาต"},
  {"id":"tp-stormseal-warrior-0","name":"หมวกเขาสายฟ้า","pool":"equipment","sell":850,"grade":"common","maxStack":1,"sources":[],"description":"หมวกเขาสายฟ้า · ผู้ผนึกอัสนี Lv.45 · Warrior"},
  {"id":"tp-stormseal-warrior-1","name":"เกราะกรามผาแดง","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":[],"description":"เกราะกรามผาแดง · ผู้ผนึกอัสนี Lv.45 · Warrior"},
  {"id":"tp-stormseal-warrior-2","name":"สนับขาสลักอัสนี","pool":"equipment","sell":890,"grade":"common","maxStack":1,"sources":[],"description":"สนับขาสลักอัสนี · ผู้ผนึกอัสนี Lv.45 · Warrior"},
  {"id":"tp-stormseal-warrior-3","name":"ดาบฟ้าผ่าศิลา","pool":"equipment","sell":1300,"grade":"common","maxStack":1,"sources":[],"description":"ดาบฟ้าผ่าศิลา · ผู้ผนึกอัสนี Lv.45 · Warrior"},
  {"id":"tp-stormseal-warrior-4","name":"โล่เขี้ยวผากักฟ้า","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":[],"description":"โล่เขี้ยวผากักฟ้า · ผู้ผนึกอัสนี Lv.45 · Warrior"},
  {"id":"tp-stormseal-mage-0","name":"หมวกเวทขดล่อฟ้า","pool":"equipment","sell":850,"grade":"common","maxStack":1,"sources":[],"description":"หมวกเวทขดล่อฟ้า · ผู้ผนึกอัสนี Lv.45 · Mage"},
  {"id":"tp-stormseal-mage-1","name":"เสื้อคลุมวงประจุ","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":[],"description":"เสื้อคลุมวงประจุ · ผู้ผนึกอัสนี Lv.45 · Mage"},
  {"id":"tp-stormseal-mage-2","name":"กางเกงเมฆคราม","pool":"equipment","sell":890,"grade":"common","maxStack":1,"sources":[],"description":"กางเกงเมฆคราม · ผู้ผนึกอัสนี Lv.45 · Mage"},
  {"id":"tp-stormseal-mage-3","name":"คทาเนตรล่อฟ้า","pool":"equipment","sell":1300,"grade":"common","maxStack":1,"sources":[],"description":"คทาเนตรล่อฟ้า · ผู้ผนึกอัสนี Lv.45 · Mage / Cleric"},
  {"id":"tp-stormseal-mage-4","name":"ตำราเนตรอัสนี","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":[],"description":"ตำราเนตรอัสนี · ผู้ผนึกอัสนี Lv.45 · Mage / Cleric"},
  {"id":"tp-stormseal-archer-0","name":"ฮู้ดเคียวรวงทอง","pool":"equipment","sell":850,"grade":"common","maxStack":1,"sources":["เคียวรวงหมุน"],"description":"ฮู้ดเคียวรวงทอง · ผู้ผนึกอัสนี Lv.45 · Archer"},
  {"id":"tp-stormseal-archer-1","name":"เสื้อพรานรวงวายุ","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["เคียวรวงหมุน"],"description":"เสื้อพรานรวงวายุ · ผู้ผนึกอัสนี Lv.45 · Archer"},
  {"id":"tp-stormseal-archer-2","name":"กางเกงพรานผาแดง","pool":"equipment","sell":890,"grade":"common","maxStack":1,"sources":["เขี้ยวผาเสี้ยวจันทร์"],"description":"กางเกงพรานผาแดง · ผู้ผนึกอัสนี Lv.45 · Archer"},
  {"id":"tp-stormseal-archer-3","name":"ธนูเคียวแหวกพายุ","pool":"equipment","sell":1300,"grade":"common","maxStack":1,"sources":["พรายไม้ผ่าซีก"],"description":"ธนูเคียวแหวกพายุ · ผู้ผนึกอัสนี Lv.45 · Archer"},
  {"id":"tp-stormseal-archer-4","name":"ซองลูกธนูรวงทอง","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["เคียวรวงหมุน"],"description":"ซองลูกธนูรวงทอง · ผู้ผนึกอัสนี Lv.45 · Archer"},
  {"id":"tp-stormseal-assassin-0","name":"หน้ากากธงพราย","pool":"equipment","sell":850,"grade":"common","maxStack":1,"sources":["ธงพรายหางคู่"],"description":"หน้ากากธงพราย · ผู้ผนึกอัสนี Lv.45 · Assassin"},
  {"id":"tp-stormseal-assassin-1","name":"เสื้อเงาหางคู่","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["ธงพรายหางคู่"],"description":"เสื้อเงาหางคู่ · ผู้ผนึกอัสนี Lv.45 · Assassin"},
  {"id":"tp-stormseal-assassin-2","name":"กางเกงพริบสายฟ้า","pool":"equipment","sell":890,"grade":"common","maxStack":1,"sources":["ธงพรายหางคู่"],"description":"กางเกงพริบสายฟ้า · ผู้ผนึกอัสนี Lv.45 · Assassin"},
  {"id":"tp-stormseal-assassin-3","name":"มีดสายฟ้าแฝด · ขวา","pool":"equipment","sell":1300,"grade":"common","maxStack":1,"sources":["พรายไม้ผ่าซีก"],"description":"มีดสายฟ้าแฝด · ขวา · ผู้ผนึกอัสนี Lv.45 · Assassin"},
  {"id":"tp-stormseal-assassin-4","name":"มีดสายฟ้าแฝด · ซ้าย","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":["ทวารกลืนพายุ"],"description":"มีดสายฟ้าแฝด · ซ้าย · ผู้ผนึกอัสนี Lv.45 · Assassin"},
  {"id":"tp-stormseal-cleric-0","name":"หมวกพิธีทวารพายุ","pool":"equipment","sell":850,"grade":"common","maxStack":1,"sources":[],"description":"หมวกพิธีทวารพายุ · ผู้ผนึกอัสนี Lv.45 · Cleric"},
  {"id":"tp-stormseal-cleric-1","name":"เสื้อคลุมผู้ผนึก","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":[],"description":"เสื้อคลุมผู้ผนึก · ผู้ผนึกอัสนี Lv.45 · Cleric"},
  {"id":"tp-stormseal-cleric-2","name":"กางเกงผู้เฝ้าทวาร","pool":"equipment","sell":890,"grade":"common","maxStack":1,"sources":[],"description":"กางเกงผู้เฝ้าทวาร · ผู้ผนึกอัสนี Lv.45 · Cleric"},
  {"id":"tp-stormseal-cleric-3","name":"คทาซุ้มผนึกพายุ","pool":"equipment","sell":1300,"grade":"common","maxStack":1,"sources":[],"description":"คทาซุ้มผนึกพายุ · ผู้ผนึกอัสนี Lv.45 · Mage / Cleric"},
  {"id":"tp-stormseal-cleric-4","name":"ตำราประตูพายุ","pool":"equipment","sell":1070,"grade":"common","maxStack":1,"sources":[],"description":"ตำราประตูพายุ · ผู้ผนึกอัสนี Lv.45 · Mage / Cleric"}
] as const;
export const RING_GEAR = [
  {"id":"mm-eclipse-warrior-0","slot":"head","kind":null,"level":45,"stats":{"str":4,"agi":0,"vit":4,"int":0,"dex":1,"luk":0},"bonus":{"def":8}},
  {"id":"mm-eclipse-warrior-1","slot":"body","kind":null,"level":45,"stats":{"str":2,"agi":2,"vit":6,"int":0,"dex":0,"luk":1},"bonus":{"def":15}},
  {"id":"mm-eclipse-warrior-2","slot":"legs","kind":null,"level":45,"stats":{"str":2,"agi":4,"vit":2,"int":0,"dex":3,"luk":0},"bonus":{"def":8}},
  {"id":"mm-eclipse-warrior-3","slot":"right-hand","kind":"sword","level":45,"stats":{"str":10,"agi":2,"vit":1,"int":0,"dex":3,"luk":0},"bonus":{"atk":41}},
  {"id":"mm-eclipse-warrior-4","slot":"left-hand","kind":"shield","level":45,"stats":{"str":2,"agi":0,"vit":6,"int":0,"dex":2,"luk":0},"bonus":{"def":27}},
  {"id":"mm-eclipse-mage-0","slot":"head","kind":null,"level":45,"stats":{"str":0,"agi":0,"vit":0,"int":5,"dex":3,"luk":1},"bonus":{"def":8}},
  {"id":"mm-eclipse-mage-1","slot":"body","kind":null,"level":45,"stats":{"str":0,"agi":2,"vit":6,"int":2,"dex":0,"luk":1},"bonus":{"def":15}},
  {"id":"mm-eclipse-mage-2","slot":"legs","kind":null,"level":45,"stats":{"str":0,"agi":4,"vit":2,"int":2,"dex":3,"luk":0},"bonus":{"def":8}},
  {"id":"mm-eclipse-mage-3","slot":"right-hand","kind":"staff","level":45,"stats":{"str":0,"agi":0,"vit":1,"int":12,"dex":3,"luk":0},"bonus":{"matk":51}},
  {"id":"mm-eclipse-mage-4","slot":"left-hand","kind":"spellbook","level":45,"stats":{"str":0,"agi":0,"vit":3,"int":2,"dex":4,"luk":1},"bonus":{"mp":53,"def":7,"matk":13}},
  {"id":"mm-eclipse-archer-0","slot":"head","kind":null,"level":45,"stats":{"str":0,"agi":3,"vit":0,"int":0,"dex":5,"luk":1},"bonus":{"def":8}},
  {"id":"mm-eclipse-archer-1","slot":"body","kind":null,"level":45,"stats":{"str":0,"agi":2,"vit":6,"int":0,"dex":2,"luk":1},"bonus":{"def":15}},
  {"id":"mm-eclipse-archer-2","slot":"legs","kind":null,"level":45,"stats":{"str":0,"agi":5,"vit":2,"int":0,"dex":4,"luk":0},"bonus":{"def":8}},
  {"id":"mm-eclipse-archer-3","slot":"right-hand","kind":"bow","level":45,"stats":{"str":0,"agi":6,"vit":4,"int":0,"dex":15,"luk":0},"bonus":{"atk":37}},
  {"id":"mm-eclipse-archer-4","slot":"left-hand","kind":"quiver","level":45,"stats":{"str":0,"agi":0,"vit":0,"int":0,"dex":1,"luk":0},"bonus":{"hp":36,"def":4}},
  {"id":"mm-eclipse-assassin-0","slot":"head","kind":null,"level":45,"stats":{"str":0,"agi":5,"vit":0,"int":0,"dex":2,"luk":2},"bonus":{"def":8}},
  {"id":"mm-eclipse-assassin-1","slot":"body","kind":null,"level":45,"stats":{"str":0,"agi":4,"vit":6,"int":0,"dex":0,"luk":1},"bonus":{"def":15}},
  {"id":"mm-eclipse-assassin-2","slot":"legs","kind":null,"level":45,"stats":{"str":0,"agi":5,"vit":2,"int":0,"dex":3,"luk":1},"bonus":{"def":8}},
  {"id":"mm-eclipse-assassin-3","slot":"right-hand","kind":"dagger","level":45,"stats":{"str":0,"agi":8,"vit":0,"int":0,"dex":0,"luk":0},"bonus":{"atk":27}},
  {"id":"mm-eclipse-assassin-4","slot":"left-hand","kind":"offDagger","level":45,"stats":{"str":0,"agi":0,"vit":0,"int":0,"dex":0,"luk":5},"bonus":{"def":17}},
  {"id":"mm-eclipse-cleric-0","slot":"head","kind":null,"level":45,"stats":{"str":0,"agi":0,"vit":3,"int":5,"dex":1,"luk":0},"bonus":{"def":8}},
  {"id":"mm-eclipse-cleric-1","slot":"body","kind":null,"level":45,"stats":{"str":0,"agi":2,"vit":6,"int":2,"dex":0,"luk":1},"bonus":{"def":15}},
  {"id":"mm-eclipse-cleric-2","slot":"legs","kind":null,"level":45,"stats":{"str":0,"agi":4,"vit":3,"int":1,"dex":3,"luk":0},"bonus":{"def":8}},
  {"id":"mm-eclipse-cleric-3","slot":"right-hand","kind":"staff","level":45,"stats":{"str":0,"agi":0,"vit":4,"int":10,"dex":2,"luk":0},"bonus":{"matk":47}},
  {"id":"mm-eclipse-cleric-4","slot":"left-hand","kind":"spellbook","level":45,"stats":{"str":0,"agi":0,"vit":4,"int":3,"dex":3,"luk":0},"bonus":{"mp":66,"def":9,"matk":9}},
  {"id":"tp-stormseal-warrior-0","slot":"head","kind":null,"level":45,"stats":{"str":4,"agi":0,"vit":4,"int":0,"dex":1,"luk":0},"bonus":{"def":8}},
  {"id":"tp-stormseal-warrior-1","slot":"body","kind":null,"level":45,"stats":{"str":2,"agi":2,"vit":5,"int":0,"dex":1,"luk":1},"bonus":{"def":15}},
  {"id":"tp-stormseal-warrior-2","slot":"legs","kind":null,"level":45,"stats":{"str":2,"agi":3,"vit":2,"int":0,"dex":4,"luk":0},"bonus":{"def":8}},
  {"id":"tp-stormseal-warrior-3","slot":"right-hand","kind":"sword","level":45,"stats":{"str":10,"agi":2,"vit":1,"int":0,"dex":3,"luk":0},"bonus":{"atk":41}},
  {"id":"tp-stormseal-warrior-4","slot":"left-hand","kind":"shield","level":45,"stats":{"str":2,"agi":0,"vit":6,"int":0,"dex":2,"luk":0},"bonus":{"def":27}},
  {"id":"tp-stormseal-mage-0","slot":"head","kind":null,"level":45,"stats":{"str":0,"agi":0,"vit":0,"int":5,"dex":3,"luk":1},"bonus":{"def":8}},
  {"id":"tp-stormseal-mage-1","slot":"body","kind":null,"level":45,"stats":{"str":0,"agi":2,"vit":5,"int":2,"dex":1,"luk":1},"bonus":{"def":15}},
  {"id":"tp-stormseal-mage-2","slot":"legs","kind":null,"level":45,"stats":{"str":0,"agi":3,"vit":2,"int":2,"dex":4,"luk":0},"bonus":{"def":8}},
  {"id":"tp-stormseal-mage-3","slot":"right-hand","kind":"staff","level":45,"stats":{"str":0,"agi":0,"vit":1,"int":12,"dex":3,"luk":0},"bonus":{"matk":51}},
  {"id":"tp-stormseal-mage-4","slot":"left-hand","kind":"spellbook","level":45,"stats":{"str":0,"agi":0,"vit":3,"int":2,"dex":4,"luk":1},"bonus":{"mp":53,"def":7,"matk":13}},
  {"id":"tp-stormseal-archer-0","slot":"head","kind":null,"level":45,"stats":{"str":0,"agi":3,"vit":0,"int":0,"dex":5,"luk":1},"bonus":{"def":8}},
  {"id":"tp-stormseal-archer-1","slot":"body","kind":null,"level":45,"stats":{"str":0,"agi":2,"vit":5,"int":0,"dex":3,"luk":1},"bonus":{"def":15}},
  {"id":"tp-stormseal-archer-2","slot":"legs","kind":null,"level":45,"stats":{"str":0,"agi":3,"vit":2,"int":0,"dex":6,"luk":0},"bonus":{"def":8}},
  {"id":"tp-stormseal-archer-3","slot":"right-hand","kind":"bow","level":45,"stats":{"str":0,"agi":6,"vit":4,"int":0,"dex":15,"luk":0},"bonus":{"atk":37}},
  {"id":"tp-stormseal-archer-4","slot":"left-hand","kind":"quiver","level":45,"stats":{"str":0,"agi":0,"vit":0,"int":0,"dex":1,"luk":0},"bonus":{"hp":36,"def":4}},
  {"id":"tp-stormseal-assassin-0","slot":"head","kind":null,"level":45,"stats":{"str":0,"agi":5,"vit":0,"int":0,"dex":2,"luk":2},"bonus":{"def":8}},
  {"id":"tp-stormseal-assassin-1","slot":"body","kind":null,"level":45,"stats":{"str":0,"agi":4,"vit":5,"int":0,"dex":1,"luk":1},"bonus":{"def":15}},
  {"id":"tp-stormseal-assassin-2","slot":"legs","kind":null,"level":45,"stats":{"str":0,"agi":4,"vit":2,"int":0,"dex":4,"luk":1},"bonus":{"def":8}},
  {"id":"tp-stormseal-assassin-3","slot":"right-hand","kind":"dagger","level":45,"stats":{"str":0,"agi":8,"vit":0,"int":0,"dex":0,"luk":0},"bonus":{"atk":27}},
  {"id":"tp-stormseal-assassin-4","slot":"left-hand","kind":"offDagger","level":45,"stats":{"str":0,"agi":0,"vit":0,"int":0,"dex":0,"luk":5},"bonus":{"def":17}},
  {"id":"tp-stormseal-cleric-0","slot":"head","kind":null,"level":45,"stats":{"str":0,"agi":0,"vit":3,"int":5,"dex":1,"luk":0},"bonus":{"def":8}},
  {"id":"tp-stormseal-cleric-1","slot":"body","kind":null,"level":45,"stats":{"str":0,"agi":2,"vit":6,"int":2,"dex":0,"luk":1},"bonus":{"def":15}},
  {"id":"tp-stormseal-cleric-2","slot":"legs","kind":null,"level":45,"stats":{"str":0,"agi":3,"vit":3,"int":1,"dex":4,"luk":0},"bonus":{"def":8}},
  {"id":"tp-stormseal-cleric-3","slot":"right-hand","kind":"staff","level":45,"stats":{"str":0,"agi":0,"vit":4,"int":10,"dex":2,"luk":0},"bonus":{"matk":47}},
  {"id":"tp-stormseal-cleric-4","slot":"left-hand","kind":"spellbook","level":45,"stats":{"str":0,"agi":0,"vit":4,"int":3,"dex":3,"luk":0},"bonus":{"mp":66,"def":9,"matk":9}},
  ...QUARRY_GEAR,
  ...WRECK_GEAR,
  ...FROST_GEAR,
  ...VEIL_GEAR,
  ...JADECRAG_GEAR,
] as const;
export const RING_ROLES:Readonly<Record<string,readonly string[]>>={
  ...QUARRY_ROLES,
  ...WRECK_ROLES,
  ...FROST_ROLES,
  ...VEIL_ROLES,
  ...PB40_ROLES,...SUN_ROLES,
  ...JADECRAG_ROLES,
  "mm-eclipse-warrior-0": [
    "warrior"
  ],
  "mm-eclipse-warrior-1": [
    "warrior"
  ],
  "mm-eclipse-warrior-2": [
    "warrior"
  ],
  "mm-eclipse-warrior-3": [
    "warrior"
  ],
  "mm-eclipse-warrior-4": [
    "warrior"
  ],
  "mm-eclipse-mage-0": [
    "mage"
  ],
  "mm-eclipse-mage-1": [
    "mage"
  ],
  "mm-eclipse-mage-2": [
    "mage"
  ],
  "mm-eclipse-mage-3": [
    "mage",
    "cleric"
  ],
  "mm-eclipse-mage-4": [
    "mage",
    "cleric"
  ],
  "mm-eclipse-archer-0": [
    "archer"
  ],
  "mm-eclipse-archer-1": [
    "archer"
  ],
  "mm-eclipse-archer-2": [
    "archer"
  ],
  "mm-eclipse-archer-3": [
    "archer"
  ],
  "mm-eclipse-archer-4": [
    "archer"
  ],
  "mm-eclipse-assassin-0": [
    "assassin"
  ],
  "mm-eclipse-assassin-1": [
    "assassin"
  ],
  "mm-eclipse-assassin-2": [
    "assassin"
  ],
  "mm-eclipse-assassin-3": [
    "assassin"
  ],
  "mm-eclipse-assassin-4": [
    "assassin"
  ],
  "mm-eclipse-cleric-0": [
    "cleric"
  ],
  "mm-eclipse-cleric-1": [
    "cleric"
  ],
  "mm-eclipse-cleric-2": [
    "cleric"
  ],
  "mm-eclipse-cleric-3": [
    "mage",
    "cleric"
  ],
  "mm-eclipse-cleric-4": [
    "mage",
    "cleric"
  ],
  "tp-stormseal-warrior-0": [
    "warrior"
  ],
  "tp-stormseal-warrior-1": [
    "warrior"
  ],
  "tp-stormseal-warrior-2": [
    "warrior"
  ],
  "tp-stormseal-warrior-3": [
    "warrior"
  ],
  "tp-stormseal-warrior-4": [
    "warrior"
  ],
  "tp-stormseal-mage-0": [
    "mage"
  ],
  "tp-stormseal-mage-1": [
    "mage"
  ],
  "tp-stormseal-mage-2": [
    "mage"
  ],
  "tp-stormseal-mage-3": [
    "mage",
    "cleric"
  ],
  "tp-stormseal-mage-4": [
    "mage",
    "cleric"
  ],
  "tp-stormseal-archer-0": [
    "archer"
  ],
  "tp-stormseal-archer-1": [
    "archer"
  ],
  "tp-stormseal-archer-2": [
    "archer"
  ],
  "tp-stormseal-archer-3": [
    "archer"
  ],
  "tp-stormseal-archer-4": [
    "archer"
  ],
  "tp-stormseal-assassin-0": [
    "assassin"
  ],
  "tp-stormseal-assassin-1": [
    "assassin"
  ],
  "tp-stormseal-assassin-2": [
    "assassin"
  ],
  "tp-stormseal-assassin-3": [
    "assassin"
  ],
  "tp-stormseal-assassin-4": [
    "assassin"
  ],
  "tp-stormseal-cleric-0": [
    "cleric"
  ],
  "tp-stormseal-cleric-1": [
    "cleric"
  ],
  "tp-stormseal-cleric-2": [
    "cleric"
  ],
  "tp-stormseal-cleric-3": [
    "mage",
    "cleric"
  ],
  "tp-stormseal-cleric-4": [
    "mage",
    "cleric"
  ]
};
export const RING_SETS={
  coilguard: QUARRY_SET,
  spiritguide: WRECK_SET,
  rimelion: FROST_SET,
  ...PB40_SETS,...SUN_SETS,
  mirrorfang: VEIL_SET,
  ...JADECRAG_SETS,
  "eclipse": {
    "name": "ผู้พิทักษ์คราส",
    "legacy": [],
    "tiers": [
      {
        "count": 2,
        "bonus": {
          "hp": 36,
          "mp": 18
        }
      },
      {
        "count": 3,
        "bonus": {
          "break": 250,
          "guard": 85
        }
      }
    ]
  },
  "stormseal": {
    "name": "ผู้ผนึกอัสนี",
    "legacy": [],
    "tiers": [
      {
        "count": 2,
        "bonus": {
          "hp": 30,
          "mp": 22
        }
      },
      {
        "count": 3,
        "bonus": {
          "break": 215,
          "crit": 95
        }
      }
    ]
  }
} as const;
export const RING_SET_BY_ID={
  ...QUARRY_FAMILIES,
  ...WRECK_FAMILIES,
  ...FROST_FAMILIES,
  ...VEIL_FAMILIES,
  ...PB40_FAMILIES,...SUN_FAMILIES,
  ...JADECRAG_FAMILIES,
  "mm-eclipse-warrior-0": "eclipse",
  "mm-eclipse-warrior-1": "eclipse",
  "mm-eclipse-warrior-2": "eclipse",
  "mm-eclipse-warrior-3": "eclipse",
  "mm-eclipse-warrior-4": "eclipse",
  "mm-eclipse-mage-0": "eclipse",
  "mm-eclipse-mage-1": "eclipse",
  "mm-eclipse-mage-2": "eclipse",
  "mm-eclipse-mage-3": "eclipse",
  "mm-eclipse-mage-4": "eclipse",
  "mm-eclipse-archer-0": "eclipse",
  "mm-eclipse-archer-1": "eclipse",
  "mm-eclipse-archer-2": "eclipse",
  "mm-eclipse-archer-3": "eclipse",
  "mm-eclipse-archer-4": "eclipse",
  "mm-eclipse-assassin-0": "eclipse",
  "mm-eclipse-assassin-1": "eclipse",
  "mm-eclipse-assassin-2": "eclipse",
  "mm-eclipse-assassin-3": "eclipse",
  "mm-eclipse-assassin-4": "eclipse",
  "mm-eclipse-cleric-0": "eclipse",
  "mm-eclipse-cleric-1": "eclipse",
  "mm-eclipse-cleric-2": "eclipse",
  "mm-eclipse-cleric-3": "eclipse",
  "mm-eclipse-cleric-4": "eclipse",
  "tp-stormseal-warrior-0": "stormseal",
  "tp-stormseal-warrior-1": "stormseal",
  "tp-stormseal-warrior-2": "stormseal",
  "tp-stormseal-warrior-3": "stormseal",
  "tp-stormseal-warrior-4": "stormseal",
  "tp-stormseal-mage-0": "stormseal",
  "tp-stormseal-mage-1": "stormseal",
  "tp-stormseal-mage-2": "stormseal",
  "tp-stormseal-mage-3": "stormseal",
  "tp-stormseal-mage-4": "stormseal",
  "tp-stormseal-archer-0": "stormseal",
  "tp-stormseal-archer-1": "stormseal",
  "tp-stormseal-archer-2": "stormseal",
  "tp-stormseal-archer-3": "stormseal",
  "tp-stormseal-archer-4": "stormseal",
  "tp-stormseal-assassin-0": "stormseal",
  "tp-stormseal-assassin-1": "stormseal",
  "tp-stormseal-assassin-2": "stormseal",
  "tp-stormseal-assassin-3": "stormseal",
  "tp-stormseal-assassin-4": "stormseal",
  "tp-stormseal-cleric-0": "stormseal",
  "tp-stormseal-cleric-1": "stormseal",
  "tp-stormseal-cleric-2": "stormseal",
  "tp-stormseal-cleric-3": "stormseal",
  "tp-stormseal-cleric-4": "stormseal"
} as const;
