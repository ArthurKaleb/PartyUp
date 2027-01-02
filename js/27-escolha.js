'use strict';
/* ================= ESCOLHA DE JOGOS (grid) ================= */
const MODE_ACCENT={bomba:'#FF4F85',tanque:'#52d273',
  zumbi:'#2ed573',dinossauro:'#35B6D9',pintor:'#2ee66b',galinhas:'#FFB03D',
  banco:'#2ED573',corrida:'#FF6B35',futebol:'#00C2FF',basquete:'#FF7A1A',prisao:'#FFCA45',
  obstaculos:'#FF8A1E',pizza:'#FF7A1A',avioes:'#29A8E8',tenis:'#7ED321',pirata:'#FFCA45',katana:'#FF5964',castelo:'#FFCA45',patos:'#FFD32A'};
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
  }else if(id==='avioes'){
    bg('#35b6f2','#8fdcff');
    /* nuvens nas bordas + ilhas-alvo */
    for(const[cx,cy]of[[36,26],[150,14],[272,30],[52,158],[286,150],[170,168]]){
      ell(cx,cy,44,17,'#FFFFFF');ell(cx-20,cy+5,28,13,'#FFFFFF');
      ell(cx+22,cy+5,30,14,'#EAF6FF');}
    for(const[cx,cy]of[[86,128],[238,66]]){
      ell(cx,cy,34,24,'#f2d492',3);ell(cx,cy,26,18,'#57c84e');
      circ(cx,cy,15,'#e63b47',2.5);circ(cx,cy,9,'#FFFFFF');circ(cx,cy,4.5,'#e63b47');}
    /* avioes de cima soltando caixa de paraquedas */
    const aviao=(cx,cy,ang,col)=>{x.save();x.translate(cx,cy);x.rotate(ang);
      rect(-7,-30,14,60,col,3);ell(0,0,30,12,col,3);
      circ(8,0,9,'#334155',2.5);ell(30,0,7,17,'rgba(60,70,90,.55)');
      x.restore();};
    aviao(96,58,.5,'#FF4757');aviao(226,118,-2.6,'#00C2FF');aviao(160,96,2.9,'#FFCA45');
    for(const[cx,cy]of[[128,86],[196,140]]){
      ell(cx,cy-14,15,8,'#FFFFFF',2.5);rect(cx-8,cy,16,13,'#c47b33',2.5);}
    hero(0,96,58,34,.2);hero(1,226,118,34,-.2);
  }else if(id==='tenis'){
    bg('#3f9e4d','#2c7a38');
    rect(24,22,272,136,'#2f9be8',4);
    x.strokeStyle='#FFFFFF';x.lineWidth=3.5;
    x.strokeRect(24,22,272,136);
    x.beginPath();x.moveTo(24,48);x.lineTo(296,48);
    x.moveTo(24,132);x.lineTo(296,132);
    x.moveTo(88,48);x.lineTo(88,132);x.moveTo(232,48);x.lineTo(232,132);
    x.moveTo(88,90);x.lineTo(232,90);x.stroke();
    rect(156,14,8,152,'rgba(16,14,36,.65)');
    circ(186,64,13,'#c8e63c',3);
    hero(0,74,62,42,.15);hero(2,74,122,42,-.1);
    hero(1,248,58,42,-.15);hero(3,248,120,42,.1);
  }else if(id==='pirata'){
    bg('#25c2d8','#1593b8');
    ell(160,96,138,74,'#f2d492',4);ell(160,96,108,56,'#63c74d');
    for(const[cx,cy]of[[52,40],[268,44],[60,148]]){
      circ(cx,cy,20,'#2e9e4f',3);circ(cx-14,cy+8,14,'#37b75c',3);}
    for(const[cx,cy]of[[110,110],[196,80],[160,132]]){
      ell(cx,cy,20,11,'#6e4a22',3);ell(cx,cy-2,13,7,'#4a2f14');}
    rect(142,58,36,28,'#c47b33',3);circ(160,58,15,'#FFCA45',3);
    hero(0,96,84,42,.15);hero(1,226,112,42,-.1);hero(3,160,140,38,.1);
    bang(160,40,'#FFCA45',30);
  }else if(id==='katana'){
    bg('#8a5a35','#6e4525');
    rect(22,20,276,140,'#c99a5e',4);
    x.strokeStyle='#b33939';x.lineWidth=6;
    x.beginPath();x.arc(160,90,52,0,7);x.stroke();
    for(const[cx,cy]of[[44,36],[276,40],[52,146],[272,144]])
      circ(cx,cy,17,'#ffb7d5',3);
    circ(214,128,17,'#2b2b3a',3);
    x.font='20px "Fredoka"';x.fillText('💣',214,135);
    hero(0,104,84,44,.2);hero(1,216,76,44,-.2);hero(3,160,128,40,.1);
    x.strokeStyle='#FFFFFF';x.lineWidth=7;x.lineCap='round';
    x.beginPath();x.arc(128,84,34,-.6,.9);x.stroke();
    x.beginPath();x.arc(192,76,34,2.2,3.7);x.stroke();
  }else if(id==='castelo'){
    bg('#63c74d','#3f9e4d');
    rect(138,0,44,180,'#d9b878');rect(0,68,320,44,'#d9b878');
    circ(160,90,44,'#b8c4ce',4);
    for(const[cx,cy,col]of[[52,44,'#FF5964'],[268,44,'#00C2FF'],
        [52,140,'#42DDB0'],[268,140,'#FFCA45']]){
      rect(cx-30,cy-26,60,52,col,4);
      circ(cx-30,cy-26,13,col,3);circ(cx+30,cy-26,13,col,3);
      circ(cx-30,cy+26,13,col,3);circ(cx+30,cy+26,13,col,3);}
    x.font='30px "Fredoka"';x.fillText('👑',160,80);
    hero(0,128,112,42,.15);hero(1,196,70,42,-.15);
  }else if(id==='patos'){
    bg('#7a4a63','#4a2c44');
    rect(30,132,260,14,'#a06a35',3);rect(70,84,180,13,'#a06a35',3);
    rect(180,44,110,12,'#a06a35',3);
    const pato=(cx,cy,col,dir)=>{ell(cx,cy,26,20,col,3);
      circ(cx+dir*20,cy-16,14,col,3);
      ell(cx+dir*36,cy-13,10,6,'#ff9f1a',2);};
    pato(96,112,'#FFD32A',1);pato(238,64,'#FF5964',-1);
    pato(150,164,'#42DDB0',1);
    x.font='26px "Fredoka"';x.fillText('🔫',132,104);
    x.fillText('💣',206,52);
    bang(268,120,'#FFCA45',26);
  }
}


