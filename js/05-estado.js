'use strict';
/* ================= ESTADO / SOCKET ================= */
const socket=window.io();
let role=null; // 'host' | 'player'
const Me={id:null,name:'',avatar:null,code:''};
/* Skin predefinida: montada na tela inicial, salva neste aparelho e usada
   automaticamente ao criar sala (jogando no host) e ao entrar com
   código/QR. Não se personaliza em nenhum outro lugar. */
const HERO_KEY='party-club-heroi';
function cloneAvatar(av){return Object.assign({},av);}
function validAvatar(raw){
  if(!raw||typeof raw!=='object')return null;
  const face=FACES.find(f=>f.id===raw.face),hat=HATS.find(h=>h.id===raw.hat);
  /* Rosto/chapéu que este aparelho ainda não conhece (imagem nova na pasta,
     lista da API ainda carregando): se vier o caminho da imagem junto e ele
     for do próprio jogo, mantém id + caminho em vez de resetar pro padrão
     — é o que permite o herói do celular aparecer igual no host. */
  const safeId=v=>(typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(v))?v:null;
  const safeSrc=v=>{
    if(typeof v!=='string'||v.length>300)return null;
    if(/^(caras|chapeus|assets)\/[^\s"'<>\\]+$/.test(v)&&!v.includes('..'))return v;
    if(/^https:\/\/raw\.githubusercontent\.com\/ArthurKaleb\/PartyUp\/[^\s"'<>\\]+$/.test(v))return v;
    if(/^https:\/\/arthurkaleb\.github\.io\/PartyUp\/[^\s"'<>\\]+$/.test(v))return v;
    return null;};
  const faceId=face?face.id:safeId(raw.face),faceImg=face?face.src:safeSrc(raw.faceSrc);
  const hatId=hat?hat.id:safeId(raw.hat),hatImg=hat?hat.src:safeSrc(raw.hatSrc);
  return {shape:SHAPES.includes(raw.shape)?raw.shape:'square',
    color:COLORS[raw.color]?raw.color:'pink',
    face:faceImg&&faceId?faceId:FACES[0].id,faceSrc:faceImg||FACES[0].src,
    hat:hatImg&&hatId?hatId:'nenhum',hatSrc:hatImg||undefined,
    hatSize:hatSize(raw),hatAlt:hatAlt(raw),faceSize:faceSize(raw),faceAlt:faceAlt(raw)};
}
function saveHero(){try{localStorage.setItem(HERO_KEY,JSON.stringify(Me.avatar));}catch(e){}}
(function loadHero(){
  let saved=null;
  try{saved=validAvatar(JSON.parse(localStorage.getItem(HERO_KEY)||localStorage.getItem('party-up-heroi')||'null'));}catch(e){}
  Me.avatar=saved||randomAvatar();
  saveHero(); // grava na chave nova (migra a skin do Party Up) / sorteia na 1ª vez
})();

