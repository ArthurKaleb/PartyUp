'use strict';
/* ================= SOM (efeitos fortes, com corpo) =================
   26/12/2026 — pedido do Luciano: botão e efeitos mais fortes.
   Cadeia: efeitos e música em barramentos separados -> master ->
   analisador -> limitador -> saída. Efeito tem transiente + corpo
   grave + cauda curta; impacto grande abaixa a música por um
   instante (ducking leve), sem ela sumir nem bombear. */
const Sound={ctx:null,on:true,fora:false,musicTimer:0,step:0,_last:{},_duckUntil:0,
  init(){if(this.ctx)return;try{
    this.ctx=new(window.AudioContext||window.webkitAudioContext)();
    const c=this.ctx;
    this.limiter=c.createDynamicsCompressor();
    this.limiter.threshold.value=-5;this.limiter.knee.value=3;
    this.limiter.ratio.value=20;this.limiter.attack.value=.002;
    this.limiter.release.value=.18;
    this.limiter.connect(c.destination);
    this.analyser=c.createAnalyser();this.analyser.fftSize=2048;
    this.analyser.connect(this.limiter);
    this.master=c.createGain();this.master.gain.value=.76;
    this.master.connect(this.analyser);
    this.fx=c.createGain();this.fx.gain.value=1.05;this.fx.connect(this.master);
    this.musicBus=c.createGain();this.musicBus.gain.value=1;
    this.musicBus.connect(this.master);
    // buffer de ruído único reaproveitado (antes criava um por efeito)
    const n=Math.floor(c.sampleRate*1.4);
    this.noiseBuf=c.createBuffer(1,n,c.sampleRate);
    const d=this.noiseBuf.getChannelData(0);let lp=0;
    for(let i=0;i<n;i++){const w=Math.random()*2-1;
      lp=lp*.72+w*.28;d[i]=w*.72+lp*.55;} // branco + um pouco de corpo
  }catch(e){}},
  resume(){if(document.hidden||this.fora)return;this.init();
    if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume();},
  /* evita 4 impactos no mesmo frame virarem uma parede clipada */
  _gate(nome,ms){const t=performance.now();
    if(t-(this._last[nome]||0)<ms)return false;this._last[nome]=t;return true;},
  duck(nivel,dur){if(!this.ctx||!this.musicBus||this.fora||document.hidden)return;
    const t=this.ctx.currentTime,ate=t+(dur||.3);
    if(ate<this._duckUntil&&nivel>.7)return; // já abaixada: não bombeia
    this._duckUntil=Math.max(this._duckUntil,ate);
    const g=this.musicBus.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(nivel,t,.012);
    g.setTargetAtTime(1,ate,.09);},
  tone(f0,f1,dur,type,vol,when,opts){if(!this.ctx||!this.on||this.fora||document.hidden)return;
    opts=opts||{};const t=this.ctx.currentTime+(when||0);
    const o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(Math.max(20,f0),t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    const v=vol||.3,atk=opts.atk==null?.004:opts.atk;
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(v,t+atk);
    g.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(g);g.connect(this.fx);o.start(t);o.stop(t+dur+.03);
    if(opts.harm){ // harmônico por cima: presença sem precisar gritar
      const o2=this.ctx.createOscillator(),g2=this.ctx.createGain();
      o2.type=opts.harmType||'triangle';
      o2.frequency.setValueAtTime(Math.max(40,f0*2),t);
      o2.frequency.exponentialRampToValueAtTime(Math.max(40,f1*2),t+dur*.8);
      g2.gain.setValueAtTime(.0001,t);
      g2.gain.exponentialRampToValueAtTime(v*opts.harm,t+atk);
      g2.gain.exponentialRampToValueAtTime(.001,t+dur*.8);
      o2.connect(g2);g2.connect(this.fx);o2.start(t);o2.stop(t+dur);}},
  noise(dur,vol,freq,when,opts){if(!this.ctx||!this.on||this.fora||document.hidden)return;
    opts=opts||{};const t=this.ctx.currentTime+(when||0);
    const s=this.ctx.createBufferSource();s.buffer=this.noiseBuf;s.loop=true;
    const f=this.ctx.createBiquadFilter();
    f.type=opts.type||'lowpass';f.Q.value=opts.q||.7;
    f.frequency.setValueAtTime(freq||900,t);
    if(opts.freqEnd)f.frequency.exponentialRampToValueAtTime(
      Math.max(40,opts.freqEnd),t+dur);
    const g=this.ctx.createGain(),v=vol||.3;
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(v,t+(opts.atk==null?.003:opts.atk));
    g.gain.exponentialRampToValueAtTime(.001,t+dur);
    s.connect(f);f.connect(g);g.connect(this.fx);
    s.start(t,Math.random());s.stop(t+dur+.03);},
  /* ---- botões / interface: thock com corpo, variação leve ---- */
  click(){const p=1+rand(-.04,.04);
    this.noise(.035,.16,3200,0,{type:'highpass'});
    this.tone(225*p,92,.11,'triangle',.42,0,{harm:.35});
    this.tone(640*p,420,.05,'sine',.12,.005);},
  back(){const p=1+rand(-.03,.03);
    this.noise(.04,.13,2400,0,{type:'highpass'});
    this.tone(340*p,150,.16,'triangle',.4,0,{harm:.3});
    this.tone(170*p,95,.14,'sine',.3,.01);},
  select(){const p=1+rand(-.04,.05);
    this.noise(.04,.15,3400,0,{type:'highpass'});
    this.tone(330*p,520*p,.12,'triangle',.44,0,{harm:.4});
    this.tone(165*p,220*p,.12,'sine',.3,0);},
  deselect(){const p=1+rand(-.03,.03);
    this.noise(.04,.13,2600,0,{type:'highpass'});
    this.tone(430*p,210*p,.14,'triangle',.4,0,{harm:.3});
    this.tone(200*p,120*p,.13,'sine',.28,0);},
  confirm(){this.thump(.34);
    [523,784].forEach((f,i)=>this.tone(f,f,.2,'triangle',.34,i*.075,{harm:.45}));
    this.noise(.16,.1,5200,.05,{type:'highpass'});},
  start(){this.duck(.72,.55);this.thump(.62);
    [392,523,659,784].forEach((f,i)=>
      this.tone(f,f,.3,'triangle',.36,i*.09,{harm:.5}));
    this.noise(.5,.14,3600,.08,{type:'bandpass',q:.6});},
  error(){this.tone(180,120,.22,'square',.24,0,{harm:.25});
    this.tone(121,90,.24,'square',.2,.03);this.noise(.08,.1,700);},
  tick(){if(!this._gate('tick',70))return;
    this.noise(.025,.08,3800,0,{type:'highpass'});
    this.tone(720,520,.045,'triangle',.14);},
  pop(){if(!this._gate('pop',35))return;const p=1+rand(-.06,.06);
    this.noise(.045,.18,3000,0,{type:'highpass'});
    this.tone(380*p,105,.14,'triangle',.46,0,{harm:.4});
    this.tone(190*p,80,.13,'sine',.34,0);},
  /* ---- jogo: impacto com peso ---- */
  thump(v){if(!this._gate('thump',45))return;
    const p=clamp(.42+(v||.35)*.85,.45,.95);
    this.noise(.06,p*.34,2600,0,{type:'bandpass',q:.8}); // transiente
    this.tone(168,42,.24,'sine',p,0,{harm:.18});        // corpo grave
    this.noise(.16,p*.3,520,0,{freqEnd:180});           // cauda
    if(p>.68)this.duck(.8,.22);},
  dash(){if(!this._gate('dash',60))return;
    this.noise(.24,.34,520,0,{type:'bandpass',q:1.1,freqEnd:2600,atk:.02});
    this.tone(190,540,.2,'sawtooth',.13);
    this.tone(95,180,.18,'sine',.22);},
  boing(){const p=1+rand(-.05,.05);
    this.tone(165*p,460*p,.26,'square',.2,0,{harm:.35});
    this.tone(82*p,190*p,.22,'sine',.26);},
  coin(){[659,988].forEach((f,i)=>
      this.tone(f,f,i?.22:.1,'square',.22,i*.07,{harm:.5}));
    this.noise(.12,.08,6200,.05,{type:'highpass'});
    this.tone(330,330,.12,'triangle',.18);},
  splat(){if(!this._gate('splat',55))return;
    this.noise(.24,.5,950,0,{type:'bandpass',q:.7,freqEnd:320});
    this.tone(230,52,.26,'sine',.5,0,{harm:.15});
    [.05,.11].forEach((w,i)=>this.tone(520-i*140,240,.07,'sine',.14,w));},
  paint(){if(!this._gate('paint',70))return;
    this.noise(.3,.46,760,0,{type:'bandpass',q:.6,freqEnd:240,atk:.015});
    this.tone(300,70,.24,'triangle',.34);
    this.noise(.14,.16,3400,.03,{type:'highpass'});},
  tomato(){this.noise(.16,.22,900,0,{type:'bandpass',q:1.2,freqEnd:2800,atk:.03});
    this.tone(420,900,.15,'triangle',.16);},
  shot(){if(!this._gate('shot',70))return;this.duck(.82,.18);
    this.noise(.16,.55,1900,0,{type:'bandpass',q:.55,freqEnd:420});
    this.noise(.05,.3,5200,0,{type:'highpass'});
    this.tone(185,48,.24,'square',.42,0,{harm:.2});
    this.tone(92,36,.3,'sine',.55);},
  ricochet(){if(!this._gate('ricochet',80))return;const p=1+rand(-.08,.08);
    this.tone(1560*p,880*p,.18,'triangle',.26,0,{harm:.6});
    this.noise(.07,.16,5600,0,{type:'highpass'});},
  explosion(){if(!this._gate('explosion',120))return;this.duck(.58,.55);
    this.noise(.08,.5,6000,0,{type:'highpass'});          // estalo
    this.noise(.9,.82,980,0,{freqEnd:110,atk:.006});     // corpo
    this.tone(138,24,.95,'sine',.95,0,{harm:.12});       // sub
    this.noise(.5,.3,300,.05,{freqEnd:90});},            // cauda grave
  chicken(gold){if(!this._gate('chicken',90))return;
    // cacarejo sintetizado: dois chirps curtos com corpo
    [0,.11].forEach((w,i)=>{
      this.tone(760+i*160,1180+i*120,.09,'square',.2,w,{harm:.4});
      this.noise(.06,.1,2400,w,{type:'bandpass',q:1.4});});
    this.tone(380,300,.14,'triangle',.2,.02);
    if(gold)this.coin();},
  deliver(){this.chicken(false);this.goal();},
  steal(){this.chicken(false);
    this.tone(880,520,.24,'square',.22,.08,{harm:.4});
    this.tone(440,300,.22,'triangle',.24,.08);},
  /* ---- dinossauro: passo pesado, rugido e mordida ---- */
  dinoStep(){if(!this._gate('dinoStep',190))return;
    this.noise(.14,.34,420,0,{freqEnd:140});
    this.tone(74,34,.22,'sine',.62);
    this.noise(.05,.12,1500,0,{type:'bandpass',q:.8});},
  dinoRoar(big){if(!this._gate('dinoRoar',500))return;
    this.duck(big?.62:.76,big?.8:.5);
    const base=big?82:96;
    [0,.035,-.02].forEach((det,i)=>
      this.tone(base*(1+det),base*.52,big?.95:.62,'sawtooth',.34-i*.06,0,{harm:.22,atk:.05}));
    this.tone(base/2,base*.3,big?1:.66,'sine',.66,0,{atk:.04});
    this.noise(big?.85:.55,.4,760,0,{type:'bandpass',q:.55,freqEnd:240,atk:.05});
    this.noise(.3,.16,2600,.04,{type:'bandpass',q:1.1,freqEnd:900});},
  dinoBite(){if(!this._gate('dinoBite',300))return;this.duck(.66,.5);
    this.noise(.07,.55,5200,0,{type:'highpass'});       // estalo dos dentes
    this.noise(.34,.62,1100,0,{type:'bandpass',q:.6,freqEnd:260});
    this.tone(150,36,.42,'sine',.9);
    this.tone(310,90,.2,'square',.3,.015,{harm:.2});},
  jump(){if(!this._gate('jump',70))return;const p=1+rand(-.05,.05);
    this.noise(.2,.3,700,0,{type:'bandpass',q:1.2,freqEnd:2400,atk:.015});
    this.tone(240*p,620*p,.24,'square',.2,0,{harm:.35});
    this.tone(120*p,300*p,.22,'sine',.28);},
  scrape(){if(!this._gate('scrape',220))return;
    this.noise(.32,.4,900,0,{type:'bandpass',q:.6,freqEnd:300});
    this.tone(140,60,.28,'triangle',.4);},
  crateSmash(){if(!this._gate('crateSmash',160))return;
    this.noise(.3,.58,1700,0,{type:'bandpass',q:.55,freqEnd:340});
    this.noise(.12,.34,4200,0,{type:'highpass'});
    this.tone(190,58,.3,'triangle',.5);
    [.05,.12].forEach(w=>this.noise(.09,.2,2400,w,{type:'bandpass',q:1.3}));},
  infect(){this.duck(.78,.35);
    this.tone(118,58,.55,'sawtooth',.42,0,{harm:.3});
    this.tone(124,63,.55,'sawtooth',.3,.02);
    this.noise(.4,.34,620,0,{type:'bandpass',q:.8,freqEnd:220});
    this.tone(59,34,.5,'sine',.5);},
  whistle(){[0,.24].forEach(w=>{
      this.tone(2150,2380,.18,'square',.15,w,{harm:.35});
      this.noise(.16,.07,5200,w,{type:'highpass'});});},
  beep(hi){if(!this._gate('beep',90))return;const f=hi?1240:780;
    this.tone(f,f,.13,'square',.26,0,{harm:.5});
    this.tone(f/2,f/2,.13,'triangle',.22);},
  goal(){this.duck(.8,.4);this.thump(.4);
    [523,659,784,1046].forEach((f,i)=>
      this.tone(f,f,.3,'triangle',.34,i*.1,{harm:.5}));
    this.noise(.9,.2,2600,.08,{type:'bandpass',q:.5,atk:.06});},
  cheer(){this.duck(.82,.5);
    this.noise(1.25,.3,2400,0,{type:'bandpass',q:.45,atk:.09});
    this.noise(.8,.16,4200,.12,{type:'highpass',atk:.08});
    [392,523,659,784].forEach((f,i)=>
      this.tone(f,f,.38,'triangle',.32,i*.12,{harm:.5}));
    [.0,.24,.48].forEach(w=>this.tone(98,52,.18,'sine',.4,w));},
  fall(){this.tone(760,84,.6,'sawtooth',.2,0,{harm:.25});
    this.noise(.5,.16,1400,0,{type:'bandpass',q:1,freqEnd:300});
    this.tone(150,44,.24,'sine',.55,.52); // baque no fim da queda
    this.noise(.18,.3,480,.52,{freqEnd:160});},
  horn(){this.duck(.8,.35);
    [392,494,587].forEach(f=>this.tone(f,f,.42,'sawtooth',.2,0,{harm:.35}));
    this.tone(196,196,.42,'triangle',.34);
    this.noise(.3,.12,1800,0,{type:'bandpass',q:.7});},
  emote(i){const base=[520,740,300,880][i||0],p=1+rand(-.03,.03);
    this.tone(base*p,base*1.55*p,.18,'triangle',.3,0,{harm:.45});
    this.tone(base/2*p,base*.75*p,.16,'sine',.24);
    this.noise(.05,.08,3600,0,{type:'highpass'});},
  cash(){if(!this._gate('cash',80))return;this.duck(.86,.22);
    [988,1319,1568].forEach((f,i)=>this.tone(f,f,.16,'triangle',.3,i*.055,{harm:.5}));
    this.noise(.12,.12,5200,0,{type:'highpass'});},
  alarm(){if(!this._gate('alarm',240))return;this.duck(.72,.4);
    [880,659,880,659].forEach((f,i)=>this.tone(f,f,.13,'square',.2,i*.12,{harm:.2}));
    this.noise(.4,.1,2400,0,{type:'bandpass',q:2});},
  /* ---- assalto ao banco: caixa registradora, sirene, batida, ouro ---- */
  register(){if(!this._gate('register',120))return;this.duck(.84,.3);
    this.noise(.05,.3,3400,0,{type:'bandpass',q:1.2});
    this.tone(1568,1568,.24,'triangle',.3,.05,{harm:.6});
    this.tone(2093,2093,.3,'triangle',.24,.13,{harm:.55});
    this.noise(.16,.14,6200,.1,{type:'highpass'});
    this.tone(392,392,.14,'triangle',.2,0);},
  siren(near){if(!this._gate('siren',near?520:1100))return;
    const v=near?.17:.085;
    [0,.16].forEach((w,i)=>this.tone(i?659:880,i?659:880,.15,'triangle',v,w,{harm:.3}));},
  crash(){if(!this._gate('crash',220))return;this.duck(.62,.5);
    this.noise(.1,.55,5200,0,{type:'highpass'});
    this.noise(.42,.6,900,0,{freqEnd:160});
    this.tone(140,36,.45,'sine',.85);
    [.07,.15].forEach(w=>this.noise(.12,.3,2800,w,{type:'bandpass',q:1.6}));},
  gold(){if(!this._gate('gold',110))return;this.duck(.86,.25);
    [1319,1568,2093].forEach((f,i)=>this.tone(f,f,.2,'triangle',.3,i*.06,{harm:.6}));
    this.noise(.18,.12,7000,.06,{type:'highpass'});},
  engine(){if(!this._gate('engine',260))return;this.duck(.8,.45);
    this.tone(82,248,.5,'sawtooth',.34,0,{harm:.5});
    this.tone(164,496,.5,'square',.16,0,{harm:.3});
    this.noise(.5,.2,700,0,{type:'bandpass',q:.8,freqEnd:2400});},
  kick(carga){if(!this._gate('kick',90))return;this.duck(.82,.25);
    this.tone(150+(carga||0)*70,44,.22,'sine',.62);
    this.noise(.14,.34,520,0,{freqEnd:150});},
  fanfare(){this.duck(.78,.7);
    [392,523,659,784,1046].forEach((f,i)=>
      this.tone(f,f,.46,'triangle',.34,i*.13,{harm:.55}));
    [196,262,330].forEach((f,i)=>this.tone(f,f,.5,'sine',.3,i*.13));
    this.noise(1.5,.24,3000,.15,{type:'bandpass',q:.45,atk:.08});
    [.0,.26,.52,.78].forEach(w=>this.tone(98,50,.2,'sine',.44,w));},
  /* Música: trilhas de verdade do Luciano, na pasta Sons/.
     Aqui só delega; intensidade dinâmica é ajustada no updateHost. */
  startMusic(){if(window.Trilhas)Trilhas.tocar(Trilhas.atual()||'lobby',1);},
  stopMusic(){if(window.Trilhas)Trilhas.parar();}
};
/* Música/efeitos SÓ no site (pedido do Luciano, 26/12/2026):
   trocou de aba/app, minimizou, bloqueou ou fechou -> para tudo
   (pausa as trilhas e suspende o contexto). Voltou -> retoma a
   trilha da tela atual se o SOM estiver ON; se o navegador exigir
   gesto, o pointerdown abaixo retoma no primeiro toque. */
function audioSaiuDoSite(){
  Sound.fora=true;
  if(window.Trilhas)Trilhas.suspender();
  if(Sound.ctx&&Sound.ctx.state==='running')Sound.ctx.suspend();
}
function audioVoltouAoSite(){
  if(document.hidden)return;
  const estavaFora=Sound.fora;Sound.fora=false;
  if(!estavaFora||!Sound.on)return;
  Sound.resume();
  if(window.Trilhas)Trilhas.voltar();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)audioSaiuDoSite();else audioVoltouAoSite();});
addEventListener('pagehide',audioSaiuDoSite);
addEventListener('pageshow',audioVoltouAoSite);
document.addEventListener('freeze',audioSaiuDoSite);
document.addEventListener('resume',audioVoltouAoSite);
document.addEventListener('pointerdown',()=>{if(!document.hidden&&Sound.fora)audioVoltouAoSite();Sound.resume();
  // tela inicial/grid/personalizar: música de tutorial (pedido do Luciano)
  if(window.Trilhas&&role!=='player'&&
     ['scr-menu','scr-pick','scr-customize'].some(id=>$('#'+id).classList.contains('on')))
    Trilhas.tocar('tutorial',.8);
  else if(window.Trilhas)Trilhas.retomar();},{passive:true});

