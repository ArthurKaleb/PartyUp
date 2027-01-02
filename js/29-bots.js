'use strict';
/* ================= BOTS (opção do host na hora de começar) ================= */
function updateBots(dt){
  const bots=[...Host.entities.values()].filter(e=>e.isBot);
  if(!bots.length)return;
  const m=Host.mode,ms=m&&m.ms;
  const nearest=(e,list)=>{let best=null,bd=1e9;
    for(const o of list){if(o===e)continue;const d=dist(e.x,e.y,o.x,o.y);
      if(d<bd){bd=d;best=o;}}return best;};
  for(const b of bots){
    if(b.npc&&b.emergeT>0){b.input={x:0,y:0};continue;}
    let tx=null,ty=null,mag=b.botSkill||.85,dashAt=0;
    const foes=aliveList().filter(o=>o!==b);
    const near=nearest(b,foes);
    if(b.ghost){ // fantasma: persegue e joga tomate
      if(near){tx=near.x;ty=near.y;
        if(dist(b.x,b.y,near.x,near.y)<330&&b.dashCd<=0){b.input={x:(near.x-b.x)/330,y:(near.y-b.y)/330};tryDash(b);}}
    }else if(Host.phase==='play'&&m){
      if(m.id==='bomba'){
        const holder=foes.find(o=>o.bomb);
        // alvo sem devolver pra quem passou (imunidade de retorno)
        const alvo=foes.filter(o=>!(ms.noReturnT>0&&o===ms.lastPasser))
          .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0]||near;
        if(b.bomb&&alvo){tx=alvo.x;ty=alvo.y;mag=1;dashAt=120;}
        else if(holder){
          /* fuga com rota: escolhe um ponto de escape (dentro do
             forte, porta ou corredor) longe do portador em vez de
             correr reto pro canto e ficar preso na borda */
          b.bombaFleeT=(b.bombaFleeT||0)-dt;
          if(!b.bombaFlee||b.bombaFleeT<=0||
             Math.hypot(b.x-b.bombaFlee[0],b.y-b.bombaFlee[1])<46){
            const dentroH=holder.x>356&&holder.x<924&&holder.y>244&&holder.y<512;
            const cand=[[402,308],[878,308],[402,448],[878,448],
              [500,308],[780,308],[500,448],[780,448],
              [170,378],[1110,378],[640,138],[640,618],
              [402,150],[878,150],[402,606],[878,606]];
            let best=null,bs=-1e18;
            for(const n of cand){
              const dentroN=n[0]>356&&n[0]<924&&n[1]>244&&n[1]<512;
              const score=Math.hypot(n[0]-holder.x,n[1]-holder.y)
                -Math.hypot(n[0]-b.x,n[1]-b.y)*.7
                +(dentroN!==dentroH?80:0);
              if(score>bs){bs=score;best=n;}}
            b.bombaFlee=best;b.bombaFleeT=.8;}
          tx=b.bombaFlee[0];ty=b.bombaFlee[1];mag=1;}
        else if(near){tx=b.x+(b.x-near.x);ty=b.y+(b.y-near.y);mag=.6;}
        /* rota pelas portas do forte: se a linha reta até o alvo
           cruza parede, anda pelo grafo de pontos (portas, dentro
           do forte, corredores de fora) — sem travar grudado */
        if(tx!=null&&ms.walls){
          const livre=(x1,y1,x2,y2)=>{const d=Math.hypot(x2-x1,y2-y1);
            const passos=Math.max(1,Math.ceil(d/14));
            for(let i=1;i<passos;i++){const px=x1+(x2-x1)*i/passos,
                py=y1+(y2-y1)*i/passos;
              for(const c of ms.walls)
                if(Math.abs(px-c.x)<c.w/2+24&&Math.abs(py-c.y)<c.h/2+24)
                  return false;}
            return true;};
          if(!livre(b.x,b.y,tx,ty)){
            const nos=[[402,224],[878,224],[402,532],[878,532],
              [402,150],[878,150],[402,606],[878,606],
              [402,308],[878,308],[402,448],[878,448],
              [500,308],[780,308],[500,448],[780,448],[640,308],[640,448],
              [170,378],[1110,378],[640,138],[640,618],
              [150,150],[1130,150],[150,606],[1130,606]];
            const pts=[[b.x,b.y],...nos,[tx,ty]],N=pts.length;
            const distA=Array(N).fill(1e18),prev=Array(N).fill(-1),feito=Array(N).fill(false);
            distA[0]=0;
            for(let k=0;k<N;k++){let u=-1,bd=1e18;
              for(let i=0;i<N;i++)if(!feito[i]&&distA[i]<bd){bd=distA[i];u=i;}
              if(u<0)break;feito[u]=true;if(u===N-1)break;
              for(let v=0;v<N;v++){if(v===u||feito[v])continue;
                if(!livre(pts[u][0],pts[u][1],pts[v][0],pts[v][1]))continue;
                const nd=distA[u]+Math.hypot(pts[v][0]-pts[u][0],pts[v][1]-pts[u][1]);
                if(nd<distA[v]){distA[v]=nd;prev[v]=u;}}}
            if(prev[N-1]>=0){let v=N-1;while(prev[v]>0)v=prev[v];
              tx=pts[v][0];ty=pts[v][1];mag=1;dashAt=0;}}
          /* TNT continua sendo desvio local simples */
          for(const c of (ms.tnts||[])){if(c.dead)continue;
            if(Math.abs(b.x-c.x)<61&&Math.abs(b.y-c.y)<61){
              const side=(b.y-c.y)>=0?1:-1;
              ty=c.y+side*107;tx=b.x+(tx>=b.x?130:-130);mag=1;}}}
      }else if(m.id==='tanque'){
        const shotIn=ms.shots.find(sh=>dist(b.x,b.y,sh.x,sh.y)<230&&
          (b.x-sh.x)*sh.vx+(b.y-sh.y)*sh.vy>0);
        if(shotIn){const px=-shotIn.vy,py=shotIn.vx,pl=Math.hypot(px,py)||1;
          const side=(b.x-shotIn.x)*px+(b.y-shotIn.y)*py>0?1:-1;
          tx=b.x+px/pl*260*side;ty=b.y+py/pl*260*side;mag=1;
        }else if(near){
          const d=dist(b.x,b.y,near.x,near.y);
          if(b.dashCd<=0&&d<580){ // mira e atira (input aponta pro alvo)
            tx=near.x+near.vx*.22+Math.sin(Host.elapsed*2.7+b.phase*7)*95;
            ty=near.y+near.vy*.22+Math.cos(Host.elapsed*2.3+b.phase*5)*95;mag=1;dashAt=1e9;
          }else{ // orbita o inimigo a distância segura, usando os blocos
            const a=Math.atan2(b.y-near.y,b.x-near.x)+Math.sin(Host.elapsed*.7+b.phase)*.9;
            tx=clamp(near.x+Math.cos(a)*305,110,W-110);
            ty=clamp(near.y+Math.sin(a)*305,120,H-110);mag=.95;}
        }else{tx=W/2;ty=H/2;}
        for(const bl of ms.blocks){if(bl.dead)continue;
          if(dist(b.x,b.y,bl.x,bl.y)<bl.r+78){
            const side=(b.y-bl.y)>=0?1:-1;
            ty=bl.y+side*(bl.r+105);tx=b.x+(tx!=null&&tx>=b.x?150:-150);mag=1;}}
      }else if(m.id==='zumbi'){
        if(b.zombie){
          const prey=foes.filter(o=>!o.zombie);
          const tgt=nearest(b,prey);
          if(tgt){tx=tgt.x+tgt.vx*.16;ty=tgt.y+tgt.vy*.16;mag=1;
            const td=dist(b.x,b.y,tgt.x,tgt.y);
            // salta de média distância; de perto só encosta e infecta
            dashAt=(td>175&&td<310&&Math.random()<dt*.8)?1e9:0;}
          else{tx=W/2;ty=H/2;mag=.5;}
        }else{
          const zombies=foes.filter(o=>o.zombie);
          const z=nearest(b,zombies);
          const jumping=zombies.find(o=>o.zJump&&dist(b.x,b.y,o.x,o.y)<300);
          if(jumping){ // viu o aviso do salto: sai da linha do pulo
            const px=-jumping.zJump.dy,py=jumping.zJump.dx;
            const side=(b.x-jumping.x)*px+(b.y-jumping.y)*py>0?1:-1;
            tx=b.x+px*300*side+(b.x-jumping.x)*.8;
            ty=b.y+py*300*side+(b.y-jumping.y)*.8;mag=1;
            if(dist(b.x,b.y,jumping.x,jumping.y)<210)dashAt=1e9;
          }else if(z&&dist(b.x,b.y,z.x,z.y)<430){
            tx=b.x+(b.x-z.x)*2.2+(W/2-b.x)*.35;
            ty=b.y+(b.y-z.y)*2.2+(H/2-b.y)*.35;mag=1;
            if(dist(b.x,b.y,z.x,z.y)<195)dashAt=1e9;
          }else{tx=W/2+Math.sin(Host.elapsed*.7+b.phase)*340;
            ty=H/2+Math.cos(Host.elapsed*.9+b.phase)*200;mag=.6;}
        }
      }else if(m.id==='dinossauro'){
        /* runner top-down: bot desvia com o joystick (botThink seta input) */
        m.botThink(b,dt);continue;
      }else if(m.id==='pintor'){
        const cw=(W-80)/ms.cols,ch=(H-140)/ms.rows;
        let best=null,bs=1e18;
        for(let j=0;j<ms.rows;j++)for(let i=0;i<ms.cols;i++){
          const owner=ms.cells[j*ms.cols+i];
          if(owner===b)continue;
          const cx=40+i*cw+cw/2,cy=104+j*ch+ch/2;
          const score=dist(b.x,b.y,cx,cy)*(owner?1.25:.72);
          if(score<bs){bs=score;best={x:cx,y:cy};}}
        if(best){tx=best.x;ty=best.y;mag=1;}
        if(ms.bonus!=null){const bx=40+(ms.bonus%ms.cols)*cw+cw/2,
            by=104+Math.floor(ms.bonus/ms.cols)*ch+ch/2;
          if(dist(b.x,b.y,bx,by)<330){tx=bx;ty=by;mag=1;}}
        if(ms.powerups&&ms.powerups.length){
          const pu=nearest(b,ms.powerups);
          if(pu&&dist(b.x,b.y,pu.x,pu.y)<430){tx=pu.x;ty=pu.y;mag=1;}}
        if(near&&dist(b.x,b.y,near.x,near.y)<170){
          // mira no rival: leque de tinta nele e derruba a tinta dele
          tx=near.x;ty=near.y;mag=1;dashAt=170;}
        else if(b.dashCd<=0&&Math.random()<dt*.7){
          // cercado de casa de rival? joga o leque na direção do alvo
          const c=m.cellAt(b.x,b.y);
          let rivalPerto=0;
          if(c)for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
            const ii=c.i+di,jj=c.j+dj;
            if(ii<0||ii>=ms.cols||jj<0||jj>=ms.rows)continue;
            const ow=ms.cells[jj*ms.cols+ii];
            if(ow&&ow!==b)rivalPerto++;}
          if(rivalPerto>=3&&tx!=null)dashAt=1e9;}
      }else if(m.id==='banco'){
        /* botThink já seta input/ombrada: continue pra não zerar */
        m.botThink(b,dt);continue;
      }else if(m.id==='corrida'){
        /* mira num ponto à frente no centro da pista, com faixa própria;
           fora da pista, volta pro asfalto antes de acelerar */
        const look=b.offroad?8:18;
        const idx=(b.trackIdx+look)%TRACK.length,p=TRACK[idx],
          q=TRACK[(idx+4)%TRACK.length];
        const ang=Math.atan2(q.y-p.y,q.x-p.x);
        const lane=Math.sin(b.phase*3)*20;
        tx=p.x-Math.sin(ang)*lane;ty=p.y+Math.cos(ang)*lane;mag=1;
        /* turbo só em trecho reto e alinhado */
        const ahead=TRACK[(b.trackIdx+30)%TRACK.length];
        const curve=Math.abs(((Math.atan2(ahead.y-p.y,ahead.x-p.x)-ang+
          Math.PI*3)%(Math.PI*2))-Math.PI);
        if(!b.offroad&&curve<.42&&Math.abs(b.carSpd)>300&&
            b.dashCd<=0&&Math.random()<dt*.55)dashAt=1e9;
        /* rival colado do lado: empurrãozinho */
        if(near&&dist(b.x,b.y,near.x,near.y)<60&&
            Math.random()<dt*.5){tx=near.x;ty=near.y;dashAt=1e9;}
      }else if(m.id==='futebol'){
        const ball=ms.ball,goalX=m.goalFor(b.team);
        const mates=participants().filter(o=>o.team===b.team&&o!==b);
        const souMaisPerto=!mates.length||
          dist(b.x,b.y,ball.x,ball.y)<=
          Math.min(...mates.map(o=>dist(o.x,o.y,ball.x,ball.y)));
        const bolaComigo=dist(b.x,b.y,ball.x,ball.y)<86;
        if(ms.freeze>0){tx=b.x;ty=b.y;mag=.25;}
        else if(bolaComigo){
          /* conduz pro gol e chuta de perto, mirando nos cantos */
          tx=goalX;ty=H/2+6+Math.sin(b.phase*5)*52;mag=1;
          const dGoal=Math.abs(goalX-b.x);
          if(dGoal<440&&b.dashCd<=0&&Math.random()<dt*3.4)dashAt=1e9;
          else if(near&&dist(b.x,b.y,near.x,near.y)<92&&
              Math.random()<dt*1.6)dashAt=1e9;
        }else if(souMaisPerto){
          /* intercepta a bola */
          tx=ball.x+ball.vx*.18;ty=ball.y+ball.vy*.18;mag=1;
          const rival=foes.find(o=>dist(o.x,o.y,ball.x,ball.y)<80);
          if(rival&&dist(b.x,b.y,rival.x,rival.y)<112)dashAt=112;
        }else{
          /* sem a bola e longe: protege o gol / oferece apoio */
          const ownGoalX=b.team===0?96:W-96;
          const perigo=Math.abs(ball.x-ownGoalX)<430;
          tx=perigo?ownGoalX+(b.team===0?120:-120):
            W/2+(b.team===0?-190:190);
          ty=clamp(ball.y+(b.phase>3?90:-90),190,H-170);mag=.92;}
      }else if(m.id==='galinhas'){
        const C=CONFIG.galinhas,carry=b.carry?b.carry.length:0;
        const meuPen=b.pen;
        // plano com validade (não troca de ideia a cada frame)
        b.galPlanT=(b.galPlanT||0)-dt;
        if(b.galPlanT<=0){b.galPlanT=rand(1.4,2.8);
          const r=Math.random();
          const ladraoPen=ms.pens.some(p=>p.owner!==b&&
            ms.chickens.some(c=>c.state==='pen'&&c.owner===p.owner));
          const carregado=foes.some(o=>o.carry&&o.carry.length>=2);
          const temSolta=ms.chickens.some(c=>c.state==='free');
          // estoque fixo: acabaram as soltas, o bot parte pro roubo/caça
          b.galPlan=!temSolta?(r<.62&&ladraoPen?'roubar':
              carregado?'cacar':ladraoPen?'roubar':'pegar')
            :r<.55?'pegar':(r<.75&&carregado?'cacar':
            (ladraoPen?'roubar':'pegar'));}
        // ladrão no meu cercado: defende na ombrada
        const ladrao=foes.find(o=>meuPen&&m.insidePen(o,meuPen,14));
        const livrePerto=ms.chickens
          .filter(c=>c.state==='free'&&c.pickCd<=0)
          .sort((p,q)=>dist(b.x,b.y,p.x,p.y)/p.value-
            dist(b.x,b.y,q.x,q.y)/q.value)[0];
        if(ladrao&&dist(b.x,b.y,ladrao.x,ladrao.y)<540){
          tx=ladrao.x+ladrao.vx*.14;ty=ladrao.y+ladrao.vy*.14;
          mag=1;dashAt=108;
        }else if(carry>=C.capacidade||
            (carry>0&&(b.galPlan!=='pegar'||
              !livrePerto||dist(b.x,b.y,livrePerto.x,livrePerto.y)>300))){
          tx=meuPen.x;ty=meuPen.y;mag=1; // entrega no cercado
          if(near&&dist(b.x,b.y,near.x,near.y)<145)dashAt=1e9; // foge
        }else if(b.galPlan==='cacar'&&carry===0){
          const alvo=foes.filter(o=>o.carry&&o.carry.length>=2)
            .sort((p,q)=>dist(b.x,b.y,p.x,p.y)-dist(b.x,b.y,q.x,q.y))[0];
          if(alvo){tx=alvo.x+alvo.vx*.16;ty=alvo.y+alvo.vy*.16;
            mag=1;dashAt=106;}
          else b.galPlan='pegar';
        }else if(b.galPlan==='roubar'&&carry===0){
          // cercado rival mais cheio e perto: entra e encosta numa galinha
          let best=null,bs=1e18;
          for(const c of ms.chickens){
            if(c.state!=='pen'||c.owner===b||c.pickCd>0)continue;
            const score=dist(b.x,b.y,c.x,c.y)/c.value;
            if(score<bs){bs=score;best=c;}}
          if(best){tx=best.x;ty=best.y;mag=1;}
          else b.galPlan='pegar';
        }
        if(tx==null){ // pegar: intercepta a fuga (dourada atrai)
          if(livrePerto){
            const dCh=dist(b.x,b.y,livrePerto.x,livrePerto.y);
            const lead=clamp(dCh/345,.08,.5)*.55;
            tx=livrePerto.x+livrePerto.vx*lead+
              Math.sin(Host.elapsed*2.3+b.phase*7)*38;
            ty=livrePerto.y+livrePerto.vy*lead+
              Math.cos(Host.elapsed*2.7+b.phase*5)*38;mag=.94;
            // ombrada de raspão atordoa: bot usa quando tá perto
            if(livrePerto.moving&&!livrePerto.stunT&&dCh<125&&(b.botSkill||.85)>.8)dashAt=125;}
          else{tx=W/2+Math.sin(b.phase)*180;ty=H/2+Math.cos(b.phase)*110;
            mag=.7;}}
      }else if(m.id==='patos'){
        continue; /* botThink do modo caça arma e atira */
      }else if(m.id==='castelo'){
        continue; /* botThink do modo invade e defende */
      }else if(m.id==='katana'){
        continue; /* botThink do modo luta */
      }else if(m.id==='pirata'){
        continue; /* botThink do modo cava e rouba */
      }else if(m.id==='tenis'){
        continue; /* botThink do modo cobre a quadra */
      }else if(m.id==='avioes'){
        /* botThink do modo pilota no mode.update; sem este ramo o
           generico perseguia o vizinho e soltava caixa sozinho */
        continue;
      }else if(m.id==='obstaculos'){
        /* botThink do modo roda no mode.update (input + inversão);
           sem este ramo o genérico perseguia o vizinho da trilha ao
           lado e invertia a gravidade sozinho na ombrada aleatória */
        continue;
      }else if(near){tx=near.x;ty=near.y;dashAt=100;}
    }else{ // lobby/final: passeia e faz graça
      b.botT-=dt;
      if(b.botT<=0){b.botT=rand(1.2,2.6);b.botTx=rand(100,W-100);b.botTy=rand(130,H-90);
        if(Math.random()<.16)showEmote(b,irand(0,3));}
      tx=b.botTx;ty=b.botTy;mag=.55;
      if(near&&dist(b.x,b.y,near.x,near.y)<130&&Math.random()<dt*.25)dashAt=140;
    }
    if(tx==null){b.input={x:0,y:0};continue;}
    if(m&&m.id==='galinhas'&&!b.ghost)[tx,ty]=galRoute(b,tx,ty);
    let dx=tx-b.x,dy=ty-b.y;const d=Math.hypot(dx,dy)||1;
    dx/=d;dy/=d;
    /* zumbi: desvia dos obstaculos do cemiterio (repulsao + tangente
       pro lado do alvo) pra nao travar grudado neles */
    if(m&&m.id==='zumbi'&&ms&&ms.obstacles&&!b.ghost){
      for(const o of ms.obstacles){
        const ox=b.x-o.x,oy=b.y-o.y,od=Math.hypot(ox,oy)||1;
        const perto=Math.max(o.w,o.h)/2+105;
        if(od<perto){
          const f=(1-od/perto)*1.9;
          const lado=(dx*(-oy/od)+dy*(ox/od))>=0?1:-1;
          dx+=(ox/od)*f+(-oy/od)*lado*f*.85;
          dy+=(oy/od)*f+(ox/od)*lado*f*.85;}}
      const nd2=Math.hypot(dx,dy)||1;dx/=nd2;dy/=nd2;}
    const want={x:dx*mag,y:dy*mag};
    b.input={x:lerp(b.input.x,want.x,Math.min(1,dt*7)),y:lerp(b.input.y,want.y,Math.min(1,dt*7))};
    if(dashAt&&b.dashCd<=0&&d<dashAt&&Math.random()<dt*3.2){
      b.input={x:dx,y:dy};
      tryDash(b);}
  }
}

