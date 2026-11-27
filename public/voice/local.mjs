// Local server synthesis; no third-party speech service is contacted.
export async function getLocalCapabilities(fetcher=fetch){
 try{const r=await fetcher('/api/voice/local-capabilities');const data=r.ok?await r.json():{};return Array.isArray(data.languages)?data.languages:[];}catch{return [];}
}
export async function localSpeak(lang,text,rate,signal){
 const r=await fetch('/api/voice/local-tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,text,rate}),signal});
 if(!r.ok)throw new Error('Local speech unavailable');
 const {audio}=await r.json();if(typeof audio!=='string'||!audio)throw new Error('No audio');
 return new Audio('data:audio/wav;base64,'+audio);
}
