'use strict';
/* ================= FLUXO DA FESTA ================= */
$('#start-btn').onclick=()=>{
  syncHostPlayer();syncBots();
  if(participants().length<2){Sound.error();toast('Precisa de pelo menos 2 heróis — chame a galera pelo QR Code ou marque \"Eu também jogo\"!');return;}
  if(!Host.selected.length){Sound.error();toast('Escolha pelo menos um jogo em TROCAR JOGOS!');return;}
  participants().forEach(e=>{e.total=0;
    e.stats={hits:0,falls:0,tomatoes:0,tomatoHits:0,stars:0,kos:0};});
  Sound.start();Host.queue=Host.selected.slice();
  Host.qi=0;startRound();
};
function startRound(){
  removeZombieBot();
  assignIdentities();
  const mode=MODES.find(m=>m.id===Host.queue[Host.qi]);
  Host.mode=mode;precarregarCenas();resetRound();mode.init();
  Host.phase='intro';Host.introT=3.4;Host.t=mode.time;Host.paused=false;
  $('#host-pause').textContent='PAUSAR';
  Host.event=null;Host.eventDone=false;
  Host.eventAt=mode.time*rand(.38,.58);
  $('#lobby-panel').style.display='none';$('#lobby-actions').style.display='none';
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  fitArena();updateTouchOverlay();
  if(window.Trilhas)Trilhas.tocar(mode.id,.4);
  Sound.whistle();sendSnap();
  socket.emit('host:event',{k:'banner',t:mode.name.toUpperCase(),s:mode.objective});
}
function fitWinnerTitle(el){
  const n=el.textContent.length;
  el.style.fontSize=(n<=16?84:n<=24?66:n<=32?54:n<=42?44:36)+'px';}
/* Avanço automático (pedido do Arthur, 30/12/2026): vencedor passa
   sozinho em 4,5s, sem mostrar segundos — o botão PRÓXIMO vai
   enchendo e, quando enche, passa. Pontuação geral sem botão de
   passar e sem contagem: avança direto depois das animações +
   1,2s de respiro; VOLTAR AO LOBBY fica na barra de cima, junto
   dos outros botões. Clique na tela continua como atalho do host. */
const AUTO_VENCEDOR_MS=4500,AUTO_RESPIRO_MS=1200;
function autoFill(ms){
  const fill=$('#res-next .btn-fill');if(!fill)return;
  fill.style.transition='none';fill.style.width='0%';
  void fill.offsetWidth; /* reinicia a animação do zero */
  fill.style.transition='width '+ms+'ms linear';
  fill.style.width='100%';}
function clearAuto(){clearTimeout(Host.resultsTimer);
  const fill=$('#res-next .btn-fill');
  if(fill){fill.style.transition='none';fill.style.width='0%';}}
function endRound(){
  removeZombieBot();
  const mode=Host.mode;Host.phase='results';updateTouchOverlay();
  if(window.Trilhas)Trilhas.tocar('vencedor',.7);
  const list=participants().map(e=>({e,m:mode.metric(e)}))
    .sort((a,b)=>b.m-a.m);
  const max=Math.max(1,...list.map(x=>x.m));
  const PTS_POR_POSICAO=[5,3,2,1];
  list.forEach(({e,m})=>{e.prevTotal=e.total;
    const pos=list.filter(x=>x.m>m+.001).length;
    e.roundPts=PTS_POR_POSICAO[Math.min(pos,3)];e.total+=e.roundPts;});
  const last=Host.qi>=Host.queue.length-1;
  // tela do vencedor (pedido do Luciano): sem painel, só o ganhador,
  // sem coroa, "NOME VENCEU!" em cima e o número do jogo embaixo
  const win=list[0]&&list[0].e;
  const empatados=list.length?list.filter(x=>Math.abs(x.m-list[0].m)<.001)
    .map(x=>x.e):[];
  $('#res-title').textContent=!win?'NINGUÉM VENCEU!':
    empatados.length>1?('EMPATE! '+empatados.map(e=>e.name).join(' e ')+
      ' VENCERAM!'):(win.name+' VENCEU!');
  fitWinnerTitle($('#res-title'));
  $('#res-sub').textContent='Jogo '+(Host.qi+1)+' de '+Host.queue.length;
  $('#res-next .btn-label').textContent=last?'VER O CAMPEÃO ★':'PRÓXIMO JOGO ▶';
  const resAv=$('#res-av');resAv.innerHTML='';resAv.classList.toggle('empate',empatados.length>1);
  empatados.forEach(e=>resAv.appendChild(heroCanvas(e.avatar,96)));
  $('#ov-results').classList.add('on');
  if(list[0]&&!list[0].e.isHost)sendTo(list[0].e.id,{k:'vib',ms:[90,50,90,50,220]});
  Sound.cheer();
  for(let i=0;i<5;i++)burst(rand(200,W-200),rand(120,320),null,26,380);
  sendSnap();
  clearAuto();autoFill(AUTO_VENCEDOR_MS);
  Host.resultsTimer=setTimeout(()=>{if(Host.phase==='results')nextStep();},
    AUTO_VENCEDOR_MS);
}
function nextStep(){
  if(Host.phase!=='results')return;
  clearAuto();
  if(Host.qi>=Host.queue.length-1){showFinal();return;}
  if(Host.queue.length>1){showStandings();return;}
  Host.qi++;startRound();
}
let standingsTimers=[];
function showStandings(){
  Host.phase='standings';updateTouchOverlay();
  $('#ov-results').classList.remove('on');
  const cols=$('#standings-cols');cols.innerHTML='';
  const players=participants().slice();
  const byRound=players.slice().sort((a,b)=>b.roundPts-a.roundPts);
  const colEls={};
  players.forEach((e,idx)=>{
    const col=COLORS[e.avatar.color]||'#FF4F85';
    const viva=vividCol(col,.57),clara=vividCol(col,.72),funda=vividCol(col,.45);
    /* posicao no campeonato pelo total (empate divide a mesma posicao) */
    const rank=players.filter(o=>o.total>e.total).length+1;
    const div=document.createElement('div');
    div.className='stand-col rank-'+rank+(rank===1?' lider':'');
    div.dataset.rank=rank;
    div.style.setProperty('--stand-delay',(idx*90)+'ms');
    /* alegre e saturada de ponta a ponta: brilho claro no centro,
       cor viva no meio, tom fundo saturado na borda (nunca preto) */
    div.style.background='radial-gradient(circle at 50% 34%,'+clara+' 0%,'+
      viva+' 48%,'+funda+' 100%)';
    div.style.setProperty('--stand-glow',viva);
    div.style.setProperty('--stand-deep',funda);
    const [lr,lg,lb]=hexRgb(viva);
    if((.2126*lr+.7152*lg+.0722*lb)/255>.6)div.classList.add('clara');
    div.innerHTML='<div class="stand-plus">+'+e.roundPts+'</div>'+
      '<div class="stand-rank">'+(rank===1?'★ ':'')+rank+'º'+
      (rank===1?' LÍDER':'')+'</div>'+
      '<div class="stand-name">'+esc(e.name)+'</div>';
    /* faíscas decorativas deterministicas (sem sorteio: mesma cena) */
    for(let i=0;i<9;i++){const sp=document.createElement('span');
      sp.className='stand-spark';sp.textContent='✦';
      sp.style.left=(8+((i*37+idx*13)%84))+'%';
      sp.style.top=(12+((i*29+idx*17)%76))+'%';
      sp.style.animationDelay=((i*0.37+idx*0.19)%2.4)+'s';
      sp.style.fontSize=(13+(i%3)*7)+'px';div.appendChild(sp);}
    const heroWrap=document.createElement('div');
    heroWrap.className='stand-hero-wrap';
    heroWrap.appendChild(heroCanvas(e.avatar,128));
    div.appendChild(heroWrap);
    const scoreWrap=document.createElement('div');
    scoreWrap.className='stand-score-wrap';
    const sc=document.createElement('div');sc.className='stand-score';
    sc.textContent=e.prevTotal||0;
    const lab=document.createElement('div');lab.className='stand-score-lab';
    lab.textContent='PONTOS';
    scoreWrap.appendChild(sc);scoreWrap.appendChild(lab);
    div.appendChild(scoreWrap);
    const podium=document.createElement('div');podium.className='stand-podium';
    podium.innerHTML='<span>'+rank+'º</span>';
    div.appendChild(podium);cols.appendChild(div);
    colEls[e.id]={div,sc};});
  $('#ov-standings').classList.add('on');
  $('#standings-lobby').hidden=false;
  sendSnap();
  standingsTimers.forEach(clearTimeout);standingsTimers=[];
  /* animações: última coluna começa em 700+(n-1)*1150 e a contagem
     leva 650ms; depois + respiro e passa direto, sem botão */
  const animMs=700+Math.max(0,byRound.length-1)*1150+650;
  standingsTimers.push(setTimeout(()=>{if(Host.phase==='standings')
    advanceStandings();},animMs+AUTO_RESPIRO_MS));
  byRound.forEach((e,i)=>{
    standingsTimers.push(setTimeout(()=>{
      const {div,sc}=colEls[e.id];
      div.classList.add('revealed');
      div.querySelector('.stand-plus').classList.add('drop');
      const rank=byRound.filter(o=>o.roundPts>e.roundPts).length;
      const react=rank===0?'react-jump':rank===1?'react-flip':
        rank===2?'react-serious':'react-sad';
      div.classList.add(react);
      Sound.coin();
      const from=e.prevTotal||0,to=e.total,t0=performance.now();
      div.classList.add('counting');
      const tick=now=>{const p=Math.min(1,(now-t0)/650);
        sc.textContent=Math.round(from+(to-from)*p);
        if(p<1&&Host.phase==='standings')requestAnimationFrame(tick);
        else div.classList.remove('counting');};
      requestAnimationFrame(tick);
    },700+i*1150));});
}
function advanceStandings(){
  if(Host.phase!=='standings')return;
  standingsTimers.forEach(clearTimeout);standingsTimers=[];
  $('#ov-standings').classList.remove('on');
  $('#standings-lobby').hidden=true;
  Host.qi++;startRound();}
$('#ov-standings').onclick=()=>{
  Sound.confirm();advanceStandings();};
$('#ov-results').onclick=e=>{
  if(e.target.closest('#res-lobby,#res-next'))return;
  Sound.confirm();nextStep();};
$('#standings-lobby').onclick=()=>{Sound.back();
  standingsTimers.forEach(clearTimeout);standingsTimers=[];
  $('#ov-standings').classList.remove('on');
  $('#standings-lobby').hidden=true;backToLobby();};
$('#res-next').onclick=()=>{Sound.confirm();nextStep();};
$('#res-lobby').onclick=()=>{Sound.back();backToLobby();};
$('#final-lobby').onclick=()=>{Sound.back();backToLobby();};
$('#final-again').onclick=()=>{Sound.start();$('#ov-final').classList.remove('on');
  participants().forEach(e=>{e.total=0;
    e.stats={hits:0,falls:0,tomatoes:0,tomatoHits:0,stars:0,kos:0};});
  Host.qi=0;startRound();};
function backToLobby(){
  removeZombieBot();
  clearAuto();standingsTimers.forEach(clearTimeout);standingsTimers=[];
  $('#ov-standings').classList.remove('on');
  $('#standings-lobby').hidden=true;
  Host.phase='lobby';Host.mode=null;Host.paused=false;Host.event=null;
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  $('#lobby-panel').style.display='';$('#lobby-actions').style.display='';
  /* limpa resíduo do minijogo: tamanho (obstáculos usa r=.01 e o
     corpo sumia no lobby, só o nome flutuava), velocidade, efeitos */
  Host.particles=[];Host.floaters=[];Host.projectiles=[];Host.pickups=[];
  participants().forEach(e=>{e.alive=true;e.ghost=false;e.bomb=false;
    e.r=HERO_R;e.vx=e.vy=0;e.stun=e.slowT=e.spinT=e.dashCd=e.dashT=0;
    e.squash=0;e.emote=null;e.trail=[];e.zombie=false;e.item=null;
    e.carry=[];e.speedMul=1;e.pushX=e.pushY=0;spawnLobby(e);});
  fitArena();updateTouchOverlay();updateLobbyInfo();sendSnap();
  if(window.Trilhas)Trilhas.tocar('lobby',1);
}
function showFinal(){
  Host.phase='final';updateTouchOverlay();
  if(window.Trilhas)Trilhas.tocar('vencedor',1);
  participants().forEach(e=>{e.bomb=false;e.ghost=false;e.alive=true;});
  const list=participants().slice().sort((a,b)=>b.total-a.total);
  const champ=list[0];
  const champs=list.length?list.filter(e=>e.total===champ.total):[];
  $('#final-title').textContent=!champ?'FIM DA FESTA!':
    champs.length>1?('EMPATE! '+champs.map(e=>e.name).join(' e ')+
      ' VENCERAM A FESTA!'):(champ.name+' VENCEU A FESTA!');
  fitWinnerTitle($('#final-title'));
  $('#final-sub').textContent='Festa com '+Host.queue.length+
    (Host.queue.length===1?' jogo':' jogos');
  const finAv=$('#final-av');finAv.innerHTML='';finAv.classList.toggle('empate',champs.length>1);
  champs.forEach(e=>finAv.appendChild(heroCanvas(e.avatar,96)));
  $('#ov-results').classList.remove('on');
  $('#ov-final').classList.add('on');
  Sound.fanfare();setTimeout(()=>Sound.cheer(),500);
  let n=0;const iv=setInterval(()=>{burst(rand(120,W-120),rand(80,300),null,30,420);
    if(++n>7||Host.phase!=='final')clearInterval(iv);},320);
  sendSnap();
}
function updateTouchOverlay(){
  const showTouch=!!Host.hostEnt&&Host.phase!=='lobby'&&
    (('ontouchstart'in window)||navigator.maxTouchPoints>0);
  $('#host-touch').classList.toggle('on',showTouch);
}

