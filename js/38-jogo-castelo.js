'use strict';
/* ================= REI DO CASTELO =================
   Jogo destaque: cada um tem um castelo com portão e coroa. Quebre
   o portão do rival na espada (ou na catapulta!), roube a coroa e
   leve pro seu castelo. Defenda o seu, use óleo fervendo, escada de
   cerco, bomba, escudo e cura. */
MODES.push(
{ id:'castelo',name:'REI DO CASTELO',time:105,noExtras:true,
  controls:'🕹️ Anda e mira • 🔘 espada / usa o item',
  objective:'Quebre o portão, roube a coroa e leve pro seu castelo!',
  desc:'Cada um tem um castelo com portão e coroa. Quebre o portão '+
    'do rival na espada ou na catapulta, roube a coroa e corra pro '+
    'seu castelo. Óleo fervendo, escada de cerco e bomba ajudam!',
  CASTELOS:[{x:152,y:172},{x:W-152,y:172},{x:152,y:H-152},{x:W-152,y:H-152}],
  ITENS:{catapulta:{emoji:'🏹',nome:'CATAPULTA!'},
    oleo:{emoji:'🛢️',nome:'ÓLEO FERVENDO!'},
    escada:{emoji:'🪜',nome:'ESCADA DE CERCO!'},
    bomba:{emoji:'💣',nome:'BOMBA!'},
    escudo:{emoji:'🛡️',nome:'ESCUDO!'},
    cura:{emoji:'❤️',nome:'+2 CORAÇÕES!'}},
  init(){this.ms={phase:1,itens:[],pedras:[],bombas:[],pocas:[],
      cortes:[],ondas:[],itemT:3.5};
    const list=participants();
    list.forEach((e,i)=>{const c=this.CASTELOS[i%4];
      e.csCastelo={x:c.x,y:c.y,portao:24,coroa:true,dono:e,
        gx:c.x+(c.x<W/2?86:-86),gy:c.y+(c.y<H/2?58:-58)};
      e.csHp=5;e.csCoroas=0;e.csKos=0;e.csItem=null;e.csEscudo=false;
      e.csSwingT=0;e.csRespawnT=0;e.csCarregando=null;e.csOleoT=0;
      e.csAng=c.x<W/2?0:Math.PI;e.speedMul=1;
      e.x=c.x+(c.x<W/2?120:-120);e.y=c.y+(c.y<H/2?86:-86);
      e.vx=e.vy=0;e.face=c.x<W/2?1:-1;
      e.invuln=1;e.spawnShieldT=1;});
    this.soltarItem();this.soltarItem();},
  soltarItem(){const tipos=['catapulta','oleo','escada','bomba','escudo','cura'];
    this.ms.itens.push({tipo:pick(tipos),
      x:W/2+rand(-190,190),y:H/2+rand(-130,130),t:0});},
  dano(vitima,atacante,quanto,ang,empurrao){
    if(!vitima.alive||vitima.ghost||vitima.invuln>0||vitima.csRespawnT>0)
      return false;
    if(vitima.csEscudo){vitima.csEscudo=false;vitima.invuln=.8;
      burst(vitima.x,vitima.y,'#7dd3fc',22,380);
      floater(vitima.x,vitima.y-62,'ESCUDO QUEBROU! 🛡️','#7dd3fc');
      Sound.ricochet();return true;}
    vitima.csHp-=quanto;vitima.invuln=.55;
    vitima.stun=Math.max(vitima.stun,.28);vitima.squash=.42;
    vitima.vx+=Math.cos(ang)*empurrao;vitima.vy+=Math.sin(ang)*empurrao;
    burst(vitima.x,vitima.y,'#FFFFFF',14,360);
    burst(vitima.x,vitima.y,'#FF5964',9,280);
    floater(vitima.x,vitima.y-62,'-'+quanto+' ❤️','#ff8fa3');
    if(!vitima.isHost)sendTo(vitima.id,{k:'vib',ms:130});
    if(vitima.csHp<=0){vitima.csRespawnT=2.2;
      if(vitima.csCarregando){vitima.csCarregando.coroa=true;
        floater(vitima.x,vitima.y-80,'A COROA VOLTOU! 👑','#FFCA45');
        vitima.csCarregando=null;}
      vitima.csItem=null;
      if(atacante&&atacante!==vitima)atacante.csKos++;
      announce('💥 '+vitima.name.toUpperCase()+' CAIU!',
        atacante?atacante.name+' defendeu o reino!':'','#FF5964');
      Sound.explosion();Sound.cheer();
      this.ms.ondas.push({x:vitima.x,y:vitima.y,t:0,col:'#FFCA45'});
      for(let i=0;i<4;i++)burst(vitima.x,vitima.y,
        pick(['#FFCA45','#FF5964','#FFFFFF']),24,500);}
    else Sound.thump(.5);
    return true;},
  baterPortao(castelo,atacante,quanto){const ms=this.ms;
    if(castelo.portao<=0)return;
    castelo.portao-=quanto;
    burst(castelo.gx,castelo.gy,'#c99a5e',16,340);
    burst(castelo.gx,castelo.gy,'#8a5a35',10,260);
    Sound.crateSmash();
    Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+2);
    if(castelo.portao<=0){castelo.portao=0;
      announce('🚪 PORTÃO QUEBRADO!',
        'O castelo de '+castelo.dono.name+' está aberto!','#ff9f45');
      Sound.explosion();
      ms.ondas.push({x:castelo.gx,y:castelo.gy,t:0,col:'#ff9f45'});
      for(let i=0;i<4;i++)burst(castelo.gx,castelo.gy,
        pick(['#c99a5e','#FFCA45','#8a5a35']),24,480);}
    else floater(castelo.gx,castelo.gy-54,
      'PORTÃO '+castelo.portao+' ❤️','#FFCA45');},
  onDash(e){const ms=this.ms;
    if(e.csRespawnT>0)return true;
    const mag=Math.hypot(e.input.x,e.input.y);
    const ang=mag>.18?Math.atan2(e.input.y,e.input.x):e.csAng;
    e.csAng=ang;
    if(e.csItem==='catapulta'){e.csItem=null;e.dashCd=.6;e.csSwingT=.3;
      const alvos=participants().filter(o=>o!==e&&o.csCastelo.portao>0)
        .sort((p,q)=>dist(e.x,e.y,p.csCastelo.gx,p.csCastelo.gy)-
                     dist(e.x,e.y,q.csCastelo.gx,q.csCastelo.gy));
      const alvo=alvos[0]?alvos[0].csCastelo:null;
      const tx=alvo?alvo.gx:clamp(e.x+Math.cos(ang)*330,90,W-90);
      const ty=alvo?alvo.gy:clamp(e.y+Math.sin(ang)*330,120,H-90);
      ms.pedras.push({x:e.x,y:e.y,z:24,sx:e.x,sy:e.y,tx,ty,t:0,voo:.85,
        dono:e,castelo:alvo});
      floater(e.x,e.y-62,'CATAPULTA! 🏹','#FFCA45');Sound.dash();
      return true;}
    if(e.csItem==='bomba'){e.csItem=null;e.dashCd=.5;e.csSwingT=.3;
      ms.bombas.push({x:e.x,y:e.y,z:28,sx:e.x,sy:e.y,
        tx:clamp(e.x+Math.cos(ang)*300,90,W-90),
        ty:clamp(e.y+Math.sin(ang)*300,120,H-90),
        t:0,voo:.6,pavio:-1,dono:e});
      floater(e.x,e.y-62,'BOMBA! 💣','#FFCA45');Sound.dash();
      return true;}
    if(e.csItem==='oleo'){e.csItem=null;e.dashCd=.5;
      ms.pocas.push({x:e.x,y:e.y,t:7,dono:e});
      floater(e.x,e.y-62,'ÓLEO FERVENDO! 🛢️','#ff9f45');Sound.splat();
      return true;}
    /* espada: rival ou portão */
    e.dashCd=CONFIG.dashCd.castelo;e.csSwingT=.26;
    e.vx+=Math.cos(ang)*190;e.vy+=Math.sin(ang)*190;e.squash=-.2;
    ms.cortes.push({x:e.x,y:e.y,ang,t:0,
      col:COLORS[e.avatar.color]||'#FF4F85'});
    Sound.scrape();
    for(const o of aliveList()){if(o===e)continue;
      const d=dist(e.x,e.y,o.x,o.y);
      const aO=Math.atan2(o.y-e.y,o.x-e.x);
      let dif=Math.abs(aO-ang);while(dif>Math.PI)dif=Math.abs(dif-2*Math.PI);
      if(d<102&&dif<1.05)this.dano(o,e,1,aO,430);}
    for(const o of participants()){if(o===e)continue;
      if(dist(e.x,e.y,o.csCastelo.gx,o.csCastelo.gy)<104)
        this.baterPortao(o.csCastelo,e,1);}
    return true;},
  explodir(b){const ms=this.ms;Sound.explosion();
    Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+6);
    ms.ondas.push({x:b.x,y:b.y,t:0,col:'#ff9f45'});
    for(let i=0;i<5;i++)burst(b.x,b.y,
      pick(['#FFCA45','#ff9f45','#FF5964','#5b5b6e']),28,540);
    for(const o of aliveList())
      if(dist(b.x,b.y,o.x,o.y)<126)
        this.dano(o,b.dono,2,Math.atan2(o.y-b.y,o.x-b.x),600);
    for(const o of participants())
      if(o!==b.dono&&dist(b.x,b.y,o.csCastelo.gx,o.csCastelo.gy)<126)
        this.baterPortao(o.csCastelo,b.dono,2);},
  update(dt){const ms=this.ms;
    phaseCheck(ms,Host.elapsed>38?'Itens caindo mais rápido!':
      'Mais itens no campo de batalha!');
    for(const e of participants())if(e.isBot&&e.alive&&!e.ghost)
      this.botThink(e,dt);
    stepPhysics(dt,{bounds:'rect',speed:352,magCurve:.45,slideWalls:true});
    for(const e of participants()){
      e.csSwingT=Math.max(0,(e.csSwingT||0)-dt);
      const mag=Math.hypot(e.input.x,e.input.y);
      if(mag>.25)e.csAng=Math.atan2(e.input.y,e.input.x);
      /* óleo fervendo no chão */
      let noOleo=false;
      for(const p of ms.pocas)if(p.dono!==e&&dist(e.x,e.y,p.x,p.y)<72)
        noOleo=true;
      e.speedMul=noOleo?.45:e.csCarregando?.9:1;
      if(noOleo){e.csOleoT+=dt;
        if(Math.random()<dt*10)burst(e.x,e.y+14,'#ff9f45',3,150);
        if(e.csOleoT>1.2){e.csOleoT=0;
          const dono=ms.pocas.find(p=>p.dono!==e&&
            dist(e.x,e.y,p.x,p.y)<72);
          this.dano(e,dono?dono.dono:null,1,0,60);}}
      else e.csOleoT=0;
      if(e.csRespawnT>0){e.csRespawnT-=dt;
        if(e.csRespawnT<=0){const c=e.csCastelo;
          e.x=c.x+(c.x<W/2?120:-120);e.y=c.y+(c.y<H/2?86:-86);
          e.vx=e.vy=0;e.csHp=5;e.invuln=1.6;e.spawnShieldT=1.6;
          burst(e.x,e.y,'#FFFFFF',18,340);
          floater(e.x,e.y-62,'VOLTOU! 🏰','#42DDB0');}
        continue;}
      /* muro do castelo rival barra quem não quebrou o portão */
      for(const o of participants()){if(o===e)continue;
        const c=o.csCastelo,d=dist(e.x,e.y,c.x,c.y);
        if(d<96&&c.portao>0){
          if(e.csItem==='escada'){e.csItem=null;
            floater(e.x,e.y-64,'PULOU O MURO! 🪜','#42DDB0');
            Sound.jump();burst(e.x,e.y,'#c99a5e',14,300);}
          else{const nx=(e.x-c.x)/(d||1),ny=(e.y-c.y)/(d||1);
            e.x=c.x+nx*96;e.y=c.y+ny*96;
            const dot=e.vx*nx+e.vy*ny;
            if(dot<0){e.vx-=dot*nx;e.vy-=dot*ny;}}}}
      /* roubar a coroa */
      if(!e.csCarregando)for(const o of participants()){
        if(o===e)continue;const c=o.csCastelo;
        if(c.coroa&&dist(e.x,e.y,c.x,c.y)<62){
          c.coroa=false;e.csCarregando=c;
          announce('👑 '+e.name.toUpperCase()+' ROUBOU A COROA!',
            'De '+o.name+'! Corre pro castelo!','#FFCA45');
          Sound.gold();Sound.cheer();
          burst(c.x,c.y,'#FFCA45',30,440);break;}}
      /* entregar no próprio castelo */
      if(e.csCarregando&&dist(e.x,e.y,e.csCastelo.x,e.csCastelo.y)<96){
        const vitima=e.csCarregando.dono;
        e.csCoroas++;e.csCarregando.coroa=true;
        e.csCarregando.portao=16;
        e.csCarregando=null;
        announce('🏆 '+e.name.toUpperCase()+' LEVOU A COROA! +3',
          'Coroa de '+vitima.name+' no castelo!','#42DDB0');
        Sound.cash();Sound.cheer();
        for(let i=0;i<5;i++)burst(e.csCastelo.x+rand(-60,60),
          e.csCastelo.y+rand(-50,50),
          pick(['#FFCA45','#42DDB0','#FF4F85']),22,420);}}
    /* itens */
    ms.itemT-=dt;
    if(ms.itemT<=0&&ms.itens.length<3){
      ms.itemT=ms.phase>=3?4.4:ms.phase>=2?5.6:7;this.soltarItem();}
    for(const it of ms.itens)it.t+=dt;
    ms.itens=ms.itens.filter(it=>{
      for(const e of aliveList()){
        if(e.csRespawnT>0)continue;
        if(dist(e.x,e.y,it.x,it.y)<46){
          if(it.tipo==='escudo')e.csEscudo=true;
          else if(it.tipo==='cura')e.csHp=Math.min(5,e.csHp+2);
          else e.csItem=it.tipo;
          floater(e.x,e.y-64,this.ITENS[it.tipo].emoji+' '+
            this.ITENS[it.tipo].nome,'#FFCA45');
          burst(it.x,it.y,'#FFCA45',18,340);Sound.coin();
          e.squash=-.25;return false;}}
      return it.t<16;});
    for(const p of ms.pocas)p.t-=dt;
    ms.pocas=ms.pocas.filter(p=>p.t>0);
    /* pedras da catapulta */
    for(const p of ms.pedras){p.t+=dt;const k=Math.min(1,p.t/p.voo);
      p.x=lerp(p.sx,p.tx,k);p.y=lerp(p.sy,p.ty,k);
      p.z=Math.sin(k*Math.PI)*210+10;
      if(k>=1&&!p.morta){p.morta=true;Sound.explosion();
        Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+5);
        ms.ondas.push({x:p.x,y:p.y,t:0,col:'#c99a5e'});
        for(let i=0;i<4;i++)burst(p.x,p.y,
          pick(['#c99a5e','#8a5a35','#FFCA45']),24,480);
        if(p.castelo)this.baterPortao(p.castelo,p.dono,3);
        for(const o of aliveList())
          if(dist(p.x,p.y,o.x,o.y)<92)
            this.dano(o,p.dono,2,Math.atan2(o.y-p.y,o.x-p.x),560);}}
    ms.pedras=ms.pedras.filter(p=>!p.morta);
    for(const b of ms.bombas){
      if(b.pavio<0){b.t+=dt;const k=Math.min(1,b.t/b.voo);
        b.x=lerp(b.sx,b.tx,k);b.y=lerp(b.sy,b.ty,k);
        b.z=Math.sin(k*Math.PI)*120+8;
        if(k>=1){b.pavio=.8;Sound.thump(.3);}}
      else{b.pavio-=dt;b.z=8;if(b.pavio<=0)b.morta=true;}}
    for(const b of ms.bombas)if(b.morta)this.explodir(b);
    ms.bombas=ms.bombas.filter(b=>!b.morta);
    for(const c of ms.cortes)c.t+=dt;
    ms.cortes=ms.cortes.filter(c=>c.t<.3);
    for(const o of ms.ondas)o.t+=dt;
    ms.ondas=ms.ondas.filter(o=>o.t<.55);
    participants().forEach(e=>e.metric=this.metric(e));},
  botThink(b,dt){const ms=this.ms,skill=b.botSkill||.85;
    if(b.csRespawnT>0){b.input={x:0,y:0};return;}
    let tx,ty;
    const ladrao=participants().find(o=>o!==b&&o.csCarregando===b.csCastelo);
    if(b.csCarregando){tx=b.csCastelo.x;ty=b.csCastelo.y;}
    else if(ladrao){tx=ladrao.x;ty=ladrao.y;
      if(b.dashCd<=0&&dist(b.x,b.y,tx,ty)<92&&Math.random()<dt*15*skill){
        b.input={x:(tx-b.x)/92,y:(ty-b.y)/92};tryDash(b);return;}}
    else{
      const alvos=participants().filter(o=>o!==b&&o.csCastelo.coroa)
        .sort((p,q)=>dist(b.x,b.y,p.csCastelo.x,p.csCastelo.y)-
                     dist(b.x,b.y,q.csCastelo.x,q.csCastelo.y));
      const alvo=alvos[0];
      const itemPerto=ms.itens
        .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
      if(b.csItem==='catapulta'&&b.dashCd<=0&&Math.random()<dt*6*skill){
        tryDash(b);return;}
      if(itemPerto&&dist(b.x,b.y,itemPerto.x,itemPerto.y)<240&&
         !b.csItem){tx=itemPerto.x;ty=itemPerto.y;}
      else if(alvo){const c=alvo.csCastelo;
        if(c.portao>0&&b.csItem!=='escada'){tx=c.gx;ty=c.gy;
          if(b.dashCd<=0&&dist(b.x,b.y,tx,ty)<96&&
             Math.random()<dt*15*skill){
            b.input={x:(tx-b.x)/96,y:(ty-b.y)/96};tryDash(b);return;}}
        else{tx=c.x;ty=c.y;}}
      else{tx=W/2;ty=H/2;}
      /* briga com rival colado */
      const rival=aliveList().filter(o=>o!==b&&o.csRespawnT<=0)
        .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
      if(rival&&dist(b.x,b.y,rival.x,rival.y)<88&&b.dashCd<=0&&
         Math.random()<dt*14*skill){
        b.input={x:(rival.x-b.x)/88,y:(rival.y-b.y)/88};
        tryDash(b);return;}
      if(b.csItem==='oleo'&&rival&&dist(b.x,b.y,rival.x,rival.y)<130&&
         b.dashCd<=0){tryDash(b);return;}
      if(b.csItem==='bomba'&&rival&&dist(b.x,b.y,rival.x,rival.y)>150&&
         dist(b.x,b.y,rival.x,rival.y)<380&&b.dashCd<=0&&
         Math.random()<dt*6*skill){
        b.input={x:(rival.x-b.x)/300,y:(rival.y-b.y)/300};
        tryDash(b);return;}}
    const dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy);
    b.input=d>18?{x:dx/(d||1),y:dy/(d||1)}:{x:0,y:0};},
  metric(e){return (e.csCoroas||0)*30+(e.csKos||0)*8+(e.csHp||0);},
  detail(e){return (e.csCoroas||0)+' coroa(s) • '+(e.csKos||0)+' KO(s)';},
  padSub(e){if(e.ghost)return 'fantasma • jogue tomates!';
    if(e.csRespawnT>0)return '💥 caiu! voltando…';
    if(e.csCarregando)return '👑 LEVA A COROA PRO SEU CASTELO!';
    const item=e.csItem?this.ITENS[e.csItem].emoji+' '+
      this.ITENS[e.csItem].nome:'⚔️ botão = ESPADA!';
    return '❤️'.repeat(Math.max(0,e.csHp))+' • 👑×'+e.csCoroas+' • '+item;},
  draw(){drawScene('castelo');const ms=this.ms;
    for(const p of ms.pocas){
      actx.beginPath();actx.ellipse(p.x,p.y,72,44,0,0,7);
      actx.fillStyle='rgba(255,110,20,.5)';actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#ff7a1a';actx.stroke();
      actx.font='30px "Fredoka"';actx.textAlign='center';
      actx.fillText('🔥',p.x,p.y+10);}
    /* castelos tingidos na cor do dono */
    participants().forEach(e=>{const c=e.csCastelo;
      const col=COLORS[e.avatar.color]||'#FF4F85';
      actx.beginPath();actx.arc(c.x,c.y,96,0,7);
      actx.lineWidth=4;actx.strokeStyle=col;actx.globalAlpha=.55;
      actx.stroke();actx.globalAlpha=1;
      const spr=tintedAsset('cenas/castelo/objetos/castelo.png',col);
      if(spr)actx.drawImage(spr,c.x-88,c.y-92,176,183);
      else{actx.beginPath();actx.arc(c.x,c.y,74,0,7);
        actx.fillStyle=col;actx.fill();
        actx.lineWidth=5;actx.strokeStyle='#100E24';actx.stroke();}
      /* portão com vida */
      actx.save();actx.translate(c.gx,c.gy);
      actx.fillStyle=c.portao>0?'#8a5a35':'rgba(60,40,20,.55)';
      actx.beginPath();actx.roundRect(-27,-21,54,42,8);actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();
      if(c.portao>0){actx.fillStyle='#3a2410';
        for(let i=-1;i<=1;i++)actx.fillRect(i*16-3,-21,6,42);}
      actx.restore();
      if(c.portao>0){actx.fillStyle='rgba(10,10,30,.6)';
        actx.beginPath();actx.roundRect(c.gx-34,c.gy-48,68,13,6);actx.fill();
        actx.fillStyle=c.portao>5?'#42DDB0':c.portao>2?'#FFCA45':'#FF5964';
        actx.beginPath();actx.roundRect(c.gx-31,c.gy-45,
          62*c.portao/24,7,4);actx.fill();}
      if(c.coroa){const bob=Math.sin(Host.elapsed*4+c.x)*4;
        if(!drawAssetObj('cenas/castelo/objetos/coroa.png',
            c.x,c.y-16+bob,54,55)){
          actx.font='42px "Fredoka"';actx.textAlign='center';
          actx.fillText('👑',c.x,c.y+bob);}}
      actx.font='800 19px Nunito';actx.textAlign='center';
      actx.fillStyle='#100E24';actx.fillText(e.name,c.x,c.y+118);
      actx.fillStyle='#FFFFFF';actx.fillText(e.name,c.x,c.y+115);});
    for(const it of ms.itens){
      const bob=Math.sin(Host.elapsed*5+it.x)*5;
      actx.beginPath();actx.arc(it.x,it.y,34+Math.sin(Host.elapsed*6)*4,0,7);
      actx.fillStyle='rgba(255,202,69,.28)';actx.fill();
      actx.lineWidth=3.5;actx.strokeStyle='#FFCA45';actx.stroke();
      if(it.tipo==='catapulta'&&
         drawAssetObj('cenas/castelo/objetos/catapulta.png',
           it.x,it.y+bob,58,58))continue;
      actx.font='40px "Fredoka"';actx.textAlign='center';
      actx.fillText(this.ITENS[it.tipo].emoji,it.x,it.y+14+bob);}
    for(const b of ms.bombas){
      actx.beginPath();actx.ellipse(b.x,b.y+8,20,8,0,0,7);
      actx.fillStyle='rgba(0,0,0,.3)';actx.fill();
      actx.font='38px "Fredoka"';actx.textAlign='center';
      actx.fillText('💣',b.x,b.y-b.z+13);}
    for(const e of aliveList()){
      if(e.csRespawnT>0)continue;
      if(e.csEscudo){actx.beginPath();actx.arc(e.x,e.y-4,46,0,7);
        actx.fillStyle='rgba(125,211,252,.22)';actx.fill();
        actx.lineWidth=3.5;actx.strokeStyle='#7dd3fc';actx.stroke();}
      const swing=e.csSwingT>0?(0.26-e.csSwingT)/0.26:0;
      const ang=e.csAng+(e.csSwingT>0?lerp(-1.5,1.5,swing):.55);
      actx.save();actx.translate(e.x,e.y-4);actx.rotate(ang);
      actx.lineWidth=8;actx.strokeStyle='#e2e8f0';actx.lineCap='round';
      actx.beginPath();actx.moveTo(28,0);actx.lineTo(84,0);actx.stroke();
      actx.lineWidth=6;actx.strokeStyle='#FFCA45';
      actx.beginPath();actx.moveTo(30,-11);actx.lineTo(30,11);actx.stroke();
      actx.restore();
      if(e.csCarregando){const bob=Math.sin(Host.elapsed*9)*3;
        if(!drawAssetObj('cenas/castelo/objetos/coroa.png',
            e.x,e.y-62+bob,48,49)){
          actx.font='40px "Fredoka"';actx.textAlign='center';
          actx.fillText('👑',e.x,e.y-44+bob);}
        const a=Math.atan2(e.csCastelo.y-e.y,e.csCastelo.x-e.x);
        const ax=e.x+Math.cos(a)*74,ay=e.y+Math.sin(a)*74;
        actx.save();actx.translate(ax,ay);actx.rotate(a);
        actx.beginPath();actx.moveTo(17,0);actx.lineTo(-9,-12);
        actx.lineTo(-9,12);actx.closePath();
        actx.fillStyle='#FFCA45';actx.fill();
        actx.lineWidth=3.5;actx.strokeStyle='#100E24';actx.stroke();
        actx.restore();}
      actx.font='17px "Fredoka"';actx.textAlign='center';
      actx.fillText('❤️'.repeat(Math.max(0,e.csHp)),e.x,e.y-56);}},
  drawTop(){const ms=this.ms;
    for(const c of ms.cortes){const k=c.t/.3;
      actx.save();actx.translate(c.x,c.y-4);actx.rotate(c.ang);
      actx.beginPath();actx.arc(0,0,82,-1.15+k*2.3,-.25+k*2.3);
      actx.lineWidth=15*(1-k)+4;actx.lineCap='round';
      actx.strokeStyle='rgba(255,255,255,'+(.92*(1-k))+')';actx.stroke();
      actx.beginPath();actx.arc(0,0,82,-1.15+k*2.3,-.25+k*2.3);
      actx.lineWidth=5;actx.strokeStyle=c.col;actx.globalAlpha=.75*(1-k);
      actx.stroke();actx.globalAlpha=1;actx.restore();}
    for(const o of ms.ondas){const k=o.t/.55;
      actx.beginPath();actx.arc(o.x,o.y,24+k*150,0,7);
      actx.lineWidth=10*(1-k)+2;actx.strokeStyle=o.col;
      actx.globalAlpha=.8*(1-k);actx.stroke();actx.globalAlpha=1;}
    for(const p of ms.pedras){
      actx.beginPath();actx.ellipse(p.tx,p.ty,30,13,0,0,7);
      actx.lineWidth=4;actx.strokeStyle='rgba(255,89,100,.8)';actx.stroke();
      actx.beginPath();actx.arc(p.x,p.y-p.z,21,0,7);
      actx.fillStyle='#8d99ae';actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#100E24';actx.stroke();}}
});
