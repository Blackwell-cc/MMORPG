import {mageII,magePaths} from '@upclass/shared/data/mage-ii.ts'
const paths=new Map()
let self
export function resetPaths(id){paths.clear();self=id}
export function setPath(id,path){if(Object.hasOwn(magePaths,path))paths.set(id,magePaths[path]);else paths.delete(id)}
export function profileFor(id=self){return mageII??paths.get(id)}
