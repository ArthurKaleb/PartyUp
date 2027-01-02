'use strict';
/* ================= GUERRA DOS PATOS =================
   Jogo destaque inspirado em Duck Game: arena de plataformas vista
   de lado, um tiro mata, armas espalhadas pelo cenário. Pegue,
   atire, jogue a arma vazia na cabeça do rival. Último pato vivo
   ganha o round; vence quem ganhar mais rounds. */
MODES.push(
{ id:'patos',name:'ARENA ARMADA',time:105,noExtras:true,
  controls:'🕹️ Anda, pula, agacha pra baixo • 🔘 pega e atira',
  objective:'Um tiro mata! Pegue armas e seja o último vivo!',
  desc:'Arena de plataformas estilo Duck Game: um tiro mata! Pegue '+
    'pistola, espingarda, metralhadora, granada, arco ou katana, '+
    'atire e jogue a arma vazia no rival. Último vivo ganha o round!',
  PLATS:[{x:36,y:H-58,w:W-72},{x:96,y:542,w:302},{x:W-398,y:542,w:302},
    {x:432,y:432,w:416},{x:140,y:322,w:268},{x:W-408,y:322,w:268},
    {x:492,y:216,w:296}],
  ARMAS:{pistola:{nome:'PISTOLA',emoji:'🔫',municao:6,cd:.3},
    espingarda:{nome:'ESPINGARDA',emoji:'💥',municao:2,cd:.85},
    metralha:{nome:'METRALHADORA',emoji:'🔥',municao:18,cd:.11},
    granada:{nome:'GRANADA',emoji:'💣',municao:1,cd:.5},
    arco:{nome:'ARCO',emoji:'🏹',municao:5,cd:.55},
    katana:{nome:'KATANA',emoji:'⚔️',municao:99,cd:.42},
    chamas:{nome:'LANÇA-CHAMAS',emoji:'🔥',municao:3,cd:.7},
    mina:{nome:'MINA',emoji:'🧨',municao:2,cd:.6},
    jetpack:{nome:'JETPACK',emoji:'🚀',municao:99,cd:.3}},
  init(){this.ms={phase:1,armas:[],balas:[],granadas:[],jogadas:[],minas:[],lavaY:H+40,
      penas:[],ondas:[],round:0,freeze:0,caixas:[],barris:[]};
    participants().forEach(e=>{e.ptWins=0;e.ptKos=0;e.ptArma=null;
      e.ptMunicao=0;e.ptVy=0;e.ptChao=false;e.ptCoyote=0;e.ptMorto=false;
      e.ptAng=0;e.speedMul=1;});
    this.novoRound();},
  novoRound(){const ms=this.ms;ms.round++;ms.freeze=0;
    ms.balas=[];ms.granadas=[];ms.jogadas=[];ms.armas=[];ms.minas=[];
    const spawns=[{x:190,y:470},{x:W-190,y:470},{x:270,y:250},
      {x:W-270,y:250}];
    participants().forEach((e,i)=>{const s=spawns[i%4];
      e.x=s.x;e.y=s.y;e.vx=e.vy=0;e.ptVy=0;e.ptMorto=false;
      e.ptArma=null;e.ptMunicao=0;e.alive=true;e.ghost=false;
      e.face=s.x<W/2?1:-1;e.ptAng=e.face>0?0:Math.PI;
      e.invuln=.8;e.spawnShieldT=.8;e.stun=0;});
    const tipos=['pistola','espingarda','metralha','granada','arco',
      'katana','chamas','mina','jetpack'];
    tipos.forEach((tipo,i)=>{const p=this.PLATS[1+(i%(this.PLATS.length-1))];
      ms.armas.push({tipo,x:p.x+40+((i*97)%Math.max(60,p.w-80)),
        y:p.y-16,t:rand(0,6)});});
    ms.caixas=[{x:300,y:H-58,hp:2},{x:W-300,y:H-58,hp:2},
      {x:W/2-190,y:432,hp:2},{x:W/2+190,y:432,hp:2}];
    ms.barris=[{x:520,y:H-58},{x:W-520,y:H-58}];
    announce('🔫 ROUND '+ms.round+'!','Um tiro mata. Boa sorte!',
      '#FFCA45');Sound.horn();},
  matar(vitima,atacante,causa){const ms=this.ms;
    if(vitima.ptMorto||vitima.invuln>0)return false;
    vitima.ptMorto=true;vitima.ghost=true;vitima.squash=.5;
    if(atacante&&atacante!==vitima){atacante.ptKos++;
      floater(atacante.x,atacante.y-64,'PEGUEI! 💥','#FFCA45');}
    for(let i=0;i<26;i++)ms.penas.push({x:vitima.x,y:vitima.y-10,
      vx:rand(-260,260),vy:rand(-360,-40),rot:rand(0,7),t:0,
      col:COLORS[vitima.avatar.color]||'#FFFFFF'});
    burst(vitima.x,vitima.y-10,'#FFFFFF',18,380);
    Sound.chicken();Sound.thump(.6);
    if(!vitima.isHost)sendTo(vitima.id,{k:'vib',ms:200});
    const vivos=participants().filter(e=>!e.ptMorto);
    if(vivos.length<=1&&ms.freeze<=0){
      const v=vivos[0];
      if(v){v.ptWins++;
        announce('🏆 '+v.name.toUpperCase()+' GANHOU O ROUND!',
          v.ptWins+' round(s) vencido(s)','#42DDB0');
        Sound.goal();Sound.cheer();
        for(let i=0;i<5;i++)burst(v.x+rand(-70,70),v.y-rand(0,90),
          pick(['#FFCA45','#42DDB0','#FF4F85','#00C2FF']),22,420);}
      else announce('💥 EMPATE NO ROUND!','Todo mundo caiu!','#ff9f45');
      ms.freeze=2.1;}
    return true;},
  atirar(e,ang){const ms=this.ms,arma=e.ptArma;
    const mx=e.x+Math.cos(ang)*36,my=e.y-14+Math.sin(ang)*36;
    burst(mx,my,'#FFCA45',7,260);
    Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+1.2);
    if(arma==='espingarda'){Sound.explosion();
      for(let i=0;i<6;i++){const a=ang+rand(-.17,.17);
        ms.balas.push({x:mx,y:my,vx:Math.cos(a)*1020,
          vy:Math.sin(a)*1020,dono:e,t:0});}
      e.vx-=Math.cos(ang)*260;}
    else if(arma==='arco'){Sound.dash();
      ms.balas.push({x:mx,y:my,vx:Math.cos(ang)*820,
        vy:Math.sin(ang)*820,dono:e,t:0,flecha:true});}
    else{Sound.shot();
      ms.balas.push({x:mx,y:my,
        vx:Math.cos(ang)*1080,vy:Math.sin(ang)*1080,dono:e,t:0});}},
  onDash(e){const ms=this.ms;
    if(e.ptMorto||ms.freeze>0)return true;
    const mag=Math.hypot(e.input.x,e.input.y);
    const ang=mag>.32?Math.atan2(e.input.y,e.input.x):
      (e.face>0?0:Math.PI);
    e.ptAng=ang;
    if(!e.ptArma){
      const perto=ms.armas
        .filter(a=>dist(e.x,e.y,a.x,a.y)<62)
        .sort((p,q)=>dist(e.x,e.y,p.x,p.y)-dist(e.x,e.y,q.x,q.y))[0];
      if(perto){ms.armas.splice(ms.armas.indexOf(perto),1);
        e.ptArma=perto.tipo;e.ptMunicao=this.ARMAS[perto.tipo].municao;
        e.dashCd=.22;e.squash=-.22;
        floater(e.x,e.y-64,this.ARMAS[perto.tipo].emoji+' '+
          this.ARMAS[perto.tipo].nome+'!','#FFCA45');
        Sound.coin();return true;}
      /* sem arma: bicada curta que empurra */
      e.dashCd=.4;e.vx+=Math.cos(ang)*300;Sound.chicken();
      for(const o of participants()){if(o===e||o.ptMorto)continue;
        if(dist(e.x,e.y,o.x,o.y)<58){
          o.vx+=Math.cos(ang)*520;o.ptVy=Math.min(o.ptVy,-260);
          floater(o.x,o.y-58,'EMPURRÃO!','#FFCA45');}}
      return true;}
    if(e.ptMunicao<=0){ /* joga a arma vazia: pode matar! */
      ms.jogadas.push({x:e.x,y:e.y-18,vx:Math.cos(ang)*760,
        vy:Math.sin(ang)*760-120,rot:0,tipo:e.ptArma,dono:e,t:0});
      floater(e.x,e.y-62,'JOGOU A ARMA!','#FFFFFF');
      e.ptArma=null;e.dashCd=.35;Sound.dash();return true;}
    e.dashCd=this.ARMAS[e.ptArma].cd;
    if(e.ptArma==='granada'){e.ptMunicao--;
      ms.granadas.push({x:e.x,y:e.y-20,vx:Math.cos(ang)*560,
        vy:Math.sin(ang)*560-240,pavio:1.15,dono:e});
      floater(e.x,e.y-62,'GRANADA! 💣','#FFCA45');Sound.dash();
      return true;}
    if(e.ptArma==='katana'){e.squash=-.2;Sound.scrape();
      ms.ondas.push({x:e.x,y:e.y-12,t:0,col:'#FFFFFF',ang});
      for(const o of participants()){if(o===e||o.ptMorto)continue;
        const d=dist(e.x,e.y,o.x,o.y);
        const aO=Math.atan2(o.y-e.y,o.x-e.x);
        let dif=Math.abs(aO-ang);
        while(dif>Math.PI)dif=Math.abs(dif-2*Math.PI);
        if(d<96&&dif<1.1)this.matar(o,e,'katana');}
      return true;}
    if(e.ptArma==='chamas'){e.ptMunicao--;Sound.explosion();
      for(let i=0;i<22;i++){const a=ang+rand(-.32,.32),d=rand(50,215);
        burst(e.x+Math.cos(a)*d,e.y-12+Math.sin(a)*d,
          pick(['#ff9f1a','#FF5964','#FFCA45']),5,200);}
      for(const o of participants()){if(o===e||o.ptMorto)continue;
        const d=dist(e.x,e.y,o.x,o.y);
        const aO=Math.atan2(o.y-e.y,o.x-e.x);
        let dif=Math.abs(aO-ang);
        while(dif>Math.PI)dif=Math.abs(dif-2*Math.PI);
        if(d<225&&dif<.42)this.matar(o,e,'fogo');}
      return true;}
    if(e.ptArma==='mina'){e.ptMunicao--;
      ms.minas.push({x:e.x,y:e.y+24,dono:e,armaT:.7});
      floater(e.x,e.y-62,'MINA PLANTADA! 🧨','#ff8fa3');Sound.thump(.3);
      if(e.ptMunicao<=0)e.ptArma=null;
      return true;}
    if(e.ptArma==='jetpack'){floater(e.x,e.y-62,'SEGURA PRA CIMA! 🚀','#7dd3fc');
      return true;}
    e.ptMunicao--;this.atirar(e,ang);
    if(e.ptMunicao<=0)floater(e.x,e.y-62,'SEM MUNIÇÃO! Joga ela!',
      '#ff8fa3');
    return true;},
  explodir(x,y,dono){const ms=this.ms;Sound.explosion();
    Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+6);
    ms.ondas.push({x,y,t:0,col:'#ff9f45'});
    for(let i=0;i<5;i++)burst(x,y,
      pick(['#FFCA45','#ff9f45','#FF5964','#5b5b6e']),28,540);
    for(const o of participants())
      if(!o.ptMorto&&dist(x,y,o.x,o.y)<118)this.matar(o,dono,'explosao');
    for(const c of ms.caixas)
      if(dist(x,y,c.x,c.y-22)<118)c.hp=0;
    ms.caixas=ms.caixas.filter(c=>c.hp>0);},
  update(dt){const ms=this.ms;
    phaseCheck(ms,Host.elapsed>38?'Rounds valendo o mesmo, só vai!':
      'Armas mais fortes no cenário!');
    if(ms.freeze>0){ms.freeze-=dt;
      if(ms.freeze<=0&&Host.t>2.5)this.novoRound();}
    for(const e of participants())if(e.isBot&&!e.ptMorto)
      this.botThink(e,dt);
    /* física de plataforma própria */
    for(const e of participants()){
      e.dashCd=Math.max(0,(e.dashCd||0)-dt);
      e.invuln=Math.max(0,(e.invuln||0)-dt);
      e.spawnShieldT=Math.max(0,(e.spawnShieldT||0)-dt);
      e.stun=Math.max(0,(e.stun||0)-dt);
      if(e.ptMorto)continue;
      e.ptAgachado=e.ptChao&&e.input.y>.55;
      if(e.ptAgachado&&e.ptChao&&e.y<H-90&&Math.random()<dt*3)
        e.ptCaiT=.28; /* desce da plataforma */
      e.ptCaiT=Math.max(0,(e.ptCaiT||0)-dt);
      const alvoVx=e.stun>0?0:e.input.x*(e.ptAgachado?120:348);
      e.vx=lerp(e.vx,alvoVx,Math.min(1,dt*(e.ptChao?14:7)));
      if(Math.abs(e.input.x)>.2)e.face=e.input.x>0?1:-1;
      e.ptCoyote=e.ptChao?.11:Math.max(0,e.ptCoyote-dt);
      if(e.ptArma==='jetpack'&&e.input.y<-.35&&e.stun<=0){
        e.ptVy=Math.max(-430,e.ptVy-2600*dt);e.ptChao=false;
        burst(e.x,e.y+30,pick(['#ff9f1a','#FFCA45']),3,180);}
      else if(e.input.y<-.52&&e.ptCoyote>0&&e.stun<=0){
        e.ptVy=-812;e.ptChao=false;e.ptCoyote=0;e.squash=-.28;
        Sound.jump();
        burst(e.x,e.y+24,'rgba(255,255,255,.8)',6,150);}
      e.ptVy=Math.min(980,e.ptVy+1680*dt);
      const yAntes=e.y;
      e.x=clamp(e.x+e.vx*dt,52,W-52);
      e.y+=e.ptVy*dt;
      e.ptChao=false;
      if(e.ptVy>=0)for(const p of this.PLATS){
        if(e.ptCaiT<=0&&e.x>p.x-16&&e.x<p.x+p.w+16&&yAntes+26<=p.y+8&&e.y+26>=p.y){
          e.y=p.y-26;e.ptVy=0;e.ptChao=true;break;}}
      if(e.y>H-84){e.y=H-84;e.ptVy=0;e.ptChao=true;}
      const mag=Math.hypot(e.input.x,e.input.y);
      if(mag>.32)e.ptAng=Math.atan2(e.input.y,e.input.x);
      else e.ptAng=e.face>0?0:Math.PI;}
    /* balas */
    for(const b of ms.balas){b.t+=dt;
      if(b.flecha)b.vy+=620*dt;
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      for(const c of ms.caixas)
        if(Math.abs(b.x-c.x)<27&&b.y>c.y-52&&b.y<c.y){
          c.hp--;b.morta=true;burst(b.x,b.y,'#c99a5e',10,280);
          if(c.hp<=0)burst(c.x,c.y-24,'#c99a5e',24,420);break;}
      if(b.morta)continue;
      for(const bar of ms.barris)
        if(Math.abs(b.x-bar.x)<24&&b.y>bar.y-54&&b.y<bar.y){
          b.morta=true;bar.morto=true;
          this.explodir(bar.x,bar.y-26,b.dono);break;}
      if(b.morta)continue;
      for(const o of participants()){
        if(o===b.dono||o.ptMorto)continue;
        if(dist(b.x,b.y,o.x,o.y-10)<30){
          this.matar(o,b.dono,'tiro');b.morta=true;break;}}
      if(b.x<24||b.x>W-24||b.y<56||b.y>H-30||b.t>1.8)b.morta=true;}
    ms.balas=ms.balas.filter(b=>!b.morta);
    ms.caixas=ms.caixas.filter(c=>c.hp>0);
    ms.barris=ms.barris.filter(b=>!b.morto);
    /* granadas */
    for(const g of ms.granadas){g.pavio-=dt;g.vy+=1250*dt;
      g.x+=g.vx*dt;g.y+=g.vy*dt;
      for(const p of this.PLATS)
        if(g.x>p.x&&g.x<p.x+p.w&&g.y>p.y-12&&g.y<p.y+16&&g.vy>0){
          g.y=p.y-12;g.vy*=-.42;g.vx*=.72;}
      if(g.x<44||g.x>W-44)g.vx*=-.7;
      g.x=clamp(g.x,44,W-44);
      if(g.pavio<=0){g.morta=true;this.explodir(g.x,g.y,g.dono);}}
    ms.granadas=ms.granadas.filter(g=>!g.morta);
    /* armas jogadas */
    for(const j of ms.jogadas){j.t+=dt;j.rot+=dt*16;j.vy+=900*dt;
      j.x+=j.vx*dt;j.y+=j.vy*dt;
      for(const o of participants()){
        if(o===j.dono||o.ptMorto)continue;
        if(dist(j.x,j.y,o.x,o.y-10)<34){
          this.matar(o,j.dono,'arma-jogada');j.morta=true;break;}}
      if(j.y>H-70||j.t>1.6)j.morta=true;}
    ms.jogadas=ms.jogadas.filter(j=>!j.morta);
    for(const m of ms.minas){m.armaT-=dt;
      if(m.armaT<=0)for(const o of participants()){
        if(o.ptMorto)continue;
        if(dist(m.x,m.y,o.x,o.y)<52){m.morta=true;
          this.explodir(m.x,m.y-14,m.dono);break;}}}
    ms.minas=ms.minas.filter(m=>!m.morta);
    /* morte súbita: lava subindo nos últimos 20s */
    if(Host.t<20&&ms.freeze<=0){
      if(ms.lavaY>H-70)announce('🌋 MORTE SÚBITA!','A lava está subindo!','#FF5964');
      ms.lavaY=Math.max(H-300,ms.lavaY-dt*7);
      for(const o of participants())
        if(!o.ptMorto&&o.y+24>ms.lavaY)this.matar(o,null,'lava');}
    for(const p of ms.penas){p.t+=dt;p.vy+=520*dt;p.vx*=.985;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=dt*7;}
    ms.penas=ms.penas.filter(p=>p.t<1.5);
    for(const o of ms.ondas)o.t+=dt;
    ms.ondas=ms.ondas.filter(o=>o.t<.5);
    /* tomates do fantasma */
    if(Host.ghostProj)for(const g of Host.ghostProj){
      g.t+=dt;g.x+=g.vx*dt;g.y+=g.vy*dt;}
    participants().forEach(e=>e.metric=this.metric(e));},
  botThink(b,dt){const ms=this.ms,skill=b.botSkill||.85;
    if(ms.freeze>0){b.input={x:0,y:0};return;}
    const rivais=participants().filter(o=>o!==b&&!o.ptMorto);
    if(!rivais.length){b.input={x:0,y:0};return;}
    const alvo=rivais.sort((p,q)=>
      dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
    let tx=alvo.x,ty=alvo.y;
    if(!b.ptArma){
      const arma=ms.armas
        .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
      if(arma){tx=arma.x;ty=arma.y;
        if(dist(b.x,b.y,arma.x,arma.y)<56&&b.dashCd<=0){
          b.input={x:0,y:0};tryDash(b);return;}}}
    else{
      const d=dist(b.x,b.y,alvo.x,alvo.y);
      const angAlvo=Math.atan2(alvo.y-b.y,alvo.x-b.x);
      if(b.dashCd<=0&&d<640&&Math.abs(alvo.y-b.y)<150&&
         Math.random()<dt*(b.ptArma==='metralha'?26:9)*skill){
        b.input={x:Math.cos(angAlvo),y:Math.sin(angAlvo)};
        tryDash(b);return;}
      if(b.ptMunicao<=0&&d<430&&b.dashCd<=0){
        b.input={x:Math.cos(angAlvo),y:Math.sin(angAlvo)};
        tryDash(b);return;}
      /* mantém distância boa de tiro */
      if(d<190)tx=b.x+(b.x-alvo.x); }
    const dx=tx-b.x;
    let iy=0;
    if(ty<b.y-64&&b.ptChao)iy=-1;
    else if(Math.abs(dx)<26&&b.ptChao&&Math.random()<dt*1.4)iy=-1;
    b.input={x:clamp(dx/70,-1,1),y:iy};},
  metric(e){return (e.ptWins||0)*30+(e.ptKos||0)*6;},
  detail(e){return (e.ptWins||0)+' round(s) • '+(e.ptKos||0)+' KO(s)';},
  padSub(e){if(e.ghost)return 'fantasma • jogue tomates!';
    if(e.ptMorto)return '💀 caiu! espera o próximo round';
    if(!e.ptArma)return 'sem arma! botão pega';
    const a=this.ARMAS[e.ptArma];
    return a.emoji+' '+a.nome+(e.ptArma==='katana'?'':' • '+e.ptMunicao)+
      ' • rounds '+e.ptWins;},
  draw(){drawScene('patos');const ms=this.ms;
    /* plataformas de madeira */
    for(const p of this.PLATS){
      actx.fillStyle='#a06a35';
      actx.beginPath();actx.roundRect(p.x,p.y,p.w,22,7);actx.fill();
      actx.fillStyle='#c98d4e';
      actx.beginPath();actx.roundRect(p.x,p.y,p.w,9,5);actx.fill();
      actx.lineWidth=3.5;actx.strokeStyle='#5e3c1a';
      actx.beginPath();actx.roundRect(p.x,p.y,p.w,22,7);actx.stroke();
      actx.fillStyle='rgba(70,42,16,.65)';
      for(let x=p.x+26;x<p.x+p.w-10;x+=54)
        actx.fillRect(x,p.y+3,4,16);}
    for(const c of ms.caixas){
      actx.fillStyle=c.hp>1?'#c98d4e':'#a8763e';
      actx.beginPath();actx.roundRect(c.x-26,c.y-52,52,52,6);actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#6e4a22';actx.stroke();
      actx.beginPath();actx.moveTo(c.x-26,c.y-52);actx.lineTo(c.x+26,c.y);
      actx.moveTo(c.x+26,c.y-52);actx.lineTo(c.x-26,c.y);actx.stroke();}
    for(const bar of ms.barris){
      actx.fillStyle='#d63b47';
      actx.beginPath();actx.roundRect(bar.x-23,bar.y-54,46,54,10);actx.fill();
      actx.lineWidth=4;actx.strokeStyle='#7c1d24';actx.stroke();
      actx.font='24px "Fredoka"';actx.textAlign='center';
      actx.fillText('💥',bar.x,bar.y-18);}
    /* armas no chão */
    for(const a of ms.armas){
      const bob=Math.sin(Host.elapsed*5+a.t)*4;
      actx.beginPath();actx.arc(a.x,a.y+bob,30,0,7);
      actx.fillStyle='rgba(255,202,69,.3)';actx.fill();
      actx.lineWidth=3;actx.strokeStyle='#FFCA45';actx.stroke();
      const spr=a.tipo==='pistola'?'cenas/patos/objetos/pistola.png':
        a.tipo==='espingarda'?'cenas/patos/objetos/espingarda.png':
        a.tipo==='granada'?'cenas/patos/objetos/granada.png':null;
      if(!spr||!drawAssetObj(spr,a.x,a.y+bob,54,40)){
        actx.font='34px "Fredoka"';actx.textAlign='center';
        actx.fillText(this.ARMAS[a.tipo].emoji,a.x,a.y+12+bob);}}
    /* arma na mão do personagem (herói desenhado pelo motor) */
    for(const e of participants()){
      if(e.ptMorto||!e.ptArma)continue;
      actx.save();actx.translate(e.x,e.y-12);actx.rotate(e.ptAng);
      const sprA=e.ptArma==='pistola'?'cenas/patos/objetos/pistola.png':
        e.ptArma==='espingarda'?'cenas/patos/objetos/espingarda.png':
        e.ptArma==='granada'?'cenas/patos/objetos/granada.png':null;
      const img=sprA?assetImg(sprA):null;
      if(img)actx.drawImage(img,12,-17,52,38);
      else{actx.font='32px "Fredoka"';actx.textAlign='center';
        actx.fillText(this.ARMAS[e.ptArma].emoji,34,11);}
      actx.restore();}},
  drawTop(){const ms=this.ms;
    for(const b of ms.balas){
      actx.beginPath();
      actx.moveTo(b.x-b.vx*.028,b.y-b.vy*.028);actx.lineTo(b.x,b.y);
      actx.lineWidth=b.flecha?4:5;actx.lineCap='round';
      actx.strokeStyle=b.flecha?'#c98d4e':'#FFCA45';actx.stroke();}
    for(const g of ms.granadas){
      if(!drawAssetObj('cenas/patos/objetos/granada.png',g.x,g.y,34,40)){
        actx.font='30px "Fredoka"';actx.textAlign='center';
        actx.fillText('💣',g.x,g.y+10);}
      if(g.pavio<.35){actx.beginPath();actx.arc(g.x,g.y,44,0,7);
        actx.lineWidth=4;actx.strokeStyle='rgba(255,89,100,.8)';
        actx.stroke();}}
    for(const j of ms.jogadas){
      actx.save();actx.translate(j.x,j.y);actx.rotate(j.rot);
      actx.font='34px "Fredoka"';actx.textAlign='center';
      actx.fillText(this.ARMAS[j.tipo].emoji,0,12);actx.restore();}
    for(const o of ms.ondas){const k=o.t/.5;
      if(o.ang!==undefined){actx.save();actx.translate(o.x,o.y);
        actx.rotate(o.ang);
        actx.beginPath();actx.arc(0,0,80,-1+k*2,-.15+k*2);
        actx.lineWidth=14*(1-k)+3;actx.lineCap='round';
        actx.strokeStyle='rgba(255,255,255,'+(.9*(1-k))+')';
        actx.stroke();actx.restore();}
      else{actx.beginPath();actx.arc(o.x,o.y,24+k*130,0,7);
        actx.lineWidth=10*(1-k)+2;actx.strokeStyle=o.col;
        actx.globalAlpha=.8*(1-k);actx.stroke();actx.globalAlpha=1;}}
    for(const p of ms.penas){
      actx.save();actx.translate(p.x,p.y);actx.rotate(p.rot);
      actx.globalAlpha=1-p.t/1.5;
      actx.beginPath();actx.ellipse(0,0,11,5,0,0,7);
      actx.fillStyle=p.col;actx.fill();
      actx.restore();actx.globalAlpha=1;}
    for(const m of ms.minas){
      actx.font='30px "Fredoka"';actx.textAlign='center';
      actx.fillText('🧨',m.x,m.y+8);
      if(m.armaT<=0&&Math.floor(Host.elapsed*6)%2===0){
        actx.beginPath();actx.arc(m.x,m.y-8,7,0,7);
        actx.fillStyle='#FF5964';actx.fill();}}
    if(ms.lavaY<H+30){
      const grad=actx.createLinearGradient(0,ms.lavaY,0,H);
      grad.addColorStop(0,'#ffb020');grad.addColorStop(.25,'#ff6a00');
      grad.addColorStop(1,'#c22e00');
      actx.fillStyle=grad;actx.fillRect(0,ms.lavaY,W,H-ms.lavaY);
      actx.beginPath();
      for(let x=0;x<=W;x+=40)
        actx.arc(x,ms.lavaY+Math.sin(Host.elapsed*5+x*.05)*5,24,0,7);
      actx.fillStyle='#ffb020';actx.fill();}
    /* placar de rounds */
    actx.save();actx.translate(W/2,H-26);
    actx.fillStyle='rgba(10,20,50,.62)';
    actx.beginPath();actx.roundRect(-190,-24,380,48,24);actx.fill();
    actx.font='800 23px Nunito';actx.textAlign='center';
    actx.fillStyle='#FFFFFF';
    actx.fillText('🔫 ROUND '+ms.round+' • '+
      participants().map(e=>e.ptWins).join(' × '),0,8);
    actx.restore();}
});
