import {serveMelee} from '../warrior-play-v101/serve.mjs';
await serveMelee('V102b',Number(process.env.V102B_PORT||5206),import.meta.url);
