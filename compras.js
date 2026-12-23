/* ============================================================
   ABA: REQUISIÇÕES DE COMPRA
   Lista de peças a comprar (câmera, urgente, relatório, PDF, CSV).
   Mexa aqui quando for: as requisições de compra
   ============================================================ */

/* --- Tela (HTML) --- */
$('mBuy').innerHTML=`

<nav class="noprint"><button id="bt1" class="on" onclick="btab(1)">Ler</button><button id="bt2" onclick="btab(2)">Lista</button><button id="bt3" onclick="btab(3)">Relatório</button></nav>
<main>
  <div class="hero noprint"><div><small>🛒 Requisição de compra</small><h2 id="bHeroN">0 itens</h2><div id="bChips"></div></div><div style="text-align:right"><small>Solicitante</small><div id="bWho" style="font-weight:700"></div><small id="bDate"></small></div></div>
  <section id="bv1">
    <div class="card">
      <div id="breader" style="width:100%;border-radius:10px;overflow:hidden;background:#000;min-height:200px"></div>
      <div id="bst" style="text-align:center;font-weight:700;color:var(--pri);min-height:22px;margin-top:6px"></div>
      <div class="row noprint"><button class="b" id="bcamBtn" onclick="SB.start()">Ligar câmera</button><button class="b gr" onclick="SB.manual()">Digitar código</button></div>
      <p class="mut" style="margin:8px 0 0">Aponte para o código (QR ou barras). A peça é preenchida sozinha e você só informa quanto comprar.</p>
    </div>
    <div class="card hide" id="bStep">
      <label>Código</label><input id="bcode" inputmode="numeric" oninput="bCodeIn()">
      <div id="bwarn" style="color:var(--warn);font-size:13px;font-weight:700;margin-top:4px"></div>
      <label>Nome da peça</label><input id="bname">
      <div class="info hide" id="binfo"></div>
      <label>Quantidade a comprar <b id="bun"></b></label>
      <div class="stp"><button onclick="bStep(-1)">−</button><input id="bqtd" type="number" step="any" inputmode="decimal" min="0" placeholder="0"><button onclick="bStep(1)">+</button></div>
      <div class="qk"><button onclick="bStep(5)">+5</button><button onclick="bStep(10)">+10</button><button onclick="bStep(50)">+50</button><button onclick="$('bqtd').value=''">Zerar</button></div>
      <label class="chk"><input type="checkbox" id="burg"> 🔴 Urgente</label>
      <label>Observação (fornecedor, aplicação...)</label><input id="bobs">
      <div class="row" style="margin-top:14px"><button class="b gr" onclick="bCancel()">Cancelar</button><button class="b ok" onclick="bSave()">Salvar</button></div>
    </div>
    <div class="card" id="brecent"></div>
  </section>
  <section id="bv2" class="hide"><div class="card"><input id="bsearch" placeholder="🔎 Buscar por código ou nome" oninput="renderBL()"><div id="blist" style="margin-top:10px"></div></div></section>
  <section id="bv3" class="hide">
    <div class="card noprint"><b>Filtrar relatório</b>
      <div class="row"><div><label>Dia: de</label><input type="date" id="bfd1" onchange="renderBRep()"></div><div><label>até</label><input type="date" id="bfd2" onchange="renderBRep()"></div></div>
      <div class="row" style="margin-top:8px"><button class="opt" onclick="bHoje()">Só hoje</button><button class="opt" onclick="bClear()">Limpar filtros</button></div>
      <div class="row"><div><label>Item nº: de</label><input id="bfc1" inputmode="numeric" oninput="renderBRep()"></div><div><label>até</label><input id="bfc2" inputmode="numeric" oninput="renderBRep()"></div></div>
      <label>Ordenar por</label><select id="bfsort" onchange="renderBRep()"><option value="o">Ordem de leitura</option><option value="c">Código</option></select>
      <label class="chk"><input type="checkbox" id="bfgrp" onchange="renderBRep()"> Separar por dia</label>
      <label class="chk"><input type="checkbox" id="bfu" onchange="renderBRep()"> Somente urgentes</label>
    </div>
    <div class="card" id="brep"></div>
    <div class="row noprint"><button class="b" onclick="print()">Imprimir / PDF</button><button class="b ok" id="bcsvb" onclick="bcsv()">Baixar CSV</button></div>
    <div class="row noprint"><button class="b gr" onclick="$('bimpf').click()">⬆️ Importar CSV</button><button class="b warn" onclick="bClearAll()">🗑️ Limpar lista</button></div>
    <input type="file" id="bimpf" accept=".csv,text/csv,text/plain" class="hide" onchange="bimp(this)">
  </section>
</main>
`;

/* --- Funcionamento (JS) --- */
/* ===== Requisições de compra ===== */
let B=[];try{B=JSON.parse(localStorage.getItem('compras')||'[]')}catch(e){}
const saveB=()=>{try{localStorage.setItem('compras',JSON.stringify(B))}catch(e){}};
const fq=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:3});
function fillBuyMeta(){$('bWho').textContent=curUser()||'—';$('bDate').textContent=new Date().toLocaleDateString('pt-BR')}
const SB={cam:null,seen:'',hits:0,since:0,last:0,cool:0,paused:false,
  async start(){
    if(this.cam)return;
    try{
      this.cam=new Html5Qrcode('breader',{experimentalFeatures:{useBarCodeDetectorIfSupported:true},verbose:false});
      await this.cam.start({facingMode:'environment'},{fps:15,
        qrbox:(w,h)=>({width:Math.floor(w*0.9),height:Math.floor(Math.min(h*0.6,w*0.5))}),
        videoConstraints:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}},t=>this.scan(t),()=>{});
      $('bcamBtn').classList.add('hide');
    }catch(e){this.cam=null;alert('Não foi possível abrir a câmera. Verifique a permissão e se o site está em HTTPS.')}
  },
  async stop(){if(this.cam){try{await this.cam.stop()}catch(e){}try{this.cam.clear()}catch(e){}this.cam=null;$('bcamBtn').classList.remove('hide')}},
  scan(text){
    const now=Date.now();if(this.paused||now<this.cool)return;
    const t=text.trim();
    if(t===this.seen&&now-this.last<1500)this.hits++;else{this.seen=t;this.hits=1;this.since=now}
    this.last=now;$('bst').textContent='Confirmando leitura...';
    if(this.hits<4||now-this.since<900)return;
    this.seen='';this.hits=0;$('bst').textContent='';this.paused=true;
    if(navigator.vibrate)navigator.vibrate(100);
    bOpen(t.split(/[\n;|]/)[0].trim());
  },
  manual(){this.paused=true;bOpen('')}
};
function btab(n){[1,2,3].forEach(i=>{$('bv'+i).classList.toggle('hide',i!=n);$('bt'+i).classList.toggle('on',i==n)});if(n==2)renderBL();if(n==3)renderBRep()}
function bInfo(){
  const c=$('bcode').value.trim(),d=data.find(x=>x.code===c),el=$('binfo');
  el.innerHTML=!c?'':d?(d.tipo=='E'?'📦 Contado no inventário: <b>'+esc(d.qtd)+' '+esc(d.un||'')+'</b>':'🔧 Aplicação direta (sem estoque)'):'📦 Ainda não contado no inventário';
  el.classList.toggle('hide',!c);
}
function bOpen(c){
  const ex=c?B.find(x=>x.code===c):null,b=BASE[c];
  $('bcode').value=c;$('bname').value=b?b[0]:(ex?ex.name:'');$('bun').textContent=b?b[1]:(ex?ex.un:'');
  $('bqtd').value=ex?ex.q:'';$('burg').checked=!!(ex&&ex.urg);$('bobs').value=ex?ex.obs||'':'';
  $('bwarn').textContent=ex?'⚠️ Já está na lista ('+fq(ex.q)+'). Salvar vai substituir a quantidade.':(c&&!b?'⚠️ Código não encontrado na planilha. Digite o nome.':'');
  bInfo();$('bStep').classList.remove('hide');$('bStep').scrollIntoView({behavior:'smooth'});
  $(b||ex?'bqtd':(c?'bname':'bcode')).focus();
}
function bCodeIn(){
  const c=$('bcode').value.trim(),b=BASE[c];
  if(b){$('bname').value=b[0];$('bun').textContent=b[1];$('bwarn').textContent=''}else $('bun').textContent='';
  bInfo();
}
function bStep(n){const v=num($('bqtd').value||'0')||0;$('bqtd').value=Math.max(0,Math.round((v+n)*1000)/1000)}
function bCancel(){$('bStep').classList.add('hide');SB.paused=false;SB.cool=Date.now()+2500}
function bSave(){
  const code=$('bcode').value.trim(),name=$('bname').value.trim(),q=num($('bqtd').value);
  if(!code)return alert('Informe o código.');
  if(!(q>0))return alert('Informe a quantidade a comprar.');
  const rec={code,name:name||code,un:(BASE[code]||[])[1]||'',q,urg:$('burg').checked,obs:$('bobs').value.trim(),hora:new Date().toLocaleString('pt-BR'),by:curUser()};
  const i=B.findIndex(x=>x.code===code);
  if(i>=0)B[i]=rec;else B.push(rec);
  saveB();bCancel();renderB();
  $('bst').textContent='✅ '+rec.name+' — '+fq(q)+' '+rec.un;setTimeout(()=>{$('bst').textContent=''},2500);
}
function bEditI(i){btab(1);bOpen(B[i].code)}
function bDel(i){if(confirm('Remover este item?')){B.splice(i,1);saveB();renderB()}}
const bItem=x=>{const i=B.indexOf(x);return `<div class="bi${x.urg?' urg':''}"><div class="bn">${i+1}</div><div class="bm"><b>${esc(x.code)}</b> ${esc(x.name)}${x.urg?' <span class="tag u">URGENTE</span>':''}${x.obs?'<br><small class="mut">'+esc(x.obs)+'</small>':''}<br><small class="mut">${esc(x.hora)}${x.by?' · '+esc(String(x.by).split('@')[0]):''}</small></div><div class="bq"><b>${fq(x.q)}</b><small>${esc(x.un)}</small><br><button onclick="bEditI(${i})" aria-label="Editar">✏️</button><button onclick="bDel(${i})" aria-label="Remover">🗑️</button></div></div>`};
function renderB(){
  const u=B.filter(x=>x.urg).length;
  $('bHeroN').textContent=B.length+(B.length==1?' item':' itens');
  $('bChips').innerHTML=`<span class="chip">${B.length} para comprar</span>`+(u?`<span class="chip warn">🔴 ${u} urgente${u>1?'s':''}</span>`:'');
  const r=[...B].reverse().slice(0,5);
  $('brecent').innerHTML=`<b>🛒 Na requisição: ${B.length}</b>`+(r.length?'<div style="margin-top:8px">'+r.map(bItem).join('')+'</div>':'<p class="mut" style="margin:6px 0 0">Nenhum item ainda. Leia um código para começar.</p>');
  if(!$('bv2').classList.contains('hide'))renderBL();
  if(!$('bv3').classList.contains('hide'))renderBRep();
}
function renderBL(){
  const s=$('bsearch').value.trim().toLowerCase(),L=[...B].reverse().filter(x=>!s||(x.code+' '+x.name).toLowerCase().includes(s));
  $('blist').innerHTML=L.length?L.map(bItem).join(''):'<p class="mut" style="margin:0">Nenhum item.</p>';
}
const bFiltActive=()=>['bfd1','bfd2','bfc1','bfc2'].some(i=>$(i).value.trim())||$('bfu').checked;
function bHoje(){$('bfd1').value=$('bfd2').value=dkey(new Date());renderBRep()}
function bClear(){['bfd1','bfd2','bfc1','bfc2'].forEach(i=>$(i).value='');$('bfu').checked=false;renderBRep()}
function blist(){
  const d1=$('bfd1').value,d2=$('bfd2').value,c1=$('bfc1').value.trim(),c2=$('bfc2').value.trim(),uo=$('bfu').checked;
  let L=B.filter((x,ix)=>{
    if(d1||d2){const d=pDate(x.hora);if(!d)return false;const k=dkey(d);if(d1&&k<d1)return false;if(d2&&k>d2)return false}
    if(c1&&ix+1<Number(c1))return false;if(c2&&ix+1>Number(c2))return false;
    return !uo||x.urg;
  });
  if($('bfsort').value=='c')L=[...L].sort((a,b)=>String(a.code).localeCompare(String(b.code),undefined,{numeric:true}));
  return L;
}
function renderBRep(){
  const L=blist(),u=L.filter(x=>x.urg).length,f=k=>k.split('-').reverse().join('/'),desc=[];
  const d1=$('bfd1').value,d2=$('bfd2').value,c1=$('bfc1').value.trim(),c2=$('bfc2').value.trim();
  if(d1||d2)desc.push('Dia: '+(d1?f(d1):'início')+' a '+(d2?f(d2):'hoje'));
  if(c1||c2)desc.push('Itens nº: '+(c1||'1')+' a '+(c2||B.length));
  if($('bfu').checked)desc.push('Somente urgentes');
  const th='<tr><th>#</th><th>Código</th><th>Nome</th><th>Qtd. a comprar</th><th>Urgente</th><th>Obs.</th><th>Hora</th><th>Solicitante</th></tr>';
  const row=x=>`<tr><td>${B.indexOf(x)+1}</td><td>${esc(x.code)}</td><td>${esc(x.name)}</td><td><b>${fq(x.q)}</b> ${esc(x.un||'')}</td><td>${x.urg?'🔴 Sim':'-'}</td><td>${esc(x.obs||'')}</td><td>${esc(x.hora)}</td><td>${esc(x.by||'')}</td></tr>`;
  let body;
  if($('bfgrp').checked){
    const g={};L.forEach(x=>{const d=pDate(x.hora),k=d?dkey(d):'sem-data';(g[k]=g[k]||[]).push(x)});
    body=Object.keys(g).sort().map(k=>`<h3 style="margin:14px 0 6px">${k=='sem-data'?'Sem data':'Dia '+f(k)} — ${g[k].length} itens</h3><div class="wrap"><table>${th}${g[k].map(row).join('')}</table></div>`).join('');
  }else body=`<div class="wrap"><table>${th}${L.map(row).join('')}</table></div>`;
  $('brep').innerHTML=`<h2 style="margin-top:0">Requisição de compra</h2><p>Gerado em: ${new Date().toLocaleString('pt-BR')}<br>Solicitante: ${esc(curUser()||'-')}<br>${desc.length?'Filtro: '+desc.join(' | ')+'<br>':''}Itens no relatório: <b>${L.length}</b> de ${B.length} — Urgentes: <b>${u}</b></p>`+(L.length?body:'<p>Nenhum item com esse filtro.</p>');
  $('bcsvb').textContent=bFiltActive()?'Baixar CSV (filtrado)':'Baixar CSV';
}
function bcsv(){
  const q=s=>'"'+String(s).replace(/"/g,'""')+'"',L=blist();
  const t='\ufeff'+['Código;Nome;Unidade;Quantidade a comprar;Urgente;Observação;Hora;Solicitante',...L.map(x=>[q(x.code),q(x.name),x.un||'',String(x.q).replace('.',','),x.urg?'Sim':'Não',q(x.obs||''),q(x.hora),q(x.by||'')].join(';'))].join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download='requisicao-compra'+(bFiltActive()?'-filtrada':'')+'.csv';a.click();
}
function bimp(el){
  const file=el.files[0];if(!file)return;
  const rd=new FileReader();
  rd.onload=()=>{
    const rows=parseCSV(String(rd.result)),norm=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    const h=(rows[0]||[]).map(norm),fi=re=>h.findIndex(x=>re.test(x));
    const ic=fi(/^c.{1,2}digo$/),inm=fi(/^nome/),iu=fi(/^unidade/),iq=fi(/^quantidade/),ig=fi(/^urgente/),io=fi(/^observ/),ih=fi(/^hora/),ib=fi(/^solicit/);
    if(rows.length<2||ic<0||iq<0){alert('Não reconheci o arquivo. Use um CSV exportado desta aba.');el.value='';return}
    const g=(r,i)=>i>=0?String(r[i]||'').trim():'';
    const recs=rows.slice(1).map(r=>{
      const code=g(r,ic),q=num(g(r,iq)||'0');if(!code||!(q>0))return null;
      return{code,name:g(r,inm)||(BASE[code]||[])[0]||code,un:g(r,iu)||(BASE[code]||[])[1]||'',q,urg:/^(sim|s|1|true)$/.test(norm(g(r,ig))),obs:g(r,io),hora:g(r,ih),by:g(r,ib)||'importado'};
    }).filter(Boolean);
    if(!recs.length){alert('Nenhum item encontrado no arquivo.');el.value='';return}
    if(!confirm('Importar '+recs.length+' itens? Serão somados à lista atual ('+B.length+' itens). Códigos repetidos serão substituídos pelos do arquivo.')){el.value='';return}
    recs.forEach(r=>{const i=B.findIndex(x=>x.code===r.code);if(i>=0)B[i]=r;else B.push(r)});
    saveB();renderB();renderBRep();alert(recs.length+' itens importados.');el.value='';
  };
  rd.readAsText(file,'utf-8');
}
function bClearAll(){if(confirm('Apagar TODA a lista de compras? Baixe o CSV antes: depois você pode importá-lo de volta.')){B=[];saveB();renderB();renderBRep()}}
renderB();

