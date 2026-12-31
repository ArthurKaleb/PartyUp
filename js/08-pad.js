'use strict';
/* ================= CONTROLE (PAD) ================= */
const pad={input:{x:0,y:0},lost:false,phase:'lobby',mode:'',flags:0,dashLabel:'💪 OMBRADA!',dashCdMax:1.35};
function padBanner(t,s,danger){$('#pad-bt').textContent=t;$('#pad-bs').textContent=s||'';
  $('#pad-banner').classList.toggle('danger',!!danger);}
(function(){const zone=$('#joy-zone'),base=$('#joy-base'),knob=$('#joy-knob');
  let pid=null,cx=0,cy=0;
  function setKnob(dx,dy){knob.style.left=(cx+dx-33)+'px';knob.style.top=(cy+dy-33)+'px';}
  /* Limite de viagem (pedido do Arthur): a base segue o dedo, mas só
     dentro da zona do joystick (58% do lado dela) com a base inteira
     visível + 8px de respiro. Teimando arrastando pra direita, ela
     para na fronteira — nunca vai parar do lado do botão de ação
     (que fica no outro lado; no modo canhoto a zona troca de lado e
     o limite acompanha). Na fronteira a magnitude continua 1. */
  function clampBase(r){
    const m=83; // raio da base (75) + respiro (8)
    const ox=cx,oy=cy;
    cx=r.width>m*2?clamp(cx,m,r.width-m):r.width/2;
    cy=r.height>m*2?clamp(cy,m,r.height-m):r.height/2;
    return cx!==ox||cy!==oy;}
  /* Sempre visível (pedido do Arthur, 30/12/2026): soltou o dedo, o
     joystick NÃO some — volta animado pra posição inicial (canto de
     baixo do lado dele, knob no centro) e fica aparecendo. Tocando de
     novo em qualquer lugar da zona, a base nasce no dedo e segue com
     o limite de viagem de sempre. No modo fixo, a casa é o centro
     fixo. Só existe na tela do controle (scr-pad): menu/personalizar
     nem têm essa tela aberta. */
  let returnT=0;
  function showHome(animate){
    if(pid!==null)return;
    const r=zone.getBoundingClientRect();
    if(!r.width||!r.height)return;
    const h=(pad.fixedJoy&&pad.fixedCenter)
      ?{x:pad.fixedCenter.cx,y:pad.fixedCenter.cy}
      :{x:pad.lefty?r.width-105:105,y:r.height-105};
    cx=h.x;cy=h.y;clampBase(r);
    base.style.display=knob.style.display='block';
    $('#joy-hint').style.display='none';
    clearTimeout(returnT);
    base.classList.toggle('returning',!!animate);
    knob.classList.toggle('returning',!!animate);
    if(animate)returnT=setTimeout(()=>{
      base.classList.remove('returning');knob.classList.remove('returning');},360);
    base.style.left=(cx-75)+'px';base.style.top=(cy-75)+'px';setKnob(0,0);}
  pad.joyShowHome=showHome;
  zone.addEventListener('pointerdown',e=>{if(pid!==null)return;pid=e.pointerId;
    clearTimeout(returnT);
    base.classList.remove('returning');knob.classList.remove('returning');
    const r=zone.getBoundingClientRect();
    if(pad.fixedJoy&&pad.fixedCenter){cx=pad.fixedCenter.cx;cy=pad.fixedCenter.cy;}
    else{cx=e.clientX-r.left;cy=e.clientY-r.top;clampBase(r);}
    base.style.display=knob.style.display='block';
    base.style.left=(cx-75)+'px';base.style.top=(cy-75)+'px';setKnob(0,0);
    $('#joy-hint').style.display='none';zone.setPointerCapture(pid);});
  zone.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;
    const r=zone.getBoundingClientRect();let dx=e.clientX-r.left-cx,dy=e.clientY-r.top-cy;
    let d=Math.hypot(dx,dy);const max=46;
    /* Saturação (30/12/2026, achado do Arthur): direção sai do vetor
       CRU do dedo e a magnitude satura em 1 no raio — passar do raio
       nunca diminui a velocidade. Antes dx/dy eram cortados no raio
       e depois divididos pela distância total (dx/d), então quanto
       mais o dedo passava, mais devagar andava. */
    let ux=d?dx/d:0,uy=d?dy/d:0,naFronteira=false;
    if(d>max&&!(pad.fixedJoy&&pad.fixedCenter)){
      /* base flutuante acompanha o excesso: o knob fica na borda,
         colado no dedo, e a direção gira junto sem perder força.
         No modo fixo a base fica onde está (magnitude idem).
         Batendo no limite de viagem, a base para na fronteira e o
         vetor é recalculado dela pro dedo: direção aponta pro dedo,
         knob fica na borda nessa direção e a magnitude segue 1
         enquanto o dedo estiver além do raio — sem invadir o botão. */
      cx+=dx-ux*max;cy+=dy-uy*max;
      naFronteira=clampBase(r);
      base.style.left=(cx-75)+'px';base.style.top=(cy-75)+'px';
      if(naFronteira){dx=e.clientX-r.left-cx;dy=e.clientY-r.top-cy;
        d=Math.hypot(dx,dy);ux=d?dx/d:0;uy=d?dy/d:0;}}
    base.classList.toggle('limit',naFronteira&&d>=max);
    setKnob(ux*Math.min(d,max),uy*Math.min(d,max));
    knob.classList.toggle('max',d>=max);base.classList.toggle('max',d>=max);
    const dead=5,mag=d<dead?0:Math.pow(clamp((d-dead)/(max-dead),0,1),.72); // curva: responde cedo, sem precisar empurrar até o fim
    const nx=ux*mag,ny=uy*mag;
    if(Math.abs(nx-pad.input.x)>.01||Math.abs(ny-pad.input.y)>.01){
      pad.input={x:nx,y:ny};socket.emit('player:input',pad.input);}});
  const end=e=>{if(e.pointerId!==pid)return;pid=null;
    knob.classList.remove('max');base.classList.remove('max','limit');
    showHome(true); // soltou: volta animado pra casa, visível (não some)
    pad.input={x:0,y:0};socket.emit('player:input',pad.input);};
  zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
  const dash=$('#dash-btn');
  $$('#emote-row button').forEach(b=>b.addEventListener('pointerdown',e=>{
    e.preventDefault();socket.emit('player:emote',{e:+b.dataset.emote});
    Sound.emote(+b.dataset.emote);if(navigator.vibrate)navigator.vibrate(15);}));
  dash.addEventListener('pointerdown',e=>{e.preventDefault();
    if(pad.lost){socket.emit('player:reconnect',{});padBanner('RECONECTANDO…','Segura aí, herói!');return;}
    socket.emit('player:dash',{down:true});Sound.dash();
    if(navigator.vibrate)navigator.vibrate(25);
    dash.classList.remove('cool');void dash.offsetWidth;
    dash.style.animationDuration=(pad.dashCdMax||1.35)+'s';
    dash.classList.add('cool');
    clearTimeout(dash._coolT);
    dash._coolT=setTimeout(()=>dash.classList.remove('cool'),(pad.dashCdMax||1.35)*1000);});
  const dashUp=e=>{e.preventDefault();socket.emit('player:dash',{up:true});};
  dash.addEventListener('pointerup',dashUp);
  dash.addEventListener('pointercancel',dashUp);
})();
let leaveArmT=0;
$('#pad-leave').onclick=()=>{
  const b=$('#pad-leave');
  if(b.dataset.armed){clearTimeout(leaveArmT);delete b.dataset.armed;b.textContent='SAIR';
    socket.disconnect();role=null;show('scr-menu');toast('Você saiu da sala.');return;}
  b.dataset.armed='1';b.textContent='SAIR MESMO?';Sound.pop();
  leaveArmT=setTimeout(()=>{delete b.dataset.armed;b.textContent='SAIR';},3000);
};
/* Wake Lock: tela do celular não apaga no meio da partida (fallback silencioso) */
let padWakeLock=null;
async function requestWakeLock(){
  try{if('wakeLock'in navigator&&!padWakeLock){
    padWakeLock=await navigator.wakeLock.request('screen');
    padWakeLock.addEventListener('release',()=>{padWakeLock=null;});}}catch(e){}
}
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&role==='player')requestWakeLock();});
/* joystick fixo opcional + modo canhoto, salvos no aparelho */
(function(){
  const scr=$('#scr-pad');
  const apply=()=>{
    scr.classList.toggle('lefty',!!pad.lefty);
    $('#pad-fixed').classList.toggle('on',!!pad.fixedJoy);
    $('#pad-lefty').classList.toggle('on',!!pad.lefty);
    if(!scr.classList.contains('on'))return; // controle fechado: nada a posicionar
    const zone=$('#joy-zone'),r=zone.getBoundingClientRect();
    pad.fixedCenter=pad.fixedJoy
      ?{cx:pad.lefty?r.width-105:105,cy:r.height-105}:null;
    /* sempre visível na tela do controle, fixo ou flutuante: parado
       na posição inicial até o dedo tocar (aí nasce no dedo) */
    if(pad.joyShowHome)pad.joyShowHome(false);
  };
  try{const o=JSON.parse(localStorage.getItem('party-club-pad-opts')||'{}');
    pad.fixedJoy=!!o.fixed;pad.lefty=!!o.lefty;}catch(e){}
  const save=()=>{try{localStorage.setItem('party-club-pad-opts',
    JSON.stringify({fixed:!!pad.fixedJoy,lefty:!!pad.lefty}));}catch(e){}apply();};
  $('#pad-fixed').onclick=()=>{pad.fixedJoy=!pad.fixedJoy;Sound.click();save();};
  $('#pad-lefty').onclick=()=>{pad.lefty=!pad.lefty;Sound.click();save();};
  pad.applyOpts=apply;
  addEventListener('resize',apply); // girar/redimensionar: casa acompanha (sem roubar dedo em uso)
})();
socket.on('snap',d=>{
  if(role!=='player'||!d)return;
  pad.phase=d.ph;pad.mode=d.mode||pad.mode;
  const me=d.me||(Array.isArray(d.p)?d.p.find(p=>p[0]===Me.id):null);
  if(me){$('#pad-pts').textContent=me[2];pad.flags=me[3]||0;
    $('#pad-sub').textContent=me[4]||'pontos no total';
    if(me[5])pad.dashLabel=me[5];
    if(me[6])pad.dashCdMax=me[6];
    if(me[8]){$('#pad-name').style.color=me[8];
      $('#pad-hero').style.filter='drop-shadow(0 0 10px '+me[8]+')';}
    if(me[9]!=null)$('#pad-meta').textContent=
      '#'+me[9]+'  '+'♥'.repeat(Math.max(0,Math.min(3,me[10]==null?3:me[10])))+
      (me[11]?'  •  '+me[11]+'º lugar':'');
}
  const dash=$('#dash-btn');
  dash.textContent=pad.lost?'RECONECTAR':pad.dashLabel;
  if(d.ph==='lobby')padBanner('SALA DE ESPERA','Ande à vontade — o host já começa!');
  else if(d.ph==='intro')padBanner((d.modeName||'PRÓXIMO JOGO').toUpperCase(),d.sub||'Prepare-se…');
  else if(d.ph==='results')padBanner('FIM DA RODADA','Olha o vencedor na TV!');
  else if(d.ph==='standings')padBanner('PONTOS DO CAMPEONATO','Olha a TV — já passa sozinho!');
  else if(d.ph==='final')padBanner('TODOS OS HERÓIS!','Que Party Club! Olha a TV!');
  else if(d.ph==='play'){
    if(pad.flags&4)padBanner('A BOMBA TÁ COM VOCÊ!','Encoste em alguém pra passar!',true);
    else if(pad.flags&2)padBanner('VOCÊ VIROU FANTASMA','Jogue tomates em quem ficou!');
    else if(d.sub)padBanner((d.modeName||'').toUpperCase(),d.sub);
  }
});
socket.on('evt',d=>{if(role!=='player'||!d)return;
  if(d.k==='vib'&&navigator.vibrate)try{navigator.vibrate(d.ms||80);}catch(e){}
  if(d.k==='banner')padBanner(d.t,d.s,d.danger);
  if(d.k==='sound'&&Sound[d.s])Sound[d.s]();});
socket.on('kicked',()=>{if(role!=='player')return;role=null;show('scr-menu');
  toast('Você saiu da sala.');});
socket.on('room:closed',()=>{if(role!=='player')return;role=null;show('scr-menu');
  toast('O host fechou a sala. Até o próximo Party Club!');});
socket.on('net:lost',()=>{if(role!=='player')return;pad.lost=true;
  $('#net-dot').classList.add('bad');$('#net-txt').textContent='sem conexão';
  padBanner('CONEXÃO PERDIDA','Toque em RECONECTAR pra voltar com o mesmo herói.',true);
  $('#dash-btn').textContent='RECONECTAR';});
window.addEventListener('sd-net-status',e=>{
  const d=e.detail||{};
  if(role==='player'){
    if(d.phase==='reconnecting'){$('#net-dot').classList.add('bad');$('#net-txt').textContent='reconectando…';}
    else if(d.phase==='joined'||d.phase==='reconnected'){pad.lost=false;
      $('#net-dot').classList.remove('bad');$('#net-txt').textContent='conectado';}
  }else if(role==='host'&&d.text&&d.phase==='warn')toast(d.text);
});

