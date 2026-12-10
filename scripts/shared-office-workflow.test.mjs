import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {applyOfficeWorkflow} from "../src/sharedOfficeWorkflow.js";
import {describeKey} from "../src/sharedOfficeNotice.js";
test("all shared-mode prototype patches match the deployed source",()=>{
 const html=Array.from({length:17},(_,i)=>fs.readFileSync("assets/v26/part-"+String(i+1).padStart(3,"0")+".txt","utf8")).join("");
 const output=applyOfficeWorkflow(html);
 assert(output.includes("reviewStatus:'approved',submittedAt"));
 assert(output.includes("yearSetup.kros[tid]=[...codes]"));
 assert(output.includes("window.__mpSharedActivePage=()=>activePage;"));
 assert(!output.includes("Dasar delegasi wajib diisi."));
});
test("notification area and year labels",()=>{assert.equal(describeKey("bps-blora-workload-planning-v1-2027"),"Inventarisasi Beban Kerja · 2027");assert.equal(describeKey("bps-blora-v18-roster-2027"),"Anggota Tim · 2027");});
