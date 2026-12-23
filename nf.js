/* ============================================================
   ABA: LANÇAMENTO DE NF
   Lê fotos de notas fiscais, monta a lista e gera relatório/PDF/WhatsApp.
   Mexa aqui quando for: o lançamento de notas fiscais
   ============================================================ */

/* --- Tela (HTML) --- */
$('mNF').innerHTML=`
<main>
  <div class="hero noprint"><div><small>🧾 Lançamento de NF</small><h2 id="nHeroN">0 notas</h2><div id="nChips"></div></div></div>
  <div class="card"><b>1. Fotos das notas</b>
    <p class="mut" style="margin:6px 0 0">Cada foto é uma nota. Envie quantas quiser: o app lê uma por uma e monta a lista, nota por nota.</p>
    <div class="row"><button class="b" onclick="$('nfile').click()">📷 Tirar foto</button><button class="b gr" onclick="$('nfile2').click()">🖼️ Galeria (várias)</button></div>
    <input type="file" id="nfile" accept="image/*" capture="environment" class="hide" onchange="nfPhoto(this)">
    <input type="file" id="nfile2" accept="image/*" multiple class="hide" onchange="nfPhoto(this)">
    <div id="nprog" class="hide" style="height:10px;background:var(--bg);border-radius:6px;overflow:hidden;margin-top:12px"><div id="nbar" style="height:100%;width:0;background:var(--ok);transition:width .3s"></div></div>
    <div id="nst" style="text-align:center;font-weight:700;color:var(--pri);min-height:22px;margin-top:8px"></div>
  </div>
  <div id="nlist"></div>
  <div class="card"><b>2. Enviar relatório</b>
    <label>WhatsApp de quem lança as notas (DDD + número)</label><input id="nwpp" inputmode="tel" placeholder="41 99999-9999" oninput="try{localStorage.setItem('wppNF',this.value)}catch(e){}">
    <label class="chk"><input type="checkbox" id="nfoto" checked> Anexar as fotos no PDF</label>
  </div>
  <div class="row"><button class="b ok" onclick="nfWpp()">💬 Enviar no WhatsApp</button></div>
  <div class="row"><button class="b" onclick="nfSavePdf()">📄 Gerar PDF</button><button class="b ok" onclick="nfShare()">📤 Compartilhar</button></div>
  <div class="row"><button class="b gr" onclick="nfCsv()">Baixar CSV</button><button class="b warn" onclick="nfClear()">🗑️ Limpar lista</button></div>
</main>
`;

/* --- Funcionamento (JS) --- */
/* ===== Lançamento de NF (várias notas) ===== */
const NFK=[['doc','Documento (nº da nota)'],['ser','Série'],['data','Data de emissão'],['forn','Fornecedor'],['end','Endereço'],['cid','Cidade'],['tel','Telefone'],['conf','Nº da conferência']];
const NFREQ=['doc','ser','data','forn','conf'];
let NFL=[],nfBusy=false;
try{NFL=JSON.parse(localStorage.getItem('nfl')||'[]')}catch(e){}
const nfSave=()=>{try{localStorage.setItem('nfl',JSON.stringify(NFL.map(({foto,...r})=>r)))}catch(e){}};
const nfMiss=r=>NFREQ.filter(k=>!String(r[k]||'').trim());
const nfDup=r=>!!r.doc&&NFL.some(x=>x!==r&&x.doc===r.doc&&x.ser===r.ser);
const dBR=v=>v?v.split('-').reverse().join('/'):'';
const nfTitle=(r,i)=>'#'+(i+1)+' · NF '+esc(r.doc||'?')+(r.ser?' / Série '+esc(r.ser):'');
const nfTag=r=>{const m=nfMiss(r).length;return `<span class="tag" style="background:${m?'var(--warn)':'var(--ok)'}">${m?'⚠️ '+m+' faltando':'✅ OK'}</span>`+(nfDup(r)?'<br><span class="tag u">repetida</span>':'')};
function fillNF(){
  let w=wpp;try{const x=localStorage.getItem('wppNF');if(x!==null)w=x}catch(e){}
  $('nwpp').value=w;renderNF();
}
function nfLoad(f){return new Promise((res,rej)=>{
  const im=new Image(),u=URL.createObjectURL(f);
  im.onload=()=>{const k=Math.min(1,1600/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);res(cv)};
  im.onerror=rej;im.src=u;
})}
function nfParse(t){
  const L=t.split('\n').map(s=>s.trim()).filter(Boolean),m=re=>{const r=t.match(re);return r?r[1].trim():''},DT=/(\d{2})[\/.\-](\d{2})[\/.\-](\d{4})/,r={};
  r.doc=(m(/(?:documento|nf-?e?|nota\s*fiscal)[^\d\n]{0,25}(\d[\d.]{2,12})/i)||m(/\bN[ºo°]\.?\s*[:\-]?\s*(\d[\d.]{2,12})/i)).replace(/\./g,'').replace(/^0+(?=\d)/,'');
  r.ser=m(/s[eé]rie\s*[:.\-]?\s*(\d{1,3})/i);
  const dl=L.find(l=>/emiss/i.test(l)&&DT.test(l))||L.find(l=>DT.test(l)),x=dl&&dl.match(DT);
  r.data=x&&+x[2]<=12&&+x[1]<=31?x[3]+'-'+x[2]+'-'+x[1]:'';
  let fo=m(/(?:recebemos de|raz[aã]o social|emitente|fornecedor)\s*[:\-]?\s*([^\n]{6,80})/i);
  if(!fo)fo=L.find(l=>/\b(ltda|s\.?\s?\/?a\.?|eireli|epp)\b/i.test(l)&&(l.match(/[A-Za-zÀ-ú]/g)||[]).length>=8)||'';
  r.forn=fo.replace(/\s+(CNPJ|CPF|OS PRODUTOS).*$/i,'').trim();
  r.end=m(/endere[cç]o\s*[:\-]?\s*([^\n]{6,80})/i)||L.find(l=>/^(rua|r\.|av\.?|avenida|rod\.?|rodovia|estrada|travessa|alameda)\b/i.test(l))||'';
  r.cid=m(/(?:munic[ií]pio|cidade)\s*[:\-]?\s*([A-Za-zÀ-ú' ]{3,40})/i)||m(/([A-Za-zÀ-ú' ]{3,30})\s*[-\/]\s*(?:AC|AL|AM|AP|BA|CE|DF|ES|GO|MA|MG|MS|MT|PA|PB|PE|PI|PR|RJ|RN|RO|RR|RS|SC|SE|SP|TO)\b/);
  const d=m(/(?:fone|tel)[^\d\n]{0,12}(\(?\d{2}\)?[\s.\-]?\d{4,5}[\s.\-]?\d{4})/i).replace(/\D/g,'').slice(-11);
  r.tel=d.length<10?'':'('+d.slice(0,2)+') '+d.slice(2,d.length-4)+'-'+d.slice(-4);
  r.conf=m(/confer[eê]ncia\s*(?:n[ºo°.]*)?\s*[:\-]?\s*(\d{3,})/i);
  return r;
}
async function nfPhoto(el){
  const fs=[...el.files];el.value='';if(!fs.length||nfBusy)return;
  nfBusy=true;const st=$('nst'),bar=$('nbar');$('nprog').classList.remove('hide');bar.style.width='0';
  try{if(!wk)wk=await Tesseract.createWorker('por')}catch(e){st.textContent='Não foi possível carregar a leitura. Verifique a internet.';nfBusy=false;return}
  let fail=0;
  for(let n=0;n<fs.length;n++){
    st.textContent='Lendo nota '+(n+1)+' de '+fs.length+'...';bar.style.width=(n/fs.length*100)+'%';
    try{const cv=await nfLoad(fs[n]),r=nfParse((await wk.recognize(cv)).data.text);r.foto=cv.toDataURL('image/jpeg',.6);r.o=false;NFL.push(r);nfSave();renderNF()}catch(e){fail++}
  }
  bar.style.width='100%';
  st.textContent=(fs.length-fail)+' nota(s) lida(s)'+(fail?', '+fail+' com erro':'')+'. Confira as marcadas com ⚠️.';
  setTimeout(()=>$('nprog').classList.add('hide'),800);nfBusy=false;
}
function nfHero(){
  const inc=NFL.filter(r=>nfMiss(r).length).length;
  $('nHeroN').textContent=NFL.length+(NFL.length==1?' nota':' notas');
  $('nChips').innerHTML=`<span class="chip">✅ ${NFL.length-inc} completas</span>`+(inc?`<span class="chip warn">⚠️ ${inc} para conferir</span>`:'');
}
function renderNF(){
  nfHero();
  $('nlist').innerHTML=NFL.map((r,i)=>`<details class="card" ${r.o?'open':''} ontoggle="NFL[${i}].o=this.open"><summary style="display:flex;gap:10px;align-items:center;cursor:pointer;list-style:none">${r.foto?`<img src="${r.foto}" alt="" style="height:52px;width:52px;object-fit:cover;border-radius:8px;border:1px solid var(--bd)">`:''}<div class="bm"><b id="nt${i}">${nfTitle(r,i)}</b><br><small class="mut" id="ns${i}">${esc(r.forn||'Fornecedor não lido')}</small></div><div style="text-align:right" id="nx${i}">${nfTag(r)}</div></summary><div style="margin-top:10px">${NFK.map(([k,l])=>`<label>${l}</label><input ${k=='data'?'type="date"':''} value="${esc(r[k]||'')}" oninput="${k=='tel'?'telIn(this);':''}nfSet(${i},'${k}',this.value)">`).join('')}<div class="row" style="margin-top:12px"><button class="b gr" onclick="nfDel(${i})">🗑️ Remover nota</button></div></div></details>`).join('')||'<div class="card mut">Nenhuma nota ainda. Envie as fotos acima.</div>';
}
function nfSet(i,k,v){
  const r=NFL[i];r[k]=v;nfSave();nfHero();
  $('nt'+i).innerHTML=nfTitle(r,i);$('ns'+i).textContent=r.forn||'Fornecedor não lido';$('nx'+i).innerHTML=nfTag(r);
}
function nfDel(i){if(confirm('Remover esta nota da lista?')){NFL.splice(i,1);nfSave();renderNF()}}
function nfClear(){if(confirm('Apagar TODAS as notas da lista?')){NFL=[];nfSave();renderNF();$('nst').textContent=''}}
function nfCheck(){
  if(!NFL.length)return alert('Adicione pelo menos uma nota.'),false;
  const inc=NFL.filter(r=>nfMiss(r).length).length;
  return !inc||confirm(inc+' nota(s) com campos obrigatórios faltando (documento, série, emissão, fornecedor ou conferência). Continuar mesmo assim?');
}
function nfPdf(){
  if(!window.jspdf){alert('Não foi possível carregar o gerador de PDF. Verifique a internet.');return null}
  if(!nfCheck())return null;
  const d=new window.jspdf.jsPDF({unit:'mm',format:'a4',orientation:'l'}),M=10,RE=287;let y=16;
  try{d.addImage(LOGO,'PNG',RE-30,8,30,14.4)}catch(e){}
  d.setFont('helvetica','bold');d.setFontSize(15);d.text('NOTAS FISCAIS PARA LANÇAMENTO',M,y);
  d.setFontSize(10);d.setFont('helvetica','normal');y+=6;
  d.text('Gerado em: '+new Date().toLocaleString('pt-BR')+'   |   Solicitante: '+lat(curUser()||'-')+'   |   Total de notas: '+NFL.length,M,y);
  y+=4;d.line(M,y,RE,y);y+=8;
  const C=[['#',8],['NF',22],['Série',12],['Emissão',22],['Fornecedor',55],['Endereço',62],['Cidade',34],['Telefone',30],['Conferência',22]];
  const head=()=>{d.setFillColor(225,230,236);d.rect(M,y-4.5,RE-M,7,'F');d.setFont('helvetica','bold');d.setFontSize(8.5);let x=M+1;C.forEach(([n,w])=>{d.text(n,x,y);x+=w});y+=7;d.setFont('helvetica','normal')};
  head();
  NFL.forEach((r,i)=>{
    const v=[i+1,r.doc,r.ser,dBR(r.data),r.forn,r.end,r.cid,r.tel,r.conf].map((t,k)=>d.splitTextToSize(lat(t||'-'),C[k][1]-2));
    const h=Math.max(...v.map(l=>l.length))*3.8+2.5;
    if(y+h>200){d.addPage('a4','l');y=15;head()}
    let x=M+1;v.forEach((l,k)=>{d.text(l,x,y);x+=C[k][1]});
    y+=h-1;d.setDrawColor(210);d.line(M,y-2.5,RE,y-2.5);d.setDrawColor(0);
  });
  if($('nfoto').checked)NFL.forEach((r,i)=>{if(!r.foto)return;d.addPage('a4','p');
    d.setFont('helvetica','bold');d.setFontSize(11);d.text(lat('Nota #'+(i+1)+' - NF '+(r.doc||'?')+(r.ser?' / Série '+r.ser:'')+' - '+(r.forn||'')),14,14);
    try{const p=d.getImageProperties(r.foto),q=p.height/p.width;let w=182,h=w*q;if(h>262){h=262;w=h/q}d.addImage(r.foto,'JPEG',14,20,w,h)}catch(e){}
  });
  const np=d.getNumberOfPages();
  for(let i=1;i<=np;i++){d.setPage(i);d.setFontSize(8);d.setFont('helvetica','normal');d.text('Página '+i+'/'+np,d.internal.pageSize.getWidth()-10,d.internal.pageSize.getHeight()-5,{align:'right'})}
  return {d,name:'notas-lancamento-'+new Date().toISOString().slice(0,10)+'.pdf'};
}
function nfSavePdf(){const r=nfPdf();if(r)r.d.save(r.name)}
function nfShare(){
  const r=nfPdf();if(!r)return;
  const f=new File([r.d.output('blob')],r.name,{type:'application/pdf'});
  if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],title:'Notas para lançamento'}).catch(()=>{});
  else r.d.save(r.name);
}
function nfWpp(){
  let n=$('nwpp').value.replace(/\D/g,'');
  if(n.length===10||n.length===11)n='55'+n;
  if(n.length<12||n.length>13){alert('Informe o número do WhatsApp com DDD (ex.: 41 99999-9999).');$('nwpp').focus();return}
  const r=nfPdf();if(!r)return;
  const head='*NOTAS PARA LANÇAMENTO* ('+NFL.length+')\nSolicitante: '+(curUser()||'-')+'\n';
  const it=NFL.map((x,i)=>(i+1)+') NF '+(x.doc||'?')+(x.ser?'/'+x.ser:'')+' - '+dBR(x.data)+' - '+(x.forn||'?')+' - Conf. '+(x.conf||'?')).join('\n');
  let msg=head+'\n'+it+'\n\nPDF em anexo.';
  if(encodeURIComponent(msg).length>1800)msg=head+'\n'+NFL.length+' notas. Detalhes no PDF em anexo.';
  r.d.save(r.name);
  const url='https://wa.me/'+n+'?text='+encodeURIComponent(msg);
  if(!window.open(url,'_blank'))location.href=url;
}
function nfCsv(){
  if(!NFL.length)return alert('Adicione pelo menos uma nota.');
  const q=s=>'"'+String(s||'').replace(/"/g,'""')+'"';
  const t='\ufeff'+['Documento;Série;Data de emissão;Fornecedor;Endereço;Cidade;Telefone;Nº da conferência',...NFL.map(r=>[q(r.doc),q(r.ser),dBR(r.data),q(r.forn),q(r.end),q(r.cid),q(r.tel),q(r.conf)].join(';'))].join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download='notas-lancamento.csv';a.click();
}
renderNF();
