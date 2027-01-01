'use strict';
MODES.push(
{ id:'pintor',name:'PINTE O CHÃO',time:55,
  controls:'🕹️ Anda pintando • 🔘 leque de tinta • ⭐ pega power-up',
  objective:'Pinte mais chão que todo mundo!',
  desc:'Pinte mais chão que todo mundo! Power-ups: 💥 projéteis que atordoam, 🎨 pinta 2 casas, ⚡ corre mais!',
  init(){this.ms={cols:10,rows:6,cells:new Array(60).fill(null),
      cellT:new Array(60).fill(0),cellFinal:new Array(60).fill(false),
      counts:{},finalCounts:{},phase:1,bonus:27,bonusT:8,
      finalAnnounced:false,powerups:[],shots:[],puT:3.5,lastPu:null};
    spawnCorners(520,235);
    participants().forEach(e=>{e.paint=0;e.paint2T=0;e.speedBoostT=0;e.speedMul=1;});},
  cellAt(x,y){const ms=this.ms;
    const cw=(W-80)/ms.cols,ch=(H-140)/ms.rows;
    const i=Math.floor((x-40)/cw),j=Math.floor((y-104)/ch);
    if(i<0||i>=ms.cols||j<0||j>=ms.rows)return null;
    return{i,j,idx:j*ms.cols+i,cw,ch};},
  setCell(e,i,j){const ms=this.ms;
    if(i<0||i>=ms.cols||j<0||j>=ms.rows)return false;
    const k=j*ms.cols+i;
    ms.cells[k]=e;ms.cellT[k]=Host.elapsed;
    // casa pintada na reta final vale o dobro (marcada de verdade)
    ms.cellFinal[k]=Host.t<=CONFIG.pintor.finalDobro;return true;},
  paintAround(e,i,j,big){const offs=big?
      [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
      :[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
    for(const[di,dj]of offs)this.setCell(e,i+di,j+dj);},
  /* Power-ups (31/12/2026, pedido dele — só neste jogo):
     💥 ao coletar dispara projéteis pra todo lado que ATORDOAM quem
     acertar; 🎨 pinta 2 casas por vez (a sua + a da frente) por 8s;
     ⚡ velocidade +45% por 8s. Nasce um a cada ~7s, no máximo 2 no chão. */
  puDef:{tiro:{icon:'💥',label:'TIRO!',col:'#FF4F85'},
    dobro:{icon:'🎨',label:'PINTA 2x!',col:'#9B5DE5'},
    veloz:{icon:'⚡',label:'VELOZ!',col:'#FF9F1C'}},
  spawnPowerup(){const ms=this.ms;
    const kinds=['tiro','dobro','veloz'].filter(k=>k!==ms.lastPu);
    const kind=pick(kinds);ms.lastPu=kind;
    const cw=(W-80)/ms.cols,ch=(H-140)/ms.rows;
    let x=W/2,y=H/2;
    for(let tries=0;tries<14;tries++){
      const i=irand(0,ms.cols-1),j=irand(0,ms.rows-1);
      x=40+i*cw+cw/2;y=104+j*ch+ch/2;
      const longe=aliveList().every(e=>dist(x,y,e.x,e.y)>150)&&
        ms.powerups.every(pu=>dist(x,y,pu.x,pu.y)>190);
      if(longe)break;}
    ms.powerups.push({kind,x,y});
    burst(x,y,this.puDef[kind].col,14,240);Sound.coin();},
  collectPowerup(e,pu){const ms=this.ms,def=this.puDef[pu.kind];
    floater(e.x,e.y-58,def.icon+' '+def.label,def.col);
    burst(e.x,e.y,def.col,26,360);Sound.goal();
    if(!e.isHost)sendTo(e.id,{k:'vib',ms:60});
    if(pu.kind==='tiro'){
      const off=rand(0,Math.PI/8);
      for(let n=0;n<16;n++){const a=off+n*Math.PI/8;
        ms.shots.push({x:e.x+Math.cos(a)*36,y:e.y+Math.sin(a)*36,
          vx:Math.cos(a)*580,vy:Math.sin(a)*580,from:e.id,
          col:COLORS[e.avatar.color]});}
      Sound.splat();
    }else if(pu.kind==='dobro')e.paint2T=8;
    else if(pu.kind==='veloz'){e.speedBoostT=8;e.speedMul=1.45;}},
  paintStep(e,c){this.setCell(e,c.i,c.j);
    if(!(e.paint2T>0))return;
    /* segunda casa: a da frente, na direção que ele tá andando */
    let dx=e.input.x,dy=e.input.y;
    if(Math.hypot(dx,dy)<.18){dx=e.vx;dy=e.vy;}
    if(Math.hypot(dx,dy)<18){dx=e.face;dy=0;}
    const di=Math.abs(dx)>=Math.abs(dy)?(dx>0?1:-1):0;
    const dj=di?0:(dy>0?1:-1);
    if(!this.setCell(e,c.i+di,c.j+dj))this.setCell(e,c.i-di,c.j-dj);},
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
    for(const e of participants()){
      e.paint2T=Math.max(0,(e.paint2T||0)-dt);
      e.speedBoostT=Math.max(0,(e.speedBoostT||0)-dt);
      e.speedMul=e.speedBoostT>0?1.45:1;}
    ms.puT-=dt;
    if(ms.puT<=0){ms.puT=7;if(ms.powerups.length<2)this.spawnPowerup();}
    stepPhysics(dt,{bounds:'rect',speed:365});
    /* coleta encostando */
    ms.powerups=ms.powerups.filter(pu=>{
      const e=aliveList().find(o=>dist(o.x,o.y,pu.x,pu.y)<o.r+28);
      if(e)this.collectPowerup(e,pu);
      return !e;});
    /* projéteis do 💥: acertou, atordoa */
    for(const sh of ms.shots){
      sh.x+=sh.vx*dt;sh.y+=sh.vy*dt;
      if(sh.x<46||sh.x>W-46||sh.y<110||sh.y>H-42)sh.dead=true;
      for(const e of aliveList()){
        if(sh.dead||e.id===sh.from)continue;
        if(dist(sh.x,sh.y,e.x,e.y)<e.r+14){
          sh.dead=true;e.stun=Math.max(e.stun,1.4);e.squash=.4;
          const sp=Math.hypot(sh.vx,sh.vy)||1;
          e.vx+=sh.vx/sp*260;e.vy+=sh.vy/sp*260;
          burst(e.x,e.y,sh.col,20,320);Sound.splat();
          floater(e.x,e.y-56,'ATORDOADO! 💫','#FFFFFF');
          if(!e.isHost)sendTo(e.id,{k:'vib',ms:120});}}}
    ms.shots=ms.shots.filter(sh=>!sh.dead);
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
      if(e.stun>0)continue;
      const c=this.cellAt(e.x,e.y);
      if(c){this.paintStep(e,c);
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
  padSub(e){if(e.paint2T>0)return '🎨 pintando 2 casas! '+Math.ceil(e.paint2T)+'s';
    if(e.speedBoostT>0)return '⚡ veloz! '+Math.ceil(e.speedBoostT)+'s';
    return Host.t<=CONFIG.pintor.finalDobro?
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
    // power-ups esperando coleta: selo branco pulando, ícone + nome
    for(const pu of ms.powerups){const def=this.puDef[pu.kind];
      const bob=Math.sin(Host.elapsed*4+pu.x*.05)*5;
      const pulse=1+Math.sin(Host.elapsed*5+pu.y*.05)*.07;
      actx.save();actx.translate(pu.x,pu.y+bob);actx.scale(pulse,pulse);
      actx.beginPath();actx.arc(0,0,27,0,7);
      actx.fillStyle='#FFFFFF';actx.fill();
      actx.lineWidth=6;actx.strokeStyle=def.col;actx.stroke();
      actx.lineWidth=2.5;actx.strokeStyle='#100E24';
      actx.beginPath();actx.arc(0,0,31,0,7);actx.stroke();
      actx.font='27px "Fredoka"';actx.textAlign='center';
      actx.fillText(def.icon,0,10);
      actx.font='800 14px Nunito';
      const tw=actx.measureText(def.label).width+16;
      actx.fillStyle=def.col;actx.fillRect(-tw/2,34,tw,20);
      actx.lineWidth=2.5;actx.strokeStyle='#100E24';
      actx.strokeRect(-tw/2,34,tw,20);
      actx.fillStyle='#FFFFFF';actx.fillText(def.label,0,49);
      actx.restore();}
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
        bx+=seg;}}},
  drawTop(){const ms=this.ms;if(!ms)return;
    for(const sh of ms.shots){
      actx.beginPath();actx.arc(sh.x,sh.y,11,0,7);
      actx.fillStyle=sh.col;actx.fill();
      actx.lineWidth=3.5;actx.strokeStyle='#100E24';actx.stroke();
      actx.beginPath();actx.arc(sh.x-3.5,sh.y-3.5,3.5,0,7);
      actx.fillStyle='rgba(255,255,255,.85)';actx.fill();}
    for(const e of participants()){
      const eff=e.paint2T>0?{t:e.paint2T,icon:'🎨',col:'#9B5DE5'}
        :e.speedBoostT>0?{t:e.speedBoostT,icon:'⚡',col:'#FF9F1C'}:null;
      if(!eff)continue;
      actx.beginPath();
      actx.ellipse(e.x,e.y+e.r*.82,e.r*1.05,e.r*.34,0,0,7);
      actx.lineWidth=4;actx.strokeStyle=eff.col;actx.stroke();
      actx.beginPath();
      actx.arc(e.x+34,e.y-46,13,-Math.PI/2,
        -Math.PI/2+Math.PI*2*clamp(eff.t/8,0,1));
      actx.lineWidth=4;actx.strokeStyle=eff.col;actx.stroke();
      actx.font='17px "Fredoka"';actx.textAlign='center';
      actx.fillText(eff.icon,e.x+34,e.y-40);}}
});
