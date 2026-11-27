// Optional server-side gateway. Only explicitly configured service IDs are allowed.
const endpoint='https://dhruva-api.bhashini.gov.in/services/inference/pipeline';
export function configFrom(env=process.env){
 let services={};try{services=JSON.parse(env.BHASHINI_SERVICES_JSON||'{}');}catch{}
 if(!services||typeof services!=='object'||Array.isArray(services))services={};
 const key=(env.BHASHINI_INFERENCE_KEY||'').trim();
 return {key,services:key?Object.fromEntries(Object.entries(services).filter(([lang,v])=>/^[a-z]{2,3}$/.test(lang)&&v&&typeof v==='object'&&['asr','tts'].some(k=>typeof v[k]==='string'&&v[k].trim())).map(([lang,v])=>[lang,Object.fromEntries(['asr','tts'].filter(k=>typeof v[k]==='string'&&v[k].trim()).map(k=>[k,v[k]]))])):{}};
}
export function publicCapabilities(config){return Object.fromEntries(Object.entries(config.services).map(([lang,v])=>[lang,{asr:!!v.asr,tts:!!v.tts}]));}
export function validWav(audio){
 if(typeof audio!=='string'||audio.length>900000||!/^[A-Za-z0-9+/]+={0,2}$/.test(audio)||audio.length%4!==0)return false;
 const b=Buffer.from(audio,'base64');
 // Accept only the exact PCM format produced by the client encoder.
 return b.length>=46&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,16)==='WAVEfmt '&&b.readUInt32LE(4)===b.length-8&&b.readUInt32LE(16)===16&&b.readUInt16LE(20)===1&&b.readUInt16LE(22)===1&&b.readUInt32LE(24)===16000&&b.readUInt32LE(28)===32000&&b.readUInt16LE(32)===2&&b.readUInt16LE(34)===16&&b.toString('ascii',36,40)==='data'&&b.readUInt32LE(40)===b.length-44&&(b.length-44)%2===0&&b.length<=44+32000*13;
}
export async function infer(config,task,input,fetcher=fetch){
 const {lang,text,audio,rate}=input||{},serviceId=Object.hasOwn(config.services,lang)?config.services[lang][task]:null;
 if(!config.key||!serviceId)throw Object.assign(new Error('Provider not configured'),{status:503});
 if(task==='tts'&&(typeof text!=='string'||!text.trim()||text.length>2000))throw Object.assign(new Error('Invalid text'),{status:400});
 if(task==='asr'&&!validWav(audio))throw Object.assign(new Error('Invalid WAV'),{status:400});
 const payload={pipelineTasks:[{taskType:task,config:{serviceId,language:{sourceLanguage:lang},...(task==='tts'?{gender:'female',speed:Math.max(.6,Math.min(1.2,Number(rate)||1))}:{})}}],inputData:task==='tts'?{input:[{source:text}]}:{audio:[{audioContent:audio}]}};
 const res=await fetcher(endpoint,{method:'POST',headers:{Authorization:config.key,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(18000)});
 if(!res.ok)throw Object.assign(new Error('Voice provider unavailable'),{status:502});
 const data=await res.json(),out=data.pipelineResponse?.[0];
 if(task==='asr'){
  const transcript=out?.output?.[0]?.source;if(typeof transcript!=='string'||!transcript.trim())throw Object.assign(new Error('No speech recognized'),{status:422});return {transcript:transcript.slice(0,2000)};
 }
 const output=out?.audio?.[0]?.audioContent;if(typeof output!=='string'||!output||output.length>3000000)throw Object.assign(new Error('No audio returned'),{status:502});return {audio:output};
}
export async function readJSON(req,limit=1000000){
 const chunks=[];let size=0;
 for await(const chunk of req){size+=chunk.length;if(size>limit)throw Object.assign(new Error('Payload too large'),{status:413});chunks.push(chunk);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw Object.assign(new Error('Invalid JSON'),{status:400});}
}
