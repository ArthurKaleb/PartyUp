'use strict';
/* ================= MODOS ================= */
/* Spawns pra 2-4 heróis: círculo começando no canto superior esquerdo
   (4 = quatro cantos, 2 = diagonal, 3 = triângulo), nunca enfileirado. */
function spawnCircle(rad){const list=participants();
  list.forEach((e,i)=>{const a=-Math.PI*.75+i/list.length*Math.PI*2;
    e.x=W/2+Math.cos(a)*(rad||300);
    e.y=(ARENA.t+ARENA.b)/2+Math.sin(a)*(rad||300)*.72;
    e.vx=e.vy=0;e.face=e.x<W/2?1:-1;});}
/* Cantos da arena retangular (rx/ry = distância do centro). */
function spawnCorners(rx,ry){const list=participants();
  const pts=list.length===2?[[-1,0],[1,0]]:
    list.length===3?[[-1,-1],[1,-1],[0,1]]:
    [[-1,-1],[1,-1],[-1,1],[1,1]];
  list.forEach((e,i)=>{const p=pts[i%pts.length];
    e.x=W/2+p[0]*(rx||520);e.y=(ARENA.t+ARENA.b)/2+p[1]*(ry||235);
    e.vx=e.vy=0;e.face=e.x<W/2?1:-1;});}
function resetRound(){participants().forEach(e=>{e.alive=true;e.ghost=false;e.metric=0;e.detail='';
  e.stun=e.slowT=e.spinT=e.dashCd=e.dashT=0;e.ko=0;e.item=null;e.lives=3;e.cp=0;e.lap=0;
  e.progress=0;e.survived=0;e.passes=0;e.goals=0;e.finishedAt=0;e.bomb=false;e.lastHitBy=null;e.input={x:0,y:0};
  e.r=HERO_R;e.emote=null;e.invuln=0;
  e.zombie=false;e.zJump=null;e.zAirT=0;e.zArmAng=null;
  e.dinoCleared=0;e.pushed=false;e.botPlan=null;e.dangerT=0;e.botErro=0;e.botErroT=0;
  e.carry=[];e.chickPts=0;e.chickGold=0;e.chickDrops=0;e.stealLock=false;
  e.speedMul=1;e.pen=null;e.galPlan=null;e.galPlanT=0;
  e.van=null;e.bankPts=0;e.bankGold=0;e.bankDrops=0;e.bankHitCd=0;e.bankPlan=null;e.bankPlanT=0;e.bankGreed=3;e.bankStuckT=0;e.bankSideT=0;e.bankSideX=0;e.bankSideY=0;
  e.carAng=0;e.carSpd=0;e.trackIdx=0;e.raceProg=0;e.racePos=0;
  e.turboT=0;e.pushX=e.pushY=0;e.offroad=false;e.team=0;e.touches=0;
  e.avAng=0;e.avBank=0;e.avPts=0;e.avEntregas=0;e.avMosca=0;e.avAlvo=null;
  e.tnHits=0;e.tnSwingT=0;e.piPts=0;e.piEntregas=0;e.piAchados=0;e.piDica='';e.piAlvo=null;e.ktHp=6;e.ktKos=0;e.ktItem=null;e.ktShuriken=0;e.ktRespawnT=0;
  e.ktFlameT=0;e.ktVelT=0;e.ktEscudo=false;e.ktCombo=0;e.ktSwingT=0;
  e.csHp=5;e.csCoroas=0;e.csItem=null;e.csCarregando=null;e.csRespawnT=0;
  e.ptWins=0;e.ptArma=null;e.ptMorto=false;e.ptVy=0;});
  Host.particles=[];Host.floaters=[];Host.projectiles=[];Host.pickups=[];Host.elapsed=0;Host.banner=null;}
function drawFloor(a,b){actx.fillStyle=a;actx.fillRect(0,0,W,H);
  actx.fillStyle=b;const s=64;
  for(let i=0;i<W/s;i++)for(let j=0;j<H/s;j++)if((i+j)%2===0)actx.fillRect(i*s,j*s,s,s);}
function drawWalls(col){actx.lineWidth=10;actx.strokeStyle='#100E24';
  actx.strokeRect(ARENA.l,ARENA.t,ARENA.r-ARENA.l,ARENA.b-ARENA.t);
  actx.lineWidth=4;actx.strokeStyle=col||'#FF4F85';
  actx.strokeRect(ARENA.l+8,ARENA.t+8,ARENA.r-ARENA.l-16,ARENA.b-ARENA.t-16);}
/* dificuldade progressiva: FASE 2 aos 20s, FASE 3 aos 38s */
function phaseCheck(ms,sub){const p=Host.elapsed>38?3:Host.elapsed>20?2:1;
  if(p>(ms.phase||1)){ms.phase=p;
    announce('⚡ FASE '+p+'!',sub||'Ficou mais difícil!','#FF4F85');
    Sound.horn();burst(W/2,160,'#FFCA45',26,380);Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+3);}
  return ms.phase||1;}
/* glow central + vinheta + faíscas: acabamento comum das arenas */
const ARENA_GLOW_CACHE={};
function arenaGlow(col){
  /* glow+vinheta pré-renderizados por cor (eram 2 gradientes tela
     cheia por frame, ~2,5ms); só as faíscas continuam animadas */
  let c=ARENA_GLOW_CACHE[col];
  if(!c){c=document.createElement('canvas');c.width=W;c.height=H;
    const x=c.getContext('2d');
    const g=x.createRadialGradient(W/2,H/2,80,W/2,H/2,720);
    g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=g;x.fillRect(0,0,W,H);
    const v=x.createRadialGradient(W/2,H/2,330,W/2,H/2,780);
    v.addColorStop(0,'rgba(10,6,28,0)');v.addColorStop(1,'rgba(10,6,28,.42)');
    x.fillStyle=v;x.fillRect(0,0,W,H);
    ARENA_GLOW_CACHE[col]=c;}
  actx.drawImage(c,0,0);
  actx.fillStyle='rgba(255,255,255,.5)';
  for(let i=0;i<22;i++){const x=(i*211+Host.elapsed*(14+i%5*7))%(W+40)-20;
    const y=(i*157+Math.sin(Host.elapsed*1.7+i)*16)%H;
    actx.globalAlpha=.16+.3*Math.abs(Math.sin(Host.elapsed*2.4+i*1.7));
    actx.fillRect(x,y,4,4);}
  actx.globalAlpha=1;}
const GLOW_SPRITE={};
function glowSprite(col){let c=GLOW_SPRITE[col];
  if(!c){c=document.createElement('canvas');c.width=c.height=128;
    const x=c.getContext('2d');
    const g=x.createRadialGradient(64,64,4,64,64,64);
    g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=g;x.fillRect(0,0,128,128);GLOW_SPRITE[col]=c;}
  return c;}
/* ================= CENÁRIOS TEMÁTICOS (estilo Stickman Party) =================
   Fundo estático pré-renderizado em canvas offscreen por modo (cache);
   por cima só animação leve (luzes, brasas, lanternas). Props decorativos
   ficam na faixa da borda/cantos, fora da área jogável (margem de 54px). */
const SCENE_CACHE={};
function sr(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;
  return()=>{s=s*16807%2147483647;return(s-1)/2147483646;};}
function srr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);
  x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
function sgrad(x,x0,y0,x1,y1,stops){const g=x.createLinearGradient(x0,y0,x1,y1);
  for(const s of stops)g.addColorStop(s[0],s[1]);return g;}
function speckle(x,rnd,n,cols,aMax,rMax,reg){for(let i=0;i<n;i++){
  const px=reg?reg[0]+rnd()*reg[2]:rnd()*W,py=reg?reg[1]+rnd()*reg[3]:rnd()*H;
  x.globalAlpha=.08+rnd()*aMax;x.fillStyle=cols[(rnd()*cols.length)|0];
  x.beginPath();x.ellipse(px,py,2+rnd()*rMax,1.5+rnd()*rMax*.6,rnd()*3,0,7);x.fill();}
  x.globalAlpha=1;}
function patches(x,rnd,n,col,aMax){for(let i=0;i<n;i++){
  x.globalAlpha=.05+rnd()*aMax;x.fillStyle=col;
  x.beginPath();x.ellipse(rnd()*W,rnd()*H,60+rnd()*170,30+rnd()*70,rnd()*3,0,7);x.fill();}
  x.globalAlpha=1;}
function vignette(x,a){const v=x.createRadialGradient(W/2,H/2,340,W/2,H/2,800);
  v.addColorStop(0,'rgba(10,6,28,0)');v.addColorStop(1,'rgba(10,6,28,'+a+')');
  x.fillStyle=v;x.fillRect(0,0,W,H);}
function tree(x,px,py,s,rnd){x.fillStyle='rgba(0,0,0,.25)';
  x.beginPath();x.ellipse(px,py+6*s,34*s,10*s,0,0,7);x.fill();
  x.fillStyle=sgrad(x,px-7*s,py,px+7*s,py,[[0,'#8A5A2B'],[1,'#5E3A17']]);
  x.fillRect(px-7*s,py-38*s,14*s,42*s);
  const greens=['#2E9E4F','#37B75C','#4CCB6B','#27914A'];
  for(let i=0;i<7;i++){const a=i/7*6.283,d=(i?26:0)*s;
    const cx=px+Math.cos(a)*d,cy=py-58*s+Math.sin(a)*d*.7,r=(i?30:38)*s;
    const g=x.createRadialGradient(cx-r*.35,cy-r*.4,4,cx,cy,r*1.15);
    g.addColorStop(0,greens[(i+1)%4]);g.addColorStop(1,greens[i%4]);
    x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();}
  x.fillStyle='#FF5964';
  for(let i=0;i<5;i++){x.beginPath();
    x.arc(px+(rnd()-.5)*70*s,py-58*s+(rnd()-.5)*44*s,4.5*s,0,7);x.fill();}}
function deadTree(x,px,py,s){x.strokeStyle='#2A2138';x.lineCap='round';
  x.lineWidth=13*s;x.beginPath();x.moveTo(px,py);x.lineTo(px+4*s,py-64*s);x.stroke();
  x.lineWidth=7*s;
  for(const d of[-1,1]){x.beginPath();x.moveTo(px+3*s,py-48*s);
    x.quadraticCurveTo(px+d*34*s,py-66*s,px+d*48*s,py-92*s);x.stroke();
    x.lineWidth=4*s;x.beginPath();x.moveTo(px+d*34*s,py-72*s);
    x.lineTo(px+d*56*s,py-78*s);x.stroke();x.lineWidth=7*s;}}
function cactus(x,px,py,s){x.fillStyle='rgba(0,0,0,.22)';
  x.beginPath();x.ellipse(px,py+4*s,26*s,8*s,0,0,7);x.fill();
  x.fillStyle=sgrad(x,px-12*s,py,px+12*s,py,[[0,'#3FA34D'],[.5,'#57C465'],[1,'#2C7A38']]);
  srr(x,px-12*s,py-72*s,24*s,76*s,12*s);x.fill();
  srr(x,px-30*s,py-52*s,14*s,30*s,7*s);x.fill();x.fillRect(px-30*s,py-30*s,20*s,12*s);
  srr(x,px+16*s,py-62*s,14*s,34*s,7*s);x.fill();x.fillRect(px+10*s,py-36*s,20*s,12*s);
  x.fillStyle='#FF8FB3';x.beginPath();x.arc(px,py-76*s,6*s,0,7);x.fill();}
function barrel(x,px,py,s){x.fillStyle='rgba(0,0,0,.28)';
  x.beginPath();x.ellipse(px,py+4*s,24*s,8*s,0,0,7);x.fill();
  x.fillStyle=sgrad(x,px-20*s,py,px+20*s,py,[[0,'#9C6633'],[.45,'#C07F42'],[1,'#7A4C22']]);
  srr(x,px-20*s,py-46*s,40*s,50*s,9*s);x.fill();
  x.strokeStyle='rgba(60,35,10,.55)';x.lineWidth=2.5*s;
  for(const dx of[-10,0,10]){x.beginPath();x.moveTo(px+dx*s,py-44*s);
    x.lineTo(px+dx*s,py+2*s);x.stroke();}
  x.fillStyle='#4A4A55';x.fillRect(px-21*s,py-38*s,42*s,6*s);
  x.fillRect(px-21*s,py-12*s,42*s,6*s);
  x.fillStyle='#D9A05B';x.beginPath();x.ellipse(px,py-46*s,20*s,6*s,0,0,7);x.fill();}
function crate(x,px,py,s,tnt){x.fillStyle='rgba(0,0,0,.3)';
  x.fillRect(px-26*s,py+2*s,54*s,8*s);
  x.fillStyle=tnt?sgrad(x,px,py-52*s,px,py,[[0,'#E5484D'],[1,'#B4232A']])
    :sgrad(x,px,py-52*s,px,py,[[0,'#C98A4B'],[1,'#9C6633']]);
  x.fillRect(px-26*s,py-52*s,52*s,54*s);
  x.lineWidth=4*s;x.strokeStyle=tnt?'#7A141B':'#6E451F';
  x.strokeRect(px-26*s,py-52*s,52*s,54*s);
  x.beginPath();x.moveTo(px-26*s,py-52*s);x.lineTo(px+26*s,py+2*s);
  x.moveTo(px+26*s,py-52*s);x.lineTo(px-26*s,py+2*s);x.stroke();
  if(tnt){x.fillStyle='#FFF3D6';x.fillRect(px-20*s,py-36*s,40*s,20*s);
    x.fillStyle='#B4232A';x.font='bold '+17*s+'px Fredoka';x.textAlign='center';
    x.fillText('TNT',px,py-20*s);}}
function fence(x){ /* cerca de madeira no perímetro da área jogável */
  const L=ARENA.l,R=ARENA.r,T=ARENA.t,B=ARENA.b;
  x.strokeStyle='#7A4C22';x.lineCap='round';
  for(const off of[0,17]){x.lineWidth=7;
    x.beginPath();x.moveTo(L,B-off);x.lineTo(L,T+off);x.lineTo(R,T+off);
    x.lineTo(R,B-off);x.stroke();}
  for(let px=L;px<=R;px+=86)for(const py of[T-4,B-30]){
    x.fillStyle=sgrad(x,px,py,px+15,py,[[0,'#A06A35'],[1,'#7A4C22']]);
    srr(x,px-7,py,15,36,5);x.fill();
    x.fillStyle='#C98A4B';x.beginPath();x.arc(px,py+2,8,Math.PI,0);x.fill();}
  for(let py=T+50;py<B-40;py+=86)for(const px of[L-7,R-8]){
    x.fillStyle=sgrad(x,px,py,px+15,py,[[0,'#A06A35'],[1,'#7A4C22']]);
    srr(x,px,py,15,36,5);x.fill();}}
function stoneWall(x,base,light,dark){
  const L=ARENA.l,R=ARENA.r,T=ARENA.t,B=ARENA.b;
  x.fillStyle=base;x.fillRect(0,0,W,T);x.fillRect(0,B,W,H-B);
  x.fillRect(0,0,L,H);x.fillRect(R,0,W-R,H);
  const rnd=sr(777);
  x.strokeStyle=dark;x.lineWidth=2.5;
  for(let px=0;px<W;px+=64){x.strokeRect(px+2,2,60,T-4);
    x.strokeRect(px+34,B+2,60,H-B-4);}
  for(let py=0;py<H;py+=64){x.strokeRect(2,py+2,L-4,60);
    x.strokeRect(R+2,py+34,W-R-4,60);}
  speckle(x,rnd,130,[light,dark],.25,7);
  x.fillStyle=light;x.fillRect(0,T-5,W,5);x.fillRect(0,B,W,5);
  x.fillRect(L-5,0,5,H);x.fillRect(R,0,5,H);
  x.strokeStyle='rgba(16,14,36,.8)';x.lineWidth=4;
  x.strokeRect(L,T,R-L,B-T);}
function lantern(x,px,py,s){x.fillStyle='#241B33';x.fillRect(px-3*s,py-58*s,6*s,60*s);
  const g=x.createRadialGradient(px,py-66*s,2,px,py-66*s,42*s);
  g.addColorStop(0,'rgba(255,190,80,.85)');g.addColorStop(1,'rgba(255,150,40,0)');
  x.fillStyle=g;x.beginPath();x.arc(px,py-66*s,42*s,0,7);x.fill();
  x.fillStyle='#FFC65C';srr(x,px-9*s,py-78*s,18*s,24*s,4*s);x.fill();
  x.lineWidth=3*s;x.strokeStyle='#241B33';x.strokeRect(px-9*s,py-78*s,18*s,24*s);
  x.beginPath();x.moveTo(px-13*s,py-78*s);x.lineTo(px,py-90*s);
  x.lineTo(px+13*s,py-78*s);x.closePath();x.fillStyle='#241B33';x.fill();}
function tomb(x,px,py,s,rnd){x.fillStyle='rgba(0,0,0,.35)';
  x.beginPath();x.ellipse(px,py+4*s,28*s,8*s,0,0,7);x.fill();
  x.fillStyle=sgrad(x,px-20*s,py,px+20*s,py,[[0,'#8E97AD'],[.5,'#B9C2D6'],[1,'#6E7794']]);
  x.beginPath();x.moveTo(px-20*s,py);x.lineTo(px-20*s,py-38*s);
  x.arc(px,py-38*s,20*s,Math.PI,0);x.lineTo(px+20*s,py);x.closePath();x.fill();
  x.lineWidth=3.5*s;x.strokeStyle='#3A3F55';x.stroke();
  x.strokeStyle='rgba(58,63,85,.7)';x.lineWidth=3*s;
  x.beginPath();x.moveTo(px,py-50*s);x.lineTo(px,py-24*s);
  x.moveTo(px-8*s,py-42*s);x.lineTo(px+8*s,py-42*s);x.stroke();
  x.strokeStyle='rgba(58,63,85,.45)';x.lineWidth=2*s;
  x.beginPath();x.moveTo(px-14*s,py-14*s);x.lineTo(px-4*s,py-6*s);
  x.lineTo(px-10*s,py+1*s);x.stroke();}
function paintBucket(x,px,py,s,col){x.fillStyle='rgba(0,0,0,.22)';
  x.beginPath();x.ellipse(px,py+4*s,24*s,7*s,0,0,7);x.fill();
  x.fillStyle=sgrad(x,px-20*s,py,px+20*s,py,[[0,'#E8ECF4'],[1,'#AEB8CC']]);
  x.beginPath();x.moveTo(px-20*s,py-38*s);x.lineTo(px+20*s,py-38*s);
  x.lineTo(px+15*s,py+2*s);x.lineTo(px-15*s,py+2*s);x.closePath();x.fill();
  x.lineWidth=3*s;x.strokeStyle='#5A6478';x.stroke();
  x.fillStyle=col;x.beginPath();x.ellipse(px,py-38*s,20*s,6*s,0,0,7);x.fill();
  x.fillRect(px+6*s,py-38*s,7*s,20*s);
  x.beginPath();x.arc(px+9.5*s,py-16*s,4*s,0,7);x.fill();}
function grassBase(x,rnd,seed){x.fillStyle=sgrad(x,0,0,0,H,
    [[0,'#57B93E'],[.55,'#46A832'],[1,'#388A28']]);x.fillRect(0,0,W,H);
  patches(x,rnd,26,'#2E7A20',.16);patches(x,rnd,18,'#7ED957',.13);
  speckle(x,rnd,700,['#2E7A20','#7ED957','#A8E063'],.3,4);
  /* tufos de grama */
  x.strokeStyle='rgba(30,110,25,.75)';x.lineWidth=2.4;x.lineCap='round';
  for(let i=0;i<130;i++){const px=rnd()*W,py=rnd()*H;
    for(let k=-1;k<=1;k++){x.beginPath();x.moveTo(px,py);
      x.quadraticCurveTo(px+k*4,py-8,px+k*7,py-13-rnd()*6);x.stroke();}}
  /* florzinhas */
  for(let i=0;i<36;i++){x.fillStyle=['#FFF3D6','#FF8FB3','#FFCA45'][i%3];
    x.beginPath();x.arc(rnd()*W,rnd()*H,3.4,0,7);x.fill();}}
/* Galinha desenhada (corpo, crista, bico, rabinho, patinhas).
   s=1 ≈ 38px de largura. ch opcional: {peckT,moving,runPh,phase}.
   Performance (26/12/2026): sprite pré-renderizado por cor×pose
   (parada/ciscando/correndo A/B, lado por espelho) — o vetor completo
   (~25 paths+gradientes) só roda 8 vezes, não 20× por frame. */
const CHICKEN_SPRITE={};
function chickenSprite(gold,pose){
  const key=(gold?'g':'w')+pose;
  if(CHICKEN_SPRITE[key])return CHICKEN_SPRITE[key];
  const c=document.createElement('canvas');c.width=c.height=360;
  const x=c.getContext('2d');x.scale(3,3);
  const ch=pose==='peck'?{peckT:-1,moving:false,phase:Math.PI/2}
    :pose==='runA'?{peckT:1,moving:true,runPh:Math.PI/2,phase:0}
    :pose==='runB'?{peckT:1,moving:true,runPh:Math.PI*1.5,phase:0}
    :{peckT:1,moving:false,phase:0};
  drawChickenVector(x,60,62,1,1,gold,0,ch);
  CHICKEN_SPRITE[key]=c;return c;}
function drawChicken(x,px,py,s,face,gold,t,ch){
  const pose=ch&&ch.moving?(Math.sin(ch.runPh||0)>0?'runA':'runB')
    :(ch&&ch.peckT<0&&Math.sin((t||0)*9+(ch.phase||0))>.2?'peck':'idle');
  const spr=chickenSprite(gold,pose);
  x.save();x.translate(px,py);
  if(ch&&ch.stunT>0)x.rotate(Math.sin((t||0)*16+(ch.phase||0))*.14);
  // squash barato: só escala do sprite em cache
  let csx=1,csy=1;
  if(ch&&ch.moving){const hop=Math.sin(ch.runPh||0);
    csy=1+hop*.09;csx=1-hop*.06;}
  else if(pose==='peck'){csy=.9;csx=1.07;}
  else{const br=Math.sin((t||0)*3.4+(ch?ch.phase||0:0))*.025;csy=1+br;csx=1-br*.7;}
  x.scale((face||1)*s*csx,s*csy);
  x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
  /* galinha ilustrada de cima (27/12/2026); fallback: vetor lateral */
  const chImg=(typeof assetImg==='function')&&assetImg('cenas/galinhas/objetos/galinha'+(gold?'-dourada':'')+'.png');
  if(chImg){x.fillStyle='rgba(60,30,10,.28)';
    x.beginPath();x.ellipse(0,19,27,9,0,0,7);x.fill();
    x.drawImage(chImg,-32,-24,64,48);}
  else x.drawImage(spr,-60,-62,120,120);
  if(gold){ // brilho da dourada continua vivo por cima do sprite
    x.fillStyle='#FFF3D6';
    const tw=.7+.3*Math.sin((t||0)*7+(ch?ch.phase:0));
    x.save();x.translate(-10,-24);x.scale(tw,tw);
    x.beginPath();
    x.moveTo(0,-8);x.lineTo(2,-2);x.lineTo(8,0);x.lineTo(2,2);
    x.lineTo(0,8);x.lineTo(-2,2);x.lineTo(-8,0);x.lineTo(-2,-2);
    x.closePath();x.fill();x.restore();}
  x.restore();
  if(ch&&ch.stunT>0){ // estrelinhas do atordoamento (ombrada de perto)
    x.save();x.translate(px,py-38*s);
    x.fillStyle='#FFCA45';x.strokeStyle='#100E24';x.lineWidth=1.6;
    for(let i=0;i<3;i++){const a=(t||0)*7+i*2.1;
      const sx2=Math.cos(a)*17,sy2=Math.sin(a)*6;
      x.save();x.translate(sx2,sy2);x.rotate(a);
      x.beginPath();
      x.moveTo(0,-6);x.lineTo(1.8,-1.8);x.lineTo(6,0);x.lineTo(1.8,1.8);
      x.lineTo(0,6);x.lineTo(-1.8,1.8);x.lineTo(-6,0);x.lineTo(-1.8,-1.8);
      x.closePath();x.fill();x.stroke();x.restore();}
    x.restore();}}
function drawChickenVector(x,px,py,s,face,gold,t,ch){
  const ink='#100E24';
  const peck=ch&&!ch.moving&&ch.peckT<0?
    Math.max(0,Math.sin((t||0)*9+(ch.phase||0))):0;
  const run=ch&&ch.moving?Math.sin(ch.runPh||0):0;
  const bob=ch&&ch.moving?Math.abs(Math.sin(ch.runPh||0))*3.2*s:0;
  x.save();x.translate(px,py);
  x.fillStyle='rgba(0,0,0,.25)';
  x.beginPath();x.ellipse(0,13*s,17*s,5.5*s,0,0,7);x.fill();
  if(gold){const g=x.createRadialGradient(0,-8*s,4,0,-8*s,42*s);
    g.addColorStop(0,'rgba(255,202,69,.5)');g.addColorStop(1,'rgba(255,202,69,0)');
    x.fillStyle=g;x.beginPath();x.arc(0,-8*s,42*s,0,7);x.fill();}
  x.scale((face||1)*s,s);x.translate(0,-bob/s);
  // patinhas laranja andando/ciscando
  x.strokeStyle='#E86A17';x.lineWidth=3.2;x.lineCap='round';
  for(const side of[-1,1]){
    const step=run*6*side;
    x.beginPath();x.moveTo(side*6,7);
    x.lineTo(side*6+step,14);x.stroke();
    x.beginPath();x.moveTo(side*6+step-4,15);
    x.lineTo(side*6+step+5,15);x.stroke();}
  // rabinho arrebitado atrás
  x.fillStyle=gold?'#E8A317':'#E8E4DA';
  x.strokeStyle=ink;x.lineWidth=2.6;
  for(const[rx,ry,rot]of[[-15,-13,-.85],[-18,-6,-.35],[-16,1,.15]]){
    x.save();x.translate(rx,ry);x.rotate(rot);
    x.beginPath();x.ellipse(0,0,11,5.2,0,0,7);x.fill();x.stroke();
    x.restore();}
  // corpo redondinho
  const bg=x.createRadialGradient(-5,-10,4,0,-2,24);
  if(gold){bg.addColorStop(0,'#FFE98A');bg.addColorStop(.6,'#FFCA45');
    bg.addColorStop(1,'#E8A317');}
  else{bg.addColorStop(0,'#FFFFFF');bg.addColorStop(.65,'#F7F3EA');
    bg.addColorStop(1,'#DDD6C6');}
  x.fillStyle=bg;
  x.beginPath();x.ellipse(0,-2,19,15.5,-.12,0,7);x.fill();
  x.lineWidth=3;x.strokeStyle=ink;x.stroke();
  // asinha
  x.fillStyle=gold?'#F5B921':'#EDE7DA';
  x.beginPath();x.ellipse(-3,0,11.5,8,-.35,0,7);x.fill();
  x.lineWidth=2.4;x.stroke();
  x.strokeStyle=gold?'rgba(146,90,0,.55)':'rgba(120,110,90,.5)';
  x.lineWidth=2;
  x.beginPath();x.arc(-4,-1,7,.4,2.4);x.stroke();
  x.beginPath();x.arc(-5,1,4.5,.4,2.4);x.stroke();
  // cabeça (abaixa ciscando)
  const hx=14+peck*5,hy=-15+peck*9;
  x.fillStyle=bg;
  x.beginPath();x.arc(hx,hy,10.5,0,7);x.fill();
  x.lineWidth=3;x.strokeStyle=ink;x.stroke();
  // crista vermelha
  x.fillStyle='#E5484D';
  for(const[cx,cy,cr]of[[hx-6,hy-9,4.6],[hx-1,hy-12,5.4],[hx+4.5,hy-10,4.4]]){
    x.beginPath();x.arc(cx,cy,cr,0,7);x.fill();
    x.lineWidth=2.2;x.stroke();}
  // barbela
  x.beginPath();x.ellipse(hx+6,hy+8,3.6,5.4,.2,0,7);x.fill();x.stroke();
  // bico laranja
  x.fillStyle='#FF9F1C';
  x.beginPath();x.moveTo(hx+8,hy-2.5);x.lineTo(hx+18,hy+.5);
  x.lineTo(hx+8,hy+4);x.closePath();x.fill();
  x.lineWidth=2.2;x.strokeStyle=ink;x.stroke();
  // olho + bochecha
  x.fillStyle='rgba(255,143,179,.65)';
  x.beginPath();x.arc(hx+3,hy+4.5,3.6,0,7);x.fill();
  x.fillStyle=ink;x.beginPath();x.arc(hx+4,hy-2,2.6,0,7);x.fill();
  x.fillStyle='#FFFFFF';x.beginPath();x.arc(hx+4.9,hy-2.9,1,0,7);x.fill();
  x.restore();}

/* Dinossauro desenhado em código, caprichado: anquilossauro azul de
   armadura (como na referência do Luciano) — corpo grande, placas,
   espinhos, clava na cauda, pernas andando, mandíbula que abre.
   d: {x,y,ang,legPhase,biteT,chewT,open,scale}. Vista de cima. */
function drawDino(x,d,t){
  const ink='#14202E',sc=d.scale||1;
  const run=1.25;
  const bob=Math.sin(d.legPhase*2)*3.2*run;
  const squash=1+Math.sin(d.legPhase*2)*.018*run;
  x.save();x.translate(d.x,d.y);
  /* sombra grande no chão (não gira com o corpo) */
  x.fillStyle='rgba(70,44,16,.34)';
  x.beginPath();x.ellipse(6,58*sc,168*sc,44*sc,0,0,7);x.fill();
  x.fillStyle='rgba(70,44,16,.2)';
  x.beginPath();x.ellipse(6,58*sc,196*sc,56*sc,0,0,7);x.fill();
  x.rotate(d.ang);x.scale(sc*squash,sc/squash);x.translate(0,bob*.35);
  const sway=Math.sin(d.legPhase)*10;
  /* cauda grossa com clava de espinhos */
  x.lineCap='round';
  x.strokeStyle=ink;x.lineWidth=47;
  x.beginPath();x.moveTo(-96,0);
  x.quadraticCurveTo(-158,sway*.7,-196,sway*1.5);x.stroke();
  const tg=x.createLinearGradient(-200,0,-80,0);
  tg.addColorStop(0,'#1D6FA8');tg.addColorStop(1,'#2E93C9');
  x.strokeStyle=tg;x.lineWidth=38;
  x.beginPath();x.moveTo(-96,0);
  x.quadraticCurveTo(-158,sway*.7,-196,sway*1.5);x.stroke();
  x.fillStyle='#8E6BC8';
  for(let i=0;i<5;i++){const tx=-118-i*19,ty=sway*(.25+i*.3);
    x.save();x.translate(tx,ty);x.rotate(-.5);
    x.beginPath();x.moveTo(-9,7);x.lineTo(0,-15);x.lineTo(9,7);
    x.closePath();x.fill();x.lineWidth=3;x.strokeStyle=ink;x.stroke();
    x.restore();}
  const clubX=-208,clubY=sway*1.65;
  x.fillStyle='#7A55B8';
  for(let i=0;i<8;i++){const a=i/8*6.283;
    x.beginPath();
    x.moveTo(clubX+Math.cos(a)*17,clubY+Math.sin(a)*15);
    x.lineTo(clubX+Math.cos(a)*34,clubY+Math.sin(a)*30);
    x.lineTo(clubX+Math.cos(a+.55)*17,clubY+Math.sin(a+.55)*15);
    x.closePath();x.fill();x.lineWidth=3;x.strokeStyle=ink;x.stroke();}
  const cg=x.createRadialGradient(clubX-8,clubY-8,4,clubX,clubY,30);
  cg.addColorStop(0,'#B79CED');cg.addColorStop(1,'#6D45A8');
  x.fillStyle=cg;x.beginPath();x.ellipse(clubX,clubY,27,24,0,0,7);x.fill();
  x.lineWidth=4.5;x.strokeStyle=ink;x.stroke();
  /* pernas andando (alternadas, com garra) */
  const leg=(lx,side,ph)=>{
    const step=Math.sin(d.legPhase+ph)*21*run;
    const lift=Math.max(0,Math.cos(d.legPhase+ph))*7*run;
    const fx=lx+step,fy=side*(94-lift);
    x.strokeStyle=ink;x.lineWidth=31;
    x.beginPath();x.moveTo(lx,side*40);x.lineTo(fx,fy);x.stroke();
    x.strokeStyle='#1D6FA8';x.lineWidth=23;
    x.beginPath();x.moveTo(lx,side*40);x.lineTo(fx,fy);x.stroke();
    x.fillStyle='#2E93C9';
    x.beginPath();x.ellipse(fx+5,fy,19,14,0,0,7);x.fill();
    x.lineWidth=3.5;x.strokeStyle=ink;x.stroke();
    x.fillStyle='#FFF3D6';
    for(const gy of[-9,0,9]){x.beginPath();
      x.moveTo(fx+19,fy+gy-4);x.lineTo(fx+31,fy+gy);x.lineTo(fx+19,fy+gy+4);
      x.closePath();x.fill();x.lineWidth=2.2;x.stroke();}};
  leg(-70,-1,0);leg(58,-1,Math.PI);leg(-70,1,Math.PI);leg(58,1,0);
  /* corpo blindado */
  const bg=x.createRadialGradient(-34,-38,24,0,0,150);
  bg.addColorStop(0,'#5CC3EA');bg.addColorStop(.55,'#2E93C9');
  bg.addColorStop(1,'#1A639C');
  x.fillStyle=bg;
  x.beginPath();x.ellipse(0,0,128,84,0,0,7);x.fill();
  x.lineWidth=6;x.strokeStyle=ink;x.stroke();
  /* manchas roxas/rosas da referência */
  x.fillStyle='rgba(155,93,229,.5)';
  for(const[mx,my,mr]of[[-58,-40,27],[28,44,31],[66,-30,21],[-16,8,24]]){
    x.beginPath();x.ellipse(mx,my,mr,mr*.66,mx*.02,0,7);x.fill();}
  x.fillStyle='rgba(255,111,181,.42)';
  for(const[mx,my,mr]of[[-84,26,17],[44,-52,15],[-2,-56,13]]){
    x.beginPath();x.ellipse(mx,my,mr,mr*.7,0,0,7);x.fill();}
  /* placas da armadura em fileiras */
  if(!drawDino._plate){const pc=document.createElement('canvas');
    pc.width=pc.height=96;const q=pc.getContext('2d');
    const pg=q.createRadialGradient(34,30,3,48,48,54);
    pg.addColorStop(0,'#F7E8C4');pg.addColorStop(.65,'#E3CCA0');
    pg.addColorStop(1,'#B9955F');q.fillStyle=pg;q.beginPath();
    for(let i=0;i<6;i++){const a=i/6*6.283+.5;
      const vx=48+Math.cos(a)*44,vy=48+Math.sin(a)*36;
      i?q.lineTo(vx,vy):q.moveTo(vx,vy);}
    q.closePath();q.fill();q.lineWidth=5;
    q.strokeStyle='rgba(90,64,32,.85)';q.stroke();
    q.fillStyle='rgba(255,255,255,.65)';
    q.beginPath();q.ellipse(34,32,15,9,-.5,0,7);q.fill();
    drawDino._plate=pc;}
  const plate=(px,py,pr)=>{
    const w=pr*2.18;x.drawImage(drawDino._plate,px-w/2,py-w/2,w,w);};
  for(const[px,py,pr]of[[-88,-34,23],[-48,-44,26],[-4,-48,27],[40,-42,24],
      [-96,8,25],[-52,0,29],[-6,-2,31],[38,2,27],[76,-14,21],
      [-78,42,22],[-34,46,25],[12,44,24],[54,36,20]])
    plate(px,py,pr*.84);
  /* espinhos laterais */
  x.fillStyle='#FFF3D6';
  for(const side of[-1,1])for(let i=0;i<6;i++){
    const sx=-92+i*34,sy=side*(72-Math.abs(i-2.5)*5);
    x.save();x.translate(sx,sy);x.rotate(side*.5);
    x.beginPath();x.moveTo(-11,0);x.lineTo(2,side*25);x.lineTo(13,0);
    x.closePath();x.fill();x.lineWidth=3;x.strokeStyle=ink;x.stroke();
    x.restore();}
  /* brilho gel no casco */
  x.fillStyle='rgba(255,255,255,.28)';
  x.beginPath();x.ellipse(-42,-46,58,20,-.32,0,7);x.fill();
  /* cabeça com gola (frill) */
  const bite=d.biteT>0?Math.sin(clamp(d.biteT/.45,0,1)*Math.PI):0;
  const chew=d.chewT>0?Math.abs(Math.sin(t*16))*.85:0;
  const open=clamp((d.open!=null?d.open:.38)+bite*.75-chew*.7,0,1.1);
  const hx=112,hy=Math.sin(d.legPhase*2)*2.4;
  const fg=x.createRadialGradient(hx-16,hy-26,8,hx,hy,82);
  fg.addColorStop(0,'#7E5CC9');fg.addColorStop(.62,'#5B3FA8');
  fg.addColorStop(1,'#3E2A78');
  x.fillStyle=fg;
  x.beginPath();x.ellipse(hx-8,hy,52,74,0,0,7);x.fill();
  x.lineWidth=5.5;x.strokeStyle=ink;x.stroke();
  x.fillStyle='rgba(255,111,181,.5)';
  for(const[fx,fy,fr]of[[-26,-40,15],[-30,34,17],[-6,-58,12],[-4,56,13]]){
    x.beginPath();x.ellipse(hx+fx,hy+fy,fr,fr*.72,0,0,7);x.fill();}
  x.fillStyle='#FFF3D6';
  for(let i=0;i<9;i++){const a=-1.25+i*.31;
    const sx=hx-8+Math.cos(a)*50,sy=hy+Math.sin(a)*72;
    x.save();x.translate(sx,sy);x.rotate(a+Math.PI/2);
    x.beginPath();x.moveTo(-8,0);x.lineTo(0,-19);x.lineTo(8,0);
    x.closePath();x.fill();x.lineWidth=2.6;x.strokeStyle=ink;x.stroke();
    x.restore();}
  /* chifres da gola */
  for(const side of[-1,1]){
    x.fillStyle='#FFF3D6';x.beginPath();
    x.moveTo(hx+6,hy+side*34);x.lineTo(hx+34,hy+side*58);
    x.lineTo(hx+24,hy+side*26);x.closePath();x.fill();
    x.lineWidth=3.5;x.strokeStyle=ink;x.stroke();}
  /* focinho + mandíbula */
  const hg=x.createRadialGradient(hx+26,hy-18,6,hx+34,hy,62);
  hg.addColorStop(0,'#6CCBF2');hg.addColorStop(1,'#2277B5');
  x.fillStyle=hg;
  x.beginPath();x.ellipse(hx+38,hy,56,45,0,0,7);x.fill();
  x.lineWidth=5;x.strokeStyle=ink;x.stroke();
  /* boca aberta com dentes */
  if(open>.06){
    x.fillStyle='#7A1220';
    x.beginPath();x.ellipse(hx+66,hy,34,10+open*21,0,0,7);x.fill();
    x.fillStyle='#C72C41';
    x.beginPath();x.ellipse(hx+58,hy+open*10,22,6+open*8,0,0,7);x.fill();
    x.fillStyle='#FFFFFF';
    for(let i=0;i<5;i++){const tx=hx+42+i*13;
      x.beginPath();x.moveTo(tx,hy-8-open*13);x.lineTo(tx+6,hy+2);
      x.lineTo(tx+12,hy-8-open*13);x.closePath();x.fill();
      x.beginPath();x.moveTo(tx,hy+8+open*15);x.lineTo(tx+6,hy-1);
      x.lineTo(tx+12,hy+8+open*15);x.closePath();x.fill();}}
  x.strokeStyle=ink;x.lineWidth=4;x.lineCap='round';
  x.beginPath();x.arc(hx+58,hy+2,30,-.5+open*.25,.55-open*.25);x.stroke();
  /* chifre do nariz */
  x.fillStyle='#FFF3D6';x.beginPath();
  x.moveTo(hx+58,hy-14);x.lineTo(hx+83,hy-4);x.lineTo(hx+60,hy+5);
  x.closePath();x.fill();x.lineWidth=3.5;x.strokeStyle=ink;x.stroke();
  /* olho bravo + sobrancelha */
  for(const side of[-1,1]){
    const ex=hx+30,ey=hy+side*27;
    x.fillStyle='#FFFFFF';
    x.beginPath();x.ellipse(ex,ey,12.5,10.5,0,0,7);x.fill();
    x.lineWidth=3.4;x.strokeStyle=ink;x.stroke();
    x.fillStyle='#E5484D';
    x.beginPath();x.arc(ex+4,ey,6.4,0,7);x.fill();
    x.fillStyle=ink;
    x.beginPath();x.arc(ex+5.5,ey,3.4,0,7);x.fill();
    x.fillStyle='#FFFFFF';
    x.beginPath();x.arc(ex+7,ey-2.4,1.7,0,7);x.fill();
    x.strokeStyle=ink;x.lineWidth=6;
    x.beginPath();x.moveTo(ex-13,ey-side*13);x.lineTo(ex+13,ey-side*5);x.stroke();}
  /* narinas soltando fumacinha no aviso */
  x.fillStyle='rgba(20,32,46,.75)';
  for(const side of[-1,1]){x.beginPath();
    x.ellipse(hx+80,hy+side*13,6,4.4,side*.4,0,7);x.fill();}
  if(open>.72){
    x.fillStyle='rgba(255,255,255,.5)';
    for(const side of[-1,1])for(let i=0;i<3;i++){
      x.beginPath();
      x.arc(hx+96+i*17,hy+side*(15+i*7),5+i*3.4,0,7);x.fill();}}
  x.restore();
}
/* caixote de madeira com cantoneira de metal (como na referência) */
function drawCrateTop(c){
  const s=c.s,ink='#14202E';
  actx.fillStyle='rgba(70,44,16,.34)';
  actx.beginPath();actx.ellipse(c.x+4,c.y+s*.52,s*.58,s*.2,0,0,7);actx.fill();
  const g=actx.createLinearGradient(c.x-s/2,c.y-s/2,c.x+s/2,c.y+s/2);
  g.addColorStop(0,'#D89A55');g.addColorStop(.55,'#B97A38');g.addColorStop(1,'#96602A');
  actx.fillStyle=g;
  actx.beginPath();actx.roundRect(c.x-s/2,c.y-s/2,s,s,7);actx.fill();
  actx.lineWidth=4.5;actx.strokeStyle='#5E3A17';actx.stroke();
  /* tábuas */
  actx.strokeStyle='rgba(94,58,23,.65)';actx.lineWidth=3;
  for(const f of[-1/6,1/6]){actx.beginPath();
    actx.moveTo(c.x-s/2+5,c.y+f*s);actx.lineTo(c.x+s/2-5,c.y+f*s);actx.stroke();}
  actx.fillStyle='rgba(255,230,180,.28)';
  actx.fillRect(c.x-s/2+6,c.y-s/2+6,s-12,7);
  /* moldura interna + X */
  actx.lineWidth=5;actx.strokeStyle='#7E5226';
  actx.strokeRect(c.x-s*.36,c.y-s*.36,s*.72,s*.72);
  actx.lineWidth=4;actx.beginPath();
  actx.moveTo(c.x-s*.36,c.y-s*.36);actx.lineTo(c.x+s*.36,c.y+s*.36);
  actx.moveTo(c.x+s*.36,c.y-s*.36);actx.lineTo(c.x-s*.36,c.y+s*.36);actx.stroke();
  /* cantoneiras de metal azul */
  actx.fillStyle='#3D6E9E';actx.strokeStyle=ink;actx.lineWidth=2.6;
  for(const[sx,sy]of[[-1,-1],[1,-1],[-1,1],[1,1]]){
    const cx=c.x+sx*s/2,cy=c.y+sy*s/2;
    actx.beginPath();
    actx.moveTo(cx,cy);actx.lineTo(cx-sx*17,cy);actx.lineTo(cx-sx*17,cy-sy*7);
    actx.lineTo(cx-sx*7,cy-sy*7);actx.lineTo(cx-sx*7,cy-sy*17);
    actx.lineTo(cx,cy-sy*17);actx.closePath();actx.fill();actx.stroke();
    actx.fillStyle='#D7E6F2';
    actx.beginPath();actx.arc(cx-sx*5,cy-sy*5,2.4,0,7);actx.fill();
    actx.fillStyle='#3D6E9E';}
  if(c.rachado){ /* rachadura depois de bater */
    actx.strokeStyle='rgba(46,28,10,.9)';actx.lineWidth=3.4;actx.lineCap='round';
    actx.beginPath();
    actx.moveTo(c.x-s*.3,c.y-s*.42);actx.lineTo(c.x-s*.08,c.y-s*.1);
    actx.lineTo(c.x-s*.24,c.y+s*.16);actx.lineTo(c.x+s*.02,c.y+s*.4);
    actx.moveTo(c.x-s*.08,c.y-s*.1);actx.lineTo(c.x+s*.22,c.y-s*.22);
    actx.moveTo(c.x-s*.24,c.y+s*.16);actx.lineTo(c.x+s*.3,c.y+s*.3);
    actx.stroke();}
}

/* ---- obstáculos top-down na clareira ---- */
function drawObstacleTop(o){
  /* asset ilustrado da pasta, se existir; senao desenho em codigo.
     Sprites top-down puros (so o tampo/topo, 3D simples cartoon,
     27/12/2026): fatores = 1/fracao do corpo no canvas do sprite
     (resto e respiro + sombra macia), entao o corpo desenhado casa
     com a pegada de colisao o.w x o.h sem esticar a perspectiva. */
  const assetSizes={caixa:[o.w*1.28,o.h*1.28],pilha:[o.w*1.23,o.h*1.3],
    pedra:[o.w*1.22,o.h*1.59],tronco:[o.w*1.4,o.h*1.39]};
  const asz=assetSizes[o.kind];
  if(asz&&drawAssetObj('cenas/dinossauro/objetos/'+o.kind+'.png',
      o.x,o.y,asz[0],asz[1]))return;
  const ink='#2A1D10';
  if(o.kind==='caixa'){drawCrateTop({x:o.x,y:o.y,s:o.w,rachado:o.rachado});return;}
  if(o.kind==='pilha'){
    drawCrateTop({x:o.x-22,y:o.y-24,s:66,rachado:o.rachado});
    drawCrateTop({x:o.x+24,y:o.y+26,s:70,rachado:false});return;}
  actx.fillStyle='rgba(70,44,16,.32)';
  actx.beginPath();actx.ellipse(o.x+5,o.y+o.h*.46,o.w*.56,o.h*.22,0,0,7);actx.fill();
  if(o.kind==='pedra'){
    const pedra=(px,py,rx,ry,rot)=>{
      const g=actx.createRadialGradient(px-rx*.35,py-ry*.4,3,px,py,rx*1.15);
      g.addColorStop(0,'#C9BDA6');g.addColorStop(.6,'#9A8C76');g.addColorStop(1,'#6E6252');
      actx.fillStyle=g;actx.beginPath();actx.ellipse(px,py,rx,ry,rot,0,7);actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#4A3F2E';actx.stroke();
      actx.strokeStyle='rgba(255,248,230,.4)';actx.lineWidth=3;actx.lineCap='round';
      actx.beginPath();actx.arc(px-rx*.25,py-ry*.28,rx*.42,Math.PI*.95,Math.PI*1.55);actx.stroke();};
    pedra(o.x,o.y,o.w/2,o.h/2,.12);
    pedra(o.x-o.w*.34,o.y+o.h*.3,o.w*.24,o.h*.27,-.3);
    pedra(o.x+o.w*.36,o.y-o.h*.28,o.w*.22,o.h*.25,.4);
    actx.fillStyle='#5FA84E';
    for(let i=0;i<4;i++){actx.beginPath();
      actx.ellipse(o.x-o.w*.24+i*o.w*.16,o.y-o.h*.3+((o.seed+i*7)%9),10,5.5,0,0,7);actx.fill();}
    if(o.rachado){actx.strokeStyle='rgba(46,36,24,.85)';actx.lineWidth=3.2;
      actx.beginPath();actx.moveTo(o.x-18,o.y-22);actx.lineTo(o.x-4,o.y-4);
      actx.lineTo(o.x-14,o.y+14);actx.lineTo(o.x+4,o.y+26);actx.stroke();}
    return;}
  /* tronco deitado atravessado no caminho (visto de cima) */
  const y0=o.y-o.h/2;
  const g=actx.createLinearGradient(0,y0,0,o.y+o.h/2);
  g.addColorStop(0,'#B07A40');g.addColorStop(.5,'#85562A');g.addColorStop(1,'#5E3A17');
  actx.fillStyle=g;actx.beginPath();
  actx.roundRect(o.x-o.w/2,y0,o.w,o.h,o.h/2);actx.fill();
  actx.lineWidth=4.5;actx.strokeStyle='#452A10';actx.stroke();
  actx.strokeStyle='rgba(69,42,16,.6)';actx.lineWidth=2.8;actx.lineCap='round';
  for(let i=0;i<3;i++){const ly=y0+o.h*(.3+i*.22);
    actx.beginPath();actx.moveTo(o.x-o.w/2+18,ly);
    actx.quadraticCurveTo(o.x,ly+4,o.x+o.w/2-16,ly-2);actx.stroke();}
  actx.fillStyle='rgba(255,230,180,.26)';
  actx.beginPath();actx.ellipse(o.x,y0+8,o.w*.4,5.5,0,0,7);actx.fill();
  for(const side of[-1,1]){
    actx.beginPath();actx.ellipse(o.x+side*(o.w/2-3),o.y,11,o.h/2-3,0,0,7);
    actx.fillStyle='#E3B878';actx.fill();
    actx.lineWidth=3.4;actx.strokeStyle='#7E5226';actx.stroke();
    actx.beginPath();actx.ellipse(o.x+side*(o.w/2-3),o.y,6,o.h*.3,0,0,7);
    actx.strokeStyle='rgba(138,90,43,.8)';actx.lineWidth=2.2;actx.stroke();}
  const bx=o.x+o.w*.16+((o.seed*7)%17)-8;
  actx.strokeStyle='#5E3A17';actx.lineWidth=8;
  actx.beginPath();actx.moveTo(bx,y0+5);
  actx.quadraticCurveTo(bx+7,y0-13,bx+18,y0-19);actx.stroke();
  actx.fillStyle='#4CCB6B';
  for(const[lx,ly,lr]of[[bx+22,y0-22,12],[bx+7,y0-26,9],[bx+31,y0-13,8]]){
    actx.beginPath();actx.ellipse(lx,ly,lr,lr*.62,-.5,0,7);actx.fill();
    actx.lineWidth=2.3;actx.strokeStyle='rgba(20,70,34,.7)';actx.stroke();}
}
/* ---- clareira top-down rolando: mata em cima/embaixo, areia no meio.
   Tile pré-renderizado de 1280px deslizando (FPS), igual à foto. ---- */
let DINO_TILE=null;
function dinoTile(){
  if(DINO_TILE)return DINO_TILE;
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const x=c.getContext('2d');
  const renderTile=ox=>{x.save();x.translate(ox,0);const rnd=sr(909);
  const TOP=148,BOT=612;
  /* mata fechada (fundo) */
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#1E5C2E'],[.5,'#174A24'],[1,'#123B1C']]);
  x.fillRect(0,0,W,H);
  patches(x,rnd,34,'#0E3318',.35);patches(x,rnd,22,'#2E7A3A',.22);
  /* faixa de areia jogável */
  x.fillStyle='rgba(0,0,0,.38)';x.fillRect(0,TOP+8,W,BOT-TOP);
  const sg=x.createLinearGradient(0,TOP,0,BOT);
  sg.addColorStop(0,'#EBC894');sg.addColorStop(.5,'#E2BC82');sg.addColorStop(1,'#D2A96C');
  x.fillStyle=sg;x.fillRect(0,TOP,W,BOT-TOP);
  x.save();x.beginPath();x.rect(-300,TOP,W+600,BOT-TOP);x.clip();
  patches(x,rnd,30,'#B98F52',.16);patches(x,rnd,20,'#F7E3B8',.18);
  speckle(x,rnd,820,['#B98F52','#F7E3B8','#A37C42'],.24,5,[0,TOP,W,BOT-TOP]);
  /* pegadas antigas atravessando a areia */
  x.fillStyle='rgba(146,104,52,.32)';
  for(let i=0;i<13;i++){const px=40+i*104,py=392+Math.sin(i*1.35)*126;
    x.save();x.translate(px,py);x.rotate(Math.cos(i*1.35)*.5);
    x.beginPath();x.ellipse(0,0,25,17,0,0,7);x.fill();
    for(const tx of[-15,0,15]){x.beginPath();
      x.ellipse(24,tx*.72,10,6.4,tx*.02,0,7);x.fill();}
    x.restore();}
  /* tufinhos, pedrinhas e folhas secas esparsos */
  x.strokeStyle='rgba(74,128,52,.55)';x.lineWidth=2.6;x.lineCap='round';
  for(let i=0;i<80;i++){const px=rnd()*W,py=TOP+22+rnd()*(BOT-TOP-44);
    for(let k=-1;k<=1;k++){x.beginPath();x.moveTo(px,py);
      x.quadraticCurveTo(px+k*5,py-10,px+k*9,py-16-rnd()*7);x.stroke();}}
  for(let i=0;i<38;i++){const px=rnd()*W,py=TOP+24+rnd()*(BOT-TOP-48);
    x.fillStyle='rgba(122,110,96,.55)';
    x.beginPath();x.ellipse(px,py,5+rnd()*9,3.5+rnd()*5,rnd()*3,0,7);x.fill();}
  for(let i=0;i<30;i++){const px=rnd()*W,py=TOP+20+rnd()*(BOT-TOP-40);
    x.save();x.translate(px,py);x.rotate(rnd()*6.28);
    x.fillStyle=i%3?'rgba(87,199,101,.5)':'rgba(255,202,69,.5)';
    x.beginPath();x.moveTo(-9,0);x.quadraticCurveTo(0,-6,9,0);
    x.quadraticCurveTo(0,6,-9,0);x.fill();x.restore();}
  for(const sx of[340-W,340,340+W]){
    const sun=x.createRadialGradient(sx,TOP+40,40,sx,TOP+40,640);
    sun.addColorStop(0,'rgba(255,240,190,.18)');sun.addColorStop(1,'rgba(255,240,190,0)');
    x.fillStyle=sun;x.fillRect(0,TOP,W,BOT-TOP);}
  x.restore();
  /* borda física: pedras e troncos na beira da areia */
  const pedra=(px,py,r)=>{x.fillStyle='rgba(0,0,0,.3)';
    x.beginPath();x.ellipse(px,py+r*.55,r*1.05,r*.42,0,0,7);x.fill();
    const g=x.createRadialGradient(px-r*.35,py-r*.4,3,px,py,r*1.15);
    g.addColorStop(0,'#B9AE9C');g.addColorStop(.6,'#8D8271');g.addColorStop(1,'#655A4B');
    x.fillStyle=g;x.beginPath();
    x.ellipse(px,py,r,r*.78,(px*7+py)%3*.2,0,7);x.fill();
    x.lineWidth=3;x.strokeStyle='rgba(52,44,34,.8)';x.stroke();
    x.strokeStyle='rgba(255,246,224,.35)';x.lineWidth=2.4;
    x.beginPath();x.arc(px-r*.25,py-r*.3,r*.42,Math.PI*.9,Math.PI*1.55);x.stroke();};
  for(let px=14;px<W+40;px+=50+rnd()*24){
    pedra(px,TOP+3,18+rnd()*11);pedra(px+26,BOT-3,18+rnd()*11);}
  for(const[tx,ty,rot]of[[252,TOP+5,.14],[W-300,BOT-5,-.1],[760,TOP+4,-.08],[430,BOT-4,.12]]){
    x.save();x.translate(tx,ty);x.rotate(rot);
    x.fillStyle='rgba(0,0,0,.3)';
    x.beginPath();x.ellipse(0,12,72,12,0,0,7);x.fill();
    x.fillStyle=sgrad(x,0,-14,0,14,[[0,'#A06A35'],[.5,'#7E5226'],[1,'#5E3A17']]);
    srr(x,-72,-14,144,28,14);x.fill();
    x.lineWidth=3.5;x.strokeStyle='#452A10';srr(x,-72,-14,144,28,14);x.stroke();
    x.strokeStyle='rgba(69,42,16,.65)';x.lineWidth=2.4;
    for(const ly of[-6,1,7]){x.beginPath();x.moveTo(-62,ly);
      x.quadraticCurveTo(0,ly+4,62,ly);x.stroke();}
    x.fillStyle='#D9A05B';x.beginPath();x.ellipse(72,0,9,14,0,0,7);x.fill();
    x.strokeStyle='#8A5A2B';x.beginPath();x.ellipse(72,0,5.5,8.5,0,0,7);x.stroke();
    x.restore();}
  /* mata: copas em camadas invadindo as bordas de cima e de baixo */
  const folha=(px,py,r,rot,col)=>{x.save();x.translate(px,py);x.rotate(rot);
    x.fillStyle=col;x.beginPath();
    x.moveTo(-r,0);x.quadraticCurveTo(0,-r*.72,r,0);
    x.quadraticCurveTo(0,r*.72,-r,0);x.fill();
    x.strokeStyle='rgba(10,44,18,.5)';x.lineWidth=2;
    x.beginPath();x.moveTo(-r*.85,0);x.lineTo(r*.85,0);x.stroke();x.restore();};
  const copa=(px,py,r)=>{const greens=['#2E9E4F','#37B75C','#57C465','#22703A'];
    for(let i=0;i<8;i++){const a=i/8*6.283,d=i?r*.52:0;
      const cx=px+Math.cos(a)*d,cy=py+Math.sin(a)*d*.72,rr=i?r*.58:r*.72;
      const g=x.createRadialGradient(cx-rr*.35,cy-rr*.4,3,cx,cy,rr*1.18);
      g.addColorStop(0,greens[(i+1)%4]);g.addColorStop(1,greens[i%4]);
      x.fillStyle=g;x.beginPath();x.arc(cx,cy,rr,0,7);x.fill();}
    for(let i=0;i<7;i++)folha(px+(rnd()-.5)*r*1.5,py+(rnd()-.5)*r,
      17+rnd()*15,rnd()*6.28,rnd()<.5?'#4CCB6B':'#2E8C46');};
  for(let px=-30;px<W+70;px+=72){copa(px,86+rnd()*30,58+rnd()*24);
    copa(px+36,H-52-rnd()*26,60+rnd()*24);}
  for(let px=10;px<W+50;px+=118){copa(px,TOP-16-rnd()*14,42+rnd()*16);
    copa(px+58,BOT+16+rnd()*14,44+rnd()*16);}
  /* cipós e flores na mata */
  x.strokeStyle='rgba(46,140,70,.85)';x.lineWidth=4;x.lineCap='round';
  for(let i=0;i<15;i++){const px=30+i*88+rnd()*30,len=40+rnd()*52;
    x.beginPath();x.moveTo(px,116);
    x.quadraticCurveTo(px+12,116+len*.55,px-4,116+len);x.stroke();
    folha(px-6,120+len,15,rnd()*6.28,'#57C465');}
  for(let i=0;i<46;i++){const top=i%2===0;
    const px=rnd()*W,py=top?96+rnd()*52:H-96+rnd()*52;
    x.fillStyle=['#FF8FB3','#FFCA45','#FFFFFF','#FF7A59'][i%4];
    for(let k=0;k<5;k++){const a=k/5*6.283;
      x.beginPath();x.arc(px+Math.cos(a)*5,py+Math.sin(a)*5,4.2,0,7);x.fill();}
    x.fillStyle='#FFD32A';x.beginPath();x.arc(px,py,3,0,7);x.fill();}
  x.restore();};
  /* desenha deslocado dos dois lados: tile periódico, sem emenda */
  renderTile(0);renderTile(-W);renderTile(W);
  DINO_TILE=c;return c;
}
function drawDinoWorld(ms,t){
  const scroll=ms?ms.scroll:0;
  const fundo=assetImg('cenas/dinossauro/fundo.webp');
  if(fundo){/* ilustrado rolando em espelho: borda casa com borda, sem emenda */
    const seg=Math.floor(scroll/W),off=-(scroll-seg*W);
    for(let i=-1;i<2;i++){const dx=off+i*W;
      if(((seg+i)%2+2)%2===0)actx.drawImage(fundo,dx,0,W,H);
      else{actx.save();actx.translate(dx+W,0);actx.scale(-1,1);
        actx.drawImage(fundo,0,0,W,H);actx.restore();}}}
  else{const tile=dinoTile();
    const off=-((scroll%W)+W)%W;
    actx.drawImage(tile,off,0);actx.drawImage(tile,off+W,0);}
  /* zona de perigo junto à boca do dinossauro */
  const bocaX=ms?ms.bocaX:CONFIG.dinossauro.bocaBase;
  const danger=actx.createLinearGradient(0,0,bocaX+110,0);
  danger.addColorStop(0,'rgba(220,40,60,.26)');
  danger.addColorStop(.78,'rgba(220,40,60,.13)');
  danger.addColorStop(1,'rgba(220,40,60,0)');
  actx.fillStyle=danger;actx.fillRect(0,148,bocaX+110,612-148);
  actx.strokeStyle='rgba(255,90,90,.5)';actx.lineWidth=3;
  actx.setLineDash([10,9]);actx.lineDashOffset=-t*70;
  actx.beginPath();actx.moveTo(bocaX,156);actx.lineTo(bocaX,604);
  actx.stroke();actx.setLineDash([]);
  /* folhas caindo da mata, bem leves */
  for(let i=0;i<12;i++){
    const fx=((i*173+scroll*.35+t*(22+i%4*9))%(W+80))-40;
    const fy=150+((i*97+t*(30+i%3*14))%(H-230));
    actx.save();actx.translate(fx+Math.sin(t*2.2+i)*16,fy);
    actx.rotate(t*1.6+i*1.7);
    actx.globalAlpha=.45;actx.fillStyle=i%3?'#57C465':'#FFCA45';
    actx.beginPath();actx.moveTo(-9,0);
    actx.quadraticCurveTo(0,-6.5,9,0);actx.quadraticCurveTo(0,6.5,-9,0);
    actx.fill();actx.restore();}
  actx.globalAlpha=1;
}

const SCENES={
bomba(x){const rnd=sr(303);
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#D9A860'],[.55,'#C08B45'],[1,'#A87434']]);
  x.fillRect(0,0,W,H);
  patches(x,rnd,24,'#8A5A2B',.18);patches(x,rnd,16,'#F2D49B',.15);
  speckle(x,rnd,650,['#8A5A2B','#F2D49B','#6E451F'],.28,5);
  /* marcas de pneu / trilhas */
  x.strokeStyle='rgba(110,69,31,.35)';x.lineWidth=9;x.lineCap='round';
  for(const off of[-16,16]){x.beginPath();
    x.moveTo(90,H-90+off);x.quadraticCurveTo(W/2,H/2+off,W-90,100+off);x.stroke();}
  fence(x);
  crate(x,66,116,1,false);crate(x,66,64,.9,true);crate(x,128,64,.85,false);
  crate(x,W-66,116,1,true);crate(x,W-128,64,.85,false);
  crate(x,66,H-24,1,true);crate(x,W-66,H-24,1,false);crate(x,W-128,H-24,.85,true);
  barrel(x,150,H-26,.85);barrel(x,W-196,42,.8);barrel(x,196,42,.75);
  crate(x,60,330,.9,false);crate(x,60,392,.8,true);
  crate(x,W-60,330,.9,true);crate(x,W-60,392,.8,false);
  barrel(x,58,470,.8);barrel(x,W-58,470,.8);
  for(const[sx,sy]of[[330,220],[950,500],[640,360],[430,560],[880,180]]){
    const sg=x.createRadialGradient(sx,sy,6,sx,sy,74);
    sg.addColorStop(0,'rgba(40,24,14,.55)');sg.addColorStop(1,'rgba(40,24,14,0)');
    x.fillStyle=sg;x.beginPath();x.ellipse(sx,sy,74,44,0,0,7);x.fill();}
  vignette(x,.24);},
tanque(x){const rnd=sr(404);
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#F2D49B'],[.55,'#E8BE7E'],[1,'#D9A860']]);
  x.fillRect(0,0,W,H);
  patches(x,rnd,22,'#C9974F',.2);patches(x,rnd,16,'#FFF0CC',.18);
  /* dunas suaves */
  x.strokeStyle='rgba(185,133,72,.5)';x.lineWidth=5;x.lineCap='round';
  for(let i=0;i<14;i++){const px=rnd()*W,py=90+rnd()*(H-180);
    x.beginPath();x.arc(px,py,40+rnd()*70,Math.PI*1.08,Math.PI*1.72);x.stroke();}
  speckle(x,rnd,650,['#B98548','#FFF0CC','#A97A38'],.26,4);
  /* marcas de esteira */
  x.strokeStyle='rgba(140,100,50,.4)';x.lineWidth=13;x.setLineDash([16,12]);
  x.beginPath();x.moveTo(120,H-120);x.quadraticCurveTo(W/2,H/2-60,W-140,130);x.stroke();
  x.beginPath();x.moveTo(140,140);x.quadraticCurveTo(W/2,H/2+80,W-120,H-130);x.stroke();
  x.setLineDash([]);
  stoneWall(x,'#9C8B78','#C4B299','#6E5F4C');
  /* bases coloridas nos cantos */
  for(const[cx,cy,col]of[[104,140,'#FF4F85'],[W-104,140,'#00C2FF'],
      [104,H-104,'#42DDB0'],[W-104,H-104,'#FFCA45']]){
    x.fillStyle='rgba(0,0,0,.22)';x.beginPath();x.arc(cx,cy+7,52,0,7);x.fill();
    const g=x.createRadialGradient(cx-16,cy-18,8,cx,cy,58);
    g.addColorStop(0,'#FFF3D6');g.addColorStop(.35,col);g.addColorStop(1,col);
    x.fillStyle=g;x.beginPath();x.arc(cx,cy,52,0,7);x.fill();
    x.lineWidth=5;x.strokeStyle='rgba(16,14,36,.75)';x.stroke();
    x.font='30px Fredoka';x.textAlign='center';x.fillStyle='rgba(255,255,255,.9)';
    x.fillText('★',cx,cy+11);}
  cactus(x,64,300,.85);cactus(x,W-64,430,.95);cactus(x,W-60,250,.7);
  barrel(x,66,H-210,.8);
  vignette(x,.2);},
zumbi(x){const rnd=sr(808);
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#3A2A5E'],[.55,'#2E2149'],[1,'#241839']]);
  x.fillRect(0,0,W,H);
  patches(x,rnd,24,'#1C1230',.3);patches(x,rnd,16,'#4A3577',.2);
  speckle(x,rnd,560,['#1C1230','#5B4396','#2E5E3E'],.26,5);
  /* caminho de pedra no meio */
  x.fillStyle='rgba(150,140,180,.16)';
  for(let i=0;i<9;i++){x.beginPath();
    x.ellipse(150+i*125,H/2+Math.sin(i*1.7)*90,58,30,i*.4,0,7);x.fill();}
  stoneWall(x,'#4A4266','#6E6390','#2E2847');
  tomb(x,120,116,1.15,rnd);tomb(x,320,108,.92,rnd);tomb(x,960,108,.95,rnd);
  tomb(x,1160,116,1.15,rnd);tomb(x,150,H-30,1.05,rnd);tomb(x,440,H-26,.88,rnd);
  tomb(x,840,H-26,.88,rnd);tomb(x,1140,H-30,1.05,rnd);
  tomb(x,54,360,.92,rnd);tomb(x,W-54,360,.92,rnd);
  deadTree(x,70,170,1.15);deadTree(x,W-70,H-54,1.1);
  lantern(x,220,140,1.15);lantern(x,1060,140,1.15);
  lantern(x,220,H-40,1.15);lantern(x,1060,H-40,1.15);
  x.fillStyle='#241B33';
  for(let px=60;px<W-40;px+=42){x.fillRect(px,44,5,26);
    x.beginPath();x.moveTo(px-3,44);x.lineTo(px+2.5,32);x.lineTo(px+8,44);
    x.closePath();x.fill();
    x.fillRect(px,H-70,5,26);
    x.beginPath();x.moveTo(px-3,H-44);x.lineTo(px+2.5,H-32);x.lineTo(px+8,H-44);
    x.closePath();x.fill();}
  vignette(x,.36);},
dinossauro(x){/* runner top-down: mundo rolando em drawDinoWorld */
  x.fillStyle='#174A24';x.fillRect(0,0,W,H);
  x.fillStyle='#E2BC82';x.fillRect(0,148,W,612-148);},
obstaculos(x){/* reserva: caverna marrom, 4 trilhas entre vigas
     escuras e grama na base — MESMA geometria do modo/fundo.webp */
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#85765f'],[.55,'#796a55'],[1,'#6a5c48']]);
  x.fillRect(0,0,W,H);
  const rnd=sr(606);
  patches(x,rnd,22,'#5d5040',.28);patches(x,rnd,16,'#9a8a70',.2);
  speckle(x,rnd,500,['#5d5040','#a08e72','#4c4032'],.26,4);
  for(const[y0,y1]of[[61,83],[207,229],[353,375],[499,521],[658,720]]){
    x.fillStyle='#020524';x.fillRect(0,y0,W,y1-y0);}
  x.fillStyle='#6abf16';x.fillRect(0,647,W,11);
  x.fillStyle='#7edc2e';
  for(let px=4;px<W;px+=14){x.beginPath();x.moveTo(px,649);
    x.lineTo(px+4,640+((px*7)%6));x.lineTo(px+8,649);x.closePath();x.fill();}
  vignette(x,.22);},
galinhas(x){const rnd=sr(414);grassBase(x,rnd);
  /* faixas de grama cortada em diagonal (grama verde saturada) */
  x.save();x.beginPath();x.rect(0,0,W,H);x.clip();
  for(let i=-4;i<16;i++){x.fillStyle=i%2?'rgba(255,255,255,.055)':
      'rgba(20,90,20,.07)';
    x.save();x.translate(i*118,0);x.rotate(.42);
    x.fillRect(0,-260,59,H+520);x.restore();}
  x.restore();
  /* caminhos de terra dos 4 cantos (cercados) pro terreiro central */
  x.lineCap='round';
  for(const[cx,cy]of[[330,240],[W-330,240],[330,H-206],[W-330,H-206]]){
    x.strokeStyle='rgba(217,180,110,.38)';x.lineWidth=58;
    x.beginPath();x.moveTo(cx,cy);
    x.quadraticCurveTo((cx+W/2)/2,(cy+H/2)/2+(cy<H/2?-26:26),W/2,H/2);
    x.stroke();
    x.strokeStyle='rgba(242,212,155,.30)';x.lineWidth=30;
    x.beginPath();x.moveTo(cx,cy);
    x.quadraticCurveTo((cx+W/2)/2,(cy+H/2)/2+(cy<H/2?-26:26),W/2,H/2);
    x.stroke();}
  /* terreiro central de terra, octogonal, onde fica o bando */
  const oct=(cx,cy,rx,ry)=>{x.beginPath();
    for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;
      const px=cx+Math.cos(a)*rx,py=cy+Math.sin(a)*ry;
      i?x.lineTo(px,py):x.moveTo(px,py);}
    x.closePath();};
  x.fillStyle='rgba(0,0,0,.28)';oct(W/2,H/2+14,438,262);x.fill();
  const tg=x.createRadialGradient(W/2-120,H/2-90,60,W/2,H/2,380);
  tg.addColorStop(0,'#EBC07E');tg.addColorStop(.6,'#D3A158');
  tg.addColorStop(1,'#B07E3C');
  x.fillStyle=tg;oct(W/2,H/2,438,262);x.fill();
  x.lineWidth=7;x.strokeStyle='rgba(110,69,31,.85)';x.stroke();
  x.save();oct(W/2,H/2,438,262);x.clip();
  speckle(x,rnd,520,['#8A5A2B','#F2D49B','#B98548'],.28,6,
    [W/2-438,H/2-262,876,524]);
  /* milho espalhado no terreiro */
  for(let i=0;i<110;i++){const a=rnd()*6.28,r=Math.sqrt(rnd());
    x.fillStyle=i%3?'#FFCA45':'#FFF3D6';x.globalAlpha=.8;
    x.beginPath();
    x.ellipse(W/2+Math.cos(a)*398*r,H/2+Math.sin(a)*228*r,4.5,3,a,0,7);
    x.fill();}
  x.globalAlpha=1;
  x.strokeStyle='rgba(255,243,214,.45)';x.lineWidth=5;
  x.setLineDash([16,12]);oct(W/2,H/2,384,220);x.stroke();x.setLineDash([]);
  x.restore();
  /* cerca-viva nas laterais e embaixo (em cima fica o HUD) */
  const bush=(px,py,r)=>{const g=x.createRadialGradient(px-r*.3,py-r*.35,3,px,py,r*1.15);
    g.addColorStop(0,'#4CCB6B');g.addColorStop(1,'#22703A');
    x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,7);x.fill();};
  for(let py=104;py<H-40;py+=44){bush(24,py,21);bush(W-24,py+18,21);}
  for(let px=52;px<W-30;px+=46)bush(px,H-22,21);
  for(let i=0;i<46;i++){const side=i%3;let px,py;
    if(side===0){px=14+rnd()*26;py=90+rnd()*(H-150);}
    else if(side===1){px=W-40+rnd()*26;py=90+rnd()*(H-150);}
    else{px=40+rnd()*(W-80);py=H-38+rnd()*26;}
    x.fillStyle=['#FF8FB3','#FFCA45','#FFFFFF','#FF5964'][i%4];
    x.beginPath();x.arc(px,py,4.2,0,7);x.fill();}
  /* girassóis entre os cercados de cima, logo abaixo do HUD */
  for(let px=408;px<=W-408;px+=58){
    x.strokeStyle='#2E7A20';x.lineWidth=5;x.lineCap='round';
    x.beginPath();x.moveTo(px,104);x.lineTo(px,80);x.stroke();
    x.fillStyle='#FFCA45';
    for(let k=0;k<8;k++){const a=k/8*6.283;
      x.beginPath();x.ellipse(px+Math.cos(a)*11,72+Math.sin(a)*11,7,4.4,a,0,7);
      x.fill();}
    x.fillStyle='#7A4C22';x.beginPath();x.arc(px,72,8.5,0,7);x.fill();}
  /* árvores e props nos corredores livres (cantos são dos cercados) */
  tree(x,438,150,.78,rnd);tree(x,W-438,146,.74,rnd);
  barrel(x,448,H-104,.9);crate(x,502,H-96,.82,false);
  for(const[fx,fy]of[[W-452,H-104],[640,H-84]]){
    x.fillStyle='rgba(0,0,0,.25)';
    x.beginPath();x.ellipse(fx,fy+16,42,11,0,0,7);x.fill();
    const g=x.createRadialGradient(fx-14,fy-14,6,fx,fy,44);
    g.addColorStop(0,'#FFE08A');g.addColorStop(1,'#D9A441');
    x.fillStyle=g;x.beginPath();x.arc(fx,fy,39,0,7);x.fill();
    x.lineWidth=4;x.strokeStyle='rgba(110,69,31,.8)';x.stroke();
    x.lineWidth=3;x.strokeStyle='rgba(160,106,53,.65)';
    for(const r of[27,16,7]){x.beginPath();x.arc(fx,fy,r,0,7);x.stroke();}}
  vignette(x,.16);},

pintor(x){const rnd=sr(333);
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#F7ECD2'],[1,'#EDDCB8']]);x.fillRect(0,0,W,H);
  /* azulejos claros da praça */
  x.strokeStyle='rgba(180,150,100,.4)';x.lineWidth=3;
  for(let px=0;px<=W;px+=80){x.beginPath();x.moveTo(px,0);x.lineTo(px,H);x.stroke();}
  for(let py=0;py<=H;py+=80){x.beginPath();x.moveTo(0,py);x.lineTo(W,py);x.stroke();}
  speckle(x,rnd,380,['#D9C69A','#FFF8E8'],.25,5);
  /* canteiros nas bordas */
  for(const[bx,by,bw,bh]of[[0,0,W,40],[0,H-28,W,28],[0,0,28,H],[W-28,0,28,H]]){
    x.fillStyle=sgrad(x,bx,by,bx,by+bh,[[0,'#4CCB6B'],[1,'#2E9E4F']]);
    x.fillRect(bx,by,bw,bh);}
  for(let i=0;i<90;i++){const side=i%4;let px,py;
    if(side===0){px=rnd()*W;py=rnd()*34;}else if(side===1){px=rnd()*W;py=H-34+rnd()*34;}
    else if(side===2){px=rnd()*34;py=rnd()*H;}else{px=W-34+rnd()*34;py=rnd()*H;}
    x.fillStyle=['#FF8FB3','#FFCA45','#FFFFFF','#FF5964'][i%4];
    x.beginPath();x.arc(px,py,4.4,0,7);x.fill();
    x.fillStyle='#FFD32A';x.beginPath();x.arc(px,py,1.8,0,7);x.fill();}
  x.lineWidth=4;x.strokeStyle='rgba(110,69,31,.7)';
  x.strokeRect(28,40,W-56,H-68);
  paintBucket(x,86,116,.95,'#FF4F85');paintBucket(x,140,108,.8,'#00C2FF');
  paintBucket(x,W-86,116,.95,'#FFCA45');paintBucket(x,W-140,108,.8,'#42DDB0');
  paintBucket(x,86,H-52,.9,'#7757F5');paintBucket(x,W-86,H-52,.9,'#FF7A1A');
  vignette(x,.14);},

/* reserva desenhada do céu (só se o fundo.webp faltar) */
avioes(x){const rnd=sr(777);
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#3db9f2'],[1,'#7fd4f7']]);x.fillRect(0,0,W,H);
  patches(x,rnd,10,'#ffffff',.10);
  for(let i=0;i<26;i++){const px=rnd()*W,py=H-70+rnd()*60;
    x.fillStyle=i%2?'#57c84e':'#3fae4a';
    x.beginPath();x.ellipse(px,py,60+rnd()*70,22+rnd()*16,0,0,7);x.fill();}
  x.fillStyle='#ffffff';
  const nuvem=(cx,cy,r)=>{for(const[ox,oy,rr]of[[-.6,.15,.6],[0,-.2,.8],[.6,.1,.65],[0,.3,.7]]){
    x.beginPath();x.arc(cx+ox*r,cy+oy*r,rr*r,0,7);x.fill();}};
  for(let px=30;px<W;px+=95){nuvem(px,26,52);nuvem(px+40,H-20,58);}
  for(let py=70;py<H-40;py+=95){nuvem(18,py,50);nuvem(W-18,py+40,54);}
  vignette(x,.14);},

/* reserva desenhada da quadra (só se o fundo.webp faltar) */
tenis(x){x.fillStyle='#3f9e4d';x.fillRect(0,0,W,H);
  x.fillStyle='#2f9be8';x.fillRect(108,84,W-216,H-168);
  x.strokeStyle='#ffffff';x.lineWidth=6;
  x.strokeRect(108,84,W-216,H-168);
  x.beginPath();
  x.moveTo(108,157);x.lineTo(W-108,157);
  x.moveTo(108,H-157);x.lineTo(W-108,H-157);
  x.moveTo(322,157);x.lineTo(322,H-157);
  x.moveTo(W-322,157);x.lineTo(W-322,H-157);
  x.moveTo(322,H/2);x.lineTo(W-322,H/2);x.stroke();
  x.fillStyle='rgba(16,14,36,.55)';x.fillRect(W/2-5,60,10,H-120);
  x.fillStyle='#ffffff';x.fillRect(W/2-7,60,14,10);x.fillRect(W/2-7,H-70,14,10);
  vignette(x,.14);},

/* reserva desenhada da ilha (só se o fundo.webp faltar) */
pirata(x){const rnd=sr(4242);
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#25c2d8'],[1,'#1593b8']]);x.fillRect(0,0,W,H);
  x.fillStyle='#f2d492';
  x.beginPath();x.ellipse(W/2,H/2,W/2-56,H/2-46,0,0,7);x.fill();
  x.fillStyle='#63c74d';
  x.beginPath();x.ellipse(W/2,H/2,W/2-150,H/2-118,0,0,7);x.fill();
  patches(x,rnd,12,'#ffffff',.08);
  for(const[px,py]of[[118,138],[W-118,138],[118,H-118],[W-118,H-118]]){
    x.fillStyle='#a06a35';x.fillRect(px-46,py-16,92,32);
    x.strokeStyle='#6e4a22';x.lineWidth=4;x.strokeRect(px-46,py-16,92,32);}
  vignette(x,.14);},

/* reserva desenhada do dojô (só se o fundo.webp faltar) */
katana(x){const rnd=sr(888);
  x.fillStyle='#8a5a35';x.fillRect(0,0,W,H);
  x.fillStyle='#c99a5e';x.fillRect(70,84,W-140,H-150);
  x.strokeStyle='rgba(90,55,25,.5)';x.lineWidth=4;
  for(let px=70;px<=W-70;px+=142){x.beginPath();x.moveTo(px,84);x.lineTo(px,H-66);x.stroke();}
  for(let py=84;py<=H-66;py+=118){x.beginPath();x.moveTo(70,py);x.lineTo(W-70,py);x.stroke();}
  x.strokeStyle='#b33939';x.lineWidth=9;
  x.beginPath();x.arc(W/2,H/2,196,0,7);x.stroke();
  patches(x,rnd,10,'#ffb7d5',.16);
  vignette(x,.16);},

/* reserva desenhada do campo (só se o fundo.webp faltar) */
castelo(x){const rnd=sr(999);
  x.fillStyle='#63c74d';x.fillRect(0,0,W,H);
  patches(x,rnd,14,'#ffffff',.07);
  x.fillStyle='#d9b878';
  x.fillRect(W/2-52,0,104,H);x.fillRect(0,H/2-46,W,92);
  x.fillStyle='#b8c4ce';
  x.beginPath();x.arc(W/2,H/2,118,0,7);x.fill();
  x.strokeStyle='#8d99ae';x.lineWidth=6;
  x.beginPath();x.arc(W/2,H/2,118,0,7);x.stroke();
  vignette(x,.14);},

/* reserva desenhada do armazém (só se o fundo.webp faltar) */
patos(x){x.fillStyle=sgrad(x,0,0,0,H,[[0,'#7a4a63'],[1,'#4a2c44']]);
  x.fillRect(0,0,W,H);
  x.fillStyle='rgba(255,214,150,.5)';
  for(let i=0;i<4;i++)x.fillRect(120+i*300,110,180,190);
  x.strokeStyle='rgba(40,20,40,.6)';x.lineWidth=6;
  for(let i=0;i<4;i++)x.strokeRect(120+i*300,110,180,190);
  x.fillStyle='#5e3c1a';x.fillRect(0,H-58,W,58);
  vignette(x,.18);}
};
/* Assets trocáveis por arquivo (pasta cenas/<jogo>/): se a imagem existir
   no repositório ela é usada; se não, cai no desenho em código (fallback).
   Trocar o arquivo = trocar no jogo, sem mexer em código. */
const ASSET_IMG={};
function assetImg(path){let a=ASSET_IMG[path];
  if(!a){a=ASSET_IMG[path]={img:new Image(),ok:false};
    a.img.onload=()=>a.ok=true;
    a.img.onerror=()=>{a.ok=false;};
    a.img.src=path+'?v=20261230g'; /* cache: imagem nova entra na hora */}
  return a.ok?a.img:null;}
/* desenha objeto PNG transparente centrado; retorna false se não carregou */
function drawAssetObj(path,cx,cy,w,h,rot){const img=assetImg(path);if(!img)return false;
  actx.save();actx.translate(cx,cy);if(rot)actx.rotate(rot);
  actx.drawImage(img,-w/2,-h/2,w,h);actx.restore();return true;}
/* sprite tingível: imagem base neutra clara × cor (dono/time), em cache.
   multiply preserva textura/sombra da ilustração; partes escuras (vidro,
   esteira, contorno) continuam escuras. Retorna canvas ou null (404). */
const TINT_CACHE={};
function tintedAsset(path,col){
  const key=path+'|'+col;
  if(TINT_CACHE[key])return TINT_CACHE[key];
  const img=assetImg(path);if(!img)return null;
  const c=document.createElement('canvas');
  c.width=img.naturalWidth;c.height=img.naturalHeight;
  const x=c.getContext('2d');
  x.drawImage(img,0,0);
  x.globalCompositeOperation='multiply';x.fillStyle=col;
  x.fillRect(0,0,c.width,c.height);
  x.globalCompositeOperation='destination-in';x.drawImage(img,0,0);
  TINT_CACHE[key]=c;return c;}

/* Pre-carrega TODOS os cenarios/objetos ao abrir a sala: quando as
   regras aparecem o cenario ja esta pronto, sem reserva virando
   oficial na frente da pessoa (pedido 31/12/2026). */
let cenasPrecarregadas=false;
function precarregarCenas(){if(cenasPrecarregadas)return;cenasPrecarregadas=true;
  const fundos=MODES.map(m=>'cenas/'+m.id+'/fundo.webp');
  const objs=['cenas/banco/objetos/carro-civil-amarelo.png',
'cenas/banco/objetos/carro-civil-verde.png',
'cenas/banco/objetos/saco-dinheiro.png',
'cenas/banco/objetos/van-fuga.png',
'cenas/basquete/fundo.webp',
'cenas/basquete/objetos/bola.png',
'cenas/basquete/objetos/cesta.png',
'cenas/bomba/objetos/bomba.png',
'cenas/bomba/objetos/parede.png',
'cenas/bomba/objetos/tnt.png',
'cenas/corrida/objetos/kart.png',
'cenas/corrida/objetos/pista.png',
'cenas/dinossauro/dinossauro.png',
'cenas/dinossauro/fundo.webp',
'cenas/futebol/fundo.webp',
'cenas/futebol/objetos/bola.png',
'cenas/futebol/objetos/gol.png',
'cenas/futebol/objetos/linhas.png',
'cenas/galinhas/fundo.webp',
'cenas/galinhas/objetos/arvore.png',
'cenas/galinhas/objetos/arvores-frente.png',
'cenas/galinhas/objetos/barril.png',
'cenas/galinhas/objetos/cerca.png',
'cenas/galinhas/objetos/feno.png',
'cenas/galinhas/objetos/flores.png',
'cenas/galinhas/objetos/galinha-dourada.png',
'cenas/galinhas/objetos/galinha.png',
'cenas/galinhas/objetos/mourao.png',
'cenas/lobby/fundo.webp',
'cenas/obstaculos/fundo-estrutura.webp',
'cenas/obstaculos/fundo-longe.webp',
'cenas/obstaculos/fundo.webp',
'cenas/pintor/objetos/celula-vazia.png',
'cenas/pintor/objetos/celula.png',
'cenas/pizza/fundo.webp',
'cenas/pizza/objetos/chef.png',
'cenas/pizza/objetos/pizza-crua.png',
'cenas/pizza/objetos/pizza-pronta.png',
'cenas/prisao/fundo.webp',
'cenas/prisao/objetos/chave.png',
'cenas/prisao/objetos/guarda.png',
'cenas/prisao/objetos/parede.png',
'cenas/prisao/objetos/portao.png',
'cenas/prisao/objetos/saida-base.png',
'cenas/prisao/objetos/saida-cor.png',
'cenas/prisao/objetos/ventoinha.png',
'cenas/tanque/objetos/bala.png',
'cenas/tanque/objetos/bloco.png',
'cenas/tanque/objetos/tanque.png',
'cenas/zumbi/objetos/bracos-zumbi.png',
'cenas/zumbi/objetos/vela.png',
'cenas/avioes/objetos/aviao.png',
'cenas/avioes/objetos/nuvem.png',
'cenas/avioes/objetos/zepelim.png',
'cenas/avioes/objetos/ilha.png',
'cenas/avioes/objetos/caixa.png',
'cenas/tenis/objetos/raquete-azul.png',
'cenas/tenis/objetos/raquete-vermelha.png',
'cenas/tenis/objetos/bola.png',
'cenas/pirata/objetos/navio.png',
'cenas/pirata/objetos/bau.png',
'cenas/pirata/objetos/palmeira.png',
'cenas/katana/objetos/katana.png',
'cenas/katana/objetos/bomba.png',
'cenas/katana/objetos/shuriken.png',
'cenas/castelo/objetos/castelo.png',
'cenas/castelo/objetos/coroa.png',
'cenas/castelo/objetos/catapulta.png',
'cenas/patos/objetos/pato.png',
'cenas/patos/objetos/pistola.png',
'cenas/patos/objetos/espingarda.png',
'cenas/patos/objetos/granada.png'];
  [...fundos,...objs].forEach(p=>assetImg(p));}
function drawScene(id){
  const fundo=assetImg('cenas/'+id+'/fundo.webp');
  if(fundo)actx.drawImage(fundo,0,0,W,H);
  else{if(!SCENE_CACHE[id]){const c=document.createElement('canvas');
      c.width=W;c.height=H;SCENES[id](c.getContext('2d'));SCENE_CACHE[id]=c;}
    actx.drawImage(SCENE_CACHE[id],0,0);}
  const t=Host.elapsed;

}


