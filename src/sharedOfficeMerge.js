export const sharedKey=k=>typeof k==="string"&&/^(?:bps-blora-matriks-year-catalog-v14|bps-blora-matriks-pegawai-2026-prototype-v13|bps-blora-pegawai-master-v20|bps-blora-(?:matriks-pegawai-annual-v14|year-setup-v17|v19-team-store|kro-master-v23|pegawai-master-v20|v18-roster|workload-planning-v1)-20[0-9]{2})$/.test(k);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const obj=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
function merge(b,l,r,path){
 if(eq(l,b))return r;
 if(eq(r,b)||eq(l,r))return l;
 if(obj(b)&&obj(l)&&obj(r)){
  const out=Object.create(null);
  for(const k of new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])){
   const v=merge(b[k],l[k],r[k],path+"."+k);if(v!==undefined)out[k]=v;
  }return out;
 }
 throw Error("Konflik perubahan pada "+path+". Data server tidak ditimpa.");
}
export function mergeValue(base,local,remote){
 if(eq(local,base))return remote;
 if(eq(remote,base)||eq(local,remote))return local;
 if([base,local,remote].some(v=>v===null))throw Error("Konflik data baru/hapus.");
 return JSON.stringify(merge(JSON.parse(base),JSON.parse(local),JSON.parse(remote),"record"));
}
