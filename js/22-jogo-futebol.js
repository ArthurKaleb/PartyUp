'use strict';
MODES.push(
{ id:'futebol',name:'FUTEBOL',time:65,
  controls:'Joystick anda • clique pra CHUTAR!',
  objective:'Faça mais gols que o outro time!',
  desc:'2 contra 2 (ou 1 contra 1)! A bola é um pouquinho magnética: ela acompanha quem conduz, então dá pra guiar em curva. Clique no botão pra chutar na hora, força padrão média, na direção que você aponta. Sem bola, o clique vira ombrada pra roubar. Empatou? GOL DE OURO!',
  init(){const list=participants();
    this.ms={phase:1,score:[0,0],ball:{x:W/2,y:H/2+6,vx:0,vy:0,r:17,spin:0},
      freeze:0,golden:false,over:false,lastTouch:null,magnetCd:0};
    list.forEach((e,i)=>{e.team=i%2;e.goals=0;e.touches=0;e.speedMul=1;});
    /* 3 jogadores: quem fica sozinho corre um pouco mais (equilíbrio) */
    if(list.length===3){const solo=list.find(e=>
      list.filter(o=>o.team===e.team).length===1);
      if(solo)solo.speedMul=1.13;}
    this.kickoff(0);},
  kickoff(conceded){const ms=this.ms;
    ms.ball.x=W/2;ms.ball.y=H/2+6;ms.ball.vx=ms.ball.vy=0;ms.freeze=1.15;
    const byTeam=[[],[]];
    participants().forEach(e=>byTeam[e.team].push(e));
    byTeam.forEach((team,ti)=>team.forEach((e,i)=>{
      const dir=ti===0?-1:1;
      e.x=W/2+dir*(150+i*190);
      e.y=H/2+6+(team.length>1?(i===0?-118:118):0);
      e.vx=e.vy=0;e.face=ti===0?1:-1;}));},
  goalFor(team){return team===0?W-96:96;},
  onDash(e){const ms=this.ms,b=ms.ball;
    e.dashCd=CONFIG.dashCd.chute;
    let dx=e.input.x,dy=e.input.y;const d=Math.hypot(dx,dy);
    if(d<.15){dx=e.face;dy=0;}else{dx/=d;dy/=d;}
    if(dist(e.x,e.y,b.x,b.y)<e.r+b.r+34&&ms.freeze<=0){
      /* clique = chute padrão médio imediato: 990px/s fixo
         (meio da faixa antiga 650..1330), pra todo mundo, bot incluso */
      const power=990;
      b.vx=dx*power+e.vx*.25;b.vy=dy*power+e.vy*.25;
      b.spin=rand(-6,6);e.squash=-.22;ms.lastTouch=e;
      ms.magnetCd=.35; /* ímã desligado logo após o chute */
      Sound.kick(.5);
      burst(b.x,b.y,'#FFFFFF',14,300);
      return true;}
    /* sem bola: ombrada pra roubar */
    e.dashT=.2;e.vx+=dx*500;e.vy+=dy*500;e.squash=-.18;Sound.dash();
    burst(e.x-dx*20,e.y-dy*20,'rgba(255,243,214,.9)',6,120);
    return true;},
  onHit(victim,attacker){const b=this.ms.ball;
    if(dist(victim.x,victim.y,b.x,b.y)<95){
      b.vx+=(b.x-victim.x)*4.2;b.vy+=(b.y-victim.y)*4.2;
      floater(victim.x,victim.y-62,'ROUBOU A BOLA! ⚽','#42DDB0');}},
  scoreGoal(team){const ms=this.ms;
    ms.score[team]++;
    const scorer=ms.lastTouch&&ms.lastTouch.team===team?ms.lastTouch:null;
    if(scorer)scorer.goals++;
    announce('⚽ GOOOL DO TIME '+(team===0?'AZUL':'VERMELHO')+'!',
      ms.score[0]+' x '+ms.score[1],team===0?'#00C2FF':'#FF5964');
    Sound.goal();Sound.cheer();Sound.whistle();
    Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+4);
    for(let i=0;i<5;i++)burst(rand(180,W-180),rand(150,320),
      pick(['#FF4F85','#42DDB0','#FFCA45','#00C2FF']),24,420);
    participants().filter(e=>e.team===team).forEach(e=>{e.squash=-.3;e.sqV=-2;});
    if(ms.golden){ms.over=true;return;}
    this.kickoff(1-team);},
  update(dt){const ms=this.ms,b=ms.ball;
    phaseCheck(ms,Host.elapsed>38?'Reta final: chute mais forte!':'O jogo esquentou!');
    if(ms.freeze>0){ms.freeze-=dt;
      stepPhysics(dt,{bounds:'rect',marginL:82,marginR:W-82,marginT:112,marginB:H-92,speed:150});
    }else stepPhysics(dt,{bounds:'rect',marginL:82,marginR:W-82,marginT:112,marginB:H-92,speed:352});
    /* empate no fim: gol de ouro */
    if(!ms.golden&&Host.t<=.6&&ms.score[0]===ms.score[1]){
      ms.golden=true;Host.t=18;
      announce('⭐ GOL DE OURO!','Quem fizer, vence!','#FFCA45');Sound.horn();}
    if(ms.freeze>0){participants().forEach(e=>e.metric=this.metric(e));return;}
    /* bola um pouco magnética (30/12/2026, pedido do Arthur):
       ajuda a guiar em curva sem grudar nem virar posse eterna.
       Raio 100px do centro do jogador MAIS PRÓXIMO (sem preferência
       de dono: rival que chega mais perto também atrai e rouba);
       só com a bola devagar (<560px/s, chute não é desviado) e
       0,35s após chutar o ímã fica desligado. Efeito: velocidade
       da bola mistura pra velocidade do jogador + 90px/s na
       direção apontada (taxa 2,6/s) e mola pra âncora a 47px na
       frente dele (k=6, teto 520px/s²). Bot recebe só 35% da
       força: ele já mira sozinho, ímã cheio virava posse eterna
       (simulação deu 0x20 antes desse freio). */
    ms.magnetCd=Math.max(0,(ms.magnetCd||0)-dt);
    if(ms.magnetCd<=0&&Math.hypot(b.vx,b.vy)<560){
      let dono=null,bd=100;
      for(const e of aliveList()){const d=dist(e.x,e.y,b.x,b.y);
        if(d<bd){bd=d;dono=e;}}
      if(dono){
        let dx=dono.input.x,dy=dono.input.y;const id=Math.hypot(dx,dy);
        if(id<.15){dx=b.x-dono.x;dy=b.y-dono.y;
          const bd2=Math.hypot(dx,dy)||1;dx/=bd2;dy/=bd2;}
        else{dx/=id;dy/=id;}
        const forca=dono.isBot?.35:1;
        const mistura=Math.min(1,dt*2.6*forca);
        b.vx=lerp(b.vx,dono.vx+dx*90,mistura);
        b.vy=lerp(b.vy,dono.vy+dy*90,mistura);
        const ax=dono.x+dx*(dono.r+b.r+8),ay=dono.y+dy*(dono.r+b.r+8);
        let mx=(ax-b.x)*6*forca,my=(ay-b.y)*6*forca;
        const ma=Math.hypot(mx,my);
        if(ma>520*forca){mx*=520*forca/ma;my*=520*forca/ma;}
        b.vx+=mx*dt;b.vy+=my*dt;}}
    /* bola */
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    const damp=Math.exp(-1.15*dt);b.vx*=damp;b.vy*=damp;
    b.spin+=Math.hypot(b.vx,b.vy)*dt/16;
    const mouthY=H/2+6,mouthHalf=92;
    if(b.y<138+b.r){b.y=138+b.r;b.vy=Math.abs(b.vy)*.78;Sound.thump(.18);}
    if(b.y>H-126-b.r){b.y=H-126-b.r;b.vy=-Math.abs(b.vy)*.78;Sound.thump(.18);}
    if(b.x<96+b.r&&Math.abs(b.y-mouthY)>mouthHalf){
      b.x=96+b.r;b.vx=Math.abs(b.vx)*.78;Sound.thump(.22);}
    if(b.x>W-96-b.r&&Math.abs(b.y-mouthY)>mouthHalf){
      b.x=W-96-b.r;b.vx=-Math.abs(b.vx)*.78;Sound.thump(.22);}
    /* traves */
    for(const[px,py]of[[96,mouthY-mouthHalf],[96,mouthY+mouthHalf],
        [W-96,mouthY-mouthHalf],[W-96,mouthY+mouthHalf]]){
      const d=dist(b.x,b.y,px,py);
      if(d<b.r+9&&d>0){const nx=(b.x-px)/d,ny=(b.y-py)/d;
        b.x=px+nx*(b.r+9);b.y=py+ny*(b.r+9);
        const vn=b.vx*nx+b.vy*ny;
        if(vn<0){b.vx-=vn*nx*1.85;b.vy-=vn*ny*1.85;Sound.ricochet();
          floater(px,py-26,'NA TRAVE!','#FFCA45');}}}
    if(b.x<74){this.scoreGoal(1);return;}
    if(b.x>W-74){this.scoreGoal(0);return;}
    /* condução: encostar empurra a bola com controle */
    for(const e of aliveList()){
      const d=dist(e.x,e.y,b.x,b.y);
      if(d<e.r+b.r&&d>0){const nx=(b.x-e.x)/d,ny=(b.y-e.y)/d;
        b.x=e.x+nx*(e.r+b.r);b.y=e.y+ny*(e.r+b.r);
        const push=e.dashT>0?300:140; /* condução suave: empurrão menor
           + ímã = bola acompanha em vez de fugir pra parede */
        b.vx=lerp(b.vx,e.vx+nx*push,.72);
        b.vy=lerp(b.vy,e.vy+ny*push,.72);
        if(ms.lastTouch!==e){e.touches=(e.touches||0)+1;ms.lastTouch=e;
          if(Math.random()<.5)Sound.pop();}}}
    participants().forEach(e=>e.metric=this.metric(e));},
  endCheck(){return this.ms.over;},
  metric(e){const mine=this.ms.score[e.team],other=this.ms.score[1-e.team];
    return Math.max(0,mine*1000+(mine>other?500:0)+(e.goals||0)*120+
      Math.min(90,(e.touches||0)*3));},
  detail(e){return 'Time '+(e.team===0?'AZUL':'VERMELHO')+' • '+
    this.ms.score[0]+' x '+this.ms.score[1]+
    ((e.goals||0)?' • '+e.goals+' gol(s) seu(s)':'');},
  padSub(e){return '⚽ '+(e.team===0?'AZUL':'VERMELHO')+' • '+
    this.ms.score[0]+' x '+this.ms.score[1]+
    (this.ms.golden?' • GOL DE OURO!':'');},
  drawGoal(side){const ink='#100E24',mouthY=H/2+6,half=92;
    const gx=side===0?58:W-58,dir=side===0?1:-1;
    /* gol ilustrado de cima (abertura pra +x; direito espelhado) */
    const golImg=assetImg('cenas/futebol/objetos/gol.png');
    if(golImg){
      actx.save();
      if(side===0)actx.drawImage(golImg,96-64,mouthY-98,64,196);
      else{actx.translate(W-96+64,0);actx.scale(-1,1);
        actx.drawImage(golImg,0,mouthY-98,64,196);}
      actx.restore();return;}
    /* rede */
    actx.fillStyle='rgba(255,255,255,.20)';
    actx.fillRect(side===0?58:W-96,mouthY-half,38,half*2);
    actx.strokeStyle='rgba(255,255,255,.55)';actx.lineWidth=2;
    for(let i=0;i<=4;i++){actx.beginPath();
      actx.moveTo(side===0?58:W-96,mouthY-half+i*half/2);
      actx.lineTo(side===0?96:W-58,mouthY-half+i*half/2);actx.stroke();}
    for(let i=0;i<=2;i++){actx.beginPath();
      actx.moveTo((side===0?58:W-96)+i*19,mouthY-half);
      actx.lineTo((side===0?58:W-96)+i*19,mouthY+half);actx.stroke();}
    /* traves brancas com sombra */
    actx.lineCap='round';
    actx.strokeStyle='rgba(0,0,0,.3)';actx.lineWidth=13;
    actx.beginPath();actx.moveTo(gx+dir*38,mouthY-half+4);
    actx.lineTo(gx+dir*38,mouthY+half+4);actx.stroke();
    actx.strokeStyle='#FFFFFF';actx.lineWidth=10;
    actx.beginPath();actx.moveTo(gx+dir*38,mouthY-half);
    actx.lineTo(gx+dir*38,mouthY+half);actx.stroke();
    actx.strokeStyle=ink;actx.lineWidth=3;
    actx.beginPath();actx.moveTo(gx+dir*43,mouthY-half);
    actx.lineTo(gx+dir*43,mouthY+half);actx.stroke();
    for(const py of[mouthY-half,mouthY+half]){
      actx.fillStyle='#FFFFFF';actx.beginPath();
      actx.arc(gx+dir*38,py,10,0,7);actx.fill();
      actx.lineWidth=4;actx.strokeStyle=ink;actx.stroke();}},
  draw(){const ms=this.ms,b=ms.ball,t=Host.elapsed;
    drawScene('futebol');
    /* fundo ilustrado substitui a cena: linhas como imagem por cima
       nas MESMAS coordenadas de SCENES.futebol (geometria real) */
    const linhasImg=assetImg('cenas/futebol/objetos/linhas.png');
    if(linhasImg&&assetImg('cenas/futebol/fundo.webp'))
      actx.drawImage(linhasImg,0,0,W,H);
    else if(assetImg('cenas/futebol/fundo.webp')){
      actx.strokeStyle='rgba(255,255,255,.92)';actx.lineWidth=6;
      actx.strokeRect(96,138,W-192,H-264);
      actx.beginPath();actx.moveTo(W/2,138);actx.lineTo(W/2,H-126);actx.stroke();
      actx.beginPath();actx.arc(W/2,H/2+6,86,0,7);actx.stroke();
      actx.beginPath();actx.arc(W/2,H/2+6,7,0,7);actx.fillStyle='#FFFFFF';actx.fill();
      actx.strokeRect(96,H/2-96,132,216);actx.strokeRect(W-228,H/2-96,132,216);
      actx.strokeRect(96,H/2-52,54,128);actx.strokeRect(W-150,H/2-52,54,128);
      for(const[cx,cy,a0]of[[96,138,0],[W-96,138,Math.PI/2],[W-96,H-126,Math.PI],[96,H-126,-Math.PI/2]]){
        actx.beginPath();actx.arc(cx,cy,26,a0,a0+Math.PI/2);actx.stroke();}}
    this.drawGoal(0);this.drawGoal(1);
    /* anel do time embaixo de cada herói */
    for(const e of aliveList()){
      actx.beginPath();actx.ellipse(e.x,e.y+30,34,12,0,0,7);
      actx.lineWidth=6;actx.strokeStyle=e.team===0?'#00C2FF':'#FF5964';
      actx.globalAlpha=.9;actx.stroke();actx.globalAlpha=1;}
    /* bola com sombra, gomos e giro */
    actx.fillStyle='rgba(0,0,0,.32)';
    actx.beginPath();actx.ellipse(b.x,b.y+15,19,7,0,0,7);actx.fill();
    /* bola ilustrada de cima girando; fallback desenhado abaixo */
    if(!drawAssetObj('cenas/futebol/objetos/bola.png',b.x,b.y,38,38,b.spin)){
    const bg3=actx.createRadialGradient(b.x-6,b.y-7,3,b.x,b.y,19);
    bg3.addColorStop(0,'#FFFFFF');bg3.addColorStop(1,'#C9CED6');
    actx.fillStyle=bg3;actx.beginPath();actx.arc(b.x,b.y,b.r,0,7);actx.fill();
    actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
    actx.save();actx.translate(b.x,b.y);actx.rotate(b.spin);
    actx.fillStyle='#23233D';
    actx.beginPath();
    for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;
      const px=Math.cos(a)*7.5,py=Math.sin(a)*7.5;
      i?actx.lineTo(px,py):actx.moveTo(px,py);}
    actx.closePath();actx.fill();
    actx.strokeStyle='rgba(35,35,61,.75)';actx.lineWidth=2.6;
    for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;
      actx.beginPath();actx.moveTo(Math.cos(a)*7.5,Math.sin(a)*7.5);
      actx.lineTo(Math.cos(a)*16,Math.sin(a)*16);actx.stroke();}
    actx.restore();
    } /* fim fallback bola desenhada */
    arenaGlow('rgba(255,255,255,.05)');},
  drawTop(){const ms=this.ms;
    /* placar grande */
    const label=ms.score[0]+'  x  '+ms.score[1];
    actx.font='700 34px Fredoka';actx.textAlign='center';
    const tw=actx.measureText(label).width+248;
    actx.fillStyle='rgba(10,8,32,.86)';rrPath(actx,W/2-tw/2,104,tw,52,15);actx.fill();
    actx.lineWidth=4;actx.strokeStyle=ms.golden?'#FFCA45':'rgba(255,255,255,.5)';
    rrPath(actx,W/2-tw/2,104,tw,52,15);actx.stroke();
    actx.fillStyle='#00C2FF';actx.fillText('AZUL',W/2-tw/2+58,140);
    actx.fillStyle='#FFFFFF';actx.fillText(label,W/2,141);
    actx.fillStyle='#FF5964';actx.fillText('VERM.',W/2+tw/2-58,140);
    if(ms.golden){actx.font='700 21px Fredoka';actx.fillStyle='#FFCA45';
      actx.fillText('⭐ GOL DE OURO ⭐',W/2,182);}
    if(ms.freeze>0){actx.font='700 26px Fredoka';actx.fillStyle='#FFFFFF';
      actx.strokeStyle='#100E24';actx.lineWidth=6;
      actx.strokeText('PREPARA...',W/2,H/2-58);
      actx.fillText('PREPARA...',W/2,H/2-58);}}
});


