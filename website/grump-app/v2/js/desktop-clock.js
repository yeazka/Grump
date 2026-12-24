'use strict';
(() => {
  const host=document.getElementById('desktop-clock');
  const dateEl=document.getElementById('desktop-clock-date');
  const timeEl=document.getElementById('desktop-clock-time');
  let language='en',format='24h',timer=0,enabled=false,primary=true,desktopActive=false;
  const locale=()=>({id:'id-ID',fr:'fr-FR',es:'es-ES','zh-CN':'zh-CN',ko:'ko-KR'})[language]||'en-US';
  function update(){
    if(host.hidden)return;
    const now=new Date(),loc=locale();
    dateEl.textContent=new Intl.DateTimeFormat(loc,{weekday:'long',day:'numeric',month:'long'}).format(now);
    const minute=String(now.getMinutes()).padStart(2,'0'),hour=now.getHours();
    const digits=format==='12h'?`${hour%12||12}:${minute}`:`${String(hour).padStart(2,'0')}:${minute}`;
    timeEl.textContent=digits;
    if(format==='12h'){
      const period=document.createElement('span');
      period.className='desktop-clock-period';
      period.textContent=hour<12?'AM':'PM';
      timeEl.append(period);
    }
    timeEl.dateTime=now.toISOString();
    globalThis.paintClockLens?.(host, timeEl);
  }
  function schedule(){clearTimeout(timer);if(host.hidden)return;update();timer=setTimeout(schedule,60000-Date.now()%60000+50);}
  function syncVisibility(){host.hidden=!enabled||!primary||!desktopActive;schedule();}
  bridge.onSettings(s=>{
    if(typeof s.language==='string')language=s.language;
    if(s.clockFormat==='12h'||s.clockFormat==='24h')format=s.clockFormat;
    if (Number.isFinite(s.desktopClockSize)) host.style.setProperty('--desktop-clock-size', s.desktopClockSize + 'px');
    host.style.setProperty('--clock-height', (s.desktopClockHeight ?? 130) / 100);
    host.style.setProperty('--clock-weight', s.desktopClockWeight ?? 600);
    if (s.desktopClockFont) host.dataset.clockFont = s.desktopClockFont;
    if (s.desktopClockFinish) host.dataset.clockFinish = s.desktopClockFinish;
    if (s.desktopClockTint) host.style.setProperty('--clock-tint', s.desktopClockTint);
    enabled=s.desktopClock===true;
    primary=s._primary!==false;
    syncVisibility();
  });
  bridge.onFgApp?.(state=>{const active=state?.desktopActive===true;if(active!==desktopActive){desktopActive=active;syncVisibility();}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
})();
