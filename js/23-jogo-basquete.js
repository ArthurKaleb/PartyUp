'use strict';
/* ================= BASQUETE (quadra de rua) =================
   Geometria casada com cenas/basquete/fundo.webp (medida na imagem):
   quadra pintada x 348..932 (584px, 46% da tela), y 110..611;
   faixas em terços (~167px) com fronteiras curvas que sobem nas
   bordas (x1/x2 y276 no centro, ~257 nas bordas; x2/x3 y444/~424).
   Cesta (sprite objetos/cesta.png) com o centro do aro em (640,170),
   aro ~92px e tabela ~240px desenhados. */
const BASQ={l:348,r:932,t:110,b:611,hoopX:640,hoopY:170,rimR:46,
  chargeMax:.95,tol:.095,
  zoneAt(x,y){const k=Math.pow((x-640)/292,2);
    if(y<276-19*k)return 1;if(y<444-20*k)return 2;return 3;},
  idealFor(x,y){const d=Math.hypot(x-640,y-170);
    return clamp(.16+d/580,.24,.96);}};
SCENES.basquete=function(x){const rnd=sr(1111),G=BASQ;
  /* reserva desenhada (só se cenas/basquete/fundo.webp faltar) */
  x.fillStyle='#565B6B';x.fillRect(0,0,W,H);
  speckle(x,rnd,500,['#454A59','#6A7082'],.25,4);
  x.fillStyle='#B84A3C';x.fillRect(0,612,W,H-612);
  const carro=(cx,cy,ang,col)=>{x.save();x.translate(cx,cy);x.rotate(ang);
    x.fillStyle='rgba(0,0,0,.3)';rrPath(x,-110,-44,224,96,28);x.fill();
    x.fillStyle=col;rrPath(x,-116,-52,232,104,30);x.fill();
    x.lineWidth=5;x.strokeStyle='#100E24';rrPath(x,-116,-52,232,104,30);x.stroke();
    x.fillStyle='#23233D';rrPath(x,-52,-41,98,82,18);x.fill();
    x.fillStyle='rgba(255,255,255,.85)';x.fillRect(62,-34,38,68);x.restore();};
  carro(174,252,-.62,'#FF2E9A');carro(174,468,-.62,'#00B7EB');
  carro(1106,252,.62,'#00D5E8');carro(1106,468,.62,'#7B2FF7');
  for(const[tx,ty]of[[80,60],[1200,60],[80,660],[1200,660]]){
    x.fillStyle='#1E7A34';x.beginPath();x.arc(tx,ty,96,0,7);x.fill();
    x.fillStyle='#2FA84F';x.beginPath();x.arc(tx-24,ty-20,62,0,7);x.fill();
    x.fillStyle='#57C96B';x.beginPath();x.arc(tx+28,ty+14,44,0,7);x.fill();}
  /* faixas em terços com a mesma curva da imagem (sobe nas bordas) */
  const banda=(y0,y1,col)=>{x.fillStyle=col;x.beginPath();
    x.moveTo(G.l,y0-19);x.quadraticCurveTo(640,y0+19,G.r,y0-19);
    x.lineTo(G.r,y1-20);x.quadraticCurveTo(640,y1+20,G.l,y1-20);
    x.closePath();x.fill();};
  x.fillStyle='#F5C400';x.fillRect(G.l,G.t,G.r-G.l,276-G.t);
  banda(276,444,'#57B81E');banda(444,G.b,'#C93A26');
  x.fillStyle='#C93A26';x.fillRect(G.l,444,G.r-G.l,G.b-444);
  speckle(x,rnd,420,['rgba(0,0,0,.5)','rgba(255,255,255,.6)'],.12,4,
    [G.l+8,G.t+8,G.r-G.l-16,G.b-G.t-16]);
  x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=5;
  x.strokeRect(G.l+12,G.t+12,G.r-G.l-24,G.b-G.t-24);
  x.beginPath();x.arc(640,G.t+12,120,0,Math.PI);x.stroke();
  x.font='700 104px Fredoka';x.textAlign='center';
  x.fillStyle='rgba(255,255,255,.92)';
  x.fillText('x1',640,232);x.fillText('x2',640,398);x.fillText('x3',640,566);
  x.lineWidth=8;x.strokeStyle='#2B2B3D';
  x.strokeRect(G.l-8,G.t-8,G.r-G.l+16,G.b-G.t+16);
  vignette(x,.14);};
MODES.push(
{ id:'basquete',name:'BASQUETE',time:70,
  controls:'Joystick anda • SEGURE e solte pra arremessar!',
  objective:'Enceste da faixa mais longe pra valer mais!',
  desc:'3 bolas na quadra de rua! Encoste pra pegar, SEGURE o botão pra\ncarregar a força e solte na marca verde do medidor. Faixa amarela\nvale x1, verde x2 e vermelha x3. Sem bola, a ombrada ROUBA a bola\ndo rival. Empatou no fim? CESTA DE OURO!',
  init(){const list=participants();
    this.ms={phase:1,netT:0,sudden:false,over:false,
      balls:[{x:545,y:345},{x:640,y:378},{x:735,y:345}].map(p=>({
        x:p.x,y:p.y,vx:0,vy:0,r:17,state:'free',holder:null,spin:rand(0,6),
        z:0,vz:0,pickCd:0,fly:null}))};
    const spots=[[452,540],[828,540],[452,360],[828,360]];
    list.forEach((e,i)=>{const s=spots[i%spots.length];
      e.x=s[0];e.y=s[1];e.vx=e.vy=0;e.face=e.x<640?1:-1;
      e.bqPts=0;e.bqCestas=0;e.bqRoubos=0;e.bqBall=null;e.bqCharge=null;
      e.bqStealCd=0;e.bqPlan=null;e.bqWantCharge=false;e.speedMul=1;});},
  ballOf(e){return this.ms.balls.find(b=>b.holder===e)||null;},
  giveBall(b,e){b.state='held';b.holder=e;b.vx=b.vy=0;b.z=0;b.vz=0;
    e.bqBall=b;e.bqStealCd=1.6;e.bqPlan=null;Sound.pop();
    if(!e.isHost&&!e.isBot)sendTo(e.id,{k:'vib',ms:30});},
  dropBall(b,vx,vy){const e=b.holder;
    if(e){e.bqBall=null;e.bqCharge=null;}
    b.state='free';b.holder=null;b.vx=vx||0;b.vy=vy||0;b.pickCd=.35;},
  startCharge(e){if(e.bqCharge||!this.ballOf(e))return;
    e.bqCharge={t0:Host.elapsed,vibbed:false,botReleaseAt:0};},
  onDash(e){const ms=this.ms;
    if(this.ballOf(e)){ /* com bola: segurar carrega (soltar arremessa) */
      if(e.isBot&&!e.bqWantCharge)return true; /* bot só carrega pelo plano */
      this.startCharge(e);return true;}
    /* sem bola: ombrada pra roubar (bot só pelo plano, não pelo
       dash genérico do núcleo) */
    if(e.isBot&&!e.bqWantDash)return true;
    e.dashCd=CONFIG.dashCd.ombrada;e.dashT=.2;
    let dx=e.input.x,dy=e.input.y;const d=Math.hypot(dx,dy);
    if(d<.15){dx=e.face;dy=0;}else{dx/=d;dy/=d;}
    e.vx+=dx*500;e.vy+=dy*500;e.squash=-.18;Sound.dash();
    burst(e.x-dx*20,e.y-dy*20,'rgba(255,243,214,.9)',6,120);
    return true;},
  onDashRelease(e){if(e.bqCharge&&!e.isBot)this.shoot(e);},
  shoot(e){const ms=this.ms,b=this.ballOf(e);
    if(!b||!e.bqCharge)return;
    const carga=clamp((Host.elapsed-e.bqCharge.t0)/BASQ.chargeMax,0,1);
    const zone=BASQ.zoneAt(e.x,e.y),ideal=BASQ.idealFor(e.x,e.y);
    const err=carga-ideal,ae=Math.abs(err);
    const dx=BASQ.hoopX-e.x,dy=BASQ.hoopY-e.y,d=Math.hypot(dx,dy)||1;
    const ux=dx/d,uy=dy/d,px=-uy,py=ux;
    let kind,tx,ty;
    if(ae<=BASQ.tol){kind='cesta';tx=BASQ.hoopX;ty=BASQ.hoopY;}
    else if(ae<=BASQ.tol*2){kind='aro';
      const side=Math.random()<.5?-1:1;
      tx=BASQ.hoopX+px*side*38+ux*err*160;
      ty=BASQ.hoopY+py*side*38+uy*err*160;}
    else{kind=err<0?'curta':'longa';
      const lat=(Math.random()*2-1)*ae*170;
      tx=BASQ.hoopX+ux*err*820+px*lat;
      ty=BASQ.hoopY+uy*err*820+py*lat;
      tx=clamp(tx,BASQ.l+24,BASQ.r-24);ty=clamp(ty,BASQ.t+24,BASQ.b-24);}
    e.bqCharge=null;e.bqBall=null;e.bqPlan=null;e.dashCd=CONFIG.dashCd.chute;
    e.squash=-.24;e.face=ux>=0?1:-1;
    b.state='fly';b.holder=null;b.pickCd=0;
    b.fly={t:0,T:.52+carga*.38,sx:e.x,sy:e.y-30,tx,ty,kind,zone,
      shooter:e,ux,uy,err};
    Sound.kick(carga);
    if(zone===3)floater(e.x,e.y-66,'VALENDO x3! 🏀','#FF5964');},
  resolveShot(b){const ms=this.ms,f=b.fly,e=f.shooter;
    b.fly=null;b.x=f.tx;b.y=f.ty;
    if(f.kind==='cesta'){
      e.bqPts+=f.zone;e.bqCestas++;
      ms.netT=1;Sound.goal();Sound.coin();
      burst(BASQ.hoopX,BASQ.hoopY,'#FFCA45',22,340);
      floater(BASQ.hoopX,BASQ.hoopY+64,'CESTA! +'+f.zone+' 🏀',
        f.zone===3?'#FF5964':f.zone===2?'#57C96B':'#FFCA45');
      if(!e.isHost&&!e.isBot)sendTo(e.id,{k:'vib',ms:[60,40,120]});
      b.state='free';b.vx=rand(-40,40);b.vy=150;b.z=26;b.vz=0;b.pickCd=.3;
      if(ms.sudden){ms.over=true;
        announce('⭐ CESTA DE OURO!',e.name+' decidiu!','#FFCA45');}
    }else if(f.kind==='aro'){
      Sound.ricochet();floater(f.tx,f.ty-40,'NO ARO!','#FFCA45');
      const a=Math.atan2(f.ty-BASQ.hoopY,f.tx-BASQ.hoopX)+rand(-.7,.7);
      const sp=rand(210,330);
      b.state='free';b.vx=Math.cos(a)*sp;b.vy=Math.abs(Math.sin(a))*sp*.8+90;
      b.z=30;b.vz=190;b.pickCd=.18;
    }else{
      Sound.thump(.3);
      floater(f.tx,f.ty-36,f.kind==='curta'?'CURTA!':'FORTE DEMAIS!','#FFFFFF');
      b.state='free';b.vx=f.ux*f.err*420;b.vy=f.uy*f.err*420;
      b.z=8;b.vz=210;b.pickCd=.15;}},
  onHit(victim,attacker){const b=this.ballOf(victim);
    if(!b||!attacker||victim.bqStealCd>0)return;
    if(!this.ballOf(attacker)){ /* rouba direto pra mão do atacante */
      victim.bqBall=null;victim.bqCharge=null;attacker.bqRoubos++;
      this.giveBall(b,attacker);
      floater(attacker.x,attacker.y-62,'ROUBOU A BOLA! 🏀','#42DDB0');
      Sound.steal();
    }else{ /* os dois com bola: a do atingido cai no chão */
      this.dropBall(b,(victim.x-attacker.x)*2.4,(victim.y-attacker.y)*2.4+70);
      floater(victim.x,victim.y-62,'PERDEU A BOLA!','#FF5964');}},
  botThink(b,dt){const ms=this.ms,skill=b.botSkill||.85;
    const go=(tx,ty,mag)=>{let dx=tx-b.x,dy=ty-b.y;
      const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
      const k=Math.min(1,dt*7);
      b.input={x:lerp(b.input.x,dx*(mag||1),k),
               y:lerp(b.input.y,dy*(mag||1),k)};return d;};
    if(b.bqCharge){b.input={x:0,y:0};return;}
    if(this.ballOf(b)){
      if(!b.bqPlan){ /* escolhe faixa pelo risco: atrás no placar arrisca */
        const lead=Math.max(...participants().map(o=>o.bqPts||0));
        const atras=(b.bqPts||0)<lead,late=Host.t<22;
        const r=Math.random();
        const zone=(atras&&late)?(r<.55?3:2):r<.34?1:r<.74?2:3;
        const yTop=zone===1?198:zone===2?308:478;
        const yBot=zone===1?252:zone===2?418:578;
        b.bqPlan={zone,x:rand(442,838),y:rand(yTop,yBot),t:rand(2.6,4)};}
      const p=b.bqPlan;p.t-=dt;
      const d=go(p.x,p.y,.96);
      if((d<30||p.t<=0)&&b.dashCd<=0){ /* para e carrega com erro de força */
        const ideal=BASQ.idealFor(b.x,b.y);
        const err=((Math.random()+Math.random()+Math.random())/1.5-1)*
          (.55-skill*.26);
        b.bqWantCharge=true;this.startCharge(b);b.bqWantCharge=false;
        if(b.bqCharge)b.bqCharge.botReleaseAt=Host.elapsed+
          BASQ.chargeMax*clamp(ideal+err,.06,1.05);
        b.input={x:0,y:0};}
      return;}
    /* sem bola: bola livre mais perto (desconta rival colado nela) */
    const livres=ms.balls.filter(o=>o.state==='free'&&o.pickCd<=.1);
    let alvo=null,bs=1e18;
    for(const o of livres){
      const rivalPerto=aliveList().some(e=>e!==b&&
        dist(e.x,e.y,o.x,o.y)<dist(b.x,b.y,o.x,o.y)-30);
      const score=dist(b.x,b.y,o.x,o.y)*(rivalPerto?1.7:1);
      if(score<bs){bs=score;alvo=o;}}
    if(alvo){go(alvo.x+alvo.vx*.16,alvo.y+alvo.vy*.16,1);return;}
    /* nenhuma livre: caça quem tá com bola e rouba na ombrada */
    const holders=aliveList().filter(e=>e!==b&&this.ballOf(e));
    if(holders.length){
      const h=holders.sort((p,q)=>
        dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
      const d=go(h.x+h.vx*.14,h.y+h.vy*.14,1);
      if(d<104&&b.dashCd<=0&&h.bqStealCd<=0&&(h.bqCharge||d<72)&&
          Math.random()<dt*3){
        b.input={x:(h.x-b.x)/(d||1),y:(h.y-b.y)/(d||1)};
        b.bqWantDash=true;tryDash(b);b.bqWantDash=false;}
      return;}
    go(640+Math.sin(b.phase*3)*150,300,.7); /* espera o rebote */},
  update(dt){const ms=this.ms;
    phaseCheck(ms,Host.elapsed>38?'Reta final: arrisque o x3!':'A quadra esquentou!');
    for(const e of participants())if(e.isBot&&e.alive&&!e.ghost)
      this.botThink(e,dt);
    for(const e of participants()){
      e.bqStealCd=Math.max(0,(e.bqStealCd||0)-dt);
      e.speedMul=e.bqCharge?.42:this.ballOf(e)?.94:1;}
    stepPhysics(dt,{bounds:'rect',marginL:BASQ.l,marginR:BASQ.r,
      marginT:BASQ.t,marginB:BASQ.b,speed:348});
    /* empate no fim: cesta de ouro */
    if(!ms.sudden&&Host.t<=.6){
      const pts=participants().map(e=>e.bqPts||0).sort((a,b)=>b-a);
      if(pts.length>1&&pts[0]===pts[1]){ms.sudden=true;Host.t=16;
        announce('⭐ CESTA DE OURO!','Quem encestar, vence!','#FFCA45');
        Sound.horn();}}
    ms.netT=Math.max(0,ms.netT-dt*1.6);
    /* carga: vibra ao entrar na janela ideal; solta sozinho no limite */
    for(const e of participants()){
      const c=e.bqCharge;if(!c)continue;
      if(!this.ballOf(e)){e.bqCharge=null;continue;}
      const carga=(Host.elapsed-c.t0)/BASQ.chargeMax;
      const ideal=BASQ.idealFor(e.x,e.y);
      if(!c.vibbed&&Math.abs(carga-ideal)<=BASQ.tol){c.vibbed=true;
        if(!e.isHost&&!e.isBot)sendTo(e.id,{k:'vib',ms:28});}
      if(e.isBot&&c.botReleaseAt&&Host.elapsed>=c.botReleaseAt)this.shoot(e);
      else if(!e.isBot&&carga>=1.32)this.shoot(e);}
    /* bolas */
    for(const b of ms.balls){
      b.pickCd=Math.max(0,b.pickCd-dt);
      if(b.state==='fly'&&b.fly){const f=b.fly;f.t+=dt;
        const k=Math.min(1,f.t/f.T);
        b.x=lerp(f.sx,f.tx,k);b.y=lerp(f.sy,f.ty,k);
        b.z=Math.sin(k*Math.PI)*(64+Math.abs(f.ty-f.sy)*.16);
        b.spin+=dt*9;
        if(k>=1)this.resolveShot(b);
        continue;}
      if(b.state!=='free')continue;
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      const damp=Math.exp(-1.55*dt);b.vx*=damp;b.vy*=damp;
      b.spin+=Math.hypot(b.vx,b.vy)*dt/15;
      if(b.z>0||b.vz>0){b.vz-=980*dt;b.z+=b.vz*dt;
        if(b.z<=0){b.z=0;if(Math.abs(b.vz)>150){b.vz*=-.52;
          Sound.thump(.14);}else b.vz=0;}}
      if(b.x<BASQ.l+b.r){b.x=BASQ.l+b.r;b.vx=Math.abs(b.vx)*.72;}
      if(b.x>BASQ.r-b.r){b.x=BASQ.r-b.r;b.vx=-Math.abs(b.vx)*.72;}
      if(b.y<BASQ.t+b.r){b.y=BASQ.t+b.r;b.vy=Math.abs(b.vy)*.72;}
      if(b.y>BASQ.b-b.r){b.y=BASQ.b-b.r;b.vy=-Math.abs(b.vy)*.72;}
      /* encostou, pegou (quem tá mais perto e de mão vazia) */
      if(b.pickCd<=0){
        const cand=aliveList().filter(e=>!this.ballOf(e)&&
          dist(e.x,e.y,b.x,b.y)<e.r+b.r+4)
          .sort((p,q)=>dist(p.x,p.y,b.x,b.y)-dist(q.x,q.y,b.x,b.y))[0];
        if(cand)this.giveBall(b,cand);}}
    participants().forEach(e=>e.metric=this.metric(e));},
  endCheck(){return this.ms.over;},
  metric(e){return (e.bqPts||0)*100+(e.bqCestas||0)*8+
    Math.min(30,(e.bqRoubos||0)*3);},
  detail(e){return (e.bqPts||0)+' pts • '+(e.bqCestas||0)+' cesta(s)'+
    ((e.bqRoubos||0)?' • '+e.bqRoubos+' roubo(s)':'');},
  padSub(e){const ms=this.ms;
    if(ms.sudden)return '⭐ CESTA DE OURO!';
    return this.ballOf(e)?'🏀 '+(e.bqPts||0)+' pts • SEGURE e solte na marca!':
      '🏀 '+(e.bqPts||0)+' pts • pegue uma bola!';},
  drawBall(b,x,y,scale){const s=34*(scale||1);
    if(!drawAssetObj('cenas/basquete/objetos/bola.png',x,y,s,s,b.spin)){
      const g=actx.createRadialGradient(x-s*.18,y-s*.2,2,x,y,s/2);
      g.addColorStop(0,'#FFB03D');g.addColorStop(1,'#E85D04');
      actx.fillStyle=g;actx.beginPath();actx.arc(x,y,s/2,0,7);actx.fill();
      actx.lineWidth=3;actx.strokeStyle='#100E24';actx.stroke();
      actx.save();actx.translate(x,y);actx.rotate(b.spin);
      actx.strokeStyle='rgba(16,14,36,.8)';actx.lineWidth=2.4;
      actx.beginPath();actx.moveTo(-s/2,0);actx.lineTo(s/2,0);
      actx.moveTo(0,-s/2);actx.lineTo(0,s/2);actx.stroke();
      actx.beginPath();actx.arc(-s*.62,0,s*.42,-1.1,1.1);actx.stroke();
      actx.beginPath();actx.arc(s*.62,0,s*.42,Math.PI-1.1,Math.PI+1.1);
      actx.stroke();actx.restore();}},
  draw(){const ms=this.ms;
    drawScene('basquete');
    /* anel da faixa sob quem tá com a bola (lê o valor do arremesso) */
    for(const e of aliveList())if(this.ballOf(e)){
      const zone=BASQ.zoneAt(e.x,e.y);
      actx.beginPath();actx.ellipse(e.x,e.y+30,36,13,0,0,7);
      actx.lineWidth=6;
      actx.strokeStyle=zone===3?'#FF5964':zone===2?'#57C96B':'#FFCA45';
      actx.globalAlpha=.92;actx.stroke();actx.globalAlpha=1;}
    /* sombras das bolas no chão */
    for(const b of ms.balls){
      if(b.state==='held')continue;
      const sh=clamp(1-(b.z||0)/260,.35,1);
      actx.fillStyle='rgba(0,0,0,'+(.32*sh)+')';
      actx.beginPath();
      actx.ellipse(b.x,b.y+14,19*sh+5,7*sh+2,0,0,7);actx.fill();}
    arenaGlow('rgba(255,180,80,.05)');},
  drawTop(){const ms=this.ms,t=Host.elapsed;
    /* bolas livres/voando; na mão vai por cima da cabeça */
    for(const b of ms.balls){
      if(b.state==='held'&&b.holder){const e=b.holder;
        const bob=Math.sin(t*7+e.phase)*3;
        this.drawBall(b,e.x+e.face*9,e.y-36+bob,1);}
      else if(b.state==='fly'){
        this.drawBall(b,b.x,b.y-(b.z||0)*.55,1+(b.z||0)/150);}
      else this.drawBall(b,b.x,b.y-(b.z||0)*.55,1+(b.z||0)/240);}
    /* cesta por cima (rede balança quando encesta) */
    const sway=Math.sin(ms.netT*22)*.05*ms.netT;
    const cesta=assetImg('cenas/basquete/objetos/cesta.png');
    if(cesta){actx.save();actx.translate(BASQ.hoopX,BASQ.hoopY);
      actx.rotate(sway);actx.scale(1,1+ms.netT*.07);
      /* sprite 512x282: centro do aro em (.499,.672), aro = .379 da
         largura; desenhada a 240px -> tabela 240px, aro ~91px */
      actx.drawImage(cesta,-120,-89,240,132);actx.restore();}
    else{actx.save();actx.translate(BASQ.hoopX,BASQ.hoopY);actx.rotate(sway);
      actx.fillStyle='#FFFFFF';rrPath(actx,-120,-89,240,26,13);actx.fill();
      actx.lineWidth=5;actx.strokeStyle='#E63946';
      rrPath(actx,-120,-89,240,26,13);actx.stroke();
      actx.strokeStyle='rgba(255,255,255,.9)';actx.lineWidth=3;
      for(let i=0;i<6;i++){const a=i/6*Math.PI*2;
        actx.beginPath();
        actx.moveTo(Math.cos(a)*BASQ.rimR,Math.sin(a)*BASQ.rimR);
        actx.lineTo(Math.cos(a+.5)*16,Math.sin(a+.5)*16+16);actx.stroke();}
      actx.beginPath();actx.arc(0,0,BASQ.rimR,0,7);
      actx.lineWidth=8;actx.strokeStyle='#FF5A1F';actx.stroke();
      actx.restore();}
    /* medidor de força sobre quem tá carregando */
    for(const e of aliveList()){const c=e.bqCharge;if(!c)continue;
      const carga=clamp((t-c.t0)/BASQ.chargeMax,0,1);
      const ideal=BASQ.idealFor(e.x,e.y),zone=BASQ.zoneAt(e.x,e.y);
      const bw=84,bx=e.x-bw/2,by=e.y-86;
      actx.fillStyle='rgba(10,8,32,.85)';rrPath(actx,bx-4,by-4,bw+8,20,8);
      actx.fill();actx.lineWidth=3;
      actx.strokeStyle=zone===3?'#FF5964':zone===2?'#57C96B':'#FFCA45';
      rrPath(actx,bx-4,by-4,bw+8,20,8);actx.stroke();
      /* janela ideal em verde */
      actx.fillStyle='rgba(87,201,107,.85)';
      actx.fillRect(bx+bw*clamp(ideal-BASQ.tol,0,1),by,
        bw*BASQ.tol*2,12);
      const naJanela=Math.abs(carga-ideal)<=BASQ.tol;
      actx.fillStyle=naJanela?'#57C96B':carga<ideal?'#FFCA45':'#FF5964';
      actx.fillRect(bx,by,bw*carga,12);
      actx.fillStyle='#FFFFFF';
      actx.fillRect(bx+bw*ideal-1.5,by-3,3,18);
      actx.font='700 17px Fredoka';actx.textAlign='center';
      actx.lineWidth=5;actx.strokeStyle='#100E24';
      const txt='x'+zone+' = '+zone+(zone>1?' PTS':' PT');
      actx.strokeText(txt,e.x,by-10);actx.fillStyle='#FFFFFF';
      actx.fillText(txt,e.x,by-10);}
    /* placar embaixo da quadra */
    const list=participants().slice()
      .sort((a,b)=>(b.bqPts||0)-(a.bqPts||0));
    const cw=196,total=list.length*cw+(list.length-1)*12;
    list.forEach((e,i)=>{const x=W/2-total/2+i*(cw+12),y=640;
      const col=COLORS[e.avatar.color]||'#FF7A1A';
      actx.fillStyle='rgba(10,8,32,.86)';rrPath(actx,x,y,cw,46,13);actx.fill();
      actx.lineWidth=4;actx.strokeStyle=col;rrPath(actx,x,y,cw,46,13);
      actx.stroke();
      actx.font='700 22px Fredoka';actx.textAlign='left';actx.fillStyle='#FFF';
      actx.fillText(e.name.slice(0,9),x+14,y+31);
      actx.textAlign='right';actx.fillStyle='#FFCA45';
      actx.font='700 28px Fredoka';
      actx.fillText((e.bqPts||0)+'',x+cw-14,y+33);});
    if(ms.sudden){actx.font='700 24px Fredoka';actx.textAlign='center';
      actx.lineWidth=6;actx.strokeStyle='#100E24';
      actx.strokeText('⭐ CESTA DE OURO ⭐',W/2,632);
      actx.fillStyle='#FFCA45';actx.fillText('⭐ CESTA DE OURO ⭐',W/2,632);}}
});

