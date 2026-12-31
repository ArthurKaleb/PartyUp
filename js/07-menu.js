'use strict';
/* ================= MENU ================= */
const MODES=[]; // preenchido na parte dos modos
/* logo de assets/logo party club.png (arquivo do Luciano); se o arquivo não existir, mostra a desenhada */
(function(){const img=$('#logo-img'),fb=$('#logo-fallback');if(!img||!fb)return;
  const fallback=()=>{img.hidden=true;fb.hidden=false;};
  img.addEventListener('error',fallback);
  if(img.complete&&!img.naturalWidth)fallback();})();
/* ===== TELA CHEIA no celular (26/12/2026) =====
   O navegador NÃO deixa forçar tela cheia ao abrir a página: a
   Fullscreen API exige um gesto do usuário. Então: botão ⛶ discreto
   no canto da tela inicial + tentativa automática em QUALQUER botão
   do menu (criar/entrar/personalizar), SÓ em aparelho de toque —
   no computador nada automático, lá é F11 manual. SEM travar a
   orientação (pedido do Luciano): tela cheia sim, virar a tela é
   escolha da pessoa; durante a partida em pé aparece o aviso
   "deite o celular" (updateRotateHint). iPhone/Safari não tem tela cheia de elemento:
   lá o caminho é o PWA (manifest + metas no index) — "Adicionar à
   Tela de Início" abre sem as barras. Fallback sempre gracioso. */
const FS={supported:!!(document.documentElement.requestFullscreen||
    document.documentElement.webkitRequestFullscreen),
  get on(){return !!(document.fullscreenElement||document.webkitFullscreenElement);},
  enter(){
    const el=document.documentElement;
    const req=el.requestFullscreen?el.requestFullscreen({navigationUI:'hide'})
      :el.webkitRequestFullscreen?Promise.resolve(el.webkitRequestFullscreen()):null;
    if(!req)return Promise.reject(new Error('sem fullscreen'));
    return Promise.resolve(req).catch(()=>el.requestFullscreen&&el.requestFullscreen());},
  exit(){const ex=document.exitFullscreen||document.webkitExitFullscreen;
    if(ex)ex.call(document);},
  toggle(){
    if(this.on){this.exit();return Promise.resolve(true);}
    return this.enter().then(()=>true).catch(()=>false);},
  /* qualquer botão do menu: só em aparelho de toque/celular;
     computador/TV nada automático (F11 manual). Já em tela cheia
     não faz nada (não sai nem pisca); recusa do navegador é
     silenciosa aqui — aviso só no botão dedicado ⛶. */
  autoStart(){
    if(this.on||!this.supported)return;
    if(!matchMedia('(pointer:coarse)').matches)return;
    /* espera a tela nova pintar antes do resize do fullscreen —
       pedir junto com a troca gerava flash preto no Android.
       A ativação transitória do toque dura segundos, 420ms é seguro. */
    setTimeout(()=>{if(!this.on)this.enter().catch(()=>{});},420);}};
$('#m-host').onclick=()=>{Sound.resume();Sound.confirm();FS.autoStart();openPick(false);};
$('#m-join').onclick=()=>{Sound.resume();Sound.click();FS.autoStart();openJoin();};
$('#m-customize').onclick=()=>{Sound.resume();Sound.click();FS.autoStart();openCustomize();};
function openCustomize(){
  show('scr-customize');
  animatePreview('custom-preview');
  /* constrói depois do primeiro quadro pintado: a tela aparece na
     hora (roxa, com título e prévia) e a grade entra em seguida */
  requestAnimationFrame(()=>setTimeout(()=>{
    if($('#scr-customize').classList.contains('on'))
      buildCustomize($('#customize-box'),'custom-preview',saveHero);},0));
}
function closeCustomize(salvar){
  saveHero();if(salvar===false)Sound.back();else Sound.confirm();show('scr-menu');
  toast('Herói salvo! Ele já entra pronto em toda partida.');
}
$('#custom-done').onclick=()=>closeCustomize(true);
$('#custom-back').onclick=()=>closeCustomize(false);
$('#join-back').onclick=()=>{Sound.back();show('scr-menu');};
function openJoin(code){
  show('scr-join');
  if(code)$('#join-code').value=code;
  animatePreview('hero-preview'); // só mostra o herói predefinido; montar é na tela inicial
  if(!$('#join-name').value)$('#join-name').focus();
}
$('#join-btn').onclick=()=>{
  const name=$('#join-name').value.trim()||'Herói';
  const code=$('#join-code').value.trim().toUpperCase();
  if(!code){Sound.error();$('#join-err').textContent='Digite o código que aparece na TV.';return;}
  Sound.confirm();Me.name=name;Me.code=code;
  const btn=$('#join-btn');btn.disabled=true;btn.textContent='CONECTANDO…';btn.classList.add('btn-wait');$('#join-err').textContent='';
  socket.emit('player:join',{code,name,avatar:cloneAvatar(Me.avatar)},res=>{
    btn.disabled=false;btn.textContent='ENTRAR NO PARTY CLUB';btn.classList.remove('btn-wait');
    if(!res||!res.ok){Sound.error();$('#join-err').textContent=(res&&res.error)||'Não consegui entrar. Confira o código e tente de novo.';return;}
    role='player';Me.id=res.id;Me.code=res.code;
    $('#pad-name').textContent=name.toUpperCase();
    drawPadHero();show('scr-pad');Sound.cheer();requestWakeLock();
    if(window.Trilhas)Trilhas.parar();
    if(pad.applyOpts)setTimeout(pad.applyOpts,60);
    padBanner('VOCÊ ENTROU!','Ande à vontade — o host já começa o Party Club.');
    if(navigator.vibrate)navigator.vibrate(60);
  });
};
function drawPadHero(){const c=$('#pad-hero'),x=c.getContext('2d');
  x.clearRect(0,0,92,92);drawHero(x,Me.avatar,46,60,54,{noShadow:true});}

