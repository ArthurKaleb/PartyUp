'use strict';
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

