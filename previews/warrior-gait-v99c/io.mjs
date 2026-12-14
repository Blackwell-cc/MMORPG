import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {project} from '../warrior-rig-v99/io.mjs';
export {requireTools,createCanvas,art,paths,fonts,read} from '../warrior-rig-v99/io.mjs';
export const here=fileURLToPath(new URL('./',import.meta.url)),out=project+'coord/screens-v99c/';
mkdirSync(out,{recursive:true});
