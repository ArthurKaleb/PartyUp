'use strict';
/* ================= ENTREGA NAS NUVENS (aviões) =================
   O avião NUNCA para: o joystick só curva. O botão solta uma caixa
   de paraquedas que cai levando a velocidade do avião e sendo
   empurrada pelo vento — o desafio é calcular o momento de soltar
   pra pousar na ilha-alvo. Na mosca vale mais, ilha dourada vale
   muito mais, zepelim dourado é alvo móvel e nuvem esconde tudo.
   Sem tiro e sem coração: não é Tanques com asas. */
MODES.push(
{ id:'avioes',name:'ENTREGA NAS NUVENS',time:75,noExtras:true,
  controls:'🕹️ Curva o avião (ele nunca para!) • 🔘 solta a caixa',
  objective:'Solte a caixa na ilha-alvo: na mosca vale mais!',
  desc:'O avião nunca para: o joystick só curva! Solte a caixa de '+
    'paraquedas calculando velocidade e vento pra pousar na ilha-alvo. '+
    'Na mosca vale mais — e o zepelim dourado é alvo móvel!',
  /* limites do voo (dentro da moldura de nuvens do cenário) */
  BX0:64,BX1:W-64,BY0:112,BY1:H-64,
  vento(){const ms=this.ms;let x=ms.wind.x,y=ms.wind.y;
    if(ms.gust&&ms.gust.t>0){x+=Math.cos(ms.gust.ang)*ms.gust.forca;
      y+=Math.sin(ms.gust.ang)*ms.gust.forca;}
    return{x,y};},
  velocidade(e){const C=CONFIG.avioes;
    return C.vel*(this.ms.phase>=3?1.08:1)*(e.speedMul||1)*
      (e.slowT>0?.55:1)*(1-.14*Math.abs(e.avBank||0));},
  /* onde a caixa pousa se soltar AGORA (mesma conta da queda real):
     velocidade inicial = a do avião, paraquedas freia até a
     velocidade do vento ao longo da queda */
  previsao(e){const C=CONFIG.avioes,T=C.queda,k=1.15,w=this.vento();
    const spd=this.velocidade(e);
    const v0x=Math.cos(e.avAng)*spd,v0y=Math.sin(e.avAng)*spd;
    const f=(1-Math.exp(-k*T))/k;
    return{x:e.x+w.x*T+(v0x-w.x)*f,y:e.y+w.y*T+(v0y-w.y)*f,v0x,v0y,wx:w.x,wy:w.y};},
  init(){const C=CONFIG.avioes;
    this.ms={phase:1,crates:[],puffs:[],pads:[],zep:null,zepAt:17,zepN:0,
      goldAt:21,gust:null,gustAt:rand(27,33),windT:rand(13,17),
      wind:{x:rand(-40,40),y:rand(-26,26)},
      clouds:[{x:300,y:215,r:118,vx:15},{x:985,y:195,r:102,vx:-12},
        {x:645,y:525,r:128,vx:10},{x:235,y:545,r:92,vx:17}]};
    this.ms.pads.push(this.novoAlvo(false,365,305));
    this.ms.pads.push(this.novoAlvo(false,915,465));
    spawnCorners(460,205);
    participants().forEach(e=>{e.avPts=0;e.avEntregas=0;e.avMosca=0;
      e.avBank=0;e.avBumpCd=0;e.avTrailT=0;e.avPlanT=0;e.avAlvo=null;
      e.speedMul=e.isBot?.97:1;e.dashCd=.5;e.invuln=0;
      e.avAng=Math.atan2(H/2-e.y,W/2-e.x);
      e.vx=Math.cos(e.avAng)*C.vel;e.vy=Math.sin(e.avAng)*C.vel;});},
  novoAlvo(gold,fx,fy){const ms=this.ms;let x=fx,y=fy;
    if(x==null){for(let t=0;t<24;t++){x=rand(165,W-165);y=rand(185,H-150);
      const longe=ms.pads.every(p=>p.dead||dist(x,y,p.x,p.y)>330);
      if(longe)break;}}
    return{x,y,r:gold?56:78,gold:!!gold,t:0,vida:16,spawnT:0,dead:false,respawnT:0};},
  onDash(e){const C=CONFIG.avioes,p=this.previsao(e);
    e.dashCd=C.cd+(e.isBot?rand(.1,.55):0);
    this.ms.crates.push({x0:e.x,y0:e.y,v0x:p.v0x,v0y:p.v0y,wx:p.wx,wy:p.wy,
      landX:p.x,landY:p.y,t:0,from:e.id,phase:rand(0,6.28)});
    e.squash=-.16;e.sqV=-1.2;Sound.dash();
    burst(e.x,e.y,'rgba(255,255,255,.9)',5,110);
    return true;},
  entregar(e,pad,d){ /* pousou numa ilha */
    const mosca=d<=32;
    const pts=pad.gold?(mosca?8:5):(mosca?4:2);
    e.avPts+=pts;e.avEntregas++;if(mosca)e.avMosca++;
    burst(pad.x,pad.y,'#FFCA45',mosca?30:18,380);
    burst(pad.x,pad.y,COLORS[e.avatar.color]||'#FF4F85',16,300);
    floater(pad.x,pad.y-86,(mosca?'NA MOSCA! +':'+')+pts,
      mosca?'#FFCA45':'#FFFFFF');
    if(mosca){Sound.goal();Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+2);}
    else Sound.pop();
    if(!e.isHost)sendTo(e.id,{k:'vib',ms:mosca?140:70});
    pad.dead=true;pad.respawnT=.7;},
  update(dt){const ms=this.ms,C=CONFIG.avioes;
    phaseCheck(ms,Host.elapsed>38?'Vento mais forte e aviões mais rápidos!':
      'O zepelim dourado vem aí!');
    /* relógios que o stepPhysics cuidaria (este jogo tem física
       própria de voo, então desce tudo aqui — nada congela) */
    for(const e of participants()){
      e.dashCd=Math.max(0,e.dashCd-dt);e.invuln=Math.max(0,e.invuln-dt);
      e.spawnShieldT=Math.max(0,(e.spawnShieldT||0)-dt);
      e.stun=Math.max(0,e.stun-dt);e.slowT=Math.max(0,e.slowT-dt);
      e.spinT=Math.max(0,e.spinT-dt);e.avBumpCd=Math.max(0,(e.avBumpCd||0)-dt);}
    /* vento base muda de tempos em tempos; ventania é o evento */
    ms.windT-=dt;
    if(ms.windT<=0){ms.windT=rand(13,18);
      const a=rand(0,6.28),m=rand(24,54)*(ms.phase>=3?1.5:1);
      ms.wind={x:Math.cos(a)*m,y:Math.sin(a)*m};
      floater(W/2,128,'🍃 o vento mudou','#dff3ff');}
    if(Host.elapsed>=ms.gustAt){ms.gustAt=Host.elapsed+rand(25,31);
      ms.gust={t:3,ang:rand(0,6.28),forca:ms.phase>=3?190:150};
      announce('💨 VENTANIA!','O vento empurra avião e caixa!','#42DDB0');
      Sound.horn();}
    if(ms.gust&&ms.gust.t>0){ms.gust.t-=dt;
      if(Math.random()<dt*26&&Host.particles.length<150)
        Host.particles.push({x:rand(60,W-60),y:rand(110,H-60),
          vx:Math.cos(ms.gust.ang)*620,vy:Math.sin(ms.gust.ang)*620,
          life:.45,t:0,s:rand(10,20),col:'rgba(255,255,255,.75)',
          r:ms.gust.ang,vr:0});}
    /* ilha dourada de tempos em tempos */
    if(Host.elapsed>=ms.goldAt){ms.goldAt=Host.elapsed+rand(24,30);
      const alvo=ms.pads.filter(p=>!p.dead)
        .sort((a,b)=>(a.vida-a.t)-(b.vida-b.t))[0];
      if(alvo&&!alvo.gold){Object.assign(alvo,this.novoAlvo(true));
        announce('⭐ ILHA DOURADA!','Entrega lá vale muito mais!','#FFCA45');
        Sound.horn();burst(alvo.x,alvo.y,'#FFCA45',26,360);}}
    /* alvos: envelhecem, somem e renascem em outro lugar */
    for(const pad of ms.pads){
      if(pad.dead){pad.respawnT-=dt;
        if(pad.respawnT<=0)Object.assign(pad,this.novoAlvo(false));
        continue;}
      pad.t+=dt;pad.spawnT=Math.min(1,pad.spawnT+dt*2.6);
      if(pad.t>=pad.vida){burst(pad.x,pad.y,'rgba(255,255,255,.85)',12,220);
        Object.assign(pad,this.novoAlvo(false));}}
    /* zepelim dourado atravessa a arena (alvo móvel) */
    if(!ms.zep&&ms.zepN<2&&Host.elapsed>=ms.zepAt){
      const dir=ms.zepN%2===0?1:-1;
      ms.zep={x:dir>0?-170:W+170,y:rand(215,H-215),vx:dir*58,hitBy:new Set()};
      ms.zepN++;ms.zepAt=Host.elapsed+30;
      announce('🎈 ZEPPELIM DOURADO!','Pousa uma caixa nele: +5!','#FFCA45');
      Sound.horn();}
    if(ms.zep){ms.zep.x+=ms.zep.vx*dt;
      if(ms.zep.x<-220||ms.zep.x>W+220)ms.zep=null;}
    /* bots pilotam pelo botThink daqui (29-bots deixa este jogo em paz) */
    for(const e of participants())
      if(e.isBot&&e.alive&&!e.ghost)this.botThink(e,dt);
    /* voo: sempre pra frente, joystick só curva */
    const w=this.vento();
    for(const e of aliveList()){
      const mag=Math.hypot(e.input.x,e.input.y);
      if(mag>.18&&e.stun<=0){
        const want=Math.atan2(e.input.y,e.input.x);
        let da=want-e.avAng;da=Math.atan2(Math.sin(da),Math.cos(da));
        e.avAng+=clamp(da,-C.curva*dt,C.curva*dt);
        e.avBank=lerp(e.avBank||0,clamp(da,-1,1),Math.min(1,dt*8));
      }else e.avBank=lerp(e.avBank||0,0,Math.min(1,dt*5));
      const spd=this.velocidade(e);
      e.vx=Math.cos(e.avAng)*spd+w.x*.4;
      e.vy=Math.sin(e.avAng)*spd+w.y*.4;
      e.x+=e.vx*dt;e.y+=e.vy*dt;
      e.face=Math.cos(e.avAng)>=0?1:-1;
      /* parede de nuvem: rebate o rumo, sem dano */
      let bateu=false;
      if(e.x<this.BX0){e.x=this.BX0;e.avAng=Math.PI-e.avAng;bateu=true;}
      if(e.x>this.BX1){e.x=this.BX1;e.avAng=Math.PI-e.avAng;bateu=true;}
      if(e.y<this.BY0){e.y=this.BY0;e.avAng=-e.avAng;bateu=true;}
      if(e.y>this.BY1){e.y=this.BY1;e.avAng=-e.avAng;bateu=true;}
      if(bateu){e.avAng=Math.atan2(Math.sin(e.avAng),Math.cos(e.avAng));
        e.squash=.2;Sound.thump(.12);
        burst(e.x,e.y,'rgba(255,255,255,.9)',7,150);}
      /* rastro de fumaça branca (igual à capa) */
      e.avTrailT-=dt;
      if(e.avTrailT<=0){e.avTrailT=.05;
        ms.puffs.push({x:e.x-Math.cos(e.avAng)*58,y:e.y-Math.sin(e.avAng)*58,
          t:0,life:.8,r0:7,r1:23,col:'255,255,255',a:.30});
        if(ms.puffs.length>230)ms.puffs.shift();}}
    /* esbarrão entre aviões: desvia os dois e bagunça a mira */
    const vivos=aliveList();
    for(let i=0;i<vivos.length;i++)for(let j=i+1;j<vivos.length;j++){
      const a=vivos[i],b=vivos[j];
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d>0&&d<68){const nx=dx/d,ny=dy/d,push=(68-d)/2;
        a.x-=nx*push;a.y-=ny*push;b.x+=nx*push;b.y+=ny*push;
        const desvia=(e,ang)=>{let da=ang-e.avAng;
          da=Math.atan2(Math.sin(da),Math.cos(da));e.avAng+=da*.38;};
        desvia(a,Math.atan2(-ny,-nx));desvia(b,Math.atan2(ny,nx));
        if(a.avBumpCd<=0&&b.avBumpCd<=0){a.avBumpCd=b.avBumpCd=.5;
          a.squash=b.squash=.26;Sound.thump(.3);
          burst((a.x+b.x)/2,(a.y+b.y)/2,'#FFFFFF',10,220);}}}
    /* fantasmas (entrou no meio) voam e jogam tomate como sempre */
    for(const e of participants())if(e.ghost){
      e.x=clamp(e.x+e.input.x*430*dt,36,W-36);
      e.y=clamp(e.y+e.input.y*430*dt,80,H-36);
      e.vx=e.input.x*430;e.vy=e.input.y*430;
      if(Math.abs(e.vx)>24)e.face=e.vx>0?1:-1;}
    for(const p of Host.projectiles){p.x+=p.vx*dt;p.y+=p.vy*dt;
      for(const e of vivos){if(e.id===p.from||p.dead)continue;
        if(dist(p.x,p.y,e.x,e.y)<e.r+16){p.dead=true;
          const t=Host.entities.get(p.from);
          if(t)t.stats.tomatoHits++;
          e.slowT=1.5;e.stun=Math.max(e.stun,.45);e.squash=.34;
          burst(e.x,e.y,'#ff4757',16,280);Sound.splat();
          floater(e.x,e.y-52,'TOMATE!','#ff8fa3');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:120});}}
      if(p.x<8||p.x>W-8||p.y<8||p.y>H-8)p.dead=true;}
    Host.projectiles=Host.projectiles.filter(p=>!p.dead);
    /* caixas caindo */
    for(const c of ms.crates){c.t+=dt;
      if(c.t<C.queda)continue;
      c.dead=true;
      const dono=participants().find(o=>o.id===c.from);
      let pontuou=false;
      if(dono&&ms.zep&&!ms.zep.hitBy.has(dono.id)){
        const dx=(c.landX-ms.zep.x)/118,dy=(c.landY-ms.zep.y)/56;
        if(dx*dx+dy*dy<1){pontuou=true;ms.zep.hitBy.add(dono.id);
          dono.avPts+=5;dono.avEntregas++;
          burst(c.landX,c.landY,'#FFCA45',30,400);
          floater(c.landX,c.landY-70,'NO ZEPPELIM! +5','#FFCA45');
          Sound.goal();
          if(!dono.isHost)sendTo(dono.id,{k:'vib',ms:160});}}
      if(dono&&!pontuou)for(const pad of ms.pads){
        if(pad.dead)continue;
        const d=dist(c.landX,c.landY,pad.x,pad.y);
        if(d<=pad.r){this.entregar(dono,pad,d);pontuou=true;break;}}
      if(!pontuou){ /* ploFT no mar */
        ms.puffs.push({x:c.landX,y:c.landY,t:0,life:.7,r0:10,r1:34,
          col:'190,235,255',a:.55});
        burst(c.landX,c.landY,'#bfeaff',10,190);Sound.splat();
        floater(c.landX,c.landY-34,'PLOFT!','#bfeaff');}}
    ms.crates=ms.crates.filter(c=>!c.dead);
    for(const p of ms.puffs)p.t+=dt;
    ms.puffs=ms.puffs.filter(p=>p.t<p.life);
    /* nuvens à deriva (escondem avião e alvo) */
    const cv=ms.phase>=2?1.45:1;
    for(const cl of ms.clouds){cl.x+=cl.vx*cv*dt;
      if(cl.x>W+cl.r*1.4)cl.x=-cl.r*1.4;
      if(cl.x<-cl.r*1.4)cl.x=W+cl.r*1.4;}
    aliveList().forEach(e=>e.metric=this.metric(e));},
  botThink(b,dt){const ms=this.ms,skill=b.botSkill||.85;
    b.avPlanT-=dt;
    if(b.avPlanT<=0||!b.avAlvo||b.avAlvo.dead){b.avPlanT=.45;
      const alvos=ms.pads.filter(p=>!p.dead);
      b.avAlvo=alvos.sort((p,q)=>
        (dist(b.x,b.y,p.x,p.y)/(p.gold?.45:1))-
        (dist(b.x,b.y,q.x,q.y)/(q.gold?.45:1)))[0]||null;}
    const alvo=b.avAlvo;
    let tx=W/2,ty=H/2;
    if(alvo){/* mira no ponto de onde a caixa cai no alvo:
                alvo menos o deslocamento previsto da queda */
      const p=this.previsao(b);
      tx=alvo.x-(p.x-b.x);ty=alvo.y-(p.y-b.y);
      /* erro de mira do bot: gira devagar, menor quanto melhor ele é */
      const err=(1.05-skill)*120;
      tx+=Math.sin(Host.elapsed*1.3+b.phase*7)*err;
      ty+=Math.cos(Host.elapsed*1.1+b.phase*5)*err;
      /* solta quando a previsão cai dentro do alvo (com folga do nível) */
      if(b.dashCd<=0&&dist(p.x,p.y,alvo.x,alvo.y)<alvo.r*(.3+.55*skill))
        tryDash(b);}
    /* não voa pra fora: perto da borda rumo pra fora, volta pro meio */
    const margem=150;
    if((b.x<this.BX0+margem&&Math.cos(b.avAng)<-.35)||
       (b.x>this.BX1-margem&&Math.cos(b.avAng)>.35)||
       (b.y<this.BY0+margem&&Math.sin(b.avAng)<-.35)||
       (b.y>this.BY1-margem&&Math.sin(b.avAng)>.35)){tx=W/2;ty=H/2;}
    const dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy)||1;
    b.input={x:dx/d,y:dy/d};},
  metric(e){return (e.avPts||0)*10+(e.avMosca||0)*3;},
  detail(e){return (e.avEntregas||0)+' entrega(s) • '+
    (e.avMosca||0)+' na mosca • '+(e.avPts||0)+' pts';},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':
    '📦 '+(e.avPts||0)+' pts • botão = SOLTAR!';},
  draw(){drawScene('avioes');const ms=this.ms,C=CONFIG.avioes;
    /* ilhas-alvo */
    for(const pad of ms.pads){if(pad.dead)continue;
      const esc=easeOutBack(pad.spawnT,1.6);
      const tam=(pad.gold?168:212)*esc;
      actx.beginPath();actx.ellipse(pad.x+8,pad.y+tam*.36,tam*.44,tam*.16,0,0,7);
      actx.fillStyle='rgba(8,60,110,.28)';actx.fill();
      if(!drawAssetObj('cenas/avioes/objetos/ilha.png',pad.x,pad.y,tam,tam*1.02)){
        actx.beginPath();actx.arc(pad.x,pad.y,pad.r+22,0,7);
        actx.fillStyle='#f2d492';actx.fill();
        actx.beginPath();actx.arc(pad.x,pad.y,pad.r+8,0,7);
        actx.fillStyle='#57c84e';actx.fill();
        for(const[rr,col]of[[pad.r,'#e63b47'],[pad.r*.68,'#ffffff'],
            [pad.r*.42,'#e63b47'],[pad.r*.2,'#ffffff']]){
          actx.beginPath();actx.arc(pad.x,pad.y,rr,0,7);
          actx.fillStyle=col;actx.fill();}}
      if(pad.gold){const pulso=1+Math.sin(Host.elapsed*6)*.06;
        actx.beginPath();actx.arc(pad.x,pad.y,(pad.r+16)*pulso,0,7);
        actx.lineWidth=7;actx.strokeStyle='#FFCA45';actx.stroke();
        actx.font='34px "Fredoka"';actx.textAlign='center';
        const sy=pad.y-pad.r-34+Math.sin(Host.elapsed*4)*5;
        actx.fillStyle='#100E24';actx.fillText('★',pad.x+2,sy+2);
        actx.fillStyle='#FFCA45';actx.fillText('★',pad.x,sy);}
      /* relógio da ilha: arco encolhendo em volta */
      const resta=clamp(1-pad.t/pad.vida,0,1);
      actx.beginPath();
      actx.arc(pad.x,pad.y,pad.r+30,-Math.PI/2,-Math.PI/2+resta*Math.PI*2);
      actx.lineWidth=6;actx.lineCap='round';
      actx.strokeStyle=resta<.25?'rgba(255,90,90,.9)':'rgba(255,255,255,.75)';
      actx.stroke();}
    /* rastro de fumaça */
    for(const p of ms.puffs){const k=p.t/p.life;
      actx.beginPath();actx.arc(p.x,p.y,lerp(p.r0,p.r1,k),0,7);
      actx.fillStyle='rgba('+p.col+','+(p.a*(1-k))+')';actx.fill();}
    /* marca de onde a caixa pousa se soltar agora (cor do dono) */
    for(const e of Host.phase==='play'?aliveList():[]){
      const p=this.previsao(e),col=COLORS[e.avatar.color]||'#FF4F85';
      actx.save();actx.globalAlpha=e.dashCd<=0?.95:.32;
      actx.strokeStyle=col;actx.lineWidth=4;actx.lineCap='round';
      actx.setLineDash([7,7]);actx.lineDashOffset=-Host.elapsed*36;
      actx.beginPath();actx.arc(p.x,p.y,17+Math.sin(Host.elapsed*5+e.phase)*2.5,0,7);
      actx.stroke();actx.setLineDash([]);
      actx.beginPath();actx.arc(p.x,p.y,4,0,7);actx.fillStyle=col;actx.fill();
      actx.restore();}
    /* zepelim dourado */
    if(ms.zep){const z=ms.zep,bob=Math.sin(Host.elapsed*1.6)*7;
      actx.beginPath();actx.ellipse(z.x+16,z.y+86,120,26,0,0,7);
      actx.fillStyle='rgba(8,60,110,.25)';actx.fill();
      actx.save();actx.translate(z.x,z.y+bob);
      if(z.vx<0)actx.scale(-1,1);
      const img=assetImg('cenas/avioes/objetos/zepelim.png');
      if(img)actx.drawImage(img,-135,-77,270,154);
      else{actx.beginPath();actx.ellipse(0,0,128,56,0,0,7);
        const g=actx.createLinearGradient(0,-56,0,56);
        g.addColorStop(0,'#ffe066');g.addColorStop(1,'#e08a00');
        actx.fillStyle=g;actx.fill();
        actx.lineWidth=5;actx.strokeStyle='#100E24';actx.stroke();
        actx.fillStyle='#e63b47';actx.fillRect(-128,-10,256,20);}
      actx.restore();}
    /* sombras dos aviões no mar lá embaixo */
    for(const e of aliveList()){
      actx.save();actx.translate(e.x+18,e.y+34);actx.rotate(e.avAng);
      actx.beginPath();actx.ellipse(0,0,58,30,0,0,7);
      actx.fillStyle='rgba(8,50,100,.30)';actx.fill();actx.restore();}
    /* aviões tingidos na cor do dono; piloto vai no cockpit, por cima */
    for(const e of aliveList()){
      const col=COLORS[e.avatar.color]||'#FF4F85';
      const spr=tintedAsset('cenas/avioes/objetos/aviao.png',col);
      actx.save();actx.translate(e.x,e.y);actx.rotate(e.avAng);
      /* inclinação da curva: asa encurta do lado de dentro */
      actx.scale(1,1-.26*Math.abs(e.avBank||0));
      if(spr){const w2=172,h2=w2*768/1020;
        actx.drawImage(spr,-.625*w2,-.5*h2,w2,h2);}
      else{actx.fillStyle=col;actx.strokeStyle='#100E24';actx.lineWidth=5;
        actx.beginPath();actx.roundRect(-26,-66,52,132,24);actx.fill();actx.stroke();
        actx.beginPath();actx.ellipse(6,0,66,27,0,0,7);actx.fill();actx.stroke();
        actx.beginPath();actx.arc(18,0,21,0,7);
        actx.fillStyle='#334155';actx.fill();actx.stroke();}
      actx.restore();}
    /* caixas de paraquedas caindo */
    for(const c of ms.crates){
      const k=1.15,t=c.t;
      const x=c.x0+c.wx*t+(c.v0x-c.wx)*(1-Math.exp(-k*t))/k;
      const y=c.y0+c.wy*t+(c.v0y-c.wy)*(1-Math.exp(-k*t))/k;
      const f=t/C.queda,s=lerp(48,31,f);
      const dono=participants().find(o=>o.id===c.from);
      const col=dono?(COLORS[dono.avatar.color]||'#FF4F85'):'#FF4F85';
      /* sombra + anel fechando no ponto do pouso */
      actx.beginPath();actx.ellipse(c.landX,c.landY,26*f+6,11*f+3,0,0,7);
      actx.fillStyle='rgba(8,50,100,.32)';actx.fill();
      actx.beginPath();actx.arc(c.landX,c.landY,lerp(44,15,f),0,7);
      actx.lineWidth=4;actx.strokeStyle=col;actx.stroke();
      const balanco=Math.sin(Host.elapsed*5+c.phase)*.14;
      actx.save();actx.translate(x,y);actx.rotate(balanco);
      /* paraquedas na cor do dono */
      const pw=s*1.5;
      actx.beginPath();actx.ellipse(0,-s*.95,pw/2,s*.52,0,Math.PI,0);
      actx.closePath();actx.fillStyle=col;actx.fill();
      actx.lineWidth=3.5;actx.strokeStyle='#100E24';actx.stroke();
      actx.beginPath();actx.ellipse(0,-s*.95,pw/6,s*.52,0,Math.PI,0);
      actx.closePath();actx.fillStyle='rgba(255,255,255,.85)';actx.fill();
      actx.strokeStyle='rgba(16,14,36,.8)';actx.lineWidth=2.5;
      actx.beginPath();
      actx.moveTo(-pw/2,-s*.95);actx.lineTo(-s*.32,-s*.2);
      actx.moveTo(pw/2,-s*.95);actx.lineTo(s*.32,-s*.2);
      actx.moveTo(0,-s*1.42);actx.lineTo(0,-s*.2);actx.stroke();
      if(!drawAssetObj('cenas/avioes/objetos/caixa.png',0,0,s,s*.75)){
        actx.fillStyle='#c47b33';actx.strokeStyle='#100E24';actx.lineWidth=3.5;
        actx.beginPath();actx.roundRect(-s/2,-s*.38,s,s*.76,5);
        actx.fill();actx.stroke();}
      actx.restore();}},
  drawTop(){const ms=this.ms;
    /* nuvens por cima de tudo: esconderijo de verdade */
    for(const cl of ms.clouds){
      const bob=Math.sin(Host.elapsed*.9+cl.r)*5;
      actx.save();actx.globalAlpha=.94;
      const img=assetImg('cenas/avioes/objetos/nuvem.png');
      if(img)actx.drawImage(img,cl.x-cl.r*1.25,cl.y-cl.r*.74+bob,cl.r*2.5,cl.r*1.48);
      else{actx.fillStyle='rgba(255,255,255,.95)';
        for(const[ox,oy,rr]of[[-.55,.1,.55],[0,-.18,.72],[.55,.08,.58],[0,.22,.66]]){
          actx.beginPath();actx.arc(cl.x+ox*cl.r,cl.y+oy*cl.r+bob,rr*cl.r,0,7);
          actx.fill();}}
      actx.restore();}
    /* bússola do vento (canto superior esquerdo, abaixo do HUD) */
    const w=this.vento(),mag=Math.hypot(w.x,w.y);
    if(mag>8){const ang=Math.atan2(w.y,w.x);
      actx.save();actx.translate(96,104);
      actx.fillStyle='rgba(13,42,110,.55)';
      actx.beginPath();actx.roundRect(-62,-21,124,42,21);actx.fill();
      actx.save();actx.translate(-34,0);actx.rotate(ang);
      actx.strokeStyle='#FFFFFF';actx.lineWidth=5;actx.lineCap='round';
      actx.beginPath();actx.moveTo(-13,0);actx.lineTo(13,0);
      actx.moveTo(4,-8);actx.lineTo(14,0);actx.lineTo(4,8);actx.stroke();
      actx.restore();
      actx.font='800 19px Nunito';actx.textAlign='center';
      actx.fillStyle='#FFFFFF';
      actx.fillText(ms.gust&&ms.gust.t>0?'VENTANIA!':'vento',20,7);
      actx.restore();}}
});
