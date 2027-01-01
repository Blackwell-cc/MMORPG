import {Encoder} from "@colyseus/schema";
// Include the full Hollowwood population in the initial private room snapshot.
Encoder.BUFFER_SIZE=Math.max(Encoder.BUFFER_SIZE,96*1024);
// Set both switches before importing the shared client/server registries.
process.env.UPCLASS_HOLLOWWOOD="1";
process.env.UPCLASS_HORNET_TRIAL="1";
await import("../meadow-mini/server.mts");
