/* ============================================================
   NÚCLEO — funções usadas por todas as abas
   Atalho $, esc(), formatar moeda/número, ler CSV, datas.
   Mexa aqui quando for: criar uma função nova que várias abas vão usar
   ============================================================ */

/* --- Funcionamento (JS) --- */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const brl=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const num=v=>{v=String(v).trim();return parseFloat(v.includes(',')?v.replace(/\./g,'').replace(',','.'):v)};
const lat=s=>String(s).replace(/[\u2013\u2014]/g,'-').replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').replace(/[^\x20-\x7E\u00A0-\u00FF]/g,'?');
function parseCSV(t){
  t=t.replace(/^\ufeff/,'');
  const l0=t.split('\n')[0],dl=l0.split(';').length>=l0.split(',').length?';':',';
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}
    else if(c=='"')q=true;
    else if(c==dl){row.push(f);f=''}
    else if(c=='\n'||c=='\r'){if(c=='\r'&&t[i+1]=='\n')i++;row.push(f);f='';if(row.some(v=>v.trim()))rows.push(row);row=[]}
    else f+=c}
  row.push(f);if(row.some(v=>v.trim()))rows.push(row);
  return rows;
}
function pDate(h){const m=String(h||'').match(/(\d{2})\/(\d{2})\/(\d{4})(?:\D+(\d{1,2}):(\d{2}))?/);return m?new Date(+m[3],+m[2]-1,+m[1],+(m[4]||0),+(m[5]||0)):null}
const dkey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dlab=k=>k.slice(8)+'/'+k.slice(5,7);
