import test from 'node:test';
import assert from 'node:assert/strict';
import {levelDisplay,LEVEL_AT} from './level-up.mjs';

test('show the full old bar before carrying the remainder to the new level',()=>{
  assert.deepEqual(levelDisplay(-1),{level:1,xp:88,max:100});
  assert.deepEqual(levelDisplay(LEVEL_AT-.035),{level:1,xp:100,max:100});
  assert.deepEqual(levelDisplay(LEVEL_AT),{level:2,xp:0,max:120});
  assert.deepEqual(levelDisplay(4),{level:2,xp:12,max:120});
  assert.ok(levelDisplay(.04).xp>88);
  assert.ok(LEVEL_AT<.35);
  assert.equal(levelDisplay(LEVEL_AT+.25).xp,12);
  let previous=88;
  for(let i=0;i<=400;i++){
    const {level,xp,max}=levelDisplay(i/100);
    const shown=xp+(level===2?100:0);
    assert.ok(shown>=previous&&shown<=112&&xp<=max);
    previous=shown;
  }
});
