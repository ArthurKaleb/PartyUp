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
const COLORS={red:'#ff4757',blue:'#3d7bff',yellow:'#FFCA45',green:'#2ed573',purple:'#7757F5',pink:'#FF4F85',cyan:'#42DDB0',orange:'#FF9F45',lime:'#8ee63a',coral:'#ff8a5c',sky:'#35c4ff',grape:'#b04dff'};
const COLOR_IDS=Object.keys(COLORS);
const SHAPES=['square','circle','triangle','prism','capsule'];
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
function randomAvatar(){const f=pick(FACES),h=pick(HATS);
  return {shape:pick(SHAPES),color:pick(COLOR_IDS),face:f.id,faceSrc:f.src,hat:h.id,hatSrc:h.src||undefined,
    hatSize:HAT_SIZE_DEF,hatAlt:0};}

/* ===== Herói refinado (pedido do Luciano, 26/12/2026): sem estilo
   pixelado, bordas levemente arredondadas, gradiente/gloss premium.
   Rostos e chapéus continuam as imagens dele, só com acabamento suave. */
function shade(hex,amt){const n=parseInt(hex.slice(1),16);
  const r=clamp((n>>16)+amt,0,255),g=clamp((n>>8&255)+amt,0,255),b=clamp((n&255)+amt,0,255);
  return '#'+((r<<16)|(g<<8)|b).toString(16).padStart(6,'0');}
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
function sharpenPass(d,w,h){
  const src=new Uint8ClampedArray(d),k=.42;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    const up=(Math.max(0,y-1)*w+x)*4,dn=(Math.min(h-1,y+1)*w+x)*4;
    const lf=(y*w+Math.max(0,x-1))*4,rt=(y*w+Math.min(w-1,x+1))*4;
    for(let ch=0;ch<4;ch++)
      d[i+ch]=src[i+ch]*(1+4*k)-k*(src[up+ch]+src[dn+ch]+src[lf+ch]+src[rt+ch]);
    // alfa endurecido: contorno firme, sem vazar borrado
    d[i+3]=clamp((d[i+3]-90)*255/75,0,255);
    if(d[i+3]>8){ // contraste/saturação firmes só onde há desenho
      const avg=(d[i]+d[i+1]+d[i+2])/3;
      for(let ch=0;ch<3;ch++){
        let v=avg+(d[i+ch]-avg)*1.07;
        d[i+ch]=clamp((v-128)*1.06+128,0,255);}}}}
function smoothImg(img,src,w,h){
  const target=Math.max(w,h);
  const bucket=target<=72?96:target<=150?192:target<=300?384:512;
  const key=src+'@'+bucket;
  if(smoothCache[key])return smoothCache[key];
  let cw=img.naturalWidth,ch=img.naturalHeight;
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
const HERO_SPRITE={};
function heroSprite(av,o){
  const fsr=faceSrc(av),hs=hatSrc(av);
  const fi=loadImg(fsr),hi=hs&&loadImg(hs);
  if(!fi||!fi.complete||!fi.naturalWidth)return null;
  if(hs&&(!hi||!hi.complete||!hi.naturalWidth))return null;
  const key=[av.shape,av.color,fsr,hs||'',hatSize(av),hatAlt(av),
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
      const sq=o.squash||0,stretch=clamp((o.speed||0)/900,0,.22);
      ctx.scale(1+sq+stretch*.4,1-sq-stretch*.25);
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
  const sq=o.squash||0, stretch=clamp((o.speed||0)/900,0,.22);
  ctx.scale(1+sq+stretch*.4,1-sq-stretch*.25);
  if(o.tilt)ctx.rotate(o.tilt);
  // sombra macia
  if(!o.noShadow){ctx.save();ctx.translate(0,r*.98);ctx.scale(1,.3);
    const sg=ctx.createRadialGradient(0,0,r*.1,0,0,r*1.02);
    sg.addColorStop(0,'rgba(10,0,25,.42)');sg.addColorStop(1,'rgba(10,0,25,0)');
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
  if(fi&&fi.complete&&fi.naturalWidth){const fs=size*.86;
    drawSmooth(ctx,fi,fsr,-fs/2,-fs/2+size*.04,fs,fs);}
  const hs=hatSrc(av),hi=hs&&loadImg(hs);
  if(hi&&hi.complete&&hi.naturalWidth){const hw=size*1.24*hatSize(av),hh=hw*(hi.naturalHeight/hi.naturalWidth||1);
    drawSmooth(ctx,hi,hs,-hw/2,-r-hh*.62-hatAlt(av)*size,hw,hh);}
  ctx.restore();
}
function heroCanvas(av,size){const c=document.createElement('canvas');c.width=c.height=size*4;
  const x=c.getContext('2d');x.scale(2,2);
  drawHero(x,av,size,size*1.08,size*1.15,{noShadow:true});return c;}

/* ================= SOM (sintetizado, grave e satisfatório) ================= */
const Sound={ctx:null,on:true,musicTimer:0,step:0,
  init(){if(this.ctx)return;try{this.ctx=new(window.AudioContext||window.webkitAudioContext)();
    this.master=this.ctx.createGain();this.master.gain.value=.5;this.master.connect(this.ctx.destination);}catch(e){}},
  resume(){this.init();if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume();},
  tone(f0,f1,dur,type,vol,when){if(!this.ctx||!this.on)return;const t=this.ctx.currentTime+(when||0);
    const o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(f0,t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    g.gain.setValueAtTime(vol||.3,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+.02);},
  noise(dur,vol,freq,when){if(!this.ctx||!this.on)return;const t=this.ctx.currentTime+(when||0);
    const n=Math.floor(this.ctx.sampleRate*dur),buf=this.ctx.createBuffer(1,n,this.ctx.sampleRate);
    const d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    const s=this.ctx.createBufferSource();s.buffer=buf;
    const f=this.ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=freq||900;
    const g=this.ctx.createGain();g.gain.value=vol||.3;
    s.connect(f);f.connect(g);g.connect(this.master);s.start(t);},
  thump(v){this.tone(150,45,.16,'sine',clamp(v||.35,0,.6));this.noise(.07,.12,500);},
  pop(){this.tone(320,90,.12,'triangle',.3);},
  dash(){this.noise(.18,.16,1600);this.tone(220,520,.16,'sawtooth',.06);},
  boing(){this.tone(180,420,.22,'square',.1);},
  coin(){this.tone(660,660,.07,'square',.12);this.tone(990,990,.14,'square',.12,.07);},
  splat(){this.noise(.2,.35,700);this.tone(200,60,.2,'sine',.3);},
  explosion(){this.noise(.7,.6,420);this.tone(120,28,.7,'sine',.6);},
  whistle(){this.tone(2100,2400,.16,'square',.07);this.tone(2100,2400,.22,'square',.07,.2);},
  beep(hi){this.tone(hi?1180:760,hi?1180:760,.09,'square',.14);},
  goal(){[523,659,784,1046].forEach((f,i)=>this.tone(f,f,.22,'square',.14,i*.11));this.noise(.8,.12,2400,.1);},
  cheer(){this.noise(1.1,.16,2600);[392,523,659,784].forEach((f,i)=>this.tone(f,f,.3,'triangle',.16,i*.13));},
  fall(){this.tone(700,90,.55,'sawtooth',.1);},
  horn(){this.tone(370,370,.28,'square',.2);this.tone(466,466,.28,'square',.16);},
  emote(i){const base=[520,740,300,880][i||0];this.tone(base,base*1.5,.13,'triangle',.16);},
  fanfare(){[392,523,659,784,1046].forEach((f,i)=>this.tone(f,f,.34,'square',.13,i*.14));
    this.noise(1.4,.14,2800,.2);},
  startMusic(){if(this.musicTimer||!this.ctx)return;
    const bass=[110,0,110,0,131,0,98,0,110,0,110,0,165,0,147,131,
                98,0,98,0,123,0,87,0,110,0,131,0,147,165,196,147];
    const arp=[440,0,523,659,0,523,440,0,392,0,494,587,0,494,392,0];
    this.musicTimer=setInterval(()=>{if(!this.on)return;const s=this.step++%32;
      if(bass[s])this.tone(bass[s],bass[s],.17,'triangle',.16);
      if(s%4===2)this.noise(.04,.045,6000);
      if(s%8===4)this.noise(.09,.07,1800); // palmas
      if(s%8===0)this.tone(55,40,.2,'sine',.28);
      const a=arp[s%16];if(a&&s>=16)this.tone(a,a,.12,'square',.035);},205);},
  stopMusic(){clearInterval(this.musicTimer);this.musicTimer=0;}
};
document.addEventListener('pointerdown',()=>Sound.resume(),{passive:true});

/* ================= FUNDO =================
   Tela inicial: festa de dia, clara e vibrante (céu, raios de sol girando,
   nuvens pixel, colinas, balões e confete). Nas outras telas volta o roxo
   escuro de balada, pra arena e textos continuarem legíveis. A troca é
   suave, com crossfade. */
(function(){const c=$('#bgfx'),x=c.getContext('2d');let W,H,parts=[],mix=1,lastT=0;
  const cols=['#FF4F85','#42DDB0','#FFCA45','#FF9F45','#7757F5','#FFFFFF'];
  function rs(){W=c.width=innerWidth;H=c.height=innerHeight;}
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


  function facetas(cores,alpha,t){
    // losangos em dois tons de azul (referência do Luciano), deslizando
    // em animação infinita: o padrão se repete a cada dw/dh, sem emenda
    const dw=96,dh=156;
    const ox=((t||0)*0.028)%dw, oy=((t||0)*0.016)%dh;
    for(let row=-3;row*dh/2<H+dh*2;row++){
      for(let col=-3;col*dw<W+dw*3;col++){
        const cy=row*dh/2+oy,cx=col*dw+(row%2?dw/2:0)+ox;
        const pulso=0.92+0.08*Math.sin((t||0)/1100+(row+col)*0.55);
        x.globalAlpha=alpha*pulso;
        x.fillStyle=cores[Math.abs(row)%2];
        x.beginPath();
        x.moveTo(cx,cy-dh/2);
        x.lineTo(cx+dw/2,cy);
        x.lineTo(cx,cy+dh/2);
        x.lineTo(cx-dw/2,cy);
        x.closePath();x.fill();
      }
    }
    x.globalAlpha=1;
    const vg=x.createLinearGradient(0,0,0,H);
    vg.addColorStop(0,'rgba(119,87,245,.14)');vg.addColorStop(1,'rgba(5,2,20,.55)');
    x.fillStyle=vg;x.fillRect(0,0,W,H);
  }
  function fundoEscuro(t){
    const g=x.createLinearGradient(0,0,W,H);
    g.addColorStop(0,'#241B52');g.addColorStop(.55,'#171233');g.addColorStop(1,'#0D0A24');
    x.fillStyle=g;x.fillRect(0,0,W,H);
    facetas(['#241B52','#1B1740'],1,t);
    const glow=x.createRadialGradient(W/2,H*.3,10,W/2,H*.3,Math.min(W,H)*.85);
    glow.addColorStop(0,'rgba(255,79,133,.20)');glow.addColorStop(.5,'rgba(119,87,245,.14)');
    glow.addColorStop(1,'rgba(119,87,245,0)');
    x.fillStyle=glow;x.fillRect(0,0,W,H);
    // sem confetes/partículas caindo no fundo (pedido do Luciano)
  }
  function nuvem(cx,cy,s){
    x.fillStyle='rgba(125,211,252,.55)';
    x.fillRect(cx-58*s,cy+16*s,128*s,20*s);
    x.fillStyle='rgba(255,255,255,.95)';
    x.fillRect(cx-64*s,cy,132*s,26*s);
    x.fillRect(cx-42*s,cy-20*s,62*s,24*s);
    x.fillRect(cx+2*s,cy-30*s,52*s,34*s);
    x.fillRect(cx-70*s,cy+8*s,18*s,16*s);
    x.fillRect(cx+58*s,cy+8*s,18*s,16*s);
  }
  function colina(base,amp,col,ph){
    x.fillStyle=col;x.beginPath();x.moveTo(0,H);
    for(let px=0;px<=W;px+=24)
      x.lineTo(px,H-base+Math.sin(px/290+ph)*amp+Math.sin(px/97+ph*2)*amp*.28);
    x.lineTo(W,H);x.closePath();x.fill();
  }
  function fundoClaro(t){
    // tela inicial: só o padrão de losangos escuros animado
    // (sem balões, sem mar, sem confete — pedido do Luciano)
    const g=x.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#2A1E63');g.addColorStop(.55,'#1B1740');g.addColorStop(1,'#0D0A24');
    x.fillStyle=g;x.fillRect(0,0,W,H);
    facetas(['#2A2060','#1E1848'],1,t);
    // só os losangos animados: sem glow atrás da logo e sem
    // confetes/partículas no fundo da inicial (pedido do Luciano)
  }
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
  return {shape:SHAPES.includes(raw.shape)?raw.shape:'square',
    color:COLORS[raw.color]?raw.color:'pink',
    face:face?face.id:FACES[0].id,faceSrc:face?face.src:FACES[0].src,
    hat:hat?hat.id:'nenhum',hatSrc:hat&&hat.src?hat.src:undefined,
    hatSize:hatSize(raw),hatAlt:hatAlt(raw)};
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
  const HINTS={forma:'Escolha o formato do corpo do seu herói',
    cor:'Escolha a cor do corpo',rosto:'Escolha o rosto (das suas imagens)',
    chapeu:'Escolha um chapéu — ou ∅ pra ir sem chapéu'};
  let active=box.dataset.tab||'forma';
  if(!TABS.some(t=>t[0]===active))active='forma';
  const bar=document.createElement('div');bar.className='custom-tabs';
  bar.setAttribute('role','tablist');box.appendChild(bar);
  const panels={};
  TABS.forEach(([id,label])=>{
    const t=document.createElement('button');t.type='button';t.className='custom-tab';
    t.textContent=label;t.dataset.tab=id;t.setAttribute('role','tab');
    t.onclick=()=>{active=id;box.dataset.tab=id;Sound.pop();paint();};
    bar.appendChild(t);
    const p=document.createElement('div');p.className='custom-panel';p.dataset.panel=id;
    const h=document.createElement('p');h.className='custom-hint';h.textContent=HINTS[id];
    p.appendChild(h);box.appendChild(p);panels[id]=p;
  });
  const paint=()=>{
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
      b.setAttribute('aria-label',label+' '+it.id);render(b,it);
      if(get()===it.id)b.classList.add('sel');
      b.onclick=()=>{set(it);row.querySelectorAll('.pick').forEach(x=>x.classList.remove('sel'));
        b.classList.add('sel');Sound.pop();redrawShapes();onChange&&onChange();};
      row.appendChild(b);});
    return row;
  };
  shapeRow=mk('forma','FORMATO',SHAPES.map(id=>({id})),(b,it)=>{
    const c=heroCanvas({...Me.avatar,shape:it.id,hat:'nenhum',hatSrc:undefined},40);
    c.style.width=c.style.height='46px';b.appendChild(c);},
    ()=>Me.avatar.shape,it=>Me.avatar.shape=it.id);
  mk('cor','COR',COLOR_IDS.map(id=>({id})),(b,it)=>{const s=document.createElement('span');
    s.className='sw';s.style.background=COLORS[it.id];b.appendChild(s);},
    ()=>Me.avatar.color,it=>Me.avatar.color=it.id);
  mk('rosto','ROSTO',FACES,(b,it)=>{const i=document.createElement('img');
    i.src=it.src;i.alt='';i.loading='lazy';b.appendChild(i);},
    ()=>Me.avatar.face,it=>{Me.avatar.face=it.id;Me.avatar.faceSrc=it.src;});
  let refreshHatAdj=()=>{};
  mk('chapeu','CHAPÉU',HATS,(b,it)=>{if(it.src){const i=document.createElement('img');
      i.src=it.src;i.alt='';i.loading='lazy';b.appendChild(i);}
    else b.innerHTML='<span class="none-x">∅</span>';},
    ()=>Me.avatar.hat,it=>{Me.avatar.hat=it.id;Me.avatar.hatSrc=it.src||undefined;refreshHatAdj();});
  /* Barras de ajuste do chapéu: altura (sobe/desce) e tamanho.
     Prévia atualiza ao vivo (animatePreview lê Me.avatar); salva na skin. */
  const adj=document.createElement('div');adj.className='hat-adj';
  const mkBar=(label,min,max,step,get,set)=>{
    const row=document.createElement('label');row.className='hat-bar';
    const lab=document.createElement('span');lab.textContent=label;row.appendChild(lab);
    const inp=document.createElement('input');inp.type='range';
    inp.min=min;inp.max=max;inp.step=step;inp.value=get();
    inp.setAttribute('aria-label',label);
    inp.oninput=()=>{set(Number(inp.value));onChange&&onChange();};
    row.appendChild(inp);adj.appendChild(row);return inp;};
  const barAlt=mkBar('ALTURA DO CHAPÉU',-15,15,1,
    ()=>Math.round(hatAlt(Me.avatar)*100),v=>Me.avatar.hatAlt=v/100);
  const barTam=mkBar('TAMANHO DO CHAPÉU',50,115,1,
    ()=>Math.round(hatSize(Me.avatar)*100),v=>Me.avatar.hatSize=v/100);
  const reset=document.createElement('button');reset.type='button';
  reset.className='hat-reset';reset.textContent='VOLTAR AO PADRÃO';
  reset.onclick=()=>{Me.avatar.hatSize=HAT_SIZE_DEF;Me.avatar.hatAlt=0;
    refreshHatAdj();Sound.pop();onChange&&onChange();};
  adj.appendChild(reset);
  panels.chapeu.appendChild(adj);
  refreshHatAdj=()=>{const sem=Me.avatar.hat==='nenhum';
    barAlt.value=Math.round(hatAlt(Me.avatar)*100);
    barTam.value=Math.round(hatSize(Me.avatar)*100);
    barAlt.disabled=barTam.disabled=reset.disabled=sem;
    adj.classList.toggle('off',sem);};
  refreshHatAdj();
  const rnd=document.createElement('button');rnd.type='button';rnd.className='btn-orange big-cta';
  rnd.textContent='SURPREENDA-ME! (herói aleatório)';
  rnd.onclick=()=>{Me.avatar=randomAvatar();Sound.coin();
    buildCustomize(box,previewId,onChange);onChange&&onChange();};
  box.appendChild(rnd);
  paint();
}
let previewAnim=0;
function animatePreview(id){cancelAnimationFrame(previewAnim);
  const c=document.getElementById(id);if(!c)return;const x=c.getContext('2d');
  (function loop(t){previewAnim=requestAnimationFrame(loop);
    if(!c.offsetParent)return;
    const w=c.width,h=c.height,bob=Math.sin(t/280)*h*.04,sq=Math.sin(t/280)*.06;
    x.clearRect(0,0,w,h);
    drawHero(x,Me.avatar,w/2,h*.60+bob,Math.min(w,h)*.44,{squash:sq,speed:120});})(0);}

/* prévia do herói no botão PERSONALIZAR PERSONAGEM */
(function(){const mc=$('#menu-hero');if(!mc)return;const mx=mc.getContext('2d');
  (function loop(t){requestAnimationFrame(loop);
    if(document.hidden||!$('#scr-menu').classList.contains('on'))return;
    mx.clearRect(0,0,128,128);
    drawHero(mx,Me.avatar,64,84+Math.sin(t/280)*4,64,{squash:Math.sin(t/280)*.06});})(0);})();

/* ================= MENU ================= */
const MODES=[]; // preenchido na parte dos modos
/* logo de assets/logo party club.png (arquivo do Luciano); se o arquivo não existir, mostra a desenhada */
(function(){const img=$('#logo-img'),fb=$('#logo-fallback');if(!img||!fb)return;
  let step=0;
  const fallback=()=>{step++;
    if(step===1){img.src='assets/logo.png';return;}
    img.hidden=true;fb.hidden=false;};
  img.addEventListener('error',fallback);
  if(img.complete&&!img.naturalWidth)fallback();})();
$('#m-host').onclick=()=>{Sound.resume();Sound.pop();openPick(false);};
$('#m-join').onclick=()=>{Sound.resume();openJoin();};
$('#m-customize').onclick=()=>{Sound.resume();Sound.pop();openCustomize();};
function openCustomize(){
  show('scr-customize');
  buildCustomize($('#customize-box'),'custom-preview',saveHero);
  animatePreview('custom-preview');
}
function closeCustomize(){
  saveHero();Sound.cheer();show('scr-menu');
  toast('Herói salvo! Ele já entra pronto em toda partida.');
}
$('#custom-done').onclick=closeCustomize;
$('#custom-back').onclick=closeCustomize;
$('#join-back').onclick=()=>show('scr-menu');
function openJoin(code){
  show('scr-join');
  if(code)$('#join-code').value=code;
  animatePreview('hero-preview'); // só mostra o herói predefinido; montar é na tela inicial
  if(!$('#join-name').value)$('#join-name').focus();
}
$('#join-btn').onclick=()=>{
  const name=$('#join-name').value.trim()||'Herói';
  const code=$('#join-code').value.trim().toUpperCase();
  if(!code){$('#join-err').textContent='Digite o código que aparece na TV.';return;}
  Me.name=name;Me.code=code;
  const btn=$('#join-btn');btn.disabled=true;btn.textContent='CONECTANDO…';$('#join-err').textContent='';
  socket.emit('player:join',{code,name,avatar:cloneAvatar(Me.avatar)},res=>{
    btn.disabled=false;btn.textContent='ENTRAR NO PARTY CLUB';
    if(!res||!res.ok){$('#join-err').textContent=(res&&res.error)||'Não consegui entrar. Confira o código e tente de novo.';return;}
    role='player';Me.id=res.id;Me.code=res.code;
    $('#pad-name').textContent=name.toUpperCase();
    drawPadHero();show('scr-pad');Sound.cheer();requestWakeLock();
    if(pad.applyOpts)setTimeout(pad.applyOpts,60);
    padBanner('VOCÊ ENTROU!','Ande à vontade — o host já começa o Party Club.');
    if(navigator.vibrate)navigator.vibrate(60);
  });
};
function drawPadHero(){const c=$('#pad-hero'),x=c.getContext('2d');
  x.clearRect(0,0,92,92);drawHero(x,Me.avatar,46,60,54,{noShadow:true});}

/* ================= CONTROLE (PAD) ================= */
const pad={input:{x:0,y:0},lost:false,phase:'lobby',mode:'',flags:0,dashLabel:'💪 OMBRADA!',dashCdMax:1.35};
function updatePadColorCue(cue){
  const el=$('#pad-color-cue');if(!el)return;
  if(!cue){el.hidden=true;return;}
  el.hidden=false;
  $('#pad-color-name').textContent=cue[1]||'';
  el.style.background=cue[2]||'#FF4F85';
  el.style.color=['#eccc68','#ffa502','#2ed573'].includes(cue[2])?'#17152E':'#FFFFFF';
  el.style.textShadow=el.style.color==='#17152E'?'none':'0 3px 0 rgba(16,14,36,.55)';
}
function padBanner(t,s,danger){$('#pad-bt').textContent=t;$('#pad-bs').textContent=s||'';
  $('#pad-banner').classList.toggle('danger',!!danger);}
(function(){const zone=$('#joy-zone'),base=$('#joy-base'),knob=$('#joy-knob');
  let pid=null,cx=0,cy=0;
  function setKnob(dx,dy){knob.style.left=(cx+dx-33)+'px';knob.style.top=(cy+dy-33)+'px';}
  zone.addEventListener('pointerdown',e=>{if(pid!==null)return;pid=e.pointerId;
    const r=zone.getBoundingClientRect();
    if(pad.fixedJoy&&pad.fixedCenter){cx=pad.fixedCenter.cx;cy=pad.fixedCenter.cy;}
    else{cx=e.clientX-r.left;cy=e.clientY-r.top;}
    base.style.display=knob.style.display='block';
    base.style.left=(cx-75)+'px';base.style.top=(cy-75)+'px';setKnob(0,0);
    $('#joy-hint').style.display='none';zone.setPointerCapture(pid);});
  zone.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;
    const r=zone.getBoundingClientRect();let dx=e.clientX-r.left-cx,dy=e.clientY-r.top-cy;
    const d=Math.hypot(dx,dy),max=58;
    if(d>max){dx*=max/d;dy*=max/d;}
    setKnob(dx,dy);
    const dead=7,mag=d<dead?0:clamp((d-dead)/(max-dead),0,1);
    const nx=d?dx/d*mag:0,ny=d?dy/d*mag:0;
    if(Math.abs(nx-pad.input.x)>.02||Math.abs(ny-pad.input.y)>.02){
      pad.input={x:nx,y:ny};socket.emit('player:input',pad.input);}});
  const end=e=>{if(e.pointerId!==pid)return;pid=null;
    if(pad.fixedJoy&&pad.fixedCenter){
      knob.style.left=(pad.fixedCenter.cx-33)+'px';
      knob.style.top=(pad.fixedCenter.cy-33)+'px';}
    else base.style.display=knob.style.display='none';
    pad.input={x:0,y:0};socket.emit('player:input',pad.input);};
  zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
  const dash=$('#dash-btn');
  $$('#emote-row button').forEach(b=>b.addEventListener('pointerdown',e=>{
    e.preventDefault();socket.emit('player:emote',{e:+b.dataset.emote});
    Sound.emote(+b.dataset.emote);if(navigator.vibrate)navigator.vibrate(15);}));
  dash.addEventListener('pointerdown',e=>{e.preventDefault();
    if(pad.lost){socket.emit('player:reconnect',{});padBanner('RECONECTANDO…','Segura aí, herói!');return;}
    socket.emit('player:dash',{down:true});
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
    const base=$('#joy-base'),knob=$('#joy-knob'),zone=$('#joy-zone');
    if(pad.fixedJoy){
      const r=zone.getBoundingClientRect();
      const cx=pad.lefty?r.width-105:105,cy=r.height-105;
      base.style.display=knob.style.display='block';
      base.style.left=(cx-75)+'px';base.style.top=(cy-75)+'px';
      knob.style.left=(cx-33)+'px';knob.style.top=(cy-33)+'px';
      pad.fixedCenter={cx,cy};
    }else{base.style.display=knob.style.display='none';pad.fixedCenter=null;}
  };
  try{const o=JSON.parse(localStorage.getItem('party-club-pad-opts')||'{}');
    pad.fixedJoy=!!o.fixed;pad.lefty=!!o.lefty;}catch(e){}
  const save=()=>{try{localStorage.setItem('party-club-pad-opts',
    JSON.stringify({fixed:!!pad.fixedJoy,lefty:!!pad.lefty}));}catch(e){}apply();};
  $('#pad-fixed').onclick=()=>{pad.fixedJoy=!pad.fixedJoy;save();};
  $('#pad-lefty').onclick=()=>{pad.lefty=!pad.lefty;save();};
  pad.applyOpts=apply;
  addEventListener('resize',()=>{if(pad.fixedJoy)apply();});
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
    updatePadColorCue(me[12]||null);}
  const dash=$('#dash-btn');
  dash.textContent=pad.lost?'RECONECTAR':pad.dashLabel;
  if(d.ph==='lobby')padBanner('SALA DE ESPERA','Ande à vontade — o host já começa!');
  else if(d.ph==='intro')padBanner((d.modeName||'PRÓXIMO JOGO').toUpperCase(),d.sub||'Prepare-se…');
  else if(d.ph==='results')padBanner('FIM DA RODADA','Olha o vencedor na TV!');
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
const HERO_R=22,HERO_VR=1.18;
/* Teto da sala (ordem do Luciano): no máximo 4 jogadores em campo em
   todos os jogos — host jogando + até 3 celulares, e os bots só completam
   até esse total. É a ÚNICA fonte do número: lobby, seletor de bots,
   entrada pelo celular (via canJoin passado pra rede) e host-jogador
   leem daqui. */
const MAX_PLAYERS=4;
/* Ajustes centrais (Fase 1 do plano de melhorias): recargas do botão,
   pontuação do zumbi e duração do rastro por fase. */
const CONFIG={
  dashCd:{ombrada:1.35,tanque:.85,queimada:.45,tomate:1.0,salto:3.6,pulo:2.2,pintor:1.05},
  zumbi:{ptsPorSegundoHumano:2,bonusSobreviver:35,ptsInfeccao:20,
    bonusZumbiInicialPorSegundo:1.6,bonusZumbiInicialMax:55,
    saltoAviso:.45,saltoForca:660,saltoAr:.42,nevoaHumano:300,
    nevoaZumbi:185,nevoaAlpha:.34,gracaInicial:3.2,gracaInfeccao:1.2,
    dashHumanoCd:.95},
  rastro:{vidaPorFase:[3.6,3.2,2.8],semRastro:3,curvaMax:2.45,puloCd:2.2,
    puloDur:.38,puloForca:250,roundsParaVencer:2,roundMax:32,interRound:2.0},
  serras:{aviso:.8,quaseFolga:22,quasePts:3,quaseCd:4,tamanhos:[34,44,54]},
  pintor:{cd:1.05,finalDobro:10,alcanceLeque:3},
  legibilidade:{nomeGrandeSeg:3,floatersMax:4,bannerSeg:1.5,shakeMax:6,hitStop:.07},
  sumo:{raioInicial:470,raioMin:165,encolheACada:7,encolhePasso:30,avisoEncolhe:1,
    cargaMax:.6,cargaForca:.95,recuoErro:300,bracoAviso:2,riscoBorda:.82},
  lava:{coyote:.15,avisoBase:1.6,avisoMin:.95,renasce:6},
  bomba:{pavioBase:6.4,pavioPorJogador:.9,pavioMin:7.5,pavioMax:12,respawn:.7,
    semDevolucao:1,portadorVel:1.18,portadorDash:1.35,dueloInsetX:175,dueloInsetY:125},
  tanque:{vidas:4,escudoNascimento:1.5,tiroVel:740,tiroVelPorFase:80,
    blocoHp:3,miraComprimento:190,ricocheteComprimento:95},
  queimada:{bolasPorFase:1,protecaoInicial:2.5,
    janelaAgarrar:.22,atordoaLancador:1.2,cargaMax:.55,
    arremessoMin:620,arremessoMax:1180,arremessoPorFase:90,bolaPerigosa:385},
  batebate:{aceleracao:640,giro:3.4,aderencia:6.5,aderenciaOleo:1.3,
    velMax:440,paredeMinVel:520,paredeJanela:1.5},
  bolao:{rebateJanela:.22,rebateFolga:20,rebateGiroMax:.96,rebateBoost:1.06,
    terceiroRaio:34,terceiroVelBase:640,terceiroVelPorSeg:7,terceiroVelMax:920,
    insetFinal:118,insetPorSeg:7,velFase3:1.22},
  cores:{tempoInicial:3.35,tempoMin:1.9,tempoPasso:.17,iscaFim:1.05,
    quedaSeg:.78,trocaRestando:1.25,trocaAviso:.55,corretasDepois8:1,
    botErroBase:.10,botErroPorRodada:.016,botErroMax:.32},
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
};
const PLAYER_SYMBOLS=['★','●','▲','■','◆','♥','✚','⬟','⬢','✿','☀','☾'];
const arena=$('#arena'),actx=arena.getContext('2d');
const Host={code:'',phase:'lobby',entities:new Map(),selected:[],
  queue:[],qi:0,mode:null,t:0,introT:0,shake:0,particles:[],floaters:[],projectiles:[],pickups:[],
  banner:null,hostEnt:null,bots:0,lastSnap:0,resultsTimer:0,elapsed:0,announced:{},
  paused:false,event:null,eventAt:999,eventDone:true,lastZombieId:null};
const EMOTES=['HA!','UAU!','OPS!','VAI!'];
function showEmote(e,i){if(!e||e.emoteCd>0)return;e.emoteCd=1.1;
  e.emote={txt:EMOTES[i]||'HA!',t:0};Sound.emote(i);
  burst(e.x,e.y-e.r-30,'#FFFFFF',5,120);}
function ent(id,name,avatar,opts){
  avatar=validAvatar(avatar)||randomAvatar();
  return Object.assign({id,name,avatar,isHost:false,isBot:false,input:{x:0,y:0},
    x:W/2,y:H/2,vx:0,vy:0,r:HERO_R,alive:true,ghost:false,total:0,metric:0,detail:'',
    stun:0,slowT:0,spinT:0,dashCd:0,dashT:0,face:1,squash:0,lastHitBy:null,lastHitT:0,ko:0,
    team:0,item:null,stars:0,lives:3,cp:0,lap:0,progress:0,insideT:0,deadAt:0,survived:0,
    passes:0,goals:0,bomb:false,invuln:0,phase:rand(0,6.28),trail:[],
    emote:null,emoteCd:0,
    stats:{hits:0,falls:0,tomatoes:0,tomatoHits:0,stars:0,kos:0}},opts||{});
}
function participants(){return [...Host.entities.values()];}
function aliveList(){return participants().filter(e=>e.alive&&!e.ghost);}
/* Fase 2: cada jogador com número, símbolo e cor ÚNICA na partida.
   Quem escolheu a mesma cor que outro já presente recebe uma livre
   (a skin salva no aparelho dele não muda — só a cópia do host). */
function assignIdentities(){
  const used=new Set();
  participants().forEach((e,i)=>{
    e.num=i+1;e.symbol=PLAYER_SYMBOLS[i%PLAYER_SYMBOLS.length];
    let c=e.avatar&&e.avatar.color;
    if(!COLORS[c]||used.has(c))c=COLOR_IDS.find(id=>!used.has(id))||c;
    used.add(c);
    if(e.avatar&&e.avatar.color!==c)e.avatar=Object.assign({},e.avatar,{color:c});
  });
}

function createRoom(){
  Host.selected=Host.selected.filter(id=>modeById(id));
  if(!Host.selected.length)Host.selected=MODES.map(m=>m.id);
  Host.phase='lobby';Host.entities.clear();Host.hostEnt=null;Host.bots=0;
  $('#lobby-actions').style.display='';
  updateQueueSummary();
  $('#host-plays').checked=false;$('#host-name-wrap').hidden=true;
  syncHostPlayer();updateLobbyInfo();
  const btn=$('#pick-confirm');btn.disabled=true;btn.textContent='CRIANDO SALA…';
  socket.emit('host:create',{canJoin:()=>salaTemVaga(),
    fullMessage:'Sala cheia! Máximo de '+MAX_PLAYERS+' jogadores'},res=>{
    syncPickUI();
    if(!res||!res.ok){toast((res&&res.error)||'Não consegui criar a sala. Confira a internet e tente de novo.');return;}
    role='host';Host.code=res.code;
    $('#room-code').textContent=res.code;
    $('#qr-img').style.display='';
    document.querySelector('.join-how').innerHTML='Aponte a câmera pro QR Code<br>ou abra o jogo no celular e digite:<br><b>sala de até '+MAX_PLAYERS+' jogadores</b>';
    const base=location.href.split(/[?#]/)[0];
    const joinUrl=base+'?sala='+res.code;
    try{const qr=qrcode(0,'M');qr.addData(joinUrl);qr.make();
      $('#qr-img').src=qr.createDataURL(7,10);}catch(e){$('#qr-img').style.display='none';}
    show('scr-host');startHostLoop();fitArena();Sound.startMusic();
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
  $('#lobby-count').textContent=n+'/'+MAX_PLAYERS+' jogadores • '+phones+
    ' pelo celular'+(bots?' • '+bots+' bot(s)':'')+
    (n>=MAX_PLAYERS?' • sala cheia!':'');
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
$('#bots-plus').onclick=()=>{if(Host.bots<maxBots()){Host.bots++;syncBots();}};
$('#bots-minus').onclick=()=>{if(Host.bots>0){Host.bots--;syncBots();Sound.tone(260,125,.13,'triangle',.25);}};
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
  $('#host-pause').textContent=Host.paused?'CONTINUAR':'PAUSAR';
  socket.emit('host:event',{k:'banner',
    t:Host.paused?'PAUSADO':'VOLTOU!',s:Host.paused?'O host pausou — respira!':'Valendo!'});
  Sound.beep(!Host.paused);}
$('#host-pause').onclick=()=>{Sound.resume();togglePause();};
$('#host-quit').onclick=()=>{socket.emit('host:close',{});
  role=null;Host.phase='lobby';Host.paused=false;stopHostLoop();Sound.stopMusic();show('scr-menu');};
$('#host-sound').onclick=e=>{Sound.on=!Sound.on;e.target.textContent='SOM: '+(Sound.on?'ON':'OFF');
  if(Sound.on){Sound.resume();Sound.startMusic();}};
$('#host-fs').onclick=()=>{const el=document.documentElement;
  if(document.fullscreenElement)document.exitFullscreen();
  else if(el.requestFullscreen)el.requestFullscreen().catch(()=>{});};
addEventListener('resize',fitArena);
function fitArena(){
  const wrap=$('#arena-wrap');if(!wrap||!$('#scr-host').classList.contains('on'))return;
  const aw=wrap.clientWidth,ah=wrap.clientHeight;
  const s=Math.min(aw/W,ah/H);
  arena.style.width=Math.floor(W*s)+'px';arena.style.height=Math.floor(H*s)+'px';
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
    if(m.id==='queimada'&&e.ball)return{label:'🏐 ARREMESSAR!',cd:CONFIG.dashCd.queimada};
    if(m.id==='pintor')return{label:'🎨 PINTAR!',cd:CONFIG.dashCd.pintor};
    if(m.id==='rastro')return{label:'🦘 PULAR!',cd:CONFIG.dashCd.pulo};
    if(m.id==='zumbi'&&e.zombie)return{label:'🧟 SALTAR!',cd:CONFIG.dashCd.salto};
    if(m.id==='zumbi')return{label:'💪 OMBRADA!',cd:CONFIG.zumbi.dashHumanoCd};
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
      const cue=m&&m.id==='cores'&&Host.phase==='play'&&m.ms?
        ['',m.palette[m.ms.target][1],
         m.palette[m.ms.target][0]]:null;
      return [e.id,Math.round(e.metric),e.total,flags,sub,di.label,di.cd,
        Math.round(Math.max(0,e.dashCd)*100)/100,
        COLORS[e.avatar.color]||'#FF4F85',(e.num||'?')+' '+(e.symbol||''),
        Math.max(0,e.lives==null?3:e.lives),rank,cue];})});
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
/* Ombrada carregável (Sumô): segurar carrega até cargaMax, soltar dispara.
   Nos outros jogos o toque dispara na hora, como sempre. */
function chargeMaxFor(e){
  if(!Host.mode)return CONFIG.sumo.cargaMax;
  if(Host.mode.id==='queimada')return CONFIG.queimada.cargaMax;
  return CONFIG.sumo.cargaMax;
}
function dashPress(e){
  const m=Host.mode;
  if(Host.phase==='play'&&m&&e.alive&&!e.ghost&&e.dashCd<=0&&e.stun<=0&&
     e.chargeStart==null&&
     (m.id==='sumo'||(m.id==='queimada'&&e.ball))){
    e.chargeStart=Host.elapsed;return;}
  // queimada sem bola: apertar no instante do impacto = tentar AGARRAR
  if(Host.phase==='play'&&m&&m.id==='queimada'&&e.alive&&!e.ghost&&!e.ball)
    e.catchAt=Host.elapsed;
  tryDash(e);
}
function dashRelease(e){
  if(e.chargeStart==null)return;
  const carga=clamp((Host.elapsed-e.chargeStart)/chargeMaxFor(e),0,1);
  e.chargeStart=null;e.chargeReleaseAt=0;
  if(Host.phase==='play'&&Host.mode&&
     (Host.mode.id==='sumo'||Host.mode.id==='queimada'))tryDash(e,carga);
}
function tryDash(e,carga){
  if(e.chargeStart!=null&&!carga)return; // já tá carregando: espera soltar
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
    Sound.pop();return;
  }
  if(!e.alive)return;
  if(m&&m.onDash&&m.onDash(e,carga))return;
  e.dashCd=CONFIG.dashCd.ombrada;e.dashT=e.bomb?.26:.2;
  let dx=e.input.x,dy=e.input.y;const d=Math.hypot(dx,dy);
  if(d<.15){dx=e.face;dy=0;}else{dx/=d;dy/=d;}
  const forca=500*(1+(carga||0)*CONFIG.sumo.cargaForca)*(e.bomb?CONFIG.bomba.portadorDash:1);
  e.vx+=dx*forca;e.vy+=dy*forca;e.squash=-.18;Sound.dash();
  e.chargePow=carga||0;
  if(carga)e.chargeDash={t:.3,dx,dy,carga,hit:false};
  burst(e.x-dx*20,e.y-dy*20,'rgba(255,243,214,.9)',6,120);
}
function hitPlayer(victim,attacker,power){
  if(attacker)attacker.stats.hits++;
  victim.squash=.3;victim.lastHitBy=attacker?attacker.id:null;victim.lastHitT=Host.elapsed;
  burst(victim.x,victim.y,COLORS[victim.avatar.color],12,300);
  Sound.thump(clamp(power/700,.15,.55));
  Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+power/160);
  if(power>430)Host.hitStop=CONFIG.legibilidade.hitStop;
  if(attacker&&!attacker.isHost)sendTo(attacker.id,{k:'vib',ms:40});
  if(!victim.isHost)sendTo(victim.id,{k:'vib',ms:90});
  if(Host.mode&&Host.mode.onHit)Host.mode.onHit(victim,attacker,power);
}
function stepPhysics(dt,opts){
  opts=opts||{};
  const list=participants();
  for(const e of list){
    e.dashCd=Math.max(0,e.dashCd-dt);e.dashT=Math.max(0,e.dashT-dt);
    e.stun=Math.max(0,e.stun-dt);e.slowT=Math.max(0,e.slowT-dt);
    e.spinT=Math.max(0,e.spinT-dt);e.invuln=Math.max(0,e.invuln-dt);
    e.spawnShieldT=Math.max(0,(e.spawnShieldT||0)-dt);
    e.emoteCd=Math.max(0,e.emoteCd-dt);
    if(e.emote){e.emote.t+=dt;if(e.emote.t>1.5)e.emote=null;}
    e.squash=lerp(e.squash,0,dt*9);
    if(!e.alive&&!e.ghost)continue;
    let spd=e.ghost?430:(opts.speed||330)*(e.slowT>0?.45:1)*(e.bomb?CONFIG.bomba.portadorVel:1)*(e.speedMul||1);
    if(Host.phase==='play'&&Host.qi>0){ // ajuda quem tá atrás no placar geral
      const lead=Math.max(...participants().map(o=>o.total));
      spd*=1+clamp((lead-e.total)/900,0,.09);}
    let ix=e.input.x,iy=e.input.y;
    if(e.stun>0||e.spinT>0){ix=iy=0;}
    if(e.spinT>0){const a=Host.elapsed*14;e.vx+=Math.cos(a)*900*dt;e.vy+=Math.sin(a)*900*dt;}
    const accel=e.ghost?2600:1900;
    e.vx+=ix*accel*dt;e.vy+=iy*accel*dt;
    let fr=e.ghost?2.6:(opts.friction!=null?opts.friction:2.1);
    if(Host.event&&Host.event.kind==='gelo'&&!e.ghost)fr=Math.min(fr,.55);
    if(Host.event&&Host.event.kind==='vento'&&!e.ghost){
      e.vx+=Math.cos(Host.event.ang)*520*dt;e.vy+=Math.sin(Host.event.ang)*520*dt;}
    const damp=Math.exp(-fr*dt);e.vx*=damp;e.vy*=damp;
    const vmax=spd*(e.dashT>0?2.1:1);
    const v=Math.hypot(e.vx,e.vy);
    if(v>vmax&&e.dashT<=0){const s=lerp(1,vmax/v,dt*5);e.vx*=s;e.vy*=s;}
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
      if(e.x<mL+e.r){e.x=mL+e.r;e.vx=Math.abs(e.vx)*.72;e.squash=.2;}
      if(e.x>mR-e.r){e.x=mR-e.r;e.vx=-Math.abs(e.vx)*.72;e.squash=.2;}
      if(e.y<mT+e.r){e.y=mT+e.r;e.vy=Math.abs(e.vy)*.72;e.squash=.2;}
      if(e.y>mB-e.r){e.y=mB-e.r;e.vy=-Math.abs(e.vy)*.72;e.squash=.2;}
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
      if(aDash&&!bDash){const p=478*(1+(a.chargePow||0)*.85);if(a.chargeDash)a.chargeDash.hit=true;b.vx+=nx*p;b.vy+=ny*p-.12*p;a.vx*=.45;a.vy*=.45;hitPlayer(b,a,p);}
      else if(bDash&&!aDash){const p=478*(1+(b.chargePow||0)*.85);if(b.chargeDash)b.chargeDash.hit=true;a.vx-=nx*p;a.vy-=ny*p+.12*p;b.vx*=.45;b.vy*=.45;hitPlayer(a,b,p);}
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
  e.alive=false;e.ghost=true;e.deadAt=Host.elapsed;e.survived=Host.elapsed;e.stats.falls++;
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
function spawnGrid(){spawnCorners(520,235);}
function resetRound(){participants().forEach(e=>{e.alive=true;e.ghost=false;e.metric=0;e.detail='';
  e.stun=e.slowT=e.spinT=e.dashCd=e.dashT=0;e.ko=0;e.item=null;e.stars=0;e.lives=3;e.cp=0;e.lap=0;
  e.progress=0;e.insideT=0;e.survived=0;e.passes=0;e.goals=0;e.finishedAt=0;e.bomb=false;e.lastHitBy=null;e.input={x:0,y:0};
  e.r=HERO_R;e.emote=null;e.invuln=0;e.chargeStart=null;e.chargeDash=null;e.chargePow=0;e.coyoteT=0;
  e.zombie=false;e.zJump=null;e.zAirT=0;e.coresFall=null;e.rebates=0;
  e.jumpT=0;e.quase=0;e.quaseCd=0;e.heading=null;e.roundSurvived=0;
  e.carry=[];e.chickPts=0;e.chickGold=0;e.chickDrops=0;e.stealLock=false;
  e.speedMul=1;e.pen=null;e.galPlan=null;e.galPlanT=0;});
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
function gear(x,px,py,r,col){x.save();x.translate(px,py);
  x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.arc(4,6,r,0,7);x.fill();
  x.fillStyle=col;
  for(let i=0;i<8;i++){x.save();x.rotate(i/8*6.283);
    x.fillRect(-r*.16,-r*1.12,r*.32,r*.34);x.restore();}
  x.beginPath();x.arc(0,0,r*.88,0,7);x.fill();
  x.lineWidth=4;x.strokeStyle='rgba(16,14,36,.65)';x.stroke();
  x.fillStyle='#3A2A1C';x.beginPath();x.arc(0,0,r*.34,0,7);x.fill();x.stroke();
  x.restore();}
function logPile(x,px,py,s){for(const[dx,dy]of[[-30,0],[8,0],[-12,-30]]){
  x.fillStyle='#8A5A2B';x.beginPath();x.arc(px+dx*s,py+dy*s,21*s,0,7);x.fill();
  x.lineWidth=3.5*s;x.strokeStyle='#5E3A17';x.stroke();
  x.strokeStyle='#C98A4B';x.lineWidth=2.5*s;
  for(const r of[14,8]){x.beginPath();x.arc(px+dx*s,py+dy*s,r*s,0,7);x.stroke();}}}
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
function dirtEllipse(x,cx,cy,rx,ry,rnd){x.fillStyle='rgba(0,0,0,.25)';
  x.beginPath();x.ellipse(cx,cy+12,rx+14,ry+12,0,0,7);x.fill();
  const g=x.createRadialGradient(cx-rx*.3,cy-ry*.4,60,cx,cy,rx*1.15);
  g.addColorStop(0,'#E3B878');g.addColorStop(.6,'#C9974F');g.addColorStop(1,'#A97A38');
  x.fillStyle=g;x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,7);x.fill();
  x.lineWidth=6;x.strokeStyle='rgba(110,69,31,.8)';x.stroke();
  x.save();x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,7);x.clip();
  speckle(x,rnd,420,['#8A5A2B','#F2D49B','#B98548'],.28,6,
    [cx-rx,cy-ry,rx*2,ry*2]);
  x.strokeStyle='rgba(255,243,214,.5)';x.lineWidth=5;
  x.beginPath();x.ellipse(cx,cy,rx*.72,ry*.72,0,0,7);x.stroke();
  x.restore();}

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
  x.scale((face||1)*s,s);
  x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
  x.drawImage(spr,-60,-62,120,120);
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

const SCENES={
sumo(x){const rnd=sr(101);grassBase(x,rnd);
  dirtEllipse(x,W/2,388,560,308,rnd);
  fence(x);
  tree(x,64,120,1.05,rnd);tree(x,W-64,116,.95,rnd);
  tree(x,58,H-36,.9,rnd);tree(x,W-58,H-34,1,rnd);
  barrel(x,150,H-30,.8);barrel(x,W-150,44,.75);
  vignette(x,.22);},
lava(x){const rnd=sr(202);
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#8A2A05'],[.5,'#C2410C'],[1,'#9A3412']]);
  x.fillRect(0,0,W,H);
  patches(x,rnd,30,'#571106',.35);patches(x,rnd,20,'#FFB03D',.22);
  speckle(x,rnd,520,['#1E141F','#7A5244','#8A6A55'],.3,6);
  /* rios de lava nas bordas */
  for(const[rx,ry,rw,rh]of[[0,0,W,44],[0,H-44,W,44],[0,0,44,H],[W-44,0,44,H]]){
    const g=x.createLinearGradient(rx,ry,rx+rw,ry+rh);
    g.addColorStop(0,'#FF7A1A');g.addColorStop(.5,'#FFB03D');g.addColorStop(1,'#E8490F');
    x.fillStyle=g;x.fillRect(rx,ry,rw,rh);}
  speckle(x,rnd,240,['#FFE08A','#FF5A1F','#FFF3D6'],.5,7);
  /* crosta de pedra sobre a lava das bordas */
  x.fillStyle='#2E2028';
  for(let i=0;i<46;i++){const side=i%4;let px,py;
    if(side===0){px=rnd()*W;py=rnd()*36;}else if(side===1){px=rnd()*W;py=H-36+rnd()*36;}
    else if(side===2){px=rnd()*36;py=rnd()*H;}else{px=W-36+rnd()*36;py=rnd()*H;}
    x.beginPath();x.ellipse(px,py,14+rnd()*30,8+rnd()*14,rnd()*3,0,7);x.fill();}
  /* rochas nos cantos */
  for(const[cx,cy]of[[52,58],[W-52,58],[52,H-52],[W-52,H-52]]){
    for(let i=0;i<4;i++){const px=cx+(rnd()-.5)*56,py=cy+(rnd()-.5)*40,r=16+rnd()*20;
      const g=x.createRadialGradient(px-r*.3,py-r*.4,3,px,py,r*1.2);
      g.addColorStop(0,'#7A5C50');g.addColorStop(1,'#3A2A33');
      x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,7);x.fill();
      x.lineWidth=3;x.strokeStyle='#1E141F';x.stroke();}}
  vignette(x,.34);},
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
  /* rastros de esteira */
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
queimada(x){const rnd=sr(505);
  /* entorno: arquibancada */
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#3B2A6B'],[1,'#2A1D52']]);x.fillRect(0,0,W,H);
  for(const bandY of[0,H-46]){for(let row=0;row<3;row++)
    for(let i=0;i<64;i++){x.fillStyle=['#FF8FB3','#FFCA45','#42DDB0','#8FD3FF',
      '#FFF3D6'][(i+row*2)%5];x.globalAlpha=.85;
      x.beginPath();x.arc(14+i*20+(row%2)*10,bandY+10+row*14,5.5,0,7);x.fill();}}
  x.globalAlpha=1;
  /* quadra */
  const qx=ARENA.l,qy=ARENA.t,qw=ARENA.r-ARENA.l,qh=ARENA.b-ARENA.t;
  x.fillStyle='rgba(0,0,0,.35)';x.fillRect(qx+4,qy+8,qw,qh);
  x.fillStyle=sgrad(x,0,qy,0,qy+qh,[[0,'#1FA8C9'],[.5,'#1493B8'],[1,'#0E7CA3']]);
  x.fillRect(qx,qy,qw,qh);
  /* tábuas da quadra */
  x.strokeStyle='rgba(255,255,255,.09)';x.lineWidth=3;
  for(let px=qx+64;px<qx+qw;px+=64){x.beginPath();x.moveTo(px,qy);
    x.lineTo(px,qy+qh);x.stroke();}
  speckle(x,rnd,300,['#0B6B8C','#3FC1DE'],.18,5,[qx,qy,qw,qh]);
  /* áreas pintadas */
  x.fillStyle='rgba(255,79,133,.5)';
  x.beginPath();x.arc(qx,qy+qh/2,168,-1.15,1.15);x.closePath();x.fill();
  x.fillStyle='rgba(255,202,69,.5)';
  x.beginPath();x.arc(qx+qw,qy+qh/2,168,Math.PI-1.15,Math.PI+1.15);
  x.closePath();x.fill();
  x.lineWidth=6;x.strokeStyle='#FFF3D6';x.strokeRect(qx+8,qy+8,qw-16,qh-16);
  vignette(x,.2);},
batebate(x){const rnd=sr(606);
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#241B4D'],[.55,'#2E2260'],[1,'#1C1440']]);
  x.fillRect(0,0,W,H);
  /* piso metálico listrado */
  x.save();x.beginPath();x.rect(54,54,W-108,H-108);x.clip();
  for(let i=0;i<26;i++){x.fillStyle=i%2?'rgba(119,87,245,.20)':'rgba(255,79,133,.13)';
    x.fillRect(54+i*46,54,46,H-108);}
  x.strokeStyle='rgba(255,255,255,.10)';x.lineWidth=2;
  for(let py=54;py<H-54;py+=46){x.beginPath();x.moveTo(54,py);
    x.lineTo(W-54,py);x.stroke();}
  speckle(x,rnd,260,['#8FD3FF','#FF8FB3','#FFCA45'],.2,4,[54,54,W-108,H-108]);
  x.restore();
  /* mureta do parque com faixa listrada */
  x.lineWidth=16;x.strokeStyle='#171233';x.strokeRect(46,46,W-92,H-92);
  x.save();x.beginPath();x.rect(38,38,W-76,H-76);x.rect(54,54,W-108,H-108);
  x.clip('evenodd');
  for(let i=-4;i<40;i++){x.fillStyle=i%2?'#FFCA45':'#FF4F85';
    x.save();x.translate(i*44,0);x.rotate(.6);x.fillRect(0,-80,22,H+220);x.restore();}
  x.restore();
  x.lineWidth=4;x.strokeStyle='rgba(16,14,36,.85)';
  x.strokeRect(38,38,W-76,H-76);x.strokeRect(54,54,W-108,H-108);
  /* barraquinhas nos cantos */
  for(const[cx,flip]of[[86,1],[W-86,-1]]){
    x.fillStyle='#3B2A6B';x.fillRect(cx-40,66,80,54);
    x.lineWidth=4;x.strokeStyle='#171233';x.strokeRect(cx-40,66,80,54);
    for(let i=0;i<5;i++){x.fillStyle=i%2?'#FFF3D6':'#FF4F85';
      x.beginPath();x.moveTo(cx-46+i*18.4,66);x.lineTo(cx-37+i*18.4,44);
      x.lineTo(cx-28+i*18.4,66);x.closePath();x.fill();}
    x.fillStyle='#FFCA45';x.beginPath();x.arc(cx,94,13,0,7);x.fill();
    x.fillStyle='#171233';x.font='15px Fredoka';x.textAlign='center';
    x.fillText('★',cx,99);
    x.fillStyle='#3B2A6B';x.fillRect(cx-40,H-120,80,54);
    x.strokeStyle='#171233';x.strokeRect(cx-40,H-120,80,54);
    for(let i=0;i<5;i++){x.fillStyle=i%2?'#FFF3D6':'#00C2FF';
      x.beginPath();x.moveTo(cx-46+i*18.4,H-120);x.lineTo(cx-37+i*18.4,H-142);
      x.lineTo(cx-28+i*18.4,H-120);x.closePath();x.fill();}
    x.fillStyle='#FFCA45';x.beginPath();x.arc(cx,H-92,13,0,7);x.fill();
    x.fillStyle='#171233';x.fillText('★',cx,H-87);}
  vignette(x,.3);},
bolao(x){const rnd=sr(707);grassBase(x,rnd);
  dirtEllipse(x,W/2,H/2,580,300,rnd);
  fence(x);
  tree(x,62,118,1,rnd);tree(x,W-62,122,.92,rnd);
  tree(x,56,H-34,.88,rnd);tree(x,W-56,H-36,1.02,rnd);
  barrel(x,168,42,.78);barrel(x,W-168,H-28,.8);
  vignette(x,.22);},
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
cores(x){const rnd=sr(909);
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#2A1D52'],[1,'#1E1440']]);x.fillRect(0,0,W,H);
  /* tapete neutro sob as casas */
  x.fillStyle=sgrad(x,0,120,0,H-60,[[0,'#4A3A75'],[1,'#382B5E']]);
  srr(x,24,124,W-48,H-160,18);x.fill();
  x.lineWidth=5;x.strokeStyle='rgba(255,202,69,.55)';x.stroke();
  speckle(x,rnd,380,['#5B4A8C','#2E2149'],.22,5,[24,124,W-48,H-160]);
  /* cortina de palco nas laterais */
  for(const cx of[0,W]){for(let i=0;i<2;i++){
    x.fillStyle=sgrad(x,cx,0,cx+(cx?-28:28),0,
      [[0,'#8E1F4D'],[.5,'#C9184A'],[1,'#7A183F']]);
    x.fillRect(cx+(cx?-14-i*13:i*13),0,14,H);}
    x.fillStyle='#FFCA45';x.fillRect(cx+(cx?-28:24),0,4,H);}
  /* luzes de palco no topo */
  for(let i=0;i<9;i++){const px=170+i*118;
    x.fillStyle='#171233';x.fillRect(px-16,18,32,20);
    const g=x.createRadialGradient(px,44,2,px,44,30);
    g.addColorStop(0,'rgba(255,220,130,.9)');g.addColorStop(1,'rgba(255,190,80,0)');
    x.fillStyle=g;x.beginPath();x.arc(px,44,30,0,7);x.fill();
    x.fillStyle='#FFE08A';x.beginPath();x.arc(px,42,8,0,7);x.fill();}
  /* confete no chão das bordas */
  for(let i=0;i<70;i++){x.fillStyle=['#FF8FB3','#FFCA45','#42DDB0','#8FD3FF'][i%4];
    x.globalAlpha=.5;x.save();x.translate(rnd()*W,H-14-rnd()*36);
    x.rotate(rnd()*3);x.fillRect(-5,-2,10,4);x.restore();}
  x.globalAlpha=1;vignette(x,.26);},
rastro(x){const rnd=sr(111);
  x.fillStyle=sgrad(x,0,0,0,H,[[0,'#171233'],[1,'#1E1848']]);x.fillRect(0,0,W,H);
  /* grade suave com glow difuso (sem letreiro neon) */
  x.strokeStyle='rgba(119,150,245,.16)';x.lineWidth=2;
  for(let px=ARENA.l;px<=ARENA.r;px+=64){x.beginPath();x.moveTo(px,ARENA.t);
    x.lineTo(px,ARENA.b);x.stroke();}
  for(let py=ARENA.t;py<=ARENA.b;py+=64){x.beginPath();x.moveTo(ARENA.l,py);
    x.lineTo(ARENA.r,py);x.stroke();}
  x.strokeStyle='rgba(119,87,245,.10)';x.lineWidth=9;
  for(let px=ARENA.l;px<=ARENA.r;px+=64){x.beginPath();x.moveTo(px,ARENA.t);
    x.lineTo(px,ARENA.b);x.stroke();}
  /* pontos de luz nos cruzamentos */
  x.fillStyle='rgba(190,200,255,.45)';
  for(let px=ARENA.l;px<=ARENA.r;px+=128)for(let py=ARENA.t;py<=ARENA.b;py+=128){
    x.beginPath();x.arc(px,py,3.4,0,7);x.fill();}
  /* moldura com glow macio */
  x.lineWidth=14;x.strokeStyle='rgba(119,87,245,.20)';
  x.strokeRect(ARENA.l-6,ARENA.t-6,ARENA.r-ARENA.l+12,ARENA.b-ARENA.t+12);
  x.lineWidth=4;x.strokeStyle='rgba(150,170,255,.75)';
  x.strokeRect(ARENA.l,ARENA.t,ARENA.r-ARENA.l,ARENA.b-ARENA.t);
  x.lineWidth=3;x.strokeStyle='rgba(255,79,133,.45)';
  x.strokeRect(ARENA.l+12,ARENA.t+12,ARENA.r-ARENA.l-24,ARENA.b-ARENA.t-24);
  /* cantos brilhantes */
  for(const[cx,cy]of[[ARENA.l,ARENA.t],[ARENA.r,ARENA.t],
      [ARENA.l,ARENA.b],[ARENA.r,ARENA.b]]){
    const g=x.createRadialGradient(cx,cy,2,cx,cy,54);
    g.addColorStop(0,'rgba(150,140,255,.5)');g.addColorStop(1,'rgba(150,140,255,0)');
    x.fillStyle=g;x.beginPath();x.arc(cx,cy,54,0,7);x.fill();}
  speckle(x,rnd,120,['#8FE8FF'],.5,2.5);
  vignette(x,.3);},
serras(x){const rnd=sr(222);
  /* piso de tábuas */
  x.fillStyle='#8A5A2B';x.fillRect(0,0,W,H);
  for(let py=0,row=0;py<H;py+=58,row++){
    x.fillStyle=sgrad(x,0,py,0,py+58,row%2?[[0,'#B57F45'],[1,'#9C6633']]
      :[[0,'#C98A4B'],[1,'#A87434']]);
    x.fillRect(0,py,W,58);
    x.strokeStyle='rgba(80,48,16,.65)';x.lineWidth=3;
    x.beginPath();x.moveTo(0,py);x.lineTo(W,py);x.stroke();
    x.strokeStyle='rgba(110,69,31,.35)';x.lineWidth=2;
    for(let i=0;i<7;i++){const gy=py+10+rnd()*38;
      x.beginPath();x.moveTo(rnd()*W*.4,gy);
      x.bezierCurveTo(W*.35,gy+4,W*.65,gy-4,W*(.6+rnd()*.4),gy);x.stroke();}
    const jx=((row*397)%W);
    x.strokeStyle='rgba(80,48,16,.65)';x.lineWidth=3;
    x.beginPath();x.moveTo(jx,py);x.lineTo(jx,py+58);x.stroke();}
  speckle(x,rnd,420,['#E8C98F','#6E451F'],.2,4);
  /* faixa de perigo na borda */
  x.save();x.beginPath();x.rect(0,0,W,H);
  x.rect(ARENA.l,ARENA.t,ARENA.r-ARENA.l,ARENA.b-ARENA.t);
  x.clip('evenodd');
  for(let i=-4;i<40;i++){x.fillStyle=i%2?'#FFD32A':'#26262E';
    x.save();x.translate(i*44,0);x.rotate(.6);x.fillRect(0,-80,22,H+220);x.restore();}
  x.restore();
  x.lineWidth=4;x.strokeStyle='rgba(16,14,36,.85)';
  x.strokeRect(ARENA.l,ARENA.t,ARENA.r-ARENA.l,ARENA.b-ARENA.t);
  logPile(x,96,116,.95);logPile(x,W-96,H-56,.95);
  x.globalAlpha=.38; // engrenagens decorativas bem apagadas: não são perigo
  gear(x,44,H-44,34,'#8F9BB3');gear(x,W-44,44,34,'#B8C4D8');
  gear(x,44,44,26,'#B8C4D8');gear(x,W-44,H-44,26,'#8F9BB3');
  x.globalAlpha=1;
  crate(x,196,64,.8,false);barrel(x,W-196,H-28,.8);
  vignette(x,.26);},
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
/* Assets trocáveis por arquivo (pastas cenarios/<jogo>/): se a imagem existir
   no repositório ela é usada; se não, cai no desenho em código (fallback).
   Trocar o arquivo = trocar no jogo, sem mexer em código. */
const ASSET_IMG={};
function assetImg(path){let a=ASSET_IMG[path];
  if(!a){a=ASSET_IMG[path]={img:new Image(),ok:false};
    a.img.onload=()=>a.ok=true;a.img.onerror=()=>a.ok=false;
    a.img.src=path;}
  return a.ok?a.img:null;}
/* desenha objeto PNG transparente centrado; retorna false se não carregou */
function drawAssetObj(path,cx,cy,w,h,rot){const img=assetImg(path);if(!img)return false;
  actx.save();actx.translate(cx,cy);if(rot)actx.rotate(rot);
  actx.drawImage(img,-w/2,-h/2,w,h);actx.restore();return true;}
function drawScene(id){
  const fundo=assetImg('cenarios/'+id+'/fundo.webp');
  if(fundo)actx.drawImage(fundo,0,0,W,H);
  else{if(!SCENE_CACHE[id]){const c=document.createElement('canvas');
      c.width=W;c.height=H;SCENES[id](c.getContext('2d'));SCENE_CACHE[id]=c;}
    actx.drawImage(SCENE_CACHE[id],0,0);}
  const t=Host.elapsed;
  if(id==='lava'){ /* brasas subindo */
    for(let i=0;i<26;i++){const px=(i*173+Math.sin(t*1.4+i)*22)%W;
      const py=H-((t*(34+i%5*11)+i*97)%(H+30));
      actx.globalAlpha=.35+.45*Math.abs(Math.sin(t*3+i*2.1));
      actx.fillStyle=i%3?'#FFB03D':'#FF5A1F';
      actx.beginPath();actx.arc(px,py,2.6+(i%3),0,7);actx.fill();}
    actx.globalAlpha=1;}
  else if(id==='batebate'||id==='cores'){ /* luzinhas piscando na borda */
    const cols=['#FF4F85','#FFCA45','#42DDB0','#00C2FF'];
    const top=id==='cores'?8:24,bot=id==='cores'?H-24:H-24;
    for(let i=0;i<32;i++){const px=30+i*(W-60)/31;
      for(const py of[top,bot]){
        const on=Math.floor(t*3.2+i+(py>100?1:0))%2===0;
        actx.globalAlpha=on?1:.3;actx.fillStyle=cols[i%4];
        actx.beginPath();actx.arc(px,py,5,0,7);actx.fill();
        if(on){actx.globalAlpha=.3;actx.beginPath();actx.arc(px,py,11,0,7);actx.fill();}}}
    actx.globalAlpha=1;}
  else if(id==='zumbi'){ /* lanternas tremulando */
    for(const[px,py]of[[210,62],[1070,62],[210,H-110],[1070,H-110]]){
      const f=.75+.25*Math.sin(t*11+px);
      const g=actx.createRadialGradient(px,py,2,px,py,52*f);
      g.addColorStop(0,'rgba(255,190,80,.4)');g.addColorStop(1,'rgba(255,150,40,0)');
      actx.fillStyle=g;actx.beginPath();actx.arc(px,py,52*f,0,7);actx.fill();}}
  else if(id==='rastro'){ /* pulso neon */
    actx.lineWidth=3;actx.strokeStyle='rgba(0,229,255,'+(.35+.3*Math.sin(t*3))+')';
    actx.strokeRect(ARENA.l+6,ARENA.t+6,ARENA.r-ARENA.l-12,ARENA.b-ARENA.t-12);}
}

MODES.push(
{ id:'sumo',name:'SUMÔ MALUCO',time:60,
  controls:'Joystick anda • SEGURE o botão pra carregar a ombrada!',
  objective:'Empurre todo mundo pra fora da plataforma!',
  desc:'A plataforma encolhe aos poucos (a borda racha antes!) e na FASE 2\num braço giratório varre a arena. Segure o botão: ombrada carregada\nempurra muito mais — mas errar dá recuo!',
  init(){this.ms={r:CONFIG.sumo.raioInicial,rGoal:CONFIG.sumo.raioInicial,
      nextShrink:CONFIG.sumo.encolheACada,phase:1,armA:0};spawnCircle(268);
    participants().forEach(e=>e.r=24);},
  /* plataforma maior (26/12/2026): r=470, elipse .62, centro em y=388 —
     topo em ~97 (abaixo do HUD), base em ~679, lados 170..1110 */
  nd(e){const r=this.ms.r;return Math.hypot((e.x-W/2)/r,(e.y-388)/(r*.62));},
  update(dt){const ms=this.ms;const ph=phaseCheck(ms,'O braço giratório entrou!');
    // encolhimento em degraus, com aviso (borda rachando) antes de cada um
    if(Host.elapsed>=ms.nextShrink){
      ms.rGoal=Math.max(CONFIG.sumo.raioMin,ms.rGoal-CONFIG.sumo.encolhePasso);
      ms.nextShrink+=CONFIG.sumo.encolheACada;
      Sound.thump(.3);Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+2);}
    ms.r=lerp(ms.r,ms.rGoal,Math.min(1,dt*2.6));
    ms.shrinkWarn=ms.rGoal>CONFIG.sumo.raioMin&&
      Host.elapsed>=ms.nextShrink-CONFIG.sumo.avisoEncolhe;
    stepPhysics(dt,{bounds:'none',friction:2.6,speed:340});
    // carga: bot solta na hora marcada; segurar demais (up perdido) dispara
    for(const e of aliveList()){
      if(e.chargeStart!=null&&((e.isBot&&e.chargeReleaseAt&&Host.elapsed>=e.chargeReleaseAt)||
         Host.elapsed-e.chargeStart>1.2))dashRelease(e);
      if(e.chargeDash){e.chargeDash.t-=dt;
        if(e.chargeDash.t<=0){const cd=e.chargeDash;e.chargeDash=null;
          if(!cd.hit&&cd.carga>.3){ // errou a ombrada carregada: recuo
            e.vx-=cd.dx*CONFIG.sumo.recuoErro*cd.carga;
            e.vy-=cd.dy*CONFIG.sumo.recuoErro*cd.carga;
            floater(e.x,e.y-52,'ERROU!','#ff8fa3');}}}}
    if(ph>=2){const dir=ph===3?-1:1; // fase 3: braço inverte o sentido
      ms.armA+=dt*(ph===3?1.05:.72)*dir;
      for(const e of aliveList()){const nd=this.nd(e);
        if(nd<.3||nd>1.02)continue;
        const ang=Math.atan2((e.y-388)/.62,e.x-W/2);
        let d=Math.abs(((ang-ms.armA)%Math.PI+Math.PI)%Math.PI);
        if(d>.5*Math.PI)d=Math.PI-d;
        if(d<.13){e.vx+=-Math.sin(ang)*dir*470*dt*8*.16;
          e.vy+=Math.cos(ang)*.62*dir*470*dt*8*.16;
          if(Math.random()<dt*8)burst(e.x,e.y,'#FFCA45',3,180);}}}
    for(const e of aliveList())if(this.nd(e)>1.02)eliminate(e,'VOOU!');},
  endCheck(){return aliveList().length<=1;},
  metric(e){return (e.ghost?e.survived:Host.elapsed)+e.ko*12+(aliveList().includes(e)?25:0);},
  detail(e){return (e.ghost?Math.round(e.survived)+'s vivo':aliveList().length===1?'ÚLTIMO EM PÉ!':'sobreviveu')+(e.ko?' • '+e.ko+' KO':'');},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':'segure o botão pra carregar!';},
  draw(){drawScene('sumo');
    const r=this.ms.r,t=Host.elapsed;
    // precipício/água POR CIMA do fundo (cache: gradiente tela cheia)
    if(!this._sea){const c=document.createElement('canvas');
      c.width=W;c.height=H;const x2=c.getContext('2d');
      const sea=x2.createRadialGradient(W/2,H/2,120,W/2,H/2,760);
      sea.addColorStop(0,'rgba(10,42,84,.80)');
      sea.addColorStop(.6,'rgba(7,28,64,.88)');
      sea.addColorStop(1,'rgba(4,14,38,.93)');
      x2.fillStyle=sea;x2.fillRect(0,0,W,H);this._sea=c;}
    actx.drawImage(this._sea,0,0);
    // ondas e espuma animadas no precipício
    actx.lineWidth=3;
    for(let i=0;i<26;i++){const wx=(i*197+t*(16+i%4*7))%(W+120)-60;
      const wy=70+(i*131)%(H-120)+Math.sin(t*1.6+i)*7;
      actx.strokeStyle='rgba(140,220,255,'+(.14+.16*Math.abs(Math.sin(t*2+i)))+')';
      actx.beginPath();actx.arc(wx,wy,16+(i%3)*9,Math.PI*.15,Math.PI*.85);actx.stroke();}
    actx.save();actx.translate(W/2,388);actx.scale(1,.62);
    // sombra da plataforma sobre o precipício (profundidade)
    actx.beginPath();actx.arc(0,34,r+6,0,7);actx.fillStyle='rgba(2,6,20,.65)';actx.fill();
    // espuma batendo na base da plataforma
    actx.beginPath();actx.arc(0,10,r+13+Math.sin(t*2.6)*3,0,7);
    actx.strokeStyle='rgba(190,240,255,.5)';actx.lineWidth=7;actx.stroke();
    // plataforma: a borda desenhada é EXATAMENTE a hitbox (raio r)
    const top=actx.createRadialGradient(-r*.35,-r*.4,30,0,0,r*1.1);
    top.addColorStop(0,'#FFE08A');top.addColorStop(.55,'#FFCA45');top.addColorStop(1,'#F59E0B');
    actx.beginPath();actx.arc(0,0,r,0,7);actx.fillStyle=top;actx.fill();
    actx.save();actx.beginPath();actx.arc(0,0,r,0,7);actx.clip();
    actx.save();actx.rotate(t*.12);
    for(let i=0;i<8;i++){actx.beginPath();actx.moveTo(0,0);
      actx.arc(0,0,r,i/8*Math.PI*2,(i+.5)/8*Math.PI*2);actx.closePath();
      actx.fillStyle=i%2?'rgba(255,255,255,.10)':'rgba(180,83,9,.12)';actx.fill();}
    actx.restore();
    actx.beginPath();actx.arc(0,0,r*.62,0,7);actx.strokeStyle='rgba(18,3,31,.35)';
    actx.lineWidth=6;actx.stroke();
    const cen=actx.createRadialGradient(-18,-18,6,0,0,r*.32);
    cen.addColorStop(0,'#FF8FB3');cen.addColorStop(1,'#E11D63');
    actx.beginPath();actx.arc(0,0,r*.3,0,7);actx.fillStyle=cen;actx.fill();
    actx.lineWidth=5;actx.strokeStyle='#100E24';actx.stroke();
    actx.font='30px "Fredoka"';actx.textAlign='center';actx.fillStyle='#FFF3D6';
    actx.fillText('★',0,11);
    actx.restore();
    // aro da borda = hitbox; racha e pisca no aviso de encolhimento
    const warn=this.ms.shrinkWarn;
    actx.beginPath();actx.arc(0,0,r-5,0,7);
    actx.lineWidth=11;
    actx.strokeStyle=warn?(Math.floor(t*9)%2?'#ff2222':'#FFCA45'):'#E85D1F';
    actx.stroke();
    actx.beginPath();actx.arc(0,0,r,0,7);
    actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
    if(warn){ // rachaduras na borda que vai cair
      actx.strokeStyle='rgba(16,14,36,.9)';actx.lineWidth=3.5;
      for(let i=0;i<22;i++){const a=i/22*Math.PI*2+Math.sin(i*7)*.06;
        const r0=r-26-((i*37)%18);
        actx.beginPath();actx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);
        actx.lineTo(Math.cos(a+.05)*(r-4),Math.sin(a+.05)*(r-4));actx.stroke();}
      actx.font='700 25px Fredoka';actx.textAlign='center';
      actx.fillStyle='#100E24';actx.fillText('⚠ A BORDA VAI CAIR!',2,-r-16);
      actx.fillStyle='#FFCA45';actx.fillText('⚠ A BORDA VAI CAIR!',0,-r-19);}
    // luzes na borda (dentro da hitbox)
    for(let i=0;i<28;i++){const a=i/28*Math.PI*2;
      actx.beginPath();actx.arc(Math.cos(a)*(r-18),Math.sin(a)*(r-18),4.5,0,7);
      actx.fillStyle=Math.floor(t*4+i)%2?'#FFF3D6':'#FF4F85';actx.fill();}
    // aviso do braço: sombra/área varrida 2s antes de entrar (e ao inverter)
    const ph=this.ms.phase||1;
    const armWarn=(ph===1&&t>=20-CONFIG.sumo.bracoAviso)||
      (ph===2&&t>=38-CONFIG.sumo.bracoAviso);
    if(armWarn){actx.save();actx.rotate(this.ms.armA);
      actx.fillStyle='rgba(255,34,34,'+(.16+.13*Math.sin(t*10))+')';
      for(const sd of[1,-1]){actx.save();actx.scale(sd,1);
        actx.fillRect(r*.3,-26,r*.68,52);actx.restore();}
      actx.restore();
      actx.font='700 25px Fredoka';actx.textAlign='center';
      const wy=warn?-r-52:-r-19;
      actx.fillStyle='#100E24';actx.fillText(ph===1?'⚠ O BRAÇO VAI ENTRAR!':'⚠ O BRAÇO VAI INVERTER!',2,wy+3);
      actx.fillStyle='#ff5d73';actx.fillText(ph===1?'⚠ O BRAÇO VAI ENTRAR!':'⚠ O BRAÇO VAI INVERTER!',0,wy);}
    // braço giratório (FASE 2+), com sombra projetada
    if(ph>=2){actx.save();actx.rotate(this.ms.armA);
      for(const sd of[1,-1]){actx.save();actx.scale(sd,1);
        const bg=actx.createLinearGradient(0,0,r,0);
        bg.addColorStop(0,'#7757F5');bg.addColorStop(1,'#FF4F85');
        actx.fillStyle='rgba(8,4,24,.5)';actx.fillRect(r*.3,12,r*.68,20);
        actx.fillStyle=bg;actx.fillRect(r*.3,-11,r*.68,22);
        actx.lineWidth=5;actx.strokeStyle='#100E24';actx.strokeRect(r*.3,-11,r*.68,22);
        actx.fillStyle='#FFF3D6';
        for(let i=0;i<5;i++)actx.fillRect(r*.38+i*r*.12,-11,9,22);
        actx.beginPath();actx.arc(r*.99,0,17,0,7);actx.fillStyle='#FFCA45';actx.fill();actx.stroke();
        actx.restore();}
      actx.restore();}
    actx.restore();
    if(r<300){actx.font='20px "Fredoka"';actx.textAlign='center';
      actx.fillStyle='#ff4757';actx.fillText('A PLATAFORMA TÁ SUMINDO!',W/2,96);}
  }},
{ id:'lava',name:'O CHÃO É LAVA',time:65,
  controls:'Joystick anda • botão = ombrada (atravessa buraco!)',
  objective:'Não fique no bloco que vai cair!',
  desc:'Aviso em 3 estágios: rachou, tremeu, avermelhou — SAI DAÍ!\nBlocos voltam da lava e os padrões de queda mudam. Último em pé vence!',
  init(){this.ms={cols:8,rows:5,tiles:[],nextWarn:3.2,phase:1,pattern:''};
    for(let i=0;i<8;i++)for(let j=0;j<5;j++)
      this.ms.tiles.push({i,j,st:0,t:0,total:1,stage:0});
    // spawns nos blocos dos cantos (2 = lados, 3 = triângulo, 4 = cantos)
    const tw=(W-88)/8,th=(H-112)/5;
    const cell=(i,j)=>[44+i*tw+tw/2,76+j*th+th/2];
    const spots=participants().length===2?[cell(0,2),cell(7,2)]:
      participants().length===3?[cell(0,0),cell(7,0),cell(3,4)]:
      [cell(0,0),cell(7,0),cell(0,4),cell(7,4)];
    participants().forEach((e,k)=>{const p=spots[k%spots.length];
      e.x=p[0];e.y=p[1];e.vx=e.vy=0;e.coyoteT=0;});},
  tileAt(x,y){const tw=(W-88)/8,th=(H-112)/5;
    const i=Math.floor((x-44)/tw),j=Math.floor((y-76)/th);
    if(i<0||i>7||j<0||j>4)return null;
    return this.ms.tiles[j*8+i];},
  // padrão de queda garantindo caminho: nunca apaga todos os alcançáveis
  pickWave(n){
    const ms=this.ms,alive=aliveList();
    const patterns=['anel','linha','xadrez','espiral','aleatorio'];
    const pat=pick(patterns);ms.pattern=pat;
    const cx=3.5,cy=2;
    let cand=ms.tiles.filter(t=>t.st===0);
    if(pat==='anel')cand=cand.filter(t=>{const d=Math.hypot(t.i-cx,(t.j-cy)*1.4);
      return d>1.6&&d<3.1;});
    else if(pat==='linha'){const horiz=Math.random()<.5,idx=irand(0,horiz?4:7);
      cand=cand.filter(t=>horiz?t.j===idx:t.i===idx);}
    else if(pat==='xadrez'){const par=irand(0,1);
      cand=cand.filter(t=>(t.i+t.j)%2===par);}
    else if(pat==='espiral'){const a0=rand(0,6.3);
      cand=cand.slice().sort((p,q)=>{
        const ap=Math.atan2(p.j-cy,p.i-cx)+Math.hypot(p.i-cx,p.j-cy)*.9;
        const aq=Math.atan2(q.j-cy,q.i-cx)+Math.hypot(q.i-cx,q.j-cy)*.9;
        return Math.abs(((ap-a0)%6.283+6.283)%6.283)-Math.abs(((aq-a0)%6.283+6.283)%6.283);});}
    else cand=cand.slice().sort(()=>Math.random()-.5);
    // embaralha dentro do padrão (espiral mantém a ordem)
    if(pat!=='espiral')cand.sort(()=>Math.random()-.5);
    const chosen=[];
    const safeAfter=extra=>ms.tiles.filter(t=>t.st===0&&!extra.includes(t));
    const reachableOk=extra=>{
      const safe=safeAfter(extra);
      if(safe.length<Math.max(6,alive.length+2))return false;
      // maior região conectada de blocos seguros precisa caber a galera
      const key=t=>t.i+','+t.j,set=new Set(safe.map(key)),seen=new Set();
      let best=0;
      for(const t of safe){if(seen.has(key(t)))continue;
        let size=0;const stack=[t];seen.add(key(t));
        while(stack.length){const c=stack.pop();size++;
          for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){
            const k=(c.i+di)+','+(c.j+dj);
            if(set.has(k)&&!seen.has(k)){seen.add(k);
              stack.push(ms.tiles[(c.j+dj)*8+(c.i+di)]);}}}
        best=Math.max(best,size);}
      if(best<Math.min(safe.length,alive.length+2))return false;
      // todo herói vivo tem bloco seguro a até 2 casas
      return alive.every(e=>{const ct=this.tileAt(e.x,e.y);
        if(!ct)return true;
        return safe.some(t=>Math.abs(t.i-ct.i)+Math.abs(t.j-ct.j)<=2);});
    };
    for(const t of cand){
      if(chosen.length>=n)break;
      if(reachableOk(chosen.concat(t)))chosen.push(t);
    }
    return chosen;
  },
  update(dt){const ms=this.ms;const ph=phaseCheck(ms,'A lava tá subindo mais rápido!');
    ms.nextWarn-=dt;
    const aliveTiles=ms.tiles.filter(t=>t.st===0);
    if(ms.nextWarn<=0&&aliveTiles.length>Math.max(6,aliveList().length+2)){
      ms.nextWarn=Math.max(.7,3.0-Host.elapsed*.022);
      const n=Math.min(ph===3?3:ph===2?2:1,aliveList().length<=2?2:3);
      const dur=Math.max(CONFIG.lava.avisoMin,CONFIG.lava.avisoBase-Host.elapsed*.008);
      for(const t of this.pickWave(n)){t.st=1;t.t=dur;t.total=dur;t.stage=1;
        Sound.beep(false);}
    }
    for(const t of ms.tiles){
      if(t.st===1){t.t-=dt;
        const frac=t.t/Math.max(.01,t.total);
        const stage=frac>.62?1:frac>.3?2:3; // rachado → tremendo → vermelho
        if(stage>t.stage){t.stage=stage;
          if(stage===2)Sound.thump(.18);else Sound.beep(true);}
        if(t.t<=0){t.st=2;t.t=CONFIG.lava.renasce;t.stage=0;
          const tw=(W-88)/8,th=(H-112)/5;
          burst(44+t.i*tw+tw/2,76+t.j*th+th/2,'#FF9F45',12,220);Sound.thump(.2);}}
      else if(t.st===2){t.t-=dt; // bloco renasce da lava
        if(t.t<=0){t.st=0;const tw=(W-88)/8,th=(H-112)/5;
          burst(44+t.i*tw+tw/2,76+t.j*th+th/2,'#FFCA45',8,160);}}}
    stepPhysics(dt,{bounds:'rect',speed:345,friction:2.0});
    for(const e of aliveList()){e.x=clamp(e.x,76,W-76);e.y=clamp(e.y,108,H-68);
      const t=this.tileAt(e.x,e.y);
      if(t&&t.st!==2)e.coyoteT=CONFIG.lava.coyote; // coyote time
      else e.coyoteT=Math.max(0,(e.coyoteT||0)-dt);
      // cai só sem coyote e sem estar de ombrada (dash atravessa o buraco)
      if((!t||t.st===2)&&e.coyoteT<=0&&e.dashT<=0)eliminate(e,'NA LAVA!');}},
  endCheck(){return aliveList().length<=1;},
  metric(e){return (e.ghost?e.survived:Host.elapsed)+e.ko*12+(aliveList().includes(e)?25:0);},
  detail(e){return (e.ghost?Math.round(e.survived)+'s vivo':'sobreviveu à lava')+(e.ko?' • '+e.ko+' KO':'');},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':'rachou, tremeu, avermelhou: SAI!';},
  draw(){drawScene('lava');
    const t=Host.elapsed,tw=(W-88)/8,th=(H-112)/5;
    // lava em código por cima do fundo: base quente + veios brilhantes
    if(!this._lg){const c=document.createElement('canvas');
      c.width=W;c.height=H;const x2=c.getContext('2d');
      const lg=x2.createLinearGradient(0,60,0,H);
      lg.addColorStop(0,'rgba(120,26,4,.62)');
      lg.addColorStop(.55,'rgba(168,42,6,.68)');
      lg.addColorStop(1,'rgba(92,16,2,.78)');
      x2.fillStyle=lg;x2.fillRect(0,0,W,H);this._lg=c;}
    actx.drawImage(this._lg,0,0);
    actx.lineWidth=3;
    for(let i=0;i<20;i++){ // veios de lava animados (poucos, sem repetir círculo)
      const y0=90+(i*97)%(H-140),ph=i*1.7;
      actx.strokeStyle='rgba(255,'+(120+((i*37)%90))+',40,'+(.35+.3*Math.sin(t*2.4+ph))+')';
      actx.beginPath();
      for(let x=0;x<=W;x+=64){
        const y=y0+Math.sin(x/150+t*1.3+ph)*13;
        x===0?actx.moveTo(x,y):actx.lineTo(x,y);}
      actx.stroke();}
    for(let i=0;i<22;i++){ // bolhas esparsas subindo
      const x=(i*173+Math.sin(t*1.8+i)*10)%W,y=(i*263-t*(12+i%4*6))%(H+40);
      actx.fillStyle=i%3?'rgba(255,110,30,.75)':'rgba(255,190,70,.8)';
      actx.beginPath();actx.arc(x,y<0?y+H+40:y,5+((i*7)%9)+Math.sin(t*3+i)*2,0,7);actx.fill();}
    for(const tl of this.ms.tiles){
      const x=44+tl.i*tw,y=76+tl.j*th;
      if(tl.st===2){ // vão: brilho forte nas bordas do buraco
        const gl=actx.createRadialGradient(x+tw/2,y+th/2,8,x+tw/2,y+th/2,tw*.72);
        gl.addColorStop(0,'rgba(255,190,70,.95)');gl.addColorStop(.55,'rgba(255,90,20,.75)');
        gl.addColorStop(1,'rgba(255,60,10,0)');
        actx.fillStyle=gl;actx.fillRect(x-14,y-14,tw+28,th+28);
        actx.strokeStyle='rgba(255,205,90,'+(.65+.3*Math.sin(t*6+tl.i+tl.j))+')';
        actx.lineWidth=4;actx.strokeRect(x+5,y+5,tw-10,th-10);
        continue;}
      const stage=tl.st===1?tl.stage:0;
      const shake=stage>=2?Math.sin(t*(stage===3?58:40)+tl.i*3+tl.j)*2.4:0;
      // altura do bloco: lateral escura embaixo + sombra
      actx.fillStyle='rgba(20,6,2,.8)';actx.fillRect(x+7+shake,y+16,tw-10,th-12);
      actx.fillStyle='#2A1A12';actx.fillRect(x+5+shake,y+11,tw-10,th-12);
      const tg=actx.createLinearGradient(x,y,x,y+th);
      if(stage===3&&(Math.floor(t*10)%2===0)){tg.addColorStop(0,'#FF8A7A');tg.addColorStop(1,'#DC2626');}
      else if(stage===3){tg.addColorStop(0,'#E85D4D');tg.addColorStop(1,'#B91C1C');}
      else if(stage===2){tg.addColorStop(0,'#9A6A4A');tg.addColorStop(1,'#6B4530');}
      else if((tl.i+tl.j)%2){tg.addColorStop(0,'#8A7264');tg.addColorStop(1,'#5C463C');}
      else{tg.addColorStop(0,'#9C8272');tg.addColorStop(1,'#685044');}
      actx.fillStyle=tg;
      if(stage===0&&drawAssetObj('cenarios/lava/objetos/bloco.png',x+tw/2,y+th/2-3,tw-6,th-6)){
        // textura do bloco da pasta; altura já desenhada embaixo
      }else{
        actx.fillRect(x+5+shake,y+4,tw-10,th-14);
        actx.strokeStyle='#100E24';actx.lineWidth=4;
        actx.strokeRect(x+5+shake,y+4,tw-10,th-14);
        actx.fillStyle='rgba(255,255,255,.16)';actx.fillRect(x+11+shake,y+9,tw-34,7);
        // textura de pedra: veios discretos
        actx.strokeStyle='rgba(16,14,36,.35)';actx.lineWidth=2;
        actx.beginPath();
        actx.moveTo(x+16+shake,y+th-26);actx.lineTo(x+tw*.45+shake,y+th-38);
        actx.lineTo(x+tw-24+shake,y+th-30);actx.stroke();}
      if(stage>=1){ // rachaduras (forma, além da cor)
        actx.strokeStyle='rgba(16,10,6,.92)';actx.lineWidth=3;
        const cxp=x+tw/2+shake,cyp=y+th/2;
        actx.beginPath();
        actx.moveTo(cxp-tw*.34,cyp-th*.3);actx.lineTo(cxp-tw*.1,cyp-th*.08);
        actx.lineTo(cxp-tw*.2,cyp+th*.18);actx.lineTo(cxp+tw*.05,cyp+th*.34);
        actx.moveTo(cxp-tw*.1,cyp-th*.08);actx.lineTo(cxp+tw*.22,cyp-th*.26);
        actx.lineTo(cxp+tw*.36,cyp-th*.05);
        actx.moveTo(cxp-tw*.2,cyp+th*.18);actx.lineTo(cxp+tw*.3,cyp+th*.28);
        actx.stroke();
        if(stage===3){actx.fillStyle='#FFFFFF';actx.font='700 30px Fredoka';
          actx.textAlign='center';actx.fillText('!',cxp,cyp+11);}
        else if(stage===2){actx.fillStyle='rgba(255,255,255,.9)';
          actx.font='700 22px Fredoka';actx.textAlign='center';
          actx.fillText('!',cxp,cyp+8);}}
    }
  }},
{ id:'bomba',name:'PEGA-PEGA EXPLOSIVO',time:60,
  controls:'Joystick anda • encoste pra passar a bomba!',
  objective:'Passe a bomba antes que ela exploda!',
  desc:'Portador corre mais e a ombrada dele alcança longe — mas não dá\npra devolver pra quem te passou! Caixas pra fintar e TNT que explode\nde verdade. Sobraram 2? DUELO FINAL em arena menor!',
  init(){this.ms={fuse:8,fuseMax:8,passCd:0,respawn:0,phase:1,booms:0,
      lastPasser:null,noReturnT:0,duel:false,beepT:0,
      crates:[{x:300,y:212,w:86,h:62},{x:980,y:212,w:86,h:62},
              {x:300,y:544,w:86,h:62},{x:980,y:544,w:86,h:62},
              {x:640,y:378,w:96,h:66}],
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
    stepPhysics(dt,{bounds:'rect',speed:360});
    // caixas e TNT: obstáculo baixo pra fintar (colisão círculo×retângulo)
    for(const e of aliveList()){
      for(const c of ms.crates.concat(ms.tnts.filter(t=>!t.dead))){
        const hw=(c.w||54)/2,hh=(c.h||54)/2;
        const nx=clamp(e.x,c.x-hw,c.x+hw),ny=clamp(e.y,c.y-hh,c.y+hh);
        let dx=e.x-nx,dy=e.y-ny;const d=Math.hypot(dx,dy);
        if(d<e.r){if(d===0){dx=0;dy=-1;}
          const push=(e.r-d)/(d||1);
          e.x+=dx*push;e.y+=dy*push;
          const vn=e.vx*(dx/(d||1))+e.vy*(dy/(d||1));
          if(vn<0){e.vx-=vn*dx/(d||1);e.vy-=vn*dy/(d||1);}}}}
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
    // caixas baixas (imagem da pasta se houver, senão desenhada)
    for(const c of ms.crates){
      actx.fillStyle='rgba(8,4,24,.5)';
      actx.fillRect(c.x-c.w/2+5,c.y+c.h/2-6,c.w,12);
      if(!drawAssetObj('cenarios/bomba/objetos/caixa.png',c.x,c.y,c.w+14,c.h+14)){
        actx.fillStyle='#8A5A33';actx.fillRect(c.x-c.w/2,c.y-c.h/2,c.w,c.h);
        actx.strokeStyle='#100E24';actx.lineWidth=4;
        actx.strokeRect(c.x-c.w/2,c.y-c.h/2,c.w,c.h);
        actx.strokeStyle='rgba(16,14,36,.55)';actx.lineWidth=3;
        actx.beginPath();
        actx.moveTo(c.x-c.w/2,c.y-c.h/2);actx.lineTo(c.x+c.w/2,c.y+c.h/2);
        actx.moveTo(c.x+c.w/2,c.y-c.h/2);actx.lineTo(c.x-c.w/2,c.y+c.h/2);
        actx.stroke();}}
    // TNT que explode de verdade
    for(const tnt of ms.tnts){if(tnt.dead)continue;
      const pulso=1+Math.sin(t*5+tnt.x)*.05;
      if(!drawAssetObj('cenarios/bomba/objetos/tnt.png',tnt.x,tnt.y,62*pulso,62*pulso)){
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
      drawAssetObj('cenarios/bomba/objetos/bomba.png',holder.x+34,holder.y-34,52*pulse,52*pulse);
      // número só até 3s: no fim, só o som acelera (sem revelar o segundo)
      actx.font='24px "Fredoka"';actx.textAlign='center';
      const rotulo=ms.fuse>=3?'💣 '+Math.ceil(ms.fuse):'💣 !!!';
      actx.fillStyle='#100E24';actx.fillText(rotulo,holder.x+2,holder.y-64);
      actx.fillStyle='#FFFFFF';actx.fillText(rotulo,holder.x,holder.y-66);}}
},
{ id:'colina',name:'REI DA COLINA',time:55,
  objective:'Fique no círculo dourado pra pontuar!',
  desc:'Quem fica na colina acumula pontos — e vira alvo de todo mundo.\nOmbrada pra derrubar o rei e roubar a coroa!',
  init(){this.ms={hx:W/2,hy:H/2};spawnCircle(330);},
  update(dt){const ms=this.ms;
    ms.hx=W/2+Math.sin(Host.elapsed*.32)*300;
    ms.hy=H/2+Math.sin(Host.elapsed*.47)*165;
    stepPhysics(dt,{bounds:'rect'});
    for(const e of aliveList())if(((e.x-ms.hx)/140)**2+((e.y-ms.hy)/115)**2<1){
      e.insideT+=dt;e.metric=e.insideT*10;
      if(Math.random()<dt*2)burst(e.x,e.y-30,'#FFCA45',2,90);}},
  metric(e){return Math.round(e.insideT*10)+e.ko*3;},
  detail(e){return Math.round(e.insideT)+'s na colina';},
  padSub(e){return Math.round(e.insideT)+'s na colina • fique no dourado!';},
  draw(){drawFloor('#0d2b33','#123842');drawWalls('#42DDB0');
    const ms=this.ms,pulse=1+Math.sin(Host.elapsed*4)*.03;
    actx.save();actx.translate(ms.hx,ms.hy);actx.scale(pulse,pulse*.82);
    actx.beginPath();actx.arc(0,10,140,0,7);actx.fillStyle='#100E24';actx.fill();
    actx.beginPath();actx.arc(0,0,140,0,7);actx.fillStyle='#FFCA45';actx.fill();
    actx.lineWidth=7;actx.strokeStyle='#100E24';actx.stroke();
    actx.beginPath();actx.arc(0,0,104,0,7);actx.fillStyle='#ffe98a';actx.fill();
    actx.lineWidth=4;actx.stroke();
    actx.restore();
    // coroa pixel no centro
    actx.fillStyle='#FF9F45';actx.strokeStyle='#100E24';actx.lineWidth=4;
    const cx=ms.hx,cy=ms.hy-6+Math.sin(Host.elapsed*3)*5;
    actx.beginPath();actx.moveTo(cx-34,cy+16);actx.lineTo(cx-34,cy-14);actx.lineTo(cx-14,cy+2);
    actx.lineTo(cx,cy-22);actx.lineTo(cx+14,cy+2);actx.lineTo(cx+34,cy-14);actx.lineTo(cx+34,cy+16);
    actx.closePath();actx.fill();actx.stroke();}
},
{ id:'estrelas',name:'CAÇA ÀS ESTRELAS',time:55,
  objective:'Pegue estrelas e roube as dos amigos!',
  desc:'Estrela no bolso vale ponto. Ombrada faz o amigo derrubar\naté 2 estrelas. Quem terminar com mais, vence!',
  init(){this.ms={spawnT:0};spawnCircle(310);
    for(let i=0;i<5;i++)this.spawnStar();},
  spawnStar(x,y){Host.pickups.push({kind:'star',
    x:x!=null?x:rand(120,W-120),y:y!=null?y:rand(130,H-110),t:rand(0,6)});},
  onHit(victim,attacker){if(victim.stars>0&&attacker){
    const drop=Math.min(2,victim.stars);victim.stars-=drop;
    for(let i=0;i<drop;i++)this.spawnStar(
      clamp(victim.x+rand(-90,90),90,W-90),clamp(victim.y+rand(-80,80),110,H-90));
    floater(victim.x,victim.y-52,'DERRUBOU '+drop+'!','#FFCA45');Sound.coin();}},
  update(dt){const ms=this.ms;ms.spawnT-=dt;
    if(ms.spawnT<=0){ms.spawnT=1.5;
      if(Host.pickups.filter(p=>p.kind==='star').length<6)this.spawnStar();}
    stepPhysics(dt,{bounds:'rect'});
    for(const p of Host.pickups){p.t+=dt;
      for(const e of aliveList())if(!p.dead&&dist(e.x,e.y,p.x,p.y)<e.r+18){
        p.dead=true;e.stars++;e.stats.stars++;e.metric=e.stars*10;
        burst(p.x,p.y,'#FFCA45',12,220);Sound.coin();
        floater(e.x,e.y-48,'★ '+e.stars,'#FFCA45');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:45});}}
    Host.pickups=Host.pickups.filter(p=>!p.dead);
    aliveList().forEach(e=>e.metric=e.stars*10);},
  metric(e){return e.stars*10;},
  detail(e){return e.stars+' estrela(s) no bolso';},
  padSub(e){return '★ '+e.stars+' • ombrada rouba estrela!';},
  draw(){drawFloor('#1c1145','#251759');drawWalls('#FFCA45');
    for(const p of Host.pickups){if(p.kind!=='star')continue;
      const bob=Math.sin(p.t*4)*6,s=21+Math.sin(p.t*6)*3;
      actx.save();actx.translate(p.x,p.y+bob);actx.rotate(Math.sin(p.t*2)*.25);
      actx.fillStyle='#100E24';starPath(s+4);actx.fill();
      actx.fillStyle='#FFCA45';starPath(s);actx.fill();
      actx.fillStyle='#FFFFFF';starPath(s*.45);actx.fill();actx.restore();}}
},
{ id:'meteoros',name:'CHUVA DE METEOROS',time:60,
  objective:'Desvie dos meteoros! 3 vidas por herói.',
  desc:'O alvo vermelho mostra onde vai cair. Saia de baixo!\nEmpurrar o amigo pro alvo é… estratégia. Último vivo vence!',
  init(){this.ms={spawnT:1.2,meteors:[]};spawnCircle(300);},
  update(dt){const ms=this.ms;ms.spawnT-=dt;
    if(ms.spawnT<=0){ms.spawnT=Math.max(.42,1.25-Host.elapsed*.013);
      const target=Math.random()<.55&&aliveList().length?pick(aliveList()):null;
      ms.meteors.push({x:target?clamp(target.x+rand(-70,70),90,W-90):rand(100,W-100),
        y:target?clamp(target.y+rand(-60,60),110,H-90):rand(120,H-100),
        t:0,warn:Math.max(.8,1.05-Host.elapsed*.004),r:rand(56,82)});}
    stepPhysics(dt,{bounds:'rect',speed:360});
    for(const m of ms.meteors){m.t+=dt;
      if(m.t>=m.warn&&!m.hit){m.hit=true;Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+5);
        burst(m.x,m.y,'#FF9F45',26,420);burst(m.x,m.y,'#7757F5',14,300);Sound.explosion();
        for(const e of aliveList())if(dist(e.x,e.y,m.x,m.y)<m.r*.95+e.r*.4&&e.invuln<=0){
          e.lives--;e.invuln=1.4;e.stun=Math.max(e.stun,.7);e.squash=.4;
          const a=Math.atan2(e.y-m.y,e.x-m.x);e.vx+=Math.cos(a)*520;e.vy+=Math.sin(a)*520;
          floater(e.x,e.y-52,e.lives>0?'AI! '+e.lives+' vida(s)':'JÁ ERA!','#ff8fa3');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:160});
          if(e.lives<=0)eliminate(e,'METEORADO!');}}}
    ms.meteors=ms.meteors.filter(m=>m.t<m.warn+.35);},
  endCheck(){return aliveList().length<=1;},
  metric(e){return Math.round((e.ghost?e.survived:Host.elapsed)+Math.max(0,e.lives)*14+(aliveList().includes(e)?25:0));},
  detail(e){return e.ghost?Math.round(e.survived)+'s vivo':'sobreviveu com '+Math.max(0,e.lives)+' vida(s)';},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':'♥'.repeat(Math.max(0,e.lives))+' • saia do alvo vermelho!';},
  draw(){drawFloor('#14082e','#1b0d3d');drawWalls('#7757F5');
    for(const m of this.ms.meteors){
      if(!m.hit){const p=m.t/m.warn;
        actx.beginPath();actx.arc(m.x,m.y,m.r,0,7);
        actx.fillStyle='rgba(255,71,87,'+(.14+p*.22)+')';actx.fill();
        actx.lineWidth=4;actx.strokeStyle='#ff4757';actx.stroke();
        actx.beginPath();actx.arc(m.x,m.y,m.r*p,0,7);
        actx.strokeStyle='#FFCA45';actx.stroke();
        // meteoro descendo
        const mx=m.x+ (1-p)*190,my=m.y-(1-p)*300;
        actx.strokeStyle='rgba(255,138,61,.8)';actx.lineWidth=9;
        actx.beginPath();actx.moveTo(mx+52,my-82);actx.lineTo(mx,my);actx.stroke();
        actx.beginPath();actx.arc(mx,my,20,0,7);actx.fillStyle='#5b3a8c';actx.fill();
        actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
        actx.fillStyle='#FF9F45';actx.beginPath();actx.arc(mx-6,my-5,8,0,7);actx.fill();
      }else{actx.beginPath();actx.arc(m.x,m.y,m.r*(1+(m.t-m.warn)*1.6),0,7);
        actx.fillStyle='rgba(255,138,61,.35)';actx.fill();}}}
},
{ id:'estatua',name:'ESTÁTUA MUSICAL',time:60,noExtras:true,
  controls:'Dance andando • quando parar a música, CONGELE!',
  objective:'Dance! Quando a música parar, congele!',
  desc:'Enquanto toca, dance pra pontuar. Parou a música?\nQuem se mexer perde vida. 3 vidas por herói!',
  init(){this.ms={phase:'dance',t:rand(2.6,4),freezes:0,freezeLen:2};spawnCircle(300);
    participants().forEach(e=>e.lives=3);},
  update(dt){const ms=this.ms;ms.t-=dt;
    if(ms.phase==='dance'&&ms.t<=0){ms.phase='freeze';ms.t=ms.freezeLen=rand(1.9,2.8);ms.freezes++;
      announce('CONGELA!','Ninguém se mexe!','#42DDB0');Sound.beep(true);
      participants().forEach(e=>{if(!e.isHost)sendTo(e.id,{k:'vib',ms:70});});}
    else if(ms.phase==='freeze'&&ms.t<=0){ms.phase='dance';ms.t=rand(2.4,3.8);
      announce('DANÇA!','','#FFCA45');Sound.coin();
      aliveList().forEach(e=>e.insideT+=8);}
    stepPhysics(dt,{bounds:'rect',speed:350,friction:ms.phase==='freeze'?4.2:2.1});
    for(const e of aliveList()){
      const speed=Math.hypot(e.vx,e.vy),inp=Math.hypot(e.input.x,e.input.y);
      if(ms.phase==='dance')e.insideT+=dt*clamp(speed/320,0,1.2)*3;
      else if(ms.t<ms.freezeLen-.55&&(speed>215||e.dashT>0)&&e.invuln<=0){
        e.lives--;e.invuln=ms.t+.6;e.stun=Math.max(e.stun,.5);e.squash=.4;
        floater(e.x,e.y-54,e.lives>0?'MEXEU! '+e.lives+' vida(s)':'MEXEU DEMAIS!','#ff8fa3');
        burst(e.x,e.y,'#ff4757',16,280);Sound.splat();Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+3);
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:170});
        if(e.lives<=0)eliminate(e,'VIROU ESTÁTUA!');}}
    aliveList().forEach(e=>e.metric=Math.round(e.insideT)+e.lives*10);},
  endCheck(){return aliveList().length<=1;},
  metric(e){return Math.round(e.insideT)+Math.max(0,e.lives)*10+(aliveList().includes(e)?20:0);},
  detail(e){return Math.round(e.insideT)+' pts de dança • '+Math.max(0,e.lives)+' vida(s)';},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':
    this.ms.phase==='freeze'?'CONGELA! Não se mexa!':'♥'.repeat(Math.max(0,e.lives))+' • dance pra pontuar!';},
  draw(){const ms=this.ms;
    const cols=['#FF4F85','#42DDB0','#FFCA45','#FF9F45','#7757F5','#FFFFFF'];
    const cell=106,beat=ms.phase==='dance'?Math.floor(Host.elapsed*3.2):0;
    for(let i=0;i<W/cell+1;i++)for(let j=0;j<H/cell+1;j++){
      actx.fillStyle=ms.phase==='freeze'?'#241a3d':cols[(i+j*2+beat)%6];
      actx.globalAlpha=ms.phase==='freeze'?.9:.34;
      actx.fillRect(i*cell,j*cell,cell,cell);}
    actx.globalAlpha=1;drawWalls('#FF4F85');
    // globo de espelhos
    const gx=W/2,gy=104+Math.sin(Host.elapsed*2)*5;
    actx.strokeStyle='rgba(255,243,214,.7)';actx.lineWidth=3;
    actx.beginPath();actx.moveTo(gx,58);actx.lineTo(gx,gy-34);actx.stroke();
    actx.beginPath();actx.arc(gx,gy,36,0,7);actx.fillStyle='#d9d9f2';actx.fill();
    actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
    for(let i=0;i<14;i++){actx.fillStyle=cols[(i+beat)%6];
      actx.fillRect(gx-28+(i*37)%56,gy-26+(i*23)%50,9,9);}
    actx.font='30px "Fredoka"';actx.textAlign='center';
    const txt=ms.phase==='freeze'?'CONGELA!':'♪ DANÇA! ♪';
    actx.fillStyle='#100E24';actx.fillText(txt,W/2+4,196);
    actx.fillStyle=ms.phase==='freeze'?'#42DDB0':'#FFCA45';actx.fillText(txt,W/2,192);}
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
    participants().forEach(e=>{e.lives=C.vidas;e.tkHits=0;
      e.invuln=C.escudoNascimento;e.spawnShieldT=C.escudoNascimento;
      e.tankAng=e.face>0?0:Math.PI;});},
  aim(e){const d=Math.hypot(e.input.x,e.input.y);
    return d>.15?{x:e.input.x/d,y:e.input.y/d}
      :{x:Math.cos(e.tankAng||0),y:Math.sin(e.tankAng||0)};},
  onDash(e){const a=this.aim(e);
    e.dashCd=CONFIG.dashCd.tanque+(e.isBot?rand(.55,1.15):0);
    const spd=CONFIG.tanque.tiroVel+((this.ms.phase||1)-1)*CONFIG.tanque.tiroVelPorFase;
    this.ms.shots.push({x:e.x+a.x*46,y:e.y+a.y*46,vx:a.x*spd,vy:a.y*spd,
      from:e.id,t:0,bounces:0,trail:[]});
    this.ms.flashes.push({x:e.x+a.x*52,y:e.y+a.y*52,ang:Math.atan2(a.y,a.x),t:0});
    e.vx-=a.x*80;e.vy-=a.y*80;e.squash=-.14;
    burst(e.x+a.x*50,e.y+a.y*50,'#FFCA45',8,260);Sound.pop();
    return true;},
  mark(x,y,col){this.ms.marks.push({x,y,t:0,col:col||'#2b2b3d'});
    if(this.ms.marks.length>42)this.ms.marks.shift();},
  update(dt){const ms=this.ms;const ph=phaseCheck(ms,'Os blocos começaram a orbitar!');
    if(ph>=2)for(const b of ms.blocks){if(b.dead)continue;
      const amp=ph===3?40:26,sp=ph===3?.8:.5;
      b.x=b.bx+Math.sin(Host.elapsed*sp+b.bx*.01)*amp;
      b.y=b.by+Math.cos(Host.elapsed*sp*1.13+b.by*.01)*amp*.72;}
    stepPhysics(dt,{bounds:'rect',speed:335});
    // torre acompanha a mira (input) ou o movimento
    for(const e of aliveList()){
      const d=Math.hypot(e.input.x,e.input.y);
      let want=null;
      if(d>.15)want=Math.atan2(e.input.y,e.input.x);
      else if(Math.hypot(e.vx,e.vy)>70)want=Math.atan2(e.vy,e.vx);
      if(want!=null){let da=want-(e.tankAng||0);
        da=Math.atan2(Math.sin(da),Math.cos(da));
        e.tankAng=(e.tankAng||0)+clamp(da,-dt*9,dt*9);}}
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
          burst(s.x,s.y,'#4dc9ff',10,240);Sound.boing();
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
      actx.beginPath();actx.arc(b.x,b.y+9,b.r,0,7);actx.fillStyle='#100E24';actx.fill();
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
      // rastro do projétil
      if(s.trail.length>1){actx.save();actx.lineCap='round';
        for(let i=1;i<s.trail.length;i++){
          actx.strokeStyle='rgba(255,180,60,'+(i/s.trail.length*.5)+')';
          actx.lineWidth=2+i*.7;actx.beginPath();
          actx.moveTo(s.trail[i-1].x,s.trail[i-1].y);
          actx.lineTo(s.trail[i].x,s.trail[i].y);actx.stroke();}
        actx.restore();}
      actx.beginPath();actx.arc(s.x,s.y,9,0,7);actx.fillStyle='#FFCA45';actx.fill();
      actx.lineWidth=3;actx.strokeStyle='#100E24';actx.stroke();
      actx.beginPath();actx.arc(s.x,s.y,4,0,7);actx.fillStyle='#FFFFFF';actx.fill();}}
},
{ id:'queimada',name:'QUEIMADA MALUCA',time:70,
  controls:'Pegue a bola • SEGURE pra carregar • botão na hora = AGARRAR!',
  objective:'Queime os amigos com a bola! 3 vidas por herói.',
  desc:'Bolas na quadra e proteção inicial! Segure o botão pra\ncarregar o arremesso. Bola brilhando é perigosa — aperte o\nbotão no instante do impacto pra AGARRAR e atordoar quem lançou!',
  init(){const C=CONFIG.queimada;
    this.ms={balls:[],phase:1};spawnCorners(520,235);
    // 2 heróis = 2 bolas; 3-4 heróis = 3 bolas (mais que isso vira loteria)
    const nBolas=participants().length<=2?2:3;
    this.ms.bolasMax=participants().length+1;
    for(let i=0;i<nBolas;i++){const a=i/nBolas*Math.PI*2-Math.PI/2;
      this.ms.balls.push({x:W/2+Math.cos(a)*240,y:H/2+Math.sin(a)*160,
        vx:0,vy:0,st:'free',holder:null,from:null,t:0});}
    participants().forEach(e=>{e.lives=3;e.qHits=0;e.qCatch=0;e.ball=null;
      e.catchAt=-9;e.invuln=C.protecaoInicial;e.spawnShieldT=C.protecaoInicial;});},
  aim(e){const d=Math.hypot(e.input.x,e.input.y);
    return d>.15?{x:e.input.x/d,y:e.input.y/d}:{x:e.face,y:0};},
  onDash(e,carga){if(!e.ball)return false; // sem bola: ombrada normal
    const C=CONFIG.queimada,a=this.aim(e),b=e.ball;
    const cf=carga==null?.55:clamp(carga,0,1); // bot/toque direto = força média
    b.st='fly';b.from=e.id;b.holder=null;b.t=0;
    const pw=C.arremessoMin+(C.arremessoMax-C.arremessoMin)*cf+
      ((this.ms.phase||1)-1)*C.arremessoPorFase;
    b.vx=a.x*pw+e.vx*.25;b.vy=a.y*pw+e.vy*.25;
    b.x=e.x+a.x*34;b.y=e.y+a.y*34;
    e.ball=null;e.dashCd=CONFIG.dashCd.queimada;e.squash=-.14;
    Sound.dash();burst(b.x,b.y,cf>.75?'#FFCA45':'#ff5964',cf>.75?14:6,220);
    if(cf>.75)floater(e.x,e.y-54,'ARREMESSO CARREGADO!','#FFCA45');
    return true;},
  giveBall(b,e,caught){b.st='held';b.holder=e.id;b.from=null;b.vx=b.vy=0;e.ball=b;
    Sound.pop();
    if(!caught)floater(e.x,e.y-50,'PEGUEI!','#4dc9ff');
    if(!e.isHost)sendTo(e.id,{k:'vib',ms:caught?[60,40,120]:45});},
  update(dt){const ms=this.ms,C=CONFIG.queimada;const before=ms.phase||1;
    const ph=phaseCheck(ms,'Entrou mais uma bola na quadra!');
    if(ph>before)for(let i=0;i<C.bolasPorFase&&ms.balls.length<(ms.bolasMax||5);i++)
      ms.balls.push({x:W/2+rand(-260,260),y:130+i*(H-260),vx:rand(-160,160),
        vy:i?-200:200,st:'fly',holder:null,from:null,t:0});
    stepPhysics(dt,{bounds:'rect',speed:350});
    // bot solta a carga na hora marcada; segurar demais dispara sozinho
    for(const e of aliveList())
      if(e.chargeStart!=null&&((e.isBot&&e.chargeReleaseAt&&Host.elapsed>=e.chargeReleaseAt)||
         Host.elapsed-e.chargeStart>1.2))dashRelease(e);
    for(const b of ms.balls){
      const spd=Math.hypot(b.vx,b.vy);
      if(b.st==='held'){
        const holder=participants().find(o=>o.id===b.holder);
        if(!holder||!holder.alive||holder.ghost){b.st='free';b.holder=null;
          if(holder)holder.ball=null;continue;}
        const a=this.aim(holder);
        b.x=holder.x+a.x*36;b.y=holder.y+a.y*36-6;
        continue;}
      b.t+=dt;
      const damp=Math.exp(-(b.st==='fly'?.32:1.5)*dt);
      b.vx*=damp;b.vy*=damp;
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(b.x<47){b.x=47;b.vx=Math.abs(b.vx)*.78;b.st='free';}
      if(b.x>W-47){b.x=W-47;b.vx=-Math.abs(b.vx)*.78;b.st='free';}
      if(b.y<83){b.y=83;b.vy=Math.abs(b.vy)*.78;b.st='free';}
      if(b.y>H-47){b.y=H-47;b.vy=-Math.abs(b.vy)*.78;b.st='free';}
      if(b.st==='fly'&&b.t>.95)b.st='free';
      for(const e of aliveList()){
        if(dist(e.x,e.y,b.x,b.y)>e.r+16)continue;
        const fast=b.st==='fly'&&spd>C.bolaPerigosa;
        if(fast&&e.id!==b.from&&e.invuln<=0){
          // AGARRAR no tempo certo: botão apertado há <= janelaAgarrar
          if(!e.ball&&Host.elapsed-(e.catchAt!=null?e.catchAt:-9)<=C.janelaAgarrar){
            const thrower=participants().find(o=>o.id===b.from);
            e.qCatch=(e.qCatch||0)+1;e.catchAt=-9;e.squash=-.2;
            burst(e.x,e.y,'#42DDB0',24,360);Sound.coin();
            floater(e.x,e.y-58,'AGARROU! 🧤','#42DDB0');
            if(thrower&&thrower.alive&&!thrower.ghost){
              thrower.stun=Math.max(thrower.stun,C.atordoaLancador);
              thrower.squash=.4;
              floater(thrower.x,thrower.y-58,'ATORDOADO!','#ff8fa3');
              burst(thrower.x,thrower.y,'#FFCA45',14,280);
              if(!thrower.isHost)sendTo(thrower.id,{k:'vib',ms:150});}
            this.giveBall(b,e,true);
            break;}
          const thrower=participants().find(o=>o.id===b.from);
          if(thrower)thrower.qHits++;
          e.lives--;e.invuln=1.5;e.stun=Math.max(e.stun,.45);e.squash=.42;
          const d=spd||1;e.vx+=b.vx/d*470;e.vy+=b.vy/d*470;
          burst(e.x,e.y,'#ff5964',20,340);Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+4);
          Sound.splat();
          floater(e.x,e.y-58,e.lives>0?'QUEIMOU! '+e.lives+' vida(s)':'QUEIMADO DE VEZ!','#ff8fa3');
          if(thrower)floater(thrower.x,thrower.y-58,'+QUEIMADA','#FFCA45');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:170});
          b.st='free';b.from=null;
          b.vx=-b.vx*.32+rand(-90,90);b.vy=-b.vy*.32+rand(-90,90);
          if(e.lives<=0){if(e.ball){e.ball.st='free';e.ball.holder=null;e.ball=null;}
            e.lastHitBy=thrower?thrower.id:null;e.lastHitT=Host.elapsed;
            eliminate(e,'QUEIMOU!');}
          break;}
        if(!fast&&!e.ball&&!(b.st==='fly'&&e.id===b.from&&b.t<.3)){
          this.giveBall(b,e);break;}
      }}
    aliveList().forEach(e=>e.metric=e.qHits*15+(e.qCatch||0)*8+
      Math.max(0,e.lives)*10+25);},
  endCheck(){return aliveList().length<=1;},
  metric(e){return e.qHits*15+(e.qCatch||0)*8+Math.max(0,e.lives)*10+
    (aliveList().includes(e)?25:Math.round(e.survived*.4));},
  detail(e){return e.qHits+' queimada(s) • '+(e.qCatch||0)+' agarrada(s) • '+
    (e.ghost?Math.round(e.survived)+'s vivo':Math.max(0,e.lives)+' vida(s)');},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':
    e.ball?'SEGURE pra carregar o arremesso!':
    '♥'.repeat(Math.max(0,e.lives))+' • pegue uma bola ou AGARRE na hora!';},
  draw(){drawScene('queimada');
    // respiro visual: glow difuso no centro + estrela pintada no piso
    actx.drawImage(glowSprite('rgba(140,230,255,.20)'),
      W/2-560,H/2-560,1120,1120);
    actx.save();actx.translate(W/2,H/2);actx.globalAlpha=.16;actx.fillStyle='#FFF3D6';
    actx.beginPath();
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?34:82;
      const px=Math.cos(a)*r,py=Math.sin(a)*r;i?actx.lineTo(px,py):actx.moveTo(px,py);}
    actx.closePath();actx.fill();actx.restore();actx.globalAlpha=1;
    // quadra de queimada
    actx.strokeStyle='rgba(255,243,214,.5)';actx.lineWidth=5;
    actx.beginPath();actx.moveTo(W/2,76);actx.lineTo(W/2,H-40);actx.stroke();
    actx.beginPath();actx.arc(W/2,H/2,118,0,7);actx.stroke();
    actx.strokeStyle='rgba(0,187,249,.55)';
    actx.beginPath();actx.arc(40,H/2,168,-1.1,1.1);actx.stroke();
    actx.beginPath();actx.arc(W-40,H/2,168,Math.PI-1.1,Math.PI+1.1);actx.stroke();
    for(const e of aliveList()){
      if(e.ball){actx.strokeStyle='rgba(77,201,255,'+(.55+Math.sin(Host.elapsed*7)*.3)+')';
        actx.lineWidth=4;actx.beginPath();actx.arc(e.x,e.y,e.r+11,0,7);actx.stroke();}}
    for(const b of this.ms.balls){
      const spd=Math.hypot(b.vx,b.vy);
      const perigosa=b.st==='fly'&&spd>CONFIG.queimada.bolaPerigosa;
      if(perigosa){ // bola perigosa BRILHA: rastro + anel vermelho pulsante
        actx.strokeStyle='rgba(255,89,100,.65)';actx.lineWidth=8;actx.lineCap='round';
        actx.beginPath();actx.moveTo(b.x-b.vx*.08,b.y-b.vy*.08);actx.lineTo(b.x,b.y);actx.stroke();
        const pulse=1+Math.sin(Host.elapsed*14)*.18;
        actx.drawImage(glowSprite('rgba(255,90,100,.55)'),
          b.x-44*pulse,b.y-44*pulse,88*pulse,88*pulse);
        actx.beginPath();actx.arc(b.x,b.y,23*pulse,0,7);
        actx.lineWidth=5;actx.strokeStyle='#ff2233';actx.stroke();}
      actx.beginPath();actx.arc(b.x,b.y+5,16,0,7);actx.fillStyle='rgba(18,3,31,.45)';actx.fill();
      actx.save();
      if(!perigosa&&b.st!=='held')actx.globalAlpha=.72; // bola segura: apagada
      const drew=drawAssetObj('cenarios/queimada/objetos/bola.png',b.x,b.y,38,38);
      actx.restore();
      if(drew)continue;
      const bg3=actx.createRadialGradient(b.x-6,b.y-7,3,b.x,b.y,18);
      bg3.addColorStop(0,'#FFD1DC');bg3.addColorStop(.45,b.st==='held'?'#ff8fa3':'#ff4757');
      bg3.addColorStop(1,'#C9184A');
      actx.beginPath();actx.arc(b.x,b.y,16,0,7);
      actx.fillStyle=bg3;actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
      actx.strokeStyle='#FFFFFF';actx.lineWidth=4;
      actx.beginPath();actx.arc(b.x,b.y,10,-.7,.9);actx.stroke();
      actx.beginPath();actx.arc(b.x,b.y,10,Math.PI-.7,Math.PI+.9);actx.stroke();
      actx.fillStyle='rgba(255,255,255,.75)';
      actx.beginPath();actx.arc(b.x-5,b.y-6,4,0,7);actx.fill();}}
},
{ id:'bandeira',name:'CAPTURE A BANDEIRA',time:70,
  objective:'Pegue a bandeira e leve até a SUA base!',
  desc:'A bandeira fica no meio. Quem carrega fica mais lento\n— e um encostão faz derrubar. Cada entrega vale ponto!',
  init(){const corners=[{x:155,y:155},{x:W-155,y:155},
      {x:155,y:H-155},{x:W-155,y:H-155}];
    this.ms={bases:corners,flag:{x:W/2,y:H/2,carrier:null,dropCd:0,
      noPick:null,noPickT:0}};
    participants().forEach((e,i)=>{e.base=i%4;e.flags=0;e.carrying=false;
      const b=corners[e.base],off=Math.floor(i/4);
      e.x=b.x+(off%3-1)*64;e.y=b.y+(Math.floor(off/3)%2?58:-10);
      e.vx=e.vy=0;e.face=e.x<W/2?1:-1;});},
  dropFlag(e,reason){const f=this.ms.flag;
    f.carrier=null;f.x=clamp(e.x,90,W-90);f.y=clamp(e.y,100,H-90);
    f.dropCd=.75;f.noPick=e.id;f.noPickT=1.3;e.carrying=false;
    floater(e.x,e.y-56,reason||'DERRUBOU A BANDEIRA!','#FFCA45');
    burst(f.x,f.y,'#FFCA45',14,240);Sound.pop();},
  onTouch(a,b){const f=this.ms.flag;
    if(f.carrier===a&&b.alive)this.dropFlag(a);
    else if(f.carrier===b&&a.alive)this.dropFlag(b);},
  update(dt){const ms=this.ms,f=ms.flag;
    f.dropCd=Math.max(0,f.dropCd-dt);f.noPickT=Math.max(0,f.noPickT-dt);
    stepPhysics(dt,{bounds:'rect',speed:350});
    if(f.carrier){
      const c=f.carrier;
      if(!c.alive||c.ghost){this.dropFlag(c,'A BANDEIRA CAIU!');}
      else{
        const damp=Math.exp(-.6*dt);c.vx*=damp;c.vy*=damp; // carregando pesa!
        f.x=c.x;f.y=c.y-34;
        if(Math.random()<dt*7)burst(c.x,c.y-20,'#FFCA45',2,90);
        const base=ms.bases[c.base];
        if(dist(c.x,c.y,base.x,base.y)<64){
          c.flags++;c.carrying=false;f.carrier=null;
          f.x=W/2;f.y=H/2;f.dropCd=1.1;f.noPick=null;
          announce('PONTO DE '+c.name.toUpperCase()+'!',
            c.flags+' entrega(s) • bandeira de volta ao meio','#FFCA45');
          Sound.goal();Sound.cheer();
          burst(base.x,base.y,'#FFCA45',34,420);
          burst(base.x,base.y,COLORS[c.avatar.color],26,340);
          Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+3);
          if(!c.isHost)sendTo(c.id,{k:'vib',ms:[70,50,120]});}}}
    else{
      for(const e of aliveList()){
        if(f.dropCd>0)break;
        if(f.noPickT>0&&e.id===f.noPick)continue;
        if(dist(e.x,e.y,f.x,f.y)<e.r+22){
          f.carrier=e;e.carrying=true;
          floater(e.x,e.y-58,'PEGUEI! CORRE PRA BASE!','#FFCA45');
          burst(e.x,e.y,'#FFCA45',16,260);Sound.coin();
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:70});
          break;}}}
    aliveList().forEach(e=>e.metric=e.flags*100+(e.carrying?15:0));},
  metric(e){return e.flags*100+(e.carrying?15:0);},
  detail(e){return e.flags+' entrega(s) de bandeira';},
  padSub(e){return e.carrying?'LEVE PRA SUA BASE (canto da sua cor)!':
    '🏳 '+e.flags+' • pegue a bandeira no meio!';},
  draw(){drawFloor('#173d24','#1c4a2c');drawWalls('#f15bb5');
    // gramado listrado + meio de campo
    actx.fillStyle='rgba(255,255,255,.05)';
    for(let i=0;i<8;i+=2)actx.fillRect(64+i*144,64,144,H-128);
    actx.strokeStyle='rgba(255,243,214,.8)';actx.lineWidth=6;
    actx.beginPath();actx.moveTo(W/2,64);actx.lineTo(W/2,H-64);actx.stroke();
    actx.beginPath();actx.arc(W/2,H/2,96,0,7);actx.stroke();
    const ms=this.ms,f=ms.flag;
    // bases: uma por jogador, na cor do herói
    participants().forEach(e=>{const b=ms.bases[e.base];
      const col=COLORS[e.avatar.color],mine=f.carrier===e;
      const pulse=mine?1+Math.sin(Host.elapsed*8)*.09:1;
      actx.save();actx.translate(b.x,b.y);actx.scale(pulse,pulse);
      actx.beginPath();actx.arc(0,7,60,0,7);actx.fillStyle='#100E24';actx.fill();
      actx.beginPath();actx.arc(0,0,60,0,7);actx.fillStyle=col;actx.fill();
      actx.lineWidth=6;actx.strokeStyle='#100E24';actx.stroke();
      actx.beginPath();actx.arc(0,0,40,0,7);actx.fillStyle='rgba(255,255,255,.32)';actx.fill();
      actx.lineWidth=3;actx.stroke();
      actx.restore();
      actx.font='15px "Fredoka"';actx.textAlign='center';
      actx.fillStyle='#100E24';actx.fillText(e.name,b.x+2,b.y+86);
      actx.fillStyle='#FFFFFF';actx.fillText(e.name,b.x,b.y+84);});
    // seta apontando a base de quem carrega
    if(f.carrier){const c=f.carrier,base=ms.bases[c.base];
      const a=Math.atan2(base.y-c.y,base.x-c.x);
      const ax=c.x+Math.cos(a)*86,ay=c.y+Math.sin(a)*86+Math.sin(Host.elapsed*6)*4;
      actx.save();actx.translate(ax,ay);actx.rotate(a);
      actx.beginPath();actx.moveTo(20,0);actx.lineTo(-12,-13);actx.lineTo(-12,13);
      actx.closePath();actx.fillStyle='#FFCA45';actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();actx.restore();
      actx.strokeStyle='rgba(255,211,42,'+(.5+Math.sin(Host.elapsed*7)*.3)+')';
      actx.lineWidth=4;actx.beginPath();actx.arc(c.x,c.y,c.r+12,0,7);actx.stroke();}
    // a bandeira
    const bob=f.carrier?0:Math.sin(Host.elapsed*3.4)*6;
    const fx=f.x,fy=f.y+bob;
    if(!f.carrier){actx.beginPath();actx.arc(fx,fy+16,34+Math.sin(Host.elapsed*5)*5,0,7);
      actx.fillStyle='rgba(255,211,42,.28)';actx.fill();}
    actx.strokeStyle='#100E24';actx.lineWidth=7;actx.lineCap='round';
    actx.beginPath();actx.moveTo(fx,fy+26);actx.lineTo(fx,fy-42);actx.stroke();
    actx.strokeStyle='#FFFFFF';actx.lineWidth=3;
    actx.beginPath();actx.moveTo(fx,fy+26);actx.lineTo(fx,fy-42);actx.stroke();
    const wave=Math.sin(Host.elapsed*9)*5;
    actx.beginPath();actx.moveTo(fx,fy-42);
    actx.quadraticCurveTo(fx+24,fy-46+wave,fx+48,fy-36+wave);
    actx.quadraticCurveTo(fx+24,fy-24-wave,fx,fy-16);
    actx.closePath();actx.fillStyle='#FFCA45';actx.fill();
    actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
    actx.fillStyle='#FF4F85';
    actx.beginPath();actx.arc(fx+17,fy-31,6,0,7);actx.fill();}
},
{ id:'batebate',name:'CARRINHOS BATE-BATE',time:55,
  controls:'Joystick acelera e vira • botão = ombrada pra bater!',
  objective:'Bata em todo mundo pra pontuar! Líder vale o dobro!',
  desc:'Carrinho com inércia e derrapagem de verdade: ponto vale pela\nforça da batida, o líder usa coroa e vale o dobro, e o óleo\nfaz derrapar — mas você ainda manda no volante!',
  init(){this.ms={oils:[{x:W/2,y:205,r:86},{x:W/2,y:H-205,r:86}],
      marks:[],leader:null,phase:1};
    spawnCircle(320);
    participants().forEach(e=>{e.pts=0;e.wallCd=0;e.oilT=0;e.bumpCd=0;
      e.carAng=e.face>0?0:Math.PI;e.carSpin=0;});},
  award(attacker,victim,pts,label){
    const dobro=this.ms.leader===victim&&victim!==attacker;
    const total=pts*(dobro?2:1);
    attacker.pts+=total;
    floater(attacker.x,attacker.y-60,'+'+total+' '+(label||'BATEU!')+
      (dobro?' NO LÍDER! 👑':''),dobro?'#FFCA45':'#fee440');
    Sound.coin();return total;},
  onHit(victim,attacker,power){if(!attacker||attacker===victim)return;
    if(attacker.hitCd>0)return;attacker.hitCd=.55;
    // ponto proporcional à força do impacto da ombrada
    const pts=1+Math.floor((power||478)/460);
    this.award(attacker,victim,pts,'BATEU!');
    burst(victim.x,victim.y,'#FFCA45',16,340);
    burst(victim.x,victim.y,'#FFFFFF',8,420);},
  onTouch(a,b){
    // batida sem ombrada: quem vem mais rápido pontua pela velocidade
    if(a.dashT>0||b.dashT>0)return; // ombrada já pontuou no onHit
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
    const nx=dx/d,ny=dy/d;
    const rel=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny; // aproximação
    if(rel<330)return;
    const attacker=rel>0?a:b,victim=attacker===a?b:a;
    if(attacker.bumpCd>0)return;
    attacker.bumpCd=1.3;
    const pts=1+Math.floor((rel-330)/430);
    this.award(attacker,victim,pts,'BATIDA!');
    burst((a.x+b.x)/2,(a.y+b.y)/2,'#FFCA45',14,380);
    burst((a.x+b.x)/2,(a.y+b.y)/2,'#FFFFFF',7,460);
    Sound.thump(.3);},
  update(dt){const ms=this.ms,C=CONFIG.batebate;
    const ph=phaseCheck(ms,'Óleo maior na pista!');
    if(ph>=2)ms.oils.forEach(o=>o.r=ph===3?112:98);
    // física de carrinho: stepPhysics só colide/timers; direção é nossa
    const saved=new Map();
    for(const e of aliveList()){saved.set(e,e.input);e.input={x:0,y:0};}
    stepPhysics(dt,{bounds:'rect',speed:9999,friction:.12});
    for(const e of aliveList())e.input=saved.get(e);
    for(const e of aliveList()){
      e.wallCd=Math.max(0,e.wallCd-dt);
      e.hitCd=Math.max(0,(e.hitCd||0)-dt);
      e.bumpCd=Math.max(0,(e.bumpCd||0)-dt);
      e.oilT=Math.max(0,(e.oilT||0)-dt);
      const noOleo=ms.oils.some(o=>dist(e.x,e.y,o.x,o.y)<o.r);
      const ix=e.input.x,iy=e.input.y,imag=Math.hypot(ix,iy);
      const spd=Math.hypot(e.vx,e.vy);
      if(e.stun<=0&&e.spinT<=0&&imag>.15){
        // volante: gira em direção ao joystick, mais devagar no óleo
        const want=Math.atan2(iy,ix);
        let da=want-e.carAng;da=Math.atan2(Math.sin(da),Math.cos(da));
        const giro=C.giro*(noOleo?.5:1)*clamp(spd/160,.45,1.15);
        e.carAng+=clamp(da,-giro*dt,giro*dt);
        // acelerador: empurra pra onde o carrinho aponta
        const thr=clamp((ix*Math.cos(e.carAng)+iy*Math.sin(e.carAng)),-1,1);
        e.vx+=Math.cos(e.carAng)*C.aceleracao*thr*dt;
        e.vy+=Math.sin(e.carAng)*C.aceleracao*thr*dt;
        if(noOleo)e.carSpin=clamp(e.carSpin+da*dt*2.2,-1.1,1.1);
      }
      e.carSpin=lerp(e.carSpin||0,0,dt*(noOleo?.8:3.2));
      // aderência lateral: mata a derrapagem aos poucos (drift!)
      const fx=Math.cos(e.carAng),fy=Math.sin(e.carAng);
      const vf=e.vx*fx+e.vy*fy;
      let lx=e.vx-fx*vf,ly=e.vy-fy*vf;
      const latSpd=Math.hypot(lx,ly);
      const grip=Math.exp(-(noOleo?C.aderenciaOleo:C.aderencia)*dt);
      lx*=grip;ly*=grip;
      const drag=Math.exp(-.32*dt);
      e.vx=(fx*vf)*drag+lx;e.vy=(fy*vf)*drag+ly;
      const v2=Math.hypot(e.vx,e.vy);
      if(v2>C.velMax&&e.dashT<=0){
        const s=lerp(1,C.velMax/v2,dt*3);e.vx*=s;e.vy*=s;}
      // marcas de pneu derrapando
      if(latSpd>105&&spd>150){
        ms.marks.push({x:e.x-fx*18,y:e.y-fy*18,t:0});
        if(ms.marks.length>260)ms.marks.shift();
        if(Math.random()<dt*14)
          Host.particles.push({x:e.x,y:e.y+18,vx:-e.vx*.08,vy:-30,
            life:.45,t:0,s:rand(6,12),col:'rgba(237,235,255,.5)',
            r:rand(0,6),vr:0});}
      if(noOleo&&spd>90&&e.oilT<=0){e.oilT=1.6;
        floater(e.x,e.y-56,'ÓLEO! 🛢️','#c0c8d8');Sound.boing();}
      // parede: bônus LIMITADO — só logo depois de bater em alguém
      const m=54+e.r,spd2=Math.hypot(e.vx,e.vy);
      const atWall=e.x<m+4||e.x>W-m-4||e.y<m+4||e.y>H-m-4;
      if(atWall&&spd2>C.paredeMinVel&&e.wallCd<=0&&
         e.lastHitBy&&Host.elapsed-e.lastHitT<C.paredeJanela){
        e.pts++;e.wallCd=3;
        floater(e.x,e.y-60,'QUICOU! +1','#4dc9ff');
        burst(e.x,e.y,'#4dc9ff',14,300);Sound.boing();}
      e.metric=e.pts*10;}
    for(const mk of ms.marks)mk.t+=dt;
    ms.marks=ms.marks.filter(mk=>mk.t<4);
    // líder (coroa): maior pontuação, desempate mantém o atual
    let best=null;
    for(const e of aliveList())
      if(e.pts>0&&(!best||e.pts>best.pts))best=e;
    if(best&&ms.leader!==best){
      if(ms.leader&&best.pts>ms.leader.pts)
        floater(best.x,best.y-66,'👑 NOVO LÍDER!','#FFCA45');
      ms.leader=best;}
    if(ms.leader&&!ms.leader.alive)ms.leader=best;},
  metric(e){return e.pts*10;},
  detail(e){return e.pts+' ponto(s) de batida'+
    (this.ms.leader===e?' • 👑 líder':'');},
  padSub(e){return '💥 '+e.pts+' pts'+
    (this.ms.leader===e?' 👑':'')+' • bata no líder: vale o dobro!';},
  draw(){drawScene('batebate');
    // marcas de pneu
    for(const mk of this.ms.marks){actx.save();
      actx.globalAlpha=.4*(1-mk.t/4);actx.fillStyle='#141126';
      actx.beginPath();actx.ellipse(mk.x,mk.y,13,6,0,0,7);actx.fill();
      actx.restore();}
    // poças de óleo brilhantes
    for(const o of this.ms.oils){
      if(drawAssetObj('cenarios/batebate/objetos/oleo.png',o.x,o.y,o.r*2,o.r*1.24))continue;
      const og=actx.createRadialGradient(o.x-o.r*.3,o.y-o.r*.35,10,o.x,o.y,o.r);
      og.addColorStop(0,'rgba(120,90,200,.75)');og.addColorStop(.55,'rgba(40,30,80,.85)');
      og.addColorStop(1,'rgba(16,14,36,.92)');
      actx.beginPath();actx.ellipse(o.x,o.y,o.r,o.r*.62,0,0,7);
      actx.fillStyle=og;actx.fill();
      actx.lineWidth=4;actx.strokeStyle='rgba(192,200,216,.55)';actx.stroke();
      actx.strokeStyle='rgba(255,255,255,.5)';actx.lineWidth=5;actx.lineCap='round';
      actx.beginPath();actx.ellipse(o.x,o.y,o.r*.62,o.r*.36,0,Math.PI*1.08,Math.PI*1.55);actx.stroke();
      actx.font='15px "Fredoka"';actx.textAlign='center';actx.fillStyle='#c0c8d8';
      actx.fillText('ÓLEO',o.x,o.y+5);}
    // pista oval
    actx.strokeStyle='rgba(254,228,64,.35)';actx.lineWidth=7;
    actx.beginPath();actx.ellipse(W/2,H/2,470,238,0,0,7);actx.stroke();
    actx.strokeStyle='rgba(255,79,133,.3)';actx.lineWidth=5;
    actx.beginPath();actx.ellipse(W/2,H/2,300,140,0,0,7);actx.stroke();
    actx.fillStyle='rgba(255,243,214,.16)';
    for(let i=0;i<26;i++){const a=i/26*Math.PI*2;
      actx.fillRect(W/2+Math.cos(a)*470-6,H/2+Math.sin(a)*238-3,12,6);}
    // carrinho: para-choque, rodas e carroceria (herói ao volante, por cima)
    for(const e of aliveList()){
      const col=COLORS[e.avatar.color]||'#FF4F85';
      actx.save();actx.translate(e.x,e.y+5);
      actx.rotate((e.carAng||0)+(e.carSpin||0));
      actx.beginPath();actx.ellipse(0,17,54,31,0,0,7);
      actx.fillStyle='rgba(13,10,36,.45)';actx.fill();
      // rodas
      actx.fillStyle='#1c1a28';
      for(const[wx,wy]of[[30,-30],[30,20],[-34,-30],[-34,20]]){
        actx.beginPath();actx.roundRect(wx,wy,22,13,6);actx.fill();
        actx.lineWidth=3;actx.strokeStyle='#100E24';actx.stroke();}
      // para-choque de borracha em volta (bate-bate!)
      actx.beginPath();actx.roundRect(-58,-40,116,80,33);
      actx.fillStyle='#2b2838';actx.fill();
      actx.lineWidth=5;actx.strokeStyle='#100E24';actx.stroke();
      actx.strokeStyle='rgba(255,255,255,.35)';actx.lineWidth=4;
      actx.beginPath();actx.roundRect(-58,-40,116,80,33);actx.stroke();
      // carroceria na cor do jogador
      const cg=actx.createLinearGradient(-44,0,48,0);
      cg.addColorStop(0,col);cg.addColorStop(1,'#100E24');
      actx.beginPath();actx.roundRect(-50,-33,104,66,24);
      actx.fillStyle=cg;actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
      actx.fillStyle='rgba(255,255,255,.3)';
      actx.beginPath();actx.roundRect(-40,-25,46,14,7);actx.fill();
      // frente + faróis
      actx.fillStyle='#FFCA45';
      for(const side of[-1,1]){actx.beginPath();
        actx.arc(43,side*17,7,0,7);actx.fill();
        actx.lineWidth=3;actx.strokeStyle='#100E24';actx.stroke();}
      // cockpit onde o herói senta
      actx.beginPath();actx.ellipse(-6,0,27,22,0,0,7);
      actx.fillStyle='rgba(16,14,36,.55)';actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
      // volante
      actx.beginPath();actx.arc(15,0,11,0,7);
      actx.lineWidth=5;actx.strokeStyle='#100E24';actx.stroke();
      actx.beginPath();actx.moveTo(15,-11);actx.lineTo(15,11);
      actx.lineWidth=4;actx.stroke();
      actx.restore();
      actx.font='16px "Fredoka"';actx.textAlign='center';
      actx.fillStyle='#100E24';actx.fillText('💥'+e.pts,e.x+2,e.y-48);
      actx.fillStyle='#fee440';actx.fillText('💥'+e.pts,e.x,e.y-50);}}
},
{ id:'bolao',name:'FUJA DO BOLÃO',time:60,
  controls:'Joystick foge • botão no tempo certo REBATE o bolão!',
  objective:'O bolão gigante tá solto na pista! 3 vidas por herói.',
  desc:'Ele rola, quica e acelera! A linha tracejada mostra o próximo\nquique. Na FASE 2 entra o segundo bolão e na FASE 3 o terceiro,\nmenor e rapidinho — e a pista encolhe! Rebata no tempo certo!',
  init(){const b0={x:W/2,y:175,vx:320,vy:240,r:64,ang:0,small:false};
    this.ms={ball:b0,balls:[b0],phase:1,inset:0};
    spawnCorners(520,235);
    participants().forEach(e=>{e.lives=3;e.rebates=0;});},
  update(dt){const ms=this.ms;const before=ms.phase||1;
    const ph=phaseCheck(ms,before===1?'Entrou o segundo bolão!':'Terceiro bolão na pista!');
    if(ph>=2&&ms.balls.length<2){
      ms.balls.push({x:W/2,y:H-175,vx:-340,vy:-260,r:42,ang:0,small:true});
      burst(W/2,H-175,'#42DDB0',30,420);}
    if(ph>=3&&ms.balls.length<3){
      // pressão final: terceiro bolão menor/rápido + pista encolhendo
      ms.balls.push({x:W/2,y:170,vx:390,vy:330,r:CONFIG.bolao.terceiroRaio,
        ang:0,small:true,mini:true});
      burst(W/2,170,'#FFCA45',36,460);Sound.horn();}
    ms.inset=ph>=3?Math.min(CONFIG.bolao.insetFinal,
      (Host.elapsed-38)*CONFIG.bolao.insetPorSeg):0;
    stepPhysics(dt,{bounds:'rect',speed:365});
    if(ms.inset>0)for(const e of aliveList()){
      e.x=clamp(e.x,ARENA.l+ms.inset+e.r,ARENA.r-ms.inset-e.r);
      e.y=clamp(e.y,ARENA.t+ms.inset+e.r,ARENA.b-ms.inset-e.r);}
    for(const b of ms.balls)this.stepBall(b,dt,ph);
    aliveList().forEach(e=>e.metric=this.metric(e));},
  /* Ombrada no tempo certo: se o bolão vai encostar em até rebateJanela,
     rebate girando a trajetória na direção do rival mais próximo. */
  onDash(e){
    const C=CONFIG.bolao;let best=null;
    for(const b of this.ms.balls){
      const rx=b.x-e.x,ry=b.y-e.y,vx=b.vx-e.vx,vy=b.vy-e.vy;
      const vv=vx*vx+vy*vy;if(vv<1)continue;
      const tca=clamp(-(rx*vx+ry*vy)/vv,0,C.rebateJanela);
      const cx=rx+vx*tca,cy=ry+vy*tca;
      const dmin=Math.hypot(cx,cy);
      if(tca<=C.rebateJanela&&dmin<b.r+e.r+C.rebateFolga&&
         (!best||tca<best.tca))best={b,tca,dmin};}
    if(!best)return false; // errou o tempo: ombrada normal
    const b=best.b;
    const rivals=aliveList().filter(o=>o!==e)
      .sort((p,q)=>dist(e.x,e.y,p.x,p.y)-dist(e.x,e.y,q.x,q.y));
    const alvo=rivals[0];
    const speed=Math.hypot(b.vx,b.vy)||420;
    let ang=Math.atan2(b.vy,b.vx);
    if(alvo){
      const want=Math.atan2(alvo.y-b.y,alvo.x-b.x);
      let diff=((want-ang+Math.PI*3)%(Math.PI*2))-Math.PI;
      diff=clamp(diff,-C.rebateGiroMax,C.rebateGiroMax);
      ang+=diff;}
    b.vx=Math.cos(ang)*speed*C.rebateBoost;
    b.vy=Math.sin(ang)*speed*C.rebateBoost;
    // afasta o bolão do herói pra não pegar na hora do rebate
    const d=dist(e.x,e.y,b.x,b.y)||1,nx=(b.x-e.x)/d,ny=(b.y-e.y)/d;
    const minD=b.r+e.r+6;
    if(d<minD){b.x=e.x+nx*minD;b.y=e.y+ny*minD;}
    e.dashCd=CONFIG.dashCd.ombrada;e.dashT=.2;e.invuln=Math.max(e.invuln,.28);
    e.rebates=(e.rebates||0)+1;e.squash=-.18;
    burst(b.x,b.y,'#FFCA45',24,420);Sound.boing();Sound.coin();
    floater(e.x,e.y-58,'REBATEU! 🏐','#FFCA45');
    if(!e.isHost)sendTo(e.id,{k:'vib',ms:[45,35,45]});
    return true;},
  stepBall(b,dt,ph){const ms=this.ms;
    const target=b.mini?Math.min(CONFIG.bolao.terceiroVelMax,
        CONFIG.bolao.terceiroVelBase+Host.elapsed*CONFIG.bolao.terceiroVelPorSeg)
      :b.small?Math.min(800,510+Host.elapsed*8)
      :Math.min(760,390+Host.elapsed*9.5);
    const v=Math.hypot(b.vx,b.vy)||1;
    const alvo=target*(ph>=3?CONFIG.bolao.velFase3:1);
    b.vx*=alvo/v;b.vy*=alvo/v;
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.ang+=alvo/b.r*dt;
    const ins=ms.inset||0;
    const mL=ARENA.l+ins+b.r,mR=ARENA.r-ins-b.r,
      mT=ARENA.t+ins+b.r,mB=ARENA.b-ins-b.r;
    if(b.x<mL){b.x=mL;b.vx=Math.abs(b.vx);Sound.boing();}
    if(b.x>mR){b.x=mR;b.vx=-Math.abs(b.vx);Sound.boing();}
    if(b.y<mT){b.y=mT;b.vy=Math.abs(b.vy);Sound.boing();}
    if(b.y>mB){b.y=mB;b.vy=-Math.abs(b.vy);Sound.boing();}
    for(const e of aliveList()){
      const d=dist(e.x,e.y,b.x,b.y);
      if(d<b.r+e.r-8){
        const nx=(e.x-b.x)/(d||1),ny=(e.y-b.y)/(d||1);
        e.x=b.x+nx*(b.r+e.r-8);e.y=b.y+ny*(b.r+e.r-8);
        const dot=b.vx*nx+b.vy*ny;
        if(dot>0){b.vx-=1.55*dot*nx;b.vy-=1.55*dot*ny;
          const rot=rand(-.16,.16),cos=Math.cos(rot),sin=Math.sin(rot);
          const nvx=b.vx*cos-b.vy*sin,nvy=b.vx*sin+b.vy*cos;
          b.vx=nvx;b.vy=nvy;}
        if(e.invuln>0)continue;
        e.lives--;e.invuln=ph>=3?1.15:1.6;e.stun=Math.max(e.stun,.55);e.squash=.45;
        e.vx=nx*560+b.vx*.55;e.vy=ny*560+b.vy*.55;
        burst(e.x,e.y,'#ff9f1c',24,400);Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+6);
        Sound.explosion();Sound.boing();
        floater(e.x,e.y-56,e.lives>0?'O BOLÃO PEGOU! '+e.lives+' vida(s)':'ESMAGADO!','#ff8fa3');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:190});
        if(e.lives<=0)eliminate(e,'O BOLÃO PEGOU!');}}},
  endCheck(){return aliveList().length<=1;},
  metric(e){return Math.round((e.ghost?e.survived:Host.elapsed))+
    Math.max(0,e.lives)*14+(e.rebates||0)*6+(aliveList().includes(e)?25:0);},
  detail(e){return (e.ghost?Math.round(e.survived)+'s fugindo do bolão':
    'sobreviveu com '+Math.max(0,e.lives)+' vida(s)')+
    ((e.rebates||0)?' • '+e.rebates+' rebate(s)':'');},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':
    '♥'.repeat(Math.max(0,e.lives))+' • botão no tempo certo rebate!';},
  /* Pista de boliche em código POR CIMA do fundo da pasta: madeira escura
     saturada, canaletas laterais, setas da pista e pinos decorativos nas
     pontas (fora da área de perigo, sem parecer colisível). */
  drawLane(){
    const x0=ARENA.l,y0=ARENA.t,x1=ARENA.r,y1=ARENA.b;
    const wood=actx.createLinearGradient(0,y0,0,y1);
    wood.addColorStop(0,'#4A2418');wood.addColorStop(.5,'#7A421F');
    wood.addColorStop(1,'#3A1C2E');
    actx.fillStyle=wood;actx.fillRect(x0,y0,x1-x0,y1-y0);
    // tábuas da pista
    const rows=9,rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++){
      actx.fillStyle=j%2?'rgba(255,190,110,.10)':'rgba(30,10,20,.16)';
      actx.fillRect(x0,y0+j*rh,x1-x0,rh);
      actx.strokeStyle='rgba(35,14,8,.55)';actx.lineWidth=2;
      actx.beginPath();actx.moveTo(x0,y0+j*rh);actx.lineTo(x1,y0+j*rh);actx.stroke();
      // veios da madeira
      actx.strokeStyle='rgba(255,205,140,.13)';actx.lineWidth=2;
      for(let i=0;i<4;i++){const gy=y0+j*rh+rh*(.25+.18*i);
        actx.beginPath();actx.moveTo(x0+30,gy);
        actx.bezierCurveTo(W*.35,gy+3,W*.65,gy-3,x1-30,gy);actx.stroke();}}
    // brilho macio no centro da pista
    const glow=actx.createRadialGradient(W/2,H/2,60,W/2,H/2,620);
    glow.addColorStop(0,'rgba(255,190,100,.20)');glow.addColorStop(1,'rgba(255,190,100,0)');
    actx.fillStyle=glow;actx.fillRect(x0,y0,x1-x0,y1-y0);
    // setas clássicas da pista (decoração no piso)
    actx.fillStyle='rgba(40,16,24,.55)';
    for(const ax of[300,470,640,810,980])for(const ay of[H/2-118,H/2,H/2+118]){
      actx.beginPath();actx.moveTo(ax+34,ay);actx.lineTo(ax-22,ay-15);
      actx.lineTo(ax-8,ay);actx.lineTo(ax-22,ay+15);actx.closePath();actx.fill();}
    // canaletas nas laterais (topo e base)
    for(const gy of[y0,y1-26]){
      const gut=actx.createLinearGradient(0,gy,0,gy+26);
      gut.addColorStop(0,'#171233');gut.addColorStop(.5,'#2E2260');gut.addColorStop(1,'#120E2A');
      actx.fillStyle=gut;actx.fillRect(x0,gy,x1-x0,26);
      actx.strokeStyle='rgba(140,220,255,.35)';actx.lineWidth=3;
      actx.beginPath();actx.moveTo(x0,gy+13);actx.lineTo(x1,gy+13);actx.stroke();
      actx.fillStyle='rgba(255,202,69,.75)';
      for(let px=x0+70;px<x1-40;px+=118){
        actx.beginPath();actx.arc(px,gy+13,4.5,0,7);actx.fill();}}
    // linha de falta + pinos decorativos nas pontas, dentro das canaletas
    actx.fillStyle='rgba(255,243,214,.5)';
    actx.fillRect(x0+86,y0+26,5,y1-y0-52);actx.fillRect(x1-91,y0+26,5,y1-y0-52);
    const pin=(px,py,s)=>{actx.save();actx.translate(px,py);actx.scale(s,s);
      actx.fillStyle='rgba(255,248,235,.92)';
      actx.beginPath();actx.moveTo(-8,14);actx.quadraticCurveTo(-11,-2,-5,-12);
      actx.quadraticCurveTo(-3,-20,0,-20);actx.quadraticCurveTo(3,-20,5,-12);
      actx.quadraticCurveTo(11,-2,8,14);actx.closePath();actx.fill();
      actx.fillStyle='#FF4F85';actx.fillRect(-6,-11,12,5);
      actx.restore();};
    for(const px of[x0+34,x1-34])for(const py of[y0+13,y1-13])pin(px,py,.62);
    for(const px of[x0+66,x1-66])for(const py of[y0+13,y1-13])pin(px,py,.48);
    drawWalls('#FF9F45');},
  /* previsão do próximo quique: tracejado até a parede + trecho refletido */
  drawPrediction(b){
    const ins=this.ms.inset||0;
    const mL=ARENA.l+ins+b.r,mR=ARENA.r-ins-b.r,
      mT=ARENA.t+ins+b.r,mB=ARENA.b-ins-b.r;
    let t=Infinity,axis='';
    if(b.vx>1){const tt=(mR-b.x)/b.vx;if(tt<t){t=tt;axis='x';}}
    if(b.vx<-1){const tt=(mL-b.x)/b.vx;if(tt<t){t=tt;axis='x';}}
    if(b.vy>1){const tt=(mB-b.y)/b.vy;if(tt<t){t=tt;axis='y';}}
    if(b.vy<-1){const tt=(mT-b.y)/b.vy;if(tt<t){t=tt;axis='y';}}
    if(!isFinite(t)||t<0)return;
    const hx=b.x+b.vx*t,hy=b.y+b.vy*t;
    const sp=Math.hypot(b.vx,b.vy)||1,ux=b.vx/sp,uy=b.vy/sp;
    actx.save();actx.lineCap='round';
    actx.strokeStyle='rgba(255,243,214,.82)';actx.lineWidth=6;
    actx.setLineDash([13,11]);actx.lineDashOffset=-Host.elapsed*90;
    actx.beginPath();actx.moveTo(b.x+ux*(b.r+8),b.y+uy*(b.r+8));
    actx.lineTo(hx,hy);actx.stroke();
    // trecho depois do quique, mais apagado
    const rx=axis==='x'?-ux:ux,ry=axis==='y'?-uy:uy;
    actx.strokeStyle='rgba(255,243,214,.28)';actx.lineWidth=4;
    actx.beginPath();actx.moveTo(hx,hy);actx.lineTo(hx+rx*105,hy+ry*105);actx.stroke();
    actx.setLineDash([]);
    // marca do impacto + setinha da direção
    const pulse=1+Math.sin(Host.elapsed*9)*.16;
    actx.beginPath();actx.arc(hx,hy,15*pulse,0,7);
    actx.strokeStyle='rgba(255,90,90,.95)';actx.lineWidth=5;actx.stroke();
    actx.beginPath();actx.arc(hx,hy,4.5,0,7);actx.fillStyle='#FF5A5A';actx.fill();
    const ax=b.x+ux*(b.r+34),ay=b.y+uy*(b.r+34),px=-uy,py=ux;
    actx.beginPath();actx.moveTo(ax+ux*17,ay+uy*17);
    actx.lineTo(ax-ux*9+px*11,ay-uy*9+py*11);
    actx.lineTo(ax-ux*9-px*11,ay-uy*9-py*11);actx.closePath();
    actx.fillStyle='rgba(255,243,214,.9)';actx.fill();
    actx.restore();},
  draw(){drawScene('bolao');this.drawLane();
    if(this.ms.inset>2){const ins=this.ms.inset;
      actx.fillStyle='rgba(13,10,36,.58)';
      actx.fillRect(ARENA.l,ARENA.t,ARENA.r-ARENA.l,ins);
      actx.fillRect(ARENA.l,ARENA.b-ins,ARENA.r-ARENA.l,ins);
      actx.fillRect(ARENA.l,ARENA.t+ins,ins,ARENA.b-ARENA.t-ins*2);
      actx.fillRect(ARENA.r-ins,ARENA.t+ins,ins,ARENA.b-ARENA.t-ins*2);
      actx.strokeStyle='rgba(255,90,90,.95)';actx.lineWidth=6;
      actx.setLineDash([16,10]);actx.lineDashOffset=-Host.elapsed*70;
      actx.strokeRect(ARENA.l+ins,ARENA.t+ins,
        ARENA.r-ARENA.l-ins*2,ARENA.b-ARENA.t-ins*2);actx.setLineDash([]);}
    for(const b of this.ms.balls)this.drawPrediction(b);
    for(const b of this.ms.balls)this.drawBall(b);},
  drawBall(b){
    actx.beginPath();actx.arc(b.x,b.y,(b.r||56)+6+Math.sin(Host.elapsed*7)*3,0,7);
    actx.lineWidth=5;actx.strokeStyle='rgba(255,60,80,.9)';actx.stroke();
    actx.strokeStyle='rgba(255,243,214,.4)';actx.lineWidth=7;actx.lineCap='round';
    for(let i=-1;i<=1;i++){
      actx.beginPath();
      actx.moveTo(b.x-b.vx*.16+i*26,b.y-b.vy*.16-i*18);
      actx.lineTo(b.x-b.vx*.05+i*26,b.y-b.vy*.05-i*18);actx.stroke();}
    actx.beginPath();actx.ellipse(b.x,b.y+b.r*.82,b.r*.9,b.r*.26,0,0,7);
    actx.fillStyle='rgba(18,3,31,.5)';actx.fill();
    if(drawAssetObj('cenarios/bolao/objetos/'+(b.small?'bolao-pequeno.png':'bolao.png'),
      b.x,b.y,b.r*2.06,b.r*2.06,b.ang))return;
    actx.save();actx.translate(b.x,b.y);
    actx.beginPath();actx.arc(0,0,b.r,0,7);actx.clip();
    const cols=b.mini?['#FFCA45','#FF4F85','#FFFFFF','#FF9F45','#7757F5','#FFCA45']
      :b.small?['#42DDB0','#00C2FF','#7757F5','#42DDB0','#FF4F85','#00C2FF']
      :['#ff9f1c','#FF4F85','#42DDB0','#FFCA45','#7757F5','#FFCA45'];
    actx.rotate(b.ang);
    for(let i=0;i<6;i++){actx.fillStyle=cols[i];
      actx.beginPath();actx.moveTo(0,0);
      actx.arc(0,0,b.r+4,i/6*Math.PI*2,(i+1)/6*Math.PI*2);
      actx.closePath();actx.fill();}
    actx.rotate(-b.ang);
    const g=actx.createRadialGradient(-b.r*.35,-b.r*.4,8,0,0,b.r*1.15);
    g.addColorStop(0,'rgba(255,255,255,.55)');
    g.addColorStop(.45,'rgba(255,255,255,0)');
    g.addColorStop(1,'rgba(18,3,31,.38)');
    actx.fillStyle=g;actx.fillRect(-b.r,-b.r,b.r*2,b.r*2);
    actx.restore();
    actx.beginPath();actx.arc(b.x,b.y,b.r,0,7);
    actx.lineWidth=6;actx.strokeStyle='#100E24';actx.stroke();
    actx.beginPath();actx.arc(b.x,b.y,b.small?9:13,0,7);actx.fillStyle='#FFFFFF';actx.fill();
    actx.lineWidth=4;actx.stroke();}
},
{ id:'zumbi',name:'PEGA-PEGA ZUMBI',time:60,noExtras:true,
  controls:'Humano: botão = ombrada • Zumbi: botão = SALTAR!',
  objective:'Fuja do zumbi! Quem for pego, vira zumbi também!',
  desc:'Um começa zumbi (sem repetir o da rodada passada)! Zumbi tem\npele verde, braços pra frente e SALTO com aviso. A névoa limita\na visão em volta deles. Sobreviva o máximo que puder!',
  init(){this.ms={phase:1};spawnCorners(520,235);
    participants().forEach(e=>{e.zombie=false;e.humanT=0;e.infects=0;e.zGrace=0;
      e.zombieT=0;e.firstZombie=false;e.zJump=null;e.zAirT=0;});
    // rotação: não repete o zumbi inicial da rodada anterior da festa
    let cand=aliveList().filter(e=>e.id!==Host.lastZombieId);
    if(!cand.length)cand=aliveList();
    const first=pick(cand);
    if(first){first.zombie=true;first.firstZombie=true;first.zGrace=CONFIG.zumbi.gracaInicial;
      Host.lastZombieId=first.id;
      announce('🧟 '+first.name+' VIROU ZUMBI!','Corre, galera!','#2ed573');}},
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
    stepPhysics(dt,{bounds:'rect',speed:355});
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
        burst(e.x,e.y,'#2ed573',26,340);Sound.splat();Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+4);
        floater(e.x,e.y-56,'VIROU ZUMBI!','#2ed573');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:[90,50,90]});
        if(alive.every(o=>o.zombie))announce('🧟 TODO MUNDO ZUMBI!','','#2ed573');}
    alive.forEach(e=>e.metric=this.metric(e));},
  endCheck(){const a=aliveList();return a.length>0&&a.every(e=>e.zombie);},
  metric(e){const z=CONFIG.zumbi;
    return Math.round(e.humanT*z.ptsPorSegundoHumano)
      +(!e.zombie?z.bonusSobreviver:0)
      +e.infects*z.ptsInfeccao
      +(e.firstZombie?Math.min(z.bonusZumbiInicialMax,
          Math.round(e.zombieT*z.bonusZumbiInicialPorSegundo)):0);},
  detail(e){return e.zombie?Math.round(e.humanT)+'s humano • '+e.infects+' infecção(ões)':
    'SOBREVIVEU HUMANO! • '+Math.round(e.humanT)+'s';},
  padSub(e){return e.zombie?'🧟 botão = SALTAR! pegue os humanos!':'fuja dos verdes!';},
  draw(){drawScene('zumbi');
    const mg=actx.createRadialGradient(W-150,128,8,W-150,128,110);
    mg.addColorStop(0,'rgba(255,243,214,.85)');mg.addColorStop(.35,'rgba(255,243,214,.28)');
    mg.addColorStop(1,'rgba(255,243,214,0)');
    actx.fillStyle=mg;actx.fillRect(W-270,8,240,240);
    actx.beginPath();actx.arc(W-150,128,38,0,7);actx.fillStyle='#FFF3D6';actx.fill();
    actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
    actx.fillStyle='rgba(180,160,110,.5)';
    actx.beginPath();actx.arc(W-164,116,8,0,7);actx.fill();
    actx.beginPath();actx.arc(W-136,142,6,0,7);actx.fill();
    // névoa baixa decorativa (a que limita a visão é a máscara pós-heróis)
    const fogN=6+((this.ms.phase||1)-1)*3;
    actx.fillStyle='rgba(120,230,170,'+(.025+((this.ms.phase||1)-1)*.012)+')';
    for(let i=0;i<fogN;i++){actx.beginPath();
      actx.ellipse((i*197+Host.elapsed*26)%(W+240)-120,170+(i*83)%420,165,36,0,0,7);actx.fill();}
    // sombra verde sob cada zumbi (sem aro nem palavra: a pele e os
    // braços desenhados no herói já dizem quem é zumbi)
    for(const e of aliveList())if(e.zombie){
      const g=actx.createRadialGradient(e.x,e.y+24,4,e.x,e.y+24,72);
      g.addColorStop(0,'rgba(46,213,115,.42)');g.addColorStop(1,'rgba(46,213,115,0)');
      actx.fillStyle=g;actx.beginPath();
      actx.ellipse(e.x,e.y+24,72,30,0,0,7);actx.fill();}}
},
{ id:'cadeiras',name:'DANÇA DAS CADEIRAS',time:70,noExtras:true,
  objective:'Quando a música parar, sente numa cadeira!',
  desc:'Dance enquanto toca. Parou? Corre pra cadeira — sempre tem\numa a menos! Quem ficar em pé perde vida. 3 vidas!',
  init(){this.ms={phase:'dance',t:rand(3.5,5),chairs:[],round:0};
    spawnCircle(300);
    participants().forEach(e=>{e.lives=3;e.seated=-1;e.chairPts=0;});},
  startSit(){const ms=this.ms;ms.round++;
    const n=Math.max(1,aliveList().length-1);ms.chairs=[];
    for(let i=0;i<n;i++){const a=-Math.PI/2+i/n*Math.PI*2;
      ms.chairs.push({x:W/2+Math.cos(a)*330,y:H/2+Math.sin(a)*205,by:null});}
    ms.phase='sit';ms.t=7;
    announce('🪑 SENTA!','Só tem '+n+' cadeira(s)!','#ffa502');Sound.horn();
    participants().forEach(e=>{if(!e.isHost)sendTo(e.id,{k:'vib',ms:80});});},
  judge(){const ms=this.ms;ms.phase='pause';ms.t=1.8;
    for(const e of aliveList())if(e.seated<0){
      e.lives--;e.squash=.45;
      floater(e.x,e.y-56,e.lives>0?'SEM CADEIRA! '+e.lives+' vida(s)':'SEM CADEIRA DE NOVO!','#ff8fa3');
      burst(e.x,e.y,'#ffa502',18,300);Sound.splat();
      if(!e.isHost)sendTo(e.id,{k:'vib',ms:180});
      if(e.lives<=0)eliminate(e,'FICOU EM PÉ!');}
    aliveList().forEach(e=>e.metric=e.chairPts+e.lives*10);},
  update(dt){const ms=this.ms;ms.t-=dt;
    stepPhysics(dt,{bounds:'rect',speed:360,friction:2.0});
    if(ms.phase==='dance'){
      for(const e of aliveList())
        if(Math.hypot(e.vx,e.vy)>120)e.chairPts+=dt*1.5;
      if(ms.t<=0)this.startSit();
    }else if(ms.phase==='sit'){
      for(const e of aliveList()){
        if(e.seated>=0){const c=ms.chairs[e.seated];
          e.x=c.x;e.y=c.y-6;e.vx=e.vy=0;continue;}
        for(let i=0;i<ms.chairs.length;i++){const c=ms.chairs[i];
          if(!c.by&&dist(e.x,e.y,c.x,c.y)<48){
            c.by=e;e.seated=i;e.chairPts+=10;e.x=c.x;e.y=c.y-6;e.vx=e.vy=0;
            burst(c.x,c.y-20,'#ffa502',14,240);Sound.coin();
            floater(e.x,e.y-58,'SENTOU! +10','#ffa502');
            if(!e.isHost)sendTo(e.id,{k:'vib',ms:50});
            break;}}}
      if(ms.chairs.every(c=>c.by)||ms.t<=0)this.judge();
    }else if(ms.phase==='pause'&&ms.t<=0){
      participants().forEach(e=>e.seated=-1);ms.chairs=[];
      ms.phase='dance';ms.t=rand(3.2,4.8);
      announce('♪ DANÇA! ♪','','#FFCA45');Sound.coin();}
    aliveList().forEach(e=>e.metric=Math.round(e.chairPts)+e.lives*10);},
  endCheck(){return aliveList().length<=1;},
  metric(e){return Math.round(e.chairPts)+Math.max(0,e.lives)*10+(aliveList().includes(e)?15:0);},
  detail(e){return Math.round(e.chairPts)+' pts de cadeira • '+Math.max(0,e.lives)+' vida(s)';},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':e.seated>=0?'sentado! 😎':
    this.ms.phase==='sit'?'🪑 CORRE PRA CADEIRA!':'♥'.repeat(Math.max(0,e.lives))+' • dance!';},
  drawChair(c){const x=c.x,y=c.y;
    actx.fillStyle='#100E24';actx.fillRect(x-27,y-34,58,66);
    // encosto
    actx.fillStyle=c.by?'#2ed573':'#ffa502';actx.fillRect(x-26,y-42,52,30);
    actx.lineWidth=4;actx.strokeStyle='#100E24';actx.strokeRect(x-26,y-42,52,30);
    actx.fillStyle='rgba(18,3,31,.35)';actx.fillRect(x-18,y-34,36,6);actx.fillRect(x-18,y-22,36,6);
    // assento e pernas
    actx.fillStyle=c.by?'#27ae60':'#e67e22';actx.fillRect(x-30,y-12,60,16);
    actx.strokeRect(x-30,y-12,60,16);
    actx.fillStyle='#8d5524';
    actx.fillRect(x-26,y+4,9,26);actx.fillRect(x+17,y+4,9,26);
    if(c.by){actx.font='20px "Fredoka"';actx.textAlign='center';
      actx.fillStyle='#FFFFFF';actx.fillText('✓',x,y-52);}},
  draw(){const ms=this.ms;
    const cols=['#FF4F85','#42DDB0','#FFCA45','#FF9F45','#7757F5','#FFFFFF'];
    const cell=106,beat=ms.phase==='dance'?Math.floor(Host.elapsed*3.2):0;
    for(let i=0;i<W/cell+1;i++)for(let j=0;j<H/cell+1;j++){
      actx.fillStyle=ms.phase==='dance'?cols[(i+j*2+beat)%6]:'#241a3d';
      actx.globalAlpha=ms.phase==='dance'?.30:.92;
      actx.fillRect(i*cell,j*cell,cell,cell);}
    actx.globalAlpha=1;drawWalls('#ffa502');
    if(ms.phase==='dance'){
      actx.font='34px "Fredoka"';actx.textAlign='center';
      const bob=Math.sin(Host.elapsed*6)*4;
      actx.fillStyle='#100E24';actx.fillText('♪ DANÇA! ♪',W/2+4,150+bob);
      actx.fillStyle='#FFCA45';actx.fillText('♪ DANÇA! ♪',W/2,146+bob);
    }else{
      for(const c of ms.chairs)this.drawChair(c);
      actx.font='34px "Fredoka"';actx.textAlign='center';
      const txt=ms.phase==='sit'?'🪑 SENTA!':'QUEM FICOU EM PÉ?';
      actx.fillStyle='#100E24';actx.fillText(txt,W/2+4,124);
      actx.fillStyle='#ffa502';actx.fillText(txt,W/2,120);}}
},
{ id:'cores',name:'COR CERTA',time:65,noExtras:true,
  controls:'Joystick corre pra cor pedida • botão = ombrada!',
  objective:'Fique na cor pedida antes do tempo acabar!',
  desc:'Anunciou a cor? Corre pra ela antes do tempo acabar!\nA casa isca pisca pra enganar, mas para antes do fim.\nDepois da rodada 8 só uma casa é a certa e as casas\ntrocam de lugar!',
  palette:[['#ff4757','VERMELHO','★'],['#3742fa','AZUL','●'],
    ['#2ed573','VERDE','▲'],['#ffa502','LARANJA','■'],
    ['#eccc68','AMARELO','♥'],['#ff6b81','ROSA','☾']],
  init(){this.ms={phase:'count',t:3.4,round:0,tiles:[],target:0,total:3.4,
      fake:-1,tileFall:Array(12).fill(0),swapPair:null,swapWarned:false,
      swapped:false,lastBeep:99};
    spawnGrid();
    participants().forEach(e=>{e.lives=3;e.colorPts=0;e.coresRounds=0;e.coresSafeT=0;e.coresFall=null;
      e.botColorRound=0;});
    this.nextRound(true);},
  /* Monta as 12 casas: 2 da cor certa (1 só depois da rodada 8). */
  shuffle(target,correctCount){
    const bag=[];
    for(let i=0;i<correctCount;i++)bag.push(target);
    const others=[0,1,2,3,4,5].filter(c=>c!==target);
    let k=0;
    while(bag.length<12){bag.push(others[k%others.length]);k++;}
    for(let i=bag.length-1;i>0;i--){const j=irand(0,i);[bag[i],bag[j]]=[bag[j],bag[i]];}
    this.ms.tiles=bag;},
  nextRound(first){const ms=this.ms,C=CONFIG.cores;ms.round++;
    ms.target=irand(0,5);ms.phase='count';
    this.shuffle(ms.target,ms.round>8?C.corretasDepois8:2);
    ms.tileFall=Array(12).fill(0);
    participants().forEach(e=>e.coresFall=null);
    ms.total=ms.t=Math.max(C.tempoMin,C.tempoInicial-ms.round*C.tempoPasso);
    const wrongs=ms.tiles.map((c,k)=>c!==ms.target?k:-1).filter(k=>k>=0);
    ms.fake=ms.round>=3&&wrongs.length?pick(wrongs):-1;
    // troca de lugar depois da rodada 8: par sorteado, aviso antes
    ms.swapped=false;ms.swapWarned=false;ms.swapPair=null;
    if(ms.round>8){
      const correct=ms.tiles.map((c,k)=>c===ms.target?k:-1).filter(k=>k>=0);
      if(correct.length&&wrongs.length)
        ms.swapPair=[pick(correct),pick(wrongs)];}
    ms.lastBeep=99;
    if(ms.round===4)announce('⚡ FASE 2!','Cuidado com a casa isca piscando!','#FF4F85');
    if(ms.round===8)announce('⚡ FASE 3!','Tempo curtíssimo, corre!','#FF4F85');
    if(ms.round===9)announce('⚡ SÓ UMA CASA CERTA!','E as casas trocam de lugar!','#FF4F85');
    // sem banner por rodada: a faixa grande da cor já anuncia (e o banner
    // cobria a faixa)
    Sound.beep(true);},
  tileIndexAt(x,y){const tw=(W-72)/4,th=(H-172)/3;
    const i=Math.floor((x-36)/tw),j=Math.floor((y-136)/th);
    if(i<0||i>3||j<0||j>2)return -1;
    return j*4+i;},
  tileAt(x,y){const k=this.tileIndexAt(x,y);
    return k<0?-1:this.ms.tiles[k];},
  judge(){const ms=this.ms;ms.phase='reveal';ms.t=1.5;
    // blocos errados caem de verdade (animação na revelação)
    ms.tiles.forEach((c,k)=>{if(c!==ms.target)ms.tileFall[k]=0.0001;});
    for(const e of aliveList()){
      e.coresRounds=(e.coresRounds||0)+1;
      if(this.tileAt(e.x,e.y)===ms.target){
        e.colorPts+=10;burst(e.x,e.y-20,'#FFCA45',12,220);Sound.coin();
        floater(e.x,e.y-56,'COR CERTA! +10','#FFCA45');
      }else{
        e.lives--;e.squash=.45;e.coresFall={t:0};
        burst(e.x,e.y,'#ff4757',16,280);Sound.splat();Sound.fall();
        floater(e.x,e.y-56,e.lives>0?'COR ERRADA! '+e.lives+' vida(s)':'COR ERRADA DE NOVO!','#ff8fa3');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:170});
        if(e.lives<=0)eliminate(e,'ERROU A COR!');}}
    aliveList().forEach(e=>e.metric=e.colorPts+e.lives*8);},
  update(dt){const ms=this.ms,C=CONFIG.cores;ms.t-=dt;
    stepPhysics(dt,{bounds:'rect',speed:375});
    if(ms.phase==='count')for(const e of aliveList())
      if(this.tileAt(e.x,e.y)===ms.target)e.coresSafeT=(e.coresSafeT||0)+dt;
    if(ms.phase==='count'){
      // troca de lugar: aviso visual breve, depois as casas trocam
      if(ms.swapPair&&!ms.swapped){
        if(!ms.swapWarned&&ms.t<=C.trocaRestando+C.trocaAviso){
          ms.swapWarned=true;Sound.beep(false);
          floater(W/2,156,'⚠ AS CASAS VÃO TROCAR!','#FFCA45');}
        if(ms.t<=C.trocaRestando){
          const[a,b]=ms.swapPair;
          [ms.tiles[a],ms.tiles[b]]=[ms.tiles[b],ms.tiles[a]];
          ms.swapped=true;Sound.boing();
          const tw=(W-72)/4,th=(H-172)/3;
          for(const k of ms.swapPair)
            burst(36+(k%4)*tw+tw/2,136+Math.floor(k/4)*th+th/2,'#FFCA45',16,260);}}
      if(ms.t<1.05&&Math.ceil(ms.t)!==ms.lastBeep){ms.lastBeep=Math.ceil(ms.t);Sound.beep(false);}
      if(ms.t<=0)this.judge();
    }else if(ms.phase==='reveal'){
      for(let k=0;k<12;k++)if(ms.tileFall[k]>0)
        ms.tileFall[k]=Math.min(1,ms.tileFall[k]+dt/C.quedaSeg);
      for(const e of participants())if(e.coresFall)
        e.coresFall.t=Math.min(C.quedaSeg,e.coresFall.t+dt);
      if(ms.t<=0)this.nextRound();}
    aliveList().forEach(e=>e.metric=e.colorPts+e.lives*8);},
  endCheck(){return aliveList().length<=1;},
  metric(e){return e.colorPts+Math.max(0,e.lives)*8+(aliveList().includes(e)?15:0)
    +(e.coresRounds||0)*.1+Math.min(9,(e.coresSafeT||0)*.05);},
  detail(e){return e.colorPts+' pts de cor • '+Math.max(0,e.lives)+' vida(s)';},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':
    '♥'.repeat(Math.max(0,e.lives))+' • vá pro '+
    this.palette[this.ms.target][1]+'!';},
  draw(){const ms=this.ms,C=CONFIG.cores,tw=(W-72)/4,th=(H-172)/3;
    drawScene('cores');
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const k=j*4+i,c=this.palette[ms.tiles[k]][0];
      const x=36+i*tw,y=136+j*th;
      const fall=ms.tileFall[k]||0;
      const fy=fall*fall*132;
      const dim=ms.phase==='reveal'&&ms.tiles[k]!==ms.target;
      actx.save();
      if(fall>0){actx.translate(x+tw/2,y+th/2+fy);
        actx.rotate(fall*.16*(k%2?1:-1));
        actx.translate(-(x+tw/2),-(y+th/2));}
      actx.globalAlpha=(dim?.3:1)*(1-fall*.72);
      actx.fillStyle='#100E24';actx.fillRect(x+4,y+8,tw-8,th-8);
      // isca: pisca a cor pedida, mas ENCERRA antes de 1s pro fim
      const isFake=ms.phase==='count'&&ms.fake===k&&ms.t>C.iscaFim&&
        ms.total-ms.t>.22&&Math.floor(Host.elapsed*10)%2===0;
      const shown=isFake?this.palette[ms.target][0]:c;
      // casa limpa só com a cor: gradiente suave, brilho no topo
      // e sombra interna embaixo pra não ficar chapada
      const cg=actx.createLinearGradient(x,y,x,y+th);
      cg.addColorStop(0,shown);cg.addColorStop(1,shown);
      actx.fillStyle=cg;actx.fillRect(x+4,y+3,tw-8,th-11);
      const luz=actx.createLinearGradient(x,y,x,y+th);
      luz.addColorStop(0,'rgba(255,255,255,.38)');
      luz.addColorStop(.35,'rgba(255,255,255,.06)');
      luz.addColorStop(.75,'rgba(0,0,0,.05)');
      luz.addColorStop(1,'rgba(0,0,0,.30)');
      actx.fillStyle=luz;actx.fillRect(x+4,y+3,tw-8,th-11);
      // brilho diagonal discreto
      actx.save();actx.beginPath();actx.rect(x+4,y+3,tw-8,th-11);actx.clip();
      actx.fillStyle='rgba(255,255,255,.10)';
      actx.beginPath();
      actx.moveTo(x+tw*.08,y+th);actx.lineTo(x+tw*.52,y);
      actx.lineTo(x+tw*.78,y);actx.lineTo(x+tw*.34,y+th);
      actx.closePath();actx.fill();actx.restore();
      if(ms.phase==='count'&&ms.tiles[k]===ms.target&&ms.t<.8){
        actx.strokeStyle='rgba(255,255,255,'+(.5+Math.sin(Host.elapsed*14)*.4)+')';
        actx.lineWidth=5;actx.strokeRect(x+9,y+8,tw-18,th-21);}
      // aviso da troca: as duas casas piscam com setas
      if(ms.phase==='count'&&ms.swapPair&&ms.swapWarned&&!ms.swapped&&
         ms.swapPair.includes(k)){
        const pulse=.55+.45*Math.sin(Host.elapsed*16);
        actx.strokeStyle='rgba(255,202,69,'+pulse+')';actx.lineWidth=7;
        actx.strokeRect(x+8,y+7,tw-16,th-19);
        actx.font='700 34px Fredoka';actx.fillStyle='#FFCA45';
        actx.fillText('⇄',x+tw/2,y+42);}
      actx.lineWidth=4;actx.strokeStyle='#100E24';actx.strokeRect(x+4,y+3,tw-8,th-11);
      actx.fillStyle='rgba(255,255,255,.20)';actx.fillRect(x+12,y+9,tw-40,8);
      if(ms.phase==='reveal'&&ms.tiles[k]===ms.target){
        actx.font='34px "Fredoka"';actx.textAlign='center';
        actx.fillStyle='rgba(18,3,31,.75)';actx.fillText('✓',x+tw-30,y+42);}
      actx.restore();actx.globalAlpha=1;}
    // faixa grande: nome da cor pedida + contagem
    const tc=this.palette[ms.target];
    actx.fillStyle='#100E24';actx.fillRect(W/2-268,68,544,54);
    actx.fillStyle=tc[0];actx.fillRect(W/2-272,64,544,54);
    actx.lineWidth=4;actx.strokeStyle='#100E24';actx.strokeRect(W/2-272,64,544,54);
    actx.font='700 38px Fredoka';actx.textAlign='center';
    actx.fillStyle=['#eccc68','#ffa502','#2ed573'].includes(tc[0])?'#17152E':'#FFFFFF';
    actx.fillText(tc[1]+'!'+
      (ms.phase==='count'?'  '+Math.ceil(Math.max(0,ms.t)):''),W/2,104);
    if(ms.phase==='count'){
      actx.fillStyle='rgba(18,3,31,.8)';actx.fillRect(W/2-272,120,544,9);
      actx.fillStyle='#FFFFFF';
      actx.fillRect(W/2-272,120,544*clamp(ms.t/ms.total,0,1),9);}}
},
{ id:'semaforo',name:'LUZ VERDE, LUZ VERMELHA',time:65,noExtras:true,
  objective:'Corra no verde, congele no vermelho!',
  desc:'Luz verde: corre pra chegada! Luz vermelha: quem se mexer\nvolta pra largada (sem perder vida). Chegar dá bônus!',
  init(){this.ms={phase:'green',t:rand(2.2,3.6),grace:0};
    participants().forEach((e,i)=>{e.racePts=0;e.bestX=0;e.caught=false;
      e.x=140;e.y=170+(i%6)*88;e.vx=e.vy=0;});},
  update(dt){const ms=this.ms;ms.t-=dt;
    if(ms.phase==='green'&&ms.t<=0){ms.phase='yellow';ms.t=.65;
      announce('🟡 AMARELO…','Prepara pra parar!','#ffa502');Sound.beep(false);}
    else if(ms.phase==='yellow'&&ms.t<=0){ms.phase='red';ms.t=rand(1.8,3);ms.grace=.45;
      aliveList().forEach(e=>e.caught=false);
      announce('🔴 LUZ VERMELHA!','Ninguém se mexe!','#ff4757');Sound.beep(true);
      participants().forEach(e=>{if(!e.isHost)sendTo(e.id,{k:'vib',ms:70});});}
    else if(ms.phase==='red'&&ms.t<=0){ms.phase='green';ms.t=rand(2,3.6);
      announce('🟢 LUZ VERDE!','Corre!','#2ed573');Sound.coin();}
    ms.grace=Math.max(0,ms.grace-dt);
    stepPhysics(dt,{bounds:'rect',speed:365,friction:ms.phase==='red'?4.4:2.0});
    for(const e of aliveList()){
      e.bestX=Math.max(e.bestX,e.x);
      if(ms.phase==='red'&&ms.grace<=0&&!e.caught){
        const speed=Math.hypot(e.vx,e.vy),inp=Math.hypot(e.input.x,e.input.y);
        if((speed>205||e.dashT>0||(inp>.6&&speed>130))&&e.invuln<=0){
          e.caught=true;e.squash=.45;e.invuln=1;
          floater(e.x,e.y-56,'MEXEU! VOLTA!','#ff8fa3');
          burst(e.x,e.y,'#ff4757',18,300);Sound.splat();
          Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+3);
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:170});
          e.x=140;e.vx=e.vy=0;e.bestX=140;}}
      if(e.x>=1130){e.racePts+=50;e.bestX=140;
        burst(1150,e.y,'#FFCA45',30,380);Sound.goal();Sound.cheer();
        floater(1060,e.y-56,'CHEGOU! +50','#FFCA45');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:[60,40,60]});
        e.x=140;e.vx=e.vy=0;}}
    aliveList().forEach(e=>e.metric=e.racePts+Math.round(clamp((e.bestX-140)/990,0,1)*30));},
  metric(e){return e.racePts+Math.round(clamp((e.bestX-140)/990,0,1)*30);},
  detail(e){return e.racePts+' pts de corrida';},
  padSub(e){return this.ms.phase==='red'?'🔴 CONGELA!':
    this.ms.phase==='yellow'?'🟡 prepara pra parar…':'🟢 CORRE pra direita!';},
  draw(){const ms=this.ms;
    drawFloor('#12351f','#17402a');drawWalls('#2ed573');
    // pista com faixas
    actx.fillStyle='rgba(255,243,214,.16)';
    for(let j=0;j<6;j++)actx.fillRect(90,128+j*88,W-180,4);
    // largada e chegada quadriculadas
    for(const lx of [118,1138])for(let j=0;j<12;j++)for(let i=0;i<2;i++){
      actx.fillStyle=(i+j)%2?'#100E24':'#FFFFFF';
      actx.fillRect(lx+i*22,104+j*44,22,44);}
    actx.font='17px "Fredoka"';actx.textAlign='center';
    actx.fillStyle='#FFFFFF';actx.fillText('LARGADA',140,96);
    actx.fillText('CHEGADA',1160,96);
    // semáforo grande
    const sx=W/2,sy=92;
    actx.fillStyle='#100E24';actx.fillRect(sx-96,sy-38,192,76);
    actx.lineWidth=4;actx.strokeStyle='#FFFFFF';actx.strokeRect(sx-96,sy-38,192,76);
    const lights=[['#ff4757',ms.phase==='red'],['#ffa502',ms.phase==='yellow'],
      ['#2ed573',ms.phase==='green']];
    lights.forEach((L,i)=>{actx.beginPath();actx.arc(sx-58+i*58,sy,22,0,7);
      actx.globalAlpha=L[1]?1:.22;actx.fillStyle=L[0];actx.fill();
      actx.globalAlpha=1;actx.lineWidth=3;actx.strokeStyle='#100E24';actx.stroke();});
    if(ms.phase==='red'){
      actx.strokeStyle='rgba(255,71,87,'+(.5+Math.sin(Host.elapsed*8)*.3)+')';
      actx.lineWidth=14;actx.strokeRect(7,7,W-14,H-14);}}
},
{ id:'minado',name:'CAMPO MINADO',time:65,
  objective:'Revele casas seguras, fuja das minas!',
  desc:'Pisar numa casa revela o que tem embaixo: segura vale ponto,\nmina explode e tira vida. O número conta as minas vizinhas!',
  init(){this.ms={tiles:[],grace:1,revealed:0};
    spawnGrid();
    participants().forEach(e=>{e.lives=3;e.minePts=0;e.stepCd=0;});
    this.shuffle();},
  shuffle(){const ms=this.ms;ms.tiles=[];ms.revealed=0;ms.grace=1.2;
    const mines=new Set();
    while(mines.size<8)mines.add(irand(0,39));
    for(let k=0;k<40;k++)ms.tiles.push({mine:mines.has(k),open:false});
    for(let k=0;k<40;k++){const i=k%8,j=Math.floor(k/8);let n=0;
      for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
        const ii=i+di,jj=j+dj;
        if(ii>=0&&ii<8&&jj>=0&&jj<5&&ms.tiles[jj*8+ii].mine)n++;}
      ms.tiles[k].near=n;}},
  tileAt(x,y){const tw=(W-180)/8,th=(H-190)/5;
    const i=Math.floor((x-90)/tw),j=Math.floor((y-120)/th);
    if(i<0||i>7||j<0||j>4)return -1;
    return j*8+i;},
  update(dt){const ms=this.ms;ms.grace=Math.max(0,ms.grace-dt);
    stepPhysics(dt,{bounds:'rect',speed:355});
    for(const e of aliveList()){
      e.stepCd=Math.max(0,e.stepCd-dt);
      const k=this.tileAt(e.x,e.y);
      if(k<0||ms.grace>0||e.stepCd>0)continue;
      const t=ms.tiles[k];
      if(t.open)continue;
      t.open=true;ms.revealed++;e.stepCd=.28;
      const tw=(W-180)/8,th=(H-190)/5;
      const cx=90+(k%8)*tw+tw/2,cy=120+Math.floor(k/8)*th+th/2;
      if(t.mine){
        e.lives--;e.invuln=1.3;e.stun=Math.max(e.stun,.6);e.squash=.5;
        const a=Math.atan2(e.y-cy,e.x-cx)||rand(0,6.3);
        e.vx+=Math.cos(a)*460;e.vy+=Math.sin(a)*460;
        burst(cx,cy,'#FF9F45',38,480);burst(cx,cy,'#ff4757',24,360);
        Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+6);Sound.explosion();
        floater(e.x,e.y-56,e.lives>0?'💣 MINA! '+e.lives+' vida(s)':'💣 BOOOM!','#ff8fa3');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:200});
        if(e.lives<=0)eliminate(e,'PISOU NA MINA!');
      }else{
        e.minePts+=6;burst(cx,cy,'#70a1ff',10,200);Sound.coin();
        floater(e.x,e.y-52,'+6','#70a1ff');}}
    if(ms.revealed>=26&&aliveList().length>1){
      announce('💣 CAMPO NOVO!','Minas embaralhadas de novo!','#70a1ff');
      Sound.horn();this.shuffle();}
    aliveList().forEach(e=>e.metric=e.minePts+e.lives*10);},
  endCheck(){return aliveList().length<=1;},
  metric(e){return e.minePts+Math.max(0,e.lives)*10+(aliveList().includes(e)?15:0);},
  detail(e){return e.minePts+' pts de campo • '+Math.max(0,e.lives)+' vida(s)';},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':
    '♥'.repeat(Math.max(0,e.lives))+' • pise nas casas com ?';},
  draw(){const ms=this.ms,tw=(W-180)/8,th=(H-190)/5;
    actx.fillStyle='#101d33';actx.fillRect(0,0,W,H);drawWalls('#70a1ff');
    for(let k=0;k<40;k++){const t=ms.tiles[k];
      const x=90+(k%8)*tw,y=120+Math.floor(k/8)*th;
      actx.fillStyle='#100E24';actx.fillRect(x+4,y+8,tw-8,th-8);
      if(!t.open){
        actx.fillStyle=(k%2)?'#3d5a80':'#46689a';actx.fillRect(x+4,y+3,tw-8,th-11);
        actx.lineWidth=4;actx.strokeStyle='#100E24';actx.strokeRect(x+4,y+3,tw-8,th-11);
        actx.fillStyle='rgba(255,255,255,.18)';actx.fillRect(x+11,y+8,tw-36,7);
        actx.font='26px "Fredoka"';actx.textAlign='center';
        actx.fillStyle='rgba(255,243,214,.85)';actx.fillText('?',x+tw/2,y+th/2+10);
      }else if(t.mine){
        actx.fillStyle='#5c1a1a';actx.fillRect(x+4,y+3,tw-8,th-11);
        actx.lineWidth=4;actx.strokeStyle='#100E24';actx.strokeRect(x+4,y+3,tw-8,th-11);
        const cx=x+tw/2,cy=y+th/2;
        actx.strokeStyle='#100E24';actx.lineWidth=6;
        for(let s=0;s<8;s++){const a=s/8*Math.PI*2;
          actx.beginPath();actx.moveTo(cx,cy);
          actx.lineTo(cx+Math.cos(a)*30,cy+Math.sin(a)*30);actx.stroke();}
        actx.beginPath();actx.arc(cx,cy,21,0,7);
        actx.fillStyle='#1c1c2e';actx.fill();actx.lineWidth=4;actx.stroke();
        actx.fillStyle='#ff4757';actx.beginPath();actx.arc(cx-6,cy-6,6,0,7);actx.fill();
      }else{
        actx.fillStyle='#1e3a2f';actx.fillRect(x+4,y+3,tw-8,th-11);
        actx.lineWidth=4;actx.strokeStyle='#100E24';actx.strokeRect(x+4,y+3,tw-8,th-11);
        actx.font='28px "Fredoka"';actx.textAlign='center';
        const numCols=['#2ed573','#70a1ff','#ffa502','#ff4757','#ff6b81','#eccc68','#FFFFFF','#FFFFFF'];
        actx.fillStyle=t.near?numCols[t.near-1]:'rgba(46,213,115,.5)';
        actx.fillText(t.near?String(t.near):'✓',x+tw/2,y+th/2+11);}}
    if(ms.grace>0){actx.font='22px "Fredoka"';actx.textAlign='center';
      actx.fillStyle='#70a1ff';actx.fillText('PREPARA…',W/2,102);}}
},
{ id:'alvos',name:'ESTOURA ALVOS',time:50,
  objective:'Estoure os alvos! Dourado vale 3!',
  desc:'Alvo redondo vale 1, dourado vale 3 — corre que eles somem!\nCuidado com o alvo-bomba preto: ele te deixa tonto!',
  init(){this.ms={targets:[],spawnT:0};spawnCircle(300);
    participants().forEach(e=>e.pts=0);
    for(let i=0;i<5;i++)this.spawnTarget();},
  spawnTarget(){const ms=this.ms;
    let x=rand(130,W-130),y=rand(140,H-120);
    for(let k=0;k<8;k++){x=rand(130,W-130);y=rand(140,H-120);
      if(ms.targets.every(t=>dist(x,y,t.x,t.y)>110))break;}
    const roll=Math.random();
    const kind=roll<.14?'gold':roll<.29?'bomb':'normal';
    ms.targets.push({x,y,kind,t:0,life:rand(3.2,4.6),
      r:kind==='gold'?29:kind==='bomb'?32:36,
      col:pick(['#FF4F85','#42DDB0','#FFCA45','#7757F5','#FF9F45'])});},
  update(dt){const ms=this.ms;ms.spawnT-=dt;
    const cap=Math.min(9,5+aliveList().length);
    if(ms.spawnT<=0){ms.spawnT=Math.max(.34,.62-Host.elapsed*.005);
      if(ms.targets.length<cap)this.spawnTarget();}
    stepPhysics(dt,{bounds:'rect',speed:355});
    for(const t of ms.targets){t.t+=dt;
      if(t.t>=t.life){t.dead=true;burst(t.x,t.y,'rgba(255,243,214,.8)',6,120);continue;}
      for(const e of aliveList()){
        if(t.dead||dist(e.x,e.y,t.x,t.y)>e.r+t.r*.82)continue;
        t.dead=true;
        if(t.kind==='bomb'){
          e.stun=Math.max(e.stun,1.05);e.spinT=Math.max(e.spinT,.75);e.squash=.45;
          const a=Math.atan2(e.y-t.y,e.x-t.x)||rand(0,6.3);
          e.vx+=Math.cos(a)*430;e.vy+=Math.sin(a)*430;
          e.pts=Math.max(0,e.pts-2);
          burst(t.x,t.y,'#2b2b3d',26,420);burst(t.x,t.y,'#FF9F45',16,300);
          Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+5);Sound.explosion();
          floater(e.x,e.y-54,'BOMBA! -2','#ff8fa3');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:180});
        }else{
          const val=t.kind==='gold'?3:1;e.pts+=val;
          burst(t.x,t.y,t.kind==='gold'?'#FFCA45':t.col,t.kind==='gold'?24:15,300);
          Sound.pop();if(t.kind==='gold')Sound.coin();
          floater(t.x,t.y-40,(t.kind==='gold'?'★ +3':'+1'),
            t.kind==='gold'?'#FFCA45':'#FFFFFF');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:t.kind==='gold'?[40,40,70]:40});
        }
        break;
      }}
    ms.targets=ms.targets.filter(t=>!t.dead);
    aliveList().forEach(e=>e.metric=e.pts*10);},
  metric(e){return (e.pts||0)*10;},
  detail(e){return (e.pts||0)+' ponto(s) de alvo';},
  padSub(e){return (e.pts||0)+' pts • dourado vale 3, preto é bomba!';},
  draw(){drawFloor('#2b1030','#38164a');drawWalls('#ff5a1f');
    for(const t of this.ms.targets){
      const left=t.life-t.t,shrink=left<.6?.55+.45*(left/.6):1;
      const r=t.r*shrink*(1+Math.sin(Host.elapsed*6+t.x)*.045);
      actx.save();actx.translate(t.x,t.y);
      actx.beginPath();actx.arc(3,6,r,0,7);actx.fillStyle='#100E24';actx.fill();
      if(t.kind==='bomb'){
        actx.beginPath();actx.arc(0,0,r,0,7);actx.fillStyle='#1c1c2e';actx.fill();
        actx.lineWidth=5;actx.strokeStyle='#ff4757';actx.stroke();
        actx.fillStyle='#FFFFFF';
        actx.beginPath();actx.arc(-r*.34,-r*.14,r*.17,0,7);actx.fill();
        actx.beginPath();actx.arc(r*.34,-r*.14,r*.17,0,7);actx.fill();
        actx.fillRect(-r*.4,r*.3,r*.8,r*.2);
        actx.fillStyle='#100E24';
        for(let i=-1;i<=1;i++)actx.fillRect(i*r*.3-2,r*.3,4,r*.2);
        actx.strokeStyle='#FFCA45';actx.lineWidth=4;actx.beginPath();
        actx.moveTo(0,-r);actx.quadraticCurveTo(r*.5,-r*1.45,r*.85,-r*1.2);actx.stroke();
        if(Math.floor(Host.elapsed*8)%2===0){
          actx.font='20px "Fredoka"';actx.textAlign='center';
          actx.fillStyle='#ff4757';actx.fillText('!',0,-r-14);}
      }else{
        const main=t.kind==='gold'?'#FFCA45':t.col;
        actx.beginPath();actx.arc(0,0,r,0,7);actx.fillStyle='#FFFFFF';actx.fill();
        actx.lineWidth=5;actx.strokeStyle='#100E24';actx.stroke();
        actx.beginPath();actx.arc(0,0,r*.72,0,7);actx.fillStyle=main;actx.fill();
        actx.lineWidth=4;actx.stroke();
        actx.beginPath();actx.arc(0,0,r*.44,0,7);actx.fillStyle='#FFFFFF';actx.fill();actx.stroke();
        actx.beginPath();actx.arc(0,0,r*.2,0,7);
        actx.fillStyle=t.kind==='gold'?'#FF9F45':'#ff4757';actx.fill();actx.stroke();
        if(t.kind==='gold'){actx.font='16px "Fredoka"';actx.textAlign='center';
          actx.fillStyle='#100E24';actx.fillText('3',0,-r-10);}
      }
      // anel do tempo de vida
      actx.beginPath();actx.arc(0,0,r+8,-Math.PI/2,-Math.PI/2+6.283*(left/t.life));
      actx.lineWidth=4;actx.strokeStyle=left<1?'#ff4757':'rgba(255,243,214,.75)';actx.stroke();
      actx.restore();}}
},
{ id:'rastro',name:'RASTRO MORTAL',time:90,
  controls:'Joystick curva sem parar • botão = PULAR o rastro!',
  objective:'Não encoste no rastro! Melhor de 3 rodadas.',
  desc:'Melhor de 3 rodadas rápidas! 3s de largada sem rastro,\ndepois ele aparece e mata. Curve com calma (sem giro\ninstantâneo) e pule por cima do rastro com o botão!',
  init(){this.ms={trails:[],sampleT:0,phase:1,inset:0,round:1,wins:{},
      surv:{},state:'play',interT:0,roundStart:0,over:false,lastWinner:null};
    this.setupRound();},
  setupRound(){const ms=this.ms;spawnCircle(330);
    ms.trails=[];ms.phase=1;ms.inset=0;ms.sampleT=0;
    ms.roundStart=Host.elapsed;ms.state='play';
    participants().forEach(e=>{e.alive=true;e.ghost=false;e.invuln=0;
      e.stun=0;e.dashCd=0;e.dashT=0;e.jumpT=0;e.roundSurvived=0;
      // largada virada pra fora: apontando pra longe do centro
      e.heading=Math.atan2(e.y-H/2,e.x-W/2);
      e.vx=Math.cos(e.heading)*205;e.vy=Math.sin(e.heading)*205;
      e.face=e.vx>=0?1:-1;e.trailX=e.x;e.trailY=e.y;e.input={x:0,y:0};});},
  rel(){return Host.elapsed-this.ms.roundStart;},
  onDash(e){const C=CONFIG.rastro;
    if(e.jumpT>0)return true;
    e.jumpT=C.puloDur;e.dashCd=C.puloCd;e.squash=-.2;
    const a=e.heading!=null?e.heading:Math.atan2(e.input.y,e.input.x);
    e.vx+=Math.cos(a)*C.puloForca;e.vy+=Math.sin(a)*C.puloForca;
    burst(e.x,e.y+18,'rgba(237,235,255,.8)',8,150);Sound.dash();
    return true;},
  endRound(){const ms=this.ms,rel=this.rel();
    for(const e of participants()){
      const t=e.alive&&!e.ghost?rel:(e.roundSurvived||0);
      ms.surv[e.id]=(ms.surv[e.id]||0)+t;}
    const alive=aliveList();
    const winner=alive.length===1?alive[0]:participants().slice().sort((a,b)=>
      ((b.alive&&!b.ghost?rel:b.roundSurvived||0)-(a.alive&&!a.ghost?rel:a.roundSurvived||0))||
      (b.ko-a.ko))[0];
    ms.lastWinner=winner;
    if(winner)ms.wins[winner.id]=(ms.wins[winner.id]||0)+1;
    const wins=winner?(ms.wins[winner.id]||0):0;
    if(wins>=CONFIG.rastro.roundsParaVencer||ms.round>=3){ms.over=true;
      announce('🏆 '+(winner?winner.name:'NINGUÉM')+' VENCEU O RASTRO!',
        'Placar de rounds no topo da arena','#FFCA45');Sound.cheer();}
    else{ms.state='inter';ms.interT=CONFIG.rastro.interRound;
      announce('RODADA '+ms.round+' É DE '+(winner?winner.name:'NINGUÉM')+'!',
        'Melhor de 3 — próxima rodada já vem','#42DDB0');Sound.horn();}},
  update(dt){const ms=this.ms,C=CONFIG.rastro;
    if(ms.state==='inter'){ms.interT-=dt;
      participants().forEach(e=>e.input={x:0,y:0});
      stepPhysics(dt,{bounds:'rect',speed:300,friction:2.4});
      if(ms.interT<=0){ms.round++;this.setupRound();
        announce('RODADA '+ms.round+'!','3s sem rastro — se espalhem!','#FFCA45');
        Sound.beep(true);}
      return;}
    const rel=this.rel();
    const ph=rel>26?3:rel>14?2:1;
    if(ph>ms.phase){ms.phase=ph;
      announce('⚡ FASE '+ph+'!','A arena encolheu!','#FF4F85');Sound.horn();}
    ms.inset=ph===3?112:ph===2?58:0;
    // direção contínua: o rumo gira no máximo curvaMax rad/s
    for(const e of aliveList()){
      if(e.heading==null)e.heading=Math.atan2(e.vy,e.vx);
      const mag=Math.hypot(e.input.x,e.input.y);
      if(mag>.18&&e.stun<=0){
        const want=Math.atan2(e.input.y,e.input.x);
        let diff=want-e.heading;
        while(diff>Math.PI)diff-=Math.PI*2;
        while(diff<-Math.PI)diff+=Math.PI*2;
        e.heading+=clamp(diff,-C.curvaMax*dt,C.curvaMax*dt);}
      e.input={x:Math.cos(e.heading),y:Math.sin(e.heading)};
      e.jumpT=Math.max(0,(e.jumpT||0)-dt);}
    stepPhysics(dt,{bounds:'rect',speed:Math.min(400,272+rel*2),friction:2.55});
    // bateu na parede: o rumo reflete junto (senão fica preso de frente)
    for(const e of aliveList()){
      if(e.heading==null)continue;
      if(e.x<=ARENA.l+e.r+1&&Math.cos(e.heading)<0)e.heading=Math.PI-e.heading;
      if(e.x>=ARENA.r-e.r-1&&Math.cos(e.heading)>0)e.heading=Math.PI-e.heading;
      if(e.y<=ARENA.t+e.r+1&&Math.sin(e.heading)<0)e.heading=-e.heading;
      if(e.y>=ARENA.b-e.r-1&&Math.sin(e.heading)>0)e.heading=-e.heading;}
    participants().forEach(e=>e.metric=this.metric(e));
    if(ph>=2)for(const e of aliveList()){
      if(e.jumpT>0)continue;
      if(e.x<ARENA.l+ms.inset||e.x>ARENA.r-ms.inset||
          e.y<ARENA.t+ms.inset||e.y>ARENA.b-ms.inset){
        e.roundSurvived=rel;
        burst(e.x,e.y,'#8FA8FF',26,380);Sound.splat();
        eliminate(e,'FORA DA ARENA!');}}
    ms.sampleT-=dt;
    if(rel>C.semRastro&&ms.sampleT<=0){ms.sampleT=.045;
      for(const e of aliveList()){
        if(e.jumpT>0){e.trailX=e.x;e.trailY=e.y;continue;} // no ar não risca
        if(dist(e.x,e.y,e.trailX,e.trailY)>15){
          ms.trails.push({x:e.x,y:e.y,owner:e,t:Host.elapsed,
            col:COLORS[e.avatar.color]});
          e.trailX=e.x;e.trailY=e.y;}}}
    const life=C.vidaPorFase[ph-1]||8;ms.life=life;
    ms.trails=ms.trails.filter(p=>Host.elapsed-p.t<life);
    if(rel>C.semRastro+.2){
      // grade espacial da fase 1: testa TODOS os pontos perto do herói
      const cell=42,grid=new Map();
      for(const p of ms.trails){
        const k=Math.floor(p.x/cell)+':'+Math.floor(p.y/cell);
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push(p);}
      for(const e of aliveList()){
        if(e.invuln>0||e.jumpT>0)continue; // pulando passa por cima
        const gx=Math.floor(e.x/cell),gy=Math.floor(e.y/cell);
        let hit=null;
        for(let ix=gx-1;ix<=gx+1&&!hit;ix++)for(let iy=gy-1;iy<=gy+1&&!hit;iy++){
          const bucket=grid.get(ix+':'+iy);if(!bucket)continue;
          for(const p of bucket){
            const age=Host.elapsed-p.t;
            if(p.owner===e&&age<1.6)continue;
            if(p.owner!==e&&age<.9)continue; // rastro recém-nascido ainda não mata
            if(dist(e.x,e.y,p.x,p.y)<15){hit=p;break;}}}
        if(hit){e.roundSurvived=rel;
          if(hit.owner&&hit.owner!==e){e.lastHitBy=hit.owner.id;e.lastHitT=Host.elapsed;}
          burst(e.x,e.y,hit.col,26,360);Sound.splat();
          Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+4);
          eliminate(e,hit.owner===e?'NO PRÓPRIO RASTRO!':'NO RASTRO!');}}}
    if(!ms.over&&(aliveList().length<=1||rel>=C.roundMax))this.endRound();},
  endCheck(){return this.ms.over;},
  metric(e){const ms=this.ms;
    return Math.round((ms.wins[e.id]||0)*100+(ms.surv[e.id]||0)+
      (e.alive&&!e.ghost?this.rel():0)+e.ko*5);},
  detail(e){const ms=this.ms,w=ms.wins[e.id]||0;
    return w+' round(s) vencido(s) • '+Math.round(ms.surv[e.id]||0)+'s no total';},
  padSub(e){const ms=this.ms;
    return e.ghost?'fantasma • jogue tomates!':
      'rodada '+ms.round+'/3 • '+(ms.wins[e.id]||0)+' round(s) • pule o rastro!';},
  draw(){drawScene('rastro');const ms=this.ms,rel=this.rel();
    if((ms.phase||1)>=2&&ms.state==='play'){const ins=ms.inset;
      actx.fillStyle='rgba(255,34,85,.14)';
      actx.fillRect(ARENA.l,ARENA.t,ARENA.r-ARENA.l,ins);
      actx.fillRect(ARENA.l,ARENA.b-ins,ARENA.r-ARENA.l,ins);
      actx.fillRect(ARENA.l,ARENA.t+ins,ins,ARENA.b-ARENA.t-ins*2);
      actx.fillRect(ARENA.r-ins,ARENA.t+ins,ins,ARENA.b-ARENA.t-ins*2);
      actx.strokeStyle='rgba(255,34,85,'+(.6+Math.sin(Host.elapsed*7)*.3)+')';
      actx.lineWidth=6;
      actx.strokeRect(ARENA.l+ins,ARENA.t+ins,
        ARENA.r-ARENA.l-ins*2,ARENA.b-ARENA.t-ins*2);
      actx.font='19px "Fredoka"';actx.textAlign='center';actx.fillStyle='#ff8fa3';
      actx.fillText('⚠ FIQUE DENTRO DO QUADRADO ⚠',W/2,ARENA.t+ins-14);}
    const pts=ms.trails;
    actx.lineCap='round';actx.lineJoin='round';
    // pontos vêm intercalados por herói: desenha agrupado por dono
    const porDono=new Map();
    for(const p of pts){
      if(!porDono.has(p.owner))porDono.set(p.owner,[]);
      porDono.get(p.owner).push(p);}
    for(const pass of [[23,.18],[15,.88],[5,.92]]){
      for(const lista of porDono.values()){
        for(let i=0;i<lista.length-1;i++){
          const p=lista[i],q=lista[i+1];
          if(q.t-p.t>.25)continue;
          const fade=clamp(1-(Host.elapsed-p.t)/(ms.life||4.5),0,1);
          actx.globalAlpha=pass[1]*(.25+.75*fade);
          actx.strokeStyle=pass[0]===5?'#ffffff':p.col;
          actx.lineWidth=pass[0];
          actx.beginPath();actx.moveTo(p.x,p.y);actx.lineTo(q.x,q.y);actx.stroke();}}}
    actx.globalAlpha=1;
    // placar de rounds (melhor de 3)
    const list=participants();
    actx.font='800 22px Nunito';actx.textAlign='center';
    const label='RODADA '+Math.min(3,ms.round)+' DE 3';
    actx.fillStyle='rgba(13,10,36,.88)';
    const bw=Math.max(380,list.length*118+210);
    actx.beginPath();actx.roundRect(W/2-bw/2,66,bw,46,14);actx.fill();
    actx.lineWidth=3;actx.strokeStyle='rgba(150,170,255,.6)';actx.stroke();
    actx.fillStyle='#FFCA45';actx.fillText(label,W/2-bw/2+104,97);
    const chipStep=(bw-220)/Math.max(1,list.length);
    list.forEach((e,i)=>{const cx=W/2-bw/2+220+chipStep*(i+.5);
      actx.fillStyle=COLORS[e.avatar.color]||'#FF4F85';
      actx.beginPath();actx.arc(cx-34,89,11,0,7);actx.fill();
      actx.lineWidth=3;actx.strokeStyle='#100E24';actx.stroke();
      actx.fillStyle='#FFFFFF';actx.font='800 22px Nunito';
      actx.fillText((e.num||'?')+' '+'●'.repeat(ms.wins[e.id]||0)+
        '○'.repeat(Math.max(0,2-(ms.wins[e.id]||0))),cx+18,97);});
    if(ms.state==='play'&&rel<CONFIG.rastro.semRastro){
      actx.font='600 30px Fredoka';actx.textAlign='center';
      actx.fillStyle='#100E24';
      actx.fillText('LARGADA LIMPA… rastro em '+
        Math.ceil(CONFIG.rastro.semRastro-rel),W/2+3,143);
      actx.fillStyle='#BFD0FF';
      actx.fillText('LARGADA LIMPA… rastro em '+
        Math.ceil(CONFIG.rastro.semRastro-rel),W/2,140);}
    if(ms.state==='inter'){
      actx.font='600 34px Fredoka';actx.textAlign='center';
      actx.fillStyle='#100E24';
      actx.fillText('PREPARA PRA RODADA '+(ms.round+1)+'…',W/2+3,153);
      actx.fillStyle='#42DDB0';
      actx.fillText('PREPARA PRA RODADA '+(ms.round+1)+'…',W/2,150);}}
},
{ id:'serras',name:'SERRAS MALUCAS',time:60,
  controls:'Joystick desvia • botão = ombrada pra escapar!',
  objective:'Desvie das serras! Raspou sem morrer, pontua!',
  desc:'Serras em ondas, de tamanhos diferentes, com aviso\nantes de nascer e de mudar de direção. Passar raspando\ndá pontos de QUASE! 3 vidas por herói. Sobreviva!',
  init(){this.ms={saws:[],warns:[],spawnT:9,turnT:6,phase:1,wave:0};
    spawnCorners(520,235);
    participants().forEach(e=>{e.lives=3;e.quase=0;e.quaseCd=0;});
    this.warnSaw(W/2-260,170,44,rand(0,6.28));
    this.warnSaw(W/2+260,H-170,44,rand(0,6.28));},
  warnSaw(x,y,r,ang){const sp=150+Host.elapsed*2;
    this.ms.warns.push({kind:'spawn',x,y,r,t:CONFIG.serras.aviso,
      vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp});},
  wave(){const ms=this.ms,ph=ms.phase||1;
    const cap=participants().length+2+(ph===3?1:0); // 4 heróis: 6 serras (7 na F3)
    if(ms.saws.length+ms.warns.length>=cap)return;
    ms.wave++;
    const spots=[];
    const kind=ms.wave%3;
    if(kind===1){ // linha: levas da esquerda ou da direita
      const left=Math.random()<.5,x=left?120:W-120,ang=left?0:Math.PI;
      for(const y of[180,378,576])spots.push([x,y,ang+rand(-.35,.35)]);
    }else if(kind===2){ // cantos
      for(const[cx,cy]of[[150,165],[W-150,165],[150,H-135],[W-150,H-135]])
        spots.push([cx,cy,Math.atan2(H/2-cy,W/2-cx)+rand(-.4,.4)]);
    }else{ // cruz: topo e base
      spots.push([W/2-330,150,Math.PI/2],[W/2+330,150,Math.PI/2],
        [W/2-330,H-130,-Math.PI/2],[W/2+330,H-130,-Math.PI/2]);}
    let added=0;
    for(const[x,y,ang]of spots){
      if(ms.saws.length+ms.warns.length>=cap)break;
      if(aliveList().some(e=>dist(x,y,e.x,e.y)<190))continue;
      this.warnSaw(x,y,pick(CONFIG.serras.tamanhos),ang);added++;}
    if(added){announce('🌊 ONDA DE SERRAS!','Olha as sombras e as setas!','#FFCA45');
      Sound.horn();}},
  update(dt){const ms=this.ms,C=CONFIG.serras;
    const ph=phaseCheck(ms,'Mais serras, mais velocidade!');
    ms.spawnT-=dt;
    if(ms.spawnT<=0){ms.spawnT=ph===3?8.5:10;this.wave();}
    ms.turnT-=dt;
    if(ms.turnT<=0&&ms.saws.length){ms.turnT=rand(4.5,6.5);
      const livres=ms.saws.filter(s=>!s.turnWarn);
      if(livres.length){const s=pick(livres);s.turnWarn=true;
        ms.warns.push({kind:'turn',saw:s,t:C.aviso,ang:rand(0,6.283)});}}
    // avisos: sombra + seta por 0,8s antes de nascer/mudar
    for(const w of ms.warns){w.t-=dt;
      if(w.t>0)continue;
      if(w.kind==='spawn'){
        ms.saws.push({x:w.x,y:w.y,vx:w.vx,vy:w.vy,r:w.r,
          ang:rand(0,6.3),spin:rand(7,11)*(Math.random()<.5?-1:1),trail:[],trailT:0});
        burst(w.x,w.y,'#FFCA45',16,300);Sound.thump(.3);
      }else if(w.saw&&ms.saws.includes(w.saw)){
        const s=w.saw,v=Math.hypot(s.vx,s.vy)||200;
        s.vx=Math.cos(w.ang)*v;s.vy=Math.sin(w.ang)*v;s.turnWarn=false;
        burst(s.x,s.y,'#FFCA45',14,280);Sound.horn();
        floater(s.x,s.y-s.r-16,'MUDOU DE DIREÇÃO!','#FFCA45');}}
    ms.warns=ms.warns.filter(w=>w.t>0);
    stepPhysics(dt,{bounds:'rect',speed:365});
    participants().forEach(e=>e.metric=this.metric(e));
    const targetSpeed=Math.min(345,160+Host.elapsed*3.2);
    for(const s of ms.saws){
      const v=Math.hypot(s.vx,s.vy)||1;
      s.vx*=targetSpeed/v;s.vy*=targetSpeed/v;
      s.x+=s.vx*dt;s.y+=s.vy*dt;s.ang+=s.spin*dt;
      s.trailT-=dt;
      if(s.trailT<=0){s.trailT=.05;s.trail.push({x:s.x,y:s.y,t:Host.elapsed});}
      s.trail=s.trail.filter(p=>Host.elapsed-p.t<1.5);
      if(s.x<40+s.r){s.x=40+s.r;s.vx=Math.abs(s.vx);Sound.thump(.12);}
      if(s.x>W-40-s.r){s.x=W-40-s.r;s.vx=-Math.abs(s.vx);Sound.thump(.12);}
      if(s.y<76+s.r){s.y=76+s.r;s.vy=Math.abs(s.vy);Sound.thump(.12);}
      if(s.y>H-40-s.r){s.y=H-40-s.r;s.vy=-Math.abs(s.vy);Sound.thump(.12);}
      for(const e of aliveList()){
        e.quaseCd=Math.max(0,(e.quaseCd||0)-dt);
        const d=dist(e.x,e.y,s.x,s.y);
        // QUASE!: raspou sem encostar, com limite anti-farm
        if(e.invuln<=0&&e.quaseCd<=0&&d>e.r+s.r-9&&d<e.r+s.r+C.quaseFolga&&
           Math.hypot(e.vx,e.vy)>70){
          e.quase=(e.quase||0)+1;e.quaseCd=C.quaseCd;
          floater(e.x,e.y-56,'QUASE! +'+C.quasePts,'#42DDB0');
          burst(e.x,e.y,'#42DDB0',10,220);Sound.coin();
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:35});}
        if(e.invuln>0||d>e.r+s.r-9)continue;
        e.lives--;e.invuln=1.6;e.stun=Math.max(e.stun,.6);e.squash=.45;
        const a=Math.atan2(e.y-s.y,e.x-s.x);
        e.vx=Math.cos(a)*640-s.vy*.35;e.vy=Math.sin(a)*640+s.vx*.35;
        burst(e.x,e.y,'#FFCA45',22,420);burst(e.x,e.y,'#ff4757',14,300);
        Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+6);
        Sound.splat();Sound.thump(.5);
        floater(e.x,e.y-54,e.lives>0?'SERROU! '+e.lives+' vida(s)':'FATIADO!','#ff8fa3');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:190});
        if(e.lives<=0)eliminate(e,'SERRADO!');}}},
  endCheck(){return aliveList().length<=1;},
  metric(e){return Math.round((e.ghost?e.survived:Host.elapsed)+
    Math.max(0,e.lives)*14+(e.quase||0)*CONFIG.serras.quasePts+
    (aliveList().includes(e)?25:0));},
  detail(e){return (e.ghost?Math.round(e.survived)+'s vivo':
    'sobreviveu com '+Math.max(0,e.lives)+' vida(s)')+
    ((e.quase||0)?' • '+e.quase+' quase!':'');},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':
    '♥'.repeat(Math.max(0,e.lives))+' • raspe pra pontuar!';},
  draw(){drawScene('serras');const ms=this.ms,C=CONFIG.serras;
    // apaga as engrenagens decorativas dos cantos (também sobre o fundo.webp)
    for(const[cx,cy]of[[40,96],[W-40,96],[40,H-40],[W-40,H-40]]){
      const g=actx.createRadialGradient(cx,cy,4,cx,cy,66);
      g.addColorStop(0,'rgba(60,38,18,.55)');g.addColorStop(1,'rgba(60,38,18,0)');
      actx.fillStyle=g;actx.beginPath();actx.arc(cx,cy,66,0,7);actx.fill();}
    // trilhos: sulco por onde a serra já passou + rumo à frente
    for(const s of ms.saws){
      if(s.trail&&s.trail.length>1){
        actx.lineCap='round';actx.lineJoin='round';
        actx.strokeStyle='rgba(70,42,16,.18)';actx.lineWidth=s.r*.5;
        actx.beginPath();
        s.trail.forEach((p,i)=>i?actx.lineTo(p.x,p.y):actx.moveTo(p.x,p.y));
        actx.lineTo(s.x,s.y);actx.stroke();
        actx.strokeStyle='rgba(255,220,160,.4)';actx.lineWidth=4;
        actx.setLineDash([16,14]);actx.beginPath();
        s.trail.forEach((p,i)=>i?actx.lineTo(p.x,p.y):actx.moveTo(p.x,p.y));
        actx.lineTo(s.x,s.y);actx.stroke();actx.setLineDash([]);}
      const v=Math.hypot(s.vx,s.vy)||1;
      actx.strokeStyle='rgba(255,90,90,.35)';actx.lineWidth=5;actx.lineCap='round';
      actx.setLineDash([12,12]);actx.beginPath();
      actx.moveTo(s.x+s.vx/v*(s.r+8),s.y+s.vy/v*(s.r+8));
      actx.lineTo(s.x+s.vx*.55,s.y+s.vy*.55);actx.stroke();actx.setLineDash([]);}
    // avisos: sombra + seta + anel de contagem
    for(const w of ms.warns){
      const isTurn=w.kind==='turn';
      const x=isTurn?w.saw.x:w.x,y=isTurn?w.saw.y:w.y,r=isTurn?w.saw.r:w.r;
      const ang=isTurn?w.ang:Math.atan2(w.vy,w.vx);
      const p=clamp(1-w.t/C.aviso,0,1);
      actx.save();
      actx.beginPath();actx.ellipse(x,y+r*.55,r*.95,r*.4,0,0,7);
      actx.fillStyle='rgba(0,0,0,.45)';actx.fill();
      if(!isTurn){actx.beginPath();actx.arc(x,y,r,0,7);
        actx.fillStyle='rgba(255,71,87,'+(.14+.14*Math.sin(Host.elapsed*14))+')';
        actx.fill();}
      actx.beginPath();actx.arc(x,y,r+10,-Math.PI/2,-Math.PI/2+6.283*p);
      actx.strokeStyle='#FFCA45';actx.lineWidth=6;actx.stroke();
      actx.beginPath();actx.arc(x,y,r+10,0,7);
      actx.strokeStyle='rgba(255,71,87,.85)';actx.lineWidth=3;
      actx.setLineDash([10,9]);actx.lineDashOffset=Host.elapsed*80;actx.stroke();
      actx.setLineDash([]);
      const ax=x+Math.cos(ang)*(r+34),ay=y+Math.sin(ang)*(r+34);
      const qx=-Math.sin(ang),qy=Math.cos(ang);
      actx.beginPath();
      actx.moveTo(ax+Math.cos(ang)*22,ay+Math.sin(ang)*22);
      actx.lineTo(ax-Math.cos(ang)*10+qx*14,ay-Math.sin(ang)*10+qy*14);
      actx.lineTo(ax-Math.cos(ang)*10-qx*14,ay-Math.sin(ang)*10-qy*14);
      actx.closePath();actx.fillStyle='#FFCA45';actx.fill();
      actx.lineWidth=3;actx.strokeStyle='#100E24';actx.stroke();
      actx.font='800 20px Nunito';actx.textAlign='center';actx.fillStyle='#FFCA45';
      actx.fillText(isTurn?'VAI MUDAR!':'⚠',x,y-r-22);
      actx.restore();}
    for(const s of ms.saws){
      for(let i=0;i<4;i++){const a=Host.elapsed*9+i*1.7+s.r;
        actx.fillStyle='#FFCA45';
        actx.fillRect(s.x+Math.cos(a)*(s.r+7)-2,s.y+Math.sin(a)*(s.r+7)-2,5,5);}
      actx.beginPath();actx.arc(s.x+4,s.y+10,s.r,0,7);
      actx.fillStyle='rgba(0,0,0,.4)';actx.fill();
      actx.beginPath();actx.arc(s.x,s.y,s.r+5+Math.sin(Host.elapsed*7)*2.5,0,7);
      actx.lineWidth=4;actx.strokeStyle='rgba(255,60,80,.9)';actx.stroke();
      if(drawAssetObj('cenarios/serras/objetos/serra.png',s.x,s.y,s.r*2.06,s.r*2.06,s.ang))continue;
      actx.save();actx.translate(s.x,s.y);actx.rotate(s.ang);
      actx.beginPath();
      const teeth=14;
      for(let i=0;i<teeth*2;i++){
        const a=i/(teeth*2)*6.283,rr=i%2?s.r*.8:s.r;
        const px=Math.cos(a)*rr,py=Math.sin(a)*rr;
        i?actx.lineTo(px,py):actx.moveTo(px,py);}
      actx.closePath();
      const sg=actx.createRadialGradient(-s.r*.3,-s.r*.35,6,0,0,s.r*1.1);
      sg.addColorStop(0,'#F1F5F9');sg.addColorStop(.55,'#C0C8D8');sg.addColorStop(1,'#7C8AA5');
      actx.fillStyle=sg;actx.fill();
      actx.lineWidth=5;actx.strokeStyle='#100E24';actx.stroke();
      actx.beginPath();actx.arc(0,0,s.r*.58,0,7);actx.fillStyle='#8f9bb3';actx.fill();
      actx.lineWidth=4;actx.stroke();
      actx.fillStyle='#ff4757';
      for(let i=0;i<4;i++){actx.save();actx.rotate(i*1.571);
        actx.fillRect(s.r*.34,-6,s.r*.2,12);actx.restore();}
      actx.beginPath();actx.arc(0,0,13,0,7);actx.fillStyle='#FFCA45';actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
      actx.restore();}}
},
{ id:'muro',name:'MURO QUE EMPURRA',time:65,
  objective:'Passe pela abertura do muro!',
  desc:'O muro atravessa a arena empurrando todo mundo.\nPasse pelo buraco ou seja espremido: 3 vidas por herói!',
  init(){this.ms={x:-90,dir:1,speed:148,state:'wait',t:1.5,passes:0,
      gapY:H/2,gapH:196};
    spawnCircle(290);participants().forEach(e=>e.lives=3);},
  solidY(e){const ms=this.ms;
    return Math.abs(e.y-ms.gapY)>ms.gapH/2-e.r*.45;},
  crush(e){const ms=this.ms;e.lives--;e.squash=.5;
    burst(e.x,e.y,'#b26bff',28,440);Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+7);
    Sound.explosion();
    floater(e.x,e.y-56,e.lives>0?'ESMAGADO! '+e.lives+' vida(s)':'VIROU PANQUECA!','#ff8fa3');
    if(!e.isHost)sendTo(e.id,{k:'vib',ms:220});
    if(e.lives<=0){eliminate(e,'ESMAGADO!');return;}
    e.invuln=2;e.stun=Math.max(e.stun,.5);
    e.x=ms.dir>0?118:W-118;e.y=ms.gapY;e.vx=e.vy=0;},
  update(dt){const ms=this.ms;
    stepPhysics(dt,{bounds:'rect',speed:365});
    if(ms.state==='wait'){ms.t-=dt;
      if(ms.t<=0){ms.state='move';Sound.horn();
        announce('O MURO VEM AÍ!','Passe pela abertura verde!','#b26bff');}
      return;}
    ms.x+=ms.dir*ms.speed*dt;
    const half=24;
    for(const e of aliveList()){
      if(!this.solidY(e))continue;
      const ahead=ms.dir>0?e.x>ms.x-half:e.x<ms.x+half;
      if(!ahead)continue;
      const front=ms.x+ms.dir*(half+e.r*.85);
      const pushed=ms.dir>0?e.x<front:e.x>front;
      if(pushed){
        if(ms.dir>0&&front>W-82||ms.dir<0&&front<82){this.crush(e);continue;}
        e.x=front;e.vx=ms.dir*Math.max(Math.abs(e.vx),ms.speed*1.12);
        e.squash=Math.max(e.squash,.16);
        if(Math.random()<dt*9)burst(e.x-ms.dir*e.r,e.y,'#FFCA45',3,150);}}
    if(ms.dir>0&&ms.x-half>W+30||ms.dir<0&&ms.x+half<-30){
      ms.passes++;ms.dir*=-1;ms.speed=Math.min(302,ms.speed+19);
      ms.gapY=rand(195,H-195);ms.gapH=Math.max(158,196-ms.passes*5);
      ms.x=ms.dir>0?-90:W+90;ms.state='wait';ms.t=Math.max(.8,1.35-ms.passes*.07);
      Sound.whistle();}},
  endCheck(){return aliveList().length<=1;},
  metric(e){return Math.round((e.ghost?e.survived:Host.elapsed)+Math.max(0,e.lives)*15+(aliveList().includes(e)?25:0));},
  detail(e){return e.ghost?Math.round(e.survived)+'s vivo':'sobreviveu com '+Math.max(0,e.lives)+' vida(s)';},
  padSub(e){return e.ghost?'fantasma • jogue tomates!':'♥'.repeat(Math.max(0,e.lives))+' • passe pela abertura verde!';},
  draw(){drawFloor('#1a1033','#221447');drawWalls('#b26bff');
    const ms=this.ms,half=24,gapTop=ms.gapY-ms.gapH/2,gapBot=ms.gapY+ms.gapH/2;
    // guia da abertura (sempre visível pra planejar)
    actx.fillStyle='rgba(46,230,107,.16)';
    actx.fillRect(62,gapTop,W-124,ms.gapH);
    actx.strokeStyle='rgba(46,230,107,.55)';actx.lineWidth=3;
    actx.setLineDash([14,12]);
    actx.beginPath();actx.moveTo(62,gapTop);actx.lineTo(W-62,gapTop);
    actx.moveTo(62,gapBot);actx.lineTo(W-62,gapBot);actx.stroke();
    actx.setLineDash([]);
    if(ms.state==='wait'){
      // setas de aviso no lado de onde o muro vem
      const ax=ms.dir>0?96:W-96,blink=Math.floor(Host.elapsed*5)%2===0;
      actx.fillStyle=blink?'#ff4757':'#FFCA45';
      for(let j=0;j<5;j++){const ay=150+j*105;
        if(Math.abs(ay-ms.gapY)<ms.gapH/2)continue;
        actx.beginPath();
        actx.moveTo(ax+ms.dir*30,ay);actx.lineTo(ax-ms.dir*16,ay-26);
        actx.lineTo(ax-ms.dir*16,ay+26);actx.closePath();actx.fill();
        actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();}
      actx.font='22px "Fredoka"';actx.textAlign='center';
      actx.fillStyle='#100E24';actx.fillText('O MURO VEM DAÍ!',W/2+3,103);
      actx.fillStyle='#FFCA45';actx.fillText('O MURO VEM DAÍ!',W/2,100);
      return;}
    // corpo do muro (dois blocos, abertura no meio)
    const block=(y0,y1)=>{
      if(y1-y0<8)return;
      actx.fillStyle='#100E24';actx.fillRect(ms.x-half+5,y0+6,half*2,y1-y0);
      actx.fillStyle='#6d45a8';actx.fillRect(ms.x-half,y0,half*2,y1-y0);
      actx.strokeStyle='#100E24';actx.lineWidth=5;
      actx.strokeRect(ms.x-half,y0,half*2,y1-y0);
      actx.fillStyle='#7757F5';
      for(let y=y0+16;y<y1-10;y+=52)actx.fillRect(ms.x-half+7,y,half*2-14,10);
      // faixa zebrada na frente que empurra
      const fx=ms.dir>0?ms.x+half-13:ms.x-half;
      for(let y=y0;y<y1-18;y+=36){
        actx.fillStyle=((y/36)|0)%2?'#FFCA45':'#100E24';
        actx.fillRect(fx,y,13,18);}};
    block(58,gapTop);block(gapBot,H-58);
    // setas verdes apontando a abertura
    actx.fillStyle='#2ee66b';
    for(const s of[-1,1]){const ay=ms.gapY+s*(ms.gapH/2+2);
      actx.beginPath();actx.moveTo(ms.x,ay-s*22);
      actx.lineTo(ms.x-17,ay);actx.lineTo(ms.x+17,ay);actx.closePath();actx.fill();
      actx.lineWidth=3;actx.strokeStyle='#100E24';actx.stroke();}}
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
    Sound.splat();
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
    Sound.splat();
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
      actx.fillStyle=owner?COLORS[owner.avatar.color]:((i+j)%2?'#FBF3DE':'#F1E3C2');
      actx.globalAlpha=owner?.88:1;
      actx.fillRect(x+2,y+2,cw-4,ch-4);
      actx.globalAlpha=1;
      actx.strokeStyle='#100E24';actx.lineWidth=3;
      actx.strokeRect(x+2,y+2,cw-4,ch-4);
      if(owner){actx.fillStyle='rgba(255,255,255,.28)';
        actx.fillRect(x+8,y+7,cw-30,6);
        // símbolo+número do dono na casa (não só a cor)
        actx.font='800 25px Nunito';actx.textAlign='center';
        actx.fillStyle='rgba(16,14,36,.45)';
        actx.fillText((owner.symbol||'★')+(owner.num||''),x+cw/2+1,y+ch/2+8);
        actx.fillStyle='rgba(255,255,255,.75)';
        actx.fillText((owner.symbol||'★')+(owner.num||''),x+cw/2,y+ch/2+7);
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
    const pw=322,ph2=196;
    const slots=[{x:196,y:186},{x:W-196,y:H-152},
                 {x:W-196,y:186},{x:196,y:H-152}];
    this.ms={phase:1,chickens:[],pens:[],slots};
    list.forEach((e,i)=>{
      const c=slots[i%slots.length];
      const pen={owner:e,x:c.x,y:c.y,w:pw,h:ph2,slot:i%slots.length};
      e.pen=pen;this.ms.pens.push(pen);
      e.carry=[];e.chickPts=0;e.chickGold=0;e.chickDrops=0;
      e.stealLock=false;e.speedMul=1;
      // nasce dentro do próprio cercado, perto do portão, virado pro bando
      const sx=c.x<W/2?1:-1;
      e.x=c.x+sx*(pw/2-58);e.y=c.y+(c.y<H/2?52:-52);
      e.vx=e.vy=0;e.face=sx;});
    /* Estoque FIXO (26/12/2026): o bando inteiro já nasce espalhado no
       terreiro, douradas incluídas e visíveis — nada aparece do nada e
       não há reposição. Acabaram as soltas, o jogo segue no roubo e na
       ombrada até o tempo acabar. */
    const total=C.estoque[n]||20;
    const placed=[];
    for(let i=0;i<total;i++){
      const gold=i<C.douradas;
      let bx=W/2,by=H/2;
      for(let tent=0;tent<400;tent++){
        bx=rand(96,W-96);by=rand(124,H-92);
        const folga=tent<220?62:44;
        if(this.ms.pens.some(pen=>Math.abs(bx-pen.x)<pen.w/2+36&&
            Math.abs(by-pen.y)<pen.h/2+36))continue;
        if(placed.some(o=>dist(bx,by,o.x,o.y)<folga))continue;
        // douradas longe uma da outra: disputa nos dois lados do terreiro
        if(gold&&placed.some(o=>o.gold&&dist(bx,by,o.x,o.y)<380))continue;
        break;}
      const ch={x:bx,y:by,vx:0,vy:0,face:Math.random()<.5?-1:1,gold,
        value:gold?C.douradaValor:1,state:'free',owner:null,
        phase:rand(0,6.28),wanderA:rand(0,6.28),wanderT:rand(.4,2),
        peckT:rand(0,2),panicT:0,pickCd:0,runPh:rand(0,6.28),
        burstT:0,burstCd:rand(.2,1),jukeT:rand(.3,.8),jukeA:0,
        stunT:0,stunCd:0};
      placed.push(ch);this.ms.chickens.push(ch);}},
  insidePen(e,pen,pad){pad=pad||0;
    return Math.abs(e.x-pen.x)<pen.w/2+pad&&Math.abs(e.y-pen.y)<pen.h/2+pad;},
  onHit(victim,attacker){ // ombrada derruba TODAS as galinhas carregadas
    if(!victim.carry||!victim.carry.length)return;
    const C=CONFIG.galinhas;
    for(const ch of victim.carry){
      ch.state='free';ch.owner=null;ch.pickCd=C.derrubadaCd;
      ch.panicT=rand(.8,1.2);
      const a=rand(0,Math.PI*2);
      ch.x=clamp(victim.x+Math.cos(a)*46,72,W-72);
      ch.y=clamp(victim.y+Math.sin(a)*40,112,H-72);
      ch.stunT=0;ch.burstCd=rand(.4,1);
      ch.vx=Math.cos(a)*260;ch.vy=Math.sin(a)*260;}
    victim.carry=[];victim.chickDrops=(victim.chickDrops||0)+1;
    burst(victim.x,victim.y-40,'#FFFFFF',20,300);Sound.pop();
    floater(victim.x,victim.y-64,'DERRUBOU AS GALINHAS! 🐔','#FFFFFF');},
  update(dt){const C=CONFIG.galinhas,ms=this.ms;
    const ph=phaseCheck(ms,Host.elapsed>38?
      'Elas tão voando baixo!':'As galinhas ficaram mais espertas!');
    stepPhysics(dt,{bounds:'rect',speed:345});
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
        ch.x=clamp(ch.x,pen.x-pen.w/2+26,pen.x+pen.w/2-26);
        // faixa da plaquinha (cerca de fora) fica livre: contador legível
        if(pen.y<H/2)ch.y=clamp(ch.y,pen.y-pen.h/2+56,pen.y+pen.h/2-24);
        else ch.y=clamp(ch.y,pen.y-pen.h/2+24,pen.y+pen.h/2-56);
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
          burst(ch.x,ch.y-24,'#FFCA45',10,200);Sound.pop();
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
          if(ch.x<150)mx+=(150-ch.x)/150*1.1;
          if(ch.x>W-150)mx-=(ch.x-(W-150))/150*1.1;
          if(ch.y<168)my+=(168-ch.y)/110*1.1;
          if(ch.y>H-140)my-=(ch.y-(H-140))/110*1.1;
          for(const pen of ms.pens){
            const dxp=ch.x-pen.x,dyp=ch.y-pen.y;
            if(Math.abs(dxp)<pen.w/2+64&&Math.abs(dyp)<pen.h/2+64){
              mx+=Math.sign(dxp||1)*.85;my+=Math.sign(dyp||1)*.85;}}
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
        ch.x=clamp(ch.x,64,W-64);ch.y=clamp(ch.y,104,H-64);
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
          ch.x=e.pen.x+rand(-e.pen.w/2+38,e.pen.w/2-38);
          ch.y=e.pen.y<H/2?rand(e.pen.y-e.pen.h/2+62,e.pen.y+e.pen.h/2-32)
            :rand(e.pen.y-e.pen.h/2+32,e.pen.y+e.pen.h/2-62);
          ch.vx=ch.vy=0;}
        e.carry=[];e.chickPts=(e.chickPts||0)+pts;
        burst(e.x,e.y-30,'#FFCA45',18,280);Sound.goal();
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
          ch.state='carried';ch.owner=e;ch.vx=ch.vy=0;
          e.carry.push(ch);
          burst(ch.x,ch.y,ch.gold?'#FFCA45':'#FFFFFF',12,220);
          Sound.pop();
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
    const key=pen.slot+'|'+col+'|'+pen.w+'x'+pen.h;
    if(this._penCache[key])return this._penCache[key];
    const ink='#100E24',pad=24;
    const c=document.createElement('canvas');
    c.width=pen.w+pad*2;c.height=pen.h+pad*2;
    const x2=c.getContext('2d');
    const cx=pen.w/2+pad,cy=pen.h/2+pad,x=pad,y=pad;
    const sx=(pen.slot===0||pen.slot===3)?1:-1;
    // chão de palha do cercado
    x2.fillStyle='rgba(0,0,0,.25)';
    x2.beginPath();x2.roundRect(x+4,y+9,pen.w,pen.h,20);x2.fill();
    const gg=x2.createLinearGradient(x,y,x,y+pen.h);
    gg.addColorStop(0,'#F6DC9F');gg.addColorStop(1,'#DFB468');
    x2.fillStyle=gg;
    x2.beginPath();x2.roundRect(x,y,pen.w,pen.h,20);x2.fill();
    x2.save();
    x2.beginPath();x2.roundRect(x,y,pen.w,pen.h,20);x2.clip();
    const rnd=sr(500+pen.slot*61);
    for(let i=0;i<7;i++){x2.fillStyle='rgba(185,133,72,.30)';
      x2.beginPath();
      x2.ellipse(x+36+rnd()*(pen.w-72),y+30+rnd()*(pen.h-60),
        34+rnd()*44,15+rnd()*18,rnd()*3,0,7);x2.fill();}
    x2.strokeStyle='rgba(160,106,53,.45)';x2.lineWidth=3;
    x2.lineCap='round';
    for(let i=0;i<26;i++){const px=x+18+rnd()*(pen.w-36),
        py=y+18+rnd()*(pen.h-36);
      x2.beginPath();x2.moveTo(px-14,py);
      x2.quadraticCurveTo(px,py-7,px+14,py);x2.stroke();}
    for(let i=0;i<22;i++){x2.fillStyle=i%3?'#FFCA45':'#FFF3D6';
      x2.globalAlpha=.75;x2.beginPath();
      x2.ellipse(x+20+rnd()*(pen.w-40),y+20+rnd()*(pen.h-40),
        4.2,2.8,rnd()*3,0,7);x2.fill();}
    x2.globalAlpha=1;
    x2.strokeStyle=col+'88';x2.lineWidth=5;x2.setLineDash([14,10]);
    x2.beginPath();x2.roundRect(x+13,y+13,pen.w-26,pen.h-26,14);
    x2.stroke();x2.setLineDash([]);
    x2.restore();
    // cerca TODA na cor do dono (pedido do Luciano): trilhos com
    // portão no lado de dentro, sem pontas/bandeirinhas
    const gateX=cx+sx*pen.w/2,outerX=cx-sx*pen.w/2;
    const rail=(x1,y1,x2b,y2)=>{x2.lineCap='round';
      x2.strokeStyle=ink;x2.lineWidth=11;
      x2.beginPath();x2.moveTo(x1,y1);x2.lineTo(x2b,y2);x2.stroke();
      x2.strokeStyle=shade(col,-28);x2.lineWidth=7;
      x2.beginPath();x2.moveTo(x1,y1);x2.lineTo(x2b,y2);x2.stroke();
      x2.strokeStyle=shade(col,42);x2.lineWidth=2.6;
      x2.beginPath();x2.moveTo(x1,y1-2.4);x2.lineTo(x2b,y2-2.4);
      x2.stroke();};
    rail(x,y,x+pen.w,y);rail(x,y+pen.h,x+pen.w,y+pen.h);
    rail(outerX,y,outerX,y+pen.h);
    rail(gateX,y,gateX,cy-40);rail(gateX,cy+40,gateX,y+pen.h);
    // mourões arredondados, todos na cor do dono
    const post=(px,py,big)=>{const w=big?19:15,h=big?36:29;
      x2.fillStyle='rgba(0,0,0,.25)';
      x2.beginPath();x2.ellipse(px,py+h/2+2,w*.8,5,0,0,7);x2.fill();
      x2.fillStyle=sgrad(x2,px-w/2,py,px+w/2,py,
        [[0,shade(col,34)],[.55,col],[1,shade(col,-38)]]);
      x2.beginPath();x2.roundRect(px-w/2,py-h/2,w,h,w/2);x2.fill();
      x2.lineWidth=3;x2.strokeStyle=ink;x2.stroke();};
    for(let px=x+8;px<=x+pen.w-4;px+=42){post(px,y);post(px,y+pen.h);}
    for(let py=y+38;py<=y+pen.h-30;py+=40)post(outerX,py);
    for(let py=y+38;py<=y+pen.h-30;py+=40)
      if(Math.abs(py-cy)>46)post(gateX,py);
    post(x,y,true);post(x+pen.w,y,true);
    post(x,y+pen.h,true);post(x+pen.w,y+pen.h,true);
    post(gateX,cy-40,true);post(gateX,cy+40,true);
    this._penCache[key]=c;return c;},
  /* canto sem dono: decoração neutra também em cache */
  decorCanvas(slot,i){
    if(!this._decorCache)this._decorCache={};
    if(this._decorCache[i])return this._decorCache[i];
    const c=document.createElement('canvas');c.width=400;c.height=320;
    const x2=c.getContext('2d'),cx=200,cy=160;
    const sx=slot.x<W/2?-1:1,topo=slot.y<H/2;
    const rnd=sr(900+i*37);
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
    this._decorCache[i]=c;return c;},
  draw(){const ms=this.ms,t=Host.elapsed;
    drawScene('galinhas');
    const ink='#100E24';
    const usados=new Set(ms.pens.map(p=>p.slot));
    ms.slots.forEach((slot,i)=>{if(usados.has(i))return;
      actx.drawImage(this.decorCanvas(slot,i),slot.x-200,slot.y-160);});
    /* cercados grandes nos cantos (cache) */
    for(const pen of ms.pens){
      const e=pen.owner,col=COLORS[e.avatar.color]||'#FF4F85';
      const guardadas=ms.chickens.filter(c=>c.state==='pen'&&c.owner===e);
      const pts=guardadas.reduce((s,c)=>s+c.value,0);
      const ladrao=aliveList().some(o=>o!==e&&this.insidePen(o,pen,10));
      const voltando=e.carry&&e.carry.length;
      pen._pts=pts;pen._ladrao=ladrao;
      if(voltando)actx.drawImage(glowSprite(col+'55'),
        pen.x-pen.w*.95,pen.y-pen.h*1.35,pen.w*1.9,pen.h*2.7);
      actx.drawImage(this.penCanvas(pen,col),
        pen.x-pen.w/2-24,pen.y-pen.h/2-24);}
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
function starPath(s){actx.beginPath();
  for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?s*.48:s;
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    i?actx.lineTo(x,y):actx.moveTo(x,y);}
  actx.closePath();}

/* jogos removidos a pedido do Luciano em 25/12/2026 — não reintroduzir */
['estatua','cadeiras','minado','alvos','muro','semaforo','colina','meteoros','bandeira','estrelas','batebate']
  .forEach(id=>{const i=MODES.findIndex(m=>m.id===id);if(i>=0)MODES.splice(i,1);});
/* ================= ESCOLHA DE JOGOS (grid) ================= */
const MODE_ACCENT={sumo:'#FF9F45',lava:'#ff4757',bomba:'#FF4F85',colina:'#FFCA45',
  estrelas:'#FFCA45',meteoros:'#7757F5',estatua:'#ff6b6b',
  tanque:'#52d273',queimada:'#00bbf9',bandeira:'#f15bb5',batebate:'#fee440',bolao:'#ff9f1c', zumbi:'#2ed573',cadeiras:'#ffa502',cores:'#ff9ff3',semaforo:'#ff3838',minado:'#70a1ff', alvos:'#ff5a1f',rastro:'#00c2ff',serras:'#c0c8d8',muro:'#b26bff',pintor:'#2ee66b',galinhas:'#FFB03D',};
let pickEditing=false,pickShortcut=null;
function modeById(id){return MODES.find(m=>m.id===id);}
function buildPick(){
  $('#pick-grid').innerHTML=MODES.map((m,i)=>
    '<button type="button" class="game-card" data-mode="'+m.id+'" aria-pressed="false" '+
    'aria-label="'+esc(m.name)+': '+esc(m.objective)+'" '+
    'style="--acc:'+MODE_ACCENT[m.id]+';animation-delay:'+(i*45)+'ms">'+
    '<span class="thumb"><canvas width="320" height="180" aria-hidden="true"></canvas>'+
    '<img class="capa" src="capas/'+m.id+'.webp" alt="" loading="lazy" onerror="this.remove()"></span>'+
    '<span class="chip">'+m.time+'s</span>'+
    '<span class="badge" aria-hidden="true">✓</span>'+
    '<span class="ginfo"><span class="gname">'+esc(m.name)+'</span>'+
    '<span class="gdesc">'+esc(m.objective)+'</span></span></button>').join('');
  $$('#pick-grid .game-card').forEach(card=>{
    card.onclick=()=>togglePick(card.dataset.mode);});
  drawPickThumbs();
}
function openPick(editing){
  pickEditing=!!editing;
  const ids=MODES.map(m=>m.id);
  pickShortcut=(Host.selected.length===ids.length&&
    Host.selected.every((id,i)=>id===ids[i]))?'completa':null;
  show('scr-pick');drawPickThumbs();syncPickUI();
  setTimeout(drawPickThumbs,550); // rostos/chapéus terminando de carregar
}
function togglePick(id){
  const i=Host.selected.indexOf(id);
  if(i>=0){Host.selected.splice(i,1);Sound.tone(260,125,.13,'triangle',.25);}
  else{Host.selected.push(id);Sound.pop();}
  pickShortcut=null;syncPickUI();
}
$$('.pick-shortcuts button').forEach(b=>{b.onclick=()=>{
  const k=b.dataset.short,ids=MODES.map(m=>m.id);
  if(k==='completa')Host.selected=ids;
  else if(k==='rapida')Host.selected=ids.sort(()=>Math.random()-.5).slice(0,4);
  else if(k==='aleatorio')Host.selected=ids.sort(()=>Math.random()-.5);
  else Host.selected=[];
  pickShortcut=k==='limpar'?null:k;
  if(k==='limpar')Sound.tone(260,125,.13,'triangle',.25);else Sound.coin();
  syncPickUI();
};});
$('#pick-back').onclick=()=>{Sound.pop();
  show(pickEditing?'scr-host':'scr-menu');if(pickEditing)fitArena();};
$('#pick-confirm').onclick=()=>{
  if(!Host.selected.length)return;
  Sound.cheer();
  if(pickEditing){updateQueueSummary();show('scr-host');fitArena();
    toast('Jogos atualizados: '+Host.selected.length+' na fila!');}
  else createRoom();
};
$('#change-games').onclick=()=>{Sound.resume();Sound.pop();openPick(true);};
function syncPickUI(){
  $$('#pick-grid .game-card').forEach(card=>{
    const i=Host.selected.indexOf(card.dataset.mode);
    card.classList.toggle('sel',i>=0);
    card.setAttribute('aria-pressed',i>=0?'true':'false');
  });
  $$('.pick-shortcuts button').forEach(b=>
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
function drawPickThumbs(){
  $$('#pick-grid .game-card').forEach(card=>{
    const c=card.querySelector('canvas');
    if(c){const x=c.getContext('2d');drawThumb(x,card.dataset.mode);thumbGlow(x,card.dataset.mode);}
  });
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
  const crown=(cx,cy,s)=>{x.beginPath();
    x.moveTo(cx-s,cy+s*.55);x.lineTo(cx-s,cy-s*.45);x.lineTo(cx-s*.42,cy+s*.05);
    x.lineTo(cx,cy-s*.75);x.lineTo(cx+s*.42,cy+s*.05);x.lineTo(cx+s,cy-s*.45);
    x.lineTo(cx+s,cy+s*.55);x.closePath();
    x.fillStyle='#FF9F45';x.fill();x.lineWidth=4;x.strokeStyle=ink;x.stroke();};
  const bang=(px,py,col,size)=>{x.font=(size||26)+'px "Fredoka"';
    x.textAlign='center';x.fillStyle=ink;x.fillText('!',px+3,py+3);
    x.fillStyle=col;x.fillText('!',px,py);};

  if(id==='sumo'){
    bg('#24104a','#170838');
    ell(160,116,124,54,ink);ell(160,108,124,54,'#FF9F45',5);
    ell(160,108,104,43,'#FFCA45',4);ell(160,108,44,18,'#FF4F85',4);
    hero(0,102,88,48);hero(1,196,80,48);hero(3,152,122,54);
    x.strokeStyle='#FFFFFF';x.lineWidth=4;
    [[232,44,256,34],[238,60,264,54],[230,76,252,76]].forEach(l=>{
      x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke();});
    hero(2,272,52,42,.55);
  }else if(id==='lava'){
    bg('#3d0a06','#200503');
    for(let i=0;i<26;i++)circ(rnd(i+9)*w,120+rnd(i+60)*62,7+rnd(i+3)*13,
      i%3?'#ff5a1f':'#ffb03d');
    for(let i=0;i<5;i++)for(let j=0;j<3;j++){
      if((i===1&&j===2)||(i===4&&j===0))continue;
      const tx=24+i*57,ty=26+j*44,warn=(i===3&&j===1);
      rect(tx+3,ty+6,50,34,ink);
      rect(tx,ty,50,34,warn?'#ff4757':((i+j)%2?'#5b3a8c':'#6d45a8'),4);
      if(warn)bang(tx+25,ty+27,'#FFFFFF',20);
    }
    hero(0,74,52,44);hero(4,212,96,46);hero(2,268,140,42,-.2);
  }else if(id==='bomba'){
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
  }else if(id==='colina'){
    bg('#0d2b33','#071a21');
    ell(160,122,112,50,ink);ell(160,114,112,50,'#FFCA45',5);
    ell(160,114,82,35,'#ffe98a',4);
    hero(3,160,92,56);crown(160,38,26);
    hero(0,52,134,44,-.18);hero(1,268,134,44,.18);
  }else if(id==='estrelas'){
    bg('#1c1145','#10082e');
    star(160,54,32,'#FFCA45');star(160,54,15,'#FFFFFF');
    star(56,44,16,'#FFCA45');star(268,40,19,'#FFCA45');
    star(96,102,13,'#FFCA45');star(232,104,13,'#FFCA45');
    hero(0,104,130,52);hero(5,220,126,52,.15);hero(1,160,142,44);
  }else if(id==='meteoros'){
    bg('#14082e','#0a041e');
    [[92,128,40],[242,116,30]].forEach(t=>{
      circ(t[0],t[1],t[2],'rgba(255,71,87,.3)');
      x.beginPath();x.arc(t[0],t[1],t[2],0,7);
      x.lineWidth=4;x.strokeStyle='#ff4757';x.stroke();
      x.beginPath();x.arc(t[0],t[1],t[2]*.55,0,7);
      x.strokeStyle='#FFCA45';x.stroke();});
    x.strokeStyle='rgba(255,138,61,.9)';x.lineWidth=9;x.lineCap='round';
    x.beginPath();x.moveTo(282,8);x.lineTo(222,52);x.stroke();
    x.beginPath();x.moveTo(258,2);x.lineTo(208,40);x.stroke();
    circ(210,60,21,'#5b3a8c',4);circ(202,53,8,'#FF9F45');
    hero(2,92,122,48);hero(0,168,138,50,-.25);bang(92,66,'#ff4757');
  }else if(id==='estatua'){
    bg('#2a0a3d','#18062a');
    const cols=['#FF4F85','#42DDB0','#FFCA45','#FF9F45','#7757F5','#FFFFFF'];
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){x.fillStyle=cols[(i+j*2)%6];x.globalAlpha=.4;
      x.fillRect(14+i*50,96+j*28,46,24);}
    x.globalAlpha=1;
    circ(160,44,27,'#d9d9f2',4);
    for(let i=0;i<10;i++){x.fillStyle=cols[i%6];x.fillRect(140+(i*29)%42,26+(i*17)%36,7,7);}
    x.strokeStyle='rgba(255,243,214,.8)';x.lineWidth=3;
    x.beginPath();x.moveTo(160,0);x.lineTo(160,18);x.stroke();
    hero(0,74,128,50,-.2);hero(3,160,140,54);hero(1,248,128,50,.2);
    bang(248,78,'#42DDB0');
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
  }else if(id==='queimada'){
    bg('#3a2a1c','#241a10');
    x.strokeStyle='rgba(255,243,214,.55)';x.lineWidth=4;
    x.beginPath();x.moveTo(160,12);x.lineTo(160,168);x.stroke();
    x.beginPath();x.arc(160,90,44,0,7);x.stroke();
    hero(0,78,116,54);hero(1,248,116,54,-.2);hero(3,160,146,46);
    circ(112,88,15,'#ff4757',4);
    x.strokeStyle='#FFFFFF';x.lineWidth=4;
    x.beginPath();x.arc(112,88,9,-.7,.9);x.stroke();
    x.strokeStyle='rgba(255,89,100,.75)';x.lineWidth=6;x.lineCap='round';
    x.beginPath();x.moveTo(196,60);x.lineTo(226,76);x.stroke();
    circ(234,80,15,'#ff4757',4);
    x.strokeStyle='#FFFFFF';x.lineWidth=4;
    x.beginPath();x.arc(234,80,9,2.4,4);x.stroke();
    bang(248,52,'#ff5964');
    circ(52,150,13,'#ff4757',4);circ(286,150,13,'#ff4757',4);
  }else if(id==='bandeira'){
    bg('#173d24','#0d2817');
    x.fillStyle='rgba(255,255,255,.06)';
    for(let i=0;i<4;i+=2)x.fillRect(20+i*76,10,76,160);
    x.strokeStyle='rgba(255,243,214,.55)';x.lineWidth=4;
    x.beginPath();x.moveTo(160,10);x.lineTo(160,170);x.stroke();
    x.beginPath();x.arc(160,92,40,0,7);x.stroke();
    ell(52,146,42,20,'#3d7bff',4);ell(268,146,42,20,'#ff4757',4);
    ell(52,40,42,20,'#FFCA45',4);ell(268,40,42,20,'#42DDB0',4);
    x.strokeStyle=ink;x.lineWidth=6;x.lineCap='round';
    x.beginPath();x.moveTo(160,128);x.lineTo(160,52);x.stroke();
    x.beginPath();x.moveTo(160,52);x.quadraticCurveTo(186,44,208,56);
    x.quadraticCurveTo(184,68,160,72);x.closePath();
    x.fillStyle='#FFCA45';x.fill();x.lineWidth=4;x.strokeStyle=ink;x.stroke();
    circ(178,58,6,'#FF4F85');
    hero(0,116,128,52);hero(1,214,122,50,.2);hero(4,160,152,42);
  }else if(id==='batebate'){
    bg('#23232e','#14141c');
    x.strokeStyle='rgba(254,228,64,.55)';x.lineWidth=6;
    x.beginPath();x.ellipse(160,96,128,62,0,0,7);x.stroke();
    x.strokeStyle='rgba(255,46,136,.45)';x.lineWidth=4;
    x.beginPath();x.ellipse(160,96,78,36,0,0,7);x.stroke();
    circ(74,56,27,'#0d3b42',4);circ(250,136,27,'#0d3b42',4);
    x.strokeStyle='#42DDB0';x.lineWidth=6;x.lineCap='round';
    [[74,56],[250,136]].forEach(p=>{for(let i=0;i<3;i++){const a=i/3*Math.PI*2+.5;
      x.beginPath();x.moveTo(p[0]+Math.cos(a)*8,p[1]+Math.sin(a)*8);
      x.lineTo(p[0]+Math.cos(a)*20,p[1]+Math.sin(a)*20);x.stroke();}});
    hero(0,128,104,54,-.25);hero(1,196,92,54,.4);hero(3,160,146,44);
    star(166,66,17,'#fee440');star(166,66,8,'#FFFFFF');
    x.strokeStyle='#FFFFFF';x.lineWidth=4;
    [[92,128,66,140],[98,142,76,152]].forEach(l=>{
      x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke();});
  }else if(id==='bolao'){
    bg('#2b1040','#18082a');
    x.strokeStyle='rgba(255,243,214,.5)';x.lineWidth=6;x.lineCap='round';
    [[38,44,86,66],[30,74,78,94],[44,104,88,120]].forEach(l=>{
      x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke();});
    const cols=['#ff9f1c','#FF4F85','#42DDB0','#FFCA45','#7757F5','#FFCA45'];
    x.save();x.translate(172,88);
    x.beginPath();x.arc(0,0,58,0,7);x.clip();
    for(let i=0;i<6;i++){x.fillStyle=cols[i];x.beginPath();x.moveTo(0,0);
      x.arc(0,0,62,i/6*Math.PI*2+.5,(i+1)/6*Math.PI*2+.5);x.closePath();x.fill();}
    x.restore();
    circ(172,88,58,'rgba(0,0,0,0)',5);
    circ(172,88,11,'#FFFFFF',4);
    circ(150,62,9,'rgba(255,255,255,.65)');
    hero(2,262,138,48,-.3);hero(0,66,146,46,.25);
    bang(262,84,'#ff9f1c');bang(66,96,'#ff9f1c');
  }
else if(id==='zumbi'){
    bg('#0b2417','#06170e');
    ell(160,150,150,26,'rgba(46,213,115,.25)');
    rect(36,96,30,44,'#3d4a42',4);rect(254,88,30,44,'#3d4a42',4);
    x.fillStyle='#2ed573';x.font='16px "Fredoka"';x.textAlign='center';
    x.fillText('†',51,124);x.fillText('†',269,116);
    circ(104,104,34,'rgba(46,213,115,.35)');
    x.beginPath();x.arc(104,104,34,0,7);x.lineWidth=4;x.strokeStyle='#2ed573';x.stroke();
    hero(3,104,104,54,.18);
    x.font='15px "Fredoka"';x.fillStyle=ink;x.fillText('ZUMBI',107,52);
    x.fillStyle='#2ed573';x.fillText('ZUMBI',104,49);
    hero(0,208,96,50,-.3);hero(1,262,134,46,-.2);
    bang(208,52,'#2ed573');bang(262,92,'#ff4757',20);
  }else if(id==='cadeiras'){
    bg('#2a1a3d','#18062a');
    const cols=['#FF4F85','#42DDB0','#FFCA45','#FF9F45','#7757F5','#FFFFFF'];
    for(let i=0;i<6;i++)for(let j=0;j<2;j++){x.fillStyle=cols[(i+j*2)%6];x.globalAlpha=.35;
      x.fillRect(14+i*50,124+j*28,46,24);}
    x.globalAlpha=1;
    [[86,104],[160,88],[234,104]].forEach((c,i)=>{
      rect(c[0]-22,c[1]-34,44,26,i===1?'#2ed573':'#ffa502',4);
      rect(c[0]-25,c[1]-8,50,13,i===1?'#27ae60':'#e67e22',4);
      rect(c[0]-21,c[1]+5,8,22,'#8d5524');rect(c[0]+13,c[1]+5,8,22,'#8d5524');});
    hero(3,160,66,48);
    x.font='18px "Fredoka"';x.textAlign='center';
    x.fillStyle='#FFFFFF';x.fillText('✓',160,34);
    hero(0,52,140,46,-.25);hero(1,272,140,46,.25);
    bang(52,96,'#ffa502',22);bang(272,96,'#ffa502',22);
  }else if(id==='cores'){
    bg('#170838','#0d0424');
    const cols=['#ff4757','#3742fa','#2ed573','#ffa502','#eccc68','#ff6b81',
      '#2ed573','#ff4757','#ff6b81','#eccc68','#3742fa','#ffa502'];
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      rect(26+i*69,34+j*46,63,40,cols[j*4+i],4);}
    rect(96,6,128,24,'#2ed573',4);
    x.font='15px "Fredoka"';x.textAlign='center';x.fillStyle=ink;
    x.fillText('VERDE! 3',160,23);
    hero(0,92,122,46);hero(3,228,76,46);
    x.font='22px "Fredoka"';x.fillStyle='rgba(18,3,31,.8)';
    x.fillText('✓',228,130);
  }else if(id==='semaforo'){
    bg('#12351f','#0a2414');
    x.fillStyle='rgba(255,243,214,.18)';
    for(let j=0;j<3;j++)x.fillRect(16,86+j*40,w-32,4);
    for(const lx of [14,282])for(let j=0;j<6;j++)for(let i=0;i<2;i++){
      x.fillStyle=(i+j)%2?ink:'#FFFFFF';x.fillRect(lx+i*12,52+j*21,12,21);}
    rect(104,8,112,44,ink,4);
    circ(128,30,13,'#ff4757');x.globalAlpha=.25;
    circ(160,30,13,'#ffa502');x.globalAlpha=1;circ(192,30,13,'#2ed573');
    hero(0,86,116,50,.2);hero(1,168,96,50,.15);hero(2,240,138,44,-.1);
    x.strokeStyle='#FFFFFF';x.lineWidth=4;
    [[40,100,62,100],[36,122,58,122]].forEach(l=>{
      x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke();});
  }else if(id==='minado'){
    bg('#101d33','#081222');
    for(let i=0;i<5;i++)for(let j=0;j<3;j++){
      const tx=22+i*58,ty=24+j*50;
      if(i===2&&j===1){rect(tx,ty,52,44,'#5c1a1a',4);
        x.strokeStyle=ink;x.lineWidth=5;
        for(let s=0;s<8;s++){const a=s/8*Math.PI*2;
          x.beginPath();x.moveTo(tx+26,ty+22);
          x.lineTo(tx+26+Math.cos(a)*19,ty+22+Math.sin(a)*19);x.stroke();}
        circ(tx+26,ty+22,13,'#1c1c2e',3);circ(tx+21,ty+17,4,'#ff4757');}
      else if((i+j)%3===0){rect(tx,ty,52,44,'#1e3a2f',4);
        x.font='19px "Fredoka"';x.textAlign='center';
        x.fillStyle=['#2ed573','#70a1ff','#ffa502'][(i+j)%3];
        x.fillText(String(1+(i+j)%3),tx+26,ty+30);}
      else{rect(tx,ty,52,44,(i+j)%2?'#3d5a80':'#46689a',4);
        x.font='17px "Fredoka"';x.textAlign='center';
        x.fillStyle='rgba(255,243,214,.9)';x.fillText('?',tx+26,ty+30);}}
    hero(2,74,150,44,-.3);hero(0,262,148,44,.2);
    bang(160,52,'#FF9F45',24);
  }else if(id==='alvos'){
    bg('#2b1030','#17081f');
    const ring=(cx,cy,r,col)=>{circ(cx,cy,r,'#FFFFFF',4);circ(cx,cy,r*.7,col,3);
      circ(cx,cy,r*.42,'#FFFFFF',3);circ(cx,cy,r*.2,'#ff4757',2);};
    ring(74,58,30,'#FF4F85');ring(248,50,26,'#42DDB0');ring(160,44,22,'#FFCA45');
    circ(268,118,27,'#1c1c2e',4);
    circ(259,110,5,'#FFFFFF');circ(277,110,5,'#FFFFFF');
    rect(256,126,24,7,'#FFFFFF');bang(268,84,'#ff4757',20);
    circ(58,126,24,'#FFCA45',4);star(58,126,13,'#FF9F45');
    hero(0,128,126,52);hero(3,196,136,48,.18);hero(1,96,150,42,-.15);
  }else if(id==='rastro'){
    bg('#07182b','#040d18');
    const trail=(pts,col)=>{x.lineCap='round';x.lineJoin='round';
      for(const pass of[[15,.3],[9,.95],[3.5,.95]]){
        x.strokeStyle=pass[0]===3.5?'#fff':col;x.lineWidth=pass[0];
        x.globalAlpha=pass[1];x.beginPath();
        pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));
        x.stroke();}x.globalAlpha=1;};
    trail([[18,150],[80,150],[80,84],[150,84],[150,128],[206,128]],'#00c2ff');
    trail([[302,34],[238,34],[238,96],[292,96],[292,150],[238,150]],'#FF4F85');
    trail([[30,40],[104,40],[104,64]],'#FFCA45');
    hero(0,222,116,50);hero(2,226,140,46,-.2);hero(4,122,56,44);
    bang(196,60,'#ff4757',22);
  }else if(id==='serras'){
    bg('#1d1d2e','#10101f');
    x.strokeStyle='rgba(255,211,42,.25)';x.lineWidth=13;
    for(let i=-2;i<8;i++){x.beginPath();x.moveTo(i*56,h);x.lineTo(i*56+80,0);x.stroke();}
    star(96,74,52,'#c0c8d8');circ(96,74,34,'#8f9bb3',4);circ(96,74,12,'#FFCA45',3);
    star(248,116,40,'#c0c8d8');circ(248,116,25,'#8f9bb3',4);circ(248,116,9,'#FFCA45',3);
    hero(1,176,58,46,.3);hero(3,60,146,46,-.25);hero(0,168,140,50);
    bang(176,112,'#ff4757',20);
  }else if(id==='muro'){
    bg('#1a1033','#0d0620');
    rect(62,74,w-124,44,'rgba(46,230,107,.35)');
    rect(138,0,44,74,'#6d45a8',4);rect(138,118,44,62,'#6d45a8',4);
    for(let j=0;j<4;j++){rect(138,8+j*18,13,9,j%2?'#FFCA45':ink);
      rect(138,124+j*15,13,8,j%2?ink:'#FFCA45');}
    x.fillStyle='#2ee66b';
    x.beginPath();x.moveTo(160,52);x.lineTo(143,72);x.lineTo(177,72);x.closePath();x.fill();
    x.beginPath();x.moveTo(160,140);x.lineTo(143,120);x.lineTo(177,120);x.closePath();x.fill();
    x.fillStyle='#ff4757';
    [[52,36],[52,150],[268,36],[268,150]].forEach(p=>{
      x.beginPath();x.moveTo(p[0]+(p[0]<160?24:-24),p[1]);
      x.lineTo(p[0]-(p[0]<160?14:-14),p[1]-18);
      x.lineTo(p[0]-(p[0]<160?14:-14),p[1]+18);x.closePath();x.fill();});
    hero(0,228,92,50);hero(2,84,96,46,.2);hero(4,272,132,44,-.3);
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
  for(const e of participants()){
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
    ctx.fillStyle='rgba(18,3,31,.72)';ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.font='46px "Fredoka"';
    ctx.fillStyle='#100E24';ctx.fillText('PAUSADO',W/2+5,H/2+5);
    ctx.fillStyle='#FFCA45';ctx.fillText('PAUSADO',W/2,H/2);
    ctx.font='30px Nunito';ctx.fillStyle='#FFFFFF';
    ctx.fillText('Aperte CONTINUAR (ou tecla P) pra voltar',W/2,H/2+52);}
}


/* ================= BOTS (opção do host na hora de começar) ================= */
function updateBots(dt){
  const bots=participants().filter(e=>e.isBot);
  if(!bots.length)return;
  const m=Host.mode,ms=m&&m.ms;
  const nearest=(e,list)=>{let best=null,bd=1e9;
    for(const o of list){if(o===e)continue;const d=dist(e.x,e.y,o.x,o.y);
      if(d<bd){bd=d;best=o;}}return best;};
  for(const b of bots){
    let tx=null,ty=null,mag=b.botSkill||.85,dashAt=0;
    const foes=aliveList().filter(o=>o!==b);
    const near=nearest(b,foes);
    if(b.ghost){ // fantasma: persegue e joga tomate
      if(near){tx=near.x;ty=near.y;
        if(dist(b.x,b.y,near.x,near.y)<330&&b.dashCd<=0){b.input={x:(near.x-b.x)/330,y:(near.y-b.y)/330};tryDash(b);}}
    }else if(Host.phase==='play'&&m){
      if(m.id==='sumo'){
        if(m.nd(b)>((ms.phase||1)>=2?.55:.68)){tx=W/2;ty=H/2;mag=1;}
        else if(near){tx=near.x;ty=near.y;dashAt=105;}
      }else if(m.id==='lava'){
        const cur=m.tileAt(b.x,b.y);
        const reagiu=cur&&cur.st===1&&
          (cur.total-cur.t)>(1-(b.botSkill||.85))*1.5; // atraso humano
        if(!cur||cur.st===2||reagiu){
          const tw=(W-88)/8,th=(H-112)/5;let bd=1e9;
          // fugindo de um bloco: prefere o vizinho seguro (não atravessa buraco)
          const vizinhos=cur?ms.tiles.filter(t=>t.st===0&&
            Math.abs(t.i-cur.i)+Math.abs(t.j-cur.j)===1):[];
          const candidatos=vizinhos.length?vizinhos:ms.tiles.filter(t=>t.st===0);
          for(const t of candidatos){
            const cx=80+t.i*tw+tw/2,cy=95+t.j*th+th/2;
            let vizinhosRuins=0;
            for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){
              const nt=ms.tiles[(t.j+dj)*8+(t.i+di)];
              if(t.i+di<0||t.i+di>7||t.j+dj<0||t.j+dj>4||(nt&&nt.st!==0))
                vizinhosRuins++;}
            const d=dist(b.x,b.y,cx,cy)+vizinhosRuins*85+
              dist(cx,cy,W/2,H/2)*.12;
            if(d<bd){bd=d;tx=cx;ty=cy;}}
          mag=1;if(bd>260)dashAt=1e9; // ombrada atravessa o buraco
        }
        else if(near&&Math.random()<.006){tx=near.x;ty=near.y;dashAt=95;}
        else{ // parado: fica num ponto seguro, longe das bordas
          tx=clamp(W/2+Math.sin(b.phase)*430,200,W-200);
          ty=clamp(H/2+Math.cos(b.phase)*215,190,H-190);mag=.5;}
      }else if(m.id==='bomba'){
        const holder=foes.find(o=>o.bomb);
        // alvo sem devolver pra quem passou (imunidade de retorno)
        const alvo=foes.filter(o=>!(ms.noReturnT>0&&o===ms.lastPasser))
          .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0]||near;
        if(b.bomb&&alvo){tx=alvo.x;ty=alvo.y;mag=1;dashAt=120;}
        else if(holder){tx=b.x+(b.x-holder.x)*2;ty=b.y+(b.y-holder.y)*2;mag=1;}
        else if(near){tx=b.x+(b.x-near.x);ty=b.y+(b.y-near.y);mag=.6;}
        // contorna caixas/TNT em vez de travar nelas
        if(tx!=null)for(const c of (ms.crates||[]).concat(ms.tnts||[])){
          const cw=(c.w||54)/2+34,ch=(c.h||54)/2+34;
          if(Math.abs(b.x-c.x)<cw&&Math.abs(b.y-c.y)<ch){
            const side=(b.y-c.y)>=0?1:-1;
            ty=c.y+side*(ch+46);tx=b.x+(tx>=b.x?130:-130);mag=1;}}
      }else if(m.id==='colina'){
        tx=ms.hx+Math.sin(b.phase)*55;ty=ms.hy+Math.cos(b.phase)*40;
        if(dist(b.x,b.y,ms.hx,ms.hy)<95&&near&&dist(near.x,near.y,ms.hx,ms.hy)<128)dashAt=100;
        if(dashAt&&near){tx=near.x;ty=near.y;}
      }else if(m.id==='estrelas'){
        const star=nearest(b,Host.pickups.filter(p=>p.kind==='star'&&!p.dead));
        if(star){tx=star.x;ty=star.y;}
        else if(near){tx=near.x;ty=near.y;dashAt=100;}
        if(near&&near.stars>=3&&dist(b.x,b.y,near.x,near.y)<190){tx=near.x;ty=near.y;dashAt=105;}
      }else if(m.id==='meteoros'){
        const danger=ms.meteors.find(mt=>!mt.hit&&dist(b.x,b.y,mt.x,mt.y)<mt.r+85);
        if(danger){tx=b.x+(b.x-danger.x)*2.4;ty=b.y+(b.y-danger.y)*2.4;mag=1;
          if(dist(b.x,b.y,danger.x,danger.y)<danger.r+40)dashAt=1e9;}
        else{tx=W/2+Math.sin(Host.elapsed*.6+b.phase)*330;ty=H/2+Math.cos(Host.elapsed*.8+b.phase)*190;mag=.55;}
      }else if(m.id==='estatua'){
        if(ms.phase==='freeze'){
          if(b.botPhase!=='freeze'){b.botPhase='freeze';b.botT=rand(.12,.4);} // tempo de reação
          b.botT-=dt;
          if(b.botT<=0){b.input={x:0,y:0};continue;}
          tx=b.botTx;ty=b.botTy;
        }else{b.botPhase='dance';
          b.botT-=dt;
          if(b.botT<=0){b.botT=rand(.5,1.1);b.botTx=rand(150,W-150);b.botTy=rand(150,H-130);}
          tx=b.botTx;ty=b.botTy;mag=1;}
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
      }else if(m.id==='queimada'){
        // desvia de bola rápida vindo na direção dele
        const danger=ms.balls.find(bl=>bl.st==='fly'&&
          Math.hypot(bl.vx,bl.vy)>385&&dist(b.x,b.y,bl.x,bl.y)<210&&
          (b.x-bl.x)*bl.vx+(b.y-bl.y)*bl.vy>0);
        if(danger&&!b.ball){
          const px=-(danger.vy),py=danger.vx,pl=Math.hypot(px,py)||1;
          const side=(b.x-danger.x)*px+(b.y-danger.y)*py>0?1:-1;
          tx=b.x+px/pl*260*side;ty=b.y+py/pl*260*side;mag=1;
          if(dist(b.x,b.y,danger.x,danger.y)<165&&Math.random()<.35)
            b.catchAt=Host.elapsed; // tenta AGARRAR no tempo certo
          else if(dist(b.x,b.y,danger.x,danger.y)<150)dashAt=1e9; // ombrada pra escapar
        }else if(b.ball&&near){ // aproxima e arremessa
          tx=near.x+near.vx*.18+Math.sin(Host.elapsed*2.9+b.phase*6)*88;
          ty=near.y+near.vy*.18+Math.cos(Host.elapsed*2.5+b.phase*4)*88;mag=1;dashAt=330;
        }else{ // busca a bola livre mais perto
          let best=null,bd=1e9;
          for(const bl of ms.balls)if(bl.st!=='held'){
            const d=dist(b.x,b.y,bl.x,bl.y);if(d<bd){bd=d;best=bl;}}
          if(best){tx=best.x;ty=best.y;mag=1;}
          else if(near){tx=b.x+(b.x-near.x)*1.4;ty=b.y+(b.y-near.y)*1.4;mag=.8;}
        }
      }else if(m.id==='bandeira'){
        const f=ms.flag;
        if(b.carrying){const base=ms.bases[b.base];
          tx=base.x;ty=base.y;mag=1;
          if(near&&dist(b.x,b.y,near.x,near.y)<120)dashAt=105; // ombrada pra se livrar
        }else if(f.carrier){ // persegue quem tá com a bandeira
          tx=f.carrier.x+f.carrier.vx*.15;ty=f.carrier.y+f.carrier.vy*.15;
          mag=1;dashAt=100;
        }else{tx=f.x;ty=f.y;mag=1;}
      }else if(m.id==='batebate'){
        const alvo=(ms.leader&&ms.leader!==b&&Math.random()<.55)?ms.leader:near;
        if(alvo){
          tx=alvo.x+alvo.vx*.18;ty=alvo.y+alvo.vy*.18;mag=1;dashAt=150;
        }else{tx=W/2;ty=H/2;}
      }else if(m.id==='bolao'){
        const ball=(ms.balls||[ms.ball]).slice()
          .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
        const d=dist(b.x,b.y,ball.x,ball.y);
        // rebate no tempo certo: às vezes encara o bolão e aperta na janela
        const rx=ball.x-b.x,ry=ball.y-b.y,vvx=ball.vx-b.vx,vvy=ball.vy-b.vy;
        const vv=vvx*vvx+vvy*vvy;
        const tca=vv>1?-(rx*vvx+ry*vvy)/vv:99;
        const dmin=tca>0?Math.hypot(rx+vvx*tca,ry+vvy*tca):999;
        if(b.dashCd<=0&&tca>0&&tca<CONFIG.bolao.rebateJanela&&
           dmin<ball.r+b.r+CONFIG.bolao.rebateFolga&&
           Math.random()<dt*(.45+(b.botSkill||.85)*.8)){
          b.input={x:rx/(d||1),y:ry/(d||1)};tryDash(b);continue;}
        // ponto previsto do bolão daqui a pouco
        const px=ball.x+ball.vx*.45,py=ball.y+ball.vy*.45;
        const dp=dist(b.x,b.y,px,py);
        if(d<380||dp<300){ // foge perpendicular à trajetória
          const away=Math.atan2(b.y-ball.y,b.x-ball.x);
          const perp=Math.atan2(ball.vy,ball.vx)+Math.PI/2;
          const side=Math.cos(perp-away)>0?1:-1;
          const a=away+side*.7;
          tx=clamp(b.x+Math.cos(a)*340,110,W-110);
          ty=clamp(b.y+Math.sin(a)*340,120,H-110);mag=1;
          if(d<ball.r+125)dashAt=1e9; // ombrada desesperada pra escapar
        }else{ // fica longe das paredes e do bolão
          tx=W/2+Math.sin(Host.elapsed*.55+b.phase)*320;
          ty=H/2+Math.cos(Host.elapsed*.7+b.phase)*180;mag=.6;}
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
      }else if(m.id==='cadeiras'){
        if(ms.phase==='sit'&&b.seated<0){
          let bd=1e9;
          for(const c of ms.chairs)if(!c.by){
            const d=dist(b.x,b.y,c.x,c.y);
            if(d<bd){bd=d;tx=c.x;ty=c.y;}}
          mag=1;dashAt=170;
          if(tx==null){tx=W/2;ty=H/2;mag=.7;}
        }else if(b.seated>=0){b.input={x:0,y:0};continue;}
        else{b.botT-=dt;
          if(b.botT<=0){b.botT=rand(.6,1.2);
            const a=rand(0,6.3);b.botTx=W/2+Math.cos(a)*330;b.botTy=H/2+Math.sin(a)*205;}
          tx=b.botTx;ty=b.botTy;mag=.95;}
      }else if(m.id==='cores'){
        if(ms.phase==='count'){
          const tw=(W-72)/4,th=(H-172)/3,C=CONFIG.cores;
          const roundElapsed=ms.total-ms.t;
          // plano da rodada: reação com atraso + erro humano calibrado
          // (piora nas rodadas finais, sem ser perfeito)
          if(b.botColorRound!==ms.round){
            b.botColorRound=ms.round;
            const erroP=clamp((C.botErroBase+ms.round*C.botErroPorRodada)*
              (1.35-(b.botSkill||.85)),0,C.botErroMax);
            b.botColorMistake=Math.random()<erroP;
            b.botColorDelay=rand(.18,.62)+(ms.round>8?rand(.05,.25):0);
            const correct=ms.tiles.map((c,k)=>c===ms.target?k:-1).filter(k=>k>=0);
            const wrong=ms.tiles.map((c,k)=>c!==ms.target?k:-1).filter(k=>k>=0);
            const pool=b.botColorMistake?
              (ms.fake>=0&&Math.random()<.55?[ms.fake]:wrong):correct;
            b.botColorTile=pool.length?pick(pool):0;
            b.botColorSwapSeen=false;}
          // casas trocaram: bot percebe com atraso e replana (às vezes erra)
          if(ms.swapped&&!b.botColorSwapSeen){
            b.botColorSwapSeen=true;
            b.botColorDelay=roundElapsed+rand(.28,.6);
            if(Math.random()<.72){
              const correct=ms.tiles.map((c,k)=>c===ms.target?k:-1).filter(k=>k>=0);
              if(correct.length)b.botColorTile=pick(correct);}}
          if(roundElapsed<b.botColorDelay){
            tx=b.x+Math.sin(Host.elapsed*1.7+b.phase)*70;
            ty=b.y+Math.cos(Host.elapsed*1.4+b.phase)*52;mag=.42;
          }else{
            const k=b.botColorTile||0;
            tx=36+(k%4)*tw+tw/2+Math.sin(b.phase)*42;
            ty=136+Math.floor(k/4)*th+th/2+Math.cos(b.phase)*27;
            mag=.86+(b.botSkill||.85)*.16;
            if(dist(b.x,b.y,tx,ty)>320&&ms.t>.75)dashAt=1e9;}
        }else{tx=b.x+Math.sin(Host.elapsed+b.phase)*90;
          ty=b.y+Math.cos(Host.elapsed*.8+b.phase)*70;mag=.4;}
      }else if(m.id==='semaforo'){
        if(ms.phase==='red'){
          if(b.botPhase!=='red'){b.botPhase='red';b.botT=rand(.1,.38);}
          b.botT-=dt;
          if(b.botT<=0){b.input={x:0,y:0};continue;}
          tx=W;ty=b.y;mag=.8;
        }else{b.botPhase=ms.phase;
          tx=1160;ty=b.y+Math.sin(b.phase)*26;mag=1;
          if(ms.phase==='green'&&Math.random()<dt*.5)dashAt=1e9;}
      }else if(m.id==='minado'){
        const tw=(W-180)/8,th=(H-190)/5;
        const center=k=>[90+(k%8)*tw+tw/2,120+Math.floor(k/8)*th+th/2];
        b.botT-=dt;
        if(b.botT<=0||b.botTx==null){
          b.botT=rand(1.4,2.6);
          const safe=[],covered=[];
          ms.tiles.forEach((t,k)=>{if(t.open&&!t.mine)safe.push(k);
            else if(!t.open)covered.push(k);});
          // prefere casa revelada segura; de vez em quando arrisca uma coberta
          const pool=(safe.length&&Math.random()<.62)?safe:covered;
          if(pool.length){const p=center(pick(pool));b.botTx=p[0];b.botTy=p[1];}
        }
        tx=b.botTx;ty=b.botTy;mag=.85;
      }else if(m.id==='alvos'){
        let best=null,bs=1e18;
        for(const t of ms.targets){
          if(t.kind==='bomb')continue;
          const val=t.kind==='gold'?3:1;
          const score=dist(b.x,b.y,t.x,t.y)/val+(t.life-t.t<.7?260:0);
          if(score<bs){bs=score;best=t;}}
        const bomb=ms.targets.find(t=>t.kind==='bomb'&&dist(b.x,b.y,t.x,t.y)<125);
        if(best){tx=best.x;ty=best.y;mag=1;
          if(dist(b.x,b.y,best.x,best.y)<175)dashAt=175;}
        else if(bomb){tx=b.x+(b.x-bomb.x)*2.2;ty=b.y+(b.y-bomb.y)*2.2;mag=1;}
        else{tx=W/2+Math.sin(Host.elapsed+b.phase)*300;
          ty=H/2+Math.cos(Host.elapsed*.8+b.phase)*180;mag=.7;}
        if(bomb&&best&&dist(bomb.x,bomb.y,best.x,best.y)<95){
          tx=b.x+(b.x-bomb.x)*1.6;ty=b.y+(b.y-bomb.y)*1.6;dashAt=0;}
      }else if(m.id==='rastro'){
        // IA que olha à frente: testa rumos em leque ao redor do rumo
        // atual, mede folga de rastro/parede/gente e vira ANTES do perigo.
        // Decide a cada 0,15s (não a cada frame) pra não pesar.
        b.botT-=dt;
        if(b.botT<=0||b.botTx==null){
          b.botT=.1;
          const heading=b.heading!=null?b.heading:Math.atan2(b.vy,b.vx);
          const insL=ARENA.l+(ms.inset||0)+14,insR=ARENA.r-(ms.inset||0)-14,
            insT=ARENA.t+(ms.inset||0)+14,insB=ARENA.b-(ms.inset||0)-14;
          const pts=[];
          for(let i=0;i<ms.trails.length;i+=2){
            const p=ms.trails[i];
            if(p.owner===b&&Host.elapsed-p.t<1.1)continue;
            pts.push(p);}
          let bestScore=-1e18,bestA=heading;
          for(let k=-9;k<=9;k++){
            const a=heading+k*.19; // leque de ±98° (curva tem limite)
            let score=-Math.abs(k)*10; // prefere seguir reto
            let px=b.x,py=b.y,clear=1e9;
            // simula o arco: o rumo gira aos poucos até o rumo alvo
            let simA=heading,simX=b.x,simY=b.y;
            for(let step=0;step<9;step++){
              let diff=a-simA;
              while(diff>Math.PI)diff-=Math.PI*2;
              while(diff<-Math.PI)diff+=Math.PI*2;
              simA+=clamp(diff,-CONFIG.rastro.curvaMax*.11,CONFIG.rastro.curvaMax*.11);
              simX+=Math.cos(simA)*36;simY+=Math.sin(simA)*36;
              px=simX;py=simY;
              if(px<insL||px>insR||py<insT||py>insB){clear=0;break;}
              for(const p of pts){
                const d=dist(px,py,p.x,p.y);
                if(d<clear)clear=d;
                if(clear<30)break;}
              if(clear<30)break;}
            score+=Math.min(clear,320)*2.6;
            score+=120-dist(px,py,W/2,H/2)*.22; // leve atração ao centro
            for(const o of foes){ // espaçamento dos outros heróis
              const d=dist(px,py,o.x,o.y);
              if(d<150)score-=(150-d)*.8;}
            if(score>bestScore){bestScore=score;bestA=a;}}
          b.botTx=b.x+Math.cos(bestA)*300;
          b.botTy=b.y+Math.sin(bestA)*300;
          b.botClear=bestScore;}
        tx=b.botTx;ty=b.botTy;mag=1;
        // encurralado com rastro na frente: pula por cima
        if(b.dashCd<=0&&ms.state==='play'){
          const a=b.heading!=null?b.heading:0;
          const fx=b.x+Math.cos(a)*78,fy=b.y+Math.sin(a)*78;
          const perigo=ms.trails.some(p=>
            !(p.owner===b&&Host.elapsed-p.t<1.2)&&dist(fx,fy,p.x,p.y)<46);
          if(perigo&&Math.random()<dt*9)dashAt=1e9;}
      }else if(m.id==='serras'){
        let danger=null,dd=1e9;
        const fontes=ms.saws.map(s2=>({x:s2.x+s2.vx*.42,y:s2.y+s2.vy*.42,r:s2.r}))
          .concat((ms.warns||[]).map(w=>w.kind==='turn'?
            {x:w.saw.x+Math.cos(w.ang)*130,y:w.saw.y+Math.sin(w.ang)*130,r:w.saw.r}:
            {x:w.x,y:w.y,r:w.r})); // também foge do aviso (sombra/seta)
        for(const s2 of fontes){
          const d=dist(b.x,b.y,s2.x,s2.y)-(s2.r||44);
          if(d<dd){dd=d;danger=s2;}}
        if(danger&&dd<215){
          const away=Math.atan2(b.y-danger.y,b.x-danger.x);
          const side=(b.phase>3.14?1:-1)*.65;
          tx=clamp(b.x+Math.cos(away+side)*330,70,W-70);
          ty=clamp(b.y+Math.sin(away+side)*330,100,H-70);
          mag=1;if(dd<120)dashAt=1e9;
        }else{tx=W/2+Math.sin(Host.elapsed*.55+b.phase)*320;
          ty=H/2+Math.cos(Host.elapsed*.72+b.phase)*185;mag=.6;
          if(near&&Math.random()<.006){tx=near.x;ty=near.y;dashAt=95;}}
      }else if(m.id==='muro'){
        const gapY=ms.gapY;
        if(ms.state==='wait'){
          tx=W/2+Math.sin(b.phase)*180;ty=gapY;mag=.95;
        }else{
          const behind=ms.dir>0?b.x<ms.x-30:b.x>ms.x+30;
          if(behind){tx=clamp(b.x-ms.dir*130,120,W-120);
            ty=H/2+Math.cos(b.phase)*150;mag=.65;}
          else if(Math.abs(b.y-gapY)>52){
            tx=clamp(b.x+ms.dir*70,105,W-105);ty=gapY;mag=1;
            if(Math.abs(b.x-ms.x)<230)dashAt=1e9;
          }else{tx=ms.x-ms.dir*190;ty=gapY;mag=1;
            if(Math.abs(b.x-ms.x)<300)dashAt=1e9;}}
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
      }else if(near){tx=near.x;ty=near.y;dashAt=100;}
    }else{ // lobby/final: passeia e faz graça
      b.botT-=dt;
      if(b.botT<=0){b.botT=rand(1.2,2.6);b.botTx=rand(100,W-100);b.botTy=rand(130,H-90);
        if(Math.random()<.16)showEmote(b,irand(0,3));}
      tx=b.botTx;ty=b.botTy;mag=.55;
      if(near&&dist(b.x,b.y,near.x,near.y)<130&&Math.random()<dt*.25)dashAt=140;
    }
    if(tx==null){b.input={x:0,y:0};continue;}
    let dx=tx-b.x,dy=ty-b.y;const d=Math.hypot(dx,dy)||1;
    dx/=d;dy/=d;
    const want={x:dx*mag,y:dy*mag};
    b.input={x:lerp(b.input.x,want.x,Math.min(1,dt*7)),y:lerp(b.input.y,want.y,Math.min(1,dt*7))};
    if(dashAt&&b.dashCd<=0&&d<dashAt&&Math.random()<dt*3.2){
      b.input={x:dx,y:dy};
      if(m&&((m.id==='sumo'&&Math.random()<.4)||
             (m.id==='queimada'&&b.ball&&Math.random()<.5))){
        // bot carrega a ombrada/arremesso às vezes
        b.chargeReleaseAt=Host.elapsed+rand(.2,.55);dashPress(b);}
      else tryDash(b);}
  }
}

/* ================= FLUXO DA FESTA ================= */
$('#start-btn').onclick=()=>{
  syncHostPlayer();syncBots();
  if(participants().length<2){toast('Precisa de pelo menos 2 heróis — chame a galera pelo QR Code ou marque \"Eu também jogo\"!');return;}
  if(!Host.selected.length){toast('Escolha pelo menos um jogo em TROCAR JOGOS!');return;}
  participants().forEach(e=>{e.total=0;
    e.stats={hits:0,falls:0,tomatoes:0,tomatoHits:0,stars:0,kos:0};});
  Host.queue=Host.selected.slice();
  Host.qi=0;startRound();
};
function startRound(){
  assignIdentities();
  const mode=MODES.find(m=>m.id===Host.queue[Host.qi]);
  Host.mode=mode;resetRound();mode.init();
  Host.phase='intro';Host.introT=3.4;Host.t=mode.time;Host.paused=false;
  $('#host-pause').textContent='PAUSAR';
  Host.event=null;Host.eventDone=false;
  Host.eventAt=mode.time*rand(.38,.58);
  $('#lobby-panel').style.display='none';$('#lobby-actions').style.display='none';
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  fitArena();updateTouchOverlay();
  Sound.whistle();sendSnap();
  socket.emit('host:event',{k:'banner',t:mode.name.toUpperCase(),s:mode.objective});
}
function endRound(){
  const mode=Host.mode;Host.phase='results';updateTouchOverlay();
  const list=participants().map(e=>({e,m:mode.metric(e)}))
    .sort((a,b)=>b.m-a.m);
  const max=Math.max(1,...list.map(x=>x.m));
  list.forEach(({e,m})=>{e.roundPts=m<=0?10:Math.round(25+75*m/max);e.total+=e.roundPts;});
  const last=Host.qi>=Host.queue.length-1;
  // tela do vencedor (pedido do Luciano): sem painel, só o ganhador,
  // sem coroa, "NOME VENCEU!" em cima e o número do jogo embaixo
  const win=list[0]&&list[0].e;
  $('#res-title').textContent=win?(win.name+' VENCEU!'):'NINGUÉM VENCEU!';
  $('#res-sub').textContent='Jogo '+(Host.qi+1)+' de '+Host.queue.length;
  $('#res-next').textContent=last?'VER O CAMPEÃO ★':'PRÓXIMO JOGO ▶';
  const resAv=$('#res-av');resAv.innerHTML='';
  if(win)resAv.appendChild(heroCanvas(win.avatar,96));
  $('#ov-results').classList.add('on');
  if(list[0]&&!list[0].e.isHost)sendTo(list[0].e.id,{k:'vib',ms:[90,50,90,50,220]});
  Sound.cheer();
  for(let i=0;i<5;i++)burst(rand(200,W-200),rand(120,320),null,26,380);
  sendSnap();
  clearTimeout(Host.resultsTimer);
  Host.resultsTimer=setTimeout(()=>{if(Host.phase==='results')nextStep();},16000);
}
function nextStep(){
  clearTimeout(Host.resultsTimer);
  if(Host.qi>=Host.queue.length-1){showFinal();return;}
  Host.qi++;startRound();
}
$('#res-next').onclick=nextStep;
$('#res-lobby').onclick=backToLobby;
$('#final-lobby').onclick=backToLobby;
$('#final-again').onclick=()=>{$('#ov-final').classList.remove('on');
  participants().forEach(e=>{e.total=0;
    e.stats={hits:0,falls:0,tomatoes:0,tomatoHits:0,stars:0,kos:0};});
  Host.qi=0;startRound();};
function backToLobby(){
  clearTimeout(Host.resultsTimer);
  Host.phase='lobby';Host.mode=null;Host.paused=false;Host.event=null;
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  $('#lobby-panel').style.display='';$('#lobby-actions').style.display='';
  participants().forEach(e=>{e.alive=true;e.ghost=false;e.bomb=false;spawnLobby(e);});
  fitArena();updateTouchOverlay();updateLobbyInfo();sendSnap();
}
function showFinal(){
  Host.phase='final';updateTouchOverlay();
  participants().forEach(e=>{e.bomb=false;e.ghost=false;e.alive=true;});
  const list=participants().slice().sort((a,b)=>b.total-a.total);
  const champ=list[0];
  // final no mesmo espírito: só o campeão, sem painel nem troféu na cabeça
  $('#final-title').textContent=champ?(champ.name+' VENCEU A FESTA!'):'FIM DA FESTA!';
  $('#final-sub').textContent='Festa com '+Host.queue.length+
    (Host.queue.length===1?' jogo':' jogos');
  const finAv=$('#final-av');finAv.innerHTML='';
  if(champ)finAv.appendChild(heroCanvas(champ.avatar,96));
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
  if(Host.hitStop>0){Host.hitStop-=dt;dt*=.12;} // hit-stop curtinho no impacto
  Host.shake=Math.max(0,Host.shake-dt*26);
  for(const p of Host.particles){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=520*dt;p.r+=p.vr*dt;}
  Host.particles=Host.particles.filter(p=>p.t<p.life);
  for(const f of Host.floaters){f.t+=dt;f.y-=44*dt;}
  for(const e of participants()){e.emoteCd=Math.max(0,e.emoteCd-dt);
    if(e.emote){e.emote.t+=dt;if(e.emote.t>1.5)e.emote=null;}}
  Host.floaters=Host.floaters.filter(f=>f.t<1.25);
  if(Host.banner){Host.banner.t+=dt;if(Host.banner.t>CONFIG.legibilidade.bannerSeg)Host.banner=null;}
  if(Host.phase==='lobby'||Host.phase==='final'){
    updateBots(dt);
    // sala de espera viva: os heróis andam e se empurram de brincadeira
    const savePhase=Host.phase;Host.phase='play'; // reaproveita física sem dash de modo
    stepPhysics(dt,{bounds:'rect',speed:320});
    Host.phase=savePhase;
    participants().forEach(e=>{e.alive=true;e.ghost=false;});
  }else if(Host.phase==='intro'){
    Host.introT-=dt;
    if(Host.introT<=0){Host.phase='play';announce('JÁ!','','#FFCA45');
      Sound.beep(true);sendSnap();}
  }else if(Host.phase==='play'){
    Host.elapsed+=dt;Host.t-=dt;
    updateBots(dt);
    Host.mode.update(dt);updateExtras(dt);
    if(Host.t<=10.5&&Host.t>0){const s=Math.ceil(Host.t);
      if(Host.announced.cd!==s){Host.announced.cd=s;if(s<=5)Sound.beep(s===1);}}
    if(Host.t<=0||(Host.mode.endCheck&&Host.mode.endCheck())){
      Sound.whistle();endRound();}
  }
  if(performance.now()-Host.lastSnap>240){Host.lastSnap=performance.now();sendSnap();}
}
function tryDashLobby(e){ // ombrada de brincadeira no lobby
  e.dashCd=2.2;e.dashT=.18;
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
    pool(W/2,H/2+30,560,'rgba(119,87,245,.30)');
    pool(W/2,H/2+30,340,'rgba(255,79,133,.19)');
    pool(150,H-110,320,'rgba(66,221,176,.15)');
    pool(W-150,H-110,320,'rgba(255,202,69,.15)');
    pool(W/2,40,420,'rgba(255,159,69,.08)');
    const v=ctx.createRadialGradient(W/2,H/2,340,W/2,H/2,820);
    v.addColorStop(0,'rgba(8,5,24,0)');v.addColorStop(1,'rgba(8,5,24,.45)');
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    LOBBY_DECOR=c;}
  actx.drawImage(LOBBY_DECOR,0,0);
}
function drawArena(){
  const ctx=actx;ctx.save();
  // tela do vencedor: só o cenário atrás, sem personagens nem HUD
  const winnerScreen=Host.phase==='results'||Host.phase==='final';
  if(Host.shake>0)ctx.translate(rand(-Host.shake,Host.shake),rand(-Host.shake,Host.shake));
  if(Host.phase==='lobby'||!Host.mode){
    drawFloor('#1D1845','#282161');drawLobbyDecor();drawWalls('#FF4F85');
    ctx.font='600 46px Fredoka';ctx.textAlign='center';
    ctx.fillStyle='#100E24';ctx.fillText('SALA DE ESPERA',W/2+4,114);
    ctx.fillStyle='#FFCA45';ctx.fillText('SALA DE ESPERA',W/2,110);
    ctx.font='27px Nunito';ctx.fillStyle='#FFFFFF';
    ctx.fillText('Andem à vontade, testem a ombrada e os emotes — já vai começar!',W/2,146);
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
    const list=participants().slice().sort((a,b)=>(a.ghost?0:1)-(b.ghost?0:1)||a.y-b.y);
    layoutLabels(list);
    for(const e of list)drawEntity(e);
    drawZombieFog();
  }
  // partículas
  for(const p of Host.particles){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);
    ctx.globalAlpha=1-p.t/p.life;ctx.fillStyle=p.col;
    ctx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);ctx.restore();}
  ctx.globalAlpha=1;
  // textos flutuantes
  ctx.textAlign='center';
  if(!winnerScreen)for(const f of Host.floaters){ctx.globalAlpha=1-f.t/1.25;
    ctx.font='19px "Fredoka"';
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
    const w=labelBig()?Math.max(84,e.name.length*14+40):76,h=labelBig()?34:28;
    let x=clamp(e.x,w/2+4,W-w/2-4),y=e.y-e.r*HERO_VR-(labelBig()?42:34);
    for(let guard=0;guard<8;guard++){
      const hit=placed.find(p=>Math.abs(p.x-x)<(p.w+w)/2&&Math.abs(p.y-y)<(p.h+h)/2+2);
      if(!hit)break;
      y=hit.y-(hit.h+h)/2-4;
    }
    y=Math.max(70,y);
    e._lx=x;e._ly=y;placed.push({x,y,w,h});
  }
}
function drawEntity(e){
  const ctx=actx;
  const speed=Math.hypot(e.vx,e.vy);
  const isZombie=Host.phase==='play'&&Host.mode&&Host.mode.id==='zumbi'&&e.zombie&&!e.ghost;
  const fallP=e.coresFall?clamp(e.coresFall.t/CONFIG.cores.quedaSeg,0,1):0;
  const fallY=fallP*fallP*118;
  const jumpP=e.jumpT>0?clamp(1-e.jumpT/CONFIG.rastro.puloDur,0,1):0;
  const jumpY=jumpP>0?Math.sin(jumpP*Math.PI)*48:0;
  const bob=(e.alive&&!e.ghost?Math.abs(Math.sin(Host.elapsed*9+e.phase))*clamp(speed/300,0,1)*5:0)+jumpY;
  const zBob=isZombie?Math.abs(Math.sin(Host.elapsed*7.5+e.phase))*4:0;
  if(e.invuln>0&&Math.floor(Host.elapsed*12)%2===0)ctx.globalAlpha=.45;
  const vr=e.r*HERO_VR; // raio visual ~26px (diâmetro ~52, estilo Stickman)
  if(!e.ghost)ctx.drawImage(glowSprite((COLORS[e.avatar.color]||'#FF4F85')+'66'),
    e.x-vr*1.5,e.y+vr*.72-vr*.62,vr*3,vr*1.24);
  if(fallP>0)ctx.globalAlpha=1-fallP*.72;
  if(!e.ghost)drawHero(ctx,e.avatar,e.x,e.y-bob-zBob+fallY,vr*2*(1+jumpY/260),{
    squash:e.squash+(isZombie&&e.zJump?.16:0),speed,
    alpha:(fallP>0?1-fallP*.72:1),outline:true,
    tilt:clamp(e.vx/2600,-.24,.24)+(e.spinT>0?Host.elapsed*16%(Math.PI*2):0)+
      (isZombie?Math.sin(Host.elapsed*7.5+e.phase)*.14:0)+fallP*.5});
  ctx.globalAlpha=1;
  if(isZombie){ // pele verde + braços pra frente + andar balançando
    const cy=e.y-bob-zBob,dir=e.face||1;
    const ang=Math.hypot(e.input.x,e.input.y)>.18?
      Math.atan2(e.input.y,e.input.x):(dir>0?0:Math.PI);
    const ux=Math.cos(ang),uy=Math.sin(ang),px=-uy,py=ux;
    // tom esverdeado no corpo (rosto e chapéu continuam reconhecíveis)
    ctx.save();ctx.globalAlpha=.58;ctx.fillStyle='#2ED573';
    ctx.beginPath();ctx.ellipse(e.x,cy+vr*.34,vr*.84,vr*.66,0,0,7);ctx.fill();
    ctx.globalAlpha=.34;
    ctx.beginPath();ctx.arc(e.x-vr*.52,cy-vr*.08,vr*.24,0,7);
    ctx.arc(e.x+vr*.52,cy-vr*.08,vr*.24,0,7);ctx.fill();
    ctx.restore();
    // braços esticados pra frente, balançando alternados
    const reach=e.zJump?vr*.72:(e.zAirT>0?vr*1.28:vr*1.08);
    for(const side of[-1,1]){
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
  // escudo de nascimento: bolha translúcida (tanque/queimada)
  if(e.spawnShieldT>0&&!e.ghost&&Host.phase==='play'){
    ctx.save();ctx.globalAlpha=.5+Math.sin(Host.elapsed*6+e.phase)*.12;
    ctx.beginPath();ctx.arc(e.x,e.y-bob,vr+15,0,7);
    ctx.fillStyle='rgba(120,220,255,.16)';ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle='rgba(160,235,255,.9)';ctx.stroke();
    ctx.beginPath();ctx.arc(e.x-vr*.38,e.y-bob-vr*.45,vr*.3,Math.PI*.9,Math.PI*1.5);
    ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=5;ctx.stroke();
    ctx.restore();ctx.globalAlpha=1;}
  // indicador de carga (ombrada do Sumô / arremesso da Queimada)
  if(e.chargeStart!=null&&!e.ghost){
    const cf=clamp((Host.elapsed-e.chargeStart)/chargeMaxFor(e),0,1);
    ctx.beginPath();ctx.arc(e.x,e.y,vr+13,-Math.PI/2,-Math.PI/2+6.283*cf);
    ctx.strokeStyle=cf>=1?'#FFCA45':'#42DDB0';ctx.lineWidth=7;ctx.stroke();
    ctx.beginPath();ctx.arc(e.x,e.y,vr+13,0,7);
    ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=3;ctx.stroke();}
  // etiqueta: nome grande no começo; depois número+símbolo na cor do jogador
  const big=labelBig();
  const risco=Host.phase==='play'&&Host.mode&&Host.mode.id==='sumo'&&!e.ghost&&
    Host.mode.nd(e)>CONFIG.sumo.riscoBorda;
  const col=risco?(Math.floor(Host.elapsed*8)%2?'#ff2222':'#FFCA45')
    :(COLORS[e.avatar.color]||'#FF4F85');
  const lx=e._lx!=null?e._lx:e.x,ly=e._ly!=null?e._ly:e.y-vr-38;
  ctx.textAlign='center';
  if(big){
    ctx.font='800 23px Nunito';
    const label=(e.num?e.num+' ':'')+e.name+
      (Host.mode&&Host.phase==='play'?'  '+scoreTag(e):'');
    const tw=ctx.measureText(label).width;
    ctx.fillStyle='rgba(13,10,36,.86)';
    ctx.beginPath();ctx.roundRect(lx-tw/2-11,ly,tw+22,33,10);ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle=col;ctx.stroke();
    ctx.fillStyle=e.isHost?'#FFCA45':'#FFFFFF';
    ctx.fillText(label,lx,ly+24);
  }else{
    const label=(risco?'⚠ ':'')+(e.num||'?')+' '+(e.symbol||'★');
    ctx.font='800 20px Nunito';
    const tw=ctx.measureText(label).width;
    ctx.fillStyle='rgba(13,10,36,.82)';
    ctx.beginPath();ctx.roundRect(lx-tw/2-10,ly,tw+20,28,13);ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle=col;ctx.stroke();
    ctx.fillStyle='#FFFFFF';ctx.fillText(label,lx,ly+20);
  }
  // vidas: corações grandes abaixo do herói, longe da etiqueta
  if(Host.phase==='play'&&!e.ghost&&e.lives!=null&&
     ['tanque','queimada','bolao','cores'].includes(Host.mode&&Host.mode.id)){
    ctx.font='24px Nunito';ctx.textAlign='center';
    const hearts='♥'.repeat(Math.max(0,Math.min(4,e.lives)));
    ctx.fillStyle='rgba(13,10,36,.75)';
    const hw=ctx.measureText(hearts).width;
    ctx.beginPath();ctx.roundRect(e.x-hw/2-8,e.y+vr+4,hw+16,29,9);ctx.fill();
    ctx.fillStyle='#ff5d73';ctx.fillText(hearts,e.x,e.y+vr+26);
  }
  if(e.bomb){ // bomba na cabeça
    const bx=e.x+22,by=e.y-vr-42+Math.sin(Host.elapsed*10)*3;
    ctx.beginPath();ctx.arc(bx,by,17,0,7);ctx.fillStyle='#100E24';ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='#ff4757';ctx.stroke();
    ctx.strokeStyle='#FFCA45';ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(bx+6,by-15);ctx.quadraticCurveTo(bx+16,by-26,bx+22,by-20);ctx.stroke();
    ctx.fillStyle=Math.floor(Host.elapsed*8)%2?'#FFCA45':'#FF9F45';
    ctx.beginPath();ctx.arc(bx+23,by-20,5+Math.random()*3,0,7);ctx.fill();
    ctx.beginPath();ctx.arc(e.x,e.y,38+Math.sin(Host.elapsed*8)*5,0,7);
    ctx.strokeStyle='rgba(255,71,87,.75)';ctx.lineWidth=4;ctx.stroke();}
  if(e.emote){const ey=e.y-vr-64-Math.sin(Math.min(1,e.emote.t*3)*Math.PI)*8;
    ctx.font='16px "Fredoka"';ctx.textAlign='center';
    const tw2=ctx.measureText(e.emote.txt).width;
    ctx.fillStyle='#FFFFFF';ctx.fillRect(e.x-tw2/2-10,ey-24,tw2+20,34);
    ctx.strokeStyle='#100E24';ctx.lineWidth=4;ctx.strokeRect(e.x-tw2/2-10,ey-24,tw2+20,34);
    ctx.beginPath();ctx.moveTo(e.x-7,ey+10);ctx.lineTo(e.x+7,ey+10);ctx.lineTo(e.x,ey+22);
    ctx.closePath();ctx.fillStyle='#FFFFFF';ctx.fill();ctx.stroke();
    ctx.fillStyle='#100E24';ctx.fillText(e.emote.txt,e.x,ey);}
  if(e.item){ctx.font='17px "Fredoka"';ctx.textAlign='center';
    ctx.fillStyle='#100E24';ctx.fillText(e.item.toUpperCase()+'!',e.x+2,e.y+e.r+24);
    ctx.fillStyle='#FFCA45';ctx.fillText(e.item.toUpperCase()+'!',e.x,e.y+e.r+22);}
  if(Host.phase==='play'&&!e.ghost&&(
     (Host.mode&&Host.mode.id==='batebate'&&Host.mode.ms&&Host.mode.ms.leader===e)||
     (Host.mode&&Host.mode.id==='colina'&&
      aliveList().slice().sort((a,b)=>b.insideT-a.insideT)[0]===e&&e.insideT>1))){ctx.fillStyle='#FFCA45';ctx.strokeStyle='#100E24';ctx.lineWidth=3;
      const cx=e.x,cy=e.y-e.r-58;
      ctx.beginPath();ctx.moveTo(cx-20,cy+10);ctx.lineTo(cx-20,cy-9);ctx.lineTo(cx-8,cy+1);
      ctx.lineTo(cx,cy-14);ctx.lineTo(cx+8,cy+1);ctx.lineTo(cx+20,cy-9);ctx.lineTo(cx+20,cy+10);
      ctx.closePath();ctx.fill();ctx.stroke();}
}
function scoreTag(e){
  const m=Host.mode;if(!m)return '';
  if(m.id==='estrelas')return '★'+e.stars;
  if(m.id==='meteoros')return '♥'.repeat(Math.max(0,e.lives));
  if(m.id==='colina')return Math.round(e.insideT)+'s';
  return '';
}
function drawHUD(){
  const ctx=actx,m=Host.mode;
  // faixa superior fora da área jogável: jogo, tempo, líder e vivos
  ctx.fillStyle='rgba(13,10,36,.92)';ctx.fillRect(0,0,W,58);
  ctx.fillStyle='rgba(255,79,133,.85)';ctx.fillRect(0,58,W,3);
  ctx.textAlign='left';ctx.font='600 25px Fredoka';ctx.fillStyle='#FFCA45';
  ctx.fillText(m.name,22,34);
  ctx.font='800 18px Nunito';ctx.fillStyle='#42DDB0';
  ctx.fillText('jogo '+(Host.qi+1)+'/'+Host.queue.length,24,53);
  const t=Math.max(0,Host.t),frac=clamp(t/m.time,0,1);
  ctx.textAlign='center';ctx.font='700 34px Fredoka';
  ctx.fillStyle=t<=10?'#ff5d73':'#FFFFFF';
  ctx.fillText(Math.ceil(t)+'',W/2,40);
  ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(W/2-170,47,340,7);
  ctx.fillStyle=t<=10?'#ff5d73':'#42DDB0';ctx.fillRect(W/2-170,47,340*frac,7);
  const leader=participants().slice()
    .sort((a,b)=>(b.total+b.metric)-(a.total+a.metric))[0];
  ctx.textAlign='right';ctx.font='800 23px Nunito';ctx.fillStyle='#FFFFFF';
  ctx.fillText(aliveList().length+' vivos',W-22,32);
  if(m.id==='pintor'&&Host.t<=CONFIG.pintor.finalDobro&&Host.phase==='play'){
    ctx.font='800 20px Nunito';ctx.fillStyle='#FFCA45';
    ctx.fillText('★ ??? placar secreto',W-22,54);}
  else if(leader){ctx.font='800 20px Nunito';ctx.fillStyle='#FFCA45';
    ctx.fillText('★ '+(leader.num?leader.num+' ':'')+leader.name,W-22,54);}
  if(Host.event){ctx.textAlign='left';ctx.font='800 20px Nunito';
    ctx.fillStyle='rgba(13,10,36,.85)';
    const et='EVENTO: '+({gelo:'CHÃO DE GELO',vento:'VENTANIA',apagao:'APAGÃO'})[Host.event.kind]+
      ' '+Math.ceil(Host.event.t)+'s';
    ctx.fillRect(16,66,ctx.measureText(et).width+22,30);
    ctx.fillStyle='#42DDB0';ctx.fillText(et,27,88);}
}
function drawIntro(){
  const ctx=actx,m=Host.mode;
  ctx.fillStyle='rgba(18,3,31,.62)';ctx.fillRect(0,0,W,H);
  const p=1-Math.max(0,Host.introT-2.9)/.5; // entrada do cartão
  const scale=.8+.2*clamp(p,0,1);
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
  ctx.fillStyle='#100E24';ctx.fillRect(-428,-cardH/2+12,872,cardH);
  ctx.fillStyle='#262154';ctx.fillRect(-440,-cardH/2,872,cardH);
  ctx.strokeStyle='#FF4F85';ctx.lineWidth=6;ctx.strokeRect(-440,-cardH/2,872,cardH);
  ctx.textAlign='center';
  let y=-cardH/2+52;
  ctx.font='800 20px Nunito';ctx.fillStyle='#42DDB0';
  ctx.fillText('JOGO '+(Host.qi+1)+' DE '+Host.queue.length,0,y);y+=62;
  let nameFs=58;ctx.font='600 '+nameFs+'px Fredoka';
  while(ctx.measureText(m.name).width>796&&nameFs>30){nameFs-=4;
    ctx.font='600 '+nameFs+'px Fredoka';}
  ctx.fillStyle='#100E24';ctx.fillText(m.name,4,y+4);
  ctx.fillStyle='#FFCA45';ctx.fillText(m.name,0,y);y+=52;
  ctx.font='800 '+descFs+'px Nunito';ctx.fillStyle='#FFFFFF';
  linhas.forEach(line=>{ctx.fillText(line,0,y);y+=descFs+9;});
  y+=8;
  ctx.font='800 25px Nunito';ctx.fillStyle='#42DDB0';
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
    ctx.fillStyle='#FFFFFF';ctx.fillText(label,rx,y);
  });
  y+=78;
  const n=Math.ceil(Host.introT);
  if(Host.introT>3.05){ctx.font='600 26px Fredoka';ctx.fillStyle='#FF9F45';
    ctx.fillText('PREPAREM-SE…',0,y);}
  else{const frac=Host.introT-Math.floor(Host.introT);
    const pop=1+.55*Math.max(0,frac-.72)/.28;
    ctx.save();ctx.translate(0,y-30);ctx.scale(pop,pop);
    ctx.font='700 72px Fredoka';ctx.fillStyle='#100E24';ctx.fillText(n+'',5,24);
    ctx.fillStyle='#FFCA45';ctx.fillText(n+'',0,19);ctx.restore();}
  ctx.restore();
}
function drawBanner(){
  // faixa no topo (abaixo do HUD), nunca sobre o centro da arena
  const ctx=actx,b=Host.banner,dur=CONFIG.legibilidade.bannerSeg;
  const p=clamp(b.t/.18,0,1),slide=(1-p)*(1-p)*-46;
  ctx.save();ctx.translate(0,slide);
  ctx.globalAlpha=b.t>dur-.35?clamp((dur-b.t)/.35,0,1):1;
  ctx.textAlign='center';ctx.font='600 34px Fredoka';
  const tw=Math.max(ctx.measureText(b.txt).width,
    b.sub?ctx.measureText(b.sub).width*.72:0)+56;
  const bw=Math.min(W-120,Math.max(340,tw)),bx=W/2-bw/2,
    by=(Host.mode&&Host.mode.id==='cores')?H-96:66,bh=b.sub?74:52;
  ctx.fillStyle='rgba(16,14,36,.88)';
  ctx.beginPath();ctx.roundRect(bx,by,bw,bh,16);ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle=b.col;ctx.stroke();
  ctx.fillStyle=b.col;ctx.fillText(b.txt,W/2,by+38);
  if(b.sub){ctx.font='700 21px Nunito';ctx.fillStyle='#FFFFFF';
    ctx.fillText(b.sub,W/2,by+64);}
  ctx.restore();ctx.globalAlpha=1;
}

/* ================= BOOT ================= */
buildPick();
(function(){
  const q=new URLSearchParams(location.search);
  const sala=q.get('sala');
  if(sala)openJoin(sala.toUpperCase());
  else show('scr-menu');
})();

