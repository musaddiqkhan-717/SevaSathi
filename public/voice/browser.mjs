// Browser provider boundary. No credentials or browser globals at import time.
// The controller still owns conversation state and retry policy.
export function createBrowserVoice(platform=globalThis){
 const Recognition=platform.SpeechRecognition||platform.webkitSpeechRecognition;
 const synth=platform.speechSynthesis;
 return {
  id:'browser',
  capabilities(){return {recognition:typeof Recognition==='function',synthesis:!!synth&&typeof platform.SpeechSynthesisUtterance==='function'};},
  createRecognition(locale){
   if(!Recognition)throw new Error('Speech recognition unavailable');
   const r=new Recognition();
   r.lang=locale;r.continuous=false;r.interimResults=true;r.maxAlternatives=3;
   return r;
  },
  matchingVoice(locale){
   const voices=[...(synth?.getVoices()||[])].sort((a,b)=>Number(/natural|neural/i.test(b.name||''))-Number(/natural|neural/i.test(a.name||'')));
   return voices.find(v=>v.lang.toLowerCase()===locale.toLowerCase())||voices.find(v=>v.lang.toLowerCase().split('-')[0]===locale.toLowerCase().split('-')[0])||null;
  },
  createUtterance(message,locale,rate){
   if(!synth||!platform.SpeechSynthesisUtterance)throw new Error('Speech synthesis unavailable');
   const u=new platform.SpeechSynthesisUtterance(message);u.lang=locale;u.rate=rate;
   const voice=this.matchingVoice(locale);
   if(voice)u.voice=voice;
   return {utterance:u,missingVoice:!voice};
  },
  speak(utterance){synth.speak(utterance);},
  cancel(){synth?.cancel();},
 };
}
