import {servePreview} from '../warrior-play-v99f/serve.mjs';
await servePreview('V99g',Number(process.env.V99G_PORT||5202),new URL('profile.mjs',import.meta.url));
