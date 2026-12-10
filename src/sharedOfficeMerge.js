export const sharedKey=k=>typeof k==="string"&&/^(?:bps-blora-matriks-year-catalog-v14|bps-blora-matriks-pegawai-2026-prototype-v13|bps-blora-pegawai-master-v20|bps-blora-(?:matriks-pegawai-annual-v14|year-setup-v17|v19-team-store|kro-master-v23|pegawai-master-v20|v18-roster|workload-planning-v1)-20[0-9]{2})$/.test(k);
const canonical=v=>v===undefined?"undefined":v===null||typeof v!=="object"?JSON.stringify(v):Array.isArray(v)?"["+v.map(canonical).join(",")+"]":"{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",")+"}";
const eq=(a,b)=>canonical(a)===canonical(b);
const obj=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
function keyed(a){return Array.isArray(a)&&a.every(v=>obj(v)&&typeof v.id==="string"&&v.id.length)&&new Set(a.map(v=>v.id)).size===a.length;}
function merge(b,l,r,path){
 if(eq(l,b))return r;
 if(eq(r,b)||eq(l,r))return l;
 if(path==="record.log"&&[b,l,r].every(Array.isArray)){
  const base=new Set(b.map(canonical)),localNew=l.filter(x=>!base.has(canonical(x))),remoteNew=r.filter(x=>!base.has(canonical(x)));
  const union=new Map([...localNew,...remoteNew,...b].map(x=>[canonical(x),x]));
  return [...union.values()].sort((a,z)=>String(z.at||"").localeCompare(String(a.at||""))).slice(0,500);
 }
 if(["record.items","record.added","record.activityGroups","record.customStandards"].includes(path)&&[b,l,r].every(keyed)){
  const maps=[b,l,r].map(a=>new Map(a.map(x=>[x.id,x])));
  return [...new Set([...r.map(x=>x.id),...l.map(x=>x.id),...b.map(x=>x.id)])].map(id=>merge(maps[0].get(id),maps[1].get(id),maps[2].get(id),path+"."+id)).filter(v=>v!==undefined);
 }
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
