import test from 'node:test';
import assert from 'node:assert/strict';
import {L} from '../public/locales/packs.mjs';
import {examples,localizedInput,localCommand} from '../public/locales/input.mjs';
import {initial,transition,FIELDS} from '../public/core/flow.mjs';
import {wavFromSamples} from '../public/voice/cloud.mjs';
import {configFrom,publicCapabilities,infer} from '../server/bhashini.mjs';
import {createServer} from '../server.mjs';
for(const [lang,[state,district,intent,age,income]] of Object.entries(examples)){
 test(`${lang}: localized transcript journey and confirmation`,()=>{
  const p=L[lang];let s=initial();
  function answer(text){const {next,event}=transition(s,localizedInput(text,lang,s.stage,s.stage==='question'?FIELDS[s.index]:null));assert.notEqual(event,'retry',`${s.stage}: ${text}`);s=next;}
  answer(intent);answer(age);answer(p.no);assert.equal(s.record.age,undefined);answer(age);answer(p.yes);
  for(const value of [state,district,p.yes,p.no]){answer(value);answer(p.yes);}
  assert.equal(s.stage,'review');answer(p.yes);assert.equal(s.stage,'done');assert.deepEqual(s.record,{age:65,state:'Telangana',district:'Warangal',bpl:true,pension:false});assert.equal(localCommand(p.repeat,lang),'repeat');
 });
}
test('regional intent and numerical ambiguity remain guarded',()=>{
 assert.equal(localizedInput('60 65','ta','question','age'),'60 65');
 assert.equal(localizedInput('60000 மாதம்','ta','question','income'),'monthly');
 assert.equal(localizedInput('होइन','ne','confirm',null),'no');
});
test('PCM WAV encoding: 16 kHz mono, signed 16-bit',()=>{
 const bytes=wavFromSamples(new Float32Array(48000).fill(.5),48000),v=new DataView(bytes.buffer);
 assert.equal(Buffer.from(bytes.slice(0,4)).toString(),'RIFF');assert.equal(v.getUint16(22,true),1);assert.equal(v.getUint32(24,true),16000);assert.equal(v.getUint16(34,true),16);assert.equal(bytes.length,32044);assert.equal(v.getInt16(44,true),16383);
});
test('gateway configuration does not expose secrets',()=>{
 assert.deepEqual(publicCapabilities(configFrom({BHASHINI_SERVICES_JSON:'{"ta":{"asr":"model"}}'})),{});
 assert.deepEqual(publicCapabilities(configFrom({BHASHINI_INFERENCE_KEY:'test',BHASHINI_SERVICES_JSON:'{"ta":{"asr":"model"}}'})),{ta:{asr:true,tts:false}});
});
test('gateway sends documented ASR and TTS payloads using server key',async()=>{
 const config={key:'secret',services:{ta:{asr:'a',tts:'b'}}};
 const wav=Buffer.from(wavFromSamples(new Float32Array(160),16000)).toString('base64');
 const stub=async(url,opts)=>{assert.match(url,/^https:\/\/dhruva-api\.bhashini\.gov\.in\//);assert.equal(opts.headers.Authorization,'secret');const p=JSON.parse(opts.body);assert.equal(p.pipelineTasks[0].config.language.sourceLanguage,'ta');return {ok:true,json:async()=>({pipelineResponse:[p.pipelineTasks[0].taskType==='asr'?{output:[{source:'65'}]}:{audio:[{audioContent:wav}]}]})};};
 assert.deepEqual(await infer(config,'asr',{lang:'ta',audio:wav},stub),{transcript:'65'});assert.deepEqual(await infer(config,'tts',{lang:'ta',text:'வணக்கம்'},stub),{audio:wav});
 await assert.rejects(infer(config,'tts',{lang:'te',text:'hi'},stub),{status:503});await assert.rejects(infer(config,'asr',{lang:'ta',audio:'garbage'},stub),{status:400});
 await assert.rejects(infer(config,'tts',{lang:'ta',text:'hi'},async()=>({ok:false})),{status:502});
});
test('keyless gateway stays unavailable but app and capability endpoint run',async t=>{
 const server=createServer({key:'',services:{}});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const base=`http://127.0.0.1:${server.address().port}`;
 assert.equal((await fetch(base)).status,200);assert.deepEqual(await (await fetch(base+'/api/voice/capabilities')).json(),{});assert.equal((await fetch(base+'/api/voice/tts',{method:'POST'})).status,503);
});
