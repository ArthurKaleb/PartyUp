'use strict';
MODES.push(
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
});

