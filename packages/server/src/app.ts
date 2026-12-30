// ประกอบเซิร์ฟเวอร์ เจ้าของไฟล์: หัวหน้า
import { defineServer, defineRoom, type Room, type ServerOptions } from "colyseus";
import { ROOM_FIELD } from "@upclass/shared";
import { HOLLOWWOOD_OPEN } from "@upclass/shared/data/meadow-gates.ts";
import { DAWNSTEAM_OPEN, CLOUDWING_OPEN, JADECRAG_OPEN, WHITE_CROWN_OPEN, WINTERSTORM_OPEN, SHADOW_OPEN, EMBER_OPEN, FROST_OPEN, SPIRIT_OPEN, IRON_OPEN, THUNDER_OPEN, MOON_OPEN, WIND_OPEN, POLLEN_OPEN, WILDWOOD_OPEN, SUN_OPEN, PLUM_OPEN, PINES_OPEN, CRYSTAL_OPEN, AMBER_OPEN, MILL_OPEN, CAMP_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_DAWNSTEAM, ROOM_CLOUDWING, ROOM_JADECRAG, ROOM_WHITE_CROWN, ROOM_WINTERSTORM, ROOM_SHADOW, ROOM_EMBER, ROOM_FROST, ROOM_SPIRIT, ROOM_IRON, ROOM_THUNDER, ROOM_MOON, ROOM_WIND, ROOM_POLLEN, ROOM_WILDWOOD, ROOM_SUN, ROOM_PLUM, ROOM_PINES, ROOM_CRYSTAL, ROOM_AMBER, ROOM_MILL, ROOM_CAMP, ROOM_STAIRS, ROOM_WATCHTOWER, ROOM_HOLLOWWOOD, ROOM_TOWN } from "@upclass/shared/data/world.ts";
import { DawnsteamGorgeRoom, CloudwingRidgeRoom, JadecragValleyRoom, WhitecrownGlacierRoom, WinterstormPassRoom, ShadowveilPavilionRoom, EmbercliffFlatsRoom, FrostglassBasinRoom, SpiritWreckRoom, IronwhorlQuarryRoom, ThunderPlateauRoom, MoonMirrorRoom, WindRiseRoom, PollenRoom, WildwoodRoom, SunRuinsRoom, PlumRidgeRoom, BellPinesRoom, CrystalCavernRoom, AmberRootRoom, WindmillBluffRoom, CaravanCampRoom, FieldRoom, HollowwoodRoom, ForestStairsRoom, WatchtowerRoom } from "./rooms/FieldRoom.ts";
import { TownRoom } from "./town/TownRoom.ts";
import { setSeatGate, type SeatGate } from "./auth/seat-gate.ts";
import { setServices, type ServerServices } from "./services.ts";
import { createMemoryServices } from "./testing/memory-services.ts";
import { getPartyService } from "./party/party-service.ts";

/**
 * (G17.7 แชมป์ ทีม F 16 ธ.ค.) ตัวเลือกเสริมของโหมดจริง (beta/setup.ts) · ไม่ส่ง = เหมือนเดิมทุกอย่าง (dev เทสต์ playtest)
 * ห้องใหม่ให้ใส่ผ่าน room(...) ด้านล่างเสมอ โหมดจริงจึงห่อห้องนั้นด้วย (รหัสเชิญ จับเวลา บันทึก) · เทสต์ beta ตรวจว่าครบทุกห้อง
 */
export interface CreateServerOptions {
  wrapRoom?: <T extends new (...args: any[]) => Room>(klass: T, roomName: string) => T;
  server?: Pick<ServerOptions, "express" | "greet">;
  /** (G17.45) ด่านบัญชีก่อนสร้างห้อง (auth/setup.ts) · ไม่ส่ง = ไม่มีบัญชี ไม่ตรวจ */
  seatGate?: SeatGate;
}

export function createServer(services: ServerServices = createMemoryServices(), options: CreateServerOptions = {}) {
  setServices(services);
  getPartyService().useStore(services.parties); // (G11.34) ก่อนรับผู้เล่น: เวลาหลุดนับจากตรงนี้
  setSeatGate(options.seatGate);
  const room: NonNullable<CreateServerOptions["wrapRoom"]> = options.wrapRoom ?? ((klass) => klass);
  return defineServer({
    ...options.server,
    rooms: {
      [ROOM_FIELD]: defineRoom(room(FieldRoom, ROOM_FIELD)),
      [ROOM_TOWN]: defineRoom(room(TownRoom, ROOM_TOWN)),
      ...(MILL_OPEN ? { [ROOM_MILL]: defineRoom(room(WindmillBluffRoom, ROOM_MILL)) } : {}),
      ...(FROST_OPEN ? { [ROOM_FROST]: defineRoom(room(FrostglassBasinRoom, ROOM_FROST)) } : {}),
      ...(EMBER_OPEN ? { [ROOM_EMBER]: defineRoom(room(EmbercliffFlatsRoom, ROOM_EMBER)) } : {}),
      ...(SHADOW_OPEN ? { [ROOM_SHADOW]: defineRoom(room(ShadowveilPavilionRoom, ROOM_SHADOW)) } : {}),
      ...(WINTERSTORM_OPEN ? { [ROOM_WINTERSTORM]: defineRoom(room(WinterstormPassRoom, ROOM_WINTERSTORM)) } : {}),
      ...(DAWNSTEAM_OPEN ? { [ROOM_DAWNSTEAM]: defineRoom(room(DawnsteamGorgeRoom, ROOM_DAWNSTEAM)) } : {}),
      ...(CLOUDWING_OPEN ? { [ROOM_CLOUDWING]: defineRoom(room(CloudwingRidgeRoom, ROOM_CLOUDWING)) } : {}),
      ...(JADECRAG_OPEN ? { [ROOM_JADECRAG]: defineRoom(room(JadecragValleyRoom, ROOM_JADECRAG)) } : {}),
      ...(WHITE_CROWN_OPEN ? { [ROOM_WHITE_CROWN]: defineRoom(room(WhitecrownGlacierRoom, ROOM_WHITE_CROWN)) } : {}),
      ...(SPIRIT_OPEN ? { [ROOM_SPIRIT]: defineRoom(room(SpiritWreckRoom, ROOM_SPIRIT)) } : {}),
      ...(IRON_OPEN ? { [ROOM_IRON]: defineRoom(room(IronwhorlQuarryRoom, ROOM_IRON)) } : {}),
      ...(THUNDER_OPEN ? { [ROOM_THUNDER]: defineRoom(room(ThunderPlateauRoom, ROOM_THUNDER)) } : {}),
      ...(MOON_OPEN ? { [ROOM_MOON]: defineRoom(room(MoonMirrorRoom, ROOM_MOON)) } : {}),
      ...(WIND_OPEN ? { [ROOM_WIND]: defineRoom(room(WindRiseRoom, ROOM_WIND)) } : {}),
      ...(POLLEN_OPEN ? { [ROOM_POLLEN]: defineRoom(room(PollenRoom, ROOM_POLLEN)) } : {}),
      ...(WILDWOOD_OPEN ? { [ROOM_WILDWOOD]: defineRoom(room(WildwoodRoom, ROOM_WILDWOOD)) } : {}),
      ...(SUN_OPEN ? { [ROOM_SUN]: defineRoom(room(SunRuinsRoom, ROOM_SUN)) } : {}),
      ...(PLUM_OPEN ? { [ROOM_PLUM]: defineRoom(room(PlumRidgeRoom, ROOM_PLUM)) } : {}),
      ...(PINES_OPEN ? { [ROOM_PINES]: defineRoom(room(BellPinesRoom, ROOM_PINES)) } : {}),
      ...(CRYSTAL_OPEN ? { [ROOM_CRYSTAL]: defineRoom(room(CrystalCavernRoom, ROOM_CRYSTAL)) } : {}),
      ...(AMBER_OPEN ? { [ROOM_AMBER]: defineRoom(room(AmberRootRoom, ROOM_AMBER)) } : {}),
      ...(CAMP_OPEN ? { [ROOM_CAMP]: defineRoom(room(CaravanCampRoom, ROOM_CAMP)) } : {}),
      ...(WEST_OPEN ? {
        [ROOM_STAIRS]: defineRoom(room(ForestStairsRoom, ROOM_STAIRS)),
        [ROOM_WATCHTOWER]: defineRoom(room(WatchtowerRoom, ROOM_WATCHTOWER)),
      } : {}),
      ...(HOLLOWWOOD_OPEN ? { [ROOM_HOLLOWWOOD]: defineRoom(room(HollowwoodRoom, ROOM_HOLLOWWOOD)) } : {}),
    },
  });
}
