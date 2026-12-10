// ประกอบเซิร์ฟเวอร์ เจ้าของไฟล์: หัวหน้า
import { defineServer, defineRoom } from "colyseus";
import { ROOM_FIELD } from "@upclass/shared";
import { FieldRoom } from "./rooms/FieldRoom.ts";
import { setServices, type ServerServices } from "./services.ts";
import { createMemoryServices } from "./testing/memory-services.ts";

export function createServer(services: ServerServices = createMemoryServices()) {
  setServices(services);
  return defineServer({
    rooms: {
      [ROOM_FIELD]: defineRoom(FieldRoom),
    },
  });
}
