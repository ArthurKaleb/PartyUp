'use strict';

/* ================= CORRIDA DE OBSTÁCULOS =================
   Plataforma lateral de caverna (referência do Arthur, 28/12/2026):
   4 trilhas empilhadas entre vigas escuras, auto-run pra direita,
   caixas de madeira laranja no chão e no teto de cada trilha e
   grama verde na base da trilha de baixo. Botão inverte a
   gravidade (chão ↔ teto, corpo gira até ficar de cabeça pra
   baixo); encostar na caixa elimina. Adaptado do teste arquivado
   Gravidade Maluca, com caixas no lugar das serras. */
MODES.push(
{ id:'obstaculos',name:'CORRIDA DE OBSTÁCULOS',time:60,semTempo:true,noExtras:true,
  controls:'Você corre pra direita sozinho! Botão = INVERTER a gravidade (chão ↔ teto) • Joystick ←→ adianta/atrasa!',
  objective:'Inverta a gravidade e desvie: caixa bloqueia e leva pra trás, quem sair da esquerda perde!',
  desc:'Quatro trilhas de caverna empilhadas, uma pra cada herói, e a pista\nnão para! Botão inverte a gravidade: corra no chão ou de cabeça pra\nbaixo no teto pra escapar das caixas. Invertendo junto do vizinho,\nvocês TROMBAM na viga entre as trilhas!',
  cfg:{vel0:330,velMax:560,grav:2300,flipCd:.28,caixa:53,heroi:56},
  /* proporções medidas na referência do Arthur (28/12/2026, foto das
     4 trilhas): trilha livre 155, viga 28, personagem 70 de altura,
     caixa 66 — trilha = 2,21× o personagem, caixa = 0,43 da trilha e
     0,94 do personagem, viga = 0,18 da trilha. Na arena 1280x720 com
     HUD de 61px no lugar da viga grossa de cima: viga 61–83, trilhas
     livres de 124 entre vigas de 22 (0,177), herói de 56 (124/2,21),
     caixa de 53 (0,43 da trilha); sobra 15px entre o herói na
     superfície oposta e a caixa, como na foto. Chão da última trilha
     em 645 = topo da grama (645–658), viga grossa embaixo (658–720).
     Geometria = vigas do fundo (cenas/obstaculos/fundo.webp). */
  lane(i){const ceil=83+i*146;return{ceil,floor:ceil+124,
    ceilY:ceil+28,floorY:ceil+96};},
  init(){const C=this.cfg;
    this.ms={phase:1,scroll:0,vel:C.vel0,crates:[],crateId:0,marco:0,
      pressao:0,laneNext:[1.2,1.8,2.4,3.0],bumpCd:{},
      laneTail:[null,null,null,null],laneSpawnAt:[-9,-9,-9,-9]};
    participants().forEach((e,i)=>{
      e.obsLane=i%4;e.obsDir=1;e.obsVy=0;e.obsAng=0;
      e.grounded=true;e.flipAt=-9;e.obsCleared=0;e.obsDist=0;e.pushX=0;
      e.baseX=310;e.x=e.baseX;e.y=this.lane(e.obsLane).floorY;
      e.vx=e.vy=0;e.face=1;e.botErroFlip=0;e.botErroCrate=0;
      /* o herói é desenhado pelo próprio modo (girando com a
         gravidade); e.r minúsculo apaga o desenho padrão em pé
         sem tirar etiqueta/emote — fantasma volta ao tamanho normal */
      e.r=.01;});
    announce('📦 CORRIDA DE OBSTÁCULOS!','Botão inverte: chão ou teto, desvie das caixas!','#FF8A1E');},
  /* botão = inverte a gravidade do próprio herói */
  onDash(e){const C=this.cfg;
    if(e.stun>0)return true;
    e.dashCd=C.flipCd;e.dashT=.16;e.squash=-.2;
    e.obsDir*=-1;e.grounded=false;e.flipAt=Host.elapsed;
    e.obsVy=e.obsDir*260;
    Sound.dash();
    burst(e.x,e.y-e.obsDir*26,'rgba(255,178,84,.9)',8,170);
    return true;},
  /* tamanhos da MESMA caixa (decisão do Arthur, 30/12/2026): todas
     idênticas à base em cor/estilo/padrão, variação só de tamanho —
     base 58×54, longa 116×54 (comprimento de duas), alta 58×64.
     Alta calibrada: trilha livre 124 e herói 56, então 64 deixa
     60px de passagem na superfície oposta (4px de folga visual);
     80 fecharia a passagem e sobreporia o herói do outro lado. */
  crateSize(kind){return kind==='longa'?{w:116,h:54,nome:'caixa-longa'}:
    kind==='alta'?{w:58,h:64,nome:'caixa-alta'}:{w:58,h:54,nome:'caixa'};},
  spawnCrate(laneIdx){
    const ms=this.ms,t=Host.elapsed;
    const p=clamp(Math.pow(t/56,.85),0,1);ms.pressao=p;
    /* padrões justos: chão e teto NUNCA no mesmo x — o desencontro
       é de pelo menos ~0,5s de pista, tempo de inverter, pousar
       e inverter de novo (recarga .28s + travessia ~.17s) */
    const side=Math.random()<.5?1:-1;
    const roll=Math.random(),lados=[];
    if(roll<.14+.30*p){
      /* dupla desencontrada: inverte, respira, inverte */
      lados.push([side,0],[-side,rand(.55,.68)]);
    }else if(roll<.14+.30*p+.05+.24*p){
      /* zigue-zague triplo no fim: ritmo de inversão */
      const passo=rand(.54,.64);
      lados.push([side,0],[-side,passo],[side,passo]);
    }else if(roll<.14+.30*p+.05+.24*p+.10*p){
      /* par na mesma superfície: segura no lado livre */
      lados.push([side,0],[side,rand(.42,.5)]);
    }else lados.push([side,0]);
    /* tamanho de cada caixa do padrão: longa/alta entram mais com
       a pressão; no triplo, no máximo uma longa (ritmo de inversão
       não vira parede). O passo entre centros cresce com as
       larguras pra manter a MESMA folga borda-a-borda de antes —
       janela de reação idêntica, caixa comprida não rouba tempo. */
    const pat=[];let longas=0;
    for(const[sd,passoSeg]of lados){
      const r=Math.random();
      let kind=r<.18+.14*p?'longa':r<.32+.26*p?'alta':'base';
      if(kind==='longa'&&lados.length===3&&longas>=1)kind='base';
      if(kind==='longa')longas++;
      const sz=this.crateSize(kind);
      const prev=pat[pat.length-1];
      const dx=prev?prev[1]+ms.vel*passoSeg+(prev[3]+sz.w)/2-58:0;
      pat.push([sd,dx,kind,sz.w,sz.h]);}
    /* o padrão seguinte não encavala no anterior: entre a última
       caixa do padrão passado e a primeira deste vão pelo menos
       .55s de pista (lados opostos) ou .40s (mesmo lado) — sem
       isso, triplo + spawn rápido punha chão e teto a ~70px */
    const tail=ms.laneTail[laneIdx];
    if(tail){
      const earliest=ms.laneSpawnAt[laneIdx]+tail[1]/ms.vel+
        ((tail[3]||58)/2+pat[0][3]/2-58)/ms.vel+
        (pat[0][0]!==tail[0]?.55:.40);
      if(t<earliest){ms.laneNext[laneIdx]=earliest-t;return;}}
    const L=this.lane(laneIdx);
    for(const[sd,dx,kind,w,h]of pat)
      ms.crates.push({id:++ms.crateId,lane:laneIdx,side:sd,kind,w,h,
        x:W+90+dx,y:sd>0?L.floor-h/2:L.ceil+h/2,passed:new Set()});
    ms.laneTail[laneIdx]=pat[pat.length-1];
    ms.laneSpawnAt[laneIdx]=t;
    ms.laneNext[laneIdx]=lerp(2.6,1.45,p)*rand(.88,1.14);},
  crateHit(e,c){ /* caixa não some nem empurra: ela BLOQUEIA.
       O jogador fica preso nela, sendo levado pra trás junto,
       até inverter pra outra superfície ou sair da esquerda. */
    if(e.obsBlockedBy===c)return;
    e.obsBlockedBy=c;e.squash=.42;
    burst(e.x+24,e.y,'#FF8A1E',16,300);
    Sound.scrape();Sound.thump(.45);
    floater(e.x,e.y-52,'BLOQUEADO! 📦','#FF8A1E');
    if(!e.isHost&&!e.isBot)sendTo(e.id,{k:'vib',ms:110});},
  foraDaPista(e){const gx=e.x,gy=e.y;
    eliminate(e,'LEVADO PRA FORA! 📦');
    e.r=HERO_R;e.obsBlockedBy=null;
    e.x=clamp(gx+90,150,W-80);e.y=gy;e.vx=e.vy=0;e.pushX=0;
    if(aliveList().length===1&&participants().length>1)
      announce('🏆 '+aliveList()[0].name+' VENCEU A CORRIDA!','','#FFCA45');},
  update(dt){const C=this.cfg,ms=this.ms;
    /* bots são dirigidos daqui (depois do updateBots genérico):
       sobrescreve o input e inverte na hora de desviar */
    for(const b of participants())
      if(b.isBot&&b.alive&&!b.ghost)this.botThink(b,dt);
    ms.pressao=clamp(Math.pow(Host.elapsed/56,.85),0,1);
    ms.phase=Host.elapsed>38?3:Host.elapsed>20?2:1;
    const marcos=[[15,'📦 MAIS CAIXAS!','Chão e teto ao mesmo tempo — inverte!'],
      [20,'🌑 ESCURECENDO!','A caverna apaga: só dá pra ver caixa de perto!'],
      [30,'⚡ ACELEROU!','A pista tá rápida, não pisca!'],
      [45,'🔥 CAOS NA CAVERNA!','Zigue-zague de caixa pra todo lado!']];
    if(ms.marco<marcos.length&&Host.elapsed>=marcos[ms.marco][0]){
      const m=marcos[ms.marco++];Sound.horn();
      burst(W/2,150,'#FF8A1E',26,380);
      Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+3);
      announce(m[1],m[2],'#FF8A1E');}
    ms.vel=C.vel0+(C.velMax-C.vel0)*ms.pressao;
    ms.scroll+=ms.vel*dt;
    /* caixas nascem na direita e rolam pra esquerda */
    for(let i=0;i<4;i++){ms.laneNext[i]-=dt;
      if(ms.laneNext[i]<=0)this.spawnCrate(i);}
    for(const c of ms.crates)c.x-=ms.vel*dt;
    ms.crates=ms.crates.filter(c=>c.x>-140);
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
        e.y=clamp(e.y+e.vy*dt,110,H-70);
        if(Math.abs(e.vx)>24)e.face=e.vx>0?1:-1;
        continue;}
      if(!e.alive)continue;
      const L=this.lane(e.obsLane);
      /* corre sozinho: joystick ←→ adianta/atrasa na trilha */
      const ix=e.stun>0?0:clamp(e.input.x,-1,1);
      const desiredX=clamp(e.baseX+ix*118,150,560);
      e.vx=lerp(e.vx,clamp((desiredX-e.x)*4.2,-480,480),Math.min(1,dt*7));
      e.pushX*=Math.exp(-4.6*dt);
      if(e.obsBlockedBy){
        const c=e.obsBlockedBy;
        /* soltou ao inverter pra outra superfície ou caixa saiu */
        if((c.side>0)!==(e.obsDir>0)||c.x<-80)e.obsBlockedBy=null;
        else{e.x=c.x-42-((c.w||58)-58)/2;e.vx=-ms.vel;}}
      if(!e.obsBlockedBy)e.x=clamp(e.x+(e.vx+e.pushX)*dt,58,640);
      if(e.x<=66){this.foraDaPista(e);continue;}
      e.obsDist=ms.scroll+(e.x-e.baseX);
      /* gravidade própria: cai pro chão ou pro teto da trilha */
      e.obsVy+=e.obsDir*C.grav*dt;
      e.obsVy=clamp(e.obsVy,-980,980);
      e.y+=e.obsVy*dt;
      const wasGrounded=e.grounded;e.grounded=false;
      if(e.obsDir>0&&e.y>=L.floorY){e.y=L.floorY;
        if(!wasGrounded&&e.obsVy>260){e.squash=.3;Sound.thump(.14);
          burst(e.x,L.floor-4,'rgba(237,226,200,.75)',6,130);}
        e.obsVy=0;e.grounded=true;}
      if(e.obsDir<0&&e.y<=L.ceilY){e.y=L.ceilY;
        if(!wasGrounded&&e.obsVy<-260){e.squash=.3;Sound.thump(.14);
          burst(e.x,L.ceil+4,'rgba(237,226,200,.75)',6,130);}
        e.obsVy=0;e.grounded=true;}
      e.y=clamp(e.y,L.ceilY,L.floorY);
      e.vy=e.obsVy;e.face=1;
      /* giro do corpo: de cabeça pra baixo no teto, contínuo */
      const alvo=e.obsDir<0?Math.PI:0;
      let dAng=alvo-(e.obsAng||0);
      while(dAng>Math.PI)dAng-=Math.PI*2;
      while(dAng<-Math.PI)dAng+=Math.PI*2;
      e.obsAng=(e.obsAng||0)+dAng*Math.min(1,dt*13);
      /* poeira da corrida na superfície */
      if(e.grounded&&Math.random()<dt*12&&Host.particles.length<150)
        Host.particles.push({x:e.x-16,y:e.y+e.obsDir*26,vx:rand(-230,-130),
          vy:-e.obsDir*rand(8,42),life:rand(.25,.5),t:0,s:rand(5,10),
          col:'rgba(237,226,200,.5)',r:rand(0,6),vr:0});
    }
    /* TROMBADA na fronteira: vizinhos de trilhas adjacentes que invertem
       um em direção ao outro ao mesmo tempo (um pro chão da trilha de
       cima, outro pro teto da de baixo) se batem na viga entre elas.
       Quem inverteu por último ganha a trombada: empurra o outro pra
       trás e atordoa rapidinho. */
    const vivos=aliveList();
    for(const a of vivos)for(const b of vivos){
      if(b.obsLane!==a.obsLane+1)continue;
      const key=a.id+'|'+b.id;
      if((ms.bumpCd[key]||0)>Host.elapsed)continue;
      const frenteAFronteira=a.obsDir>0&&b.obsDir<0;
      const inverteramJuntos=Math.abs(a.flipAt-b.flipAt)<.45&&
        Host.elapsed-Math.max(a.flipAt,b.flipAt)<.6;
      if(frenteAFronteira&&inverteramJuntos&&Math.abs(a.x-b.x)<82){
        ms.bumpCd[key]=Host.elapsed+1.1;
        const vencedor=a.flipAt>b.flipAt?a:b;
        const perdedor=vencedor===a?b:a;
        perdedor.pushX-=300;perdedor.stun=Math.max(perdedor.stun,.38);
        perdedor.squash=.42;vencedor.pushX+=170;vencedor.squash=-.14;
        hitPlayer(perdedor,vencedor,430);
        const bx=(a.x+b.x)/2,by=this.lane(a.obsLane).floor+11;
        burst(bx,by,'#FFFFFF',16,300);
        floater(bx,by-44,'TROMBADA!','#FFCA45');
        Sound.thump(.5);}}
    /* caixas: encostou, bateu (vira fantasminha). Caixa de colisão
       generosa: herói no teto passa longe da caixa do chão */
    for(const e of aliveList()){
      for(const c of ms.crates){
        if(c.lane!==e.obsLane)continue;
        if(c.x+(c.w||58)/2-2<e.x-17&&!c.passed.has(e.id)){
          c.passed.add(e.id);e.obsCleared++;}
        if(Math.abs(c.x-e.x)<42+((c.w||58)-58)/2&&
           Math.abs(c.y-e.y)<38+((c.h||54)-54)/2){
          this.crateHit(e,c);break;}}}
    /* tomates dos fantasmas: tropeça e atrasa, sem matar */
    for(const p of Host.projectiles){
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      for(const e of aliveList()){
        if(e.id===p.from||p.dead)continue;
        if(dist(p.x,p.y,e.x,e.y)<36){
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
  /* bot: olha a próxima caixa da própria trilha e inverte a tempo,
     com reação por habilidade e erro ocasional (inverte tarde) */
  /* ESCURIDÃO (pedido do Arthur, 30/12/2026): quem fica vivo por
     muito tempo corre no escuro, iluminado pelo próprio halo, e só
     enxerga caixa de perto. Começa aos 20s (com aviso), fecha
     devagar até os 48s — sem apagar de repente. Halo final de
     265px: na velocidade máxima (560px/s) a caixa entra na luz
     ~0,42s antes de encostar; inverter leva ~0,17s, sobra janela
     justa de reação. Fantasma tem halo menor (150px), visível o
     bastante pra mirar tomate sem revelar a pista toda. */
  escuro(){const t=Host.elapsed;
    const k=clamp((t-20)/28,0,1),suave=k*k*(3-2*k);
    return{amt:suave,alpha:.90*suave,raio:lerp(360,265,suave)};},
  botThink(b,dt){const ms=this.ms,skill=b.botSkill||.85;
    b.input={x:clamp((b.baseX+30-b.x)/160,-.4,.7),y:0};
    if(b.ghost||!b.alive||b.dashCd>0||b.stun>0)return;
    const pressao=ms.pressao||0;
    const prox=ms.crates.filter(c=>c.lane===b.obsLane&&
        c.x+(c.w||58)/2>b.x-30)
      .sort((p,q)=>p.x-q.x)[0];
    if(!prox)return;
    const naMinhaSuperficie=(prox.side>0)===(b.obsDir>0);
    const distX=prox.x-b.x;
    /* distância de reação: bot bom inverte mais tarde (mais estilo),
       bot fraco inverte cedo; erro = espera demais de vez em quando */
    if(b.botErroFlip>0)b.botErroFlip-=dt;
    /* no escuro o bot só reage ao que o halo dele alcança —
       nada de desviar de caixa invisível */
    const reage=Math.min(ms.vel*lerp(.62,.34,skill)*rand(.92,1.1),
      this.escuro().raio-30);
    if(naMinhaSuperficie&&distX<reage+((prox.w||58)-58)/2){
      const pErro=clamp(.02+pressao*.13,0,.15)*(1.35-skill)*
        (Host.elapsed<9?.3:1);
      /* erro sorteado UMA vez por caixa (não a cada frame) */
      if(b.botErroCrate!==prox.id){b.botErroCrate=prox.id;
        if(Math.random()<pErro)b.botErroFlip=rand(.2,.36);}
      if(b.botErroFlip>0)return;
      /* não inverte pra cima de outra caixa: numa dupla desencontrada,
         inverter cedo demais cruza a caixa anterior ainda ao lado —
         espera ela passar, salvo se a atual já está em cima */
      const destinoOcupado=ms.crates.some(c=>c.lane===b.obsLane&&
        c.id!==prox.id&&(c.side>0)!==(b.obsDir>0)&&
        Math.abs(c.x-b.x)<78+((c.w||58)-58)/2);
      if(destinoOcupado&&distX>58)return;
      tryDash(b);return;}
    /* caixa na outra superfície: fica onde está. (Antes o bot
       invertia de volta no meio do voo, ainda na frente da caixa
       que tinha acabado de desviar — morria sozinho aos ~7s.) */},
  endCheck(){return participants().length>1&&aliveList().length<=1;},
  metric(e){const vivo=e.alive&&!e.ghost;
    return Math.round((vivo?Host.elapsed:e.survived)*3)+
      (e.obsCleared||0)*3+Math.round((e.obsDist||0)/120)+
      e.ko*15+(vivo?70:0);},
  detail(e){return (e.alive&&!e.ghost?'SOBREVIVEU À CAVERNA!':
      'levado pra fora aos '+Math.round(e.survived)+'s')+
      ' • '+(e.obsCleared||0)+' caixas desviadas • '+
      Math.round((e.obsDist||0)/50)+'m';},
  padSub(e){return e.ghost?'fantasma • jogue tomates em quem corre!':
      e.obsDir<0?'🙃 no teto! botão = voltar pro chão':
      '🔃 botão = INVERTER pro teto!';},
  draw(){const ms=this.ms;
    /* PARALLAX do fundo (pedido do Arthur, 30/12/2026), 2 velocidades:
       parede de rocha/cristais distante a 0,30×,
       estrutura da pista (areia, vigas, grama) a 1× junto com
       caixas/heróis. As vigas VISUAIS ficam nas mesmas faixas da
       colisão (só a textura rola, as bordas não saem do lugar), então
       a leitura instantânea não muda. Camadas são tiles espelhados
       de 2560px (loop sem emenda) fatiados da arte aprovada — fundo
       vivo com menos contraste. Sem as camadas, cai no fundo fixo. */
    {const longe=assetImg('cenas/obstaculos/fundo-longe.webp');
     const estr=assetImg('cenas/obstaculos/fundo-estrutura.webp');
     if(longe&&estr){
       const camada=(img,fator)=>{const tw=img.naturalWidth;
         const sx=((ms.scroll*fator)%tw+tw)%tw;
         const w1=Math.min(W,tw-sx);
         actx.drawImage(img,sx,0,w1,H,0,0,w1,H);
         if(w1<W)actx.drawImage(img,0,0,W-w1,H,w1,0,W-w1,H);};
       camada(longe,.30);
       camada(estr,1);
     }else drawScene('obstaculos');}
    /* SEM decoração dentro das trilhas (decisão do Arthur,
       30/12/2026): cristais/tocha/tesouro rolando no caminho
       pareciam obstáculo pra desviar e confundiam a leitura.
       Dentro da trilha só existe a caixa. */
    /* setas da pista rolando nas vigas (sensação de velocidade) */
    actx.save();
    actx.fillStyle='rgba(255,255,255,.20)';
    for(let i=0;i<4;i++){const L=this.lane(i);
      for(const surfY of[L.ceil-11]){
        for(let k=0;k<9;k++){
          const sx=((k*168-ms.scroll)%(W+168)+(W+168))%(W+168)-84;
          actx.beginPath();
          actx.moveTo(sx,surfY-6);actx.lineTo(sx+15,surfY);
          actx.lineTo(sx,surfY+6);actx.lineTo(sx+5,surfY);
          actx.closePath();actx.fill();}}}
    actx.restore();
    /* etiqueta da trilha na esquerda: número+símbolo do dono */
    for(const e of participants()){
      if(e.ghost)continue;
      const L=this.lane(e.obsLane),col=COLORS[e.avatar.color]||'#FF4F85';
      actx.save();
      actx.fillStyle='rgba(10,16,48,.72)';
      actx.beginPath();actx.roundRect(10,(L.ceil+L.floor)/2-16,52,32,9);
      actx.fill();
      actx.lineWidth=3;actx.strokeStyle=col;actx.stroke();
      actx.font='800 19px Nunito';actx.textAlign='center';
      actx.fillStyle='#FFFFFF';
      actx.fillText((e.num||'?')+' '+(e.symbol||''),36,(L.ceil+L.floor)/2+7);
      actx.restore();}
    /* caixas de madeira (imagem; reserva desenhada só se faltar) */
    for(const c of ms.crates){
      /* sombra macia na superfície da caixa */
      actx.save();actx.fillStyle='rgba(10,0,25,.30)';
      actx.beginPath();
      actx.ellipse(c.x,c.y+(c.side>0?1:-1)*(((c.h||54)/2)-2),
        (c.w||58)/2-5,6,0,0,7);actx.fill();
      actx.restore();
      /* caixa com volume (tampa visível); no teto ela vira de
         cabeça pra baixo, assentada na viga. Todas idênticas à
         base (cor/estilo/padrão), variação só de TAMANHO
         (decisão do Arthur, 30/12/2026): base, longa, alta */
      {const sz=this.crateSize(c.kind);
       if(drawAssetObj('cenas/obstaculos/objetos/'+sz.nome+'.png',
          c.x,c.y,sz.w,sz.h,c.side>0?0:Math.PI))continue;}
      actx.save();actx.translate(c.x,c.y);
      {const w=(c.w||58)-5,h=(c.h||54)-5;
       actx.fillStyle='#E87722';actx.strokeStyle='#100E24';actx.lineWidth=4;
       actx.fillRect(-w/2,-h/2,w,h);actx.strokeRect(-w/2,-h/2,w,h);
       actx.lineWidth=6;actx.strokeStyle='#B85A14';
       actx.strokeRect(-w/2+9,-h/2+9,w-18,h-18);
       actx.beginPath();actx.moveTo(-w/2+9,-h/2+9);
       actx.lineTo(w/2-9,h/2-9);actx.moveTo(w/2-9,-h/2+9);
       actx.lineTo(-w/2+9,h/2-9);actx.stroke();}
      actx.restore();}
    /* heróis girando com a gravidade (desenho do modo; o padrão
       em pé fica apagado pelo e.r minúsculo, fantasma é o padrão) */
    for(const e of participants()){
      if(e.ghost||!e.alive)continue;
      const col=COLORS[e.avatar.color]||'#FF4F85';
      const vr=28,speed=Math.hypot(e.vx,e.vy); /* herói 56 = trilha/2,21 */
      const bob=e.grounded?Math.abs(Math.sin(Host.elapsed*10.5+e.phase))*4:0;
      const walkSq=e.grounded?
        (.5-Math.abs(Math.sin(Host.elapsed*10.5+e.phase)))*.09:0;
      actx.drawImage(glowSprite(col+'66'),
        e.x-vr*1.5,e.y+vr*.72-vr*.62,vr*3,vr*1.24);
      drawHero(actx,e.avatar,e.x,
        e.y-e.obsDir*bob+(e.squash+walkSq)*vr*.32,vr*2,{
        squash:clamp(e.squash+walkSq,-.42,.4),
        stretch:clamp(speed/3200,0,.09)+(e.dashT>0?.12:0),
        dirX:speed>8?e.vx/speed:1,dirY:speed>8?e.vy/speed:0,
        alpha:1,outline:true,
        tilt:(e.obsAng||0)+clamp(e.vx/2600,-.18,.18)});}
    /* linhas de velocidade no caos final */
    if(ms.vel>470&&Host.phase==='play'){
      actx.strokeStyle='rgba(255,255,255,.30)';actx.lineWidth=3;
      actx.lineCap='round';
      for(let i=0;i<8;i++){
        const sx=((i*271-ms.scroll*1.7)%(W+240)+(W+240))%(W+240)-120;
        const sy=100+((i*83)%540);
        actx.beginPath();actx.moveTo(sx,sy);
        actx.lineTo(sx+58+((i*37)%42),sy);actx.stroke();}}},
  /* escuridão por cima de tudo do modo (drawTop roda depois dos
     heróis/fantasmas; partículas, textos e HUD ficam por cima e
     continuam legíveis). Véu escuro com um furo de luz suave em
     cada jogador vivo — caixa longe some, caixa perto acende. */
  drawTop(){const esc=this.escuro();
    if(esc.alpha<=.01||Host.phase!=='play')return;
    if(!this._darkCv){this._darkCv=document.createElement('canvas');
      this._darkCv.width=W;this._darkCv.height=H;}
    const cv=this._darkCv,c=cv.getContext('2d');
    c.clearRect(0,0,W,H);
    c.globalCompositeOperation='source-over';
    c.fillStyle='rgba(3,5,18,'+esc.alpha.toFixed(3)+')';
    c.fillRect(0,0,W,H);
    c.globalCompositeOperation='destination-out';
    for(const e of participants()){
      const vivo=e.alive&&!e.ghost;
      if(!vivo&&!e.ghost)continue;
      const r=vivo?esc.raio:150;
      const g=c.createRadialGradient(e.x,e.y,r*.18,e.x,e.y,r);
      g.addColorStop(0,'rgba(0,0,0,1)');
      g.addColorStop(.55,'rgba(0,0,0,.92)');
      g.addColorStop(1,'rgba(0,0,0,0)');
      c.fillStyle=g;
      c.beginPath();c.arc(e.x,e.y,r,0,7);c.fill();}
    actx.drawImage(cv,0,0);
    /* brilho quente no centro de cada halo: herói iluminado */
    actx.save();actx.globalCompositeOperation='lighter';
    for(const e of participants()){
      if(!e.alive||e.ghost)continue;
      const r=esc.raio*.62;
      const g=actx.createRadialGradient(e.x,e.y,4,e.x,e.y,r);
      g.addColorStop(0,'rgba(255,190,110,'+(.20*esc.amt).toFixed(3)+')');
      g.addColorStop(1,'rgba(255,190,110,0)');
      actx.fillStyle=g;
      actx.beginPath();actx.arc(e.x,e.y,r,0,7);actx.fill();}
    actx.restore();}
}
);


