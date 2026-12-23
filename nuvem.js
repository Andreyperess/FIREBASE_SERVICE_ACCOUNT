/* ============================================================
   NUVEM — lista compartilhada (Firestore)
   Sincroniza a contagem entre todos os celulares, modo offline, migração dos dados antigos.
   Mexa aqui quando for: como a contagem é guardada/sincronizada na nuvem
   ============================================================ */

/* --- Funcionamento (JS) --- */
/* ===== Lista compartilhada (Firestore) ===== */
function refreshViews(){
  if(!$('v2').classList.contains('hide'))renderList();
  if(!$('v3').classList.contains('hide'))renderRep();
  if(!$('v4').classList.contains('hide'))renderGraf();
}
function startCloud(){
  if(unsub)return;
  cloud=true;col=db.collection('contagem');first=true;
  unsub=col.onSnapshot({includeMetadataChanges:true},snap=>{
    const m=snap.metadata;
    $('sync').textContent=m.hasPendingWrites?'⏳':(m.fromCache?'📴':'☁️');
    $('sync').title=m.hasPendingWrites?'Enviando...':(m.fromCache?'Sem conexão: usando dados salvos no celular':'Sincronizado');
    if(first||snap.docChanges().length){
      data=snap.docs.map(d=>d.data()).sort((a,b)=>(a.ord||0)-(b.ord||0));
      first=false;persist();refreshViews();
    }
    if(!m.fromCache&&!migDone){migDone=true;migrateLocal()}
  },err=>alert('Não foi possível ler a lista compartilhada: '+err.message));
}
function stopCloud(){
  if(unsub){unsub();unsub=null}
  cloud=false;first=true;migDone=false;
  if(!LOCALMODE){data=[];persist();$('sync').textContent='';refreshViews()}
}
function putRec(rec){
  if(!cloud){const i=data.findIndex(d=>d.code===rec.code);if(i>=0)data[i]=rec;else data.push(rec);persist();return}
  const ex=data.find(d=>d.code===rec.code);
  rec.ord=ex?ex.ord:Date.now();rec.by=curUser();
  col.doc(encodeURIComponent(rec.code)).set(rec).catch(e=>alert('Erro ao salvar: '+e.message));
}
async function importRecs(recs){
  if(!cloud){recs.forEach(r=>{const i=data.findIndex(d=>d.code===r.code);if(i>=0)data[i]=r;else data.push(r)});persist();return}
  const mp=new Map(data.map(d=>[d.code,d])),base=Date.now();
  for(let i=0;i<recs.length;i+=400){
    const b=db.batch();
    recs.slice(i,i+400).forEach((r,j)=>{const ex=mp.get(r.code);r.ord=ex?ex.ord:base+i+j;r.by=r.by||'importado';b.set(col.doc(encodeURIComponent(r.code)),r)});
    await b.commit();
  }
}
function migrateLocal(){
  let L=[];try{L=JSON.parse(localStorage.getItem('contagem')||'[]')}catch(e){}
  if(!L.length||localStorage.getItem('migrado'))return;
  const mp=new Set(data.map(d=>d.code)),novos=L.filter(x=>x&&x.code&&!mp.has(x.code));
  const ok=confirm('Há '+L.length+' itens salvos só neste celular. Enviar para a lista compartilhada? (Códigos que já estão na lista compartilhada não serão alterados.)');
  try{localStorage.setItem('migrado',ok?'1':'nao')}catch(e){}
  if(!ok||!novos.length)return;
  importRecs(novos.map(x=>({code:x.code,name:x.name||'',ref:x.ref||'',un:x.un||'',tipo:x.tipo=='E'?'E':'D',qtd:x.qtd||'',hora:x.hora||'',by:x.by||'importado'}))).then(()=>alert(novos.length+' itens enviados.')).catch(e=>alert('Erro ao enviar: '+e.message));
}


