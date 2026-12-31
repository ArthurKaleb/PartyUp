'use strict';
/* ================= PERSONALIZAÇÃO (só via tela inicial) ================= */
function buildCustomize(box,previewId,onChange){
  /* Sistema de ABAS igual ao SUPER DUPER: FORMA / COR / ROSTO / CHAPÉU,
     uma categoria por vez; prévia fixa fora daqui, atualizando ao vivo. */
  box.innerHTML='';
  const TABS=[['forma','FORMA'],['cor','COR'],['rosto','ROSTO'],['chapeu','CHAPÉU']];
  let active=box.dataset.tab||'forma';
  if(!TABS.some(t=>t[0]===active))active='forma';
  const bar=document.createElement('div');bar.className='custom-tabs';
  bar.setAttribute('role','tablist');box.appendChild(bar);
  const panels={};
  TABS.forEach(([id,label])=>{
    const t=document.createElement('button');t.type='button';t.className='custom-tab';
    t.textContent=label;t.dataset.tab=id;t.setAttribute('role','tab');
    t.onclick=()=>{active=id;box.dataset.tab=id;Sound.select();paint();};
    bar.appendChild(t);
    const p=document.createElement('div');p.className='custom-panel';p.dataset.panel=id;
    box.appendChild(p);panels[id]=p;
  });
  let paint=()=>{
    bar.querySelectorAll('.custom-tab').forEach(t=>{
      t.classList.toggle('on',t.dataset.tab===active);
      t.setAttribute('aria-selected',t.dataset.tab===active?'true':'false');});
    Object.entries(panels).forEach(([id,p])=>p.classList.toggle('on',id===active));
  };
  let shapeRow=null;
  const redrawShapes=()=>{if(!shapeRow)return;
    [...shapeRow.children].forEach((b,i)=>{const old=b.querySelector('canvas');
      const c=heroCanvas({...Me.avatar,shape:SHAPES[i],hat:'nenhum',hatSrc:undefined},40);
      c.style.width=c.style.height='46px';
      if(old)b.replaceChild(c,old);else b.appendChild(c);});};
  const mk=(panelId,label,items,render,get,set)=>{
    const row=document.createElement('div');row.className='pick-row';
    panels[panelId].appendChild(row);
    items.forEach(it=>{const b=document.createElement('button');b.type='button';b.className='pick';
      b.setAttribute('aria-label',label+' '+(it.name||it.id));render(b,it);
      if(get()===it.id)b.classList.add('sel');
      b.onclick=()=>{set(it);row.querySelectorAll('.pick').forEach(x=>x.classList.remove('sel'));
        b.classList.add('sel');Sound.select();redrawShapes();onChange&&onChange();};
      row.appendChild(b);});
    return row;
  };
  /* Barras de ajuste (chapéu e rosto): altura (sobe/desce) e tamanho,
     amarelas, lado a lado, VOLTAR AO PADRÃO full width. Prévia ao vivo
     (animatePreview lê Me.avatar); valores salvos na skin e na rede. */
  const mkAdj=(panel,altLabel,tamLabel,altMin,altMax,tamMin,tamMax,getAlt,setAlt,getTam,setTam,onReset,isOff)=>{
    const adj=document.createElement('div');adj.className='hat-adj';
    const mkBar=(label,min,max,get,set)=>{
      const row=document.createElement('label');row.className='hat-bar';
      const lab=document.createElement('span');lab.textContent=label;row.appendChild(lab);
      const inp=document.createElement('input');inp.type='range';
      inp.min=min;inp.max=max;inp.step=1;inp.value=get();
      inp.setAttribute('aria-label',label);
      inp.oninput=()=>{set(Number(inp.value));Sound.tick();onChange&&onChange();};
      row.appendChild(inp);adj.appendChild(row);return inp;};
    const barAlt=mkBar(altLabel,altMin,altMax,getAlt,setAlt);
    const barTam=mkBar(tamLabel,tamMin,tamMax,getTam,setTam);
    const reset=document.createElement('button');reset.type='button';
    reset.className='hat-reset';reset.textContent='VOLTAR AO PADRÃO';
    reset.onclick=()=>{onReset();refresh();Sound.back();onChange&&onChange();};
    adj.appendChild(reset);panel.appendChild(adj);
    const refresh=()=>{const off=isOff&&isOff();
      barAlt.value=getAlt();barTam.value=getTam();
      barAlt.disabled=barTam.disabled=reset.disabled=!!off;
      adj.classList.toggle('off',!!off);};
    refresh();return refresh;};
  let refreshHatAdj=()=>{};
  /* Anti tela preta (26/12/2026): cada aba só é construída na primeira
     vez que abre. Antes as 4 abas nasciam juntas — ~40 ícones gel com
     EPX síncrono travavam a troca de tela por segundos no celular.
     Com cache + pré-aquecimento em idle (prewarm), abrir é instantâneo. */
  const built={};
  const builders={
    forma(){shapeRow=mk('forma','FORMATO',SHAPES.map(id=>({id,name:SHAPE_NAMES[id]})),(b,it)=>{
      const c=heroCanvas({...Me.avatar,shape:it.id,hat:'nenhum',hatSrc:undefined},40);
      c.style.width=c.style.height='46px';b.appendChild(c);},
      ()=>Me.avatar.shape,it=>Me.avatar.shape=it.id);},
    cor(){mk('cor','COR',COLOR_IDS.map(id=>({id,name:COLOR_NAMES[id]})),(b,it)=>{const s=document.createElement('span');
      s.className='sw';const c=COLORS[it.id];
      s.style.background='linear-gradient(145deg,'+shade(c,46)+','+c+' 55%,'+shade(c,-36)+')';
      b.appendChild(s);},
      ()=>Me.avatar.color,it=>Me.avatar.color=it.id);},
    rosto(){mk('rosto','ROSTO',FACES,(b,it)=>{b.appendChild(gelIcon(it.src));},
      ()=>Me.avatar.face,it=>{Me.avatar.face=it.id;Me.avatar.faceSrc=it.src;});
      mkAdj(panels.rosto,'ALTURA DO ROSTO','TAMANHO DO ROSTO',
        -15,15,55,125,
        ()=>Math.round(faceAlt(Me.avatar)*100),v=>Me.avatar.faceAlt=v/100,
        ()=>Math.round(faceSize(Me.avatar)*100),v=>Me.avatar.faceSize=v/100,
        ()=>{Me.avatar.faceSize=FACE_SIZE_DEF;Me.avatar.faceAlt=0;},null);},
    chapeu(){mk('chapeu','CHAPÉU',HATS,(b,it)=>{if(it.src){b.appendChild(gelIcon(it.src));}
      else b.innerHTML='<span class="none-x">∅</span>';},
      ()=>Me.avatar.hat,it=>{Me.avatar.hat=it.id;Me.avatar.hatSrc=it.src||undefined;refreshHatAdj();});
      refreshHatAdj=mkAdj(panels.chapeu,'ALTURA DO CHAPÉU','TAMANHO DO CHAPÉU',
        -15,15,50,115,
        ()=>Math.round(hatAlt(Me.avatar)*100),v=>Me.avatar.hatAlt=v/100,
        ()=>Math.round(hatSize(Me.avatar)*100),v=>Me.avatar.hatSize=v/100,
        ()=>{Me.avatar.hatSize=HAT_SIZE_DEF;Me.avatar.hatAlt=0;},
        ()=>Me.avatar.hat==='nenhum');},
  };
  const buildPanel=id=>{if(!built[id]){built[id]=true;builders[id]();}};
  const paint0=paint;
  paint=()=>{buildPanel(active);paint0();};
  const rnd=document.createElement('button');rnd.type='button';rnd.className='btn-orange big-cta custom-random';
  rnd.textContent='SURPREENDA-ME! (herói aleatório)';
  rnd.onclick=()=>{Me.avatar=randomAvatar();Sound.coin();
    buildCustomize(box,previewId,onChange);onChange&&onChange();};
  const actions=document.querySelector('.custom-actions');
  /* buildCustomize roda a cada abertura e a cada SURPREENDA-ME:
     sem remover o antigo, o botão duplicava a cada vez (foto 26/12). */
  document.querySelectorAll('.custom-random').forEach(b=>b.remove());
  if(actions)actions.insertBefore(rnd,actions.firstChild);else box.appendChild(rnd);
  paint();
}
let previewAnim=0;
function animatePreview(id){cancelAnimationFrame(previewAnim);
  const c=document.getElementById(id);if(!c)return;const x=c.getContext('2d');
  (function loop(t){previewAnim=requestAnimationFrame(loop);
    if(!c.offsetParent)return;
    const w=c.width,h=c.height,cyc=(t%1900)/1900;
    // ciclo: respira, antecipa (achata), pula esticando, pousa achatando
    let bob=Math.sin(t/280)*h*.018,sq=Math.sin(t/280)*.035;
    if(cyc>.62&&cyc<.72){const p=(cyc-.62)/.1;sq+=.16*Math.sin(p*Math.PI);}
    else if(cyc>=.72&&cyc<.92){const p=(cyc-.72)/.2;
      bob-=Math.sin(p*Math.PI)*h*.11;sq-=.13*Math.sin(p*Math.PI);}
    else if(cyc>=.92){const p=(cyc-.92)/.08;sq+=.15*Math.sin(p*Math.PI);}
    x.clearRect(0,0,w,h);
    drawHero(x,Me.avatar,w/2,h*.60+bob,Math.min(w,h)*.44,{squash:sq});})(0);}

/* prévia do herói no botão PERSONALIZAR PERSONAGEM */
(function(){const mc=$('#menu-hero');if(!mc)return;const mx=mc.getContext('2d');
  (function loop(t){requestAnimationFrame(loop);
    if(document.hidden||!$('#scr-menu').classList.contains('on'))return;
    mx.clearRect(0,0,192,192);
    const cyc=(t%2100)/2100;let bob=Math.sin(t/300)*2.5,sq=Math.sin(t/300)*.04;
    if(cyc>.66&&cyc<.9){const p=(cyc-.66)/.24;
      bob-=Math.sin(p*Math.PI)*13;sq+=p<.18?.13*Math.sin(p/.18*Math.PI)
        :-.11*Math.sin((p-.18)/.82*Math.PI);}
    drawHero(mx,Me.avatar,96,126+bob,96,{squash:sq});})(0);})();

