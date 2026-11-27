import test from 'node:test';
import assert from 'node:assert/strict';
import {discoverLocalTTS,localCapabilities,synthesizeLocal} from '../server/local-tts.mjs';
import {createServer} from '../server.mjs';
import {getPack} from '../public/locales/registry.mjs';
const engine=discoverLocalTTS();
const langs=Object.keys(engine.voices);
function checkAudio(audio){
 const b=Buffer.from(audio,'base64');
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE');
 assert.equal(b.readUInt32LE(4),b.length-8);assert.equal(b.readUInt32LE(40),b.length-44);
 assert.ok(b.length>1000);assert.ok(b.subarray(44).some(x=>x!==0));
}
test('local voice can be absent without preventing startup',async()=>{
 const missing=discoverLocalTTS({LOCAL_TTS_BIN:'not-a-real-sevasathi-tts-binary'});
 assert.deepEqual(localCapabilities(missing),{languages:[],provider:'local-espeak'});
 await assert.rejects(synthesizeLocal(missing,{lang:'te',text:'నమస్కారం'}),{status:503});
});
test('local synthesis checks language and text without shell execution',async()=>{
 await assert.rejects(synthesizeLocal(engine,{lang:'../../te',text:'hello'}),{status:503});
 await assert.rejects(synthesizeLocal({bin:'unused',voices:{te:'te'}},{lang:'te',text:'x'.repeat(2001)}),{status:400});
});
for(const lang of langs){test(`local synthesis produces PCM audio for ${lang}`,async()=>{
 const {audio}=await synthesizeLocal(engine,{lang,text:getPack(lang).questions[0],rate:.92});checkAudio(audio);
});}
test('local voice HTTP capability discovery and audio response',async t=>{
 const s=createServer({key:'',services:{}},fetch,engine);await new Promise(r=>s.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>s.close(r)));
 const base=`http://127.0.0.1:${s.address().port}`,url=base+'/api/voice/local-tts';
 assert.deepEqual(await (await fetch(base+'/api/voice/local-capabilities')).json(),localCapabilities(engine));
 assert.equal((await fetch(base+'/health')).status,200);
 const post=(data,headers={})=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});
 assert.equal((await post({lang:'unknown',text:'hi'})).status,503);
 assert.equal((await post({lang:'te',text:'hi'},{origin:'https://untrusted.example'})).status,403);
 if(langs.includes('te')){const r=await post({lang:'te',text:getPack('te').intent});assert.equal(r.status,200);checkAudio((await r.json()).audio);}
});
