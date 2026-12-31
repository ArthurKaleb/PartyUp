'use strict';
MODES.push(
{ id:'dinossauro',name:'FUJA DO DINOSSAURO!',time:60,semTempo:true,noExtras:true,
  controls:'Você corre pra direita sozinho! Joystick ↑↓ desvia dos obstáculos, ←→ adianta/atrasa • Botão = ombrada!',
  objective:'Desvie dos obstáculos e não fique pra trás! Último vivo vence!',
  desc:'O dinossauro gigante vem atrás pela clareira e o caminho não para!\\nDesvie de caixotes, pedras e troncos: bater empurra você pra boca dele.\\nQuanto mais tempo vivo, MAIS obstáculos aparecem pra desviar!',
  init(){const C=CONFIG.dinossauro,n=participants().length;
    this.ms={phase:1,scroll:0,vel:C.vel0,obstacles:[],nextIn:1.7,
      legPhase:0,biteT:0,chewT:0,lunge:0,roared:false,obsId:0,
      pressao:0,marco:0,lastGapY:null,
      dinoY:380,bocaX:C.bocaBase};
    const ini=[{kind:'caixa',x:1090,y:292,w:74,h:74},
      {kind:'pedra',x:1265,y:492,w:96,h:78}];
    for(const o of ini)this.ms.obstacles.push(Object.assign(
      {id:++this.ms.obsId,seed:irand(1,999),passed:new Set(),hitBy:new Set()},o));
    participants().forEach((e,i)=>{
      e.baseX=C.baseX+(i%2)*56;
      e.x=e.baseX;e.y=380+(i-(n-1)/2)*104;
      e.vx=e.vy=0;e.face=1;e.pushed=false;e.dinoCleared=0;e.dangerT=0;
      e.pushX=e.pushY=0;e.botTy=e.y;e.botPlanT=0;e.botErro=0;e.botErroT=0;});
    announce('🦖 O DINOSSAURO VEM AÍ!','Corra pra direita e desvie dos obstáculos!','#35B6D9');},
  /* botão = ombrada na direção do joystick (empurra rival pra trás) */
  onDash(e){let dx=e.input.x,dy=e.input.y;const d=Math.hypot(dx,dy);
    if(d<.18){dx=1;dy=0;}else{dx/=d;dy/=d;}
    e.dashCd=CONFIG.dashCd.ombrada;e.dashT=.2;e.squash=-.18;
    e.pushX+=dx*540;e.pushY+=dy*540;Sound.dash();
    burst(e.x-dx*20,e.y-dy*20,'rgba(255,243,214,.9)',6,120);
    return true;},
  spawnObstacle(){
    const ms=this.ms,t=Host.elapsed,C=CONFIG.dinossauro;
    /* pressao continua 0->1: comeco tranquilo, meio apertando,
       final caotico mas justo. Nada de degrau: intervalo, tamanho
       do grupo, padrao e vao mudam um pouquinho a cada segundo. */
    const p=clamp(Math.pow(t/58,.82),0,1);ms.pressao=p;
    const dims={caixa:[74,74],pilha:[104,104],pedra:[96,78],tronco:[154,54]};
    const kinds=['caixa','pedra','caixa','tronco'];
    if(p>.16)kinds.push('pilha','caixa');
    if(p>.42)kinds.push('pilha','tronco');
    if(p>.68)kinds.push('pilha','pedra');
    const add=(kind,x,y)=>{const d=dims[kind];
      ms.obstacles.push({id:++ms.obsId,kind,x,
        y:clamp(y,C.topo+d[1]/2-8,C.baixo-d[1]/2+8),
        w:d[0],h:d[1],seed:irand(1,999),passed:new Set(),hitBy:new Set()});};
    /* vao justo e alcancavel: o proximo vao nunca pula pra longe
       demais do anterior (da tempo de atravessar a faixa) */
    const gapAlvo=()=>{let y=rand(C.topo+88,C.baixo-88);
      if(ms.lastGapY!=null){
        const maxDelta=175+p*55;
        y=clamp(y,ms.lastGapY-maxDelta,ms.lastGapY+maxDelta);}
      ms.lastGapY=y;return y;};
    const livrePerto=y=>{ms.lastGapY=clamp(y<380?y+155:y-155,
      C.topo+70,C.baixo-70);};
    const intervalo=lerp(1.48,.76,p)*rand(.9,1.12);
    const wParede=t<8?0:.04+.34*p;
    const wSeq=t<14?0:.05+.34*p;
    const wEnxame=t<26?0:.02+.19*p;
    const roll=Math.random();
    if(roll<wParede){
      /* parede com vao que encolhe com o tempo; no fim, um terceiro
         obstaculo fecha ainda mais um dos lados */
      const gapY=gapAlvo(),gap=lerp(222,150,p)+rand(-8,10);
      const k1=pick(kinds),k2=pick(kinds);
      add(k1,W+110,gapY-gap/2-dims[k1][1]/2);
      add(k2,W+110,gapY+gap/2+dims[k2][1]/2);
      if(p>.5&&Math.random()<.75){
        const cima=gapY<380,k3=pick(kinds);
        add(k3,W+110,cima?gapY+gap/2+dims[k2][1]+dims[k3][1]/2+6
          :gapY-gap/2-dims[k1][1]-dims[k3][1]/2-6);}
      ms.nextIn=intervalo;
    }else if(roll<wParede+wSeq){
      /* zigue-zague: 2 e depois 3 em sequencia, alturas alternadas */
      const n=(p>.4&&Math.random()<.2+.6*p)?3:2;
      let y=rand(C.topo+70,C.baixo-70);
      let dir=y<380?1:-1;
      const passo=ms.vel*rand(.5,.62);
      for(let i=0;i<n;i++){
        add(pick(kinds),W+110+i*passo,y);
        livrePerto(y);
        y=clamp(y+dir*rand(140,215),C.topo+62,C.baixo-62);
        if(y<=C.topo+70||y>=C.baixo-70)dir*=-1;else dir*=-1;}
      ms.nextIn=(n-1)*passo/ms.vel+intervalo;
    }else if(roll<wParede+wSeq+wEnxame){
      /* enxame: 3 quase juntos, escalonados, com um vao so */
      const gapY=gapAlvo(),gap=lerp(196,146,p)+rand(-6,8);
      const k1=pick(kinds),k2=pick(kinds),k3=pick(kinds);
      add(k1,W+110,gapY-gap/2-dims[k1][1]/2);
      add(k2,W+110+ms.vel*.24,gapY+gap/2+dims[k2][1]/2);
      const cima=gapY<380;
      add(k3,W+110+ms.vel*.48,cima
        ?gapY+gap/2+dims[k2][1]+dims[k3][1]/2+4
        :gapY-gap/2-dims[k1][1]-dims[k3][1]/2-4);
      ms.nextIn=.48+intervalo*.92;
    }else if(Math.random()<p*.6){
      /* dupla solta no mesmo x, vao encolhendo */
      const gapY=gapAlvo(),gap=lerp(208,154,p)+rand(-8,10);
      const k1=pick(kinds),k2=pick(kinds);
      add(k1,W+110,gapY-gap/2-dims[k1][1]/2);
      add(k2,W+110,gapY+gap/2+dims[k2][1]/2);
      ms.nextIn=intervalo;
    }else{
      const y=rand(C.topo+56,C.baixo-56);
      add(pick(kinds),W+110,y);
      livrePerto(y);
      ms.nextIn=intervalo;
    }},
  devour(e){const ms=this.ms;
    ms.biteT=.5;ms.chewT=1.15;ms.lunge=1;
    burst(e.x,e.y,'#FF5964',30,420);
    burst(e.x,e.y,'#FFF3D6',16,300);
    Sound.dinoBite();Sound.dinoRoar(false);
    Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+6);
    const gx=e.x,gy=e.y;
    eliminate(e,'DEVORADO! 🦖');
    e.x=clamp(gx+170,470,W-80);e.y=clamp(gy,190,H-150);e.vx=e.vy=0;
    e.pushX=e.pushY=0;
    if(aliveList().length===1)
      announce('🏆 '+aliveList()[0].name+' FUGOU DO DINOSSAURO!','','#FFCA45');},
  update(dt){const C=CONFIG.dinossauro,ms=this.ms;
    ms.pressao=clamp(Math.pow(Host.elapsed/58,.82),0,1);
    ms.phase=Host.elapsed>38?3:Host.elapsed>20?2:1;
    const marcos=[[15,'🌪 MAIS OBSTÁCULOS!','Quanto mais tempo vivo, mais coisa pra desviar!'],
      [30,'⚡ APERTOU!','Parede, zigue-zague e enxame — acha o vão!'],
      [45,'🔥 CAOS NA CLAREIRA!','É obstáculo pra todo lado. Não bata em nada!']];
    if(ms.marco<marcos.length&&Host.elapsed>=marcos[ms.marco][0]){
      const m=marcos[ms.marco++];Sound.horn();
      if(ms.marco>=3)Sound.dinoRoar(true);
      burst(W/2,190,'#FFCA45',26,380);
      Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+3);
      announce(m[1],m[2],'#FF4F85');}
    if(!ms.roared){ms.roared=true;Sound.dinoRoar(true);
      Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+3);}
    ms.vel=C.vel0+(C.velMax-C.vel0)*ms.pressao;
    ms.scroll+=ms.vel*dt;
    const prevStep=Math.floor(ms.legPhase/Math.PI);
    ms.legPhase+=dt*(ms.vel/48);
    if(Math.floor(ms.legPhase/Math.PI)!==prevStep){
      Sound.dinoStep();
      if(Host.particles.length<150)
        for(let i=0;i<4;i++)Host.particles.push({
          x:150+rand(-70,110),y:ms.dinoY+rand(-105,125),
          vx:rand(-170,-60),vy:rand(-24,24),life:rand(.35,.65),t:0,
          s:rand(7,13),col:'rgba(214,178,128,.75)',r:rand(0,6),vr:0});}
    ms.biteT=Math.max(0,ms.biteT-dt);
    ms.chewT=Math.max(0,ms.chewT-dt);
    /* obstáculos aparecem na direita e rolam pra esquerda */
    ms.nextIn-=dt;
    if(ms.nextIn<=0)this.spawnObstacle();
    for(const o of ms.obstacles)o.x-=ms.vel*dt;
    ms.obstacles=ms.obstacles.filter(o=>o.x>-190);
    /* o dinossauro avança atrás e mira em quem tá mais pra trás */
    const alive=aliveList();
    const atras=alive.length?alive.slice().sort((a,b)=>a.x-b.x)[0]:null;
    if(atras){
      const alvoY=clamp(atras.y,262,498);
      const maxDy=(92+ms.pressao*62)*dt;
      ms.dinoY+=clamp(alvoY-ms.dinoY,-maxDy,maxDy);}
    const nearestX=atras?atras.x:9999;
    const lungeAlvo=clamp((575-nearestX)/230,0,1);
    ms.lunge=lerp(ms.lunge,Math.max(lungeAlvo,ms.biteT>0?1:0),
      Math.min(1,dt*5));
    ms.bocaX=C.bocaBase+ms.pressao*58+ms.lunge*38;
    for(const e of participants()){
      e.dashCd=Math.max(0,e.dashCd-dt);
      e.dashT=Math.max(0,e.dashT-dt);
      e.stun=Math.max(0,e.stun-dt);
      e.slowT=Math.max(0,e.slowT-dt);
      e.emoteCd=Math.max(0,e.emoteCd-dt);
      if(e.emote){e.emote.t+=dt;if(e.emote.t>1.5)e.emote=null;}
      if(e.ghost){
        const sp=440;
        e.vx=lerp(e.vx,e.input.x*sp,Math.min(1,dt*7));
        e.vy=lerp(e.vy,e.input.y*sp,Math.min(1,dt*7));
        e.x=clamp(e.x+e.vx*dt,70,W-50);
        e.y=clamp(e.y+e.vy*dt,120,H-90);
        if(Math.abs(e.vx)>24)e.face=e.vx>0?1:-1;
        continue;}
      if(!e.alive)continue;
      e.dangerT=Math.max(0,e.dangerT-dt);
      /* corre sozinho pra direita: posição base + joystick adianta/atrasa;
         cima/baixo desvia livre na faixa de areia */
      const ix=e.stun>0?0:clamp(e.input.x,-1,1);
      const iy=e.stun>0?0:clamp(e.input.y,-1,1);
      const desiredX=clamp(e.baseX+ix*258,438,1142);
      const targetVx=clamp((desiredX-e.x)*C.recupera,-455,455);
      e.vx=lerp(e.vx,targetVx,Math.min(1,dt*6));
      e.vy=lerp(e.vy,iy*C.desvioVel,Math.min(1,dt*8));
      const damp=Math.exp(-5.2*dt);e.pushX*=damp;e.pushY*=damp;
      e.x+=(e.vx+e.pushX)*dt;
      e.y+=(e.vy+e.pushY)*dt;
      e.x=Math.min(e.x,1162);
      if(e.y<C.topo){e.y=C.topo;e.vy=Math.abs(e.vy)*.55;e.squash=.18;}
      if(e.y>C.baixo){e.y=C.baixo;e.vy=-Math.abs(e.vy)*.55;e.squash=.18;}
      e.face=1;
      /* poeira da corrida pra direita */
      if(Math.random()<dt*11&&Host.particles.length<150)
        Host.particles.push({x:e.x-18,y:e.y+18,vx:rand(-210,-110),
          vy:rand(-26,26),life:rand(.3,.55),t:0,s:rand(5,10),
          col:'rgba(237,235,255,.5)',r:rand(0,6),vr:0});
    }
    /* colisão entre corredores: ombrada joga o rival pra trás/lado */
    const vivos=aliveList();
    for(let i=0;i<vivos.length;i++)for(let j=i+1;j<vivos.length;j++){
      const a=vivos[i],b=vivos[j];
      let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      const min=a.r+b.r;
      if(d===0){dx=1;dy=0;d=1;}
      if(d<min){
        const nx=dx/d,ny=dy/d,overlap=(min-d)/2;
        a.x-=nx*overlap;a.y-=ny*overlap;
        b.x+=nx*overlap;b.y+=ny*overlap;
        if(a.dashT>0&&b.dashT<=0){
          a.dashT=0;b.pushX+=nx*520-210;b.pushY+=ny*520;
          b.squash=.34;hitPlayer(b,a,520);}
        else if(b.dashT>0&&a.dashT<=0){
          b.dashT=0;a.pushX-=nx*520+210;a.pushY-=ny*520;
          a.squash=.34;hitPlayer(a,b,520);}
        else if(Math.random()<dt*8)Sound.thump(.16);
      }}
    /* bater no obstáculo NÃO mata: ele empurra o bonequinho pra
       esquerda (pro dinossauro) enquanto o mundo rola; sair de lado
       escapa e a corrida recupera a posição */
    for(const e of aliveList()){
      const wasPushed=e.pushed;e.pushed=false;
      for(const o of ms.obstacles){
        if(o.x+o.w/2<e.x-e.r&&!o.passed.has(e.id)){
          o.passed.add(e.id);
          if(!o.hitBy.has(e.id))e.dinoCleared++;}
        const rr=e.r*.82;
        const penL=(e.x+rr)-(o.x-o.w/2),penR=(o.x+o.w/2)-(e.x-rr);
        const penT=(e.y+rr)-(o.y-o.h/2),penB=(o.y+o.h/2)-(e.y-rr);
        if(penL<=0||penR<=0||penT<=0||penB<=0)continue;
        const minPen=Math.min(penL,penR,penT,penB);
        if(minPen===penL){
          e.x=o.x-o.w/2-rr;e.pushed=true;
          e.vx=Math.min(e.vx,-ms.vel*.94);e.pushX=Math.min(e.pushX,0);
        }else if(minPen===penT){e.y=o.y-o.h/2-rr;e.vy=-Math.abs(e.vy)*.5;}
        else if(minPen===penB){e.y=o.y+o.h/2+rr;e.vy=Math.abs(e.vy)*.5;}
        else{e.x=o.x+o.w/2+rr;e.vx=Math.max(e.vx,80);}
        e.squash=Math.max(e.squash,.24);
        if(!o.hitBy.has(e.id)){
          o.hitBy.add(e.id);o.rachado=true;
          Sound.thump(.42);Sound.scrape();
          floater(e.x,e.y-58,'BATEU!','#FF8FA3');
          if(!e.isHost&&!e.isBot)sendTo(e.id,{k:'vib',ms:110});
          burst(o.x-o.w/2,e.y,'#E8C48F',10,220);}
        if(e.pushed&&Math.random()<dt*20&&Host.particles.length<150)
          Host.particles.push({x:e.x+16,y:e.y+16,vx:rand(-50,50),
            vy:rand(-40,40),life:rand(.3,.5),t:0,s:rand(5,10),
            col:'rgba(214,178,128,.85)',r:rand(0,6),vr:0});
      }
      e.y=clamp(e.y,C.topo,C.baixo);
      if(e.x<ms.bocaX+185&&e.dangerT<=0){
        e.dangerT=2.4;
        floater(e.x,e.y-62,'⚠ CORRE!','#FF4757');
        Sound.beep(true);
        if(!e.isHost&&!e.isBot)sendTo(e.id,{k:'vib',ms:[70,40,70]});}
      /* encostou na boca = devorado */
      const mx=ms.bocaX-24,my=ms.dinoY;
      const ell=((e.x-mx)/82)**2+((e.y-my)/108)**2;
      if(ell<1&&e.x<ms.bocaX+40)this.devour(e);
    }
    /* tomates dos fantasmas fazem o corredor tropeçar pra trás */
    for(const p of Host.projectiles){
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      for(const e of aliveList()){
        if(e.id===p.from||p.dead)continue;
        if(dist(p.x,p.y,e.x,e.y)<e.r+14){
          p.dead=true;
          const thrower=Host.entities.get(p.from);
          if(thrower)thrower.stats.tomatoHits++;
          e.stun=Math.max(e.stun,.45);e.pushX-=270;e.squash=.36;
          burst(e.x,e.y,'#ff4757',18,280);Sound.splat();
          floater(e.x,e.y-50,'TOMATE!','#ff8fa3');
          if(!e.isHost&&!e.isBot)sendTo(e.id,{k:'vib',ms:120});}}
      if(p.x<10||p.x>W-10||p.y<10||p.y>H-10)p.dead=true;}
    Host.projectiles=Host.projectiles.filter(p=>!p.dead);
    aliveList().forEach(e=>e.metric=this.metric(e));},
  /* bot desvia dos obstáculos que vêm da direita, com erro humano */
  botThink(b,dt){const ms=this.ms,C=CONFIG.dinossauro;
    const skill=b.botSkill||.85;
    b.botErroT=Math.max(0,(b.botErroT||0)-dt);
    if(b.botErroT<=0)b.botErro=0;
    b.botPlanT=(b.botPlanT||0)-dt;
    if(b.botPlanT<=0){
      b.botPlanT=.16;
      /* erro ocasional: mira um pouco pro lado errado por meio segundo */
      const pressao=ms.pressao||0;
      const pErro=clamp(.015+pressao*.17,0,.19)*(1.35-skill)*
        (Host.elapsed<10?.35:1);
      if(Math.random()<pErro*3.2){
        b.botErro=(Math.random()<.5?-1:1)*rand(54,96+pressao*38);
        b.botErroT=rand(.32,.6+pressao*.15);}
      let bestY=b.y,bestScore=1e18;
      for(let cy=C.topo+8;cy<=C.baixo-8;cy+=26){
        let score=Math.abs(cy-b.y)*.58+Math.abs(cy-(380+Math.sin(b.phase*2.7)*132))*.16;
        for(const o of ms.obstacles){
          const dx=o.x-b.x;
          if(dx<-70||dx>730)continue;
          const folga=o.h/2+56;
          const dy=Math.abs(cy-o.y);
          if(dy<folga)score+=(folga-dy)*(dx<180?5.2:dx<360?3.1:1.55);
        }
        if(b.x<600){
          const dyM=Math.abs(cy-ms.dinoY);
          if(dyM<175)score+=(175-dyM)*(b.x<470?2.6:1.25);}
        for(const o of aliveList()){
          if(o===b)continue;
          const d=Math.hypot(o.x-b.x,cy-o.y);
          if(d<96)score+=(96-d)*1.7;}
        if(score<bestScore){bestScore=score;bestY=cy;}}
      b.botTy=clamp(bestY+(b.botErro||0),C.topo,C.baixo);}
    const rival=aliveList().filter(o=>o!==b)
      .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
    if(rival&&b.dashCd<=0&&b.x>540&&dist(b.x,b.y,rival.x,rival.y)<94&&
        Math.random()<dt*1.15){
      const dx=rival.x-b.x,dy=rival.y-b.y,d=Math.hypot(dx,dy)||1;
      b.input={x:dx/d,y:dy/d};tryDash(b);return;}
    const ix=b.x<565?1:clamp((b.baseX+42+(ms.pressao||0)*38-b.x)/190,-.35,.78);
    b.input={x:ix,y:clamp((b.botTy-b.y)/78,-1,1)};},
  endCheck(){return aliveList().length<=1;},
  metric(e){const vivo=e.alive&&!e.ghost;
    return Math.round((vivo?Host.elapsed:e.survived)*3)+
      (e.dinoCleared||0)*2+e.ko*15+(vivo?40+Math.round(e.x/12):0);},
  detail(e){return (e.alive&&!e.ghost?'FUGOU DO DINOSSAURO!':
      'devorado aos '+Math.round(e.survived)+'s')+
      ' • '+(e.dinoCleared||0)+' obstáculos desviados';},
  padSub(e){const ms=this.ms;
    return e.ghost?'fantasma • jogue tomates em quem corre!':
      e.pushed?'⚠ BATEU — SAI DE LADO!':
      e.x<ms.bocaX+205?'⚠ PERTO DA BOCA — CORRE PRA DIREITA!':
      '🦖 ↑↓ desvia • botão = ombrada!';},
  draw(){const ms=this.ms,t=performance.now()/1000;
    drawDinoWorld(ms,t);
    for(const o of ms.obstacles.slice().sort((a,b)=>a.y-b.y))
      drawObstacleTop(o);
    /* anquilossauro azul gigante atrás, à esquerda, boca na linha */
    const open=clamp(.34+.26*Math.sin(t*3.4)+ms.lunge*.5,0,1.05);
    const dinoImg=assetImg('cenas/dinossauro/dinossauro.png');
    if(dinoImg){/* sprite ilustrado: boca encostada na linha bocaX,
        bob/squash/rotacao dao vida; desenho em codigo e a reserva */
      const dw=640+ms.lunge*36,dh=dw*dinoImg.height/dinoImg.width;
      const bob=Math.sin(ms.legPhase*2)*5;
      actx.fillStyle='rgba(70,44,16,.3)';
      actx.beginPath();
      actx.ellipse(ms.bocaX-dw*.42,ms.dinoY+dh*.36,dw*.4,dh*.13,0,0,7);
      actx.fill();
      actx.save();
      actx.translate(ms.bocaX-dw*.485,ms.dinoY+bob);
      actx.rotate(clamp((ms.dinoY-380)/900,-.08,.08)+Math.sin(ms.legPhase)*.012);
      const sq=1+Math.sin(ms.legPhase*2)*.015;
      actx.scale(sq,1/sq);
      actx.drawImage(dinoImg,-dw/2,-dh/2,dw,dh);
      actx.restore();}
    else drawDino(actx,{x:ms.bocaX-250,y:ms.dinoY,ang:clamp((ms.dinoY-380)/900,-.08,.08),
      legPhase:ms.legPhase,biteT:ms.biteT,chewT:ms.chewT,
      open,scale:1.22},t);
    if(ms.vel>452&&Host.phase==='play'){
      actx.strokeStyle='rgba(255,255,255,.32)';actx.lineWidth=3;
      actx.lineCap='round';
      for(let i=0;i<7;i++){
        const sx=((i*271-ms.scroll*1.6)%(W+240)+(W+240))%(W+240)-120;
        const sy=190+((i*83)%380);
        actx.beginPath();actx.moveTo(sx,sy);
        actx.lineTo(sx+54+((i*37)%40),sy);actx.stroke();}}},
  drawTop(){}
});
