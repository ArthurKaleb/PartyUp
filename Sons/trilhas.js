/* ============================================================
   PARTY CLUB — TRILHAS DE ÁUDIO (pasta Sons/)
   ------------------------------------------------------------
   Músicas de verdade que o Luciano subiu no repositório.
   Cada lugar do jogo aponta pra uma trilha aqui embaixo:
   pra trocar onde uma música toca, é só mudar o MAPA.

   Análise das trilhas (26/12/2026, ffprobe + espectro):
   - Tutorial: 1:38, a mais baixinha e suave -> tela inicial
     e grid de jogos (pedido do Luciano), personalizar.
   - Carnival Kerfuffle: 4:00, big band de carnaval/feira
     -> lobby (festa) e Futebol (arquibancada).
   - Aviary Action: 4:01, rápida; "aviary" = viveiro de
     pássaros -> Pega as Galinhas.
   - Admission to Perdition: 3:47, a mais rápida e tensa,
     clima de perdição -> Bomba (tensão) e Zumbi (mais
     devagar e abafada, via rate/filtro).
   - Funhouse Frazzle: 3:07, casa de diversões maluca
     -> Pinte o Chão.
   - Dinossauro (runner top-down) usa Admission to Perdition acelerada
     (1.07): tensão de fuga, diferente da Bomba (1.0) e do
     Zumbi (0.90 abafada).
   - Winner Takes All: 2:14, "o vencedor leva tudo"
     -> tela do vencedor/final e, desacelerada, Tanques
     (metais em marcha).
   - Banco: Funhouse Frazzle acelerada (1.06) — fuga maluca.
   - Corrida: Aviary Action acelerada (1.05) — velocidade.
   - Futebol: Carnival Kerfuffle acelerada (1.08) — festa
     de arquibancada.
   São 6 trilhas pra 19 jogos + telas: onde repete, o rate
   (velocidade) e o volume mudam pra não parecer a mesma.

   Se um arquivo não carregar (404/formato), cai na música
   procedural da pasta musicas/ se ela existir — o jogo
   nunca fica mudo nem quebra.
   ============================================================ */
(function(){
'use strict';
const BASE='Sons/';
const ARQ={
  tutorial:'Cuphead OST - Tutorial [Music] - MasStream (128k).mp3',
  carnaval:'Cuphead OST - Carnival Kerfuffle [Music] - MasStream (128k).mp3',
  passaros:'Cuphead OST - Aviary Action [Music] - MasStream (128k).mp3',
  perdicao:'Cuphead OST - Admission to Perdition [Music] - MasStream (128k).mp3',
  diversao:'Cuphead OST - Funhouse Frazzle [Music] - MasStream (128k).mp3',
  vencedor:'Cuphead OST - Winner Takes All [Music] - MasStream (128k).mp3',
  missao:'missao-impossivel.m4a'
};
/* lugar -> {trilha, vol (equilibra o loudness de cada arquivo),
   rate (velocidade base), filtro (Hz do passa-baixa, opcional)} */
const MAPA={
  tutorial:{trilha:'tutorial',vol:.62,rate:1},          // inicial, grid, personalizar
  lobby:   {trilha:'carnaval',vol:.42,rate:1},          // sala de espera
  festa:   {trilha:'carnaval',vol:.42,rate:1},          // apelido antigo do lobby
  bomba:   {trilha:'perdicao',vol:.44,rate:1},
  tanque:  {trilha:'vencedor',vol:.44,rate:.94},
  zumbi:   {trilha:'perdicao',vol:.40,rate:.90,filtro:1400},
  dinossauro:{trilha:'perdicao',vol:.46,rate:1.07},
  pintor:  {trilha:'diversao',vol:.44,rate:.98},
  galinhas:{trilha:'passaros',vol:.44,rate:1},
  banco:   {trilha:'diversao',vol:.44,rate:1.06},
  corrida: {trilha:'passaros',vol:.42,rate:1.05},
  futebol: {trilha:'carnaval',vol:.46,rate:1.08},
  basquete:{trilha:'carnaval',vol:.45,rate:1.13},
  prisao:  {trilha:'missao',vol:.5,rate:1}, // Missão Impossível na Fuga da Prisão
  obstaculos:{trilha:'diversao',vol:.45,rate:1.12}, // Funhouse acelerada: inversão na caverna
  pizza:   {trilha:'diversao',vol:.44,rate:1.12},
  avioes:  {trilha:'passaros',vol:.44,rate:1.08}, // Aviary Action: voo e entrega
  tenis:   {trilha:'vencedor',vol:.42,rate:1.0},  // metais de marcha: quadra elegante
  pirata:  {trilha:'carnaval',vol:.44,rate:1.04}, // festa na ilha do tesouro
  katana:  {trilha:'diversao',vol:.44,rate:1.18}, // batalha acelerada no dojo
  castelo: {trilha:'vencedor',vol:.46,rate:1.06}, // marcha medieval de cerco
  patos:   {trilha:'diversao',vol:.46,rate:1.22}, // tiroteio de patos acelerado
  vencedor:{trilha:'vencedor',vol:.50,rate:1}           // resultados e final da festa
};
let atual=null, intensidadeAlvo=1, fora=false;   // fora = saiu do site: música parada
let canalA=null, canalB=null, ativo=null;   // dois <audio> pro crossfade
let ganhoA=null, ganhoB=null, filtro=null, nosProntos=false;
const falhou=new Set();
const stats={trocas:0,fallbacks:0,porLugar:{}};

function som(){return (typeof Sound!=='undefined')?Sound:null;}
function ligado(){const s=som();return !s||s.on!==false;}
function podeTocar(){return ligado()&&!fora&&!document.hidden;}
function ctx(){const s=som();return (s&&s.ctx)||null;}

function novoAudio(){
  const a=new Audio();a.loop=true;a.preload='auto';a.crossOrigin='anonymous';
  return a;
}
function garantirNos(){
  const c=ctx();if(!c||nosProntos)return !!c;
  try{
    canalA=novoAudio();canalB=novoAudio();
    const srcA=c.createMediaElementSource(canalA);
    const srcB=c.createMediaElementSource(canalB);
    ganhoA=c.createGain();ganhoB=c.createGain();
    ganhoA.gain.value=0;ganhoB.gain.value=0;
    filtro=c.createBiquadFilter();filtro.type='lowpass';filtro.frequency.value=18000;
    const comp=c.createDynamicsCompressor();
    comp.threshold.value=-18;comp.knee.value=18;comp.ratio.value=6;
    srcA.connect(ganhoA);srcB.connect(ganhoB);
    ganhoA.connect(filtro);ganhoB.connect(filtro);
    filtro.connect(comp);
    // barramento de música separado: impacto grande abaixa só ela
    comp.connect((som()&&(som().musicBus||som().master))||c.destination);
    [canalA,canalB].forEach(a=>a.addEventListener('error',()=>{
      if(a===ativo&&atual)fallback(atual);
    }));
    nosProntos=true;
  }catch(e){nosProntos=false;}
  return nosProntos;
}
function volumeDe(lugar){
  const m=MAPA[lugar];if(!m||!ligado())return 0;
  // intro/resultados (intensidade baixa) = música mais baixinha
  return m.vol*(.45+.55*Math.min(1,intensidadeAlvo))*(intensidadeAlvo>1?1.08:1);
}
function rateDe(lugar){
  const m=MAPA[lugar];if(!m)return 1;
  // dinâmico: fases finais aceleram um pouquinho, sem deformar
  return m.rate*(1+.022*Math.max(0,intensidadeAlvo-1));
}
function aplicar(rapido){
  if(!nosProntos||!ativo)return;
  if(!podeTocar()){ativo.pause();const o=ativo===canalA?canalB:canalA;if(o)o.pause();return;}
  const c=ctx(),t=c.currentTime,dur=rapido?.15:1.1;
  const gAtivo=ativo===canalA?ganhoA:ganhoB;
  const gOutro=ativo===canalA?ganhoB:ganhoA;
  const outro=ativo===canalA?canalB:canalA;
  gAtivo.gain.cancelScheduledValues(t);
  gAtivo.gain.setTargetAtTime(volumeDe(atual),t,dur/3);
  gOutro.gain.cancelScheduledValues(t);
  gOutro.gain.setTargetAtTime(0,t,dur/3);
  if(outro&&!outro.paused)setTimeout(()=>{if(outro!==ativo)outro.pause();},dur*1000+200);
  const m=MAPA[atual];
  if(m){
    ativo.playbackRate=rateDe(atual);
    filtro.frequency.setTargetAtTime(m.filtro||18000,t,.2);
  }
}
function fallback(lugar){
  // arquivo não carregou: música procedural da pasta musicas/, se existir
  const trilha=MAPA[lugar]&&MAPA[lugar].trilha;
  if(trilha)falhou.add(trilha);
  stats.fallbacks++;
  if(fora||document.hidden)return;   // fora do site nada toca; ao voltar, voltar() retoma
  if(window.Musicas){
    const proc=['bomba','tanque','zumbi','dinossauro','pintor','galinhas','banco','corrida','futebol','basquete','prisao','obstaculos','pizza','avioes','tenis','pirata','katana','castelo','patos']
      .includes(lugar)?lugar:'festa';
    Musicas.tocar(proc,intensidadeAlvo);
  }
}
function tocar(lugar,intensidade){
  if(!MAPA[lugar])lugar='lobby';
  if(intensidade!=null)intensidadeAlvo=intensidade;
  const mesmoLugar=lugar===atual;
  atual=lugar;stats.porLugar[lugar]=(stats.porLugar[lugar]||0)+1;
  if(falhou.has(MAPA[lugar].trilha)){fallback(lugar);return;}
  if(window.Musicas&&Musicas.atual&&Musicas.atual())Musicas.parar();
  if(!garantirNos()){fallback(lugar);return;}
  const src=BASE+encodeURIComponent(ARQ[MAPA[lugar].trilha]);
  if(mesmoLugar&&ativo&&ativo.src.endsWith(src.split('/').pop())){
    aplicar(true);retomar();return;
  }
  stats.trocas++;
  const proximo=ativo===canalA?canalB:canalA;
  proximo.src=src;proximo.currentTime=0;
  ativo=proximo;
  aplicar(false);retomar();
}
function retomar(){
  if(!ativo||!podeTocar())return;
  const p=ativo.play();
  if(p&&p.catch)p.catch(()=>{/* autoplay bloqueado: próximo toque retoma */});
}
function intensidade(n){
  intensidadeAlvo=n;
  if(atual&&falhou.has(MAPA[atual].trilha)){
    if(window.Musicas&&podeTocar())Musicas.intensidade(n);return;
  }
  aplicar(true);
}
/* Saiu do site (aba/app/minimizar/bloquear/fechar): para de verdade.
   Voltou: retoma a trilha da tela atual se o SOM estiver ON. */
function suspender(){
  fora=true;
  if(canalA)canalA.pause();if(canalB)canalB.pause();
  if(window.Musicas)Musicas.parar();
}
function voltar(){
  fora=false;
  if(!atual||!ligado())return;
  if(falhou.has(MAPA[atual].trilha)){fallback(atual);return;}
  aplicar(true);retomar();   // se o navegador exigir gesto, o 1º toque retoma
}
function parar(){
  atual=null;
  if(canalA)canalA.pause();if(canalB)canalB.pause();
  if(window.Musicas)Musicas.parar();
}
window.Trilhas={
  tocar,intensidade,parar,retomar,suspender,voltar,aplicar:()=>aplicar(true),
  atual:()=>atual,mapa:MAPA,stats,
  tocando:()=>!!(ativo&&!ativo.paused&&ativo.currentTime>0),
  srcAtual:()=>ativo?decodeURIComponent(ativo.src.split('/').pop()):null
};
})();
