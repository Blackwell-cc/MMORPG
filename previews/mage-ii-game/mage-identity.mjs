import {mageII,magePaths} from '@upclass/shared/data/mage-ii.ts'
import {mageBoltSpeed,MAGE_PERIOD_MS,MAGE_RELEASE_MS} from '@upclass/shared/data/mage.ts'
const paths=new Map()
let self
export function resetPaths(id){paths.clear();self=id}
export function setPath(id,path){if(Object.hasOwn(magePaths,path))paths.set(id,{...magePaths[path],speed:mageBoltSpeed(path),basic:{period:MAGE_PERIOD_MS,release:MAGE_RELEASE_MS}});else paths.delete(id)}
export function profileFor(id=self){return mageII??paths.get(id)}
