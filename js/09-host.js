'use strict';
/* ================= HOST / ENGINE ================= */
const W=1280,H=720;
/* Arena maior + personagem menor (26/12/2026, proporção Stickman Party):
   margens assimétricas — topo 68 por causa do HUD (61px), lados/baixo 32.
   Herói r=22 com visual 1,18× = ~52px de diâmetro (antes 69px). */
const ARENA={l:32,r:W-32,t:68,b:H-32};
/* Area jogavel do Zumbi = miolo do fundo anterior (borda de pedras
   grossa em volta). Personagem e lapide ficam DENTRO dela: o fundo da
   referencia tinha cerca bem mais pra dentro que os limites do jogo,
   e todo mundo parecia sair do cenario (correcao 27/12/2026). */
const ZUMBI_ARENA={l:102,r:W-102,t:94,b:H-92};
const HERO_R=22,HERO_VR=1.18;
/* Teto da sala (ordem do Luciano): no máximo 4 jogadores em campo em
   todos os jogos — host jogando + até 3 celulares, e os bots só completam
   até esse total. É a ÚNICA fonte do número: lobby, seletor de bots,
   entrada pelo celular (via canJoin passado pra rede) e host-jogador
   leem daqui. */
const MAX_PLAYERS=4;
/* Ajustes centrais (Fase 1 do plano de melhorias): recargas do botão
   e pontuação/ritmo de cada jogo. */
const CONFIG={
  dashCd:{ombrada:1.35,tanque:.85,tomate:1.0,salto:3.6,pintor:1.05,turbo:2.2,chute:.55,avioes:1.15,tenis:.55,pirata:1.15,katana:.42,castelo:.45,patos:.3},
  zumbi:{ptsPorSegundoHumano:2,bonusSobreviver:90,ptsInfeccao:20,
    saltoAviso:.45,saltoForca:660,saltoAr:.42,nevoaHumano:300,
    nevoaZumbi:185,nevoaAlpha:.34,gracaInicial:3.2,gracaInfeccao:1.2,
    dashHumanoCd:.95},
  /* Fuja do Dinossauro = runner TOP-DOWN (foto do Luciano): clareira
     de areia rolando pra esquerda, mata em cima/embaixo, anquilossauro
     azul gigante atrás à esquerda. Corre sozinho pra direita; joystick
     desvia (cima/baixo) e adianta/atrasa; bater empurra pra boca. */
  /* pressao 0->1 continua ao longo da rodada: densidade de
     obstaculos, padroes fechados, velocidade e avanco da boca
     sobem juntos (pedido do Luciano: quanto mais tempo vivo,
     mais coisa pra desviar). velMax menor que antes pra a
     densidade APARECER na tela em vez de so passar mais rapido. */
  dinossauro:{topo:178,baixo:582,baseX:726,bocaBase:342,vel0:288,
    velMax:505,desvioVel:405,recupera:2.6},
  pintor:{cd:1.05,finalDobro:10,alcanceLeque:3},
  legibilidade:{nomeGrandeSeg:3,floatersMax:4,bannerSeg:1.5,shakeMax:6},
  bomba:{pavioBase:6.4,pavioPorJogador:.9,pavioMin:7.5,pavioMax:12,respawn:.7,
    semDevolucao:1,portadorVel:1.18,portadorDash:1.35,dueloInsetX:175,dueloInsetY:125},
  tanque:{vidas:4,escudoNascimento:1.5,tiroVel:740,tiroVelPorFase:80,
    blocoHp:3,miraComprimento:190,ricocheteComprimento:95},
  /* Entrega nas Nuvens (aviões): voo sempre pra frente, caixa de
     paraquedas com queda de 1,45s levando velocidade + vento. */
  avioes:{vel:312,curva:2.8,queda:1.45,cd:1.15},
  tenis:{grav:1500},
  /* Galinhas (26/12/2026, estilo Stickman Party): estoque FIXO desde o
     início, sem reposição — 12/16/20 pra 2/3/4 jogadores, com 2
     douradas já no bando inicial. Fuga de mais longe, com arrancada e
     mudança de direção imprevisível, mas o pico (338) fica abaixo do
     herói livre (345): pegar exige encurralar, cortar caminho ou
     atordoar com ombrada de perto. Acabaram as soltas? O jogo continua
     no roubo e na ombrada até o tempo acabar. */
  galinhas:{capacidade:3,lentoPorGalinha:.09,
    estoque:{2:12,3:16,4:20},douradas:2,ciscarVel:44,
    fugaRaio1:190,fugaRaio2:210,fugaRaio3:230,
    fugaVel1:262,fugaVel2:286,fugaVel3:308,fugaCercado:185,
    fugaPico:338,douradaValor:3,
    derrubadaCd:.85,rouboCd:1.2,atordoaCd:9},
  /* Assalto ao Banco rua (27/12/2026, estilo Stickman Party): carros
     de fuga à esquerda, rua no meio com viaturas patrulhando e o
     banco aberto à direita. Dinheiro vale 1, ouro 3; carrega até 3
     e cada item pesa (ouro pesa mais). Viatura atordoa 1,5s, derruba
     TUDO e dá invencibilidade pra levantar e sair da rua. */
  banco:{capacidade:3,ouroValor:3,lentoItem:.085,lentoOuro:.12,
    atordoaPolicia:1.5,invulnPolicia:2.9,atordoaOmbrada:.55,
    estoqueBase:4,policiaVel:[0,294,341,386],
    ouroChance:[0,.08,.12,.22]},
};
const PLAYER_SYMBOLS=['★','●','▲','■','◆','♥','✚','⬟','⬢','✿','☀','☾'];
const arena=$('#arena'),actx=arena.getContext('2d');
const Host={code:'',phase:'lobby',entities:new Map(),selected:[],
  queue:[],qi:0,mode:null,t:0,introT:0,shake:0,particles:[],floaters:[],projectiles:[],pickups:[],
  banner:null,hostEnt:null,bots:0,lastSnap:0,resultsTimer:0,elapsed:0,announced:{},
  paused:false,event:null,eventAt:999,eventDone:true};
const EMOTES=['HA!','UAU!','OPS!','VAI!'];
function showEmote(e,i){if(!e||e.emoteCd>0)return;e.emoteCd=1.1;
  e.emote={txt:EMOTES[i]||'HA!',t:0};Sound.emote(i);
  burst(e.x,e.y-e.r-30,'#FFFFFF',5,120);}
function ent(id,name,avatar,opts){
  avatar=validAvatar(avatar)||randomAvatar();
  return Object.assign({id,name,avatar,isHost:false,isBot:false,input:{x:0,y:0},
    x:W/2,y:H/2,vx:0,vy:0,r:HERO_R,alive:true,ghost:false,total:0,metric:0,detail:'',
    stun:0,slowT:0,spinT:0,dashCd:0,dashT:0,face:1,squash:0,sqV:0,lastHitBy:null,lastHitT:0,ko:0,
    team:0,item:null,lives:3,cp:0,lap:0,progress:0,deadAt:0,survived:0,
    passes:0,goals:0,bomb:false,invuln:0,phase:rand(0,6.28),trail:[],
    emote:null,emoteCd:0,
    stats:{hits:0,falls:0,tomatoes:0,tomatoHits:0,kos:0}},opts||{});
}
/* Jogadores da sala (host, celulares e bots que completam a sala).
   O bot zumbi do Pega-Pega Zumbi e NPC: mora em Host.entities pra fisica,
   desenho e IA, mas NAO e jogador — nao ocupa vaga dos 4, nao entra no
   placar e nunca e o vencedor. */
function participants(){return [...Host.entities.values()].filter(e=>!e.npc);}
function aliveList(){return [...Host.entities.values()].filter(e=>e.alive&&!e.ghost);}
function removeZombieBot(){for(const e of [...Host.entities.values()])
  if(e.npc)Host.entities.delete(e.id);}
/* Fase 2: cada jogador com número, símbolo e cor ÚNICA na partida.
   Quem escolheu a mesma cor que outro já presente recebe uma livre
   (a skin salva no aparelho dele não muda — só a cópia do host). */
function colorDist(a,b){const x=parseInt(COLORS[a].slice(1),16),y=parseInt(COLORS[b].slice(1),16);
  return Math.hypot((x>>16)-(y>>16),((x>>8)&255)-((y>>8)&255),(x&255)-(y&255));}
function assignIdentities(){
  const used=new Set();
  participants().forEach((e,i)=>{
    e.num=i+1;e.symbol=PLAYER_SYMBOLS[i%PLAYER_SYMBOLS.length];
    let c=e.avatar&&e.avatar.color;
    if(!COLORS[c]||used.has(c)||(used.size&&Math.min(...[...used].map(u=>colorDist(c,u)))<95)){
      /* paleta grande: a cor substituta é a mais DISTANTE das já usadas,
         pra ninguém ficar parecido com outro jogador na partida */
      const livres=COLOR_IDS.filter(id=>!used.has(id));
      c=!used.size?livres[0]:livres.sort((a,b)=>Math.min(...[...used].map(u=>colorDist(b,u)))-
        Math.min(...[...used].map(u=>colorDist(a,u))))[0]||c;}
    used.add(c);
    if(e.avatar&&e.avatar.color!==c)e.avatar=Object.assign({},e.avatar,{color:c});
  });
}

function createRoom(){
  Host.selected=Host.selected.filter(id=>modeById(id));
  if(!Host.selected.length)Host.selected=MODES.map(m=>m.id);
  Host.phase='lobby';Host.entities.clear();Host.hostEnt=null;Host.bots=0;
  /* Lobby sempre completo ao criar sala: se a sala anterior foi fechada
     no meio da partida (SAIR sem voltar ao lobby), o painel do QR/codigo
     continuava escondido do startRound e a sala nova abria sem QR. */
  Host.paused=false;$('#host-pause').textContent='PAUSAR';
  $('#lobby-panel').style.display='';$('#lobby-actions').style.display='';
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  updateQueueSummary();
  $('#host-plays').checked=false;$('#host-name-wrap').hidden=true;
  syncHostPlayer();updateLobbyInfo();
  const btn=$('#pick-confirm');btn.disabled=true;btn.textContent='CRIANDO SALA…';btn.classList.add('btn-wait');
  socket.emit('host:create',{canJoin:()=>salaTemVaga(),
    fullMessage:'Sala cheia! Máximo de '+MAX_PLAYERS+' jogadores'},res=>{
    btn.classList.remove('btn-wait');syncPickUI();
    if(!res||!res.ok){toast((res&&res.error)||'Não consegui criar a sala. Confira a internet e tente de novo.');return;}
    role='host';Host.code=res.code;
    $('#room-code').textContent=res.code;
    $('#qr-img').style.display='';
    document.querySelector('.join-how').textContent='Aponte a câmera do celular';
    const base=location.href.split(/[?#]/)[0];
    const joinUrl=base+'?sala='+res.code;
    try{const qr=qrcode(0,'M');qr.addData(joinUrl);qr.make();
      $('#qr-img').src=qr.createDataURL(7,10);}catch(e){$('#qr-img').style.display='none';}
    show('scr-host');startHostLoop();fitArena();precarregarCenas();
    if(window.Trilhas)Trilhas.tocar('lobby',1);
    toast('Sala aberta! Chama a galera pelo QR Code ou pelo código.');
  });
}
function spawnLobby(e){e.x=rand(120,W-120);e.y=rand(140,H-100);e.vx=e.vy=0;e.alive=true;e.ghost=false;}
function humanos(){return participants().filter(e=>!e.isBot);}
/* Bots só completam a sala até MAX_PLAYERS (host sozinho: até 3 bots;
   2 humanos: até 2; sala cheia de gente: nenhum). */
function maxBots(){return Math.max(0,Math.min(MAX_PLAYERS-1,
  MAX_PLAYERS-humanos().length));}
/* Vaga pra um celular NOVO entrar. Reconexão de quem já está na sala não
   passa por aqui (a rede reconhece o aparelho antes e devolve o herói).
   No lobby/final um humano novo pode entrar mesmo com bot ocupando a
   última vaga — o bot sai (syncBots). No meio da partida não: bot em
   campo não some no meio do jogo, então a sala conta como cheia. */
function salaTemVaga(){
  if(humanos().length>=MAX_PLAYERS)return false;
  if(Host.phase!=='lobby'&&Host.phase!=='final'&&
     participants().length>=MAX_PLAYERS)return false;
  return true;}
function updateLobbyInfo(){
  const n=participants().length,phones=participants().filter(e=>!e.isHost&&!e.isBot).length,
    bots=participants().filter(e=>e.isBot).length;
  $('#host-bar-info').textContent=Host.code?
    ('Sala '+Host.code+' • '+n+'/'+MAX_PLAYERS+' jogadores'):'';
  $('#start-btn').disabled=n<2;
  $('#start-btn').textContent=n<2?'ESPERANDO A GALERA…':'COMEÇAR O PARTY CLUB!';
  $('#bots-count').textContent=Host.bots;
  const lab=$('#bots-lab');
  if(lab)lab.textContent='BOTS (máx '+maxBots()+')';
  $('#bots-minus').disabled=Host.bots<=0;
  $('#bots-plus').disabled=Host.bots>=maxBots()||n>=MAX_PLAYERS;
}
const BOT_NAMES=['Bot Zé','Bot Nina','Bot Rafa','Bot Lulu','Bot Tito','Bot Bia','Bot Otto','Bot Mel'];
function syncBots(){
  if(Host.phase==='lobby'||Host.phase==='final'){
    // teto de MAX_PLAYERS: bot sai se a galera encher a sala
    Host.bots=clamp(Host.bots,0,maxBots());}
  let bots=participants().filter(e=>e.isBot);
  while(bots.length<Host.bots){
    const i=bots.length,b=ent('bot-'+(i+1),BOT_NAMES[i%BOT_NAMES.length],randomAvatar(),
      {isBot:true,botT:rand(0,.3),botSkill:rand(.72,.95),botTx:W/2,botTy:H/2,botPhase:''});
    spawnLobby(b);Host.entities.set(b.id,b);assignIdentities();burst(b.x,b.y,'#42DDB0',14);Sound.pop();
    bots=participants().filter(e=>e.isBot);}
  while(bots.length>Host.bots){const b=bots[bots.length-1];
    Host.entities.delete(b.id);bots=participants().filter(e=>e.isBot);}
  updateLobbyInfo();
}
$('#bots-plus').onclick=()=>{if(Host.bots<maxBots()){Host.bots++;Sound.select();syncBots();}else Sound.error();};
$('#bots-minus').onclick=()=>{if(Host.bots>0){Host.bots--;Sound.deselect();syncBots();}else Sound.error();};
$('#host-plays').onchange=e=>{$('#host-name-wrap').hidden=!e.target.checked;syncHostPlayer();};
function syncHostPlayer(){
  const want=$('#host-plays').checked;
  if(want&&!Host.hostEnt&&humanos().length>=MAX_PLAYERS){
    $('#host-plays').checked=false;$('#host-name-wrap').hidden=true;
    toast('Sala cheia! Máximo de '+MAX_PLAYERS+' jogadores — o host fica só na TV.');
    updateLobbyInfo();return;}
  if(want&&!Host.hostEnt){
    const name=($('#host-name').value.trim()||'Anfitrião');
    Host.hostEnt=ent('host-local',name,cloneAvatar(Me.avatar),{isHost:true});
    spawnLobby(Host.hostEnt);Host.entities.set(Host.hostEnt.id,Host.hostEnt);
  }else if(!want&&Host.hostEnt){
    Host.entities.delete(Host.hostEnt.id);Host.hostEnt=null;
  }
  if(Host.hostEnt){Host.hostEnt.name=$('#host-name').value.trim()||'Anfitrião';
    Host.hostEnt.avatar=cloneAvatar(Me.avatar);assignIdentities();}
  syncBots(); // host entrou e passou do teto? um bot sai
  updateLobbyInfo();
}
$('#host-name').addEventListener('input',syncHostPlayer);
function togglePause(){
  if(role!=='host'||(Host.phase!=='play'&&Host.phase!=='intro'))return;
  Host.paused=!Host.paused;
  if(window.Trilhas)Trilhas.intensidade(Host.paused?.3:1);
  $('#host-pause').textContent=Host.paused?'CONTINUAR':'PAUSAR';
  socket.emit('host:event',{k:'banner',
    t:Host.paused?'⏸ PAUSADO':'VOLTOU!',
    s:Host.phase==='intro'
      ?(Host.paused?'Explicando o jogo — já começa!':'Valendo!')
      :(Host.paused?'O host pausou — respira!':'Valendo!')});
  Sound.beep(!Host.paused);}
$('#host-pause').onclick=()=>{Sound.resume();togglePause();};
$('#host-quit').onclick=()=>{Sound.back();removeZombieBot();socket.emit('host:close',{});
  role=null;Host.phase='lobby';Host.paused=false;stopHostLoop();
  $('#host-pause').textContent='PAUSAR';
  $('#lobby-panel').style.display='';$('#lobby-actions').style.display='';
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  show('scr-menu');
  if(window.Trilhas)Trilhas.tocar('tutorial',.8);};
$('#host-sound').onclick=e=>{Sound.on=!Sound.on;e.target.textContent='SOM: '+(Sound.on?'ON':'OFF');
  if(window.Trilhas)Trilhas.aplicar();
  if(Sound.on){Sound.resume();Sound.confirm();Sound.startMusic();}};
$('#host-fs').onclick=()=>{Sound.click();FS.toggle();};
(function(){const b=$('#m-fs');if(!b)return;
  const sync=()=>{b.textContent=FS.on?'✕':'⛶';
    b.setAttribute('aria-label',FS.on?'Sair da tela cheia':'Tela cheia');};
  b.onclick=()=>{Sound.resume();Sound.click();
    FS.toggle().then(ok=>{sync();
      if(!ok&&!FS.on)toast('Neste aparelho o navegador não deixa tela cheia por botão. '+
        'Use Compartilhar → Adicionar à Tela de Início pra abrir sem as barras.');});};
  document.addEventListener('fullscreenchange',()=>{sync();fitArena();});
  document.addEventListener('webkitfullscreenchange',sync);sync();})();
/* Aviso "deite o celular" (26/12/2026): SÓ durante a partida
   (intro/play) no host ou no controle, SÓ em aparelho de toque em
   pé. Menu/grid/personalizar/lobby em pé é normal — sem aviso.
   Não pausa nada: é só visual pra quem está em pé; some ao deitar. */
function updateRotateHint(){
  const hint=$('#rotate-hint');if(!hint)return;
  const emPe=innerHeight>innerWidth;
  const toque=matchMedia('(pointer:coarse)').matches;
  const hostJogando=$('#scr-host').classList.contains('on')&&
    (Host.phase==='intro'||Host.phase==='play');
  const padJogando=$('#scr-pad').classList.contains('on')&&
    (pad.phase==='intro'||pad.phase==='play');
  hint.classList.toggle('on',!!(toque&&emPe&&(hostJogando||padJogando)));}
addEventListener('resize',updateRotateHint);
addEventListener('orientationchange',updateRotateHint);
setInterval(updateRotateHint,300);updateRotateHint();
addEventListener('resize',fitArena);
/* Intensidade do brilho da moldura (Arthur, 30/12/2026: "o esfumado
   esta muito forte, um personagem pequeno ja deixa quase tudo vermelho.
   diminui"). Halo contido perto da borda, sem lavar a tela: blur,
   saturacao, opacidade, expansao e alcance do boneco bem menores. */
const GLOW_TUNE={pad:48,ring:2,blur:5,saturate:1.15,brightness:1,
  alpha:.26,expand:6,fade:.6,reach:90,blobBase:18,blobExtra:22,
  blobAlpha:.32,power:2};
function fitArena(){
  const wrap=$('#arena-wrap');if(!wrap||!$('#scr-host').classList.contains('on'))return;
  const aw=wrap.clientWidth,ah=wrap.clientHeight;
  // arena SEMPRE em tamanho cheio (Arthur, 30/12/2026): nada de
  // encolher pra caber brilho — o brilho fica mais escondido, tudo bem
  const s=Math.min(aw/W,ah/H);
  const dw=Math.floor(W*s),dh=Math.floor(H*s);
  arena.style.width=dw+'px';arena.style.height=dh+'px';
  const gl=$('#arena-glow');
  if(gl){const pad=GLOW_TUNE.pad; // respiro contido do halo alem da arena
    gl.style.width=(dw+pad*2)+'px';gl.style.height=(dh+pad*2)+'px';
    gl.style.left=((aw-dw)/2-pad)+'px';gl.style.top=((ah-dh)/2-pad)+'px';}
}
/* Moldura do jogo (Arthur, 30/12/2026): fundo preto, halo difuso na
   cor correspondente ao tema/borda de cada jogo, nome + tempo no
   topo no lugar do código. Só durante a partida; lobby/menu intactos. */
const MODE_GLOW={bomba:'#ff4757',tanque:'#4ade80',zumbi:'#84cc16',
  dinossauro:'#fb923c',pintor:'#e879f9',galinhas:'#4ade80',
  banco:'#fbbf24',corrida:'#38bdf8',futebol:'#22c55e',
  basquete:'#fb923c',prisao:'#7dd3fc',obstaculos:'#a78bfa',pizza:'#f87171'};
let molduraCache='';
/* Brilho dinamico localizado (Arthur, 30/12/2026): nao e cor unica do
   tema — cada trecho da borda brilha na cor do que esta encostado nela
   naquele lugar (borda esquerda verde -> brilho esquerdo verde; direita
   vermelha -> brilho direito vermelho), e boneco perto da borda tinge o
   brilho local na cor dele, mais forte quanto mais perto.
   Metodo barato: amostra a arena em 72x40 a cada ~110ms, fica so com o
   anel fino das bordas, desenha ampliado com blur leve num canvas atras
   da arena sobre o preto; fade parcial a cada amostra suaviza no tempo
   (sem piscar). Reforco por jogador: blob radial na projecao dele na
   borda mais proxima. */
const glowSample=document.createElement('canvas');
glowSample.width=72;glowSample.height=40;
let glowLast=0;
function hexRgb(h){const n=parseInt(h.slice(1),16);
  return[(n>>16)&255,(n>>8)&255,n&255];}
function updateGlow(){
  const gl=$('#arena-glow');if(!gl)return;
  const now=performance.now();if(now-glowLast<110)return;glowLast=now;
  if(gl.width!==640){gl.width=640;gl.height=420;}
  const g=gl.getContext('2d'),GW=gl.width,GH=gl.height;
  // suavizacao temporal: apaga parte do halo anterior
  g.globalCompositeOperation='destination-out';
  g.fillStyle='rgba(0,0,0,'+GLOW_TUNE.fade+')';g.fillRect(0,0,GW,GH);
  g.globalCompositeOperation='source-over';
  // amostra das bordas da arena (anel externo de ~3px na miniatura)
  const sc=glowSample.getContext('2d');
  sc.globalCompositeOperation='source-over';
  sc.clearRect(0,0,72,40);sc.drawImage(arena,0,0,72,40);
  sc.globalCompositeOperation='destination-out';
  sc.fillRect(GLOW_TUNE.ring,GLOW_TUNE.ring,72-GLOW_TUNE.ring*2,40-GLOW_TUNE.ring*2); // anel fino das bordas
  const padX=GW*GLOW_TUNE.pad/(parseFloat(gl.style.width)||GW);
  const padY=GH*GLOW_TUNE.pad/(parseFloat(gl.style.height)||GH);
  g.save();
  g.filter='blur('+GLOW_TUNE.blur+'px) saturate('+GLOW_TUNE.saturate+') brightness('+GLOW_TUNE.brightness+')';
  g.globalAlpha=GLOW_TUNE.alpha;
  // anel ampliado um pouco alem da arena: a cor vaza pra fora da borda
  g.drawImage(glowSample,padX-GLOW_TUNE.expand,padY-GLOW_TUNE.expand,
    GW-padX*2+GLOW_TUNE.expand*2,GH-padY*2+GLOW_TUNE.expand*2);
  g.restore();
  // reforco: boneco perto da borda tinge o brilho local na cor dele
  const aw=GW-padX*2,ah=GH-padY*2;
  for(const e of participants()){
    if(!e.alive||e.ghost)continue;
    const col=COLORS[e.avatar.color]||'#FF4F85';
    const edges=[{d:e.x,px:padX,py:padY+e.y/H*ah},
      {d:W-e.x,px:padX+aw,py:padY+e.y/H*ah},
      {d:e.y,px:padX+e.x/W*aw,py:padY},
      {d:H-e.y,px:padX+e.x/W*aw,py:padY+ah}];
    edges.sort((a,b)=>a.d-b.d);
    const near=edges[0];if(near.d>GLOW_TUNE.reach)continue;
    const forca=Math.pow(1-near.d/GLOW_TUNE.reach,GLOW_TUNE.power),[r,gg,b]=hexRgb(col);
    const rad=GLOW_TUNE.blobBase+GLOW_TUNE.blobExtra*forca;
    const grad=g.createRadialGradient(near.px,near.py,2,near.px,near.py,rad);
    grad.addColorStop(0,`rgba(${r},${gg},${b},${(GLOW_TUNE.blobAlpha*forca).toFixed(3)})`);
    grad.addColorStop(1,`rgba(${r},${gg},${b},0)`);
    g.fillStyle=grad;g.beginPath();g.arc(near.px,near.py,rad,0,7);g.fill();
  }
}
function updateMoldura(){
  const scr=$('#scr-host');if(!scr)return;
  const jogando=!!(Host.mode&&Host.phase!=='lobby');
  if(scr.classList.contains('playing')!==jogando){
    scr.classList.toggle('playing',jogando);molduraCache='';fitArena();}
  if(!jogando)return;
  updateGlow();
  const m=Host.mode,glow=MODE_GLOW[m.id]||'#fbbf24';
  const t=Math.max(0,Math.ceil(Host.t));
  const leader=participants().slice()
    .sort((a,b)=>(b.total+b.metric)-(a.total+a.metric))[0];
  const meta=(Host.phase==='play'||Host.phase==='intro')
    ?(participants().filter(e=>e.alive&&!e.ghost).length+' vivos'+
      (leader?'  ★ '+(leader.num?leader.num+' ':'')+leader.name:''))
    :'jogo '+(Host.qi+1)+'/'+Host.queue.length;
  const chave=m.id+'|'+(m.semTempo?Math.floor(Host.elapsed):t)+'|'+meta;
  if(chave===molduraCache)return;molduraCache=chave;
  scr.style.setProperty('--glow',glow);
  scr.style.setProperty('--glow-soft',glow+'59');
  $('#host-game-name').textContent=m.name+'  ·  jogo '+(Host.qi+1)+'/'+Host.queue.length;
  const tempo=$('#host-game-time');
  tempo.textContent=(Host.phase==='play'||Host.phase==='intro')?(m.semTempo?Math.floor(Host.elapsed)+'s':t):'';
  tempo.classList.toggle('urgente',!m.semTempo&&t<=10&&Host.phase==='play');
  $('#host-game-meta').textContent=meta;
}

/* eventos de rede no host */
socket.on('player:joined',d=>{if(role!=='host')return;
  if(Host.entities.has(d.id))return; // reconexão: mesmo herói, não conta como novo
  if(!salaTemVaga()){ // a rede já recusa antes; isto é só defesa
    sendTo(d.id,{k:'banner',t:'SALA CHEIA!',
      s:'Máximo de '+MAX_PLAYERS+' jogadores — espera alguém sair e tenta de novo.'});
    toast(d.name+' tentou entrar, mas a sala está cheia ('+MAX_PLAYERS+' jogadores).');
    setTimeout(()=>socket.emit('host:kick',{id:d.id}),1400);return;}
  const e=ent(d.id,d.name,d.avatar);spawnLobby(e);Host.entities.set(d.id,e);assignIdentities();
  burst(e.x,e.y,'#FFCA45',16);Sound.pop();syncBots();assignIdentities();
  toast(d.name+' entrou no Party Club!');
  if(Host.phase!=='lobby'&&Host.phase!=='final'){e.ghost=true;e.alive=false;
    sendTo(d.id,{k:'banner',t:'VOCÊ ENTROU!',s:'Assista essa rodada jogando tomate — na próxima você joga pra valer.'});}
});
socket.on('player:resumed',d=>{if(role!=='host')return;
  const e=Host.entities.get(d.id);if(e)toast(e.name+' voltou pro Party Club!');});
socket.on('player:left',d=>{if(role!=='host')return;
  const e=Host.entities.get(d.id);if(e){Host.entities.delete(d.id);updateLobbyInfo();}});
socket.on('player:input',d=>{if(role!=='host')return;
  const e=Host.entities.get(d.id);if(e)e.input={x:d.x,y:d.y};});
socket.on('player:dash',d=>{if(role!=='host')return;
  const e=Host.entities.get(d.id);if(!e)return;
  if(d.up)dashRelease(e);else dashPress(e);});
socket.on('player:emote',d=>{if(role!=='host')return;
  showEmote(Host.entities.get(d.id),d.e);});
function sendTo(id,evt){if(String(id).startsWith('bot-'))return;socket.emit('host:to',{id,evt});}
/* o que o botão do celular faz agora pra este herói: rótulo + recarga real */
function dashInfo(e){
  const m=Host.mode;
  if(e.ghost)return{label:'🍅 TOMATE!',cd:CONFIG.dashCd.tomate};
  if(Host.phase==='play'&&m){
    if(m.id==='tanque')return{label:'💥 ATIRAR!',cd:CONFIG.dashCd.tanque};
    if(m.id==='pintor')return{label:'🎨 PINTAR!',cd:CONFIG.dashCd.pintor};
    if(m.id==='corrida')return{label:'🏎️ TURBO!',cd:CONFIG.dashCd.turbo};
    if(m.id==='futebol')return{label:'⚽ CHUTAR!',cd:CONFIG.dashCd.chute};
    if(m.id==='zumbi'&&e.zombie)return{label:'🧟 SALTAR!',cd:CONFIG.dashCd.salto};
    if(m.id==='zumbi')return{label:'💪 OMBRADA!',cd:CONFIG.zumbi.dashHumanoCd};
    if(m.id==='basquete')return{label:'🏀 ARREMESSAR!',cd:CONFIG.dashCd.ombrada};
    if(m.id==='obstaculos')return{label:'🔃 INVERTER!',cd:.28};
    if(m.id==='pizza')return{label:'🍕',cd:.35};
    if(m.id==='prisao')return{label:'💪 DASH!',cd:1.6};
    if(m.id==='avioes')return{label:'📦 SOLTAR!',cd:CONFIG.dashCd.avioes};
    if(m.id==='tenis')return{label:'🎾 REBATER!',cd:CONFIG.dashCd.tenis};
    if(m.id==='pirata')return{label:'⛏️ CAVAR!',cd:CONFIG.dashCd.pirata};
    if(m.id==='katana')return{label:e.ktItem==='bomba'?'💣 BOMBA!':
      e.ktShuriken>0?'🌀 SHURIKEN!':'⚔️ CORTAR!',cd:CONFIG.dashCd.katana};
    if(m.id==='patos')return{label:!e.ptArma?'🦆 PEGAR!':
      e.ptMunicao<=0?'🗑️ JOGAR ARMA!':'🔫 ATIRAR!',cd:.3};
    if(m.id==='castelo')return{label:e.csItem?
      ({catapulta:'🏹 CATAPULTA!',bomba:'💣 BOMBA!',oleo:'🛢️ ÓLEO!',
        escada:'🪜 ESCADA!'}[e.csItem]||'⚔️ ESPADA!'):'⚔️ ESPADA!',
      cd:CONFIG.dashCd.castelo};
  }
  return{label:'💪 OMBRADA!',cd:CONFIG.dashCd.ombrada};
}
function sendSnap(){
  if(role!=='host')return;
  const m=Host.mode;
  socket.emit('host:snap',{ph:Host.phase,tm:Math.max(0,Math.ceil(Host.t)),
    mode:m?m.id:'',modeName:m?m.name:'',sub:m?m.objective:'',
    p:participants().filter(e=>!e.isHost&&!e.isBot).map(e=>{
      let flags=0;if(e.alive&&!e.ghost)flags|=1;if(e.ghost)flags|=2;if(e.bomb)flags|=4;if(e.item)flags|=8;
      const sub=m&&Host.phase==='play'?m.padSub(e):'pontos no total';
      const di=dashInfo(e);
      const rank=participants().slice()
        .sort((a,b)=>(b.total+b.metric)-(a.total+a.metric)).indexOf(e)+1;
      return [e.id,Math.round(e.metric),e.total,flags,sub,di.label,di.cd,
        Math.round(Math.max(0,e.dashCd)*100)/100,
        COLORS[e.avatar.color]||'#FF4F85',(e.num||'?')+' '+(e.symbol||''),
        Math.max(0,e.lives==null?3:e.lives),rank];})});
}

/* teclado + toque do host-jogador */
const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;
  /* Espaço na explicação (Arthur, 31/12/2026): pausa/retoma a intro
     pra ele explicar pro pessoal; fora da intro, espaço é dash como sempre. */
  if(role==='host'&&Host.phase==='intro'&&e.key===' '){
    e.preventDefault();if(!e.repeat)togglePause();return;}
  if(Host.hostEnt&&(e.key===' '||e.key==='Enter')){if(!e.repeat)dashPress(Host.hostEnt);e.preventDefault();}
  if(Host.hostEnt&&['1','2','3','4'].includes(e.key))showEmote(Host.hostEnt,+e.key-1);
  if(role==='host'&&(e.key==='p'||e.key==='P'))togglePause();});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;
  if(role==='host'&&Host.phase==='intro'&&e.key===' '){e.preventDefault();return;}
  if(Host.hostEnt&&(e.key===' '||e.key==='Enter'))dashRelease(Host.hostEnt);});
function hostKeyboardInput(){
  if(!Host.hostEnt)return;
  let x=0,y=0;
  if(keys['a']||keys['arrowleft'])x-=1;if(keys['d']||keys['arrowright'])x+=1;
  if(keys['w']||keys['arrowup'])y-=1;if(keys['s']||keys['arrowdown'])y+=1;
  const d=Math.hypot(x,y);if(d>0){x/=d;y/=d;}
  if(!hostTouch.active)Host.hostEnt.input={x,y};
}
const hostTouch={active:false};
(function(){const zone=$('#host-joy-zone');let pid=null,cx=0,cy=0;
  zone.addEventListener('pointerdown',e=>{pid=e.pointerId;cx=e.clientX;cy=e.clientY;
    hostTouch.active=true;zone.setPointerCapture(pid);});
  zone.addEventListener('pointermove',e=>{if(e.pointerId!==pid||!Host.hostEnt)return;
    let dx=(e.clientX-cx)/55,dy=(e.clientY-cy)/55;const d=Math.hypot(dx,dy);
    if(d>1){dx/=d;dy/=d;}Host.hostEnt.input={x:dx,y:dy};});
  const end=e=>{if(e.pointerId!==pid)return;pid=null;hostTouch.active=false;
    if(Host.hostEnt)Host.hostEnt.input={x:0,y:0};};
  zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
  $('#host-dash').addEventListener('pointerdown',e=>{e.preventDefault();
    if(Host.hostEnt)dashPress(Host.hostEnt);});
  const hostDashUp=e=>{e.preventDefault();if(Host.hostEnt)dashRelease(Host.hostEnt);};
  $('#host-dash').addEventListener('pointerup',hostDashUp);
  $('#host-dash').addEventListener('pointercancel',hostDashUp);
})();

