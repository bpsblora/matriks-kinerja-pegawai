export function describeKey(key){
 const year=key.endsWith("v13")||key==="bps-blora-pegawai-master-v20"?"2026":key.match(/20[0-9]{2}$/)?.[0]||"";
 const area=key.includes("workload-planning")?"Inventarisasi Beban Kerja":key.includes("kro-master")?"Daftar Induk KRO":key.includes("roster")?"Anggota Tim":key.includes("team-store")?"Kelola Tim":key.includes("pegawai-master")?"Daftar Pegawai":key.includes("year-setup")?"Penetapan Tim/KRO":key.includes("year-catalog")?"Periode Tahun":"Alokasi dan Kegiatan";
 return area+(year?" · "+year:"");
}
let root,style;
function node(tag,text,cls){const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;}
export function makeDeviceNotice(event,normal,onAction){
 if(!root){
  root=node("div","","mkp-notice-stack");root.setAttribute("aria-live","polite");document.body.append(root);
  style=node("style");style.textContent=".mkp-notice-stack{position:fixed;right:20px;top:18px;z-index:2147483646;display:flex;flex-direction:column;gap:10px;width:min(395px,calc(100vw - 28px));pointer-events:none;font-family:Nunito,Arial,sans-serif}.mkp-notice{pointer-events:auto;position:relative;overflow:hidden;background:#fff;border:1px solid #a3dce4;border-left:6px solid #14b8a6;border-radius:18px;box-shadow:0 16px 55px #14365842;color:#123f60;animation:mkpNoticeIn .35s cubic-bezier(.2,.9,.2,1.2)}.mkp-notice.bad{border-left-color:#e34c55;border-color:#efb6bb}.mkp-notice-top{display:flex;align-items:center;gap:10px;padding:13px 15px 10px;background:linear-gradient(115deg,#e5fbf6,#e6f4ff);font-weight:900;font-size:15px}.bad .mkp-notice-top{background:#fff0f0}.mkp-notice-symbol{width:34px;height:34px;border-radius:11px;background:#0f9f91;color:white;display:grid;place-items:center;font-size:22px;flex-shrink:0;animation:mkpPulse 1.5s ease-out 2}.bad .mkp-notice-symbol{background:#d74351}.mkp-notice-close{margin-left:auto;background:none;border:0;color:#527589;font-size:21px;cursor:pointer}.mkp-notice-body{padding:13px 15px;display:grid;gap:5px}.mkp-notice-device{font-size:19px;font-weight:900;color:#126a7d;overflow-wrap:anywhere}.mkp-notice-detail{font-size:12px;line-height:1.5;color:#4d6477;overflow-wrap:anywhere}.mkp-notice-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 15px 13px;font-size:11px;font-weight:800;color:#5c7a90}.mkp-notice-actions button{border:none;border-radius:9px;padding:8px 12px;background:#156da2;color:white;font-weight:900;cursor:pointer}.mkp-notice-line{height:4px;background:linear-gradient(90deg,#15b8a6,#43b7ed);transform-origin:left;animation:mkpNoticeTime 12s linear forwards}.bad .mkp-notice-line{background:#d74351;animation:none}@keyframes mkpNoticeIn{from{opacity:0;transform:translateX(55px) scale(.96)}to{opacity:1;transform:none}}@keyframes mkpPulse{0%{box-shadow:0 0 0 0 #14b8a665}100%{box-shadow:0 0 0 11px #14b8a600}}@keyframes mkpNoticeTime{to{transform:scaleX(0)}}@media(prefers-reduced-motion:reduce){.mkp-notice,.mkp-notice-symbol,.mkp-notice-line{animation:none}}";
  document.head.append(style);
 }
 if(!normal&&root.querySelector(".bad"))return;
 const card=node("article","",normal?"mkp-notice":"mkp-notice bad");
 const top=node("div","","mkp-notice-top");top.append(node("span",normal?"↻":"!","mkp-notice-symbol"),node("span",normal?"DATA BARU MASUK":"PERLU PERHATIAN"));
 const close=node("button","×","mkp-notice-close");close.type="button";close.setAttribute("aria-label","Tutup notifikasi");close.onclick=()=>card.remove();top.append(close);
 const body=node("div","","mkp-notice-body");body.append(node("strong",event.deviceName,"mkp-notice-device"),node("div",normal?"Melakukan perubahan pada "+[...new Set(event.keys.map(describeKey))].join(", "):event.error,"mkp-notice-detail"));
 const actions=node("div","","mkp-notice-actions"),time=event.at?new Date(event.at).toLocaleTimeString("id-ID",{timeZone:"Asia/Jakarta",hour:"2-digit",minute:"2-digit",second:"2-digit"} )+" WIB":"Baru saja";
 const action=node("button",normal?"Lihat Data Terbaru":"Unduh Draf");action.type="button";action.onclick=()=>{onAction?.();card.remove();};
 actions.append(node("span",time),action);card.append(top,body,actions,node("div","","mkp-notice-line"));root.prepend(card);
 while(root.children.length>4)root.lastElementChild.remove();
 if(normal)setTimeout(()=>card.remove(),12000);
}
