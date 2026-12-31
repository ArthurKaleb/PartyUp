'use strict';
/* ============================================================
   ASSALTO AO BANCO • CORRIDA DE CARROS • FUTEBOL (26/12/2026)
   Cenários nas 3 camadas: contexto fora, borda física e chão
   limpo/dessaturado. Capas em jogos/<id>.webp e fundos em
   cenas/<id>/fundo.webp, trocáveis sem mexer no código.
   ============================================================ */
function rrPath(x,px,py,w,h,r){x.beginPath();x.roundRect(px,py,w,h,r);}
function pushOutRect(e,r){const nx=clamp(e.x,r.x,r.x+r.w),ny=clamp(e.y,r.y,r.y+r.h);
  let dx=e.x-nx,dy=e.y-ny;const d=Math.hypot(dx,dy);
  if(d>=e.r)return false;
  if(d<.01){dx=0;dy=-1;}
  const dd=Math.hypot(dx,dy)||1;
  e.x=nx+dx/dd*e.r;e.y=ny+dy/dd*e.r;
  const vn=e.vx*dx/dd+e.vy*dy/dd;
  if(vn<0){e.vx-=vn*dx/dd*1.4;e.vy-=vn*dy/dd*1.4;}
  return true;}

/* ============================================================
   ASSALTO AO BANCO — RUA (27/12/2026, estilo Stickman Party)
   Top-down de rua em 3 camadas: contexto (noite, prédios, postes),
   borda física (fachada com 3 entradas, balcões, cofre, carros) e
   chão limpo/legível (asfalto escuro da rua, mármore claro do
   banco). Carros de fuga grandes à ESQUERDA (um por jogador, na
   cor dele), rua vertical no meio onde as viaturas patrulham
   subindo/descendo, banco aberto à DIREITA com cofre, balcões e
   pilhas de dinheiro/ouro. Geometria única aqui: cenário, modo e
   bots leem do mesmo lugar.
   ============================================================ */
const BANCO_GEO={
  carX:185,carW:252,carH:104,slotsY:[137,295,452,595],slotOrder:[0,3,1,2],
  streetL:340,streetR:855,facadeX:905,facadeW:100,
  gaps:[[208,522]],
  facadeSegs:[[0,208],[522,720]],
  counters:[{x:1028,y:196,w:88,h:80},{x:1028,y:286,w:88,h:80},
    {x:1028,y:376,w:88,h:80},{x:1028,y:466,w:88,h:80}],
  vault:{x:1225,y:360,r:62}};
function bancoCanvas(w,h,fn){const c=document.createElement('canvas');
  c.width=w*2;c.height=h*2;const x=c.getContext('2d');x.scale(2,2);fn(x);
  return c;}
/* carro de fuga top-down, frente pra rua (direita), na cor do dono.
   Sprite em cache por cor; contador/plaquinha são dinâmicos. */
const BANCO_CAR_SPRITE={};
function bancoCarSprite(col){
  if(BANCO_CAR_SPRITE[col])return BANCO_CAR_SPRITE[col];
  const ink='#100E24';
  const c=bancoCanvas(272,144,x=>{
    x.translate(136,72);
    x.fillStyle='rgba(0,0,0,.42)';
    x.beginPath();x.ellipse(4,10,122,56,0,0,7);x.fill();
    /* rodas (top-down: espiando nas laterais) */
    for(const[wx,wy]of[[-80,-52],[76,-52],[-80,52],[76,52]]){
      x.fillStyle='#17171F';rrPath(x,wx-21,wy-9,42,18,7);x.fill();
      x.lineWidth=3;x.strokeStyle=ink;rrPath(x,wx-21,wy-9,42,18,7);x.stroke();
      x.fillStyle='#3A3F52';rrPath(x,wx-13,wy-5,26,10,5);x.fill();}
    /* carroceria gel: gradiente + brilho */
    const bg=x.createLinearGradient(0,-54,0,54);
    bg.addColorStop(0,shade(col,52));bg.addColorStop(.45,col);
    bg.addColorStop(1,shade(col,-42));
    x.fillStyle=bg;rrPath(x,-116,-52,232,104,26);x.fill();
    x.lineWidth=5;x.strokeStyle=ink;rrPath(x,-116,-52,232,104,26);x.stroke();
    x.fillStyle='rgba(255,255,255,.30)';
    x.beginPath();x.ellipse(-8,-34,96,15,-.04,0,7);x.fill();
    /* capô (direita) e porta-malas (esquerda) */
    x.strokeStyle='rgba(16,14,36,.45)';x.lineWidth=3.5;
    x.beginPath();x.moveTo(62,-44);x.quadraticCurveTo(76,0,62,44);x.stroke();
    x.beginPath();x.moveTo(-72,-44);x.quadraticCurveTo(-84,0,-72,44);x.stroke();
    x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=5;x.lineCap='round';
    x.beginPath();x.moveTo(78,-30);x.lineTo(102,-24);x.stroke();
    x.beginPath();x.moveTo(78,30);x.lineTo(102,24);x.stroke();
    /* cabine: para-brisa, teto, vidro traseiro */
    const glass=x.createLinearGradient(-58,-40,58,40);
    glass.addColorStop(0,'#D8F4FF');glass.addColorStop(.5,'#7FC8E8');
    glass.addColorStop(1,'#3E7FA8');
    x.fillStyle=glass;rrPath(x,26,-40,34,80,12);x.fill();
    x.lineWidth=4;x.strokeStyle=ink;rrPath(x,26,-40,34,80,12);x.stroke();
    x.fillStyle='rgba(255,255,255,.65)';
    x.beginPath();x.moveTo(34,-34);x.lineTo(48,-34);x.lineTo(38,10);
    x.lineTo(30,10);x.closePath();x.fill();
    const roof=x.createLinearGradient(0,-42,0,42);
    roof.addColorStop(0,shade(col,34));roof.addColorStop(1,shade(col,-26));
    x.fillStyle=roof;rrPath(x,-44,-42,72,84,14);x.fill();
    x.lineWidth=4;x.strokeStyle=ink;rrPath(x,-44,-42,72,84,14);x.stroke();
    x.fillStyle='rgba(255,255,255,.34)';
    x.beginPath();x.ellipse(-10,-26,30,9,-.05,0,7);x.fill();
    x.fillStyle=glass;rrPath(x,-66,-36,22,72,10);x.fill();
    x.lineWidth=4;x.strokeStyle=ink;rrPath(x,-66,-36,22,72,10);x.stroke();
    /* portas + maçanetas + espelhos */
    x.strokeStyle='rgba(16,14,36,.5)';x.lineWidth=3;
    for(const sy of[-1,1]){
      x.beginPath();x.moveTo(-40,sy*50);x.lineTo(22,sy*50);x.stroke();
      x.beginPath();x.moveTo(-8,sy*50);x.lineTo(-8,sy*40);x.stroke();
      x.fillStyle=ink;rrPath(x,-2,sy*47-2.5,15,5,2.5);x.fill();
      x.fillStyle=shade(col,-18);rrPath(x,30,sy*58-6,16,12,5);x.fill();
      x.lineWidth=3;x.strokeStyle=ink;rrPath(x,30,sy*58-6,16,12,5);x.stroke();}
    /* faróis, lanternas, grade, placa */
    for(const sy of[-1,1]){
      const hg=x.createRadialGradient(112,sy*34,2,112,sy*34,15);
      hg.addColorStop(0,'#FFF6C8');hg.addColorStop(1,'#FFCA45');
      x.fillStyle=hg;x.beginPath();x.ellipse(110,sy*34,9,13,0,0,7);x.fill();
      x.lineWidth=3.5;x.strokeStyle=ink;x.stroke();
      x.fillStyle='#E5484D';rrPath(x,-117,sy*36-8,8,16,3);x.fill();
      x.lineWidth=3;x.strokeStyle=ink;rrPath(x,-117,sy*36-8,8,16,3);x.stroke();}
    x.fillStyle='#23233D';rrPath(x,104,-20,12,40,6);x.fill();
    x.strokeStyle='#8E97AD';x.lineWidth=2.5;
    for(let gy=-14;gy<=14;gy+=7){x.beginPath();
      x.moveTo(107,gy);x.lineTo(113,gy);x.stroke();}
    x.fillStyle='#FFF3D6';rrPath(x,-112,-15,10,30,3);x.fill();
    x.lineWidth=2.5;x.strokeStyle=ink;rrPath(x,-112,-15,10,30,3);x.stroke();
    x.font='700 15px Fredoka';x.textAlign='center';x.fillStyle='#14532D';
    x.save();x.translate(-107,0);x.rotate(-Math.PI/2);
    x.fillText('$ $ $',0,5);x.restore();
    /* faixa esportiva */
    x.fillStyle='rgba(255,255,255,.85)';
    x.fillRect(-116,-7,34,14);x.fillRect(62,-7,54,14);
    x.fillStyle='rgba(16,14,36,.25)';x.fillRect(-116,3,34,4);
    x.fillRect(62,3,54,4);});
  BANCO_CAR_SPRITE[col]=c;return c;}
/* van de fuga EXATAMENTE na cor do dono (pedido do Arthur,
   31/12/2026): a carroceria base é vermelha pura (~253,0,0), então
   cada pixel dela é decomposto em "vermelho" (R menos o menor de
   G/B) + "branco" (o menor de G/B: brilho/reflexo). O vermelho vira
   a cor do jogador na mesma proporção — o tom chapado da carroceria
   sai idêntico ao hex do jogador, sombra/$ saem como a mesma cor
   escurecida e reflexo como a mesma cor clareada. Dinheiro verde,
   vidro azul, farol amarelo, pneu e sombra no chão não são do eixo
   vermelho/branco e ficam intactos. */
const BANCO_VAN_SPRITE={};
function bancoVanSprite(col){
  if(BANCO_VAN_SPRITE[col])return BANCO_VAN_SPRITE[col];
  const img=assetImg('cenas/banco/objetos/van-fuga.png');
  if(!img)return null;
  const c=document.createElement('canvas');
  c.width=img.naturalWidth;c.height=img.naturalHeight;
  const x=c.getContext('2d');x.drawImage(img,0,0);
  const m=/^#?([0-9a-f]{6})$/i.exec(col||'');
  if(m){const n=parseInt(m[1],16);
    const cr=(n>>16)&255,cg=(n>>8)&255,cb=n&255;
    const id=x.getImageData(0,0,c.width,c.height),px=id.data;
    for(let i=0;i<px.length;i+=4){
      if(!px[i+3])continue;
      const R=px[i],G=px[i+1],B=px[i+2];
      const mn=Math.min(G,B);
      /* só o eixo vermelho/branco/preto: R manda e G≈B */
      if(R<mn||Math.abs(G-B)>24)continue;
      const red=(R-mn)/253; /* 1 = tom chapado da carroceria */
      px[i]=Math.min(255,cr*red+mn);
      px[i+1]=Math.min(255,cg*red+mn);
      px[i+2]=Math.min(255,cb*red+mn);}
    x.putImageData(id,0,0);}
  BANCO_VAN_SPRITE[col]=c;return c;}
/* carro civil com cor dinamica: gira o matiz dos pixels saturados
   pra cor sorteada do carro, preservando vidro/pneu/sombra */
const BANCO_CIVIL_SPRITE={};
function bancoCivilSprite(kind,hue){
  const key=kind+'|'+hue;
  if(BANCO_CIVIL_SPRITE[key])return BANCO_CIVIL_SPRITE[key];
  const img=assetImg('cenas/banco/objetos/carro-civil-'+kind+'.png');
  if(!img)return null;
  const c=document.createElement('canvas');
  c.width=img.naturalWidth;c.height=img.naturalHeight;
  const x=c.getContext('2d');x.drawImage(img,0,0);
  const id=x.getImageData(0,0,c.width,c.height),px=id.data;
  for(let i=0;i<px.length;i+=4){
    const R=px[i],G=px[i+1],B=px[i+2];
    const mx=Math.max(R,G,B),mn=Math.min(R,G,B);
    if(mx-mn<70||mx<70)continue;
    const lum=(mx+mn)/510;
    const sat=(mx-mn)/(255-Math.abs(mx+mn-255)||1);
    const h=hue/360,cc=(1-Math.abs(2*lum-1))*Math.min(1,sat);
    const xx=cc*(1-Math.abs((h*6)%2-1)),mm=lum-cc/2;
    const seg=Math.floor(h*6)%6;
    const comp=[[cc,xx,0],[xx,cc,0],[0,cc,xx],[0,xx,cc],
      [xx,0,cc],[cc,0,xx]][seg];
    px[i]=(comp[0]+mm)*255;px[i+1]=(comp[1]+mm)*255;
    px[i+2]=(comp[2]+mm)*255;}
  x.putImageData(id,0,0);
  BANCO_CIVIL_SPRITE[key]=c;return c;}
/* viatura top-down vertical; dir=1 desce (frente embaixo), -1 sobe.
   Luzes vermelho/azul são dinâmicas, desenhadas por cima. */
const BANCO_POLICE_SPRITE={};
function bancoPoliceSprite(dir){
  if(BANCO_POLICE_SPRITE[dir])return BANCO_POLICE_SPRITE[dir];
  const ink='#100E24';
  const c=bancoCanvas(124,196,x=>{
    x.translate(62,98);x.scale(1,dir);
    x.fillStyle='rgba(0,0,0,.45)';
    x.beginPath();x.ellipse(4,8,46,84,0,0,7);x.fill();
    for(const[wx,wy]of[[-40,-52],[40,-52],[-40,52],[40,52]]){
      x.fillStyle='#17171F';rrPath(x,wx-8,wy-19,16,38,6);x.fill();
      x.lineWidth=3;x.strokeStyle=ink;rrPath(x,wx-8,wy-19,16,38,6);x.stroke();
      x.fillStyle='#3A3F52';rrPath(x,wx-4,wy-11,8,22,4);x.fill();}
    /* carroceria: capô/porta-malas pretos, portas brancas */
    const bg=x.createLinearGradient(-42,0,42,0);
    bg.addColorStop(0,'#2B2F45');bg.addColorStop(.5,'#454B6B');
    bg.addColorStop(1,'#22263C');
    x.fillStyle=bg;rrPath(x,-42,-78,84,156,20);x.fill();
    x.lineWidth=5;x.strokeStyle=ink;rrPath(x,-42,-78,84,156,20);x.stroke();
    x.fillStyle='rgba(255,255,255,.22)';
    x.beginPath();x.ellipse(-24,0,10,64,0,0,7);x.fill();
    const door=x.createLinearGradient(-42,0,42,0);
    door.addColorStop(0,'#DDE3F0');door.addColorStop(.5,'#FFFFFF');
    door.addColorStop(1,'#C3CBDE');
    x.fillStyle=door;rrPath(x,-42,-26,84,58,8);x.fill();
    x.lineWidth=3.5;x.strokeStyle='rgba(16,14,36,.55)';
    rrPath(x,-42,-26,84,58,8);x.stroke();
    x.fillStyle='#1D4ED8';x.fillRect(-42,24,84,9);
    x.fillStyle='#E5484D';x.fillRect(-42,-33,84,7);
    for(const sx of[-1,1]){x.save();x.translate(sx*34,3);
      x.rotate(-Math.PI/2);x.font='700 15px Fredoka';
      x.textAlign='center';x.fillStyle='#1D2B5C';
      x.fillText('POLÍCIA',0,5);x.restore();}
    x.font='700 14px Fredoka';x.textAlign='center';
    x.fillStyle='rgba(255,243,214,.92)';x.fillText('POLÍCIA',0,58);
    /* vidros + teto (base do giroflex no meio) */
    const glass=x.createLinearGradient(-34,-70,34,-30);
    glass.addColorStop(0,'#D8F4FF');glass.addColorStop(1,'#3E7FA8');
    x.fillStyle=glass;rrPath(x,-33,38,66,26,9);x.fill();
    x.lineWidth=4;x.strokeStyle=ink;rrPath(x,-33,38,66,26,9);x.stroke();
    x.fillStyle='rgba(255,255,255,.6)';
    x.beginPath();x.moveTo(-26,42);x.lineTo(-12,42);x.lineTo(-22,60);
    x.lineTo(-30,60);x.closePath();x.fill();
    x.fillStyle=glass;rrPath(x,-30,-58,60,20,8);x.fill();
    x.lineWidth=4;x.strokeStyle=ink;rrPath(x,-30,-58,60,20,8);x.stroke();
    const roof=x.createLinearGradient(-34,0,34,0);
    roof.addColorStop(0,'#3A4060');roof.addColorStop(.5,'#565E82');
    roof.addColorStop(1,'#2B2F45');
    x.fillStyle=roof;rrPath(x,-27,-34,54,70,12);x.fill();
    x.lineWidth=4;x.strokeStyle=ink;rrPath(x,-27,-34,54,70,12);x.stroke();
    x.fillStyle='#171233';rrPath(x,-30,-9,60,18,7);x.fill();
    x.lineWidth=3.5;x.strokeStyle=ink;rrPath(x,-30,-9,60,18,7);x.stroke();
    /* faróis (frente embaixo), lanternas, grade, para-choques */
    for(const sx of[-1,1]){
      const hg=x.createRadialGradient(sx*27,74,2,sx*27,74,13);
      hg.addColorStop(0,'#FFF6C8');hg.addColorStop(1,'#FFCA45');
      x.fillStyle=hg;x.beginPath();x.ellipse(sx*27,73,12,8,0,0,7);x.fill();
      x.lineWidth=3.5;x.strokeStyle=ink;x.stroke();
      x.fillStyle='#E5484D';rrPath(x,sx*27-11,-79,22,8,3);x.fill();
      x.lineWidth=3;x.strokeStyle=ink;rrPath(x,sx*27-11,-79,22,8,3);x.stroke();
      x.fillStyle='#2B2F45';rrPath(x,sx*46-6,34,12,16,5);x.fill();
      x.lineWidth=3;x.strokeStyle=ink;rrPath(x,sx*46-6,34,12,16,5);x.stroke();}
    x.fillStyle='#14172A';rrPath(x,-18,68,36,11,5);x.fill();
    x.strokeStyle='#8E97AD';x.lineWidth=2.2;
    for(let gx=-12;gx<=12;gx+=6){x.beginPath();
      x.moveTo(gx,70);x.lineTo(gx,77);x.stroke();}
    x.fillStyle='#FFF3D6';rrPath(x,-13,-72,26,9,2.5);x.fill();
    x.lineWidth=2.5;x.strokeStyle=ink;rrPath(x,-13,-72,26,9,2.5);x.stroke();
    x.font='700 10px Fredoka';x.textAlign='center';x.fillStyle='#1D2B5C';
    x.fillText('190',0,-64);});
  BANCO_POLICE_SPRITE[dir]=c;return c;}
/* balcão do banco com vidro, latão, papéis e pilha de dinheiro */
let BANCO_COUNTER_SPRITE=null;
function bancoCounterSprite(){
  if(BANCO_COUNTER_SPRITE)return BANCO_COUNTER_SPRITE;
  const ink='#100E24';
  BANCO_COUNTER_SPRITE=bancoCanvas(252,86,x=>{
    x.translate(126,43);
    x.fillStyle='rgba(0,0,0,.32)';rrPath(x,-106,-16,220,58,13);x.fill();
    const wood=x.createLinearGradient(0,-27,0,27);
    wood.addColorStop(0,'#9C6633');wood.addColorStop(.4,'#7A4C22');
    wood.addColorStop(1,'#54331A');
    x.fillStyle=wood;rrPath(x,-110,-27,220,54,12);x.fill();
    x.lineWidth=5;x.strokeStyle='#2E1B0C';rrPath(x,-110,-27,220,54,12);x.stroke();
    /* painéis da frente */
    x.strokeStyle='rgba(46,27,12,.65)';x.lineWidth=3;
    for(let px=-88;px<=88;px+=44)rrPath(x,px-17,2,34,19,5),x.stroke();
    /* tampo claro + vidro de atendimento */
    const top=x.createLinearGradient(0,-27,0,-2);
    top.addColorStop(0,'#E8D9B8');top.addColorStop(1,'#C9A96E');
    x.fillStyle=top;rrPath(x,-104,-23,208,24,9);x.fill();
    x.lineWidth=3.5;x.strokeStyle='#6E5518';rrPath(x,-104,-23,208,24,9);x.stroke();
    x.fillStyle='rgba(168,224,255,.55)';rrPath(x,-98,-21,196,9,4);x.fill();
    x.fillStyle='rgba(255,255,255,.75)';
    x.beginPath();x.moveTo(-84,-20);x.lineTo(-58,-20);x.lineTo(-72,-13);
    x.lineTo(-92,-13);x.closePath();x.fill();
    x.strokeStyle='#B8860B';x.lineWidth=4;x.lineCap='round';
    x.beginPath();x.moveTo(-98,-9);x.lineTo(98,-9);x.stroke();
    /* papéis, calculadora, sininho e pilha de notas no tampo */
    x.fillStyle='#FFFDF4';rrPath(x,-88,-18,30,17,2);x.fill();
    x.strokeStyle='#B9C2D6';x.lineWidth=2;
    for(let ly=-13;ly<=-4;ly+=4.5){x.beginPath();
      x.moveTo(-84,ly);x.lineTo(-63,ly);x.stroke();}
    x.fillStyle='#2B3448';rrPath(x,58,-19,26,17,3);x.fill();
    x.fillStyle='#A8E063';x.fillRect(62,-16,18,6);
    x.fillStyle='#E8ECF4';
    for(let bx=0;bx<3;bx++)for(let by=0;by<2;by++)
      x.fillRect(62+bx*6.5,-8+by*4.5,4.5,3);
    const bell=x.createRadialGradient(-24,-17,1,-22,-14,9);
    bell.addColorStop(0,'#FFE9A8');bell.addColorStop(1,'#D9940D');
    x.fillStyle=bell;x.beginPath();x.arc(-22,-13,7.5,Math.PI,0);x.fill();
    x.lineWidth=2.5;x.strokeStyle='#7A4C00';x.stroke();
    x.fillStyle='#7A4C00';x.beginPath();x.arc(-22,-21,2.4,0,7);x.fill();
    bancoDrawLoot(x,22,-13,{gold:false,phase:1.2},0,.62);
    x.fillStyle='#2E9E4F';x.beginPath();x.arc(96,-14,8,0,7);x.fill();
    x.fillStyle='#57C465';x.beginPath();x.arc(92,-19,6,0,7);
    x.arc(100,-19,5.5,0,7);x.fill();
    x.fillStyle='#B45309';rrPath(x,90,-9,12,8,2);x.fill();});
  return BANCO_COUNTER_SPRITE;}
/* cofre gigante aberto: boca escura com ouro dentro, porta pesada
   escancarada pro lado com volante. Brilho/sparkle são dinâmicos. */
let BANCO_VAULT_SPRITE=null;
function bancoVaultSprite(){
  if(BANCO_VAULT_SPRITE)return BANCO_VAULT_SPRITE;
  const ink='#100E24';
  BANCO_VAULT_SPRITE=bancoCanvas(248,224,x=>{
    x.translate(112,112);
    x.fillStyle='rgba(0,0,0,.38)';
    x.beginPath();x.ellipse(6,86,104,20,0,0,7);x.fill();
    /* moldura de aço na parede */
    const steel=x.createRadialGradient(-34,-40,18,0,0,104);
    steel.addColorStop(0,'#C7D2E4');steel.addColorStop(.55,'#7C8CA6');
    steel.addColorStop(1,'#46536B');
    x.fillStyle=steel;x.beginPath();x.arc(0,0,96,0,7);x.fill();
    x.lineWidth=7;x.strokeStyle='#1E293B';x.stroke();
    x.strokeStyle='rgba(255,255,255,.4)';x.lineWidth=4;
    x.beginPath();x.arc(0,0,86,Math.PI*1.05,Math.PI*1.55);x.stroke();
    for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
      const bx=Math.cos(a)*84,by=Math.sin(a)*84;
      const bg2=x.createRadialGradient(bx-2,by-2,1,bx,by,7);
      bg2.addColorStop(0,'#FFE9A8');bg2.addColorStop(1,'#B8860B');
      x.fillStyle=bg2;x.beginPath();x.arc(bx,by,6.5,0,7);x.fill();
      x.lineWidth=2.5;x.strokeStyle='#5C4300';x.stroke();}
    /* boca do cofre: interior dourado com pilhas */
    const inner=x.createRadialGradient(-18,-24,10,0,0,76);
    inner.addColorStop(0,'#FFE9A8');inner.addColorStop(.55,'#E8B84B');
    inner.addColorStop(1,'#8A5A10');
    x.fillStyle=inner;x.beginPath();x.arc(0,0,74,0,7);x.fill();
    x.lineWidth=6;x.strokeStyle='#2B2110';x.stroke();
    x.save();x.beginPath();x.arc(0,0,74,0,7);x.clip();
    x.fillStyle='rgba(90,55,5,.5)';
    x.beginPath();x.ellipse(0,66,76,26,0,0,7);x.fill();
    bancoDrawLoot(x,-36,34,{gold:true,phase:0},0,1.15);
    bancoDrawLoot(x,30,42,{gold:false,phase:2},0,1.1);
    bancoDrawLoot(x,-4,8,{gold:true,phase:4},0,.95);
    bancoDrawLoot(x,-44,-16,{gold:false,phase:1},0,.9);
    bancoDrawLoot(x,40,-22,{gold:true,phase:3},0,.85);
    for(let i=0;i<16;i++){const a=i*2.4,r=18+(i*29)%48;
      x.fillStyle=i%2?'#FFCA45':'#FFF3D6';
      x.beginPath();x.arc(Math.cos(a)*r,Math.sin(a)*r*.8+18,4.6,0,7);
      x.fill();x.lineWidth=1.8;x.strokeStyle='#7A4C00';x.stroke();}
    x.restore();
    x.strokeStyle='rgba(255,243,214,.65)';x.lineWidth=3.5;
    x.beginPath();x.arc(0,0,68,Math.PI*1.08,Math.PI*1.5);x.stroke();
    /* porta pesada escancarada (dobradiça à direita) */
    x.save();x.translate(96,6);x.rotate(.5);x.scale(.52,1);
    const door=x.createRadialGradient(-20,-30,12,0,0,92);
    door.addColorStop(0,'#AEBBD2');door.addColorStop(.6,'#64748B');
    door.addColorStop(1,'#3F4C63');
    x.fillStyle=door;x.beginPath();x.arc(0,0,88,0,7);x.fill();
    x.lineWidth=7;x.strokeStyle='#1E293B';x.stroke();
    x.strokeStyle='rgba(30,41,59,.7)';x.lineWidth=5;
    x.beginPath();x.arc(0,0,66,0,7);x.stroke();
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2;
      x.fillStyle='#FFCA45';x.beginPath();
      x.arc(Math.cos(a)*66,Math.sin(a)*66,7,0,7);x.fill();
      x.lineWidth=2.5;x.strokeStyle=ink;x.stroke();}
    x.strokeStyle='#1E293B';x.lineWidth=12;x.lineCap='round';
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;
      x.beginPath();x.moveTo(Math.cos(a)*14,Math.sin(a)*14);
      x.lineTo(Math.cos(a)*46,Math.sin(a)*46);x.stroke();}
    x.fillStyle='#FFCA45';x.beginPath();x.arc(0,0,17,0,7);x.fill();
    x.lineWidth=4;x.strokeStyle=ink;x.stroke();
    x.font='700 19px Fredoka';x.textAlign='center';x.fillStyle='#7A4C00';
    x.fillText('$',0,7);
    x.restore();
    /* plaquinha COFRE */
    x.fillStyle='#171233';rrPath(x,-52,-112,104,30,9);x.fill();
    x.lineWidth=3.5;x.strokeStyle='#FFCA45';rrPath(x,-52,-112,104,30,9);x.stroke();
    x.font='700 19px Fredoka';x.textAlign='center';x.fillStyle='#FFCA45';
    x.fillText('🔐 COFRE',0,-91);});
  return BANCO_VAULT_SPRITE;}
/* pilha de dinheiro (maços verdes com cinta) ou barras de ouro */
function bancoDrawLoot(x,px,py,item,t,sc){
  sc=sc||1;const bob=item&&item.dropped?0:Math.sin((t||0)*3.4+(item?item.phase||0:0))*2.2;
  x.save();x.translate(px,py+bob*sc);x.scale(sc,sc);
  const lootImg=typeof assetImg==='function'&&assetImg(
    'cenas/banco/objetos/'+(item&&item.gold?'ouro':'dinheiro')+'.png');
  if(lootImg){
    if(item&&item.gold){x.drawImage(lootImg,-34,-32,68,64);
      x.font='700 14px Fredoka';x.textAlign='center';
      x.fillStyle='#7A4C00';x.fillText('★3',0,4);}
    else x.drawImage(lootImg,-36,-30,72,59);
    x.restore();return;}
  x.fillStyle='rgba(0,0,0,.30)';
  x.beginPath();x.ellipse(0,15-bob,24,7,0,0,7);x.fill();
  if(item&&item.gold){
    const bar=(bx,by,w2)=>{const g=x.createLinearGradient(bx-w2/2,by-9,bx+w2/2,by+9);
      g.addColorStop(0,'#FFE98A');g.addColorStop(.5,'#FFCA45');
      g.addColorStop(1,'#C47F0A');x.fillStyle=g;x.beginPath();
      x.moveTo(bx-w2/2,by+8);x.lineTo(bx-w2/2+7,by-8);
      x.lineTo(bx+w2/2-7,by-8);x.lineTo(bx+w2/2,by+8);x.closePath();x.fill();
      x.lineWidth=3;x.strokeStyle='#7A4C00';x.stroke();
      x.fillStyle='rgba(255,255,255,.55)';
      x.beginPath();x.moveTo(bx-w2/2+8,by-5);x.lineTo(bx-2,by-5);
      x.lineTo(bx-8,by+5);x.lineTo(bx-w2/2+5,by+5);x.closePath();x.fill();};
    bar(-13,7,34);bar(14,7,34);bar(0,-7,36);
    x.font='700 14px Fredoka';x.textAlign='center';
    x.fillStyle='#7A4C00';x.fillText('★3',0,-2);
    const tw=.7+.3*Math.sin((t||0)*7+(item.phase||0));
    x.save();x.translate(18,-20);x.scale(tw,tw);x.fillStyle='#FFF3D6';
    x.beginPath();x.moveTo(0,-8);x.lineTo(2,-2);x.lineTo(8,0);x.lineTo(2,2);
    x.lineTo(0,8);x.lineTo(-2,2);x.lineTo(-8,0);x.lineTo(-2,-2);
    x.closePath();x.fill();x.restore();
  }else{
    const bundle=(bx,by,rot)=>{x.save();x.translate(bx,by);x.rotate(rot);
      const g=x.createLinearGradient(0,-10,0,10);
      g.addColorStop(0,'#A8E063');g.addColorStop(.55,'#57B93E');
      g.addColorStop(1,'#2E7A3E');x.fillStyle=g;
      rrPath(x,-21,-10,42,20,4);x.fill();
      x.lineWidth=3;x.strokeStyle='#14532D';rrPath(x,-21,-10,42,20,4);x.stroke();
      x.strokeStyle='rgba(20,83,45,.55)';x.lineWidth=2;
      x.beginPath();x.moveTo(-21,-3);x.lineTo(21,-3);x.stroke();
      x.beginPath();x.moveTo(-21,4);x.lineTo(21,4);x.stroke();
      x.fillStyle='#FFF3D6';x.fillRect(-6,-10,12,20);
      x.lineWidth=2;x.strokeStyle='#B8860B';x.strokeRect(-6,-10,12,20);
      x.font='700 14px Fredoka';x.textAlign='center';x.fillStyle='#14532D';
      x.fillText('$',0,5);x.restore();};
    bundle(-7,7,-.1);bundle(8,3,.12);bundle(0,-7,-.04);
    for(const[cx,cy]of[[-24,12],[24,13],[19,-12]]){
      x.fillStyle='#FFCA45';x.beginPath();x.arc(cx,cy,5.5,0,7);x.fill();
      x.lineWidth=2;x.strokeStyle='#7A4C00';x.stroke();
      x.fillStyle='#FFF3D6';x.beginPath();x.arc(cx-1.6,cy-1.6,1.7,0,7);x.fill();}}
  x.restore();}
/* saco de dinheiro carregado (nas costas/cabeça do herói) */
function bancoDrawSack(x,px,py,item,t,sc){
  sc=sc||1;const bob=Math.sin((t||0)*6+(item?item.phase||0:0))*2.4;
  x.save();x.translate(px,py+bob*sc);x.scale(sc,sc);
  if(item&&item.gold){bancoDrawLoot(x,0,2,item,t,.92);x.restore();return;}
  const sacoImg=typeof assetImg==='function'&&
    assetImg('cenas/banco/objetos/saco-dinheiro.png');
  if(sacoImg){x.drawImage(sacoImg,-17,-22,34,40);
    x.font='700 15px Fredoka';x.textAlign='center';
    x.fillStyle='#14532D';x.fillText('$',0,8);x.restore();return;}
  const g=x.createRadialGradient(-7,-9,4,0,0,26);
  g.addColorStop(0,'#B7E58A');g.addColorStop(.6,'#57B93E');
  g.addColorStop(1,'#2E7A3E');x.fillStyle=g;
  x.beginPath();x.ellipse(0,3,20,18,0,0,7);x.fill();
  x.beginPath();x.moveTo(-8,-11);x.quadraticCurveTo(-3,-25,3,-24);
  x.quadraticCurveTo(9,-23,8,-11);x.quadraticCurveTo(0,-6,-8,-11);x.fill();
  x.lineWidth=3.5;x.strokeStyle='#14532D';
  x.beginPath();x.ellipse(0,3,20,18,0,0,7);x.stroke();
  x.strokeStyle='#B8860B';x.lineWidth=4;x.lineCap='round';
  x.beginPath();x.moveTo(-8,-10);x.quadraticCurveTo(0,-5,8,-10);x.stroke();
  x.font='700 21px Fredoka';x.textAlign='center';x.fillStyle='#EFFFF0';
  x.fillText('$',0,11);
  x.restore();}

SCENES.banco=function(x){const rnd=sr(707),G=BANCO_GEO,ink='#100E24';
  /* ===== camada 1: contexto — noite na cidade ===== */
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#23204A'],[.55,'#2E2A5E'],[1,'#1D1B40']]);
  x.fillRect(0,0,W,H);
  /* prédios ao fundo, espiando nas bordas de cima/baixo */
  for(let i=0;i<24;i++){const bw=46+rnd()*60,bh=40+rnd()*52,bx=i*56+rnd()*16;
    x.fillStyle=i%2?'#17143A':'#1E1B47';x.fillRect(bx,64-bh,bw,bh);
    x.fillStyle=i%2?'#1E1B47':'#17143A';x.fillRect(bx+22,H-30,bw,44);
    for(let k=0;k<6;k++){x.fillStyle=rnd()<.6?'rgba(255,202,69,.8)':'rgba(140,200,255,.55)';
      if(rnd()<.7)x.fillRect(bx+7+rnd()*(bw-16),68-bh+rnd()*(bh-18),7,9);
      if(rnd()<.5)x.fillRect(bx+29+rnd()*(bw-16),H-24+rnd()*30,7,9);}}
  /* ===== estacionamento dos carros de fuga (esquerda) ===== */
  x.fillStyle=sgrad(x,0,64,286,64,[[0,'#3B4066'],[1,'#2E3357']]);
  x.fillRect(0,64,286,H-64);
  speckle(x,rnd,260,['#23264A','#4A5080','#5B6196'],.24,4,[4,70,278,H-80]);
  patches(x,rnd,10,'#1E2148',.16);
  for(const sy of G.slotsY){
    /* vaga pintada + batente + mancha de óleo */
    x.fillStyle='rgba(10,10,26,.35)';
    x.beginPath();x.ellipse(150,sy+34,86,15,0,0,7);x.fill();
    x.strokeStyle='rgba(255,243,214,.78)';x.lineWidth=5;x.lineCap='round';
    x.beginPath();x.moveTo(22,sy-62);x.lineTo(282,sy-62);x.stroke();
    x.beginPath();x.moveTo(22,sy+62);x.lineTo(282,sy+62);x.stroke();
    x.strokeStyle='rgba(255,202,69,.85)';
    x.beginPath();x.moveTo(282,sy-62);x.lineTo(282,sy+62);x.stroke();
    x.fillStyle='#8E97AD';rrPath(x,30,sy-30,12,60,4);x.fill();
    x.lineWidth=3;x.strokeStyle='rgba(16,14,36,.6)';
    rrPath(x,30,sy-30,12,60,4);x.stroke();
    x.font='700 17px Fredoka';x.textAlign='center';
    x.fillStyle='rgba(255,243,214,.34)';x.fillText('FUGA',58,sy+6);}
  /* canteiro/arbustos na borda esquerda */
  for(let py=84;py<H-30;py+=42){
    const g=x.createRadialGradient(8,py-6,3,12,py,24);
    g.addColorStop(0,'#2E7A4F');g.addColorStop(1,'#173D2A');
    x.fillStyle=g;x.beginPath();x.arc(12,py,21,0,7);x.fill();}
  /* ===== calçadas ===== */
  const sidewalk=(sx0,sx1)=>{
    x.fillStyle=sgrad(x,sx0,0,sx1,0,[[0,'#9AA3B8'],[.5,'#B9C2D6'],[1,'#8E97AD']]);
    x.fillRect(sx0,64,sx1-sx0,H-64);
    x.strokeStyle='rgba(70,80,105,.55)';x.lineWidth=3;
    for(let py=64;py<H;py+=58){x.beginPath();
      x.moveTo(sx0,py);x.lineTo(sx1,py);x.stroke();}
    speckle(x,rnd,90,['#7C869E','#D6DCEC'],.22,3.4,[sx0+3,70,sx1-sx0-6,H-80]);};
  sidewalk(286,318);sidewalk(682,714);
  /* meio-fio amarelo */
  x.fillStyle='#E8B84B';x.fillRect(314,64,5,H-64);x.fillRect(682,64,5,H-64);
  x.fillStyle='rgba(16,14,36,.5)';
  for(let py=80;py<H;py+=56){x.fillRect(314,py,5,26);x.fillRect(682,py+28,5,26);}
  /* ===== rua escura no meio ===== */
  x.fillStyle=sgrad(x,G.streetL,0,G.streetR,0,
    [[0,'#2A2E45'],[.5,'#343A56'],[1,'#262A42']]);
  x.fillRect(G.streetL,64,G.streetR-G.streetL,H-64);
  speckle(x,rnd,420,['#1C1F33','#454C6E','#565F84'],.26,4,
    [G.streetL+4,70,G.streetR-G.streetL-8,H-80]);
  patches(x,rnd,12,'#1A1D30',.2);
  /* remendos e rachaduras do asfalto */
  x.strokeStyle='rgba(12,13,26,.55)';x.lineWidth=2.6;x.lineCap='round';
  for(let i=0;i<9;i++){let px=G.streetL+30+rnd()*300,py=90+rnd()*(H-160);
    x.beginPath();x.moveTo(px,py);
    for(let k=0;k<4;k++){px+=rand2(rnd,-34,34);py+=rand2(rnd,14,44);
      x.lineTo(px,py);}x.stroke();}
  function rand2(r,a,b){return a+r()*(b-a);}
  /* faixas laterais + tracejada central */
  x.fillStyle='rgba(255,243,214,.75)';
  x.fillRect(G.streetL+12,64,6,H-64);x.fillRect(G.streetR-18,64,6,H-64);
  x.fillStyle='#FFCA45';
  for(let py=78;py<H-40;py+=64)rrPath(x,(G.streetL+G.streetR)/2-4.5,py,9,38,4),x.fill();
  /* setas de sentido pintadas nas pistas */
  const arrow=(ax,ay,dir)=>{x.save();x.translate(ax,ay);x.scale(1,dir);
    x.fillStyle='rgba(255,243,214,.4)';
    x.beginPath();x.moveTo(0,34);x.lineTo(20,6);x.lineTo(8,6);x.lineTo(8,-34);
    x.lineTo(-8,-34);x.lineTo(-8,6);x.lineTo(-20,6);x.closePath();x.fill();
    x.restore();};
  arrow(720,150,1);arrow(720,576,1);arrow(490,150,-1);arrow(490,576,-1);
  /* faixas de pedestre atravessando a rua */
  for(const cy of[210,514]){
    for(let px=G.streetL+18;px<G.streetR-48;px+=42){
      x.fillStyle='rgba(244,241,232,.78)';
      rrPath(x,px,cy-26,32,52,3);x.fill();}
    x.fillStyle='rgba(42,46,69,.35)';
    speckle(x,rnd,40,['#2A2E45'],.5,3,[G.streetL+20,cy-24,320,48]);}
  /* bueiro + ralos */
  x.fillStyle='#22263C';x.beginPath();x.arc(501,362,27,0,7);x.fill();
  x.lineWidth=4;x.strokeStyle='#4A5080';x.stroke();
  x.lineWidth=3;for(const r of[18,10]){x.beginPath();x.arc(501,362,r,0,7);x.stroke();}
  x.fillStyle='#1C1F33';
  for(const[dx,dy]of[[326,140],[326,620],[650,300],[650,470]]){
    rrPath(x,dx,dy,24,12,3);x.fill();
    x.strokeStyle='#4A5080';x.lineWidth=2;
    for(let gx=dx+4;gx<dx+22;gx+=5){x.beginPath();
      x.moveTo(gx,dy+2);x.lineTo(gx,dy+10);x.stroke();}}
  /* cones de trânsito nas bordas da rua */
  const cone=(px,py)=>{x.fillStyle='rgba(0,0,0,.35)';
    x.beginPath();x.ellipse(px,py+13,17,5.5,0,0,7);x.fill();
    const g=x.createLinearGradient(px-14,py,px+14,py);
    g.addColorStop(0,'#FF9F45');g.addColorStop(1,'#E86A17');
    x.fillStyle=g;x.beginPath();x.moveTo(px-14,py+13);x.lineTo(px-4,py-17);
    x.lineTo(px+4,py-17);x.lineTo(px+14,py+13);x.closePath();x.fill();
    x.lineWidth=3;x.strokeStyle=ink;x.stroke();
    x.fillStyle='#FFF3D6';x.beginPath();x.moveTo(px-9,py+2);x.lineTo(px+9,py+2);
    x.lineTo(px+11,py+9);x.lineTo(px-11,py+9);x.closePath();x.fill();};
  cone(338,116);cone(662,640);cone(338,656);cone(662,104);
  /* postes com luz quente sobre a rua e as calçadas */
  const lamp=(px,py,dir)=>{
    const gx=px+dir*44;
    const pool=x.createRadialGradient(gx,py,8,gx,py,128);
    pool.addColorStop(0,'rgba(255,205,110,.34)');
    pool.addColorStop(1,'rgba(255,180,70,0)');
    x.fillStyle=pool;x.beginPath();x.arc(gx,py,128,0,7);x.fill();
    x.fillStyle='rgba(0,0,0,.35)';
    x.beginPath();x.ellipse(px,py+12,16,5.5,0,0,7);x.fill();
    x.strokeStyle='#1B1E33';x.lineWidth=7;x.lineCap='round';
    x.beginPath();x.moveTo(px,py+10);x.lineTo(px,py-26);
    x.quadraticCurveTo(px,py-40,gx,py-38);x.stroke();
    x.fillStyle='#23263C';x.beginPath();x.arc(px,py+9,9,0,7);x.fill();
    x.lineWidth=3;x.strokeStyle=ink;x.stroke();
    const bulb=x.createRadialGradient(gx-3,py-40,2,gx,py-37,15);
    bulb.addColorStop(0,'#FFF6C8');bulb.addColorStop(1,'#FFB84D');
    x.fillStyle=bulb;rrPath(x,gx-14,py-46,28,17,7);x.fill();
    x.lineWidth=3.5;x.strokeStyle=ink;rrPath(x,gx-14,py-46,28,17,7);x.stroke();};
  lamp(302,150,1);lamp(302,430,1);lamp(698,290,-1);lamp(698,570,-1);
  /* arvorezinhas em canteiro na calçada esquerda + hidrante */
  const planter=(px,py)=>{
    x.fillStyle='rgba(0,0,0,.35)';
    x.beginPath();x.ellipse(px,py+16,26,8,0,0,7);x.fill();
    x.fillStyle='#6E5518';rrPath(x,px-22,py+2,44,17,5);x.fill();
    x.lineWidth=3;x.strokeStyle='#46360C';rrPath(x,px-22,py+2,44,17,5);x.stroke();
    x.strokeStyle='#5E3A17';x.lineWidth=7;x.lineCap='round';
    x.beginPath();x.moveTo(px,py+4);x.lineTo(px,py-22);x.stroke();
    for(const[ox,oy,r]of[[0,-38,22],[-15,-25,15],[15,-25,15],[0,-21,17]]){
      const g=x.createRadialGradient(px+ox-r*.35,py+oy-r*.4,3,px+ox,py+oy,r*1.15);
      g.addColorStop(0,'#3FA34D');g.addColorStop(1,'#1E5E33');
      x.fillStyle=g;x.beginPath();x.arc(px+ox,py+oy,r,0,7);x.fill();}};
  planter(302,300);planter(302,640);planter(698,140);
  x.save();x.translate(698,452);
  x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(0,15,16,5,0,0,7);x.fill();
  const hg2=x.createLinearGradient(-11,0,11,0);
  hg2.addColorStop(0,'#FF8A8A');hg2.addColorStop(.5,'#E5484D');hg2.addColorStop(1,'#A61E28');
  x.fillStyle=hg2;rrPath(x,-11,-14,22,28,8);x.fill();
  x.lineWidth=3.5;x.strokeStyle=ink;rrPath(x,-11,-14,22,28,8);x.stroke();
  x.beginPath();x.arc(0,-14,8,Math.PI,0);x.fill();x.stroke();
  x.fillStyle='#FFCA45';x.beginPath();x.arc(-12,-2,5,0,7);x.arc(12,-2,5,0,7);x.fill();
  x.lineWidth=2.5;x.stroke();x.restore();
  /* placa de estacionamento */
  x.strokeStyle='#1B1E33';x.lineWidth=6;x.lineCap='round';
  x.beginPath();x.moveTo(300,96);x.lineTo(300,66);x.stroke();
  x.fillStyle='#1D4ED8';rrPath(x,282,38,36,36,7);x.fill();
  x.lineWidth=3.5;x.strokeStyle='#FFF3D6';rrPath(x,282,38,36,36,7);x.stroke();
  x.font='700 25px Fredoka';x.textAlign='center';x.fillStyle='#FFFFFF';
  x.fillText('P',300,64);
  /* ===== interior do banco (direita), iluminado ===== */
  const bx0=G.facadeX+G.facadeW; /* 742 */
  x.fillStyle='rgba(0,0,0,.4)';x.fillRect(bx0+6,70,W-bx0,H-64);
  /* piso de mármore claro quadriculado */
  x.save();x.beginPath();x.rect(bx0,64,W-bx0,H-64);x.clip();
  x.fillStyle=sgrad(x,bx0,64,W,H,[[0,'#F4ECD8'],[.6,'#EADFC6'],[1,'#DCCBA6']]);
  x.fillRect(bx0,64,W-bx0,H-64);
  const ts=62;
  for(let i=0;i<10;i++)for(let j=0;j<12;j++)
    if((i+j)%2===0){x.fillStyle='rgba(201,169,110,.20)';
      x.fillRect(bx0+i*ts,64+j*ts,ts,ts);}
  x.strokeStyle='rgba(160,142,104,.45)';x.lineWidth=2.6;
  for(let px=bx0;px<=W;px+=ts){x.beginPath();x.moveTo(px,64);x.lineTo(px,H);x.stroke();}
  for(let py=64;py<=H;py+=ts){x.beginPath();x.moveTo(bx0,py);x.lineTo(W,py);x.stroke();}
  speckle(x,rnd,300,['#C9B995','#FFF8E8','#B7A888'],.2,3.6,[bx0+6,70,W-bx0-12,H-80]);
  /* luz quente dos lustres no piso */
  for(const[lx,ly]of[[880,250],[880,470],[1040,360]]){
    const pool=x.createRadialGradient(lx,ly,10,lx,ly,170);
    pool.addColorStop(0,'rgba(255,214,140,.30)');
    pool.addColorStop(1,'rgba(255,190,90,0)');
    x.fillStyle=pool;x.beginPath();x.arc(lx,ly,170,0,7);x.fill();}
  /* tapetes vermelhos das entradas até o cofre/balcões */
  const carpet=(cx0,cy,cx1)=>{
    x.fillStyle='rgba(0,0,0,.20)';rrPath(x,cx0,cy-27,cx1-cx0,60,12);x.fill();
    const g=x.createLinearGradient(0,cy-32,0,cy+32);
    g.addColorStop(0,'#B03A4A');g.addColorStop(.5,'#96283A');g.addColorStop(1,'#7E1F30');
    x.fillStyle=g;rrPath(x,cx0,cy-32,cx1-cx0,64,12);x.fill();
    x.lineWidth=4;x.strokeStyle='rgba(255,202,69,.75)';
    rrPath(x,cx0+9,cy-23,cx1-cx0-18,46,9);x.stroke();
    x.fillStyle='rgba(255,202,69,.5)';
    for(let px=cx0+30;px<cx1-16;px+=44){
      x.save();x.translate(px,cy);x.rotate(Math.PI/4);
      x.fillRect(-6,-6,12,12);x.restore();}};
  carpet(bx0-6,364,1052);carpet(bx0-6,177,918);carpet(bx0-6,551,918);
  x.restore();
  /* parede do fundo (direita) + rodapé + painéis */
  x.fillStyle=sgrad(x,1236,0,W,0,[[0,'#CBBFA4'],[1,'#9A8A6C']]);
  x.fillRect(1236,64,W-1236,H-64);
  x.strokeStyle='rgba(87,73,47,.6)';x.lineWidth=3;
  for(let py=64;py<H;py+=74){x.beginPath();x.moveTo(1236,py);x.lineTo(W,py);x.stroke();}
  x.fillStyle='#57492F';x.fillRect(1236,64,6,H-64);
  /* faixas de parede em cima/embaixo do interior */
  x.fillStyle=sgrad(x,0,64,0,104,[[0,'#CBBFA4'],[1,'#A89778']]);
  x.fillRect(bx0,64,W-bx0,40);
  x.fillStyle=sgrad(x,0,H-40,0,H,[[0,'#A89778'],[1,'#8F8066']]);
  x.fillRect(bx0,H-40,W-bx0,40);
  x.strokeStyle='rgba(87,73,47,.55)';x.lineWidth=3;
  for(let px=bx0;px<W;px+=74){
    x.beginPath();x.moveTo(px,64);x.lineTo(px,104);x.stroke();
    x.beginPath();x.moveTo(px,H-40);x.lineTo(px,H);x.stroke();}
  x.fillStyle='#FFCA45';x.fillRect(bx0,100,W-bx0,5);x.fillRect(bx0,H-45,W-bx0,5);
  /* letreiro do banco na parede de cima */
  x.fillStyle='#171233';rrPath(x,842,68,312,34,10);x.fill();
  x.lineWidth=3.5;x.strokeStyle='#FFCA45';rrPath(x,842,68,312,34,10);x.stroke();
  x.font='700 23px Fredoka';x.textAlign='center';x.fillStyle='#FFCA45';
  x.fillText('🏦 BANCO CENTRAL',998,92);
  /* relógio + quadros na parede de baixo */
  x.fillStyle='#FFFDF4';x.beginPath();x.arc(806,H-20,15,0,7);x.fill();
  x.lineWidth=3.5;x.strokeStyle='#57492F';x.stroke();
  x.strokeStyle=ink;x.lineWidth=2.6;x.lineCap='round';
  x.beginPath();x.moveTo(806,H-20);x.lineTo(806,H-31);x.stroke();
  x.beginPath();x.moveTo(806,H-20);x.lineTo(814,H-16);x.stroke();
  for(const[px,txt]of[[920,'$'],[1010,'★'],[1100,'%']]){
    x.fillStyle='#FFF8E8';rrPath(x,px-24,H-36,48,30,4);x.fill();
    x.lineWidth=3;x.strokeStyle='#8A6D3B';rrPath(x,px-24,H-36,48,30,4);x.stroke();
    x.font='700 19px Fredoka';x.textAlign='center';x.fillStyle='#2E9E4F';
    x.fillText(txt,px,H-14);}
  /* caixas eletrônicos na parede do fundo */
  const atm=(py)=>{
    x.fillStyle='rgba(0,0,0,.3)';rrPath(x,1196,py-34,46,76,8);x.fill();
    const g=x.createLinearGradient(1192,0,1240,0);
    g.addColorStop(0,'#7C8CA6');g.addColorStop(1,'#46536B');
    x.fillStyle=g;rrPath(x,1192,py-38,46,76,8);x.fill();
    x.lineWidth=4;x.strokeStyle='#1E293B';rrPath(x,1192,py-38,46,76,8);x.stroke();
    x.fillStyle='#0E2A1A';rrPath(x,1199,py-30,32,24,4);x.fill();
    x.fillStyle='#57E389';x.font='700 15px Fredoka';x.textAlign='center';
    x.fillText('$',1215,py-13);
    x.fillStyle='#171233';rrPath(x,1202,py-1,26,7,3);x.fill();
    x.fillStyle='#FFCA45';x.fillRect(1206,py+12,18,5);
    x.fillStyle='#E8ECF4';
    for(let kx=0;kx<3;kx++)for(let ky=0;ky<2;ky++)
      x.fillRect(1203+kx*9,py+22+ky*7,6,4.5);};
  atm(168);atm(552);
  /* plantas dos cantos + cordões de fila dos balcões */
  const plant=(px,py)=>{
    x.fillStyle='rgba(0,0,0,.28)';
    x.beginPath();x.ellipse(px,py+18,27,8,0,0,7);x.fill();
    for(const[ox,oy,r]of[[0,-20,24],[-17,-8,17],[17,-8,17],[0,-4,19]]){
      const g=x.createRadialGradient(px+ox-r*.35,py+oy-r*.4,3,px+ox,py+oy,r*1.15);
      g.addColorStop(0,'#4CCB6B');g.addColorStop(1,'#22703A');
      x.fillStyle=g;x.beginPath();x.arc(px+ox,py+oy,r,0,7);x.fill();}
    const pot=x.createLinearGradient(px-18,0,px+18,0);
    pot.addColorStop(0,'#D98A4B');pot.addColorStop(1,'#9C5526');
    x.fillStyle=pot;x.beginPath();x.moveTo(px-18,py+2);x.lineTo(px+18,py+2);
    x.lineTo(px+13,py+22);x.lineTo(px-13,py+22);x.closePath();x.fill();
    x.lineWidth=3;x.strokeStyle='#6E3A14';x.stroke();};
  plant(782,140);plant(782,604);plant(1198,116);plant(1198,632);
  const rope=(y0)=>{
    x.strokeStyle='#A61E28';x.lineWidth=6;x.lineCap='round';
    x.beginPath();x.moveTo(824,y0);
    x.quadraticCurveTo(916,y0+17,1008,y0);x.stroke();
    x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=2;
    x.beginPath();x.moveTo(824,y0-2);
    x.quadraticCurveTo(916,y0+15,1008,y0-2);x.stroke();
    for(const px of[824,916,1008]){
      x.fillStyle='rgba(0,0,0,.28)';
      x.beginPath();x.ellipse(px,y0+13,13,4.5,0,0,7);x.fill();
      x.strokeStyle='#8A6D3B';x.lineWidth=5;
      x.beginPath();x.moveTo(px,y0+11);x.lineTo(px,y0-8);x.stroke();
      const g=x.createRadialGradient(px-2,y0-12,1,px,y0-10,7);
      g.addColorStop(0,'#FFE9A8');g.addColorStop(1,'#B8860B');
      x.fillStyle=g;x.beginPath();x.arc(px,y0-10,6,0,7);x.fill();
      x.lineWidth=2.5;x.strokeStyle='#5C4300';x.stroke();}};
  rope(252);rope(468);
  /* carrinho de dinheiro perto do cofre */
  x.save();x.translate(1018,604);
  x.fillStyle='rgba(0,0,0,.3)';rrPath(x,-42,-8,92,40,9);x.fill();
  x.fillStyle='#64748B';rrPath(x,-46,-16,92,42,9);x.fill();
  x.lineWidth=4;x.strokeStyle='#1E293B';rrPath(x,-46,-16,92,42,9);x.stroke();
  x.strokeStyle='rgba(30,41,59,.6)';x.lineWidth=2.6;
  for(let gx=-32;gx<=32;gx+=16){x.beginPath();
    x.moveTo(gx,-14);x.lineTo(gx,24);x.stroke();}
  bancoDrawLoot(x,-20,-12,{gold:false,phase:1},0,.8);
  bancoDrawLoot(x,18,-12,{gold:true,phase:2},0,.78);
  x.fillStyle='#17171F';
  for(const wx of[-32,32]){x.beginPath();x.arc(wx,30,8,0,7);x.fill();
    x.fillStyle='#C9CED6';x.beginPath();x.arc(wx,30,3.4,0,7);x.fill();
    x.fillStyle='#17171F';}
  x.restore();
  /* ===== fachada de pedra com vitrines e 3 entradas ===== */
  for(const[segT,segB]of G.facadeSegs){
    const g=x.createLinearGradient(G.facadeX,0,G.facadeX+G.facadeW,0);
    g.addColorStop(0,'#8F8066');g.addColorStop(.45,'#D8CCB2');
    g.addColorStop(1,'#A89778');
    x.fillStyle='rgba(0,0,0,.35)';
    x.fillRect(G.facadeX-4,segT+4,G.facadeW+6,segB-segT);
    x.fillStyle=g;x.fillRect(G.facadeX,segT,G.facadeW,segB-segT);
    x.strokeStyle='rgba(87,73,47,.65)';x.lineWidth=2.6;
    for(let py=segT+18;py<segB-6;py+=22){x.beginPath();
      x.moveTo(G.facadeX,py);x.lineTo(G.facadeX+G.facadeW,py);x.stroke();}
    x.lineWidth=4;x.strokeStyle='#57492F';
    x.strokeRect(G.facadeX,segT,G.facadeW,segB-segT);
    /* vitrine iluminada no meio do trecho */
    const midY=(segT+segB)/2;
    if(segB-segT>52){
      const wg=x.createLinearGradient(G.facadeX,midY-24,G.facadeX+G.facadeW,midY+24);
      wg.addColorStop(0,'#FFE9A8');wg.addColorStop(1,'#E8B84B');
      x.fillStyle=wg;rrPath(x,G.facadeX+5,midY-24,G.facadeW-10,48,5);x.fill();
      x.lineWidth=3;x.strokeStyle='#57492F';
      rrPath(x,G.facadeX+5,midY-24,G.facadeW-10,48,5);x.stroke();
      x.strokeStyle='rgba(87,73,47,.7)';x.lineWidth=2.4;
      x.beginPath();x.moveTo(G.facadeX+G.facadeW/2,midY-24);
      x.lineTo(G.facadeX+G.facadeW/2,midY+24);x.stroke();
      x.fillStyle='rgba(255,255,255,.55)';
      x.beginPath();x.moveTo(G.facadeX+8,midY+18);x.lineTo(G.facadeX+15,midY-20);
      x.lineTo(G.facadeX+20,midY-20);x.lineTo(G.facadeX+13,midY+18);
      x.closePath();x.fill();}}
  /* colunas douradas nas bocas das entradas + soleiras */
  for(const[gapT,gapB]of G.gaps){
    x.fillStyle='rgba(255,214,140,.30)';
    x.fillRect(G.facadeX-8,gapT,G.facadeW+22,gapB-gapT);
    x.fillStyle='#96283A';x.fillRect(G.facadeX-6,gapT+8,G.facadeW+14,gapB-gapT-16);
    x.strokeStyle='rgba(255,202,69,.8)';x.lineWidth=3;
    x.strokeRect(G.facadeX-6,gapT+8,G.facadeW+14,gapB-gapT-16);
    for(const cy of[gapT,gapB]){
      x.fillStyle='rgba(0,0,0,.32)';
      x.beginPath();x.ellipse(G.facadeX+14,cy+7,22,7,0,0,7);x.fill();
      const cg=x.createLinearGradient(G.facadeX-4,0,G.facadeX+32,0);
      cg.addColorStop(0,'#B7A888');cg.addColorStop(.5,'#F2EAD6');
      cg.addColorStop(1,'#8F8066');
      x.fillStyle=cg;rrPath(x,G.facadeX-3,cy-13,G.facadeW+6,26,8);x.fill();
      x.lineWidth=3.5;x.strokeStyle='#57492F';
      rrPath(x,G.facadeX-3,cy-13,G.facadeW+6,26,8);x.stroke();
      x.fillStyle='#FFCA45';x.fillRect(G.facadeX-3,cy-3,G.facadeW+6,6);}}
  /* câmeras de segurança na fachada */
  for(const cy of[92,628]){
    x.fillStyle='#2B3448';rrPath(x,G.facadeX-16,cy-7,26,14,5);x.fill();
    x.lineWidth=3;x.strokeStyle=ink;rrPath(x,G.facadeX-16,cy-7,26,14,5);x.stroke();
    x.fillStyle='#8FD3FF';x.beginPath();x.arc(G.facadeX-12,cy,4.6,0,7);x.fill();}
  vignette(x,.15);};

SCENES.corrida=function(x){const rnd=sr(808);grassBase(x,rnd);
  /* fora da pista: árvores e pedras na grama viva (referência
     Stickman Party, sem copiar asset: só formato/proporções) */
  const rock=(px,py,sc)=>{x.fillStyle='rgba(0,0,0,.25)';
    x.beginPath();x.ellipse(px,py+16*sc,34*sc,9*sc,0,0,7);x.fill();
    x.fillStyle=sgrad(x,px-30*sc,py-26*sc,px+30*sc,py+18*sc,
      [[0,'#E8E2D4'],[.55,'#B9B0A0'],[1,'#8A8172']]);
    x.beginPath();x.moveTo(px-32*sc,py+14*sc);x.lineTo(px-18*sc,py-18*sc);
    x.lineTo(px+8*sc,py-28*sc);x.lineTo(px+30*sc,py-6*sc);
    x.lineTo(px+26*sc,py+14*sc);x.closePath();x.fill();
    x.lineWidth=3.5;x.strokeStyle='rgba(90,82,68,.8)';x.stroke();};
  const tent=(px,py,w,col)=>{x.fillStyle='rgba(0,0,0,.25)';
    x.beginPath();x.ellipse(px,py+30,w*.56,10,0,0,7);x.fill();
    for(let i=0;i<6;i++){x.fillStyle=i%2?'#F4F1E8':col;
      x.fillRect(px-w/2+i*w/6,py-8,w/6+1,38);}
    x.fillStyle=sgrad(x,px-w/2,py-42,px+w/2,py-8,
      [[0,shade(col,36)],[1,shade(col,-24)]]);
    x.beginPath();x.moveTo(px-w/2-10,py-8);x.lineTo(px,py-44);
    x.lineTo(px+w/2+10,py-8);x.closePath();x.fill();
    x.lineWidth=4;x.strokeStyle='rgba(16,14,36,.55)';x.stroke();
    x.strokeStyle='#5E4A2F';x.lineWidth=4;x.beginPath();
    x.moveTo(px,py-44);x.lineTo(px,py-62);x.stroke();
    x.fillStyle='#FFCA45';x.beginPath();x.moveTo(px,py-62);
    x.lineTo(px+24,py-55);x.lineTo(px,py-48);x.closePath();x.fill();};
  /* miolo direito: arquibancada simples com torcida */
  x.fillStyle='rgba(0,0,0,.28)';rrPath(x,742,300,196,74,14);x.fill();
  x.fillStyle='#8A8FA3';rrPath(x,736,292,196,74,14);x.fill();
  x.lineWidth=4;x.strokeStyle='rgba(16,14,36,.5)';
  rrPath(x,736,292,196,74,14);x.stroke();
  const cols=['#FF4F85','#42DDB0','#FFCA45','#00C2FF','#FFFFFF','#FF9F45'];
  for(let i=0;i<120;i++){x.fillStyle=cols[i%6];x.globalAlpha=.9;
    x.beginPath();x.arc(750+rnd()*168,306+rnd()*46,4.4,0,7);x.fill();}
  x.globalAlpha=1;x.fillStyle='#3A3568';rrPath(x,736,292,196,20,10);x.fill();
  x.font='700 16px Fredoka';x.textAlign='center';x.fillStyle='#FFCA45';
  x.fillText('🏁 GRANDE PRÊMIO',834,307);
  /* miolo esquerdo: tenda de boxes + tendinhas coloridas */
  tent(470,462,190,'#2E8FC4');
  tent(660,512,104,'#FF5964');
  tree(x,70,178,1.05,rnd);tree(x,120,626,.95,rnd);
  tree(x,1214,176,1.0,rnd);tree(x,1212,624,1.05,rnd);
  tree(x,84,404,.9,rnd);tree(x,1200,436,.92,rnd);
  tree(x,600,414,.7,rnd);tree(x,982,326,.62,rnd);
  tree(x,356,470,.72,rnd);
  rock(150,286,1);rock(1168,548,.9);rock(698,356,.7);rock(560,548,.8);
  vignette(x,.13);};
SCENES.futebol=function(x){const rnd=sr(909);
  /* fora: arquibancada com torcida e refletores */
  x.fillStyle='#2B2A55';x.fillRect(0,0,W,H);
  const cols=['#FF4F85','#42DDB0','#FFCA45','#00C2FF','#FFFFFF','#FF9F45','#7757F5'];
  for(const[by,bh]of[[44,58],[H-66,58]]){
    x.fillStyle='#3A3568';x.fillRect(0,by,W,bh);
    for(let i=0;i<430;i++){x.fillStyle=cols[i%7];x.globalAlpha=.88;
      x.beginPath();x.arc(rnd()*W,by+8+rnd()*(bh-16),4.8,0,7);x.fill();}
    x.globalAlpha=1;}
  x.fillStyle='#171233';rrPath(x,452,52,376,42,13);x.fill();
  x.lineWidth=4;x.strokeStyle='#FFCA45';rrPath(x,452,52,376,42,13);x.stroke();
  x.font='700 28px Fredoka';x.textAlign='center';x.fillStyle='#FFFFFF';
  x.fillText('⚽ PARTY CUP ⚽',640,82);
  for(const fx of[92,W-92]){x.strokeStyle='#171233';x.lineWidth=8;x.lineCap='round';
    x.beginPath();x.moveTo(fx,118);x.lineTo(fx,72);x.stroke();
    x.fillStyle='#FFF3D6';rrPath(x,fx-30,44,60,30,8);x.fill();
    x.lineWidth=4;x.strokeStyle='#171233';rrPath(x,fx-30,44,60,30,8);x.stroke();
    const g=x.createRadialGradient(fx,84,4,fx,150,150);
    g.addColorStop(0,'rgba(255,243,180,.34)');g.addColorStop(1,'rgba(255,243,180,0)');
    x.fillStyle=g;x.beginPath();x.arc(fx,150,150,0,7);x.fill();}
  /* campo: faixas dessaturadas, linhas legíveis */
  x.fillStyle='rgba(0,0,0,.35)';rrPath(x,64,112,W-128,H-196,20);x.fill();
  x.save();rrPath(x,58,104,W-116,H-196,20);x.clip();
  for(let i=0;i<12;i++){x.fillStyle=i%2?'#5FA85C':'#6FB96A';
    x.fillRect(58+i*(W-116)/12,104,(W-116)/12+1,H-196);}
  speckle(x,rnd,520,['#4C8F4A','#8FD18A'],.2,4,[70,116,W-140,H-220]);
  x.strokeStyle='rgba(255,255,255,.92)';x.lineWidth=6;
  x.strokeRect(96,138,W-192,H-264);
  x.beginPath();x.moveTo(W/2,138);x.lineTo(W/2,H-126);x.stroke();
  x.beginPath();x.arc(W/2,H/2+6,86,0,7);x.stroke();
  x.beginPath();x.arc(W/2,H/2+6,7,0,7);x.fillStyle='#FFFFFF';x.fill();
  x.strokeRect(96,H/2-96,132,216);x.strokeRect(W-228,H/2-96,132,216);
  x.strokeRect(96,H/2-52,54,128);x.strokeRect(W-150,H/2-52,54,128);
  for(const[cx,cy,a0]of[[96,138,0],[W-96,138,Math.PI/2],[W-96,H-126,Math.PI],[96,H-126,-Math.PI/2]]){
    x.beginPath();x.arc(cx,cy,26,a0,a0+Math.PI/2);x.stroke();}
  x.restore();
  vignette(x,.14);};

/* pista do circuito: centro amostrado (Catmull-Rom fechado) */
/* Circuito técnico limpo estilo Stickman Party (26/12/2026, pedido
   do Luciano): reta de largada no topo, curvas de raios variados e
   uma seção interna, sem emaranhado. Pista mais fina (asfalto
   ~110px) e carros menores que na versão anterior. */
const TRACK_PTS=[[922,110], [947,110], [972,110], [997,110], [1022,110], [1047,110], [1072,110], [1097,115], [1119,125], [1137,140], [1148,159], [1154,180], [1155,201], [1155,223], [1153,244], [1143,264], [1126,279], [1103,289], [1079,292], [1054,292], [1029,292], [1004,292], [979,292], [953,292], [928,292], [903,292], [878,292], [853,292], [828,292], [803,293], [780,301], [760,313], [745,331], [737,351], [736,373], [736,394], [738,416], [746,436], [761,453], [782,465], [805,472], [830,473], [855,473], [880,473], [905,473], [930,473], [955,473], [980,473], [1005,473], [1030,473], [1055,473], [1080,473], [1105,478], [1126,490], [1142,506], [1152,526], [1155,547], [1150,568], [1138,587], [1120,602], [1097,611], [1073,614], [1047,614], [1022,614], [997,614], [972,614], [947,614], [922,614], [897,614], [872,614], [847,614], [822,614], [797,614], [772,614], [747,614], [722,614], [697,614], [672,614], [647,614], [622,614], [597,614], [572,614], [547,613], [523,607], [502,596], [486,579], [476,559], [468,539], [455,521], [437,506], [415,495], [392,488], [367,484], [342,483], [317,482], [292,482], [267,481], [242,481], [217,479], [193,474], [171,464], [153,449], [139,431], [132,411], [130,389], [130,368], [130,346], [130,324], [133,303], [144,284], [160,267], [180,255], [204,247], [228,244], [253,243], [278,243], [303,243], [328,242], [353,240], [376,232], [395,218], [408,199], [417,179], [424,159], [434,139], [451,123], [472,113], [497,109], [522,109], [547,109], [572,110], [597,110], [622,110], [647,110], [672,110], [697,110], [722,110], [747,110], [772,110], [797,110], [822,110], [847,110], [872,110], [897,110]]; /* linha central do SVG dele (31/12), largada na reta de cima */
const TRACK=(()=>{const pts=[],P=TRACK_PTS,n=P.length,per=2;
  for(let i=0;i<n;i++){const p0=P[(i-1+n)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n];
    for(let k=0;k<per;k++){const t=k/per,t2=t*t,t3=t2*t;
      pts.push({x:.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+
        (-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
        y:.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+
        (-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)});}}
  return pts;})();
function trackCanvas(){if(trackCanvas._c)return trackCanvas._c;
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const x=c.getContext('2d'),rnd=sr(818);
  const path=()=>{x.beginPath();TRACK.forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));
    x.closePath();};
  x.lineJoin=x.lineCap='round';
  /* sombra macia da pista sobre a grama */
  x.save();x.translate(0,7);path();x.lineWidth=128;
  x.strokeStyle='rgba(20,70,25,.35)';x.stroke();x.restore();
  /* zebra vermelha/branca contornando TODA a pista */
  path();x.lineWidth=126;x.strokeStyle='#F4F1E8';x.stroke();
  /* faixas vermelhas trecho a trecho (dash em traço grosso some) */
  x.lineWidth=126;x.strokeStyle='#D93A4A';x.lineCap='butt';
  for(let i=0;i<TRACK.length;i+=6){x.beginPath();
    for(let k=0;k<=3;k++){const p=TRACK[(i+k)%TRACK.length];
      k?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y);}x.stroke();}
  x.lineCap='round';
  /* asfalto cinza mais fino, com textura e marcas de pneu */
  path();x.lineWidth=110;x.strokeStyle='#565B6B';x.stroke();
  path();x.lineWidth=100;x.strokeStyle='#646A7C';x.stroke();
  x.lineCap='round';
  for(let i=0;i<TRACK.length;i+=2){const p=TRACK[i],q=TRACK[(i+3)%TRACK.length];
    const a=Math.atan2(q.y-p.y,q.x-p.x),off=(rnd()*2-1)*38;
    const px=p.x-Math.sin(a)*off,py=p.y+Math.cos(a)*off;
    x.strokeStyle=rnd()<.72?'rgba(38,40,52,.16)':'rgba(220,226,238,.13)';
    x.lineWidth=4+rnd()*5;x.beginPath();x.moveTo(px,py);
    x.lineTo(px+Math.cos(a)*(14+rnd()*22),py+Math.sin(a)*(14+rnd()*22));
    x.stroke();}
  x.setLineDash([22,26]);path();x.lineWidth=4;
  x.strokeStyle='rgba(255,255,255,.65)';x.stroke();x.setLineDash([]);
  /* linha de largada xadrez no topo (ponto 0) */
  const p=TRACK[0],q=TRACK[4],ang=Math.atan2(q.y-p.y,q.x-p.x);
  x.save();x.translate(p.x,p.y);x.rotate(ang);
  for(let r2=0;r2<8;r2++)for(let c2=0;c2<2;c2++){
    x.fillStyle=(r2+c2)%2?'#171233':'#FFFFFF';
    x.fillRect(-10+c2*10,-55+r2*13.75,10,13.75);}
  x.restore();
  /* pilhas de pneus por fora das curvas */
  for(const idx of[32,64,96,128,176,208,240,272]){
    const tp=TRACK[idx%TRACK.length],nq=TRACK[(idx+4)%TRACK.length];
    let a=Math.atan2(nq.y-tp.y,nq.x-tp.x)+Math.PI/2;
    if(Math.cos(a)*(tp.x-W/2)+Math.sin(a)*(tp.y-H/2)<0)a+=Math.PI;
    const px=tp.x+Math.cos(a)*84,py=tp.y+Math.sin(a)*84;
    x.fillStyle='rgba(0,0,0,.28)';
    x.beginPath();x.ellipse(px,py+10,21,6.5,0,0,7);x.fill();
    ['#D93A4A','#F4F1E8','#2E8FC4'].forEach((col,k)=>{
      x.fillStyle=col;x.beginPath();x.arc(px,py-k*10,13.5,0,7);x.fill();
      x.lineWidth=3.5;x.strokeStyle='#171233';x.stroke();
      x.fillStyle='#2B2A3A';x.beginPath();x.arc(px,py-k*10,6,0,7);x.fill();});}
  trackCanvas._c=c;return c;}

