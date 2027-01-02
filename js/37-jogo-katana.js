'use strict';
/* ================= BATALHA DE KATANAS =================
   Luta de arena: katana na mão, botão corta na direção do joystick.
   Power-ups caem no dojô: bomba pra arremessar, shuriken, katana
   flamejante, escudo, velocidade e cura. Quem zera os corações cai
   e volta; vence quem fizer mais KOs. */
MODES.push(
{ id:'katana',name:'BATALHA DE KATANAS',time:90,noExtras:true,
  controls:'🕹️ Anda e mira • 🔘 corta / usa o power-up',
  objective:'Corte, exploda e faça mais KOs que todo mundo!',
  desc:'Batalha de katanas no dojô! O botão corta na direção do '+
    'joystick e o 3º golpe vira giro. Pegue power-ups no chão: '+
    'bomba, shuriken, katana flamejante, escudo, velocidade e cura.',
  ITENS:{bomba:{emoji:'💣',nome:'BOMBA!'},
    shuriken:{emoji:'🌀',nome:'SHURIKEN ×3!'},
    flame:{emoji:'🔥',nome:'KATANA FLAMEJANTE!'},
    escudo:{emoji:'🛡️',nome:'ESCUDO!'},
    vel:{emoji:'👟',nome:'VELOCIDADE!'},
    cura:{emoji:'❤️',nome:'+2 CORAÇÕES!'}},
  init(){this.ms={phase:1,itens:[],bombas:[],tiros:[],cortes:[],
      ondas:[],itemT:3.2,petalas:[]};
    for(let i=0;i<26;i++)this.ms.petalas.push(
      {x:rand(0,W),y:rand(0,H),v:rand(22,52),f:rand(0,7),s:rand(5,10)});
    const list=participants();
    spawnCorners(330,150);
    list.forEach(e=>{e.ktHp=6;e.ktKos=0;e.ktMortes=0;e.ktItem=null;
      e.ktShuriken=0;e.ktFlameT=0;e.ktEscudo=false;e.ktVelT=0;
      e.ktCombo=0;e.ktComboT=0;e.ktSwingT=0;e.ktRespawnT=0;
      e.ktAng=e.face>0?0:Math.PI;e.speedMul=1;
      e.invuln=1.2;e.spawnShieldT=1.2;});
    this.soltarItem();this.soltarItem();},
  soltarItem(){const ms=this.ms;
    const tipos=['bomba','bomba','shuriken','flame','escudo','vel','cura'];
    ms.itens.push({tipo:pick(tipos),x:rand(360,W-360),y:rand(205,H-185),
      t:0});},
  dano(vitima,atacante,quanto,ang,empurrao){const ms=this.ms;
    if(!vitima.alive||vitima.ghost||vitima.invuln>0||vitima.ktRespawnT>0)
      return false;
    if(vitima.ktEscudo){vitima.ktEscudo=false;vitima.invuln=.8;
      burst(vitima.x,vitima.y,'#7dd3fc',22,380);
      floater(vitima.x,vitima.y-62,'ESCUDO QUEBROU! 🛡️','#7dd3fc');
      Sound.ricochet();return true;}
    vitima.ktHp-=quanto;vitima.invuln=.55;
    vitima.stun=Math.max(vitima.stun,.28);vitima.squash=.42;
    vitima.vx+=Math.cos(ang)*empurrao;vitima.vy+=Math.sin(ang)*empurrao;
    burst(vitima.x,vitima.y,'#FFFFFF',16,380);
    burst(vitima.x,vitima.y,'#FF5964',10,300);
    floater(vitima.x,vitima.y-62,'-'+quanto+' ❤️','#ff8fa3');
    if(!vitima.isHost)sendTo(vitima.id,{k:'vib',ms:130});
    if(vitima.ktHp<=0){vitima.ktMortes++;vitima.ktRespawnT=2.2;
      vitima.ktItem=null;vitima.ktShuriken=0;vitima.ktFlameT=0;
      if(atacante&&atacante!==vitima){atacante.ktKos++;
        floater(atacante.x,atacante.y-70,'KO! ⚔️','#FFCA45');}
      announce('💥 KO! '+vitima.name.toUpperCase()+' CAIU!',
        atacante?atacante.name+' fez o KO!':'', '#FF5964');
      Sound.explosion();Sound.cheer();
      Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+5);
      ms.ondas.push({x:vitima.x,y:vitima.y,t:0,col:'#FFCA45'});
      for(let i=0;i<4;i++)burst(vitima.x,vitima.y,
        pick(['#FFCA45','#FF5964','#FFFFFF','#ff9f45']),26,520);}
    else Sound.thump(.5);
    return true;},
  onDash(e){const ms=this.ms;
    if(e.ktRespawnT>0)return true;
    const mag=Math.hypot(e.input.x,e.input.y);
    const ang=mag>.18?Math.atan2(e.input.y,e.input.x):e.ktAng;
    e.ktAng=ang;
    /* power-up na mão tem prioridade */
    if(e.ktItem==='bomba'){e.ktItem=null;e.dashCd=.5;e.ktSwingT=.3;
      const tx=clamp(e.x+Math.cos(ang)*320,90,W-90);
      const ty=clamp(e.y+Math.sin(ang)*320,120,H-90);
      ms.bombas.push({x:e.x,y:e.y,z:30,sx:e.x,sy:e.y,tx,ty,t:0,
        voo:.62,pavio:-1,dono:e});
      floater(e.x,e.y-62,'BOMBA! 💣','#FFCA45');Sound.dash();
      return true;}
    if(e.ktShuriken>0){e.ktShuriken--;e.dashCd=.34;e.ktSwingT=.25;
      ms.tiros.push({x:e.x+Math.cos(ang)*34,y:e.y+Math.sin(ang)*34,
        vx:Math.cos(ang)*760,vy:Math.sin(ang)*760,rot:0,dono:e,t:0});
      Sound.dash();return true;}
    /* corte de katana */
    e.dashCd=CONFIG.dashCd.katana;e.ktSwingT=.26;
    e.vx+=Math.cos(ang)*215;e.vy+=Math.sin(ang)*215;
    e.squash=-.2;
    const giro=e.ktCombo>=2;
    ms.cortes.push({x:e.x,y:e.y,ang,t:0,giro,
      flame:e.ktFlameT>0,col:COLORS[e.avatar.color]||'#FF4F85'});
    Sound.scrape();
    let acertou=false;
    for(const o of aliveList()){if(o===e)continue;
      const d=dist(e.x,e.y,o.x,o.y);
      const aO=Math.atan2(o.y-e.y,o.x-e.x);
      let dif=Math.abs(aO-ang);while(dif>Math.PI)dif=Math.abs(dif-2*Math.PI);
      if(d<(giro?118:104)&&(giro||dif<1.05)){
        if(this.dano(o,e,e.ktFlameT>0?2:1,aO,giro?560:430))acertou=true;}}
    if(acertou){e.ktCombo=giro?0:e.ktCombo+1;e.ktComboT=1.6;
      Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+2);
      if(giro)floater(e.x,e.y-68,'GIRO! 🌀','#FFCA45');}
    else if(giro)e.ktCombo=0;
    return true;},
  explodir(b){const ms=this.ms;
    Sound.explosion();
    Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+6);
    ms.ondas.push({x:b.x,y:b.y,t:0,col:'#ff9f45'});
    ms.ondas.push({x:b.x,y:b.y,t:-.12,col:'#FF5964'});
    for(let i=0;i<5;i++)burst(b.x,b.y,
      pick(['#FFCA45','#ff9f45','#FF5964','#5b5b6e']),30,560);
    for(const o of aliveList()){
      const d=dist(b.x,b.y,o.x,o.y);
      if(d<132)this.dano(o,b.dono,2,
        Math.atan2(o.y-b.y,o.x-b.x),640*(1-d/220));}},
  update(dt){const ms=this.ms;
    phaseCheck(ms,Host.elapsed>38?'Power-ups caindo mais rápido!':
      'Mais power-ups no dojô!');
    for(const e of participants())if(e.isBot&&e.alive&&!e.ghost)
      this.botThink(e,dt);
    stepPhysics(dt,{bounds:'rect',speed:358,magCurve:.45,slideWalls:true});
    /* a luta é dentro do círculo do dojô */
    for(const e of aliveList()){
      const dx=(e.x-W/2)/478,dy=(e.y-(H/2+12))/302;
      const q=dx*dx+dy*dy;
      if(q>1){const k=1/Math.sqrt(q);
        e.x=W/2+dx*k*478;e.y=H/2+12+dy*k*302;}}
    for(const e of participants()){
      e.ktSwingT=Math.max(0,(e.ktSwingT||0)-dt);
      e.ktFlameT=Math.max(0,(e.ktFlameT||0)-dt);
      e.ktVelT=Math.max(0,(e.ktVelT||0)-dt);
      e.ktComboT-=dt;if(e.ktComboT<=0)e.ktCombo=0;
      e.speedMul=e.ktVelT>0?1.32:1;
      const mag=Math.hypot(e.input.x,e.input.y);
      if(mag>.25)e.ktAng=Math.atan2(e.input.y,e.input.x);
      if(e.ktFlameT>0&&Math.random()<dt*16)
        burst(e.x+rand(-24,24),e.y+rand(-10,18),'#ff9f45',2,110);
      if(e.ktRespawnT>0){e.ktRespawnT-=dt;
        if(e.ktRespawnT<=0){const c=pick(
            [{x:330,y:230},{x:W-330,y:230},{x:330,y:H-215},{x:W-330,y:H-215}]);
          e.x=c.x;e.y=c.y;e.vx=e.vy=0;e.ktHp=6;
          e.invuln=1.6;e.spawnShieldT=1.6;
          burst(e.x,e.y,'#FFFFFF',20,360);
          floater(e.x,e.y-62,'VOLTOU! ⚔️','#42DDB0');}}}
    /* power-ups no chão */
    ms.itemT-=dt;
    if(ms.itemT<=0&&ms.itens.length<3){
      ms.itemT=ms.phase>=3?4.2:ms.phase>=2?5.4:6.8;this.soltarItem();}
    for(const it of ms.itens)it.t+=dt;
    ms.itens=ms.itens.filter(it=>{
      for(const e of aliveList()){
        if(e.ktRespawnT>0)continue;
        if(dist(e.x,e.y,it.x,it.y)<46){
          const info=this.ITENS[it.tipo];
          if(it.tipo==='bomba')e.ktItem='bomba';
          else if(it.tipo==='shuriken')e.ktShuriken+=3;
          else if(it.tipo==='flame')e.ktFlameT=12;
          else if(it.tipo==='escudo')e.ktEscudo=true;
          else if(it.tipo==='vel')e.ktVelT=8;
          else if(it.tipo==='cura')e.ktHp=Math.min(6,e.ktHp+2);
          floater(e.x,e.y-64,info.emoji+' '+info.nome,'#FFCA45');
          burst(it.x,it.y,'#FFCA45',18,340);Sound.coin();
          e.squash=-.25;return false;}}
      return it.t<16;});
    /* bombas arremessadas */
    for(const b of ms.bombas){
      if(b.pavio<0){b.t+=dt;const k=Math.min(1,b.t/b.voo);
        b.x=lerp(b.sx,b.tx,k);b.y=lerp(b.sy,b.ty,k);
        b.z=Math.sin(k*Math.PI)*130+8;
        if(k>=1){b.pavio=.8;Sound.thump(.3);}}
      else{b.pavio-=dt;b.z=8;
        if(Math.random()<dt*22)burst(b.x,b.y-26,'#FFCA45',2,120);
        if(b.pavio<=0)b.morta=true;}}
    for(const b of ms.bombas)if(b.morta)this.explodir(b);
    ms.bombas=ms.bombas.filter(b=>!b.morta);
    /* shurikens */
    for(const s of ms.tiros){s.t+=dt;s.rot+=dt*22;
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      if(Math.random()<dt*30)burst(s.x,s.y,'#dbeafe',1,60);
      for(const o of aliveList()){if(o===s.dono)continue;
        if(dist(s.x,s.y,o.x,o.y)<40){
          this.dano(o,s.dono,1,Math.atan2(s.vy,s.vx),380);
          s.morta=true;break;}}
      if(s.x<40||s.x>W-40||s.y<70||s.y>H-40||s.t>1.6)s.morta=true;}
    ms.tiros=ms.tiros.filter(s=>!s.morta);
    for(const c of ms.cortes)c.t+=dt;
    ms.cortes=ms.cortes.filter(c=>c.t<.3);
    for(const o of ms.ondas)o.t+=dt;
    ms.ondas=ms.ondas.filter(o=>o.t<.55);
    for(const p of ms.petalas){p.y+=p.v*dt;p.x+=Math.sin(Host.elapsed*1.4+p.f)*26*dt;
      if(p.y>H+14){p.y=-14;p.x=rand(0,W);}}
    participants().forEach(e=>e.metric=this.metric(e));},
  botThink(b,dt){const ms=this.ms,skill=b.botSkill||.85;
    if(b.ktRespawnT>0){b.input={x:0,y:0};return;}
    const rivais=aliveList().filter(e=>e!==b&&e.ktRespawnT<=0);
    if(!rivais.length){b.input={x:0,y:0};return;}
    const alvo=rivais.sort((p,q)=>
      dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
    const dAlvo=dist(b.x,b.y,alvo.x,alvo.y);
    /* usa power-up na hora certa */
    if(b.dashCd<=0){
      if(b.ktItem==='bomba'&&dAlvo>170&&dAlvo<420&&
         Math.random()<dt*7*skill){
        b.input={x:(alvo.x-b.x)/(dAlvo||1),y:(alvo.y-b.y)/(dAlvo||1)};
        tryDash(b);return;}
      if(b.ktShuriken>0&&dAlvo>150&&dAlvo<520&&
         Math.random()<dt*6*skill){
        b.input={x:(alvo.x-b.x)/(dAlvo||1),y:(alvo.y-b.y)/(dAlvo||1)};
        tryDash(b);return;}
      if(dAlvo<94&&Math.random()<dt*16*skill){
        b.input={x:(alvo.x-b.x)/(dAlvo||1),y:(alvo.y-b.y)/(dAlvo||1)};
        tryDash(b);return;}}
    /* objetivo: cura se machucado, item se perto, senão o rival */
    let tx=alvo.x,ty=alvo.y;
    const itemPerto=ms.itens
      .filter(it=>b.ktHp<=2?it.tipo==='cura':true)
      .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
    if(itemPerto&&(b.ktHp<=2||dist(b.x,b.y,itemPerto.x,itemPerto.y)<230)){
      tx=itemPerto.x;ty=itemPerto.y;
    }else{ /* orbita o rival pra não ficar parado apanhando */
      const orb=Math.sin(Host.elapsed*2.2+b.phase)*54;
      const a=Math.atan2(b.y-alvo.y,b.x-alvo.x);
      tx=alvo.x+Math.cos(a)*72-Math.sin(a)*orb;
      ty=alvo.y+Math.sin(a)*72+Math.cos(a)*orb;
      if(b.ktHp<=2&&alvo.ktHp>b.ktHp){tx=b.x+(b.x-alvo.x);
        ty=b.y+(b.y-alvo.y);}}
    const dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy);
    b.input=d>18?{x:dx/(d||1),y:dy/(d||1)}:{x:0,y:0};},
  metric(e){return (e.ktKos||0)*30-(e.ktMortes||0)*6+(e.ktHp||0);},
  detail(e){return (e.ktKos||0)+' KO(s) • '+(e.ktMortes||0)+' queda(s)';},
  padSub(e){if(e.ghost)return 'fantasma • jogue tomates!';
    if(e.ktRespawnT>0)return '💥 caiu! voltando…';
    const item=e.ktItem==='bomba'?'💣 BOMBA no botão!':
      e.ktShuriken>0?'🌀 shuriken ×'+e.ktShuriken+' no botão!':
      '⚔️ botão = CORTAR!';
    return '❤️'.repeat(Math.max(0,e.ktHp))+' • '+item;},
  draw(){drawScene('katana');const ms=this.ms;
    /* power-ups esperando no chão */
    for(const it of ms.itens){
      const bob=Math.sin(Host.elapsed*5+it.x)*5;
      actx.beginPath();actx.arc(it.x,it.y,34+Math.sin(Host.elapsed*6)*4,0,7);
      actx.fillStyle='rgba(255,202,69,.28)';actx.fill();
      actx.lineWidth=3.5;actx.strokeStyle='#FFCA45';actx.stroke();
      const spr=it.tipo==='bomba'?'cenas/katana/objetos/bomba.png':
        it.tipo==='shuriken'?'cenas/katana/objetos/shuriken.png':null;
      if(!spr||!drawAssetObj(spr,it.x,it.y+bob,52,52)){
        actx.font='40px "Fredoka"';actx.textAlign='center';
        actx.fillText(this.ITENS[it.tipo].emoji,it.x,it.y+14+bob);}}
    /* bombas no chão piscando */
    for(const b of ms.bombas){
      actx.beginPath();actx.ellipse(b.x,b.y+8,20,8,0,0,7);
      actx.fillStyle='rgba(0,0,0,.3)';actx.fill();
      if(b.pavio>=0){actx.beginPath();
        actx.arc(b.x,b.y,132*(1-b.pavio/.8)+16,0,7);
        actx.lineWidth=4;actx.strokeStyle='rgba(255,89,100,.75)';
        actx.stroke();}
      if(!drawAssetObj('cenas/katana/objetos/bomba.png',b.x,b.y-b.z,46,46)){
        actx.font='38px "Fredoka"';actx.textAlign='center';
        actx.fillText('💣',b.x,b.y-b.z+13);}}
    /* katana na mão + escudo + corações */
    for(const e of aliveList()){
      if(e.ktRespawnT>0)continue;
      if(e.ktEscudo){actx.beginPath();actx.arc(e.x,e.y-4,46,0,7);
        actx.fillStyle='rgba(125,211,252,.22)';actx.fill();
        actx.lineWidth=3.5;actx.strokeStyle='#7dd3fc';actx.stroke();}
      const swing=e.ktSwingT>0?(0.26-e.ktSwingT)/0.26:0;
      const ang=e.ktAng+(e.ktSwingT>0?lerp(-1.5,1.5,swing):.55);
      actx.save();actx.translate(e.x,e.y-4);actx.rotate(ang);
      if(e.ktFlameT>0){actx.beginPath();actx.arc(58,0,34,0,7);
        actx.fillStyle='rgba(255,122,26,.4)';actx.fill();}
      const img=assetImg('cenas/katana/objetos/katana.png');
      if(img){actx.translate(52,0);actx.rotate(Math.PI/2);
        actx.drawImage(img,-13,-58,26,92);}
      else{actx.lineWidth=7;actx.strokeStyle='#e2e8f0';actx.lineCap='round';
        actx.beginPath();actx.moveTo(28,0);actx.lineTo(88,0);actx.stroke();}
      actx.restore();
      actx.font='17px "Fredoka"';actx.textAlign='center';
      actx.fillText('❤️'.repeat(Math.max(0,e.ktHp)),e.x,e.y-56);}},
  drawTop(){const ms=this.ms;
    /* arcos do corte */
    for(const c of ms.cortes){const k=c.t/.3;
      actx.save();actx.translate(c.x,c.y-4);actx.rotate(c.ang);
      actx.beginPath();
      if(c.giro)actx.arc(0,0,92,-Math.PI,Math.PI);
      else actx.arc(0,0,86,-1.15+k*2.3,-.25+k*2.3);
      actx.lineWidth=17*(1-k)+4;actx.lineCap='round';
      actx.strokeStyle=c.flame?'rgba(255,140,26,'+(.9*(1-k))+')':
        'rgba(255,255,255,'+(.92*(1-k))+')';
      actx.stroke();
      actx.beginPath();
      if(c.giro)actx.arc(0,0,92,-Math.PI,Math.PI);
      else actx.arc(0,0,86,-1.15+k*2.3,-.25+k*2.3);
      actx.lineWidth=5;actx.strokeStyle=c.col;actx.globalAlpha=.75*(1-k);
      actx.stroke();actx.globalAlpha=1;
      actx.restore();}
    /* ondas de choque */
    for(const o of ms.ondas){if(o.t<0)continue;const k=o.t/.55;
      actx.beginPath();actx.arc(o.x,o.y,24+k*150,0,7);
      actx.lineWidth=10*(1-k)+2;actx.strokeStyle=o.col;
      actx.globalAlpha=.8*(1-k);actx.stroke();actx.globalAlpha=1;}
    /* shurikens voando */
    for(const s of ms.tiros){
      if(!drawAssetObj('cenas/katana/objetos/shuriken.png',s.x,s.y,40,40,s.rot)){
        actx.font='34px "Fredoka"';actx.textAlign='center';
        actx.fillText('🌀',s.x,s.y+12);}}
    /* pétalas de sakura caindo */
    actx.fillStyle='rgba(255,183,213,.85)';
    for(const p of ms.petalas){
      actx.save();actx.translate(p.x,p.y);
      actx.rotate(Host.elapsed*2+p.f);
      actx.beginPath();actx.ellipse(0,0,p.s,p.s*.55,0,0,7);actx.fill();
      actx.restore();}}
});
