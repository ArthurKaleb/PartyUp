'use strict';
/* ================= CAÇA AO TESOURO (pirata) =================
   Um tesouro está enterrado em algum lugar da ilha — ninguém sabe
   onde. O botão cava: a dica diz se está FRIO, MORNO, QUENTE ou
   FERVENDO. Quem acha pega o baú e corre pro próprio navio; os
   outros podem dar ombrada pra derrubar o baú e roubar. Entregou,
   outro tesouro é enterrado. */
MODES.push(
{ id:'pirata',name:'CAÇA AO TESOURO',time:90,noExtras:true,
  controls:'🕹️ Anda • 🔘 cava (perto do rival: ombrada!)',
  objective:'Cave seguindo a dica, ache o baú e leve pro seu navio!',
  desc:'Um tesouro está enterrado na ilha! Cave com o botão e siga '+
    'a dica: frio, morno, quente, fervendo. Achou o baú? Corre pro '+
    'seu navio — os outros podem te derrubar e roubar!',
  /* píeres dos 4 cantos do fundo.webp = onde cada navio ancora */
  NAVIOS:[{x:118,y:138},{x:W-118,y:138},{x:118,y:H-118},{x:W-118,y:H-118}],
  PALMEIRAS:[{x:430,y:252,r:34},{x:858,y:238,r:34},{x:640,y:470,r:38},
    {x:352,y:520,r:32},{x:936,y:512,r:32}],
  init(){this.ms={phase:1,holes:[],chest:null,carrier:null,tesouro:null,
      valor:3,entregas:0,respawnT:0,bestDig:null};
    participants().forEach((e,i)=>{e.piPts=0;e.piEntregas=0;e.piAchados=0;
      e.piNavio=this.NAVIOS[i%4];e.piDica='';e.piPlanT=0;e.piAlvo=null;
      e.speedMul=1;e.x=e.piNavio.x+(e.piNavio.x<W/2?86:-86);
      e.y=e.piNavio.y+(e.piNavio.y<H/2?64:-64);e.vx=e.vy=0;
      e.face=e.piNavio.x<W/2?1:-1;});
    this.enterrar(true);},
  enterrar(primeiro){const ms=this.ms;
    let x=W/2,y=H/2;
    for(let t=0;t<30;t++){x=rand(260,W-260);y=rand(195,H-175);
      const longeNavio=participants().every(e=>
        dist(x,y,e.piNavio.x,e.piNavio.y)>265);
      const longePalmeira=this.PALMEIRAS.every(p=>dist(x,y,p.x,p.y)>95);
      if(longeNavio&&longePalmeira)break;}
    ms.tesouro={x,y};
    ms.valor=(ms.entregas>0&&(ms.entregas+1)%3===0)?5:3;
    ms.holes=[];ms.chest=null;ms.carrier=null;ms.bestDig=null;
    participants().forEach(e=>e.piDica='');
    if(!primeiro)announce('🏴‍☠️ NOVO TESOURO ENTERRADO!',
      ms.valor===5?'Esse é de gemas: vale 5!':'Vale '+ms.valor+' pontos!',
      '#FFCA45');},
  dica(d){return d<=150?['FERVENDO! 🔥','#ff5964',3]:
    d<=285?['QUENTE!','#ff9f45',2]:
    d<=520?['morno…','#ffd32a',1]:['frio 🥶','#7dd3fc',0];},
  onDash(e){const ms=this.ms;
    /* carregando: botão solta o baú (pra fugir mais leve) */
    if(ms.carrier===e){e.dashCd=.5;this.soltar(e,false);return true;}
    /* rival carregando por perto: ombrada pra roubar */
    const rival=ms.carrier;
    if(rival&&rival!==e&&dist(e.x,e.y,rival.x,rival.y)<112){
      e.dashCd=CONFIG.dashCd.ombrada;e.dashT=.2;
      const a=Math.atan2(rival.y-e.y,rival.x-e.x);
      e.vx+=Math.cos(a)*520;e.vy+=Math.sin(a)*520;
      e.squash=-.18;Sound.dash();return true;}
    if(!ms.tesouro){e.dashCd=.4;return true;}
    /* cavar! */
    e.dashCd=CONFIG.dashCd.pirata*(ms.phase>=3?.78:1);
    e.squash=.24;e.sqV=1.6;Sound.scrape();
    burst(e.x,e.y+16,'#b07a3f',12,220);
    burst(e.x,e.y+16,'#8a5a2b',8,170);
    const d=dist(e.x,e.y,ms.tesouro.x,ms.tesouro.y);
    ms.holes.push({x:e.x,y:e.y+14,col:COLORS[e.avatar.color]||'#FF4F85',t:0});
    if(ms.holes.length>46)ms.holes.shift();
    if(d<=58){ /* ACHOU! */
      ms.chest={x:ms.tesouro.x,y:ms.tesouro.y,grace:0};
      ms.tesouro=null;e.piAchados++;
      burst(ms.chest.x,ms.chest.y,'#FFCA45',34,420);
      burst(ms.chest.x,ms.chest.y,'#42DDB0',16,300);
      announce('💰 '+e.name.toUpperCase()+' ACHOU O TESOURO!',
        'Corre pro navio — os outros vão tentar roubar!','#FFCA45');
      Sound.gold();Sound.cheer();
      Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+3);
      this.pegar(e);
      return true;}
    const[txt,col,nivel]=this.dica(d);
    e.piDica=txt;
    if(!ms.bestDig||nivel>ms.bestDig.nivel||
       (nivel===ms.bestDig.nivel&&d<ms.bestDig.d))
      ms.bestDig={x:e.x,y:e.y,nivel,d};
    floater(e.x,e.y-58,txt,col);
    if(nivel>=2)Sound.beep(true);else Sound.tick();
    if(!e.isHost)sendTo(e.id,{k:'vib',ms:nivel>=2?90:35});
    return true;},
  pegar(e){const ms=this.ms;if(!ms.chest)return;
    ms.carrier=e;ms.chest.grace=0;
    e.speedMul=.92;e.invuln=1.25; /* escudo curto ao pegar */e.squash=-.2;
    floater(e.x,e.y-66,'PEGOU O BAÚ! 💰','#FFCA45');Sound.coin();},
  soltar(e,derrubado){const ms=this.ms;if(ms.carrier!==e)return;
    ms.carrier=null;e.speedMul=1;
    if(ms.chest){ms.chest.x=e.x;ms.chest.y=e.y+18;ms.chest.grace=.85;}
    if(derrubado){e.stun=Math.max(e.stun,.7);e.squash=.4;
      floater(e.x,e.y-62,'DERRUBOU O BAÚ!','#ff8fa3');Sound.crateSmash();
      if(!e.isHost)sendTo(e.id,{k:'vib',ms:170});}},
  onHit(victim,attacker){if(this.ms.carrier===victim&&victim.invuln<=0){
    this.soltar(victim,true);
    floater(attacker.x,attacker.y-62,'ROUBOU A CHANCE!','#42DDB0');}},
  update(dt){const ms=this.ms;
    phaseCheck(ms,Host.elapsed>38?'Cavar ficou mais rápido!':
      'Os tesouros de gemas valem 5!');
    for(const e of participants())if(e.isBot&&e.alive&&!e.ghost)
      this.botThink(e,dt);
    stepPhysics(dt,{bounds:'rect',speed:352,magCurve:.45,slideWalls:true});
    /* palmeiras são obstáculo de verdade */
    for(const e of aliveList())for(const p of this.PALMEIRAS){
      const d=dist(e.x,e.y,p.x,p.y),min=p.r+e.r-8;
      if(d<min&&d>0){const nx=(e.x-p.x)/d,ny=(e.y-p.y)/d;
        e.x=p.x+nx*min;e.y=p.y+ny*min;
        const dot=e.vx*nx+e.vy*ny;
        if(dot<0){e.vx-=dot*nx;e.vy-=dot*ny;}}}
    for(const h of ms.holes)h.t+=dt;
    if(ms.chest&&!ms.carrier){ms.chest.grace=Math.max(0,ms.chest.grace-dt);
      if(ms.chest.grace<=0)for(const e of aliveList())
        if(dist(e.x,e.y,ms.chest.x,ms.chest.y)<46){this.pegar(e);break;}}
    if(ms.carrier){const e=ms.carrier;
      ms.chest.x=e.x;ms.chest.y=e.y-52;
      if(Math.random()<dt*7)burst(e.x+rand(-16,16),e.y-58,'#FFCA45',2,90);
      if(dist(e.x,e.y,e.piNavio.x,e.piNavio.y)<92){
        e.piPts+=ms.valor;e.piEntregas++;ms.entregas++;
        e.speedMul=1;ms.carrier=null;ms.chest=null;
        announce('🏆 '+e.name.toUpperCase()+' ENTREGOU! +'+ms.valor,
          'Tesouro no navio!','#42DDB0');
        Sound.cash();Sound.cheer();
        for(let i=0;i<5;i++)burst(e.piNavio.x+rand(-50,50),
          e.piNavio.y+rand(-40,40),
          pick(['#FFCA45','#42DDB0','#FF4F85','#00C2FF']),22,400);
        ms.respawnT=1.25;}}
    if(ms.respawnT>0){ms.respawnT-=dt;
      if(ms.respawnT<=0)this.enterrar(false);}
    participants().forEach(e=>e.metric=this.metric(e));},
  botThink(b,dt){const ms=this.ms,skill=b.botSkill||.85;
    let tx=null,ty=null;
    if(ms.carrier===b){ /* corre pro navio desviando do rival mais perto */
      tx=b.piNavio.x;ty=b.piNavio.y;
      const rival=aliveList().filter(e=>e!==b)
        .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
      if(rival&&dist(b.x,b.y,rival.x,rival.y)<190){
        tx+=(b.x-rival.x)*.9;ty+=(b.y-rival.y)*.9;}
    }else if(ms.chest&&!ms.carrier){
      tx=ms.chest.x;ty=ms.chest.y;
    }else if(ms.carrier){ /* só o rival mais perto persegue */
      const cacadores=aliveList().filter(e=>e!==ms.carrier)
        .sort((p,q)=>dist(p.x,p.y,ms.carrier.x,ms.carrier.y)-
                     dist(q.x,q.y,ms.carrier.x,ms.carrier.y));
      if(cacadores[0]!==b){tx=W/2+(b.piNavio.x<W/2?-260:260);
        ty=H/2+(b.piNavio.y<H/2?-120:120);}
      else{tx=ms.carrier.x;ty=ms.carrier.y;}
      if(b.dashCd<=0&&dist(b.x,b.y,tx,ty)<104&&Math.random()<dt*9*skill){
        b.input={x:(tx-b.x)/104,y:(ty-b.y)/104};tryDash(b);return;}
    }else if(ms.tesouro){ /* caça: explora longe dos buracos, aperta
                             o cerco perto da melhor dica pública */
      b.piPlanT-=dt;
      if(b.piPlanT<=0||!b.piAlvo||
         dist(b.x,b.y,b.piAlvo.x,b.piAlvo.y)<30){
        b.piPlanT=2.6;
        let best=null,bs=-1e18;
        for(let i=0;i<16;i++){
          let px,py;
          if(ms.bestDig&&ms.bestDig.nivel>=2&&Math.random()<.55){
            const raio=ms.bestDig.nivel>=3?105:185;
            px=clamp(ms.bestDig.x+rand(-raio,raio),215,W-215);
            py=clamp(ms.bestDig.y+rand(-raio,raio),165,H-145);
          }else{px=rand(260,W-260);py=rand(195,H-175);}
          const longeBuraco=ms.holes.length?
            Math.min(...ms.holes.map(h=>dist(px,py,h.x,h.y))):320;
          const score=Math.min(longeBuraco,320)
            -dist(b.x,b.y,px,py)*.22+rand(0,60)*(1.15-skill);
          if(score>bs){bs=score;best={x:px,y:py};}}
        b.piAlvo=best;}
      tx=b.piAlvo.x;ty=b.piAlvo.y;
      const longeBuraco=!ms.holes.length||
        Math.min(...ms.holes.map(h=>dist(b.x,b.y,h.x,h.y)))>155;
      if(b.dashCd<=0&&(dist(b.x,b.y,tx,ty)<34||longeBuraco)){
        tryDash(b);b.piPlanT=0;return;}
    }
    if(tx==null){b.input={x:0,y:0};return;}
    const dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy);
    b.input=d>16?{x:dx/(d||1),y:dy/(d||1)}:{x:0,y:0};},
  metric(e){return (e.piPts||0)*20+(e.piAchados||0)*4;},
  detail(e){return (e.piEntregas||0)+' tesouro(s) entregue(s) • '+
    (e.piAchados||0)+' achado(s) • '+(e.piPts||0)+' pts';},
  padSub(e){if(e.ghost)return 'fantasma • jogue tomates!';
    if(this.ms.carrier===e)return '💰 LEVA PRO SEU NAVIO!';
    if(this.ms.chest)return '🏴‍☠️ Rouba o baú com ombrada!';
    return '🏴‍☠️ '+(e.piPts||0)+' pts'+
      (e.piDica?' • '+e.piDica:'')+' • botão = CAVAR!';},
  draw(){drawScene('pirata');const ms=this.ms;
    /* buracos cavados (memória da busca, na cor de quem cavou) */
    for(const h of ms.holes){
      actx.beginPath();actx.ellipse(h.x,h.y,25,14,0,0,7);
      actx.fillStyle='#6e4a22';actx.fill();
      actx.beginPath();actx.ellipse(h.x,h.y-2,18,10,0,0,7);
      actx.fillStyle='#4a2f14';actx.fill();
      actx.beginPath();actx.ellipse(h.x,h.y,25,14,0,0,7);
      actx.lineWidth=3.5;actx.strokeStyle=h.col;actx.stroke();}
    /* navios nos píeres, tingidos na cor do dono */
    participants().forEach(e=>{
      const n=e.piNavio,col=COLORS[e.avatar.color]||'#FF4F85';
      const meu=ms.carrier===e;
      actx.beginPath();actx.arc(n.x,n.y,meu?92+Math.sin(Host.elapsed*6)*6:84,0,7);
      actx.lineWidth=meu?7:4;
      actx.strokeStyle=meu?'#FFCA45':col;
      actx.globalAlpha=meu?1:.65;actx.stroke();actx.globalAlpha=1;
      const spr=tintedAsset('cenas/pirata/objetos/navio.png',col);
      actx.save();actx.translate(n.x,n.y);
      actx.rotate(Math.atan2(H/2-n.y,W/2-n.x)+Math.PI/2);
      actx.translate(0,Math.sin(Host.elapsed*1.8+e.phase)*3);
      if(spr)actx.drawImage(spr,-52,-66,104,133);
      else{actx.beginPath();actx.ellipse(0,0,40,62,0,0,7);
        actx.fillStyle=col;actx.fill();
        actx.lineWidth=5;actx.strokeStyle='#100E24';actx.stroke();}
      actx.restore();
      actx.font='800 19px Nunito';actx.textAlign='center';
      actx.fillStyle='#100E24';actx.fillText(e.name,n.x,n.y+104);
      actx.fillStyle='#FFFFFF';actx.fillText(e.name,n.x,n.y+101);});
    /* palmeiras-obstáculo */
    for(const p of this.PALMEIRAS){
      actx.beginPath();actx.ellipse(p.x+8,p.y+16,p.r,p.r*.4,0,0,7);
      actx.fillStyle='rgba(20,60,20,.28)';actx.fill();
      if(!drawAssetObj('cenas/pirata/objetos/palmeira.png',p.x,p.y-8,
          p.r*2.7,p.r*2.6)){
        actx.beginPath();actx.arc(p.x,p.y-8,p.r,0,7);
        actx.fillStyle='#2e9e4f';actx.fill();
        actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();}}
    /* baú solto no chão (o carregado vai sobre a cabeça, no drawTop) */
    if(ms.chest&&!ms.carrier){
      const pulso=1+Math.sin(Host.elapsed*6)*.07;
      actx.beginPath();actx.ellipse(ms.chest.x,ms.chest.y+22,34,12,0,0,7);
      actx.fillStyle='rgba(60,35,5,.35)';actx.fill();
      if(!drawAssetObj('cenas/pirata/objetos/bau.png',
          ms.chest.x,ms.chest.y-8,76*pulso,78*pulso)){
        actx.font='52px "Fredoka"';actx.textAlign='center';
        actx.fillText('💰',ms.chest.x,ms.chest.y+14);}}},
  drawTop(){const ms=this.ms;
    /* baú sobre a cabeça de quem carrega + seta pro navio dele */
    if(ms.carrier&&ms.chest){const e=ms.carrier;
      const bob=Math.sin(Host.elapsed*9)*3;
      if(!drawAssetObj('cenas/pirata/objetos/bau.png',
          e.x,e.y-58+bob,62,63)){
        actx.font='44px "Fredoka"';actx.textAlign='center';
        actx.fillText('💰',e.x,e.y-40+bob);}
      const a=Math.atan2(e.piNavio.y-e.y,e.piNavio.x-e.x);
      const ax=e.x+Math.cos(a)*76,ay=e.y+Math.sin(a)*76;
      actx.save();actx.translate(ax,ay);actx.rotate(a);
      actx.beginPath();actx.moveTo(17,0);actx.lineTo(-9,-12);actx.lineTo(-9,12);
      actx.closePath();actx.fillStyle='#FFCA45';actx.fill();
      actx.lineWidth=3.5;actx.strokeStyle='#100E24';actx.stroke();
      actx.restore();}}
});
