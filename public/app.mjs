import {officialSources,preparationNotes,SCHEME} from './services/pension.mjs';
import {FIELDS,DISTRICTS,initial,evaluate} from './core/flow.mjs';
import {L} from './locales/packs.mjs';
import {languages,enabledLanguages,getLanguage,getPack} from './locales/registry.mjs';
import {getUI} from './locales/ui.mjs';
import {localCommand} from './locales/input.mjs';
import {interpret,conflictingAlternatives,locationLabel,unsafeInput} from './core/intelligence.mjs';
import {getCloudCapabilities,cloudRecorder,cloudSpeak} from './voice/cloud.mjs';
import {getLocalCapabilities,localSpeak} from './voice/local.mjs';
import {createBrowserVoice} from './voice/browser.mjs';
import {loadSession,saveSession} from './core/session.mjs';
const $=id=>document.getElementById(id);
const voice=createBrowserVoice(window);
const capabilities=voice.capabilities();
let storage;try{storage=window.localStorage;}catch{}
let {lang,state}=loadSession(storage);
let neuralLangs=[],neuralEnabled=false;
let localLangs=[],cloudCaps={},cloudEnabled=false,cloudRec=null,cloudAudio=null,cloudAbort=null;
let currentPrompt='', recognition=null, mode='ready', failures=0, timer=null, speechToken=0;
const tr=()=>getPack(lang);
function persist(){if(!saveSession(storage,lang,state))$('storageNotice').hidden=false;}
const ui=()=>getUI(lang);
function nativeLabel(item){
 const label=document.createElement('bdi');label.className='native';label.lang=item.id;label.dir=item.direction;label.textContent=item.nativeName;return label;
}
for(const item of enabledLanguages().sort((a,b)=>{const order=['te','hi','en'];return (order.includes(a.id)?order.indexOf(a.id):3)-(order.includes(b.id)?order.indexOf(b.id):3)||a.name.localeCompare(b.name);})){
 const button=document.createElement('button');button.type='button';button.className='language-choice';button.dataset.lang=item.id;
 const words=document.createElement('span');const name=document.createElement('small');name.textContent=item.name+(['en','te','hi'].includes(item.id)?'':' · Beta');words.append(nativeLabel(item),name);
 const selected=document.createElement('span');selected.className='selection';selected.setAttribute('aria-hidden','true');selected.textContent='✓';button.append(words,selected);
 $('activeLanguages').append(button);
}
function renderCatalog(){
 $('plannedLanguages').replaceChildren();
 for(const item of languages.filter(l=>!l.packReady)){
  const el=document.createElement('div');el.className='catalog-item';el.dataset.planned=item.id;
  const name=document.createElement('small');name.textContent=item.name;
  const status=document.createElement('div');status.className='planned';status.textContent=ui().planned;
  el.append(nativeLabel(item),name,status);$('plannedLanguages').append(el);
 }
}
function setMode(m){
 mode=m;const t=tr(),u=ui();$('status').textContent=t[m];$('status').dataset.mode=m;$('voiceArea').dataset.mode=m;
 $('mic').classList.toggle('listening',m==='listening');$('mic').setAttribute('aria-pressed',String(m==='listening'));
 const label=m==='listening'?u.stopListening:t.mic;
 $('mic').setAttribute('aria-label',label);$('miclabel').textContent=label;
 $('hint').textContent=m==='processing'?u.processingHint:m==='speaking'?u.speakingHint:t.hint;
}
function showHeard(text=''){ if(unsafeInput(text))text='';$('heard').textContent=text?'“'+text+'”':'';$('heardWrap').hidden=!text; }
let largeText=false;try{largeText=storage.getItem('sevasathi-large-text')==='true';}catch{}
function applyTextSize(){document.documentElement.classList.toggle('large-text',largeText);$('largeText').setAttribute('aria-pressed',String(largeText));}
$('largeText').addEventListener('click',()=>{largeText=!largeText;applyTextSize();try{storage.setItem('sevasathi-large-text',String(largeText));}catch{}});
applyTextSize();
function notice(s=''){ $('voiceNotice').textContent=s; }
function displayValue(field,v){
  if(v===undefined||v===null)return '—';
  if(field==='bpl'&&v==='unknown')return tr().unknown;
  if(field==='pension'||field==='bpl')return v?tr().yes:tr().no;
  if(field==='income')return '₹'+v.toLocaleString('en-IN');
  if(v==='Other')return tr().other;
  const locations={Telangana:['తెలంగాణ','तेलंगाना'],Warangal:['వరంగల్','वारंगल'],Hanamkonda:['హనుమకొండ','हनमकोंडा'],Hyderabad:['హైదరాబాద్','हैदराबाद'],Karimnagar:['కరీంనగర్','करीमनगर'],Khammam:['ఖమ్మం','खम्मम'],Nizamabad:['నిజామాబాద్','निजामाबाद'],Nalgonda:['నల్గొండ','नलगोंडा']};
  if(['te','hi'].includes(lang)&&locations[v])return locations[v][lang==='te'?0:1];
  if(locationLabel(v,lang))return locationLabel(v,lang);
  return String(v);
}
function resultText(){const r=evaluate(state.record);return r==='incomplete'?'':(tr()[r]||'')+' '+tr().docs;}
function getPrompt(){
  const t=tr();
  switch(state.stage){
    case 'intent':return t.intent;
    case 'question':return t.questions[state.index];
    case 'confirm':return t.confirm(displayValue(state.pending.field,state.pending.value));
    case 'review':return resultText()+' '+t.review;
    case 'done':return t.done(state.reference);
  }
}
function addChoice(label,value){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>handle(value));$('choices').append(b);}
function updateVoiceStatus(){
 const u=ui(),browser=!!voice.matchingVoice(tr().locale),local=localLangs.includes(lang),cloud=cloudEnabled&&cloudCaps[lang]?.tts;
 $('deviceStatus').textContent=`${u.recognition}: ${capabilities.recognition?u.available:u.unavailable} · ${u.synthesis}: ${neuralEnabled&&neuralLangs.includes(lang)?'Azure neural (preferred)':cloud?'BHASHINI':browser?'Browser':local?'Local (eSpeak)':'No matching voice'}`;
 $('deviceHelp').textContent=u.deviceHelp+(local?' · Local speech available without API keys.':'');
}
function render(){
  const t=tr(),u=ui();document.documentElement.lang=lang;document.documentElement.dir=getLanguage(lang).direction;
  const ids={theme:'theme',heading:'heading',intro:'intro',miclabel:'mic',hint:'hint',repeatLabel:'repeat',slowLabel:'slow',stopLabel:'stop',fallbackLabel:'fallback',send:'send',summaryTitle:'summary',summaryHeading:'details',reset:'reset',download:'download',disclaimer:'disclaimer'};
  for(const [id,k] of Object.entries(ids))$(id).textContent=t[k];
  for(const id of ['skip','brandline','demoTag','largeTextLabel','languageTitle','catalogHelp','assistantTitle','heardLabel','answerLabel','summaryHelp','deviceTitle','deviceHelp','privacyTitle','footerText'])$(id).textContent=u[id];
  $('languageHelp').textContent=u.languageHelp(enabledLanguages().length,languages.length);
  $('catalogLabel').textContent=u.catalogLabel(languages.length);
  updateVoiceStatus();
  $('neuralControl').hidden=!neuralLangs.length;
  $('cloudControl').hidden=!Object.keys(cloudCaps).length;
  $('cloudStatus').textContent=cloudCaps[lang]?`Configured: ${cloudCaps[lang].asr?'ASR ':''}${cloudCaps[lang].tts?'TTS':''} · Not live verified`:'No cloud model configured for this language';
  renderCatalog();
  $('answer').placeholder=u.answerLabel;
  document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
  const stage=['intent','question','confirm','review','done'].indexOf(state.stage);
  $('step').textContent=`${stage+1} / 5 · ${t.stages[stage]}`;
  const pct=state.stage==='done'?100:Math.round(Object.keys(state.record).length/(FIELDS.length+1)*100);
  $('progress').style.width=pct+'%';
  $('progress').parentElement.setAttribute('aria-label',u.progressLabel);$('progress').parentElement.setAttribute('aria-valuenow',String(pct));
  currentPrompt=getPrompt();$('prompt').textContent=currentPrompt;
  $('record').replaceChildren();
  for(const [i,field] of FIELDS.entries()){
    const line=document.createElement('div');line.className='field';line.dataset.confirmed=String(Object.hasOwn(state.record,field));
    const label=document.createElement('span');label.textContent=t.fields[i];
    const value=document.createElement('strong');value.textContent=displayValue(field,state.record[field]);if(!Object.hasOwn(state.record,field))value.setAttribute('aria-label',u.fieldPending);
    line.append(label,value);$('record').append(line);
  }
  $('result').hidden=!['review','done'].includes(state.stage);
  $('result').textContent=resultText()+(state.reference?'\n'+state.reference:'');
  $('sourcePanel').hidden=!['review','done'].includes(state.stage);
  $('sourceLinks').replaceChildren();
  for(const source of officialSources(state.record)){const a=document.createElement('a');a.href=source.url;a.textContent=source.label;a.target='_blank';a.rel='noopener noreferrer';const li=document.createElement('li');li.append(a);$('sourceLinks').append(li);}
  $('sourceDate').textContent='Source snapshot: '+SCHEME.reviewed+' · Not a government decision'+(state.record.state==='Telangana'?' · Aasara rules require official verification.':'');
  $('download').hidden=state.stage!=='done';
  $('choices').replaceChildren();
  if(failures>=2){
    $('fallback').open=true;
    if(state.stage==='confirm'||state.stage==='review'||(state.stage==='question'&&['pension','bpl'].includes(FIELDS[state.index]))){addChoice(t.yes,'yes');addChoice(t.no,'no');}
    if(state.stage==='question'&&FIELDS[state.index]==='bpl')addChoice(t.unknown,'unknown');
    if(state.stage==='intent')addChoice(t.fields[4],'I want a pension');
    if(state.stage==='question'&&FIELDS[state.index]==='state'){addChoice(displayValue('state','Telangana'),'Telangana');addChoice(t.other,'Other');}
    if(state.stage==='question'&&FIELDS[state.index]==='district')DISTRICTS.forEach(d=>addChoice(displayValue('district',d),d));
  }
  setMode(mode);
  if(!capabilities.recognition&&!(cloudEnabled&&cloudCaps[lang]?.asr))notice(t.unsupported);
}
function stopSpeech(){speechToken++;voice.cancel();cloudAbort?.abort();cloudAbort=null;if(cloudAudio){cloudAudio.pause();cloudAudio=null;}}
function stopRecognition(){cloudRec?.abort();cloudRec=null;clearTimeout(timer);if(recognition){const old=recognition;recognition=null;try{old.abort();}catch{}}}
function stopAll(){stopRecognition();stopSpeech();setMode('ready');}
async function speak(message=currentPrompt,rate=0.92){
  stopRecognition();stopSpeech();
  if(neuralEnabled&&neuralLangs.includes(lang)){
    const token=speechToken;cloudAbort=new AbortController();setMode('processing');
    try{
      const r=await fetch('/api/voice/neural-tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,text:message,rate}),signal:cloudAbort.signal});
      if(!r.ok)throw new Error('Neural unavailable');
      const {audio}=await r.json();if(token!==speechToken)return;
      const player=new Audio('data:audio/wav;base64,'+audio);cloudAudio=player;
      player.onended=()=>{if(token===speechToken)setMode('ready');};
      player.onerror=()=>{if(token===speechToken){neuralEnabled=false;$('neuralOpt').checked=false;updateVoiceStatus();speak(message,rate);}};
      await player.play();if(token===speechToken)setMode('speaking');return;
    }catch{if(token!==speechToken)return;neuralEnabled=false;$('neuralOpt').checked=false;updateVoiceStatus();notice('Neural voice unavailable; using fallback.');}
  }
  if(cloudEnabled&&cloudCaps[lang]?.tts){
    const token=speechToken;cloudAbort=new AbortController();setMode('processing');
    try{const audio=await cloudSpeak(lang,message,rate,cloudAbort.signal);if(token!==speechToken)return;cloudAudio=audio;
      audio.onended=()=>{if(token===speechToken)setMode('ready');};audio.onerror=()=>{if(token===speechToken){cloudEnabled=false;$('cloudOpt').checked=false;notice(tr().error);speak(message,rate);}};
      await audio.play();if(token===speechToken)setMode('speaking');return;
    }catch{if(token!==speechToken)return;cloudEnabled=false;$('cloudOpt').checked=false;notice(tr().error);}
  }
  const token=speechToken,spokenLang=lang;
  async function fallback(){
    if(token!==speechToken)return;
    cloudAbort=new AbortController();setMode('processing');
    try{
      const audio=await localSpeak(spokenLang,message,rate,cloudAbort.signal);
      if(token!==speechToken)return;
      cloudAudio=audio;
      audio.onended=()=>{if(token===speechToken)setMode('ready');};
      audio.onerror=()=>{if(token===speechToken){notice(tr().voiceMissing);setMode('ready');}};
      await audio.play();if(token===speechToken){notice('');setMode('speaking');}
    }catch{if(token===speechToken){notice(tr().voiceMissing+' · Use Docker with eSpeak NG, or install a matching device voice.');setMode('ready');}}
  }
  if(!capabilities.synthesis)return fallback();
  let u,missingVoice;try{({utterance:u,missingVoice}=voice.createUtterance(message,tr().locale,rate));}catch{return fallback();}
  if(missingVoice)return fallback();
  let triedFallback=false;
  const recover=()=>{if(token===speechToken&&!triedFallback){triedFallback=true;fallback();}};
  u.onstart=()=>{if(token===speechToken)setMode('speaking');};
  u.onend=()=>{if(token===speechToken&&!triedFallback)setMode('ready');};
  u.onerror=recover;
  try{voice.speak(u);}catch{recover();}

}
function fail(message){failures++;setMode('ready');render();notice(message);}
function download(){
  if(state.stage!=='done')return;
  const r=state.record;
  const lines=['SevaSathi - DEMONSTRATION ONLY','Reference: '+state.reference,'Preparation summary only. Not submitted to government.',...FIELDS.map((f,i)=>L.en.fields[i]+': '+(f==='bpl'&&r[f]==='unknown'?'Not sure':(['pension','bpl'].includes(f)?(r[f]?'Yes':'No'):r[f]))),resultText(),...preparationNotes(r),...officialSources(r).map(s=>s.label+': '+s.url),'Never share Aadhaar, bank details or OTPs.'];
  const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=`${state.reference}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function handle(input){
  stopAll();notice();const s=input.trim();if(!s)return;
  if(unsafeInput(s)){showHeard();fail(tr().retry);notice('Private information or an unusually long answer was not saved. Do not share Aadhaar, OTPs or banking details.');return;}
  showHeard(s);
  const cmd=localCommand(s,lang);
  if(cmd==='repeat'||/^(repeat|మళ్ళీ చెప్పండి|दोहराएँ|दोहराओ)[.!]?$/i.test(s)){speak();return;}
  if(cmd==='slow'||/^(speak slowly|నెమ్మదిగా చెప్పండి|धीरे बोलें)[.!]?$/i.test(s)){speak(currentPrompt,.7);return;}
  if(cmd==='stop'||/^(stop|ఆపు|रुको|रोकें)[.!]?$/i.test(s))return;
  if(state.stage==='done'&&(cmd==='download'||/download|డౌన్లోడ్|डाउनलोड/i.test(s))){download();return;}
  const {next,event}=interpret(state,s,lang);state=next;persist();
  if(event==='retry'){fail(tr().retry);speak(tr().retry+' '+currentPrompt);return;}
  failures=0;render();speak();
}
function listen(){
  if(cloudRec&&mode==='listening'){cloudRec.finish();return;}
  if(mode==='listening'){stopAll();return;}
  stopAll();notice();
  if(cloudEnabled&&cloudCaps[lang]?.asr){
   const rec=cloudRecorder(lang,{listening:()=>{if(cloudRec===rec){setMode('listening');$('hint').textContent='Tap microphone again to finish, or wait 12 seconds.';}},processing:()=>{if(cloudRec===rec)setMode('processing');},result:text=>{if(cloudRec===rec){cloudRec=null;handle(text);}},error:()=>{if(cloudRec===rec){cloudRec=null;cloudEnabled=false;$('cloudOpt').checked=false;fail(tr().error+' Browser mode restored; tap to retry.');$('fallback').open=true;}}});
   cloudRec=rec;setMode('processing');rec.start();return;
  }
  if(!capabilities.recognition){fail(tr().unsupported);$('fallback').open=true;return;}
  let r;try{r=voice.createRecognition(tr().locale);}catch{fail(tr().error);$('fallback').open=true;return;}recognition=r;
  let finished=false;
  r.onstart=()=>{if(recognition!==r)return;clearTimeout(timer);setMode('listening');timer=setTimeout(()=>{if(recognition===r){stopRecognition();fail(tr().silence);}},12000);};
  r.onresult=e=>{
    if(recognition!==r)return;
    const result=e.results[e.resultIndex];if(!result?.[0])return;
    // Interim transcripts may contain incomplete private identifiers; do not display.
    if(result.isFinal)showHeard(result[0].transcript);
    if(!result.isFinal)return;
    finished=true;clearTimeout(timer);recognition=null;
    try{r.stop();}catch{}
    setMode('processing');
    // Some browsers report confidence 0 when confidence is unavailable.
    if((result[0].confidence>0&&result[0].confidence<.45)||conflictingAlternatives(state,lang,Array.from(result))){fail(tr().low);speak(tr().low+' '+currentPrompt);return;}
    handle(result[0].transcript);
  };
  r.onerror=e=>{if(recognition!==r)return;recognition=null;clearTimeout(timer);finished=true;fail(e.error==='no-speech'?tr().silence:tr().error);if(e.error!=='no-speech')$('fallback').open=true;};
  r.onend=()=>{if(recognition!==r)return;recognition=null;clearTimeout(timer);if(!finished)fail(tr().silence);else setMode('ready');};
  setMode('processing');timer=setTimeout(()=>{if(recognition===r){stopRecognition();fail(tr().silence);$('fallback').open=true;}},15000);
  try{r.start();}catch{recognition=null;clearTimeout(timer);fail(tr().error);$('fallback').open=true;}
}
$('mic').addEventListener('click',listen);
$('repeat').addEventListener('click',()=>speak());
$('slow').addEventListener('click',()=>speak(currentPrompt,.7));
$('stop').addEventListener('click',stopAll);
$('download').addEventListener('click',download);
$('eraseDraft').addEventListener('click',()=>{if(!window.confirm(ui().resetConfirm))return;stopAll();state=initial();failures=0;try{storage?.removeItem('sevasathi-demo-v2');storage?.removeItem('sevasathi-demo-v1');}catch{}showHeard();notice();render();});
$('reset').addEventListener('click',()=>{if(state.stage!=='intent'&&!window.confirm(ui().resetConfirm))return;stopAll();state=initial();failures=0;try{storage?.removeItem('sevasathi-demo-v2');storage?.removeItem('sevasathi-demo-v1');}catch{}showHeard();notice();render();speak();});
$('textform').addEventListener('submit',e=>{e.preventDefault();const value=$('answer').value;$('answer').value='';handle(value);});
for(const b of document.querySelectorAll('[data-lang]'))b.addEventListener('click',()=>{stopAll();lang=b.dataset.lang;persist();showHeard();notice();render();speak();});
render();

$('cloudOpt').addEventListener('change',e=>{stopAll();cloudEnabled=e.target.checked;render();});
getCloudCapabilities().then(c=>{cloudCaps=c;render();});
getLocalCapabilities().then(c=>{localLangs=c;updateVoiceStatus();});
window.speechSynthesis?.addEventListener?.('voiceschanged',updateVoiceStatus);

$('neuralOpt').addEventListener('change',e=>{stopAll();neuralEnabled=e.target.checked;render();});
fetch('/api/voice/neural-capabilities').then(r=>r.json()).then(c=>{neuralLangs=Array.isArray(c.languages)?c.languages:[];render();}).catch(()=>{});
