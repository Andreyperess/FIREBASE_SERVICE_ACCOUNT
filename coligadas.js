/* ============================================================
   ABA: REQUISIÇÕES PARA COLIGADAS
   Pedido para Amagil/Derimam/Jopllam em PDF para o Faturamento.
   Mexa aqui quando for: coligadas, CNPJs, transportadoras, o PDF ou o WhatsApp dessa requisição
   ============================================================ */

/* --- Tela (HTML) --- */
$('mReq').innerHTML=`
<main>
  <div class="card"><b>1. Coligada</b>
    <div class="row" id="colBtns"><button class="opt" onclick="setCol('Amagil')">Amagil</button><button class="opt" onclick="setCol('Derimam')">Derimam</button><button class="opt" onclick="setCol('Jopllam')">Jopllam</button></div>
    <label>CNPJ</label><input id="rcnpj" inputmode="numeric" placeholder="Selecione a coligada" oninput="cnpjIn()">
    <div id="rrz" style="font-size:13px;color:var(--mut);margin-top:4px"></div>
  </div>
  <div class="card"><b>2. Produtos</b>
    <div id="rreader" style="width:100%;border-radius:10px;overflow:hidden;background:#000;min-height:160px;margin-top:8px"></div>
    <div id="rst" style="text-align:center;font-weight:700;color:var(--pri);min-height:22px;margin-top:6px"></div>
    <div class="row"><button class="b" id="rcamBtn" onclick="startRcam()">Ligar câmera</button></div>
    <label>Código</label><input id="rcode" inputmode="numeric" oninput="rcodeIn()">
    <div id="rwarn" style="color:var(--warn);font-size:13px;font-weight:700;margin-top:4px"></div>
    <label>Descrição</label><input id="rname">
    <div class="row"><div><label>Quantidade <b id="run"></b></label><input id="rqtd" inputmode="decimal"></div><div><label>Valor unitário (R$)</label><input id="rval" inputmode="decimal"></div></div>
    <div class="row" style="margin-top:12px"><button class="b gr" onclick="clearForm()">Limpar</button><button class="b ok" onclick="addItem()">+ Adicionar item</button></div>
    <div id="ritems" style="margin-top:12px"></div>
  </div>
  <div class="card"><b>3. Transporte</b>
    <label>Transportadora</label>
    <div class="row" id="trBtns"><button class="opt" onclick="setTr('Amafil')">Amafil</button><button class="opt" onclick="setTr('Lifama')">Lifama</button></div>
    <label>Placa</label><input id="rplaca" maxlength="8" placeholder="ABC1D23" oninput="placaIn(this)">
  </div>
  <div class="card"><b>4. WhatsApp</b>
    <label>Número do Faturamento (DDD + número)</label><input id="rwpp" inputmode="tel" placeholder="41 99999-9999" oninput="wppIn()">
  </div>
  <div class="row"><button class="b ok" onclick="sendWpp()">💬 Enviar no WhatsApp</button></div>
  <div class="row"><button class="b" onclick="pdfSave()">📄 Gerar PDF</button><button class="b ok" onclick="pdfShare()">📤 Compartilhar</button></div>
  <div class="row"><button class="b gr" onclick="newReq()">Nova requisição</button></div>
</main>
`;

/* --- Funcionamento (JS) --- */
async function stopReq(){if(rcam){try{await rcam.stop()}catch(e){}try{rcam.clear()}catch(e){}rcam=null;$('rcamBtn').classList.remove('hide')}}
/* ===== Requisições para coligadas ===== */
const RC={Amagil:'12.082.881/0001-16',Derimam:'08.326.364/0001-78',Jopllam:'05.119.521/0001-86'};
const RZ={Amagil:'Nhsilva Industria e Exportacao Ltda',Derimam:'Agroindustrial e Comercial Derimam Ltda',Jopllam:'Jopllam - Industria e Comercio de Alimentos Ltda'};
let R={col:'',cnpj:'',transp:'',placa:'',items:[]},cnpjs={},rcam=null,rseen='',rhits=0,rsince=0,rlast=0,rcool=0,rpaused=false;
try{R=Object.assign(R,JSON.parse(localStorage.getItem('requisicao')||'{}'));cnpjs=JSON.parse(localStorage.getItem('cnpjs')||'{}')}catch(e){}
if(R.col==='Amafil')R.col='Amagil';
if(cnpjs.Amafil){cnpjs.Amagil=cnpjs.Amagil||cnpjs.Amafil;delete cnpjs.Amafil}
if(R.col&&RC[R.col])R.cnpj=RC[R.col];
const saveR=()=>{try{localStorage.setItem('requisicao',JSON.stringify(R));localStorage.setItem('cnpjs',JSON.stringify(cnpjs))}catch(e){}};
function setCol(c){R.col=c;R.cnpj=RC[c]||cnpjs[c]||'';saveR();renderReq()}
function setTr(t){R.transp=t;saveR();renderReq()}
function cnpjIn(){R.cnpj=$('rcnpj').value;if(R.col)cnpjs[R.col]=R.cnpj;saveR()}
function placaIn(el){el.value=el.value.toUpperCase();R.placa=el.value;saveR()}
function rcodeIn(){
  const c=$('rcode').value.trim(),b=BASE[c];
  if(b){$('rname').value=b[0];$('run').textContent=b[1];$('rwarn').textContent=''}
  else{$('run').textContent='';$('rwarn').textContent=c.length>=6?'⚠️ Código não encontrado na planilha. Digite a descrição.':''}
}
async function startRcam(){
  if(rcam)return;
  try{
    rcam=new Html5Qrcode('rreader',{experimentalFeatures:{useBarCodeDetectorIfSupported:true},verbose:false});
    await rcam.start({facingMode:'environment'},{fps:15,
      qrbox:(w,h)=>({width:Math.floor(w*0.9),height:Math.floor(Math.min(h*0.6,w*0.5))}),
      videoConstraints:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}},onRscan,()=>{});
    $('rcamBtn').classList.add('hide');
  }catch(e){rcam=null;alert('Não foi possível abrir a câmera. Verifique a permissão e se o site está em HTTPS.')}
}
function onRscan(text){
  const now=Date.now();
  if(rpaused||now<rcool)return;
  const t=text.trim();
  if(t===rseen&&now-rlast<1500)rhits++;else{rseen=t;rhits=1;rsince=now}
  rlast=now;$('rst').textContent='Confirmando leitura...';
  if(rhits<4||now-rsince<900)return;
  rseen='';rhits=0;$('rst').textContent='';rpaused=true;
  if(navigator.vibrate)navigator.vibrate(100);
  $('rcode').value=t;rcodeIn();$('rqtd').focus();
}
function clearForm(){['rcode','rname','rqtd','rval'].forEach(i=>$(i).value='');$('run').textContent='';$('rwarn').textContent='';rpaused=false;rcool=Date.now()+1500}
function addItem(){
  const code=$('rcode').value.trim(),name=$('rname').value.trim(),q=num($('rqtd').value),v=num($('rval').value);
  if(!name){alert('Informe o código (ou a descrição) do produto.');return}
  if(!(q>0)){alert('Informe a quantidade.');return}
  if(isNaN(v)||v<0){alert('Informe o valor unitário.');return}
  R.items.push({code,name,un:(BASE[code]||[])[1]||'',q,v});
  saveR();clearForm();renderReq();
}
function delItem(i){if(confirm('Remover este item?')){R.items.splice(i,1);saveR();renderReq()}}
function renderReq(){
  document.querySelectorAll('#colBtns .opt').forEach(b=>b.classList.toggle('sel',b.textContent===R.col));
  document.querySelectorAll('#trBtns .opt').forEach(b=>b.classList.toggle('sel',b.textContent===R.transp));
  $('rcnpj').value=R.cnpj;$('rrz').textContent=RZ[R.col]||'';$('rwpp').value=wpp;$('rplaca').value=R.placa;
  const tot=R.items.reduce((a,x)=>a+x.q*x.v,0);
  $('ritems').innerHTML=R.items.length?R.items.map((x,i)=>`<div class="item"><div><b>${esc(x.code)}</b> ${esc(x.name)}<br><small>${x.q.toLocaleString('pt-BR')} ${esc(x.un)} × ${brl(x.v)} = <b>${brl(x.q*x.v)}</b></small></div><button onclick="delItem(${i})" style="border:0;background:none;font-size:20px">🗑️</button></div>`).join('')+`<p style="text-align:right;font-weight:700;margin:10px 0 0">Total: ${brl(tot)}</p>`:'<p style="color:var(--mut);font-size:13px;margin:0">Nenhum item adicionado.</p>';
}
function newReq(){if(confirm('Começar uma nova requisição? Os dados atuais serão apagados.')){R={col:'',cnpj:'',transp:'',placa:'',items:[]};saveR();clearForm();renderReq()}}
function validReq(){
  if(!R.col)return alert('Selecione a coligada.'),false;
  if(!R.cnpj.trim())return alert('Informe o CNPJ.'),false;
  if(!R.items.length)return alert('Adicione pelo menos um item.'),false;
  if(!R.transp)return alert('Selecione a transportadora.'),false;
  if(!R.placa.trim())return alert('Informe a placa.'),false;
  return true;
}
function mkPdf(){
  if(!window.jspdf){alert('Não foi possível carregar o gerador de PDF. Verifique a internet.');return null}
  if(!validReq())return null;
  const d=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),M=14,RE=196;
  let y=18;
  try{d.addImage(LOGO,'PNG',RE-32,9,32,15.36)}catch(e){}
  d.setFont('helvetica','bold');d.setFontSize(15);d.text('REQUISIÇÃO PARA FATURAMENTO',M,y);
  d.setFontSize(10);d.setFont('helvetica','normal');y+=6;
  d.text('Solicitação de nota fiscal de venda para coligada',M,y);
  y+=4;d.line(M,y,RE,y);y+=7;
  [['Data/hora',new Date().toLocaleString('pt-BR')],['Coligada (destinatário)',R.col],...(RZ[R.col]?[['Razão social',RZ[R.col]]]:[]),['CNPJ',R.cnpj],['Transportadora',R.transp],['Placa',R.placa]].forEach(([k,v])=>{
    d.setFont('helvetica','bold');d.text(k+':',M,y);d.setFont('helvetica','normal');d.text(lat(v),M+48,y);y+=6;
  });
  y+=3;
  const head=()=>{d.setFillColor(225,230,236);d.rect(M,y-4.5,RE-M,7,'F');d.setFont('helvetica','bold');d.setFontSize(9);
    d.text('#',M+1,y);d.text('Código',M+8,y);d.text('Descrição',M+30,y);d.text('Un',112,y);d.text('Qtd',142,y,{align:'right'});d.text('Vl. unit.',168,y,{align:'right'});d.text('Total',RE-1,y,{align:'right'});y+=7;d.setFont('helvetica','normal')};
  head();
  let tot=0;
  R.items.forEach((x,i)=>{
    const ln=d.splitTextToSize(lat(x.name),64),h=Math.max(6,ln.length*4.4+2);
    if(y+h>278){d.addPage();y=18;head()}
    const t=x.q*x.v;tot+=t;
    d.text(String(i+1),M+1,y);d.text(lat(x.code),M+8,y);d.text(ln,M+30,y);d.text(lat(x.un),112,y);
    d.text(x.q.toLocaleString('pt-BR'),142,y,{align:'right'});d.text(brl(x.v),168,y,{align:'right'});d.text(brl(t),RE-1,y,{align:'right'});
    y+=h-1;d.setDrawColor(210);d.line(M,y-3.2,RE,y-3.2);d.setDrawColor(0);
  });
  y+=3;if(y>255){d.addPage();y=18}
  d.setFont('helvetica','bold');d.setFontSize(11);d.text('TOTAL GERAL: '+brl(tot),RE-1,y,{align:'right'});
  y+=22;d.setFont('helvetica','normal');d.setFontSize(10);
  d.line(M,y,M+80,y);d.line(M+100,y,RE,y);y+=5;d.text('Solicitante',M,y);d.text('Data',M+100,y);
  const np=d.getNumberOfPages();
  for(let i=1;i<=np;i++){d.setPage(i);d.setFontSize(8);d.text('Página '+i+'/'+np,RE,290,{align:'right'})}
  return {d,name:`requisicao-${R.col.toLowerCase()}-${new Date().toISOString().slice(0,10)}.pdf`};
}
let wpp='44 3627-8061';try{const w=localStorage.getItem('wpp');if(w!==null)wpp=w}catch(e){}
function wppIn(){wpp=$('rwpp').value;try{localStorage.setItem('wpp',wpp)}catch(e){}}
function sendWpp(){
  let n=$('rwpp').value.replace(/\D/g,'');
  if(n.length===10||n.length===11)n='55'+n;
  if(n.length<12||n.length>13){alert('Informe o número do WhatsApp com DDD (ex.: 41 99999-9999).');$('rwpp').focus();return}
  const r=mkPdf();if(!r)return;
  const tot=R.items.reduce((a,x)=>a+x.q*x.v,0);
  const head='*REQUISIÇÃO PARA FATURAMENTO*\nColigada: '+R.col+(RZ[R.col]?'\nRazão social: '+RZ[R.col]:'')+'\nCNPJ: '+R.cnpj+'\nTransportadora: '+R.transp+'\nPlaca: '+R.placa+'\n';
  const items=R.items.map((x,i)=>(i+1)+') '+x.code+' - '+x.name+' - '+x.q.toLocaleString('pt-BR')+' '+x.un+' x '+brl(x.v)+' = '+brl(x.q*x.v)).join('\n');
  let msg=head+'\nItens:\n'+items+'\n\n*Total: '+brl(tot)+'*\nPDF em anexo.';
  if(encodeURIComponent(msg).length>1800)msg=head+'\n'+R.items.length+' itens - *Total: '+brl(tot)+'*\nDetalhes no PDF em anexo.';
  r.d.save(r.name);
  const url='https://wa.me/'+n+'?text='+encodeURIComponent(msg);
  if(!window.open(url,'_blank'))location.href=url;
}
function pdfSave(){const r=mkPdf();if(r)r.d.save(r.name)}
function pdfShare(){
  const r=mkPdf();if(!r)return;
  const f=new File([r.d.output('blob')],r.name,{type:'application/pdf'});
  if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],title:'Requisição '+R.col}).catch(()=>{});
  else r.d.save(r.name);
}


