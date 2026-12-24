'use strict';
(() => {
  const root = document.querySelector('#converter');
  const pip = !document.querySelector('#v-converter');
  const api = pip ? window.grumpTools : window.dynIsland;
  let id = navigator.language.startsWith('id'), busy = false, target = 'png';
  root.innerHTML = '<header class="cv-head"><strong>Converter</strong><button class="cv-pop"></button></header><div class="cv-cards"></div><input type="file" multiple hidden accept="image/png,image/jpeg,image/webp,image/bmp"><div role="status" class="cv-status"></div>';
  const get = s => root.querySelector(s), cards=get('.cv-cards'), picker=get('input'), status=get('[role=status]');
  const pop=get('.cv-pop');
  function labels(){
    pop.textContent = pip?'×':'↗ PiP';
    pop.setAttribute('aria-label', pip?(id?'Tutup':'Close'):(id?'Buka PiP':'Open PiP'));
    for(const card of cards.children)card.title=(id?'Tarik gambar atau klik untuk mengubah ke ':'Drop images or click to convert to ')+card.dataset.format;
  }
  for(const [format,mark] of [['PNG','▦'],['JPG','◩'],['WebP','≋'],['PDF','▤']]){
    const button=document.createElement('button');
    button.className='cv-card';button.dataset.format=format;
    button.innerHTML='<i aria-hidden="true">'+mark+'</i><b>'+format+'</b>';
    button.onclick=()=>{if(!busy){target=format.toLowerCase();picker.click();}};
    cards.append(button);
  }
  labels();
  (pip?window.todoTheme?.onChange:api?.onSettings)?.(s=>{id=s.language==='id';labels();});
  pop.onclick=()=>pip?api.todoGenieClose():api.converterOpen(document.getElementById('island').getBoundingClientRect().toJSON());
  if(pip)api.todoGenieOpen().catch(()=>api.todoWindow('reveal'));
  async function convert(files,target) {
    if (busy || !files.length) return;
    busy = true; root.setAttribute("aria-busy","true");
    const lines = [];
    try {
      for (const file of files) {
        status.textContent = (id ? 'Memproses ' : 'Converting ') + file.name;
        let bitmap;
        try {
          if (!/\.(jpe?g|png|webp|bmp)$/i.test(file.name)) throw Error(id ? 'Format belum didukung' : 'Unsupported format');
          if (file.size > 64*1024*1024) throw Error(id ? 'Maksimal 64 MB' : '64 MB limit');
          bitmap = await createImageBitmap(file);
          if (bitmap.width * bitmap.height > 32e6) throw Error(id ? 'Maksimal 32 megapiksel' : '32 megapixel limit');
          const canvas = document.createElement('canvas');
          canvas.width = bitmap.width; canvas.height = bitmap.height;
          const ctx = canvas.getContext('2d');
          const jpeg = target === 'jpg' || target === 'pdf';
          if (jpeg) { ctx.fillStyle = 'white'; ctx.fillRect(0,0,canvas.width,canvas.height); }
          ctx.drawImage(bitmap,0,0);
          const blob = await new Promise(resolve => canvas.toBlob(resolve,jpeg ? 'image/jpeg' : 'image/'+target,.94));
          canvas.width = canvas.height = 0;
          if (!blob) throw Error(id ? 'Gagal membaca gambar' : 'Could not encode image');
          const filename = await api.convertSave({name:file.name,format:target,bytes:new Uint8Array(await blob.arrayBuffer())});
          lines.push('Downloads / ' + filename);
        } catch (error) { lines.push(file.name + ' · ' + error.message); }
        finally { bitmap?.close(); }
      }
    } finally {status.textContent = lines.join('\n'); busy = false; root.removeAttribute("aria-busy");}
  }
  picker.onchange=()=>{convert(Array.from(picker.files),target);picker.value='';};
  const zone=pip?document.body:document.getElementById('v-converter');
  for(const type of ['dragenter','dragover','dragleave','drop'])zone.addEventListener(type,event=>{
    if(!event.dataTransfer.types.includes('Files'))return;
    event.preventDefault();event.stopPropagation();
    const card=event.target.closest('.cv-card');
    if(type==='dragleave' && zone.contains(event.relatedTarget))return;
    for(const item of cards.children)item.classList.toggle('armed',item===card && !busy && (type==='dragover'||type==='dragenter'));
    event.dataTransfer.dropEffect=card&&!busy?'copy':'none';
    if(type==='drop' && card && !busy)convert(Array.from(event.dataTransfer.files),card.dataset.format.toLowerCase());
  });
})();
