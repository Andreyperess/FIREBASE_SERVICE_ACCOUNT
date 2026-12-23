/* ============================================================
   ABA: PERFIL e CONFIGURAÇÕES
   Nome, e-mail e telefone do usuário; trocar senha.
   Mexa aqui quando for: o perfil ou a troca de senha
   ============================================================ */

/* --- Tela (HTML) --- */
$('mProf').innerHTML=`
<main>
  <div class="card"><b>👤 Perfil</b>
    <label>Nome do usuário</label><input id="pfNome" autocomplete="name">
    <label>E-mail</label><input id="pfMail" type="email" autocomplete="email">
    <div class="mut" id="pfLogin" style="margin-top:4px"></div>
    <label>Telefone</label><input id="pfTel" type="tel" inputmode="tel" autocomplete="tel" placeholder="(41) 99999-9999" oninput="telIn(this)">
    <div id="pfMsg" style="font-size:14px;font-weight:700;margin:10px 0;min-height:20px"></div>
    <button class="b ok" id="pfBtn" onclick="saveProfile()">Salvar perfil</button>
    <p class="mut" style="margin:10px 0 0">O nome salvo aparece como "Contado por" nos itens que você ler.</p>
  </div>
</main>
`;

/* --- Tela (HTML) --- */
$('mCfg').innerHTML=`
<main>
  <div class="card"><b>⚙️ Configurações</b>
    <button class="b gr" style="margin-top:12px" onclick="$('pwBox').classList.toggle('hide')">🔑 Trocar senha</button>
    <div id="pwBox" class="hide">
      <label>Senha atual</label><input type="password" id="pwCur" autocomplete="current-password">
      <label>Nova senha</label><input type="password" id="pwNew" autocomplete="new-password">
      <label>Confirmar nova senha</label><input type="password" id="pwNew2" autocomplete="new-password">
      <div id="pwMsg" style="font-size:14px;font-weight:700;margin:10px 0;min-height:20px"></div>
      <button class="b ok" id="pwBtn" onclick="changePass()">Salvar nova senha</button>
    </div>
  </div>
</main>
`;

/* --- Funcionamento (JS) --- */
/* ===== Perfil e senha ===== */
let PERFIL={nome:'',email:'',tel:''};
function updMenuUser(){
  $('mnName').textContent=PERFIL.nome||'Usuário';
  $('mnMail').textContent=auth&&auth.currentUser?auth.currentUser.email:'';
}
async function loadPerfil(){
  const u=auth&&auth.currentUser;if(!u)return;
  const def={nome:u.displayName||'',email:u.email||'',tel:''};
  try{const d=await db.collection('perfis').doc(u.uid).get();PERFIL=d.exists?Object.assign(def,d.data()):def}catch(e){PERFIL=def}
  updMenuUser();
}
function telIn(el){
  const d=el.value.replace(/\D/g,'').slice(0,11);let o=d;
  if(d.length>2)o='('+d.slice(0,2)+') '+d.slice(2);
  if(d.length>7)o='('+d.slice(0,2)+') '+d.slice(2,d.length-4)+'-'+d.slice(-4);
  el.value=o;
}
function fillProfile(){
  const u=auth&&auth.currentUser;
  $('pfNome').value=PERFIL.nome||'';$('pfMail').value=PERFIL.email||(u?u.email:'');$('pfTel').value=PERFIL.tel||'';
  $('pfLogin').textContent=u?'E-mail de login: '+u.email+' (não muda ao editar o campo acima).':'Faça login para salvar o perfil.';
  $('pfMsg').textContent='';
}
function saveProfile(){
  const u=auth&&auth.currentUser;if(!u){alert('Faça login para salvar o perfil.');return}
  const p={nome:$('pfNome').value.trim(),email:$('pfMail').value.trim(),tel:$('pfTel').value.trim()};
  PERFIL=p;updMenuUser();$('pfMsg').style.color='var(--ok)';$('pfMsg').textContent='✅ Perfil salvo.';
  db.collection('perfis').doc(u.uid).set(p).catch(e=>{$('pfMsg').style.color='#d93025';$('pfMsg').textContent='Não foi possível salvar na nuvem: '+e.message});
  u.updateProfile({displayName:p.nome}).catch(()=>{});
}
async function changePass(){
  const u=auth&&auth.currentUser;if(!u){alert('Faça login para trocar a senha.');return}
  const a=$('pwCur').value,n=$('pwNew').value,c=$('pwNew2').value,msg=(t,ok)=>{$('pwMsg').style.color=ok?'var(--ok)':'#d93025';$('pwMsg').textContent=t};
  if(!a||!n||!c)return msg('Preencha os três campos.');
  if(n.length<6)return msg('A nova senha deve ter pelo menos 6 caracteres.');
  if(n!==c)return msg('A confirmação não confere com a nova senha.');
  if(n===a)return msg('A nova senha deve ser diferente da atual.');
  $('pwBtn').disabled=true;msg('');
  try{
    await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,a));
    await u.updatePassword(n);
    ['pwCur','pwNew','pwNew2'].forEach(i=>$(i).value='');msg('✅ Senha alterada com sucesso.',true);
  }catch(e){
    const c=e.code||'';
    msg(/wrong-password|invalid-credential/.test(c)?'Senha atual incorreta.':c=='auth/weak-password'?'Senha muito fraca. Use pelo menos 6 caracteres.':c=='auth/network-request-failed'?'Sem conexão com a internet.':c=='auth/too-many-requests'?'Muitas tentativas. Aguarde alguns minutos.':'Não foi possível trocar a senha. Tente novamente.');
  }
  $('pwBtn').disabled=false;
}

