'use strict';
MODES.push(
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
    participants().forEach(e=>{e.lives=C.vidas;e.tkHits=0;e.speedMul=e.isBot?.94:1;
      e.invuln=C.escudoNascimento;e.spawnShieldT=C.escudoNascimento;
      e.tankAng=e.face>0?0:Math.PI;});},
  aim(e){const d=Math.hypot(e.input.x,e.input.y);
    return d>.08?{x:e.input.x/d,y:e.input.y/d}
      :{x:Math.cos(e.tankAng||0),y:Math.sin(e.tankAng||0)};},
  onDash(e){const a=this.aim(e);
    e.dashCd=CONFIG.dashCd.tanque+(e.isBot?rand(.55,1.15):0);
    const spd=CONFIG.tanque.tiroVel+((this.ms.phase||1)-1)*CONFIG.tanque.tiroVelPorFase;
    this.ms.shots.push({x:e.x+a.x*46,y:e.y+a.y*46,vx:a.x*spd,vy:a.y*spd,
      from:e.id,t:0,bounces:0,trail:[]});
    this.ms.flashes.push({x:e.x+a.x*52,y:e.y+a.y*52,ang:Math.atan2(a.y,a.x),t:0});
    e.vx-=a.x*80;e.vy-=a.y*80;e.squash=-.24;e.sqV=-1.6;
    burst(e.x+a.x*50,e.y+a.y*50,'#FFCA45',8,260);Sound.shot();
    return true;},
  mark(x,y,col){this.ms.marks.push({x,y,t:0,col:col||'#2b2b3d'});
    if(this.ms.marks.length>42)this.ms.marks.shift();},
  update(dt){const ms=this.ms;const ph=phaseCheck(ms,'Os blocos começaram a orbitar!');
    if(ph>=2)for(const b of ms.blocks){if(b.dead)continue;
      const amp=ph===3?40:26,sp=ph===3?.8:.5;
      b.x=b.bx+Math.sin(Host.elapsed*sp+b.bx*.01)*amp;
      b.y=b.by+Math.cos(Host.elapsed*sp*1.13+b.by*.01)*amp*.72;}
    stepPhysics(dt,{bounds:'rect',speed:355,magCurve:.45,slideWalls:true}); // celular: polegar no meio do joystick ja anda bem (teclado magnitude 1 nao muda)
    // torre acompanha a mira (input) ou o movimento
    for(const e of aliveList()){
      const d=Math.hypot(e.input.x,e.input.y);
      let want=null;
      if(d>.08)want=Math.atan2(e.input.y,e.input.x);
      else if(Math.hypot(e.vx,e.vy)>70)want=Math.atan2(e.vy,e.vx);
      if(want!=null){let da=want-(e.tankAng||0);
        da=Math.atan2(Math.sin(da),Math.cos(da));
        e.tankAng=(e.tankAng||0)+clamp(da,-dt*12,dt*12);}}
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
          burst(s.x,s.y,'#4dc9ff',10,240);Sound.ricochet();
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
      actx.beginPath();actx.arc(b.x,b.y+9,b.r,0,7);actx.fillStyle='rgba(16,14,36,.55)';actx.fill();
      /* bloco ilustrado de cima (27/12/2026); fallback desenhado abaixo */
      const blocoImg=drawAssetObj('cenas/tanque/objetos/bloco.png',b.x,b.y,b.r*2,b.r*2);
      if(!blocoImg){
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
      } /* fim fallback bloco desenhado */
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
      /* tanque ilustrado de cima, tingido na cor do dono (reserva desenhada) */
      const tankSpr=tintedAsset('cenas/tanque/objetos/tanque.png',col);
      if(tankSpr){
        actx.save();actx.translate(e.x,e.y+4);actx.rotate(ang);
        actx.beginPath();actx.ellipse(6,18,56,30,0,0,7);
        actx.fillStyle='rgba(13,10,36,.45)';actx.fill();
        const tw2=118,th2=85;
        actx.drawImage(tankSpr,-.395*tw2,-th2/2,tw2,th2);
        actx.restore();continue;}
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
      // cauda do projétil
      if(s.trail.length>1){actx.save();actx.lineCap='round';
        for(let i=1;i<s.trail.length;i++){
          actx.strokeStyle='rgba(255,180,60,'+(i/s.trail.length*.5)+')';
          actx.lineWidth=2+i*.7;actx.beginPath();
          actx.moveTo(s.trail[i-1].x,s.trail[i-1].y);
          actx.lineTo(s.trail[i].x,s.trail[i].y);actx.stroke();}
        actx.restore();}
      if(!drawAssetObj('cenas/tanque/objetos/bala.png',s.x,s.y,34,21,
          Math.atan2(s.vy,s.vx))){
        actx.beginPath();actx.arc(s.x,s.y,9,0,7);actx.fillStyle='#FFCA45';actx.fill();
        actx.lineWidth=3;actx.strokeStyle='#100E24';actx.stroke();
        actx.beginPath();actx.arc(s.x,s.y,4,0,7);actx.fillStyle='#FFFFFF';actx.fill();}}}
});
