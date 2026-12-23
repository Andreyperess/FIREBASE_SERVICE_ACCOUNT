/* ============================================================
   ABA: INVENTÁRIO › COMPARATIVO
   Importa a planilha do sistema e compara contagem x estoque virtual (baixa/entrada e valor).
   Mexa aqui quando for: o comparativo de estoque
   ============================================================ */

/* --- Tela (HTML) --- */
$('v5').innerHTML=`
  <div class="card noprint"><b>📑 Planilha do sistema (estoque virtual)</b>
    <p class="mut" id="vinfo" style="margin:6px 0 0"></p>
    <div class="row"><button class="b" onclick="$('vfile').click()">⬆️ Importar planilha</button><button class="b gr" onclick="vClear()">Remover</button></div>
    <input type="file" id="vfile" accept=".xml,.xlsx,.xls,.csv,.txt,text/xml,text/csv" class="hide" onchange="vimp(this)">
    <p class="mut" style="margin:8px 0 0;font-size:13px">Usa as colunas SALDO EM ESTOQUE e VALOR EM ESTOQUE. Importar de novo substitui a planilha anterior.</p>
  </div>
  <div class="card noprint"><label style="margin-top:0">Mostrar</label><select id="cfil" onchange="renderCmp()"><option value="d">Só com diferença</option><option value="b">Só baixas</option><option value="e">Só entradas</option><option value="t">Todos</option></select></div>
  <div class="card" id="cmp"></div>
  <div class="row noprint"><button class="b" onclick="print()">Imprimir / PDF</button><button class="b ok" onclick="ccsv()">Baixar CSV</button></div>
`;

/* --- Funcionamento (JS) --- */
/* ===== Comparativo: contagem x estoque virtual ===== */
let VIR=null;try{VIR=JSON.parse(localStorage.getItem('virtual')||'null')}catch(e){}
const fm=n=>n==null?'—':Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const cod=c=>String(c==null?'':c).trim().replace(/\.0+$/,'');
function pn(v){
  if(typeof v==='number')return v;
  v=String(v==null?'':v).replace(/R\$|\s/g,'');if(!v)return NaN;
  if(v.includes(','))v=v.replace(/\./g,'').replace(',','.');
  else if(/^-?\d{1,3}(\.\d{3})+$/.test(v))v=v.replace(/\./g,'');
  return parseFloat(v);
}
function loadXLSX(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const x=document.createElement('script');x.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';x.onload=ok;x.onerror=()=>no(new Error('Sem internet para carregar o leitor de planilhas.'));document.head.appendChild(x)})}
function vParse(R){
  const nm=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
  let hr=-1,iS=-1,iV=-1;
  for(let r=0;r<Math.min(R.length,300)&&hr<0;r++){const h=(R[r]||[]).map(nm),a=h.findIndex(x=>/saldo.*estoque/.test(x)),b=h.findIndex(x=>/valor.*estoque/.test(x));if(a>=0&&b>=0){hr=r;iS=a;iV=b}}
  if(hr<0)return null;
  const H=R[hr].map(nm),body=R.slice(hr+1),cols=Math.max(H.length,...body.slice(0,300).map(r=>r.length));
  let best=-1,bc=0;
  for(let c=0;c<cols;c++){if(c==iS||c==iV)continue;let k=0;for(const r of body.slice(0,500))if(BASE[cod(r[c])])k++;if(k>bc){bc=k;best=c}}
  if(bc<3)best=H.findIndex(x=>/^(codigo|cod\b|cod\.|produto|item|material)/.test(x));
  if(best<0)return null;
  const out={};
  for(const r of body){const c=cod(r[best]),s=pn(r[iS]),v=pn(r[iV]);if(!c||isNaN(s))continue;const o=out[c]||(out[c]=[0,0]);o[0]+=s;o[1]+=isNaN(v)?0:v}
  return Object.keys(out).length?out:null;
}
function xmlRows(t){
  const R=[],rr=/<Row\b[^>]*?(?:\/>|>([\s\S]*?)<\/Row>)/g;let m;
  while((m=rr.exec(t))){
    const o=[],cr=/<Cell([^>]*?)(?:\/>|>([\s\S]*?)<\/Cell>)/g,b=m[1]||'';let c;
    while((c=cr.exec(b))){
      const ix=c[1].match(/ss:Index="(\d+)"/);if(ix)while(o.length<+ix[1]-1)o.push('');
      const d=c[2]&&c[2].match(/<Data([^>]*)>([\s\S]*?)<\/Data>/);
      o.push(d?(/ss:Type="Number"/.test(d[1])?parseFloat(d[2]):d[2].replace(/&amp;/g,'&').trim()):'');
    }
    R.push(o);
  }
  return R;
}
async function vimp(el){
  const f=el.files[0];el.value='';if(!f)return;
  const info=$('vinfo'),old=info.innerHTML;
  try{
    info.textContent='Lendo planilha... (arquivos grandes podem levar alguns segundos)';
    await new Promise(r=>setTimeout(r,60));
    const head=await f.slice(0,400).text(),isXml=/^\s*<\?xml/.test(head)||/urn:schemas-microsoft-com:office:spreadsheet/.test(head);
    let res=null,ref='';
    if(isXml){
      const t=await f.text(),mr=t.slice(0,6000).match(/Dt\.Ref:\s*([\d\/]+)/);ref=mr?mr[1]:'';
      res=vParse(xmlRows(t));
    }else{
      await loadXLSX();
      const wb=/\.(csv|txt)$/i.test(f.name)?XLSX.read(await f.text(),{type:'string'}):XLSX.read(await f.arrayBuffer(),{type:'array'});
      for(const n of wb.SheetNames){res=vParse(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''}));if(res)break}
    }
    if(!res){info.innerHTML=old;return alert('Não encontrei as colunas SALDO EM ESTOQUE e VALOR EM ESTOQUE (ou a coluna de código) na planilha.')}
    VIR={file:f.name,ts:new Date().toLocaleString('pt-BR'),ref,items:res};
    try{localStorage.setItem('virtual',JSON.stringify(VIR))}catch(e){alert('Planilha lida, mas não coube na memória do celular: vale só até fechar o app.')}
    renderCmp();alert(Object.keys(res).length+' produtos importados da planilha.');
  }catch(e){info.innerHTML=old;alert('Erro ao ler a planilha: '+e.message)}
}
function vClear(){if(VIR&&confirm('Remover a planilha importada?')){VIR=null;try{localStorage.removeItem('virtual')}catch(e){}renderCmp()}}
function cmpData(){
  const rows=[],miss=[];let dir=0;
  data.forEach(d=>{
    if(d.tipo!=='E'){dir++;return}
    const fis=num(d.qtd);if(isNaN(fis))return;
    const v=VIR&&VIR.items[d.code];if(!v){miss.push(d);return}
    const sal=v[0],un=sal>0?v[1]/sal:null,df=Math.round((fis-sal)*1000)/1000;
    rows.push({d,fis,sal,df,un,tot:un==null?null:Math.abs(df)*un,u:d.un||(BASE[d.code]||[])[1]||''});
  });
  rows.sort((a,b)=>(b.tot||0)-(a.tot||0));
  return{rows,miss,dir};
}
const cmpAct=r=>r.df<0?'Baixa de '+fq(-r.df)+' '+r.u+' no valor de '+fm(r.tot):r.df>0?'Entrada de '+fq(r.df)+' '+r.u+' no valor de '+fm(r.tot):'Sem diferença';
function cmpRows(){
  const {rows}=cmpData(),f=$('cfil').value;
  return rows.filter(r=>f=='t'||(f=='d'&&r.df!=0)||(f=='b'&&r.df<0)||(f=='e'&&r.df>0));
}
function renderCmp(){
  $('vinfo').innerHTML=VIR?'Importada: <b>'+esc(VIR.file)+'</b><br>'+esc(VIR.ts)+(VIR.ref?' · posição de '+esc(VIR.ref):'')+' · '+Object.keys(VIR.items).length+' produtos':'Nenhuma planilha importada ainda.';
  if(!VIR){$('cmp').innerHTML='<p class="mut" style="margin:0">Importe a planilha para comparar com a contagem.</p>';return}
  const {rows,miss,dir}=cmpData(),L=cmpRows(),B=rows.filter(r=>r.df<0),E=rows.filter(r=>r.df>0);
  const sum=a=>a.reduce((t,r)=>t+(r.tot||0),0),sb=sum(B),se=sum(E),noU=rows.filter(r=>r.df!=0&&r.tot==null).length;
  const box=(t,n,v,c)=>`<div style="flex:1;min-width:100px;border:1px solid var(--bd);border-radius:10px;padding:10px;text-align:center"><small class="mut">${t}</small><div style="font-weight:800;font-size:17px;color:${c}">${fm(v)}</div><small class="mut">${n} item(ns)</small></div>`;
  const th='<tr><th>Código</th><th>Produto</th><th>Físico</th><th>Virtual</th><th>Dif.</th><th>Valor unit.</th><th>Ação</th></tr>';
  const row=r=>`<tr><td>${esc(r.d.code)}</td><td>${esc(r.d.name||(BASE[r.d.code]||[])[0]||'')}</td><td>${fq(r.fis)}</td><td>${fq(r.sal)}</td><td style="font-weight:800;color:${r.df<0?'var(--warn)':r.df>0?'var(--ok)':'inherit'}">${r.df>0?'+':''}${fq(r.df)}</td><td>${fm(r.un)}</td><td><b>${r.df<0?'🔻 ':r.df>0?'🔺 ':''}${cmpAct(r)}</b>${r.df!=0&&r.tot==null?'<br><small>sem valor unitário (saldo zero)</small>':''}</td></tr>`;
  $('cmp').innerHTML=`<h2 style="margin-top:0">Comparativo: contagem x estoque virtual</h2><p>Gerado em: ${new Date().toLocaleString('pt-BR')}<br>Planilha: ${esc(VIR.file)} (${esc(VIR.ts)})<br>Itens comparados: <b>${rows.length}</b> · com diferença: <b>${B.length+E.length}</b></p>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${box('🔻 Baixas',B.length,sb,'var(--warn)')}${box('🔺 Entradas',E.length,se,'var(--ok)')}${box('Líquido',B.length+E.length,se-sb,'inherit')}</div>`
  +(L.length?`<div class="wrap"><table>${th}${L.map(row).join('')}</table></div>`:'<p>Nenhum item neste filtro.</p>')
  +(noU?`<p class="mut">⚠️ ${noU} item(ns) sem valor unitário porque o saldo virtual é zero.</p>`:'')
  +(miss.length?`<p class="mut">Contados e não encontrados na planilha (${miss.length}): ${miss.map(d=>esc(d.code)).join(', ')}</p>`:'')
  +(dir?`<p class="mut">${dir} item(ns) de aplicação direta não entram na comparação.</p>`:'');
}
function ccsv(){
  if(!VIR)return alert('Importe a planilha primeiro.');
  const q=s=>'"'+String(s||'').replace(/"/g,'""')+'"',n=x=>x==null?'':String(Math.round(x*100)/100).replace('.',','),L=cmpRows();
  const t='\ufeff'+['Código;Produto;Físico;Virtual;Diferença;Tipo;Quantidade;Valor unitário;Valor total',...L.map(r=>[q(r.d.code),q(r.d.name||(BASE[r.d.code]||[])[0]),n(r.fis),n(r.sal),n(r.df),r.df<0?'Baixa':r.df>0?'Entrada':'Sem diferença',n(Math.abs(r.df)),n(r.un),n(r.tot)].join(';'))].join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download='comparativo-estoque.csv';a.click();
}
