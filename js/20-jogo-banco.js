'use strict';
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
});
