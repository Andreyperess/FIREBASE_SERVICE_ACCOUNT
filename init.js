/* ============================================================
   INICIALIZAÇÃO — roda por último
   Carrega o que foi salvo, abre a última aba usada e inicia o login.
   Mexa aqui quando for: a ordem de partida do app
   ============================================================ */

/* --- Funcionamento (JS) --- */
persist();restoreDraft();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
try{const mm=localStorage.getItem('modulo');if(mm==='2'||mm==='3'||mm==='6')mod(+mm)}catch(e){}
try{$('mnLogo').src=document.querySelector('header img').src}catch(e){}
initAuth();
