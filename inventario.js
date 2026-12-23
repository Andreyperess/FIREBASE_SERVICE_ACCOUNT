/* ============================================================
   ABA: INVENTÁRIO (Ler · Lista · Relatório)
   Contagem de estoque: câmera, lista, relatório com filtros, importar/exportar CSV.
   Mexa aqui quando for: a contagem, a câmera, a lista ou o relatório do inventário
   ============================================================ */

/* --- Tela (HTML) --- */
$('mInv').innerHTML=`
<nav class="noprint"><button id="t1" class="on" onclick="tab(1)">Ler</button><button id="t2" onclick="tab(2)">Lista</button><button id="t3" onclick="tab(3)">Relatório</button><button id="t4" onclick="tab(4)">Gráficos</button><button id="t5" onclick="tab(5)">Comparar</button></nav>
<main>
<section id="v1">
  <div class="card" id="scanCard">
    <div id="reader"></div>
    <div id="st" style="text-align:center;font-weight:700;color:var(--pri);min-height:22px;margin-top:6px"></div>
    <div class="row noprint"><button class="b" id="camBtn" onclick="startCam()">Ligar câmera</button><button class="b gr" onclick="manual()">Digitar código</button></div>
    <p style="color:var(--mut);font-size:13px;margin:8px 0 0">Aponte para o código (QR ou barras) da plaquinha.</p>
  </div>
  <div class="card hide" id="step">
    <label>Código</label><input id="code" oninput="codeIn()">
    <div id="warn" style="color:var(--warn);font-size:13px;font-weight:700;margin-top:4px"></div>
    <label>Nome da peça</label><input id="name" placeholder="Nome na plaquinha" oninput="saveDraft()">
    <label>Referência (faixa preta da plaquinha)</label><input id="ref" oninput="saveDraft()">
    <div class="row"><button class="b gr" id="ocrBtn" onclick="ocr()">📷 Ler texto da plaquinha</button></div>
    <div id="q">
      <p style="font-weight:700;margin:16px 0 4px">É estoque ou aplicação direta?</p>
      <div class="row"><button class="b" onclick="choose('E')">Estoque</button><button class="b warn" onclick="choose('D')">Aplicação direta</button></div>
    </div>
    <div id="qty" class="hide">
      <label>Quantidade em estoque físico <b id="un"></b></label><input id="qtd" type="number" inputmode="decimal" min="0">
      <div class="row"><button class="b gr" onclick="back()">Voltar</button><button class="b ok" onclick="save('E')">Salvar</button></div>
    </div>
    <button class="b gr" style="margin-top:8px" onclick="cancel()">Cancelar</button>
  </div>
  <div class="card" id="recent"></div>
</section>
<section id="v2" class="hide"><div class="card" id="list"></div></section>
<section id="v3" class="hide">
  <div class="card noprint"><b>Filtrar relatório</b>
    <div class="row"><div><label>Dia: de</label><input type="date" id="fd1" onchange="renderRep()"></div><div><label>até</label><input type="date" id="fd2" onchange="renderRep()"></div></div>
    <div class="row" style="margin-top:8px"><button class="opt" onclick="fHoje()">Só hoje</button><button class="opt" onclick="fClear()">Limpar filtros</button></div>
    <div class="row"><div><label>Item nº: de</label><input id="fc1" inputmode="numeric" oninput="renderRep()"></div><div><label>até</label><input id="fc2" inputmode="numeric" oninput="renderRep()"></div></div>
    <label>Ordenar por</label><select id="fsort" onchange="renderRep()"><option value="o">Ordem de leitura</option><option value="c">Código</option></select>
    <label style="display:flex;gap:8px;align-items:center;color:var(--tx);font-size:15px"><input type="checkbox" id="fgrp" style="width:auto" onchange="renderRep()"> Separar por dia</label>
  </div>
  <div class="card" id="rep"></div>
  <div class="row noprint"><button class="b" onclick="print()">Imprimir / PDF</button><button class="b ok" id="csvb" onclick="csv()">Baixar CSV</button></div>
  <div class="row noprint"><button class="b gr" onclick="$('impf').click()">⬆️ Importar CSV</button><button class="b warn" onclick="clearAll()">🗑️ Limpar contagem</button></div>
  <input type="file" id="impf" accept=".csv,text/csv,text/plain" class="hide" onchange="imp(this)">
</section>
<section id="v5" class="hide"></section>
<section id="v4" class="hide"></section>
</main>
`;

/* --- Funcionamento (JS) --- */
let data=[],cam=null,paused=false,editIdx=-1;
try{data=JSON.parse(localStorage.getItem('contagem')||'[]')}catch(e){}
const persist=()=>{if(LOCALMODE){try{localStorage.setItem('contagem',JSON.stringify(data))}catch(e){}}$('cnt').textContent=data.length+(data.length==1?' item':' itens');renderRecent()};
function tab(n){[1,2,3,4,5].forEach(i=>{$('v'+i).classList.toggle('hide',i!=n);$('t'+i).classList.toggle('on',i==n)});if(n==2)renderList();if(n==3)renderRep();if(n==4)renderGraf();if(n==5)renderCmp()}
async function startCam(){
  if(cam)return;
  try{
    cam=new Html5Qrcode('reader',{experimentalFeatures:{useBarCodeDetectorIfSupported:true},verbose:false});
    await cam.start({facingMode:'environment'},{fps:15,
      qrbox:(w,h)=>({width:Math.floor(w*0.9),height:Math.floor(Math.min(h*0.6,w*0.5))}),
      videoConstraints:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}},onScan,()=>{});
    $('camBtn').classList.add('hide');
  }catch(e){cam=null;alert('Não foi possível abrir a câmera. Verifique a permissão e se o site está em HTTPS.')}
}
let seen='',hits=0,since=0,lastAt=0,cool=0;
function onScan(text){
  if(paused||Date.now()<cool)return;
  const tt=text.trim(),now=Date.now();
  if(tt===seen&&now-lastAt<1500)hits++;else{seen=tt;hits=1;since=now}
  lastAt=now;
  $('st').textContent='Confirmando leitura...';
  if(hits<4||now-since<900)return;
  seen='';hits=0;$('st').textContent='';paused=true;
  if(navigator.vibrate)navigator.vibrate(100);
  let c=text.trim(),n='';
  const parts=c.split(/[\n;|]/).map(s=>s.trim()).filter(Boolean);
  if(parts.length>1){c=parts[0];n=parts.slice(1).join(' ')}
  const fr=grab();openStep(c,n);if(fr&&!BASE[c])runOcr(fr,false);
}
function manual(){paused=true;openStep('','')}
function openStep(c,n){
  const ex=data.findIndex(d=>d.code===c);editIdx=ex;
  const b=BASE[c];$('code').value=c;$('name').value=b?b[0]:(n||(ex>=0?data[ex].name:''));$('un').textContent=b?b[1]:'';$('ref').value=ex>=0?(data[ex].ref||''):'';$('warn').textContent=(c&&!b)?'⚠️ Código não encontrado na planilha.':'';
  $('step').classList.remove('hide');$('q').classList.remove('hide');$('qty').classList.add('hide');
  if(ex>=0)alert('Este código já está na lista'+(data[ex].by?' (contado por '+data[ex].by+')':'')+'. Salvar vai substituir o registro anterior.');
  saveDraft();
  $('step').scrollIntoView({behavior:'smooth'});
  if(!$('name').value)$('name').focus();
}
function choose(t){
  if(!$('code').value.trim()){alert('Informe o código.');return}
  if(t==='D')save('D');else{$('q').classList.add('hide');$('qty').classList.remove('hide');$('qtd').focus()}
}
function back(){$('q').classList.remove('hide');$('qty').classList.add('hide')}
function save(t){
  const code=$('code').value.trim(),name=$('name').value.trim();
  let qtd='';
  if(t==='E'){qtd=$('qtd').value;if(qtd===''){alert('Informe a quantidade.');return}}
  const rec={code,name,un:(BASE[code]||[])[1]||'',ref:$('ref').value.trim(),tipo:t,qtd,hora:new Date().toLocaleString('pt-BR')};
  putRec(rec);cancel();
}
function cancel(){$('step').classList.add('hide');$('qtd').value='';paused=false;cool=Date.now()+2500;try{localStorage.removeItem('rascunho')}catch(e){}}
function codeIn(){const b=BASE[$('code').value.trim()];if(b){$('name').value=b[0];$('un').textContent=b[1];$('warn').textContent=''}saveDraft()}
function saveDraft(){try{localStorage.setItem('rascunho',JSON.stringify({c:$('code').value,n:$('name').value,r:$('ref').value}))}catch(e){}}
function restoreDraft(){try{const d=JSON.parse(localStorage.getItem('rascunho')||'null');if(d&&(d.c||d.n)){paused=true;$('code').value=d.c;$('name').value=d.n;$('ref').value=d.r||'';$('step').classList.remove('hide')}}catch(e){}}
function renderRecent(){
  const r=[...data].reverse().slice(0,5);
  $('recent').innerHTML=`<b>✅ Salvos: ${data.length}</b>`+(r.length?r.map(d=>`<div class="item"><div><b>${esc(d.code)}</b> ${esc(d.name)}<br><span class="tag ${d.tipo=='E'?'e':'d'}">${d.tipo=='E'?'Estoque: '+esc(d.qtd)+' '+esc(d.un||''):'Aplicação direta'}</span></div></div>`).join('')+(data.length>5?'<p style="color:var(--mut);font-size:13px">Veja todos na aba Lista.</p>':''):'<p style="color:var(--mut);font-size:13px;margin:6px 0 0">Nenhum item salvo ainda.</p>');
}
function grab(){
  const v=document.querySelector('#reader video');
  if(!v||!v.videoWidth)return null;
  const k=Math.min(1,1280/v.videoWidth),cv=document.createElement('canvas');
  cv.width=Math.round(v.videoWidth*k);cv.height=Math.round(v.videoHeight*k);
  cv.getContext('2d').drawImage(v,0,0,cv.width,cv.height);return cv;
}
function ocr(){const f=grab();if(!f){alert('Ligue a câmera primeiro.');return}runOcr(f,true)}
let wk=null;
async function runOcr(cv,force){
  const b=$('ocrBtn');b.textContent='Lendo texto...';b.disabled=true;
  try{
    if(!wk)wk=await Tesseract.createWorker('por');
    const t1=(await wk.recognize(cv)).data.text;
    const iv=document.createElement('canvas');iv.width=cv.width;iv.height=cv.height;
    const x=iv.getContext('2d');x.drawImage(cv,0,0);
    const im=x.getImageData(0,0,iv.width,iv.height),dd=im.data;
    for(let i=0;i<dd.length;i+=4){const g=255-(dd[i]*.3+dd[i+1]*.59+dd[i+2]*.11);dd[i]=dd[i+1]=dd[i+2]=g}
    x.putImageData(im,0,0);
    const t2=(await wk.recognize(iv)).data.text;
    const re=/([A-Za-zÀ-ú]{2,})\s*[-–—_~]\s*(\d{5,})\s*[-–—_~]\s*(\d{1,4})/;
    let ref='',cod='';
    for(const l of (t1+'\n'+t2).split('\n')){const m=l.trim().match(re);if(m){ref=m[1]+' - '+m[2]+' - '+m[3];cod=m[2];break}}
    let name='',best=0;
    for(const l of t1.split('\n').map(s=>s.trim())){
      const nl=(l.match(/[A-Za-zÀ-ú]/g)||[]).length,nn=l.replace(/\s/g,'').length,up=(l.match(/[A-ZÀ-Ú]/g)||[]).length;
      if(nl>=5&&nl/nn>=.85&&up/nl>=.8&&!re.test(l)&&nl>best){best=nl;name=l}
    }
    if(ref&&(force||!$('ref').value))$('ref').value=ref;
    if(cod&&!$('code').value.trim())$('code').value=cod;
    if(name&&(force||!$('name').value.trim()))$('name').value=name;
    const cc=$('code').value.trim();
    $('warn').textContent=(cod&&cc&&cod!==cc)?'⚠️ A faixa preta indica '+cod+', mas o código lido foi '+cc+'. Confira.':'';
    saveDraft();
    if(force&&!name&&!ref)alert('Não consegui ler o texto. Chegue mais perto, melhore a luz ou digite.');
  }catch(e){if(force)alert('Erro ao ler o texto. Digite manualmente.')}
  b.textContent='📷 Ler texto da plaquinha';b.disabled=false;
}
function renderList(){
  $('list').innerHTML=data.length?[...data].reverse().map(d=>{const i=data.indexOf(d);return `<div class="item"><div><small style="color:var(--mut)">#${i+1}</small> <b>${esc(d.code)}</b><br>${esc(d.name)||'<i>sem nome</i>'}${d.by?'<br><small style="color:var(--mut)">'+esc(d.by)+'</small>':''}<br>${d.ref?'<small>'+esc(d.ref)+'</small><br>':''}<span class="tag ${d.tipo=='E'?'e':'d'}">${d.tipo=='E'?'Estoque: '+esc(d.qtd)+' '+esc(d.un||''):'Aplicação direta'}</span></div><button onclick="del(${i})" style="border:0;background:none;font-size:20px">🗑️</button></div>`}).join(''):'Nenhum item lido ainda.';
}
function del(i){if(confirm('Remover este item?')){const c=data[i].code;if(cloud)col.doc(encodeURIComponent(c)).delete().catch(e=>alert('Erro ao remover: '+e.message));else{data.splice(i,1);persist();renderList()}}}
function filtActive(){return ['fd1','fd2','fc1','fc2'].some(i=>$(i).value.trim())}
function fHoje(){$('fd1').value=$('fd2').value=dkey(new Date());renderRep()}
function fClear(){['fd1','fd2','fc1','fc2'].forEach(i=>$(i).value='');renderRep()}
function rlist(){
  const d1=$('fd1').value,d2=$('fd2').value,c1=$('fc1').value.trim(),c2=$('fc2').value.trim(),isn=c=>/^\d+$/.test(c);
  let L=data.filter((x,ix)=>{
    if(d1||d2){const d=pDate(x.hora);if(!d)return false;const k=dkey(d);if(d1&&k<d1)return false;if(d2&&k>d2)return false}
    if(c1||c2){const n=ix+1;if(c1&&n<Number(c1))return false;if(c2&&n>Number(c2))return false}
    return true;
  });
  if($('fsort').value=='c')L=[...L].sort((a,b)=>String(a.code).localeCompare(String(b.code),undefined,{numeric:true}));
  return L;
}
function renderRep(){
  const L=rlist(),e=L.filter(d=>d.tipo=='E').length,f=k=>k.split('-').reverse().join('/'),desc=[];
  const d1=$('fd1').value,d2=$('fd2').value,c1=$('fc1').value.trim(),c2=$('fc2').value.trim();
  if(d1||d2)desc.push('Dia: '+(d1?f(d1):'início')+' a '+(d2?f(d2):'hoje'));
  if(c1||c2)desc.push('Itens nº: '+(c1||'1')+' a '+(c2||data.length));
  const th='<tr><th>#</th><th>Código</th><th>Nome</th><th>Referência</th><th>Tipo</th><th>Qtd. física</th><th>Hora</th><th>Contado por</th></tr>';
  const row=x=>`<tr><td>${data.indexOf(x)+1}</td><td>${esc(x.code)}</td><td>${esc(x.name)}</td><td>${esc(x.ref||'')}</td><td>${x.tipo=='E'?'Estoque':'Aplicação direta'}</td><td>${x.tipo=='E'?esc(x.qtd)+' '+esc(x.un||''):'-'}</td><td>${esc(x.hora)}</td><td>${esc(x.by||'')}</td></tr>`;
  let body;
  if($('fgrp').checked){
    const g={};L.forEach(x=>{const d=pDate(x.hora),k=d?dkey(d):'sem-data';(g[k]=g[k]||[]).push(x)});
    body=Object.keys(g).sort().map(k=>`<h3 style="margin:14px 0 6px">${k=='sem-data'?'Sem data':'Dia '+f(k)} — ${g[k].length} itens</h3><div class="wrap"><table>${th}${g[k].map(row).join('')}</table></div>`).join('');
  }else body=`<div class="wrap"><table>${th}${L.map(row).join('')}</table></div>`;
  $('rep').innerHTML=`<h2 style="margin-top:0">Relatório de contagem de estoque</h2><p>Gerado em: ${new Date().toLocaleString('pt-BR')}<br>${desc.length?'Filtro: '+desc.join(' | ')+'<br>':''}Itens no relatório: <b>${L.length}</b> de ${data.length} — Estoque: <b>${e}</b> — Aplicação direta: <b>${L.length-e}</b></p>`+(L.length?body:'<p>Nenhum item com esse filtro.</p>');
  $('csvb').textContent=filtActive()?'Baixar CSV (filtrado)':'Baixar CSV';
}
function csv(){
  const q=s=>'"'+String(s).replace(/"/g,'""')+'"',L=rlist();
  const t='\ufeff'+['Código;Nome;Referência;Tipo;Quantidade;Unidade;Hora;Contado por',...L.map(x=>[q(x.code),q(x.name),q(x.ref||''),x.tipo=='E'?'Estoque':'Aplicação direta',x.tipo=='E'?x.qtd:'',x.un||'',q(x.hora),q(x.by||'')].join(';'))].join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download='contagem-estoque'+(filtActive()?'-filtrado':'')+'.csv';a.click();
}
async function clearAll(){
  if(cloud){
    if((prompt('Isso apaga a contagem de TODOS os celulares. Baixe o CSV antes. Para confirmar, digite LIMPAR:')||'').trim().toUpperCase()!=='LIMPAR')return;
    try{const sn=await col.get(),ds=sn.docs;for(let i=0;i<ds.length;i+=400){const b=db.batch();ds.slice(i,i+400).forEach(d=>b.delete(d.ref));await b.commit()}}catch(e){alert('Erro ao limpar: '+e.message)}
    return;
  }
  if(confirm('Apagar TODA a contagem deste celular? Baixe o CSV antes: depois você pode importá-lo de volta.')){data=[];persist();renderRep()}
}

async function stopInv(){if(cam){try{await cam.stop()}catch(e){}try{cam.clear()}catch(e){}cam=null;$('camBtn').classList.remove('hide')}}
/* ===== Importar CSV ===== */
function imp(el){
  const file=el.files[0];if(!file)return;
  const rd=new FileReader();
  rd.onload=()=>{
    const rows=parseCSV(String(rd.result));
    const norm=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    const h=(rows[0]||[]).map(norm),fi=re=>h.findIndex(x=>re.test(x));
    const ic=fi(/^c.{1,2}digo$/),inm=fi(/^nome/),ir=fi(/^refer/),it=fi(/^tipo/),iq=fi(/^quantidade/),iu=fi(/^unidade/),ih=fi(/^hora/),ib=fi(/^contado/);
    if(rows.length<2||ic<0){alert('Não reconheci o arquivo. Use um CSV exportado por este app.');el.value='';return}
    const g=(r,i)=>i>=0?String(r[i]||'').trim():'';
    const recs=rows.slice(1).map(r=>{
      const code=g(r,ic);if(!code)return null;
      const tipo=norm(g(r,it)).startsWith('estoque')?'E':'D';
      return{code,name:g(r,inm),ref:g(r,ir),un:g(r,iu)||(BASE[code]||[])[1]||'',tipo,qtd:tipo=='E'?g(r,iq):'',hora:g(r,ih),by:g(r,ib)};
    }).filter(Boolean);
    if(!recs.length){alert('Nenhum item encontrado no arquivo.');el.value='';return}
    if(!confirm('Importar '+recs.length+' itens? Eles serão somados à lista atual ('+data.length+' itens). Códigos repetidos serão substituídos pelos do arquivo.')){el.value='';return}
    importRecs(recs).then(()=>{renderRep();alert(recs.length+' itens importados.')}).catch(x=>alert('Erro ao importar: '+x.message));
    el.value='';
  };
  rd.readAsText(file,'utf-8');
}
