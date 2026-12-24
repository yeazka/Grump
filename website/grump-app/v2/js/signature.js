'use strict';
(() => {
  const root = document.querySelector('#signature');
  const pip = !document.querySelector('#v-signature');
  const api = pip ? window.grumpTools : window.dynIsland;
  root.innerHTML = '<header class="cv-head"><strong></strong><button class="cv-pop"></button></header><div class="cv-pad"><canvas width="1080" height="250"></canvas><footer><button class="cv-clear"></button><button class="cv-save" disabled></button></footer></div><div class="cv-status" role="status"></div>';
  const get = selector => root.querySelector(selector);
  const canvas = get('canvas'), ctx = canvas.getContext('2d');
  const save = get('.cv-save'), pop = get('.cv-pop'), status = get('[role=status]');
  function labels(language) {
    const id = language === 'id';
    get('strong').textContent = id ? 'Tanda tangan' : 'Signature';
    get('.cv-clear').textContent = id ? 'Hapus' : 'Clear';
    save.textContent = id ? 'Simpan PNG' : 'Save PNG';
    canvas.setAttribute('aria-label',id?'Tulis tanda tangan di sini':'Draw your signature here');
    pop.textContent = pip ? '×' : '↗ PiP';
    pop.setAttribute('aria-label',pip?(id?'Tutup':'Close'):(id?'Buka PiP':'Open PiP'));
  }
  labels(navigator.language.split('-')[0]);
  (pip ? window.todoTheme?.onChange : api?.onSettings)?.(s => labels(s.language));
  pop.onclick = () => pip ? api.todoGenieClose() : api.signatureOpen(document.getElementById('island').getBoundingClientRect().toJSON());
  if(pip) api.todoGenieOpen().catch(()=>api.todoWindow('reveal'));
  let pointer=null;
  function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];}
  canvas.onpointerdown=e=>{
    if(pointer!==null || e.button!==0)return;
    if(save.disabled) canvas.height = Math.round(canvas.width * canvas.clientHeight / canvas.clientWidth);
    e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);
    ctx.strokeStyle=ctx.fillStyle='#16171a';ctx.lineWidth=4;ctx.lineCap=ctx.lineJoin='round';
    const [x,y]=point(e);ctx.beginPath();ctx.arc(x,y,2,0,2*Math.PI);ctx.fill();ctx.beginPath();ctx.moveTo(x,y);save.disabled=false;
  };
  canvas.onpointermove=e=>{if(pointer===e.pointerId){const [x,y]=point(e);ctx.lineTo(x,y);ctx.stroke();ctx.beginPath();ctx.moveTo(x,y);}};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null;};
  get('.cv-clear').onclick=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);save.disabled=true;status.textContent='';};
  save.onclick=async()=>{
    try { const blob=await new Promise(r=>canvas.toBlob(r));const name=await api.convertSave({name:'Signature.png',format:'png',bytes:new Uint8Array(await blob.arrayBuffer())});status.textContent='Downloads / '+name; }
    catch(error){status.textContent=error.message;}
  };
})();
