'use strict';
/* PARTY CLUB — host na TV + celulares como controle.
   Transporte híbrido (PeerJS direto + relay MQTT), host como autoridade
   da partida. Identidade festa refinada, parente do SUPER DUPER. */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const rand=(a,b)=>a+Math.random()*(b-a), irand=(a,b)=>Math.floor(rand(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const dist=(x1,y1,x2,y2)=>Math.hypot(x2-x1,y2-y1);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastT=0;
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('on');
  clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),3400);}
function show(id){$$('.scr').forEach(s=>s.classList.toggle('on',s.id===id));}

/* ================= AVATAR ================= */
/* Paleta em ordem de matiz (26/12/2026): vermelhos -> laranjas ->
   amarelos -> verdes -> azuis -> roxos -> rosas -> neutros.
   Os 12 ids antigos continuam existindo (skin salva segue válida). */
const COLORS={
  scarlet:'#ff2e2e',red:'#ff4757',coral:'#ff8a5c',
  tangerine:'#ff7b00',orange:'#FF9F45',peach:'#ffb38a',
  gold:'#ffb703',yellow:'#FFCA45',lemon:'#ffe94d',
  lime:'#8ee63a',chartreuse:'#b8e62e',green:'#2ed573',emerald:'#00b894',
  teal:'#00c2a8',cyan:'#42DDB0',aqua:'#2ee6d6',
  sky:'#35c4ff',blue:'#3d7bff',royal:'#2f5cff',indigo:'#5a4bff',
  purple:'#7757F5',grape:'#b04dff',violet:'#d24dff',magenta:'#ff3df2',
  pink:'#FF4F85',rose:'#ff7aa8',bubblegum:'#ffb3d9',
  white:'#f5f3ff',silver:'#c9ced6',gray:'#8d93a5',brown:'#a9714b',
  chocolate:'#6b4226',black:'#35324a'};
const COLOR_IDS=Object.keys(COLORS);
const COLOR_NAMES={scarlet:'vermelho vivo',red:'vermelho',coral:'coral',
  tangerine:'tangerina',orange:'laranja',peach:'pêssego',gold:'dourado',
  yellow:'amarelo',lemon:'limão',lime:'lima',chartreuse:'verde-amarelado',
  green:'verde',emerald:'esmeralda',teal:'verde-azulado',cyan:'turquesa',
  aqua:'água-marinha',sky:'azul-céu',blue:'azul',royal:'azul royal',
  indigo:'índigo',purple:'roxo',grape:'uva',violet:'violeta',
  magenta:'magenta',pink:'rosa',rose:'rosa claro',bubblegum:'chiclete',
  white:'branco',silver:'prata',gray:'cinza',brown:'marrom',
  chocolate:'chocolate',black:'preto'};
const SHAPES=['square','circle','triangle','prism','capsule',
  'star','heart','drop','diamond','cloud','egg','hexagon','moon'];
const SHAPE_NAMES={square:'quadrado',circle:'círculo',triangle:'triângulo',
  prism:'prisma',capsule:'cápsula',star:'estrela',heart:'coração',
  drop:'gota',diamond:'losango',cloud:'nuvem',egg:'ovo',
  hexagon:'hexágono',moon:'lua'};
/* rosto menor/deslocado nas formas estreitas; topo = onde o chapéu senta */
const SHAPE_FACE={star:[.66,0],heart:[.7,0],drop:[.72,0],diamond:[.68,0],
  cloud:[.8,0],egg:[.8,0],hexagon:[.82,0],moon:[.58,-.2]};
const SHAPE_TOP={star:1,heart:.8,drop:1.02,diamond:.98,cloud:.72,
  egg:.96,hexagon:.9,moon:.92};
/* Rostos e chapéus moram nas pastas caras/ e chapeus/ da raiz do repositório
   (arquivos do Luciano, nomes exatos). A lista abaixo é a reserva; ao abrir,
   o jogo lista as pastas pela API pública do GitHub e pega imagem nova sozinho. */
function avatarId(file){return file.replace(/\.[a-z0-9]+$/i,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');}
function avatarItems(folder,files){return files.map(f=>({id:avatarId(f),src:folder+'/'+encodeURI(f)}));}
let FACES=avatarItems('caras',['Padrão.png','Feliz.png','Desconfiado.png','Raiva.png','Dormindo.png','Robo.png',
  'Caras_simples_sem_pele_apena.png','Caras_simples_sem_pele_apena_2.png','Caras_simples_sem_pele_apena_3.png','Caras_simples_sem_pele_apena_4.png']);
let HATS=[{id:'nenhum',src:null},...avatarItems('chapeus',['Antenas.png','Cartola.png','Cartola (2).png','Chapeu_de_cozinheiro.png','Coroa.png',
  'Gorro_de_natal.png','Gorro_de_natal_2.png','Um_bone.png','Um_bone_2.png','Um_bone_3.png','Um_bone_4.png','Um_bone_5.png','Um_bone_6.png',
  'Um_bone_7.png','Um_bone_8.png','Um_bone_9.png','Um_bone_10.png','Um_chapeu.png','Um_chapeu_de_fazendeiro.png','Um_chapeu_pirata.png',
  'Um_chapeu_pirata (2).png','Um_lacinho.png','Um_lacinho_2.png','Uma_boina.png','chapeu_de_festa.png','chapeu_de_festa_2.png',
  'chapeu_de_festa_3.png','elfo.png','mago.png','mago 2.png'])];
(function loadAvatarFolders(){
  const cacheKey='party-club-avatar-lists';
  try{const c=JSON.parse(localStorage.getItem(cacheKey)||'null');
    if(c&&Array.isArray(c.faces)&&c.faces.length)FACES=c.faces;
    if(c&&Array.isArray(c.hats)&&c.hats.length)HATS=[{id:'nenhum',src:null},...c.hats];}catch(e){}
  const list=folder=>fetch('https://api.github.com/repos/ArthurKaleb/PartyUp/contents/'+folder)
    .then(r=>r.ok?r.json():Promise.reject()).then(items=>items
      .filter(i=>i.type==='file'&&/\.(png|jpe?g|webp|gif)$/i.test(i.name))
      .map(i=>({id:avatarId(i.name),src:folder+'/'+encodeURI(i.name)})));
  Promise.all([list('caras'),list('chapeus')]).then(([faces,hats])=>{
    if(faces.length){const pad=faces.find(f=>f.id==='padrao');FACES=pad?[pad,...faces.filter(f=>f!==pad)]:faces;}
    if(hats.length)HATS=[{id:'nenhum',src:null},...hats];
    FACES.forEach(f=>loadImg(f.src));HATS.forEach(h=>loadImg(h.src));
    try{localStorage.setItem(cacheKey,JSON.stringify({faces:FACES,hats:HATS.slice(1)}));}catch(e){}
  }).catch(()=>{});
})();
const imgCache={};
function loadImg(src){if(!src)return null;if(!imgCache[src]){const i=new Image();i.src=src;imgCache[src]=i;}return imgCache[src];}
FACES.forEach(f=>loadImg(f.src));HATS.forEach(h=>loadImg(h.src));
function faceSrc(av){return (av&&av.faceSrc)||(FACES.find(f=>f.id===(av&&av.face))||FACES[0]).src;}
function hatSrc(av){if(!av||av.hat==='nenhum')return null;return av.hatSrc||(HATS.find(h=>h.id===av.hat)||{}).src||null;}
/* Ajuste do chapéu (pedido do Luciano, 26/12/2026): tamanho padrão
   MENOR (0,82 do tamanho antigo) e altura ajustável na personalização.
   hatSize = escala do chapéu; hatAlt = sobe (+) / desce (−), em fração
   do tamanho do corpo. Skin antiga sem os campos = padrão novo. */
const HAT_SIZE_DEF=.82,HAT_SIZE_MIN=.5,HAT_SIZE_MAX=1.15,HAT_ALT_MIN=-.15,HAT_ALT_MAX=.15;
function hatSize(av){const v=Number(av&&av.hatSize);
  return clamp(Number.isFinite(v)?v:HAT_SIZE_DEF,HAT_SIZE_MIN,HAT_SIZE_MAX);}
function hatAlt(av){const v=Number(av&&av.hatAlt);
  return clamp(Number.isFinite(v)?v:0,HAT_ALT_MIN,HAT_ALT_MAX);}
/* Ajuste do rosto (26/12/2026): mesmo padrão do chapéu. Padrão = rosto
   como sempre foi (tamanho 1, altura 0); skin antiga sem campos = padrão. */
const FACE_SIZE_DEF=1,FACE_SIZE_MIN=.55,FACE_SIZE_MAX=1.25,FACE_ALT_MIN=-.15,FACE_ALT_MAX=.15;
function faceSize(av){const v=Number(av&&av.faceSize);
  return clamp(Number.isFinite(v)?v:FACE_SIZE_DEF,FACE_SIZE_MIN,FACE_SIZE_MAX);}
function faceAlt(av){const v=Number(av&&av.faceAlt);
  return clamp(Number.isFinite(v)?v:0,FACE_ALT_MIN,FACE_ALT_MAX);}
function randomAvatar(){const f=pick(FACES),h=pick(HATS);
  return {shape:pick(SHAPES),color:pick(COLOR_IDS),face:f.id,faceSrc:f.src,hat:h.id,hatSrc:h.src||undefined,
    hatSize:HAT_SIZE_DEF,hatAlt:0,faceSize:FACE_SIZE_DEF,faceAlt:0};}

/* ===== Herói refinado (pedido do Luciano, 26/12/2026): sem estilo
   pixelado, bordas levemente arredondadas, gradiente/gloss premium.
   Rostos e chapéus continuam as imagens dele, só com acabamento suave. */
function shade(hex,amt){const n=parseInt(hex.slice(1),16);
  const r=clamp((n>>16)+amt,0,255),g=clamp((n>>8&255)+amt,0,255),b=clamp((n&255)+amt,0,255);
  return '#'+((r<<16)|(g<<8)|b).toString(16).padStart(6,'0');}
/* cor viva pra coluna da pontuação (pedido do Arthur, 30/12/2026:
   "muito escuro, alegre com brilho e glow, saturado também"):
   saturação reforçada e luz alegre, sem desbotar pra preto.
   Neutro (cinza/branco/preto) continua neutro, só mais claro. */
function vividCol(hex,luz){
  const n=parseInt(hex.slice(1),16);
  let r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;
  let h=0;const l0=(mx+mn)/2;
  const s0=d===0?0:d/(1-Math.abs(2*l0-1));
  if(d){if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;
    h*=60;if(h<0)h+=360;}
  const s=s0<.18?Math.max(s0,.2):Math.max(s0,.86);
  /* luz perto da cor original (pêssego continua pêssego, não vira
     laranja), só empurrada pra faixa alegre */
  const l=s0<.18?clamp(luz+.1+(l0-.55)*.35,.4,.8):clamp(l0,luz-.1,luz+.1);
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:
    h<300?[x,0,c]:[c,0,x];
  const hx=v=>Math.round((v+m)*255).toString(16).padStart(2,'0');
  return '#'+hx(r)+hx(g)+hx(b);}
function roundedPoly(ctx,pts,rad){
  const n=pts.length;
  for(let i=0;i<n;i++){
    const p=pts[i],prev=pts[(i+n-1)%n],next=pts[(i+1)%n];
    const v1=[p[0]-prev[0],p[1]-prev[1]],v2=[next[0]-p[0],next[1]-p[1]];
    const l1=Math.hypot(...v1)||1,l2=Math.hypot(...v2)||1;
    const d=Math.min(rad,l1/2,l2/2);
    const a=[p[0]-v1[0]/l1*d,p[1]-v1[1]/l1*d],b=[p[0]+v2[0]/l2*d,p[1]+v2[1]/l2*d];
    if(i===0)ctx.moveTo(a[0],a[1]);else ctx.lineTo(a[0],a[1]);
    ctx.quadraticCurveTo(p[0],p[1],b[0],b[1]);}
  ctx.closePath();}
function shapePath(ctx,shape,r){
  ctx.beginPath();
  if(shape==='circle')ctx.arc(0,0,r,0,7);
  else if(shape==='triangle')
    roundedPoly(ctx,[[0,-r*1.08],[r*1.02,r*.86],[-r*1.02,r*.86]],r*.24);
  else if(shape==='capsule'){const w=r*.78;
    ctx.roundRect(-w,-r,w*2,r*1.95,[w,w,r*.3,r*.3]);}
  else if(shape==='prism')
    roundedPoly(ctx,[[-r*.72,-r*.95],[r*.95,-r*.55],[r*.72,r*.95],[-r*.95,r*.55]],r*.22);
  else if(shape==='star'){const pts=[];
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.6:r*1.04;
      pts.push([Math.cos(a)*rr,Math.sin(a)*rr]);}
    roundedPoly(ctx,pts,r*.14);}
  else if(shape==='heart'){
    ctx.moveTo(0,r*.88);
    ctx.bezierCurveTo(-r*1.12,r*.18,-r*.92,-r*.78,-r*.42,-r*.78);
    ctx.bezierCurveTo(-r*.14,-r*.78,0,-r*.56,0,-r*.36);
    ctx.bezierCurveTo(0,-r*.56,r*.14,-r*.78,r*.42,-r*.78);
    ctx.bezierCurveTo(r*.92,-r*.78,r*1.12,r*.18,0,r*.88);
    ctx.closePath();}
  else if(shape==='drop'){
    ctx.moveTo(0,-r*1.04);
    ctx.bezierCurveTo(r*.3,-r*.55,r*.88,-r*.05,r*.88,r*.34);
    ctx.bezierCurveTo(r*.88,r*.82,r*.48,r,0,r);
    ctx.bezierCurveTo(-r*.48,r,-r*.88,r*.82,-r*.88,r*.34);
    ctx.bezierCurveTo(-r*.88,-r*.05,-r*.3,-r*.55,0,-r*1.04);
    ctx.closePath();}
  else if(shape==='diamond')
    roundedPoly(ctx,[[0,-r],[r*.84,0],[0,r],[-r*.84,0]],r*.2);
  else if(shape==='cloud'){
    ctx.moveTo(-r*.62,r*.72);
    ctx.bezierCurveTo(-r*1.08,r*.72,-r*1.1,r*.08,-r*.74,-r*.08);
    ctx.bezierCurveTo(-r*.78,-r*.62,-r*.28,-r*.92,r*.06,-r*.74);
    ctx.bezierCurveTo(r*.34,-r*1.02,r*.92,-r*.78,r*.92,-r*.3);
    ctx.bezierCurveTo(r*1.18,-r*.08,r*1.12,r*.72,r*.66,r*.72);
    ctx.closePath();}
  else if(shape==='egg'){
    ctx.moveTo(0,-r*1.02);
    ctx.bezierCurveTo(r*.62,-r*1.02,r*.92,-r*.3,r*.92,r*.28);
    ctx.bezierCurveTo(r*.92,r*.8,r*.5,r,0,r);
    ctx.bezierCurveTo(-r*.5,r,-r*.92,r*.8,-r*.92,r*.28);
    ctx.bezierCurveTo(-r*.92,-r*.3,-r*.62,-r*1.02,0,-r*1.02);
    ctx.closePath();}
  else if(shape==='hexagon'){const pts=[];
    for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3;
      pts.push([Math.cos(a)*r,Math.sin(a)*r]);}
    roundedPoly(ctx,pts,r*.18);}
  else if(shape==='moon'){
    ctx.arc(0,0,r,-1.15,1.15,true);
    ctx.quadraticCurveTo(-r*.18,0,r*Math.cos(-1.15),r*Math.sin(-1.15));
    ctx.closePath();}
  else ctx.roundRect(-r*.92,-r*.92,r*1.84,r*1.84,r*.3);}
/* Amplia rosto/chapéu (sprites pequenos dele: 16-32px) com EPX, algoritmo
   que preserva bordas: amplia dobrando e arredonda diagonais sem borrar,
   depois realce leve (unsharp) + alfa endurecido. Resultado nítido e
   refinado, sem serrilhado pixelado e sem borrão. Cache por imagem+tamanho. */
const smoothCache={};
function epxStep(d,w,h){
  const out=new Uint8ClampedArray(w*2*h*2*4);
  const px=(x,y)=>{x=x<0?0:x>=w?w-1:x;y=y<0?0:y>=h?h-1:y;return (y*w+x)*4;};
  const eq=(a,b)=>{
    if(d[a+3]===0||d[b+3]===0)return d[a+3]===d[b+3];
    return Math.abs(d[a]-d[b])<=28&&Math.abs(d[a+1]-d[b+1])<=28&&
           Math.abs(d[a+2]-d[b+2])<=28;};
  const put=(x,y,src)=>{const o=(y*w*2+x)*4;
    out[o]=d[src];out[o+1]=d[src+1];out[o+2]=d[src+2];out[o+3]=d[src+3];};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const c=px(x,y),a=px(x,y-1),b=px(x-1,y),r=px(x+1,y),e=px(x,y+1);
    put(x*2,  y*2,  eq(b,a)&&!eq(b,r)&&!eq(a,r)?b:c);
    put(x*2+1,y*2,  eq(a,r)&&!eq(a,b)&&!eq(r,e)?r:c);
    put(x*2,  y*2+1,eq(b,e)&&!eq(b,a)&&!eq(e,r)?b:c);
    put(x*2+1,y*2+1,eq(r,e)&&!eq(r,a)&&!eq(e,b)?r:c);}
  return out;}
function sharpenPass(d,w,h,soft){
  const src=new Uint8ClampedArray(d),k=soft?.16:.42;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    const up=(Math.max(0,y-1)*w+x)*4,dn=(Math.min(h-1,y+1)*w+x)*4;
    const lf=(y*w+Math.max(0,x-1))*4,rt=(y*w+Math.min(w-1,x+1))*4;
    for(let ch=0;ch<4;ch++)
      d[i+ch]=src[i+ch]*(1+4*k)-k*(src[up+ch]+src[dn+ch]+src[lf+ch]+src[rt+ch]);
    // alfa endurecido: contorno firme, sem vazar borrado
    d[i+3]=soft?clamp((d[i+3]-36)*255/184,0,255):clamp((d[i+3]-90)*255/75,0,255);
    if(d[i+3]>8){ // contraste/saturação firmes só onde há desenho
      const avg=(d[i]+d[i+1]+d[i+2])/3;
      for(let ch=0;ch<3;ch++){
        let v=avg+(d[i+ch]-avg)*1.07;
        d[i+ch]=clamp((v-128)*1.06+128,0,255);}}}}
function smoothImg(img,src,w,h){
  const target=Math.max(w,h);
  const bucket=target<=72?96:target<=150?192:target<=300?512:768;
  const key=src+'@'+bucket;
  if(smoothCache[key])return smoothCache[key];
  let cw=img.naturalWidth,ch=img.naturalHeight;
  /* tela grande (vencedor/campeonato): EPX endurecia a borda e o rosto
     virava escadinha pixelada. Acima de 64px, amplia em degraus com
     suavizacao alta + nitidez leve: desenho refinado, sem serrilha. */
  if(target>64){
    let cur=document.createElement('canvas');cur.width=cw;cur.height=ch;
    cur.getContext('2d').drawImage(img,0,0);
    while(Math.max(cw,ch)<bucket){
      const nw=cw*2,nh=ch*2,nc=document.createElement('canvas');
      nc.width=nw;nc.height=nh;const nx=nc.getContext('2d');
      nx.imageSmoothingEnabled=true;nx.imageSmoothingQuality='high';
      nx.drawImage(cur,0,0,nw,nh);cur=nc;cw=nw;ch=nh;}
    const x1=cur.getContext('2d',{willReadFrequently:true});
    const im=x1.getImageData(0,0,cw,ch);
    sharpenPass(im.data,cw,ch,true);x1.putImageData(im,0,0);
    smoothCache[key]=cur;return cur;}
  const c0=document.createElement('canvas');c0.width=cw;c0.height=ch;
  const x0=c0.getContext('2d',{willReadFrequently:true});
  x0.drawImage(img,0,0);
  let data=x0.getImageData(0,0,cw,ch).data;
  while(Math.max(cw,ch)<bucket){data=epxStep(data,cw,ch);cw*=2;ch*=2;}
  sharpenPass(data,cw,ch);
  const c=document.createElement('canvas');c.width=cw;c.height=ch;
  c.getContext('2d').putImageData(new ImageData(data,cw,ch),0,0);
  smoothCache[key]=c;return c;}
function drawSmooth(ctx,img,src,x,y,w,h){
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(smoothImg(img,src,w,h),x,y,w,h);ctx.restore();}

/* Desenha um herói centrado em (x,y), tamanho = diâmetro do corpo.
   Performance (26/12/2026): em tamanho de arena o herói vira sprite
   pré-renderizado (corpo+gloss+rosto EPX+chapéu+sombra+contorno) e o
   frame só faz drawImage com squash/tilt — sem gradientes nem clip. */
/* Squash & stretch (26/12/2026): curvas elásticas baratas.
   easeOutBack = entra passando do ponto e volta; a mola do herói
   (sqV) integra em updateHost pra 4 heróis — custo desprezível. */
function easeOutBack(t,k){k=k||1.9;t=clamp(t,0,1);
  return 1+(k+1)*Math.pow(t-1,3)+k*Math.pow(t-1,2);}
const HERO_SPRITE={};
function heroSprite(av,o){
  const fsr=faceSrc(av),hs=hatSrc(av);
  const fi=loadImg(fsr),hi=hs&&loadImg(hs);
  if(!fi||!fi.complete||!fi.naturalWidth)return null;
  if(hs&&(!hi||!hi.complete||!hi.naturalWidth))return null;
  const key=[av.shape,av.color,fsr,hs||'',hatSize(av),hatAlt(av),faceSize(av),faceAlt(av),
    o.outline?1:0,o.noShadow?1:0].join('|');
  if(HERO_SPRITE[key])return HERO_SPRITE[key];
  const c=document.createElement('canvas');c.width=c.height=384;
  const x=c.getContext('2d');x.scale(3,3);
  drawHeroVector(x,av,64,76,64,{outline:o.outline,noShadow:o.noShadow});
  HERO_SPRITE[key]=c;return c;}
function drawHero(ctx,av,x,y,size,o){
  o=o||{};
  if(size<=100){
    const spr=heroSprite(av,o);
    if(spr){
      ctx.save();ctx.translate(x,y);
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      if(o.alpha!=null)ctx.globalAlpha=o.alpha;
      const sq=o.squash||0;
      if(o.stretch){const a=Math.atan2(o.dirY||0,o.dirX||1);
        ctx.rotate(a);ctx.scale(1+o.stretch,1-o.stretch*.72);ctx.rotate(-a);}
      ctx.scale(1+sq,1-sq);
      if(o.tilt)ctx.rotate(o.tilt);
      const k=size/64;
      ctx.drawImage(spr,-64*k,-76*k,128*k,128*k);
      ctx.restore();return;}}
  drawHeroVector(ctx,av,x,y,size,o);}
function drawHeroVector(ctx,av,x,y,size,o){
  o=o||{};const r=size/2,col=COLORS[av.color]||'#FF4F85';
  ctx.save();ctx.translate(x,y);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(o.alpha!=null)ctx.globalAlpha=o.alpha;
  const sq=o.squash||0;
  if(o.stretch){const a=Math.atan2(o.dirY||0,o.dirX||1);
    ctx.rotate(a);ctx.scale(1+o.stretch,1-o.stretch*.72);ctx.rotate(-a);}
  ctx.scale(1+sq,1-sq);
  if(o.tilt)ctx.rotate(o.tilt);
  // sombra macia
  if(!o.noShadow){ctx.save();ctx.translate(0,r*.98);ctx.scale(1,.3);
    const sg=ctx.createRadialGradient(0,0,r*.1,0,0,r*1.02);
    sg.addColorStop(0,'rgba(64,18,120,.48)');sg.addColorStop(1,'rgba(64,18,120,0)');
    ctx.fillStyle=sg;ctx.beginPath();ctx.arc(0,0,r*1.02,0,7);ctx.fill();ctx.restore();}
  // halo claro (separação do cenário)
  if(o.outline){ctx.save();ctx.lineJoin='round';
    ctx.lineWidth=Math.max(5,size*.13);ctx.strokeStyle='rgba(255,255,255,.8)';
    shapePath(ctx,av.shape,r);ctx.stroke();ctx.restore();}
  // corpo: gradiente refinado + gloss + contorno suave
  const g=ctx.createLinearGradient(-r,-r,r,r);
  g.addColorStop(0,shade(col,42));g.addColorStop(.45,col);g.addColorStop(1,shade(col,-34));
  shapePath(ctx,av.shape,r);ctx.fillStyle=g;ctx.fill();
  ctx.save();shapePath(ctx,av.shape,r);ctx.clip();
  const gloss=ctx.createRadialGradient(-r*.42,-r*.55,r*.05,-r*.42,-r*.55,r*1.05);
  gloss.addColorStop(0,'rgba(255,255,255,.5)');gloss.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gloss;ctx.fillRect(-r*1.15,-r*1.15,r*2.3,r*2.3);
  const base=ctx.createLinearGradient(0,r*.25,0,r*1.05);
  base.addColorStop(0,'rgba(10,0,25,0)');base.addColorStop(1,'rgba(10,0,25,.22)');
  ctx.fillStyle=base;ctx.fillRect(-r*1.15,-r*1.15,r*2.3,r*2.3);
  ctx.restore();
  ctx.lineJoin='round';ctx.lineWidth=Math.max(2.5,size*.052);
  ctx.strokeStyle='rgba(16,14,36,.92)';
  shapePath(ctx,av.shape,r);ctx.stroke();
  ctx.save();ctx.scale(.945,.945);ctx.lineWidth=Math.max(1.5,size*.028);
  ctx.strokeStyle='rgba(255,255,255,.35)';
  shapePath(ctx,av.shape,r);ctx.stroke();ctx.restore();
  const fsr=faceSrc(av),fi=loadImg(fsr);
  if(fi&&fi.complete&&fi.naturalWidth){const sf=SHAPE_FACE[av.shape]||[1,0];
    const fs=size*.78*sf[0]*faceSize(av);
    drawSmooth(ctx,fi,fsr,-fs/2+sf[1]*r,-fs/2+size*.04-faceAlt(av)*size,fs,fs);}
  const hs=hatSrc(av),hi=hs&&loadImg(hs);
  if(hi&&hi.complete&&hi.naturalWidth){const hw=size*1.24*hatSize(av),hh=hw*(hi.naturalHeight/hi.naturalWidth||1);
    drawSmooth(ctx,hi,hs,-hw/2,-r*(SHAPE_TOP[av.shape]||1)-hh*.62-hatAlt(av)*size,hw,hh);}
  ctx.restore();
}
/* Ícone gel das grades do PERSONALIZAR (26/12/2026): rosto/chapéu são
   PNGs de 16-32px; como <img> esticado borrava. Agora cada ícone é um
   canvas desenhado com o mesmo EPX nítido dos personagens + gloss gel
   (brilho suave por cima, recortado no alfa do desenho) + sombra macia.
   Desenha uma vez (e de novo quando a imagem chega), custo zero no frame. */
const GEL_ICON_CACHE={};
function gelIcon(src){
  const c=document.createElement('canvas');c.width=c.height=192;c.className='gel-icon';
  c.setAttribute('aria-hidden','true');
  if(GEL_ICON_CACHE[src]){c.getContext('2d').drawImage(GEL_ICON_CACHE[src],0,0);return c;}
  const draw=()=>{const img=loadImg(src);
    if(!img||!img.complete||!img.naturalWidth)return;
    const x=c.getContext('2d');x.clearRect(0,0,192,192);
    const box=168,k=Math.min(box/img.naturalWidth,box/img.naturalHeight);
    const w=img.naturalWidth*k,h=img.naturalHeight*k,dx=(192-w)/2,dy=(192-h)/2;
    x.save();x.shadowColor='rgba(5,0,20,.55)';x.shadowBlur=10;x.shadowOffsetY=6;
    drawSmooth(x,img,src,dx,dy,w,h);x.restore();
    x.save();x.globalCompositeOperation='source-atop';
    const gloss=x.createRadialGradient(66,42,8,66,42,150);
    gloss.addColorStop(0,'rgba(255,255,255,.34)');gloss.addColorStop(.55,'rgba(255,255,255,.07)');
    gloss.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=gloss;x.fillRect(0,0,192,192);
    const base=x.createLinearGradient(0,118,0,192);
    base.addColorStop(0,'rgba(10,0,25,0)');base.addColorStop(1,'rgba(10,0,25,.20)');
    x.fillStyle=base;x.fillRect(0,0,192,192);x.restore();
    GEL_ICON_CACHE[src]=c;};
  const img=loadImg(src);
  if(img&&img.complete&&img.naturalWidth)draw();
  else if(img)img.addEventListener('load',draw,{once:true});
  return c;}
const HERO_CANVAS_CACHE={};
function heroCanvas(av,size){
  const key=[av.shape,av.color,av.face,av.faceSrc||'',av.hat,av.hatSrc||'',hatSize(av),hatAlt(av),faceSize(av),faceAlt(av),size].join('|');
  const c=document.createElement('canvas');c.width=c.height=size*4;
  if(HERO_CANVAS_CACHE[key]){c.getContext('2d').drawImage(HERO_CANVAS_CACHE[key],0,0);return c;}
  const x=c.getContext('2d');x.scale(2,2);
  drawHero(x,av,size,size*1.08,size*1.15,{noShadow:true});
  HERO_CANVAS_CACHE[key]=c;return c;}

/* ================= SOM (efeitos fortes, com corpo) =================
   26/12/2026 — pedido do Luciano: botão e efeitos mais fortes.
   Cadeia: efeitos e música em barramentos separados -> master ->
   analisador -> limitador -> saída. Efeito tem transiente + corpo
   grave + cauda curta; impacto grande abaixa a música por um
   instante (ducking leve), sem ela sumir nem bombear. */
const Sound={ctx:null,on:true,fora:false,musicTimer:0,step:0,_last:{},_duckUntil:0,
  init(){if(this.ctx)return;try{
    this.ctx=new(window.AudioContext||window.webkitAudioContext)();
    const c=this.ctx;
    this.limiter=c.createDynamicsCompressor();
    this.limiter.threshold.value=-5;this.limiter.knee.value=3;
    this.limiter.ratio.value=20;this.limiter.attack.value=.002;
    this.limiter.release.value=.18;
    this.limiter.connect(c.destination);
    this.analyser=c.createAnalyser();this.analyser.fftSize=2048;
    this.analyser.connect(this.limiter);
    this.master=c.createGain();this.master.gain.value=.76;
    this.master.connect(this.analyser);
    this.fx=c.createGain();this.fx.gain.value=1.05;this.fx.connect(this.master);
    this.musicBus=c.createGain();this.musicBus.gain.value=1;
    this.musicBus.connect(this.master);
    // buffer de ruído único reaproveitado (antes criava um por efeito)
    const n=Math.floor(c.sampleRate*1.4);
    this.noiseBuf=c.createBuffer(1,n,c.sampleRate);
    const d=this.noiseBuf.getChannelData(0);let lp=0;
    for(let i=0;i<n;i++){const w=Math.random()*2-1;
      lp=lp*.72+w*.28;d[i]=w*.72+lp*.55;} // branco + um pouco de corpo
  }catch(e){}},
  resume(){if(document.hidden||this.fora)return;this.init();
    if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume();},
  /* evita 4 impactos no mesmo frame virarem uma parede clipada */
  _gate(nome,ms){const t=performance.now();
    if(t-(this._last[nome]||0)<ms)return false;this._last[nome]=t;return true;},
  duck(nivel,dur){if(!this.ctx||!this.musicBus||this.fora||document.hidden)return;
    const t=this.ctx.currentTime,ate=t+(dur||.3);
    if(ate<this._duckUntil&&nivel>.7)return; // já abaixada: não bombeia
    this._duckUntil=Math.max(this._duckUntil,ate);
    const g=this.musicBus.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(nivel,t,.012);
    g.setTargetAtTime(1,ate,.09);},
  tone(f0,f1,dur,type,vol,when,opts){if(!this.ctx||!this.on||this.fora||document.hidden)return;
    opts=opts||{};const t=this.ctx.currentTime+(when||0);
    const o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(Math.max(20,f0),t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    const v=vol||.3,atk=opts.atk==null?.004:opts.atk;
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(v,t+atk);
    g.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(g);g.connect(this.fx);o.start(t);o.stop(t+dur+.03);
    if(opts.harm){ // harmônico por cima: presença sem precisar gritar
      const o2=this.ctx.createOscillator(),g2=this.ctx.createGain();
      o2.type=opts.harmType||'triangle';
      o2.frequency.setValueAtTime(Math.max(40,f0*2),t);
      o2.frequency.exponentialRampToValueAtTime(Math.max(40,f1*2),t+dur*.8);
      g2.gain.setValueAtTime(.0001,t);
      g2.gain.exponentialRampToValueAtTime(v*opts.harm,t+atk);
      g2.gain.exponentialRampToValueAtTime(.001,t+dur*.8);
      o2.connect(g2);g2.connect(this.fx);o2.start(t);o2.stop(t+dur);}},
  noise(dur,vol,freq,when,opts){if(!this.ctx||!this.on||this.fora||document.hidden)return;
    opts=opts||{};const t=this.ctx.currentTime+(when||0);
    const s=this.ctx.createBufferSource();s.buffer=this.noiseBuf;s.loop=true;
    const f=this.ctx.createBiquadFilter();
    f.type=opts.type||'lowpass';f.Q.value=opts.q||.7;
    f.frequency.setValueAtTime(freq||900,t);
    if(opts.freqEnd)f.frequency.exponentialRampToValueAtTime(
      Math.max(40,opts.freqEnd),t+dur);
    const g=this.ctx.createGain(),v=vol||.3;
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(v,t+(opts.atk==null?.003:opts.atk));
    g.gain.exponentialRampToValueAtTime(.001,t+dur);
    s.connect(f);f.connect(g);g.connect(this.fx);
    s.start(t,Math.random());s.stop(t+dur+.03);},
  /* ---- botões / interface: thock com corpo, variação leve ---- */
  click(){const p=1+rand(-.04,.04);
    this.noise(.035,.16,3200,0,{type:'highpass'});
    this.tone(225*p,92,.11,'triangle',.42,0,{harm:.35});
    this.tone(640*p,420,.05,'sine',.12,.005);},
  back(){const p=1+rand(-.03,.03);
    this.noise(.04,.13,2400,0,{type:'highpass'});
    this.tone(340*p,150,.16,'triangle',.4,0,{harm:.3});
    this.tone(170*p,95,.14,'sine',.3,.01);},
  select(){const p=1+rand(-.04,.05);
    this.noise(.04,.15,3400,0,{type:'highpass'});
    this.tone(330*p,520*p,.12,'triangle',.44,0,{harm:.4});
    this.tone(165*p,220*p,.12,'sine',.3,0);},
  deselect(){const p=1+rand(-.03,.03);
    this.noise(.04,.13,2600,0,{type:'highpass'});
    this.tone(430*p,210*p,.14,'triangle',.4,0,{harm:.3});
    this.tone(200*p,120*p,.13,'sine',.28,0);},
  confirm(){this.thump(.34);
    [523,784].forEach((f,i)=>this.tone(f,f,.2,'triangle',.34,i*.075,{harm:.45}));
    this.noise(.16,.1,5200,.05,{type:'highpass'});},
  start(){this.duck(.72,.55);this.thump(.62);
    [392,523,659,784].forEach((f,i)=>
      this.tone(f,f,.3,'triangle',.36,i*.09,{harm:.5}));
    this.noise(.5,.14,3600,.08,{type:'bandpass',q:.6});},
  error(){this.tone(180,120,.22,'square',.24,0,{harm:.25});
    this.tone(121,90,.24,'square',.2,.03);this.noise(.08,.1,700);},
  tick(){if(!this._gate('tick',70))return;
    this.noise(.025,.08,3800,0,{type:'highpass'});
    this.tone(720,520,.045,'triangle',.14);},
  pop(){if(!this._gate('pop',35))return;const p=1+rand(-.06,.06);
    this.noise(.045,.18,3000,0,{type:'highpass'});
    this.tone(380*p,105,.14,'triangle',.46,0,{harm:.4});
    this.tone(190*p,80,.13,'sine',.34,0);},
  /* ---- jogo: impacto com peso ---- */
  thump(v){if(!this._gate('thump',45))return;
    const p=clamp(.42+(v||.35)*.85,.45,.95);
    this.noise(.06,p*.34,2600,0,{type:'bandpass',q:.8}); // transiente
    this.tone(168,42,.24,'sine',p,0,{harm:.18});        // corpo grave
    this.noise(.16,p*.3,520,0,{freqEnd:180});           // cauda
    if(p>.68)this.duck(.8,.22);},
  dash(){if(!this._gate('dash',60))return;
    this.noise(.24,.34,520,0,{type:'bandpass',q:1.1,freqEnd:2600,atk:.02});
    this.tone(190,540,.2,'sawtooth',.13);
    this.tone(95,180,.18,'sine',.22);},
  boing(){const p=1+rand(-.05,.05);
    this.tone(165*p,460*p,.26,'square',.2,0,{harm:.35});
    this.tone(82*p,190*p,.22,'sine',.26);},
  coin(){[659,988].forEach((f,i)=>
      this.tone(f,f,i?.22:.1,'square',.22,i*.07,{harm:.5}));
    this.noise(.12,.08,6200,.05,{type:'highpass'});
    this.tone(330,330,.12,'triangle',.18);},
  splat(){if(!this._gate('splat',55))return;
    this.noise(.24,.5,950,0,{type:'bandpass',q:.7,freqEnd:320});
    this.tone(230,52,.26,'sine',.5,0,{harm:.15});
    [.05,.11].forEach((w,i)=>this.tone(520-i*140,240,.07,'sine',.14,w));},
  paint(){if(!this._gate('paint',70))return;
    this.noise(.3,.46,760,0,{type:'bandpass',q:.6,freqEnd:240,atk:.015});
    this.tone(300,70,.24,'triangle',.34);
    this.noise(.14,.16,3400,.03,{type:'highpass'});},
  tomato(){this.noise(.16,.22,900,0,{type:'bandpass',q:1.2,freqEnd:2800,atk:.03});
    this.tone(420,900,.15,'triangle',.16);},
  shot(){if(!this._gate('shot',70))return;this.duck(.82,.18);
    this.noise(.16,.55,1900,0,{type:'bandpass',q:.55,freqEnd:420});
    this.noise(.05,.3,5200,0,{type:'highpass'});
    this.tone(185,48,.24,'square',.42,0,{harm:.2});
    this.tone(92,36,.3,'sine',.55);},
  ricochet(){if(!this._gate('ricochet',80))return;const p=1+rand(-.08,.08);
    this.tone(1560*p,880*p,.18,'triangle',.26,0,{harm:.6});
    this.noise(.07,.16,5600,0,{type:'highpass'});},
  explosion(){if(!this._gate('explosion',120))return;this.duck(.58,.55);
    this.noise(.08,.5,6000,0,{type:'highpass'});          // estalo
    this.noise(.9,.82,980,0,{freqEnd:110,atk:.006});     // corpo
    this.tone(138,24,.95,'sine',.95,0,{harm:.12});       // sub
    this.noise(.5,.3,300,.05,{freqEnd:90});},            // cauda grave
  chicken(gold){if(!this._gate('chicken',90))return;
    // cacarejo sintetizado: dois chirps curtos com corpo
    [0,.11].forEach((w,i)=>{
      this.tone(760+i*160,1180+i*120,.09,'square',.2,w,{harm:.4});
      this.noise(.06,.1,2400,w,{type:'bandpass',q:1.4});});
    this.tone(380,300,.14,'triangle',.2,.02);
    if(gold)this.coin();},
  deliver(){this.chicken(false);this.goal();},
  steal(){this.chicken(false);
    this.tone(880,520,.24,'square',.22,.08,{harm:.4});
    this.tone(440,300,.22,'triangle',.24,.08);},
  /* ---- dinossauro: passo pesado, rugido e mordida ---- */
  dinoStep(){if(!this._gate('dinoStep',190))return;
    this.noise(.14,.34,420,0,{freqEnd:140});
    this.tone(74,34,.22,'sine',.62);
    this.noise(.05,.12,1500,0,{type:'bandpass',q:.8});},
  dinoRoar(big){if(!this._gate('dinoRoar',500))return;
    this.duck(big?.62:.76,big?.8:.5);
    const base=big?82:96;
    [0,.035,-.02].forEach((det,i)=>
      this.tone(base*(1+det),base*.52,big?.95:.62,'sawtooth',.34-i*.06,0,{harm:.22,atk:.05}));
    this.tone(base/2,base*.3,big?1:.66,'sine',.66,0,{atk:.04});
    this.noise(big?.85:.55,.4,760,0,{type:'bandpass',q:.55,freqEnd:240,atk:.05});
    this.noise(.3,.16,2600,.04,{type:'bandpass',q:1.1,freqEnd:900});},
  dinoBite(){if(!this._gate('dinoBite',300))return;this.duck(.66,.5);
    this.noise(.07,.55,5200,0,{type:'highpass'});       // estalo dos dentes
    this.noise(.34,.62,1100,0,{type:'bandpass',q:.6,freqEnd:260});
    this.tone(150,36,.42,'sine',.9);
    this.tone(310,90,.2,'square',.3,.015,{harm:.2});},
  jump(){if(!this._gate('jump',70))return;const p=1+rand(-.05,.05);
    this.noise(.2,.3,700,0,{type:'bandpass',q:1.2,freqEnd:2400,atk:.015});
    this.tone(240*p,620*p,.24,'square',.2,0,{harm:.35});
    this.tone(120*p,300*p,.22,'sine',.28);},
  scrape(){if(!this._gate('scrape',220))return;
    this.noise(.32,.4,900,0,{type:'bandpass',q:.6,freqEnd:300});
    this.tone(140,60,.28,'triangle',.4);},
  crateSmash(){if(!this._gate('crateSmash',160))return;
    this.noise(.3,.58,1700,0,{type:'bandpass',q:.55,freqEnd:340});
    this.noise(.12,.34,4200,0,{type:'highpass'});
    this.tone(190,58,.3,'triangle',.5);
    [.05,.12].forEach(w=>this.noise(.09,.2,2400,w,{type:'bandpass',q:1.3}));},
  infect(){this.duck(.78,.35);
    this.tone(118,58,.55,'sawtooth',.42,0,{harm:.3});
    this.tone(124,63,.55,'sawtooth',.3,.02);
    this.noise(.4,.34,620,0,{type:'bandpass',q:.8,freqEnd:220});
    this.tone(59,34,.5,'sine',.5);},
  whistle(){[0,.24].forEach(w=>{
      this.tone(2150,2380,.18,'square',.15,w,{harm:.35});
      this.noise(.16,.07,5200,w,{type:'highpass'});});},
  beep(hi){if(!this._gate('beep',90))return;const f=hi?1240:780;
    this.tone(f,f,.13,'square',.26,0,{harm:.5});
    this.tone(f/2,f/2,.13,'triangle',.22);},
  goal(){this.duck(.8,.4);this.thump(.4);
    [523,659,784,1046].forEach((f,i)=>
      this.tone(f,f,.3,'triangle',.34,i*.1,{harm:.5}));
    this.noise(.9,.2,2600,.08,{type:'bandpass',q:.5,atk:.06});},
  cheer(){this.duck(.82,.5);
    this.noise(1.25,.3,2400,0,{type:'bandpass',q:.45,atk:.09});
    this.noise(.8,.16,4200,.12,{type:'highpass',atk:.08});
    [392,523,659,784].forEach((f,i)=>
      this.tone(f,f,.38,'triangle',.32,i*.12,{harm:.5}));
    [.0,.24,.48].forEach(w=>this.tone(98,52,.18,'sine',.4,w));},
  fall(){this.tone(760,84,.6,'sawtooth',.2,0,{harm:.25});
    this.noise(.5,.16,1400,0,{type:'bandpass',q:1,freqEnd:300});
    this.tone(150,44,.24,'sine',.55,.52); // baque no fim da queda
    this.noise(.18,.3,480,.52,{freqEnd:160});},
  horn(){this.duck(.8,.35);
    [392,494,587].forEach(f=>this.tone(f,f,.42,'sawtooth',.2,0,{harm:.35}));
    this.tone(196,196,.42,'triangle',.34);
    this.noise(.3,.12,1800,0,{type:'bandpass',q:.7});},
  emote(i){const base=[520,740,300,880][i||0],p=1+rand(-.03,.03);
    this.tone(base*p,base*1.55*p,.18,'triangle',.3,0,{harm:.45});
    this.tone(base/2*p,base*.75*p,.16,'sine',.24);
    this.noise(.05,.08,3600,0,{type:'highpass'});},
  cash(){if(!this._gate('cash',80))return;this.duck(.86,.22);
    [988,1319,1568].forEach((f,i)=>this.tone(f,f,.16,'triangle',.3,i*.055,{harm:.5}));
    this.noise(.12,.12,5200,0,{type:'highpass'});},
  alarm(){if(!this._gate('alarm',240))return;this.duck(.72,.4);
    [880,659,880,659].forEach((f,i)=>this.tone(f,f,.13,'square',.2,i*.12,{harm:.2}));
    this.noise(.4,.1,2400,0,{type:'bandpass',q:2});},
  /* ---- assalto ao banco: caixa registradora, sirene, batida, ouro ---- */
  register(){if(!this._gate('register',120))return;this.duck(.84,.3);
    this.noise(.05,.3,3400,0,{type:'bandpass',q:1.2});
    this.tone(1568,1568,.24,'triangle',.3,.05,{harm:.6});
    this.tone(2093,2093,.3,'triangle',.24,.13,{harm:.55});
    this.noise(.16,.14,6200,.1,{type:'highpass'});
    this.tone(392,392,.14,'triangle',.2,0);},
  siren(near){if(!this._gate('siren',near?520:1100))return;
    const v=near?.17:.085;
    [0,.16].forEach((w,i)=>this.tone(i?659:880,i?659:880,.15,'triangle',v,w,{harm:.3}));},
  crash(){if(!this._gate('crash',220))return;this.duck(.62,.5);
    this.noise(.1,.55,5200,0,{type:'highpass'});
    this.noise(.42,.6,900,0,{freqEnd:160});
    this.tone(140,36,.45,'sine',.85);
    [.07,.15].forEach(w=>this.noise(.12,.3,2800,w,{type:'bandpass',q:1.6}));},
  gold(){if(!this._gate('gold',110))return;this.duck(.86,.25);
    [1319,1568,2093].forEach((f,i)=>this.tone(f,f,.2,'triangle',.3,i*.06,{harm:.6}));
    this.noise(.18,.12,7000,.06,{type:'highpass'});},
  engine(){if(!this._gate('engine',260))return;this.duck(.8,.45);
    this.tone(82,248,.5,'sawtooth',.34,0,{harm:.5});
    this.tone(164,496,.5,'square',.16,0,{harm:.3});
    this.noise(.5,.2,700,0,{type:'bandpass',q:.8,freqEnd:2400});},
  kick(carga){if(!this._gate('kick',90))return;this.duck(.82,.25);
    this.tone(150+(carga||0)*70,44,.22,'sine',.62);
    this.noise(.14,.34,520,0,{freqEnd:150});},
  fanfare(){this.duck(.78,.7);
    [392,523,659,784,1046].forEach((f,i)=>
      this.tone(f,f,.46,'triangle',.34,i*.13,{harm:.55}));
    [196,262,330].forEach((f,i)=>this.tone(f,f,.5,'sine',.3,i*.13));
    this.noise(1.5,.24,3000,.15,{type:'bandpass',q:.45,atk:.08});
    [.0,.26,.52,.78].forEach(w=>this.tone(98,50,.2,'sine',.44,w));},
  /* Música: trilhas de verdade do Luciano, na pasta Sons/.
     Aqui só delega; intensidade dinâmica é ajustada no updateHost. */
  startMusic(){if(window.Trilhas)Trilhas.tocar(Trilhas.atual()||'lobby',1);},
  stopMusic(){if(window.Trilhas)Trilhas.parar();}
};
/* Música/efeitos SÓ no site (pedido do Luciano, 26/12/2026):
   trocou de aba/app, minimizou, bloqueou ou fechou -> para tudo
   (pausa as trilhas e suspende o contexto). Voltou -> retoma a
   trilha da tela atual se o SOM estiver ON; se o navegador exigir
   gesto, o pointerdown abaixo retoma no primeiro toque. */
function audioSaiuDoSite(){
  Sound.fora=true;
  if(window.Trilhas)Trilhas.suspender();
  if(Sound.ctx&&Sound.ctx.state==='running')Sound.ctx.suspend();
}
function audioVoltouAoSite(){
  if(document.hidden)return;
  const estavaFora=Sound.fora;Sound.fora=false;
  if(!estavaFora||!Sound.on)return;
  Sound.resume();
  if(window.Trilhas)Trilhas.voltar();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)audioSaiuDoSite();else audioVoltouAoSite();});
addEventListener('pagehide',audioSaiuDoSite);
addEventListener('pageshow',audioVoltouAoSite);
document.addEventListener('freeze',audioSaiuDoSite);
document.addEventListener('resume',audioVoltouAoSite);
document.addEventListener('pointerdown',()=>{if(!document.hidden&&Sound.fora)audioVoltouAoSite();Sound.resume();
  // tela inicial/grid/personalizar: música de tutorial (pedido do Luciano)
  if(window.Trilhas&&role!=='player'&&
     ['scr-menu','scr-pick','scr-customize'].some(id=>$('#'+id).classList.contains('on')))
    Trilhas.tocar('tutorial',.8);
  else if(window.Trilhas)Trilhas.retomar();},{passive:true});

/* ================= FUNDO =================
   Azul royal alegre em todas as telas (27/12/2026): losangos em tons
   de azul animados, combinando com as capas cartoon claras. */
(function(){const c=$('#bgfx'),x=c.getContext('2d');let W,H,parts=[],mix=1,lastT=0,layerCache=null;
  const cols=['#FF4F85','#42DDB0','#FFCA45','#FF9F45','#7757F5','#FFFFFF'];
  function rs(){W=c.width=innerWidth;H=c.height=innerHeight;layerCache=null;}
  addEventListener('resize',rs);rs();
  for(let i=0;i<80;i++)parts.push({x:Math.random(),y:Math.random(),s:rand(4,11),v:rand(.008,.03),
    r:rand(0,6.3),vr:rand(-.02,.02),col:pick(cols),ph:rand(0,6.3)});
  const confete=[];for(let i=0;i<95;i++)confete.push({x:Math.random(),y:Math.random(),
    s:rand(6,14),v:rand(.02,.055),r:rand(0,6.3),vr:rand(-.05,.05),col:pick(cols),
    ph:rand(0,6.3),shape:i%3});
  const nuvens=[];for(let i=0;i<7;i++)nuvens.push({x:Math.random(),y:.04+Math.random()*.3,
    s:rand(.7,1.5),v:rand(6,15)});
  const baloes=[];for(let i=0;i<6;i++)baloes.push({x:.06+i*.17+rand(-.03,.03),
    seed:Math.random(),v:rand(26,44),col:cols[i%cols.length],s:rand(.8,1.25),ph:rand(0,6.3)});
  const flores=[];for(let i=0;i<70;i++)flores.push({x:Math.random(),y:Math.random(),col:pick(cols)});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;


  /* Anti tela preta/travamento (26/12/2026): antes cada frame
     redesenhava ~170 losangos + 3 gradientes em tela cheia fora da
     partida — longtasks de 50-90ms (CPU estrangulada) disputando com
     a troca de tela. Agora: padrão de losangos pré-renderizado num
     tile (desliza igual, sem emenda), camadas estáticas em cache e
     teto de 30fps no fundo. Mesmo visual, custo de poucos drawImage. */
  const tileCache={};let lastDraw=0;
  function diamondTile(tons){
    const key=tons.join(',');
    if(tileCache[key])return tileCache[key];
    const c=document.createElement('canvas');c.width=96;c.height=156;
    const g=c.getContext('2d');
    const dia=(cx,cy,col)=>{g.fillStyle=col;g.beginPath();
      g.moveTo(cx,cy-78);g.lineTo(cx+48,cy);g.lineTo(cx,cy+78);
      g.lineTo(cx-48,cy);g.closePath();g.fill();};
    [[0,0],[96,0],[0,156],[96,156]].forEach(([cx,cy])=>dia(cx,cy,tons[0]));
    [[48,78],[-48,78],[144,78]].forEach(([cx,cy])=>dia(cx,cy,tons[1]));
    tileCache[key]=c;return c;}
  function layers(){
    if(layerCache)return layerCache;
    const mk=fn=>{const c=document.createElement('canvas');
      c.width=W;c.height=H;fn(c.getContext('2d'));return c;};
    const vinheta=g=>{const vg=g.createLinearGradient(0,0,0,H);
      vg.addColorStop(0,'rgba(147,197,253,.16)');
      vg.addColorStop(1,'rgba(10,30,90,.38)');
      g.fillStyle=vg;g.fillRect(0,0,W,H);};
    layerCache={
      baseEscuro:mk(g=>{const gr=g.createLinearGradient(0,0,0,H);
        gr.addColorStop(0,'#2f6bff');gr.addColorStop(.55,'#1d4ed8');
        gr.addColorStop(1,'#1e40af');g.fillStyle=gr;g.fillRect(0,0,W,H);}),
      baseClaro:mk(g=>{const gr=g.createLinearGradient(0,0,0,H);
        gr.addColorStop(0,'#2f6bff');gr.addColorStop(.55,'#1d4ed8');
        gr.addColorStop(1,'#1e40af');g.fillStyle=gr;g.fillRect(0,0,W,H);}),
      overEscuro:mk(g=>{vinheta(g);
        const glow=g.createRadialGradient(W/2,H*.3,10,W/2,H*.3,Math.min(W,H)*.85);
        glow.addColorStop(0,'rgba(147,197,253,.28)');
        glow.addColorStop(.5,'rgba(56,189,248,.14)');
        glow.addColorStop(1,'rgba(56,189,248,0)');
        g.fillStyle=glow;g.fillRect(0,0,W,H);}),
      overClaro:mk(vinheta)};
    return layerCache;}
  function stack(base,tons,over,t,alpha){
    const L=layers();
    x.globalAlpha=alpha;x.drawImage(L[base],0,0);
    const ox=((t||0)*0.028)%96,oy=((t||0)*0.016)%156;
    x.save();x.translate(ox-96,oy-156);
    x.fillStyle=x.createPattern(diamondTile(tons),'repeat');
    x.globalAlpha=alpha*(0.96+0.04*Math.sin((t||0)/1100));
    x.fillRect(0,0,W+192,H+312);x.restore();
    x.globalAlpha=alpha;x.drawImage(L[over],0,0);x.globalAlpha=1;}
  function fundoEscuro(t){stack('baseEscuro',['#2b63f2','#2456dd'],'overEscuro',t,1);}
  function fundoClaro(t){
    // tela inicial: só o padrão de losangos azuis animado
    // (sem balões, sem mar, sem confete — pedido do Luciano)
    stack('baseClaro',['#2b63f2','#2456dd'],'overClaro',t,1);}
  (function loop(t){requestAnimationFrame(loop);
    if(document.hidden)return;
    /* Performance (26/12/2026): em partida no host (e no controle do
       celular) o fundo congela — repintar a tela cheia atrás da arena
       custava ~17 FPS. O último quadro fica como está; ao voltar pro
       lobby/menu a animação retoma de onde parou. */
    const emPartida=($('#scr-host').classList.contains('on')&&
        $('#lobby-panel').style.display==='none')||
      $('#scr-pad').classList.contains('on');
    if(emPartida){lastT=t;return;}
    if(t-lastDraw<33)return; // fundo a 30fps: losango desliza igual
    lastDraw=t;
    const dt=Math.min(.05,(t-lastT)/1000||0);lastT=t;
    const target=$('#scr-menu').classList.contains('on')?1:0;
    mix+=clamp(target-mix,-dt*2.4,dt*2.4);
    if(mix<1)fundoEscuro(reduced?0:t);
    if(mix>0){x.save();x.globalAlpha=mix;fundoClaro(reduced?0:t);x.restore();}
  })(0);
})();

/* ================= ESTADO / SOCKET ================= */
const socket=window.io();
let role=null; // 'host' | 'player'
const Me={id:null,name:'',avatar:null,code:''};
/* Skin predefinida: montada na tela inicial, salva neste aparelho e usada
   automaticamente ao criar sala (jogando no host) e ao entrar com
   código/QR. Não se personaliza em nenhum outro lugar. */
const HERO_KEY='party-club-heroi';
function cloneAvatar(av){return Object.assign({},av);}
function validAvatar(raw){
  if(!raw||typeof raw!=='object')return null;
  const face=FACES.find(f=>f.id===raw.face),hat=HATS.find(h=>h.id===raw.hat);
  /* Rosto/chapéu que este aparelho ainda não conhece (imagem nova na pasta,
     lista da API ainda carregando): se vier o caminho da imagem junto e ele
     for do próprio jogo, mantém id + caminho em vez de resetar pro padrão
     — é o que permite o herói do celular aparecer igual no host. */
  const safeId=v=>(typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(v))?v:null;
  const safeSrc=v=>{
    if(typeof v!=='string'||v.length>300)return null;
    if(/^(caras|chapeus|assets)\/[^\s"'<>\\]+$/.test(v)&&!v.includes('..'))return v;
    if(/^https:\/\/raw\.githubusercontent\.com\/ArthurKaleb\/PartyUp\/[^\s"'<>\\]+$/.test(v))return v;
    if(/^https:\/\/arthurkaleb\.github\.io\/PartyUp\/[^\s"'<>\\]+$/.test(v))return v;
    return null;};
  const faceId=face?face.id:safeId(raw.face),faceImg=face?face.src:safeSrc(raw.faceSrc);
  const hatId=hat?hat.id:safeId(raw.hat),hatImg=hat?hat.src:safeSrc(raw.hatSrc);
  return {shape:SHAPES.includes(raw.shape)?raw.shape:'square',
    color:COLORS[raw.color]?raw.color:'pink',
    face:faceImg&&faceId?faceId:FACES[0].id,faceSrc:faceImg||FACES[0].src,
    hat:hatImg&&hatId?hatId:'nenhum',hatSrc:hatImg||undefined,
    hatSize:hatSize(raw),hatAlt:hatAlt(raw),faceSize:faceSize(raw),faceAlt:faceAlt(raw)};
}
function saveHero(){try{localStorage.setItem(HERO_KEY,JSON.stringify(Me.avatar));}catch(e){}}
(function loadHero(){
  let saved=null;
  try{saved=validAvatar(JSON.parse(localStorage.getItem(HERO_KEY)||localStorage.getItem('party-up-heroi')||'null'));}catch(e){}
  Me.avatar=saved||randomAvatar();
  saveHero(); // grava na chave nova (migra a skin do Party Up) / sorteia na 1ª vez
})();

/* ================= PERSONALIZAÇÃO (só via tela inicial) ================= */
function buildCustomize(box,previewId,onChange){
  /* Sistema de ABAS igual ao SUPER DUPER: FORMA / COR / ROSTO / CHAPÉU,
     uma categoria por vez; prévia fixa fora daqui, atualizando ao vivo. */
  box.innerHTML='';
  const TABS=[['forma','FORMA'],['cor','COR'],['rosto','ROSTO'],['chapeu','CHAPÉU']];
  let active=box.dataset.tab||'forma';
  if(!TABS.some(t=>t[0]===active))active='forma';
  const bar=document.createElement('div');bar.className='custom-tabs';
  bar.setAttribute('role','tablist');box.appendChild(bar);
  const panels={};
  TABS.forEach(([id,label])=>{
    const t=document.createElement('button');t.type='button';t.className='custom-tab';
    t.textContent=label;t.dataset.tab=id;t.setAttribute('role','tab');
    t.onclick=()=>{active=id;box.dataset.tab=id;Sound.select();paint();};
    bar.appendChild(t);
    const p=document.createElement('div');p.className='custom-panel';p.dataset.panel=id;
    box.appendChild(p);panels[id]=p;
  });
  let paint=()=>{
    bar.querySelectorAll('.custom-tab').forEach(t=>{
      t.classList.toggle('on',t.dataset.tab===active);
      t.setAttribute('aria-selected',t.dataset.tab===active?'true':'false');});
    Object.entries(panels).forEach(([id,p])=>p.classList.toggle('on',id===active));
  };
  let shapeRow=null;
  const redrawShapes=()=>{if(!shapeRow)return;
    [...shapeRow.children].forEach((b,i)=>{const old=b.querySelector('canvas');
      const c=heroCanvas({...Me.avatar,shape:SHAPES[i],hat:'nenhum',hatSrc:undefined},40);
      c.style.width=c.style.height='46px';
      if(old)b.replaceChild(c,old);else b.appendChild(c);});};
  const mk=(panelId,label,items,render,get,set)=>{
    const row=document.createElement('div');row.className='pick-row';
    panels[panelId].appendChild(row);
    items.forEach(it=>{const b=document.createElement('button');b.type='button';b.className='pick';
      b.setAttribute('aria-label',label+' '+(it.name||it.id));render(b,it);
      if(get()===it.id)b.classList.add('sel');
      b.onclick=()=>{set(it);row.querySelectorAll('.pick').forEach(x=>x.classList.remove('sel'));
        b.classList.add('sel');Sound.select();redrawShapes();onChange&&onChange();};
      row.appendChild(b);});
    return row;
  };
  /* Barras de ajuste (chapéu e rosto): altura (sobe/desce) e tamanho,
     amarelas, lado a lado, VOLTAR AO PADRÃO full width. Prévia ao vivo
     (animatePreview lê Me.avatar); valores salvos na skin e na rede. */
  const mkAdj=(panel,altLabel,tamLabel,altMin,altMax,tamMin,tamMax,getAlt,setAlt,getTam,setTam,onReset,isOff)=>{
    const adj=document.createElement('div');adj.className='hat-adj';
    const mkBar=(label,min,max,get,set)=>{
      const row=document.createElement('label');row.className='hat-bar';
      const lab=document.createElement('span');lab.textContent=label;row.appendChild(lab);
      const inp=document.createElement('input');inp.type='range';
      inp.min=min;inp.max=max;inp.step=1;inp.value=get();
      inp.setAttribute('aria-label',label);
      inp.oninput=()=>{set(Number(inp.value));Sound.tick();onChange&&onChange();};
      row.appendChild(inp);adj.appendChild(row);return inp;};
    const barAlt=mkBar(altLabel,altMin,altMax,getAlt,setAlt);
    const barTam=mkBar(tamLabel,tamMin,tamMax,getTam,setTam);
    const reset=document.createElement('button');reset.type='button';
    reset.className='hat-reset';reset.textContent='VOLTAR AO PADRÃO';
    reset.onclick=()=>{onReset();refresh();Sound.back();onChange&&onChange();};
    adj.appendChild(reset);panel.appendChild(adj);
    const refresh=()=>{const off=isOff&&isOff();
      barAlt.value=getAlt();barTam.value=getTam();
      barAlt.disabled=barTam.disabled=reset.disabled=!!off;
      adj.classList.toggle('off',!!off);};
    refresh();return refresh;};
  let refreshHatAdj=()=>{};
  /* Anti tela preta (26/12/2026): cada aba só é construída na primeira
     vez que abre. Antes as 4 abas nasciam juntas — ~40 ícones gel com
     EPX síncrono travavam a troca de tela por segundos no celular.
     Com cache + pré-aquecimento em idle (prewarm), abrir é instantâneo. */
  const built={};
  const builders={
    forma(){shapeRow=mk('forma','FORMATO',SHAPES.map(id=>({id,name:SHAPE_NAMES[id]})),(b,it)=>{
      const c=heroCanvas({...Me.avatar,shape:it.id,hat:'nenhum',hatSrc:undefined},40);
      c.style.width=c.style.height='46px';b.appendChild(c);},
      ()=>Me.avatar.shape,it=>Me.avatar.shape=it.id);},
    cor(){mk('cor','COR',COLOR_IDS.map(id=>({id,name:COLOR_NAMES[id]})),(b,it)=>{const s=document.createElement('span');
      s.className='sw';const c=COLORS[it.id];
      s.style.background='linear-gradient(145deg,'+shade(c,46)+','+c+' 55%,'+shade(c,-36)+')';
      b.appendChild(s);},
      ()=>Me.avatar.color,it=>Me.avatar.color=it.id);},
    rosto(){mk('rosto','ROSTO',FACES,(b,it)=>{b.appendChild(gelIcon(it.src));},
      ()=>Me.avatar.face,it=>{Me.avatar.face=it.id;Me.avatar.faceSrc=it.src;});
      mkAdj(panels.rosto,'ALTURA DO ROSTO','TAMANHO DO ROSTO',
        -15,15,55,125,
        ()=>Math.round(faceAlt(Me.avatar)*100),v=>Me.avatar.faceAlt=v/100,
        ()=>Math.round(faceSize(Me.avatar)*100),v=>Me.avatar.faceSize=v/100,
        ()=>{Me.avatar.faceSize=FACE_SIZE_DEF;Me.avatar.faceAlt=0;},null);},
    chapeu(){mk('chapeu','CHAPÉU',HATS,(b,it)=>{if(it.src){b.appendChild(gelIcon(it.src));}
      else b.innerHTML='<span class="none-x">∅</span>';},
      ()=>Me.avatar.hat,it=>{Me.avatar.hat=it.id;Me.avatar.hatSrc=it.src||undefined;refreshHatAdj();});
      refreshHatAdj=mkAdj(panels.chapeu,'ALTURA DO CHAPÉU','TAMANHO DO CHAPÉU',
        -15,15,50,115,
        ()=>Math.round(hatAlt(Me.avatar)*100),v=>Me.avatar.hatAlt=v/100,
        ()=>Math.round(hatSize(Me.avatar)*100),v=>Me.avatar.hatSize=v/100,
        ()=>{Me.avatar.hatSize=HAT_SIZE_DEF;Me.avatar.hatAlt=0;},
        ()=>Me.avatar.hat==='nenhum');},
  };
  const buildPanel=id=>{if(!built[id]){built[id]=true;builders[id]();}};
  const paint0=paint;
  paint=()=>{buildPanel(active);paint0();};
  const rnd=document.createElement('button');rnd.type='button';rnd.className='btn-orange big-cta custom-random';
  rnd.textContent='SURPREENDA-ME! (herói aleatório)';
  rnd.onclick=()=>{Me.avatar=randomAvatar();Sound.coin();
    buildCustomize(box,previewId,onChange);onChange&&onChange();};
  const actions=document.querySelector('.custom-actions');
  /* buildCustomize roda a cada abertura e a cada SURPREENDA-ME:
     sem remover o antigo, o botão duplicava a cada vez (foto 26/12). */
  document.querySelectorAll('.custom-random').forEach(b=>b.remove());
  if(actions)actions.insertBefore(rnd,actions.firstChild);else box.appendChild(rnd);
  paint();
}
let previewAnim=0;
function animatePreview(id){cancelAnimationFrame(previewAnim);
  const c=document.getElementById(id);if(!c)return;const x=c.getContext('2d');
  (function loop(t){previewAnim=requestAnimationFrame(loop);
    if(!c.offsetParent)return;
    const w=c.width,h=c.height,cyc=(t%1900)/1900;
    // ciclo: respira, antecipa (achata), pula esticando, pousa achatando
    let bob=Math.sin(t/280)*h*.018,sq=Math.sin(t/280)*.035;
    if(cyc>.62&&cyc<.72){const p=(cyc-.62)/.1;sq+=.16*Math.sin(p*Math.PI);}
    else if(cyc>=.72&&cyc<.92){const p=(cyc-.72)/.2;
      bob-=Math.sin(p*Math.PI)*h*.11;sq-=.13*Math.sin(p*Math.PI);}
    else if(cyc>=.92){const p=(cyc-.92)/.08;sq+=.15*Math.sin(p*Math.PI);}
    x.clearRect(0,0,w,h);
    drawHero(x,Me.avatar,w/2,h*.60+bob,Math.min(w,h)*.44,{squash:sq});})(0);}

/* prévia do herói no botão PERSONALIZAR PERSONAGEM */
(function(){const mc=$('#menu-hero');if(!mc)return;const mx=mc.getContext('2d');
  (function loop(t){requestAnimationFrame(loop);
    if(document.hidden||!$('#scr-menu').classList.contains('on'))return;
    mx.clearRect(0,0,192,192);
    const cyc=(t%2100)/2100;let bob=Math.sin(t/300)*2.5,sq=Math.sin(t/300)*.04;
    if(cyc>.66&&cyc<.9){const p=(cyc-.66)/.24;
      bob-=Math.sin(p*Math.PI)*13;sq+=p<.18?.13*Math.sin(p/.18*Math.PI)
        :-.11*Math.sin((p-.18)/.82*Math.PI);}
    drawHero(mx,Me.avatar,96,126+bob,96,{squash:sq});})(0);})();

/* ================= MENU ================= */
const MODES=[]; // preenchido na parte dos modos
/* logo de assets/logo party club.png (arquivo do Luciano); se o arquivo não existir, mostra a desenhada */
(function(){const img=$('#logo-img'),fb=$('#logo-fallback');if(!img||!fb)return;
  const fallback=()=>{img.hidden=true;fb.hidden=false;};
  img.addEventListener('error',fallback);
  if(img.complete&&!img.naturalWidth)fallback();})();
/* ===== TELA CHEIA no celular (26/12/2026) =====
   O navegador NÃO deixa forçar tela cheia ao abrir a página: a
   Fullscreen API exige um gesto do usuário. Então: botão ⛶ discreto
   no canto da tela inicial + tentativa automática em QUALQUER botão
   do menu (criar/entrar/personalizar), SÓ em aparelho de toque —
   no computador nada automático, lá é F11 manual. SEM travar a
   orientação (pedido do Luciano): tela cheia sim, virar a tela é
   escolha da pessoa; durante a partida em pé aparece o aviso
   "deite o celular" (updateRotateHint). iPhone/Safari não tem tela cheia de elemento:
   lá o caminho é o PWA (manifest + metas no index) — "Adicionar à
   Tela de Início" abre sem as barras. Fallback sempre gracioso. */
const FS={supported:!!(document.documentElement.requestFullscreen||
    document.documentElement.webkitRequestFullscreen),
  get on(){return !!(document.fullscreenElement||document.webkitFullscreenElement);},
  enter(){
    const el=document.documentElement;
    const req=el.requestFullscreen?el.requestFullscreen({navigationUI:'hide'})
      :el.webkitRequestFullscreen?Promise.resolve(el.webkitRequestFullscreen()):null;
    if(!req)return Promise.reject(new Error('sem fullscreen'));
    return Promise.resolve(req).catch(()=>el.requestFullscreen&&el.requestFullscreen());},
  exit(){const ex=document.exitFullscreen||document.webkitExitFullscreen;
    if(ex)ex.call(document);},
  toggle(){
    if(this.on){this.exit();return Promise.resolve(true);}
    return this.enter().then(()=>true).catch(()=>false);},
  /* qualquer botão do menu: só em aparelho de toque/celular;
     computador/TV nada automático (F11 manual). Já em tela cheia
     não faz nada (não sai nem pisca); recusa do navegador é
     silenciosa aqui — aviso só no botão dedicado ⛶. */
  autoStart(){
    if(this.on||!this.supported)return;
    if(!matchMedia('(pointer:coarse)').matches)return;
    /* espera a tela nova pintar antes do resize do fullscreen —
       pedir junto com a troca gerava flash preto no Android.
       A ativação transitória do toque dura segundos, 420ms é seguro. */
    setTimeout(()=>{if(!this.on)this.enter().catch(()=>{});},420);}};
$('#m-host').onclick=()=>{Sound.resume();Sound.confirm();FS.autoStart();openPick(false);};
$('#m-join').onclick=()=>{Sound.resume();Sound.click();FS.autoStart();openJoin();};
$('#m-customize').onclick=()=>{Sound.resume();Sound.click();FS.autoStart();openCustomize();};
function openCustomize(){
  show('scr-customize');
  animatePreview('custom-preview');
  /* constrói depois do primeiro quadro pintado: a tela aparece na
     hora (roxa, com título e prévia) e a grade entra em seguida */
  requestAnimationFrame(()=>setTimeout(()=>{
    if($('#scr-customize').classList.contains('on'))
      buildCustomize($('#customize-box'),'custom-preview',saveHero);},0));
}
function closeCustomize(salvar){
  saveHero();if(salvar===false)Sound.back();else Sound.confirm();show('scr-menu');
  toast('Herói salvo! Ele já entra pronto em toda partida.');
}
$('#custom-done').onclick=()=>closeCustomize(true);
$('#custom-back').onclick=()=>closeCustomize(false);
$('#join-back').onclick=()=>{Sound.back();show('scr-menu');};
function openJoin(code){
  show('scr-join');
  if(code)$('#join-code').value=code;
  animatePreview('hero-preview'); // só mostra o herói predefinido; montar é na tela inicial
  if(!$('#join-name').value)$('#join-name').focus();
}
$('#join-btn').onclick=()=>{
  const name=$('#join-name').value.trim()||'Herói';
  const code=$('#join-code').value.trim().toUpperCase();
  if(!code){Sound.error();$('#join-err').textContent='Digite o código que aparece na TV.';return;}
  Sound.confirm();Me.name=name;Me.code=code;
  const btn=$('#join-btn');btn.disabled=true;btn.textContent='CONECTANDO…';btn.classList.add('btn-wait');$('#join-err').textContent='';
  socket.emit('player:join',{code,name,avatar:cloneAvatar(Me.avatar)},res=>{
    btn.disabled=false;btn.textContent='ENTRAR NO PARTY CLUB';btn.classList.remove('btn-wait');
    if(!res||!res.ok){Sound.error();$('#join-err').textContent=(res&&res.error)||'Não consegui entrar. Confira o código e tente de novo.';return;}
    role='player';Me.id=res.id;Me.code=res.code;
    $('#pad-name').textContent=name.toUpperCase();
    drawPadHero();show('scr-pad');Sound.cheer();requestWakeLock();
    if(window.Trilhas)Trilhas.parar();
    if(pad.applyOpts)setTimeout(pad.applyOpts,60);
    padBanner('VOCÊ ENTROU!','Ande à vontade — o host já começa o Party Club.');
    if(navigator.vibrate)navigator.vibrate(60);
  });
};
function drawPadHero(){const c=$('#pad-hero'),x=c.getContext('2d');
  x.clearRect(0,0,92,92);drawHero(x,Me.avatar,46,60,54,{noShadow:true});}

/* ================= CONTROLE (PAD) ================= */
const pad={input:{x:0,y:0},lost:false,phase:'lobby',mode:'',flags:0,dashLabel:'💪 OMBRADA!',dashCdMax:1.35};
function padBanner(t,s,danger){$('#pad-bt').textContent=t;$('#pad-bs').textContent=s||'';
  $('#pad-banner').classList.toggle('danger',!!danger);}
(function(){const zone=$('#joy-zone'),base=$('#joy-base'),knob=$('#joy-knob');
  let pid=null,cx=0,cy=0;
  function setKnob(dx,dy){knob.style.left=(cx+dx-33)+'px';knob.style.top=(cy+dy-33)+'px';}
  /* Limite de viagem (pedido do Arthur): a base segue o dedo, mas só
     dentro da zona do joystick (58% do lado dela) com a base inteira
     visível + 8px de respiro. Teimando arrastando pra direita, ela
     para na fronteira — nunca vai parar do lado do botão de ação
     (que fica no outro lado; no modo canhoto a zona troca de lado e
     o limite acompanha). Na fronteira a magnitude continua 1. */
  function clampBase(r){
    const m=83; // raio da base (75) + respiro (8)
    const ox=cx,oy=cy;
    cx=r.width>m*2?clamp(cx,m,r.width-m):r.width/2;
    cy=r.height>m*2?clamp(cy,m,r.height-m):r.height/2;
    return cx!==ox||cy!==oy;}
  /* Sempre visível (pedido do Arthur, 30/12/2026): soltou o dedo, o
     joystick NÃO some — volta animado pra posição inicial (canto de
     baixo do lado dele, knob no centro) e fica aparecendo. Tocando de
     novo em qualquer lugar da zona, a base nasce no dedo e segue com
     o limite de viagem de sempre. No modo fixo, a casa é o centro
     fixo. Só existe na tela do controle (scr-pad): menu/personalizar
     nem têm essa tela aberta. */
  let returnT=0;
  function showHome(animate){
    if(pid!==null)return;
    const r=zone.getBoundingClientRect();
    if(!r.width||!r.height)return;
    const h=(pad.fixedJoy&&pad.fixedCenter)
      ?{x:pad.fixedCenter.cx,y:pad.fixedCenter.cy}
      :{x:pad.lefty?r.width-105:105,y:r.height-105};
    cx=h.x;cy=h.y;clampBase(r);
    base.style.display=knob.style.display='block';
    $('#joy-hint').style.display='none';
    clearTimeout(returnT);
    base.classList.toggle('returning',!!animate);
    knob.classList.toggle('returning',!!animate);
    if(animate)returnT=setTimeout(()=>{
      base.classList.remove('returning');knob.classList.remove('returning');},360);
    base.style.left=(cx-75)+'px';base.style.top=(cy-75)+'px';setKnob(0,0);}
  pad.joyShowHome=showHome;
  zone.addEventListener('pointerdown',e=>{if(pid!==null)return;pid=e.pointerId;
    clearTimeout(returnT);
    base.classList.remove('returning');knob.classList.remove('returning');
    const r=zone.getBoundingClientRect();
    if(pad.fixedJoy&&pad.fixedCenter){cx=pad.fixedCenter.cx;cy=pad.fixedCenter.cy;}
    else{cx=e.clientX-r.left;cy=e.clientY-r.top;clampBase(r);}
    base.style.display=knob.style.display='block';
    base.style.left=(cx-75)+'px';base.style.top=(cy-75)+'px';setKnob(0,0);
    $('#joy-hint').style.display='none';zone.setPointerCapture(pid);});
  zone.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;
    const r=zone.getBoundingClientRect();let dx=e.clientX-r.left-cx,dy=e.clientY-r.top-cy;
    let d=Math.hypot(dx,dy);const max=46;
    /* Saturação (30/12/2026, achado do Arthur): direção sai do vetor
       CRU do dedo e a magnitude satura em 1 no raio — passar do raio
       nunca diminui a velocidade. Antes dx/dy eram cortados no raio
       e depois divididos pela distância total (dx/d), então quanto
       mais o dedo passava, mais devagar andava. */
    let ux=d?dx/d:0,uy=d?dy/d:0,naFronteira=false;
    if(d>max&&!(pad.fixedJoy&&pad.fixedCenter)){
      /* base flutuante acompanha o excesso: o knob fica na borda,
         colado no dedo, e a direção gira junto sem perder força.
         No modo fixo a base fica onde está (magnitude idem).
         Batendo no limite de viagem, a base para na fronteira e o
         vetor é recalculado dela pro dedo: direção aponta pro dedo,
         knob fica na borda nessa direção e a magnitude segue 1
         enquanto o dedo estiver além do raio — sem invadir o botão. */
      cx+=dx-ux*max;cy+=dy-uy*max;
      naFronteira=clampBase(r);
      base.style.left=(cx-75)+'px';base.style.top=(cy-75)+'px';
      if(naFronteira){dx=e.clientX-r.left-cx;dy=e.clientY-r.top-cy;
        d=Math.hypot(dx,dy);ux=d?dx/d:0;uy=d?dy/d:0;}}
    base.classList.toggle('limit',naFronteira&&d>=max);
    setKnob(ux*Math.min(d,max),uy*Math.min(d,max));
    knob.classList.toggle('max',d>=max);base.classList.toggle('max',d>=max);
    const dead=5,mag=d<dead?0:Math.pow(clamp((d-dead)/(max-dead),0,1),.72); // curva: responde cedo, sem precisar empurrar até o fim
    const nx=ux*mag,ny=uy*mag;
    if(Math.abs(nx-pad.input.x)>.01||Math.abs(ny-pad.input.y)>.01){
      pad.input={x:nx,y:ny};socket.emit('player:input',pad.input);}});
  const end=e=>{if(e.pointerId!==pid)return;pid=null;
    knob.classList.remove('max');base.classList.remove('max','limit');
    showHome(true); // soltou: volta animado pra casa, visível (não some)
    pad.input={x:0,y:0};socket.emit('player:input',pad.input);};
  zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
  const dash=$('#dash-btn');
  $$('#emote-row button').forEach(b=>b.addEventListener('pointerdown',e=>{
    e.preventDefault();socket.emit('player:emote',{e:+b.dataset.emote});
    Sound.emote(+b.dataset.emote);if(navigator.vibrate)navigator.vibrate(15);}));
  dash.addEventListener('pointerdown',e=>{e.preventDefault();
    if(pad.lost){socket.emit('player:reconnect',{});padBanner('RECONECTANDO…','Segura aí, herói!');return;}
    socket.emit('player:dash',{down:true});Sound.dash();
    if(navigator.vibrate)navigator.vibrate(25);
    dash.classList.remove('cool');void dash.offsetWidth;
    dash.style.animationDuration=(pad.dashCdMax||1.35)+'s';
    dash.classList.add('cool');
    clearTimeout(dash._coolT);
    dash._coolT=setTimeout(()=>dash.classList.remove('cool'),(pad.dashCdMax||1.35)*1000);});
  const dashUp=e=>{e.preventDefault();socket.emit('player:dash',{up:true});};
  dash.addEventListener('pointerup',dashUp);
  dash.addEventListener('pointercancel',dashUp);
})();
let leaveArmT=0;
$('#pad-leave').onclick=()=>{
  const b=$('#pad-leave');
  if(b.dataset.armed){clearTimeout(leaveArmT);delete b.dataset.armed;b.textContent='SAIR';
    socket.disconnect();role=null;show('scr-menu');toast('Você saiu da sala.');return;}
  b.dataset.armed='1';b.textContent='SAIR MESMO?';Sound.pop();
  leaveArmT=setTimeout(()=>{delete b.dataset.armed;b.textContent='SAIR';},3000);
};
/* Wake Lock: tela do celular não apaga no meio da partida (fallback silencioso) */
let padWakeLock=null;
async function requestWakeLock(){
  try{if('wakeLock'in navigator&&!padWakeLock){
    padWakeLock=await navigator.wakeLock.request('screen');
    padWakeLock.addEventListener('release',()=>{padWakeLock=null;});}}catch(e){}
}
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&role==='player')requestWakeLock();});
/* joystick fixo opcional + modo canhoto, salvos no aparelho */
(function(){
  const scr=$('#scr-pad');
  const apply=()=>{
    scr.classList.toggle('lefty',!!pad.lefty);
    $('#pad-fixed').classList.toggle('on',!!pad.fixedJoy);
    $('#pad-lefty').classList.toggle('on',!!pad.lefty);
    if(!scr.classList.contains('on'))return; // controle fechado: nada a posicionar
    const zone=$('#joy-zone'),r=zone.getBoundingClientRect();
    pad.fixedCenter=pad.fixedJoy
      ?{cx:pad.lefty?r.width-105:105,cy:r.height-105}:null;
    /* sempre visível na tela do controle, fixo ou flutuante: parado
       na posição inicial até o dedo tocar (aí nasce no dedo) */
    if(pad.joyShowHome)pad.joyShowHome(false);
  };
  try{const o=JSON.parse(localStorage.getItem('party-club-pad-opts')||'{}');
    pad.fixedJoy=!!o.fixed;pad.lefty=!!o.lefty;}catch(e){}
  const save=()=>{try{localStorage.setItem('party-club-pad-opts',
    JSON.stringify({fixed:!!pad.fixedJoy,lefty:!!pad.lefty}));}catch(e){}apply();};
  $('#pad-fixed').onclick=()=>{pad.fixedJoy=!pad.fixedJoy;Sound.click();save();};
  $('#pad-lefty').onclick=()=>{pad.lefty=!pad.lefty;Sound.click();save();};
  pad.applyOpts=apply;
  addEventListener('resize',apply); // girar/redimensionar: casa acompanha (sem roubar dedo em uso)
})();
socket.on('snap',d=>{
  if(role!=='player'||!d)return;
  pad.phase=d.ph;pad.mode=d.mode||pad.mode;
  const me=d.me||(Array.isArray(d.p)?d.p.find(p=>p[0]===Me.id):null);
  if(me){$('#pad-pts').textContent=me[2];pad.flags=me[3]||0;
    $('#pad-sub').textContent=me[4]||'pontos no total';
    if(me[5])pad.dashLabel=me[5];
    if(me[6])pad.dashCdMax=me[6];
    if(me[8]){$('#pad-name').style.color=me[8];
      $('#pad-hero').style.filter='drop-shadow(0 0 10px '+me[8]+')';}
    if(me[9]!=null)$('#pad-meta').textContent=
      '#'+me[9]+'  '+'♥'.repeat(Math.max(0,Math.min(3,me[10]==null?3:me[10])))+
      (me[11]?'  •  '+me[11]+'º lugar':'');
}
  const dash=$('#dash-btn');
  dash.textContent=pad.lost?'RECONECTAR':pad.dashLabel;
  if(d.ph==='lobby')padBanner('SALA DE ESPERA','Ande à vontade — o host já começa!');
  else if(d.ph==='intro')padBanner((d.modeName||'PRÓXIMO JOGO').toUpperCase(),d.sub||'Prepare-se…');
  else if(d.ph==='results')padBanner('FIM DA RODADA','Olha o vencedor na TV!');
  else if(d.ph==='standings')padBanner('PONTOS DO CAMPEONATO','Olha a TV — já passa sozinho!');
  else if(d.ph==='final')padBanner('TODOS OS HERÓIS!','Que Party Club! Olha a TV!');
  else if(d.ph==='play'){
    if(pad.flags&4)padBanner('A BOMBA TÁ COM VOCÊ!','Encoste em alguém pra passar!',true);
    else if(pad.flags&2)padBanner('VOCÊ VIROU FANTASMA','Jogue tomates em quem ficou!');
    else if(d.sub)padBanner((d.modeName||'').toUpperCase(),d.sub);
  }
});
socket.on('evt',d=>{if(role!=='player'||!d)return;
  if(d.k==='vib'&&navigator.vibrate)try{navigator.vibrate(d.ms||80);}catch(e){}
  if(d.k==='banner')padBanner(d.t,d.s,d.danger);
  if(d.k==='sound'&&Sound[d.s])Sound[d.s]();});
socket.on('kicked',()=>{if(role!=='player')return;role=null;show('scr-menu');
  toast('Você saiu da sala.');});
socket.on('room:closed',()=>{if(role!=='player')return;role=null;show('scr-menu');
  toast('O host fechou a sala. Até o próximo Party Club!');});
socket.on('net:lost',()=>{if(role!=='player')return;pad.lost=true;
  $('#net-dot').classList.add('bad');$('#net-txt').textContent='sem conexão';
  padBanner('CONEXÃO PERDIDA','Toque em RECONECTAR pra voltar com o mesmo herói.',true);
  $('#dash-btn').textContent='RECONECTAR';});
window.addEventListener('sd-net-status',e=>{
  const d=e.detail||{};
  if(role==='player'){
    if(d.phase==='reconnecting'){$('#net-dot').classList.add('bad');$('#net-txt').textContent='reconectando…';}
    else if(d.phase==='joined'||d.phase==='reconnected'){pad.lost=false;
      $('#net-dot').classList.remove('bad');$('#net-txt').textContent='conectado';}
  }else if(role==='host'&&d.text&&d.phase==='warn')toast(d.text);
});

/* ================= HOST / ENGINE ================= */
const W=1280,H=720;
/* Arena maior + personagem menor (26/12/2026, proporção Stickman Party):
   margens assimétricas — topo 68 por causa do HUD (61px), lados/baixo 32.
   Herói r=22 com visual 1,18× = ~52px de diâmetro (antes 69px). */
const ARENA={l:32,r:W-32,t:68,b:H-32};
/* Area jogavel do Zumbi = miolo do fundo anterior (borda de pedras
   grossa em volta). Personagem e lapide ficam DENTRO dela: o fundo da
   referencia tinha cerca bem mais pra dentro que os limites do jogo,
   e todo mundo parecia sair do cenario (correcao 27/12/2026). */
const ZUMBI_ARENA={l:102,r:W-102,t:94,b:H-92};
const HERO_R=22,HERO_VR=1.18;
/* Teto da sala (ordem do Luciano): no máximo 4 jogadores em campo em
   todos os jogos — host jogando + até 3 celulares, e os bots só completam
   até esse total. É a ÚNICA fonte do número: lobby, seletor de bots,
   entrada pelo celular (via canJoin passado pra rede) e host-jogador
   leem daqui. */
const MAX_PLAYERS=4;
/* Ajustes centrais (Fase 1 do plano de melhorias): recargas do botão
   e pontuação/ritmo de cada jogo. */
const CONFIG={
  dashCd:{ombrada:1.35,tanque:.85,tomate:1.0,salto:3.6,pintor:1.05,turbo:2.2,chute:.55},
  zumbi:{ptsPorSegundoHumano:2,bonusSobreviver:90,ptsInfeccao:20,
    saltoAviso:.45,saltoForca:660,saltoAr:.42,nevoaHumano:300,
    nevoaZumbi:185,nevoaAlpha:.34,gracaInicial:3.2,gracaInfeccao:1.2,
    dashHumanoCd:.95},
  /* Fuja do Dinossauro = runner TOP-DOWN (foto do Luciano): clareira
     de areia rolando pra esquerda, mata em cima/embaixo, anquilossauro
     azul gigante atrás à esquerda. Corre sozinho pra direita; joystick
     desvia (cima/baixo) e adianta/atrasa; bater empurra pra boca. */
  /* pressao 0->1 continua ao longo da rodada: densidade de
     obstaculos, padroes fechados, velocidade e avanco da boca
     sobem juntos (pedido do Luciano: quanto mais tempo vivo,
     mais coisa pra desviar). velMax menor que antes pra a
     densidade APARECER na tela em vez de so passar mais rapido. */
  dinossauro:{topo:178,baixo:582,baseX:726,bocaBase:342,vel0:288,
    velMax:505,desvioVel:405,recupera:2.6},
  pintor:{cd:1.05,finalDobro:10,alcanceLeque:3},
  legibilidade:{nomeGrandeSeg:3,floatersMax:4,bannerSeg:1.5,shakeMax:6},
  bomba:{pavioBase:6.4,pavioPorJogador:.9,pavioMin:7.5,pavioMax:12,respawn:.7,
    semDevolucao:1,portadorVel:1.18,portadorDash:1.35,dueloInsetX:175,dueloInsetY:125},
  tanque:{vidas:4,escudoNascimento:1.5,tiroVel:740,tiroVelPorFase:80,
    blocoHp:3,miraComprimento:190,ricocheteComprimento:95},
  /* Galinhas (26/12/2026, estilo Stickman Party): estoque FIXO desde o
     início, sem reposição — 12/16/20 pra 2/3/4 jogadores, com 2
     douradas já no bando inicial. Fuga de mais longe, com arrancada e
     mudança de direção imprevisível, mas o pico (338) fica abaixo do
     herói livre (345): pegar exige encurralar, cortar caminho ou
     atordoar com ombrada de perto. Acabaram as soltas? O jogo continua
     no roubo e na ombrada até o tempo acabar. */
  galinhas:{capacidade:3,lentoPorGalinha:.09,
    estoque:{2:12,3:16,4:20},douradas:2,ciscarVel:44,
    fugaRaio1:190,fugaRaio2:210,fugaRaio3:230,
    fugaVel1:262,fugaVel2:286,fugaVel3:308,fugaCercado:185,
    fugaPico:338,douradaValor:3,
    derrubadaCd:.85,rouboCd:1.2,atordoaCd:9},
  /* Assalto ao Banco rua (27/12/2026, estilo Stickman Party): carros
     de fuga à esquerda, rua no meio com viaturas patrulhando e o
     banco aberto à direita. Dinheiro vale 1, ouro 3; carrega até 3
     e cada item pesa (ouro pesa mais). Viatura atordoa 1,5s, derruba
     TUDO e dá invencibilidade pra levantar e sair da rua. */
  banco:{capacidade:3,ouroValor:3,lentoItem:.085,lentoOuro:.12,
    atordoaPolicia:1.5,invulnPolicia:2.9,atordoaOmbrada:.55,
    estoqueBase:4,policiaVel:[0,294,341,386],
    ouroChance:[0,.08,.12,.22]},
};
const PLAYER_SYMBOLS=['★','●','▲','■','◆','♥','✚','⬟','⬢','✿','☀','☾'];
const arena=$('#arena'),actx=arena.getContext('2d');
const Host={code:'',phase:'lobby',entities:new Map(),selected:[],
  queue:[],qi:0,mode:null,t:0,introT:0,shake:0,particles:[],floaters:[],projectiles:[],pickups:[],
  banner:null,hostEnt:null,bots:0,lastSnap:0,resultsTimer:0,elapsed:0,announced:{},
  paused:false,event:null,eventAt:999,eventDone:true};
const EMOTES=['HA!','UAU!','OPS!','VAI!'];
function showEmote(e,i){if(!e||e.emoteCd>0)return;e.emoteCd=1.1;
  e.emote={txt:EMOTES[i]||'HA!',t:0};Sound.emote(i);
  burst(e.x,e.y-e.r-30,'#FFFFFF',5,120);}
function ent(id,name,avatar,opts){
  avatar=validAvatar(avatar)||randomAvatar();
  return Object.assign({id,name,avatar,isHost:false,isBot:false,input:{x:0,y:0},
    x:W/2,y:H/2,vx:0,vy:0,r:HERO_R,alive:true,ghost:false,total:0,metric:0,detail:'',
    stun:0,slowT:0,spinT:0,dashCd:0,dashT:0,face:1,squash:0,sqV:0,lastHitBy:null,lastHitT:0,ko:0,
    team:0,item:null,lives:3,cp:0,lap:0,progress:0,deadAt:0,survived:0,
    passes:0,goals:0,bomb:false,invuln:0,phase:rand(0,6.28),trail:[],
    emote:null,emoteCd:0,
    stats:{hits:0,falls:0,tomatoes:0,tomatoHits:0,kos:0}},opts||{});
}
/* Jogadores da sala (host, celulares e bots que completam a sala).
   O bot zumbi do Pega-Pega Zumbi e NPC: mora em Host.entities pra fisica,
   desenho e IA, mas NAO e jogador — nao ocupa vaga dos 4, nao entra no
   placar e nunca e o vencedor. */
function participants(){return [...Host.entities.values()].filter(e=>!e.npc);}
function aliveList(){return [...Host.entities.values()].filter(e=>e.alive&&!e.ghost);}
function removeZombieBot(){for(const e of [...Host.entities.values()])
  if(e.npc)Host.entities.delete(e.id);}
/* Fase 2: cada jogador com número, símbolo e cor ÚNICA na partida.
   Quem escolheu a mesma cor que outro já presente recebe uma livre
   (a skin salva no aparelho dele não muda — só a cópia do host). */
function colorDist(a,b){const x=parseInt(COLORS[a].slice(1),16),y=parseInt(COLORS[b].slice(1),16);
  return Math.hypot((x>>16)-(y>>16),((x>>8)&255)-((y>>8)&255),(x&255)-(y&255));}
function assignIdentities(){
  const used=new Set();
  participants().forEach((e,i)=>{
    e.num=i+1;e.symbol=PLAYER_SYMBOLS[i%PLAYER_SYMBOLS.length];
    let c=e.avatar&&e.avatar.color;
    if(!COLORS[c]||used.has(c)||(used.size&&Math.min(...[...used].map(u=>colorDist(c,u)))<95)){
      /* paleta grande: a cor substituta é a mais DISTANTE das já usadas,
         pra ninguém ficar parecido com outro jogador na partida */
      const livres=COLOR_IDS.filter(id=>!used.has(id));
      c=!used.size?livres[0]:livres.sort((a,b)=>Math.min(...[...used].map(u=>colorDist(b,u)))-
        Math.min(...[...used].map(u=>colorDist(a,u))))[0]||c;}
    used.add(c);
    if(e.avatar&&e.avatar.color!==c)e.avatar=Object.assign({},e.avatar,{color:c});
  });
}

function createRoom(){
  Host.selected=Host.selected.filter(id=>modeById(id));
  if(!Host.selected.length)Host.selected=MODES.map(m=>m.id);
  Host.phase='lobby';Host.entities.clear();Host.hostEnt=null;Host.bots=0;
  /* Lobby sempre completo ao criar sala: se a sala anterior foi fechada
     no meio da partida (SAIR sem voltar ao lobby), o painel do QR/codigo
     continuava escondido do startRound e a sala nova abria sem QR. */
  Host.paused=false;$('#host-pause').textContent='PAUSAR';
  $('#lobby-panel').style.display='';$('#lobby-actions').style.display='';
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  updateQueueSummary();
  $('#host-plays').checked=false;$('#host-name-wrap').hidden=true;
  syncHostPlayer();updateLobbyInfo();
  const btn=$('#pick-confirm');btn.disabled=true;btn.textContent='CRIANDO SALA…';btn.classList.add('btn-wait');
  socket.emit('host:create',{canJoin:()=>salaTemVaga(),
    fullMessage:'Sala cheia! Máximo de '+MAX_PLAYERS+' jogadores'},res=>{
    btn.classList.remove('btn-wait');syncPickUI();
    if(!res||!res.ok){toast((res&&res.error)||'Não consegui criar a sala. Confira a internet e tente de novo.');return;}
    role='host';Host.code=res.code;
    $('#room-code').textContent=res.code;
    $('#qr-img').style.display='';
    document.querySelector('.join-how').textContent='Aponte a câmera do celular';
    const base=location.href.split(/[?#]/)[0];
    const joinUrl=base+'?sala='+res.code;
    try{const qr=qrcode(0,'M');qr.addData(joinUrl);qr.make();
      $('#qr-img').src=qr.createDataURL(7,10);}catch(e){$('#qr-img').style.display='none';}
    show('scr-host');startHostLoop();fitArena();precarregarCenas();
    if(window.Trilhas)Trilhas.tocar('lobby',1);
    toast('Sala aberta! Chama a galera pelo QR Code ou pelo código.');
  });
}
function spawnLobby(e){e.x=rand(120,W-120);e.y=rand(140,H-100);e.vx=e.vy=0;e.alive=true;e.ghost=false;}
function humanos(){return participants().filter(e=>!e.isBot);}
/* Bots só completam a sala até MAX_PLAYERS (host sozinho: até 3 bots;
   2 humanos: até 2; sala cheia de gente: nenhum). */
function maxBots(){return Math.max(0,Math.min(MAX_PLAYERS-1,
  MAX_PLAYERS-humanos().length));}
/* Vaga pra um celular NOVO entrar. Reconexão de quem já está na sala não
   passa por aqui (a rede reconhece o aparelho antes e devolve o herói).
   No lobby/final um humano novo pode entrar mesmo com bot ocupando a
   última vaga — o bot sai (syncBots). No meio da partida não: bot em
   campo não some no meio do jogo, então a sala conta como cheia. */
function salaTemVaga(){
  if(humanos().length>=MAX_PLAYERS)return false;
  if(Host.phase!=='lobby'&&Host.phase!=='final'&&
     participants().length>=MAX_PLAYERS)return false;
  return true;}
function updateLobbyInfo(){
  const n=participants().length,phones=participants().filter(e=>!e.isHost&&!e.isBot).length,
    bots=participants().filter(e=>e.isBot).length;
  $('#host-bar-info').textContent=Host.code?
    ('Sala '+Host.code+' • '+n+'/'+MAX_PLAYERS+' jogadores'):'';
  $('#start-btn').disabled=n<2;
  $('#start-btn').textContent=n<2?'ESPERANDO A GALERA…':'COMEÇAR O PARTY CLUB!';
  $('#bots-count').textContent=Host.bots;
  const lab=$('#bots-lab');
  if(lab)lab.textContent='BOTS (máx '+maxBots()+')';
  $('#bots-minus').disabled=Host.bots<=0;
  $('#bots-plus').disabled=Host.bots>=maxBots()||n>=MAX_PLAYERS;
}
const BOT_NAMES=['Bot Zé','Bot Nina','Bot Rafa','Bot Lulu','Bot Tito','Bot Bia','Bot Otto','Bot Mel'];
function syncBots(){
  if(Host.phase==='lobby'||Host.phase==='final'){
    // teto de MAX_PLAYERS: bot sai se a galera encher a sala
    Host.bots=clamp(Host.bots,0,maxBots());}
  let bots=participants().filter(e=>e.isBot);
  while(bots.length<Host.bots){
    const i=bots.length,b=ent('bot-'+(i+1),BOT_NAMES[i%BOT_NAMES.length],randomAvatar(),
      {isBot:true,botT:rand(0,.3),botSkill:rand(.72,.95),botTx:W/2,botTy:H/2,botPhase:''});
    spawnLobby(b);Host.entities.set(b.id,b);assignIdentities();burst(b.x,b.y,'#42DDB0',14);Sound.pop();
    bots=participants().filter(e=>e.isBot);}
  while(bots.length>Host.bots){const b=bots[bots.length-1];
    Host.entities.delete(b.id);bots=participants().filter(e=>e.isBot);}
  updateLobbyInfo();
}
$('#bots-plus').onclick=()=>{if(Host.bots<maxBots()){Host.bots++;Sound.select();syncBots();}else Sound.error();};
$('#bots-minus').onclick=()=>{if(Host.bots>0){Host.bots--;Sound.deselect();syncBots();}else Sound.error();};
$('#host-plays').onchange=e=>{$('#host-name-wrap').hidden=!e.target.checked;syncHostPlayer();};
function syncHostPlayer(){
  const want=$('#host-plays').checked;
  if(want&&!Host.hostEnt&&humanos().length>=MAX_PLAYERS){
    $('#host-plays').checked=false;$('#host-name-wrap').hidden=true;
    toast('Sala cheia! Máximo de '+MAX_PLAYERS+' jogadores — o host fica só na TV.');
    updateLobbyInfo();return;}
  if(want&&!Host.hostEnt){
    const name=($('#host-name').value.trim()||'Anfitrião');
    Host.hostEnt=ent('host-local',name,cloneAvatar(Me.avatar),{isHost:true});
    spawnLobby(Host.hostEnt);Host.entities.set(Host.hostEnt.id,Host.hostEnt);
  }else if(!want&&Host.hostEnt){
    Host.entities.delete(Host.hostEnt.id);Host.hostEnt=null;
  }
  if(Host.hostEnt){Host.hostEnt.name=$('#host-name').value.trim()||'Anfitrião';
    Host.hostEnt.avatar=cloneAvatar(Me.avatar);assignIdentities();}
  syncBots(); // host entrou e passou do teto? um bot sai
  updateLobbyInfo();
}
$('#host-name').addEventListener('input',syncHostPlayer);
function togglePause(){
  if(role!=='host'||(Host.phase!=='play'&&Host.phase!=='intro'))return;
  Host.paused=!Host.paused;
  if(window.Trilhas)Trilhas.intensidade(Host.paused?.3:1);
  $('#host-pause').textContent=Host.paused?'CONTINUAR':'PAUSAR';
  socket.emit('host:event',{k:'banner',
    t:Host.paused?'PAUSADO':'VOLTOU!',s:Host.paused?'O host pausou — respira!':'Valendo!'});
  Sound.beep(!Host.paused);}
$('#host-pause').onclick=()=>{Sound.resume();togglePause();};
$('#host-quit').onclick=()=>{Sound.back();removeZombieBot();socket.emit('host:close',{});
  role=null;Host.phase='lobby';Host.paused=false;stopHostLoop();
  $('#host-pause').textContent='PAUSAR';
  $('#lobby-panel').style.display='';$('#lobby-actions').style.display='';
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  show('scr-menu');
  if(window.Trilhas)Trilhas.tocar('tutorial',.8);};
$('#host-sound').onclick=e=>{Sound.on=!Sound.on;e.target.textContent='SOM: '+(Sound.on?'ON':'OFF');
  if(window.Trilhas)Trilhas.aplicar();
  if(Sound.on){Sound.resume();Sound.confirm();Sound.startMusic();}};
$('#host-fs').onclick=()=>{Sound.click();FS.toggle();};
(function(){const b=$('#m-fs');if(!b)return;
  const sync=()=>{b.textContent=FS.on?'✕':'⛶';
    b.setAttribute('aria-label',FS.on?'Sair da tela cheia':'Tela cheia');};
  b.onclick=()=>{Sound.resume();Sound.click();
    FS.toggle().then(ok=>{sync();
      if(!ok&&!FS.on)toast('Neste aparelho o navegador não deixa tela cheia por botão. '+
        'Use Compartilhar → Adicionar à Tela de Início pra abrir sem as barras.');});};
  document.addEventListener('fullscreenchange',()=>{sync();fitArena();});
  document.addEventListener('webkitfullscreenchange',sync);sync();})();
/* Aviso "deite o celular" (26/12/2026): SÓ durante a partida
   (intro/play) no host ou no controle, SÓ em aparelho de toque em
   pé. Menu/grid/personalizar/lobby em pé é normal — sem aviso.
   Não pausa nada: é só visual pra quem está em pé; some ao deitar. */
function updateRotateHint(){
  const hint=$('#rotate-hint');if(!hint)return;
  const emPe=innerHeight>innerWidth;
  const toque=matchMedia('(pointer:coarse)').matches;
  const hostJogando=$('#scr-host').classList.contains('on')&&
    (Host.phase==='intro'||Host.phase==='play');
  const padJogando=$('#scr-pad').classList.contains('on')&&
    (pad.phase==='intro'||pad.phase==='play');
  hint.classList.toggle('on',!!(toque&&emPe&&(hostJogando||padJogando)));}
addEventListener('resize',updateRotateHint);
addEventListener('orientationchange',updateRotateHint);
setInterval(updateRotateHint,300);updateRotateHint();
addEventListener('resize',fitArena);
/* Intensidade do brilho da moldura (Arthur, 30/12/2026: "o esfumado
   esta muito forte, um personagem pequeno ja deixa quase tudo vermelho.
   diminui"). Halo contido perto da borda, sem lavar a tela: blur,
   saturacao, opacidade, expansao e alcance do boneco bem menores. */
const GLOW_TUNE={pad:48,ring:2,blur:5,saturate:1.15,brightness:1,
  alpha:.26,expand:6,fade:.6,reach:90,blobBase:18,blobExtra:22,
  blobAlpha:.32,power:2};
function fitArena(){
  const wrap=$('#arena-wrap');if(!wrap||!$('#scr-host').classList.contains('on'))return;
  const aw=wrap.clientWidth,ah=wrap.clientHeight;
  // arena SEMPRE em tamanho cheio (Arthur, 30/12/2026): nada de
  // encolher pra caber brilho — o brilho fica mais escondido, tudo bem
  const s=Math.min(aw/W,ah/H);
  const dw=Math.floor(W*s),dh=Math.floor(H*s);
  arena.style.width=dw+'px';arena.style.height=dh+'px';
  const gl=$('#arena-glow');
  if(gl){const pad=GLOW_TUNE.pad; // respiro contido do halo alem da arena
    gl.style.width=(dw+pad*2)+'px';gl.style.height=(dh+pad*2)+'px';
    gl.style.left=((aw-dw)/2-pad)+'px';gl.style.top=((ah-dh)/2-pad)+'px';}
}
/* Moldura do jogo (Arthur, 30/12/2026): fundo preto, halo difuso na
   cor correspondente ao tema/borda de cada jogo, nome + tempo no
   topo no lugar do código. Só durante a partida; lobby/menu intactos. */
const MODE_GLOW={bomba:'#ff4757',tanque:'#4ade80',zumbi:'#84cc16',
  dinossauro:'#fb923c',pintor:'#e879f9',galinhas:'#4ade80',
  banco:'#fbbf24',corrida:'#38bdf8',futebol:'#22c55e',
  basquete:'#fb923c',prisao:'#7dd3fc',obstaculos:'#a78bfa',pizza:'#f87171'};
let molduraCache='';
/* Brilho dinamico localizado (Arthur, 30/12/2026): nao e cor unica do
   tema — cada trecho da borda brilha na cor do que esta encostado nela
   naquele lugar (borda esquerda verde -> brilho esquerdo verde; direita
   vermelha -> brilho direito vermelho), e boneco perto da borda tinge o
   brilho local na cor dele, mais forte quanto mais perto.
   Metodo barato: amostra a arena em 72x40 a cada ~110ms, fica so com o
   anel fino das bordas, desenha ampliado com blur leve num canvas atras
   da arena sobre o preto; fade parcial a cada amostra suaviza no tempo
   (sem piscar). Reforco por jogador: blob radial na projecao dele na
   borda mais proxima. */
const glowSample=document.createElement('canvas');
glowSample.width=72;glowSample.height=40;
let glowLast=0;
function hexRgb(h){const n=parseInt(h.slice(1),16);
  return[(n>>16)&255,(n>>8)&255,n&255];}
function updateGlow(){
  const gl=$('#arena-glow');if(!gl)return;
  const now=performance.now();if(now-glowLast<110)return;glowLast=now;
  if(gl.width!==640){gl.width=640;gl.height=420;}
  const g=gl.getContext('2d'),GW=gl.width,GH=gl.height;
  // suavizacao temporal: apaga parte do halo anterior
  g.globalCompositeOperation='destination-out';
  g.fillStyle='rgba(0,0,0,'+GLOW_TUNE.fade+')';g.fillRect(0,0,GW,GH);
  g.globalCompositeOperation='source-over';
  // amostra das bordas da arena (anel externo de ~3px na miniatura)
  const sc=glowSample.getContext('2d');
  sc.globalCompositeOperation='source-over';
  sc.clearRect(0,0,72,40);sc.drawImage(arena,0,0,72,40);
  sc.globalCompositeOperation='destination-out';
  sc.fillRect(GLOW_TUNE.ring,GLOW_TUNE.ring,72-GLOW_TUNE.ring*2,40-GLOW_TUNE.ring*2); // anel fino das bordas
  const padX=GW*GLOW_TUNE.pad/(parseFloat(gl.style.width)||GW);
  const padY=GH*GLOW_TUNE.pad/(parseFloat(gl.style.height)||GH);
  g.save();
  g.filter='blur('+GLOW_TUNE.blur+'px) saturate('+GLOW_TUNE.saturate+') brightness('+GLOW_TUNE.brightness+')';
  g.globalAlpha=GLOW_TUNE.alpha;
  // anel ampliado um pouco alem da arena: a cor vaza pra fora da borda
  g.drawImage(glowSample,padX-GLOW_TUNE.expand,padY-GLOW_TUNE.expand,
    GW-padX*2+GLOW_TUNE.expand*2,GH-padY*2+GLOW_TUNE.expand*2);
  g.restore();
  // reforco: boneco perto da borda tinge o brilho local na cor dele
  const aw=GW-padX*2,ah=GH-padY*2;
  for(const e of participants()){
    if(!e.alive||e.ghost)continue;
    const col=COLORS[e.avatar.color]||'#FF4F85';
    const edges=[{d:e.x,px:padX,py:padY+e.y/H*ah},
      {d:W-e.x,px:padX+aw,py:padY+e.y/H*ah},
      {d:e.y,px:padX+e.x/W*aw,py:padY},
      {d:H-e.y,px:padX+e.x/W*aw,py:padY+ah}];
    edges.sort((a,b)=>a.d-b.d);
    const near=edges[0];if(near.d>GLOW_TUNE.reach)continue;
    const forca=Math.pow(1-near.d/GLOW_TUNE.reach,GLOW_TUNE.power),[r,gg,b]=hexRgb(col);
    const rad=GLOW_TUNE.blobBase+GLOW_TUNE.blobExtra*forca;
    const grad=g.createRadialGradient(near.px,near.py,2,near.px,near.py,rad);
    grad.addColorStop(0,`rgba(${r},${gg},${b},${(GLOW_TUNE.blobAlpha*forca).toFixed(3)})`);
    grad.addColorStop(1,`rgba(${r},${gg},${b},0)`);
    g.fillStyle=grad;g.beginPath();g.arc(near.px,near.py,rad,0,7);g.fill();
  }
}
function updateMoldura(){
  const scr=$('#scr-host');if(!scr)return;
  const jogando=!!(Host.mode&&Host.phase!=='lobby');
  if(scr.classList.contains('playing')!==jogando){
    scr.classList.toggle('playing',jogando);molduraCache='';fitArena();}
  if(!jogando)return;
  updateGlow();
  const m=Host.mode,glow=MODE_GLOW[m.id]||'#fbbf24';
  const t=Math.max(0,Math.ceil(Host.t));
  const leader=participants().slice()
    .sort((a,b)=>(b.total+b.metric)-(a.total+a.metric))[0];
  const meta=(Host.phase==='play'||Host.phase==='intro')
    ?(participants().filter(e=>e.alive&&!e.ghost).length+' vivos'+
      (leader?'  ★ '+(leader.num?leader.num+' ':'')+leader.name:''))
    :'jogo '+(Host.qi+1)+'/'+Host.queue.length;
  const chave=m.id+'|'+(m.semTempo?Math.floor(Host.elapsed):t)+'|'+meta;
  if(chave===molduraCache)return;molduraCache=chave;
  scr.style.setProperty('--glow',glow);
  scr.style.setProperty('--glow-soft',glow+'59');
  $('#host-game-name').textContent=m.name+'  ·  jogo '+(Host.qi+1)+'/'+Host.queue.length;
  const tempo=$('#host-game-time');
  tempo.textContent=(Host.phase==='play'||Host.phase==='intro')?(m.semTempo?Math.floor(Host.elapsed)+'s':t):'';
  tempo.classList.toggle('urgente',!m.semTempo&&t<=10&&Host.phase==='play');
  $('#host-game-meta').textContent=meta;
}

/* eventos de rede no host */
socket.on('player:joined',d=>{if(role!=='host')return;
  if(Host.entities.has(d.id))return; // reconexão: mesmo herói, não conta como novo
  if(!salaTemVaga()){ // a rede já recusa antes; isto é só defesa
    sendTo(d.id,{k:'banner',t:'SALA CHEIA!',
      s:'Máximo de '+MAX_PLAYERS+' jogadores — espera alguém sair e tenta de novo.'});
    toast(d.name+' tentou entrar, mas a sala está cheia ('+MAX_PLAYERS+' jogadores).');
    setTimeout(()=>socket.emit('host:kick',{id:d.id}),1400);return;}
  const e=ent(d.id,d.name,d.avatar);spawnLobby(e);Host.entities.set(d.id,e);assignIdentities();
  burst(e.x,e.y,'#FFCA45',16);Sound.pop();syncBots();assignIdentities();
  toast(d.name+' entrou no Party Club!');
  if(Host.phase!=='lobby'&&Host.phase!=='final'){e.ghost=true;e.alive=false;
    sendTo(d.id,{k:'banner',t:'VOCÊ ENTROU!',s:'Assista essa rodada jogando tomate — na próxima você joga pra valer.'});}
});
socket.on('player:resumed',d=>{if(role!=='host')return;
  const e=Host.entities.get(d.id);if(e)toast(e.name+' voltou pro Party Club!');});
socket.on('player:left',d=>{if(role!=='host')return;
  const e=Host.entities.get(d.id);if(e){Host.entities.delete(d.id);updateLobbyInfo();}});
socket.on('player:input',d=>{if(role!=='host')return;
  const e=Host.entities.get(d.id);if(e)e.input={x:d.x,y:d.y};});
socket.on('player:dash',d=>{if(role!=='host')return;
  const e=Host.entities.get(d.id);if(!e)return;
  if(d.up)dashRelease(e);else dashPress(e);});
socket.on('player:emote',d=>{if(role!=='host')return;
  showEmote(Host.entities.get(d.id),d.e);});
function sendTo(id,evt){if(String(id).startsWith('bot-'))return;socket.emit('host:to',{id,evt});}
/* o que o botão do celular faz agora pra este herói: rótulo + recarga real */
function dashInfo(e){
  const m=Host.mode;
  if(e.ghost)return{label:'🍅 TOMATE!',cd:CONFIG.dashCd.tomate};
  if(Host.phase==='play'&&m){
    if(m.id==='tanque')return{label:'💥 ATIRAR!',cd:CONFIG.dashCd.tanque};
    if(m.id==='pintor')return{label:'🎨 PINTAR!',cd:CONFIG.dashCd.pintor};
    if(m.id==='corrida')return{label:'🏎️ TURBO!',cd:CONFIG.dashCd.turbo};
    if(m.id==='futebol')return{label:'⚽ CHUTAR!',cd:CONFIG.dashCd.chute};
    if(m.id==='zumbi'&&e.zombie)return{label:'🧟 SALTAR!',cd:CONFIG.dashCd.salto};
    if(m.id==='zumbi')return{label:'💪 OMBRADA!',cd:CONFIG.zumbi.dashHumanoCd};
    if(m.id==='basquete')return{label:'🏀 ARREMESSAR!',cd:CONFIG.dashCd.ombrada};
    if(m.id==='obstaculos')return{label:'🔃 INVERTER!',cd:.28};
    if(m.id==='pizza')return{label:'🍕',cd:.35};
    if(m.id==='prisao')return{label:'💪 DASH!',cd:1.6};
  }
  return{label:'💪 OMBRADA!',cd:CONFIG.dashCd.ombrada};
}
function sendSnap(){
  if(role!=='host')return;
  const m=Host.mode;
  socket.emit('host:snap',{ph:Host.phase,tm:Math.max(0,Math.ceil(Host.t)),
    mode:m?m.id:'',modeName:m?m.name:'',sub:m?m.objective:'',
    p:participants().filter(e=>!e.isHost&&!e.isBot).map(e=>{
      let flags=0;if(e.alive&&!e.ghost)flags|=1;if(e.ghost)flags|=2;if(e.bomb)flags|=4;if(e.item)flags|=8;
      const sub=m&&Host.phase==='play'?m.padSub(e):'pontos no total';
      const di=dashInfo(e);
      const rank=participants().slice()
        .sort((a,b)=>(b.total+b.metric)-(a.total+a.metric)).indexOf(e)+1;
      return [e.id,Math.round(e.metric),e.total,flags,sub,di.label,di.cd,
        Math.round(Math.max(0,e.dashCd)*100)/100,
        COLORS[e.avatar.color]||'#FF4F85',(e.num||'?')+' '+(e.symbol||''),
        Math.max(0,e.lives==null?3:e.lives),rank];})});
}

/* teclado + toque do host-jogador */
const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;
  if(Host.hostEnt&&(e.key===' '||e.key==='Enter')){if(!e.repeat)dashPress(Host.hostEnt);e.preventDefault();}
  if(Host.hostEnt&&['1','2','3','4'].includes(e.key))showEmote(Host.hostEnt,+e.key-1);
  if(role==='host'&&(e.key==='p'||e.key==='P'))togglePause();});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;
  if(Host.hostEnt&&(e.key===' '||e.key==='Enter'))dashRelease(Host.hostEnt);});
function hostKeyboardInput(){
  if(!Host.hostEnt)return;
  let x=0,y=0;
  if(keys['a']||keys['arrowleft'])x-=1;if(keys['d']||keys['arrowright'])x+=1;
  if(keys['w']||keys['arrowup'])y-=1;if(keys['s']||keys['arrowdown'])y+=1;
  const d=Math.hypot(x,y);if(d>0){x/=d;y/=d;}
  if(!hostTouch.active)Host.hostEnt.input={x,y};
}
const hostTouch={active:false};
(function(){const zone=$('#host-joy-zone');let pid=null,cx=0,cy=0;
  zone.addEventListener('pointerdown',e=>{pid=e.pointerId;cx=e.clientX;cy=e.clientY;
    hostTouch.active=true;zone.setPointerCapture(pid);});
  zone.addEventListener('pointermove',e=>{if(e.pointerId!==pid||!Host.hostEnt)return;
    let dx=(e.clientX-cx)/55,dy=(e.clientY-cy)/55;const d=Math.hypot(dx,dy);
    if(d>1){dx/=d;dy/=d;}Host.hostEnt.input={x:dx,y:dy};});
  const end=e=>{if(e.pointerId!==pid)return;pid=null;hostTouch.active=false;
    if(Host.hostEnt)Host.hostEnt.input={x:0,y:0};};
  zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
  $('#host-dash').addEventListener('pointerdown',e=>{e.preventDefault();
    if(Host.hostEnt)dashPress(Host.hostEnt);});
  const hostDashUp=e=>{e.preventDefault();if(Host.hostEnt)dashRelease(Host.hostEnt);};
  $('#host-dash').addEventListener('pointerup',hostDashUp);
  $('#host-dash').addEventListener('pointercancel',hostDashUp);
})();

/* ================= FÍSICA / EFEITOS ================= */
function burst(x,y,col,n,spd){for(let i=0;i<(n||12);i++){const a=rand(0,6.3),s=rand(40,spd||260);
  Host.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,life:rand(.35,.8),t:0,
    s:rand(4,10),col:col||pick(['#FF4F85','#42DDB0','#FFCA45','#FF9F45']),r:rand(0,6.3),vr:rand(-9,9)});}
  if(Host.particles.length>160)Host.particles.splice(0,Host.particles.length-160);}
function floater(x,y,txt,col){
  // agrupa repetidos próximos no mesmo instante (um só pro grupo)
  const g=Host.floaters.find(f=>f.txt===txt&&f.t<.45&&Math.hypot(f.x-x,f.y-y)<340);
  if(g){g.n=(g.n||1)+1;g.x=(g.x+x)/2;g.y=Math.min(g.y,y);g.t=0;return;}
  Host.floaters.push({x,y,txt,col:col||'#FFFFFF',t:0,n:1});
  const max=CONFIG.legibilidade.floatersMax;
  while(Host.floaters.length>max)Host.floaters.shift();
}
function announce(txt,sub,col){Host.banner={txt,sub:sub||'',col:col||'#FFCA45',t:0};}
/* Botão dispara na hora em todos os jogos. Futebol: clique = chute
   padrão médio (30/12/2026, pedido do Arthur — sem segurar pra
   carregar). Basquete mantém o arremesso segurável próprio
   (bqCharge/onDashRelease), intocado. */
function dashPress(e){tryDash(e);}
function dashRelease(e){
  /* modos com botão segurável avisam ao soltar (ex.: Basquete) */
  if(Host.phase==='play'&&Host.mode&&Host.mode.onDashRelease&&
     e.alive&&!e.ghost)Host.mode.onDashRelease(e);
}
function tryDash(e,carga){
  if(e.dashCd>0||e.stun>0)return;
  if(Host.phase==='lobby'){tryDashLobby(e);return;}
  if(Host.phase!=='play')return;
  const m=Host.mode;
  if(e.ghost){ // fantasma joga tomate
    e.dashCd=CONFIG.dashCd.tomate;e.stats.tomatoes++;const a=Math.atan2(e.input.y,e.input.x);
    const hasDir=Math.hypot(e.input.x,e.input.y)>.15;
    const ang=hasDir?a:(e.face>0?0:Math.PI);
    Host.projectiles.push({x:e.x+Math.cos(ang)*30,y:e.y+Math.sin(ang)*30,
      vx:Math.cos(ang)*620,vy:Math.sin(ang)*620,from:e.id,kind:'tomato'});
    Sound.tomato();return;
  }
  if(!e.alive)return;
  if(m&&m.onDash&&m.onDash(e,carga))return;
  e.dashCd=CONFIG.dashCd.ombrada;e.dashT=e.bomb?.26:.2;
  let dx=e.input.x,dy=e.input.y;const d=Math.hypot(dx,dy);
  if(d<.15){dx=e.face;dy=0;}else{dx/=d;dy/=d;}
  const forca=500*(e.bomb?CONFIG.bomba.portadorDash:1);
  e.vx+=dx*forca;e.vy+=dy*forca;e.squash=-.18;Sound.dash();
  burst(e.x-dx*20,e.y-dy*20,'rgba(255,243,214,.9)',6,120);
}
function hitPlayer(victim,attacker,power){
  if(attacker)attacker.stats.hits++;
  victim.squash=.3;victim.lastHitBy=attacker?attacker.id:null;victim.lastHitT=Host.elapsed;
  burst(victim.x,victim.y,COLORS[victim.avatar.color],12,300);
  Sound.thump(clamp(power/700,.15,.55));
  Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+power/160);
  if(attacker&&!attacker.isHost)sendTo(attacker.id,{k:'vib',ms:40});
  if(!victim.isHost)sendTo(victim.id,{k:'vib',ms:90});
  if(Host.mode&&Host.mode.onHit)Host.mode.onHit(victim,attacker,power);
}
function stepPhysics(dt,opts){
  opts=opts||{};
  const list=[...Host.entities.values()]; // jogadores + NPC (bot zumbi)
  for(const e of list){
    e.dashCd=Math.max(0,e.dashCd-dt);e.dashT=Math.max(0,e.dashT-dt);
    e.stun=Math.max(0,e.stun-dt);e.slowT=Math.max(0,e.slowT-dt);
    e.spinT=Math.max(0,e.spinT-dt);e.invuln=Math.max(0,e.invuln-dt);
    e.spawnShieldT=Math.max(0,(e.spawnShieldT||0)-dt);
    e.emoteCd=Math.max(0,e.emoteCd-dt);e.lapFxT=Math.max(0,(e.lapFxT||0)-dt);
    if(e.emote){e.emote.t+=dt;if(e.emote.t>1.5)e.emote=null;}
    if(!e.alive&&!e.ghost)continue;
    let spd=e.ghost?430:(opts.speed||330)*(e.slowT>0?.45:1)*(e.bomb?CONFIG.bomba.portadorVel:1)*(e.speedMul||1);
    if(Host.phase==='play'&&Host.qi>0&&!e.npc){ // ajuda quem tá atrás no placar geral
      const lead=Math.max(...participants().map(o=>o.total));
      spd*=1+clamp((lead-e.total)/900,0,.09);}
    let ix=e.input.x,iy=e.input.y;
    /* Bombas (30/12/2026, relato do Arthur: no celular anda lento,
       no computador normal): teclado sempre manda magnitude 1, mas
       o joystick do celular so da 1 empurrando o polegar ate o fim
       (46px) — a meio caminho anda a ~60%. Curva sqrt aproxima o
       celular do teclado sem mudar direcao nem velocidade maxima;
       teclado/bot (magnitude 1) nao mudam nada. */
    if(opts.magCurve){const m=Math.hypot(ix,iy);
      if(m>.01&&m<1){const sc=Math.pow(m,opts.magCurve)/m;ix*=sc;iy*=sc;}}
    if(e.stun>0||e.spinT>0){ix=iy=0;}
    if(e.spinT>0){const a=Host.elapsed*14;e.vx+=Math.cos(a)*900*dt;e.vy+=Math.sin(a)*900*dt;}
    /* Movimento com controle direto (27/12/2026, pedido do Arthur:
       "difícil de mover, não parece que a pessoa tem tanto controle").
       Antes era aceleração + atrito: o boneco demorava pra responder
       e escorregava ao soltar. Agora a velocidade persegue o alvo do
       joystick (input × velocidade) com resposta rápida, e freia
       firme ao soltar. Empurrão/ombrada acima da velocidade normal
       decai mais devagar pra não perder o impacto; dash mantém o
       impulso; gelo continua escorregadio de propósito. */
    const gelo=Host.event&&Host.event.kind==='gelo'&&!e.ghost;
    const vmax=spd*(e.dashT>0?2.1:1);
    const v0=Math.hypot(e.vx,e.vy);
    if(e.dashT>0){
      const damp=Math.exp(-2.1*dt);e.vx*=damp;e.vy*=damp;
    }else if(Math.hypot(ix,iy)>.01){
      const im=Math.hypot(ix,iy),sc=im>1?1/im:1;
      const tx=ix*sc*spd,ty=iy*sc*spd;
      let rate=e.ghost?10:(gelo?3.2:7.5); // resposta macia: desliza um pouquinho, sem parecer artificial (Arthur, 27/12/2026)
      if(v0>vmax*1.15)rate=Math.min(rate,3); // voando de empurrão: não corta de uma vez
      const k=1-Math.exp(-rate*dt);
      e.vx+=(tx-e.vx)*k;e.vy+=(ty-e.vy)*k;
    }else{
      const k=1-Math.exp(-(gelo?1.1:4.5)*dt); // freio com deslize curto ao soltar
      e.vx*=1-k;e.vy*=1-k;
    }
    if(Host.event&&Host.event.kind==='vento'&&!e.ghost){
      e.vx+=Math.cos(Host.event.ang)*520*dt;e.vy+=Math.sin(Host.event.ang)*520*dt;}
    const v=Math.hypot(e.vx,e.vy);
    if(v>vmax&&e.dashT<=0){const s=lerp(1,vmax/v,dt*3.2);e.vx*=s;e.vy*=s;}
    e.x+=e.vx*dt;e.y+=e.vy*dt;
    if(Math.abs(e.vx)>24)e.face=e.vx>0?1:-1;
    if(e.dashT>0&&Math.random()<.75&&Host.particles.length<160)
      Host.particles.push({x:e.x,y:e.y,vx:-e.vx*.12,vy:-e.vy*.12,life:.3,t:0,s:rand(5,11),
        col:COLORS[e.avatar.color],r:rand(0,6),vr:0});
    // poeira nos passos (legibilidade do movimento, bem leve)
    if(!e.ghost&&Math.hypot(e.vx,e.vy)>210&&Math.random()<dt*9&&Host.particles.length<160)
      Host.particles.push({x:e.x+rand(-8,8),y:e.y+e.r*.85,vx:-e.vx*.06+rand(-14,14),
        vy:rand(-26,-6),life:rand(.3,.55),t:0,s:rand(5,10),
        col:'rgba(237,235,255,.55)',r:rand(0,6),vr:0});
    if(opts.bounds==='rect'){
      const mL=opts.marginL!=null?opts.marginL:ARENA.l,
        mR=opts.marginR!=null?opts.marginR:ARENA.r,
        mT=opts.marginT!=null?opts.marginT:ARENA.t,
        mB=opts.marginB!=null?opts.marginB:ARENA.b;
      const bounce=opts.slideWalls?0:.72;
      if(e.x<mL+e.r){e.x=mL+e.r;e.vx=Math.abs(e.vx)*bounce;e.squash=.2;}
      if(e.x>mR-e.r){e.x=mR-e.r;e.vx=-Math.abs(e.vx)*bounce;e.squash=.2;}
      if(e.y<mT+e.r){e.y=mT+e.r;e.vy=Math.abs(e.vy)*bounce;e.squash=.2;}
      if(e.y>mB-e.r){e.y=mB-e.r;e.vy=-Math.abs(e.vy)*bounce;e.squash=.2;}
    }
    if(e.ghost){e.x=clamp(e.x,30,W-30);e.y=clamp(e.y,30,H-30);}
  }
  // colisões entre heróis vivos
  const alive=list.filter(e=>e.alive&&!e.ghost);
  for(let i=0;i<alive.length;i++)for(let j=i+1;j<alive.length;j++){
    const a=alive[i],b=alive[j];
    let dx=b.x-a.x,dy=b.y-a.y;let d=Math.hypot(dx,dy);const min=a.r+b.r;
    if(d===0){dx=rand(-1,1);dy=rand(-1,1);d=Math.hypot(dx,dy);}
    if(d<min){
      const nx=dx/d,ny=dy/d,overlap=(min-d)/2;
      a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
      const rvx=b.vx-a.vx,rvy=b.vy-a.vy,rel=rvx*nx+rvy*ny;
      const aDash=a.dashT>0,bDash=b.dashT>0;
      if(aDash&&!bDash){const p=478;b.vx+=nx*p;b.vy+=ny*p-.12*p;a.vx*=.45;a.vy*=.45;hitPlayer(b,a,p);}
      else if(bDash&&!aDash){const p=478;a.vx-=nx*p;a.vy-=ny*p+.12*p;b.vx*=.45;b.vy*=.45;hitPlayer(a,b,p);}
      else if(rel<0){
        const imp=-rel*1.25+30;
        a.vx-=nx*imp*.5;a.vy-=ny*imp*.5;b.vx+=nx*imp*.5;b.vy+=ny*imp*.5;
        if(-rel>190){a.squash=b.squash=.24;Sound.thump(clamp(-rel/900,.1,.4));
          burst((a.x+b.x)/2,(a.y+b.y)/2,'#FFFFFF',7,190);}
      }
      if(Host.mode&&Host.mode.onTouch)Host.mode.onTouch(a,b);
    }
  }
  // projéteis (tomates)
  for(const p of Host.projectiles){
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    for(const e of alive){
      if(e.id===p.from||p.dead)continue;
      if(dist(p.x,p.y,e.x,e.y)<e.r+13){
        p.dead=true;
        const thrower=Host.entities.get(p.from);
        if(thrower)thrower.stats.tomatoHits++;
        e.slowT=1.5;e.stun=Math.max(e.stun,.45);e.squash=.34;
        burst(e.x,e.y,'#ff4757',18,280);Sound.splat();
        floater(e.x,e.y-46,'TOMATE!','#ff8fa3');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:120});
      }
    }
    if(p.x<10||p.x>W-10||p.y<10||p.y>H-10)p.dead=true;
  }
  Host.projectiles=Host.projectiles.filter(p=>!p.dead);
}
function eliminate(e,reason){
  if(!e.alive||e.ghost)return;
  e.alive=false;e.ghost=true;e.squash=.5;e.sqV=2.2;e.deadAt=Host.elapsed;e.survived=Host.elapsed;e.stats.falls++;
  e.bomb=false;e.vx=e.vy=0;
  burst(e.x,e.y,'#ffffff',22,320);Sound.fall();
  floater(e.x,e.y-50,reason||'CAIU!','#FFFFFF');
  const killer=e.lastHitBy&&Host.elapsed-e.lastHitT<3?Host.entities.get(e.lastHitBy):null;
  if(killer&&killer.id!==e.id){killer.ko++;killer.stats.kos++;floater(killer.x,killer.y-56,'+KO','#FFCA45');}
  if(!e.isHost){sendTo(e.id,{k:'banner',t:'VOCÊ VIROU FANTASMA',s:'Jogue tomates em quem ficou!'});
    sendTo(e.id,{k:'vib',ms:[220,60,220]});}
}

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
  e.turboT=0;e.pushX=e.pushY=0;e.offroad=false;e.team=0;e.touches=0;});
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
  vignette(x,.14);}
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
'cenas/zumbi/objetos/vela.png'];
  [...fundos,...objs].forEach(p=>assetImg(p));}
function drawScene(id){
  const fundo=assetImg('cenas/'+id+'/fundo.webp');
  if(fundo){if(id==='galinhas'){const G=GAL_GEO;
      actx.drawImage(fundo,(G.cx-250)*2,(G.cy-250)*2,1000,1000,
        G.cx-G.R,G.cy-G.R,G.R*2,G.R*2);}
    else actx.drawImage(fundo,0,0,W,H);}
  else{if(!SCENE_CACHE[id]){const c=document.createElement('canvas');
      c.width=W;c.height=H;SCENES[id](c.getContext('2d'));SCENE_CACHE[id]=c;}
    actx.drawImage(SCENE_CACHE[id],0,0);}
  const t=Host.elapsed;

}


/* PEGA AS GALINHAS — layout da referência do Arthur (30/12/2026):
   arena de terra no centro NÃO é círculo: é um TETRADECÁGONO (14 lados
   retos) cercado de madeira marrom, 4 currais QUADRADOS (264x264, lados
   retos, cantos 90°) nos cantos com cerca na cor do dono. A PONTA do
   curral voltada pra arena (canto interno) é a entrada, abertura limpa
   no canto, SEM folha de porta, e coincide com o VÉRTICE do polígono:
   a saída da cerca de madeira é o vértice recortado, alinhada com a
   ponta, corredor reto centro→vértice→curral. Abertura assimétrica
   (lado horizontal para 70px antes do canto, vertical 16px — proporção
   da diagonal) pro corte ficar perpendicular ao corredor e o meio da
   entrada cair na linha da saída. Cerca do curral fora do polígono. */
const GAL_GEO={cx:640,cy:360,R:338,pw:252,ph:252,door:72,gapX:70,gapY:16,
  slots:[{x:262,y:186},{x:1018,y:534},{x:1018,y:186},{x:262,y:534}],
  cores:['#FFC21C','#20C93F','#1E9BFF','#FF2E2E']};
function galDoor(slot){const c=GAL_GEO.slots[slot];
  /* a ponta: canto interno do curral, voltado pra arena circular */
  return {x:c.x+(c.x<GAL_GEO.cx?GAL_GEO.pw/2:-GAL_GEO.pw/2),
          y:c.y+(c.y<GAL_GEO.cy?GAL_GEO.ph/2:-GAL_GEO.ph/2),
          sx:c.x<GAL_GEO.cx?1:-1,sy:c.y<GAL_GEO.cy?1:-1};}
function galGate(slot){const d=galDoor(slot);
  /* saída = vértice do tetradecágono de frente pra ponta do curral;
     quadrados puxados pro centro ENCOSTAM na arena: a cerca é recortada
     exatamente na borda do polígono (sem vão de grama, sem invadir) */
  let best=null,bd=1e18;
  for(const [x,y] of galPoly()){const dd=(x-d.x)**2+(y-d.y)**2;
    if(dd<bd){bd=dd;best={x,y};}}
  const a=Math.atan2(d.y-GAL_GEO.cy,d.x-GAL_GEO.cx);
  return {a,x:best.x,y:best.y};}
function galInsidePoly(x,y){const pts=galPoly();let sign=0;
  for(let k=0;k<14;k++){const [x1,y1]=pts[k],[x2,y2]=pts[(k+1)%14];
    const cr=(x2-x1)*(y-y1)-(y2-y1)*(x-x1);
    if(Math.abs(cr)<1e-6)continue;
    const sg=cr>0?1:-1;if(sign&&sg!==sign)return false;sign=sg;}
  return true;}
/* recorta um segmento mantendo só a parte FORA do tetradecágono:
   a cerca do curral termina encostada na borda da arena */
function galClipOutside(x1,y1,x2,y2){const pts=galPoly(),ts=[0,1];
  for(let k=0;k<14;k++){const [ax,ay]=pts[k],[bx,by]=pts[(k+1)%14];
    const dx=x2-x1,dy=y2-y1,ex=bx-ax,ey=by-ay,den=dx*ey-dy*ex;
    if(Math.abs(den)<1e-9)continue;
    const t=((ax-x1)*ey-(ay-y1)*ex)/den,
          u=((ax-x1)*dy-(ay-y1)*dx)/den;
    if(t>0&&t<1&&u>=0&&u<=1)ts.push(t);}
  ts.sort((a,b)=>a-b);const out=[];
  for(let i=0;i<ts.length-1;i++){const t0=ts[i],t1=ts[i+1];
    if(t1-t0<1e-4)continue;const tm=(t0+t1)/2;
    if(!galInsidePoly(x1+(x2-x1)*tm,y1+(y2-y1)*tm))
      out.push([x1+(x2-x1)*t0,y1+(y2-y1)*t0,
                x1+(x2-x1)*t1,y1+(y2-y1)*t1]);}
  return out;}
/* tetradecágono (14 lados retos, igual referência): vértices a cada
   360/14°, girado pra ter lado reto à esquerda/direita; os 4 vértices
   de frente pros currais (167°/193°/347°/13°) são as saídas e coincidem
   com as pontas dos currais quadrados. */
function galPoly(){const G=GAL_GEO,pts=[];
  for(let k=0;k<14;k++){const a=(12.857142857+k*360/14)*Math.PI/180;
    pts.push([G.cx+Math.cos(a)*G.R,G.cy+Math.sin(a)*G.R]);}
  return pts;}
/* Cerca de madeira no TOPO e no FUNDO (vermelho na imagem marcada
   do Arthur) + a paredinha vertical do MEIO de cada lateral (pins
   dele: faltou uma paredinha aqui e daqui também). As diagonais
   laterais de frente pros currais continuam abertas, passagem livre.
   As cercas quadradas e os currais NÃO se movem. Ficam os 4 lados
   do topo (k=8..11), os 4 do fundo (k=1..4) e os lados verticais
   do meio esquerdo (k=6, x=310) e direito (k=13, x=970) do
   tetradecágono. Desenho e colisão usam estes mesmos segmentos,
   então onde a cerca sumiu também não colide. */
const GAL_POLY_SEGS=(()=>{const pts=galPoly(),segs=[];
  for(let k=0;k<14;k++){
    if(![1,2,3,4,6,8,9,10,11,13].includes(k))continue;
    const [x1,y1]=pts[k],[x2,y2]=pts[(k+1)%14];
    segs.push([x1,y1,x2,y2]);}
  return segs;})();
const GAL_SEGS=(()=>{const segs=[],G=GAL_GEO;
  G.slots.forEach((c,slot)=>{const x0=c.x-G.pw/2,x1=c.x+G.pw/2,
      y0=c.y-G.ph/2,y1=c.y+G.ph/2,d=galDoor(slot);
    /* lados retos do quadrado; os dois lados que chegam na ponta
       param g px antes do canto interno = abertura na ponta */
    const ix=d.x,iy=d.y,ox=d.sx>0?x0:x1,oy=d.sy>0?y0:y1;
    for(const sg of [[ox,oy,ix,oy],[ox,oy,ox,iy],
              [ox,iy,ix-d.sx*G.gapX,iy],[ix,oy,ix,iy-d.sy*G.gapY]])
      segs.push(...galClipOutside(...sg));});
  /* cerca de madeira nos 14 lados retos, recortada nas saídas */
  segs.push(...GAL_POLY_SEGS);
  return segs;})();
function galCollide(e){const r=Math.max(10,e.r-3);
  for(const [x1,y1,x2,y2] of GAL_SEGS){
    const dx=x2-x1,dy=y2-y1,L2=dx*dx+dy*dy||1;
    let t=((e.x-x1)*dx+(e.y-y1)*dy)/L2;t=clamp(t,0,1);
    const px=x1+dx*t,py=y1+dy*t;let ox=e.x-px,oy=e.y-py;
    const d=Math.hypot(ox,oy);
    if(d<r){if(d<.01){ox=-dy;oy=dx;}const dd=Math.hypot(ox,oy)||1;
      e.x=px+ox/dd*r;e.y=py+oy/dd*r;
      const vn=e.vx*ox/dd+e.vy*oy/dd;
      if(vn<0){e.vx-=vn*ox/dd;e.vy-=vn*oy/dd;}}}}
function galZone(x,y){const G=GAL_GEO;
  if(galInsidePoly(x,y))return 'arena';
  for(let i=0;i<4;i++){const c=G.slots[i];
    if(Math.abs(x-c.x)<G.pw/2&&Math.abs(y-c.y)<G.ph/2)return i;}
  return Math.hypot(x-G.cx,y-G.cy)<G.R?'arena':'fora';}
function galRoute(b,tx,ty){const G=GAL_GEO,z0=galZone(b.x,b.y),
    z1=galZone(tx,ty);
  if(z0===z1)return [tx,ty];
  const perto=(x,y,r)=>dist(b.x,b.y,x,y)<(r||40);
  /* corredor reto alinhado: saída do círculo (gate) e ponta do curral
     estão na mesma linha radial centro→ponta. Pontos do caminho:
     A = dentro da arena, na linha; B = entre a saída e a ponta;
     D = dentro do curral, logo depois da ponta (diagonal do canto). */
  const caminho=slot=>{const g=galGate(slot),c=G.slots[slot],
      ux=Math.cos(g.a),uy=Math.sin(g.a);
    return {A:[g.x-ux*70,g.y-uy*70],
            B:[g.x,g.y],
            D:[c.x,c.y]};};
  const seguir=pts=>{for(const pt of pts)
      if(!perto(pt[0],pt[1],38))return pt;
    return pts[pts.length-1];};
  const sair=slot=>{const c=caminho(slot);
    if(typeof z0==='number')return seguir([c.D,c.B,c.A]);
    return seguir([c.B,c.A]);};
  const entrar=slot=>{const c=caminho(slot);
    if(z0==='arena')return seguir([c.A,c.B,c.D]);
    if(z0==='fora')return seguir([c.B,c.D]);
    return [tx,ty];};
  if(typeof z0==='number'&&z1==='arena')return sair(z0);
  if(typeof z0==='number'&&typeof z1==='number')return sair(z0);
  if(typeof z1==='number')return entrar(z1);
  if(z0==='fora'&&z1==='arena'){
    let bi=0,bd=1e18;G.slots.forEach((_,i)=>{const g=galGate(i),
      d=dist(b.x,b.y,g.x,g.y);if(d<bd){bd=d;bi=i;}});
    return sair(bi);}
  if(z0==='arena'&&z1==='fora'){
    let bi=0,bd=1e18;G.slots.forEach((_,i)=>{const g=galGate(i),
      d=dist(tx,ty,g.x,g.y);if(d<bd){bd=d;bi=i;}});
    const c=caminho(bi);return seguir([c.A,c.B]);}
  return [tx,ty];}

MODES.push(
{ id:'bomba',name:'PEGA-PEGA EXPLOSIVO',time:60,
  controls:'Joystick anda • encoste pra passar a bomba!',
  objective:'Passe a bomba antes que ela exploda!',
  desc:'Portador corre mais e a ombrada dele alcança longe — mas não dá\npra devolver pra quem te passou! Paredes formando um forte com\nportas pra fintar e TNT que explode. Sobraram 2? DUELO FINAL!',
  init(){this.ms={fuse:8,fuseMax:8,passCd:0,respawn:0,phase:1,booms:0,
      lastPasser:null,noReturnT:0,duel:false,beepT:0,
      /* paredes formando um forte retangular com 4 portas (92px) e
         barra central pra fintar — estrutura simples, sem beco sem
         saída (pedido do Arthur, 30/12/2026: paredes, não caixas
         espalhadas). Portas em x=402/878, linhas y=224/532. */
      walls:[{x:271,y:224,w:170,h:40},{x:640,y:224,w:384,h:40},
             {x:1009,y:224,w:170,h:40},
             {x:271,y:532,w:170,h:40},{x:640,y:532,w:384,h:40},
             {x:1009,y:532,w:170,h:40},
             {x:336,y:378,w:40,h:268},{x:944,y:378,w:40,h:268},
             {x:640,y:378,w:168,h:38}],
      tnts:[{x:118,y:378,dead:false},{x:1162,y:378,dead:false}]};
    spawnCorners(520,235);
    const first=pick(aliveList());if(first)this.giveBomb(first,true);},
  // pavio pelo nº de vivos: muita gente = pavio curto, rodada sempre resolve
  fuseFor(n){const c=CONFIG.bomba;
    // 4 vivos ≈ 10s, duelo (2) ≈ 10,7s; cada explosão encurta o próximo
    return clamp((c.pavioBase+n*c.pavioPorJogador+(n===2?2.5:0)
      -this.ms.booms*.55)*rand(.88,1.08),c.pavioMin,c.pavioMax);},
  giveBomb(e,first,from){participants().forEach(o=>o.bomb=false);e.bomb=true;
    this.ms.passCd=1.05;
    this.ms.lastPasser=from||null;
    this.ms.noReturnT=from?CONFIG.bomba.semDevolucao:0;
    if(first){this.ms.fuseMax=this.fuseFor(aliveList().length);
      this.ms.fuse=this.ms.fuseMax;}
    else{announce('A BOMBA PASSOU!','Corre, '+e.name+'!','#ff4757');Sound.beep(true);}
    if(!e.isHost)sendTo(e.id,{k:'vib',ms:[80,60,80]});},
  onTouch(a,b){const ms=this.ms;if(ms.passCd>0||Host.phase!=='play')return;
    // proibida devolução imediata pra quem passou
    if(a.bomb&&!b.bomb&&!(ms.noReturnT>0&&b===ms.lastPasser)){
      a.passes++;this.giveBomb(b,false,a);}
    else if(b.bomb&&!a.bomb&&!(ms.noReturnT>0&&a===ms.lastPasser)){
      b.passes++;this.giveBomb(a,false,b);}},
  explodeAt(x,y,raio,forca,exceto){
    burst(x,y,'#FF9F45',40,520);burst(x,y,'#ff4757',26,380);
    for(const o of aliveList())if(o!==exceto&&dist(o.x,o.y,x,y)<raio){
      const a=Math.atan2(o.y-y,o.x-x);
      o.vx+=Math.cos(a)*forca;o.vy+=Math.sin(a)*forca;
      o.stun=Math.max(o.stun,.55);o.squash=.4;
      floater(o.x,o.y-52,'ATORDOADO!','#FFCA45');}},
  update(dt){const ms=this.ms;phaseCheck(ms,'O pavio ficou mais curto!');
    ms.passCd=Math.max(0,ms.passCd-dt);
    ms.noReturnT=Math.max(0,ms.noReturnT-dt);
    const vivos=aliveList();
    if(vivos.length===2&&!ms.duel){ms.duel=true;
      announce('⚔ DUELO FINAL!','Arena menor, pavio curto — que vença o melhor!','#FFCA45');
      Sound.horn();}
    const holder=vivos.find(e=>e.bomb);
    if(holder){ms.fuse-=dt;
      // contagem sonora acelerando, sem revelar o segundo exato
      const rate=ms.fuse>6?.9:ms.fuse>3?.5:ms.fuse>1.5?.28:.16;
      ms.beepT-=dt;
      if(ms.beepT<=0){ms.beepT=rate;Sound.beep(ms.fuse<3);
        if(!holder.isHost)sendTo(holder.id,{k:'vib',ms:35});}
      if(ms.fuse<=0){
        Host.shake=CONFIG.legibilidade.shakeMax;Sound.explosion();ms.booms++;
        this.explodeAt(holder.x,holder.y,190,520,holder);
        // TNT do cenário explode de verdade se a explosão for perto
        for(const tnt of ms.tnts)if(!tnt.dead&&dist(tnt.x,tnt.y,holder.x,holder.y)<215){
          tnt.dead=true;Sound.explosion();
          floater(tnt.x,tnt.y-56,'TNT!','#ff4757');
          this.explodeAt(tnt.x,tnt.y,175,560,null);}
        announce('BOOOM!','Lá se foi '+holder.name+'!','#ff4757');
        eliminate(holder,'EXPLODIU!');
        ms.respawn=CONFIG.bomba.respawn;
      }
    }else if(vivos.length>1){ms.respawn-=dt;
      if(ms.respawn<=0){const novo=pick(aliveList());
        ms.fuseMax=this.fuseFor(aliveList().length);ms.fuse=ms.fuseMax;
        this.giveBomb(novo);}}
    stepPhysics(dt,{bounds:'rect',speed:360,magCurve:.5});
    // paredes do forte e TNT (colisão círculo×retângulo, desliza)
    for(const e of aliveList()){
      for(const c of ms.walls.concat(ms.tnts.filter(t=>!t.dead))){
        const hw=(c.w||54)/2,hh=(c.h||54)/2;
        const nx=clamp(e.x,c.x-hw,c.x+hw),ny=clamp(e.y,c.y-hh,c.y+hh);
        let dx=e.x-nx,dy=e.y-ny;const d=Math.hypot(dx,dy);
        if(d<e.r){if(d===0){/* centro dentro da parede: sai pela borda mais perto */
            const dl=e.x-(c.x-hw),dr=(c.x+hw)-e.x,du=e.y-(c.y-hh),dd=(c.y+hh)-e.y;
            const mn=Math.min(dl,dr,du,dd);
            if(mn===dl)e.x=c.x-hw-e.r;else if(mn===dr)e.x=c.x+hw+e.r;
            else if(mn===du)e.y=c.y-hh-e.r;else e.y=c.y+hh+e.r;
            continue;}
          const push=(e.r-d)/(d||1);
          e.x+=dx*push;e.y+=dy*push;
          const vn=e.vx*(dx/(d||1))+e.vy*(dy/(d||1));
          if(vn<0){e.vx-=vn*dx/(d||1);e.vy-=vn*dy/(d||1);
            /* deslize assistido: parte da energia que batia na parede
               vira deslize ao longo dela (sentido do joystick), teto
               na velocidade do jogo — encostar raspando nao freia
               mais pra ~100px/s; reto na parede continua parado. */
            const txv=-dy/(d||1),tyv=dx/(d||1);
            const vt=e.vx*txv+e.vy*tyv;
            const sgn=vt!==0?Math.sign(vt):Math.sign(e.input.x*txv+e.input.y*tyv);
            if(sgn){const spdT=360*(e.bomb?CONFIG.bomba.portadorVel:1);
              const boost=Math.min(Math.abs(vn)*.85,Math.max(0,spdT-Math.abs(vt)));
              e.vx+=txv*sgn*boost;e.vy+=tyv*sgn*boost;}}}}}
    // duelo final: arena encolhe, ninguém foge pra sempre
    if(ms.duel){const ix=CONFIG.bomba.dueloInsetX,iy=CONFIG.bomba.dueloInsetY;
      for(const e of aliveList()){
        if(e.x<ix+e.r){e.x=ix+e.r;e.vx=Math.abs(e.vx)*.7;}
        if(e.x>W-ix-e.r){e.x=W-ix-e.r;e.vx=-Math.abs(e.vx)*.7;}
        if(e.y<iy+e.r){e.y=iy+e.r;e.vy=Math.abs(e.vy)*.7;}
        if(e.y>H-iy+40-e.r){e.y=H-iy+40-e.r;e.vy=-Math.abs(e.vy)*.7;}}}},
  endCheck(){return aliveList().length<=1;},
  metric(e){return Math.round((e.ghost?e.survived:Host.elapsed)+e.passes*4+(aliveList().includes(e)?25:0));},
  detail(e){return (e.ghost?Math.round(e.survived)+'s vivo':'sobreviveu')+' • '+e.passes+' passes de bomba';},
  padSub(e){return e.bomb?'A BOMBA TÁ COM VOCÊ!':e.ghost?'fantasma • jogue tomates!':'fuja de quem tá com a bomba!';},
  draw(){drawScene('bomba');
    const ms=this.ms,t=Host.elapsed;
    if(ms.duel){ // cerca do duelo final
      const ix=CONFIG.bomba.dueloInsetX,iy=CONFIG.bomba.dueloInsetY;
      actx.fillStyle='rgba(20,4,18,.55)';
      actx.fillRect(0,0,W,iy);actx.fillRect(0,H-iy+40,W,iy);
      actx.fillRect(0,0,ix,H);actx.fillRect(W-ix,0,ix,H);
      actx.strokeStyle='rgba(255,71,87,'+(.7+.3*Math.sin(t*7))+')';
      actx.lineWidth=6;actx.strokeRect(ix,iy,W-2*ix,H-2*iy+40);
      actx.font='700 24px Fredoka';actx.textAlign='center';
      actx.fillStyle='#FFCA45';actx.fillText('⚔ DUELO FINAL ⚔',W/2,iy-14);}
    // paredes do forte: painel de metal roxo (imagem da pasta)
    // repetido em segmentos quadrados sobre a caixa de colisão,
    // sem esticar; sombra macia embaixo pra ler como barreira
    const paredeImg=assetImg('cenas/bomba/objetos/parede.png');
    for(const c of ms.walls){
      actx.fillStyle='rgba(8,4,24,.45)';
      actx.fillRect(c.x-c.w/2+4,c.y+c.h/2-4,c.w,13);
      const horiz=c.w>=c.h,len=horiz?c.w:c.h,th=(horiz?c.h:c.w)+6;
      const n=Math.max(1,Math.round(len/46)),seg=len/n;
      for(let i=0;i<n;i++){
        const off=-len/2+seg*(i+.5);
        const px=horiz?c.x+off:c.x,py=horiz?c.y:c.y+off;
        if(paredeImg){actx.save();actx.translate(px,py);
          if(!horiz)actx.rotate(Math.PI/2);
          actx.drawImage(paredeImg,-seg/2-1,-th/2,seg+2,th);
          actx.restore();}
        else{actx.fillStyle='#6B3FA0';
          actx.fillRect(px-(horiz?seg/2:th/2),py-(horiz?th/2:seg/2),
            horiz?seg:th,horiz?th:seg);
          actx.strokeStyle='#100E24';actx.lineWidth=3;
          actx.strokeRect(px-(horiz?seg/2:th/2),py-(horiz?th/2:seg/2),
            horiz?seg:th,horiz?th:seg);}}}
    // TNT que explode de verdade
    for(const tnt of ms.tnts){if(tnt.dead)continue;
      const pulso=1+Math.sin(t*5+tnt.x)*.05;
      if(!drawAssetObj('cenas/bomba/objetos/tnt.png',tnt.x,tnt.y,62*pulso,62*pulso)){
        actx.fillStyle='#C62828';actx.fillRect(tnt.x-26,tnt.y-26,52,52);
        actx.strokeStyle='#100E24';actx.lineWidth=4;
        actx.strokeRect(tnt.x-26,tnt.y-26,52,52);
        actx.fillStyle='#FFFFFF';actx.font='700 17px Fredoka';
        actx.textAlign='center';actx.fillText('TNT',tnt.x,tnt.y+6);}}
    const holder=aliveList().find(e=>e.bomb);
    if(holder){const frac=clamp(ms.fuse/Math.max(1,ms.fuseMax),0,1);
      const pulse=1+Math.sin(t*(ms.fuse<3?16:7))*.08;
      // aro vermelho do portador + anel do pavio
      actx.save();actx.translate(holder.x,holder.y);actx.scale(pulse,pulse);
      actx.beginPath();actx.arc(0,0,50,0,7);
      actx.strokeStyle='rgba(255,34,34,.4)';actx.lineWidth=13;actx.stroke();
      actx.beginPath();actx.arc(0,0,50,-Math.PI/2,-Math.PI/2+6.283*frac);
      actx.strokeStyle=ms.fuse<3?'#ff2222':'#FFCA45';actx.lineWidth=8;actx.stroke();
      actx.restore();
      // seta vermelha quicando sobre o portador
      const ay=holder.y-92+Math.sin(t*7)*7;
      actx.fillStyle='#ff2222';actx.strokeStyle='#100E24';actx.lineWidth=4;
      actx.beginPath();actx.moveTo(holder.x-17,ay);actx.lineTo(holder.x+17,ay);
      actx.lineTo(holder.x,ay+26);actx.closePath();actx.fill();actx.stroke();
      drawAssetObj('cenas/bomba/objetos/bomba.png',holder.x+34,holder.y-34,52*pulse,52*pulse);
      // número só até 3s: no fim, só o som acelera (sem revelar o segundo)
      actx.font='24px "Fredoka"';actx.textAlign='center';
      const rotulo=ms.fuse>=3?'💣 '+Math.ceil(ms.fuse):'💣 !!!';
      actx.fillStyle='#100E24';actx.fillText(rotulo,holder.x+2,holder.y-64);
      actx.fillStyle='#FFFFFF';actx.fillText(rotulo,holder.x,holder.y-66);}}
},
{ id:'tanque',name:'GUERRA DE TANQUES',time:70,
  controls:'Joystick mira e anda • botão = ATIRAR!',
  objective:'Atire nos tanques inimigos! 4 vidas por herói.',
  desc:'Tanque de verdade: esteira, torre e canhão! Tiro ricocheteia 1x\nna parede, blocos dos cantos quebram com 3 tiros e na FASE 2\nos blocos orbitam. Escudo ao nascer — cuidado com o próprio tiro!',
  init(){const C=CONFIG.tanque;
    this.ms={shots:[],marks:[],flashes:[],phase:1,blocks:[
      {x:W/2,y:H/2,r:56,hp:0},
      {x:292,y:204,r:42,hp:C.blocoHp},{x:W-292,y:204,r:42,hp:C.blocoHp},
      {x:292,y:H-172,r:42,hp:C.blocoHp},{x:W-292,y:H-172,r:42,hp:C.blocoHp}]};
    this.ms.blocks.forEach(b=>{b.bx=b.x;b.by=b.y;b.maxHp=b.hp;});
    spawnCorners(520,235);
    participants().forEach(e=>{e.lives=C.vidas;e.tkHits=0;e.speedMul=e.isBot?.94:1;
      e.invuln=C.escudoNascimento;e.spawnShieldT=C.escudoNascimento;
      e.tankAng=e.face>0?0:Math.PI;});},
  aim(e){const d=Math.hypot(e.input.x,e.input.y);
    return d>.08?{x:e.input.x/d,y:e.input.y/d}
      :{x:Math.cos(e.tankAng||0),y:Math.sin(e.tankAng||0)};},
  onDash(e){const a=this.aim(e);
    e.dashCd=CONFIG.dashCd.tanque+(e.isBot?rand(.55,1.15):0);
    const spd=CONFIG.tanque.tiroVel+((this.ms.phase||1)-1)*CONFIG.tanque.tiroVelPorFase;
    this.ms.shots.push({x:e.x+a.x*46,y:e.y+a.y*46,vx:a.x*spd,vy:a.y*spd,
      from:e.id,t:0,bounces:0,trail:[]});
    this.ms.flashes.push({x:e.x+a.x*52,y:e.y+a.y*52,ang:Math.atan2(a.y,a.x),t:0});
    e.vx-=a.x*80;e.vy-=a.y*80;e.squash=-.24;e.sqV=-1.6;
    burst(e.x+a.x*50,e.y+a.y*50,'#FFCA45',8,260);Sound.shot();
    return true;},
  mark(x,y,col){this.ms.marks.push({x,y,t:0,col:col||'#2b2b3d'});
    if(this.ms.marks.length>42)this.ms.marks.shift();},
  update(dt){const ms=this.ms;const ph=phaseCheck(ms,'Os blocos começaram a orbitar!');
    if(ph>=2)for(const b of ms.blocks){if(b.dead)continue;
      const amp=ph===3?40:26,sp=ph===3?.8:.5;
      b.x=b.bx+Math.sin(Host.elapsed*sp+b.bx*.01)*amp;
      b.y=b.by+Math.cos(Host.elapsed*sp*1.13+b.by*.01)*amp*.72;}
    stepPhysics(dt,{bounds:'rect',speed:355,magCurve:.45,slideWalls:true}); // celular: polegar no meio do joystick ja anda bem (teclado magnitude 1 nao muda)
    // torre acompanha a mira (input) ou o movimento
    for(const e of aliveList()){
      const d=Math.hypot(e.input.x,e.input.y);
      let want=null;
      if(d>.08)want=Math.atan2(e.input.y,e.input.x);
      else if(Math.hypot(e.vx,e.vy)>70)want=Math.atan2(e.vy,e.vx);
      if(want!=null){let da=want-(e.tankAng||0);
        da=Math.atan2(Math.sin(da),Math.cos(da));
        e.tankAng=(e.tankAng||0)+clamp(da,-dt*12,dt*12);}}
    // blocos empurram os heróis pra fora
    for(const e of aliveList())for(const b of ms.blocks){if(b.dead)continue;
      const d=dist(e.x,e.y,b.x,b.y),min=b.r+e.r;
      if(d<min&&d>0){const nx=(e.x-b.x)/d,ny=(e.y-b.y)/d;
        e.x=b.x+nx*min;e.y=b.y+ny*min;
        const dot=e.vx*nx+e.vy*ny;
        if(dot<0){e.vx-=dot*nx;e.vy-=dot*ny;}}}
    for(const f of ms.flashes)f.t+=dt;
    ms.flashes=ms.flashes.filter(f=>f.t<.13);
    for(const mk of ms.marks)mk.t+=dt;
    ms.marks=ms.marks.filter(mk=>mk.t<2.6);
    for(const s of ms.shots){s.t+=dt;
      s.trail.push({x:s.x,y:s.y});if(s.trail.length>9)s.trail.shift();
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      if(s.x<42||s.x>W-42||s.y<78||s.y>H-42){
        this.mark(clamp(s.x,42,W-42),clamp(s.y,78,H-42));
        if(s.bounces<1){s.bounces++; // ricochete!
          if(s.x<42){s.x=42;s.vx=Math.abs(s.vx);}
          if(s.x>W-42){s.x=W-42;s.vx=-Math.abs(s.vx);}
          if(s.y<78){s.y=78;s.vy=Math.abs(s.vy);}
          if(s.y>H-42){s.y=H-42;s.vy=-Math.abs(s.vy);}
          burst(s.x,s.y,'#4dc9ff',10,240);Sound.ricochet();
        }else{s.dead=true;burst(s.x,s.y,'#FFCA45',6,180);continue;}}
      for(const b of ms.blocks){if(b.dead)continue;
        if(dist(s.x,s.y,b.x,b.y)<b.r+7){s.dead=true;
          this.mark(s.x,s.y,'#1c2416');
          burst(s.x,s.y,'#FFCA45',9,210);Sound.thump(.18);
          if(b.hp>0){b.hp--; // bloco destrutível racha e quebra
            burst(s.x,s.y,'#8FA97A',12,260);
            if(b.hp<=0){b.dead=true;
              burst(b.x,b.y,'#8FA97A',34,420);burst(b.x,b.y,'#FF9F45',18,340);
              Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+3);
              Sound.explosion();
              floater(b.x,b.y-b.r-8,'BLOCO DESTRUÍDO!','#FFCA45');}
            else floater(b.x,b.y-b.r-8,'RACHOU!','#cfe3b8');}
          break;}}
      if(s.dead)continue;
      for(const e of aliveList()){
        if((e.id===s.from&&s.bounces===0)||e.invuln>0)continue;
        if(dist(s.x,s.y,e.x,e.y)<e.r+12){s.dead=true;
          this.mark(e.x,e.y,'#3d1420');
          const shooter=participants().find(o=>o.id===s.from);
          if(shooter)shooter.tkHits++;
          e.lives--;e.invuln=1.6;e.stun=Math.max(e.stun,.4);e.squash=.4;
          const d=Math.hypot(s.vx,s.vy)||1;
          e.vx+=s.vx/d*460;e.vy+=s.vy/d*460;
          burst(e.x,e.y,'#FF9F45',22,380);Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+4);
          Sound.explosion();
          floater(e.x,e.y-58,e.lives>0?'ACERTOU! '+e.lives+' vida(s)':'DESTRUÍDO!','#ff8fa3');
          if(shooter)floater(shooter.x,shooter.y-58,'+ACERTO','#FFCA45');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:170});
          if(e.lives<=0){e.lastHitBy=s.from;e.lastHitT=Host.elapsed;
            eliminate(e,'EXPLODIU!');}
          break;}}}
    ms.shots=ms.shots.filter(s=>!s.dead&&s.t<1.7);
    aliveList().forEach(e=>e.metric=e.tkHits*15+Math.max(0,e.lives)*10+25);},
  endCheck(){return aliveList().length<=1;},
  metric(e){return e.tkHits*15+Math.max(0,e.lives)*10+
    (aliveList().includes(e)?25:Math.round(e.survived*.4));},
  detail(e){return e.tkHits+' tiro(s) certeiro(s) • '+
    (e.ghost?Math.round(e.survived)+'s vivo':Math.max(0,e.lives)+' vida(s)');},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':
    '♥'.repeat(Math.max(0,e.lives))+' • botão = ATIRAR!';},
  aimLine(e){ // segmento até a parede + prévia apagada do ricochete
    const a=this.aim(e),C=CONFIG.tanque;
    let x=e.x+a.x*50,y=e.y+a.y*50,left=C.miraComprimento;
    const pts=[[x,y]];let dx=a.x,dy=a.y,bounced=false;
    for(let guard=0;guard<3&&left>0;guard++){
      let t=left;
      if(dx>0)t=Math.min(t,(W-42-x)/dx);else if(dx<0)t=Math.min(t,(42-x)/dx);
      if(dy>0)t=Math.min(t,(H-42-y)/dy);else if(dy<0)t=Math.min(t,(78-y)/dy);
      t=Math.max(0,t);x+=dx*t;y+=dy*t;left-=t;pts.push([x,y]);
      if(left<=0)break;
      if(x<=43||x>=W-43)dx=-dx;
      if(y<=79||y>=H-43)dy=-dy;
      if(!bounced){bounced=true;left=Math.min(left,C.ricocheteComprimento);}
      else break;}
    return pts;},
  draw(){drawScene('tanque');
    const ms=this.ms;
    // marcas de impacto no chão
    for(const mk of ms.marks){actx.save();
      actx.globalAlpha=.55*(1-mk.t/2.6);actx.fillStyle=mk.col;
      actx.beginPath();actx.ellipse(mk.x,mk.y+4,17,9,0,0,7);actx.fill();
      actx.globalAlpha*=.7;
      actx.beginPath();actx.ellipse(mk.x-9,mk.y+8,8,4,0,0,7);actx.fill();
      actx.beginPath();actx.ellipse(mk.x+11,mk.y+7,6,3,0,0,7);actx.fill();
      actx.restore();}
    for(const b of ms.blocks){if(b.dead)continue;
      actx.beginPath();actx.arc(b.x,b.y+9,b.r,0,7);actx.fillStyle='rgba(16,14,36,.55)';actx.fill();
      /* bloco ilustrado de cima (27/12/2026); fallback desenhado abaixo */
      const blocoImg=drawAssetObj('cenas/tanque/objetos/bloco.png',b.x,b.y,b.r*2,b.r*2);
      if(!blocoImg){
      const bg2=actx.createRadialGradient(b.x-b.r*.35,b.y-b.r*.4,8,b.x,b.y,b.r*1.15);
      bg2.addColorStop(0,'#8FA97A');bg2.addColorStop(.6,'#5b6b4c');bg2.addColorStop(1,'#3C4A33');
      actx.beginPath();actx.arc(b.x,b.y,b.r,0,7);actx.fillStyle=bg2;actx.fill();
      actx.lineWidth=6;actx.strokeStyle='#100E24';actx.stroke();
      actx.beginPath();actx.arc(b.x,b.y,b.r*.62,0,7);actx.fillStyle='#6e815c';actx.fill();
      actx.lineWidth=4;actx.stroke();
      actx.strokeStyle='#3c4a33';actx.lineWidth=7;
      actx.beginPath();actx.moveTo(b.x-b.r*.4,b.y-b.r*.4);actx.lineTo(b.x+b.r*.4,b.y+b.r*.4);
      actx.moveTo(b.x+b.r*.4,b.y-b.r*.4);actx.lineTo(b.x-b.r*.4,b.y+b.r*.4);actx.stroke();
      actx.fillStyle='#FFCA45';
      for(let i=0;i<6;i++){const a=i/6*Math.PI*2;
        actx.beginPath();actx.arc(b.x+Math.cos(a)*b.r*.85,b.y+Math.sin(a)*b.r*.85,4,0,7);actx.fill();}
      } /* fim fallback bloco desenhado */
      // rachaduras conforme o dano (bloco destrutível)
      if(b.maxHp>0&&b.hp<b.maxHp){
        actx.strokeStyle='rgba(16,14,36,.85)';actx.lineWidth=4;actx.lineCap='round';
        const cracks=b.maxHp-b.hp;
        for(let i=0;i<cracks*3;i++){const a=i*2.35+b.bx*.01;
          actx.beginPath();actx.moveTo(b.x+Math.cos(a)*b.r*.18,b.y+Math.sin(a)*b.r*.18);
          actx.lineTo(b.x+Math.cos(a+.5)*b.r*.55,b.y+Math.sin(a+.5)*b.r*.55);
          actx.lineTo(b.x+Math.cos(a+.25)*b.r*.9,b.y+Math.sin(a+.25)*b.r*.9);
          actx.stroke();}}}
    // linha de mira curta + prévia do ricochete (apagada)
    for(const e of aliveList()){
      const pts=this.aimLine(e);
      actx.save();actx.lineCap='round';actx.setLineDash([7,9]);
      actx.strokeStyle=e.isHost?'rgba(255,255,255,.55)':'rgba(255,255,255,.22)';
      actx.lineWidth=4;actx.beginPath();
      actx.moveTo(pts[0][0],pts[0][1]);
      for(let i=1;i<pts.length;i++)actx.lineTo(pts[i][0],pts[i][1]);
      actx.stroke();actx.setLineDash([]);
      const last=pts[pts.length-1];
      actx.beginPath();actx.arc(last[0],last[1],5,0,7);
      actx.fillStyle='rgba(255,202,69,.7)';actx.fill();actx.restore();}
    // tanque: esteiras + chassi na cor do jogador (herói vai na torre, por cima)
    for(const e of aliveList()){
      const col=COLORS[e.avatar.color]||'#FF4F85';
      const ang=e.tankAng||0,spd=Math.hypot(e.vx,e.vy);
      /* tanque ilustrado de cima, tingido na cor do dono (reserva desenhada) */
      const tankSpr=tintedAsset('cenas/tanque/objetos/tanque.png',col);
      if(tankSpr){
        actx.save();actx.translate(e.x,e.y+4);actx.rotate(ang);
        actx.beginPath();actx.ellipse(6,18,56,30,0,0,7);
        actx.fillStyle='rgba(13,10,36,.45)';actx.fill();
        const tw2=118,th2=85;
        actx.drawImage(tankSpr,-.395*tw2,-th2/2,tw2,th2);
        actx.restore();continue;}
      actx.save();actx.translate(e.x,e.y+4);actx.rotate(ang);actx.scale(.84,.84);
      // sombra
      actx.beginPath();actx.ellipse(0,16,52,30,0,0,7);
      actx.fillStyle='rgba(13,10,36,.45)';actx.fill();
      // esteiras
      for(const side of[-1,1]){
        actx.fillStyle='#23202e';
        actx.beginPath();actx.roundRect(-54,side*31-14,108,28,14);actx.fill();
        actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
        actx.fillStyle='#4a4658';
        const off=(Host.elapsed*spd*.14+e.phase*20)%16;
        for(let i=0;i<7;i++)actx.fillRect(-50+((i*16+off)%100),side*31-10,7,20);
        actx.fillStyle='#6d6880';
        for(const wx of[-38,0,38]){actx.beginPath();
          actx.arc(wx,side*31,9,0,7);actx.fill();}}
      // chassi
      const cg=actx.createLinearGradient(-44,0,48,0);
      cg.addColorStop(0,col);cg.addColorStop(1,'#100E24');
      actx.beginPath();actx.roundRect(-52,-34,108,68,18);
      actx.fillStyle=cg;actx.fill();
      actx.lineWidth=5;actx.strokeStyle='#100E24';actx.stroke();
      actx.fillStyle='rgba(255,255,255,.28)';
      actx.beginPath();actx.roundRect(-48,-30,58,17,8);actx.fill();
      // canhão
      actx.fillStyle='#2b2838';
      actx.beginPath();actx.roundRect(16,-8,52,16,7);actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
      actx.fillStyle=col;actx.fillRect(56,-10,11,20);
      actx.strokeRect(56,-10,11,20);
      // torre (anel onde o herói senta)
      actx.beginPath();actx.arc(-4,0,27,0,7);actx.fillStyle=col;actx.fill();
      actx.lineWidth=5;actx.strokeStyle='#100E24';actx.stroke();
      actx.beginPath();actx.arc(-4,0,19,0,7);
      actx.fillStyle='rgba(255,255,255,.25)';actx.fill();
      actx.restore();}
    // clarão do disparo
    for(const f of ms.flashes){actx.save();
      actx.translate(f.x,f.y);actx.rotate(f.ang);
      const k=1-f.t/.13;actx.globalAlpha=k;
      const fg=actx.createRadialGradient(0,0,2,14,0,44);
      fg.addColorStop(0,'rgba(255,255,255,.95)');
      fg.addColorStop(.4,'rgba(255,202,69,.85)');
      fg.addColorStop(1,'rgba(255,120,40,0)');
      actx.fillStyle=fg;
      actx.beginPath();actx.moveTo(46*k,0);actx.lineTo(6,-17*k);
      actx.lineTo(12,0);actx.lineTo(6,17*k);actx.closePath();actx.fill();
      actx.restore();}
    actx.globalAlpha=1;
    for(const s of ms.shots){
      // cauda do projétil
      if(s.trail.length>1){actx.save();actx.lineCap='round';
        for(let i=1;i<s.trail.length;i++){
          actx.strokeStyle='rgba(255,180,60,'+(i/s.trail.length*.5)+')';
          actx.lineWidth=2+i*.7;actx.beginPath();
          actx.moveTo(s.trail[i-1].x,s.trail[i-1].y);
          actx.lineTo(s.trail[i].x,s.trail[i].y);actx.stroke();}
        actx.restore();}
      if(!drawAssetObj('cenas/tanque/objetos/bala.png',s.x,s.y,34,21,
          Math.atan2(s.vy,s.vx))){
        actx.beginPath();actx.arc(s.x,s.y,9,0,7);actx.fillStyle='#FFCA45';actx.fill();
        actx.lineWidth=3;actx.strokeStyle='#100E24';actx.stroke();
        actx.beginPath();actx.arc(s.x,s.y,4,0,7);actx.fillStyle='#FFFFFF';actx.fill();}}}
},
{ id:'zumbi',name:'PEGA-PEGA ZUMBI',time:60,noExtras:true,
  controls:'Humano: botão = ombrada • Zumbi: botão = SALTAR!',
  objective:'Fuja do zumbi! Último humano vivo vence!',
  desc:'Um bot zumbi surge da terra no meio do cemitério e sai caçando!\nQuem for pego vira zumbi também e ajuda na caça. Use as lajes e\nlápides pra desviar: o último humano vivo é o vencedor!',
  init(){/* layout copiado da referencia do Luciano (27/12/2026): 3 lajes
      grandes inclinadas + lapides menores assimetricas + cruz de pedra,
      centro livre pra correr; rot = inclinacao do sprite e da colisao */
    const L=(x,y,rot)=>({kind:'laje-grande',x,y,rot,w:92,h:172,dw:118,dh:200});
    const M=(x,y,rot,s)=>({kind:'lapide-menor',x,y,rot,w:84*(s||1),h:64*(s||1),
      dw:104*(s||1),dh:85*(s||1)});
    this.ms={phase:1,obstacles:[
      L(442,320,-.20),L(703,386,.10),L(1032,478,.30),
      M(551,183,.12),M(1060,190,.65),M(224,294,0),M(999,320,0),
      M(248,528,.62),M(442,536,.08),M(729,548,-.10),
      {kind:'cruz-pedra',x:838,y:187,rot:0,w:88,h:70,dw:108,dh:90}],
      candles:[[318,196],[612,300],[772,452],[920,592],[352,438],[640,606]]};
    spawnCorners(520,235);
    participants().forEach(e=>{e.zombie=false;e.humanT=0;e.infects=0;e.zGrace=0;
      e.zombieT=0;e.zJump=null;e.zAirT=0;e.emergeT=0;
      e.zArmAng=e.face>0?0:Math.PI;});
    /* Primeiro zumbi = bot NPC surgindo da terra no meio da arena
       (pedido do Arthur, 27/12/2026). Ninguem comeca zumbi: todo mundo
       foge, quem for pego vira zumbi e ajuda na caca, e o ultimo humano
       vivo vence. O bot nao ocupa vaga dos 4 jogadores nem entra no
       placar (ver participants()). */
    removeZombieBot();
    const robo=FACES.find(f=>f.id==='robo');
    const zb=ent('bot-zumbi','ZUMBI',
      {shape:'square',color:'green',face:robo?robo.id:FACES[0].id,
       faceSrc:robo?robo.src:FACES[0].src,hat:'nenhum',
       hatSize:HAT_SIZE_DEF,hatAlt:0,faceSize:1,faceAlt:0},
      {isBot:true,npc:true,botSkill:.92,botT:0,botTx:W/2,botTy:H/2});
    zb.x=W/2;zb.y=365;zb.vx=zb.vy=0;zb.face=1;
    zb.zombie=true;zb.humanT=0;zb.infects=0;zb.zombieT=0;
    zb.zJump=null;zb.zAirT=0;zb.zArmAng=Math.PI/2;
    zb.emergeT=1.6; // tempo surgindo da terra, sem poder infectar
    zb.zGrace=zb.emergeT+.8;
    Host.entities.set(zb.id,zb);this.ms.zBot=zb;
    announce('🧟 O ZUMBI ESTÁ SAINDO DA TERRA!',
      'Corre, galera — último humano vivo vence!','#2ed573');},
  /* Botão do zumbi = salto telegrafado: agacha/brilha (aviso), depois pula. */
  onDash(e){
    if(!e.zombie){ // humano: ombrada de fuga com recarga menor
      e.dashCd=CONFIG.zumbi.dashHumanoCd;e.dashT=.2;
      let dx=e.input.x,dy=e.input.y;const d=Math.hypot(dx,dy);
      if(d<.15){dx=e.face;dy=0;}else{dx/=d;dy/=d;}
      e.vx+=dx*500;e.vy+=dy*500;e.squash=-.18;Sound.dash();
      burst(e.x-dx*20,e.y-dy*20,'rgba(255,243,214,.9)',6,120);
      return true;}
    if(e.zJump||e.zAirT>0)return true;
    let dx=e.input.x,dy=e.input.y;const d=Math.hypot(dx,dy);
    if(d<.15){dx=e.face;dy=0;}else{dx/=d;dy/=d;}
    e.zJump={t:CONFIG.zumbi.saltoAviso,dx,dy};
    e.dashCd=CONFIG.dashCd.salto;e.squash=.3;
    Sound.beep(false);
    floater(e.x,e.y-58,'🧟 VAI PULAR!','#2ed573');
    return true;},
  update(dt){const ph=phaseCheck(this.ms,'Os zumbis ficaram mais rápidos!');
    const zb=this.ms.zBot;
    if(zb&&zb.emergeT>0){
      zb.emergeT=Math.max(0,zb.emergeT-dt);
      zb.input={x:0,y:0};zb.vx=zb.vy=0;
      zb.squash=Math.sin(Host.elapsed*16)*.12;
      if(Math.random()<dt*22)burst(zb.x+rand(-34,34),zb.y+16,
        pick(['#8a5a33','#6b4226','#a9714b','#2ed573']),3,190);
      if(zb.emergeT<=0){zb.squash=.42;Sound.infect();
        burst(zb.x,zb.y+10,'#8a5a33',30,360);
        floater(zb.x,zb.y-64,'🧟 SAIU DA TERRA!','#2ed573');
        Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+3);}}
    // salto: aviso (freia e agacha) -> impulso -> ar
    for(const e of aliveList()){
      e.zAirT=Math.max(0,(e.zAirT||0)-dt);
      if(e.zJump){
        e.zJump.t-=dt;e.squash=Math.max(e.squash,.26);
        e.vx*=Math.exp(-7*dt);e.vy*=Math.exp(-7*dt);
        if(e.zJump.t<=0){
          const j=e.zJump;e.zJump=null;e.zAirT=CONFIG.zumbi.saltoAr;
          e.dashT=CONFIG.zumbi.saltoAr;e.squash=-.22;
          e.vx=j.dx*CONFIG.zumbi.saltoForca;
          e.vy=j.dy*CONFIG.zumbi.saltoForca;
          burst(e.x,e.y+18,'#2ed573',16,260);Sound.dash();Sound.boing();}}}
    stepPhysics(dt,{bounds:'rect',speed:355,marginL:ZUMBI_ARENA.l,
      marginR:ZUMBI_ARENA.r,marginT:ZUMBI_ARENA.t,marginB:ZUMBI_ARENA.b});
    /* obstaculos do cemiterio: colisao com o retangulo INCLINADO (OBB),
       empurrando pra fora pelo eixo de menor penetracao no espaco local
       do obstaculo (vale pra humano, zumbi e bot) */
    for(const e of aliveList())for(const o of this.ms.obstacles){
      const hw=o.w/2+e.r*.82,hh=o.h/2+e.r*.82;
      const c=Math.cos(-(o.rot||0)),sn=Math.sin(-(o.rot||0));
      const dx=e.x-o.x,dy=e.y-o.y;
      const lx=dx*c-dy*sn,ly=dx*sn+dy*c;
      if(Math.abs(lx)<hw&&Math.abs(ly)<hh){
        const px=hw-Math.abs(lx),py=hh-Math.abs(ly);
        let nlx=lx,nly=ly;
        if(px<py)nlx=lx>=0?hw:-hw;else nly=ly>=0?hh:-hh;
        const c2=Math.cos(o.rot||0),s2=Math.sin(o.rot||0);
        e.x=o.x+nlx*c2-nly*s2;e.y=o.y+nlx*s2+nly*c2;
        const vlx=e.vx*c-e.vy*sn,vly=e.vx*sn+e.vy*c;
        const nvlx=px<py?(lx>=0?Math.max(vlx,0):Math.min(vlx,0)):vlx;
        const nvly=px<py?vly:(ly>=0?Math.max(vly,0):Math.min(vly,0));
        e.vx=nvlx*c2-nvly*s2;e.vy=nvlx*s2+nvly*c2;}}
    /* trava final dentro do cenario: nem ombrada, salto, empurrao entre
       herois ou colisao com lapide joga ninguem pra fora da borda de
       pedra (fantasma tomateiro tambem fica dentro) */
    for(const e of aliveList()){
      if(e.x<ZUMBI_ARENA.l+e.r){e.x=ZUMBI_ARENA.l+e.r;e.vx=Math.max(e.vx,0);}
      if(e.x>ZUMBI_ARENA.r-e.r){e.x=ZUMBI_ARENA.r-e.r;e.vx=Math.min(e.vx,0);}
      if(e.y<ZUMBI_ARENA.t+e.r){e.y=ZUMBI_ARENA.t+e.r;e.vy=Math.max(e.vy,0);}
      if(e.y>ZUMBI_ARENA.b-e.r){e.y=ZUMBI_ARENA.b-e.r;e.vy=Math.min(e.vy,0);}}
    /* bracos do zumbi: angulo continuo 360 seguindo joystick/movimento,
       interpolado pelo caminho mais curto (sem travar de lado) */
    for(const e of aliveList())if(e.zombie){
      let alvo=null;const im=Math.hypot(e.input.x,e.input.y);
      if(im>.12)alvo=Math.atan2(e.input.y,e.input.x);
      else if(Math.hypot(e.vx,e.vy)>40)alvo=Math.atan2(e.vy,e.vx);
      if(e.zArmAng==null)e.zArmAng=alvo!=null?alvo:(e.face>0?0:Math.PI);
      else if(alvo!=null){
        let d=((alvo-e.zArmAng)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;
        e.zArmAng+=d*Math.min(1,dt*11);}}
    const alive=aliveList();
    for(const e of alive){
      e.zGrace=Math.max(0,e.zGrace-dt);
      if(!e.zombie)e.humanT+=dt;
      else{e.zombieT+=dt;
        const boost=22+(ph-1)*30;
        if(!e.zJump&&e.zAirT<=0){e.vx+=e.input.x*boost*dt;e.vy+=e.input.y*boost*dt;}
        if(Math.random()<dt*3)burst(e.x,e.y-24,'#2ed573',2,70);}}
    for(const z of alive)if(z.zombie&&z.zGrace<=0&&!z.zJump)
      for(const e of alive)if(!e.zombie&&e.zGrace<=0&&
          dist(z.x,z.y,e.x,e.y)<e.r+z.r+2+(ph-1)*5+(z.zAirT>0?10:0)){
        e.zombie=true;e.zGrace=CONFIG.zumbi.gracaInfeccao;e.squash=.45;z.infects++;
        e.zJump=null;e.zAirT=0;
        burst(e.x,e.y,'#2ed573',26,340);Sound.infect();Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+4);
        floater(e.x,e.y-56,'VIROU ZUMBI!','#2ed573');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:[90,50,90]});
        const humanosRestam=participants().filter(o=>o.alive&&!o.ghost&&!o.zombie);
        if(humanosRestam.length===1)
          floater(humanosRestam[0].x,humanosRestam[0].y-64,
            '🏆 ÚLTIMO HUMANO!','#FFCA45');}
    alive.forEach(e=>e.metric=this.metric(e));},
  endCheck(){const humanos=participants().filter(e=>e.alive&&!e.ghost&&!e.zombie);
    return humanos.length<=1;},
  metric(e){const z=CONFIG.zumbi;
    const humanos=participants().filter(o=>o.alive&&!o.ghost&&!o.zombie);
    return Math.round(e.humanT*z.ptsPorSegundoHumano)
      +(!e.zombie?z.bonusSobreviver:0)
      +e.infects*z.ptsInfeccao
      // ultimo humano vivo e o vencedor, sem discussao de pontos
      +(!e.zombie&&humanos.length===1?250:0);},
  detail(e){return e.zombie?Math.round(e.humanT)+'s humano • '+e.infects+' infecção(ões)':
    'ÚLTIMO HUMANO VIVO! • '+Math.round(e.humanT)+'s';},
  padSub(e){return e.zombie?'🧟 botão = SALTAR! pegue os humanos!':'fuja dos verdes! último vivo vence!';},
  draw(){drawScene('zumbi');
    // buraco na terra no meio da arena, de onde o bot zumbi surge
    {const zb=this.ms.zBot,gx=W/2,gy=385; // buraco fixo no meio, nao segue o bot
     const p=zb?clamp(1-(zb.emergeT||0)/1.6,0,1):1;
     const treme=zb&&zb.emergeT>0?Math.sin(Host.elapsed*30)*2.2:0;
     actx.save();actx.translate(gx+treme,gy);
     // monte de terra remexida
     actx.fillStyle='#5d3d22';
     actx.beginPath();actx.ellipse(0,4,86,30,0,0,7);actx.fill();
     actx.fillStyle='#7a4f2a';
     actx.beginPath();actx.ellipse(-14,-2,62,23,0,0,7);actx.fill();
     actx.fillStyle='#8a5a33';
     actx.beginPath();actx.ellipse(20,2,44,17,0,0,7);actx.fill();
     // boca escura do buraco, abrindo conforme ele surge
     actx.fillStyle='#140d08';
     actx.beginPath();actx.ellipse(0,-2,16+34*p,7+13*p,0,0,7);actx.fill();
     actx.strokeStyle='rgba(20,13,8,.75)';actx.lineWidth=4;actx.lineCap='round';
     for(const a of[-2.7,-1.9,-.7,.5,1.6,2.6]){
       actx.beginPath();
       actx.moveTo(Math.cos(a)*(30+22*p),Math.sin(a)*12);
       actx.lineTo(Math.cos(a)*(58+30*p),Math.sin(a)*20+4);actx.stroke();}
     // torrões espalhados
     actx.fillStyle='#6b4226';
     for(const[tx,ty,tr]of[[-74,10,9],[-52,20,7],[58,16,8],[80,6,6],[30,24,6],[-28,25,5]]){
       actx.beginPath();actx.arc(tx,ty,tr,0,7);actx.fill();}
     actx.restore();}
    // névoa baixa decorativa (a que limita a visão é a máscara pós-heróis)
    const fogN=6+((this.ms.phase||1)-1)*3;
    actx.fillStyle='rgba(120,230,170,'+(.025+((this.ms.phase||1)-1)*.012)+')';
    for(let i=0;i<fogN;i++){actx.beginPath();
      actx.ellipse((i*197+Host.elapsed*26)%(W+240)-120,170+(i*83)%420,165,36,0,0,7);actx.fill();}
    // velinhas decorativas com glow (sem colisao, como na referencia)
    for(const[cx,cy]of this.ms.candles||[]){
      const f=.8+.2*Math.sin(Host.elapsed*9+cx);
      const g=actx.createRadialGradient(cx,cy,2,cx,cy,44*f);
      g.addColorStop(0,'rgba(255,205,110,.5)');g.addColorStop(1,'rgba(255,170,60,0)');
      actx.fillStyle=g;actx.beginPath();actx.arc(cx,cy,44*f,0,7);actx.fill();
      if(!drawAssetObj('cenas/zumbi/objetos/vela.png',cx,cy,36,36)){
        actx.fillStyle='#FFE9B8';actx.beginPath();actx.arc(cx,cy,7,0,7);actx.fill();}}
    // obstaculos do cemiterio inclinados (imagem; reserva simples em 404)
    for(const o of this.ms.obstacles){
      if(drawAssetObj('cenas/zumbi/objetos/'+o.kind+'.png',o.x,o.y,o.dw,o.dh,o.rot))continue;
      actx.save();actx.translate(o.x,o.y);actx.rotate(o.rot||0);
      actx.fillStyle='rgba(8,6,24,.4)';
      actx.beginPath();actx.ellipse(0,o.h/2+8,o.w/2,14,0,0,7);actx.fill();
      actx.fillStyle=o.kind==='laje-grande'?'#7E8DB4':'#6E7CA6';
      actx.beginPath();actx.roundRect(-o.w/2,-o.h/2,o.w,o.h,14);actx.fill();
      actx.lineWidth=5;actx.strokeStyle='#141032';actx.stroke();
      actx.strokeStyle='rgba(20,16,50,.7)';actx.lineWidth=6;actx.lineCap='round';
      if(o.kind==='laje-grande'){
        actx.beginPath();actx.arc(0,-o.h/2+36,15,0,7);actx.stroke();
        actx.beginPath();actx.moveTo(0,-6);actx.lineTo(0,52);
        actx.moveTo(-17,12);actx.lineTo(17,12);actx.stroke();}
      else if(o.kind==='cruz-pedra'){
        actx.lineWidth=17;actx.strokeStyle='#93A3C8';
        actx.beginPath();actx.moveTo(0,-o.h/2+10);actx.lineTo(0,o.h/2-10);
        actx.moveTo(-o.w/2+12,-6);actx.lineTo(o.w/2-12,-6);actx.stroke();}
      else{actx.beginPath();
        for(let i=-1;i<2;i++){actx.moveTo(-o.w/2+16,i*13);actx.lineTo(o.w/2-16,i*13);}
        actx.stroke();}
      actx.restore();}
    // sombra verde sob cada zumbi (sem aro nem palavra: a pele e os
    // braços desenhados no herói já dizem quem é zumbi)
    for(const e of aliveList())if(e.zombie){
      const g=actx.createRadialGradient(e.x,e.y+24,4,e.x,e.y+24,72);
      g.addColorStop(0,'rgba(46,213,115,.42)');g.addColorStop(1,'rgba(46,213,115,0)');
      actx.fillStyle=g;actx.beginPath();
      actx.ellipse(e.x,e.y+24,72,30,0,0,7);actx.fill();}},
  drawTop(){const zb=this.ms.zBot;
    if(!zb||!(zb.emergeT>0))return;
    // monte de terra na frente, tapando a parte do corpo ainda enterrada
    actx.save();actx.translate(zb.x,zb.y+20);
    actx.fillStyle='#6b4226';
    actx.beginPath();actx.ellipse(0,8,58,22,0,0,Math.PI);actx.fill();
    actx.fillStyle='#8a5a33';
    actx.beginPath();actx.ellipse(-16,4,38,15,0,0,Math.PI);actx.fill();
    actx.beginPath();actx.ellipse(24,6,30,12,0,0,Math.PI);actx.fill();
    actx.restore();}
},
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
},
{ id:'pintor',name:'PINTE O CHÃO',time:55,
  controls:'Joystick anda pintando • botão = leque de tinta!',
  objective:'Pinte mais casas que todo mundo!',
  desc:'Andar pinta da sua cor, mas a tinta APAGA com o tempo!\nBotão joga um leque de tinta à frente; acertar um rival\nderruba a tinta dele. Casa dourada pinta 3x3. Nos 10s\nfinais vale o dobro — e o placar fica secreto!',
  init(){this.ms={cols:10,rows:6,cells:new Array(60).fill(null),
      cellT:new Array(60).fill(0),cellFinal:new Array(60).fill(false),
      counts:{},finalCounts:{},phase:1,bonus:27,bonusT:8,
      finalAnnounced:false};
    spawnCorners(520,235);participants().forEach(e=>e.paint=0);},
  cellAt(x,y){const ms=this.ms;
    const cw=(W-80)/ms.cols,ch=(H-140)/ms.rows;
    const i=Math.floor((x-40)/cw),j=Math.floor((y-104)/ch);
    if(i<0||i>=ms.cols||j<0||j>=ms.rows)return null;
    return{i,j,idx:j*ms.cols+i,cw,ch};},
  setCell(e,i,j){const ms=this.ms;
    if(i<0||i>=ms.cols||j<0||j>=ms.rows)return;
    const k=j*ms.cols+i;
    ms.cells[k]=e;ms.cellT[k]=Host.elapsed;
    // casa pintada na reta final vale o dobro (marcada de verdade)
    ms.cellFinal[k]=Host.t<=CONFIG.pintor.finalDobro;},
  paintAround(e,i,j,big){const offs=big?
      [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
      :[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
    for(const[di,dj]of offs)this.setCell(e,i+di,j+dj);},
  onDash(e){const C=CONFIG.pintor;
    e.dashCd=C.cd;e.dashT=.18;e.squash=-.16;
    const mag=Math.hypot(e.input.x,e.input.y);
    const ang=mag>.18?Math.atan2(e.input.y,e.input.x):(e.face>0?0:Math.PI);
    const dx=Math.cos(ang),dy=Math.sin(ang);
    const cw=(W-80)/this.ms.cols,ch=(H-140)/this.ms.rows;
    // leque de tinta à frente: pinta mesmo sem acertar ninguém
    for(let step=1;step<=C.alcanceLeque;step++){
      const spread=step===1?0:1;
      for(let side=-spread;side<=spread;side++){
        const px=e.x+dx*cw*.92*step-dy*cw*.92*side;
        const py=e.y+dy*ch*.92*step+dx*ch*.92*side;
        const c=this.cellAt(px,py);
        if(c)this.setCell(e,c.i,c.j);}}
    const c0=this.cellAt(e.x,e.y);if(c0)this.setCell(e,c0.i,c0.j);
    burst(e.x+dx*44,e.y+dy*44,COLORS[e.avatar.color],18,330);
    Sound.paint();
    floater(e.x+dx*58,e.y+dy*58-24,'SPLASH! 🎨','#FFFFFF');
    return true;},
  onHit(victim,attacker){if(!attacker||!victim)return;
    // acertou: derruba a tinta do rival em volta do impacto
    const ms=this.ms,c=this.cellAt(victim.x,victim.y);
    let apagadas=0;
    if(c)for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
      const ii=c.i+di,jj=c.j+dj;
      if(ii<0||ii>=ms.cols||jj<0||jj>=ms.rows)continue;
      const k=jj*ms.cols+ii;
      if(ms.cells[k]===victim){ms.cells[k]=null;apagadas++;}}
    const ca=this.cellAt(attacker.x,attacker.y);
    if(ca)this.paintAround(attacker,ca.i,ca.j);
    burst(victim.x,victim.y,COLORS[victim.avatar.color],20,320);
    Sound.paint();
    floater(victim.x,victim.y-56,
      apagadas?'DERRUBOU A TINTA!':'SPLASH!','#FFFFFF');},
  update(dt){const ms=this.ms;const ph=phaseCheck(ms,'A tinta apaga mais rápido!');
    stepPhysics(dt,{bounds:'rect',speed:365});
    if(Host.t<=CONFIG.pintor.finalDobro&&!ms.finalAnnounced){
      ms.finalAnnounced=true;
      announce('🔥 RETA FINAL: PONTOS EM DOBRO!',
        'Placar secreto — só revela no fim!','#FF4F85');Sound.horn();}
    const fadeT=ph===3?12.5:ph===2?16:20;
    for(let k=0;k<ms.cells.length;k++)
      if(ms.cells[k]&&Host.elapsed-ms.cellT[k]>fadeT)ms.cells[k]=null;
    ms.bonusT-=dt;
    if(ms.bonusT<=0){ms.bonusT=8;ms.bonus=irand(0,ms.cols*ms.rows-1);
      const cw=(W-80)/ms.cols,ch=(H-140)/ms.rows;
      burst(40+(ms.bonus%ms.cols)*cw+cw/2,104+Math.floor(ms.bonus/ms.cols)*ch+ch/2,'#FFCA45',16,260);
      Sound.coin();}
    for(const e of aliveList()){
      const c=this.cellAt(e.x,e.y);
      if(c){this.setCell(e,c.i,c.j);
        if(c.idx===ms.bonus){this.paintAround(e,c.i,c.j,true);
          floater(e.x,e.y-54,'CASA DOURADA! 3x3','#FFCA45');
          burst(e.x,e.y,'#FFCA45',26,360);Sound.goal();
          ms.bonus=irand(0,ms.cols*ms.rows-1);ms.bonusT=8;}}}
    ms.counts={};ms.finalCounts={};
    ms.cells.forEach((owner,k)=>{if(!owner)return;
      ms.counts[owner.id]=(ms.counts[owner.id]||0)+1;
      if(ms.cellFinal[k])
        ms.finalCounts[owner.id]=(ms.finalCounts[owner.id]||0)+1;});
    participants().forEach(e=>{e.paint=ms.counts[e.id]||0;
      e.paintFinal=ms.finalCounts[e.id]||0;
      e.metric=e.paint*10+e.paintFinal*10;});},
  metric(e){return (e.paint||0)*10+(e.paintFinal||0)*10+e.ko*2;},
  detail(e){return (e.paint||0)+' casa(s) pintada(s)'+
    ((e.paintFinal||0)?' • '+e.paintFinal+' em dobro!':'');},
  padSub(e){return Host.t<=CONFIG.pintor.finalDobro?
    '🔥 reta final: dobro! placar secreto!':
    (e.paint||0)+' casas • botão joga tinta!';},
  draw(){const ms=this.ms;
    drawScene('pintor');
    const cw=(W-80)/ms.cols,ch=(H-140)/ms.rows;
    for(let j=0;j<ms.rows;j++)for(let i=0;i<ms.cols;i++){
      const owner=ms.cells[j*ms.cols+i],x=40+i*cw,y=104+j*ch;
      /* célula ilustrada tingida na cor do dono (reserva chapada) */
      const celSpr=owner?tintedAsset('cenas/pintor/objetos/celula.png',
          COLORS[owner.avatar.color])
        :tintedAsset('cenas/pintor/objetos/celula-vazia.png',
          (i+j)%2?'#FBF3DE':'#F1E3C2');
      if(celSpr){actx.globalAlpha=owner?.94:1;
        actx.drawImage(celSpr,x,y,cw,ch);actx.globalAlpha=1;}
      else{
        actx.fillStyle=owner?COLORS[owner.avatar.color]:((i+j)%2?'#FBF3DE':'#F1E3C2');
        actx.globalAlpha=owner?.88:1;
        actx.fillRect(x+2,y+2,cw-4,ch-4);
        actx.globalAlpha=1;
        actx.strokeStyle='#100E24';actx.lineWidth=3;
        actx.strokeRect(x+2,y+2,cw-4,ch-4);}
      if(owner){
        // sem números/marcações na casa: quem pintou lê pela cor
        // (placar continua na barrinha fora do chão)
        const age=Host.elapsed-ms.cellT[j*ms.cols+i];
        if(age>10){actx.fillStyle='rgba(247,236,210,'+clamp((age-10)/6,0,.55)+')';
          actx.fillRect(x+2,y+2,cw-4,ch-4);}}
      if(j*ms.cols+i===ms.bonus){
        const pulse=.65+Math.sin(Host.elapsed*8)*.35;
        actx.strokeStyle='rgba(255,202,69,'+pulse+')';actx.lineWidth=5;
        actx.strokeRect(x+5,y+5,cw-10,ch-10);
        actx.font='22px "Fredoka"';actx.textAlign='center';actx.fillStyle='#FFCA45';
        actx.fillText('★',x+cw/2,y+ch/2+8);}}
    // barrinha de contagem (secreta na reta final)
    const secreto=Host.t<=CONFIG.pintor.finalDobro&&Host.phase==='play';
    const list=participants().slice().sort((a,b)=>(b.paint||0)-(a.paint||0));
    const total=Math.max(1,list.reduce((s2,e)=>s2+(e.paint||0),0));
    let bx=40;const bw=W-80;
    actx.fillStyle='#100E24';actx.fillRect(bx-3,63,bw+6,28);
    if(secreto){
      actx.fillStyle='#3A2E6B';actx.fillRect(bx,65,bw,24);
      actx.font='800 19px Nunito';actx.textAlign='center';actx.fillStyle='#FFCA45';
      actx.fillText('🔥 PONTOS EM DOBRO — placar secreto, revela no fim!',W/2,83);
    }else{
      for(const e of list){const seg=bw*(e.paint||0)/total;
        if(seg>1){actx.fillStyle=COLORS[e.avatar.color];
          actx.fillRect(bx,65,seg,24);
          if(seg>64){actx.font='800 17px Nunito';actx.textAlign='center';
            actx.fillStyle='#100E24';
            actx.fillText(e.name+' '+(e.paint||0),bx+seg/2,82);}}
        bx+=seg;}}}
},
{ id:'galinhas',name:'PEGA AS GALINHAS!',time:60,
  controls:'Joystick anda • encoste pra pegar • botão = ombrada!',
  objective:'Pegue galinhas e leve pro seu cercado!',
  desc:'O bando é LIMITADO e já tá todo no terreiro (2 DOURADAS valem 3!).\nEncoste pra pegar (até 3 na cabeça, cada uma deixa você mais lento) e leve pro SEU cercado no canto. Elas fogem rápido e mudam de direção — encurrale ou atordoe com ombrada de perto!\nAcabaram as soltas? Roube do cercado alheio (1 por vez) e derrube as do amigo!',
  init(){const C=CONFIG.galinhas,list=participants(),n=list.length;
    /* 4 cercados GRANDES nos cantos da arena (322x196), um por jogador.
       Ordem dos cantos: cima-esquerda, baixo-direita (2 jogadores ficam
       em diagonal, mesma distância do bando), cima-direita, baixo-esq.
       Canto sem dono vira decoração neutra no desenho. */
    const pw=GAL_GEO.pw,ph2=GAL_GEO.ph;
    const slots=GAL_GEO.slots;
    this.ms={phase:1,chickens:[],pens:[],slots};
    list.forEach((e,i)=>{
      const c=slots[i%slots.length];
      const pen={owner:e,x:c.x,y:c.y,w:pw,h:ph2,slot:i%slots.length};
      e.pen=pen;this.ms.pens.push(pen);
      e.carry=[];e.chickPts=0;e.chickGold=0;e.chickDrops=0;
      e.stealLock=false;e.speedMul=1;
      // nasce DENTRO da arena circular, no quadrante do próprio curral,
      // virado pro bando no centro (como na referência)
      const a=Math.atan2(c.y-GAL_GEO.cy,c.x-GAL_GEO.cx);
      e.x=GAL_GEO.cx+Math.cos(a)*208;e.y=GAL_GEO.cy+Math.sin(a)*208;
      e.vx=e.vy=0;e.face=c.x<W/2?-1:1;});
    /* Estoque FIXO (26/12/2026): o bando inteiro já nasce espalhado no
       terreiro, douradas incluídas e visíveis — nada aparece do nada e
       não há reposição. Acabaram as soltas, o jogo segue no roubo e na
       ombrada até o tempo acabar. */
    const total=C.estoque[n]||20;
    const placed=[];
    for(let i=0;i<total;i++){
      const gold=i<C.douradas;
      // bando agrupado no centro da arena circular (referência)
      let bx=W/2,by=H/2;
      for(let tent=0;tent<400;tent++){
        const a=rand(0,Math.PI*2),rr=Math.sqrt(Math.random())*112;
        bx=GAL_GEO.cx+Math.cos(a)*rr;by=GAL_GEO.cy+Math.sin(a)*rr*.92;
        const folga=tent<220?34:24;
        if(placed.some(o=>dist(bx,by,o.x,o.y)<folga))continue;
        if(gold&&placed.some(o=>o.gold&&dist(bx,by,o.x,o.y)<120))continue;
        break;}
      const ch={x:bx,y:by,vx:0,vy:0,face:Math.random()<.5?-1:1,gold,
        value:gold?C.douradaValor:1,state:'free',owner:null,
        phase:rand(0,6.28),wanderA:rand(0,6.28),wanderT:rand(.4,2),
        peckT:rand(0,2),panicT:0,pickCd:0,runPh:rand(0,6.28),
        burstT:0,burstCd:rand(.2,1),jukeT:rand(.3,.8),jukeA:0,
        stunT:0,stunCd:0};
      placed.push(ch);this.ms.chickens.push(ch);}},
  insidePen(e,pen,pad){pad=pad||0;
    return Math.abs(e.x-pen.x)<pen.w/2+pad&&Math.abs(e.y-pen.y)<pen.h/2+pad
      &&!galInsidePoly(e.x,e.y);},
  onHit(victim,attacker){ // ombrada derruba TODAS as galinhas carregadas
    if(!victim.carry||!victim.carry.length)return;
    const C=CONFIG.galinhas;
    for(const ch of victim.carry){
      ch.state='free';ch.owner=null;ch.pickCd=C.derrubadaCd;
      ch.panicT=rand(.8,1.2);
      const a=rand(0,Math.PI*2);
      ch.x=victim.x+Math.cos(a)*46;
      ch.y=victim.y+Math.sin(a)*40;
      {const dd=Math.hypot(ch.x-GAL_GEO.cx,ch.y-GAL_GEO.cy),
        lim=GAL_GEO.R-40;
       if(dd>lim){ch.x=GAL_GEO.cx+(ch.x-GAL_GEO.cx)/dd*lim;
         ch.y=GAL_GEO.cy+(ch.y-GAL_GEO.cy)/dd*lim;}}
      ch.vx=Math.cos(a)*260;ch.vy=Math.sin(a)*260;}
    victim.carry=[];victim.chickDrops=(victim.chickDrops||0)+1;
    burst(victim.x,victim.y-40,'#FFFFFF',20,300);Sound.chicken(false);
    floater(victim.x,victim.y-64,'DERRUBOU AS GALINHAS! 🐔','#FFFFFF');},
  update(dt){const C=CONFIG.galinhas,ms=this.ms;
    const ph=phaseCheck(ms,Host.elapsed>38?
      'Elas tão voando baixo!':'As galinhas ficaram mais espertas!');
    stepPhysics(dt,{bounds:'rect',speed:345});
    for(const e of aliveList())if(!e.ghost)galCollide(e);
    // estoque fixo: sem reposição. Sem galinha solta, vale roubo/ombrada
    // até o tempo acabar (o placar continua vivo no cercado alheio).
    const herois=aliveList();
    // velocidade: cada galinha na cabeça pesa
    for(const e of herois)
      e.speedMul=1-C.lentoPorGalinha*(e.carry?e.carry.length:0);
    // --- galinhas ---
    for(const ch of ms.chickens){
      ch.pickCd=Math.max(0,ch.pickCd-dt);
      if(ch.state==='carried')continue;
      ch.peckT-=dt;if(ch.peckT<-rand(.5,1.4))ch.peckT=rand(.6,1.6);
      let mx=0,my=0,spd=0;
      if(ch.state==='pen'){
        const pen=ch.owner.pen;
        // foge de ladrão dentro/perto do cercado (roubar exige encostar)
        const ladrao=herois.find(e=>e!==ch.owner&&
          this.insidePen(e,pen,26));
        ch.stunT=Math.max(0,(ch.stunT||0)-dt);
        if(ladrao){const a=Math.atan2(ch.y-ladrao.y,ch.x-ladrao.x);
          mx=Math.cos(a);my=Math.sin(a);spd=C.fugaCercado;}
        else{ch.wanderT-=dt;
          if(ch.wanderT<=0){ch.wanderT=rand(1,2.6);
            ch.wanderA=rand(0,Math.PI*2);}
          if(ch.peckT>0){mx=Math.cos(ch.wanderA);my=Math.sin(ch.wanderA);
            spd=C.ciscarVel;}}
        for(const o of ms.chickens){if(o===ch||o.state!=='pen'||
            o.owner!==ch.owner)continue;
          const d=dist(ch.x,ch.y,o.x,o.y);
          if(d>0&&d<38){mx+=(ch.x-o.x)/d*.8;my+=(ch.y-o.y)/d*.8;}}
        const ml2=Math.hypot(mx,my)||1;
        ch.x+=mx/ml2*spd*dt;ch.y+=my/ml2*spd*dt;
        ch.x=clamp(ch.x,pen.x-pen.w/2+28,pen.x+pen.w/2-28);
        ch.y=clamp(ch.y,pen.y-pen.h/2+28,pen.y+pen.h/2-28);
        if(pen.x<GAL_GEO.cx)ch.x=Math.min(ch.x,pen.x+36);
        else ch.x=Math.max(ch.x,pen.x-36);
        if(pen.y<GAL_GEO.cy)ch.y=Math.min(ch.y,pen.y+36);
        else ch.y=Math.max(ch.y,pen.y-36);
      }else{ // livre: cisca; fugindo é rápida, arrancada e imprevisível
        let perto=null,pd=1e9;
        for(const e of herois){const d=dist(ch.x,ch.y,e.x,e.y);
          if(d<pd){pd=d;perto=e;}}
        ch.panicT=Math.max(0,ch.panicT-dt);
        ch.burstCd=Math.max(0,(ch.burstCd||0)-dt);
        ch.burstT=Math.max(0,(ch.burstT||0)-dt);
        ch.stunCd=Math.max(0,(ch.stunCd||0)-dt);
        ch.stunT=Math.max(0,(ch.stunT||0)-dt);
        const fugaR=ph===3?C.fugaRaio3:ph===2?C.fugaRaio2:C.fugaRaio1;
        const fugindo=ch.stunT<=0&&(ch.panicT>0||(perto&&pd<fugaR));
        /* Atordoamento: ombrada de raspão (herói em dash bem perto)
           deixa a galinha tonta por ~0,7s — é a ferramenta pra pegar
           sem frustrar. Recarga longa pra não virar farm. */
        if(ch.stunT<=0&&ch.stunCd<=0&&perto&&pd<78&&perto.dashT>0){
          ch.stunT=.7;ch.stunCd=C.atordoaCd;ch.burstT=0;
          burst(ch.x,ch.y-24,'#FFCA45',10,200);Sound.chicken(ch.gold);
          floater(ch.x,ch.y-52,'ATORDOADA! 💫','#FFCA45');}
        if(ch.stunT>0){spd=0;mx=ch.vx;my=ch.vy;}
        else if(fugindo){
          // arrancada quando o herói entra no raio de fuga
          if(ch.burstCd<=0&&pd<fugaR*.82){
            ch.burstT=.45;ch.burstCd=rand(1.1,1.9);
            ch.jukeA=rand(.55,1.15)*(Math.random()<.5?-1:1);
            ch.jukeT=rand(.3,.55);}
          ch.jukeT-=dt;
          if(ch.jukeT<=0){ch.jukeT=rand(.35,.8);
            ch.jukeA=rand(.35,1.0)*(Math.random()<.5?-1:1);}
          const a=Math.atan2(ch.y-perto.y,ch.x-perto.x)+
            Math.sin(Host.elapsed*6+ch.phase)*.5+ch.jukeA*.75;
          mx=Math.cos(a);my=Math.sin(a);
          // desvia de parede/cercado: não se encurrala sozinha de graça,
          // mas desliza ao longo da borda (encurralar continua valendo)
          {const dc=Math.hypot(ch.x-GAL_GEO.cx,ch.y-GAL_GEO.cy)||1;
           if(dc>GAL_GEO.R-105){const f=(dc-(GAL_GEO.R-105))/105*1.5;
             mx+=(GAL_GEO.cx-ch.x)/dc*f;my+=(GAL_GEO.cy-ch.y)/dc*f;}}
          spd=Math.min(C.fugaPico,
            (ph===3?C.fugaVel3:ph===2?C.fugaVel2:C.fugaVel1)*
            (ch.gold?1.1:1)*(ch.burstT>0?1.22:1));
        }else{ch.wanderT-=dt;
          if(ch.wanderT<=0){ch.wanderT=rand(.8,2.4);
            // tende a voltar pro bando no centro
            const centro=Math.atan2(H/2-ch.y,W/2-ch.x);
            ch.wanderA=centro+rand(-1.5,1.5);}
          if(ch.peckT>0){mx=Math.cos(ch.wanderA);my=Math.sin(ch.wanderA);
            spd=C.ciscarVel*(ph===3?1.5:ph===2?1.25:1);}}
        // separação leve do bando (não vira uma bola só)
        for(const o of ms.chickens){if(o===ch||o.state!=='free')continue;
          const d=dist(ch.x,ch.y,o.x,o.y);
          if(d>0&&d<34){mx+=(ch.x-o.x)/d*.55;my+=(ch.y-o.y)/d*.55;}}
        const ml=Math.hypot(mx,my)||1;
        const resp=ch.stunT>0?10:8.5;
        ch.vx=lerp(ch.vx,mx/ml*spd,Math.min(1,dt*resp));
        ch.vy=lerp(ch.vy,my/ml*spd,Math.min(1,dt*resp));
        ch.x+=ch.vx*dt;ch.y+=ch.vy*dt;
{const dc=Math.hypot(ch.x-GAL_GEO.cx,ch.y-GAL_GEO.cy),
          lim=GAL_GEO.R-30;
         if(dc>lim){ch.x=GAL_GEO.cx+(ch.x-GAL_GEO.cx)/dc*lim;
           ch.y=GAL_GEO.cy+(ch.y-GAL_GEO.cy)/dc*lim;}}
        // galinha livre não entra em cercado (só entregue/roubada)
        for(const pen of ms.pens)if(this.insidePen(ch,pen,-6)){
          const dx=ch.x-pen.x,dy=ch.y-pen.y;
          if(Math.abs(dx)/(pen.w/2)>Math.abs(dy)/(pen.h/2))
            ch.x=pen.x+Math.sign(dx||1)*(pen.w/2+2);
          else ch.y=pen.y+Math.sign(dy||1)*(pen.h/2+2);}
      }
      const vel=ch.state==='pen'?spd:Math.hypot(ch.vx,ch.vy);
      if(Math.abs(ch.state==='pen'?mx:ch.vx)>8)
        ch.face=(ch.state==='pen'?mx:ch.vx)>0?1:-1;
      ch.runPh+=dt*(4+vel*.09);ch.moving=vel>26;}
    // --- pegar / roubar / entregar ---
    for(const e of herois){
      if(!e.carry)e.carry=[];
      // entregar no próprio cercado
      if(e.carry.length&&e.pen&&this.insidePen(e,e.pen,-4)){
        let pts=0;
        for(const ch of e.carry){pts+=ch.value;
          if(ch.gold)e.chickGold=(e.chickGold||0)+1;
          ch.state='pen';ch.owner=e;ch.pickCd=C.rouboCd;
          ch.x=e.pen.x+(e.pen.x<GAL_GEO.cx?-1:1)*rand(-24,78);
          ch.y=e.pen.y+(e.pen.y<GAL_GEO.cy?-1:1)*rand(-24,78);
          ch.vx=ch.vy=0;}
        e.carry=[];e.chickPts=(e.chickPts||0)+pts;
        e.squash=-.24;burst(e.x,e.y-30,'#FFCA45',18,280);Sound.deliver();
        floater(e.x,e.y-62,'+'+pts+' 🐔 NO CERCADO!','#FFCA45');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:70});}
      // trava do roubo: só 1 por entrada em cercado alheio
      const emAlheio=ms.pens.some(p=>p.owner!==e&&this.insidePen(e,p,10));
      if(!emAlheio)e.stealLock=false;
      if(e.carry.length>=C.capacidade)continue;
      for(const ch of ms.chickens){
        if(ch.pickCd>0||ch.state==='carried')continue;
        if(ch.state==='pen'&&(ch.owner===e||e.stealLock))continue;
        if(dist(e.x,e.y,ch.x,ch.y)<e.r+10){
          const roubou=ch.state==='pen';
          const dono=ch.owner;
          ch.state='carried';ch.owner=e;ch.vx=ch.vy=0;e.squash=.22;
          e.carry.push(ch);
          burst(ch.x,ch.y,ch.gold?'#FFCA45':'#FFFFFF',12,220);
          if(roubou)Sound.steal();else Sound.chicken(ch.gold);
          if(roubou){e.stealLock=true;
            // placar = galinhas NO cercado: roubou, o dono perde o ponto
            // (senão a mesma galinha contava duas vezes ao ser entregue)
            if(dono)dono.chickPts=Math.max(0,(dono.chickPts||0)-ch.value);
            floater(e.x,e.y-64,'ROUBOU! 🐔','#FF8FA3');
            if(dono&&!dono.isHost)sendTo(dono.id,{k:'vib',ms:130});}
          else floater(e.x,e.y-64,
            ch.gold?'PEGOU A DOURADA! ★3':'PEGOU! 🐔',
            ch.gold?'#FFCA45':'#FFFFFF');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:45});
          break;}}}
    participants().forEach(e=>{e.metric=this.metric(e);});},
  metric(e){ // pontos no cercado mandam; desempate: douradas, carregando, quedas
    const carregando=(e.carry||[]).reduce((s,c)=>s+c.value,0);
    return Math.max(0,(e.chickPts||0)*1000+(e.chickGold||0)*50+
      carregando*5-Math.min(9,e.chickDrops||0));},
  detail(e){return (e.chickPts||0)+' ponto(s) de galinha no cercado'+
    ((e.chickGold||0)?' • '+e.chickGold+' dourada(s) ★':'')+
    ((e.carry&&e.carry.length)?' • '+e.carry.length+' na cabeça':'');},
  padSub(e){return e.carry&&e.carry.length?
    '🐔'.repeat(e.carry.length)+' leve pro seu cercado!':
    '🐔 '+(e.chickPts||0)+' no cercado • pegue galinhas!';},
  /* Cercado estático pré-renderizado (26/12/2026): palha, trilhos e
     ~28 mourões com gradiente eram ~5,7ms/frame. Cache por canto+cor;
     por frame só drawImage + glow de retorno + plaquinha. */
  penCanvas(pen,col){
    if(!this._penCache)this._penCache={};
    const cercaSpr=tintedAsset('cenas/galinhas/objetos/cerca.png',col);
    const mouraoSpr=tintedAsset('cenas/galinhas/objetos/mourao.png',col);
    const key=pen.slot+'|'+col+'|'+(cercaSpr&&mouraoSpr?'img':'reserva');
    if(this._penCache[key])return this._penCache[key];
    const pad=30,c=document.createElement('canvas');
    c.width=pen.w+pad*2;c.height=pen.h+pad*2;
    const x2=c.getContext('2d');
    const cx=pen.w/2+pad,cy=pen.h/2+pad,x=pad,y=pad;
    const sx=pen.x<GAL_GEO.cx?1:-1,sy=pen.y<GAL_GEO.cy?1:-1;
    /* ponta = canto interno (voltado pra arena); abertura limpa ali,
       sem folha de porta: os dois lados param antes do canto */
    const ix=cx+sx*pen.w/2,iy=cy+sy*pen.h/2;
    const ox=cx-sx*pen.w/2,oy=cy-sy*pen.h/2,gx=GAL_GEO.gapX,gy=GAL_GEO.gapY;
    /* cerca recortada na borda do tetradecágono: quadrado puxado pro
       centro ENCOSTA na arena, sem vão e sem invadir o interior */
    const wx=lx=>pen.x+(lx-cx),wy=ly=>pen.y+(ly-cy);
    const lx2=v=>cx+(v-pen.x),ly2=v=>cy+(v-pen.y);
    const sides=[[ox,oy,ix,oy],[ox,oy,ox,iy],
                 [ox,iy,ix-sx*gx,iy],[ix,oy,ix,iy-sy*gy]];
    const clipped=sides.flatMap(([a,b,c2,d])=>
      galClipOutside(wx(a),wy(b),wx(c2),wy(d))
        .map(([p1,p2,p3,p4])=>[lx2(p1),ly2(p2),lx2(p3),ly2(p4)]));
    if(cercaSpr&&mouraoSpr){
      /* cerca DESENHADA (asset novo madeira pintada tingivel) com
         sombra macia no chao pra fazer parte do cenario; posicao,
         tamanho e colisao exatamente os mesmos */
      x2.shadowColor='rgba(35,55,8,.30)';x2.shadowBlur=3;
      x2.shadowOffsetY=3;
      const segW=180,segH=30;
      const fenceH=(fy,xa,xb)=>{const a=Math.min(xa,xb),b=Math.max(xa,xb);
        for(let fx=a;fx<b;fx+=segW){const w=Math.min(segW,b-fx);
          x2.drawImage(cercaSpr,0,0,cercaSpr.width*w/segW,cercaSpr.height,
            fx,fy-segH/2,w,segH);}};
      const fenceV=(fx,ya,yb)=>{const a=Math.min(ya,yb),b=Math.max(ya,yb);
        x2.save();x2.translate(fx,0);x2.rotate(Math.PI/2);
        for(let fy=a;fy<b;fy+=segW){const w=Math.min(segW,b-fy);
          x2.drawImage(cercaSpr,0,0,cercaSpr.width*w/segW,cercaSpr.height,
            fy,-segH/2,w,segH);}
        x2.restore();};
      for(const [a,b,c2,d] of clipped)
        if(Math.abs(b-d)<1)fenceH(b,a,c2);else fenceV(a,b,d);
      const post=(px,py,big)=>{if(galInsidePoly(wx(px),wy(py)))return;
        const ps=big?17:14;
        x2.drawImage(mouraoSpr,px-ps/2,py-ps/2,ps,ps);};
      /* cantos fechados + pontas da abertura e do encosto na arena */
      post(ox,oy,true);post(ix,oy,true);post(ox,iy,true);
      post(ix-sx*gx,iy,true);post(ix,iy-sy*gy,true);
      for(const [a,b,c2,d] of clipped){post(a,b,true);post(c2,d,true);}
      for(let px=x+64;px<x+pen.w-24;px+=64){
        post(px,oy);if(Math.abs(px-ix)>gx+18)post(px,iy);}
      for(let py=y+64;py<y+pen.h-24;py+=64){
        post(ox,py);if(Math.abs(py-iy)>gy+18)post(ix,py);}
      x2.shadowColor='transparent';x2.shadowBlur=0;x2.shadowOffsetY=0;
    }else{ // reserva: trilhos retos quadrados, abertura limpa na ponta
      const rail=(x1,y1,x2b,y2)=>{x2.lineCap='square';
        x2.strokeStyle='#100E24';x2.lineWidth=13;
        x2.beginPath();x2.moveTo(x1,y1);x2.lineTo(x2b,y2);x2.stroke();
        x2.strokeStyle=col;x2.lineWidth=8;
        x2.beginPath();x2.moveTo(x1,y1);x2.lineTo(x2b,y2);x2.stroke();};
      for(const [a,b,c2,d] of clipped)rail(a,b,c2,d);}
    this._penCache[key]=c;return c;},
  /* cerca de madeira marrom seguindo o circulo, com aberturas limpas
     (sem folha de portao) alinhadas as pontas dos currais */
  /* arena de terra em tetradecágono (14 lados retos): cobre a terra
     redonda do fundo com grama fora do polígono e redesenha a terra
     (textura do próprio fundo) recortada no polígono */
  arenaPoly(){
    const G=GAL_GEO,pts=galPoly();
    const path=()=>{actx.beginPath();
      pts.forEach(([x,y],k)=>k?actx.lineTo(x,y):actx.moveTo(x,y));
      actx.closePath();};
    if(!this._grassTile){const c=document.createElement('canvas');
      c.width=c.height=256;const x2=c.getContext('2d'),rnd=sr(77);
      x2.fillStyle='#93c41e';x2.fillRect(0,0,256,256);
      for(let n=0;n<260;n++){x2.fillStyle=rnd()<.5?'#a8d62e':'#7fb516';
        x2.globalAlpha=.25+rnd()*.4;x2.beginPath();
        x2.ellipse(rnd()*256,rnd()*256,8+rnd()*30,5+rnd()*16,rnd()*3,0,7);
        x2.fill();}
      x2.globalAlpha=1;this._grassTile=c;}
    actx.save();
    actx.beginPath();actx.arc(G.cx,G.cy,G.R+22,0,7);path();
    actx.clip('evenodd');
    actx.fillStyle=actx.createPattern(this._grassTile,'repeat');
    actx.fillRect(G.cx-G.R-24,G.cy-G.R-24,(G.R+24)*2,(G.R+24)*2);
    actx.restore();
    const fundo=assetImg('cenas/galinhas/fundo.webp');
    actx.save();path();actx.clip();
    if(fundo)actx.drawImage(fundo,(G.cx-250)*2,(G.cy-250)*2,1000,1000,
        G.cx-G.R,G.cy-G.R,G.R*2,G.R*2);
    else{actx.fillStyle='#c97a3d';actx.fillRect(0,0,W,H);}
    actx.restore();
    /* borda da terra só onde a cerca continua (topo/fundo): nas
       laterais abertas não há linha separando centro e currais */
    actx.lineWidth=7;actx.strokeStyle='#7c4a20';actx.lineCap='square';
    actx.beginPath();
    for(const [x1,y1,x2,y2] of GAL_POLY_SEGS){
      actx.moveTo(x1,y1);actx.lineTo(x2,y2);}
    actx.stroke();},
  /* cerca de madeira marrom só nos lados do topo/fundo do
     tetradecágono; laterais abertas, passagem livre pros currais */
  circleFence(){
    const cercaSpr=tintedAsset('cenas/galinhas/objetos/cerca.png','#9A652F');
    const mouraoSpr=tintedAsset('cenas/galinhas/objetos/mourao.png','#7C4E22');
    if(mouraoSpr&&cercaSpr){
      /* cerca de madeira DESENHADA (mesmo asset tingivel dos currais,
         marrom) girada ao longo de cada lado reto, com sombra macia;
         mesma posicao/tamanho/colisao de antes */
      actx.save();
      actx.shadowColor='rgba(35,55,8,.30)';actx.shadowBlur=3;
      actx.shadowOffsetY=3;
      for(const [x1,y1,x2,y2] of GAL_POLY_SEGS){
        const a=Math.atan2(y2-y1,x2-x1);
        const L=Math.hypot(x2-x1,y2-y1);
        actx.save();actx.translate(x1,y1);actx.rotate(a);
        actx.beginPath();actx.rect(0,-15,L,30);actx.clip();
        for(let fx=-40;fx<L;fx+=140)
          actx.drawImage(cercaSpr,fx,-13,140,26);
        actx.restore();
        for(let d=26;d<L-10;d+=52){
          const px=x1+Math.cos(a)*d,py=y1+Math.sin(a)*d;
          actx.save();actx.translate(px,py);actx.rotate(a);
          actx.drawImage(mouraoSpr,-6.5,-6.5,13,13);actx.restore();}}
      /* mourão grande só nas pontas onde a cerca para de frente pro
         curral (corte vermelho→azul), sem fechar a passagem */
      for(const [x1,y1,x2,y2] of GAL_POLY_SEGS)
        for(const [px,py] of [[x1,y1],[x2,y2]])
          if(GAL_GEO.slots.some(c=>Math.abs(px-c.x)<=GAL_GEO.pw/2+2&&
                                  Math.abs(py-c.y)<=GAL_GEO.ph/2+2))
            actx.drawImage(mouraoSpr,px-8,py-8,16,16);
      actx.restore();
    }else{
      actx.lineCap='round';
      for(const [w,col] of [[13,'#5E3B18'],[8,'#9A652F']]){
        actx.strokeStyle=col;actx.lineWidth=w;actx.beginPath();
        for(const [x1,y1,x2,y2] of GAL_POLY_SEGS){
          actx.moveTo(x1,y1);actx.lineTo(x2,y2);}
        actx.stroke();}}},
  /* canto sem dono: decoração neutra também em cache */
  decorCanvas(slot,i){
    if(!this._decorCache)this._decorCache={};
    const arvImg=assetImg('cenas/galinhas/objetos/arvore.png');
    const fenoImg=assetImg('cenas/galinhas/objetos/feno.png');
    const barrilImg=assetImg('cenas/galinhas/objetos/barril.png');
    const floresImg=assetImg('cenas/galinhas/objetos/flores.png');
    const dkey=i+'|'+(arvImg&&fenoImg&&barrilImg&&floresImg?'img':'reserva');
    if(this._decorCache[dkey])return this._decorCache[dkey];
    const c=document.createElement('canvas');c.width=400;c.height=320;
    const x2=c.getContext('2d'),cx=200,cy=160;
    const sx=slot.x<W/2?-1:1,topo=slot.y<H/2;
    const rnd=sr(900+i*37);
    if(arvImg&&fenoImg&&barrilImg&&floresImg){
      x2.fillStyle='rgba(30,110,25,.35)';
      x2.beginPath();x2.ellipse(cx,cy+30,150,74,0,0,7);x2.fill();
      x2.drawImage(floresImg,cx-110,cy-54,220,167);
      x2.drawImage(arvImg,cx+sx*88-65,(topo?cy+62:cy+82)-65,130,130);
      const fx=cx-sx*96,fy=cy+(topo?52:-34);
      x2.drawImage(fenoImg,fx-45,fy-45,90,90);
      x2.drawImage(barrilImg,cx-sx*18-36,(cy+(topo?78:-46))-36,72,72);
      this._decorCache[dkey]=c;return c;}
    x2.fillStyle='rgba(30,110,25,.35)';
    x2.beginPath();x2.ellipse(cx,cy+30,150,74,0,0,7);x2.fill();
    for(let k=0;k<34;k++){const px=cx+(rnd()-.5)*270,
        py=cy+(rnd()-.5)*150+16;
      x2.fillStyle=['#FF8FB3','#FFCA45','#FFFFFF','#FF5964'][k%4];
      x2.beginPath();x2.arc(px,py,4.6,0,7);x2.fill();
      x2.fillStyle='#FFF3D6';
      x2.beginPath();x2.arc(px,py,1.8,0,7);x2.fill();}
    tree(x2,cx+sx*88,topo?cy+62:cy+82,1.12,rnd);
    const fx=cx-sx*96,fy=cy+(topo?52:-34);
    x2.fillStyle='rgba(0,0,0,.25)';
    x2.beginPath();x2.ellipse(fx,fy+18,44,11,0,0,7);x2.fill();
    const hg=x2.createRadialGradient(fx-14,fy-14,6,fx,fy,46);
    hg.addColorStop(0,'#FFE08A');hg.addColorStop(1,'#D9A441');
    x2.fillStyle=hg;x2.beginPath();x2.arc(fx,fy,41,0,7);x2.fill();
    x2.lineWidth=4;x2.strokeStyle='rgba(110,69,31,.8)';x2.stroke();
    x2.lineWidth=3;x2.strokeStyle='rgba(160,106,53,.65)';
    for(const r of[28,17,7]){x2.beginPath();x2.arc(fx,fy,r,0,7);
      x2.stroke();}
    barrel(x2,cx-sx*18,cy+(topo?78:-46),.92);
    this._decorCache[dkey]=c;return c;},
  draw(){const ms=this.ms,t=Host.elapsed;
    drawScene('galinhas');
    this.arenaPoly();
    const ink='#100E24';
    /* 4 currais nos cantos, sempre visiveis (referencia): com dono na
       cor dele, sem dono na cor fixa do canto */
    GAL_GEO.slots.forEach((slot,i)=>{
      const pen=ms.pens.find(p=>p.slot===i);
      const col=pen?(COLORS[pen.owner.avatar.color]||'#FF4F85')
                   :GAL_GEO.cores[i];
      const fake=pen||{x:slot.x,y:slot.y,w:GAL_GEO.pw,h:GAL_GEO.ph,slot:i};
      if(pen){const e=pen.owner;
        pen._pts=ms.chickens.filter(c=>c.state==='pen'&&c.owner===e)
          .reduce((sm,c)=>sm+c.value,0);
        pen._ladrao=aliveList().some(o=>o!==e&&this.insidePen(o,pen,10));
        if(e.carry&&e.carry.length)actx.drawImage(glowSprite(col+'55'),
          pen.x-pen.w*.95,pen.y-pen.h*1.35,pen.w*1.9,pen.h*2.7);}
      actx.drawImage(this.penCanvas(fake,col),
        slot.x-GAL_GEO.pw/2-30,slot.y-GAL_GEO.ph/2-30);});
    this.circleFence();
    /* arvores do cenario POR CIMA da cerca onde sobrepoem (a cerca
       passa atras da copa, nao por cima da arvore) */
    const arvFrente=assetImg('cenas/galinhas/objetos/arvores-frente.png');
    if(arvFrente)actx.drawImage(arvFrente,0,0,W,H);
    // galinhas livres e guardadas (carregadas vão sobre o herói)
    const soltas=ms.chickens.filter(c=>c.state!=='carried')
      .sort((a,b)=>a.y-b.y);
    for(const ch of soltas)
      drawChicken(actx,ch.x,ch.y,ch.gold?1.14:1.02,ch.face,ch.gold,t,ch);
    /* plaquinhas por cima das galinhas: número, nome e contador grande,
       encostadas na cerca de fora — galinha guardada não cobre o número
       (a área dela no cercado para antes da plaquinha) */
    for(const pen of ms.pens){
      const e=pen.owner,col=COLORS[e.avatar.color]||'#FF4F85';
      const topo=pen.y<H/2,cy=topo?pen.y-pen.h/2:pen.y+pen.h/2;
      const label=(e.num||'?')+' '+(e.symbol||'★')+' '+e.name+
        '   🐔 '+(pen._pts||0);
      if(!pen._lab||pen._lab.txt!==label){
        let fs=25;actx.font='600 '+fs+'px Fredoka';
        while(actx.measureText(label).width>252&&fs>16){fs-=1.5;
          actx.font='600 '+fs+'px Fredoka';}
        pen._lab={txt:label,fs,
          tw:Math.min(pen.w-8,actx.measureText(label).width+34)};}
      const fs=pen._lab.fs,tw=pen._lab.tw;
      actx.font='600 '+fs+'px Fredoka';
      const lx=pen.x-tw/2,ly=cy-23;
      actx.fillStyle='rgba(0,0,0,.35)';
      actx.beginPath();actx.roundRect(lx+3,ly+5,tw,46,13);actx.fill();
      actx.fillStyle='#171233';
      actx.beginPath();actx.roundRect(lx,ly,tw,46,13);actx.fill();
      actx.lineWidth=4;actx.strokeStyle=pen._ladrao&&
        Math.floor(t*7)%2?'#FF2222':col;actx.stroke();
      actx.fillStyle=col;
      for(const nx of[lx+13,lx+tw-13]){actx.beginPath();
        actx.arc(nx,cy,4,0,7);actx.fill();}
      actx.textAlign='center';actx.fillStyle='#FFFFFF';
      actx.fillText(label,pen.x,cy+fs*.36);
      if(pen._ladrao){actx.font='600 34px Fredoka';
        actx.fillStyle='#FF2222';actx.strokeStyle=ink;actx.lineWidth=5;
        const ix=pen.x+(pen.x<W/2?pen.w/2-14:-pen.w/2+14);
        actx.strokeText('!',ix,cy+12);actx.fillText('!',ix,cy+12);}}
    arenaGlow('rgba(255,214,120,.10)');}
},
);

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
/* van de fuga saturada na cor do dono: gira o matiz dos pixels
   vermelhos da imagem base, preservando dinheiro/vidros/sombra */
const BANCO_VAN_SPRITE={};
function bancoVanSprite(col){
  if(BANCO_VAN_SPRITE[col])return BANCO_VAN_SPRITE[col];
  const img=assetImg('cenas/banco/objetos/van-fuga.png');
  if(!img)return null;
  const c=document.createElement('canvas');
  c.width=img.naturalWidth;c.height=img.naturalHeight;
  const x=c.getContext('2d');
  const m=/^#?([0-9a-f]{6})$/i.exec(col||'');
  let hue=0;
  if(m){const n=parseInt(m[1],16);
    const r=(n>>16)&255,g=(n>>8)&255,b=n&255;
    const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;
    if(d){if(mx===r)hue=((g-b)/d)%6;else if(mx===g)hue=(b-r)/d+2;
      else hue=(r-g)/d+4;hue*=60;if(hue<0)hue+=360;}}
  /* van base vermelha: gira o matiz inteiro pra cor do dono */
  x.filter='hue-rotate('+hue+'deg) saturate(1.15)';
  x.drawImage(img,0,0);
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

MODES.push(
{ id:'banco',name:'ASSALTO AO BANCO',time:60,noExtras:true,
  controls:'Joystick anda • encoste pra pegar e depositar • botão = ombrada!',
  objective:'Roube o banco e deposite na sua van!',
  desc:'Entre no BANCO (direita), pegue pilhas de dinheiro e barras de OURO (valem 3) — até 3 na cabeça, e cada uma pesa!\\nAtravesse a RUA e deposite na SUA van colorida (esquerda). Carro do trânsito que encosta atordoa e derruba TUDO no chão pra galera roubar — ombrada também derruba!',
  init(){const C=CONFIG.banco,G=BANCO_GEO,list=participants(),n=list.length;
    this.ms={phase:1,phasePrev:1,loot:[],cars:[],police:[],
      spawnT:0,goldT:rand(11,15),sirenT:0,warned10:false,
      stats:{depositos:0,policia:0,ombrada:0}};
    list.forEach((e,i)=>{
      const slot=G.slotOrder[i%4],sy=G.slotsY[slot];
      const car={owner:e,x:G.carX,y:sy,slot,popT:0,
        rect:{x:G.carX-G.carW/2,y:sy-G.carH/2,w:G.carW,h:G.carH}};
      e.van=car;this.ms.cars.push(car);
      e.carry=[];e.bankPts=0;e.bankGold=0;e.bankDrops=0;e.bankHitCd=0;
      e.bankPlan=null;e.bankPlanT=rand(.4,1.4);
      e.bankGreed=Math.random()<.42?2:3;
      e.bankStuckT=0;e.bankSideT=0;e.speedMul=1;e.bankGainAt=0;
      e.x=G.carX+G.carW/2+24;e.y=sy;e.vx=e.vy=0;e.face=1;});
    /* estoque visível já no início, com 1 ouro garantido na disputa */
    const total=C.estoqueBase+n;
    for(let i=0;i<total;i++)this.spawnLoot(i===0);
    /* viaturas patrulhando a rua: uma desce, outra sobe */
    this.ms.police=[
      {x:490,y:560,dir:-1,factor:.97,phase:0,kind:'amarelo',hue:pick([0,30,200,270,330])},
      {x:720,y:160,dir:1,factor:1.03,phase:2.1,kind:'verde',hue:pick([160,200,270,20])}];},
  policeVel(){const C=CONFIG.banco;
    return C.policiaVel[this.ms.phase||1]||C.policiaVel[1];},
  lootSpotOk(bx,by){const G=BANCO_GEO;
    /* só nasce onde dá pra chegar andando: bolsão da entrada do
       banco, em frente às mesas. Nada dentro da fachada (parede),
       atrás das mesas nem no interior selado atrás dos balcões. */
    if(bx<932||bx>992||by<238||by>492)return false;
    for(const r of this.solids())
      if(bx>r.x-30&&bx<r.x+r.w+30&&by>r.y-30&&by<r.y+r.h+30)
        return false;
    if(dist(bx,by,G.vault.x,G.vault.y)<G.vault.r+56)return false;
    return true;},
  spawnLoot(forceGold){const C=CONFIG.banco,ms=this.ms;
    const ph=ms.phase||1;
    const gold=forceGold||Math.random()<C.ouroChance[ph];
    let bx=962,by=360,achou=false;
    for(let tent=0;tent<80;tent++){
      bx=rand(936,988);by=rand(242,488);
      if(!this.lootSpotOk(bx,by))continue;
      if(ms.loot.some(o=>dist(bx,by,o.x,o.y)<58))continue;
      if(participants().some(e=>dist(bx,by,e.x,e.y)<70))continue;
      achou=true;break;}
    if(!achou){const seguros=[[962,262],[962,330],[962,398],[962,466],
        [962,296],[962,364],[962,432]];
      seguros.sort((p,q)=>Math.min(...ms.loot.map(o=>dist(q[0],q[1],o.x,o.y)))-
        Math.min(...ms.loot.map(o=>dist(p[0],p[1],o.x,o.y))));
      bx=seguros[0][0];by=seguros[0][1];}
    ms.loot.push({x:bx,y:by,vx:0,vy:0,gold:!!gold,
      value:gold?C.ouroValor:1,pickCd:.15,age:0,dropped:false,
      phase:rand(0,6.28)});
    if(gold)ms.goldT=rand(12,16);},
  rectDist(px,py,r){const nx=clamp(px,r.x,r.x+r.w),
    ny=clamp(py,r.y,r.y+r.h);return Math.hypot(px-nx,py-ny);},
  solids(){const G=BANCO_GEO;
    return G.counters.concat(
      G.facadeSegs.map(s=>({x:G.facadeX,y:s[0],w:G.facadeW,h:s[1]-s[0]})),
      [{x:1200,y:0,w:80,h:720}],
      this.ms.cars.map(c=>c.rect));},
  dropAll(e){if(!e.carry||!e.carry.length)return 0;
    const G=BANCO_GEO,items=e.carry;e.carry=[];
    items.forEach((it,i)=>{
      const a=rand(0,6.28)+i*2.1,d=rand(44,80);
      it.x=clamp(e.x+Math.cos(a)*d,52,W-52);
      it.y=clamp(e.y+Math.sin(a)*d*.82,96,H-44);
      it.vx=Math.cos(a)*rand(120,230);it.vy=Math.sin(a)*rand(90,180);
      it.pickCd=.75;it.dropped=true;it.age=Math.max(it.age,.4);
      /* não deixa o saque preso dentro de balcão/carro/fachada/cofre */
      for(const r of this.solids())
        if(it.x>r.x-14&&it.x<r.x+r.w+14&&it.y>r.y-14&&it.y<r.y+r.h+14){
          if(Math.abs(it.y-(r.y-16))<Math.abs(it.y-(r.y+r.h+16)))
            it.y=r.y-16;else it.y=r.y+r.h+16;}
      const dv=dist(it.x,it.y,G.vault.x,G.vault.y);
      if(dv<G.vault.r+18&&dv>0){
        it.x=G.vault.x+(it.x-G.vault.x)/dv*(G.vault.r+20);
        it.y=G.vault.y+(it.y-G.vault.y)/dv*(G.vault.r+20);}
      it.x=clamp(it.x,52,W-52);it.y=clamp(it.y,96,H-44);
      this.ms.loot.push(it);});
    return items.length;},
  onHit(victim,attacker){const C=CONFIG.banco;
    if(victim.invuln>0||(victim.bankHitCd||0)>0)return;
    victim.bankHitCd=1.6;
    const dropped=this.dropAll(victim);
    victim.stun=Math.max(victim.stun,dropped?C.atordoaOmbrada:.34);
    victim.squash=.38;
    if(dropped){victim.bankDrops=(victim.bankDrops||0)+1;
      this.ms.stats.ombrada++;
      burst(victim.x,victim.y-34,'#7ED957',18,280);Sound.cash();
      floater(victim.x,victim.y-64,'DERRUBOU TUDO! 💰','#7ED957');
      if(!victim.isHost)sendTo(victim.id,{k:'vib',ms:130});}},
  policeHit(e,car){const C=CONFIG.banco;
    const had=e.carry&&e.carry.length;
    this.dropAll(e);
    e.stun=Math.max(e.stun,C.atordoaPolicia);
    e.invuln=Math.max(e.invuln,C.invulnPolicia);
    e.bankDrops=(e.bankDrops||0)+1;this.ms.stats.policia++;
    const side=e.x<car.x?-1:1;
    e.vx=side*440;e.vy=car.dir*190;e.squash=.48;e.sqV=2.4;
    Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+5);
    burst(e.x,e.y,'#FF4757',16,320);burst(e.x,e.y,'#FFCA45',14,280);
    Sound.crash();Sound.horn();
    floater(e.x,e.y-66,had?'🚗 ATROPELADO! DERRUBOU TUDO!':'🚗 ATROPELADO!',
      '#FF8FA3');
    if(!e.isHost)sendTo(e.id,{k:'vib',ms:[170,60,170]});},
  update(dt){const C=CONFIG.banco,G=BANCO_GEO,ms=this.ms;
    const ph=phaseCheck(ms,Host.elapsed>38?
      '🚗 Mais um carro na rua e OURO no cofre!':
      '🚗 O trânsito acelerou!');
    if(ph!==ms.phasePrev){ms.phasePrev=ph;
      if(ph>=3&&ms.police.length<3){
        const ocupados=ms.police.filter(c=>c.x===490).map(c=>c.y);
        let melhorY=870,melhorD=-1;
        for(let yy=-160;yy<=880;yy+=20){
          const d=Math.min(...ocupados.map(o=>Math.abs(o-yy)));
          if(d>melhorD){melhorD=d;melhorY=yy;}}
        ms.police.push({x:490,y:melhorY,dir:-1,factor:1.08,phase:4.2,kind:'amarelo',hue:pick([0,30,200,270,330])});
        Sound.horn();}}
    stepPhysics(dt,{bounds:'rect',marginL:30,marginR:W-30,
      marginT:70,marginB:H-30,speed:380}); /* +8% pedido Arthur 30/12 */
    const solids=this.solids();
    for(const e of aliveList()){
      const weight=(e.carry||[]).reduce((s,it)=>
        s+(it.gold?C.lentoOuro/C.lentoItem:1),0);
      e.speedMul=1-C.lentoItem*weight;
      e.bankHitCd=Math.max(0,(e.bankHitCd||0)-dt);
      for(const r of solids)pushOutRect(e,r);
      const dv=dist(e.x,e.y,G.vault.x,G.vault.y);
      if(dv<e.r+G.vault.r&&dv>0){
        e.x=G.vault.x+(e.x-G.vault.x)/dv*(e.r+G.vault.r);
        e.y=G.vault.y+(e.y-G.vault.y)/dv*(e.r+G.vault.r);}}
    for(const car of ms.cars)car.popT=Math.max(0,(car.popT||0)-dt*2.6);
    /* viaturas patrulhando a rua (sobe/desce, entra pelo outro lado) */
    const vel=this.policeVel();
    for(const car of ms.police){
      car.y+=car.dir*vel*car.factor*dt;
      if(car.dir>0&&car.y>H+170){car.y=-170;
        car.hue=pick([0,30,90,160,200,270,330]);}
      if(car.dir<0&&car.y<-170){car.y=H+170;
        car.hue=pick([0,30,90,160,200,270,330]);}}
    /* nunca colados: mesma faixa mantém distância mínima entre
       centros (carro tem 282 de comprimento; 410 = 128 livres) */
    for(let i=0;i<ms.police.length;i++)
      for(let j=0;j<ms.police.length;j++){
        if(i===j)continue;
        const a=ms.police[i],b=ms.police[j];
        if(a.x!==b.x||a.dir!==b.dir)continue;
        let gap=(b.y-a.y)*a.dir;const ciclo=H+340;
        gap=((gap%ciclo)+ciclo)%ciclo;
        if(gap>0&&gap<410)a.y-=a.dir*(410-gap);}
    for(const e of aliveList()){
      if(e.invuln>0)continue;
      for(const car of ms.police)
        if(Math.abs(e.x-car.x)<65&&Math.abs(e.y-car.y)<121){
          this.policeHit(e,car);break;}}
    /* saque no chão: desliza, para e espera ser roubado */
    for(const it of ms.loot){
      it.age+=dt;it.pickCd=Math.max(0,it.pickCd-dt);
      if(it.vx||it.vy){it.x+=it.vx*dt;it.y+=it.vy*dt;
        const damp=Math.exp(-4.2*dt);it.vx*=damp;it.vy*=damp;
        if(Math.hypot(it.vx,it.vy)<14)it.vx=it.vy=0;
        for(const r of solids)
          if(it.x>r.x-12&&it.x<r.x+r.w+12&&it.y>r.y-12&&it.y<r.y+r.h+12){
            if(Math.abs(it.y-(r.y-14))<Math.abs(it.y-(r.y+r.h+14)))
              it.y=r.y-14;else it.y=r.y+r.h+14;
            it.vy=0;}
        const dv2=dist(it.x,it.y,G.vault.x,G.vault.y);
        if(dv2<G.vault.r+16&&dv2>0){
          it.x=G.vault.x+(it.x-G.vault.x)/dv2*(G.vault.r+18);
          it.y=G.vault.y+(it.y-G.vault.y)/dv2*(G.vault.r+18);
          it.vx=it.vy=0;}
        it.x=clamp(it.x,48,W-48);it.y=clamp(it.y,92,H-40);}}
    /* reposição justa dentro do banco */
    ms.goldT-=dt;ms.spawnT-=dt;
    const target=C.estoqueBase+participants().length;
    if(ms.loot.length<target&&ms.spawnT<=0){
      ms.spawnT=.95;
      const semOuro=!ms.loot.some(it=>it.gold);
      this.spawnLoot(semOuro&&ms.goldT<=0);}
    /* pegar e depositar */
    for(const e of aliveList()){
      if(!e.carry)e.carry=[];
      if(e.stun>0)continue;
      if(e.carry.length&&e.van&&
          this.rectDist(e.x,e.y,e.van.rect)<46){
        let pts=0;
        for(const it of e.carry){pts+=it.value;
          if(it.gold)e.bankGold=(e.bankGold||0)+1;}
        e.carry=[];e.bankPts=(e.bankPts||0)+pts;e.squash=-.26;
        ms.stats.depositos++;e.bankGainAt=Host.elapsed;
        e.van.popT=1;
        burst(e.van.x+96,e.van.y-24,'#FFCA45',22,320);
        burst(e.x,e.y-30,'#7ED957',14,240);
        Sound.register();Sound.cash();
        floater(e.x,e.y-66,'+'+pts+' 💰 NA VAN!','#FFCA45');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:80});}
      if(e.carry.length>=C.capacidade)continue;
      for(let i=ms.loot.length-1;i>=0;i--){const it=ms.loot[i];
        if(it.pickCd<=0&&dist(e.x,e.y,it.x,it.y)<e.r+20){
          ms.loot.splice(i,1);e.carry.push(it);e.squash=.2;
          e.bankGainAt=Host.elapsed;
          burst(it.x,it.y,it.gold?'#FFCA45':'#7ED957',13,230);
          if(it.gold)Sound.gold();else Sound.cash();
          floater(e.x,e.y-64,it.gold?'BARRA DE OURO! ★3':'PEGOU! 💰',
            it.gold?'#FFCA45':'#7ED957');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:45});
          break;}}}
    if(!ms.warned10&&Host.t<=10.5&&Host.phase==='play'){
      ms.warned10=true;
      announce('⏰ 10 SEGUNDOS!','Deposita o saque na sua van!','#FFCA45');
      Sound.horn();}
    participants().forEach(e=>e.metric=this.metric(e));},
  metric(e){const carry=(e.carry||[]).reduce((s,it)=>s+it.value,0);
    return Math.max(0,(e.bankPts||0)*1000+(e.bankGold||0)*40+
      carry*5-Math.min(9,e.bankDrops||0));},
  detail(e){return (e.bankPts||0)+' depositado(s) na van'+
    ((e.bankGold||0)?' • '+e.bankGold+' ouro ★':'')+
    ((e.carry&&e.carry.length)?' • '+e.carry.length+' carregando':'');},
  padSub(e){const carry=e.carry||[];
    if(e.stun>0)return '🚗 ATORDOADO! Levanta e corre!';
    if(carry.length){const val=carry.reduce((s,it)=>s+it.value,0);
      return '💰'.repeat(carry.length)+' vale '+val+
        ' → SUA VAN! ($'+(e.bankPts||0)+')';}
    return '$'+(e.bankPts||0)+' na van • pegue no banco, cuidado com o trânsito!';},
  /* ===== bot do assalto: rouba, atravessa prevendo a viatura,
     deposita, rouba saque caído e dá ombrada em rival carregado ===== */
  botThink(b,dt){const C=CONFIG.banco,G=BANCO_GEO,ms=this.ms;
    if(b.stun>0||!b.alive||b.ghost){b.input={x:0,y:0};return;}
    const skill=b.botSkill||.85;
    const carry=b.carry?b.carry.length:0;
    const carryVal=(b.carry||[]).reduce((s,it)=>s+it.value,0);
    const foes=aliveList().filter(o=>o!==b);
    const carPoint={x:b.van.x+G.carW/2+24,y:b.van.y};
    const distCar=dist(b.x,b.y,carPoint.x,carPoint.y);
    b.bankPlanT=(b.bankPlanT||0)-dt;
    if(b.bankPlanT<=0){b.bankPlanT=rand(1.6,3.1);
      b.bankPlan=Math.random()<.17?'hunt':'loot';}
    /* saque mais atraente: valor, distância, caído na rua e disputa */
    let loot=null,lootScore=1e18;
    for(const it of ms.loot){
      if(it.pickCd>.25)continue;
      if(G.counters.some(c=>it.x>c.x-16&&it.x<c.x+c.w+16&&
          it.y>c.y-16&&it.y<c.y+c.h+16))continue;
      let score=dist(b.x,b.y,it.x,it.y)/it.value-(it.dropped?70:0);
      const rivalPerto=foes.some(o=>
        dist(o.x,o.y,it.x,it.y)<dist(b.x,b.y,it.x,it.y)-90);
      if(rivalPerto)score+=130;
      if(score<lootScore){lootScore=score;loot=it;}}
    const rivalLoaded=foes.filter(o=>o.carry&&o.carry.length>=2)
      .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
    let tx,ty,mode='loot',dashAt=0;
    const mustReturn=carry>=C.capacidade||carry>=(b.bankGreed||3)||
      carryVal>=5||(carry>0&&Host.t<distCar/295+2.4)||
      (carry>0&&Host.elapsed-(b.bankGainAt||0)>8.5);
    if(mustReturn){tx=carPoint.x;ty=carPoint.y;mode='car';}
    else if(carry===0&&b.bankPlan==='hunt'&&rivalLoaded&&
        dist(b.x,b.y,rivalLoaded.x,rivalLoaded.y)<345&&
        (!loot||dist(b.x,b.y,loot.x,loot.y)>185)){
      tx=rivalLoaded.x+rivalLoaded.vx*.16;
      ty=rivalLoaded.y+rivalLoaded.vy*.16;mode='hunt';dashAt=108;}
    else if(loot&&!(carry>0&&carryVal>=2&&
        dist(b.x,b.y,loot.x,loot.y)>370)){
      tx=loot.x;ty=loot.y;mode='loot';}
    else if(carry>0){tx=carPoint.x;ty=carPoint.y;mode='car';}
    else{tx=1060+Math.sin(Host.elapsed*.7+b.phase)*70;
      ty=360+Math.cos(Host.elapsed*.9+b.phase)*175;mode='loot';}
    /* rota pelas entradas da fachada (não atravessa parede) */
    const crossing=(b.x<880&&tx>940)||(b.x>940&&tx<880);
    if(crossing){
      let bestGap=null,bs=1e18;
      for(const[gt,gb]of G.gaps){const gy=(gt+gb)/2;
        const score=Math.abs(gy-b.y)+Math.abs(gy-ty);
        if(score<bs){bs=score;bestGap=gy;}}
      if(dist(b.x,b.y,G.facadeX+50,bestGap)>30){
        tx=G.facadeX+50;ty=bestGap;}}
    /* rota contornando balcão/cofre: sem isso a repulsão do obstáculo
       cria um equilíbrio e o bot orbita o balcão pra sempre */
    const segCruza=(rx,ry,rw,rh)=>{
      const steps=Math.max(2,Math.ceil(dist(b.x,b.y,tx,ty)/26));
      for(let i=1;i<steps;i++){const px=b.x+(tx-b.x)*i/steps,
          py=b.y+(ty-b.y)*i/steps;
        if(px>rx&&px<rx+rw&&py>ry&&py<ry+rh)return true;}
      return false;};
    for(const c of G.counters){
      if(segCruza(c.x-30,c.y-30,c.w+60,c.h+60)){
        const ends=[{x:c.x-46,y:c.y-46},{x:c.x+c.w+46,y:c.y-46},
          {x:c.x-46,y:c.y+c.h+46},{x:c.x+c.w+46,y:c.y+c.h+46}];
        ends.sort((p,q)=>(dist(b.x,b.y,p.x,p.y)+dist(p.x,p.y,tx,ty))-
          (dist(b.x,b.y,q.x,q.y)+dist(q.x,q.y,tx,ty)));
        if(dist(b.x,b.y,ends[0].x,ends[0].y)>38){
          tx=ends[0].x;ty=ends[0].y;}
        break;}}
    if(dist(b.x,b.y,G.vault.x,G.vault.y)>G.vault.r+40&&
        segCruza(G.vault.x-G.vault.r-26,G.vault.y-G.vault.r-26,
          (G.vault.r+26)*2,(G.vault.r+26)*2)){
      const a=Math.atan2(b.y-G.vault.y,b.x-G.vault.x)+
        (b.y<G.vault.y?-1:1)*1.15;
      const wx=G.vault.x+Math.cos(a)*(G.vault.r+56),
        wy=G.vault.y+Math.sin(a)*(G.vault.r+56);
      if(dist(b.x,b.y,wx,wy)>40){tx=wx;ty=wy;}}
    b.bankMode=mode;b.bankTx=Math.round(tx);b.bankTy=Math.round(ty);
    let dx=tx-b.x,dy=ty-b.y;
    const dTarget=Math.hypot(dx,dy)||1;dx/=dTarget;dy/=dTarget;
    let ax=dx,ay=dy,mag=.97;
    /* espera na calçada se a viatura vai cruzar o caminho dele */
    const vel=this.policeVel();
    const naCalcada=b.x<372||b.x>828;
    const atravessando=(b.x<600&&tx>500)||(b.x>600&&tx<700);
    if(naCalcada&&atravessando&&skill>.66&&mode!=='hunt'){
      for(const car of ms.police){
        const tViatura=(b.y-car.y)*car.dir/(vel*car.factor);
        const tPista=Math.abs(car.x-b.x)/315;
        if(tViatura>0&&Math.abs(tViatura-tPista)<.52){
          ax=(b.x<600?318:878)-b.x;ay=0;
          const al=Math.hypot(ax,ay)||1;ax/=al;ay/=al;mag=.55;
          break;}}}
    /* desvia da viatura prevendo onde ela vai estar */
    for(const car of ms.police){
      const px=car.x,py=car.y+car.dir*vel*car.factor*.52;
      const d=dist(b.x,b.y,px,py),radius=138+skill*88;
      if(d<radius&&d>1){
        const w=(1-d/radius)*2.7;
        ax+=(b.x-px)/d*w;ay+=(b.y-py)/d*w;
        if(d<96&&b.dashCd<=0&&(carry>0||d<66)){
          const ex=(b.x-px)/d,ey=(b.y-py)/d;
          b.input={x:ex,y:ey};tryDash(b);return;}}}
    /* contorna balcões, carros, fachada e cofre sem travar */
    const avoid=(rx,ry,rw,rh)=>{
      const nx=clamp(b.x,rx,rx+rw),ny=clamp(b.y,ry,ry+rh);
      const d=dist(b.x,b.y,nx,ny);
      if(d<62&&d>1){const w=(1-d/62)*1.9;
        ax+=(b.x-nx)/d*w;ay+=(b.y-ny)/d*w;}};
    for(const c of G.counters)avoid(c.x,c.y,c.w,c.h);
    for(const car of ms.cars)
      if(!(mode==='car'&&car===b.van))avoid(car.rect.x,car.rect.y,car.rect.w,car.rect.h);
    for(const s of G.facadeSegs)
      avoid(G.facadeX,s[0],G.facadeW,s[1]-s[0]);
    {const d=dist(b.x,b.y,G.vault.x,G.vault.y);
     if(d<G.vault.r+64&&d>1){const w=(1-(d-G.vault.r)/64)*1.9;
       ax+=(b.x-G.vault.x)/d*w;ay+=(b.y-G.vault.y)/d*w;}}
    for(const o of foes){const d=dist(b.x,b.y,o.x,o.y);
      if(d<56&&d>1){ax+=(b.x-o.x)/d*.55;ay+=(b.y-o.y)/d*.55;}}
    /* anti-travamento: empurrou parede e não saiu do lugar? contorna */
    const speed=Math.hypot(b.vx,b.vy);
    if(speed<38&&dTarget>70)b.bankStuckT=(b.bankStuckT||0)+dt;
    else b.bankStuckT=0;
    if(b.bankStuckT>.75){b.bankStuckT=0;b.bankSideT=.55;
      const side=b.y<H/2?1:-1;
      b.bankSideX=-dy*side;b.bankSideY=dx*side;}
    if((b.bankSideT||0)>0){b.bankSideT-=dt;
      ax=b.bankSideX;ay=b.bankSideY;mag=1;}
    const al=Math.hypot(ax,ay)||1;
    const want={x:ax/al*mag,y:ay/al*mag};
    b.input={x:lerp(b.input.x,want.x,Math.min(1,dt*8.5)),
      y:lerp(b.input.y,want.y,Math.min(1,dt*8.5))};
    /* ombrada: caça rival carregado ou foge dele com o saque */
    if(dashAt&&b.dashCd<=0&&dTarget<dashAt&&Math.random()<dt*4.2){
      b.input={x:dx,y:dy};tryDash(b);}
    else if(mode==='car'&&carry>0&&b.dashCd<=0){
      const cacador=foes.find(o=>dist(b.x,b.y,o.x,o.y)<94);
      if(cacador&&Math.random()<dt*2.6){
        b.input={x:dx,y:dy};tryDash(b);}}},
  draw(){const ms=this.ms,G=BANCO_GEO,t=Host.elapsed,ink='#100E24';
    drawScene('banco');
    /* faróis + giroflex tingindo o asfalto (sob os heróis) */
    for(const car of ms.police){
      const frontY=car.y+car.dir*126;
      const cone=actx.createLinearGradient(car.x,frontY,
        car.x,frontY+car.dir*190);
      cone.addColorStop(0,'rgba(255,240,180,.34)');
      cone.addColorStop(1,'rgba(255,240,180,0)');
      actx.fillStyle=cone;actx.beginPath();
      actx.moveTo(car.x-30,frontY);actx.lineTo(car.x+30,frontY);
      actx.lineTo(car.x+74,frontY+car.dir*192);
      actx.lineTo(car.x-74,frontY+car.dir*192);
      actx.closePath();actx.fill();
    }
    /* saque no chão (caído ganha anel pulsante: rouba quem chegar) */
    const lootSorted=ms.loot.slice().sort((a,b)=>a.y-b.y);
    for(const it of lootSorted){
      if(it.dropped&&it.pickCd<=0){
        actx.strokeStyle='rgba(255,202,69,'+(.55+.35*Math.sin(t*6+it.phase))+')';
        actx.lineWidth=4;actx.beginPath();
        actx.ellipse(it.x,it.y+12,32+Math.sin(t*6+it.phase)*4,12,0,0,7);
        actx.stroke();}
      const pop=easeOutBack(clamp(it.age*3.4,0,1),2.2);
      bancoDrawLoot(actx,it.x,it.y,it,t,pop);}
    /* mesas e cofre ja vem no fundo ilustrado */
    const vGlow=actx.createRadialGradient(G.vault.x,G.vault.y,10,
      G.vault.x,G.vault.y,118);
    vGlow.addColorStop(0,'rgba(255,214,110,'+(.20+.09*Math.sin(t*3.2))+')');
    vGlow.addColorStop(1,'rgba(255,190,70,0)');
    actx.fillStyle=vGlow;actx.beginPath();
    actx.arc(G.vault.x,G.vault.y,96,0,7);actx.fill();
    for(let i=0;i<5;i++){const a=t*1.7+i*1.26;
      const sx=G.vault.x-24+Math.cos(a)*34,sy=G.vault.y+Math.sin(a)*62;
      const tw=.6+.4*Math.sin(t*7+i*2.2);
      actx.save();actx.translate(sx,sy);actx.scale(tw,tw);
      actx.fillStyle='#FFF3D6';actx.beginPath();
      actx.moveTo(0,-8);actx.lineTo(2,-2);actx.lineTo(8,0);actx.lineTo(2,2);
      actx.lineTo(0,8);actx.lineTo(-2,2);actx.lineTo(-8,0);actx.lineTo(-2,-2);
      actx.closePath();actx.fill();actx.restore();}
    /* carros de fuga grandes, na cor do dono, com contador */
    for(const car of ms.cars){const e=car.owner;
      const col=COLORS[e.avatar.color]||'#FF4F85';
      const voltando=e.carry&&e.carry.length;
      if(voltando)actx.drawImage(glowSprite(col+'66'),
        car.x-168,car.y-112,336,224);
      const pop=car.popT||0;
      actx.save();actx.translate(car.x,car.y);
      actx.scale(1+pop*.055,1-pop*.045);
      const fugaSpr=bancoVanSprite(col);
      if(fugaSpr)actx.drawImage(fugaSpr,-126,-59,252,118);
      else actx.drawImage(bancoCarSprite(col),-126,-59,252,118);
      actx.restore();
      if(voltando){ /* alvo de depósito pulsando ao lado do carro */
        actx.strokeStyle=col;actx.lineWidth=4.5;
        actx.setLineDash([10,8]);actx.lineDashOffset=-t*46;
        actx.beginPath();actx.arc(car.x+G.carW/2+24,car.y,
          35+Math.sin(t*6)*4,0,7);actx.stroke();actx.setLineDash([]);}
      /* plaquinha no teto: número, nome e total depositado */
      const label=(e.num||'?')+' '+(e.symbol||'★')+' '+e.name+
        '  $'+(e.bankPts||0);
      let fs=23;actx.font='700 '+fs+'px Fredoka';
      while(actx.measureText(label).width>196&&fs>15){fs-=1.5;
        actx.font='700 '+fs+'px Fredoka';}
      const tw=Math.min(216,actx.measureText(label).width+28);
      actx.fillStyle='rgba(0,0,0,.35)';
      rrPath(actx,car.x-tw/2+3,car.y-19,tw,40,12);actx.fill();
      actx.fillStyle='rgba(23,18,51,.92)';
      rrPath(actx,car.x-tw/2,car.y-22,tw,40,12);actx.fill();
      actx.lineWidth=3.5;actx.strokeStyle=col;
      rrPath(actx,car.x-tw/2,car.y-22,tw,40,12);actx.stroke();
      actx.textAlign='center';actx.fillStyle='#FFFFFF';
      actx.fillText(label,car.x,car.y+fs*.36);}
    arenaGlow('rgba(255,190,90,.07)');},
  drawTop(){const ms=this.ms,t=Host.elapsed,ink='#100E24';
    /* carros civis por cima (atropelou, passou por cima) */
    for(const car of ms.police){
      const rot=car.kind==='verde'?(car.dir<0?Math.PI:0)
        :(car.dir>0?Math.PI:0);
      const spr=bancoCivilSprite(car.kind,car.hue||0);
      if(spr){actx.save();actx.translate(car.x,car.y);actx.rotate(rot);
        actx.drawImage(spr,-159/2,-282/2,159,282);actx.restore();}
      else actx.drawImage(bancoPoliceSprite(car.dir),car.x-70,car.y-110,139,220);}
    /* saque nas costas/cabeça + estrelinhas do atordoamento */
    for(const e of aliveList()){
      if(e.carry&&e.carry.length){
        const slots=[[-27,-56],[27,-60],[0,-88]];
        e.carry.forEach((it,i)=>{const sl=slots[Math.min(i,2)];
          bancoDrawSack(actx,e.x+sl[0],e.y+sl[1],it,t+i,.94);});}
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
        actx.restore();}}
    /* alarme visual discreto nas fases finais */
    if((ms.phase||1)>=2&&Math.floor(t*2.2)%2===0){
      actx.fillStyle='rgba(255,45,70,.045)';actx.fillRect(0,0,W,H);
      actx.fillStyle='rgba(255,45,70,.03)';
      actx.fillRect(340,0,515,H);}}
},
{ id:'corrida',name:'CORRIDA DE CARROS',time:75,noExtras:true,
  controls:'Joystick dirige • botão = TURBO!',
  objective:'Complete 5 voltas no circuito!',
  desc:'Circuito técnico estilo kart: reta de largada, curvas variadas e seção interna!\\nPista fina com zebra em volta — fora dela a grama segura o carro. Botão é TURBO pra reta, e empurrar o rival pra fora da zebra vale!',
  init(){const list=participants();
    this.ms={phase:1,laps:5,finished:0};
    list.forEach((e,i)=>{const back=4+Math.floor(i/2)*8,lane=(i%2?24:-24);
      const idx=(TRACK.length-back)%TRACK.length,p=TRACK[idx],
        q=TRACK[(idx+4)%TRACK.length];
      const ang=Math.atan2(q.y-p.y,q.x-p.x);
      e.x=p.x-Math.sin(ang)*lane;e.y=p.y+Math.cos(ang)*lane;
      e.vx=e.vy=0;e.carAng=ang;e.carSpd=0;e.trackIdx=idx;
      e.raceProg=-back;e.racePos=i+1;e.turboT=0;e.pushX=e.pushY=0;
      e.offroad=false;e.finishedAt=0;e.face=1;e.lapDone=0;e.lapFxT=0;});},
  nearestIdx(e){let best=e.trackIdx||0,bd=1e18;
    /* janela curta + distancia ao SEGMENTO da linha central do SVG:
       nao confunde com o trecho paralelo do S nem marca grama na pista */
    for(let k=-14;k<=18;k++){const idx=(e.trackIdx+k+TRACK.length)%TRACK.length;
      const p=TRACK[idx],q=TRACK[(idx+1)%TRACK.length];
      const vx=q.x-p.x,vy=q.y-p.y,vv=vx*vx+vy*vy||1;
      const tt=clamp(((e.x-p.x)*vx+(e.y-p.y)*vy)/vv,0,1);
      const d=(e.x-(p.x+vx*tt))**2+(e.y-(p.y+vy*tt))**2;
      if(d<bd){bd=d;best=idx;}}
    let delta=best-e.trackIdx;
    if(delta>TRACK.length/2)delta-=TRACK.length;
    if(delta<-TRACK.length/2)delta+=TRACK.length;
    e.raceProg=(e.raceProg||0)+delta;e.trackIdx=best;
    return Math.sqrt(bd);},
  onDash(e){if(e.dashCd>0)return true;
    e.dashCd=CONFIG.dashCd.turbo;e.turboT=.6;e.squash=-.16;
    Sound.engine();burst(e.x-Math.cos(e.carAng)*32,e.y-Math.sin(e.carAng)*32,
      '#FF9F45',14,300);return true;},
  onHit(victim,attacker){victim.carSpd*=.55;victim.squash=.3;
    if(attacker)floater(victim.x,victim.y-44,'EMPURRÃO! 🏎️','#FFCA45');},
  update(dt){const ms=this.ms;
    phaseCheck(ms,Host.elapsed>38?'Últimas voltas: turbo liberado!':'A pista esquentou!');
    const list=aliveList();
    for(const e of list){
      e.dashCd=Math.max(0,e.dashCd-dt);e.dashT=Math.max(0,e.dashT-dt);
      e.stun=Math.max(0,e.stun-dt);e.turboT=Math.max(0,(e.turboT||0)-dt);
      e.emoteCd=Math.max(0,e.emoteCd-dt);
      if(e.emote){e.emote.t+=dt;if(e.emote.t>1.5)e.emote=null;}
      const off=this.nearestIdx(e);
      e.offroad=off>48;e.sand=off>48&&off<=64;
      const mag=Math.hypot(e.input.x,e.input.y);
      let throttle=0,diff=0;
      if(mag>.10&&e.stun<=0){const want=Math.atan2(e.input.y,e.input.x);
        diff=((want-e.carAng+Math.PI*3)%(Math.PI*2))-Math.PI;
        /* direcao mais responsiva e previsivel: vira mais rapido em
           qualquer velocidade (raio a 394px/s: 102px -> 77px) e
           manobra bem devagar/parado, sem derrapar */
        const turn=4.55*clamp(Math.abs(e.carSpd)/250,.5,1.12);
        e.carAng+=clamp(diff,-turn*dt,turn*dt);
        /* apontar pra tras freia de verdade (antes era so -25%) */
        throttle=clamp(Math.cos(diff),-.55,1)*Math.min(1,mag+.25);}
      const maxSpd=(e.turboT>0?532:e.offroad?(e.sand?300:235):394)*
        (e.isBot?(e.botSkill||.85)*.99:1);
      const accel=throttle>0?400*throttle:throttle*460;
      e.carSpd+=accel*dt;
      /* grama segura menos (da pra voltar sem atolar); curva fechada
         demais esfrega um pouco a velocidade em vez de jogar pra fora */
      const scrub=Math.max(0,Math.abs(diff)-.65)*.55;
      e.carSpd*=Math.exp(-((e.offroad?.8:.32)+scrub)*dt);
      e.carSpd=clamp(e.carSpd,-90,maxSpd);
      if(Math.abs(e.carSpd)<4&&throttle===0)e.carSpd=0;
      /* empurrao assenta rapido: menos deslize lateral pos-trombada */
      e.pushX=(e.pushX||0)*Math.exp(-5.5*dt);
      e.pushY=(e.pushY||0)*Math.exp(-5.5*dt);
      e.vx=Math.cos(e.carAng)*e.carSpd+e.pushX;
      e.vy=Math.sin(e.carAng)*e.carSpd+e.pushY;
      e.x=clamp(e.x+e.vx*dt,34,W-34);
      e.y=clamp(e.y+e.vy*dt,34,H-34);
      e.face=Math.cos(e.carAng)>=0?1:-1;
      if(e.turboT>0&&Math.random()<.85&&Host.particles.length<160)
        Host.particles.push({x:e.x-Math.cos(e.carAng)*33,y:e.y-Math.sin(e.carAng)*33,
          vx:-Math.cos(e.carAng)*190+rand(-30,30),vy:-Math.sin(e.carAng)*190+rand(-30,30),
          life:.32,t:0,s:rand(7,14),col:pick(['#FF9F45','#FFCA45','#FF6B35']),
          r:rand(0,6),vr:0});
      if(e.offroad&&Math.abs(e.carSpd)>150&&Math.random()<dt*16&&Host.particles.length<160)
        Host.particles.push({x:e.x+rand(-20,20),y:e.y+rand(-12,16),
          vx:-e.vx*.15,vy:rand(-40,-8),life:.5,t:0,s:rand(6,12),
          col:e.sand?'rgba(217,190,140,.8)':'rgba(120,190,90,.8)',r:rand(0,6),vr:0});
      /* cruzou a faixa de chegada: efeito claro de volta pontuada */
      const voltasFeitas=Math.floor(Math.max(0,e.raceProg||0)/TRACK.length);
      if(voltasFeitas>(e.lapDone||0)){e.lapDone=voltasFeitas;
        if(voltasFeitas<ms.laps){
          /* simples: pulso no carro + som, sem confete */
          e.lapFxT=.65;e.squash=-.3;e.sqV=-2.2;Sound.pop();}}
      if(!e.finishedAt&&e.raceProg>=ms.laps*TRACK.length){
        e.finishedAt=Host.elapsed;ms.finished++;
        announce('🏁 '+e.name+' VENCEU A CORRIDA!','','#FFCA45');
        Sound.fanfare();burst(e.x,e.y,'#FFCA45',34,420);}}
    /* colisão entre carros: empurrão lateral de verdade */
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      const a=list[i],b=list[j];
      let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d===0){dx=1;dy=0;d=1;}
      if(d<44){const nx=dx/d,ny=dy/d,ov=(44-d)/2;
        a.x-=nx*ov;a.y-=ny*ov;b.x+=nx*ov;b.y+=ny*ov;
        const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
        const imp=clamp(-rel*.9+70,60,330);
        a.pushX-=nx*imp;a.pushY-=ny*imp;b.pushX+=nx*imp;b.pushY+=ny*imp;
        a.carSpd*=.88;b.carSpd*=.88;
        if(-rel>120){Sound.thump(clamp(-rel/800,.16,.5));
          burst((a.x+b.x)/2,(a.y+b.y)/2,'#FFCA45',10,240);
          const atk=a.turboT>0?a:(b.turboT>0?b:null);
          if(atk)this.onHit(atk===a?b:a,atk);}}}
    const order=list.slice().sort((a,b)=>b.raceProg-a.raceProg);
    order.forEach((e,i)=>e.racePos=i+1);
    participants().forEach(e=>e.metric=this.metric(e));},
  endCheck(){return aliveList().some(e=>e.finishedAt);},
  metric(e){return Math.max(0,Math.round((e.raceProg||0)*10)+
    (e.finishedAt?100000-Math.round(e.finishedAt*10):0));},
  lapOf(e){return clamp(Math.floor(Math.max(0,e.raceProg||0)/TRACK.length)+1,1,this.ms.laps);},
  detail(e){return e.finishedAt?'🏁 terminou em '+Math.round(e.finishedAt)+'s':
    (e.racePos||'?')+'º lugar • volta '+this.lapOf(e)+'/'+this.ms.laps;},
  padSub(e){return '🏎️ '+(e.racePos||'?')+'º • volta '+this.lapOf(e)+'/'+this.ms.laps+
    (e.offroad?' • FORA DA PISTA!':'');},
  drawCar(e){const col=COLORS[e.avatar.color]||'#FF4F85',ink='#100E24';
    /* kart ilustrado de cima, tingido na cor do piloto (reserva desenhada) */
    const kartSpr=tintedAsset('cenas/corrida/objetos/kart.png',col);
    if(kartSpr){
      actx.save();actx.translate(e.x,e.y);actx.rotate(e.carAng);
      {const pu=1+Math.sin(Math.min(1,(e.lapFxT||0)/.65)*Math.PI)*.28;actx.scale(pu,pu);}
      actx.fillStyle='rgba(0,0,0,.34)';
      actx.beginPath();actx.ellipse(3,14,42,13,0,0,7);actx.fill();
      actx.drawImage(kartSpr,-42+11,-24,84,47);
      actx.restore();return;}
    actx.save();actx.translate(e.x,e.y);actx.rotate(e.carAng);
    {const pu=.72*(1+Math.sin(Math.min(1,(e.lapFxT||0)/.65)*Math.PI)*.28);actx.scale(pu,pu);}
    actx.fillStyle='rgba(0,0,0,.34)';
    actx.beginPath();actx.ellipse(3,17,46,15,0,0,7);actx.fill();
    /* rodas */
    actx.fillStyle='#1C1C2E';
    for(const[wx,wy]of[[-27,-24],[27,-24],[-27,24],[27,24]]){
      rrPath(actx,wx-13,wy-8,26,16,6);actx.fill();
      actx.lineWidth=3;actx.strokeStyle=ink;rrPath(actx,wx-13,wy-8,26,16,6);actx.stroke();}
    /* carroceria gel na cor do jogador */
    const g=actx.createLinearGradient(0,-27,0,27);
    g.addColorStop(0,shade(col,44));g.addColorStop(.5,col);g.addColorStop(1,shade(col,-36));
    actx.fillStyle=g;rrPath(actx,-45,-27,90,54,20);actx.fill();
    actx.lineWidth=5;actx.strokeStyle=ink;rrPath(actx,-45,-27,90,54,20);actx.stroke();
    /* bico + aerofólio */
    actx.fillStyle=shade(col,-18);rrPath(actx,30,-21,20,42,10);actx.fill();
    actx.lineWidth=4;rrPath(actx,30,-21,20,42,10);actx.stroke();
    actx.fillStyle=ink;rrPath(actx,-52,-31,15,62,7);actx.fill();
    actx.fillStyle='#FFCA45';rrPath(actx,-52,-31,15,13,6);actx.fill();
    rrPath(actx,-52,18,15,13,6);actx.fill();
    /* cockpit onde o herói senta */
    actx.fillStyle='#23233D';rrPath(actx,-24,-20,42,40,15);actx.fill();
    actx.lineWidth=4;actx.strokeStyle=ink;rrPath(actx,-24,-20,42,40,15);actx.stroke();
    actx.fillStyle='rgba(189,235,255,.85)';rrPath(actx,6,-16,13,32,7);actx.fill();
    /* faixa de corrida + faróis */
    actx.fillStyle='rgba(255,255,255,.9)';actx.fillRect(-42,-5,84,10);
    actx.fillStyle='#FFF3B0';
    actx.beginPath();actx.arc(46,-15,6,0,7);actx.arc(46,15,6,0,7);actx.fill();
    actx.restore();},
  draw(){drawScene('corrida');
    /* pista inteira como imagem (overlay no traçado exato); reserva desenhada */
    const pistaImg=assetImg('cenas/corrida/objetos/pista.png');
    if(pistaImg)actx.drawImage(pistaImg,0,0,W,H);
    else actx.drawImage(trackCanvas(),0,0);
    /* seta do próximo trecho pro líder não se perder */
    const t=Host.elapsed;
    for(const e of aliveList())this.drawCar(e);
    arenaGlow('rgba(255,243,180,.07)');
    /* placar de voltas */
    const order=aliveList().slice().sort((a,b)=>b.raceProg-a.raceProg);
    actx.font='700 21px Fredoka';actx.textAlign='left';
    order.forEach((e,i)=>{const y=126+i*34;
      const col=COLORS[e.avatar.color]||'#FF4F85';
      actx.fillStyle='rgba(10,8,32,.78)';rrPath(actx,18,y-24,238,30,10);actx.fill();
      actx.lineWidth=3;actx.strokeStyle=col;rrPath(actx,18,y-24,238,30,10);actx.stroke();
      actx.fillStyle='#FFFFFF';
      actx.fillText((i+1)+'º '+e.name.slice(0,12)+'  V'+this.lapOf(e)+'/'+this.ms.laps,30,y-3);});
    if(Math.floor(t*2)%2===0&&Host.elapsed<3){
      actx.font='700 30px Fredoka';actx.textAlign='center';
      actx.fillStyle='#100E24';actx.fillText('SIGA A PISTA! 🏁',W/2+3,H-15);
      actx.fillStyle='#FFCA45';actx.fillText('SIGA A PISTA! 🏁',W/2,H-18);}},
  drawTop(){for(const e of aliveList()){
      actx.font='700 18px Fredoka';actx.textAlign='center';
      const txt=(e.racePos||'?')+'º';
      actx.lineWidth=5;actx.strokeStyle='#100E24';
      actx.strokeText(txt,e.x+27,e.y-27);
      actx.fillStyle='#FFCA45';actx.fillText(txt,e.x+27,e.y-27);}}
},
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
}
);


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
     out:{x:515,y:205},open:{x:515,y:200},outId:35,inRect:{x:431,y:10,w:168,h:140}},
    {nome:'azul',col:'#35C4FF',spawn:{x:855,y:238},gate:{x:795,y:42},
     out:{x:795,y:205},open:{x:795,y:200},outId:36,inRect:{x:711,y:10,w:168,h:140}},
    {nome:'vermelha',col:'#FF4757',spawn:{x:465,y:462},gate:{x:515,y:678},
     out:{x:515,y:515},open:{x:515,y:520},outId:37,inRect:{x:431,y:570,w:168,h:140}},
    {nome:'verde',col:'#2ED573',spawn:{x:855,y:462},gate:{x:795,y:678},
     out:{x:795,y:515},open:{x:795,y:520},outId:38,inRect:{x:711,y:570,w:168,h:140}}],
  cols:[320,465,560,660,760,855,960],rows:[125,205,360,515,595],
  /* salas fechadas com ventoinha (centro + cela dona da cor) */
  vents:[{x:465,y:238,ci:0},{x:855,y:238,ci:1},
         {x:465,y:462,ci:2},{x:855,y:462,ci:3}],
  lasers:[{x:372,y:192,phase:0},{x:948,y:192,phase:0},
          {x:372,y:517,phase:2.15},{x:948,y:517,phase:2.15}]};
/* nós do grafo: grade 7x5 de corredores + saídas (35-38) + respiros
   do corredor central (39-44). Arestas só onde não há parede. */
const PRISAO_NODES=[];
PRISAO_GEO.rows.forEach((y,j)=>PRISAO_GEO.cols.forEach((x,i)=>
  PRISAO_NODES.push({id:j*7+i,x,y})));
PRISAO_GEO.celas.forEach(c=>PRISAO_NODES.push({id:c.outId,x:c.out.x,y:c.out.y}));
[[39,560,270],[40,640,270],[41,720,270],
 [42,560,498],[43,640,498],[44,720,498]]
  .forEach(([id,x,y])=>PRISAO_NODES.push({id,x,y}));
const PRISAO_CORNERS=new Set([0,1,5,6,28,29,33,34]);
const PRISAO_ADJ=new Map(PRISAO_NODES.map(n=>[n.id,[]]));
(function prisaoBuildGraph(){
  const link=(a,b)=>{PRISAO_ADJ.get(a).push(b);PRISAO_ADJ.get(b).push(a);};
  const H={0:[[1,2],[4,5]],1:[[0,1],[1,2],[4,5],[5,6]],
           2:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]],3:[[0,1],[1,2],[4,5],[5,6]],
           4:[[1,2],[4,5]]};
  for(const j in H)for(const[i1,i2]of H[j])link(j*7+i1,j*7+i2);
  const V={0:[1,2],1:[0,3],2:[0,1,2,3],3:[0,1,2,3],
           4:[0,1,2,3],5:[0,3],6:[1,2]};
  for(const i in V)for(const j of V[i])link(j*7+ +i,(j+1)*7+ +i);
  [[35,8],[36,12],[37,22],[38,26],[40,3],[40,17],[43,17],[43,31]]
    .forEach(([a,b])=>link(a,b));
})();
/* Paredes no desenho da referência: L nos cantos das saídas, cotos
   laterais, salas fechadas das ventoinhas e corredor central. */
const PRISAO_WALLS=[
  {x:335,y:88,w:90,h:24},{x:400,y:15,w:25,h:97},
  {x:895,y:88,w:90,h:24},{x:895,y:15,w:25,h:97},
  {x:335,y:626,w:90,h:24},{x:400,y:626,w:25,h:89},
  {x:895,y:626,w:90,h:24},{x:895,y:626,w:25,h:89},
  {x:275,y:180,w:70,h:25},{x:275,y:505,w:70,h:25},
  {x:975,y:180,w:70,h:25},{x:975,y:505,w:70,h:25},
  {x:400,y:165,w:115,h:25},{x:400,y:165,w:25,h:135},
  {x:350,y:275,w:165,h:25},
  {x:805,y:165,w:115,h:25},{x:895,y:165,w:25,h:135},
  {x:805,y:275,w:165,h:25},
  {x:350,y:395,w:165,h:25},{x:400,y:395,w:25,h:135},
  {x:400,y:505,w:115,h:25},
  {x:805,y:395,w:165,h:25},{x:895,y:395,w:25,h:135},
  {x:805,y:505,w:115,h:25},
  {x:605,y:15,w:25,h:225},{x:580,y:165,w:25,h:135},
  {x:580,y:395,w:25,h:135},{x:605,y:505,w:25,h:210},
  {x:690,y:15,w:25,h:225},{x:715,y:165,w:25,h:135},
  {x:715,y:395,w:25,h:135},{x:690,y:505,w:25,h:210}];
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
  const d=dist(x1,y1,x2,y2),steps=Math.max(1,Math.ceil(d/12));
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
    const rota=[7,1,5,13,20,27,33,29,21,14,16,17,18,25,23,15];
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
      if(destino&&prisaoSegClear(g.x,g.y,destino.x,destino.y,14)){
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
          if(d<14)g.idx++;
          else{const alvoAng=Math.atan2(dy,dx);
            let da=((alvoAng-g.ang)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;
            g.ang+=da*Math.min(1,dt*6);
            g.x+=dx/d*vel*dt;g.y+=dy/d*vel*dt;}}}
      /* sem colisão de parede: rota do grafo é o trilho do robô
         (perseguição direta só com linha de visão livre) */}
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
  controls:'Joystick anda • encoste pra pegar/entregar • encoste em outro ingrediente pra trocar',
  objective:'Monte, asse e entregue mais pizzas que todo mundo!',
  desc:'O chef pede 2 ingredientes no balão da SUA bancada colorida. Pegue nas mesas do centro (um por vez, encostando) e entregue na bancada — ingrediente errado é recusado — encoste em outro ingrediente pra trocar, o antigo some!\\nCompletou o pedido, a pizza crua aparece na bancada: leve a um FORNO livre, espere assar e entregue a pizza pronta pro chef = 1 ponto. Pizza pronta no chão pode ser roubada!',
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
    if(pz.carry){
      if(pz.carry.kind==='ready')
        return'🍕 PRONTA → SUA BANCADA! ('+pz.pts+' pizza(s))';
      if(pz.carry.kind==='raw')
        return'🍕 crua → FORNO LIVRE!';
      return PIZZA_ING[pz.carry.ing].emoji+
        (this.needed(e,pz.carry.ing)?
          ' → SUA BANCADA!':
          ' não é do pedido! troca na mesa');}
    if(pz.counterPizza)return'🍕 Pizza montada na bancada — pegue e asse!';
    const meuForno=this.ms&&this.ms.ovens.find(o=>o.owner===e&&
      o.state!=='free');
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

/* ================= ESCOLHA DE JOGOS (grid) ================= */
const MODE_ACCENT={bomba:'#FF4F85',tanque:'#52d273',
  zumbi:'#2ed573',dinossauro:'#35B6D9',pintor:'#2ee66b',galinhas:'#FFB03D',
  banco:'#2ED573',corrida:'#FF6B35',futebol:'#00C2FF',basquete:'#FF7A1A',prisao:'#FFCA45',
  obstaculos:'#FF8A1E',pizza:'#FF7A1A'};
let pickEditing=false,pickShortcut=null;
function modeById(id){return MODES.find(m=>m.id===id);}
function buildPick(){
  $('#pick-grid').innerHTML=MODES.map((m,i)=>
    '<button type="button" class="game-card" data-mode="'+m.id+'" aria-pressed="false" '+
    'aria-label="'+esc(m.name)+': '+esc(m.objective)+'" '+
    'style="--acc:'+MODE_ACCENT[m.id]+';animation-delay:'+(i*45)+'ms">'+
    '<span class="thumb"><canvas width="320" height="180" aria-hidden="true"></canvas>'+
    '<img class="capa" src="jogos/'+m.id+'.webp" alt="" loading="eager" decoding="async" onerror="this.remove()"></span>'+
    '<span class="chip">'+m.time+'s</span>'+
    '<span class="badge" aria-hidden="true">✓</span>'+
    '<span class="ginfo"><span class="gname">'+esc(m.name)+'</span>'+
    '<span class="gdesc">'+esc(m.objective)+'</span></span></button>').join('');
  $$('#pick-grid .game-card').forEach(card=>{
    card.onclick=()=>togglePick(card.dataset.mode);});
}
function openPick(editing){
  pickEditing=!!editing;
  const ids=MODES.map(m=>m.id);
  pickShortcut=(Host.selected.length===ids.length&&
    Host.selected.every((id,i)=>id===ids[i]))?'completa':null;
  show('scr-pick');syncPickUI();
  if(window.Trilhas)Trilhas.tocar('tutorial',.8);
  /* thumbs uma vez só, depois da tela pintar (anti tela preta) */
  requestAnimationFrame(()=>setTimeout(drawPickThumbs,0));
}
function togglePick(id){
  const i=Host.selected.indexOf(id);
  if(i>=0){Host.selected.splice(i,1);Sound.deselect();}
  else{Host.selected.push(id);Sound.select();}
  pickShortcut=null;syncPickUI();
}
$$('.pick-shortcuts button,#pick-clear').forEach(b=>{b.onclick=()=>{
  const k=b.dataset.short,ids=MODES.map(m=>m.id);
  if(k==='completa')Host.selected=ids;
  else if(k==='rapida')Host.selected=ids.sort(()=>Math.random()-.5).slice(0,4);
  else if(k==='aleatorio')Host.selected=ids.sort(()=>Math.random()-.5);
  else Host.selected=[];
  pickShortcut=k==='limpar'?null:k;
  if(k==='limpar')Sound.back();else Sound.confirm();
  syncPickUI();
};});
$('#pick-back').onclick=()=>{Sound.back();
  show(pickEditing?'scr-host':'scr-menu');if(pickEditing)fitArena();
  if(window.Trilhas)Trilhas.tocar(pickEditing?'lobby':'tutorial',pickEditing?1:.8);};
$('#pick-confirm').onclick=()=>{
  if(!Host.selected.length){Sound.error();return;}
  Sound.start();
  if(pickEditing){updateQueueSummary();show('scr-host');fitArena();
    toast('Jogos atualizados: '+Host.selected.length+' na fila!');}
  else createRoom();
};
$('#change-games').onclick=()=>{Sound.resume();Sound.click();openPick(true);};
function syncPickUI(){
  $$('#pick-grid .game-card').forEach(card=>{
    const i=Host.selected.indexOf(card.dataset.mode);
    card.classList.toggle('sel',i>=0);
    card.setAttribute('aria-pressed',i>=0?'true':'false');
  });
  $$('.pick-shortcuts button,#pick-clear').forEach(b=>
    b.classList.toggle('sel',b.dataset.short===pickShortcut));
  const n=Host.selected.length,btn=$('#pick-confirm');
  btn.disabled=n===0;
  btn.textContent=n===0?'ESCOLHA UM JOGO':
    (pickEditing?'SALVAR JOGOS ▶':'CRIAR SALA ▶')+' ('+n+(n===1?' JOGO':' JOGOS')+')';
  $('#pick-summary').innerHTML=n===0?
    '<span class="sum-lab">Toque num cartão pra escolher!</span>':
    '<b class="sum-lab">'+n+(n===1?' jogo':' jogos')+' na rodada:</b> '+
    Host.selected.map((id,i)=>'<span class="sum-chip"><i>'+(i+1)+'</i>'+esc(modeById(id).name)+'</span>').join('');
}
function updateQueueSummary(){
  const list=$('#queue-list');if(!list)return;
  list.innerHTML=Host.selected.length?Host.selected.map(id=>
    '<div class="queue-item"><span>'+esc(modeById(id).name)+'</span></div>').join('')
    :'<div class="queue-item">Nenhum jogo escolhido</div>';
}

/* Miniaturas pixel art de cada modo, desenhadas com os heróis do jogo. */
const THUMB_HEROES=[
  {shape:'square',color:'pink',face:'feliz',hat:'chapeu-de-festa'},
  {shape:'circle',color:'cyan',face:'padrao',hat:'um-bone'},
  {shape:'triangle',color:'yellow',face:'raiva',hat:'nenhum'},
  {shape:'capsule',color:'green',face:'desconfiado',hat:'coroa'},
  {shape:'prism',color:'purple',face:'robo',hat:'mago'},
  {shape:'square',color:'orange',face:'ciclope',hat:'antenas'}];
let thumbsDone=false;
function drawPickThumbs(){
  if(thumbsDone)return;
  const imgsProntas=[...FACES,...HATS].every(it=>{if(!it.src)return true;
    const i=loadImg(it.src);return i&&i.complete&&i.naturalWidth;});
  $$('#pick-grid .game-card').forEach(card=>{
    const c=card.querySelector('canvas');
    if(c){const x=c.getContext('2d');drawThumb(x,card.dataset.mode);thumbGlow(x,card.dataset.mode);}
  });
  if(imgsProntas)thumbsDone=true;
  else setTimeout(drawPickThumbs,600); // rostos/chapéus terminando de carregar
}
/* acabamento das capas: glow, bokeh desfocado e vinheta — personagens intactos */
function thumbGlow(x,id){
  const w=320,h=180;
  const rnd=i=>{const v=Math.sin(i*91.7+id.length*57.3)*24634.6;return v-Math.floor(v);};
  const cols=['#FF4F85','#42DDB0','#FFCA45','#7757F5','#29A8E8'];
  x.save();x.globalCompositeOperation='lighter';
  const g=x.createRadialGradient(w/2,h*.42,10,w/2,h*.42,w*.62);
  g.addColorStop(0,'rgba(255,255,255,.20)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){const px=rnd(i)*w,py=rnd(i+30)*h,r=8+rnd(i+60)*22;
    const b=x.createRadialGradient(px,py,0,px,py,r);
    b.addColorStop(0,cols[i%5]+'55');b.addColorStop(1,cols[i%5]+'00');
    x.fillStyle=b;x.beginPath();x.arc(px,py,r,0,7);x.fill();}
  x.restore();
  const v=x.createRadialGradient(w/2,h/2,h*.42,w/2,h/2,w*.72);
  v.addColorStop(0,'rgba(16,14,36,0)');v.addColorStop(1,'rgba(16,14,36,.30)');
  x.fillStyle=v;x.fillRect(0,0,w,h);
}
function drawThumb(x,id){
  const w=320,h=180,ink='#100E24';
  const rnd=i=>{const v=Math.sin(i*127.1+id.length*311.7)*43758.5453;return v-Math.floor(v);};
  const bg=(c1,c2)=>{const g=x.createLinearGradient(0,0,0,h);
    g.addColorStop(0,c1);g.addColorStop(1,c2);x.fillStyle=g;x.fillRect(0,0,w,h);
    x.fillStyle='rgba(255,243,214,.07)';
    for(let i=0;i<w;i+=32)for(let j=0;j<h;j+=32)if(((i+j)/32)%2===0)x.fillRect(i,j,16,16);
    const cols=['#FF4F85','#42DDB0','#FFCA45','#FF9F45'];
    for(let i=0;i<22;i++){x.fillStyle=cols[i%4];x.globalAlpha=.55;
      x.fillRect(rnd(i)*w,rnd(i+40)*h,7,4);}
    x.globalAlpha=1;};
  const hero=(i,px,py,size,tilt)=>drawHero(x,THUMB_HEROES[i%THUMB_HEROES.length],
    px,py,size,{tilt:tilt||0});
  const ell=(cx,cy,rx,ry,col,lw)=>{x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,7);
    x.fillStyle=col;x.fill();if(lw){x.lineWidth=lw;x.strokeStyle=ink;x.stroke();}};
  const circ=(cx,cy,r,col,lw)=>{x.beginPath();x.arc(cx,cy,r,0,7);
    x.fillStyle=col;x.fill();if(lw){x.lineWidth=lw;x.strokeStyle=ink;x.stroke();}};
  const rect=(rx,ry,rw,rh,col,lw)=>{x.fillStyle=col;x.fillRect(rx,ry,rw,rh);
    if(lw){x.lineWidth=lw;x.strokeStyle=ink;x.strokeRect(rx,ry,rw,rh);}};
  const star=(cx,cy,s,col)=>{x.beginPath();
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?s*.48:s;
      const px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;
      i?x.lineTo(px,py):x.moveTo(px,py);}
    x.closePath();x.fillStyle=col;x.fill();x.lineWidth=3;x.strokeStyle=ink;x.stroke();};
;
  const bang=(px,py,col,size)=>{x.font=(size||26)+'px "Fredoka"';
    x.textAlign='center';x.fillStyle=ink;x.fillText('!',px+3,py+3);
    x.fillStyle=col;x.fillText('!',px,py);};

  if(id==='bomba'){
    bg('#2a0a3d','#18062a');
    x.lineWidth=10;x.strokeStyle='#ff4757';x.strokeRect(10,10,w-20,h-20);
    circ(160,66,36,'#1c1c2e',5);
    circ(146,52,10,'rgba(255,243,214,.5)');
    x.strokeStyle='#FFCA45';x.lineWidth=5;x.beginPath();
    x.moveTo(160,32);x.quadraticCurveTo(178,12,196,20);x.stroke();
    star(202,20,15,'#FFCA45');star(202,20,7,'#FF9F45');
    hero(2,160,132,54);
    hero(0,58,124,46,-.35);hero(1,262,124,46,.35);
    bang(58,74,'#ff4757');bang(262,74,'#ff4757');
  }
else if(id==='tanque'){
    bg('#1d2b1a','#101c0e');
    circ(160,96,40,'#5b6b4c',5);circ(160,96,24,'#6e815c',4);
    x.strokeStyle='#3c4a33';x.lineWidth=6;
    x.beginPath();x.moveTo(144,80);x.lineTo(176,112);x.moveTo(176,80);x.lineTo(144,112);x.stroke();
    circ(52,52,24,'#5b6b4c',4);circ(272,140,24,'#5b6b4c',4);
    hero(0,86,128,52);hero(1,238,66,52);
    x.strokeStyle=ink;x.lineWidth=11;x.lineCap='round';
    x.beginPath();x.moveTo(86,128);x.lineTo(122,112);x.stroke();
    x.beginPath();x.moveTo(238,66);x.lineTo(204,80);x.stroke();
    x.strokeStyle='#FFCA45';x.lineWidth=5;
    x.beginPath();x.moveTo(126,110);x.lineTo(146,102);x.stroke();
    x.beginPath();x.moveTo(198,82);x.lineTo(180,88);x.stroke();
    circ(152,100,7,'#FFCA45',3);star(128,106,13,'#FF9F45');
    hero(3,160,152,44);
  }else if(id==='dinossauro'){
    /* top-down: clareira de areia, mata em cima/baixo, dino à esquerda */
    bg('#174A24','#123B1C');
    x.fillStyle='#E2BC82';x.fillRect(0,36,w,108);
    x.fillStyle='rgba(185,143,82,.35)';
    for(let i=0;i<26;i++){x.beginPath();
      x.ellipse(20+rnd(i)*(w-40),46+rnd(i+50)*88,7,4,rnd(i+9)*3,0,7);x.fill();}
    const copaT=(px,py,r)=>{for(let i=0;i<6;i++){
      const a=i/6*6.283,cx=px+Math.cos(a)*r*.5,cy=py+Math.sin(a)*r*.36;
      circ(cx,cy,r*.55,i%2?'#37B75C':'#2E9E4F');}circ(px,py,r*.62,'#4CCB6B');};
    for(let px=4;px<w+30;px+=50){copaT(px,26,29);copaT(px+25,h-16,31);}
    /* caixotes no caminho */
    for(const[cx,cy]of[[222,72],[276,122]]){
      rect(cx-16,cy-16,32,32,'#C98A4B',4);
      x.strokeStyle='#7E5226';x.lineWidth=3.2;
      x.strokeRect(cx-10,cy-10,20,20);
      x.beginPath();x.moveTo(cx-10,cy-10);x.lineTo(cx+10,cy+10);
      x.moveTo(cx+10,cy-10);x.lineTo(cx-10,cy+10);x.stroke();
      x.fillStyle='#3D6E9E';
      for(const[sx,sy]of[[-1,-1],[1,-1],[-1,1],[1,1]])
        x.fillRect(cx+sx*16-(sx>0?8:0),cy+sy*16-(sy>0?8:0),8,8);}
    /* anquilossauro azul gigante entrando pela esquerda */
    drawDino(x,{x:92,y:92,ang:.05,legPhase:2.2,biteT:.3,chewT:0,
      open:.75,scale:.44},1.4);
    hero(0,214,104,44,-.25);hero(1,266,88,42,.2);hero(3,238,138,40,-.12);
    bang(292,52,'#FF4757',24);
  }else if(id==='galinhas'){
    bg('#3E8E2E','#2A6B1F');
    ell(160,100,118,60,'#C9974F',5);
    ell(160,100,92,45,'#E3B878');
    const penCols=['#FF4F85','#3d7bff','#FFCA45','#42DDB0'];
    [[8,8],[248,8],[8,126],[248,126]].forEach((p,i)=>{
      rect(p[0],p[1],64,46,'#F2D49B',4);
      x.lineWidth=5;x.strokeStyle=penCols[i];
      x.strokeRect(p[0],p[1],64,46);
      for(let px=p[0]+10;px<p[0]+64;px+=18){
        circ(px,p[1],5,penCols[i],2.5);circ(px,p[1]+46,5,penCols[i],2.5);}});
    drawChicken(x,40,38,.68,1,false,1,{peckT:1,moving:false,phase:5});
    drawChicken(x,280,152,.68,-1,false,1,{peckT:1,moving:false,phase:6});
    // bando no centro + dourada em destaque
    drawChicken(x,118,86,1.1,1,false,1.3,{peckT:-1,moving:false,phase:1});
    drawChicken(x,160,112,1.15,-1,false,2.1,{peckT:1,moving:true,runPh:2,phase:2});
    drawChicken(x,202,78,1.2,1,true,0.7,{peckT:1,moving:true,runPh:4,phase:3});
    hero(0,104,148,52);hero(1,216,148,52,-.15);
    drawChicken(x,104,104,.9,1,false,2.8,{peckT:1,moving:true,runPh:1,phase:7});
    drawChicken(x,98,88,.8,-1,false,1.9,{peckT:1,moving:true,runPh:3,phase:8});
    bang(254,80,'#FFCA45',26);
  }else if(id==='pintor'){
    bg('#10101f','#080814');
    const cols=['#ff4757','#3d7bff','#FFCA45','#2ed573','#FF4F85','#42DDB0'];
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      const painted=rnd(i*7+j*13)>.42;
      rect(22+i*35,30+j*34,31,30,
        painted?cols[Math.floor(rnd(i+j*3)*6)]:((i+j)%2?'#23233d':'#2b2b4a'),3);}
    hero(0,104,108,50);hero(3,216,96,50,.15);hero(1,164,146,44);
    circ(258,42,13,'#FF4F85',3);circ(64,150,11,'#42DDB0',3);
  }else if(id==='banco'){
    /* rua top-down: carros de fuga à esquerda, viatura no meio,
       banco aberto com cofre à direita (igual à partida) */
    const night=x.createLinearGradient(0,0,0,h);
    night.addColorStop(0,'#2E2A5E');night.addColorStop(1,'#1D1B40');
    x.fillStyle=night;x.fillRect(0,0,w,h);
    /* estacionamento + vagas */
    x.fillStyle='#333866';x.fillRect(0,0,86,h);
    x.strokeStyle='rgba(255,243,214,.8)';x.lineWidth=3;x.lineCap='round';
    for(const sy of[46,134]){x.beginPath();x.moveTo(4,sy-30);x.lineTo(84,sy-30);
      x.stroke();x.beginPath();x.moveTo(4,sy+30);x.lineTo(84,sy+30);x.stroke();}
    /* rua escura com tracejada e faixa de pedestre */
    x.fillStyle='#2A2E45';x.fillRect(96,0,104,h);
    x.fillStyle='#9AA3B8';x.fillRect(86,0,10,h);x.fillRect(200,0,10,h);
    x.fillStyle='#FFCA45';
    for(let py=8;py<h-16;py+=30)x.fillRect(146,py,5,17);
    x.fillStyle='rgba(244,241,232,.85)';
    for(let px=104;px<192;px+=22)x.fillRect(px,124,14,24);
    /* interior do banco iluminado */
    x.fillStyle='#EFE3C8';x.fillRect(218,0,w-218,h);
    x.strokeStyle='rgba(160,142,104,.5)';x.lineWidth=2;
    for(let px=218;px<w;px+=26){x.beginPath();x.moveTo(px,0);x.lineTo(px,h);x.stroke();}
    for(let py=0;py<h;py+=26){x.beginPath();x.moveTo(218,py);x.lineTo(w,py);x.stroke();}
    x.fillStyle='#96283A';x.fillRect(210,76,74,28);
    x.strokeStyle='rgba(255,202,69,.85)';x.lineWidth=2.5;
    x.strokeRect(214,80,66,20);
    /* fachada de pedra com entrada no meio */
    x.fillStyle='#CBBFA4';x.fillRect(206,0,14,72);x.fillRect(206,108,14,72);
    x.lineWidth=3;x.strokeStyle='#57492F';
    x.strokeRect(206,0,14,72);x.strokeRect(206,108,14,72);
    x.fillStyle='#FFCA45';x.fillRect(204,68,18,6);x.fillRect(204,106,18,6);
    /* balcões + pilhas de dinheiro/ouro */
    for(const by of[34,134]){rect(228,by,46,15,'#7A4C22',3);
      rect(230,by+2,42,5,'#E8D9B8');}
    bancoDrawLoot(x,240,68,{gold:false,phase:1},1,.66);
    bancoDrawLoot(x,244,114,{gold:true,phase:2},1,.66);
    /* cofre gigante aberto */
    circ(290,90,30,'#64748B',4);circ(290,90,22,'#E8B84B',3.5);
    bancoDrawLoot(x,290,97,{gold:true,phase:3},1,.55);
    x.font='700 14px Fredoka';x.textAlign='center';x.fillStyle='#7A4C00';
    x.fillText('$',290,80);
    x.fillStyle='#171233';rrPath(x,238,4,76,19,6);x.fill();
    x.lineWidth=2.5;x.strokeStyle='#FFCA45';rrPath(x,238,4,76,19,6);x.stroke();
    x.font='700 12px Fredoka';x.fillStyle='#FFCA45';
    x.fillText('🏦 BANCO',276,17);
    /* carros de fuga coloridos (sprites da partida) */
    x.drawImage(bancoCarSprite('#FF4F85'),-26,10,128,68);
    x.drawImage(bancoCarSprite('#00C2FF'),-26,102,128,68);
    x.font='700 13px Fredoka';x.textAlign='center';
    x.fillStyle='#FFFFFF';x.fillText('$7',36,48);x.fillText('$4',36,140);
    /* viatura patrulhando com giroflex */
    const cone=x.createLinearGradient(128,86,128,150);
    cone.addColorStop(0,'rgba(255,240,180,.4)');
    cone.addColorStop(1,'rgba(255,240,180,0)');
    x.fillStyle=cone;x.beginPath();x.moveTo(114,86);x.lineTo(142,86);
    x.lineTo(158,152);x.lineTo(98,152);x.closePath();x.fill();
    x.drawImage(bancoPoliceSprite(1),98,-14,60,95);
    circ(121,34,6.5,'#FF2D46',2.5);circ(136,34,6.5,'#3C6EFF',2.5);
    x.fillStyle='rgba(255,255,255,.9)';
    circ(119,32,2.2,'#FFFFFF');circ(134,32,2.2,'#FFFFFF');
    /* heróis: um fugindo com o saco, outro saindo do banco */
    hero(0,172,112,44,-.14);
    bancoDrawSack(x,172,82,{gold:false,phase:1},1,.86);
    hero(3,240,92,40,.12);
    bancoDrawSack(x,240,64,{gold:true,phase:2},1,.78);
    bang(186,34,'#FF4757',21);
  }else if(id==='prisao'){
    /* labirinto noturno: celas coloridas, paredes de metal, laser,
       guarda com lanterna e herói com a chave */
    bg('#16294F','#0D1A36');
    rect(38,14,244,152,'#1B3468',3);
    const padCols=['#FFCA45','#35C4FF','#FF4757','#2ED573'];
    [[44,20],[238,20],[44,118],[238,118]].forEach((p,i)=>{
      rect(p[0],p[1],38,34,padCols[i],3);});
    const wall=(wx,wy,w,h)=>{rect(wx,wy,w,h,'#9AA7BD',2.5);
      x.fillStyle='#5A6478';
      for(let px=wx+7;px<wx+w-3;px+=13){x.beginPath();x.arc(px,wy+h/2,1.8,0,7);x.fill();}};
    wall(92,20,9,52);wall(219,20,9,52);wall(92,108,9,58);wall(219,108,9,58);
    wall(44,64,38,9);wall(238,64,38,9);wall(44,104,38,9);wall(238,104,38,9);
    wall(128,52,52,9);wall(140,116,52,9);wall(104,86,9,34);wall(207,58,9,34);
    /* laser vertical vermelho */
    x.strokeStyle='rgba(255,45,70,.35)';x.lineWidth=9;x.lineCap='round';
    x.beginPath();x.moveTo(196,74);x.lineTo(196,108);x.stroke();
    x.strokeStyle='#FF2D46';x.lineWidth=3.5;
    x.beginPath();x.moveTo(196,74);x.lineTo(196,108);x.stroke();
    /* guarda robô com cone de lanterna */
    const cone=x.createRadialGradient(128,92,4,128,92,62);
    cone.addColorStop(0,'rgba(255,230,150,.5)');
    cone.addColorStop(1,'rgba(255,210,90,0)');
    x.fillStyle=cone;x.beginPath();x.moveTo(128,92);
    x.arc(128,92,62,-.5,.5);x.closePath();x.fill();
    circ(122,92,15,'#2E7CD6',3);circ(118,92,5,'#FF4757',2);
    circ(136,92,5,'#FFE98A',2);
    /* chave dourada + heróis */
    circ(238,92,8,'#FFCA45',2.5);rect(244,89,18,6,'#FFCA45',2);
    hero(2,66,92,42,-.15);hero(1,262,52,40,.18);hero(3,160,140,42);
    bang(84,44,'#FFCA45',20);
  }else if(id==='corrida'){
    bg('#46A832','#2E7A20');
    x.lineJoin=x.lineCap='round';
    const TP=[[182,45],[242,45],[270,55],[284,79],[275,103],[246,117],
      [215,113],[200,126],[209,146],[176,155],[113,155],[76,149],
      [56,126],[56,100],[73,80],[108,74],[139,79],[158,63],[165,46]];
    const pista=()=>{x.beginPath();TP.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));
      x.closePath();};
    pista();x.lineWidth=31;x.strokeStyle='#F4F1E8';x.stroke();
    x.lineWidth=31;x.strokeStyle='#D93A4A';x.lineCap='butt';
    for(let i=0;i<TP.length;i+=2){x.beginPath();x.moveTo(TP[i][0],TP[i][1]);
      x.lineTo(TP[(i+1)%TP.length][0],TP[(i+1)%TP.length][1]);x.stroke();}
    x.lineCap='round';pista();x.lineWidth=26;x.strokeStyle='#646A7C';x.stroke();
    x.setLineDash([8,10]);pista();x.lineWidth=2.5;
    x.strokeStyle='rgba(255,255,255,.7)';x.stroke();x.setLineDash([]);
    for(let r2=0;r2<4;r2++)for(let c2=0;c2<2;c2++){
      x.fillStyle=(r2+c2)%2?ink:'#FFFFFF';x.fillRect(178+c2*6,33+r2*6.5,6,6.5);}
    const carro=(cx,cy,ang,col)=>{x.save();x.translate(cx,cy);x.rotate(ang);
      x.fillStyle='#1C1C2E';
      [[-10,-9],[10,-9],[-10,9],[10,9]].forEach(w=>rect(w[0]-5,w[1]-3,10,7,'#1C1C2E',2));
      rect(-17,-10,34,20,col,3);rect(-8,-7,16,14,'#23233D',2);
      x.fillStyle='rgba(255,255,255,.9)';x.fillRect(-15,-2,30,4);x.restore();};
    carro(228,45,0,'#FF6B35');carro(120,77,3.1,'#00C2FF');
    carro(282,82,-1.5,'#FFCA45');
    hero(0,228,28,28);hero(3,120,60,24);
    circ(46,34,15,'#2E7A20',3);circ(296,158,16,'#2E7A20',3);
    circ(170,112,13,'#2E7A20',3);
  }else if(id==='obstaculos'){
    /* caverna marrom, 4 trilhas entre vigas escuras, caixas laranja
       no chão/teto, grama embaixo, herói de cabeça pra baixo */
    bg('#7d705c','#655845');
    const beams=[[26,38],[74,86],[122,134],[170,180]];
    for(const[y0,y1]of beams)rect(0,y0,w,y1-y0,'#0a1030');
    rect(0,158,w,12,'#68c420');
    const caixa=(cx,cy)=>{rect(cx-15,cy-15,30,30,'#E87722',3.5);
      x.strokeStyle='#B85A14';x.lineWidth=4.5;
      x.strokeRect(cx-9,cy-9,18,18);
      x.beginPath();x.moveTo(cx-9,cy-9);x.lineTo(cx+9,cy+9);
      x.moveTo(cx+9,cy-9);x.lineTo(cx-9,cy+9);x.stroke();};
    caixa(238,23);caixa(286,59);caixa(252,107);caixa(292,143);
    caixa(196,59);caixa(210,143);
    hero(0,86,60,42);hero(1,150,46,42,Math.PI);
    hero(2,104,112,42,Math.PI);hero(3,168,146,42);
    bang(300,24,'#FF8A1E',24);
  }else if(id==='futebol'){
    bg('#3A3568','#2B2A55');
    for(let i=0;i<8;i++){x.fillStyle=i%2?'#5FA85C':'#6FB96A';
      x.fillRect(18+i*36,36,36,122);}
    x.strokeStyle='rgba(255,255,255,.92)';x.lineWidth=4;
    x.strokeRect(30,46,260,102);
    x.beginPath();x.moveTo(160,46);x.lineTo(160,148);x.stroke();
    x.beginPath();x.arc(160,97,30,0,7);x.stroke();
    x.strokeRect(30,68,42,58);x.strokeRect(248,68,42,58);
    rect(14,72,16,50,'rgba(255,255,255,.35)',3);
    rect(290,72,16,50,'rgba(255,255,255,.35)',3);
    circ(160,97,17,'#FFFFFF',4);circ(160,97,6,'#23233D');
    hero(0,104,104,50);hero(1,222,92,50,-.2);hero(3,160,146,42);
    x.font='700 22px Fredoka';x.textAlign='center';
    x.fillStyle=ink;x.fillText('GOOOL!',163,29);
    x.fillStyle='#FFCA45';x.fillText('GOOOL!',160,26);
  }else if(id==='basquete'){
    bg('#565B6B','#3E4353');
    rect(96,14,128,44,'#F5C400');rect(96,58,128,52,'#57B81E');
    rect(96,110,128,56,'#C93A26');
    x.lineWidth=4;x.strokeStyle=ink;x.strokeRect(96,14,128,152);
    x.font='700 30px Fredoka';x.textAlign='center';x.fillStyle='#FFFFFF';
    x.fillText('x1',160,48);x.fillText('x2',160,94);x.fillText('x3',160,146);
    rect(126,6,68,12,'#FFFFFF',3);
    circ(160,34,17,'rgba(255,255,255,.35)',5);
    x.strokeStyle='#FF5A1F';x.lineWidth=5;
    x.beginPath();x.arc(160,34,17,0,7);x.stroke();
    const carroB=(cx,cy,ang,col)=>{x.save();x.translate(cx,cy);x.rotate(ang);
      rect(-30,-14,60,28,col,3);rect(-13,-10,24,20,'#23233D',2);x.restore();};
    carroB(52,52,-.6,'#FF2E9A');carroB(52,128,-.6,'#00B7EB');
    carroB(268,52,.6,'#00D5E8');carroB(268,128,.6,'#7B2FF7');
    circ(28,24,24,'#2FA84F',3);circ(292,24,24,'#2FA84F',3);
    circ(28,158,24,'#2FA84F',3);circ(292,158,24,'#2FA84F',3);
    circ(196,84,13,'#FF7A1A',3);circ(128,128,13,'#FF7A1A',3);
    hero(0,150,116,46);hero(1,206,140,44,-.2);hero(3,116,72,42);
  }else if(id==='pizza'){
    /* cozinha top-down: xadrez bege, bancadas nos cantos, forno
       no centro e herói carregando pizza (igual à partida) */
    x.fillStyle='#46A832';x.fillRect(0,0,w,h);
    x.fillStyle='#EFDCBC';x.fillRect(72,0,w-144,h);
    x.fillStyle='#E2C79C';
    for(let i=0;i<8;i++)for(let j2=0;j2<6;j2++)
      if((i+j2)%2===0)x.fillRect(72+i*22,j2*30,22,30);
    circ(34,36,24,'#2E9E4F');circ(30,138,26,'#37B75C');
    circ(286,36,24,'#2E9E4F');circ(290,138,26,'#37B75C');
    const bancada=(bx,by,col)=>{
      rect(bx,by,64,21,'#B97838',3);
      x.lineWidth=3.5;x.strokeStyle=col;x.strokeRect(bx,by,64,21);
      rect(bx+8,by+4,16,13,'#E8C898',2);
      rect(bx+40,by+4,16,13,'#E8C898',2);};
    bancada(84,16,'#FFCA45');bancada(172,16,'#00C2FF');
    bancada(84,143,'#FF4757');bancada(172,143,'#2ED573');
    /* chefs + balões de pedido */
    for(const[cx,cy,flip]of[[116,8,0],[204,8,0],[116,172,1],[204,172,1]]){
      circ(cx,cy,10,'#FFFFFF',2.5);
      circ(cx-5,cy+(flip?3:-3),5,'#FFFFFF',2);
      circ(cx+5,cy+(flip?3:-3),5,'#FFFFFF',2);}
    for(const[bx,by]of[[142,24],[178,24],[142,156],[178,156]]){
      x.fillStyle='#FFFFFF';rrPath(x,bx-17,by-11,34,22,8);x.fill();
      x.lineWidth=2.5;x.strokeStyle=ink;rrPath(x,bx-17,by-11,34,22,8);x.stroke();}
    x.font='13px "Fredoka"';x.textAlign='center';
    x.fillText('🧀',134,29);x.fillText('🍅',150,29);
    x.fillText('🥬',170,161);x.fillText('🍖',186,161);
    /* mesas com ingredientes + fornos */
    rect(99,76,44,28,'#B97838',3);rect(177,76,44,28,'#B97838',3);
    x.font='15px "Fredoka"';
    x.fillText('🥬',112,96);x.fillText('🍖',132,96);
    x.fillText('🧀',190,96);x.fillText('🍅',210,96);
    for(const ox of[72,160,248]){
      circ(ox,90,17,'#8E97AD',3.5);circ(ox,93,10,'#2A1A12');
      ell(ox,95,7,5,'#FF9F1C');}
    /* pizza pronta em destaque + heróis */
    circ(160,126,17,'#F5B921',3.5);
    for(const[dx,dy]of[[-6,-5],[6,-5],[0,3],[-7,6],[7,6]])
      circ(160+dx,126+dy,3.5,'#D93A4A');
    hero(0,116,128,40,-.15);hero(1,208,54,40,.15);hero(3,160,56,36);
    circ(140,112,12,'#FFFFFF',3);
    x.font='15px "Fredoka"';x.fillText('🧀',140,118);
    bang(238,28,'#FF7A1A',20);
  }
}


/* ================= EVENTOS MALUCOS ================= */
function updateExtras(dt){
  const m=Host.mode;
  if(!m||m.noExtras)return;
  // evento maluco uma vez por rodada
  if(!Host.eventDone&&Host.elapsed>=Host.eventAt){
    Host.eventDone=true;
    const kind=pick(['gelo','vento','apagao']);
    Host.event={kind,t:7,ang:rand(0,6.3)};
    const names={gelo:'CHÃO DE GELO!',vento:'VENTANIA!',apagao:'APAGÃO!'};
    const subs={gelo:'Todo mundo escorregando por 7s!',vento:'Segura o chapéu!',apagao:'Só a lanterninha dos heróis!'};
    announce(names[kind],subs[kind],'#42DDB0');Sound.horn();
    socket.emit('host:event',{k:'banner',t:names[kind],s:subs[kind]});
  }
  if(Host.event){Host.event.t-=dt;if(Host.event.t<=0)Host.event=null;}
}
/* Névoa do Zumbi: máscara escura com recortes (sem somar luz, técnica do
   apagão). Recorte maior nos humanos, menor nos zumbis: a visão fecha
   em volta deles. Desenhada depois dos heróis, antes de HUD/banner. */
function drawZombieFog(){
  if(!Host.mode||Host.mode.id!=='zumbi'||Host.phase!=='play')return;
  if(!drawZombieFog._mask)drawZombieFog._mask=document.createElement('canvas');
  const mc=drawZombieFog._mask;
  if(mc.width!==W||mc.height!==H){mc.width=W;mc.height=H;}
  const mx=mc.getContext('2d');
  mx.globalCompositeOperation='source-over';
  mx.clearRect(0,0,W,H);
  mx.fillStyle='rgba(8,20,18,'+CONFIG.zumbi.nevoaAlpha+')';
  mx.fillRect(0,0,W,H);
  mx.globalCompositeOperation='destination-out';
  for(const e of Host.entities.values()){
    const r=e.ghost?190:(e.zombie?CONFIG.zumbi.nevoaZumbi:CONFIG.zumbi.nevoaHumano);
    const g=mx.createRadialGradient(e.x,e.y,10,e.x,e.y,r);
    g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.58,'rgba(0,0,0,.88)');
    g.addColorStop(1,'rgba(0,0,0,0)');
    mx.fillStyle=g;mx.beginPath();mx.arc(e.x,e.y,r,0,7);mx.fill();}
  actx.drawImage(mc,0,0);
  // fiapos de névoa esverdeada por cima, bem leves
  actx.save();actx.fillStyle='rgba(140,240,190,.03)';
  for(let i=0;i<8;i++){actx.beginPath();
    actx.ellipse((i*223+Host.elapsed*34)%(W+260)-130,140+(i*97)%460,190,34,0,0,7);
    actx.fill();}
  actx.restore();
}
function drawExtras(){
  const ctx=actx;
  if(Host.event&&Host.event.kind==='apagao'&&Host.phase==='play'){
    // máscara escura com recortes radiais por herói: luz NÃO soma,
    // então heróis juntos não estouram em branco
    if(!drawExtras._mask)drawExtras._mask=document.createElement('canvas');
    const mc=drawExtras._mask;
    if(mc.width!==W||mc.height!==H){mc.width=W;mc.height=H;}
    const mx=mc.getContext('2d');
    mx.globalCompositeOperation='source-over';
    mx.clearRect(0,0,W,H);
    mx.fillStyle='rgba(4,0,14,.78)';mx.fillRect(0,0,W,H);
    mx.globalCompositeOperation='destination-out';
    for(const e of participants()){
      const g=mx.createRadialGradient(e.x,e.y,10,e.x,e.y,165);
      g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.55,'rgba(0,0,0,.85)');
      g.addColorStop(1,'rgba(0,0,0,0)');
      mx.fillStyle=g;mx.beginPath();mx.arc(e.x,e.y,165,0,7);mx.fill();}
    ctx.drawImage(mc,0,0);
    // brilho quente bem leve dentro de cada lanterna (sem somar)
    ctx.save();ctx.globalAlpha=.035;ctx.fillStyle='#FFF3B4';
    for(const e of participants()){ctx.beginPath();ctx.arc(e.x,e.y,86,0,7);ctx.fill();}
    ctx.restore();}
  if(Host.paused&&(Host.phase==='play'||Host.phase==='intro')){
    ctx.fillStyle='rgba(23,58,140,.66)';ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.font='46px "Fredoka"';
    ctx.fillStyle='rgba(10,30,90,.6)';ctx.fillText('PAUSADO',W/2+5,H/2+5);
    ctx.fillStyle='#fbbf24';ctx.fillText('PAUSADO',W/2,H/2);
    ctx.font='30px Nunito';ctx.fillStyle='#FFFFFF';
    ctx.fillText('Aperte CONTINUAR (ou tecla P) pra voltar',W/2,H/2+52);}
}


/* ================= BOTS (opção do host na hora de começar) ================= */
function updateBots(dt){
  const bots=[...Host.entities.values()].filter(e=>e.isBot);
  if(!bots.length)return;
  const m=Host.mode,ms=m&&m.ms;
  const nearest=(e,list)=>{let best=null,bd=1e9;
    for(const o of list){if(o===e)continue;const d=dist(e.x,e.y,o.x,o.y);
      if(d<bd){bd=d;best=o;}}return best;};
  for(const b of bots){
    if(b.npc&&b.emergeT>0){b.input={x:0,y:0};continue;}
    let tx=null,ty=null,mag=b.botSkill||.85,dashAt=0;
    const foes=aliveList().filter(o=>o!==b);
    const near=nearest(b,foes);
    if(b.ghost){ // fantasma: persegue e joga tomate
      if(near){tx=near.x;ty=near.y;
        if(dist(b.x,b.y,near.x,near.y)<330&&b.dashCd<=0){b.input={x:(near.x-b.x)/330,y:(near.y-b.y)/330};tryDash(b);}}
    }else if(Host.phase==='play'&&m){
      if(m.id==='bomba'){
        const holder=foes.find(o=>o.bomb);
        // alvo sem devolver pra quem passou (imunidade de retorno)
        const alvo=foes.filter(o=>!(ms.noReturnT>0&&o===ms.lastPasser))
          .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0]||near;
        if(b.bomb&&alvo){tx=alvo.x;ty=alvo.y;mag=1;dashAt=120;}
        else if(holder){
          /* fuga com rota: escolhe um ponto de escape (dentro do
             forte, porta ou corredor) longe do portador em vez de
             correr reto pro canto e ficar preso na borda */
          b.bombaFleeT=(b.bombaFleeT||0)-dt;
          if(!b.bombaFlee||b.bombaFleeT<=0||
             Math.hypot(b.x-b.bombaFlee[0],b.y-b.bombaFlee[1])<46){
            const dentroH=holder.x>356&&holder.x<924&&holder.y>244&&holder.y<512;
            const cand=[[402,308],[878,308],[402,448],[878,448],
              [500,308],[780,308],[500,448],[780,448],
              [170,378],[1110,378],[640,138],[640,618],
              [402,150],[878,150],[402,606],[878,606]];
            let best=null,bs=-1e18;
            for(const n of cand){
              const dentroN=n[0]>356&&n[0]<924&&n[1]>244&&n[1]<512;
              const score=Math.hypot(n[0]-holder.x,n[1]-holder.y)
                -Math.hypot(n[0]-b.x,n[1]-b.y)*.7
                +(dentroN!==dentroH?80:0);
              if(score>bs){bs=score;best=n;}}
            b.bombaFlee=best;b.bombaFleeT=.8;}
          tx=b.bombaFlee[0];ty=b.bombaFlee[1];mag=1;}
        else if(near){tx=b.x+(b.x-near.x);ty=b.y+(b.y-near.y);mag=.6;}
        /* rota pelas portas do forte: se a linha reta até o alvo
           cruza parede, anda pelo grafo de pontos (portas, dentro
           do forte, corredores de fora) — sem travar grudado */
        if(tx!=null&&ms.walls){
          const livre=(x1,y1,x2,y2)=>{const d=Math.hypot(x2-x1,y2-y1);
            const passos=Math.max(1,Math.ceil(d/14));
            for(let i=1;i<passos;i++){const px=x1+(x2-x1)*i/passos,
                py=y1+(y2-y1)*i/passos;
              for(const c of ms.walls)
                if(Math.abs(px-c.x)<c.w/2+24&&Math.abs(py-c.y)<c.h/2+24)
                  return false;}
            return true;};
          if(!livre(b.x,b.y,tx,ty)){
            const nos=[[402,224],[878,224],[402,532],[878,532],
              [402,150],[878,150],[402,606],[878,606],
              [402,308],[878,308],[402,448],[878,448],
              [500,308],[780,308],[500,448],[780,448],[640,308],[640,448],
              [170,378],[1110,378],[640,138],[640,618],
              [150,150],[1130,150],[150,606],[1130,606]];
            const pts=[[b.x,b.y],...nos,[tx,ty]],N=pts.length;
            const distA=Array(N).fill(1e18),prev=Array(N).fill(-1),feito=Array(N).fill(false);
            distA[0]=0;
            for(let k=0;k<N;k++){let u=-1,bd=1e18;
              for(let i=0;i<N;i++)if(!feito[i]&&distA[i]<bd){bd=distA[i];u=i;}
              if(u<0)break;feito[u]=true;if(u===N-1)break;
              for(let v=0;v<N;v++){if(v===u||feito[v])continue;
                if(!livre(pts[u][0],pts[u][1],pts[v][0],pts[v][1]))continue;
                const nd=distA[u]+Math.hypot(pts[v][0]-pts[u][0],pts[v][1]-pts[u][1]);
                if(nd<distA[v]){distA[v]=nd;prev[v]=u;}}}
            if(prev[N-1]>=0){let v=N-1;while(prev[v]>0)v=prev[v];
              tx=pts[v][0];ty=pts[v][1];mag=1;dashAt=0;}}
          /* TNT continua sendo desvio local simples */
          for(const c of (ms.tnts||[])){if(c.dead)continue;
            if(Math.abs(b.x-c.x)<61&&Math.abs(b.y-c.y)<61){
              const side=(b.y-c.y)>=0?1:-1;
              ty=c.y+side*107;tx=b.x+(tx>=b.x?130:-130);mag=1;}}}
      }else if(m.id==='tanque'){
        const shotIn=ms.shots.find(sh=>dist(b.x,b.y,sh.x,sh.y)<230&&
          (b.x-sh.x)*sh.vx+(b.y-sh.y)*sh.vy>0);
        if(shotIn){const px=-shotIn.vy,py=shotIn.vx,pl=Math.hypot(px,py)||1;
          const side=(b.x-shotIn.x)*px+(b.y-shotIn.y)*py>0?1:-1;
          tx=b.x+px/pl*260*side;ty=b.y+py/pl*260*side;mag=1;
        }else if(near){
          const d=dist(b.x,b.y,near.x,near.y);
          if(b.dashCd<=0&&d<580){ // mira e atira (input aponta pro alvo)
            tx=near.x+near.vx*.22+Math.sin(Host.elapsed*2.7+b.phase*7)*95;
            ty=near.y+near.vy*.22+Math.cos(Host.elapsed*2.3+b.phase*5)*95;mag=1;dashAt=1e9;
          }else{ // orbita o inimigo a distância segura, usando os blocos
            const a=Math.atan2(b.y-near.y,b.x-near.x)+Math.sin(Host.elapsed*.7+b.phase)*.9;
            tx=clamp(near.x+Math.cos(a)*305,110,W-110);
            ty=clamp(near.y+Math.sin(a)*305,120,H-110);mag=.95;}
        }else{tx=W/2;ty=H/2;}
        for(const bl of ms.blocks){if(bl.dead)continue;
          if(dist(b.x,b.y,bl.x,bl.y)<bl.r+78){
            const side=(b.y-bl.y)>=0?1:-1;
            ty=bl.y+side*(bl.r+105);tx=b.x+(tx!=null&&tx>=b.x?150:-150);mag=1;}}
      }else if(m.id==='zumbi'){
        if(b.zombie){
          const prey=foes.filter(o=>!o.zombie);
          const tgt=nearest(b,prey);
          if(tgt){tx=tgt.x+tgt.vx*.16;ty=tgt.y+tgt.vy*.16;mag=1;
            const td=dist(b.x,b.y,tgt.x,tgt.y);
            // salta de média distância; de perto só encosta e infecta
            dashAt=(td>175&&td<310&&Math.random()<dt*.8)?1e9:0;}
          else{tx=W/2;ty=H/2;mag=.5;}
        }else{
          const zombies=foes.filter(o=>o.zombie);
          const z=nearest(b,zombies);
          const jumping=zombies.find(o=>o.zJump&&dist(b.x,b.y,o.x,o.y)<300);
          if(jumping){ // viu o aviso do salto: sai da linha do pulo
            const px=-jumping.zJump.dy,py=jumping.zJump.dx;
            const side=(b.x-jumping.x)*px+(b.y-jumping.y)*py>0?1:-1;
            tx=b.x+px*300*side+(b.x-jumping.x)*.8;
            ty=b.y+py*300*side+(b.y-jumping.y)*.8;mag=1;
            if(dist(b.x,b.y,jumping.x,jumping.y)<210)dashAt=1e9;
          }else if(z&&dist(b.x,b.y,z.x,z.y)<430){
            tx=b.x+(b.x-z.x)*2.2+(W/2-b.x)*.35;
            ty=b.y+(b.y-z.y)*2.2+(H/2-b.y)*.35;mag=1;
            if(dist(b.x,b.y,z.x,z.y)<195)dashAt=1e9;
          }else{tx=W/2+Math.sin(Host.elapsed*.7+b.phase)*340;
            ty=H/2+Math.cos(Host.elapsed*.9+b.phase)*200;mag=.6;}
        }
      }else if(m.id==='dinossauro'){
        /* runner top-down: bot desvia com o joystick (botThink seta input) */
        m.botThink(b,dt);continue;
      }else if(m.id==='pintor'){
        const cw=(W-80)/ms.cols,ch=(H-140)/ms.rows;
        let best=null,bs=1e18;
        for(let j=0;j<ms.rows;j++)for(let i=0;i<ms.cols;i++){
          const owner=ms.cells[j*ms.cols+i];
          if(owner===b)continue;
          const cx=40+i*cw+cw/2,cy=104+j*ch+ch/2;
          const score=dist(b.x,b.y,cx,cy)*(owner?1.25:.72);
          if(score<bs){bs=score;best={x:cx,y:cy};}}
        if(best){tx=best.x;ty=best.y;mag=1;}
        if(ms.bonus!=null){const bx=40+(ms.bonus%ms.cols)*cw+cw/2,
            by=104+Math.floor(ms.bonus/ms.cols)*ch+ch/2;
          if(dist(b.x,b.y,bx,by)<330){tx=bx;ty=by;mag=1;}}
        if(near&&dist(b.x,b.y,near.x,near.y)<170){
          // mira no rival: leque de tinta nele e derruba a tinta dele
          tx=near.x;ty=near.y;mag=1;dashAt=170;}
        else if(b.dashCd<=0&&Math.random()<dt*.7){
          // cercado de casa de rival? joga o leque na direção do alvo
          const c=m.cellAt(b.x,b.y);
          let rivalPerto=0;
          if(c)for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
            const ii=c.i+di,jj=c.j+dj;
            if(ii<0||ii>=ms.cols||jj<0||jj>=ms.rows)continue;
            const ow=ms.cells[jj*ms.cols+ii];
            if(ow&&ow!==b)rivalPerto++;}
          if(rivalPerto>=3&&tx!=null)dashAt=1e9;}
      }else if(m.id==='banco'){
        /* botThink já seta input/ombrada: continue pra não zerar */
        m.botThink(b,dt);continue;
      }else if(m.id==='corrida'){
        /* mira num ponto à frente no centro da pista, com faixa própria;
           fora da pista, volta pro asfalto antes de acelerar */
        const look=b.offroad?8:18;
        const idx=(b.trackIdx+look)%TRACK.length,p=TRACK[idx],
          q=TRACK[(idx+4)%TRACK.length];
        const ang=Math.atan2(q.y-p.y,q.x-p.x);
        const lane=Math.sin(b.phase*3)*20;
        tx=p.x-Math.sin(ang)*lane;ty=p.y+Math.cos(ang)*lane;mag=1;
        /* turbo só em trecho reto e alinhado */
        const ahead=TRACK[(b.trackIdx+30)%TRACK.length];
        const curve=Math.abs(((Math.atan2(ahead.y-p.y,ahead.x-p.x)-ang+
          Math.PI*3)%(Math.PI*2))-Math.PI);
        if(!b.offroad&&curve<.42&&Math.abs(b.carSpd)>300&&
            b.dashCd<=0&&Math.random()<dt*.55)dashAt=1e9;
        /* rival colado do lado: empurrãozinho */
        if(near&&dist(b.x,b.y,near.x,near.y)<60&&
            Math.random()<dt*.5){tx=near.x;ty=near.y;dashAt=1e9;}
      }else if(m.id==='futebol'){
        const ball=ms.ball,goalX=m.goalFor(b.team);
        const mates=participants().filter(o=>o.team===b.team&&o!==b);
        const souMaisPerto=!mates.length||
          dist(b.x,b.y,ball.x,ball.y)<=
          Math.min(...mates.map(o=>dist(o.x,o.y,ball.x,ball.y)));
        const bolaComigo=dist(b.x,b.y,ball.x,ball.y)<86;
        if(ms.freeze>0){tx=b.x;ty=b.y;mag=.25;}
        else if(bolaComigo){
          /* conduz pro gol e chuta de perto, mirando nos cantos */
          tx=goalX;ty=H/2+6+Math.sin(b.phase*5)*52;mag=1;
          const dGoal=Math.abs(goalX-b.x);
          if(dGoal<440&&b.dashCd<=0&&Math.random()<dt*3.4)dashAt=1e9;
          else if(near&&dist(b.x,b.y,near.x,near.y)<92&&
              Math.random()<dt*1.6)dashAt=1e9;
        }else if(souMaisPerto){
          /* intercepta a bola */
          tx=ball.x+ball.vx*.18;ty=ball.y+ball.vy*.18;mag=1;
          const rival=foes.find(o=>dist(o.x,o.y,ball.x,ball.y)<80);
          if(rival&&dist(b.x,b.y,rival.x,rival.y)<112)dashAt=112;
        }else{
          /* sem a bola e longe: protege o gol / oferece apoio */
          const ownGoalX=b.team===0?96:W-96;
          const perigo=Math.abs(ball.x-ownGoalX)<430;
          tx=perigo?ownGoalX+(b.team===0?120:-120):
            W/2+(b.team===0?-190:190);
          ty=clamp(ball.y+(b.phase>3?90:-90),190,H-170);mag=.92;}
      }else if(m.id==='galinhas'){
        const C=CONFIG.galinhas,carry=b.carry?b.carry.length:0;
        const meuPen=b.pen;
        // plano com validade (não troca de ideia a cada frame)
        b.galPlanT=(b.galPlanT||0)-dt;
        if(b.galPlanT<=0){b.galPlanT=rand(1.4,2.8);
          const r=Math.random();
          const ladraoPen=ms.pens.some(p=>p.owner!==b&&
            ms.chickens.some(c=>c.state==='pen'&&c.owner===p.owner));
          const carregado=foes.some(o=>o.carry&&o.carry.length>=2);
          const temSolta=ms.chickens.some(c=>c.state==='free');
          // estoque fixo: acabaram as soltas, o bot parte pro roubo/caça
          b.galPlan=!temSolta?(r<.62&&ladraoPen?'roubar':
              carregado?'cacar':ladraoPen?'roubar':'pegar')
            :r<.55?'pegar':(r<.75&&carregado?'cacar':
            (ladraoPen?'roubar':'pegar'));}
        // ladrão no meu cercado: defende na ombrada
        const ladrao=foes.find(o=>meuPen&&m.insidePen(o,meuPen,14));
        const livrePerto=ms.chickens
          .filter(c=>c.state==='free'&&c.pickCd<=0)
          .sort((p,q)=>dist(b.x,b.y,p.x,p.y)/p.value-
            dist(b.x,b.y,q.x,q.y)/q.value)[0];
        if(ladrao&&dist(b.x,b.y,ladrao.x,ladrao.y)<540){
          tx=ladrao.x+ladrao.vx*.14;ty=ladrao.y+ladrao.vy*.14;
          mag=1;dashAt=108;
        }else if(carry>=C.capacidade||
            (carry>0&&(b.galPlan!=='pegar'||
              !livrePerto||dist(b.x,b.y,livrePerto.x,livrePerto.y)>300))){
          tx=meuPen.x;ty=meuPen.y;mag=1; // entrega no cercado
          if(near&&dist(b.x,b.y,near.x,near.y)<145)dashAt=1e9; // foge
        }else if(b.galPlan==='cacar'&&carry===0){
          const alvo=foes.filter(o=>o.carry&&o.carry.length>=2)
            .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
          if(alvo){tx=alvo.x+alvo.vx*.16;ty=alvo.y+alvo.vy*.16;
            mag=1;dashAt=106;}
          else b.galPlan='pegar';
        }else if(b.galPlan==='roubar'&&carry===0){
          // cercado rival mais cheio e perto: entra e encosta numa galinha
          let best=null,bs=1e18;
          for(const c of ms.chickens){
            if(c.state!=='pen'||c.owner===b||c.pickCd>0)continue;
            const score=dist(b.x,b.y,c.x,c.y)/c.value;
            if(score<bs){bs=score;best=c;}}
          if(best){tx=best.x;ty=best.y;mag=1;}
          else b.galPlan='pegar';
        }
        if(tx==null){ // pegar: intercepta a fuga (dourada atrai)
          if(livrePerto){
            const dCh=dist(b.x,b.y,livrePerto.x,livrePerto.y);
            const lead=clamp(dCh/345,.08,.5)*.55;
            tx=livrePerto.x+livrePerto.vx*lead+
              Math.sin(Host.elapsed*2.3+b.phase*7)*38;
            ty=livrePerto.y+livrePerto.vy*lead+
              Math.cos(Host.elapsed*2.7+b.phase*5)*38;mag=.94;
            // ombrada de raspão atordoa: bot usa quando tá perto
            if(livrePerto.moving&&!livrePerto.stunT&&dCh<125&&(b.botSkill||.85)>.8)dashAt=125;}
          else{tx=W/2+Math.sin(b.phase)*180;ty=H/2+Math.cos(b.phase)*110;
            mag=.7;}}
      }else if(m.id==='obstaculos'){
        /* botThink do modo roda no mode.update (input + inversão);
           sem este ramo o genérico perseguia o vizinho da trilha ao
           lado e invertia a gravidade sozinho na ombrada aleatória */
        continue;
      }else if(near){tx=near.x;ty=near.y;dashAt=100;}
    }else{ // lobby/final: passeia e faz graça
      b.botT-=dt;
      if(b.botT<=0){b.botT=rand(1.2,2.6);b.botTx=rand(100,W-100);b.botTy=rand(130,H-90);
        if(Math.random()<.16)showEmote(b,irand(0,3));}
      tx=b.botTx;ty=b.botTy;mag=.55;
      if(near&&dist(b.x,b.y,near.x,near.y)<130&&Math.random()<dt*.25)dashAt=140;
    }
    if(tx==null){b.input={x:0,y:0};continue;}
    if(m&&m.id==='galinhas'&&!b.ghost)[tx,ty]=galRoute(b,tx,ty);
    let dx=tx-b.x,dy=ty-b.y;const d=Math.hypot(dx,dy)||1;
    dx/=d;dy/=d;
    /* zumbi: desvia dos obstaculos do cemiterio (repulsao + tangente
       pro lado do alvo) pra nao travar grudado neles */
    if(m&&m.id==='zumbi'&&ms&&ms.obstacles&&!b.ghost){
      for(const o of ms.obstacles){
        const ox=b.x-o.x,oy=b.y-o.y,od=Math.hypot(ox,oy)||1;
        const perto=Math.max(o.w,o.h)/2+105;
        if(od<perto){
          const f=(1-od/perto)*1.9;
          const lado=(dx*(-oy/od)+dy*(ox/od))>=0?1:-1;
          dx+=(ox/od)*f+(-oy/od)*lado*f*.85;
          dy+=(oy/od)*f+(ox/od)*lado*f*.85;}}
      const nd2=Math.hypot(dx,dy)||1;dx/=nd2;dy/=nd2;}
    const want={x:dx*mag,y:dy*mag};
    b.input={x:lerp(b.input.x,want.x,Math.min(1,dt*7)),y:lerp(b.input.y,want.y,Math.min(1,dt*7))};
    if(dashAt&&b.dashCd<=0&&d<dashAt&&Math.random()<dt*3.2){
      b.input={x:dx,y:dy};
      tryDash(b);}
  }
}

/* ================= FLUXO DA FESTA ================= */
$('#start-btn').onclick=()=>{
  syncHostPlayer();syncBots();
  if(participants().length<2){Sound.error();toast('Precisa de pelo menos 2 heróis — chame a galera pelo QR Code ou marque \"Eu também jogo\"!');return;}
  if(!Host.selected.length){Sound.error();toast('Escolha pelo menos um jogo em TROCAR JOGOS!');return;}
  participants().forEach(e=>{e.total=0;
    e.stats={hits:0,falls:0,tomatoes:0,tomatoHits:0,stars:0,kos:0};});
  Sound.start();Host.queue=Host.selected.slice();
  Host.qi=0;startRound();
};
function startRound(){
  removeZombieBot();
  assignIdentities();
  const mode=MODES.find(m=>m.id===Host.queue[Host.qi]);
  Host.mode=mode;precarregarCenas();resetRound();mode.init();
  Host.phase='intro';Host.introT=3.4;Host.t=mode.time;Host.paused=false;
  $('#host-pause').textContent='PAUSAR';
  Host.event=null;Host.eventDone=false;
  Host.eventAt=mode.time*rand(.38,.58);
  $('#lobby-panel').style.display='none';$('#lobby-actions').style.display='none';
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  fitArena();updateTouchOverlay();
  if(window.Trilhas)Trilhas.tocar(mode.id,.4);
  Sound.whistle();sendSnap();
  socket.emit('host:event',{k:'banner',t:mode.name.toUpperCase(),s:mode.objective});
}
function fitWinnerTitle(el){
  const n=el.textContent.length;
  el.style.fontSize=(n<=16?84:n<=24?66:n<=32?54:n<=42?44:36)+'px';}
/* Avanço automático (pedido do Arthur, 30/12/2026): vencedor passa
   sozinho em 4,5s, sem mostrar segundos — o botão PRÓXIMO vai
   enchendo e, quando enche, passa. Pontuação geral sem botão de
   passar e sem contagem: avança direto depois das animações +
   1,2s de respiro; VOLTAR AO LOBBY fica na barra de cima, junto
   dos outros botões. Clique na tela continua como atalho do host. */
const AUTO_VENCEDOR_MS=4500,AUTO_RESPIRO_MS=1200;
function autoFill(ms){
  const fill=$('#res-next .btn-fill');if(!fill)return;
  fill.style.transition='none';fill.style.width='0%';
  void fill.offsetWidth; /* reinicia a animação do zero */
  fill.style.transition='width '+ms+'ms linear';
  fill.style.width='100%';}
function clearAuto(){clearTimeout(Host.resultsTimer);
  const fill=$('#res-next .btn-fill');
  if(fill){fill.style.transition='none';fill.style.width='0%';}}
function endRound(){
  removeZombieBot();
  const mode=Host.mode;Host.phase='results';updateTouchOverlay();
  if(window.Trilhas)Trilhas.tocar('vencedor',.7);
  const list=participants().map(e=>({e,m:mode.metric(e)}))
    .sort((a,b)=>b.m-a.m);
  const max=Math.max(1,...list.map(x=>x.m));
  const PTS_POR_POSICAO=[5,3,2,1];
  list.forEach(({e,m})=>{e.prevTotal=e.total;
    const pos=list.filter(x=>x.m>m+.001).length;
    e.roundPts=PTS_POR_POSICAO[Math.min(pos,3)];e.total+=e.roundPts;});
  const last=Host.qi>=Host.queue.length-1;
  // tela do vencedor (pedido do Luciano): sem painel, só o ganhador,
  // sem coroa, "NOME VENCEU!" em cima e o número do jogo embaixo
  const win=list[0]&&list[0].e;
  const empatados=list.length?list.filter(x=>Math.abs(x.m-list[0].m)<.001)
    .map(x=>x.e):[];
  $('#res-title').textContent=!win?'NINGUÉM VENCEU!':
    empatados.length>1?('EMPATE! '+empatados.map(e=>e.name).join(' e ')+
      ' VENCERAM!'):(win.name+' VENCEU!');
  fitWinnerTitle($('#res-title'));
  $('#res-sub').textContent='Jogo '+(Host.qi+1)+' de '+Host.queue.length;
  $('#res-next .btn-label').textContent=last?'VER O CAMPEÃO ★':'PRÓXIMO JOGO ▶';
  const resAv=$('#res-av');resAv.innerHTML='';resAv.classList.toggle('empate',empatados.length>1);
  empatados.forEach(e=>resAv.appendChild(heroCanvas(e.avatar,96)));
  $('#ov-results').classList.add('on');
  if(list[0]&&!list[0].e.isHost)sendTo(list[0].e.id,{k:'vib',ms:[90,50,90,50,220]});
  Sound.cheer();
  for(let i=0;i<5;i++)burst(rand(200,W-200),rand(120,320),null,26,380);
  sendSnap();
  clearAuto();autoFill(AUTO_VENCEDOR_MS);
  Host.resultsTimer=setTimeout(()=>{if(Host.phase==='results')nextStep();},
    AUTO_VENCEDOR_MS);
}
function nextStep(){
  if(Host.phase!=='results')return;
  clearAuto();
  if(Host.qi>=Host.queue.length-1){showFinal();return;}
  if(Host.queue.length>1){showStandings();return;}
  Host.qi++;startRound();
}
let standingsTimers=[];
function showStandings(){
  Host.phase='standings';updateTouchOverlay();
  $('#ov-results').classList.remove('on');
  const cols=$('#standings-cols');cols.innerHTML='';
  const players=participants().slice();
  const byRound=players.slice().sort((a,b)=>b.roundPts-a.roundPts);
  const colEls={};
  players.forEach(e=>{
    const col=COLORS[e.avatar.color]||'#FF4F85';
    const viva=vividCol(col,.57),clara=vividCol(col,.72),funda=vividCol(col,.45);
    const div=document.createElement('div');div.className='stand-col';
    /* alegre e saturada de ponta a ponta: brilho claro no centro,
       cor viva no meio, tom fundo saturado na borda (nunca preto) */
    div.style.background='radial-gradient(circle at 50% 34%,'+clara+' 0%,'+
      viva+' 48%,'+funda+' 100%)';
    div.style.setProperty('--stand-glow',viva);
    const [lr,lg,lb]=hexRgb(viva);
    if((.2126*lr+.7152*lg+.0722*lb)/255>.6)div.classList.add('clara');
    div.innerHTML='<div class="stand-plus">+'+e.roundPts+'</div>'+
      '<div class="stand-name">'+esc(e.name)+'</div>';
    div.appendChild(heroCanvas(e.avatar,96));
    const sc=document.createElement('div');sc.className='stand-score';
    sc.textContent=e.prevTotal||0;
    div.appendChild(sc);cols.appendChild(div);
    colEls[e.id]={div,sc};});
  $('#ov-standings').classList.add('on');
  $('#standings-lobby').hidden=false;
  sendSnap();
  standingsTimers.forEach(clearTimeout);standingsTimers=[];
  /* animações: última coluna começa em 700+(n-1)*1150 e a contagem
     leva 650ms; depois + respiro e passa direto, sem botão */
  const animMs=700+Math.max(0,byRound.length-1)*1150+650;
  standingsTimers.push(setTimeout(()=>{if(Host.phase==='standings')
    advanceStandings();},animMs+AUTO_RESPIRO_MS));
  byRound.forEach((e,i)=>{
    standingsTimers.push(setTimeout(()=>{
      const {div,sc}=colEls[e.id];
      div.querySelector('.stand-plus').classList.add('drop');
      const rank=byRound.filter(o=>o.roundPts>e.roundPts).length;
      const react=rank===0?'react-jump':rank===1?'react-flip':
        rank===2?'react-serious':'react-sad';
      div.classList.add(react);
      Sound.coin();
      const from=e.prevTotal||0,to=e.total,t0=performance.now();
      const tick=now=>{const p=Math.min(1,(now-t0)/650);
        sc.textContent=Math.round(from+(to-from)*p);
        if(p<1&&Host.phase==='standings')requestAnimationFrame(tick);};
      requestAnimationFrame(tick);
    },700+i*1150));});
}
function advanceStandings(){
  if(Host.phase!=='standings')return;
  standingsTimers.forEach(clearTimeout);standingsTimers=[];
  $('#ov-standings').classList.remove('on');
  $('#standings-lobby').hidden=true;
  Host.qi++;startRound();}
$('#ov-standings').onclick=()=>{
  Sound.confirm();advanceStandings();};
$('#ov-results').onclick=e=>{
  if(e.target.closest('#res-lobby,#res-next'))return;
  Sound.confirm();nextStep();};
$('#standings-lobby').onclick=()=>{Sound.back();
  standingsTimers.forEach(clearTimeout);standingsTimers=[];
  $('#ov-standings').classList.remove('on');
  $('#standings-lobby').hidden=true;backToLobby();};
$('#res-next').onclick=()=>{Sound.confirm();nextStep();};
$('#res-lobby').onclick=()=>{Sound.back();backToLobby();};
$('#final-lobby').onclick=()=>{Sound.back();backToLobby();};
$('#final-again').onclick=()=>{Sound.start();$('#ov-final').classList.remove('on');
  participants().forEach(e=>{e.total=0;
    e.stats={hits:0,falls:0,tomatoes:0,tomatoHits:0,stars:0,kos:0};});
  Host.qi=0;startRound();};
function backToLobby(){
  removeZombieBot();
  clearAuto();standingsTimers.forEach(clearTimeout);standingsTimers=[];
  $('#ov-standings').classList.remove('on');
  $('#standings-lobby').hidden=true;
  Host.phase='lobby';Host.mode=null;Host.paused=false;Host.event=null;
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  $('#lobby-panel').style.display='';$('#lobby-actions').style.display='';
  /* limpa resíduo do minijogo: tamanho (obstáculos usa r=.01 e o
     corpo sumia no lobby, só o nome flutuava), velocidade, efeitos */
  Host.particles=[];Host.floaters=[];Host.projectiles=[];Host.pickups=[];
  participants().forEach(e=>{e.alive=true;e.ghost=false;e.bomb=false;
    e.r=HERO_R;e.vx=e.vy=0;e.stun=e.slowT=e.spinT=e.dashCd=e.dashT=0;
    e.squash=0;e.emote=null;e.trail=[];e.zombie=false;e.item=null;
    e.carry=[];e.speedMul=1;e.pushX=e.pushY=0;spawnLobby(e);});
  fitArena();updateTouchOverlay();updateLobbyInfo();sendSnap();
  if(window.Trilhas)Trilhas.tocar('lobby',1);
}
function showFinal(){
  Host.phase='final';updateTouchOverlay();
  if(window.Trilhas)Trilhas.tocar('vencedor',1);
  participants().forEach(e=>{e.bomb=false;e.ghost=false;e.alive=true;});
  const list=participants().slice().sort((a,b)=>b.total-a.total);
  const champ=list[0];
  const champs=list.length?list.filter(e=>e.total===champ.total):[];
  $('#final-title').textContent=!champ?'FIM DA FESTA!':
    champs.length>1?('EMPATE! '+champs.map(e=>e.name).join(' e ')+
      ' VENCERAM A FESTA!'):(champ.name+' VENCEU A FESTA!');
  fitWinnerTitle($('#final-title'));
  $('#final-sub').textContent='Festa com '+Host.queue.length+
    (Host.queue.length===1?' jogo':' jogos');
  const finAv=$('#final-av');finAv.innerHTML='';finAv.classList.toggle('empate',champs.length>1);
  champs.forEach(e=>finAv.appendChild(heroCanvas(e.avatar,96)));
  $('#ov-results').classList.remove('on');
  $('#ov-final').classList.add('on');
  Sound.fanfare();setTimeout(()=>Sound.cheer(),500);
  let n=0;const iv=setInterval(()=>{burst(rand(120,W-120),rand(80,300),null,30,420);
    if(++n>7||Host.phase!=='final')clearInterval(iv);},320);
  sendSnap();
}
function updateTouchOverlay(){
  const showTouch=!!Host.hostEnt&&Host.phase!=='lobby'&&
    (('ontouchstart'in window)||navigator.maxTouchPoints>0);
  $('#host-touch').classList.toggle('on',showTouch);
}

/* ================= LOOP / DESENHO ================= */
let hostRaf=0,lastT=0;
function startHostLoop(){if(hostRaf)return;lastT=performance.now();
  const loop=t=>{hostRaf=requestAnimationFrame(loop);
    const dt=clamp((t-lastT)/1000,0,.05);lastT=t;
    if(role!=='host')return;
    hostKeyboardInput();
    updateHost(dt);drawArena();};
  hostRaf=requestAnimationFrame(loop);}
function stopHostLoop(){cancelAnimationFrame(hostRaf);hostRaf=0;}
function updateHost(dt){
  if(Host.paused)return;
  /* sem hit-stop (pedido do Arthur 30/12/2026): bater nao congela a tela;
     impacto fica no som/particula/squash/tremida leve */
  Host.shake=Math.max(0,Host.shake-dt*26);
  for(const p of Host.particles){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=520*dt;p.r+=p.vr*dt;}
  Host.particles=Host.particles.filter(p=>p.t<p.life);
  for(const f of Host.floaters){f.t+=dt;f.y-=44*dt;}
  for(const e of Host.entities.values()){e.emoteCd=Math.max(0,e.emoteCd-dt);
    if(e.emote){e.emote.t+=dt;if(e.emote.t>1.5)e.emote=null;}
    // mola do squash: impacto achata, volta passando do ponto (overshoot)
    if(e.squash||e.sqV){e.sqV+=(-e.squash*210-e.sqV*10.5)*dt;
      e.squash=clamp(e.squash+e.sqV*dt,-.6,.65);
      if(Math.abs(e.squash)<.002&&Math.abs(e.sqV)<.02)e.squash=e.sqV=0;}}
  Host.floaters=Host.floaters.filter(f=>f.t<1.25);
  if(Host.banner){Host.banner.t+=dt;if(Host.banner.t>CONFIG.legibilidade.bannerSeg)Host.banner=null;}
  if(Host.phase==='lobby'||Host.phase==='final'){
    updateBots(dt);
    // sala de espera viva: os heróis andam e se empurram de brincadeira
    const savePhase=Host.phase;Host.phase='play'; // reaproveita física sem dash de modo
    // no lobby os bonecos são maiores e andam no tapete central do lounge
    // (margens casadas com cenas/lobby/fundo.webp; etiqueta livre do título)
    stepPhysics(dt,savePhase==='lobby'
      ?{bounds:'rect',speed:320,marginL:170,marginR:W-170,marginT:185,marginB:H-150}
      :{bounds:'rect',speed:320});
    Host.phase=savePhase;
    participants().forEach(e=>{e.alive=true;e.ghost=false;});
  }else if(Host.phase==='intro'){
    Host.introT-=dt;
    if(Host.introT<=0){Host.phase='play';announce('JÁ!','','#FFCA45');
      Sound.beep(true);sendSnap();}
  }else if(Host.phase==='play'){
    Host.elapsed+=dt;if(!Host.mode.semTempo)Host.t-=dt;
    // música dinâmica: fases e segundos finais sobem a intensidade
    Host._musT=(Host._musT||0)+dt;
    if(window.Trilhas&&Host._musT>.4){Host._musT=0;
      let inten=Host.elapsed>38?3:Host.elapsed>20?2:1;
      if(Host.t<=10)inten=3;else if(Host.t<=18)inten=Math.max(inten,2);
      const ms=Host.mode&&Host.mode.ms;
      if(Host.mode&&Host.mode.id==='bomba'&&ms&&(ms.duel||ms.fuse<3))inten=3;
      if(Host.mode&&Host.mode.id==='dinossauro'&&ms&&
        (ms.vel>485||aliveList().length<=2))inten=3;
      if(Host.mode&&Host.mode.id==='zumbi'){
        const zs=participants().filter(e=>e.zombie).length;
        if(zs>=3)inten=3;else if(zs>=2)inten=Math.max(inten,2);}
      Trilhas.intensidade(inten);}
    updateBots(dt);
    Host.mode.update(dt);updateExtras(dt);
    if(!Host.mode.semTempo&&Host.t<=10.5&&Host.t>0){const s=Math.ceil(Host.t);
      if(Host.announced.cd!==s){Host.announced.cd=s;if(s<=5)Sound.beep(s===1);}}
    if((!Host.mode.semTempo&&Host.t<=0)||(Host.mode.endCheck&&Host.mode.endCheck())){
      Sound.whistle();endRound();}
  }
  if(performance.now()-Host.lastSnap>240){Host.lastSnap=performance.now();sendSnap();}
}
function tryDashLobby(e){ // ombrada de brincadeira no lobby
  e.dashCd=2.2;e.dashT=.18;e.squash=-.2;
  const d=Math.hypot(e.input.x,e.input.y)||1;
  e.vx+=e.input.x/d*430;e.vy+=e.input.y/d*430;Sound.dash();
}

let LOBBY_DECOR=null;
function drawLobbyDecor(){
  // Sala de espera: só o piso xadrez (drawFloor) com glows macios de luz
  // difusa por cima — sem confete, sem globo, sem anéis (pedido do Luciano).
  // Pré-renderizado (26/12/2026): eram 6 gradientes tela cheia/frame.
  if(!LOBBY_DECOR){
    const c=document.createElement('canvas');c.width=W;c.height=H;
    const ctx=c.getContext('2d');
    const pool=(cx,cy,r,col)=>{const g=ctx.createRadialGradient(cx,cy,10,cx,cy,r);
      g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=g;ctx.fillRect(cx-r,cy-r,r*2,r*2);};
    pool(W/2,H/2+30,560,'rgba(147,197,253,.34)');
    pool(W/2,H/2+30,340,'rgba(251,191,36,.16)');
    pool(150,H-110,320,'rgba(74,222,128,.14)');
    pool(W-150,H-110,320,'rgba(251,191,36,.16)');
    pool(W/2,40,420,'rgba(255,255,255,.10)');
    const v=ctx.createRadialGradient(W/2,H/2,340,W/2,H/2,820);
    v.addColorStop(0,'rgba(10,30,90,0)');v.addColorStop(1,'rgba(10,30,90,.34)');
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    LOBBY_DECOR=c;}
  actx.drawImage(LOBBY_DECOR,0,0);
}
/* Cenário vivo da sala de espera (27/12/2026): luz das luminárias
   respirando, brilho da jukebox pulsando, poeira dourada flutuando e
   um reflexo macio varrendo o tapete de tempos em tempos. Só overlay
   leve por cima da imagem — centro continua limpo pros bonecos.
   (Arthur pediu pra voltar a esta versão em 27/12/2026, depois de
   testar os sprites animados.) */
const LOBBY_MOTES=Array.from({length:42},(_,i)=>({
  x:(i*173.3)%W,y:(i*97.7)%H,r:1.2+(i%4)*.7,
  sp:6+(i%5)*3,ph:i*1.37,sw:10+(i%6)*4}));
function drawLobbyAlive(ctx){
  const t=performance.now()/1000;
  ctx.save();
  const lamps=[[355,58,150,0],[925,58,150,2.1],[255,652,140,4.2],[1025,652,140,1.3]];
  for(const [x,y,r,ph] of lamps){
    const a=.13+.07*Math.sin(t*1.6+ph);
    const g=ctx.createRadialGradient(x,y,4,x,y,r);
    g.addColorStop(0,'rgba(253,224,71,'+a.toFixed(3)+')');
    g.addColorStop(1,'rgba(253,224,71,0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
  const jx=1168,jy=212,jr=120,ja=.10+.06*Math.sin(t*2.4);
  const jg=ctx.createRadialGradient(jx,jy,4,jx,jy,jr);
  const jc=Math.sin(t*.8)>0?'244,114,182':'56,189,248';
  jg.addColorStop(0,'rgba('+jc+','+ja.toFixed(3)+')');
  jg.addColorStop(1,'rgba('+jc+',0)');
  ctx.fillStyle=jg;ctx.fillRect(jx-jr,jy-jr,jr*2,jr*2);
  const sweep=(t%9)/9;
  if(sweep<.45){const p=sweep/.45,bx=260+p*760;
    ctx.save();ctx.beginPath();
    ctx.roundRect(300,150,680,420,46);ctx.clip();
    const sg=ctx.createLinearGradient(bx-130,0,bx+130,0);
    const sa=.10*Math.sin(p*Math.PI);
    sg.addColorStop(0,'rgba(255,255,255,0)');
    sg.addColorStop(.5,'rgba(255,255,255,'+sa.toFixed(3)+')');
    sg.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=sg;
    ctx.translate(bx,360);ctx.rotate(-.35);ctx.fillRect(-150,-420,300,840);
    ctx.restore();}
  for(const m of LOBBY_MOTES){
    const y=H-((m.y+t*m.sp)%(H+30))+15;
    const x=m.x+Math.sin(t*.7+m.ph)*m.sw;
    const a=.16+.20*(.5+.5*Math.sin(t*1.9+m.ph*2.3));
    ctx.beginPath();ctx.arc(x,y,m.r,0,7);
    ctx.fillStyle='rgba(254,240,138,'+a.toFixed(3)+')';ctx.fill();}
  ctx.restore();
}


/* Iluminacao dramatica (31/12/2026): overlay em modo sobreposicao,
   variando pelo tipo de lugar. Sem itens de primeiro plano. */
const LUZ_TIPO={bomba:'janela',tanque:'sol',zumbi:'lua',dinossauro:'copas',
 pintor:'sol',galinhas:'sol',banco:'janela',corrida:'nuvens',
 futebol:'refletor',basquete:'sol',prisao:'grade',pizza:'janela',obstaculos:'sol'};
let LUZ_CACHE={};
function luzCanvas(tipo){
  if(LUZ_CACHE[tipo])return LUZ_CACHE[tipo];
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const x=cv.getContext('2d');
  x.fillStyle='rgb(128,128,128)';x.fillRect(0,0,W,H);
  x.filter='blur(18px)';
  const banda=(bx,larg,cor,incl)=>{x.fillStyle=cor;x.beginPath();
    x.moveTo(bx,0);x.lineTo(bx+larg,0);x.lineTo(bx+larg-incl,H);x.lineTo(bx-incl,H);
    x.closePath();x.fill();};
  if(tipo==='janela'){for(let k=-1;k<4;k++){banda(k*640,240,'rgb(52,44,96)',360);
      banda(k*640+240,400,'rgb(255,232,190)',360);}}
  else if(tipo==='grade'){for(let k=0;k<7;k++){banda(k*214,68,'rgb(28,34,92)',240);
      banda(k*214+68,116,'rgb(205,228,255)',240);}}
  else if(tipo==='sol'){x.fillStyle='rgb(150,138,120)';x.fillRect(0,0,W,H);
    for(let a=0;a<90;a+=11){const r=a*Math.PI/180;
      x.fillStyle='rgb(255,228,165)';x.beginPath();x.moveTo(0,0);
      x.lineTo(Math.cos(r)*1700,Math.sin(r)*1150);
      x.lineTo(Math.cos(r)*1700+160,Math.sin(r)*1150+90);x.closePath();x.fill();}
    x.fillStyle='rgb(255,242,195)';x.beginPath();x.arc(0,0,360,0,7);x.fill();}
  else if(tipo==='lua'){x.fillStyle='rgb(72,76,140)';x.fillRect(0,0,W,H);
    for(let k=0;k<4;k++)banda(k*427,190,'rgb(205,228,255)',360);}
  else if(tipo==='copas'){x.fillStyle='rgb(96,128,92)';x.fillRect(0,0,W,H);
    let seed=5;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    x.fillStyle='rgb(235,255,205)';
    for(let k=0;k<52;k++){x.beginPath();
      x.ellipse(rnd()*W,rnd()*H,50+rnd()*110,26+rnd()*55,0,0,7);x.fill();}}
  else if(tipo==='nuvens'){x.fillStyle='rgb(168,178,150)';x.fillRect(0,0,W,H);
    x.fillStyle='rgb(62,72,130)';
    for(const[cx,cy,r]of[[300,160,400],[940,430,480],[600,610,360]]){
      x.beginPath();x.ellipse(cx,cy,r,r/2,0,0,7);x.fill();}}
  else if(tipo==='refletor'){x.fillStyle='rgb(92,110,112)';x.fillRect(0,0,W,H);
    x.fillStyle='rgb(248,255,248)';
    for(const cx of[140,W-140]){x.beginPath();x.moveTo(cx,0);
      x.lineTo(cx-400,H);x.lineTo(cx+400,H);x.closePath();x.fill();}}
  x.filter='none';
  const vg=x.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,W*.72);
  vg.addColorStop(0,'rgba(128,128,128,0)');
  vg.addColorStop(1,'rgba(42,20,88,.55)');
  x.fillStyle=vg;x.fillRect(0,0,W,H);
  LUZ_CACHE[tipo]=cv;return cv;}
function drawLuz(){
  if(!Host.mode||Host.phase==='lobby')return;
  const tipo=LUZ_TIPO[Host.mode.id];if(!tipo)return;
  const ctx=actx;ctx.save();
  ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.55;
  ctx.drawImage(luzCanvas(tipo),0,0);
  ctx.restore();}

function drawArena(){
  updateMoldura();
  const ctx=actx;ctx.save();
  // tela do vencedor: só o cenário atrás, sem personagens nem HUD
  const winnerScreen=Host.phase==='results'||Host.phase==='final';
  if(Host.shake>0)ctx.translate(rand(-Host.shake,Host.shake),rand(-Host.shake,Host.shake));
  if(Host.phase==='lobby'||!Host.mode){
    // cenário do lounge (imagem trocável); reserva desenhada só se faltar.
    // Sem borda/parede e sem subtítulo (pedido do Arthur, 27/12/2026):
    // arena limpa, só o título.
    const lobbyBg=assetImg('cenas/lobby/fundo.webp');
    if(lobbyBg)ctx.drawImage(lobbyBg,0,0,W,H);
    else{drawFloor('#2456dd','#1d4ed8');drawLobbyDecor();}
    drawLobbyAlive(ctx);
    ctx.font='600 46px Fredoka';ctx.textAlign='center';
    ctx.save();ctx.shadowColor='rgba(10,30,90,.75)';ctx.shadowBlur=18;
    ctx.fillStyle='#fbbf24';ctx.fillText('SALA DE ESPERA',W/2,94);
    ctx.shadowBlur=0;ctx.fillStyle='rgba(10,30,90,.55)';
    ctx.fillText('SALA DE ESPERA',W/2+3,97);
    ctx.fillStyle='#fbbf24';ctx.fillText('SALA DE ESPERA',W/2,94);ctx.restore();
  }else{
    Host.mode.draw();
  }
  // projéteis
  if(!winnerScreen)for(const p of Host.projectiles){
    ctx.beginPath();ctx.arc(p.x,p.y,13,0,7);ctx.fillStyle='#ff4757';ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle='#100E24';ctx.stroke();
    ctx.fillStyle='#2ed573';ctx.fillRect(p.x-3,p.y-17,7,7);}
  // heróis (fantasmas atrás)
  if(!winnerScreen){
    const list=[...Host.entities.values()].sort((a,b)=>(a.ghost?0:1)-(b.ghost?0:1)||a.y-b.y);
    layoutLabels(list);
    for(const e of list)drawEntity(e);
    drawZombieFog();
    if(Host.mode&&Host.mode.drawTop&&Host.phase!=='lobby')Host.mode.drawTop();
    drawLuz();
  }
  // partículas
  for(const p of Host.particles){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);
    ctx.globalAlpha=1-p.t/p.life;ctx.fillStyle=p.col;
    ctx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);ctx.restore();}
  ctx.globalAlpha=1;
  // textos flutuantes
  ctx.textAlign='center';
  if(!winnerScreen)for(const f of Host.floaters){ctx.globalAlpha=1-f.t/1.25;
    ctx.font=Math.round(19*easeOutBack(f.t*4.5,2.4))+'px "Fredoka"';
    ctx.fillStyle='#100E24';ctx.fillText(f.txt,f.x+3,f.y+3);
    ctx.fillStyle=f.col;ctx.fillText(f.txt+(f.n>1?' ×'+f.n:''),f.x,f.y);}
  ctx.globalAlpha=1;
  if(!winnerScreen)drawExtras();
  if(Host.mode&&(Host.phase==='play'||Host.phase==='intro'))drawHUD();
  if(Host.phase==='intro')drawIntro();
  if(Host.banner&&!winnerScreen)drawBanner();
  ctx.restore();
}
function labelBig(){return Host.phase!=='play'||
  Host.elapsed<CONFIG.legibilidade.nomeGrandeSeg;}
function layoutLabels(list){
  // afasta etiquetas que se sobreporiam (desloca pra cima em cascata)
  const placed=[];
  for(const e of list){
    const w=labelBig()?Math.max(96,(e.name.length+3)*15+34):76,h=labelBig()?34:28;
    const vr=e.r*HERO_VR*(Host.phase==='lobby'?1.6:1);
    let x=clamp(e.x,w/2+6,W-w/2-6),
      y=e.y-vr-(labelBig()?46:34);
    if(y<64)y=e.y+vr+12; // perto do topo: etiqueta embaixo, sem cortar
    for(let guard=0;guard<8;guard++){
      const hit=placed.find(p=>Math.abs(p.x-x)<(p.w+w)/2&&Math.abs(p.y-y)<(p.h+h)/2+2);
      if(!hit)break;
      y=hit.y-(hit.h+h)/2-4;
    }
    y=clamp(y,8,H-h-8);
    e._lx=x;e._ly=y;placed.push({x,y,w,h});
  }
}
function drawEntity(e){
  const ctx=actx;
  const emergeP=e.npc&&e.emergeT>0?clamp(1-e.emergeT/1.6,0,1):1;
  if(emergeP<1){ctx.save();ctx.beginPath();
    ctx.rect(0,0,W,e.y+20);ctx.clip();
    ctx.translate(0,(1-emergeP)*58);}
  const speed=Math.hypot(e.vx,e.vy);
  const isZombie=Host.phase==='play'&&Host.mode&&Host.mode.id==='zumbi'&&e.zombie&&!e.ghost;
  const jumpY=0;
  const spdF=clamp(speed/300,0,1);
  const walkPh=Host.elapsed*10.5+e.phase;
  const bob=(e.alive&&!e.ghost?Math.abs(Math.sin(walkPh))*spdF*5.5:0)+jumpY;
  // andar gel: pousa achatando, no ar estica; parado respira de leve
  const walkSq=e.ghost?0:(.5-Math.abs(Math.sin(walkPh)))*.09*spdF+
    (spdF<.15?Math.sin(Host.elapsed*2.6+e.phase)*.02:0);
  const dashSt=e.dashT>0?.17*clamp(e.dashT/.2,0,1):0;
  const stretch=clamp(speed/3200,0,.09)+dashSt;
  const zBob=isZombie?Math.abs(Math.sin(Host.elapsed*7.5+e.phase))*4:0;
  if(e.invuln>0&&Math.floor(Host.elapsed*12)%2===0)ctx.globalAlpha=.45;
  // raio visual ~26px; na corrida o piloto é menor (Stickman) e na sala de
  // espera o boneco é bem maior (1.6x, pedido do Arthur 27/12/2026) — só
  // visual: física/colisão seguem com e.r. Etiqueta acompanha em layoutLabels.
  const vr=e.r*HERO_VR*(Host.phase==='lobby'?1.6:
    (Host.mode&&Host.mode.id==='corrida'?.66:1));
  if(!e.ghost)ctx.drawImage(glowSprite((COLORS[e.avatar.color]||'#FF4F85')+'66'),
    e.x-vr*1.5,e.y+vr*.72-vr*.62,vr*3,vr*1.24);
  if(!e.ghost)drawHero(ctx,e.avatar,e.x,
    e.y-bob-zBob+(e.squash+walkSq)*vr*.32,vr*2*(1+jumpY/260),{
    squash:clamp(e.squash+walkSq+(isZombie&&e.zJump?.16:0),-.42,.4),
    stretch,dirX:speed>8?e.vx/speed:e.face,dirY:speed>8?e.vy/speed:0,
    alpha:1,outline:true,
    tilt:clamp(e.vx/2600,-.24,.24)+(e.spinT>0?Host.elapsed*16%(Math.PI*2):0)+
      (isZombie?Math.sin(Host.elapsed*7.5+e.phase)*.14:0)});
  ctx.globalAlpha=1;
  if(isZombie){ // pele verde + braços pra frente + andar balançando
    const cy=e.y-bob-zBob,dir=e.face||1;
    const ang=e.zArmAng!=null?e.zArmAng:
      (Math.hypot(e.input.x,e.input.y)>.18?
      Math.atan2(e.input.y,e.input.x):(dir>0?0:Math.PI));
    const ux=Math.cos(ang),uy=Math.sin(ang),px=-uy,py=ux;
    // tom esverdeado no corpo (rosto e chapéu continuam reconhecíveis)
    ctx.save();ctx.globalAlpha=.58;ctx.fillStyle='#2ED573';
    ctx.beginPath();ctx.ellipse(e.x,cy+vr*.34,vr*.84,vr*.66,0,0,7);ctx.fill();
    ctx.globalAlpha=.34;
    ctx.beginPath();ctx.arc(e.x-vr*.52,cy-vr*.08,vr*.24,0,7);
    ctx.arc(e.x+vr*.52,cy-vr*.08,vr*.24,0,7);ctx.fill();
    ctx.restore();
    // braços ilustrados de cima alcançando pra frente (reserva em traço)
    const bracosImg=typeof assetImg==='function'&&
      assetImg('cenas/zumbi/objetos/bracos-zumbi.png');
    if(bracosImg){
      const esc=e.zJump?.82:(e.zAirT>0?1.18:1);
      const bw2=110*esc;
      ctx.save();ctx.translate(e.x,cy);
      ctx.rotate(ang+Math.sin(Host.elapsed*7.5+e.phase)*.06);
      ctx.drawImage(bracosImg,-bw2/2,-bw2/2,bw2,bw2);
      ctx.restore();}
    const reach=e.zJump?vr*.72:(e.zAirT>0?vr*1.28:vr*1.08);
    for(const side of(bracosImg?[]:[-1,1])){
      const sway=Math.sin(Host.elapsed*7.5+e.phase+(side>0?Math.PI:0))*7;
      const sx=e.x+px*side*vr*.52,sy=cy+vr*.12+py*side*vr*.52;
      const hx=e.x+ux*reach+px*side*vr*.42;
      const hy=cy+uy*reach+py*side*vr*.42+sway*.45;
      ctx.lineCap='round';
      ctx.strokeStyle='#100E24';ctx.lineWidth=15;
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(hx,hy);ctx.stroke();
      ctx.strokeStyle='#35C759';ctx.lineWidth=10;
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(hx,hy);ctx.stroke();
      ctx.beginPath();ctx.arc(hx,hy,10,0,7);
      ctx.fillStyle='#35C759';ctx.fill();
      ctx.lineWidth=3.5;ctx.strokeStyle='#100E24';ctx.stroke();
      ctx.lineWidth=3;ctx.beginPath();
      for(const f of[-1,0,1]){ctx.moveTo(hx,hy);
        ctx.lineTo(hx+ux*13+px*f*7,hy+uy*13+py*f*7);}
      ctx.stroke();}
    // aviso do salto: anel encolhendo + seta da direção
    if(e.zJump){
      const p=clamp(e.zJump.t/CONFIG.zumbi.saltoAviso,0,1);
      ctx.save();
      ctx.beginPath();ctx.arc(e.x,e.y,vr+16+p*30,0,7);
      ctx.strokeStyle='rgba(255,90,90,.95)';ctx.lineWidth=6;
      ctx.setLineDash([12,9]);ctx.lineDashOffset=Host.elapsed*70;ctx.stroke();
      ctx.setLineDash([]);
      const ax=e.x+e.zJump.dx*(vr+42),ay=e.y+e.zJump.dy*(vr+42);
      const qx=-e.zJump.dy,qy=e.zJump.dx;
      ctx.beginPath();ctx.moveTo(ax+e.zJump.dx*20,ay+e.zJump.dy*20);
      ctx.lineTo(ax-e.zJump.dx*10+qx*13,ay-e.zJump.dy*10+qy*13);
      ctx.lineTo(ax-e.zJump.dx*10-qx*13,ay-e.zJump.dy*10-qy*13);
      ctx.closePath();ctx.fillStyle='#FF5A5A';ctx.fill();
      ctx.lineWidth=3;ctx.strokeStyle='#100E24';ctx.stroke();
      ctx.restore();}
  }
  if(Host.mode&&Host.mode.id==='galinhas'&&e.carry&&e.carry.length&&!e.ghost){
    const slots=[[-30,-60],[30,-64],[0,-92]];
    e.carry.forEach((ch,i)=>{
      const sl=slots[Math.min(i,2)];
      drawChicken(ctx,e.x+sl[0],e.y-bob+sl[1],.9,e.face,ch.gold,
        Host.elapsed,{peckT:1,moving:speed>40,
          runPh:Host.elapsed*11+i*2.1,phase:ch.phase});});}
  if(e.ghost){ // fantasma clássico na cor do jogador + chapéu dele (sem rosto/corpo)
    const gy=e.y+Math.sin(Host.elapsed*3.2+e.phase)*6; // flutua
    const col=COLORS[e.avatar.color]||'#FF4F85';
    ctx.save();
    const gPulse=Math.sin(Host.elapsed*3.2+e.phase)*.055+e.squash*.55;
    ctx.translate(e.x,gy);ctx.scale(1+gPulse,1-gPulse*.85);
    ctx.translate(-e.x,-gy);
    // sombra no chão
    ctx.fillStyle='rgba(10,0,25,.30)';
    ctx.beginPath();ctx.ellipse(e.x,e.y+vr*1.15,vr*.8,vr*.24,0,0,7);ctx.fill();
    // corpo de fantasma: cabeça redonda, laterais retas, barra ondulada
    ctx.globalAlpha=.82;
    ctx.beginPath();
    ctx.arc(e.x,gy-vr*.28,vr*.92,Math.PI,0);
    ctx.lineTo(e.x+vr*.92,gy+vr*.72);
    for(let i=0;i<4;i++){const wx=e.x+vr*.92-(i+.5)*vr*.46;
      ctx.quadraticCurveTo(wx,gy+vr*1.04,wx-vr*.23,gy+vr*.72);}
    ctx.closePath();
    const fg=ctx.createLinearGradient(e.x-vr,gy-vr*1.2,e.x+vr,gy+vr);
    fg.addColorStop(0,shade(col,42));fg.addColorStop(1,shade(col,-26));
    ctx.fillStyle=fg;ctx.fill();
    ctx.globalAlpha=.35;ctx.fillStyle='#FFFFFF';
    ctx.beginPath();ctx.ellipse(e.x-vr*.34,gy-vr*.62,vr*.34,vr*.2,-.5,0,7);ctx.fill();
    ctx.globalAlpha=1;ctx.lineWidth=4;ctx.strokeStyle='rgba(16,14,36,.55)';
    ctx.beginPath();
    ctx.arc(e.x,gy-vr*.28,vr*.92,Math.PI,0);
    ctx.lineTo(e.x+vr*.92,gy+vr*.72);
    for(let i=0;i<4;i++){const wx=e.x+vr*.92-(i+.5)*vr*.46;
      ctx.quadraticCurveTo(wx,gy+vr*1.04,wx-vr*.23,gy+vr*.72);}
    ctx.closePath();ctx.stroke();
    // olhinhos e boquinha de fantasma
    ctx.fillStyle='#100E24';
    ctx.beginPath();ctx.ellipse(e.x-vr*.32,gy-vr*.3,vr*.11,vr*.17,0,0,7);
    ctx.ellipse(e.x+vr*.32,gy-vr*.3,vr*.11,vr*.17,0,0,7);ctx.fill();
    ctx.beginPath();ctx.ellipse(e.x,gy+vr*.08,vr*.13,vr*.18,0,0,7);ctx.fill();
    // bochechas
    ctx.globalAlpha=.45;ctx.fillStyle='#FF9FB6';
    ctx.beginPath();ctx.ellipse(e.x-vr*.56,gy-vr*.02,vr*.16,vr*.1,0,0,7);
    ctx.ellipse(e.x+vr*.56,gy-vr*.02,vr*.16,vr*.1,0,0,7);ctx.fill();
    ctx.globalAlpha=1;
    // chapéu da pessoa por cima
    const hs=hatSrc(e.avatar),hi=hs&&loadImg(hs);
    if(hi&&hi.complete&&hi.naturalWidth){
      const hw=vr*2.3*hatSize(e.avatar),hh=hw*(hi.naturalHeight/hi.naturalWidth||1);
      drawSmooth(ctx,hi,hs,e.x-hw/2,gy-vr*1.2-hh*.55-hatAlt(e.avatar)*vr*2,hw,hh);}
    ctx.restore();ctx.globalAlpha=1;}
  // escudo de nascimento: bolha translúcida (tanque)
  if(e.spawnShieldT>0&&!e.ghost&&Host.phase==='play'){
    ctx.save();ctx.globalAlpha=.5+Math.sin(Host.elapsed*6+e.phase)*.12;
    ctx.beginPath();ctx.arc(e.x,e.y-bob,vr+15,0,7);
    ctx.fillStyle='rgba(120,220,255,.16)';ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle='rgba(160,235,255,.9)';ctx.stroke();
    ctx.beginPath();ctx.arc(e.x-vr*.38,e.y-bob-vr*.45,vr*.3,Math.PI*.9,Math.PI*1.5);
    ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=5;ctx.stroke();
    ctx.restore();ctx.globalAlpha=1;}
  // etiqueta: nome grande no começo; depois número+símbolo na cor do jogador
  const big=labelBig();
  const col=COLORS[e.avatar.color]||'#FF4F85';
  const lx=e._lx!=null?e._lx:e.x,ly=e._ly!=null?e._ly:e.y-vr-38;
  ctx.textAlign='center';
  if(big){
    ctx.font='800 23px Nunito';
    const label=e.npc?'🧟 '+e.name:(e.num?e.num+' ':'')+e.name;
    /* nome: so texto com sombra solida embaixo, sem fundo (31/12) */
    ctx.fillStyle='#100E24';ctx.fillText(label,lx,ly+27);
    ctx.fillStyle=e.isHost?'#FFCA45':'#FFFFFF';
    ctx.fillText(label,lx,ly+24);
  }else{
    const label=e.npc?'🧟':(e.num||'?')+' '+(e.symbol||'★');
    ctx.font='800 20px Nunito';
    ctx.fillStyle='#100E24';ctx.fillText(label,lx,ly+23);
    ctx.fillStyle='#FFFFFF';ctx.fillText(label,lx,ly+20);
  }
  // vidas: corações grandes abaixo do herói, longe da etiqueta
  if(Host.phase==='play'&&!e.ghost&&e.lives!=null&&
     Host.mode&&Host.mode.id==='tanque'){
    ctx.font='24px Nunito';ctx.textAlign='center';
    const hearts='♥'.repeat(Math.max(0,Math.min(4,e.lives)));
    ctx.fillStyle='rgba(13,10,36,.75)';
    const hw=ctx.measureText(hearts).width;
    ctx.beginPath();ctx.roundRect(e.x-hw/2-8,e.y+vr+4,hw+16,29,9);ctx.fill();
    ctx.fillStyle='#ff5d73';ctx.fillText(hearts,e.x,e.y+vr+26);
  }
  if(e.bomb){ // bomba na cabeça
    const bx=e.x+22,by=e.y-vr-42+Math.sin(Host.elapsed*10)*3;
    const bp=1+Math.sin(Host.elapsed*11)*.13;
    const bombaImg=typeof assetImg==='function'&&
      assetImg('cenas/bomba/objetos/bomba.png');
    if(bombaImg)ctx.drawImage(bombaImg,bx-19*bp,by-19/bp,38*bp,38/bp);
    else{
    ctx.beginPath();ctx.ellipse(bx,by,17*bp,17/bp,0,0,7);
    ctx.fillStyle='#100E24';ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='#ff4757';ctx.stroke();
    ctx.strokeStyle='#FFCA45';ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(bx+6,by-15);ctx.quadraticCurveTo(bx+16,by-26,bx+22,by-20);ctx.stroke();
    ctx.fillStyle=Math.floor(Host.elapsed*8)%2?'#FFCA45':'#FF9F45';
    ctx.beginPath();ctx.arc(bx+23,by-20,5+Math.random()*3,0,7);ctx.fill();}
    ctx.beginPath();ctx.arc(e.x,e.y,38+Math.sin(Host.elapsed*8)*5,0,7);
    ctx.strokeStyle='rgba(255,71,87,.75)';ctx.lineWidth=4;ctx.stroke();}
  if(e.emote){const ey=e.y-vr-64-Math.sin(Math.min(1,e.emote.t*3)*Math.PI)*8;
    const ep=easeOutBack(e.emote.t*3.2,2.6);
    ctx.save();ctx.translate(e.x,ey);ctx.scale(ep,ep);ctx.translate(-e.x,-ey);
    ctx.font='16px "Fredoka"';ctx.textAlign='center';
    const tw2=ctx.measureText(e.emote.txt).width;
    ctx.fillStyle='#FFFFFF';ctx.fillRect(e.x-tw2/2-10,ey-24,tw2+20,34);
    ctx.strokeStyle='#100E24';ctx.lineWidth=4;ctx.strokeRect(e.x-tw2/2-10,ey-24,tw2+20,34);
    ctx.beginPath();ctx.moveTo(e.x-7,ey+10);ctx.lineTo(e.x+7,ey+10);ctx.lineTo(e.x,ey+22);
    ctx.closePath();ctx.fillStyle='#FFFFFF';ctx.fill();ctx.stroke();
    ctx.fillStyle='#100E24';ctx.fillText(e.emote.txt,e.x,ey);ctx.restore();}
  if(e.item){ctx.font='17px "Fredoka"';ctx.textAlign='center';
    ctx.fillStyle='#100E24';ctx.fillText(e.item.toUpperCase()+'!',e.x+2,e.y+e.r+24);
    ctx.fillStyle='#FFCA45';ctx.fillText(e.item.toUpperCase()+'!',e.x,e.y+e.r+22);}
  if(emergeP<1)ctx.restore();
}
function drawHUD(){
  /* Moldura nova (Arthur, 30/12/2026): nome, tempo, vivos e líder
     moram na barra preta acima da arena (updateMoldura) — nenhuma
     faixa cobre o jogo. Aqui só o aviso de evento, pequeno no canto. */
  const ctx=actx;
  if(Host.event){ctx.textAlign='left';ctx.font='800 20px Nunito';
    ctx.fillStyle='rgba(0,0,0,.72)';
    const et='EVENTO: '+({gelo:'CHÃO DE GELO',vento:'VENTANIA',apagao:'APAGÃO'})[Host.event.kind]+
      ' '+Math.ceil(Host.event.t)+'s';
    ctx.beginPath();ctx.roundRect(16,12,ctx.measureText(et).width+22,32,10);ctx.fill();
    ctx.fillStyle='#86efac';ctx.fillText(et,27,35);}
}
function drawIntro(){
  const ctx=actx,m=Host.mode;
  ctx.fillStyle='rgba(23,58,140,.5)';ctx.fillRect(0,0,W,H);
  const p=1-Math.max(0,Host.introT-2.9)/.5; // entrada do cartão
  const scale=.72+.28*easeOutBack(p,1.7);
  // descrição sempre dentro da caixa: normaliza \n literal e quebra por palavra
  const wrap=(txt,maxW)=>{const out=[];
    String(txt||'').replace(/\\n/g,'\n').split('\n').forEach(par=>{
      let cur='';par.split(/\s+/).filter(Boolean).forEach(w=>{
        const t=cur?cur+' '+w:w;
        if(actx.measureText(t).width>maxW&&cur){out.push(cur);cur=w;}else cur=t;});
      if(cur)out.push(cur);});
    return out.length?out:[''];};
  actx.font='800 29px Nunito';
  let linhas=wrap(m.desc,796),descFs=29;
  while(linhas.length>3&&descFs>21){descFs-=2;actx.font='800 '+descFs+'px Nunito';
    linhas=wrap(m.desc,796);}
  actx.font='800 25px Nunito';
  const ctrlLinhas=wrap(m.controls||'Joystick anda • botão = ombrada • emotes no celular!',796);
  const cardH=326+linhas.length*(descFs+9)+(ctrlLinhas.length-1)*32;
  ctx.save();ctx.translate(W/2,H/2);ctx.scale(scale,scale);
  ctx.fillStyle='rgba(10,30,90,.45)';ctx.beginPath();
  ctx.roundRect(-428,-cardH/2+12,872,cardH,28);ctx.fill();
  ctx.fillStyle='#FFFFFF';ctx.beginPath();
  ctx.roundRect(-440,-cardH/2,872,cardH,28);ctx.fill();
  ctx.strokeStyle='#fbbf24';ctx.lineWidth=6;ctx.stroke();
  ctx.textAlign='center';
  let y=-cardH/2+52;
  ctx.font='800 20px Nunito';ctx.fillStyle='#0284c7';
  ctx.fillText('JOGO '+(Host.qi+1)+' DE '+Host.queue.length,0,y);y+=62;
  let nameFs=58;ctx.font='600 '+nameFs+'px Fredoka';
  while(ctx.measureText(m.name).width>796&&nameFs>30){nameFs-=4;
    ctx.font='600 '+nameFs+'px Fredoka';}
  ctx.fillStyle='#173a5e';ctx.fillText(m.name,0,y);y+=52;
  ctx.font='800 '+descFs+'px Nunito';ctx.fillStyle='#334155';
  linhas.forEach(line=>{ctx.fillText(line,0,y);y+=descFs+9;});
  y+=8;
  ctx.font='800 25px Nunito';ctx.fillStyle='#0284c7';
  ctrlLinhas.forEach(line=>{ctx.fillText(line,0,y);y+=32;});y+=14;
  // quem vai jogar: número + nome na cor de cada um (máx 4, uma fileira)
  const roster=participants();
  ctx.font='800 24px Nunito';
  roster.forEach((e,i)=>{
    const rx=(i-(roster.length-1)/2)*212;
    const label=(e.num?e.num+' ':'')+e.name;
    ctx.fillStyle=COLORS[e.avatar.color]||'#FF4F85';
    ctx.beginPath();
    ctx.arc(rx-ctx.measureText(label).width/2-16,y-8,9,0,7);ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='#100E24';ctx.stroke();
    ctx.fillStyle='#173a5e';ctx.fillText(label,rx,y);
  });
  y+=78;
  const n=Math.ceil(Host.introT);
  if(Host.introT>3.05){ctx.font='600 26px Fredoka';ctx.fillStyle='#d97706';
    ctx.fillText('PREPAREM-SE…',0,y);}
  else{const frac=Host.introT-Math.floor(Host.introT);
    const pop=1+.6*easeOutBack(clamp((frac-.68)/.32,0,1),2.8);
    ctx.save();ctx.translate(0,y-30);ctx.scale(pop,pop);
    ctx.font='700 72px Fredoka';ctx.fillStyle='rgba(10,30,90,.35)';ctx.fillText(n+'',5,24);
    ctx.fillStyle='#f59e0b';ctx.fillText(n+'',0,19);ctx.restore();}
  ctx.restore();
}
function drawBanner(){
  // faixa no topo (abaixo do HUD), nunca sobre o centro da arena
  const ctx=actx,b=Host.banner,dur=CONFIG.legibilidade.bannerSeg;
  const p=clamp(b.t/.22,0,1),slide=(1-easeOutBack(p,1.6))*-52;
  ctx.save();ctx.translate(W/2,66);ctx.scale(1,Math.max(.4,easeOutBack(p,1.6)));
  ctx.translate(-W/2,-66);ctx.translate(0,slide);
  ctx.globalAlpha=b.t>dur-.35?clamp((dur-b.t)/.35,0,1):1;
  ctx.textAlign='center';ctx.font='600 34px Fredoka';
  const tw=Math.max(ctx.measureText(b.txt).width,
    b.sub?ctx.measureText(b.sub).width*.72:0)+56;
  const bw=Math.min(W-120,Math.max(340,tw)),bx=W/2-bw/2,
    by=66,bh=b.sub?74:52;
  ctx.fillStyle='rgba(23,58,140,.93)';
  ctx.beginPath();ctx.roundRect(bx,by,bw,bh,16);ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle=b.col;ctx.stroke();
  ctx.fillStyle=b.col;ctx.fillText(b.txt,W/2,by+38);
  if(b.sub){ctx.font='700 21px Nunito';ctx.fillStyle='#FFFFFF';
    ctx.fillText(b.sub,W/2,by+64);}
  ctx.restore();ctx.globalAlpha=1;
}

/* ===== Pré-aquecimento em idle (anti tela preta, 26/12/2026) =====
   O trabalho pesado das telas (EPX dos ícones gel, ícones de forma,
   thumbs do grid) é feito aos poucos enquanto a pessoa está no menu,
   um item por fatia de tempo ocioso — nunca no toque de abrir a tela.
   Se ela tocar antes de terminar, o cache parcial já ajuda e o resto
   constrói preguiçoso por aba. */
(function prewarm(){
  const tarefas=[];
  FACES.forEach(f=>{if(f.src)tarefas.push(()=>gelIcon(f.src));});
  HATS.forEach(h=>{if(h.src)tarefas.push(()=>gelIcon(h.src));});
  SHAPES.forEach(sh=>tarefas.push(()=>
    heroCanvas({...Me.avatar,shape:sh,hat:'nenhum',hatSrc:undefined},40)));
  tarefas.push(()=>drawPickThumbs());
  let i=0;
  const passo=deadline=>{
    while(i<tarefas.length&&(!deadline||deadline.timeRemaining()>6)){
      try{tarefas[i++]();}catch(e){i++;}
      if(!deadline)break; // sem idle callback: um por vez
    }
    if(i<tarefas.length)agenda();
  };
  const agenda=()=>{
    if(window.requestIdleCallback)requestIdleCallback(passo,{timeout:1200});
    else setTimeout(()=>passo(null),90);
  };
  setTimeout(agenda,700); // menu pinta e a música começa primeiro
})();

/* ================= BOOT ================= */
buildPick();
(function(){
  const q=new URLSearchParams(location.search);
  const sala=q.get('sala');
  if(sala)openJoin(sala.toUpperCase());
  else show('scr-menu');
})();

