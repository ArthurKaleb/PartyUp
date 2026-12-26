/* ============================================================
   PARTY CLUB — MOTOR DE MÚSICA (procedural, WebAudio)
   ------------------------------------------------------------
   Cada jogo tem seu arquivo nesta pasta (sumo.js, bomba.js...).
   Este motor só lê a partitura de cada arquivo e toca.

   Como funciona a partitura de cada música:
   - bpm: andamento. passos: 64 passos = 4 compassos de 16 semicolcheias.
   - trilhas: cada trilha é um instrumento.
       {inst:'bumbo', padrao:'x...x...'}        -> percussão (x = bate)
       {inst:'baixo', notas:'A1 - - A1 ...'}    -> notas (nome+oitava, - = silêncio)
       {inst:'melodia', notas:'...', onda:'square', vol:.05}
   - min: intensidade mínima pra trilha entrar (0=intro, 1=jogo,
     2=FASE 2, 3=FASE 3/segundos finais). É assim que a música
     fica DINÂMICA: camadas entram conforme a partida esquenta.
   - max: intensidade máxima (trilha some quando passa dela).

   Intensidade é definida pelo jogo (Musicas.intensidade(0..3)):
   intro/resultados ~0,4 · jogo 1 · FASE 2 = 2 · FASE 3/final = 3.
   O andamento também sobe um pouquinho com a intensidade.
   ============================================================ */
(function(){
'use strict';
const registro={};
let atual=null;          // id da música desejada
let intensidadeAlvo=1, intensidadeAtual=1;
let passo=0, proximoT=0, timer=0;
let ganho=null, ruidoBuf=null, compressor=null;
const stats={notas:0,percussao:0,trocas:0,porMusica:{}};

/* Sound é const global do jogo.js (não mora em window) */
function som(){return (typeof Sound!=='undefined')?Sound:null;}
function ctx(){const s=som();return (s&&s.ctx)||null;}
function ligado(){const s=som();return !s||s.on!==false;}

function garantirNos(){
  const c=ctx();if(!c)return false;
  if(!ganho){
    compressor=c.createDynamicsCompressor();
    compressor.threshold.value=-18;compressor.knee.value=18;
    compressor.ratio.value=6;compressor.attack.value=.004;
    compressor.release.value=.18;
    ganho=c.createGain();ganho.gain.value=0;
    ganho.connect(compressor);
    compressor.connect((som()&&som().master)||c.destination);
    // buffer de ruído único, reaproveitado (nada de alocar por batida)
    ruidoBuf=c.createBuffer(1,c.sampleRate,c.sampleRate);
    const d=ruidoBuf.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  }
  return true;
}
function volumeAlvo(){
  if(!atual||!ligado())return 0;
  const m=registro[atual];if(!m)return 0;
  // intro/resultados (intensidade baixa) = música mais baixinha
  return (m.vol==null?.5:m.vol)*(.45+.55*Math.min(1,intensidadeAtual));
}
function aplicarVolume(rapido){
  if(!ganho)return;const c=ctx();
  ganho.gain.cancelScheduledValues(c.currentTime);
  ganho.gain.setTargetAtTime(volumeAlvo(),c.currentTime,rapido?.05:.35);
}

/* nota "A#3" -> frequência */
const SEMI={C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11};
function freq(nome){
  const m=/^([A-G][#b]?)(-?\d)$/.exec(nome);if(!m)return 0;
  const midi=SEMI[m[1]]+(+m[2]+1)*12;
  return 440*Math.pow(2,(midi-69)/12);
}

function vozNota(f,t,dur,tr){
  const c=ctx(),o=c.createOscillator(),g=c.createGain();
  o.type=tr.onda||'triangle';
  if(tr.desliza){o.frequency.setValueAtTime(f*.94,t);
    o.frequency.exponentialRampToValueAtTime(f,t+Math.min(.18,dur));}
  else o.frequency.setValueAtTime(f,t);
  if(tr.vibrato){const l=c.createOscillator(),lg=c.createGain();
    l.frequency.value=5.5;lg.gain.value=f*.006;
    l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+dur+.05);}
  let saida=g;
  if(tr.filtro){const fl=c.createBiquadFilter();fl.type='lowpass';
    fl.frequency.value=tr.filtro;fl.Q.value=tr.q||.7;g.connect(fl);saida=fl;}
  const v=tr.vol==null?.06:tr.vol;
  const ataque=tr.ataque==null?.008:tr.ataque;
  g.gain.setValueAtTime(0,t);
  g.gain.linearRampToValueAtTime(v,t+ataque);
  g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o.connect(g);saida.connect(ganho);
  o.start(t);o.stop(t+dur+.05);
  o.onended=()=>{try{o.disconnect();g.disconnect();saida.disconnect();}catch(e){}};
  stats.notas++;
  if(atual){const s=stats.porMusica[atual]||(stats.porMusica[atual]={notas:0,percussao:0});
    s.notas++;}
}
function vozRuido(t,dur,vol,filtroFreq,tipoFiltro){
  const c=ctx(),s=c.createBufferSource();s.buffer=ruidoBuf;
  s.loop=true;s.playbackRate.value=.9+Math.random()*.2;
  const f=c.createBiquadFilter();f.type=tipoFiltro||'lowpass';
  f.frequency.value=filtroFreq;
  const g=c.createGain();
  g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  s.connect(f);f.connect(g);g.connect(ganho);
  s.start(t,Math.random()*.5);s.stop(t+dur+.05);
  s.onended=()=>{try{s.disconnect();f.disconnect();g.disconnect();}catch(e){}};
}
function vozTom(f0,f1,t,dur,vol,onda){
  const c=ctx(),o=c.createOscillator(),g=c.createGain();
  o.type=onda||'sine';
  o.frequency.setValueAtTime(f0,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o.connect(g);g.connect(ganho);o.start(t);o.stop(t+dur+.05);
  o.onended=()=>{try{o.disconnect();g.disconnect();}catch(e){}};
}
/* percussões e efeitos temáticos */
function percussao(inst,t,forte,tr){
  const v=(tr&&tr.vol!=null?tr.vol:1)*(forte?1:.65);
  stats.percussao++;
  if(atual){const s=stats.porMusica[atual]||(stats.porMusica[atual]={notas:0,percussao:0});
    s.percussao++;}
  switch(inst){
    case 'bumbo': vozTom(130,42,t,.22,.5*v);break;
    case 'caixa': vozRuido(t,.13,.22*v,1900,'bandpass');vozTom(190,120,t,.07,.12*v,'triangle');break;
    case 'palma': vozRuido(t,.16,.2*v,1500,'bandpass');break;
    case 'chimbal': vozRuido(t,.045,.07*v,7500,'highpass');break;
    case 'chimbalAberto': vozRuido(t,.22,.06*v,7500,'highpass');break;
    case 'taiko': vozTom(105,48,t,.34,.62*v);vozRuido(t,.08,.1*v,700);break;
    case 'taikoAgudo': vozTom(210,120,t,.16,.3*v,'triangle');vozRuido(t,.05,.12*v,1600,'bandpass');break;
    case 'tique': vozTom(1900,1900,t,.035,.1*v,'square');break;
    case 'coracao': vozTom(75,40,t,.16,.55*v);vozTom(68,38,t+.16,.13,.4*v);break;
    case 'esteira': vozRuido(t,.07,.09*v,500);break;
    case 'sino': [1568,2093,2637].forEach((f,i)=>vozTom(f,f,t,.7,.05*v/(i+1),'sine'));break;
    case 'grito': // torcida do sumô: "yo!" sintetizado, curtinho
      vozTom(520,880,t,.14,.07*v,'sawtooth');vozRuido(t,.12,.05*v,1200,'bandpass');break;
    case 'cacarejo': // galinha: dois clucks rápidos, sem irritar
      vozTom(900,520,t,.07,.06*v,'square');vozTom(980,560,t+.1,.08,.055*v,'square');break;
    case 'shaker': vozRuido(t,.06,.06*v,5200,'highpass');break;
    case 'cowbell': vozTom(587,587,t,.16,.09*v,'square');vozTom(845,845,t,.12,.06*v,'square');break;
  }
}

function durPasso(m){
  const bpm=m.bpm*(1+.035*Math.max(0,intensidadeAtual-1));
  return 60/bpm/4; // semicolcheia
}
function agendarPasso(p,t){
  const m=registro[atual];if(!m)return;
  const total=m.passos||64, s=p%total;
  const swing=(m.swing||0)*durPasso(m);
  const tt=t+(s%2?swing:0);
  for(const tr of m.trilhas){
    if(intensidadeAtual<(tr.min||0)-.25)continue;
    if(tr.max!=null&&intensidadeAtual>tr.max+.25)continue;
    if(tr.padrao){
      const ch=tr.padrao[s%tr.padrao.length];
      if(ch==='x'||ch==='X')percussao(tr.inst,tt,ch==='X',tr);
    }else if(tr.notas){
      const lista=tr._lista||(tr._lista=tr.notas.trim().split(/\s+/));
      const nome=lista[s%lista.length];
      if(nome&&nome!=='-'){
        // acorde: notas ligadas com + (ex. C3+E3+G3)
        const dur=(tr.dur||1.8)*durPasso(m);
        nome.split('+').forEach(n=>{const f=freq(n);if(f)vozNota(f,tt,dur,tr);});
      }
    }
  }
}
function tick(){
  const c=ctx();if(!c||!atual)return;
  // intensidade desliza suave (sem salto de camada/andamento)
  intensidadeAtual+=(intensidadeAlvo-intensidadeAtual)*.06;
  if(Math.abs(intensidadeAlvo-intensidadeAtual)<.01)intensidadeAtual=intensidadeAlvo;
  aplicarVolume(false);
  if(!ligado()){proximoT=c.currentTime+.05;return;}
  const m=registro[atual];if(!m)return;
  if(proximoT<c.currentTime)proximoT=c.currentTime+.05;
  while(proximoT<c.currentTime+.16){
    agendarPasso(passo,proximoT);
    proximoT+=durPasso(m);passo++;
  }
}
function iniciarTimer(){
  if(timer)return;
  timer=setInterval(tick,27);
}

window.Musicas={
  registrar(id,partitura){registro[id]=partitura;},
  /* toca a música do jogo (ou 'festa' no lobby). Troca suave:
     a nova entra do começo do compasso, volume desliza. */
  tocar(id,intensidade){
    if(intensidade!=null)intensidadeAlvo=intensidade;
    if(atual===id){this.retomar();return;}
    atual=id;passo=0;stats.trocas++;
    if(som())som().resume();
    if(garantirNos()){proximoT=ctx().currentTime+.06;aplicarVolume(false);}
    iniciarTimer();
  },
  intensidade(v){intensidadeAlvo=Math.max(0,Math.min(3,v));},
  parar(){
    atual=null;aplicarVolume(false);
    clearInterval(timer);timer=0;
  },
  retomar(){
    if(!atual)return;
    if(som())som().resume();
    if(garantirNos()){proximoT=ctx().currentTime+.06;aplicarVolume(true);}
    iniciarTimer();
  },
  atual(){return atual;},
  _stats:stats,
  _registro:registro,
  _intensidade(){return intensidadeAtual;},
  _estado(){return{passo,proximoT,timer:!!timer,ganho:!!ganho,alvo:intensidadeAlvo};},
  _tick:tick
};

/* Tema do lobby/menu: festa animada (o antigo loop, refeito em partitura) */
Musicas.registrar('festa',{
  nome:'Festa no lobby',bpm:124,swing:.06,vol:.42,passos:64,
  trilhas:[
    {inst:'bumbo',padrao:'x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...'},
    {inst:'palma',min:1,padrao:'....x.......x.......x.......x.......x.......x.......x.......x...'},
    {inst:'chimbal',min:1,padrao:'..x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.'},
    {inst:'baixo',onda:'triangle',vol:.11,dur:1.6,notas:
      'A1 - A1 - C2 - A1 - E1 - E1 - G1 - E1 - F1 - F1 - A1 - C2 - G1 - G1 - B1 - D2 - '+
      'A1 - A1 - C2 - A1 - E1 - E1 - G1 - E1 - F1 - E1 - D1 - E1 - A1 - - - - - -'},
    {inst:'melodia',onda:'square',vol:.028,dur:1.4,min:1,notas:
      '- - - - - - - - - - - - - - - - A3 - C4 E4 - C4 A3 - G3 - B3 D4 - B3 G3 - '+
      'F3 - A3 C4 - A3 F3 - E3 - G3 B3 - G3 E3 - A3 - - - - - - - - - - - - - - -'}
  ]
});
})();
