'use strict';
/* ================= EVENTOS MALUCOS ================= */
function updateExtras(dt){
  const m=Host.mode;
  if(!m||m.noExtras)return;
  // evento maluco uma vez por rodada
  if(!Host.eventDone&&Host.elapsed>=Host.eventAt){
    Host.eventDone=true;
    const kind=pick(['gelo','vento','apagao']);
    Host.event={kind,t:7,ang:rand(0,6.3)};
    const names={gelo:'CHÃO DE GELO!',vento:'VENTANIA!',apagao:'APAGÃO!'};
    const subs={gelo:'Todo mundo escorregando por 7s!',vento:'Segura o chapéu!',apagao:'Só a lanterninha dos heróis!'};
    announce(names[kind],subs[kind],'#42DDB0');Sound.horn();
    socket.emit('host:event',{k:'banner',t:names[kind],s:subs[kind]});
  }
  if(Host.event){Host.event.t-=dt;if(Host.event.t<=0)Host.event=null;}
}
/* Névoa do Zumbi: máscara escura com recortes (sem somar luz, técnica do
   apagão). Recorte maior nos humanos, menor nos zumbis: a visão fecha
   em volta deles. Desenhada depois dos heróis, antes de HUD/banner. */
function drawZombieFog(){
  if(!Host.mode||Host.mode.id!=='zumbi'||Host.phase!=='play')return;
  if(!drawZombieFog._mask)drawZombieFog._mask=document.createElement('canvas');
  const mc=drawZombieFog._mask;
  if(mc.width!==W||mc.height!==H){mc.width=W;mc.height=H;}
  const mx=mc.getContext('2d');
  mx.globalCompositeOperation='source-over';
  mx.clearRect(0,0,W,H);
  mx.fillStyle='rgba(8,20,18,'+CONFIG.zumbi.nevoaAlpha+')';
  mx.fillRect(0,0,W,H);
  mx.globalCompositeOperation='destination-out';
  for(const e of Host.entities.values()){
    const r=e.ghost?190:(e.zombie?CONFIG.zumbi.nevoaZumbi:CONFIG.zumbi.nevoaHumano);
    const g=mx.createRadialGradient(e.x,e.y,10,e.x,e.y,r);
    g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.58,'rgba(0,0,0,.88)');
    g.addColorStop(1,'rgba(0,0,0,0)');
    mx.fillStyle=g;mx.beginPath();mx.arc(e.x,e.y,r,0,7);mx.fill();}
  actx.drawImage(mc,0,0);
  // fiapos de névoa esverdeada por cima, bem leves
  actx.save();actx.fillStyle='rgba(140,240,190,.03)';
  for(let i=0;i<8;i++){actx.beginPath();
    actx.ellipse((i*223+Host.elapsed*34)%(W+260)-130,140+(i*97)%460,190,34,0,0,7);
    actx.fill();}
  actx.restore();
}
function drawExtras(){
  const ctx=actx;
  if(Host.event&&Host.event.kind==='apagao'&&Host.phase==='play'){
    // máscara escura com recortes radiais por herói: luz NÃO soma,
    // então heróis juntos não estouram em branco
    if(!drawExtras._mask)drawExtras._mask=document.createElement('canvas');
    const mc=drawExtras._mask;
    if(mc.width!==W||mc.height!==H){mc.width=W;mc.height=H;}
    const mx=mc.getContext('2d');
    mx.globalCompositeOperation='source-over';
    mx.clearRect(0,0,W,H);
    mx.fillStyle='rgba(4,0,14,.78)';mx.fillRect(0,0,W,H);
    mx.globalCompositeOperation='destination-out';
    for(const e of participants()){
      const g=mx.createRadialGradient(e.x,e.y,10,e.x,e.y,165);
      g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.55,'rgba(0,0,0,.85)');
      g.addColorStop(1,'rgba(0,0,0,0)');
      mx.fillStyle=g;mx.beginPath();mx.arc(e.x,e.y,165,0,7);mx.fill();}
    ctx.drawImage(mc,0,0);
    // brilho quente bem leve dentro de cada lanterna (sem somar)
    ctx.save();ctx.globalAlpha=.035;ctx.fillStyle='#FFF3B4';
    for(const e of participants()){ctx.beginPath();ctx.arc(e.x,e.y,86,0,7);ctx.fill();}
    ctx.restore();}
  if(Host.paused&&(Host.phase==='play'||Host.phase==='intro')){
    ctx.fillStyle='rgba(23,58,140,.66)';ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.font='46px "Fredoka"';
    ctx.fillStyle='rgba(10,30,90,.6)';ctx.fillText('PAUSADO',W/2+5,H/2+5);
    ctx.fillStyle='#fbbf24';ctx.fillText('PAUSADO',W/2,H/2);
    ctx.font='30px Nunito';ctx.fillStyle='#FFFFFF';
    ctx.fillText('Aperte CONTINUAR (ou tecla P) pra voltar',W/2,H/2+52);}
}


