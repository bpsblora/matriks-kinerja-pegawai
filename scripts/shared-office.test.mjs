import test from "node:test";
import assert from "node:assert/strict";
import {sharedKey,mergeValue} from "../src/sharedOfficeMerge.js";
test("allowlist excludes session and simulation",()=>{
 assert(sharedKey("bps-blora-matriks-pegawai-annual-v14-2027"));
 assert(sharedKey("bps-blora-workload-planning-v1-2027"));
 assert(!sharedKey("bps-blora-matriks-selected-year-v14"));
 assert(!sharedKey("mkp-simulasi-v1:bps-blora-workload-planning-v1-2027"));
});
test("independent fields merge, conflicting edits fail",()=>{
 const s=JSON.stringify;
 assert.deepEqual(JSON.parse(mergeValue(s({a:1,b:1}),s({a:2,b:1}),s({a:1,b:3}))),{a:2,b:3});
 assert.throws(()=>mergeValue(s({a:1}),s({a:2}),s({a:3})),/Konflik/);
 assert.throws(()=>mergeValue(s([1]),s([1,2]),s([1,3])),/Konflik/);
});
