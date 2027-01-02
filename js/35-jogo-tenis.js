'use strict';
/* ================= TÊNIS 2 CONTRA 2 =================
   Duplas de verdade: cada time defende seu lado da quadra e ninguém
   cruza a rede. Joystick anda e mira; o botão rebate — o momento do
   clique e a direção do joystick decidem onde a bola cai. Saque tem
   que quicar antes de devolver, dois quiques é ponto, fora é ponto
   do outro. Nos 15s finais a bola dourada vale 2. */
MODES.push(
{ id:'tenis',name:'TÊNIS 2 CONTRA 2',time:90,noExtras:true,
  controls:'🕹️ Anda e mira • 🔘 rebate na hora certa',
  objective:'Duplas: rebata pro outro lado e faça mais pontos!',
  desc:'Tênis de duplas: cada time no seu lado da rede. O joystick '+
    'anda e mira, o botão rebate — clique na hora certa pra smash! '+
    'Dois quiques ou bola fora é ponto do outro time.',
  /* quadra casada com o fundo.webp (linhas brancas da imagem) */
  Q:{x0:108,x1:W-108,y0:84,y1:H-84,rede:W/2,servico:322},
  init(){const list=participants();
    this.ms={phase:1,score:[0,0],state:'saque',serveT:1.7,serverIdx:0,
      pontoT:0,golden:false,goldenAvisou:false,rings:[],trail:[],
      ball:{x:W/2,y:H/2,z:0,vx:0,vy:0,vz:0,lastTeam:-1,bounces:0,
        isServe:false,rally:0}};
    list.forEach((e,i)=>{e.team=i%2;e.tnHits=0;e.tnSwingT=0;e.speedMul=1;});
    if(list.length===3){const solo=list.find(e=>
      list.filter(o=>o.team===e.team).length===1);
      if(solo)solo.speedMul=1.14;}
    this.posicionar();},
  servidor(){const list=participants();
    return list[this.ms.serverIdx%list.length];},
  posicionar(){const ms=this.ms,byTeam=[[],[]];
    participants().forEach(e=>byTeam[e.team].push(e));
    byTeam.forEach((team,ti)=>team.forEach((e,i)=>{
      const dir=ti===0?-1:1;
      if(team.length===1){e.x=W/2+dir*330;e.y=H/2;}
      else if(i===0){e.x=W/2+dir*392;e.y=H/2+(ti===0?118:-118);}
      else{e.x=W/2+dir*168;e.y=H/2+(ti===0?-118:118);}
      e.vx=e.vy=0;e.face=ti===0?1:-1;}));
    const s=this.servidor();
    if(s){s.x=W/2+(s.team===0?-452:452);
      s.y=H/2+((ms.score[0]+ms.score[1])%2===0?92:-92);s.face=s.team===0?1:-1;}
    ms.state='saque';ms.serveT=1.35;
    const b=ms.ball;b.vx=b.vy=b.vz=0;b.z=0;b.bounces=0;b.rally=0;
    b.isServe=true;b.lastTeam=s?s.team:-1;
    if(s){b.x=s.x+s.face*34;b.y=s.y;}},
  lancarSaque(){const ms=this.ms,b=ms.ball,s=this.servidor();
    if(!s)return;
    const dir=s.team===0?1:-1;
    /* caixa de saque diagonal: lado oposto ao do sacador */
    const tx=W/2+dir*rand(120,215);
    const ty=H/2+(s.y<H/2?rand(38,150):-rand(38,150));
    const T=1.16;
    b.vx=(tx-b.x)/T;b.vy=(ty-b.y)/T;b.vz=CONFIG.tenis.grav*T/2;
    b.bounces=0;b.isServe=true;b.lastTeam=s.team;ms.state='jogo';
    s.tnSwingT=.3;s.squash=-.2;Sound.kick(.45);
    floater(s.x,s.y-64,'SAQUE!','#FFFFFF');},
  onDash(e){const ms=this.ms,b=ms.ball;
    e.dashCd=CONFIG.dashCd.tenis;e.tnSwingT=.3;
    const dir=e.team===0?1:-1;
    const pode=ms.state==='jogo'&&b.lastTeam!==e.team&&
      dist(e.x,e.y,b.x,b.y)<84&&b.z<110&&
      (e.team===0?b.x<this.Q.rede+30:b.x>this.Q.rede-30)&&
      !(b.isServe&&b.bounces===0);
    if(!pode){Sound.dash();return true;} /* raquetada no vento */
    const mag=Math.hypot(e.input.x,e.input.y);
    const prof=mag<.15?.72:clamp(.5+e.input.x*dir*.5,0,1);
    const tx=this.Q.rede+dir*(118+prof*332);
    const ty=clamp(b.y+(mag<.15?0:e.input.y*365),this.Q.y0+42,this.Q.y1-42);
    const dAlvo=dist(b.x,b.y,tx,ty);
    let T=clamp(dAlvo/600,.72,1.06);
    T*=(ms.phase>=3?.9:ms.phase>=2?.94:1)*Math.pow(.985,b.rally);
    T=Math.max(T,.6);
    const perfeito=dist(e.x,e.y,b.x,b.y)<56&&b.z>28&&b.z<80;
    if(perfeito){T*=.72;floater(e.x,e.y-66,'SMASH! 💥','#FFCA45');
      Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+2.5);}
    b.vx=(tx-b.x)/T;b.vy=(ty-b.y)/T;b.vz=CONFIG.tenis.grav*T/2;
    b.bounces=0;b.isServe=false;b.lastTeam=e.team;b.rally++;
    e.tnHits++;e.squash=-.22;e.sqV=-1.4;
    burst(b.x,b.y-b.z,perfeito?'#FFCA45':'#FFFFFF',perfeito?18:10,300);
    Sound.kick(perfeito?.65:.45);
    return true;},
  ponto(team,motivo){const ms=this.ms;
    if(ms.state==='ponto')return;
    ms.score[team]+=ms.golden?2:1;ms.state='ponto';ms.pontoT=1.3;
    const nome=team===0?'AZUL':'VERMELHO';
    announce((ms.golden?'⭐ PONTO DOBRADO ':'🎾 PONTO ')+nome+'!',
      (motivo?motivo+' • ':'')+ms.score[0]+' × '+ms.score[1],
      team===0?'#00C2FF':'#FF5964');
    Sound.goal();Sound.cheer();
    participants().filter(e=>e.team===team)
      .forEach(e=>{e.squash=-.3;e.sqV=-2;});
    for(let i=0;i<4;i++)burst(rand(200,W-200),rand(150,320),
      pick(['#FF4F85','#42DDB0','#FFCA45','#00C2FF']),20,400);
    ms.serverIdx++;},
  update(dt){const ms=this.ms,b=ms.ball,Q=this.Q;
    phaseCheck(ms,Host.elapsed>38?'Bola ainda mais rápida!':
      'Rally mais rápido!');
    if(!ms.goldenAvisou&&Host.t<=15.5){ms.goldenAvisou=true;ms.golden=true;
      announce('⭐ BOLA DOURADA!','Ponto vale 2 até o fim!','#FFCA45');
      Sound.horn();}
    for(const e of participants())if(e.isBot&&e.alive&&!e.ghost)
      this.botThink(e,dt);
    stepPhysics(dt,{bounds:'rect',speed:368,magCurve:.45,slideWalls:true});
    /* ninguém cruza a rede nem sai da quadra */
    for(const e of aliveList()){
      e.tnSwingT=Math.max(0,(e.tnSwingT||0)-dt);
      if(e.team===0)e.x=clamp(e.x,Q.x0-6,Q.rede-38);
      else e.x=clamp(e.x,Q.rede+38,Q.x1+6);
      e.y=clamp(e.y,Q.y0+8,Q.y1-8);
      e.face=e.team===0?1:-1;}
    for(const r of ms.rings)r.t+=dt;
    ms.rings=ms.rings.filter(r=>r.t<.55);
    if(ms.state==='saque'){
      const s=this.servidor();
      if(s){b.x=s.x+s.face*34;b.y=s.y;
        b.z=Math.abs(Math.sin(Host.elapsed*7))*24;}
      ms.serveT-=dt;
      if(ms.serveT<=0)this.lancarSaque();
    }else if(ms.state==='ponto'){
      b.x+=b.vx*dt*.4;b.y+=b.vy*dt*.4;b.z=Math.max(0,b.z-260*dt);
      ms.pontoT-=dt;
      if(ms.pontoT<=0&&Host.t>1)this.posicionar();
    }else{ /* bola em jogo */
      const xAntes=b.x;
      b.vz-=CONFIG.tenis.grav*dt;
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
      ms.trail.push({x:b.x,y:b.y-b.z,t:0});
      if(ms.trail.length>14)ms.trail.shift();
      /* bateu na rede */
      if((xAntes-Q.rede)*(b.x-Q.rede)<0&&b.z<30){
        b.vx*=-.18;b.vz=Math.min(b.vz,0);
        this.ponto(1-b.lastTeam,'Na rede!');}
      else if(b.z<=0&&b.vz<0){b.z=0;b.bounces++;
        ms.rings.push({x:b.x,y:b.y,t:0});
        Sound.thump(.22);
        burst(b.x,b.y,'rgba(255,255,255,.8)',6,140);
        if(b.bounces===1){
          const lado=b.x<Q.rede?0:1;
          const dentro=b.x>=Q.x0&&b.x<=Q.x1&&b.y>=Q.y0&&b.y<=Q.y1;
          if(lado===b.lastTeam)this.ponto(1-b.lastTeam,'Não passou!');
          else if(!dentro)this.ponto(1-b.lastTeam,'Fora!');
          else b.isServe=false;
        }else if(b.bounces>=2){
          this.ponto(b.lastTeam,'Dois quiques!');}
        if(ms.state==='jogo')b.vz=-b.vz*.6;
      }
      if(ms.state==='jogo'&&(b.x<34||b.x>W-34||b.y<36||b.y>H-26)){
        if(b.bounces>=1)this.ponto(b.lastTeam,'Não alcançou!');
        else this.ponto(1-b.lastTeam,'Fora!');}
    }
    for(const t of ms.trail)t.t+=dt;
    ms.trail=ms.trail.filter(t=>t.t<.22);
    participants().forEach(e=>e.metric=this.metric(e));},
  botThink(b,dt){const ms=this.ms,bola=ms.ball,Q=this.Q;
    const skill=b.botSkill||.85,dir=b.team===0?1:-1;
    const time=participants().filter(e=>e.team===b.team);
    const idx=time.indexOf(b);
    const casa={x:Q.rede-dir*(idx===0?392:168),
      y:H/2+(idx===0?118:-118)*(b.team===0?1:-1)};
    if(time.length===1){casa.x=Q.rede-dir*330;casa.y=H/2;}
    let tx=casa.x,ty=casa.y;
    const vemPraMim=ms.state==='jogo'&&bola.lastTeam!==b.team;
    if(vemPraMim){
      /* prevê onde a bola quica (simula a queda) */
      let px=bola.x,py=bola.y,pz=bola.z,pvz=bola.vz;
      for(let i=0;i<46;i++){pvz-=CONFIG.tenis.grav*.03;
        px+=bola.vx*.03;py+=bola.vy*.03;pz+=pvz*.03;
        if(bola.bounces===0&&pz<=0&&pvz<0)break; /* ponto do 1o quique */
        if(bola.bounces>=1&&pz<55&&pvz<0)break;}
      const funda=Math.abs(px-Q.rede)>330;
      /* bola funda é do jogador de fundo; curta, do jogador da rede */
      const dono=time.length===1||(funda?idx===0:idx===1);
      if(dono){
        tx=px+bola.vx*.22;ty=py+bola.vy*.22;
        const adv=participants().filter(e=>e.team!==b.team);
        const advY=adv.length?adv.reduce((s,e)=>s+e.y,0)/adv.length:H/2;
        if(b.dashCd<=0&&dist(b.x,b.y,bola.x,bola.y)<84&&bola.z<106&&
           !(bola.isServe&&bola.bounces===0)&&
           (dist(b.x,b.y,bola.x,bola.y)<50||Math.random()<dt*20*skill)){
          b.input={x:dir*rand(-.45,.85),
            y:clamp(((advY<H/2?560:160)-bola.y)/365,-1,1)};
          tryDash(b);return;}
      }else{ty=H/2+(py<H/2?150:-150);}
    }else if(ms.state==='jogo'){
      ty=casa.y+(bola.y-H/2)*.25;
    }
    tx=b.team===0?clamp(tx,Q.x0,Q.rede-44):clamp(tx,Q.rede+44,Q.x1);
    ty=clamp(ty,Q.y0+16,Q.y1-16);
    const dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy);
    b.input=d>14?{x:dx/(d||1),y:dy/(d||1)}:{x:0,y:0};},
  metric(e){const mine=this.ms.score[e.team],other=this.ms.score[1-e.team];
    return mine*30+(mine-other)*10;},
  detail(e){return 'Time '+(e.team===0?'AZUL':'VERMELHO')+' • '+
    this.ms.score[e.team]+' ponto(s) • '+(e.tnHits||0)+' rebatida(s)';},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':
    (e.team===0?'🔵 AZUL ':'🔴 VERMELHO ')+
    this.ms.score[0]+'×'+this.ms.score[1]+' • botão = REBATER!';},
  draw(){drawScene('tenis');const ms=this.ms,b=ms.ball;
    /* anéis do quique */
    for(const r of ms.rings){const k=r.t/.55;
      actx.beginPath();actx.ellipse(r.x,r.y,14+k*30,(14+k*30)*.42,0,0,7);
      actx.lineWidth=4;actx.strokeStyle='rgba(255,255,255,'+(.8*(1-k))+')';
      actx.stroke();}
    /* sombra da bola no chão (mostra onde ela está de verdade) */
    actx.beginPath();actx.ellipse(b.x,b.y+6,17,7,0,0,7);
    actx.fillStyle='rgba(6,40,20,.35)';actx.fill();
    /* anel do time sob cada jogador + raquete */
    for(const e of aliveList()){
      const col=e.team===0?'#00C2FF':'#FF5964';
      actx.beginPath();actx.ellipse(e.x,e.y+24,34,13,0,0,7);
      actx.lineWidth=5;actx.strokeStyle=col;actx.stroke();
      const dir=e.team===0?1:-1;
      const swing=e.tnSwingT>0?(0.3-e.tnSwingT)/0.3:0;
      const ang=(dir>0?0:Math.PI)+
        (e.tnSwingT>0?lerp(-1.15,1.15,swing)*dir:dir*.5);
      actx.save();actx.translate(e.x,e.y-6);actx.rotate(ang);
      const img=assetImg('cenas/tenis/objetos/raquete-'+
        (e.team===0?'azul':'vermelha')+'.png');
      if(img){actx.translate(46,0);actx.rotate(Math.PI/2);
        actx.drawImage(img,-24,-52,48,87);}
      else{actx.beginPath();actx.ellipse(58,0,24,32,0,0,7);
        actx.lineWidth=6;actx.strokeStyle=col;actx.stroke();
        actx.lineWidth=8;actx.strokeStyle='#8A5A2B';
        actx.beginPath();actx.moveTo(26,0);actx.lineTo(40,0);actx.stroke();}
      actx.restore();}},
  drawTop(){const ms=this.ms,b=ms.ball;
    /* rastro + bola voando (por cima da rede pintada no fundo) */
    for(let i=1;i<ms.trail.length;i++){
      actx.beginPath();actx.moveTo(ms.trail[i-1].x,ms.trail[i-1].y);
      actx.lineTo(ms.trail[i].x,ms.trail[i].y);
      actx.lineWidth=3+i*.55;actx.lineCap='round';
      actx.strokeStyle=ms.golden?'rgba(255,202,69,.55)':'rgba(255,255,255,.45)';
      actx.stroke();}
    if(ms.golden){actx.beginPath();actx.arc(b.x,b.y-b.z,30,0,7);
      actx.fillStyle='rgba(255,202,69,.4)';actx.fill();}
    const tam=31+b.z*.055;
    if(!drawAssetObj('cenas/tenis/objetos/bola.png',b.x,b.y-b.z,tam,tam)){
      actx.beginPath();actx.arc(b.x,b.y-b.z,tam/2,0,7);
      actx.fillStyle=ms.golden?'#FFCA45':'#c8e63c';actx.fill();
      actx.lineWidth=3;actx.strokeStyle='#100E24';actx.stroke();}
    /* placar das duplas */
    actx.save();actx.translate(W/2,104);
    actx.fillStyle='rgba(10,30,90,.62)';
    actx.beginPath();actx.roundRect(-168,-24,336,48,24);actx.fill();
    actx.font='800 26px Nunito';actx.textAlign='center';
    actx.fillStyle='#4dd8ff';actx.fillText('AZUL '+ms.score[0],-84,9);
    actx.fillStyle='#FFFFFF';actx.fillText('×',0,9);
    actx.fillStyle='#ff8fa3';actx.fillText(ms.score[1]+' VERMELHO',88,9);
    actx.restore();}
});
