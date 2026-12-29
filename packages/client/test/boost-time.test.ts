import {test} from "node:test";
import assert from "node:assert/strict";
import {boostTime} from "../src/logic/buff-time.ts";

test("boost tiles abbreviate hours, minutes and seconds, and disappear at zero",()=>{
  for(const [millis,text] of [[7200000,"2H"],[3600000,"1H"],[3590000,"1H"],[3540000,"59M"],[60000,"1M"],[59000,"59"],[1,"1"],[0,""]] as const)
    assert.equal(boostTime(millis),text);
});
