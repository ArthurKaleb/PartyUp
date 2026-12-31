'use strict';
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

