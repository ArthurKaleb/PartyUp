'use strict';
/* ================= FUNDO =================
   Azul royal alegre em todas as telas (27/12/2026): losangos em tons
   de azul animados, combinando com as capas cartoon claras. */
(function(){const c=$('#bgfx'),x=c.getContext('2d');let W,H,parts=[],mix=1,lastT=0,layerCache=null;
  const cols=['#FF4F85','#42DDB0','#FFCA45','#FF9F45','#7757F5','#FFFFFF'];
  function rs(){W=c.width=innerWidth;H=c.height=innerHeight;layerCache=null;}
  addEventListener('resize',rs);rs();
  for(let i=0;i<80;i++)parts.push({x:Math.random(),y:Math.random(),s:rand(4,11),v:rand(.008,.03),
    r:rand(0,6.3),vr:rand(-.02,.02),col:pick(cols),ph:rand(0,6.3)});
  const confete=[];for(let i=0;i<95;i++)confete.push({x:Math.random(),y:Math.random(),
    s:rand(6,14),v:rand(.02,.055),r:rand(0,6.3),vr:rand(-.05,.05),col:pick(cols),
    ph:rand(0,6.3),shape:i%3});
  const nuvens=[];for(let i=0;i<7;i++)nuvens.push({x:Math.random(),y:.04+Math.random()*.3,
    s:rand(.7,1.5),v:rand(6,15)});
  const baloes=[];for(let i=0;i<6;i++)baloes.push({x:.06+i*.17+rand(-.03,.03),
    seed:Math.random(),v:rand(26,44),col:cols[i%cols.length],s:rand(.8,1.25),ph:rand(0,6.3)});
  const flores=[];for(let i=0;i<70;i++)flores.push({x:Math.random(),y:Math.random(),col:pick(cols)});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;


  /* Anti tela preta/travamento (26/12/2026): antes cada frame
     redesenhava ~170 losangos + 3 gradientes em tela cheia fora da
     partida — longtasks de 50-90ms (CPU estrangulada) disputando com
     a troca de tela. Agora: padrão de losangos pré-renderizado num
     tile (desliza igual, sem emenda), camadas estáticas em cache e
     teto de 30fps no fundo. Mesmo visual, custo de poucos drawImage. */
  const tileCache={};let lastDraw=0;
  function diamondTile(tons){
    const key=tons.join(',');
    if(tileCache[key])return tileCache[key];
    const c=document.createElement('canvas');c.width=96;c.height=156;
    const g=c.getContext('2d');
    const dia=(cx,cy,col)=>{g.fillStyle=col;g.beginPath();
      g.moveTo(cx,cy-78);g.lineTo(cx+48,cy);g.lineTo(cx,cy+78);
      g.lineTo(cx-48,cy);g.closePath();g.fill();};
    [[0,0],[96,0],[0,156],[96,156]].forEach(([cx,cy])=>dia(cx,cy,tons[0]));
    [[48,78],[-48,78],[144,78]].forEach(([cx,cy])=>dia(cx,cy,tons[1]));
    tileCache[key]=c;return c;}
  function layers(){
    if(layerCache)return layerCache;
    const mk=fn=>{const c=document.createElement('canvas');
      c.width=W;c.height=H;fn(c.getContext('2d'));return c;};
    const vinheta=g=>{const vg=g.createLinearGradient(0,0,0,H);
      vg.addColorStop(0,'rgba(147,197,253,.16)');
      vg.addColorStop(1,'rgba(10,30,90,.38)');
      g.fillStyle=vg;g.fillRect(0,0,W,H);};
    layerCache={
      baseEscuro:mk(g=>{const gr=g.createLinearGradient(0,0,0,H);
        gr.addColorStop(0,'#2f6bff');gr.addColorStop(.55,'#1d4ed8');
        gr.addColorStop(1,'#1e40af');g.fillStyle=gr;g.fillRect(0,0,W,H);}),
      baseClaro:mk(g=>{const gr=g.createLinearGradient(0,0,0,H);
        gr.addColorStop(0,'#2f6bff');gr.addColorStop(.55,'#1d4ed8');
        gr.addColorStop(1,'#1e40af');g.fillStyle=gr;g.fillRect(0,0,W,H);}),
      overEscuro:mk(g=>{vinheta(g);
        const glow=g.createRadialGradient(W/2,H*.3,10,W/2,H*.3,Math.min(W,H)*.85);
        glow.addColorStop(0,'rgba(147,197,253,.28)');
        glow.addColorStop(.5,'rgba(56,189,248,.14)');
        glow.addColorStop(1,'rgba(56,189,248,0)');
        g.fillStyle=glow;g.fillRect(0,0,W,H);}),
      overClaro:mk(vinheta)};
    return layerCache;}
  function stack(base,tons,over,t,alpha){
    const L=layers();
    x.globalAlpha=alpha;x.drawImage(L[base],0,0);
    const ox=((t||0)*0.028)%96,oy=((t||0)*0.016)%156;
    x.save();x.translate(ox-96,oy-156);
    x.fillStyle=x.createPattern(diamondTile(tons),'repeat');
    x.globalAlpha=alpha*(0.96+0.04*Math.sin((t||0)/1100));
    x.fillRect(0,0,W+192,H+312);x.restore();
    x.globalAlpha=alpha;x.drawImage(L[over],0,0);x.globalAlpha=1;}
  function fundoEscuro(t){stack('baseEscuro',['#2b63f2','#2456dd'],'overEscuro',t,1);}
  function fundoClaro(t){
    // tela inicial: só o padrão de losangos azuis animado
    // (sem balões, sem mar, sem confete — pedido do Luciano)
    stack('baseClaro',['#2b63f2','#2456dd'],'overClaro',t,1);}
  (function loop(t){requestAnimationFrame(loop);
    if(document.hidden)return;
    /* Performance (26/12/2026): em partida no host (e no controle do
       celular) o fundo congela — repintar a tela cheia atrás da arena
       custava ~17 FPS. O último quadro fica como está; ao voltar pro
       lobby/menu a animação retoma de onde parou. */
    const emPartida=($('#scr-host').classList.contains('on')&&
        $('#lobby-panel').style.display==='none')||
      $('#scr-pad').classList.contains('on');
    if(emPartida){lastT=t;return;}
    if(t-lastDraw<33)return; // fundo a 30fps: losango desliza igual
    lastDraw=t;
    const dt=Math.min(.05,(t-lastT)/1000||0);lastT=t;
    const target=$('#scr-menu').classList.contains('on')?1:0;
    mix+=clamp(target-mix,-dt*2.4,dt*2.4);
    if(mix<1)fundoEscuro(reduced?0:t);
    if(mix>0){x.save();x.globalAlpha=mix;fundoClaro(reduced?0:t);x.restore();}
  })(0);
})();

