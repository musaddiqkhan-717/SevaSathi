// Cloud mode is optional and requires explicit user opt-in. Audio never stored here.
export async function getCloudCapabilities(fetcher=fetch){
 try{const r=await fetcher('/api/voice/capabilities');return r.ok?await r.json():{};}catch{return {};}
}
async function request(task,body,signal){
 const r=await fetch('/api/voice/'+task,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
 if(!r.ok)throw new Error('Cloud voice unavailable');return r.json();
}
export function wavFromSamples(samples,sourceRate,targetRate=16000){
 const count=Math.floor(samples.length*targetRate/sourceRate),buffer=new ArrayBuffer(44+count*2),v=new DataView(buffer);
 const str=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
 str(0,'RIFF');v.setUint32(4,36+count*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,targetRate,true);v.setUint32(28,targetRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,count*2,true);
 for(let i=0;i<count;i++){
  const a=Math.floor(i*sourceRate/targetRate),b=Math.max(a+1,Math.floor((i+1)*sourceRate/targetRate));let sum=0;for(let j=a;j<b&&j<samples.length;j++)sum+=samples[j];
  const x=Math.max(-1,Math.min(1,sum/(b-a)));v.setInt16(44+2*i,x<0?x*32768:x*32767,true);
 }return new Uint8Array(buffer);
}
function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
// A quiet-signal check prevents sending all-silent recordings. It is not
// speech detection, and loud background noise can still pass this check.
export function hasAudibleSignal(samples){
 if(!samples.length)return false;let energy=0;for(const sample of samples)energy+=sample*sample;
 return Math.sqrt(energy/samples.length)>=.003;
}
export function cloudRecorder(lang,callbacks){
 const aborter=new AbortController();let stream,ctx,source,processor,muted,parts=[],length=0,closed=false,started=false,timeout;
 function cleanup(){clearTimeout(timeout);for(const node of [processor,source,muted]){try{node?.disconnect();}catch{}}processor=source=muted=null;stream?.getTracks().forEach(t=>t.stop());stream=null;if(ctx){const old=ctx;ctx=null;old.close().catch(()=>{});}}
 async function finish(){
  if(closed||!started)return;closed=true;const rate=ctx.sampleRate;cleanup();callbacks.processing();
  try{if(!length)throw new Error('No audio');const samples=new Float32Array(length);let pos=0;for(const part of parts){samples.set(part,pos);pos+=part.length;}parts=[];if(!hasAudibleSignal(samples))throw new Error('No audible signal');
   const {transcript}=await request('asr',{lang,audio:base64(wavFromSamples(samples,rate))},aborter.signal);if(!aborter.signal.aborted)callbacks.result(transcript);
  }catch{if(!aborter.signal.aborted)callbacks.error();}
 }
 async function start(){
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true,echoCancellation:true,autoGainControl:true}});if(closed){stream.getTracks().forEach(t=>t.stop());return;}
   ctx=new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();if(closed){cleanup();return;}
   source=ctx.createMediaStreamSource(stream);processor=ctx.createScriptProcessor(4096,1,1);muted=ctx.createGain();muted.gain.value=0;source.connect(processor);processor.connect(muted);muted.connect(ctx.destination);
   processor.onaudioprocess=e=>{if(closed)return;const part=new Float32Array(e.inputBuffer.getChannelData(0));parts.push(part);length+=part.length;};
   started=true;callbacks.listening();timeout=setTimeout(finish,12000);
  }catch{cleanup();if(!closed)callbacks.error();}
 }
 return {start,finish,abort(){closed=true;aborter.abort();cleanup();parts=[];}};
}
export async function cloudSpeak(lang,text,rate,signal){
 const {audio}=await request('tts',{lang,text,rate},signal);return new Audio('data:audio/wav;base64,'+audio);
}
