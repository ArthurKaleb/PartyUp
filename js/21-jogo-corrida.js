'use strict';
MODES.push(
{ id:'corrida',name:'CORRIDA DE CARROS',time:75,noExtras:true,
  controls:'🕹️ Dirige • 🔘 turbo',
  objective:'Complete 5 voltas primeiro!',
  desc:'Complete 5 voltas primeiro!',
  init(){const list=participants();
    this.ms={phase:1,laps:5,finished:0};
    list.forEach((e,i)=>{const back=4+Math.floor(i/2)*8,lane=(i%2?24:-24);
      const idx=(TRACK.length-back)%TRACK.length,p=TRACK[idx],
        q=TRACK[(idx+4)%TRACK.length];
      const ang=Math.atan2(q.y-p.y,q.x-p.x);
      e.x=p.x-Math.sin(ang)*lane;e.y=p.y+Math.cos(ang)*lane;
      e.vx=e.vy=0;e.carAng=ang;e.carSpd=0;e.trackIdx=idx;
      e.raceProg=-back;e.racePos=i+1;e.turboT=0;e.pushX=e.pushY=0;
      e.offroad=false;e.finishedAt=0;e.face=1;e.lapDone=0;e.lapFxT=0;});},
  nearestIdx(e){let best=e.trackIdx||0,bd=1e18;
    /* janela curta + distancia ao SEGMENTO da linha central do SVG:
       nao confunde com o trecho paralelo do S nem marca grama na pista */
    for(let k=-14;k<=18;k++){const idx=(e.trackIdx+k+TRACK.length)%TRACK.length;
      const p=TRACK[idx],q=TRACK[(idx+1)%TRACK.length];
      const vx=q.x-p.x,vy=q.y-p.y,vv=vx*vx+vy*vy||1;
      const tt=clamp(((e.x-p.x)*vx+(e.y-p.y)*vy)/vv,0,1);
      const d=(e.x-(p.x+vx*tt))**2+(e.y-(p.y+vy*tt))**2;
      if(d<bd){bd=d;best=idx;}}
    let delta=best-e.trackIdx;
    if(delta>TRACK.length/2)delta-=TRACK.length;
    if(delta<-TRACK.length/2)delta+=TRACK.length;
    e.raceProg=(e.raceProg||0)+delta;e.trackIdx=best;
    return Math.sqrt(bd);},
  onDash(e){if(e.dashCd>0)return true;
    e.dashCd=CONFIG.dashCd.turbo;e.turboT=.6;e.squash=-.16;
    Sound.engine();burst(e.x-Math.cos(e.carAng)*32,e.y-Math.sin(e.carAng)*32,
      '#FF9F45',14,300);return true;},
  onHit(victim,attacker){victim.carSpd*=.55;victim.squash=.3;
    if(attacker)floater(victim.x,victim.y-44,'EMPURRÃO! 🏎️','#FFCA45');},
  update(dt){const ms=this.ms;
    phaseCheck(ms,Host.elapsed>38?'Últimas voltas: turbo liberado!':'A pista esquentou!');
    const list=aliveList();
    for(const e of list){
      e.dashCd=Math.max(0,e.dashCd-dt);e.dashT=Math.max(0,e.dashT-dt);
      e.stun=Math.max(0,e.stun-dt);e.turboT=Math.max(0,(e.turboT||0)-dt);
      /* cronometro do pulso da volta: a Corrida tem fisica propria e
         nao chama stepPhysics (onde ele descia), entao desce aqui —
         sem isso o brilho/anel/texto ficavam acesos pra sempre e o
         carro nunca crescia (pulso travado no ponto zero) */
      e.lapFxT=Math.max(0,(e.lapFxT||0)-dt);
      e.emoteCd=Math.max(0,e.emoteCd-dt);
      if(e.emote){e.emote.t+=dt;if(e.emote.t>1.5)e.emote=null;}
      const off=this.nearestIdx(e);
      e.offroad=off>48;e.sand=off>48&&off<=64;
      const mag=Math.hypot(e.input.x,e.input.y);
      let throttle=0,diff=0;
      if(mag>.10&&e.stun<=0){const want=Math.atan2(e.input.y,e.input.x);
        diff=((want-e.carAng+Math.PI*3)%(Math.PI*2))-Math.PI;
        /* direcao mais responsiva e previsivel: vira mais rapido em
           qualquer velocidade (raio a 394px/s: 102px -> 77px) e
           manobra bem devagar/parado, sem derrapar */
        const turn=4.55*clamp(Math.abs(e.carSpd)/250,.5,1.12);
        e.carAng+=clamp(diff,-turn*dt,turn*dt);
        /* apontar pra tras freia de verdade (antes era so -25%) */
        throttle=clamp(Math.cos(diff),-.55,1)*Math.min(1,mag+.25);}
      const maxSpd=(e.turboT>0?532:e.offroad?(e.sand?300:235):394)*
        (e.isBot?(e.botSkill||.85)*.99:1);
      const accel=throttle>0?400*throttle:throttle*460;
      e.carSpd+=accel*dt;
      /* grama segura menos (da pra voltar sem atolar); curva fechada
         demais esfrega um pouco a velocidade em vez de jogar pra fora */
      const scrub=Math.max(0,Math.abs(diff)-.65)*.55;
      e.carSpd*=Math.exp(-((e.offroad?.8:.32)+scrub)*dt);
      e.carSpd=clamp(e.carSpd,-90,maxSpd);
      if(Math.abs(e.carSpd)<4&&throttle===0)e.carSpd=0;
      /* empurrao assenta rapido: menos deslize lateral pos-trombada */
      e.pushX=(e.pushX||0)*Math.exp(-5.5*dt);
      e.pushY=(e.pushY||0)*Math.exp(-5.5*dt);
      e.vx=Math.cos(e.carAng)*e.carSpd+e.pushX;
      e.vy=Math.sin(e.carAng)*e.carSpd+e.pushY;
      e.x=clamp(e.x+e.vx*dt,34,W-34);
      e.y=clamp(e.y+e.vy*dt,34,H-34);
      e.face=Math.cos(e.carAng)>=0?1:-1;
      if(e.turboT>0&&Math.random()<.85&&Host.particles.length<160)
        Host.particles.push({x:e.x-Math.cos(e.carAng)*33,y:e.y-Math.sin(e.carAng)*33,
          vx:-Math.cos(e.carAng)*190+rand(-30,30),vy:-Math.sin(e.carAng)*190+rand(-30,30),
          life:.32,t:0,s:rand(7,14),col:pick(['#FF9F45','#FFCA45','#FF6B35']),
          r:rand(0,6),vr:0});
      if(e.offroad&&Math.abs(e.carSpd)>150&&Math.random()<dt*16&&Host.particles.length<160)
        Host.particles.push({x:e.x+rand(-20,20),y:e.y+rand(-12,16),
          vx:-e.vx*.15,vy:rand(-40,-8),life:.5,t:0,s:rand(6,12),
          col:e.sand?'rgba(217,190,140,.8)':'rgba(120,190,90,.8)',r:rand(0,6),vr:0});
      /* cruzou a faixa de chegada: efeito claro de volta pontuada */
      const voltasFeitas=Math.floor(Math.max(0,e.raceProg||0)/TRACK.length);
      if(voltasFeitas>(e.lapDone||0)){e.lapDone=voltasFeitas;
        if(voltasFeitas<=ms.laps){
          /* cruzou a faixa: pulso bem visível no carro (só visual,
             não mexe em controle nem colisão) + anel na cor do
             jogador + texto da volta + som */
          e.lapFxT=.95;e.squash=-.34;e.sqV=-2.4;Sound.pop();
          burst(e.x,e.y,COLORS[e.avatar.color]||'#FFCA45',12,260);}}
      if(!e.finishedAt&&e.raceProg>=ms.laps*TRACK.length){
        e.finishedAt=Host.elapsed;ms.finished++;
        announce('🏁 '+e.name+' VENCEU A CORRIDA!','','#FFCA45');
        Sound.fanfare();burst(e.x,e.y,'#FFCA45',34,420);}}
    /* colisão entre carros: empurrão lateral de verdade */
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      const a=list[i],b=list[j];
      let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d===0){dx=1;dy=0;d=1;}
      if(d<44){const nx=dx/d,ny=dy/d,ov=(44-d)/2;
        a.x-=nx*ov;a.y-=ny*ov;b.x+=nx*ov;b.y+=ny*ov;
        const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
        const imp=clamp(-rel*.9+70,60,330);
        a.pushX-=nx*imp;a.pushY-=ny*imp;b.pushX+=nx*imp;b.pushY+=ny*imp;
        a.carSpd*=.88;b.carSpd*=.88;
        if(-rel>120){Sound.thump(clamp(-rel/800,.16,.5));
          burst((a.x+b.x)/2,(a.y+b.y)/2,'#FFCA45',10,240);
          const atk=a.turboT>0?a:(b.turboT>0?b:null);
          if(atk)this.onHit(atk===a?b:a,atk);}}}
    const order=list.slice().sort((a,b)=>b.raceProg-a.raceProg);
    order.forEach((e,i)=>e.racePos=i+1);
    participants().forEach(e=>e.metric=this.metric(e));},
  endCheck(){return aliveList().some(e=>e.finishedAt);},
  metric(e){return Math.max(0,Math.round((e.raceProg||0)*10)+
    (e.finishedAt?100000-Math.round(e.finishedAt*10):0));},
  lapOf(e){return clamp(Math.floor(Math.max(0,e.raceProg||0)/TRACK.length)+1,1,this.ms.laps);},
  detail(e){return e.finishedAt?'🏁 terminou em '+Math.round(e.finishedAt)+'s':
    (e.racePos||'?')+'º lugar • volta '+this.lapOf(e)+'/'+this.ms.laps;},
  padSub(e){return '🏎️ '+(e.racePos||'?')+'º • volta '+this.lapOf(e)+'/'+this.ms.laps+
    (e.offroad?' • FORA DA PISTA!':'');},
  lapPulse(e){const t=e.lapFxT||0;if(t<=0)return 1;
    const p=clamp(1-t/.95,0,1);
    /* duas batidas: cresce forte, volta e dá um segundo pulso menor */
    return 1+Math.sin(p*Math.PI)*.36+Math.sin(p*Math.PI*2)*.07;},
  drawLapRing(e){const t=e.lapFxT||0;if(t<=0)return;
    const col=COLORS[e.avatar.color]||'#FF4F85';
    const p=clamp(1-t/.95,0,1),fade=1-p;
    actx.save();actx.translate(e.x,e.y);
    actx.shadowColor=col;actx.shadowBlur=22*fade;
    /* brilho macio embaixo do carro */
    actx.globalAlpha=.38*fade;actx.fillStyle=col;
    actx.beginPath();actx.ellipse(0,6,54+28*p,33+17*p,0,0,7);actx.fill();
    /* anel expandindo na cor do jogador */
    actx.globalAlpha=.95*fade;actx.lineWidth=4+8*fade;actx.strokeStyle=col;
    actx.beginPath();actx.ellipse(0,4,40+74*p,26+47*p,0,0,7);actx.stroke();
    /* anel branco interno, um pouco atrasado */
    const p2=clamp(p*1.25-.18,0,1);
    actx.globalAlpha=.85*(1-p2);actx.lineWidth=2+5*(1-p2);actx.strokeStyle='#FFFFFF';
    actx.beginPath();actx.ellipse(0,4,34+60*p2,22+38*p2,0,0,7);actx.stroke();
    actx.restore();},
  drawCar(e){const col=COLORS[e.avatar.color]||'#FF4F85',ink='#100E24';
    this.drawLapRing(e);
    /* kart ilustrado de cima, tingido na cor do piloto (reserva desenhada) */
    const kartSpr=tintedAsset('cenas/corrida/objetos/kart.png',col);
    if(kartSpr){
      actx.save();actx.translate(e.x,e.y);actx.rotate(e.carAng);
      {const pu=this.lapPulse(e);actx.scale(pu,pu);}
      actx.fillStyle='rgba(0,0,0,.34)';
      actx.beginPath();actx.ellipse(3,14,42,13,0,0,7);actx.fill();
      actx.drawImage(kartSpr,-42+11,-24,84,47);
      actx.restore();return;}
    actx.save();actx.translate(e.x,e.y);actx.rotate(e.carAng);
    {const pu=.72*this.lapPulse(e);actx.scale(pu,pu);}
    actx.fillStyle='rgba(0,0,0,.34)';
    actx.beginPath();actx.ellipse(3,17,46,15,0,0,7);actx.fill();
    /* rodas */
    actx.fillStyle='#1C1C2E';
    for(const[wx,wy]of[[-27,-24],[27,-24],[-27,24],[27,24]]){
      rrPath(actx,wx-13,wy-8,26,16,6);actx.fill();
      actx.lineWidth=3;actx.strokeStyle=ink;rrPath(actx,wx-13,wy-8,26,16,6);actx.stroke();}
    /* carroceria gel na cor do jogador */
    const g=actx.createLinearGradient(0,-27,0,27);
    g.addColorStop(0,shade(col,44));g.addColorStop(.5,col);g.addColorStop(1,shade(col,-36));
    actx.fillStyle=g;rrPath(actx,-45,-27,90,54,20);actx.fill();
    actx.lineWidth=5;actx.strokeStyle=ink;rrPath(actx,-45,-27,90,54,20);actx.stroke();
    /* bico + aerofólio */
    actx.fillStyle=shade(col,-18);rrPath(actx,30,-21,20,42,10);actx.fill();
    actx.lineWidth=4;rrPath(actx,30,-21,20,42,10);actx.stroke();
    actx.fillStyle=ink;rrPath(actx,-52,-31,15,62,7);actx.fill();
    actx.fillStyle='#FFCA45';rrPath(actx,-52,-31,15,13,6);actx.fill();
    rrPath(actx,-52,18,15,13,6);actx.fill();
    /* cockpit onde o herói senta */
    actx.fillStyle='#23233D';rrPath(actx,-24,-20,42,40,15);actx.fill();
    actx.lineWidth=4;actx.strokeStyle=ink;rrPath(actx,-24,-20,42,40,15);actx.stroke();
    actx.fillStyle='rgba(189,235,255,.85)';rrPath(actx,6,-16,13,32,7);actx.fill();
    /* faixa de corrida + faróis */
    actx.fillStyle='rgba(255,255,255,.9)';actx.fillRect(-42,-5,84,10);
    actx.fillStyle='#FFF3B0';
    actx.beginPath();actx.arc(46,-15,6,0,7);actx.arc(46,15,6,0,7);actx.fill();
    actx.restore();},
  draw(){drawScene('corrida');
    /* pista inteira como imagem (overlay no traçado exato); reserva desenhada */
    const pistaImg=assetImg('cenas/corrida/objetos/pista.png');
    if(pistaImg)actx.drawImage(pistaImg,0,0,W,H);
    else actx.drawImage(trackCanvas(),0,0);
    /* seta do próximo trecho pro líder não se perder */
    const t=Host.elapsed;
    for(const e of aliveList())this.drawCar(e);
    arenaGlow('rgba(255,243,180,.07)');
    /* placar de voltas */
    const order=aliveList().slice().sort((a,b)=>b.raceProg-a.raceProg);
    actx.font='700 21px Fredoka';actx.textAlign='left';
    order.forEach((e,i)=>{const y=126+i*34;
      const col=COLORS[e.avatar.color]||'#FF4F85';
      actx.fillStyle='rgba(10,8,32,.78)';rrPath(actx,18,y-24,238,30,10);actx.fill();
      actx.lineWidth=3;actx.strokeStyle=col;rrPath(actx,18,y-24,238,30,10);actx.stroke();
      actx.fillStyle='#FFFFFF';
      actx.fillText((i+1)+'º '+e.name.slice(0,12)+'  V'+this.lapOf(e)+'/'+this.ms.laps,30,y-3);});
    if(Math.floor(t*2)%2===0&&Host.elapsed<3){
      actx.font='700 30px Fredoka';actx.textAlign='center';
      actx.fillStyle='#100E24';actx.fillText('SIGA A PISTA! 🏁',W/2+3,H-15);
      actx.fillStyle='#FFCA45';actx.fillText('SIGA A PISTA! 🏁',W/2,H-18);}},
  drawTop(){for(const e of aliveList()){
      actx.font='700 18px Fredoka';actx.textAlign='center';
      const txt=(e.racePos||'?')+'º';
      actx.lineWidth=5;actx.strokeStyle='#100E24';
      actx.strokeText(txt,e.x+27,e.y-27);
      actx.fillStyle='#FFCA45';actx.fillText(txt,e.x+27,e.y-27);
      /* texto da volta logo acima do carro, junto do pulso */
      if((e.lapFxT||0)>0){
        const p=clamp(1-e.lapFxT/.95,0,1);
        const col=COLORS[e.avatar.color]||'#FF4F85';
        const txt2=(e.lapDone||0)>=this.ms.laps?'🏁 CHEGOU!':
          '🏁 VOLTA '+((e.lapDone||0)+1)+'/'+this.ms.laps;
        actx.save();actx.translate(e.x,e.y-58-p*16);
        const pu=.8+Math.sin(Math.min(1,p*2.2)*Math.PI*.5)*.35;
        actx.scale(pu,pu);actx.globalAlpha=p>.72?1-(p-.72)/.28:1;
        actx.font='700 25px Fredoka';actx.textAlign='center';
        actx.lineWidth=7;actx.strokeStyle='#100E24';actx.strokeText(txt2,0,0);
        actx.shadowColor=col;actx.shadowBlur=12;
        actx.fillStyle='#FFFFFF';actx.fillText(txt2,0,0);
        actx.restore();}}}
});
