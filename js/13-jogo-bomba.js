'use strict';
MODES.push(
{ id:'bomba',name:'PEGA-PEGA EXPLOSIVO',time:60,
  controls:'Joystick anda • encoste pra passar a bomba!',
  objective:'Passe a bomba antes que ela exploda!',
  desc:'Portador corre mais e a ombrada dele alcança longe — mas não dá\npra devolver pra quem te passou! Paredes formando um forte com\nportas pra fintar e TNT que explode. Sobraram 2? DUELO FINAL!',
  init(){this.ms={fuse:8,fuseMax:8,passCd:0,respawn:0,phase:1,booms:0,
      lastPasser:null,noReturnT:0,duel:false,beepT:0,
      /* paredes formando um forte retangular com 4 portas (92px) e
         barra central pra fintar — estrutura simples, sem beco sem
         saída (pedido do Arthur, 30/12/2026: paredes, não caixas
         espalhadas). Portas em x=402/878, linhas y=224/532. */
      walls:[{x:271,y:224,w:170,h:40},{x:640,y:224,w:384,h:40},
             {x:1009,y:224,w:170,h:40},
             {x:271,y:532,w:170,h:40},{x:640,y:532,w:384,h:40},
             {x:1009,y:532,w:170,h:40},
             {x:336,y:378,w:40,h:268},{x:944,y:378,w:40,h:268},
             {x:640,y:378,w:168,h:38}],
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
    stepPhysics(dt,{bounds:'rect',speed:360,magCurve:.5});
    // paredes do forte e TNT (colisão círculo×retângulo, desliza)
    for(const e of aliveList()){
      for(const c of ms.walls.concat(ms.tnts.filter(t=>!t.dead))){
        const hw=(c.w||54)/2,hh=(c.h||54)/2;
        const nx=clamp(e.x,c.x-hw,c.x+hw),ny=clamp(e.y,c.y-hh,c.y+hh);
        let dx=e.x-nx,dy=e.y-ny;const d=Math.hypot(dx,dy);
        if(d<e.r){if(d===0){/* centro dentro da parede: sai pela borda mais perto */
            const dl=e.x-(c.x-hw),dr=(c.x+hw)-e.x,du=e.y-(c.y-hh),dd=(c.y+hh)-e.y;
            const mn=Math.min(dl,dr,du,dd);
            if(mn===dl)e.x=c.x-hw-e.r;else if(mn===dr)e.x=c.x+hw+e.r;
            else if(mn===du)e.y=c.y-hh-e.r;else e.y=c.y+hh+e.r;
            continue;}
          const push=(e.r-d)/(d||1);
          e.x+=dx*push;e.y+=dy*push;
          const vn=e.vx*(dx/(d||1))+e.vy*(dy/(d||1));
          if(vn<0){e.vx-=vn*dx/(d||1);e.vy-=vn*dy/(d||1);
            /* deslize assistido: parte da energia que batia na parede
               vira deslize ao longo dela (sentido do joystick), teto
               na velocidade do jogo — encostar raspando nao freia
               mais pra ~100px/s; reto na parede continua parado. */
            const txv=-dy/(d||1),tyv=dx/(d||1);
            const vt=e.vx*txv+e.vy*tyv;
            const sgn=vt!==0?Math.sign(vt):Math.sign(e.input.x*txv+e.input.y*tyv);
            if(sgn){const spdT=360*(e.bomb?CONFIG.bomba.portadorVel:1);
              const boost=Math.min(Math.abs(vn)*.85,Math.max(0,spdT-Math.abs(vt)));
              e.vx+=txv*sgn*boost;e.vy+=tyv*sgn*boost;}}}}}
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
    // paredes do forte: painel de metal roxo (imagem da pasta)
    // repetido em segmentos quadrados sobre a caixa de colisão,
    // sem esticar; sombra macia embaixo pra ler como barreira
    const paredeImg=assetImg('cenas/bomba/objetos/parede.png');
    for(const c of ms.walls){
      actx.fillStyle='rgba(8,4,24,.45)';
      actx.fillRect(c.x-c.w/2+4,c.y+c.h/2-4,c.w,13);
      const horiz=c.w>=c.h,len=horiz?c.w:c.h,th=(horiz?c.h:c.w)+6;
      const n=Math.max(1,Math.round(len/46)),seg=len/n;
      for(let i=0;i<n;i++){
        const off=-len/2+seg*(i+.5);
        const px=horiz?c.x+off:c.x,py=horiz?c.y:c.y+off;
        if(paredeImg){actx.save();actx.translate(px,py);
          if(!horiz)actx.rotate(Math.PI/2);
          actx.drawImage(paredeImg,-seg/2-1,-th/2,seg+2,th);
          actx.restore();}
        else{actx.fillStyle='#6B3FA0';
          actx.fillRect(px-(horiz?seg/2:th/2),py-(horiz?th/2:seg/2),
            horiz?seg:th,horiz?th:seg);
          actx.strokeStyle='#100E24';actx.lineWidth=3;
          actx.strokeRect(px-(horiz?seg/2:th/2),py-(horiz?th/2:seg/2),
            horiz?seg:th,horiz?th:seg);}}}
    // TNT que explode de verdade
    for(const tnt of ms.tnts){if(tnt.dead)continue;
      const pulso=1+Math.sin(t*5+tnt.x)*.05;
      if(!drawAssetObj('cenas/bomba/objetos/tnt.png',tnt.x,tnt.y,62*pulso,62*pulso)){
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
      drawAssetObj('cenas/bomba/objetos/bomba.png',holder.x+34,holder.y-34,52*pulse,52*pulse);
      // número só até 3s: no fim, só o som acelera (sem revelar o segundo)
      actx.font='24px "Fredoka"';actx.textAlign='center';
      const rotulo=ms.fuse>=3?'💣 '+Math.ceil(ms.fuse):'💣 !!!';
      actx.fillStyle='#100E24';actx.fillText(rotulo,holder.x+2,holder.y-64);
      actx.fillStyle='#FFFFFF';actx.fillText(rotulo,holder.x,holder.y-66);}}
});
