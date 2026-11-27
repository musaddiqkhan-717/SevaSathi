// Optional official Azure Speech REST provider. Never exposes credentials to clients.
const voices=Object.freeze({te:'te-IN-ShrutiNeural',ta:'ta-IN-PallaviNeural',kn:'kn-IN-SapnaNeural',ml:'ml-IN-SobhanaNeural',mr:'mr-IN-AarohiNeural',bn:'bn-IN-TanishaaNeural',gu:'gu-IN-DhwaniNeural',hi:'hi-IN-SwaraNeural',en:'en-IN-NeerjaNeural',as:'as-IN-YashicaNeural',or:'or-IN-SubhasiniNeural',pa:'pa-IN-VaaniNeural',ur:'ur-IN-GulNeural',ne:'ne-NP-HemkalaNeural'});
const fail=(status,message)=>Object.assign(new Error(message),{status});
export function neuralConfig(env=process.env){
 const key=(env.AZURE_SPEECH_KEY||'').trim(),region=(env.AZURE_SPEECH_REGION||'').trim();
 return {key:/^[a-z0-9]+$/.test(region)?key:'',region};
}
export function neuralCapabilities(config){return {provider:'azure-neural',languages:config.key?Object.keys(voices):[]};}
const escapeXML=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export async function synthesizeNeural(config,input,fetcher=fetch){
 const {lang,text,rate}=input||{};
 if(!config.key||!Object.hasOwn(voices,lang))throw fail(503,'Neural voice unavailable');
 if(typeof text!=='string'||!text.trim()||text.length>2000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text))throw fail(400,'Invalid speech text');
 const voice=voices[lang],locale=voice.split('-').slice(0,2).join('-');
 const speed=Math.round((Math.max(.6,Math.min(1.2,Number(rate)||.92))-1)*100);
 const ssml=`<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${locale}"><voice name="${voice}"><prosody rate="${speed}%">${escapeXML(text)}</prosody></voice></speak>`;
 const response=await fetcher(`https://${config.region}.tts.speech.microsoft.com/cognitiveservices/v1`,{method:'POST',headers:{'Ocp-Apim-Subscription-Key':config.key,'Content-Type':'application/ssml+xml','X-Microsoft-OutputFormat':'riff-24khz-16bit-mono-pcm','User-Agent':'SevaSathi'},body:ssml,signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw fail(502,'Neural voice service unavailable');
 const data=Buffer.from(await response.arrayBuffer());
 if(data.length<44||data.length>8000000||data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WAVE')throw fail(502,'Invalid neural audio');
 return {audio:data.toString('base64')};
}
