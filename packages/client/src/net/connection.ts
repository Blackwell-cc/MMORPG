// การเชื่อมต่อเซิร์ฟเวอร์ ฐานเริ่มต้นจากหัวหน้า ลูกทีม ค เป็นเจ้าของต่อ
import { Client, type Room } from "@colyseus/sdk";
import { GAME_PORT, ROOM_FIELD, type JoinOptions } from "@upclass/shared";

const KEY_STORAGE = "upclass.playerKey";

/** รหัสสุ่มประจำเครื่องผู้เล่น ใช้แทนบัญชีจนถึงวง 4 */
export function getPlayerKey(): string {
  let key = localStorage.getItem(KEY_STORAGE);
  if (!key) {
    key = crypto.randomUUID();
    localStorage.setItem(KEY_STORAGE, key);
  }
  return key;
}

export async function joinField(name: string): Promise<Room> {
  const endpoint = `${location.protocol}//${location.hostname}:${GAME_PORT}`;
  const client = new Client(endpoint);
  const options: JoinOptions = { playerKey: getPlayerKey(), name };
  return client.joinOrCreate(ROOM_FIELD, options);
}
