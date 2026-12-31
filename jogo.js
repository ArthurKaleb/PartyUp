'use strict';
/* ================= ESCOLHA DE JOGOS (grid) ================= */
const MODE_ACCENT={bomba:'#FF4F85',tanque:'#52d273',
  zumbi:'#2ed573',dinossauro:'#35B6D9',pintor:'#2ee66b',galinhas:'#FFB03D',
  banco:'#2ED573',corrida:'#FF6B35',futebol:'#00C2FF',basquete:'#FF7A1A',prisao:'#FFCA45',
  obstaculos:'#FF8A1E',pizza:'#FF7A1A'};
let pickEditing=false,pickShortcut=null;
function modeById(id){return MODES.find(m=>m.id===id);}
function buildPick(){
  $('#pick-grid').innerHTML=MODES.map((m,i)=>
    '<button type="button" class="game-card" data-mode="'+m.id+'" aria-pressed="false" '+
    'aria-label="'+esc(m.name)+': '+esc(m.objective)+'" '+
    'style="--acc:'+MODE_ACCENT[m.id]+';animation-delay:'+(i*45)+'ms">'+
    '<span class="thumb"><canvas width="320" height="180" aria-hidden="true"></canvas>'+
    '<img class="capa" src="jogos/'+m.id+'.webp" alt="" loading="eager" decoding="async" onerror="this.remove()"></span>'+
    '<span class="chip">'+m.time+'s</span>'+
    '<span class="badge" aria-hidden="true">✓</span>'+
    '<span class="ginfo"><span class="gname">'+esc(m.name)+'</span>'+
    '<span class="gdesc">'+esc(m.objective)+'</span></span></button>').join('');
  $$('#pick-grid .game-card').forEach(card=>{
    card.onclick=()=>togglePick(card.dataset.mode);});
}
function openPick(editing){
  pickEditing=!!editing;
  const ids=MODES.map(m=>m.id);
  pickShortcut=(Host.selected.length===ids.length&&
    Host.selected.every((id,i)=>id===ids[i]))?'completa':null;
  show('scr-pick');syncPickUI();
  if(window.Trilhas)Trilhas.tocar('tutorial',.8);
  /* thumbs uma vez só, depois da tela pintar (anti tela preta) */
  requestAnimationFrame(()=>setTimeout(drawPickThumbs,0));
}
function togglePick(id){
  const i=Host.selected.indexOf(id);
  if(i>=0){Host.selected.splice(i,1);Sound.deselect();}
  else{Host.selected.push(id);Sound.select();}
  pickShortcut=null;syncPickUI();
}
$$('.pick-shortcuts button,#pick-clear').forEach(b=>{b.onclick=()=>{
  const k=b.dataset.short,ids=MODES.map(m=>m.id);
  if(k==='completa')Host.selected=ids;
  else if(k==='rapida')Host.selected=ids.sort(()=>Math.random()-.5).slice(0,4);
  else if(k==='aleatorio')Host.selected=ids.sort(()=>Math.random()-.5);
  else Host.selected=[];
  pickShortcut=k==='limpar'?null:k;
  if(k==='limpar')Sound.back();else Sound.confirm();
  syncPickUI();
};});
$('#pick-back').onclick=()=>{Sound.back();
  show(pickEditing?'scr-host':'scr-menu');if(pickEditing)fitArena();
  if(window.Trilhas)Trilhas.tocar(pickEditing?'lobby':'tutorial',pickEditing?1:.8);};
$('#pick-confirm').onclick=()=>{
  if(!Host.selected.length){Sound.error();return;}
  Sound.start();
  if(pickEditing){updateQueueSummary();show('scr-host');fitArena();
    toast('Jogos atualizados: '+Host.selected.length+' na fila!');}
  else createRoom();
};
$('#change-games').onclick=()=>{Sound.resume();Sound.click();openPick(true);};
function syncPickUI(){
  $$('#pick-grid .game-card').forEach(card=>{
    const i=Host.selected.indexOf(card.dataset.mode);
    card.classList.toggle('sel',i>=0);
    card.setAttribute('aria-pressed',i>=0?'true':'false');
  });
  $$('.pick-shortcuts button,#pick-clear').forEach(b=>
    b.classList.toggle('sel',b.dataset.short===pickShortcut));
  const n=Host.selected.length,btn=$('#pick-confirm');
  btn.disabled=n===0;
  btn.textContent=n===0?'ESCOLHA UM JOGO':
    (pickEditing?'SALVAR JOGOS ▶':'CRIAR SALA ▶')+' ('+n+(n===1?' JOGO':' JOGOS')+')';
  $('#pick-summary').innerHTML=n===0?
    '<span class="sum-lab">Toque num cartão pra escolher!</span>':
    '<b class="sum-lab">'+n+(n===1?' jogo':' jogos')+' na rodada:</b> '+
    Host.selected.map((id,i)=>'<span class="sum-chip"><i>'+(i+1)+'</i>'+esc(modeById(id).name)+'</span>').join('');
}
function updateQueueSummary(){
  const list=$('#queue-list');if(!list)return;
  list.innerHTML=Host.selected.length?Host.selected.map(id=>
    '<div class="queue-item"><span>'+esc(modeById(id).name)+'</span></div>').join('')
    :'<div class="queue-item">Nenhum jogo escolhido</div>';
}

/* Miniaturas pixel art de cada modo, desenhadas com os heróis do jogo. */
const THUMB_HEROES=[
  {shape:'square',color:'pink',face:'feliz',hat:'chapeu-de-festa'},
  {shape:'circle',color:'cyan',face:'padrao',hat:'um-bone'},
  {shape:'triangle',color:'yellow',face:'raiva',hat:'nenhum'},
  {shape:'capsule',color:'green',face:'desconfiado',hat:'coroa'},
  {shape:'prism',color:'purple',face:'robo',hat:'mago'},
  {shape:'square',color:'orange',face:'ciclope',hat:'antenas'}];
let thumbsDone=false;
function drawPickThumbs(){
  if(thumbsDone)return;
  const imgsProntas=[...FACES,...HATS].every(it=>{if(!it.src)return true;
    const i=loadImg(it.src);return i&&i.complete&&i.naturalWidth;});
  $$('#pick-grid .game-card').forEach(card=>{
    const c=card.querySelector('canvas');
    if(c){const x=c.getContext('2d');drawThumb(x,card.dataset.mode);thumbGlow(x,card.dataset.mode);}
  });
  if(imgsProntas)thumbsDone=true;
  else setTimeout(drawPickThumbs,600); // rostos/chapéus terminando de carregar
}
/* acabamento das capas: glow, bokeh desfocado e vinheta — personagens intactos */
function thumbGlow(x,id){
  const w=320,h=180;
  const rnd=i=>{const v=Math.sin(i*91.7+id.length*57.3)*24634.6;return v-Math.floor(v);};
  const cols=['#FF4F85','#42DDB0','#FFCA45','#7757F5','#29A8E8'];
  x.save();x.globalCompositeOperation='lighter';
  const g=x.createRadialGradient(w/2,h*.42,10,w/2,h*.42,w*.62);
  g.addColorStop(0,'rgba(255,255,255,.20)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){const px=rnd(i)*w,py=rnd(i+30)*h,r=8+rnd(i+60)*22;
    const b=x.createRadialGradient(px,py,0,px,py,r);
    b.addColorStop(0,cols[i%5]+'55');b.addColorStop(1,cols[i%5]+'00');
    x.fillStyle=b;x.beginPath();x.arc(px,py,r,0,7);x.fill();}
  x.restore();
  const v=x.createRadialGradient(w/2,h/2,h*.42,w/2,h/2,w*.72);
  v.addColorStop(0,'rgba(16,14,36,0)');v.addColorStop(1,'rgba(16,14,36,.30)');
  x.fillStyle=v;x.fillRect(0,0,w,h);
}
function drawThumb(x,id){
  const w=320,h=180,ink='#100E24';
  const rnd=i=>{const v=Math.sin(i*127.1+id.length*311.7)*43758.5453;return v-Math.floor(v);};
  const bg=(c1,c2)=>{const g=x.createLinearGradient(0,0,0,h);
    g.addColorStop(0,c1);g.addColorStop(1,c2);x.fillStyle=g;x.fillRect(0,0,w,h);
    x.fillStyle='rgba(255,243,214,.07)';
    for(let i=0;i<w;i+=32)for(let j=0;j<h;j+=32)if(((i+j)/32)%2===0)x.fillRect(i,j,16,16);
    const cols=['#FF4F85','#42DDB0','#FFCA45','#FF9F45'];
    for(let i=0;i<22;i++){x.fillStyle=cols[i%4];x.globalAlpha=.55;
      x.fillRect(rnd(i)*w,rnd(i+40)*h,7,4);}
    x.globalAlpha=1;};
  const hero=(i,px,py,size,tilt)=>drawHero(x,THUMB_HEROES[i%THUMB_HEROES.length],
    px,py,size,{tilt:tilt||0});
  const ell=(cx,cy,rx,ry,col,lw)=>{x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,7);
    x.fillStyle=col;x.fill();if(lw){x.lineWidth=lw;x.strokeStyle=ink;x.stroke();}};
  const circ=(cx,cy,r,col,lw)=>{x.beginPath();x.arc(cx,cy,r,0,7);
    x.fillStyle=col;x.fill();if(lw){x.lineWidth=lw;x.strokeStyle=ink;x.stroke();}};
  const rect=(rx,ry,rw,rh,col,lw)=>{x.fillStyle=col;x.fillRect(rx,ry,rw,rh);
    if(lw){x.lineWidth=lw;x.strokeStyle=ink;x.strokeRect(rx,ry,rw,rh);}};
  const star=(cx,cy,s,col)=>{x.beginPath();
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?s*.48:s;
      const px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;
      i?x.lineTo(px,py):x.moveTo(px,py);}
    x.closePath();x.fillStyle=col;x.fill();x.lineWidth=3;x.strokeStyle=ink;x.stroke();};
;
  const bang=(px,py,col,size)=>{x.font=(size||26)+'px "Fredoka"';
    x.textAlign='center';x.fillStyle=ink;x.fillText('!',px+3,py+3);
    x.fillStyle=col;x.fillText('!',px,py);};

  if(id==='bomba'){
    bg('#2a0a3d','#18062a');
    x.lineWidth=10;x.strokeStyle='#ff4757';x.strokeRect(10,10,w-20,h-20);
    circ(160,66,36,'#1c1c2e',5);
    circ(146,52,10,'rgba(255,243,214,.5)');
    x.strokeStyle='#FFCA45';x.lineWidth=5;x.beginPath();
    x.moveTo(160,32);x.quadraticCurveTo(178,12,196,20);x.stroke();
    star(202,20,15,'#FFCA45');star(202,20,7,'#FF9F45');
    hero(2,160,132,54);
    hero(0,58,124,46,-.35);hero(1,262,124,46,.35);
    bang(58,74,'#ff4757');bang(262,74,'#ff4757');
  }
else if(id==='tanque'){
    bg('#1d2b1a','#101c0e');
    circ(160,96,40,'#5b6b4c',5);circ(160,96,24,'#6e815c',4);
    x.strokeStyle='#3c4a33';x.lineWidth=6;
    x.beginPath();x.moveTo(144,80);x.lineTo(176,112);x.moveTo(176,80);x.lineTo(144,112);x.stroke();
    circ(52,52,24,'#5b6b4c',4);circ(272,140,24,'#5b6b4c',4);
    hero(0,86,128,52);hero(1,238,66,52);
    x.strokeStyle=ink;x.lineWidth=11;x.lineCap='round';
    x.beginPath();x.moveTo(86,128);x.lineTo(122,112);x.stroke();
    x.beginPath();x.moveTo(238,66);x.lineTo(204,80);x.stroke();
    x.strokeStyle='#FFCA45';x.lineWidth=5;
    x.beginPath();x.moveTo(126,110);x.lineTo(146,102);x.stroke();
    x.beginPath();x.moveTo(198,82);x.lineTo(180,88);x.stroke();
    circ(152,100,7,'#FFCA45',3);star(128,106,13,'#FF9F45');
    hero(3,160,152,44);
  }else if(id==='dinossauro'){
    /* top-down: clareira de areia, mata em cima/baixo, dino à esquerda */
    bg('#174A24','#123B1C');
    x.fillStyle='#E2BC82';x.fillRect(0,36,w,108);
    x.fillStyle='rgba(185,143,82,.35)';
    for(let i=0;i<26;i++){x.beginPath();
      x.ellipse(20+rnd(i)*(w-40),46+rnd(i+50)*88,7,4,rnd(i+9)*3,0,7);x.fill();}
    const copaT=(px,py,r)=>{for(let i=0;i<6;i++){
      const a=i/6*6.283,cx=px+Math.cos(a)*r*.5,cy=py+Math.sin(a)*r*.36;
      circ(cx,cy,r*.55,i%2?'#37B75C':'#2E9E4F');}circ(px,py,r*.62,'#4CCB6B');};
    for(let px=4;px<w+30;px+=50){copaT(px,26,29);copaT(px+25,h-16,31);}
    /* caixotes no caminho */
    for(const[cx,cy]of[[222,72],[276,122]]){
      rect(cx-16,cy-16,32,32,'#C98A4B',4);
      x.strokeStyle='#7E5226';x.lineWidth=3.2;
      x.strokeRect(cx-10,cy-10,20,20);
      x.beginPath();x.moveTo(cx-10,cy-10);x.lineTo(cx+10,cy+10);
      x.moveTo(cx+10,cy-10);x.lineTo(cx-10,cy+10);x.stroke();
      x.fillStyle='#3D6E9E';
      for(const[sx,sy]of[[-1,-1],[1,-1],[-1,1],[1,1]])
        x.fillRect(cx+sx*16-(sx>0?8:0),cy+sy*16-(sy>0?8:0),8,8);}
    /* anquilossauro azul gigante entrando pela esquerda */
    drawDino(x,{x:92,y:92,ang:.05,legPhase:2.2,biteT:.3,chewT:0,
      open:.75,scale:.44},1.4);
    hero(0,214,104,44,-.25);hero(1,266,88,42,.2);hero(3,238,138,40,-.12);
    bang(292,52,'#FF4757',24);
  }else if(id==='galinhas'){
    bg('#3E8E2E','#2A6B1F');
    ell(160,100,118,60,'#C9974F',5);
    ell(160,100,92,45,'#E3B878');
    const penCols=['#FF4F85','#3d7bff','#FFCA45','#42DDB0'];
    [[8,8],[248,8],[8,126],[248,126]].forEach((p,i)=>{
      rect(p[0],p[1],64,46,'#F2D49B',4);
      x.lineWidth=5;x.strokeStyle=penCols[i];
      x.strokeRect(p[0],p[1],64,46);
      for(let px=p[0]+10;px<p[0]+64;px+=18){
        circ(px,p[1],5,penCols[i],2.5);circ(px,p[1]+46,5,penCols[i],2.5);}});
    drawChicken(x,40,38,.68,1,false,1,{peckT:1,moving:false,phase:5});
    drawChicken(x,280,152,.68,-1,false,1,{peckT:1,moving:false,phase:6});
    // bando no centro + dourada em destaque
    drawChicken(x,118,86,1.1,1,false,1.3,{peckT:-1,moving:false,phase:1});
    drawChicken(x,160,112,1.15,-1,false,2.1,{peckT:1,moving:true,runPh:2,phase:2});
    drawChicken(x,202,78,1.2,1,true,0.7,{peckT:1,moving:true,runPh:4,phase:3});
    hero(0,104,148,52);hero(1,216,148,52,-.15);
    drawChicken(x,104,104,.9,1,false,2.8,{peckT:1,moving:true,runPh:1,phase:7});
    drawChicken(x,98,88,.8,-1,false,1.9,{peckT:1,moving:true,runPh:3,phase:8});
    bang(254,80,'#FFCA45',26);
  }else if(id==='pintor'){
    bg('#10101f','#080814');
    const cols=['#ff4757','#3d7bff','#FFCA45','#2ed573','#FF4F85','#42DDB0'];
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      const painted=rnd(i*7+j*13)>.42;
      rect(22+i*35,30+j*34,31,30,
        painted?cols[Math.floor(rnd(i+j*3)*6)]:((i+j)%2?'#23233d':'#2b2b4a'),3);}
    hero(0,104,108,50);hero(3,216,96,50,.15);hero(1,164,146,44);
    circ(258,42,13,'#FF4F85',3);circ(64,150,11,'#42DDB0',3);
  }else if(id==='banco'){
    /* rua top-down: carros de fuga à esquerda, viatura no meio,
       banco aberto com cofre à direita (igual à partida) */
    const night=x.createLinearGradient(0,0,0,h);
    night.addColorStop(0,'#2E2A5E');night.addColorStop(1,'#1D1B40');
    x.fillStyle=night;x.fillRect(0,0,w,h);
    /* estacionamento + vagas */
    x.fillStyle='#333866';x.fillRect(0,0,86,h);
    x.strokeStyle='rgba(255,243,214,.8)';x.lineWidth=3;x.lineCap='round';
    for(const sy of[46,134]){x.beginPath();x.moveTo(4,sy-30);x.lineTo(84,sy-30);
      x.stroke();x.beginPath();x.moveTo(4,sy+30);x.lineTo(84,sy+30);x.stroke();}
    /* rua escura com tracejada e faixa de pedestre */
    x.fillStyle='#2A2E45';x.fillRect(96,0,104,h);
    x.fillStyle='#9AA3B8';x.fillRect(86,0,10,h);x.fillRect(200,0,10,h);
    x.fillStyle='#FFCA45';
    for(let py=8;py<h-16;py+=30)x.fillRect(146,py,5,17);
    x.fillStyle='rgba(244,241,232,.85)';
    for(let px=104;px<192;px+=22)x.fillRect(px,124,14,24);
    /* interior do banco iluminado */
    x.fillStyle='#EFE3C8';x.fillRect(218,0,w-218,h);
    x.strokeStyle='rgba(160,142,104,.5)';x.lineWidth=2;
    for(let px=218;px<w;px+=26){x.beginPath();x.moveTo(px,0);x.lineTo(px,h);x.stroke();}
    for(let py=0;py<h;py+=26){x.beginPath();x.moveTo(218,py);x.lineTo(w,py);x.stroke();}
    x.fillStyle='#96283A';x.fillRect(210,76,74,28);
    x.strokeStyle='rgba(255,202,69,.85)';x.lineWidth=2.5;
    x.strokeRect(214,80,66,20);
    /* fachada de pedra com entrada no meio */
    x.fillStyle='#CBBFA4';x.fillRect(206,0,14,72);x.fillRect(206,108,14,72);
    x.lineWidth=3;x.strokeStyle='#57492F';
    x.strokeRect(206,0,14,72);x.strokeRect(206,108,14,72);
    x.fillStyle='#FFCA45';x.fillRect(204,68,18,6);x.fillRect(204,106,18,6);
    /* balcões + pilhas de dinheiro/ouro */
    for(const by of[34,134]){rect(228,by,46,15,'#7A4C22',3);
      rect(230,by+2,42,5,'#E8D9B8');}
    bancoDrawLoot(x,240,68,{gold:false,phase:1},1,.66);
    bancoDrawLoot(x,244,114,{gold:true,phase:2},1,.66);
    /* cofre gigante aberto */
    circ(290,90,30,'#64748B',4);circ(290,90,22,'#E8B84B',3.5);
    bancoDrawLoot(x,290,97,{gold:true,phase:3},1,.55);
    x.font='700 14px Fredoka';x.textAlign='center';x.fillStyle='#7A4C00';
    x.fillText('$',290,80);
    x.fillStyle='#171233';rrPath(x,238,4,76,19,6);x.fill();
    x.lineWidth=2.5;x.strokeStyle='#FFCA45';rrPath(x,238,4,76,19,6);x.stroke();
    x.font='700 12px Fredoka';x.fillStyle='#FFCA45';
    x.fillText('🏦 BANCO',276,17);
    /* carros de fuga coloridos (sprites da partida) */
    x.drawImage(bancoCarSprite('#FF4F85'),-26,10,128,68);
    x.drawImage(bancoCarSprite('#00C2FF'),-26,102,128,68);
    x.font='700 13px Fredoka';x.textAlign='center';
    x.fillStyle='#FFFFFF';x.fillText('$7',36,48);x.fillText('$4',36,140);
    /* viatura patrulhando com giroflex */
    const cone=x.createLinearGradient(128,86,128,150);
    cone.addColorStop(0,'rgba(255,240,180,.4)');
    cone.addColorStop(1,'rgba(255,240,180,0)');
    x.fillStyle=cone;x.beginPath();x.moveTo(114,86);x.lineTo(142,86);
    x.lineTo(158,152);x.lineTo(98,152);x.closePath();x.fill();
    x.drawImage(bancoPoliceSprite(1),98,-14,60,95);
    circ(121,34,6.5,'#FF2D46',2.5);circ(136,34,6.5,'#3C6EFF',2.5);
    x.fillStyle='rgba(255,255,255,.9)';
    circ(119,32,2.2,'#FFFFFF');circ(134,32,2.2,'#FFFFFF');
    /* heróis: um fugindo com o saco, outro saindo do banco */
    hero(0,172,112,44,-.14);
    bancoDrawSack(x,172,82,{gold:false,phase:1},1,.86);
    hero(3,240,92,40,.12);
    bancoDrawSack(x,240,64,{gold:true,phase:2},1,.78);
    bang(186,34,'#FF4757',21);
  }else if(id==='prisao'){
    /* labirinto noturno: celas coloridas, paredes de metal, laser,
       guarda com lanterna e herói com a chave */
    bg('#16294F','#0D1A36');
    rect(38,14,244,152,'#1B3468',3);
    const padCols=['#FFCA45','#35C4FF','#FF4757','#2ED573'];
    [[44,20],[238,20],[44,118],[238,118]].forEach((p,i)=>{
      rect(p[0],p[1],38,34,padCols[i],3);});
    const wall=(wx,wy,w,h)=>{rect(wx,wy,w,h,'#9AA7BD',2.5);
      x.fillStyle='#5A6478';
      for(let px=wx+7;px<wx+w-3;px+=13){x.beginPath();x.arc(px,wy+h/2,1.8,0,7);x.fill();}};
    wall(92,20,9,52);wall(219,20,9,52);wall(92,108,9,58);wall(219,108,9,58);
    wall(44,64,38,9);wall(238,64,38,9);wall(44,104,38,9);wall(238,104,38,9);
    wall(128,52,52,9);wall(140,116,52,9);wall(104,86,9,34);wall(207,58,9,34);
    /* laser vertical vermelho */
    x.strokeStyle='rgba(255,45,70,.35)';x.lineWidth=9;x.lineCap='round';
    x.beginPath();x.moveTo(196,74);x.lineTo(196,108);x.stroke();
    x.strokeStyle='#FF2D46';x.lineWidth=3.5;
    x.beginPath();x.moveTo(196,74);x.lineTo(196,108);x.stroke();
    /* guarda robô com cone de lanterna */
    const cone=x.createRadialGradient(128,92,4,128,92,62);
    cone.addColorStop(0,'rgba(255,230,150,.5)');
    cone.addColorStop(1,'rgba(255,210,90,0)');
    x.fillStyle=cone;x.beginPath();x.moveTo(128,92);
    x.arc(128,92,62,-.5,.5);x.closePath();x.fill();
    circ(122,92,15,'#2E7CD6',3);circ(118,92,5,'#FF4757',2);
    circ(136,92,5,'#FFE98A',2);
    /* chave dourada + heróis */
    circ(238,92,8,'#FFCA45',2.5);rect(244,89,18,6,'#FFCA45',2);
    hero(2,66,92,42,-.15);hero(1,262,52,40,.18);hero(3,160,140,42);
    bang(84,44,'#FFCA45',20);
  }else if(id==='corrida'){
    bg('#46A832','#2E7A20');
    x.lineJoin=x.lineCap='round';
    const TP=[[182,45],[242,45],[270,55],[284,79],[275,103],[246,117],
      [215,113],[200,126],[209,146],[176,155],[113,155],[76,149],
      [56,126],[56,100],[73,80],[108,74],[139,79],[158,63],[165,46]];
    const pista=()=>{x.beginPath();TP.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));
      x.closePath();};
    pista();x.lineWidth=31;x.strokeStyle='#F4F1E8';x.stroke();
    x.lineWidth=31;x.strokeStyle='#D93A4A';x.lineCap='butt';
    for(let i=0;i<TP.length;i+=2){x.beginPath();x.moveTo(TP[i][0],TP[i][1]);
      x.lineTo(TP[(i+1)%TP.length][0],TP[(i+1)%TP.length][1]);x.stroke();}
    x.lineCap='round';pista();x.lineWidth=26;x.strokeStyle='#646A7C';x.stroke();
    x.setLineDash([8,10]);pista();x.lineWidth=2.5;
    x.strokeStyle='rgba(255,255,255,.7)';x.stroke();x.setLineDash([]);
    for(let r2=0;r2<4;r2++)for(let c2=0;c2<2;c2++){
      x.fillStyle=(r2+c2)%2?ink:'#FFFFFF';x.fillRect(178+c2*6,33+r2*6.5,6,6.5);}
    const carro=(cx,cy,ang,col)=>{x.save();x.translate(cx,cy);x.rotate(ang);
      x.fillStyle='#1C1C2E';
      [[-10,-9],[10,-9],[-10,9],[10,9]].forEach(w=>rect(w[0]-5,w[1]-3,10,7,'#1C1C2E',2));
      rect(-17,-10,34,20,col,3);rect(-8,-7,16,14,'#23233D',2);
      x.fillStyle='rgba(255,255,255,.9)';x.fillRect(-15,-2,30,4);x.restore();};
    carro(228,45,0,'#FF6B35');carro(120,77,3.1,'#00C2FF');
    carro(282,82,-1.5,'#FFCA45');
    hero(0,228,28,28);hero(3,120,60,24);
    circ(46,34,15,'#2E7A20',3);circ(296,158,16,'#2E7A20',3);
    circ(170,112,13,'#2E7A20',3);
  }else if(id==='obstaculos'){
    /* caverna marrom, 4 trilhas entre vigas escuras, caixas laranja
       no chão/teto, grama embaixo, herói de cabeça pra baixo */
    bg('#7d705c','#655845');
    const beams=[[26,38],[74,86],[122,134],[170,180]];
    for(const[y0,y1]of beams)rect(0,y0,w,y1-y0,'#0a1030');
    rect(0,158,w,12,'#68c420');
    const caixa=(cx,cy)=>{rect(cx-15,cy-15,30,30,'#E87722',3.5);
      x.strokeStyle='#B85A14';x.lineWidth=4.5;
      x.strokeRect(cx-9,cy-9,18,18);
      x.beginPath();x.moveTo(cx-9,cy-9);x.lineTo(cx+9,cy+9);
      x.moveTo(cx+9,cy-9);x.lineTo(cx-9,cy+9);x.stroke();};
    caixa(238,23);caixa(286,59);caixa(252,107);caixa(292,143);
    caixa(196,59);caixa(210,143);
    hero(0,86,60,42);hero(1,150,46,42,Math.PI);
    hero(2,104,112,42,Math.PI);hero(3,168,146,42);
    bang(300,24,'#FF8A1E',24);
  }else if(id==='futebol'){
    bg('#3A3568','#2B2A55');
    for(let i=0;i<8;i++){x.fillStyle=i%2?'#5FA85C':'#6FB96A';
      x.fillRect(18+i*36,36,36,122);}
    x.strokeStyle='rgba(255,255,255,.92)';x.lineWidth=4;
    x.strokeRect(30,46,260,102);
    x.beginPath();x.moveTo(160,46);x.lineTo(160,148);x.stroke();
    x.beginPath();x.arc(160,97,30,0,7);x.stroke();
    x.strokeRect(30,68,42,58);x.strokeRect(248,68,42,58);
    rect(14,72,16,50,'rgba(255,255,255,.35)',3);
    rect(290,72,16,50,'rgba(255,255,255,.35)',3);
    circ(160,97,17,'#FFFFFF',4);circ(160,97,6,'#23233D');
    hero(0,104,104,50);hero(1,222,92,50,-.2);hero(3,160,146,42);
    x.font='700 22px Fredoka';x.textAlign='center';
    x.fillStyle=ink;x.fillText('GOOOL!',163,29);
    x.fillStyle='#FFCA45';x.fillText('GOOOL!',160,26);
  }else if(id==='basquete'){
    bg('#565B6B','#3E4353');
    rect(96,14,128,44,'#F5C400');rect(96,58,128,52,'#57B81E');
    rect(96,110,128,56,'#C93A26');
    x.lineWidth=4;x.strokeStyle=ink;x.strokeRect(96,14,128,152);
    x.font='700 30px Fredoka';x.textAlign='center';x.fillStyle='#FFFFFF';
    x.fillText('x1',160,48);x.fillText('x2',160,94);x.fillText('x3',160,146);
    rect(126,6,68,12,'#FFFFFF',3);
    circ(160,34,17,'rgba(255,255,255,.35)',5);
    x.strokeStyle='#FF5A1F';x.lineWidth=5;
    x.beginPath();x.arc(160,34,17,0,7);x.stroke();
    const carroB=(cx,cy,ang,col)=>{x.save();x.translate(cx,cy);x.rotate(ang);
      rect(-30,-14,60,28,col,3);rect(-13,-10,24,20,'#23233D',2);x.restore();};
    carroB(52,52,-.6,'#FF2E9A');carroB(52,128,-.6,'#00B7EB');
    carroB(268,52,.6,'#00D5E8');carroB(268,128,.6,'#7B2FF7');
    circ(28,24,24,'#2FA84F',3);circ(292,24,24,'#2FA84F',3);
    circ(28,158,24,'#2FA84F',3);circ(292,158,24,'#2FA84F',3);
    circ(196,84,13,'#FF7A1A',3);circ(128,128,13,'#FF7A1A',3);
    hero(0,150,116,46);hero(1,206,140,44,-.2);hero(3,116,72,42);
  }else if(id==='pizza'){
    /* cozinha top-down: xadrez bege, bancadas nos cantos, forno
       no centro e herói carregando pizza (igual à partida) */
    x.fillStyle='#46A832';x.fillRect(0,0,w,h);
    x.fillStyle='#EFDCBC';x.fillRect(72,0,w-144,h);
    x.fillStyle='#E2C79C';
    for(let i=0;i<8;i++)for(let j2=0;j2<6;j2++)
      if((i+j2)%2===0)x.fillRect(72+i*22,j2*30,22,30);
    circ(34,36,24,'#2E9E4F');circ(30,138,26,'#37B75C');
    circ(286,36,24,'#2E9E4F');circ(290,138,26,'#37B75C');
    const bancada=(bx,by,col)=>{
      rect(bx,by,64,21,'#B97838',3);
      x.lineWidth=3.5;x.strokeStyle=col;x.strokeRect(bx,by,64,21);
      rect(bx+8,by+4,16,13,'#E8C898',2);
      rect(bx+40,by+4,16,13,'#E8C898',2);};
    bancada(84,16,'#FFCA45');bancada(172,16,'#00C2FF');
    bancada(84,143,'#FF4757');bancada(172,143,'#2ED573');
    /* chefs + balões de pedido */
    for(const[cx,cy,flip]of[[116,8,0],[204,8,0],[116,172,1],[204,172,1]]){
      circ(cx,cy,10,'#FFFFFF',2.5);
      circ(cx-5,cy+(flip?3:-3),5,'#FFFFFF',2);
      circ(cx+5,cy+(flip?3:-3),5,'#FFFFFF',2);}
    for(const[bx,by]of[[142,24],[178,24],[142,156],[178,156]]){
      x.fillStyle='#FFFFFF';rrPath(x,bx-17,by-11,34,22,8);x.fill();
      x.lineWidth=2.5;x.strokeStyle=ink;rrPath(x,bx-17,by-11,34,22,8);x.stroke();}
    x.font='13px "Fredoka"';x.textAlign='center';
    x.fillText('🧀',134,29);x.fillText('🍅',150,29);
    x.fillText('🥬',170,161);x.fillText('🍖',186,161);
    /* mesas com ingredientes + fornos */
    rect(99,76,44,28,'#B97838',3);rect(177,76,44,28,'#B97838',3);
    x.font='15px "Fredoka"';
    x.fillText('🥬',112,96);x.fillText('🍖',132,96);
    x.fillText('🧀',190,96);x.fillText('🍅',210,96);
    for(const ox of[72,160,248]){
      circ(ox,90,17,'#8E97AD',3.5);circ(ox,93,10,'#2A1A12');
      ell(ox,95,7,5,'#FF9F1C');}
    /* pizza pronta em destaque + heróis */
    circ(160,126,17,'#F5B921',3.5);
    for(const[dx,dy]of[[-6,-5],[6,-5],[0,3],[-7,6],[7,6]])
      circ(160+dx,126+dy,3.5,'#D93A4A');
    hero(0,116,128,40,-.15);hero(1,208,54,40,.15);hero(3,160,56,36);
    circ(140,112,12,'#FFFFFF',3);
    x.font='15px "Fredoka"';x.fillText('🧀',140,118);
    bang(238,28,'#FF7A1A',20);
  }
}


/* ================= EVENTOS MALUCOS ================= */
function updateExtras(dt){
  const m=Host.mode;
  if(!m||m.noExtras)return;
  // evento maluco uma vez por rodada
  if(!Host.eventDone&&Host.elapsed>=Host.eventAt){
    Host.eventDone=true;
    const kind=pick(['gelo','vento','apagao']);
    Host.event={kind,t:7,ang:rand(0,6.3)};
    const names={gelo:'CHÃO DE GELO!',vento:'VENTANIA!',apagao:'APAGÃO!'};
    const subs={gelo:'Todo mundo escorregando por 7s!',vento:'Segura o chapéu!',apagao:'Só a lanterninha dos heróis!'};
    announce(names[kind],subs[kind],'#42DDB0');Sound.horn();
    socket.emit('host:event',{k:'banner',t:names[kind],s:subs[kind]});
  }
  if(Host.event){Host.event.t-=dt;if(Host.event.t<=0)Host.event=null;}
}
/* Névoa do Zumbi: máscara escura com recortes (sem somar luz, técnica do
   apagão). Recorte maior nos humanos, menor nos zumbis: a visão fecha
   em volta deles. Desenhada depois dos heróis, antes de HUD/banner. */
function drawZombieFog(){
  if(!Host.mode||Host.mode.id!=='zumbi'||Host.phase!=='play')return;
  if(!drawZombieFog._mask)drawZombieFog._mask=document.createElement('canvas');
  const mc=drawZombieFog._mask;
  if(mc.width!==W||mc.height!==H){mc.width=W;mc.height=H;}
  const mx=mc.getContext('2d');
  mx.globalCompositeOperation='source-over';
  mx.clearRect(0,0,W,H);
  mx.fillStyle='rgba(8,20,18,'+CONFIG.zumbi.nevoaAlpha+')';
  mx.fillRect(0,0,W,H);
  mx.globalCompositeOperation='destination-out';
  for(const e of Host.entities.values()){
    const r=e.ghost?190:(e.zombie?CONFIG.zumbi.nevoaZumbi:CONFIG.zumbi.nevoaHumano);
    const g=mx.createRadialGradient(e.x,e.y,10,e.x,e.y,r);
    g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.58,'rgba(0,0,0,.88)');
    g.addColorStop(1,'rgba(0,0,0,0)');
    mx.fillStyle=g;mx.beginPath();mx.arc(e.x,e.y,r,0,7);mx.fill();}
  actx.drawImage(mc,0,0);
  // fiapos de névoa esverdeada por cima, bem leves
  actx.save();actx.fillStyle='rgba(140,240,190,.03)';
  for(let i=0;i<8;i++){actx.beginPath();
    actx.ellipse((i*223+Host.elapsed*34)%(W+260)-130,140+(i*97)%460,190,34,0,0,7);
    actx.fill();}
  actx.restore();
}
function drawExtras(){
  const ctx=actx;
  if(Host.event&&Host.event.kind==='apagao'&&Host.phase==='play'){
    // máscara escura com recortes radiais por herói: luz NÃO soma,
    // então heróis juntos não estouram em branco
    if(!drawExtras._mask)drawExtras._mask=document.createElement('canvas');
    const mc=drawExtras._mask;
    if(mc.width!==W||mc.height!==H){mc.width=W;mc.height=H;}
    const mx=mc.getContext('2d');
    mx.globalCompositeOperation='source-over';
    mx.clearRect(0,0,W,H);
    mx.fillStyle='rgba(4,0,14,.78)';mx.fillRect(0,0,W,H);
    mx.globalCompositeOperation='destination-out';
    for(const e of participants()){
      const g=mx.createRadialGradient(e.x,e.y,10,e.x,e.y,165);
      g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.55,'rgba(0,0,0,.85)');
      g.addColorStop(1,'rgba(0,0,0,0)');
      mx.fillStyle=g;mx.beginPath();mx.arc(e.x,e.y,165,0,7);mx.fill();}
    ctx.drawImage(mc,0,0);
    // brilho quente bem leve dentro de cada lanterna (sem somar)
    ctx.save();ctx.globalAlpha=.035;ctx.fillStyle='#FFF3B4';
    for(const e of participants()){ctx.beginPath();ctx.arc(e.x,e.y,86,0,7);ctx.fill();}
    ctx.restore();}
  if(Host.paused&&(Host.phase==='play'||Host.phase==='intro')){
    ctx.fillStyle='rgba(23,58,140,.66)';ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.font='46px "Fredoka"';
    ctx.fillStyle='rgba(10,30,90,.6)';ctx.fillText('PAUSADO',W/2+5,H/2+5);
    ctx.fillStyle='#fbbf24';ctx.fillText('PAUSADO',W/2,H/2);
    ctx.font='30px Nunito';ctx.fillStyle='#FFFFFF';
    ctx.fillText('Aperte CONTINUAR (ou tecla P) pra voltar',W/2,H/2+52);}
}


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

/* ================= FLUXO DA FESTA ================= */
$('#start-btn').onclick=()=>{
  syncHostPlayer();syncBots();
  if(participants().length<2){Sound.error();toast('Precisa de pelo menos 2 heróis — chame a galera pelo QR Code ou marque \"Eu também jogo\"!');return;}
  if(!Host.selected.length){Sound.error();toast('Escolha pelo menos um jogo em TROCAR JOGOS!');return;}
  participants().forEach(e=>{e.total=0;
    e.stats={hits:0,falls:0,tomatoes:0,tomatoHits:0,stars:0,kos:0};});
  Sound.start();Host.queue=Host.selected.slice();
  Host.qi=0;startRound();
};
function startRound(){
  removeZombieBot();
  assignIdentities();
  const mode=MODES.find(m=>m.id===Host.queue[Host.qi]);
  Host.mode=mode;precarregarCenas();resetRound();mode.init();
  Host.phase='intro';Host.introT=3.4;Host.t=mode.time;Host.paused=false;
  $('#host-pause').textContent='PAUSAR';
  Host.event=null;Host.eventDone=false;
  Host.eventAt=mode.time*rand(.38,.58);
  $('#lobby-panel').style.display='none';$('#lobby-actions').style.display='none';
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  fitArena();updateTouchOverlay();
  if(window.Trilhas)Trilhas.tocar(mode.id,.4);
  Sound.whistle();sendSnap();
  socket.emit('host:event',{k:'banner',t:mode.name.toUpperCase(),s:mode.objective});
}
function fitWinnerTitle(el){
  const n=el.textContent.length;
  el.style.fontSize=(n<=16?84:n<=24?66:n<=32?54:n<=42?44:36)+'px';}
/* Avanço automático (pedido do Arthur, 30/12/2026): vencedor passa
   sozinho em 4,5s, sem mostrar segundos — o botão PRÓXIMO vai
   enchendo e, quando enche, passa. Pontuação geral sem botão de
   passar e sem contagem: avança direto depois das animações +
   1,2s de respiro; VOLTAR AO LOBBY fica na barra de cima, junto
   dos outros botões. Clique na tela continua como atalho do host. */
const AUTO_VENCEDOR_MS=4500,AUTO_RESPIRO_MS=1200;
function autoFill(ms){
  const fill=$('#res-next .btn-fill');if(!fill)return;
  fill.style.transition='none';fill.style.width='0%';
  void fill.offsetWidth; /* reinicia a animação do zero */
  fill.style.transition='width '+ms+'ms linear';
  fill.style.width='100%';}
function clearAuto(){clearTimeout(Host.resultsTimer);
  const fill=$('#res-next .btn-fill');
  if(fill){fill.style.transition='none';fill.style.width='0%';}}
function endRound(){
  removeZombieBot();
  const mode=Host.mode;Host.phase='results';updateTouchOverlay();
  if(window.Trilhas)Trilhas.tocar('vencedor',.7);
  const list=participants().map(e=>({e,m:mode.metric(e)}))
    .sort((a,b)=>b.m-a.m);
  const max=Math.max(1,...list.map(x=>x.m));
  const PTS_POR_POSICAO=[5,3,2,1];
  list.forEach(({e,m})=>{e.prevTotal=e.total;
    const pos=list.filter(x=>x.m>m+.001).length;
    e.roundPts=PTS_POR_POSICAO[Math.min(pos,3)];e.total+=e.roundPts;});
  const last=Host.qi>=Host.queue.length-1;
  // tela do vencedor (pedido do Luciano): sem painel, só o ganhador,
  // sem coroa, "NOME VENCEU!" em cima e o número do jogo embaixo
  const win=list[0]&&list[0].e;
  const empatados=list.length?list.filter(x=>Math.abs(x.m-list[0].m)<.001)
    .map(x=>x.e):[];
  $('#res-title').textContent=!win?'NINGUÉM VENCEU!':
    empatados.length>1?('EMPATE! '+empatados.map(e=>e.name).join(' e ')+
      ' VENCERAM!'):(win.name+' VENCEU!');
  fitWinnerTitle($('#res-title'));
  $('#res-sub').textContent='Jogo '+(Host.qi+1)+' de '+Host.queue.length;
  $('#res-next .btn-label').textContent=last?'VER O CAMPEÃO ★':'PRÓXIMO JOGO ▶';
  const resAv=$('#res-av');resAv.innerHTML='';resAv.classList.toggle('empate',empatados.length>1);
  empatados.forEach(e=>resAv.appendChild(heroCanvas(e.avatar,96)));
  $('#ov-results').classList.add('on');
  if(list[0]&&!list[0].e.isHost)sendTo(list[0].e.id,{k:'vib',ms:[90,50,90,50,220]});
  Sound.cheer();
  for(let i=0;i<5;i++)burst(rand(200,W-200),rand(120,320),null,26,380);
  sendSnap();
  clearAuto();autoFill(AUTO_VENCEDOR_MS);
  Host.resultsTimer=setTimeout(()=>{if(Host.phase==='results')nextStep();},
    AUTO_VENCEDOR_MS);
}
function nextStep(){
  if(Host.phase!=='results')return;
  clearAuto();
  if(Host.qi>=Host.queue.length-1){showFinal();return;}
  if(Host.queue.length>1){showStandings();return;}
  Host.qi++;startRound();
}
let standingsTimers=[];
function showStandings(){
  Host.phase='standings';updateTouchOverlay();
  $('#ov-results').classList.remove('on');
  const cols=$('#standings-cols');cols.innerHTML='';
  const players=participants().slice();
  const byRound=players.slice().sort((a,b)=>b.roundPts-a.roundPts);
  const colEls={};
  players.forEach(e=>{
    const col=COLORS[e.avatar.color]||'#FF4F85';
    const viva=vividCol(col,.57),clara=vividCol(col,.72),funda=vividCol(col,.45);
    const div=document.createElement('div');div.className='stand-col';
    /* alegre e saturada de ponta a ponta: brilho claro no centro,
       cor viva no meio, tom fundo saturado na borda (nunca preto) */
    div.style.background='radial-gradient(circle at 50% 34%,'+clara+' 0%,'+
      viva+' 48%,'+funda+' 100%)';
    div.style.setProperty('--stand-glow',viva);
    const [lr,lg,lb]=hexRgb(viva);
    if((.2126*lr+.7152*lg+.0722*lb)/255>.6)div.classList.add('clara');
    div.innerHTML='<div class="stand-plus">+'+e.roundPts+'</div>'+
      '<div class="stand-name">'+esc(e.name)+'</div>';
    div.appendChild(heroCanvas(e.avatar,96));
    const sc=document.createElement('div');sc.className='stand-score';
    sc.textContent=e.prevTotal||0;
    div.appendChild(sc);cols.appendChild(div);
    colEls[e.id]={div,sc};});
  $('#ov-standings').classList.add('on');
  $('#standings-lobby').hidden=false;
  sendSnap();
  standingsTimers.forEach(clearTimeout);standingsTimers=[];
  /* animações: última coluna começa em 700+(n-1)*1150 e a contagem
     leva 650ms; depois + respiro e passa direto, sem botão */
  const animMs=700+Math.max(0,byRound.length-1)*1150+650;
  standingsTimers.push(setTimeout(()=>{if(Host.phase==='standings')
    advanceStandings();},animMs+AUTO_RESPIRO_MS));
  byRound.forEach((e,i)=>{
    standingsTimers.push(setTimeout(()=>{
      const {div,sc}=colEls[e.id];
      div.querySelector('.stand-plus').classList.add('drop');
      const rank=byRound.filter(o=>o.roundPts>e.roundPts).length;
      const react=rank===0?'react-jump':rank===1?'react-flip':
        rank===2?'react-serious':'react-sad';
      div.classList.add(react);
      Sound.coin();
      const from=e.prevTotal||0,to=e.total,t0=performance.now();
      const tick=now=>{const p=Math.min(1,(now-t0)/650);
        sc.textContent=Math.round(from+(to-from)*p);
        if(p<1&&Host.phase==='standings')requestAnimationFrame(tick);};
      requestAnimationFrame(tick);
    },700+i*1150));});
}
function advanceStandings(){
  if(Host.phase!=='standings')return;
  standingsTimers.forEach(clearTimeout);standingsTimers=[];
  $('#ov-standings').classList.remove('on');
  $('#standings-lobby').hidden=true;
  Host.qi++;startRound();}
$('#ov-standings').onclick=()=>{
  Sound.confirm();advanceStandings();};
$('#ov-results').onclick=e=>{
  if(e.target.closest('#res-lobby,#res-next'))return;
  Sound.confirm();nextStep();};
$('#standings-lobby').onclick=()=>{Sound.back();
  standingsTimers.forEach(clearTimeout);standingsTimers=[];
  $('#ov-standings').classList.remove('on');
  $('#standings-lobby').hidden=true;backToLobby();};
$('#res-next').onclick=()=>{Sound.confirm();nextStep();};
$('#res-lobby').onclick=()=>{Sound.back();backToLobby();};
$('#final-lobby').onclick=()=>{Sound.back();backToLobby();};
$('#final-again').onclick=()=>{Sound.start();$('#ov-final').classList.remove('on');
  participants().forEach(e=>{e.total=0;
    e.stats={hits:0,falls:0,tomatoes:0,tomatoHits:0,stars:0,kos:0};});
  Host.qi=0;startRound();};
function backToLobby(){
  removeZombieBot();
  clearAuto();standingsTimers.forEach(clearTimeout);standingsTimers=[];
  $('#ov-standings').classList.remove('on');
  $('#standings-lobby').hidden=true;
  Host.phase='lobby';Host.mode=null;Host.paused=false;Host.event=null;
  $('#ov-results').classList.remove('on');$('#ov-final').classList.remove('on');
  $('#lobby-panel').style.display='';$('#lobby-actions').style.display='';
  /* limpa resíduo do minijogo: tamanho (obstáculos usa r=.01 e o
     corpo sumia no lobby, só o nome flutuava), velocidade, efeitos */
  Host.particles=[];Host.floaters=[];Host.projectiles=[];Host.pickups=[];
  participants().forEach(e=>{e.alive=true;e.ghost=false;e.bomb=false;
    e.r=HERO_R;e.vx=e.vy=0;e.stun=e.slowT=e.spinT=e.dashCd=e.dashT=0;
    e.squash=0;e.emote=null;e.trail=[];e.zombie=false;e.item=null;
    e.carry=[];e.speedMul=1;e.pushX=e.pushY=0;spawnLobby(e);});
  fitArena();updateTouchOverlay();updateLobbyInfo();sendSnap();
  if(window.Trilhas)Trilhas.tocar('lobby',1);
}
function showFinal(){
  Host.phase='final';updateTouchOverlay();
  if(window.Trilhas)Trilhas.tocar('vencedor',1);
  participants().forEach(e=>{e.bomb=false;e.ghost=false;e.alive=true;});
  const list=participants().slice().sort((a,b)=>b.total-a.total);
  const champ=list[0];
  const champs=list.length?list.filter(e=>e.total===champ.total):[];
  $('#final-title').textContent=!champ?'FIM DA FESTA!':
    champs.length>1?('EMPATE! '+champs.map(e=>e.name).join(' e ')+
      ' VENCERAM A FESTA!'):(champ.name+' VENCEU A FESTA!');
  fitWinnerTitle($('#final-title'));
  $('#final-sub').textContent='Festa com '+Host.queue.length+
    (Host.queue.length===1?' jogo':' jogos');
  const finAv=$('#final-av');finAv.innerHTML='';finAv.classList.toggle('empate',champs.length>1);
  champs.forEach(e=>finAv.appendChild(heroCanvas(e.avatar,96)));
  $('#ov-results').classList.remove('on');
  $('#ov-final').classList.add('on');
  Sound.fanfare();setTimeout(()=>Sound.cheer(),500);
  let n=0;const iv=setInterval(()=>{burst(rand(120,W-120),rand(80,300),null,30,420);
    if(++n>7||Host.phase!=='final')clearInterval(iv);},320);
  sendSnap();
}
function updateTouchOverlay(){
  const showTouch=!!Host.hostEnt&&Host.phase!=='lobby'&&
    (('ontouchstart'in window)||navigator.maxTouchPoints>0);
  $('#host-touch').classList.toggle('on',showTouch);
}

/* ================= LOOP / DESENHO ================= */
let hostRaf=0,lastT=0;
function startHostLoop(){if(hostRaf)return;lastT=performance.now();
  const loop=t=>{hostRaf=requestAnimationFrame(loop);
    const dt=clamp((t-lastT)/1000,0,.05);lastT=t;
    if(role!=='host')return;
    hostKeyboardInput();
    updateHost(dt);drawArena();};
  hostRaf=requestAnimationFrame(loop);}
function stopHostLoop(){cancelAnimationFrame(hostRaf);hostRaf=0;}
function updateHost(dt){
  if(Host.paused)return;
  /* sem hit-stop (pedido do Arthur 30/12/2026): bater nao congela a tela;
     impacto fica no som/particula/squash/tremida leve */
  Host.shake=Math.max(0,Host.shake-dt*26);
  for(const p of Host.particles){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=520*dt;p.r+=p.vr*dt;}
  Host.particles=Host.particles.filter(p=>p.t<p.life);
  for(const f of Host.floaters){f.t+=dt;f.y-=44*dt;}
  for(const e of Host.entities.values()){e.emoteCd=Math.max(0,e.emoteCd-dt);
    if(e.emote){e.emote.t+=dt;if(e.emote.t>1.5)e.emote=null;}
    // mola do squash: impacto achata, volta passando do ponto (overshoot)
    if(e.squash||e.sqV){e.sqV+=(-e.squash*210-e.sqV*10.5)*dt;
      e.squash=clamp(e.squash+e.sqV*dt,-.6,.65);
      if(Math.abs(e.squash)<.002&&Math.abs(e.sqV)<.02)e.squash=e.sqV=0;}}
  Host.floaters=Host.floaters.filter(f=>f.t<1.25);
  if(Host.banner){Host.banner.t+=dt;if(Host.banner.t>CONFIG.legibilidade.bannerSeg)Host.banner=null;}
  if(Host.phase==='lobby'||Host.phase==='final'){
    updateBots(dt);
    // sala de espera viva: os heróis andam e se empurram de brincadeira
    const savePhase=Host.phase;Host.phase='play'; // reaproveita física sem dash de modo
    // no lobby os bonecos são maiores e andam no tapete central do lounge
    // (margens casadas com cenas/lobby/fundo.webp; etiqueta livre do título)
    stepPhysics(dt,savePhase==='lobby'
      ?{bounds:'rect',speed:320,marginL:170,marginR:W-170,marginT:185,marginB:H-150}
      :{bounds:'rect',speed:320});
    Host.phase=savePhase;
    participants().forEach(e=>{e.alive=true;e.ghost=false;});
  }else if(Host.phase==='intro'){
    Host.introT-=dt;
    if(Host.introT<=0){Host.phase='play';announce('JÁ!','','#FFCA45');
      Sound.beep(true);sendSnap();}
  }else if(Host.phase==='play'){
    Host.elapsed+=dt;if(!Host.mode.semTempo)Host.t-=dt;
    // música dinâmica: fases e segundos finais sobem a intensidade
    Host._musT=(Host._musT||0)+dt;
    if(window.Trilhas&&Host._musT>.4){Host._musT=0;
      let inten=Host.elapsed>38?3:Host.elapsed>20?2:1;
      if(Host.t<=10)inten=3;else if(Host.t<=18)inten=Math.max(inten,2);
      const ms=Host.mode&&Host.mode.ms;
      if(Host.mode&&Host.mode.id==='bomba'&&ms&&(ms.duel||ms.fuse<3))inten=3;
      if(Host.mode&&Host.mode.id==='dinossauro'&&ms&&
        (ms.vel>485||aliveList().length<=2))inten=3;
      if(Host.mode&&Host.mode.id==='zumbi'){
        const zs=participants().filter(e=>e.zombie).length;
        if(zs>=3)inten=3;else if(zs>=2)inten=Math.max(inten,2);}
      Trilhas.intensidade(inten);}
    updateBots(dt);
    Host.mode.update(dt);updateExtras(dt);
    if(!Host.mode.semTempo&&Host.t<=10.5&&Host.t>0){const s=Math.ceil(Host.t);
      if(Host.announced.cd!==s){Host.announced.cd=s;if(s<=5)Sound.beep(s===1);}}
    if((!Host.mode.semTempo&&Host.t<=0)||(Host.mode.endCheck&&Host.mode.endCheck())){
      Sound.whistle();endRound();}
  }
  if(performance.now()-Host.lastSnap>240){Host.lastSnap=performance.now();sendSnap();}
}
function tryDashLobby(e){ // ombrada de brincadeira no lobby
  e.dashCd=2.2;e.dashT=.18;e.squash=-.2;
  const d=Math.hypot(e.input.x,e.input.y)||1;
  e.vx+=e.input.x/d*430;e.vy+=e.input.y/d*430;Sound.dash();
}

let LOBBY_DECOR=null;
function drawLobbyDecor(){
  // Sala de espera: só o piso xadrez (drawFloor) com glows macios de luz
  // difusa por cima — sem confete, sem globo, sem anéis (pedido do Luciano).
  // Pré-renderizado (26/12/2026): eram 6 gradientes tela cheia/frame.
  if(!LOBBY_DECOR){
    const c=document.createElement('canvas');c.width=W;c.height=H;
    const ctx=c.getContext('2d');
    const pool=(cx,cy,r,col)=>{const g=ctx.createRadialGradient(cx,cy,10,cx,cy,r);
      g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=g;ctx.fillRect(cx-r,cy-r,r*2,r*2);};
    pool(W/2,H/2+30,560,'rgba(147,197,253,.34)');
    pool(W/2,H/2+30,340,'rgba(251,191,36,.16)');
    pool(150,H-110,320,'rgba(74,222,128,.14)');
    pool(W-150,H-110,320,'rgba(251,191,36,.16)');
    pool(W/2,40,420,'rgba(255,255,255,.10)');
    const v=ctx.createRadialGradient(W/2,H/2,340,W/2,H/2,820);
    v.addColorStop(0,'rgba(10,30,90,0)');v.addColorStop(1,'rgba(10,30,90,.34)');
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    LOBBY_DECOR=c;}
  actx.drawImage(LOBBY_DECOR,0,0);
}
/* Cenário vivo da sala de espera (27/12/2026): luz das luminárias
   respirando, brilho da jukebox pulsando, poeira dourada flutuando e
   um reflexo macio varrendo o tapete de tempos em tempos. Só overlay
   leve por cima da imagem — centro continua limpo pros bonecos.
   (Arthur pediu pra voltar a esta versão em 27/12/2026, depois de
   testar os sprites animados.) */
const LOBBY_MOTES=Array.from({length:42},(_,i)=>({
  x:(i*173.3)%W,y:(i*97.7)%H,r:1.2+(i%4)*.7,
  sp:6+(i%5)*3,ph:i*1.37,sw:10+(i%6)*4}));
function drawLobbyAlive(ctx){
  const t=performance.now()/1000;
  ctx.save();
  const lamps=[[355,58,150,0],[925,58,150,2.1],[255,652,140,4.2],[1025,652,140,1.3]];
  for(const [x,y,r,ph] of lamps){
    const a=.13+.07*Math.sin(t*1.6+ph);
    const g=ctx.createRadialGradient(x,y,4,x,y,r);
    g.addColorStop(0,'rgba(253,224,71,'+a.toFixed(3)+')');
    g.addColorStop(1,'rgba(253,224,71,0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
  const jx=1168,jy=212,jr=120,ja=.10+.06*Math.sin(t*2.4);
  const jg=ctx.createRadialGradient(jx,jy,4,jx,jy,jr);
  const jc=Math.sin(t*.8)>0?'244,114,182':'56,189,248';
  jg.addColorStop(0,'rgba('+jc+','+ja.toFixed(3)+')');
  jg.addColorStop(1,'rgba('+jc+',0)');
  ctx.fillStyle=jg;ctx.fillRect(jx-jr,jy-jr,jr*2,jr*2);
  const sweep=(t%9)/9;
  if(sweep<.45){const p=sweep/.45,bx=260+p*760;
    ctx.save();ctx.beginPath();
    ctx.roundRect(300,150,680,420,46);ctx.clip();
    const sg=ctx.createLinearGradient(bx-130,0,bx+130,0);
    const sa=.10*Math.sin(p*Math.PI);
    sg.addColorStop(0,'rgba(255,255,255,0)');
    sg.addColorStop(.5,'rgba(255,255,255,'+sa.toFixed(3)+')');
    sg.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=sg;
    ctx.translate(bx,360);ctx.rotate(-.35);ctx.fillRect(-150,-420,300,840);
    ctx.restore();}
  for(const m of LOBBY_MOTES){
    const y=H-((m.y+t*m.sp)%(H+30))+15;
    const x=m.x+Math.sin(t*.7+m.ph)*m.sw;
    const a=.16+.20*(.5+.5*Math.sin(t*1.9+m.ph*2.3));
    ctx.beginPath();ctx.arc(x,y,m.r,0,7);
    ctx.fillStyle='rgba(254,240,138,'+a.toFixed(3)+')';ctx.fill();}
  ctx.restore();
}


/* Iluminacao dramatica (31/12/2026): overlay em modo sobreposicao,
   variando pelo tipo de lugar. Sem itens de primeiro plano. */
const LUZ_TIPO={bomba:'janela',tanque:'sol',zumbi:'lua',dinossauro:'copas',
 pintor:'sol',galinhas:'sol',banco:'janela',corrida:'nuvens',
 futebol:'refletor',basquete:'sol',prisao:'grade',pizza:'janela',obstaculos:'sol'};
let LUZ_CACHE={};
function luzCanvas(tipo){
  if(LUZ_CACHE[tipo])return LUZ_CACHE[tipo];
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const x=cv.getContext('2d');
  x.fillStyle='rgb(128,128,128)';x.fillRect(0,0,W,H);
  x.filter='blur(18px)';
  const banda=(bx,larg,cor,incl)=>{x.fillStyle=cor;x.beginPath();
    x.moveTo(bx,0);x.lineTo(bx+larg,0);x.lineTo(bx+larg-incl,H);x.lineTo(bx-incl,H);
    x.closePath();x.fill();};
  if(tipo==='janela'){for(let k=-1;k<4;k++){banda(k*640,240,'rgb(52,44,96)',360);
      banda(k*640+240,400,'rgb(255,232,190)',360);}}
  else if(tipo==='grade'){for(let k=0;k<7;k++){banda(k*214,68,'rgb(28,34,92)',240);
      banda(k*214+68,116,'rgb(205,228,255)',240);}}
  else if(tipo==='sol'){x.fillStyle='rgb(150,138,120)';x.fillRect(0,0,W,H);
    for(let a=0;a<90;a+=11){const r=a*Math.PI/180;
      x.fillStyle='rgb(255,228,165)';x.beginPath();x.moveTo(0,0);
      x.lineTo(Math.cos(r)*1700,Math.sin(r)*1150);
      x.lineTo(Math.cos(r)*1700+160,Math.sin(r)*1150+90);x.closePath();x.fill();}
    x.fillStyle='rgb(255,242,195)';x.beginPath();x.arc(0,0,360,0,7);x.fill();}
  else if(tipo==='lua'){x.fillStyle='rgb(72,76,140)';x.fillRect(0,0,W,H);
    for(let k=0;k<4;k++)banda(k*427,190,'rgb(205,228,255)',360);}
  else if(tipo==='copas'){x.fillStyle='rgb(96,128,92)';x.fillRect(0,0,W,H);
    let seed=5;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    x.fillStyle='rgb(235,255,205)';
    for(let k=0;k<52;k++){x.beginPath();
      x.ellipse(rnd()*W,rnd()*H,50+rnd()*110,26+rnd()*55,0,0,7);x.fill();}}
  else if(tipo==='nuvens'){x.fillStyle='rgb(168,178,150)';x.fillRect(0,0,W,H);
    x.fillStyle='rgb(62,72,130)';
    for(const[cx,cy,r]of[[300,160,400],[940,430,480],[600,610,360]]){
      x.beginPath();x.ellipse(cx,cy,r,r/2,0,0,7);x.fill();}}
  else if(tipo==='refletor'){x.fillStyle='rgb(92,110,112)';x.fillRect(0,0,W,H);
    x.fillStyle='rgb(248,255,248)';
    for(const cx of[140,W-140]){x.beginPath();x.moveTo(cx,0);
      x.lineTo(cx-400,H);x.lineTo(cx+400,H);x.closePath();x.fill();}}
  x.filter='none';
  const vg=x.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,W*.72);
  vg.addColorStop(0,'rgba(128,128,128,0)');
  vg.addColorStop(1,'rgba(42,20,88,.55)');
  x.fillStyle=vg;x.fillRect(0,0,W,H);
  LUZ_CACHE[tipo]=cv;return cv;}
function drawLuz(){
  if(!Host.mode||Host.phase==='lobby')return;
  const tipo=LUZ_TIPO[Host.mode.id];if(!tipo)return;
  const ctx=actx;ctx.save();
  ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.55;
  ctx.drawImage(luzCanvas(tipo),0,0);
  ctx.restore();}

function drawArena(){
  updateMoldura();
  const ctx=actx;ctx.save();
  // tela do vencedor: só o cenário atrás, sem personagens nem HUD
  const winnerScreen=Host.phase==='results'||Host.phase==='final';
  if(Host.shake>0)ctx.translate(rand(-Host.shake,Host.shake),rand(-Host.shake,Host.shake));
  if(Host.phase==='lobby'||!Host.mode){
    // cenário do lounge (imagem trocável); reserva desenhada só se faltar.
    // Sem borda/parede e sem subtítulo (pedido do Arthur, 27/12/2026):
    // arena limpa, só o título.
    const lobbyBg=assetImg('cenas/lobby/fundo.webp');
    if(lobbyBg)ctx.drawImage(lobbyBg,0,0,W,H);
    else{drawFloor('#2456dd','#1d4ed8');drawLobbyDecor();}
    drawLobbyAlive(ctx);
    ctx.font='600 46px Fredoka';ctx.textAlign='center';
    ctx.save();ctx.shadowColor='rgba(10,30,90,.75)';ctx.shadowBlur=18;
    ctx.fillStyle='#fbbf24';ctx.fillText('SALA DE ESPERA',W/2,94);
    ctx.shadowBlur=0;ctx.fillStyle='rgba(10,30,90,.55)';
    ctx.fillText('SALA DE ESPERA',W/2+3,97);
    ctx.fillStyle='#fbbf24';ctx.fillText('SALA DE ESPERA',W/2,94);ctx.restore();
  }else{
    Host.mode.draw();
  }
  // projéteis
  if(!winnerScreen)for(const p of Host.projectiles){
    ctx.beginPath();ctx.arc(p.x,p.y,13,0,7);ctx.fillStyle='#ff4757';ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle='#100E24';ctx.stroke();
    ctx.fillStyle='#2ed573';ctx.fillRect(p.x-3,p.y-17,7,7);}
  // heróis (fantasmas atrás)
  if(!winnerScreen){
    const list=[...Host.entities.values()].sort((a,b)=>(a.ghost?0:1)-(b.ghost?0:1)||a.y-b.y);
    layoutLabels(list);
    for(const e of list)drawEntity(e);
    drawZombieFog();
    if(Host.mode&&Host.mode.drawTop&&Host.phase!=='lobby')Host.mode.drawTop();
    drawLuz();
  }
  // partículas
  for(const p of Host.particles){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);
    ctx.globalAlpha=1-p.t/p.life;ctx.fillStyle=p.col;
    ctx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);ctx.restore();}
  ctx.globalAlpha=1;
  // textos flutuantes
  ctx.textAlign='center';
  if(!winnerScreen)for(const f of Host.floaters){ctx.globalAlpha=1-f.t/1.25;
    ctx.font=Math.round(19*easeOutBack(f.t*4.5,2.4))+'px "Fredoka"';
    ctx.fillStyle='#100E24';ctx.fillText(f.txt,f.x+3,f.y+3);
    ctx.fillStyle=f.col;ctx.fillText(f.txt+(f.n>1?' ×'+f.n:''),f.x,f.y);}
  ctx.globalAlpha=1;
  if(!winnerScreen)drawExtras();
  if(Host.mode&&(Host.phase==='play'||Host.phase==='intro'))drawHUD();
  if(Host.phase==='intro')drawIntro();
  if(Host.banner&&!winnerScreen)drawBanner();
  ctx.restore();
}
function labelBig(){return Host.phase!=='play'||
  Host.elapsed<CONFIG.legibilidade.nomeGrandeSeg;}
function layoutLabels(list){
  // afasta etiquetas que se sobreporiam (desloca pra cima em cascata)
  const placed=[];
  for(const e of list){
    const w=labelBig()?Math.max(96,(e.name.length+3)*15+34):76,h=labelBig()?34:28;
    const vr=e.r*HERO_VR*(Host.phase==='lobby'?1.6:1);
    let x=clamp(e.x,w/2+6,W-w/2-6),
      y=e.y-vr-(labelBig()?46:34);
    if(y<64)y=e.y+vr+12; // perto do topo: etiqueta embaixo, sem cortar
    for(let guard=0;guard<8;guard++){
      const hit=placed.find(p=>Math.abs(p.x-x)<(p.w+w)/2&&Math.abs(p.y-y)<(p.h+h)/2+2);
      if(!hit)break;
      y=hit.y-(hit.h+h)/2-4;
    }
    y=clamp(y,8,H-h-8);
    e._lx=x;e._ly=y;placed.push({x,y,w,h});
  }
}
function drawEntity(e){
  const ctx=actx;
  const emergeP=e.npc&&e.emergeT>0?clamp(1-e.emergeT/1.6,0,1):1;
  if(emergeP<1){ctx.save();ctx.beginPath();
    ctx.rect(0,0,W,e.y+20);ctx.clip();
    ctx.translate(0,(1-emergeP)*58);}
  const speed=Math.hypot(e.vx,e.vy);
  const isZombie=Host.phase==='play'&&Host.mode&&Host.mode.id==='zumbi'&&e.zombie&&!e.ghost;
  const jumpY=0;
  const spdF=clamp(speed/300,0,1);
  const walkPh=Host.elapsed*10.5+e.phase;
  const bob=(e.alive&&!e.ghost?Math.abs(Math.sin(walkPh))*spdF*5.5:0)+jumpY;
  // andar gel: pousa achatando, no ar estica; parado respira de leve
  const walkSq=e.ghost?0:(.5-Math.abs(Math.sin(walkPh)))*.09*spdF+
    (spdF<.15?Math.sin(Host.elapsed*2.6+e.phase)*.02:0);
  const dashSt=e.dashT>0?.17*clamp(e.dashT/.2,0,1):0;
  const stretch=clamp(speed/3200,0,.09)+dashSt;
  const zBob=isZombie?Math.abs(Math.sin(Host.elapsed*7.5+e.phase))*4:0;
  if(e.invuln>0&&Math.floor(Host.elapsed*12)%2===0)ctx.globalAlpha=.45;
  // raio visual ~26px; na corrida o piloto é menor (Stickman) e na sala de
  // espera o boneco é bem maior (1.6x, pedido do Arthur 27/12/2026) — só
  // visual: física/colisão seguem com e.r. Etiqueta acompanha em layoutLabels.
  const vr=e.r*HERO_VR*(Host.phase==='lobby'?1.6:
    (Host.mode&&Host.mode.id==='corrida'?.66:1));
  if(!e.ghost)ctx.drawImage(glowSprite((COLORS[e.avatar.color]||'#FF4F85')+'66'),
    e.x-vr*1.5,e.y+vr*.72-vr*.62,vr*3,vr*1.24);
  if(!e.ghost)drawHero(ctx,e.avatar,e.x,
    e.y-bob-zBob+(e.squash+walkSq)*vr*.32,vr*2*(1+jumpY/260),{
    squash:clamp(e.squash+walkSq+(isZombie&&e.zJump?.16:0),-.42,.4),
    stretch,dirX:speed>8?e.vx/speed:e.face,dirY:speed>8?e.vy/speed:0,
    alpha:1,outline:true,
    tilt:clamp(e.vx/2600,-.24,.24)+(e.spinT>0?Host.elapsed*16%(Math.PI*2):0)+
      (isZombie?Math.sin(Host.elapsed*7.5+e.phase)*.14:0)});
  ctx.globalAlpha=1;
  if(isZombie){ // pele verde + braços pra frente + andar balançando
    const cy=e.y-bob-zBob,dir=e.face||1;
    const ang=e.zArmAng!=null?e.zArmAng:
      (Math.hypot(e.input.x,e.input.y)>.18?
      Math.atan2(e.input.y,e.input.x):(dir>0?0:Math.PI));
    const ux=Math.cos(ang),uy=Math.sin(ang),px=-uy,py=ux;
    // tom esverdeado no corpo (rosto e chapéu continuam reconhecíveis)
    ctx.save();ctx.globalAlpha=.58;ctx.fillStyle='#2ED573';
    ctx.beginPath();ctx.ellipse(e.x,cy+vr*.34,vr*.84,vr*.66,0,0,7);ctx.fill();
    ctx.globalAlpha=.34;
    ctx.beginPath();ctx.arc(e.x-vr*.52,cy-vr*.08,vr*.24,0,7);
    ctx.arc(e.x+vr*.52,cy-vr*.08,vr*.24,0,7);ctx.fill();
    ctx.restore();
    // braços ilustrados de cima alcançando pra frente (reserva em traço)
    const bracosImg=typeof assetImg==='function'&&
      assetImg('cenas/zumbi/objetos/bracos-zumbi.png');
    if(bracosImg){
      const esc=e.zJump?.82:(e.zAirT>0?1.18:1);
      const bw2=110*esc;
      ctx.save();ctx.translate(e.x,cy);
      ctx.rotate(ang+Math.sin(Host.elapsed*7.5+e.phase)*.06);
      ctx.drawImage(bracosImg,-bw2/2,-bw2/2,bw2,bw2);
      ctx.restore();}
    const reach=e.zJump?vr*.72:(e.zAirT>0?vr*1.28:vr*1.08);
    for(const side of(bracosImg?[]:[-1,1])){
      const sway=Math.sin(Host.elapsed*7.5+e.phase+(side>0?Math.PI:0))*7;
      const sx=e.x+px*side*vr*.52,sy=cy+vr*.12+py*side*vr*.52;
      const hx=e.x+ux*reach+px*side*vr*.42;
      const hy=cy+uy*reach+py*side*vr*.42+sway*.45;
      ctx.lineCap='round';
      ctx.strokeStyle='#100E24';ctx.lineWidth=15;
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(hx,hy);ctx.stroke();
      ctx.strokeStyle='#35C759';ctx.lineWidth=10;
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(hx,hy);ctx.stroke();
      ctx.beginPath();ctx.arc(hx,hy,10,0,7);
      ctx.fillStyle='#35C759';ctx.fill();
      ctx.lineWidth=3.5;ctx.strokeStyle='#100E24';ctx.stroke();
      ctx.lineWidth=3;ctx.beginPath();
      for(const f of[-1,0,1]){ctx.moveTo(hx,hy);
        ctx.lineTo(hx+ux*13+px*f*7,hy+uy*13+py*f*7);}
      ctx.stroke();}
    // aviso do salto: anel encolhendo + seta da direção
    if(e.zJump){
      const p=clamp(e.zJump.t/CONFIG.zumbi.saltoAviso,0,1);
      ctx.save();
      ctx.beginPath();ctx.arc(e.x,e.y,vr+16+p*30,0,7);
      ctx.strokeStyle='rgba(255,90,90,.95)';ctx.lineWidth=6;
      ctx.setLineDash([12,9]);ctx.lineDashOffset=Host.elapsed*70;ctx.stroke();
      ctx.setLineDash([]);
      const ax=e.x+e.zJump.dx*(vr+42),ay=e.y+e.zJump.dy*(vr+42);
      const qx=-e.zJump.dy,qy=e.zJump.dx;
      ctx.beginPath();ctx.moveTo(ax+e.zJump.dx*20,ay+e.zJump.dy*20);
      ctx.lineTo(ax-e.zJump.dx*10+qx*13,ay-e.zJump.dy*10+qy*13);
      ctx.lineTo(ax-e.zJump.dx*10-qx*13,ay-e.zJump.dy*10-qy*13);
      ctx.closePath();ctx.fillStyle='#FF5A5A';ctx.fill();
      ctx.lineWidth=3;ctx.strokeStyle='#100E24';ctx.stroke();
      ctx.restore();}
  }
  if(Host.mode&&Host.mode.id==='galinhas'&&e.carry&&e.carry.length&&!e.ghost){
    const slots=[[-30,-60],[30,-64],[0,-92]];
    e.carry.forEach((ch,i)=>{
      const sl=slots[Math.min(i,2)];
      drawChicken(ctx,e.x+sl[0],e.y-bob+sl[1],.9,e.face,ch.gold,
        Host.elapsed,{peckT:1,moving:speed>40,
          runPh:Host.elapsed*11+i*2.1,phase:ch.phase});});}
  if(e.ghost){ // fantasma clássico na cor do jogador + chapéu dele (sem rosto/corpo)
    const gy=e.y+Math.sin(Host.elapsed*3.2+e.phase)*6; // flutua
    const col=COLORS[e.avatar.color]||'#FF4F85';
    ctx.save();
    const gPulse=Math.sin(Host.elapsed*3.2+e.phase)*.055+e.squash*.55;
    ctx.translate(e.x,gy);ctx.scale(1+gPulse,1-gPulse*.85);
    ctx.translate(-e.x,-gy);
    // sombra no chão
    ctx.fillStyle='rgba(10,0,25,.30)';
    ctx.beginPath();ctx.ellipse(e.x,e.y+vr*1.15,vr*.8,vr*.24,0,0,7);ctx.fill();
    // corpo de fantasma: cabeça redonda, laterais retas, barra ondulada
    ctx.globalAlpha=.82;
    ctx.beginPath();
    ctx.arc(e.x,gy-vr*.28,vr*.92,Math.PI,0);
    ctx.lineTo(e.x+vr*.92,gy+vr*.72);
    for(let i=0;i<4;i++){const wx=e.x+vr*.92-(i+.5)*vr*.46;
      ctx.quadraticCurveTo(wx,gy+vr*1.04,wx-vr*.23,gy+vr*.72);}
    ctx.closePath();
    const fg=ctx.createLinearGradient(e.x-vr,gy-vr*1.2,e.x+vr,gy+vr);
    fg.addColorStop(0,shade(col,42));fg.addColorStop(1,shade(col,-26));
    ctx.fillStyle=fg;ctx.fill();
    ctx.globalAlpha=.35;ctx.fillStyle='#FFFFFF';
    ctx.beginPath();ctx.ellipse(e.x-vr*.34,gy-vr*.62,vr*.34,vr*.2,-.5,0,7);ctx.fill();
    ctx.globalAlpha=1;ctx.lineWidth=4;ctx.strokeStyle='rgba(16,14,36,.55)';
    ctx.beginPath();
    ctx.arc(e.x,gy-vr*.28,vr*.92,Math.PI,0);
    ctx.lineTo(e.x+vr*.92,gy+vr*.72);
    for(let i=0;i<4;i++){const wx=e.x+vr*.92-(i+.5)*vr*.46;
      ctx.quadraticCurveTo(wx,gy+vr*1.04,wx-vr*.23,gy+vr*.72);}
    ctx.closePath();ctx.stroke();
    // olhinhos e boquinha de fantasma
    ctx.fillStyle='#100E24';
    ctx.beginPath();ctx.ellipse(e.x-vr*.32,gy-vr*.3,vr*.11,vr*.17,0,0,7);
    ctx.ellipse(e.x+vr*.32,gy-vr*.3,vr*.11,vr*.17,0,0,7);ctx.fill();
    ctx.beginPath();ctx.ellipse(e.x,gy+vr*.08,vr*.13,vr*.18,0,0,7);ctx.fill();
    // bochechas
    ctx.globalAlpha=.45;ctx.fillStyle='#FF9FB6';
    ctx.beginPath();ctx.ellipse(e.x-vr*.56,gy-vr*.02,vr*.16,vr*.1,0,0,7);
    ctx.ellipse(e.x+vr*.56,gy-vr*.02,vr*.16,vr*.1,0,0,7);ctx.fill();
    ctx.globalAlpha=1;
    // chapéu da pessoa por cima
    const hs=hatSrc(e.avatar),hi=hs&&loadImg(hs);
    if(hi&&hi.complete&&hi.naturalWidth){
      const hw=vr*2.3*hatSize(e.avatar),hh=hw*(hi.naturalHeight/hi.naturalWidth||1);
      drawSmooth(ctx,hi,hs,e.x-hw/2,gy-vr*1.2-hh*.55-hatAlt(e.avatar)*vr*2,hw,hh);}
    ctx.restore();ctx.globalAlpha=1;}
  // escudo de nascimento: bolha translúcida (tanque)
  if(e.spawnShieldT>0&&!e.ghost&&Host.phase==='play'){
    ctx.save();ctx.globalAlpha=.5+Math.sin(Host.elapsed*6+e.phase)*.12;
    ctx.beginPath();ctx.arc(e.x,e.y-bob,vr+15,0,7);
    ctx.fillStyle='rgba(120,220,255,.16)';ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle='rgba(160,235,255,.9)';ctx.stroke();
    ctx.beginPath();ctx.arc(e.x-vr*.38,e.y-bob-vr*.45,vr*.3,Math.PI*.9,Math.PI*1.5);
    ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=5;ctx.stroke();
    ctx.restore();ctx.globalAlpha=1;}
  // etiqueta: nome grande no começo; depois número+símbolo na cor do jogador
  const big=labelBig();
  const col=COLORS[e.avatar.color]||'#FF4F85';
  const lx=e._lx!=null?e._lx:e.x,ly=e._ly!=null?e._ly:e.y-vr-38;
  ctx.textAlign='center';
  if(big){
    ctx.font='800 23px Nunito';
    const label=e.npc?'🧟 '+e.name:(e.num?e.num+' ':'')+e.name;
    /* nome: so texto com sombra solida embaixo, sem fundo (31/12) */
    ctx.fillStyle='#100E24';ctx.fillText(label,lx,ly+27);
    ctx.fillStyle=e.isHost?'#FFCA45':'#FFFFFF';
    ctx.fillText(label,lx,ly+24);
  }else{
    const label=e.npc?'🧟':(e.num||'?')+' '+(e.symbol||'★');
    ctx.font='800 20px Nunito';
    ctx.fillStyle='#100E24';ctx.fillText(label,lx,ly+23);
    ctx.fillStyle='#FFFFFF';ctx.fillText(label,lx,ly+20);
  }
  // vidas: corações grandes abaixo do herói, longe da etiqueta
  if(Host.phase==='play'&&!e.ghost&&e.lives!=null&&
     Host.mode&&Host.mode.id==='tanque'){
    ctx.font='24px Nunito';ctx.textAlign='center';
    const hearts='♥'.repeat(Math.max(0,Math.min(4,e.lives)));
    ctx.fillStyle='rgba(13,10,36,.75)';
    const hw=ctx.measureText(hearts).width;
    ctx.beginPath();ctx.roundRect(e.x-hw/2-8,e.y+vr+4,hw+16,29,9);ctx.fill();
    ctx.fillStyle='#ff5d73';ctx.fillText(hearts,e.x,e.y+vr+26);
  }
  if(e.bomb){ // bomba na cabeça
    const bx=e.x+22,by=e.y-vr-42+Math.sin(Host.elapsed*10)*3;
    const bp=1+Math.sin(Host.elapsed*11)*.13;
    const bombaImg=typeof assetImg==='function'&&
      assetImg('cenas/bomba/objetos/bomba.png');
    if(bombaImg)ctx.drawImage(bombaImg,bx-19*bp,by-19/bp,38*bp,38/bp);
    else{
    ctx.beginPath();ctx.ellipse(bx,by,17*bp,17/bp,0,0,7);
    ctx.fillStyle='#100E24';ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='#ff4757';ctx.stroke();
    ctx.strokeStyle='#FFCA45';ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(bx+6,by-15);ctx.quadraticCurveTo(bx+16,by-26,bx+22,by-20);ctx.stroke();
    ctx.fillStyle=Math.floor(Host.elapsed*8)%2?'#FFCA45':'#FF9F45';
    ctx.beginPath();ctx.arc(bx+23,by-20,5+Math.random()*3,0,7);ctx.fill();}
    ctx.beginPath();ctx.arc(e.x,e.y,38+Math.sin(Host.elapsed*8)*5,0,7);
    ctx.strokeStyle='rgba(255,71,87,.75)';ctx.lineWidth=4;ctx.stroke();}
  if(e.emote){const ey=e.y-vr-64-Math.sin(Math.min(1,e.emote.t*3)*Math.PI)*8;
    const ep=easeOutBack(e.emote.t*3.2,2.6);
    ctx.save();ctx.translate(e.x,ey);ctx.scale(ep,ep);ctx.translate(-e.x,-ey);
    ctx.font='16px "Fredoka"';ctx.textAlign='center';
    const tw2=ctx.measureText(e.emote.txt).width;
    ctx.fillStyle='#FFFFFF';ctx.fillRect(e.x-tw2/2-10,ey-24,tw2+20,34);
    ctx.strokeStyle='#100E24';ctx.lineWidth=4;ctx.strokeRect(e.x-tw2/2-10,ey-24,tw2+20,34);
    ctx.beginPath();ctx.moveTo(e.x-7,ey+10);ctx.lineTo(e.x+7,ey+10);ctx.lineTo(e.x,ey+22);
    ctx.closePath();ctx.fillStyle='#FFFFFF';ctx.fill();ctx.stroke();
    ctx.fillStyle='#100E24';ctx.fillText(e.emote.txt,e.x,ey);ctx.restore();}
  if(e.item){ctx.font='17px "Fredoka"';ctx.textAlign='center';
    ctx.fillStyle='#100E24';ctx.fillText(e.item.toUpperCase()+'!',e.x+2,e.y+e.r+24);
    ctx.fillStyle='#FFCA45';ctx.fillText(e.item.toUpperCase()+'!',e.x,e.y+e.r+22);}
  if(emergeP<1)ctx.restore();
}
function drawHUD(){
  /* Moldura nova (Arthur, 30/12/2026): nome, tempo, vivos e líder
     moram na barra preta acima da arena (updateMoldura) — nenhuma
     faixa cobre o jogo. Aqui só o aviso de evento, pequeno no canto. */
  const ctx=actx;
  if(Host.event){ctx.textAlign='left';ctx.font='800 20px Nunito';
    ctx.fillStyle='rgba(0,0,0,.72)';
    const et='EVENTO: '+({gelo:'CHÃO DE GELO',vento:'VENTANIA',apagao:'APAGÃO'})[Host.event.kind]+
      ' '+Math.ceil(Host.event.t)+'s';
    ctx.beginPath();ctx.roundRect(16,12,ctx.measureText(et).width+22,32,10);ctx.fill();
    ctx.fillStyle='#86efac';ctx.fillText(et,27,35);}
}
function drawIntro(){
  const ctx=actx,m=Host.mode;
  ctx.fillStyle='rgba(23,58,140,.5)';ctx.fillRect(0,0,W,H);
  const p=1-Math.max(0,Host.introT-2.9)/.5; // entrada do cartão
  const scale=.72+.28*easeOutBack(p,1.7);
  // descrição sempre dentro da caixa: normaliza \n literal e quebra por palavra
  const wrap=(txt,maxW)=>{const out=[];
    String(txt||'').replace(/\\n/g,'\n').split('\n').forEach(par=>{
      let cur='';par.split(/\s+/).filter(Boolean).forEach(w=>{
        const t=cur?cur+' '+w:w;
        if(actx.measureText(t).width>maxW&&cur){out.push(cur);cur=w;}else cur=t;});
      if(cur)out.push(cur);});
    return out.length?out:[''];};
  actx.font='800 29px Nunito';
  let linhas=wrap(m.desc,796),descFs=29;
  while(linhas.length>3&&descFs>21){descFs-=2;actx.font='800 '+descFs+'px Nunito';
    linhas=wrap(m.desc,796);}
  actx.font='800 25px Nunito';
  const ctrlLinhas=wrap(m.controls||'Joystick anda • botão = ombrada • emotes no celular!',796);
  const cardH=326+linhas.length*(descFs+9)+(ctrlLinhas.length-1)*32;
  ctx.save();ctx.translate(W/2,H/2);ctx.scale(scale,scale);
  ctx.fillStyle='rgba(10,30,90,.45)';ctx.beginPath();
  ctx.roundRect(-428,-cardH/2+12,872,cardH,28);ctx.fill();
  ctx.fillStyle='#FFFFFF';ctx.beginPath();
  ctx.roundRect(-440,-cardH/2,872,cardH,28);ctx.fill();
  ctx.strokeStyle='#fbbf24';ctx.lineWidth=6;ctx.stroke();
  ctx.textAlign='center';
  let y=-cardH/2+52;
  ctx.font='800 20px Nunito';ctx.fillStyle='#0284c7';
  ctx.fillText('JOGO '+(Host.qi+1)+' DE '+Host.queue.length,0,y);y+=62;
  let nameFs=58;ctx.font='600 '+nameFs+'px Fredoka';
  while(ctx.measureText(m.name).width>796&&nameFs>30){nameFs-=4;
    ctx.font='600 '+nameFs+'px Fredoka';}
  ctx.fillStyle='#173a5e';ctx.fillText(m.name,0,y);y+=52;
  ctx.font='800 '+descFs+'px Nunito';ctx.fillStyle='#334155';
  linhas.forEach(line=>{ctx.fillText(line,0,y);y+=descFs+9;});
  y+=8;
  ctx.font='800 25px Nunito';ctx.fillStyle='#0284c7';
  ctrlLinhas.forEach(line=>{ctx.fillText(line,0,y);y+=32;});y+=14;
  // quem vai jogar: número + nome na cor de cada um (máx 4, uma fileira)
  const roster=participants();
  ctx.font='800 24px Nunito';
  roster.forEach((e,i)=>{
    const rx=(i-(roster.length-1)/2)*212;
    const label=(e.num?e.num+' ':'')+e.name;
    ctx.fillStyle=COLORS[e.avatar.color]||'#FF4F85';
    ctx.beginPath();
    ctx.arc(rx-ctx.measureText(label).width/2-16,y-8,9,0,7);ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='#100E24';ctx.stroke();
    ctx.fillStyle='#173a5e';ctx.fillText(label,rx,y);
  });
  y+=78;
  const n=Math.ceil(Host.introT);
  if(Host.introT>3.05){ctx.font='600 26px Fredoka';ctx.fillStyle='#d97706';
    ctx.fillText('PREPAREM-SE…',0,y);}
  else{const frac=Host.introT-Math.floor(Host.introT);
    const pop=1+.6*easeOutBack(clamp((frac-.68)/.32,0,1),2.8);
    ctx.save();ctx.translate(0,y-30);ctx.scale(pop,pop);
    ctx.font='700 72px Fredoka';ctx.fillStyle='rgba(10,30,90,.35)';ctx.fillText(n+'',5,24);
    ctx.fillStyle='#f59e0b';ctx.fillText(n+'',0,19);ctx.restore();}
  ctx.restore();
}
function drawBanner(){
  // faixa no topo (abaixo do HUD), nunca sobre o centro da arena
  const ctx=actx,b=Host.banner,dur=CONFIG.legibilidade.bannerSeg;
  const p=clamp(b.t/.22,0,1),slide=(1-easeOutBack(p,1.6))*-52;
  ctx.save();ctx.translate(W/2,66);ctx.scale(1,Math.max(.4,easeOutBack(p,1.6)));
  ctx.translate(-W/2,-66);ctx.translate(0,slide);
  ctx.globalAlpha=b.t>dur-.35?clamp((dur-b.t)/.35,0,1):1;
  ctx.textAlign='center';ctx.font='600 34px Fredoka';
  const tw=Math.max(ctx.measureText(b.txt).width,
    b.sub?ctx.measureText(b.sub).width*.72:0)+56;
  const bw=Math.min(W-120,Math.max(340,tw)),bx=W/2-bw/2,
    by=66,bh=b.sub?74:52;
  ctx.fillStyle='rgba(23,58,140,.93)';
  ctx.beginPath();ctx.roundRect(bx,by,bw,bh,16);ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle=b.col;ctx.stroke();
  ctx.fillStyle=b.col;ctx.fillText(b.txt,W/2,by+38);
  if(b.sub){ctx.font='700 21px Nunito';ctx.fillStyle='#FFFFFF';
    ctx.fillText(b.sub,W/2,by+64);}
  ctx.restore();ctx.globalAlpha=1;
}

/* ===== Pré-aquecimento em idle (anti tela preta, 26/12/2026) =====
   O trabalho pesado das telas (EPX dos ícones gel, ícones de forma,
   thumbs do grid) é feito aos poucos enquanto a pessoa está no menu,
   um item por fatia de tempo ocioso — nunca no toque de abrir a tela.
   Se ela tocar antes de terminar, o cache parcial já ajuda e o resto
   constrói preguiçoso por aba. */
(function prewarm(){
  const tarefas=[];
  FACES.forEach(f=>{if(f.src)tarefas.push(()=>gelIcon(f.src));});
  HATS.forEach(h=>{if(h.src)tarefas.push(()=>gelIcon(h.src));});
  SHAPES.forEach(sh=>tarefas.push(()=>
    heroCanvas({...Me.avatar,shape:sh,hat:'nenhum',hatSrc:undefined},40)));
  tarefas.push(()=>drawPickThumbs());
  let i=0;
  const passo=deadline=>{
    while(i<tarefas.length&&(!deadline||deadline.timeRemaining()>6)){
      try{tarefas[i++]();}catch(e){i++;}
      if(!deadline)break; // sem idle callback: um por vez
    }
    if(i<tarefas.length)agenda();
  };
  const agenda=()=>{
    if(window.requestIdleCallback)requestIdleCallback(passo,{timeout:1200});
    else setTimeout(()=>passo(null),90);
  };
  setTimeout(agenda,700); // menu pinta e a música começa primeiro
})();

/* ================= BOOT ================= */
buildPick();
(function(){
  const q=new URLSearchParams(location.search);
  const sala=q.get('sala');
  if(sala)openJoin(sala.toUpperCase());
  else show('scr-menu');
})();

