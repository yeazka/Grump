'use strict';
let timerState = {status:'idle',duration:900000,remaining:900000,endAt:0};
let timerStateReady=false;
bridge.onProductivityEvent?.((event)=>{
  if(event?.kind==='reminder' && event.text)notice('bell',`${isId()?'Tugas':'Task'}: ${event.text}`,5000);
  if(event?.kind==='task-due' && event.text){setText('task-notice-title',event.text);showMiniPopup('tasknotice',10000);}
});
bridge.onWhatsAppNotification?.(message=>{
  const sent=['whatsapp','chatgpt','claude','discord','browser'].includes(message?.kind)?message.kind:'whatsapp';
  const sourceName=String(message?.sourceName||(sent==='chatgpt'?'ChatGPT':sent==='claude'?'Claude':sent==='discord'?'Discord':sent==='browser'?'Browser':'WhatsApp')).trim();
  const kind=brandIconFor(sent,sourceName);   // Antigravity and Windows' own apps get their logo instead of the globe
  const title=String(message?.title||sourceName).trim();
  const body=String(message?.body||'').trim();
  const sourceApp=String(message?.sourceApp||'').trim();
  const appId=String(message?.appId||'').slice(0,160),origin=String(message?.origin||'').slice(0,120);   // where a click takes the person
  const action=sent==='whatsapp'?{kind:'whatsapp',sourceApp,app:sourceName,contact:title,body,appId,origin}:{kind:sent,app:sourceName,sourceApp,contact:title,body,appId,origin};
  if(kind==='browser'&&typeof message?.logo==='string')rememberAppLogo(sourceName,message.logo);   // the app's own logo, read from Windows
  notice(kind,body?`${title}: ${body}`:title,3000,action);   // three seconds in the notch
});
let timerSeconds = 900;
function timerLeft(){return timerState.status==='running'?Math.max(0,timerState.endAt-Date.now()):timerState.remaining}
function renderTimerPreview(){
  if(curKey!=='timerpreview')return;
  const total=Math.ceil(timerLeft()/1000);
  setText('preview-time',total>=3600?`${pad(Math.floor(total/3600))}:${pad(Math.floor(total%3600/60))}:${pad(total%60)}`:`${pad(Math.floor(total/60))}:${pad(total%60)}`);
  const paused=timerState.status==='paused';
  const button=$('#preview-pause');
  if(button){
    button.setAttribute('aria-label',paused?'Resume timer':'Pause timer');
    button.innerHTML=icoOf(paused?'play':'pause');
  }
  setText('timer-notice-detail', paused ? (isId() ? 'Timer dijeda' : 'Timer paused') : (isId() ? 'Timer berjalan' : 'Timer running'));
}
function renderFeatures(){
  for(const b of document.querySelectorAll('[data-menu]')) {
    const key={music:'menuMusic',timer:'menuTimer',stash:'menuStash'}[b.dataset.menu];
    if (key) b.hidden=S.settings[key]===false;
  }
  const isRunning = timerState.status === 'running';
  const isPaused = timerState.status === 'paused';
  const isWorking = isRunning || isPaused;
  const ms = timerState.status === 'idle' ? timerSeconds * 1000 : timerLeft();
  const total = Math.ceil(ms / 1000);
  const timeStr = `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;

  const durationMs = timerState.duration || (timerSeconds * 1000);
  const progPct = Math.max(0, Math.min(100, (ms / durationMs) * 100));
  const dashOffset = (100 - progPct).toFixed(1);

  // Update Panel Timer
  setText('timer-digits', timeStr);
  const timerDigitsEl = $('#timer-digits');
  if (timerDigitsEl) timerDigitsEl.dataset.running = isRunning ? '1' : '0';

  // Minimal timer: the left value is the chosen length, the round button starts or stops, the right value is the time left
  // (tap it to pause or resume).
  const setMin = Math.max(1, Math.round((timerState.status === 'idle' ? timerSeconds : (timerState.duration || timerSeconds * 1000) / 1000) / 60));
  setText('timer-set', setMin >= 60 ? `${Math.floor(setMin / 60)}h${setMin % 60 ? ' ' + (setMin % 60) + 'm' : ''}` : `${setMin}m`);
  const toggleBtn = $('#timer-toggle');
  if (toggleBtn) {
    toggleBtn.dataset.status = timerState.status;
    toggleBtn.dataset.act = isWorking ? 'timerreset' : 'timertoggle';
    toggleBtn.setAttribute('aria-label', isWorking ? (isId() ? 'Hentikan timer' : 'Stop timer') : (isId() ? 'Mulai timer' : 'Start timer'));
    const glyph = toggleBtn.firstElementChild?.firstElementChild;
    glyph?.setAttribute('d', isWorking ? 'M7.5 7.5h9v9h-9z' : 'M8.5 6.2v11.6l9.5-5.8z');
    glyph?.setAttribute('stroke-width', isWorking ? '5' : '3');
  }
  if (timerDigitsEl) {
    timerDigitsEl.dataset.status = timerState.status;
    timerDigitsEl.disabled = !isWorking;
    timerDigitsEl.setAttribute('aria-label', isPaused ? (isId() ? 'Lanjutkan timer' : 'Resume timer') : (isId() ? 'Jeda timer' : 'Pause timer'));
  }

  // Update presets active/disabled state
  document.querySelectorAll('.glass-preset').forEach((b) => {
    b.disabled = isWorking;
    const sec = Number(b.dataset.seconds);
    b.classList.toggle('active', timerSeconds === sec && !isWorking);
  });

  // Update Grump Idle view: timer tetap muncul di samping mata saat aktif dengan animasi detik
  const idleTimerEl = $('#idle-timer');
  const vIdleEl = $('#v-idle');
  if (idleTimerEl) {
    if (isWorking) {
      idleTimerEl.style.display = 'inline-flex';
      idleTimerEl.dataset.running = isRunning ? '1' : '0';
      setText('idle-timer-text', timeStr);
      const ringFg = $('#idle-timer-ring');
      if (ringFg) ringFg.style.strokeDashoffset = dashOffset;
      if (vIdleEl) vIdleEl.dataset.timer = '1';
    } else {
      idleTimerEl.style.display = 'none';
      if (vIdleEl) vIdleEl.dataset.timer = '0';
    }
  }

  // Update Compact view (Music playing): timer tetap aktif & terlihat di samping equalizer
  const cTimer = $('#c-timer');
  if (cTimer) {
    if (isWorking) {
      cTimer.style.display = 'inline-flex';
      cTimer.dataset.running = isRunning ? '1' : '0';
      setText('c-timer-val', timeStr);
      const cRingFg = $('#c-timer-ring');
      if (cRingFg) cRingFg.style.strokeDashoffset = dashOffset;
    } else {
      cTimer.style.display = 'none';
    }
  }

  const quiet=S.settings.quiet;
  island.dataset.quiet=quiet?'1':'0';
}
renderers.push(renderFeatures);
// \"Alternate\" priority: when AI and music are both active the notch swaps between them every 9 seconds.
let altPriorityPhase = null;
ticks.push(() => {
  if (S.settings.musicAiPriority !== 'alternate' || !S.workActivity || typeof isPlaying !== 'function' || !isPlaying()) { altPriorityPhase = null; return; }
  const phase = Math.floor(Date.now() / 9000) % 2;
  if (phase !== altPriorityPhase) { altPriorityPhase = phase; layout(); }
});
ticks.push(()=>{if(['home','timer','idle','compact'].includes(curKey) || timerState.status==='running')renderFeatures();renderTimerPreview();if(curKey==='timer'&&timerState.status==='running'&&typeof drawRuler==='function')drawRuler();});
acts.openmenu=el=>go(el.dataset.menu);
acts.timerpreset=el=>bridge.timerCommand?.({action:'set',seconds:Number(el.dataset.seconds)});
acts.timerless=()=>bridge.timerCommand?.({action:'set',seconds:Math.max(60,timerSeconds-60)});
acts.timermore=()=>bridge.timerCommand?.({action:'set',seconds:Math.min(86400,timerSeconds+60)});
acts.timertoggle=()=>{
  const action={idle:'start',running:'pause',paused:'resume',done:'start'}[timerState.status];
  bridge.timerCommand?.({action,seconds:timerSeconds});
};
acts.timerreset=()=>bridge.timerCommand?.({action:'reset'});
acts.timerpause=()=>{if(['running','paused'].includes(timerState.status))bridge.timerCommand?.({action:timerState.status==='paused'?'resume':'pause'});};
acts.previewpause=()=>bridge.timerCommand?.({action:timerState.status==='paused'?'resume':'pause'});
acts.previewstop=()=>{bridge.timerCommand?.({action:'reset'});dismissMiniPopup();};
bridge.onTimer?.(state=>{
  const changed=state.status!==timerState.status;
  const started=timerStateReady&&state.status==='running'&&['idle','done'].includes(timerState.status);
  timerStateReady=true;
  timerState=state;
  if(state.status==='idle')timerSeconds=Math.round(state.duration/1000);
  if(['idle','done'].includes(state.status)&&S.miniPopup?.kind==='timerpreview')dismissMiniPopup();
  if(state.status==='done' && changed && S.settings.menuTimer!==false){
    S.charge=null;S.headset=null;
    // A small pill with a shaking stopwatch (tap it to open the timer) instead of expanding the whole island.
    setText('timerdone-text',isId()?'Timer selesai':"Time's up");
    showMiniPopup('timerdone',10000);
    if(!S.settings.quiet)playChargeChime('low');
  }
  renderFeatures();
  if(started)showMiniPopup('timerpreview',6000);
  renderTimerPreview();
  if (changed && typeof layout === 'function') layout();
});

let currentFgApp = '';
let currentFgTitle = '';
let currentFgIsGame = false;

function isCreativeEditingApp(app) {
  const process = String(app || '').toLowerCase().replace(/\.exe$/, '');
  return /^(photoshop|illustrator|afterfx|premiere|adobe premiere pro|lightroom|lightroomclassic|indesign|audition|animate|blender|resolve|davinci resolve|capcut|filmora|vegas|vegaspro|shotcut|kdenlive|krita|gimp|inkscape|affinityphoto2|affinitydesigner2|affinitypublisher2|clipstudiopaint|paintdotnet)$/.test(process);
}
let codexAnswering = { active: false, status: '', detail: '' };
let antigravityAnswering = { active: false, status: '', detail: '' };
let claudeAnswering = { active: false, status: '', detail: '' };
let chatgptAnswering = { active: false, status: '', detail: '' };
const providerAnswering = {}; // coding assistants followed through their session files (Claude Code, Gemini CLI, Cursor, custom folders)
let lastCreativeNotice = '';

const workMeasure = document.createElement('canvas').getContext('2d');
function workDetailParts(value) {
  const match = String(value || '').match(/^(.*?)(?:\s*·\s*(\d{1,5}\s+lines?))?$/i);
  return { main: match?.[1] || '', metric: match?.[2] || '' };
}
function measuredWorkWidth(detail, status) {
  const {main,metric}=workDetailParts(detail);
  if (!workMeasure) return clamp(128 + main.length * 4, 128, 392);
  workMeasure.font='300 8px Inter';
  const top=workMeasure.measureText(main).width;
  workMeasure.font='400 8px Inter';
  const count=metric ? workMeasure.measureText(metric).width + 4 : 0;
  workMeasure.font='550 11px Inter';
  const bottom=workMeasure.measureText(status).width + 22;
  return clamp(Math.ceil(Math.max(top+count,bottom)+26),128,392);
}

function refreshAiWorkActivity() {
  const identity = `${currentFgApp} ${currentFgTitle}`;
  const frontApp = currentFgIsGame ? '' : /antigravity/i.test(identity) ? 'Antigravity' : /\bclaude\b/i.test(identity) ? 'Claude' : /\bcodex\b/i.test(identity) ? 'Codex' : currentFgApp === 'chatgpt' ? 'ChatGPT' : '';
  // The activity of these apps is read from their own session files, so it does not need their window in front:
  // a minimised or background AI app still shows its status.
  const backgroundApp = currentFgIsGame ? null : [['Antigravity', antigravityAnswering], ['Claude', claudeAnswering], ['Codex', codexAnswering], ['ChatGPT', chatgptAnswering], ...Object.values(providerAnswering).map((p) => [p.name, p])].find(([, state]) => state && state.active);
  const workApp = frontApp || (backgroundApp ? backgroundApp[0] : '');
  const titleStatus = !frontApp ? '' : /\b(coding|writing code|editing files)\b/i.test(currentFgTitle) ? 'Coding' : /\b(reading|indexing|scanning|opening)\b/i.test(currentFgTitle) ? 'Reading' : /\b(testing|running tests)\b/i.test(currentFgTitle) ? 'Testing' : /\b(thinking|computing|processing|generating|analyzing|running|building)\b/i.test(currentFgTitle) ? 'Computing' : /\bworking\b/i.test(currentFgTitle) ? 'Working' : '';
  const appState = workApp === 'Codex' ? codexAnswering : workApp === 'Antigravity' ? antigravityAnswering : workApp === 'Claude' ? claudeAnswering : workApp === 'ChatGPT' ? chatgptAnswering : (Object.values(providerAnswering).find((p) => p.name === workApp) || null);
  const active = !!workApp && (!!appState?.active || !!titleStatus);
  const workStatus = appState?.active ? (appState.status || 'Working') : titleStatus;
  const workDetail = appState?.active ? appState.detail : workApp;
  const nextActivity = active ? { app: workApp, status: workStatus, detail: workDetail } : null;
  const previous = S.workActivity;
  if (previous?.app !== nextActivity?.app || previous?.status !== nextActivity?.status || previous?.detail !== nextActivity?.detail) {
    S.workActivity = nextActivity;
    if (nextActivity) {
      setText('work-title', workStatus);
      setText('c-work-title', workApp && workApp !== workStatus ? `${workStatus} · ${workApp}` : workStatus);
      const detail=workDetailParts(workDetail || workApp);
      setText('work-detail-main',detail.main);
      setText('work-detail-metric',detail.metric);
      S.workWidth=measuredWorkWidth(workDetail || workApp,workStatus);
      const phase = /coding|writing code/i.test(workStatus) ? 'coding' : /reading/i.test(workStatus) ? 'reading' : /test/i.test(workStatus) ? 'testing' : /build/i.test(workStatus) ? 'building' : /think|comput/i.test(workStatus) ? 'thinking' : /reply|writ/i.test(workStatus) ? 'replying' : 'working';
      const motion = {reading:'line-v',thinking:'spin',coding:'line-h',testing:'rubik',building:'orbit',replying:'random',working:'scan'}[phase];
      $$('.work-pixels').forEach((pixels) => { pixels.dataset.phase = phase; pixels.dataset.motion = motion; });
    }
    layout();
  }
}
bridge.onCodexActivity?.((state) => { codexAnswering = state && typeof state === 'object' ? state : { active: false, status: '', detail: '' }; refreshAiWorkActivity(); });
bridge.onAntigravityActivity?.((state) => { antigravityAnswering = state && typeof state === 'object' ? state : { active: false, status: '', detail: '' }; refreshAiWorkActivity(); });
bridge.onAiProviderActivity?.((state) => { if (state && typeof state.id === 'string') { providerAnswering[state.id] = state; refreshAiWorkActivity(); } });
bridge.onClaudeActivity?.((state) => { claudeAnswering = state && typeof state === 'object' ? state : { active: false, status: '', detail: '' }; refreshAiWorkActivity(); });
bridge.onChatgptActivity?.((state) => { chatgptAnswering = state && typeof state === 'object' ? state : { active: false, status: '', detail: '' }; refreshAiWorkActivity(); });
bridge.onFgApp?.((data) => {
  currentFgApp = String(data?.app || '').toLowerCase().trim().replace(/\.exe$/i, '');
  const title=String(data?.title||'');
  currentFgTitle = title;
  currentFgIsGame = !!data?.isGame;
  S.spotifyApp = /^(spotify|spotifyab\.spotifymusic)$/.test(currentFgApp);
  if (!S.spotifyApp && typeof resetSpotifyDodge === 'function') resetSpotifyDodge();
  if (typeof setCreativeAppState === 'function') setCreativeAppState(isCreativeEditingApp(currentFgApp));
  refreshAiWorkActivity();
  const blender=currentFgApp==='blender' && /render|frame/i.test(title);
  const photoshop=currentFgApp==='photoshop' && /export|saving|save progress/i.test(title);
  if((blender||photoshop) && !S.settings.quiet){
    const pct=title.match(/\b(\d{1,3})\s*%/);
    const label=(blender?'Blender render':'Photoshop export')+(pct?` · ${Math.min(100,Number(pct[1]))}%`:' in progress');
    if(label!==lastCreativeNotice){lastCreativeNotice=label;notice('bell',label,3200);}
  } else lastCreativeNotice='';
});


