/* ============================================================
   LOGIN — tela de entrada e Firebase Authentication
   Tela de login (e-mail/senha), recuperar senha, sair. Contém a configuração (chave) do projeto Firebase.
   Mexa aqui quando for: a tela de login ou a chave do Firebase
   ============================================================ */

/* --- Tela (HTML) --- */
$('login').innerHTML=`
<div class="box">
  <img id="lgLogo" alt="Amafil">
  <h2 style="margin:4px 0 14px">Almoxarifado</h2>
  <div id="lgLoad" style="color:var(--mut)">Carregando...</div>
  <form id="lgForm" class="hide" onsubmit="doLogin();return false" style="text-align:left">
    <label>E-mail</label><input id="lgEmail" type="email" autocomplete="username" inputmode="email">
    <label>Senha</label><input id="lgPass" type="password" autocomplete="current-password">
    <div id="lgErr"></div>
    <button class="b" id="lgBtn" type="submit">Entrar</button>
    <p style="text-align:center;margin:12px 0 0"><a onclick="resetPass()">Esqueci minha senha</a></p>
  </form>
</div>
`;

/* --- Funcionamento (JS) --- */
/* ===== Login (Firebase Authentication) ===== */
const FB={apiKey:'AIzaSyDemxj2WgDGjBnz1fhzsh9bxdE0VDC5NH4',authDomain:'almoxerifado-3a150.firebaseapp.com',projectId:'almoxerifado-3a150',appId:'1:117377614289:web:50d2a3ad8fadc0d875a0f0'};
let auth=null,LOCALMODE=true,cloud=false,db=null,col=null,unsub=null,first=true,migDone=false;
const curUser=()=>(PERFIL&&PERFIL.nome)||(auth&&auth.currentUser?auth.currentUser.email:'');
function showLogin(){$('login').classList.remove('hide');$('lgLoad').classList.add('hide');$('lgForm').classList.remove('hide');$('outb').classList.add('hide')}
function hideLogin(out){$('login').classList.add('hide');if(out)$('outb').classList.remove('hide')}
function initAuth(){
  try{$('lgLogo').src=document.querySelector('header img').src}catch(e){}
  if(!FB.apiKey||FB.apiKey.startsWith('COLE')){hideLogin(false);return}
  if(!window.firebase||!firebase.firestore){$('lgLoad').textContent='Não foi possível carregar o login. Verifique a internet e recarregue a página.';return}
  firebase.initializeApp(FB);auth=firebase.auth();
  LOCALMODE=false;data=[];persist();
  db=firebase.firestore();try{db.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(e){}
  auth.onAuthStateChanged(u=>{if(u){hideLogin(true);startCloud();loadPerfil()}else{stopCloud();PERFIL={nome:'',email:'',tel:''};updMenuUser();showLogin()}});
}
function errMsg(c){
  if(/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c))return 'E-mail ou senha incorretos.';
  if(c=='auth/too-many-requests')return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  if(c=='auth/network-request-failed')return 'Sem conexão com a internet.';
  if(c=='auth/invalid-email')return 'E-mail inválido.';
  if(c=='auth/user-disabled')return 'Este usuário está desativado.';
  return 'Não foi possível entrar. Tente novamente.';
}
async function doLogin(){
  const e=$('lgEmail').value.trim(),pw=$('lgPass').value;
  if(!e||!pw){$('lgErr').textContent='Informe e-mail e senha.';return}
  $('lgBtn').disabled=true;$('lgErr').textContent='';
  try{await auth.signInWithEmailAndPassword(e,pw);$('lgPass').value=''}catch(x){$('lgErr').textContent=errMsg(x.code||'')}
  $('lgBtn').disabled=false;
}
function resetPass(){
  const e=$('lgEmail').value.trim();
  if(!e){$('lgErr').textContent='Digite seu e-mail e toque em "Esqueci minha senha".';return}
  auth.sendPasswordResetEmail(e).then(()=>{$('lgErr').textContent='';alert('Enviamos um e-mail para redefinir a senha.')}).catch(x=>{$('lgErr').textContent=errMsg(x.code||'')});
}
function logout(){if(confirm('Sair do aplicativo?'))auth.signOut()}


