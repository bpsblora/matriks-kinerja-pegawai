import {collection,doc,getDocsFromServer,onSnapshot,runTransaction,serverTimestamp} from "firebase/firestore";
import {db,auth} from "./firebase/client.js";
import {sharedKey,mergeValue} from "./sharedOfficeMerge.js";
const YEAR="bps-blora-matriks-selected-year-v14",MAX=800000;
export async function openSharedOffice(user,uid){
 if(!uid||user.uid!==uid)throw Error("Akun kantor tidak diizinkan.");
 const token=await user.getIdTokenResult();
 if(token.signInProvider!=="google.com"||token.claims.email_verified!==true)throw Error("Akun Google belum terverifikasi.");
 const ref=collection(db,"officeMatrixV1"),first=await getDocsFromServer(ref);
 if(auth.currentUser?.uid!==uid)throw Error("Sesi berubah.");
 const remote=new Map(),visible=new Map(),dirty=new Map();
 function hydrate(snap){remote.clear();visible.clear();for(const d of snap.docs)if(sharedKey(d.id)){const v=d.data().value??null;remote.set(d.id,v);visible.set(d.id,v);}}
 hydrate(first);
 let closed=false,working=false,changed=false,error="",timer,notify=()=>{};
 const status=()=>({pending:dirty.size+(working?1:0),changed,error});
 const publish=()=>notify(status());
 function schedule(){clearTimeout(timer);if(!closed&&!error)timer=setTimeout(flush,200);}
 async function flush(){
  if(closed||working||error||!dirty.size)return;
  working=true;publish();
  try{
   for(const [key,job] of [...dirty]){
    if(closed)break;
    const target=doc(ref,key);
    const saved=await runTransaction(db,async tx=>{
     const snap=await tx.get(target),current=snap.exists()?snap.data().value??null:null;
     const value=mergeValue(job.base,job.value,current);
     if(value!==null&&new TextEncoder().encode(value).length>MAX)throw Error("Data terlalu besar.");
     if(value!==current)tx.set(target,{value,updatedAt:serverTimestamp(),updatedBy:uid});
     return value;
    });
    remote.set(key,saved);
    if(dirty.get(key)===job){dirty.delete(key);visible.set(key,saved);if(saved!==job.value)changed=true;}
    else dirty.get(key).base=job.value;
   }
  }catch(e){error=e.message||"Gagal menyimpan";}
  finally{working=false;publish();if(dirty.size&&!error)schedule();}
 }
 function save(key,value){
  if(!sharedKey(key)){if(key===YEAR){if(value===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,value);}return;}
  if(closed||error||changed)throw Error("Sinkronisasi perlu diperiksa.");
  if(value!==null&&new TextEncoder().encode(value).length>MAX)throw Error("Data terlalu besar.");
  const old=dirty.get(key);dirty.set(key,{base:old?old.base:visible.get(key)??null,value});visible.set(key,value);publish();schedule();
 }
 const storage={getItem(k){return sharedKey(k)?visible.get(k)??null:k===YEAR?sessionStorage.getItem(k):null;},
  setItem(k,v){save(String(k),String(v));},removeItem(k){save(String(k),null);},key(i){return [...visible.keys()][i]??null;},get length(){return visible.size;}};
 const unsub=onSnapshot(ref,{includeMetadataChanges:true},snap=>{
  if(closed||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
  for(const c of snap.docChanges()){
   const k=c.doc.id;if(!sharedKey(k))continue;
   const v=c.type==="removed"?null:c.doc.data().value??null;
   if(v===(remote.get(k)??null))continue;
   remote.set(k,v);if(!dirty.has(k)&&v!==(visible.get(k)??null))changed=true;
  }publish();
 },e=>{error=e.message;publish();});
 const before=e=>{if(dirty.size||working||error){e.preventDefault();e.returnValue="";}};
 window.addEventListener("beforeunload",before);
 window.__mpSharedStorage=storage;
 return {storage,status,listen(fn){notify=fn;publish();},
  async refresh(){if(working||dirty.size||error)throw Error("Draf belum tersimpan.");hydrate(await getDocsFromServer(ref));changed=false;publish();},
  download(){const url=URL.createObjectURL(new Blob([JSON.stringify(Object.fromEntries([...dirty].map(([k,j])=>[k,j.value])),null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="matriks-draf-belum-tersimpan.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},
  close(){closed=true;clearTimeout(timer);unsub();window.removeEventListener("beforeunload",before);if(window.__mpSharedStorage===storage)delete window.__mpSharedStorage;}};
}
export function sharedPrototype(html){
 html=html.replace("</head>",'<script>Object.defineProperty(window,"localStorage",{value:parent.__mpSharedStorage,configurable:false});</script></head>');
 html=html.replace("if(currentRole!=='kepala')return {ok:false,error:'Penetapan struktur hanya untuk Kepala BPS.'};","if(currentRole!=='admin'&&currentRole!=='kepala')return {ok:false,error:'Penetapan struktur hanya untuk pengelola.'};");
 html=html.replace("reviewStatus:'pending',submittedAt:new Date().toISOString(),submittedBy:roleActor(),reviewedAt:'',reviewedBy:'',reviewNote:''","reviewStatus:'approved',submittedAt:new Date().toISOString(),submittedBy:roleActor(),reviewedAt:new Date().toISOString(),reviewedBy:roleActor(),reviewNote:''");
 html=html.replace("toast('Susunan Tim '+(teamMap.get(tid)?.name||tid)+' berhasil diajukan. Menunggu Peninjauan dan Persetujuan Kepala BPS.');","toast('Susunan Tim '+(teamMap.get(tid)?.name||tid)+' berhasil ditetapkan.');");
 html=html.replace("const delegation=currentRole==='admin'?await uiPrompt('Tuliskan dasar delegasi penetapan dari Kepala BPS (disampaikan secara offline):',''):'';if(currentRole==='admin'&&!delegation?.trim())return toast('Dasar delegasi wajib diisi.');","const delegation='';");
 html=html.replace("if(!submitKroProposal(tid,chosen))return toast('Pengajuan KRO gagal. Periksa penetapan tim dan pilihan KRO.');","if(!submitKroProposal(tid,chosen)||!decideKroProposal(tid,true))return toast('Penetapan KRO gagal. Periksa penetapan tim dan pilihan KRO.');");
 html=html.replace("toast('Pengajuan KRO dikirim. Menunggu Persetujuan Admin.');","toast('KRO berhasil ditetapkan.');");
 return html;
}
export function bindSharedOffice(frame,session,logout){
 const d=frame.contentDocument,w=frame.contentWindow;if(!d||!session)return;
 for(const id of ["mpRoleMenu","mpRoleDialog","mpAssignedTeamLabel","mpManageAccounts","mpManageSimulation","mpRoleLogout","mpReturnOriginal"])d.getElementById(id)?.remove();
 const header=d.querySelector(".mp-identity");if(!header)throw Error("Header Admin tidak ditemukan.");
 const label=d.createElement("strong");label.textContent="Admin BPS Blora";header.append(label);
 const info=d.createElement("span");info.setAttribute("role","status");header.append(info);
 const overlay=d.createElement("div");Object.assign(overlay.style,{position:"fixed",inset:"0",zIndex:"999999",background:"#163b64bb",display:"none",alignItems:"center",justifyContent:"center"});
 const panel=d.createElement("div");Object.assign(panel.style,{background:"white",padding:"24px",borderRadius:"12px",maxWidth:"480px",color:"#153e60"});overlay.append(panel);d.body.append(overlay);
 const message=d.createElement("p"),reload=d.createElement("button"),backup=d.createElement("button");reload.textContent="Muat data terbaru";backup.textContent="Unduh draf";panel.append(message,reload,backup);
 reload.onclick=async()=>{try{await session.refresh();frame.srcdoc=frame.srcdoc;}catch(e){message.textContent=e.message;}};
 backup.onclick=()=>session.download();
 session.listen(s=>{
  info.textContent=s.error?"Gagal tersimpan":s.pending?"Menyimpan…":s.changed?"Perubahan baru":"Tersinkron";
  overlay.style.display=s.error||s.changed?"flex":"none";
  message.textContent=s.error?"Perubahan belum tersimpan: "+s.error+". Unduh draf sebelum menutup halaman.":"Ada perubahan dari perangkat lain. Muat data terbaru sebelum melanjutkan.";
  reload.disabled=!!s.pending||!!s.error;backup.hidden=!s.error;
 });
 d.getElementById("mpSignOut")?.addEventListener("click",async()=>{const s=session.status();if(s.pending||s.error){w.alert("Simpan perubahan atau unduh draf dahulu.");return;}await logout();});
 if(!w.__mpPreviewSwitchRole?.("admin"))throw Error("Mode Admin tidak dapat dibuka.");
}
