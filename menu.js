/* ============================================================
   MENU e NAVEGAÇÃO entre as abas
   Abre/fecha o menu ☰ e troca de aba (mod).
   Mexa aqui quando for: criar uma aba nova no menu ou mudar a navegação
   ============================================================ */

/* --- Funcionamento (JS) --- */
async function mod(n){
  closeMenu();
  ['mInv','mReq','mBuy','mProf','mCfg','mNF'].forEach((id,i)=>{const e=$(id);if(e)e.classList.toggle('hide',i+1!=n)});
  document.querySelectorAll('#menu .mi[data-m]').forEach(b=>b.classList.toggle('on',+b.dataset.m===n));
  $('cnt').style.display=n==1?'':'none';
  try{localStorage.setItem('modulo',n)}catch(e){}
  if(n!=1)await stopInv();
  if(n!=2)await stopReq();
  if(typeof SB!=='undefined'&&n!=3)await SB.stop();
  if(n==2)renderReq();
  if(n==3&&typeof renderB==='function'){fillBuyMeta();renderB()}
  if(n==4)fillProfile();
  if(n==6)fillNF();
}
function openMenu(){$('menu').classList.add('open');$('mback').classList.remove('hide')}
function closeMenu(){$('menu').classList.remove('open');$('mback').classList.add('hide')}
