import {collection,doc,getDocsFromServer,onSnapshot,runTransaction,serverTimestamp} from "firebase/firestore";
import {db,auth} from "./firebase/client.js";
import {sharedKey,mergeValue} from "./sharedOfficeMerge.js";
import {applyOfficeWorkflow} from "./sharedOfficeWorkflow.js";
import {makeDeviceNotice,describeKey} from "./sharedOfficeNotice.js";
const YEAR="bps-blora-matriks-selected-year-v14",MAX=800000;
const DEVICE="mkp-office-device-v1";
const randomId=()=>crypto.randomUUID();
function deviceInfo(){
 let device;
 try{device=JSON.parse(localStorage.getItem(DEVICE)||"null");}catch{}
 if(!device||typeof device.id!=="string"||typeof device.name!=="string"){
  const id=randomId();device={id,name:"PC-"+id.slice(0,6).toUpperCase()};
  localStorage.setItem(DEVICE,JSON.stringify(device));
 }
 return device;
}
export async function openSharedOffice(user,uid){
 if(!uid||user.uid!==uid)throw Error("Akun kantor tidak diizinkan.");
 const token=await user.getIdTokenResult();
 if(token.signInProvider!=="google.com"||token.claims.email_verified!==true)throw Error("Akun Google belum terverifikasi.");
 const device=deviceInfo(),sessionId=randomId(),ref=collection(db,"officeMatrixV1"),first=await getDocsFromServer(ref);
 if(auth.currentUser?.uid!==uid)throw Error("Sesi berubah.");
 const remote=new Map(),visible=new Map(),dirty=new Map(),seen=new Map();
 const events=[];
 function ingestInitial(snap){for(const d of snap.docs)if(sharedKey(d.id)){const v=d.data().value??null;remote.set(d.id,v);visible.set(d.id,v);seen.set(d.id,d.data().changeId||"legacy");}}
 ingestInitial(first);
 let closed=false,working=false,changed=false,error="",timer,notify=()=>{};
 const status=()=>({pending:dirty.size+(working?1:0),changed,error,deviceName:device.name,events:events.splice(0)});
 const publish=()=>notify(status());
 function schedule(){clearTimeout(timer);if(!closed&&!error)timer=setTimeout(flush,250);}
 async function flush(){
  if(closed||working||error||!dirty.size)return;
  working=true;publish();
  const jobs=[...dirty],changeId=randomId(),versions=new Map(jobs.map(([key])=>[key,seen.get(key)]));
  try{
   if(jobs.length>450)throw Error("Terlalu banyak perubahan dalam satu penyimpanan.");
   const results=await runTransaction(db,async tx=>{
    const refs=jobs.map(([key])=>doc(ref,key));
    const snaps=await Promise.all(refs.map(r=>tx.get(r)));
    const values=jobs.map(([key,job],i)=>{
     const current=snaps[i].exists()?snaps[i].data().value??null:null;
     const value=mergeValue(job.base,job.value,current);
     if(value!==null&&new TextEncoder().encode(value).length>MAX)throw Error("Data terlalu besar.");
     return {key,job,current,value};
    });
    values.forEach((r,i)=>{if(r.value!==r.current)tx.set(refs[i],{value:r.value,updatedAt:serverTimestamp(),updatedBy:uid,deviceId:device.id,deviceName:device.name,sessionId,changeId});});
    return values;
   });
   for(const {key,job,value} of results){
    // A transaction may resolve before its listener echo. Do not overwrite a newer snapshot.
    if(seen.get(key)===versions.get(key)||seen.get(key)===changeId)remote.set(key,value);
    if(dirty.get(key)===job){dirty.delete(key);visible.set(key,value);if(value!==job.value)changed=true;}
    else {dirty.get(key).base=job.value;if(value!==job.value)changed=true;}
   }
  }catch(e){error=e.message||"Gagal menyimpan";}
  finally{working=false;publish();if(dirty.size&&!error)schedule();}
 }
 function save(key,value){
  if(!sharedKey(key)){if(key===YEAR){if(value===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,value);}return;}
  if(closed||error)throw Error("Sinkronisasi perlu diperiksa.");
  const old=dirty.get(key),base=old?old.base:visible.get(key)??null;
  if(!old&&base===value)return;
  dirty.set(key,{base,value});visible.set(key,value);
  if(value!==null&&new TextEncoder().encode(value).length>MAX){error="Data terlalu besar untuk penyimpanan tahap awal.";publish();throw Error(error);}
  publish();schedule();
 }
 const storage={getItem(k){return sharedKey(k)?visible.get(k)??null:k===YEAR?sessionStorage.getItem(k):null;},
  setItem(k,v){save(String(k),String(v));},removeItem(k){save(String(k),null);},key(i){return [...visible.keys()][i]??null;},get length(){return visible.size;}};
 const unsub=onSnapshot(ref,{includeMetadataChanges:true},snap=>{
  if(closed||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
  const batches=new Map();
  // Iterate full snapshots: changes skipped during pending local writes must not be lost.
  for(const d of snap.docs){
   const key=d.id;if(!sharedKey(key))continue;
   const row=d.data(),v=row.value??null,version=row.changeId||"legacy";
   const prior=remote.get(key)??null;remote.set(key,v);
   if(seen.get(key)===version&&prior===v)continue;
   seen.set(key,version);
   if(row.sessionId===sessionId){if(!dirty.has(key)&&v!==(visible.get(key)??null))changed=true;continue;}
   if(prior===v)continue;
   if(v!==(visible.get(key)??null))changed=true;
   const group=version==="legacy"?key:version;
   const entry=batches.get(group)||{deviceName:row.deviceName||"Perangkat lain",at:row.updatedAt?.toMillis?.()||null,keys:[]};
   entry.keys.push(key);batches.set(group,entry);
  }
  for(const entry of batches.values())events.push(entry);
  publish();
 },e=>{error=e.message;publish();});
 const before=e=>{if(dirty.size||working||error){e.preventDefault();e.returnValue="";}};
 window.addEventListener("beforeunload",before);
 window.__mpSharedStorage=storage;
 return {storage,status,listen(fn){notify=fn;publish();},deviceName:()=>device.name,
  rename(name){name=String(name).trim().slice(0,48);if(!name)return false;device.name=name;localStorage.setItem(DEVICE,JSON.stringify(device));return true;},
  refresh(){if(working||dirty.size||error)return false;visible.clear();for(const [k,v] of remote)visible.set(k,v);changed=false;publish();return true;},
  download(){const url=URL.createObjectURL(new Blob([JSON.stringify({device:device.name,pending:Object.fromEntries([...dirty].map(([k,j])=>[k,j.value]))},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="matriks-draf-belum-tersimpan.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},
  close(){closed=true;clearTimeout(timer);unsub();window.removeEventListener("beforeunload",before);if(window.__mpSharedStorage===storage)delete window.__mpSharedStorage;}};
}
export function sharedPrototype(html){
 html=html.replace("</head>",'<script>Object.defineProperty(window,"localStorage",{value:parent.__mpSharedStorage,configurable:false});</script></head>');
 return applyOfficeWorkflow(html);
}
export function bindSharedOffice(frame,session,logout){
 const d=frame.contentDocument,w=frame.contentWindow;if(!d||!session)return;
 for(const id of ["mpRoleMenu","mpRoleDialog","mpAssignedTeamLabel","mpManageAccounts","mpManageSimulation","mpRoleLogout","mpReturnOriginal"])d.getElementById(id)?.remove();
 const header=d.querySelector(".mp-identity");if(!header)throw Error("Header Admin tidak ditemukan.");
 const label=d.createElement("strong");label.textContent="Admin BPS Blora";header.append(label);
 const pc=d.createElement("button");pc.type="button";pc.textContent=session.deviceName();pc.title="Ubah nama PC/laptop ini";header.append(pc);
 pc.onclick=()=>{const name=w.prompt("Nama PC/laptop untuk notifikasi perubahan:",session.deviceName());if(name&&session.rename(name))pc.textContent=session.deviceName();};
 const info=d.createElement("span");info.setAttribute("role","status");header.append(info);
 const update=d.createElement("button");update.id="mpSharedRefresh";update.type="button";update.textContent="↻ Muat Data Baru";update.hidden=true;header.append(update);
 const backup=d.createElement("button");backup.type="button";backup.textContent="Unduh draf";backup.hidden=true;header.append(backup);
 backup.onclick=()=>session.download();
 let pendingRefresh=false;
 function apply(manual=false){
  if(frame.contentDocument!==d||pendingRefresh)return;
  const s=session.status();if(!s.changed||s.pending||s.error)return;
  const page=w.__mpSharedActivePage?.()||"dashboard";
  if(!manual&&(!["dashboard","history","timeline"].includes(page)||d.querySelector("dialog[open],#bpsDialogOverlay")||d.activeElement?.matches("input,select,textarea,[contenteditable=true]")))return;
  if(manual&&!w.confirm("Muat data terbaru? Isian yang belum disimpan pada formulir ini akan hilang."))return;
  pendingRefresh=true;
  if(session.refresh()){frame.dataset.officeReturnPage=page;frame.srcdoc=frame.srcdoc;}else pendingRefresh=false;
 }
 update.onclick=()=>apply(true);
 session.listen(s=>{
  if(frame.contentDocument!==d)return;
  info.textContent=s.error?"⚠ Gagal tersimpan":s.pending?"● Menyimpan…":s.changed?"● Ada data baru":"● Tersinkron";
  info.style.color=s.error?"#b91c1c":s.pending||s.changed?"#b45309":"#15803d";
  update.hidden=!s.changed||!!s.error;update.disabled=!!s.pending;backup.hidden=!s.error;
  if(s.error)makeDeviceNotice({deviceName:"Sinkronisasi terhenti",keys:[],at:null,error:s.error},false,()=>session.download());
  for(const event of s.events)makeDeviceNotice(event,true,()=>{if(frame.contentDocument===d)apply(true);else frame.contentDocument?.getElementById("mpSharedRefresh")?.click();});
  if(s.changed&&!s.pending&&!s.error)queueMicrotask(()=>apply(false));
 });
 const timer=w.setInterval(()=>{if(frame.contentDocument===d)apply(false);else w.clearInterval(timer);},1500);
 w.addEventListener("pagehide",()=>w.clearInterval(timer),{once:true});
 d.getElementById("mpSignOut")?.addEventListener("click",async()=>{const s=session.status();if(s.pending||s.error){w.alert("Simpan perubahan atau unduh draf dahulu.");return;}await logout();});
 if(!w.__mpPreviewSwitchRole?.("admin"))throw Error("Mode Admin tidak dapat dibuka.");
 if(frame.dataset.officeReturnPage){const page=frame.dataset.officeReturnPage;delete frame.dataset.officeReturnPage;w.setTimeout(()=>w.__mpSharedGoPage?.(page),0);}
}
