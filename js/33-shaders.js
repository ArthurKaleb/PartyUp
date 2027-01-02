'use strict';
/* ================= SHADERS =================
   Pos-processamento WebGL sobre o canvas da arena: o jogo desenha igual
   a sempre no #arena; este modulo copia o quadro pra textura e redesenha
   por cima com cor/luz/vinheta/bloom/aberracao leve. Nada do jogo muda.
   - Intensidade 0=desligado 1=leve 2=recomendado 3=forte
     (URL ?shader=0..3, ou PartyShader.setIntensity(n), tecla F9 alterna)
   - Sem WebGL (ou erro): overlay some e o jogo roda como antes.
   - Adaptativo: se o quadro pesar, baixa a resolucao do shader e, em
     ultimo caso, desliga sozinho (TV/celular fracos nao travam).
   - Leitura protegida: efeitos crescem nas bordas; centro/HUD quase
     intactos; aberracao so na periferia; bloom so no que ja e brilhante. */
const PartyShader=(()=>{
  const PERFIS={
    galinhas:{sat:1.08,con:1.03,warm:.025,vig:.34,bloom:.38,aber:.7,heat:.5,cool:0},
    bomba:   {sat:1.06,con:1.05,warm:.03, vig:.44,bloom:.45,aber:.9,heat:.9,cool:0},
    prisao:  {sat:.96, con:1.05,warm:-.015,vig:.52,bloom:.30,aber:.6,heat:0, cool:.06},
    /* cozinha clara: bloom/brilho bem mais fraco pra nao estourar
       os brancos (31/12/2026) */
    pizza:   {sat:1.02,con:1.02,warm:.005,vig:.30,bloom:.12,aber:.4,heat:0, cool:0},
    avioes:  {sat:1.07,con:1.03,warm:.01, vig:.32,bloom:.28,aber:.5,heat:0, cool:.03},
    padrao:  {sat:1.05,con:1.03,warm:.015,vig:.34,bloom:.35,aber:.6,heat:0, cool:0}};
  const ESCALA=[0,.55,1,1.7]; // multiplicador por intensidade 1/2/3
  let intensidade=3; // padrao forte (escolha do Arthur)
  try{const q=new URLSearchParams(location.search).get('shader');
    if(q!==null)intensidade=Math.max(0,Math.min(3,parseInt(q)||0));}catch(e){}
  let cv=null,gl=null,prog=null,tex=null,uni={},ok=false,scale=.75;
  const mini=document.createElement('canvas'); // copia reduzida: upload leve
  let frames=0,slowT=0,lastNow=0,fps=0,fpsN=0,fpsT=0;
  const VS=`attribute vec2 p;varying vec2 uv;
    void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const FS=`precision mediump float;varying vec2 uv;
    uniform sampler2D tex;uniform float time,amt,sat,con,warm,cool,vig,bloom,aber,heat;
    uniform vec2 res;
    vec3 sampleAt(vec2 u){return texture2D(tex,u).rgb;}
    void main(){
      vec2 c=uv-.5;float r2=dot(c,c);
      // calor/agua: ondulacao minuscula, so longe do centro
      vec2 duv=uv;
      if(heat>0.001){
        float edge=smoothstep(.04,.30,r2);
        duv.x+=sin(uv.y*90.+time*2.6)*.0016*heat*amt*edge;
        duv.y+=cos(uv.x*70.-time*2.1)*.0011*heat*amt*edge;}
      // aberracao cromatica radial, so na periferia
      vec2 ab=c*r2*.020*aber*amt;
      vec3 col;
      col.r=sampleAt(duv+ab).r;col.g=sampleAt(duv).g;col.b=sampleAt(duv-ab).b;
      // bloom suave: so o que ja passa do limiar de brilho
      vec3 bl=vec3(0.);vec2 px=1./res;
      for(int i=0;i<8;i++){
        float a=float(i)*.785398;
        vec2 d=vec2(cos(a),sin(a));
        vec3 s1=sampleAt(duv+d*px*5.);vec3 s2=sampleAt(duv+d*px*11.);
        bl+=max(s1-.75,0.)+max(s2-.75,0.)*.7;}
      col+=bl/8.*bloom*amt;
      // cor: saturacao/contraste/temperatura comedidos
      float lum=dot(col,vec3(.299,.587,.114));
      col=mix(vec3(lum),col,1.+(sat-1.)*amt);
      col=(col-.5)*(1.+(con-1.)*amt)+.5;
      col.r+=warm*amt;col.b-=warm*amt;
      col.b+=cool*amt;col.r-=cool*.6*amt;
      // luz suave de cima (sol/refletor) sem lavar o centro
      col*=1.+.05*amt*smoothstep(.2,1.,uv.y);
      // vinheta: escurece cantos, centro protegido
      float v=smoothstep(.18,.85,r2*2.2);
      col*=1.-vig*amt*v;
      gl_FragColor=vec4(clamp(col,0.,1.),1.);}`;
  function init(){
    if(cv)return ok;
    try{
      cv=document.createElement('canvas');cv.id='arena-shader';
      cv.style.cssText='position:absolute;pointer-events:none;z-index:3;display:none';
      const wrap=document.querySelector('#arena-wrap');
      const arenaEl=document.querySelector('#arena');
      if(!wrap||!arenaEl)return false;
      wrap.insertBefore(cv,arenaEl.nextSibling);
      gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,
        stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'})
        ||cv.getContext('experimental-webgl');
      if(!gl)throw new Error('sem webgl');
      const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);
        gl.compileShader(o);
        if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))
          throw new Error(gl.getShaderInfoLog(o));return o;};
      prog=gl.createProgram();
      gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));
      gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));
      gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS))
        throw new Error('link');
      gl.useProgram(prog);
      const buf=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),
        gl.STATIC_DRAW);
      const loc=gl.getAttribLocation(prog,'p');
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
      tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      for(const n of['tex','time','amt','sat','con','warm','cool','vig',
        'bloom','aber','heat','res'])
        uni[n]=gl.getUniformLocation(prog,n);
      gl.uniform1i(uni.tex,0);
      ok=true;
    }catch(e){ok=false;if(cv)cv.style.display='none';}
    return ok;
  }
  function render(){
    if(!intensidade||typeof Host==='undefined'||!Host.mode||
       Host.phase==='lobby'){if(cv)cv.style.display='none';return;}
    if(!init())return;
    const arenaEl=document.querySelector('#arena');
    const wrap=document.querySelector('#arena-wrap');
    if(!arenaEl||!wrap)return;
    const ar=arenaEl.getBoundingClientRect(),wr=wrap.getBoundingClientRect();
    const dw=Math.round(ar.width),dh=Math.round(ar.height);
    if(dw<50||dh<50){cv.style.display='none';return;}
    cv.style.display='block';
    cv.style.left=(ar.left-wr.left)+'px';cv.style.top=(ar.top-wr.top)+'px';
    cv.style.width=dw+'px';cv.style.height=dh+'px';
    const gw=Math.max(320,Math.round(1280*scale)),
          gh=Math.max(180,Math.round(720*scale));
    if(cv.width!==gw||cv.height!==gh){cv.width=gw;cv.height=gh;
      gl.viewport(0,0,gw,gh);}
    const now=performance.now();
    if(lastNow){const dt=now-lastNow;fpsN++;fpsT+=dt;
      if(fpsT>=500){fps=Math.round(1000/(fpsT/fpsN));fpsN=0;fpsT=0;}
      // adaptativo: quadro pesado por ~2s baixa resolucao, depois desliga
      if(dt>34&&dt<200&&Host.phase==='play'&&!Host.paused){slowT+=dt;
        if(slowT>2000){slowT=0;
          if(scale>.45)scale-=.15;
          else{intensidade=0;cv.style.display='none';return;}}}
      else slowT=Math.max(0,slowT-dt);}
    lastNow=now;frames++;
    const p=PERFIS[Host.mode.id]||PERFIS.padrao;
    try{
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      if(mini.width!==gw||mini.height!==gh){mini.width=gw;mini.height=gh;}
      mini.getContext('2d').drawImage(arenaEl,0,0,gw,gh);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mini);
      gl.uniform1f(uni.time,now/1000);
      gl.uniform1f(uni.amt,ESCALA[intensidade]);
      gl.uniform1f(uni.sat,p.sat);gl.uniform1f(uni.con,p.con);
      gl.uniform1f(uni.warm,p.warm);gl.uniform1f(uni.cool,p.cool);
      gl.uniform1f(uni.vig,p.vig);gl.uniform1f(uni.bloom,p.bloom);
      gl.uniform1f(uni.aber,p.aber);gl.uniform1f(uni.heat,p.heat);
      gl.uniform2f(uni.res,gw,gh);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }catch(e){ok=false;cv.style.display='none';}
  }
  addEventListener('keydown',e=>{
    if(e.key==='F9'){e.preventDefault();
      intensidade=(intensidade+1)%4;
      if(typeof toast==='function')
        toast('Shader: '+['desligado','leve','recomendado','forte'][intensidade]);}});
  return{render,
    setIntensity(n){intensidade=Math.max(0,Math.min(3,n|0));},
    getIntensity:()=>intensidade,
    stats:()=>({ok,intensidade,scale,fps,frames})};
})();
/* gancho: desenha o jogo como sempre e o shader por cima */
(function(){const orig=drawArena;
  drawArena=function(){orig();PartyShader.render();};})();
