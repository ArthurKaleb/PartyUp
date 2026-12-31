'use strict';
/* ================= FÍSICA / EFEITOS ================= */
function burst(x,y,col,n,spd){for(let i=0;i<(n||12);i++){const a=rand(0,6.3),s=rand(40,spd||260);
  Host.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,life:rand(.35,.8),t:0,
    s:rand(4,10),col:col||pick(['#FF4F85','#42DDB0','#FFCA45','#FF9F45']),r:rand(0,6.3),vr:rand(-9,9)});}
  if(Host.particles.length>160)Host.particles.splice(0,Host.particles.length-160);}
function floater(x,y,txt,col){
  // agrupa repetidos próximos no mesmo instante (um só pro grupo)
  const g=Host.floaters.find(f=>f.txt===txt&&f.t<.45&&Math.hypot(f.x-x,f.y-y)<340);
  if(g){g.n=(g.n||1)+1;g.x=(g.x+x)/2;g.y=Math.min(g.y,y);g.t=0;return;}
  Host.floaters.push({x,y,txt,col:col||'#FFFFFF',t:0,n:1});
  const max=CONFIG.legibilidade.floatersMax;
  while(Host.floaters.length>max)Host.floaters.shift();
}
function announce(txt,sub,col){Host.banner={txt,sub:sub||'',col:col||'#FFCA45',t:0};}
/* Botão dispara na hora em todos os jogos. Futebol: clique = chute
   padrão médio (30/12/2026, pedido do Arthur — sem segurar pra
   carregar). Basquete mantém o arremesso segurável próprio
   (bqCharge/onDashRelease), intocado. */
function dashPress(e){tryDash(e);}
function dashRelease(e){
  /* modos com botão segurável avisam ao soltar (ex.: Basquete) */
  if(Host.phase==='play'&&Host.mode&&Host.mode.onDashRelease&&
     e.alive&&!e.ghost)Host.mode.onDashRelease(e);
}
function tryDash(e,carga){
  if(e.dashCd>0||e.stun>0)return;
  if(Host.phase==='lobby'){tryDashLobby(e);return;}
  if(Host.phase!=='play')return;
  const m=Host.mode;
  if(e.ghost){ // fantasma joga tomate
    e.dashCd=CONFIG.dashCd.tomate;e.stats.tomatoes++;const a=Math.atan2(e.input.y,e.input.x);
    const hasDir=Math.hypot(e.input.x,e.input.y)>.15;
    const ang=hasDir?a:(e.face>0?0:Math.PI);
    Host.projectiles.push({x:e.x+Math.cos(ang)*30,y:e.y+Math.sin(ang)*30,
      vx:Math.cos(ang)*620,vy:Math.sin(ang)*620,from:e.id,kind:'tomato'});
    Sound.tomato();return;
  }
  if(!e.alive)return;
  if(m&&m.onDash&&m.onDash(e,carga))return;
  e.dashCd=CONFIG.dashCd.ombrada;e.dashT=e.bomb?.26:.2;
  let dx=e.input.x,dy=e.input.y;const d=Math.hypot(dx,dy);
  if(d<.15){dx=e.face;dy=0;}else{dx/=d;dy/=d;}
  const forca=500*(e.bomb?CONFIG.bomba.portadorDash:1);
  e.vx+=dx*forca;e.vy+=dy*forca;e.squash=-.18;Sound.dash();
  burst(e.x-dx*20,e.y-dy*20,'rgba(255,243,214,.9)',6,120);
}
function hitPlayer(victim,attacker,power){
  if(attacker)attacker.stats.hits++;
  victim.squash=.3;victim.lastHitBy=attacker?attacker.id:null;victim.lastHitT=Host.elapsed;
  burst(victim.x,victim.y,COLORS[victim.avatar.color],12,300);
  Sound.thump(clamp(power/700,.15,.55));
  Host.shake=Math.min(CONFIG.legibilidade.shakeMax,Host.shake+power/160);
  if(attacker&&!attacker.isHost)sendTo(attacker.id,{k:'vib',ms:40});
  if(!victim.isHost)sendTo(victim.id,{k:'vib',ms:90});
  if(Host.mode&&Host.mode.onHit)Host.mode.onHit(victim,attacker,power);
}
function stepPhysics(dt,opts){
  opts=opts||{};
  const list=[...Host.entities.values()]; // jogadores + NPC (bot zumbi)
  for(const e of list){
    e.dashCd=Math.max(0,e.dashCd-dt);e.dashT=Math.max(0,e.dashT-dt);
    e.stun=Math.max(0,e.stun-dt);e.slowT=Math.max(0,e.slowT-dt);
    e.spinT=Math.max(0,e.spinT-dt);e.invuln=Math.max(0,e.invuln-dt);
    e.spawnShieldT=Math.max(0,(e.spawnShieldT||0)-dt);
    e.emoteCd=Math.max(0,e.emoteCd-dt);e.lapFxT=Math.max(0,(e.lapFxT||0)-dt);
    if(e.emote){e.emote.t+=dt;if(e.emote.t>1.5)e.emote=null;}
    if(!e.alive&&!e.ghost)continue;
    let spd=e.ghost?430:(opts.speed||330)*(e.slowT>0?.45:1)*(e.bomb?CONFIG.bomba.portadorVel:1)*(e.speedMul||1);
    if(Host.phase==='play'&&Host.qi>0&&!e.npc){ // ajuda quem tá atrás no placar geral
      const lead=Math.max(...participants().map(o=>o.total));
      spd*=1+clamp((lead-e.total)/900,0,.09);}
    let ix=e.input.x,iy=e.input.y;
    /* Bombas (30/12/2026, relato do Arthur: no celular anda lento,
       no computador normal): teclado sempre manda magnitude 1, mas
       o joystick do celular so da 1 empurrando o polegar ate o fim
       (46px) — a meio caminho anda a ~60%. Curva sqrt aproxima o
       celular do teclado sem mudar direcao nem velocidade maxima;
       teclado/bot (magnitude 1) nao mudam nada. */
    if(opts.magCurve){const m=Math.hypot(ix,iy);
      if(m>.01&&m<1){const sc=Math.pow(m,opts.magCurve)/m;ix*=sc;iy*=sc;}}
    if(e.stun>0||e.spinT>0){ix=iy=0;}
    if(e.spinT>0){const a=Host.elapsed*14;e.vx+=Math.cos(a)*900*dt;e.vy+=Math.sin(a)*900*dt;}
    /* Movimento com controle direto (27/12/2026, pedido do Arthur:
       "difícil de mover, não parece que a pessoa tem tanto controle").
       Antes era aceleração + atrito: o boneco demorava pra responder
       e escorregava ao soltar. Agora a velocidade persegue o alvo do
       joystick (input × velocidade) com resposta rápida, e freia
       firme ao soltar. Empurrão/ombrada acima da velocidade normal
       decai mais devagar pra não perder o impacto; dash mantém o
       impulso; gelo continua escorregadio de propósito. */
    const gelo=Host.event&&Host.event.kind==='gelo'&&!e.ghost;
    const vmax=spd*(e.dashT>0?2.1:1);
    const v0=Math.hypot(e.vx,e.vy);
    if(e.dashT>0){
      const damp=Math.exp(-2.1*dt);e.vx*=damp;e.vy*=damp;
    }else if(Math.hypot(ix,iy)>.01){
      const im=Math.hypot(ix,iy),sc=im>1?1/im:1;
      const tx=ix*sc*spd,ty=iy*sc*spd;
      let rate=e.ghost?10:(gelo?3.2:7.5); // resposta macia: desliza um pouquinho, sem parecer artificial (Arthur, 27/12/2026)
      if(v0>vmax*1.15)rate=Math.min(rate,3); // voando de empurrão: não corta de uma vez
      const k=1-Math.exp(-rate*dt);
      e.vx+=(tx-e.vx)*k;e.vy+=(ty-e.vy)*k;
    }else{
      const k=1-Math.exp(-(gelo?1.1:4.5)*dt); // freio com deslize curto ao soltar
      e.vx*=1-k;e.vy*=1-k;
    }
    if(Host.event&&Host.event.kind==='vento'&&!e.ghost){
      e.vx+=Math.cos(Host.event.ang)*520*dt;e.vy+=Math.sin(Host.event.ang)*520*dt;}
    const v=Math.hypot(e.vx,e.vy);
    if(v>vmax&&e.dashT<=0){const s=lerp(1,vmax/v,dt*3.2);e.vx*=s;e.vy*=s;}
    e.x+=e.vx*dt;e.y+=e.vy*dt;
    if(Math.abs(e.vx)>24)e.face=e.vx>0?1:-1;
    if(e.dashT>0&&Math.random()<.75&&Host.particles.length<160)
      Host.particles.push({x:e.x,y:e.y,vx:-e.vx*.12,vy:-e.vy*.12,life:.3,t:0,s:rand(5,11),
        col:COLORS[e.avatar.color],r:rand(0,6),vr:0});
    // poeira nos passos (legibilidade do movimento, bem leve)
    if(!e.ghost&&Math.hypot(e.vx,e.vy)>210&&Math.random()<dt*9&&Host.particles.length<160)
      Host.particles.push({x:e.x+rand(-8,8),y:e.y+e.r*.85,vx:-e.vx*.06+rand(-14,14),
        vy:rand(-26,-6),life:rand(.3,.55),t:0,s:rand(5,10),
        col:'rgba(237,235,255,.55)',r:rand(0,6),vr:0});
    if(opts.bounds==='rect'){
      const mL=opts.marginL!=null?opts.marginL:ARENA.l,
        mR=opts.marginR!=null?opts.marginR:ARENA.r,
        mT=opts.marginT!=null?opts.marginT:ARENA.t,
        mB=opts.marginB!=null?opts.marginB:ARENA.b;
      const bounce=opts.slideWalls?0:.72;
      if(e.x<mL+e.r){e.x=mL+e.r;e.vx=Math.abs(e.vx)*bounce;e.squash=.2;}
      if(e.x>mR-e.r){e.x=mR-e.r;e.vx=-Math.abs(e.vx)*bounce;e.squash=.2;}
      if(e.y<mT+e.r){e.y=mT+e.r;e.vy=Math.abs(e.vy)*bounce;e.squash=.2;}
      if(e.y>mB-e.r){e.y=mB-e.r;e.vy=-Math.abs(e.vy)*bounce;e.squash=.2;}
    }
    if(e.ghost){e.x=clamp(e.x,30,W-30);e.y=clamp(e.y,30,H-30);}
  }
  // colisões entre heróis vivos
  const alive=list.filter(e=>e.alive&&!e.ghost);
  for(let i=0;i<alive.length;i++)for(let j=i+1;j<alive.length;j++){
    const a=alive[i],b=alive[j];
    let dx=b.x-a.x,dy=b.y-a.y;let d=Math.hypot(dx,dy);const min=a.r+b.r;
    if(d===0){dx=rand(-1,1);dy=rand(-1,1);d=Math.hypot(dx,dy);}
    if(d<min){
      const nx=dx/d,ny=dy/d,overlap=(min-d)/2;
      a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
      const rvx=b.vx-a.vx,rvy=b.vy-a.vy,rel=rvx*nx+rvy*ny;
      const aDash=a.dashT>0,bDash=b.dashT>0;
      if(aDash&&!bDash){const p=478;b.vx+=nx*p;b.vy+=ny*p-.12*p;a.vx*=.45;a.vy*=.45;hitPlayer(b,a,p);}
      else if(bDash&&!aDash){const p=478;a.vx-=nx*p;a.vy-=ny*p+.12*p;b.vx*=.45;b.vy*=.45;hitPlayer(a,b,p);}
      else if(rel<0){
        const imp=-rel*1.25+30;
        a.vx-=nx*imp*.5;a.vy-=ny*imp*.5;b.vx+=nx*imp*.5;b.vy+=ny*imp*.5;
        if(-rel>190){a.squash=b.squash=.24;Sound.thump(clamp(-rel/900,.1,.4));
          burst((a.x+b.x)/2,(a.y+b.y)/2,'#FFFFFF',7,190);}
      }
      if(Host.mode&&Host.mode.onTouch)Host.mode.onTouch(a,b);
    }
  }
  // projéteis (tomates)
  for(const p of Host.projectiles){
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    for(const e of alive){
      if(e.id===p.from||p.dead)continue;
      if(dist(p.x,p.y,e.x,e.y)<e.r+13){
        p.dead=true;
        const thrower=Host.entities.get(p.from);
        if(thrower)thrower.stats.tomatoHits++;
        e.slowT=1.5;e.stun=Math.max(e.stun,.45);e.squash=.34;
        burst(e.x,e.y,'#ff4757',18,280);Sound.splat();
        floater(e.x,e.y-46,'TOMATE!','#ff8fa3');
        if(!e.isHost)sendTo(e.id,{k:'vib',ms:120});
      }
    }
    if(p.x<10||p.x>W-10||p.y<10||p.y>H-10)p.dead=true;
  }
  Host.projectiles=Host.projectiles.filter(p=>!p.dead);
}
function eliminate(e,reason){
  if(!e.alive||e.ghost)return;
  e.alive=false;e.ghost=true;e.squash=.5;e.sqV=2.2;e.deadAt=Host.elapsed;e.survived=Host.elapsed;e.stats.falls++;
  e.bomb=false;e.vx=e.vy=0;
  burst(e.x,e.y,'#ffffff',22,320);Sound.fall();
  floater(e.x,e.y-50,reason||'CAIU!','#FFFFFF');
  const killer=e.lastHitBy&&Host.elapsed-e.lastHitT<3?Host.entities.get(e.lastHitBy):null;
  if(killer&&killer.id!==e.id){killer.ko++;killer.stats.kos++;floater(killer.x,killer.y-56,'+KO','#FFCA45');}
  if(!e.isHost){sendTo(e.id,{k:'banner',t:'VOCÊ VIROU FANTASMA',s:'Jogue tomates em quem ficou!'});
    sendTo(e.id,{k:'vib',ms:[220,60,220]});}
}

