'use strict';
/* ============================================================
   HORA DA PIZZA (28/12/2026, referência Stickman Party):
   cozinha top-down, piso xadrez bege, 4 bancadas coloridas nos
   cantos com chef + balão de pedido (2 ingredientes), mesas de
   madeira centrais com os ingredientes, 3 fornos redondos com
   fogo (laterais + centro) e grama/árvores fora da cozinha.
   Ciclo: pegar ingrediente na mesa (encostar, mãos vazias, pega
   qualquer um) → entregar na SUA bancada (errado é recusado) →
   pizza crua aparece na bancada → pegar e levar a um forno
   livre → assar ~4s → pegar a pizza pronta e entregar na
   bancada = 1 ponto e novo pedido. Botão solta o item (mãos
   cheias não dão ombrada); ombrada de rival derruba o item no
   chão, onde qualquer um pode pegar (vale roubar pizza pronta!).
   Geometria casada com cenas/pizza/fundo.webp (conferida com
   montagem de marcadores): cenário, modo e bots leem daqui.
   ============================================================ */
const PIZZA_ING={
  queijo:{nome:'queijo',emoji:'🧀',cor:'#FFCA45'},
  tomate:{nome:'tomate',emoji:'🍅',cor:'#FF4757'},
  alface:{nome:'alface',emoji:'🥬',cor:'#2ED573'},
  presunto:{nome:'presunto',emoji:'🍖',cor:'#FF8FA3'}};
const PIZZA_GEO={
  /* cantos na ordem TL,TR,BL,BR; atribuição [0,3,1,2] = 2 jogadores
     em diagonal (igual galinhas). Cores fixas do canto, como na
     referência; a identidade do dono vai na plaquinha/balão. */
  /* medidas da auditoria (personagem 52px = 1,0): cozinha central
     704px = 55% da largura (x288-992, grama/árvores/pedras fora,
     vigas coloridas x254-288 e x992-1026), bancada 192x62, chef
     top-down 47x68, balão 104x54, mesa 130x83, forno 100px. */
  counters:[
    {rect:{x:356,y:134,w:192,h:62},cx:452,top:true,cor:'#FFCA45',
     chef:{x:452,y:100},balloon:{x:530,y:104},front:{x:452,y:232}},
    {rect:{x:732,y:134,w:192,h:62},cx:828,top:true,cor:'#00C2FF',
     chef:{x:828,y:100},balloon:{x:750,y:104},front:{x:828,y:232}},
    {rect:{x:356,y:524,w:192,h:62},cx:452,top:false,cor:'#FF4757',
     chef:{x:452,y:620},balloon:{x:530,y:616},front:{x:452,y:488}},
    {rect:{x:732,y:524,w:192,h:62},cx:828,top:false,cor:'#2ED573',
     chef:{x:828,y:620},balloon:{x:750,y:616},front:{x:828,y:488}}],
  assign:[0,3,1,2],
  /* zona do chef atrás da bancada (tapete): sólido pra ninguém
     ficar em cima do chef; corredores laterais continuam livres */
  chefZones:[{x:404,y:61,w:96,h:73},{x:780,y:61,w:96,h:73},
             {x:404,y:586,w:96,h:68},{x:780,y:586,w:96,h:68}],
  tables:[{x:399,y:319,w:130,h:83},{x:751,y:319,w:130,h:83}],
  /* estações sobre as bandejas das mesas do fundo */
  stations:{alface:{x:424,y:378},presunto:{x:505,y:342},
            queijo:{x:776,y:342},tomate:{x:856,y:378}},
  ovens:[{x:288,y:360,r:50},{x:640,y:360,r:50},{x:992,y:360,r:50}]};
function pizzaSpritePath(kind,ing){
  return 'cenas/pizza/objetos/'+(kind==='ing'?ing:
    kind==='raw'?'pizza-crua':'pizza-pronta')+'.png';}
/* item (ingrediente/pizza) como imagem; reserva: emoji/círculo */
function pizzaDrawItem(x,cx,cy,size,kind,ing){
  const img=assetImg(pizzaSpritePath(kind,ing));
  if(img){const h=size*img.naturalHeight/img.naturalWidth;
    x.drawImage(img,cx-size/2,cy-h/2,size,h);return;}
  if(kind==='ing'){x.font=Math.round(size*.92)+'px "Fredoka"';
    x.textAlign='center';x.textBaseline='middle';
    x.fillText(PIZZA_ING[ing].emoji,cx,cy+2);x.textBaseline='alphabetic';}
  else{x.beginPath();x.arc(cx,cy,size*.46,0,7);
    x.fillStyle=kind==='raw'?'#F2D49B':'#F5B921';x.fill();
    x.lineWidth=4;x.strokeStyle='#B46A28';x.stroke();
    x.fillStyle='#D93A4A';
    for(const[dx,dy]of[[-.18,-.12],[.16,-.18],[0,.08],[-.2,.18],[.2,.16]]){
      x.beginPath();x.arc(cx+dx*size,cy+dy*size,size*.09,0,7);x.fill();}}}
/* cenário de reserva (só se cenas/pizza/fundo.webp faltar) */
SCENES.pizza=function(x){const G=PIZZA_GEO,rnd=sr(1010);
  grassBase(x,rnd);
  for(const[tx,ty,s]of[[110,140,1.5],[92,330,1.35],[112,565,1.55],
      [1170,140,1.5],[1188,330,1.35],[1168,565,1.55]])tree(x,tx,ty,s,rnd);
  /* piso xadrez bege da cozinha central (55% da largura) */
  x.fillStyle='#F1D1B7';x.fillRect(288,0,704,H);
  x.fillStyle='#DEB99F';
  for(let i=0;i<16;i++)for(let j=0;j<16;j++)
    if((i+j)%2===0)x.fillRect(288+i*44,j*45,44,45);
  /* vigas coloridas laterais */
  x.fillStyle='#FFCA45';x.fillRect(254,0,34,360);
  x.fillStyle='#FF4757';x.fillRect(254,360,34,360);
  x.fillStyle='#00C2FF';x.fillRect(992,0,34,360);
  x.fillStyle='#2ED573';x.fillRect(992,360,34,360);
  /* bancadas + toldos listrados + tapete do chef */
  for(const c of G.counters){const r=c.rect;
    x.fillStyle='#9B7EDE';
    x.fillRect(c.cx-78,c.top?61:r.y+r.h,156,74);
    x.fillStyle='#B9A7E8';
    for(let i=0;i<6;i++)for(let j=0;j<3;j++)
      if((i+j)%2===0)x.fillRect(c.cx-78+i*26,
        (c.top?61:r.y+r.h)+j*25,26,25);
    for(let i=0;i<8;i++){x.fillStyle=i%2?'#FFFFFF':c.cor;
      x.fillRect(c.cx-108+i*27,c.top?50:H-38,27,38);}
    x.fillStyle=sgrad(x,0,r.y,0,r.y+r.h,[[0,'#C07F42'],[1,'#8A5A2B']]);
    srr(x,r.x,r.y,r.w,r.h,10);x.fill();
    x.lineWidth=5;x.strokeStyle=c.cor;srr(x,r.x,r.y,r.w,r.h,10);x.stroke();
    x.fillStyle='#E8C898';
    srr(x,c.cx-62,r.y+13,47,36,7);x.fill();
    srr(x,c.cx+15,r.y+13,47,36,7);x.fill();}
  /* mesas centrais */
  for(const t of G.tables){
    x.fillStyle=sgrad(x,0,t.y,0,t.y+t.h,[[0,'#B97838'],[1,'#8A5A2B']]);
    srr(x,t.x,t.y,t.w,t.h,10);x.fill();
    x.lineWidth=4;x.strokeStyle='#6E451F';srr(x,t.x,t.y,t.w,t.h,10);x.stroke();
    x.fillStyle='#E8C898';
    for(const s of Object.values(G.stations))
      if(s.x>t.x&&s.x<t.x+t.w&&s.y>t.y&&s.y<t.y+t.h){
        srr(x,s.x-17,s.y-14,34,28,5);x.fill();
        x.lineWidth=2.5;x.strokeStyle='#C9A86A';x.stroke();}}
  /* fornos redondos com fogo */
  for(const o of G.ovens){
    x.fillStyle='#C98F4E';srr(x,o.x-50,o.y-50,100,100,8);x.fill();
    x.fillStyle=sgrad(x,o.x,o.y-o.r,o.x,o.y+o.r,
      [[0,'#C9CFD8'],[1,'#8E97AD']]);
    x.beginPath();x.arc(o.x,o.y,o.r,0,7);x.fill();
    x.lineWidth=4;x.strokeStyle='#5A6478';x.stroke();
    x.fillStyle='#2A1A12';x.beginPath();
    x.arc(o.x,o.y+8,o.r*.58,Math.PI,0);x.lineTo(o.x+o.r*.58,o.y+30);
    x.lineTo(o.x-o.r*.58,o.y+30);x.closePath();x.fill();
    const fg=x.createRadialGradient(o.x,o.y+18,4,o.x,o.y+18,34);
    fg.addColorStop(0,'#FFE98A');fg.addColorStop(.55,'#FF9F1C');
    fg.addColorStop(1,'rgba(217,58,74,.15)');
    x.fillStyle=fg;x.beginPath();
    x.ellipse(o.x,o.y+16,26,18,0,0,7);x.fill();}
  vignette(x,.12);};

/* Fundo da pizza com a cor de cada canto trocada pela cor do dono,
   preservando o desenho/sombreamento original: só muda o matiz dos
   pixels coloridos do canto (viga, telhadinho, detalhes). */
let PIZZA_TINT_CACHE={key:'',canvas:null};
function pizzaTintedScene(donos){
  const fundo=assetImg('cenas/pizza/fundo.webp');
  if(!fundo)return null;
  const cores=PIZZA_GEO.counters.map((c,ci)=>{
    const d=donos[ci];return d?(COLORS[d.avatar.color]||c.cor):'#8E97AD';});
  const key=cores.join('|');
  if(PIZZA_TINT_CACHE.key===key)return PIZZA_TINT_CACHE.canvas;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const x=cv.getContext('2d');x.drawImage(fundo,0,0,W,H);
  const orig=x.getImageData(0,0,W,H),od=orig.data;
  const img=x.getImageData(0,0,W,H),d=img.data;
  const hsv=(r,g,b)=>{r/=255;g/=255;b/=255;
    const mx=Math.max(r,g,b),mn=Math.min(r,g,b),df=mx-mn;
    let h=0;if(df)h=mx===r?((g-b)/df+(g<b?6:0)):mx===g?(b-r)/df+2:(r-g)/df+4;
    return[h*60,mx?df/mx:0,mx];};
  const rgb=(h,s,v)=>{h=((h%360)+360)%360/60;
    const c=v*s,xx=c*(1-Math.abs(h%2-1)),m=v-c;
    const t=h<1?[c,xx,0]:h<2?[xx,c,0]:h<3?[0,c,xx]:h<4?[0,xx,c]:h<5?[xx,0,c]:[c,0,xx];
    return[(t[0]+m)*255,(t[1]+m)*255,(t[2]+m)*255];};
  PIZZA_GEO.counters.forEach((c,ci)=>{
    const n=parseInt(cores[ci].slice(1),16);
    const [hueNovo]=hsv(n>>16&255,n>>8&255,n&255);
    const zonas=[
      {x:c.cx-80,y:c.top?70:570,w:160,h:88,smin:.04},
      {x:c.rect.x,y:c.rect.y,w:c.rect.w,h:c.rect.h,smin:.22},
      {x:c.cx-120,y:c.top?40:626,w:240,h:c.top?60:94,smin:.38,toldo:1},
      {x:ci%2?992:254,y:c.top?0:360,w:34,h:360,smin:.38}];
    for(const r of zonas)
      for(let yy=r.y;yy<r.y+r.h;yy++)for(let xx=r.x;xx<r.x+r.w;xx++){
        const i=(yy*W+xx)*4;
        const [h,sat,v]=hsv(od[i],od[i+1],od[i+2]);
        if(sat>r.smin){const [nr,ng,nb]=rgb(hueNovo,Math.max(sat,.55),v);
          d[i]=nr;d[i+1]=ng;d[i+2]=nb;}
        else if(r.toldo&&sat<.12){d[i]=od[i];d[i+1]=od[i+1];d[i+2]=od[i+2];}}});
  x.putImageData(img,0,0);
  PIZZA_TINT_CACHE={key,canvas:cv};return cv;}
MODES.push(
{ id:'pizza',name:'HORA DA PIZZA',time:75,noExtras:true,
  controls:'🕹️ Anda • encoste pra pegar e entregar',
  objective:'Monte, asse e entregue mais pizzas!',
  desc:'Monte, asse e entregue mais pizzas!',
  newOrder(){const pool=Object.keys(PIZZA_ING);
    const a=pick(pool);let b=pick(pool);
    while(b===a)b=pick(pool);return[a,b];},
  resetOrder(e){e.pz.order=this.newOrder();e.pz.got=[false,false];
    e.pz.counterPizza=false;e.pz.botWrong=null;},
  init(){const G=PIZZA_GEO,list=participants();
    this.ms={phase:1,phasePrev:1,floor:[],warned10:false,
      ovens:G.ovens.map(o=>({x:o.x,y:o.y,r:o.r,state:'free',t:0,
        total:4,owner:null,popT:0})),
      stats:{pizzas:0,derrubadas:0,recusas:0,roubos:0}};
    list.forEach((e,i)=>{
      const corner=G.counters[G.assign[i%4]];
      e.pz={corner,order:this.newOrder(),got:[false,false],carry:null,
        counterPizza:false,pts:0,drops:0,refuseCd:0,pickCd:0,hitCd:0,
        shakeT:0,botWrong:null,planT:rand(.1,.5),tx:corner.front.x,
        ty:corner.front.y,dashAt:0,dropT:0,stuckT:0,sideT:0,
        sideX:0,sideY:0};
      e.carry=[];e.speedMul=1;e.r=17; /* personagens menores na cozinha */
      e.x=corner.front.x;e.y=corner.front.y+(corner.top?24:-24);
      e.vx=e.vy=0;e.face=corner.cx<W/2?1:-1;});},
  solids(){const G=PIZZA_GEO;
    return G.counters.map(c=>c.rect).concat(G.chefZones,G.tables);},
  rectDist(px,py,r){const nx=clamp(px,r.x,r.x+r.w),
    ny=clamp(py,r.y,r.y+r.h);return Math.hypot(px-nx,py-ny);},
  needed(e,ing){const pz=e.pz;
    return pz.order.some((o,i)=>o===ing&&!pz.got[i]);},
  /* a pizza do dono sumiu do ciclo (caiu e expirou, foi entregue
     por rival): garante pedido novo pra ninguém travar */
  ensureOrder(owner){
    if(!owner||!owner.pz)return;
    const pz=owner.pz;
    if(!(pz.got[0]&&pz.got[1])||pz.counterPizza)return;
    if(pz.carry&&(pz.carry.kind==='raw'||pz.carry.kind==='ready'))return;
    if(this.ms.ovens.some(o=>o.owner===owner&&o.state!=='free'))return;
    if(this.ms.floor.some(it=>it.owner===owner&&it.kind!=='ing'))return;
    if(participants().some(o=>o.pz&&o.pz.carry&&
        o.pz.carry.owner===owner&&o.pz.carry.kind!=='ing'))return;
    this.resetOrder(owner);},
  dropCarry(e,force){const pz=e.pz;if(!pz||!pz.carry)return false;
    const c=pz.carry;pz.carry=null;
    const a=force?rand(0,6.28):Math.atan2(e.vy,e.vx);
    const d=force?rand(40,66):34;
    const it={kind:c.kind,ing:c.ing,owner:c.owner,
      x:clamp(e.x+Math.cos(a)*d,312,W-312),
      y:clamp(e.y+Math.sin(a)*d*.85,92,H-44),
      vx:force?Math.cos(a)*rand(130,220):e.vx*.35,
      vy:force?Math.sin(a)*rand(100,170):e.vy*.35,
      pickCd:force?.85:.65,age:0,phase:rand(0,6.28)};
    for(const r of this.solids())
      if(it.x>r.x-14&&it.x<r.x+r.w+14&&it.y>r.y-14&&it.y<r.y+r.h+14){
        if(Math.abs(it.y-(r.y-16))<Math.abs(it.y-(r.y+r.h+16)))
          it.y=r.y-16;else it.y=r.y+r.h+16;}
    for(const o of PIZZA_GEO.ovens){
      const dv=dist(it.x,it.y,o.x,o.y);
      if(dv<o.r+16&&dv>0){it.x=o.x+(it.x-o.x)/dv*(o.r+18);
        it.y=o.y+(it.y-o.y)/dv*(o.r+18);}}
    it.x=clamp(it.x,312,W-312);it.y=clamp(it.y,92,H-44);
    this.ms.floor.push(it);
    pz.pickCd=Math.max(pz.pickCd,.65);
    return true;},
  /* botão: mãos cheias solta o item (sem ombrada); mãos vazias
     cai na ombrada normal. Bot nunca solta pelo botão genérico —
     ele decide sozinho no botThink. */
  onDash(){return true;}, /* sem jogar no chão e sem ombrada */
  onHit(victim,attacker){const pz=victim.pz;
    if(!pz||pz.hitCd>0)return;
    pz.hitCd=1.4;
    if(pz.carry){const c=pz.carry;this.dropCarry(victim,true);
      pz.drops++;this.ms.stats.derrubadas++;
      victim.stun=Math.max(victim.stun,.5);victim.squash=.4;
      burst(victim.x,victim.y-34,'#FFCA45',16,280);Sound.boing();
      floater(victim.x,victim.y-66,
        'DERRUBOU '+(c.kind==='ing'?PIZZA_ING[c.ing].emoji:'🍕')+'!',
        '#FFCA45');
      if(!victim.isHost)sendTo(victim.id,{k:'vib',ms:120});}
    else victim.stun=Math.max(victim.stun,.3);},
  update(dt){const G=PIZZA_GEO,ms=this.ms;
    const ph=phaseCheck(ms,Host.elapsed>38?
      '🔥 Fornos a todo vapor: pizza assa mais rápido!':
      '🔥 Os fornos esquentaram: assa mais rápido!');
    if(ph!==ms.phasePrev)ms.phasePrev=ph;
    const bakeT=ph>=3?2.9:ph>=2?3.4:4;
    /* bots decidem aqui dentro (updateBots genérico roda antes e
       seria sobrescrito): input/ombrada do botThink valem. */
    for(const e of participants())if(e.isBot)this.botThink(e,dt);
    /* personagens menores na cozinha (r17 vs r22): velocidade
       maior pra compensar o tamanho (Arthur, 30/12/2026).
       348 -> 410 px/s (+18%), só neste modo; jogadores e bots
       usam o mesmo stepPhysics, carregando pizza continua .94. */
    stepPhysics(dt,{bounds:'rect',marginL:288,marginR:W-288,
      marginT:61,marginB:H-14,speed:410});
    const solids=this.solids();
    for(const e of aliveList()){
      for(const r of solids)pushOutRect(e,r);
      for(const o of G.ovens){
        const dv=dist(e.x,e.y,o.x,o.y);
        if(dv<e.r+o.r&&dv>0){
          e.x=o.x+(e.x-o.x)/dv*(e.r+o.r);
          e.y=o.y+(e.y-o.y)/dv*(e.r+o.r);}}
      const pz=e.pz;if(!pz)continue;
      pz.refuseCd=Math.max(0,pz.refuseCd-dt);
      pz.pickCd=Math.max(0,pz.pickCd-dt);
      pz.hitCd=Math.max(0,pz.hitCd-dt);
      pz.shakeT=Math.max(0,pz.shakeT-dt);
      e.speedMul=pz.carry&&pz.carry.kind!=='ing'?.94:1;}
    /* fornos assando */
    for(const o of ms.ovens){
      o.popT=Math.max(0,o.popT-dt*2.2);
      if(o.state==='baking'){
        if(Math.random()<dt*5)
          burst(o.x+rand(-16,16),o.y-o.r-6,'rgba(230,230,240,.8)',2,60);
        o.t-=dt;
        if(o.t<=0){o.state='ready';o.popT=1;
          Sound.deliver();burst(o.x,o.y-30,'#FFCA45',18,260);
          floater(o.x,o.y-o.r-34,'PIZZA PRONTA! 🍕','#FFCA45');}}}
    /* itens no chão: deslizam, param e esperam (rouba quem chegar) */
    for(let i=ms.floor.length-1;i>=0;i--){const it=ms.floor[i];
      it.age+=dt;it.pickCd=Math.max(0,it.pickCd-dt);
      if(it.vx||it.vy){it.x+=it.vx*dt;it.y+=it.vy*dt;
        const damp=Math.exp(-4.2*dt);it.vx*=damp;it.vy*=damp;
        if(Math.hypot(it.vx,it.vy)<14)it.vx=it.vy=0;
        for(const r of solids)
          if(it.x>r.x-12&&it.x<r.x+r.w+12&&it.y>r.y-12&&it.y<r.y+r.h+12){
            if(Math.abs(it.y-(r.y-14))<Math.abs(it.y-(r.y+r.h+14)))
              it.y=r.y-14;else it.y=r.y+r.h+14;it.vy=0;}
        for(const o of G.ovens){const dv=dist(it.x,it.y,o.x,o.y);
          if(dv<o.r+14&&dv>0){it.x=o.x+(it.x-o.x)/dv*(o.r+16);
            it.y=o.y+(it.y-o.y)/dv*(o.r+16);it.vx=it.vy=0;}}
        it.x=clamp(it.x,310,W-310);it.y=clamp(it.y,90,H-42);}
      if(it.age>25){ms.floor.splice(i,1);
        if(it.kind!=='ing')this.ensureOrder(it.owner);}}
    /* interações por encostar */
    for(const e of aliveList()){
      const pz=e.pz;if(!pz||e.stun>0)continue;
      const corner=pz.corner;
      const dCounter=this.rectDist(e.x,e.y,corner.rect);
      if(pz.carry){
        const c=pz.carry;
        /* Com ingrediente na mão, encostar numa pizza pronta (forno
           ou chão) ou na pizza montada da bancada troca o
           ingrediente pela pizza e o ingrediente some, igual à
           troca entre ingredientes. Sem isso a pessoa ficava presa:
           pegava um ingrediente enquanto a pizza assava e, quando
           ela ficava pronta, não conseguia tirar do forno — sem
           botão de soltar, não tinha como esvaziar a mão. */
        if(c.kind==='ing'){
          let trocou=false;
          for(const o of ms.ovens){
            if(o.state!=='ready'||
                dist(e.x,e.y,o.x,o.y)>=o.r+40)continue;
            pz.carry={kind:'ready',owner:o.owner};
            const roubou=o.owner&&o.owner!==e;
            o.state='free';o.owner=null;trocou=true;e.squash=.18;
            Sound.pop();
            floater(e.x,e.y-62,roubou?
              'ROUBOU A PIZZA! 😈 → SUA BANCADA!':
              'TROCOU PELA PIZZA PRONTA! 🍕 → SUA BANCADA!',
              roubou?'#FF8FA3':'#7ED957');
            if(!e.isHost)sendTo(e.id,{k:'vib',ms:60});
            break;}
          if(trocou)continue;
          if(pz.counterPizza&&dCounter<50){
            pz.counterPizza=false;
            pz.carry={kind:'raw',owner:e};e.squash=.18;Sound.pop();
            floater(e.x,e.y-62,'TROCOU PELA PIZZA! → FORNO 🔥',
              '#FFCA45');
            if(!e.isHost)sendTo(e.id,{k:'vib',ms:45});
            continue;}
          for(let i=ms.floor.length-1;i>=0;i--){const it=ms.floor[i];
            if(it.kind==='ing'||it.pickCd>0||
                dist(e.x,e.y,it.x,it.y)>=44)continue;
            ms.floor.splice(i,1);
            pz.carry={kind:it.kind,ing:it.ing,owner:it.owner};
            e.squash=.18;Sound.pop();trocou=true;
            floater(e.x,e.y-62,'TROCOU PELA PIZZA DO CHÃO! 🍕',
              '#FFFFFF');
            break;}
          if(trocou)continue;}
        /* trocar de ingrediente encostando em outro: o antigo some */
        if(c.kind==='ing'&&pz.pickCd<=0){
          let best=null,bd=64;
          for(const ing of Object.keys(G.stations)){
            if(ing===c.ing)continue;
            if(e.isBot&&!this.needed(e,ing)&&pz.botWrong!==ing)continue;
            const st=G.stations[ing],d=dist(e.x,e.y,st.x,st.y);
            if(d<bd){bd=d;best=ing;}}
          if(best){pz.carry={kind:'ing',ing:best,owner:e};
            pz.pickCd=.65;pz.botWrong=null;e.squash=.16;Sound.pop();
            floater(e.x,e.y-62,PIZZA_ING[best].emoji+' TROCOU!','#7ED957');
            if(!e.isHost)sendTo(e.id,{k:'vib',ms:40});
            continue;}}
        if(dCounter<46){
          if(c.kind==='ing'){
            const idx=pz.order.findIndex((o,i)=>o===c.ing&&!pz.got[i]);
            if(idx>=0){pz.got[idx]=true;pz.carry=null;pz.botWrong=null;
              e.squash=-.22;Sound.deliver();
              burst(e.x,e.y-36,PIZZA_ING[c.ing].cor,14,240);
              if(pz.got[0]&&pz.got[1]){pz.counterPizza=true;
                Sound.coin();
                floater(corner.cx,corner.top?232:H-232,
                  'PIZZA MONTADA! 🍕 PEGUE E ASSE!','#FFCA45');}
              else floater(e.x,e.y-62,
                '✓ '+PIZZA_ING[c.ing].emoji+' FALTA 1!','#7ED957');
              if(!e.isHost)sendTo(e.id,{k:'vib',ms:55});}
            else if(pz.refuseCd<=0){pz.refuseCd=1.7;pz.shakeT=.45;
              ms.stats.recusas++;Sound.error();e.squash=.24;
              floater(e.x,e.y-62,'NÃO É ESSE! ✗ troca na mesa','#FF8FA3');}}
          else if(c.kind==='ready'){
            const owner=c.owner;pz.carry=null;pz.pts++;
            ms.stats.pizzas++;e.squash=-.3;
            Sound.register();Sound.coin();
            burst(corner.cx,corner.top?165:H-165,'#FFCA45',26,340);
            burst(e.x,e.y-40,'#7ED957',16,260);
            floater(e.x,e.y-70,'+1 🍕 PIZZA ENTREGUE!','#FFCA45');
            if(owner&&owner!==e){ms.stats.roubos++;
              floater(owner.x,owner.y-66,'ROUBARAM SUA PIZZA! 😈',
                '#FF8FA3');this.resetOrder(owner);}
            else this.resetOrder(e);
            if(!e.isHost)sendTo(e.id,{k:'vib',ms:[70,40,110]});}
          else if(pz.refuseCd<=0){pz.refuseCd=1.7;
            floater(e.x,e.y-62,'ASSA NO FORNO! 🔥','#FFB03D');}}
        if(pz.carry&&pz.carry.kind==='raw'){
          let placed=false;
          for(const o of ms.ovens){
            if(dist(e.x,e.y,o.x,o.y)>=o.r+38)continue;
            if(o.state==='free'){o.state='baking';o.t=bakeT;
              o.total=bakeT;o.owner=pz.carry.owner;pz.carry=null;
              placed=true;Sound.pop();
              burst(o.x,o.y-20,'#FF9F1C',16,240);
              floater(o.x,o.y-o.r-34,'ASSANDO… 🔥','#FFB03D');
              if(!e.isHost)sendTo(e.id,{k:'vib',ms:55});}
            else if(pz.refuseCd<=0){pz.refuseCd=1.5;
              floater(e.x,e.y-62,'FORNO OCUPADO!','#FF8FA3');}
            break;}
          if(placed)continue;}}
      else{
        /* mãos vazias: pizza da bancada > pizza pronta no forno >
           item no chão > ingrediente da mesa */
        if(pz.counterPizza&&dCounter<50){
          pz.counterPizza=false;
          pz.carry={kind:'raw',owner:e};e.squash=.18;Sound.pop();
          floater(e.x,e.y-62,'PEGOU A PIZZA! → FORNO 🔥','#FFCA45');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:45});
          continue;}
        let pegou=false;
        for(const o of ms.ovens){
          if(o.state!=='ready'||dist(e.x,e.y,o.x,o.y)>=o.r+40)continue;
          pz.carry={kind:'ready',owner:o.owner};
          const roubou=o.owner&&o.owner!==e;
          o.state='free';o.owner=null;pegou=true;e.squash=.18;
          Sound.pop();
          floater(e.x,e.y-62,roubou?'ROUBOU A PIZZA! 😈 → SUA BANCADA!':
            'PIZZA PRONTA! 🍕 → SUA BANCADA!',
            roubou?'#FF8FA3':'#7ED957');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:60});
          break;}
        if(pegou)continue;
        for(let i=ms.floor.length-1;i>=0;i--){const it=ms.floor[i];
          if(it.pickCd>0||dist(e.x,e.y,it.x,it.y)>=44)continue;
          /* bot só pega do chão o que precisa (ou o erro dele):
             sem isso ele repega o ingrediente errado que soltou */
          if(e.isBot&&it.kind==='ing'&&!this.needed(e,it.ing)&&
              pz.botWrong!==it.ing)continue;
          ms.floor.splice(i,1);
          pz.carry={kind:it.kind,ing:it.ing,owner:it.owner};
          e.squash=.18;Sound.pop();pegou=true;
          floater(e.x,e.y-62,it.kind==='ing'?
            PIZZA_ING[it.ing].emoji+' PEGOU DO CHÃO!':
            '🍕 PEGOU A PIZZA DO CHÃO!','#FFFFFF');
          break;}
        if(pegou)continue;
        if(pz.pickCd<=0){
          let best=null,bd=64;
          for(const ing of Object.keys(G.stations)){
            /* bot atravessando a mesa não pega ingrediente alheio;
               humano pega qualquer um e solta no botão */
            if(e.isBot&&!this.needed(e,ing)&&pz.botWrong!==ing)continue;
            const s=G.stations[ing],d=dist(e.x,e.y,s.x,s.y);
            if(d<bd){bd=d;best=ing;}}
          if(best){pz.carry={kind:'ing',ing:best,owner:e};
            e.squash=.16;Sound.pop();
            const quer=this.needed(e,best);
            floater(e.x,e.y-62,PIZZA_ING[best].emoji+' '+
              PIZZA_ING[best].nome.toUpperCase()+
              (quer?'! → SUA BANCADA':'? troca na mesa'),
              quer?'#7ED957':'#FFD9A0');
            if(!e.isHost)sendTo(e.id,{k:'vib',ms:40});}}}}
    if(!ms.warned10&&Host.t<=10.5&&Host.phase==='play'){
      ms.warned10=true;
      announce('⏰ 10 SEGUNDOS!','Entrega a pizza pro chef!','#FFCA45');
      Sound.horn();}
    participants().forEach(e=>e.metric=this.metric(e));},
  metric(e){const pz=e.pz;if(!pz)return 0;
    const prog=(pz.got[0]?1:0)+(pz.got[1]?1:0)+
      (pz.counterPizza?2:0)+
      (pz.carry?(pz.carry.kind==='ready'?4:pz.carry.kind==='raw'?3:1):0);
    return Math.max(0,pz.pts*1000+prog*10-Math.min(9,pz.drops));},
  detail(e){const pz=e.pz;if(!pz)return'';
    return pz.pts+' pizza(s) entregue(s)'+
      (pz.carry?' • carregando '+(pz.carry.kind==='ing'?
        PIZZA_ING[pz.carry.ing].emoji:'🍕'):'')+
      ' • pedido '+pz.order.map((o,i)=>
        PIZZA_ING[o].emoji+(pz.got[i]?'✓':'')).join('+');},
  padSub(e){const pz=e.pz;if(!pz)return'';
    if(e.stun>0)return'💫 DERRUBADO! Levanta e corre!';
    const meuForno=this.ms&&this.ms.ovens.find(o=>o.owner===e&&
      o.state!=='free');
    if(pz.carry){
      if(pz.carry.kind==='ready')
        return'🍕 PRONTA → SUA BANCADA! ('+pz.pts+' pizza(s))';
      if(pz.carry.kind==='raw')
        return'🍕 crua → FORNO LIVRE!';
      if(meuForno&&meuForno.state==='ready')
        return'🍕 SUA PIZZA TÁ PRONTA! Encoste no forno pra trocar!';
      if(pz.counterPizza)
        return'🍕 Pizza montada! Encoste na bancada pra trocar!';
      return PIZZA_ING[pz.carry.ing].emoji+
        (this.needed(e,pz.carry.ing)?
          ' → SUA BANCADA!':
          ' não é do pedido! troca na mesa');}
    if(pz.counterPizza)return'🍕 Pizza montada na bancada — pegue e asse!';
    if(meuForno)return meuForno.state==='ready'?
      '🍕 SUA PIZZA TÁ PRONTA NO FORNO!':'🔥 Assando… espera perto do forno!';
    return'Pedido: '+pz.order.map((o,i)=>
      PIZZA_ING[o].emoji+(pz.got[i]?'✓':'')).join(' + ')+
      ' • mesas do centro! 🍕×'+pz.pts;},
  endCheck(){return false;}, /* vence quem entregar mais no tempo */
  /* rota A* em grade grossa (40px) ao redor de bancadas, mesas e
     fornos: waypoint solto criava equilíbrio e o bot orbitava o
     móvel; com caminho ele sempre chega. Alvo dentro de sólido
     (estação na mesa, centro do forno, frente da bancada) é
     aproximado pra célula livre mais perto e o ponto exato vai
     no fim do caminho pra disparar a interação por encostar. */
  pizzaPath(b,tx,ty){const G=PIZZA_GEO;
    const cols=[],rows=[];
    for(let x=320;x<=960;x+=40)cols.push(x);
    for(let y=100;y<=660;y+=40)rows.push(y);
    const livre=(x,y)=>{
      if(x<300||x>W-300||y<84||y>H-28)return false;
      for(const r of this.solids())
        if(x>r.x-10&&x<r.x+r.w+10&&y>r.y-10&&y<r.y+r.h+10)return false;
      for(const o of G.ovens)
        if(dist(x,y,o.x,o.y)<o.r+12)return false;
      return true;};
    const celulaPerto=(px,py)=>{
      let best=null,bd=1e18;
      rows.forEach((y,j)=>cols.forEach((x,i)=>{
        if(!livre(x,y))return;
        const d=dist(px,py,x,y);
        if(d<bd){bd=d;best={i,j,x,y};}}));
      return best;};
    const ini=celulaPerto(b.x,b.y),fim=celulaPerto(tx,ty);
    if(!ini||!fim)return[{x:tx,y:ty}];
    const key=(i,j)=>j*cols.length+i;
    const aberto=[{i:ini.i,j:ini.j,x:ini.x,y:ini.y,g:0,
      f:dist(ini.x,ini.y,fim.x,fim.y),pai:null}];
    const visto=new Map([[key(ini.i,ini.j),aberto[0]]]);
    let achou=null;
    while(aberto.length){
      aberto.sort((p,q)=>p.f-q.f);
      const atual=aberto.shift();
      if(atual.i===fim.i&&atual.j===fim.j){achou=atual;break;}
      for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
        if(!di&&!dj)continue;
        const i=atual.i+di,j=atual.j+dj;
        if(i<0||j<0||i>=cols.length||j>=rows.length)continue;
        const x=cols[i],y=rows[j];
        if(!livre(x,y))continue;
        if(di&&dj&&(!livre(cols[atual.i+di],rows[atual.j])||
            !livre(cols[atual.i],rows[atual.j+dj])))continue;
        const g=atual.g+((di&&dj)?56.6:40),k=key(i,j);
        const velho=visto.get(k);
        if(velho&&velho.g<=g)continue;
        const no={i,j,x,y,g,f:g+dist(x,y,fim.x,fim.y),pai:atual};
        visto.set(k,no);aberto.push(no);}}
    if(!achou)return[{x:tx,y:ty}];
    const pts=[];let no=achou;
    while(no){pts.unshift({x:no.x,y:no.y});no=no.pai;}
    /* suaviza: pula ponto com linha de visão livre */
    const visao=(x1,y1,x2,y2)=>{
      const steps=Math.max(2,Math.ceil(dist(x1,y1,x2,y2)/18));
      for(let s=1;s<steps;s++)
        if(!livre(x1+(x2-x1)*s/steps,y1+(y2-y1)*s/steps))return false;
      return true;};
    const suave=[];let cx=b.x,cy=b.y;
    for(let i=0;i<pts.length;i++){
      if(i===pts.length-1||!visao(cx,cy,pts[i+1].x,pts[i+1].y)){
        suave.push(pts[i]);cx=pts[i].x;cy=pts[i].y;}}
    suave.push({x:tx,y:ty});
    return suave;},
  /* ===== bot pizzaiolo: ciclo completo pedido → bancada →
     pizza → forno → entrega, com erro/atraso por habilidade ===== */
  botThink(b,dt){const G=PIZZA_GEO,ms=this.ms,pz=b.pz;
    if(!pz||b.stun>0||!b.alive||b.ghost){b.input={x:0,y:0};return;}
    const skill=b.botSkill||.85;
    const foes=aliveList().filter(o=>o!==b);
    const corner=pz.corner;
    const counterPt={x:corner.cx,
      y:corner.top?corner.rect.y+corner.rect.h-8:corner.rect.y+8};
    pz.planT-=dt;
    if(pz.planT<=0){
      pz.planT=rand(.22,.55)*(1.55-skill);
      let tx=corner.front.x,ty=corner.front.y,dashAt=0;
      const rivalCarrying=foes.filter(o=>o.pz&&o.pz.carry)
        .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
      if(pz.carry){
        if(pz.carry.kind==='ing'&&!this.needed(b,pz.carry.ing)){
          /* pegou errado: solta depois de um atraso (erro) */
          if(pz.dropT<=0)pz.dropT=rand(.3,1.1)*(1.5-skill);
          tx=b.x;ty=b.y;}
        else{tx=counterPt.x;ty=counterPt.y;
          if(pz.carry.kind==='raw'){
            const livres=ms.ovens.filter(o=>o.state==='free')
              .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y));
            if(livres.length){tx=livres[0].x;ty=livres[0].y;}
            else{const o=ms.ovens.slice()
                .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
              tx=o.x+(o.x<W/2?86:-86);ty=o.y+80;}}}}
      else if(pz.counterPizza){tx=counterPt.x;ty=counterPt.y;}
      else{
        const meuForno=ms.ovens.find(o=>o.owner===b&&o.state!=='free');
        const prontaAlheia=ms.ovens.find(o=>o.state==='ready'&&
          o.owner!==b&&dist(b.x,b.y,o.x,o.y)<340&&skill>.78);
        const itemChao=ms.floor.filter(it=>it.pickCd<=.3&&
            (it.kind!=='ing'||this.needed(b,it.ing)))
          .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
        const falta=pz.order.find((o,i)=>!pz.got[i]);
        if(meuForno&&meuForno.state==='ready'){
          tx=meuForno.x;ty=meuForno.y;}
        else if(prontaAlheia){tx=prontaAlheia.x;ty=prontaAlheia.y;}
        else if(itemChao&&dist(b.x,b.y,itemChao.x,itemChao.y)<300){
          tx=itemChao.x;ty=itemChao.y;}
        else if(falta){
          /* erro de habilidade: às vezes busca o ingrediente errado */
          let alvoIng=falta;
          if(!pz.botWrong&&Math.random()<(1-skill)*.55){
            const errados=Object.keys(PIZZA_ING)
              .filter(k=>!this.needed(b,k));
            if(errados.length)pz.botWrong=pick(errados);}
          if(pz.botWrong)alvoIng=pz.botWrong;
          const s=G.stations[alvoIng];tx=s.x;ty=s.y;}
        else if(meuForno){ /* espera assar orbitando perto do forno */
          const a=Host.elapsed*.9+b.phase;
          tx=meuForno.x+Math.cos(a)*94;
          ty=meuForno.y+Math.sin(a)*80;}
        else if(rivalCarrying&&skill>.8){
          tx=rivalCarrying.x+rivalCarrying.vx*.15;
          ty=rivalCarrying.y+rivalCarrying.vy*.15;dashAt=104;}
        /* caça rival carregado se estiver perto e de mãos vazias */
        if(!dashAt&&rivalCarrying&&skill>.82&&
            dist(b.x,b.y,rivalCarrying.x,rivalCarrying.y)<190&&
            (rivalCarrying.pz.carry.kind!=='ing'||
             dist(b.x,b.y,rivalCarrying.x,rivalCarrying.y)<140)&&
            Math.random()<.32){
          tx=rivalCarrying.x+rivalCarrying.vx*.15;
          ty=rivalCarrying.y+rivalCarrying.vy*.15;dashAt=104;}}
      pz.tx=tx;pz.ty=ty;pz.dashAt=dashAt;
      pz.path=this.pizzaPath(b,tx,ty);pz.pathI=0;}
    if(pz.dropT>0){pz.dropT-=dt;
      if(pz.dropT<=0&&pz.carry&&pz.carry.kind==='ing'&&
          !this.needed(b,pz.carry.ing)){
        pz.carry=null;pz.botWrong=null;pz.planT=0; /* some, sem chão */}}
    let tx=pz.tx,ty=pz.ty;
    if(pz.path&&pz.path.length){
      while(pz.pathI<pz.path.length-1&&
          dist(b.x,b.y,pz.path[pz.pathI].x,pz.path[pz.pathI].y)<36)
        pz.pathI++;
      const p=pz.path[Math.min(pz.pathI,pz.path.length-1)];
      tx=p.x;ty=p.y;}
    const dTarget=dist(b.x,b.y,tx,ty)||1;
    let dx=(tx-b.x)/dTarget,dy=(ty-b.y)/dTarget;
    let ax=dx,ay=dy;const mag=.8+.22*skill;
    for(const o of foes){const d=dist(b.x,b.y,o.x,o.y);
      if(d<54&&d>1){ax+=(b.x-o.x)/d*.5;ay+=(b.y-o.y)/d*.5;}}
    /* anti-travamento: empurrou móvel e não saiu → contorna */
    const speed=Math.hypot(b.vx,b.vy);
    if(speed<38&&dTarget>72)pz.stuckT+=dt;else pz.stuckT=0;
    if(pz.stuckT>.75){pz.stuckT=0;pz.sideT=.55;
      const side=b.y<H/2?1:-1;
      pz.sideX=-dy*side;pz.sideY=dx*side;}
    if(pz.sideT>0){pz.sideT-=dt;ax=pz.sideX;ay=pz.sideY;}
    const al=Math.hypot(ax,ay)||1;
    const want={x:ax/al*mag,y:ay/al*mag};
    b.input={x:lerp(b.input.x,want.x,Math.min(1,dt*8.5)),
      y:lerp(b.input.y,want.y,Math.min(1,dt*8.5))};
    if(pz.dashAt&&b.dashCd<=0&&dTarget<pz.dashAt+30&&
        Math.random()<dt*4.5){
      b.input={x:dx,y:dy};tryDash(b);}},
  draw(){const ms=this.ms,G=PIZZA_GEO,t=Host.elapsed,ink='#100E24';
    const donos={};
    for(const e of participants())
      if(e.pz)donos[G.counters.indexOf(e.pz.corner)]=e;
    const tinted=pizzaTintedScene(donos);
    if(tinted)actx.drawImage(tinted,0,0);else drawScene('pizza');
    /* ingredientes nas mesas (sprites sobre os pratinhos) */
    for(const ing of Object.keys(G.stations)){
      const s=G.stations[ing];
      const alguemQuer=participants().some(e=>e.pz&&
        this.needed(e,ing)&&!e.pz.carry);
      if(alguemQuer){actx.strokeStyle=
          'rgba(255,202,69,'+(.5+.35*Math.sin(t*6))+')';
        actx.lineWidth=4;actx.beginPath();
        actx.ellipse(s.x,s.y+13,27+Math.sin(t*6)*3,10,0,0,7);
        actx.stroke();}
      actx.fillStyle='rgba(60,30,10,.25)';actx.beginPath();
      actx.ellipse(s.x,s.y+16,20,7,0,0,7);actx.fill();
      pizzaDrawItem(actx,s.x,s.y-3+Math.sin(t*3.4+s.x)*2,42,'ing',ing);}
    /* itens caídos no chão */
    for(const it of ms.floor){
      if(it.pickCd<=0){actx.strokeStyle=
          'rgba(255,202,69,'+(.5+.35*Math.sin(t*6+it.phase))+')';
        actx.lineWidth=4;actx.beginPath();
        actx.ellipse(it.x,it.y+12,26+Math.sin(t*6+it.phase)*3,10,0,0,7);
        actx.stroke();}
      actx.fillStyle='rgba(60,30,10,.25)';actx.beginPath();
      actx.ellipse(it.x,it.y+16,24,8,0,0,7);actx.fill();
      const pop=easeOutBack(clamp(it.age*3.4,0,1),2.2);
      pizzaDrawItem(actx,it.x,it.y-2,44*pop,it.kind,it.ing);}
    /* fornos: pizza assando/pronta, timer e anel */
    for(const o of ms.ovens){
      if(o.state==='free')continue;
      const pop=1+(o.popT||0)*.16;
      if(o.state==='ready'){
        actx.strokeStyle='rgba(255,202,69,'+(.65+.35*Math.sin(t*7))+')';
        actx.lineWidth=6;actx.beginPath();
        actx.arc(o.x,o.y,o.r+13+Math.sin(t*7)*3,0,7);actx.stroke();}
      pizzaDrawItem(actx,o.x,o.y+6,48*pop,
        o.state==='ready'?'ready':'raw');
      if(o.state==='baking'){
        const frac=clamp(1-o.t/o.total,0,1);
        actx.lineWidth=8;actx.lineCap='round';
        actx.strokeStyle='rgba(16,14,36,.55)';actx.beginPath();
        actx.arc(o.x,o.y,o.r+14,0,7);actx.stroke();
        actx.strokeStyle='#FF9F1C';actx.beginPath();
        actx.arc(o.x,o.y,o.r+14,-Math.PI/2,
          -Math.PI/2+frac*Math.PI*2);actx.stroke();
        actx.font='700 21px "Fredoka"';actx.textAlign='center';
        actx.fillStyle=ink;actx.fillText(Math.ceil(o.t)+'s',
          o.x+2,o.y-o.r-20);
        actx.fillStyle='#FFFFFF';actx.fillText(Math.ceil(o.t)+'s',
          o.x,o.y-o.r-22);}}
    /* bancadas: chef, pizza montada, plaquinha do dono, alvo */
    G.counters.forEach((c,ci)=>{
      const dono=donos[ci];
      const chefImg=assetImg('cenas/pizza/objetos/chef.png');
      actx.fillStyle='rgba(60,30,10,.22)';actx.beginPath();
      actx.ellipse(c.chef.x,c.chef.y+30,24,8,0,0,7);actx.fill();
      if(chefImg){const hh=68,ww=hh*chefImg.naturalWidth/
          chefImg.naturalHeight;
        actx.save();actx.translate(c.chef.x,
          c.chef.y+Math.sin(t*2.6+ci*1.7)*2);
        if(!c.top)actx.scale(1,-1);
        actx.drawImage(chefImg,-ww/2,-hh/2,ww,hh);actx.restore();}
      if(!dono)return;
      const pz=dono.pz,col=COLORS[dono.avatar.color]||'#FF4F85';
      if(pz.counterPizza){
        const px=c.cx-39,py=c.rect.y+c.rect.h/2;
        actx.strokeStyle=col;actx.lineWidth=5;
        actx.setLineDash([10,8]);actx.lineDashOffset=-t*46;
        actx.beginPath();actx.arc(px,py,28+Math.sin(t*6)*2,0,7);
        actx.stroke();actx.setLineDash([]);
        pizzaDrawItem(actx,px,py-2+Math.sin(t*4)*2,44,'raw');}
      /* plaquinha do dono na frente da bancada */
      const py2=c.top?c.rect.y+c.rect.h:c.rect.y;
      actx.fillStyle=col;rrPath(actx,c.cx-44,py2-12,88,24,12);actx.fill();
      actx.lineWidth=3;actx.strokeStyle=ink;
      rrPath(actx,c.cx-44,py2-12,88,24,12);actx.stroke();
      actx.font='700 16px "Fredoka"';actx.textAlign='center';
      actx.fillStyle='#FFFFFF';
      actx.fillText((dono.num||'?')+' '+(dono.symbol||'')+
        '  🍕×'+pz.pts,c.cx,py2+6);
      /* anel de entrega quando o dono vem com o item certo */
      const vemCerto=pz.carry&&(pz.carry.kind==='ready'||
        (pz.carry.kind==='ing'&&this.needed(dono,pz.carry.ing)));
      if(vemCerto||pz.counterPizza){
        actx.strokeStyle=col;actx.lineWidth=5;
        actx.setLineDash([12,9]);actx.lineDashOffset=-t*52;
        actx.beginPath();
        actx.ellipse(c.front.x,c.front.y,44+Math.sin(t*6)*3,18,0,0,7);
        actx.stroke();actx.setLineDash([]);}});},
  /* balões de pedido + item carregado, por cima dos heróis */
  drawTop(){const ms=this.ms,t=Host.elapsed,ink='#100E24';
    for(const e of participants()){
      const pz=e.pz;if(!pz)continue;
      const c=pz.corner,col=COLORS[e.avatar.color]||'#FF4F85';
      const shake=pz.shakeT>0?Math.sin(t*46)*5*pz.shakeT:0;
      const bx=c.balloon.x+shake,
        by=c.balloon.y+Math.sin(t*2.8+c.cx)*2.5;
      const bw=104,bh=54;
      /* rabinho do balão apontando pro chef */
      actx.fillStyle='#FFFFFF';actx.strokeStyle=ink;actx.lineWidth=3.5;
      actx.beginPath();
      const tailX=bx+(c.cx<bx?-bw/2+12:bw/2-12);
      actx.moveTo(tailX,by+(c.top?8:-8));
      actx.lineTo(c.chef.x+(c.cx<bx?22:-22),c.chef.y+(c.top?-4:4));
      actx.lineTo(tailX+(c.cx<bx?18:-18),by+(c.top?16:-16));
      actx.closePath();actx.fill();actx.stroke();
      /* corpo do balão */
      actx.fillStyle='rgba(16,14,36,.28)';
      rrPath(actx,bx-bw/2+3,by-bh/2+4,bw,bh,16);actx.fill();
      actx.fillStyle='#FFFFFF';
      rrPath(actx,bx-bw/2,by-bh/2,bw,bh,16);actx.fill();
      actx.lineWidth=4;actx.strokeStyle=col;
      rrPath(actx,bx-bw/2,by-bh/2,bw,bh,16);actx.stroke();
      const montada=pz.got[0]&&pz.got[1];
      if(!montada){
        pz.order.forEach((ing,i)=>{
          const ix=bx+(i?26:-26),iy=by;
          if(pz.got[i])actx.globalAlpha=.32;
          pizzaDrawItem(actx,ix,iy,37,'ing',ing);
          actx.globalAlpha=1;
          if(pz.got[i]){
            actx.beginPath();actx.arc(ix+15,iy+14,11,0,7);
            actx.fillStyle='#2ED573';actx.fill();
            actx.lineWidth=3;actx.strokeStyle=ink;actx.stroke();
            actx.strokeStyle='#FFFFFF';actx.lineWidth=4;
            actx.lineCap='round';actx.beginPath();
            actx.moveTo(ix+9,iy+14);actx.lineTo(ix+14,iy+19);
            actx.lineTo(ix+22,iy+8);actx.stroke();}});}
      else{
        const meuForno=ms.ovens.find(o=>o.owner===e&&o.state!=='free');
        const carregando=pz.carry&&pz.carry.kind!=='ing';
        pizzaDrawItem(actx,bx-28,by,42,
          meuForno&&meuForno.state==='ready'?'ready':'raw');
        actx.font='700 14px "Fredoka"';actx.textAlign='left';
        actx.fillStyle=ink;
        const txt=carregando?(pz.carry.kind==='ready'?
            'ENTREGA':'FORNO!'):
          meuForno?(meuForno.state==='ready'?'PRONTA!':'ASSANDO'):
          pz.counterPizza?'PEGUE!':'…';
        actx.fillText(txt,bx-2,by-1);
        actx.font='700 12px "Fredoka"';actx.fillStyle='#8A5A2B';
        actx.fillText('🍕×'+pz.pts,bx-2,by+16);}}
    /* item carregado ao lado da cabeça, com selo branco */
    for(const e of aliveList()){
      const pz=e.pz;if(!pz||!pz.carry)continue;
      const col=COLORS[e.avatar.color]||'#FF4F85';
      const bob=Math.abs(Math.sin(t*10.5+e.phase))*
        clamp(Math.hypot(e.vx,e.vy)/300,0,1)*5;
      const ix=e.x+34,iy=e.y-34-bob;
      actx.beginPath();actx.arc(ix,iy,25,0,7);
      actx.fillStyle='rgba(255,255,255,.94)';actx.fill();
      actx.lineWidth=4;actx.strokeStyle=col;actx.stroke();
      pizzaDrawItem(actx,ix,iy,40,pz.carry.kind,pz.carry.ing);}}
});

