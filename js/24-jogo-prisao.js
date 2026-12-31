'use strict';
/* ============================================================
   FUGA DA PRISÃO (id 'prisao') — labirinto top-down noturno
   ------------------------------------------------------------
   Proporções medidas nas referências do Arthur (boneco ~88px):
   parede ~40 (0,45x), porta ~190 (2,2x), chave ~85 (1x), guarda
   ~95 (1,1x), playfield razão ~1,34. Com boneco de ~52px aqui:
   parede 24, porta 128, chave 68, guarda 66, playfield 800x616.
   Geometria única (grade de corredores 5x5 + 4 saídas de cela):
   fundo.webp é só piso/ambiente (pedra azul, arame, árvores e os
   pads coloridos menores nos cantos); TODAS as paredes são o
   sprite cenas/prisao/objetos/parede.png desenhado EXATAMENTE
   sobre as caixas de colisão abaixo — imagem e física nunca
   desencontram. Saída = baia da referência do Arthur (30/12/2026):
   arco brilhante + chevrons no piso + painel + tiles de chave,
   em saida-base/saida-cor.png, recolorida pra cor exata do dono
   da cela (cela vazia fica na cor base dela), girada 180° embaixo,
   com 2 fechadurinhas de progresso sobre o painel (sem número).
   MECÂNICA (Arthur, 28/12/2026): UMA chave dourada por vez no
   mapa, qualquer um pega; cada jogador tem a SUA porta no canto
   e precisa colocar DUAS chaves nela pra escapar/vencer. Ao
   depositar, outra chave única surge longe e todos disputam de
   novo. Ombrada no portador derruba a chave (roubo); guarda que
   encosta manda pra cela e derruba; LASER também derruba a chave
   (além de atordoar/empurrar) — decisão registrada aqui e na desc.
   ============================================================ */
const PRISAO_GEO={
  /* proporções da referência do Arthur (30/12/2026): arena estreita
     720x616, saídas recolhidas pra dentro (não nos cantos extremos),
     cerca elétrica só nas laterais, salas fechadas com ventoinha,
     corredor central entre duas paredes e lasers horizontais. */
  bounds:{l:278,r:1002,t:34,b:686},
  celas:[
    {nome:'amarela',col:'#FFCA45',spawn:{x:465,y:238},gate:{x:515,y:42},
     out:{x:548,y:238},open:{x:548,y:150},outId:35,inRect:{x:431,y:10,w:168,h:140}},
    {nome:'azul',col:'#35C4FF',spawn:{x:855,y:238},gate:{x:795,y:42},
     out:{x:772,y:238},open:{x:772,y:150},outId:36,inRect:{x:711,y:10,w:168,h:140}},
    {nome:'vermelha',col:'#FF4757',spawn:{x:465,y:462},gate:{x:515,y:678},
     out:{x:548,y:462},open:{x:548,y:570},outId:37,inRect:{x:431,y:570,w:168,h:140}},
    {nome:'verde',col:'#2ED573',spawn:{x:855,y:462},gate:{x:795,y:678},
     out:{x:772,y:462},open:{x:772,y:570},outId:38,inRect:{x:711,y:570,w:168,h:140}}],
  cols:[320,465,560,660,760,855,960],rows:[125,205,360,515,595],
  /* salas fechadas com ventoinha (centro + cela dona da cor) */
  vents:[{x:465,y:238,ci:0},{x:855,y:238,ci:1},
         {x:465,y:462,ci:2},{x:855,y:462,ci:3}],
  lasers:[{x:372,y:192,phase:0},{x:948,y:192,phase:0},
          {x:372,y:517,phase:2.15},{x:948,y:517,phase:2.15}]};
/* nós do grafo: SÓ corredores livres (medidos no fundo pintado).
   O grafo antigo ligava nós através das salas/paredes — robô sem
   colisão atravessava a parede seguindo a rota. Cada aresta abaixo
   foi validada livre de parede com folga >=14px (raio do robô);
   o aperto da direita (fim da parede da sala a 32px da cerca) é
   do desenho e só passa raspando. 17=centro, 35-38=saídas. */
const PRISAO_NODES=[
 [0,314,125],[1,368,125],[2,465,125],[3,548,125],[4,660,125],
 [5,772,125],[6,855,125],[7,961,125],[8,368,238],[9,314,238],
 [10,465,238],[11,660,238],[12,855,238],[13,986,238],[14,368,462],
 [15,314,462],[16,465,462],[17,660,360],[18,855,462],[19,986,462],
 [20,314,360],[21,465,360],[22,548,330],[23,772,330],[24,855,360],
 [25,961,360],[26,368,595],[27,465,595],[28,548,595],[29,660,595],
 [30,772,595],[31,855,595],[32,952,595],[33,986,330],[34,986,390],
 [35,548,238],[36,772,238],[37,548,462],[38,772,462],
 [39,548,150],[40,772,150],[41,548,570],[42,772,570]]
 .map(([id,x,y])=>({id,x,y}));
const PRISAO_CORNERS=new Set([0,4,10,12,14,16,18,19,26,29,32]);
const PRISAO_ADJ=new Map(PRISAO_NODES.map(n=>[n.id,[]]));
(function prisaoBuildGraph(){
  const link=(a,b)=>{PRISAO_ADJ.get(a).push(b);PRISAO_ADJ.get(b).push(a);};
  [[0,1],[1,2],[2,3],[3,39],[39,35],[3,35],[5,40],[40,36],[5,36],
   [5,6],[6,7],[4,11],[11,17],[1,8],[8,9],[9,20],[10,35],[35,22],
   [22,17],[21,17],[20,21],[17,24],[24,25],[36,23],[23,17],[7,13],
   [13,33],[33,25],[20,15],[15,14],[16,37],[37,22],[37,41],[41,28],
   [28,27],[27,26],[36,12],[38,18],[19,34],[34,25],[38,23],[38,42],
   [42,30],[30,31],[31,32]].forEach(([a,b])=>link(a,b));
})();
/* Paredes no desenho da referência: L nos cantos das saídas, cotos
   laterais, salas fechadas das ventoinhas e corredor central. */
const PRISAO_WALLS=[
  /* caixas medidas pixel a pixel nas paredes PINTADAS do fundo
     (31/12/2026): o L de cima estava 24px abaixo do desenho e a
     parede central de cima invadia 46px de corredor aberto */
  {x:337,y:64,w:88,h:25},{x:400,y:0,w:25,h:89},
  {x:895,y:64,w:88,h:25},{x:895,y:0,w:25,h:89},
  {x:337,y:626,w:88,h:24},{x:400,y:626,w:25,h:94},
  {x:895,y:626,w:88,h:24},{x:895,y:626,w:25,h:94},
  {x:274,y:178,w:64,h:24},{x:274,y:498,w:64,h:24},
  {x:982,y:178,w:63,h:24},{x:982,y:498,w:63,h:24},
  {x:400,y:166,w:116,h:25},{x:400,y:166,w:25,h:134},
  {x:350,y:276,w:166,h:24},
  {x:804,y:166,w:116,h:25},{x:895,y:166,w:25,h:134},
  {x:804,y:276,w:166,h:24},
  {x:350,y:396,w:166,h:25},{x:400,y:396,w:25,h:137},
  {x:400,y:508,w:116,h:25},
  {x:804,y:396,w:166,h:25},{x:895,y:396,w:25,h:137},
  {x:804,y:508,w:116,h:25},
  {x:605,y:0,w:25,h:194},{x:580,y:170,w:25,h:130},
  {x:580,y:400,w:25,h:130},{x:605,y:508,w:25,h:212},
  {x:690,y:0,w:25,h:194},{x:715,y:170,w:25,h:130},
  {x:715,y:400,w:25,h:130},{x:690,y:508,w:25,h:212}];
function prisaoNode(id){return PRISAO_NODES.find(n=>n.id===id);}
function prisaoBfs(from,to){ /* caminho de nós (inclusive pontas) ou null */
  if(from===to)return[from];
  const prev=new Map([[from,null]]),fila=[from];
  while(fila.length){const cur=fila.shift();
    for(const nx of PRISAO_ADJ.get(cur)||[]){
      if(prev.has(nx))continue;prev.set(nx,cur);
      if(nx===to){const path=[to];let p=cur;
        while(p!=null){path.unshift(p);p=prev.get(p);}return path;}
      fila.push(nx);}}
  return null;}
function prisaoBfsDist(from,to){const p=prisaoBfs(from,to);
  return p?p.length-1:99;}
/* segmento livre de parede? (amostragem a cada ~12px, com folga) */
function prisaoSegClear(x1,y1,x2,y2,pad){
  const d=dist(x1,y1,x2,y2),steps=Math.max(1,Math.ceil(d/6));
  for(let i=1;i<steps;i++){const px=x1+(x2-x1)*i/steps,
      py=y1+(y2-y1)*i/steps;
    for(const r of PRISAO_WALLS)
      if(px>r.x-pad&&px<r.x+r.w+pad&&py>r.y-pad&&py<r.y+r.h+pad)
        return false;}
  return true;}
function prisaoNearestNode(x,y){
  let best=null,bd=1e18,bestClear=null,bcd=1e18;
  for(const n of PRISAO_NODES){if(PRISAO_CORNERS.has(n.id))continue;
    if(!(PRISAO_ADJ.get(n.id)||[]).length)continue; /* respiros isolados travavam a rota */
    const d=dist(x,y,n.x,n.y);
    if(d<bd){bd=d;best=n;}
    if(d<bcd&&prisaoSegClear(x,y,n.x,n.y,20)){bcd=d;bestClear=n;}}
  return bestClear||best;}
/* colisão círculo x retângulo em TODAS as paredes, com deslize;
   centro dentro do retângulo sai pelo eixo de menor penetração */
function prisaoCollide(e){
  for(let pass=0;pass<3;pass++){const B0=PRISAO_GEO.bounds;
    e.x=clamp(e.x,B0.l+e.r,B0.r-e.r);e.y=clamp(e.y,B0.t+e.r,B0.b-e.r);
    for(const r of PRISAO_WALLS){
    const nx=clamp(e.x,r.x,r.x+r.w),ny=clamp(e.y,r.y,r.y+r.h);
    let dx=e.x-nx,dy=e.y-ny;const d=Math.hypot(dx,dy);
    if(d>=e.r)continue;
    if(d>.01){dx/=d;dy/=d;e.x=nx+dx*e.r;e.y=ny+dy*e.r;}
    else{const pl=e.x-r.x,pr=r.x+r.w-e.x,pt=e.y-r.y,pb=r.y+r.h-e.y;
      const m=Math.min(pl,pr,pt,pb);
      if(m===pl){e.x=r.x-e.r;dx=-1;dy=0;}
      else if(m===pr){e.x=r.x+r.w+e.r;dx=1;dy=0;}
      else if(m===pt){e.y=r.y-e.r;dx=0;dy=-1;}
      else{e.y=r.y+r.h+e.r;dx=0;dy=1;}}
    const vn=e.vx*dx+e.vy*dy;
    if(vn<0){e.vx-=vn*dx;e.vy-=vn*dy;}}}
  const B=PRISAO_GEO.bounds;
  e.x=clamp(e.x,B.l+e.r,B.r-e.r);e.y=clamp(e.y,B.t+e.r,B.b-e.r);}
/* ciclo do laser: aviso piscando -> ligado -> desligado */
function prisaoLaserState(l,t){
  const p=((t+l.phase)%4.3+4.3)%4.3;
  return p<.55?'aviso':p<2.7?'ligado':'desligado';}
function prisaoHue(hex){const n=parseInt(hex.slice(1),16);
  const r=(n>>16)/255,g=((n>>8)&255)/255,b=(n&255)/255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;
  if(!d)return 0;
  let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;
  return ((h*60)+360)%360;}
/* saída da prisão em duas camadas (referência do Arthur, 30/12/2026):
   saida-base.png = piso/painel/tiles de chave; saida-cor.png = arco
   brilhante + chevrons em cinza de sombreamento, recoloridos aqui
   pra cor EXATA do jogador (dono da cela). Cache por cor. */
const PRISAO_SAIDA_CACHE={};
function prisaoSaidaCor(col){
  if(PRISAO_SAIDA_CACHE[col])return PRISAO_SAIDA_CACHE[col];
  const img=assetImg('cenas/prisao/objetos/saida-cor.png');
  if(!img)return null;
  const c=document.createElement('canvas');
  c.width=img.naturalWidth;c.height=img.naturalHeight;
  const x=c.getContext('2d');x.drawImage(img,0,0);
  const d=x.getImageData(0,0,c.width,c.height),p=d.data;
  const n=parseInt(col.slice(1),16);
  const cr=(n>>16)&255,cg=(n>>8)&255,cb=n&255;
  for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;
    const f=p[i]/185; /* 185 = tom cheio do arco; chevron vem mais escuro */
    p[i]=Math.min(255,cr*f);p[i+1]=Math.min(255,cg*f);
    p[i+2]=Math.min(255,cb*f);}
  x.putImageData(d,0,0);PRISAO_SAIDA_CACHE[col]=c;return c;}

/* matiz dinamico da porta + quadrado de nascimento (31/12): so gira
   o matiz dos pixels coloridos da cela pra cor do jogador, desenho/
   sombra/brilho intactos. Cache por cela+cor. */
const PRISAO_MATIZ_CACHE={};
function prisaoMatiz(cela,col){
  const chave=cela.nome+'|'+col;
  if(PRISAO_MATIZ_CACHE[chave])return PRISAO_MATIZ_CACHE[chave];
  const fundo=assetImg('cenas/prisao/fundo.webp');
  if(!fundo)return null;
  const delta=((prisaoHue(col)-prisaoHue(cela.col))%360+360)%360;
  if(delta<8||delta>352)return null;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const x=cv.getContext('2d');
  const boxes=[{x:cela.gate.x-85,y:cela.gate.y<H/2?0:H-175,w:170,h:175},
    {x:cela.spawn.x-55,y:cela.spawn.y-55,w:110,h:110}];
  for(const b of boxes){
    x.drawImage(fundo,b.x,b.y,b.w,b.h,b.x,b.y,b.w,b.h);}
  const d=x.getImageData(0,0,W,H),p=d.data,base=prisaoHue(cela.col);
  for(let i=0;i<p.length;i+=4){
    const r=p[i]/255,g=p[i+1]/255,b2=p[i+2]/255;
    const mx=Math.max(r,g,b2),mn=Math.min(r,g,b2),df=mx-mn;
    if(!df){p[i+3]=0;continue;}
    let h=mx===r?((g-b2)/df)%6:mx===g?(b2-r)/df+2:(r-g)/df+4;
    h=((h*60)%360+360)%360;
    let dh=Math.abs(h-base);dh=Math.min(dh,360-dh);
    if(dh>45&&!(base<80&&r>b2+.03)){p[i+3]=0;continue;}
    if(df/(mx||1)<.18&&!(base<80&&r>b2+.03)){p[i+3]=0;continue;}
    const nh=(h+delta)%360,sv=df/(mx||1),vv=mx;
    const cc=vv*sv,xx=cc*(1-Math.abs((nh/60)%2-1)),mm=vv-cc;
    let rr=0,gg=0,bb=0;
    if(nh<60){rr=cc;gg=xx;}else if(nh<120){rr=xx;gg=cc;}
    else if(nh<180){gg=cc;bb=xx;}else if(nh<240){gg=xx;bb=cc;}
    else if(nh<300){rr=xx;bb=cc;}else{rr=cc;bb=xx;}
    p[i]=(rr+mm)*255;p[i+1]=(gg+mm)*255;p[i+2]=(bb+mm)*255;p[i+3]=255;}
  x.putImageData(d,0,0);PRISAO_MATIZ_CACHE[chave]=cv;return cv;}
/* cenário de reserva (só se cenas/prisao/fundo.webp faltar) */
SCENES.prisao=function(x){const rnd=sr(606);
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#16294F'],[.55,'#122242'],[1,'#0D1A36']]);
  x.fillRect(0,0,W,H);
  /* piso de pedra azul do pátio (só dentro dos limites) */
  x.strokeStyle='rgba(70,110,180,.35)';x.lineWidth=3;
  for(let px=240;px<=1040;px+=64){x.beginPath();x.moveTo(px,76);x.lineTo(px,692);x.stroke();}
  for(let py=76;py<=692;py+=64){x.beginPath();x.moveTo(240,py);x.lineTo(1040,py);x.stroke();}
  speckle(x,rnd,420,['#1E3A6E','#0A152E','#2A4A86'],.25,5,[240,76,800,616]);
  /* pads coloridos menores das celas, sob spawn/porta */
  for(const c of PRISAO_GEO.celas){
    const px=c.spawn.x-70,py=c.spawn.y<360?84:H-84-118;
    x.fillStyle='rgba(0,0,0,.35)';srr(x,px+4,py+6,140,118,18);x.fill();
    x.fillStyle=c.col;srr(x,px,py,140,118,18);x.fill();
    x.lineWidth=5;x.strokeStyle='rgba(16,14,36,.55)';x.stroke();
    x.fillStyle='rgba(0,0,0,.20)';
    x.beginPath();x.arc(c.spawn.x,c.spawn.y,30,0,7);x.fill();}
  /* laterais: árvores + arame farpado */
  for(const side of[0,1]){const cx=side?W-84:84;
    for(let py=70;py<H;py+=118)tree(x,cx+(py%236?18:-14),py+52,.95,rnd);
    x.strokeStyle='rgba(190,220,255,.75)';x.lineWidth=2.4;
    const wx=side?1068:212;
    for(let py=26;py<H-10;py+=34){x.beginPath();
      x.ellipse(wx,py,17,21,0,0,7);x.stroke();}}
  vignette(x,.3);};

MODES.push(
{ id:'prisao',name:'FUGA DA PRISÃO',time:90,noExtras:true,
  controls:'Joystick anda • botão = DASH pra derrubar a chave de quem carrega!',
  objective:'Uma chave só pra todos! Coloque 2 chaves na sua porta pra escapar!',
  desc:'Só existe UMA chave dourada no labirinto — e todo mundo quer ela! Pegue a chave, leve até a SUA porta no canto e coloque nela: precisa de DUAS chaves na sua porta pra escapar. Depositou uma? Outra chave surge no mapa e a disputa recomeça! Quem carrega não é intocável: DASH nele derruba a chave no chão pra disputar! Guarda robô patrulha o mapa todo, persegue quem entra na lanterna e encostando manda pra cela e derruba a chave; laser ligado atordoa, empurra E derruba a chave. Primeiro a fechar 2/2 vence!',
  init(){const list=participants();
    this.ms={phase:1,key:null,carrier:null,guards:[],lasers:PRISAO_GEO.lasers,
      stats:{fugas:0,pegos:0,laser:0,roubos:0}};
    /* cela pela cor do herói: pareamento ganancioso pelo matiz mais
       perto (amarela/azul/vermelha/verde); com menos de 4, as celas
       livres ficam vazias, sem chave */
    const pares=[];
    list.forEach(e=>{const h=prisaoHue(COLORS[e.avatar.color]||'#FF4F85');
      PRISAO_GEO.celas.forEach((c,ci)=>{
        let dh=Math.abs(h-prisaoHue(c.col));dh=Math.min(dh,360-dh);
        pares.push({e,ci,dh});});});
    pares.sort((a,b)=>a.dh-b.dh);
    const celaUsada=new Set(),jogadorPronto=new Set();
    for(const p of pares){
      if(celaUsada.has(p.ci)||jogadorPronto.has(p.e))continue;
      celaUsada.add(p.ci);jogadorPronto.add(p.e);
      p.e.prisaoCela=PRISAO_GEO.celas[p.ci];}
    list.forEach(e=>{const c=e.prisaoCela;
      e.prisaoEscapes=0;e.prisaoKey=false;e.prisaoCaught=0;
      e.prisaoLaserCd=0;e.prisaoPath=null;e.prisaoGoal='';e.prisaoKeyGraceT=0;
      e.prisaoStuckT=0;e.prisaoSideT=0;e.prisaoSideX=0;e.prisaoSideY=0;
      e.r=17; /* personagens menores no labirinto, como na referência */
      e.x=c.spawn.x;e.y=c.spawn.y;e.vx=e.vy=0;
      e.face=c.spawn.x<W/2?1:-1;e.invuln=1;});
    /* A chave única nasce no centro do labirinto: disputa justa */
    const centro=prisaoNode(17);
    this.ms.key={x:centro.x,y:centro.y,state:'ground',
      phase:rand(0,6.28),lockT:0,lockFor:null};
    /* guardas robôs patrulhando pelos corredores (grafo), com cone
       de lanterna; encostar manda pra cela — cone sozinho não pega */
    /* patrulha em serpente por TODAS as fileiras de corredores
       (antes: só alvos de canto pelo caminho mais curto = centro
       camperado). Dois guardas na mesma rota, sentidos opostos e
       defasados, cobrem o mapa inteiro ao longo do tempo. */
    /* alvos só em nós ligados do grafo (cantos 0/6/28/34 são
       isolados — era por isso que a patrulha antiga camperava no
       centro: BFS pros cantos falhava e o guarda ficava no nó
       mais perto). Rota perimetral + centro, sentidos opostos. */
    const rota=[1,6,25,31,27,20,17,24,3,5,15,28,30,9,13,19];
    const mkGuard=(startIdx,dir,ang)=>{const s=prisaoNode(rota[startIdx]);
      return{x:s.x,y:s.y,vx:0,vy:0,r:20,ang,rota,ti:startIdx,dir,
        path:null,idx:0,pauseT:0,phase:rand(0,6.28),
        state:'patrulha',alvo:null,ultimoVisto:null,perdeuT:0,replanT:0,ignoraId:null,ignoraT:0};};
    this.ms.guards=[mkGuard(0,1,0),mkGuard(5,-1,Math.PI)];
    announce('🔑 FUGA DA PRISÃO!',
      'Uma chave só! Coloque 2 na sua porta pra escapar!','#FFCA45');},
  /* nova chave única longe da porta de quem depositou e longe
     dos jogadores (nó de corredor sem beco) */
  spawnKey(longeDeCela){const k=this.ms.key;
    const pool=PRISAO_NODES.filter(n=>!PRISAO_CORNERS.has(n.id)&&
      (PRISAO_ADJ.get(n.id)||[]).length>=2&&
      (!longeDeCela||prisaoBfsDist(longeDeCela.outId,n.id)>=5));
    const longe=pool.filter(n=>participants().every(e=>
      dist(e.x,e.y,n.x,n.y)>190));
    const alvo=pick(longe.length?longe:pool.length?pool:[prisaoNode(17)]);
    k.x=alvo.x;k.y=alvo.y;k.state='ground';k.lockT=0;k.lockFor=null;
    this.ms.carrier=null;
    floater(k.x,k.y-56,'🔑 CHAVE NO MAPA!','#FFCA45');
    burst(k.x,k.y,'#FFCA45',22,320);},
  /* derruba a chave onde o portador está (guarda/ombrada/laser);
     quem derrubou fica um instante sem poder repegar */
  dropKey(e,lockSeg){const k=this.ms.key;
    if(!e.prisaoKey)return;
    e.prisaoKey=false;this.ms.carrier=null;
    k.state='ground';k.x=e.x;k.y=e.y;
    k.lockT=lockSeg||.5;k.lockFor=e;
    e.prisaoPath=null;e.prisaoGoal='';},
  /* colocou a chave na PRÓPRIA porta: 1/2 surge outra chave e a
     disputa recomeça; 2/2 escapa e vence (endCheck) */
  deposit(e){const c=e.prisaoCela;
    e.prisaoEscapes++;e.prisaoKey=false;this.ms.carrier=null;
    this.ms.stats.fugas++;
    e.squash=-.3;burst(c.gate.x,c.gate.y,c.col,34,400);
    burst(e.x,e.y,'#FFCA45',20,320);
    Sound.register();Sound.gold();Sound.cheer();
    if(!e.isHost)sendTo(e.id,{k:'vib',ms:[90,50,90,50,220]});
    e.invuln=Math.max(e.invuln,.9);
    e.prisaoPath=null;e.prisaoGoal='';
    if(e.prisaoEscapes>=2){
      floater(e.x,e.y-70,'🏃 ESCAPOU! 2/2',c.col);
      announce('🏃 '+e.name+' ESCAPOU!','Duas chaves na porta!',c.col);}
    else{
      floater(c.gate.x,c.gate.y+(c.gate.y<H/2?64:-64),
        '🔑 1/2 NA PORTA!',c.col);
      this.spawnKey(c);}},
  /* DASH de volta (Arthur, 30/12/2026): quem carrega a chave não
     é intocável. Recarga 1,6s (sem spam), impulso 470 por 0,18s;
     acertar o portador derruba a chave no chão, disputável.
     Proteção breve: 0,7s após pegar a chave o dash não derruba
     (dá tempo de sair do bolo), e quem derrubou fica 0,9s sem
     poder repegar (lockFor do dropKey). */
  onDash(e){if(e.dashCd>0)return true;
    e.dashCd=1.6;e.dashT=.18;
    let dx=e.input.x,dy=e.input.y;const d=Math.hypot(dx,dy);
    if(d<.15){dx=e.face;dy=0;}else{dx/=d;dy/=d;}
    e.vx+=dx*470;e.vy+=dy*470;e.squash=-.18;Sound.dash();
    burst(e.x-dx*20,e.y-dy*20,'rgba(255,243,214,.9)',6,120);
    return true;},
  onHit(victim,attacker){if(!victim.prisaoKey)return;
    if((victim.prisaoKeyGraceT||0)>0){
      floater(victim.x,victim.y-64,'🔑 SEGUROU A CHAVE!','#FFCA45');return;}
    this.dropKey(victim,.9);this.ms.stats.roubos++;
    victim.stun=Math.max(victim.stun,.4);victim.squash=.42;
    floater(victim.x,victim.y-64,'💥 DERRUBOU A CHAVE!','#FFCA45');
    burst(victim.x,victim.y,'#FFCA45',18,320);Sound.gold();
    if(attacker&&!attacker.isHost)
      sendTo(attacker.id,{k:'vib',ms:60});},
  caught(e,g){const c=e.prisaoCela;
    e.prisaoCaught++;this.ms.stats.pegos++;
    this.dropKey(e,.8); /* chave cai onde foi pego */
    burst(e.x,e.y,'#35C4FF',24,340);burst(e.x,e.y,'#FF4757',14,260);
    Sound.alarm();Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+4);
    floater(e.x,e.y-64,'🚨 PEGO! VOLTA PRA CELA','#FF8FA3');
    if(!e.isHost)sendTo(e.id,{k:'vib',ms:[170,60,170]});
    e.x=c.spawn.x;e.y=c.spawn.y;e.vx=e.vy=0;
    e.stun=Math.max(e.stun,.55);e.squash=.45;e.invuln=1.6;
    e.prisaoPath=null;e.prisaoGoal='';
    if(g){g.state='patrulha';g.alvo=null;g.ultimoVisto=null;g.path=null;g.pauseT=2;
      g.ignoraId=e.id;g.ignoraT=4;g.ti=(g.ti+g.dir*4+g.rota.length)%g.rota.length;} /* sem camperar depois de pegar */},
  update(dt){const ms=this.ms;
    const ph=phaseCheck(ms,'Os guardas ficaram mais rápidos!');
    /* bots: o despachante geral não conhece este modo, então o
       botThink roda daqui de dentro (integração localizada) */
    for(const e of participants())if(e.isBot)this.botThink(e,dt);
    stepPhysics(dt,{bounds:'rect',speed:340,
      marginL:PRISAO_GEO.bounds.l,marginR:PRISAO_GEO.bounds.r,
      marginT:PRISAO_GEO.bounds.t,marginB:PRISAO_GEO.bounds.b});
    for(const e of aliveList()){prisaoCollide(e);
      e.prisaoLaserCd=Math.max(0,(e.prisaoLaserCd||0)-dt);
      e.prisaoKeyGraceT=Math.max(0,(e.prisaoKeyGraceT||0)-dt);}
    if(ms.key.lockT>0)ms.key.lockT-=dt;
    /* guardas: patrulha o mapa todo + persegue quem vê.
       Visão honesta: cone da lanterna (145px, ±24°) ou bem perto
       (62px), sempre com linha livre de parede. Perdeu de vista:
       vai até o último lugar visto por 1,6s e volta a patrulhar. */
    const gVel=118+(ph-1)*8, gChaseVel=130+(ph-1)*8;
    const veJogador=(g,e)=>{
      if(!e.alive||e.ghost||e.invuln>0)return false;
      if(g.ignoraT>0&&g.ignoraId===e.id)return false;
      const c=e.prisaoCela,r=c&&c.inRect;
      if(r&&e.x>r.x&&e.x<r.x+r.w&&e.y>r.y&&e.y<r.y+r.h)return false;
      const d=dist(g.x,g.y,e.x,e.y);
      if(d>145)return false;
      if(d>=62){let da=Math.atan2(e.y-g.y,e.x-g.x)-g.ang;
        da=((da%(Math.PI*2))+Math.PI*3)%(Math.PI*2)-Math.PI;
        if(Math.abs(da)>.42)return false;}
      return prisaoSegClear(g.x,g.y,e.x,e.y,2);};
    for(const g of ms.guards){
      g.ignoraT=Math.max(0,(g.ignoraT||0)-dt);
      const vistos=aliveList().filter(e=>veJogador(g,e))
        .sort((a,b)=>dist(g.x,g.y,a.x,a.y)-dist(g.x,g.y,b.x,b.y));
      if(vistos.length){
        if(g.state!=='persegue'||g.alvo!==vistos[0])
          floater(g.x,g.y-58,'🚨 TE VI!','#FF8FA3');
        g.state='persegue';g.alvo=vistos[0];
        g.ultimoVisto={x:vistos[0].x,y:vistos[0].y};g.perdeuT=0;
      }else if(g.state==='persegue'){
        g.perdeuT+=dt;
        if(g.perdeuT>1.6){g.state='patrulha';g.alvo=null;
          g.ultimoVisto=null;g.path=null;}
      }
      if(g.pauseT>0){g.pauseT-=dt;continue;}
      let destino=null,vel=gVel;
      if(g.state==='persegue'&&g.ultimoVisto){
        destino=g.ultimoVisto;vel=gChaseVel;
        if(!vistos.length&&dist(g.x,g.y,destino.x,destino.y)<18){
          g.state='patrulha';g.alvo=null;g.ultimoVisto=null;g.path=null;destino=null;}
      }
      if(destino&&prisaoSegClear(g.x,g.y,destino.x,destino.y,16)){
        g.path=null;
        const dx=destino.x-g.x,dy=destino.y-g.y,d=Math.hypot(dx,dy)||1;
        const alvoAng=Math.atan2(dy,dx);
        let da=((alvoAng-g.ang)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;
        g.ang+=da*Math.min(1,dt*7);
        g.x+=dx/d*vel*dt;g.y+=dy/d*vel*dt;
      }else{
        g.replanT-=dt;
        if(destino&&g.replanT<=0){g.path=null;g.replanT=.35;}
        if(!g.path||g.idx>=g.path.length){
          const from=prisaoNearestNode(g.x,g.y).id;
          let to;
          if(destino)to=prisaoNearestNode(destino.x,destino.y).id;
          else{g.ti=(g.ti+g.dir+g.rota.length)%g.rota.length;
            to=g.rota[g.ti];}
          const ids=prisaoBfs(from,to)||[from];
          g.path=ids.map(id=>{const n=prisaoNode(id);return{x:n.x,y:n.y};});
          if(destino)g.path.push({x:destino.x,y:destino.y});
          g.idx=g.path.length>1?1:0;}
        const wp=g.path[g.idx];
        if(wp){
          const dx=wp.x-g.x,dy=wp.y-g.y,d=Math.hypot(dx,dy);
          if(d<10)g.idx++;
          else{const alvoAng=Math.atan2(dy,dx);
            let da=((alvoAng-g.ang)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;
            g.ang+=da*Math.min(1,dt*6);
            g.x+=dx/d*vel*dt;g.y+=dy/d*vel*dt;}}}
      /* robô colide como jogador (raio menor, 14): mesmo se a
         perseguição/atalho mirar torto, não atravessa parede */
      const gr=g.r;g.r=14;g.vx=g.vy=0;prisaoCollide(g);g.r=gr;}
    /* lasers: encostar ligado atordoa e empurra pra longe da linha */
    for(const e of aliveList()){
      if(e.prisaoLaserCd>0)continue;
      for(const l of ms.lasers){
        if(prisaoLaserState(l,Host.elapsed)!=='ligado')continue;
        if(Math.abs(e.y-l.y)<16&&Math.abs(e.x-l.x)<38){
          e.prisaoLaserCd=1.1;e.stun=Math.max(e.stun,.75);
          if(e.prisaoKey){this.dropKey(e,.7);
            floater(e.x,e.y-86,'🔑 A CHAVE CAIU!','#FFCA45');}
          const lado=e.y>=l.y?1:-1;
          e.vy=lado*440;e.vx*=.3;e.squash=.42;ms.stats.laser++;
          burst(e.x,e.y,'#FF4757',18,320);Sound.beep(false);
          floater(e.x,e.y-58,'⚡ LASER!','#FF8FA3');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:110});
          break;}}}
    /* pegar A chave única (qualquer um) / colocar na própria porta */
    for(const e of aliveList()){
      const c=e.prisaoCela,k=ms.key;if(!c)continue;
      if(!e.prisaoKey&&k.state==='ground'&&e.stun<=0&&
          !(k.lockT>0&&k.lockFor===e)&&
          dist(e.x,e.y,k.x,k.y)<46){
        e.prisaoKey=true;k.state='carried';ms.carrier=e;e.squash=-.22;e.prisaoKeyGraceT=.7;
        burst(k.x,k.y,'#FFCA45',22,320);Sound.gold();
        floater(e.x,e.y-62,'🔑 PEGOU A CHAVE!',c.col);
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:70});
        e.prisaoPath=null;e.prisaoGoal='';
        for(const o of participants()){o.prisaoPath=null;o.prisaoGoal='';}}
      if(e.prisaoKey&&dist(e.x,e.y,c.gate.x,c.gate.y)<56)this.deposit(e);}
    /* guarda encostou = volta pra cela (dentro da cela está seguro) */
    for(const e of aliveList()){
      if(e.invuln>0)continue;
      const c=e.prisaoCela,r=c&&c.inRect;
      if(r&&e.x>r.x&&e.x<r.x+r.w&&e.y>r.y&&e.y<r.y+r.h)continue;
      for(const g of ms.guards)
        if(!(g.ignoraT>0&&g.ignoraId===e.id)&&
           dist(e.x,e.y,g.x,g.y)<32){this.caught(e,g);break;}}
    participants().forEach(e=>e.metric=this.metric(e));},
  endCheck(){return participants().some(e=>(e.prisaoEscapes||0)>=2);},
  /* tempo esgotado: mais chaves na porta vence; desempate por
     estar com a chave (e perto da própria porta), depois perto
     da chave / da própria porta */
  metric(e){const c=e.prisaoCela;if(!c)return 0;
    const k=this.ms?this.ms.key:null;
    const meuNo=prisaoNearestNode(e.x,e.y).id;
    let prog=0;
    if(e.prisaoKey)prog=400+Math.max(0,220-prisaoBfsDist(meuNo,c.outId)*30)
      +Math.max(0,60-dist(e.x,e.y,c.gate.x,c.gate.y)/4);
    else if(k&&k.state==='ground'){
      const kNo=prisaoNearestNode(k.x,k.y).id;
      prog=Math.max(0,140-prisaoBfsDist(meuNo,kNo)*22)
        +Math.max(0,20-dist(e.x,e.y,c.gate.x,c.gate.y)/28);}
    else if(k&&k.state==='carried')
      prog=Math.max(0,20-dist(e.x,e.y,c.gate.x,c.gate.y)/28);
    return (e.prisaoEscapes||0)*1000+prog;},
  detail(e){const c=e.prisaoCela;
    return (e.prisaoEscapes||0)+'/2 chaves na porta '+(c?c.nome:'?')+
      (e.prisaoKey?' • 🔑 com A chave!':'')+
      ((e.prisaoCaught||0)?' • pego '+e.prisaoCaught+'x':'');},
  padSub(e){const c=e.prisaoCela;
    if(e.stun>0)return '⚡ ATORDOADO! Levanta e corre!';
    if(e.prisaoKey)return '🔑 LEVA PRA SUA PORTA '+(c?c.nome.toUpperCase():'')+
      '! ('+(e.prisaoEscapes||0)+'/2)';
    const car=this.ms&&this.ms.carrier;
    if(car&&car!==e)return '💥 '+(car.name||'Rival')+
      ' tá com A chave! DASH nele pra derrubar! ('+(e.prisaoEscapes||0)+'/2)';
    return 'pegue A chave 🔑 e coloque na sua porta '+
      (c?c.nome:'')+' ('+(e.prisaoEscapes||0)+'/2)';},
  /* bot navega pelo grafo disputando A chave única: busca a chave
     no chão, carrega pra própria porta, intercepta/rouba do
     portador rival (ombrada de perto), espera laser e foge de
     guarda (e de rival colado quando está carregando) */
  botThink(b,dt){const ms=this.ms,c=b.prisaoCela;
    if(!c||b.stun>0||!b.alive||b.ghost){b.input={x:0,y:0};return;}
    const k=ms.key,car=ms.carrier;
    /* roubo: portador rival perto = ombrada nele */
    if(!b.prisaoKey&&car&&car!==b&&b.dashCd<=0&&
        dist(b.x,b.y,car.x,car.y)<92&&
        prisaoSegClear(b.x,b.y,car.x,car.y,10)){
      const dx=car.x-b.x,dy=car.y-b.y,d=Math.hypot(dx,dy)||1;
      b.input={x:dx/d,y:dy/d};tryDash(b);return;}
    const final=b.prisaoKey?{x:c.gate.x,y:c.gate.y}
      :k.state==='ground'?{x:k.x,y:k.y}
      :car&&car!==b?{x:car.x,y:car.y}:{x:c.out.x,y:c.out.y};
    const goalKey=b.prisaoKey?'gate'
      :k.state==='ground'?'key'+Math.round(k.x)+','+Math.round(k.y)
      :'hunt'+(car?car.id:'')+Math.round(final.x/80)+','+Math.round(final.y/80);
    /* dentro de QUALQUER cela (fugiu pra cela alheia?): sai pelo
       portão dela antes de seguir o grafo */
    const celaAtual=PRISAO_GEO.celas.find(o=>
      b.x>o.inRect.x&&b.x<o.inRect.x+o.inRect.w&&
      b.y>o.inRect.y&&b.y<o.inRect.y+o.inRect.h);
    const dentro=celaAtual===c;
    b.prisaoReplanCd=Math.max(0,(b.prisaoReplanCd||0)-dt);
    if(!b.prisaoPath||b.prisaoGoal!==goalKey){
      b.prisaoGoal=goalKey;
      const alvoNo=b.prisaoKey?c.outId:prisaoNearestNode(final.x,final.y).id;
      let pts=[];
      if(celaAtual&&!(dentro&&b.prisaoKey)){
        pts=[{x:celaAtual.open.x,y:celaAtual.open.y},
             {x:celaAtual.out.x,y:celaAtual.out.y}];
        const ids=prisaoBfs(celaAtual.outId,alvoNo)||[];
        pts=pts.concat(ids.slice(1).map(id=>{const n=prisaoNode(id);
          return{x:n.x,y:n.y};}));
      }else if(dentro&&b.prisaoKey){
        pts=[{x:c.gate.x,y:c.gate.y}];
      }else{
        const ids=prisaoBfs(prisaoNearestNode(b.x,b.y).id,alvoNo)||[];
        pts=ids.map(id=>{const n=prisaoNode(id);return{x:n.x,y:n.y};});
        /* primeiro nó atrás de parede ou já alcançado: pula */
        while(pts.length>1&&(dist(b.x,b.y,pts[0].x,pts[0].y)<36||
            prisaoSegClear(b.x,b.y,pts[1].x,pts[1].y,20)))pts.shift();}
      if(b.prisaoKey&&!dentro)pts.push({x:c.open.x,y:c.open.y});
      if(dist(pts.length?pts[pts.length-1].x:b.x,
              pts.length?pts[pts.length-1].y:b.y,final.x,final.y)>10)
        pts.push({x:final.x,y:final.y});
      b.prisaoPath=pts;b.prisaoIdx=0;}
    let wp=b.prisaoPath[b.prisaoIdx];
    while(wp&&dist(b.x,b.y,wp.x,wp.y)<(wp===final?16:30)){
      b.prisaoIdx++;wp=b.prisaoPath[b.prisaoIdx];}
    if(!wp){b.prisaoPath=null;b.input={x:0,y:0};return;}
    /* atalho só pro ponto final (chave/portão) com visão livre:
       cortar corredor pelo meio joga o bot pro lado errado da
       parede quando guarda/laser desvia ele do caminho */
    const prox=b.prisaoPath[b.prisaoIdx+1];
    if(prox&&b.prisaoIdx+1===b.prisaoPath.length-1&&
        prisaoSegClear(b.x,b.y,prox.x,prox.y,22)){
      b.prisaoIdx++;wp=prox;}
    /* waypoint ficou atrás de parede (empurrão/desvio)? replana */
    if(dist(b.x,b.y,wp.x,wp.y)>54&&b.prisaoReplanCd<=0&&
        !prisaoSegClear(b.x,b.y,wp.x,wp.y,6)){
      b.prisaoPath=null;b.prisaoGoal='';b.prisaoReplanCd=1.2;
      b.input={x:0,y:0};return;}
    let dx=wp.x-b.x,dy=wp.y-b.y;const d=Math.hypot(dx,dy)||1;
    dx/=d;dy/=d;
    let ax=dx,ay=dy,mag=.94;
    /* espera o laser desligar (se não tiver guarda colado) */
    const guardaPerto=ms.guards.some(g=>dist(b.x,b.y,g.x,g.y)<135);
    if(!guardaPerto)for(const l of ms.lasers){
      const st=prisaoLaserState(l,Host.elapsed);
      if(st==='desligado')continue;
      const cruza=(b.y-l.y)*(wp.y-l.y)<0&&Math.abs(b.x-l.x)<58;
      if(cruza&&Math.abs(b.y-l.y)<86&&Math.abs(b.y-l.y)>20){
        b.input={x:0,y:0};return;}}
    /* carregando: foge de rival colado que quer roubar */
    if(b.prisaoKey)for(const o of aliveList()){
      if(o===b)continue;
      const od=dist(b.x,b.y,o.x,o.y);
      if(od<120&&od>1){const w=(1-od/120)*1.7;
        ax+=(b.x-o.x)/od*w;ay+=(b.y-o.y)/od*w;}}
    /* foge de guarda próximo: repulsão + ombrada de fuga */
    for(const g of ms.guards){
      const gd=dist(b.x,b.y,g.x,g.y);
      if(gd<190&&gd>1){const w=(1-gd/190)*2.6;
        ax+=(b.x-g.x)/gd*w;ay+=(b.y-g.y)/gd*w;
        if(gd<118&&b.dashCd<=0&&Math.random()<dt*3.6){
          b.input={x:(b.x-g.x)/gd,y:(b.y-g.y)/gd};tryDash(b);return;}}}
    /* anti-travamento: empurrou parede e não saiu? contorna e replana */
    if(Math.hypot(b.vx,b.vy)<45&&dist(b.x,b.y,final.x,final.y)>74)
      b.prisaoStuckT=(b.prisaoStuckT||0)+dt;
    else b.prisaoStuckT=0;
    if(b.prisaoStuckT>.9){b.prisaoStuckT=0;b.prisaoSideT=.45;
      const lado=b.phase>3.14?1:-1;
      b.prisaoSideX=-dy*lado;b.prisaoSideY=dx*lado;b.prisaoPath=null;}
    if((b.prisaoSideT||0)>0){b.prisaoSideT-=dt;
      ax=b.prisaoSideX;ay=b.prisaoSideY;mag=1;}
    const al=Math.hypot(ax,ay)||1;
    const want={x:ax/al*mag,y:ay/al*mag};
    b.input={x:lerp(b.input.x,want.x,Math.min(1,dt*8.5)),
             y:lerp(b.input.y,want.y,Math.min(1,dt*8.5))};},
  draw(){const ms=this.ms,t=Host.elapsed,ink='#100E24';
    drawScene('prisao');
    for(const c of PRISAO_GEO.celas){
      const dono=participants().find(e=>e.prisaoCela===c);
      if(!dono)continue;
      const camada=prisaoMatiz(c,COLORS[dono.avatar.color]||c.col);
      if(camada)actx.drawImage(camada,0,0);}
    /* anel da cor da cela sob cada herói (identidade no labirinto) */
    for(const e of aliveList()){const c=e.prisaoCela;if(!c)continue;
      const corE=COLORS[e.avatar.color]||c.col;
      actx.strokeStyle=corE;actx.globalAlpha=.85;actx.lineWidth=4;
      actx.beginPath();actx.ellipse(e.x,e.y+19,27,11,0,0,7);actx.stroke();
      actx.globalAlpha=1;
      if(e.prisaoKey){ /* saída alvo pulsando */
        actx.strokeStyle=corE;actx.lineWidth=4.5;
        actx.setLineDash([10,8]);actx.lineDashOffset=-t*46;
        actx.beginPath();actx.arc(c.gate.x,c.gate.y,
          52+Math.sin(t*6)*4,0,7);actx.stroke();actx.setLineDash([]);}}
    /* A chave única no chão: dourada/neutra, grande (68px) */
    {const k=ms.key;
     if(k.state==='ground'){
      const bobY=Math.sin(t*3.4+k.phase)*3;
      actx.drawImage(glowSprite('rgba(255,202,69,.55)'),
        k.x-58,k.y-38+bobY,116,76);
      actx.strokeStyle='#FFE98A';actx.lineWidth=4;
      actx.globalAlpha=.7+.3*Math.sin(t*5+k.phase);
      actx.beginPath();actx.ellipse(k.x,k.y+16,34+Math.sin(t*5+k.phase)*3,
        12,0,0,7);actx.stroke();actx.globalAlpha=1;
      if(!drawAssetObj('cenas/prisao/objetos/chave.png',
          k.x,k.y+bobY,62,29,0)){
        actx.fillStyle='#FFCA45';actx.strokeStyle=ink;actx.lineWidth=3;
        actx.beginPath();actx.arc(k.x-16,k.y+bobY,12,0,7);actx.fill();actx.stroke();
        actx.fillRect(k.x-6,k.y-5+bobY,36,10);actx.strokeRect(k.x-6,k.y-5+bobY,36,10);}}}
    const fundoPrisao=assetImg('cenas/prisao/fundo.webp');
    if(!fundoPrisao){ /* grades circulares rentes ao chão das salas */
    for(const v of PRISAO_GEO.vents){
      const cela=PRISAO_GEO.celas[v.ci];
      const dono=participants().find(e=>e.prisaoCela===cela);
      const corV=dono?(COLORS[dono.avatar.color]||cela.col):cela.col;
      const spr=tintedAsset('cenas/prisao/objetos/ventoinha.png',corV);
      actx.save();actx.translate(v.x,v.y);actx.globalAlpha=.92;
      if(spr)actx.drawImage(spr,-29,-29,58,58);
      actx.restore();}
    /* paredes: sprite de metal repetido sobre a caixa de colisão */
    const paredeImg=assetImg('cenas/prisao/objetos/parede.png');
    for(const r of PRISAO_WALLS){
      actx.fillStyle='rgba(4,8,24,.42)';
      actx.fillRect(r.x+2,r.y+5,r.w,r.h);
      if(paredeImg){
        /* textura em painéis repetidos a cada ~34px, sem esticar:
           rebites e emendas na mesma escala da referência */
        const horiz=r.w>=r.h,len=horiz?r.w:r.h,th=(horiz?r.h:r.w)+4;
        const n=Math.max(1,Math.round(len/34)),seg=len/n;
        for(let i=0;i<n;i++){
          actx.save();
          if(horiz)actx.translate(r.x+seg*(i+.5),r.y+r.h/2);
          else{actx.translate(r.x+r.w/2,r.y+seg*(i+.5));actx.rotate(Math.PI/2);}
          actx.drawImage(paredeImg,-seg/2-1,-th/2,seg+2,th);
          actx.restore();}}
      else{actx.fillStyle='#9AA7BD';actx.fillRect(r.x,r.y,r.w,r.h);
        actx.lineWidth=3;actx.strokeStyle='#3A4358';
        actx.strokeRect(r.x,r.y,r.w,r.h);}}
    /* saídas dos cantos no estilo da referência: baia inteira da
       cela (168x128) com arco + chevrons na cor exata do dono,
       painel no meio e tiles de chave; embaixo gira 180° pra
       apontar pra fora. Base transparente: o piso da arena
       aparece em volta, sem retângulo colado. */
    for(const c of PRISAO_GEO.celas){
      const dono=participants().find(e=>e.prisaoCela===c);
      const prog=dono?(dono.prisaoEscapes||0):0;
      const corSaida=dono?(COLORS[dono.avatar.color]||c.col):c.col;
      const base=assetImg('cenas/prisao/objetos/saida-base.png');
      const camada=prisaoSaidaCor(corSaida);
      if(base&&camada){
        const r=c.inRect,baixo=c.gate.y>H/2;
        actx.save();
        if(!dono)actx.globalAlpha=.72; /* cela vazia: saída apagada */
        actx.translate(r.x+r.w/2,r.y+r.h/2);
        if(baixo)actx.rotate(Math.PI);
        actx.drawImage(base,-88,-68,176,136);
        actx.drawImage(camada,-88,-68,176,136);
        actx.restore();}
      else{ /* reserva se as imagens da saída faltarem */
        const spr=tintedAsset('cenas/prisao/objetos/portao.png',corSaida);
        if(spr)actx.drawImage(spr,c.gate.x-64,c.gate.y-29,128,58);
        else{actx.fillStyle=corSaida;
          actx.fillRect(c.gate.x-64,c.gate.y-10,28,20);
          actx.fillRect(c.gate.x+36,c.gate.y-10,28,20);}}
      for(let i=0;i<2;i++){ /* fechadurinha acende ao depositar */
        const lx=c.gate.x+(i?38:-38),ly=c.gate.y,acesa=prog>i;
        actx.save();actx.translate(lx,ly);
        actx.strokeStyle=ink;actx.lineWidth=2.4;
        actx.beginPath();actx.arc(0,-4,5,Math.PI,0);actx.stroke();
        actx.fillStyle=acesa?'#FFCA45':'#2A3350';
        actx.beginPath();actx.roundRect(-8,-4,16,14,3);
        actx.fill();actx.stroke();
        actx.fillStyle=acesa?ink:'#8FA3C8';
        actx.beginPath();actx.arc(0,2,2.6,0,7);actx.fill();
        actx.fillRect(-1.2,2,2.4,4.5);actx.restore();}
}
    } /* fim do desenho de reserva sem fundo pintado */
    /* chave depositada encaixada na silhueta do chao (posicao
       ajustada pelo Arthur no widget, 31/12/2026) */
    for(const c of PRISAO_GEO.celas){
      const dono=participants().find(e=>e.prisaoCela===c);
      const prog=dono?(dono.prisaoEscapes||0):0;
      const baixo=c.gate.y>H/2;
      for(let i=0;i<2;i++){
        if(prog<=i)continue;
        const lx=c.gate.x+(i?64:-64);
        const ly=c.gate.y+(baixo?-21:21);
        const ang=(i?125:132)+(baixo?180:0);
        drawAssetObj('cenas/prisao/objetos/chave.png',
          lx,ly,44,21,ang*Math.PI/180);}}
    /* lasers horizontais (efeito): emissores + feixe por estado */
    for(const l of ms.lasers){
      const st=prisaoLaserState(l,t);
      actx.fillStyle='#23283D';actx.strokeStyle=ink;actx.lineWidth=2.5;
      for(const ex of[l.x-38,l.x+38]){
        actx.beginPath();actx.roundRect(ex-8,l.y-10,16,20,4);
        actx.fill();actx.stroke();
        actx.fillStyle=st==='desligado'?'#5A6478':'#FF2D46';
        actx.beginPath();actx.arc(ex,l.y,4,0,7);actx.fill();
        actx.fillStyle='#23283D';}
      if(st==='desligado')continue;
      const aviso=st==='aviso';
      if(aviso&&Math.floor(t*9)%2===0)continue;
      actx.save();actx.lineCap='round';
      actx.strokeStyle=aviso?'rgba(255,45,70,.45)':'rgba(255,45,70,.34)';
      actx.lineWidth=aviso?8:18;
      actx.beginPath();actx.moveTo(l.x-34,l.y);actx.lineTo(l.x+34,l.y);
      actx.stroke();
      actx.strokeStyle=aviso?'rgba(255,170,60,.85)':'#FF8A00';
      actx.lineWidth=aviso?4:10;
      actx.beginPath();actx.moveTo(l.x-34,l.y);actx.lineTo(l.x+34,l.y);
      actx.stroke();
      if(!aviso){actx.strokeStyle='rgba(255,255,255,.92)';actx.lineWidth=2.2;
        actx.beginPath();actx.moveTo(l.x-34,l.y);actx.lineTo(l.x+34,l.y);
        actx.stroke();}
      actx.restore();}
    /* cones de lanterna dos guardas (efeito, sob os heróis) */
    for(const g of ms.guards){
      const fx=g.x+Math.cos(g.ang)*26,fy=g.y+Math.sin(g.ang)*26;
      const grad=actx.createRadialGradient(fx,fy,6,fx,fy,158);
      grad.addColorStop(0,g.state==='persegue'?'rgba(255,90,90,.5)':'rgba(255,230,150,.42)');
      grad.addColorStop(1,g.state==='persegue'?'rgba(255,60,60,0)':'rgba(255,210,90,0)');
      actx.fillStyle=grad;actx.beginPath();actx.moveTo(fx,fy);
      actx.arc(fx,fy,145,g.ang-.42,g.ang+.42);actx.closePath();actx.fill();}
    arenaGlow('rgba(90,140,255,.06)');},
  drawTop(){const ms=this.ms,t=Host.elapsed,ink='#100E24';
    /* guardas robôs por cima, virados pra direção da patrulha */
    for(const g of ms.guards){
      actx.fillStyle='rgba(4,8,24,.4)';
      actx.beginPath();actx.ellipse(g.x,g.y+17,23,8,0,0,7);actx.fill();
      if(!drawAssetObj('cenas/prisao/objetos/guarda.png',
          g.x,g.y,60,50,g.ang)){
        actx.save();actx.translate(g.x,g.y);actx.rotate(g.ang);
        actx.fillStyle='#2E7CD6';actx.strokeStyle=ink;actx.lineWidth=3.5;
        actx.beginPath();actx.arc(0,0,25,0,7);actx.fill();actx.stroke();
        actx.fillStyle='#FF4757';actx.beginPath();
        actx.arc(-7,0,7,0,7);actx.fill();
        actx.fillStyle='#FFE98A';actx.beginPath();
        actx.arc(24,0,8,0,7);actx.fill();actx.restore();}
      if(Math.floor(t*2.6+g.phase)%2===0){ /* giroflex piscando */
        actx.drawImage(glowSprite('rgba(255,45,70,.55)'),
          g.x-34,g.y-40,68,68);}}
    /* chave carregada sobre a cabeça + estrelinhas do atordoamento */
    for(const e of aliveList()){
      if(e.prisaoKey){
        const bobY=Math.sin(t*5+e.phase)*3;
        if(!drawAssetObj('cenas/prisao/objetos/chave.png',
            e.x,e.y-46+bobY,50,23,0)){
          actx.font='26px Fredoka';actx.textAlign='center';
          actx.fillText('🔑',e.x,e.y-44+bobY);}}
      if(e.stun>0){
        actx.save();actx.translate(e.x,e.y-58);
        for(let i=0;i<3;i++){const a=t*7+i*2.1;
          const sx=Math.cos(a)*24,sy=Math.sin(a)*8;
          actx.save();actx.translate(sx,sy);actx.rotate(a);
          actx.fillStyle='#FFCA45';actx.strokeStyle=ink;actx.lineWidth=1.8;
          actx.beginPath();actx.moveTo(0,-8);actx.lineTo(2.4,-2.4);
          actx.lineTo(8,0);actx.lineTo(2.4,2.4);actx.lineTo(0,8);
          actx.lineTo(-2.4,2.4);actx.lineTo(-8,0);actx.lineTo(-2.4,-2.4);
          actx.closePath();actx.fill();actx.stroke();actx.restore();}
        actx.restore();}}}}
);

