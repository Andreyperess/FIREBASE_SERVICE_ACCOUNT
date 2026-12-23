/* ============================================================
   ABA: INVENTÁRIO › GRÁFICOS
   Gráficos e médias da contagem (itens por dia, total, ritmo).
   Mexa aqui quando for: os gráficos e números de acompanhamento
   ============================================================ */

/* --- Tela (HTML) --- */
$('v4').innerHTML=`
<div class="card" id="graf"></div>
`;

/* --- Funcionamento (JS) --- */
/* ===== Gráficos ===== */
const NB=Object.keys(BASE).length;
let gmode='i';
function setG(m){gmode=m;renderGraf()}
function renderGraf(){
  if(!data.length){$('graf').innerHTML='Nenhum item contado ainda.';return}
  const days={};
  data.forEach(x=>{const d=pDate(x.hora);if(!d)return;const k=dkey(d),o=days[k]||(days[k]={i:0,q:0,t:[]});o.i++;if(x.tipo=='E')o.q+=parseFloat(String(x.qtd).replace(',','.'))||0;o.t.push(d.getTime())});
  const ks=Object.keys(days).sort(),nd=ks.length||1,fmt=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:1});
  const td=days[dkey(new Date())]||{i:0,q:0,t:[]};
  const totI=ks.reduce((a,k)=>a+days[k].i,0),totQ=ks.reduce((a,k)=>a+days[k].q,0);
  let best=ks[0];ks.forEach(k=>{if(days[k].i>days[best].i)best=k});
  const span=td.t.length>1?(Math.max(...td.t)-Math.min(...td.t))/36e5:0;
  const rate=span>0.03?fmt((td.i-1)/span)+' itens/h':'-';
  const nE=data.filter(x=>x.tipo=='E').length,prog=data.filter(x=>BASE[x.code]).length;
  const bu={};data.forEach(x=>{const u=(x.by||'sem nome').split('@')[0];bu[u]=(bu[u]||0)+1});const bys=Object.entries(bu).sort((a,b)=>b[1]-a[1]).map(([u,n])=>u+': '+n).join(' · ');
  const avg=(gmode=='i'?totI:totQ)/nd,show=ks.slice(-14),vals=show.map(k=>days[k][gmode]),mx=Math.max(1,...vals);
  const bar=(k,v)=>`<div style="flex:1;max-width:72px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%"><span style="font-size:11px">${fmt(v)}</span><div style="width:100%;background:var(--pri);border-radius:4px 4px 0 0;height:${v/mx*120}px"></div></div>`;
  $('graf').innerHTML=`<div class="kp">
<div><small>Itens contados hoje</small><b>${td.i}</b></div>
<div><small>Total de itens</small><b>${data.length}</b></div>
<div><small>Média de itens por dia</small><b>${fmt(totI/nd)}</b></div>
<div><small>Dias com contagem</small><b>${ks.length}</b></div>
<div><small>Melhor dia</small><b>${best?days[best].i:0}</b><small>${best?dlab(best):''}</small></div>
<div><small>Ritmo hoje</small><b style="font-size:18px">${rate}</b></div>
<div><small>Soma das quantidades hoje</small><b>${fmt(td.q)}</b></div>
<div><small>Soma total das quantidades</small><b>${fmt(totQ)}</b></div>
<div><small>Estoque</small><b>${nE}</b></div>
<div><small>Aplicação direta</small><b>${data.length-nE}</b></div></div>
<p style="margin:0 0 6px"><b>Progresso da planilha:</b> ${prog} de ${NB} (${(prog/NB*100).toFixed(1)}%)</p>
<div style="height:10px;background:var(--bg);border-radius:6px;overflow:hidden;margin-bottom:14px"><div style="height:100%;width:${Math.min(100,prog/NB*100)}%;background:var(--ok)"></div></div>
<p style="margin:0 0 12px"><b>Por pessoa:</b> ${esc(bys)}</p>
<div class="row noprint" style="margin:0 0 10px"><button class="opt ${gmode=='i'?'sel':''}" onclick="setG('i')">Itens por dia</button><button class="opt ${gmode=='q'?'sel':''}" onclick="setG('q')">Quantidade por dia</button></div>
<div style="position:relative;height:150px;display:flex;align-items:flex-end;gap:4px;border-bottom:1px solid var(--bd)">${show.map((k,i)=>bar(k,vals[i])).join('')}<div style="position:absolute;left:0;right:0;bottom:${avg/mx*120}px;border-top:2px dashed var(--warn)"></div></div>
<div style="display:flex;gap:4px">${show.map(k=>`<div style="flex:1;max-width:72px;text-align:center;font-size:10px;color:var(--mut)">${dlab(k)}</div>`).join('')}</div>
<p style="color:var(--mut);font-size:12px;margin:8px 0 0">Linha laranja = média por dia (${fmt(avg)}). Mostra os últimos 14 dias com contagem. A soma das quantidades junta todas as unidades (UN, KG etc.).</p>`;
}


