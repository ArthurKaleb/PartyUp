'use strict';
MODES.push(
{ id:'zumbi',name:'PEGA-PEGA ZUMBI',time:60,noExtras:true,
  controls:'Humano: botão = ombrada • Zumbi: botão = SALTAR!',
  objective:'Fuja do zumbi! Último humano vivo vence!',
  desc:'Um bot zumbi surge da terra no meio do cemitério e sai caçando!\nQuem for pego vira zumbi também e ajuda na caça. Use as lajes e\nlápides pra desviar: o último humano vivo é o vencedor!',
  init(){/* layout copiado da referencia do Luciano (27/12/2026): 3 lajes
      grandes inclinadas + lapides menores assimetricas + cruz de pedra,
      centro livre pra correr; rot = inclinacao do sprite e da colisao */
    const L=(x,y,rot)=>({kind:'laje-grande',x,y,rot,w:92,h:172,dw:118,dh:200});
    const M=(x,y,rot,s)=>({kind:'lapide-menor',x,y,rot,w:84*(s||1),h:64*(s||1),
      dw:104*(s||1),dh:85*(s||1)});
    this.ms={phase:1,obstacles:[
      L(442,320,-.20),L(703,386,.10),L(1032,478,.30),
      M(551,183,.12),M(1060,190,.65),M(224,294,0),M(999,320,0),
      M(248,528,.62),M(442,536,.08),M(729,548,-.10),
      {kind:'cruz-pedra',x:838,y:187,rot:0,w:88,h:70,dw:108,dh:90}],
      candles:[[318,196],[612,300],[772,452],[920,592],[352,438],[640,606]]};
    spawnCorners(520,235);
    participants().forEach(e=>{e.zombie=false;e.humanT=0;e.infects=0;e.zGrace=0;
      e.zombieT=0;e.zJump=null;e.zAirT=0;e.emergeT=0;
      e.zArmAng=e.face>0?0:Math.PI;});
    /* Primeiro zumbi = bot NPC surgindo da terra no meio da arena
       (pedido do Arthur, 27/12/2026). Ninguem comeca zumbi: todo mundo
       foge, quem for pego vira zumbi e ajuda na caca, e o ultimo humano
       vivo vence. O bot nao ocupa vaga dos 4 jogadores nem entra no
       placar (ver participants()). */
    removeZombieBot();
    const robo=FACES.find(f=>f.id==='robo');
    const zb=ent('bot-zumbi','ZUMBI',
      {shape:'square',color:'green',face:robo?robo.id:FACES[0].id,
       faceSrc:robo?robo.src:FACES[0].src,hat:'nenhum',
       hatSize:HAT_SIZE_DEF,hatAlt:0,faceSize:1,faceAlt:0},
      {isBot:true,npc:true,botSkill:.92,botT:0,botTx:W/2,botTy:H/2});
    zb.x=W/2;zb.y=365;zb.vx=zb.vy=0;zb.face=1;
    zb.zombie=true;zb.humanT=0;zb.infects=0;zb.zombieT=0;
    zb.zJump=null;zb.zAirT=0;zb.zArmAng=Math.PI/2;
    zb.emergeT=1.6; // tempo surgindo da terra, sem poder infectar
    zb.zGrace=zb.emergeT+.8;
    Host.entities.set(zb.id,zb);this.ms.zBot=zb;
    announce('🧟 O ZUMBI ESTÁ SAINDO DA TERRA!',
      'Corre, galera — último humano vivo vence!','#2ed573');},
  /* Botão do zumbi = salto telegrafado: agacha/brilha (aviso), depois pula. */
  onDash(e){
    if(!e.zombie){ // humano: ombrada de fuga com recarga menor
      e.dashCd=CONFIG.zumbi.dashHumanoCd;e.dashT=.2;
      let dx=e.input.x,dy=e.input.y;const d=Math.hypot(dx,dy);
      if(d<.15){dx=e.face;dy=0;}else{dx/=d;dy/=d;}
      e.vx+=dx*500;e.vy+=dy*500;e.squash=-.18;Sound.dash();
      burst(e.x-dx*20,e.y-dy*20,'rgba(255,243,214,.9)',6,120);
      return true;}
    if(e.zJump||e.zAirT>0)return true;
    let dx=e.input.x,dy=e.input.y;const d=Math.hypot(dx,dy);
    if(d<.15){dx=e.face;dy=0;}else{dx/=d;dy/=d;}
    e.zJump={t:CONFIG.zumbi.saltoAviso,dx,dy};
    e.dashCd=CONFIG.dashCd.salto;e.squash=.3;
    Sound.beep(false);
    floater(e.x,e.y-58,'🧟 VAI PULAR!','#2ed573');
    return true;},
  update(dt){const ph=phaseCheck(this.ms,'Os zumbis ficaram mais rápidos!');
    const zb=this.ms.zBot;
    if(zb&&zb.emergeT>0){
      zb.emergeT=Math.max(0,zb.emergeT-dt);
      zb.input={x:0,y:0};zb.vx=zb.vy=0;
      zb.squash=Math.sin(Host.elapsed*16)*.12;
      if(Math.random()<dt*22)burst(zb.x+rand(-34,34),zb.y+16,
        pick(['#8a5a33','#6b4226','#a9714b','#2ed573']),3,190);
      if(zb.emergeT<=0){zb.squash=.42;Sound.infect();
        burst(zb.x,zb.y+10,'#8a5a33',30,360);
        floater(zb.x,zb.y-64,'🧟 SAIU DA TERRA!','#2ed573');
        Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+3);}}
    // salto: aviso (freia e agacha) -> impulso -> ar
    for(const e of aliveList()){
      e.zAirT=Math.max(0,(e.zAirT||0)-dt);
      if(e.zJump){
        e.zJump.t-=dt;e.squash=Math.max(e.squash,.26);
        e.vx*=Math.exp(-7*dt);e.vy*=Math.exp(-7*dt);
        if(e.zJump.t<=0){
          const j=e.zJump;e.zJump=null;e.zAirT=CONFIG.zumbi.saltoAr;
          e.dashT=CONFIG.zumbi.saltoAr;e.squash=-.22;
          e.vx=j.dx*CONFIG.zumbi.saltoForca;
          e.vy=j.dy*CONFIG.zumbi.saltoForca;
          burst(e.x,e.y+18,'#2ed573',16,260);Sound.dash();Sound.boing();}}}
    stepPhysics(dt,{bounds:'rect',speed:355,marginL:ZUMBI_ARENA.l,
      marginR:ZUMBI_ARENA.r,marginT:ZUMBI_ARENA.t,marginB:ZUMBI_ARENA.b});
    /* obstaculos do cemiterio: colisao com o retangulo INCLINADO (OBB),
       empurrando pra fora pelo eixo de menor penetracao no espaco local
       do obstaculo (vale pra humano, zumbi e bot) */
    for(const e of aliveList())for(const o of this.ms.obstacles){
      const hw=o.w/2+e.r*.82,hh=o.h/2+e.r*.82;
      const c=Math.cos(-(o.rot||0)),sn=Math.sin(-(o.rot||0));
      const dx=e.x-o.x,dy=e.y-o.y;
      const lx=dx*c-dy*sn,ly=dx*sn+dy*c;
      if(Math.abs(lx)<hw&&Math.abs(ly)<hh){
        const px=hw-Math.abs(lx),py=hh-Math.abs(ly);
        let nlx=lx,nly=ly;
        if(px<py)nlx=lx>=0?hw:-hw;else nly=ly>=0?hh:-hh;
        const c2=Math.cos(o.rot||0),s2=Math.sin(o.rot||0);
        e.x=o.x+nlx*c2-nly*s2;e.y=o.y+nlx*s2+nly*c2;
        const vlx=e.vx*c-e.vy*sn,vly=e.vx*sn+e.vy*c;
        const nvlx=px<py?(lx>=0?Math.max(vlx,0):Math.min(vlx,0)):vlx;
        const nvly=px<py?vly:(ly>=0?Math.max(vly,0):Math.min(vly,0));
        e.vx=nvlx*c2-nvly*s2;e.vy=nvlx*s2+nvly*c2;}}
    /* trava final dentro do cenario: nem ombrada, salto, empurrao entre
       herois ou colisao com lapide joga ninguem pra fora da borda de
       pedra (fantasma tomateiro tambem fica dentro) */
    for(const e of aliveList()){
      if(e.x<ZUMBI_ARENA.l+e.r){e.x=ZUMBI_ARENA.l+e.r;e.vx=Math.max(e.vx,0);}
      if(e.x>ZUMBI_ARENA.r-e.r){e.x=ZUMBI_ARENA.r-e.r;e.vx=Math.min(e.vx,0);}
      if(e.y<ZUMBI_ARENA.t+e.r){e.y=ZUMBI_ARENA.t+e.r;e.vy=Math.max(e.vy,0);}
      if(e.y>ZUMBI_ARENA.b-e.r){e.y=ZUMBI_ARENA.b-e.r;e.vy=Math.min(e.vy,0);}}
    /* bracos do zumbi: angulo continuo 360 seguindo joystick/movimento,
       interpolado pelo caminho mais curto (sem travar de lado) */
    for(const e of aliveList())if(e.zombie){
      let alvo=null;const im=Math.hypot(e.input.x,e.input.y);
      if(im>.12)alvo=Math.atan2(e.input.y,e.input.x);
      else if(Math.hypot(e.vx,e.vy)>40)alvo=Math.atan2(e.vy,e.vx);
      if(e.zArmAng==null)e.zArmAng=alvo!=null?alvo:(e.face>0?0:Math.PI);
      else if(alvo!=null){
        let d=((alvo-e.zArmAng)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;
        e.zArmAng+=d*Math.min(1,dt*11);}}
    const alive=aliveList();
    for(const e of alive){
      e.zGrace=Math.max(0,e.zGrace-dt);
      if(!e.zombie)e.humanT+=dt;
      else{e.zombieT+=dt;
        const boost=22+(ph-1)*30;
        if(!e.zJump&&e.zAirT<=0){e.vx+=e.input.x*boost*dt;e.vy+=e.input.y*boost*dt;}
        if(Math.random()<dt*3)burst(e.x,e.y-24,'#2ed573',2,70);}}
    for(const z of alive)if(z.zombie&&z.zGrace<=0&&!z.zJump)
      for(const e of alive)if(!e.zombie&&e.zGrace<=0&&
          dist(z.x,z.y,e.x,e.y)<e.r+z.r+2+(ph-1)*5+(z.zAirT>0?10:0)){
        e.zombie=true;e.zGrace=CONFIG.zumbi.gracaInfeccao;e.squash=.45;z.infects++;
        e.zJump=null;e.zAirT=0;
        burst(e.x,e.y,'#2ed573',26,340);Sound.infect();Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+4);
        floater(e.x,e.y-56,'VIROU ZUMBI!','#2ed573');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:[90,50,90]});
        const humanosRestam=participants().filter(o=>o.alive&&!o.ghost&&!o.zombie);
        if(humanosRestam.length===1)
          floater(humanosRestam[0].x,humanosRestam[0].y-64,
            '🏆 ÚLTIMO HUMANO!','#FFCA45');}
    alive.forEach(e=>e.metric=this.metric(e));},
  endCheck(){const humanos=participants().filter(e=>e.alive&&!e.ghost&&!e.zombie);
    return humanos.length<=1;},
  metric(e){const z=CONFIG.zumbi;
    const humanos=participants().filter(o=>o.alive&&!o.ghost&&!o.zombie);
    return Math.round(e.humanT*z.ptsPorSegundoHumano)
      +(!e.zombie?z.bonusSobreviver:0)
      +e.infects*z.ptsInfeccao
      // ultimo humano vivo e o vencedor, sem discussao de pontos
      +(!e.zombie&&humanos.length===1?250:0);},
  detail(e){return e.zombie?Math.round(e.humanT)+'s humano • '+e.infects+' infecção(ões)':
    'ÚLTIMO HUMANO VIVO! • '+Math.round(e.humanT)+'s';},
  padSub(e){return e.zombie?'🧟 botão = SALTAR! pegue os humanos!':'fuja dos verdes! último vivo vence!';},
  draw(){drawScene('zumbi');
    // buraco na terra no meio da arena, de onde o bot zumbi surge
    {const zb=this.ms.zBot,gx=W/2,gy=385; // buraco fixo no meio, nao segue o bot
     const p=zb?clamp(1-(zb.emergeT||0)/1.6,0,1):1;
     const treme=zb&&zb.emergeT>0?Math.sin(Host.elapsed*30)*2.2:0;
     actx.save();actx.translate(gx+treme,gy);
     // monte de terra remexida
     actx.fillStyle='#5d3d22';
     actx.beginPath();actx.ellipse(0,4,86,30,0,0,7);actx.fill();
     actx.fillStyle='#7a4f2a';
     actx.beginPath();actx.ellipse(-14,-2,62,23,0,0,7);actx.fill();
     actx.fillStyle='#8a5a33';
     actx.beginPath();actx.ellipse(20,2,44,17,0,0,7);actx.fill();
     // boca escura do buraco, abrindo conforme ele surge
     actx.fillStyle='#140d08';
     actx.beginPath();actx.ellipse(0,-2,16+34*p,7+13*p,0,0,7);actx.fill();
     actx.strokeStyle='rgba(20,13,8,.75)';actx.lineWidth=4;actx.lineCap='round';
     for(const a of[-2.7,-1.9,-.7,.5,1.6,2.6]){
       actx.beginPath();
       actx.moveTo(Math.cos(a)*(30+22*p),Math.sin(a)*12);
       actx.lineTo(Math.cos(a)*(58+30*p),Math.sin(a)*20+4);actx.stroke();}
     // torrões espalhados
     actx.fillStyle='#6b4226';
     for(const[tx,ty,tr]of[[-74,10,9],[-52,20,7],[58,16,8],[80,6,6],[30,24,6],[-28,25,5]]){
       actx.beginPath();actx.arc(tx,ty,tr,0,7);actx.fill();}
     actx.restore();}
    // névoa baixa decorativa (a que limita a visão é a máscara pós-heróis)
    const fogN=6+((this.ms.phase||1)-1)*3;
    actx.fillStyle='rgba(120,230,170,'+(.025+((this.ms.phase||1)-1)*.012)+')';
    for(let i=0;i<fogN;i++){actx.beginPath();
      actx.ellipse((i*197+Host.elapsed*26)%(W+240)-120,170+(i*83)%420,165,36,0,0,7);actx.fill();}
    // velinhas decorativas com glow (sem colisao, como na referencia)
    for(const[cx,cy]of this.ms.candles||[]){
      const f=.8+.2*Math.sin(Host.elapsed*9+cx);
      const g=actx.createRadialGradient(cx,cy,2,cx,cy,44*f);
      g.addColorStop(0,'rgba(255,205,110,.5)');g.addColorStop(1,'rgba(255,170,60,0)');
      actx.fillStyle=g;actx.beginPath();actx.arc(cx,cy,44*f,0,7);actx.fill();
      if(!drawAssetObj('cenas/zumbi/objetos/vela.png',cx,cy,36,36)){
        actx.fillStyle='#FFE9B8';actx.beginPath();actx.arc(cx,cy,7,0,7);actx.fill();}}
    // obstaculos do cemiterio inclinados (imagem; reserva simples em 404)
    for(const o of this.ms.obstacles){
      if(drawAssetObj('cenas/zumbi/objetos/'+o.kind+'.png',o.x,o.y,o.dw,o.dh,o.rot))continue;
      actx.save();actx.translate(o.x,o.y);actx.rotate(o.rot||0);
      actx.fillStyle='rgba(8,6,24,.4)';
      actx.beginPath();actx.ellipse(0,o.h/2+8,o.w/2,14,0,0,7);actx.fill();
      actx.fillStyle=o.kind==='laje-grande'?'#7E8DB4':'#6E7CA6';
      actx.beginPath();actx.roundRect(-o.w/2,-o.h/2,o.w,o.h,14);actx.fill();
      actx.lineWidth=5;actx.strokeStyle='#141032';actx.stroke();
      actx.strokeStyle='rgba(20,16,50,.7)';actx.lineWidth=6;actx.lineCap='round';
      if(o.kind==='laje-grande'){
        actx.beginPath();actx.arc(0,-o.h/2+36,15,0,7);actx.stroke();
        actx.beginPath();actx.moveTo(0,-6);actx.lineTo(0,52);
        actx.moveTo(-17,12);actx.lineTo(17,12);actx.stroke();}
      else if(o.kind==='cruz-pedra'){
        actx.lineWidth=17;actx.strokeStyle='#93A3C8';
        actx.beginPath();actx.moveTo(0,-o.h/2+10);actx.lineTo(0,o.h/2-10);
        actx.moveTo(-o.w/2+12,-6);actx.lineTo(o.w/2-12,-6);actx.stroke();}
      else{actx.beginPath();
        for(let i=-1;i<2;i++){actx.moveTo(-o.w/2+16,i*13);actx.lineTo(o.w/2-16,i*13);}
        actx.stroke();}
      actx.restore();}
    // sombra verde sob cada zumbi (sem aro nem palavra: a pele e os
    // braços desenhados no herói já dizem quem é zumbi)
    for(const e of aliveList())if(e.zombie){
      const g=actx.createRadialGradient(e.x,e.y+24,4,e.x,e.y+24,72);
      g.addColorStop(0,'rgba(46,213,115,.42)');g.addColorStop(1,'rgba(46,213,115,0)');
      actx.fillStyle=g;actx.beginPath();
      actx.ellipse(e.x,e.y+24,72,30,0,0,7);actx.fill();}},
  drawTop(){const zb=this.ms.zBot;
    if(!zb||!(zb.emergeT>0))return;
    // monte de terra na frente, tapando a parte do corpo ainda enterrada
    actx.save();actx.translate(zb.x,zb.y+20);
    actx.fillStyle='#6b4226';
    actx.beginPath();actx.ellipse(0,8,58,22,0,0,Math.PI);actx.fill();
    actx.fillStyle='#8a5a33';
    actx.beginPath();actx.ellipse(-16,4,38,15,0,0,Math.PI);actx.fill();
    actx.beginPath();actx.ellipse(24,6,30,12,0,0,Math.PI);actx.fill();
    actx.restore();}
});
