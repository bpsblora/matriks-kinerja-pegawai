// Shared-office variant only. The old role-based prototype remains intact.
const patches=[
  [
    "if(currentRole!=='kepala')return {ok:false,error:'Penetapan struktur hanya untuk Kepala BPS.'};",
    "if(currentRole!=='admin')return {ok:false,error:'Penetapan struktur hanya untuk Admin.'};"
  ],
  [
    "reviewStatus:'pending',submittedAt:new Date().toISOString(),submittedBy:roleActor(),reviewedAt:'',reviewedBy:'',reviewNote:''",
    "reviewStatus:'approved',submittedAt:new Date().toISOString(),submittedBy:roleActor(),reviewedAt:new Date().toISOString(),reviewedBy:roleActor(),reviewNote:''"
  ],
  [
    "logChange('Ajukan Susunan Tim '+activeYear,(teamMap.get(tid)?.name||tid)+' · Menunggu Persetujuan Kepala BPS');",
    "logChange('Tetapkan Susunan Tim '+activeYear,teamMap.get(tid)?.name||tid);"
  ],
  [
    "toast('Susunan Tim '+(teamMap.get(tid)?.name||tid)+' berhasil diajukan. Menunggu Peninjauan dan Persetujuan Kepala BPS.');",
    "toast('Susunan Tim '+(teamMap.get(tid)?.name||tid)+' berhasil ditetapkan.');"
  ],
  [
    "if(currentRole!=='kepala'||yearInfo().status==='closed')return false;",
    "if(currentRole!=='admin'||yearInfo().status==='closed')return false;"
  ],
  [
    "$('annualConfirmTeam').textContent=currentRole==='ketua'?'↗ Ajukan Susunan Tim':'↗ Kirim Susunan untuk Persetujuan Kepala BPS';",
    "$('annualConfirmTeam').textContent='✓ Tetapkan Susunan Tim';"
  ],
  [
    "if(currentRole==='kepala'&&headReview==='pending'){",
    "if(currentRole==='admin'&&headReview==='pending'){"
  ],
  [
    "if(previous?.status==='pending')return false;",
    ""
  ],
  [
    "delete yearSetup.kros[tid];\n yearSetup.kroRequests[tid]={status:'pending',codes,submittedAt:new Date().toISOString(),submittedBy:roleActor(),reviewedAt:'',reviewedBy:'',note:''};",
    "yearSetup.kros[tid]=[...codes];\n yearSetup.kroRequests[tid]={status:'approved',codes,submittedAt:new Date().toISOString(),submittedBy:roleActor(),reviewedAt:new Date().toISOString(),reviewedBy:roleActor(),note:''};"
  ],
  [
    "logChange('Ajukan Persetujuan KRO '+activeYear,team.name+' · '+codes.length+' KRO · Menunggu Admin');",
    "logChange('Tetapkan KRO '+activeYear,team.name+' · '+codes.length+' KRO');"
  ],
  [
    "if(kroApprovalStatus(tid)==='pending')return toast('Pengajuan KRO sedang menunggu persetujuan Admin.');",
    ""
  ],
  [
    "if(!canUse||kroApprovalStatus(tid)==='pending')return;",
    "if(!canUse)return;"
  ],
  [
    "if(!await uiConfirm('Kirim '+chosen.size+' pilihan KRO untuk disetujui Admin? KRO belum berlaku sampai Admin menyetujui.'))return;",
    "if(!await uiConfirm('Tetapkan '+chosen.size+' pilihan KRO?'))return;"
  ],
  [
    "if(!await uiConfirm('Ajukan '+chosen.size+' pilihan KRO dari Tim '+teamTitle+' untuk persetujuan Admin? Ketua Tim harus menunggu keputusan Admin.'))return;",
    "if(!await uiConfirm('Tetapkan '+chosen.size+' pilihan KRO untuk Tim '+teamTitle+'?'))return;"
  ],
  [
    "toast('Pengajuan KRO dikirim. Menunggu Persetujuan Admin.');",
    "toast('KRO berhasil ditetapkan.');"
  ],
  [
    "toast('Pengajuan KRO Tim '+teamTitle+' dikirim. Menunggu Persetujuan Admin.');",
    "toast('KRO Tim '+teamTitle+' berhasil ditetapkan.');"
  ],
  [
    "${editing?'Kirim Ulang Pengajuan':'Ajukan Persetujuan KRO'}",
    "${editing?'Simpan Perubahan KRO':'Tetapkan KRO'}"
  ],
  [
    "const delegation=currentRole==='admin'?await uiPrompt('Tuliskan dasar delegasi penetapan dari Kepala BPS (disampaikan secara offline):',''):'';if(currentRole==='admin'&&!delegation?.trim())return toast('Dasar delegasi wajib diisi.');",
    "const delegation='';"
  ],
  [
    "toast('Rencana '+activeYear+' ditetapkan '+(currentRole==='admin'?'Admin atas delegasi':'Kepala BPS')+' (simulasi lokal).');",
    "toast('Matriks '+activeYear+' berhasil ditetapkan.');"
  ],
  [
    "window.__mpPreviewSwitchRole=previewSwitchRole;",
    "window.__mpPreviewSwitchRole=previewSwitchRole;\nwindow.__mpSharedActivePage=()=>activePage;\nwindow.__mpSharedGoPage=setPage;"
  ],
  [
    "kroApprovalPanelMarkup()}\n <section id=\"kroAssignmentSection\"",
    "(demoTeams.some(t=>kroApprovalStatus(t.id)==='pending')?kroApprovalPanelMarkup():'')}\n <section id=\"kroAssignmentSection\""
  ]
];
const wording=[
  [
    "Menunggu Peninjauan dan Persetujuan Kepala BPS",
    "Susunan Belum Ditetapkan"
  ],
  [
    "Menunggu Persetujuan Kepala BPS",
    "Perlu Penetapan Admin"
  ],
  [
    "Disetujui Kepala BPS",
    "Ditetapkan"
  ],
  [
    "disetujui Kepala BPS",
    "ditetapkan"
  ],
  [
    "Susunan Tim Disetujui Kepala BPS",
    "Susunan Tim Ditetapkan"
  ],
  [
    "ditetapkan Kepala BPS terlebih dahulu",
    "ditetapkan terlebih dahulu"
  ],
  [
    "ditetapkan Kepala BPS sebelum finalisasi tahun",
    "ditetapkan sebelum finalisasi tahun"
  ],
  [
    "bersama Kepala BPS terlebih dahulu",
    "terlebih dahulu"
  ],
  [
    "oleh Kepala BPS",
    "oleh Admin"
  ],
  [
    "Peninjauan Kepala BPS dilakukan terpisah.",
    "Periksa kelengkapan susunan tim."
  ],
  [
    "Pengajuan susunan tim belum berarti sudah disetujui Kepala BPS.",
    "Susunan lengkap dapat langsung ditetapkan Admin."
  ],
  [
    "Pengajuan susunan tim akan ditinjau Kepala BPS.",
    "Susunan tim ditetapkan langsung oleh Admin."
  ],
  [
    "Susunan yang diajukan menunggu persetujuan Kepala BPS.",
    "Simpan susunan lengkap tanpa persetujuan tambahan."
  ],
  [
    "Pengajuan bukan persetujuan akhir.",
    "Tetapkan susunan yang masih belum lengkap."
  ],
  [
    "Pengesahan akhir menunggu Kepala BPS.",
    "Penetapan dilakukan langsung oleh Admin."
  ],
  [
    "Periksa kesiapan akhir untuk persetujuan Kepala/Admin.",
    "Periksa kesiapan akhir sebelum menyimpan."
  ],
  [
    "Admin atau Kepala BPS",
    "Admin"
  ],
  [
    "Admin/Kepala BPS",
    "Admin"
  ],
  [
    "Admin/Kepala",
    "Admin"
  ],
  [
    "Kepala/Admin",
    "Admin"
  ],
  [
    "di browser ini.",
    "ke penyimpanan bersama."
  ],
  [
    "Menunggu Persetujuan Admin",
    "Perlu Penetapan KRO"
  ],
  [
    "Disetujui Admin",
    "Ditetapkan"
  ],
  [
    "Belum Diajukan",
    "Belum Ditetapkan"
  ],
  [
    "Periksa pilihan KRO lalu ajukan kembali untuk persetujuan Admin.",
    "Periksa pilihan KRO lalu simpan perubahan."
  ],
  [
    "Menunggu peninjauan dan persetujuan Kepala BPS.",
    "Periksa dan tetapkan langsung melalui Admin."
  ],
  [
    "Menunggu Kepala BPS",
    "Perlu Penetapan Admin"
  ],
  [
    "peninjauan Kepala BPS",
    "penetapan Admin"
  ],
  [
    "ditinjau Kepala BPS",
    "ditetapkan Admin"
  ],
  [
    "persetujuan Kepala BPS",
    "penetapan Admin"
  ],
  [
    "dikembalikan Kepala BPS",
    "perlu diperbaiki"
  ],
  [
    "setelah Kepala BPS menetapkan",
    "setelah Admin menetapkan"
  ],
  [
    "Ketua tim sedang menyiapkan draf.",
    "Admin sedang menyiapkan draf."
  ],
  [
    "Ketua Tim menetapkan susunan tim masing-masing",
    "Admin menetapkan susunan setiap tim"
  ],
  [
    "Susunan tim telah disetujui.",
    "Susunan tim telah ditetapkan."
  ],
  [
    "Susunan tim telah diajukan.",
    "Susunan tim belum ditetapkan."
  ],
  [
    "telah diterima dalam draf lokal.",
    "sudah disimpan sebagai draf."
  ],
  [
    "Tunggu persetujuan Admin.",
    "Tetapkan langsung melalui Admin."
  ],
  [
    "sedang menunggu penetapan Admin",
    "masih perlu penetapan Admin"
  ]
];
export function applyOfficeWorkflow(html){
 for(const [before,after] of patches){if(!html.includes(before))throw Error("Versi prototipe tidak cocok: "+before.slice(0,80));html=html.replace(before,after);}
 for(const [before,after] of wording)html=html.replaceAll(before,after);
 return html;
}
