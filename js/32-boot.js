'use strict';
/* ================= BOOT ================= */
buildPick();
(function(){
  const q=new URLSearchParams(location.search);
  const sala=q.get('sala');
  if(sala)openJoin(sala.toUpperCase());
  else show('scr-menu');
})();

