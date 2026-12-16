// ประกอบเซิร์ฟเวอร์ เจ้าของไฟล์: หัวหน้า
import { defineServer, defineRoom } from "colyseus";
import { ROOM_FIELD } from "@upclass/shared";
import { HOLLOWWOOD_OPEN } from "@upclass/shared/data/meadow-gates.ts";
import { CRYSTAL_OPEN, AMBER_OPEN, MILL_OPEN, CAMP_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_CRYSTAL, ROOM_AMBER, ROOM_MILL, ROOM_CAMP, ROOM_STAIRS, ROOM_WATCHTOWER, ROOM_HOLLOWWOOD, ROOM_TOWN } from "@upclass/shared/data/world.ts";
import { CrystalCavernRoom, AmberRootRoom, WindmillBluffRoom, CaravanCampRoom, FieldRoom, HollowwoodRoom, ForestStairsRoom, WatchtowerRoom } from "./rooms/FieldRoom.ts";
import { TownRoom } from "./town/TownRoom.ts";
import { setServices, type ServerServices } from "./services.ts";
import { createMemoryServices } from "./testing/memory-services.ts";

export function createServer(services: ServerServices = createMemoryServices()) {
  setServices(services);
  return defineServer({
    rooms: {
      [ROOM_FIELD]: defineRoom(FieldRoom),
      [ROOM_TOWN]: defineRoom(TownRoom),
      ...(MILL_OPEN ? { [ROOM_MILL]: defineRoom(WindmillBluffRoom) } : {}),
      ...(CRYSTAL_OPEN ? { [ROOM_CRYSTAL]: defineRoom(CrystalCavernRoom) } : {}),
      ...(AMBER_OPEN ? { [ROOM_AMBER]: defineRoom(AmberRootRoom) } : {}),
      ...(CAMP_OPEN ? { [ROOM_CAMP]: defineRoom(CaravanCampRoom) } : {}),
      ...(WEST_OPEN ? {
        [ROOM_STAIRS]: defineRoom(ForestStairsRoom),
        [ROOM_WATCHTOWER]: defineRoom(WatchtowerRoom),
      } : {}),
      ...(HOLLOWWOOD_OPEN ? { [ROOM_HOLLOWWOOD]: defineRoom(HollowwoodRoom) } : {}),
    },
  });
}
