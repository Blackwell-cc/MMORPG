import {serveMelee} from '../warrior-play-v101/serve.mjs';
await serveMelee('V102',Number(process.env.V102_PORT||5205),import.meta.url);
