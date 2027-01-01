import {Encoder} from "@colyseus/schema";
Encoder.BUFFER_SIZE=Math.max(Encoder.BUFFER_SIZE,128*1024);
process.env.UPCLASS_HOLLOWWOOD="1";
process.env.UPCLASS_WEST_FIELDS="1";
process.env.UPCLASS_CARAVAN_CAMP="1";
process.env.UPCLASS_WINDMILL="1";
process.env.UPCLASS_MILL_MINI="1";
process.env.UPCLASS_MARSHAL_TRIAL="1";
await import("../meadow-mini/server.mts");
