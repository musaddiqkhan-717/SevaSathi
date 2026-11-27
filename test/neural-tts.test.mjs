import test from 'node:test';
import assert from 'node:assert/strict';
import {neuralConfig,neuralCapabilities,synthesizeNeural} from '../server/neural-tts.mjs';
import {createServer} from '../server.mjs';
import {createBrowserVoice} from '../public/voice/browser.mjs';
const config=neuralConfig({AZURE_SPEECH_KEY:'mock-secret',AZURE_SPEECH_REGION:'centralindia'});
test('neural provider is optional, rejects invalid regions, exposes no credentials',()=>{
 assert.deepEqual(neuralCapabilities(neuralConfig({})).languages,[]);
 assert.equal(neuralConfig({AZURE_SPEECH_KEY:'key',AZURE_SPEECH_REGION:'bad.example'}).key,'');
 assert.ok(neuralCapabilities(config).languages.includes('te'));
 assert.ok(!JSON.stringify(neuralCapabilities(config)).includes('mock-secret'));
});
test('Telugu request uses official endpoint, escaped SSML and selected voice',async()=>{
 const wave=Buffer.alloc(46);wave.write('RIFF',0);wave.write('WAVE',8);
 const result=await synthesizeNeural(config,{lang:'te',text:'నమస్కారం & <test>',rate:.85},async(url,options)=>{
  assert.equal(url,'https://centralindia.tts.speech.microsoft.com/cognitiveservices/v1');
  assert.equal(options.headers['Ocp-Apim-Subscription-Key'],'mock-secret');
  assert.match(options.body,/te-IN-ShrutiNeural/);assert.match(options.body,/&amp; &lt;test&gt;/);assert.match(options.body,/-15%/);
  return new Response(wave);
 });assert.deepEqual(Buffer.from(result.audio,'base64'),wave);
});
test('neural failure and unsupported language are recoverable',async()=>{
 await assert.rejects(synthesizeNeural(config,{lang:'sat',text:'hi'}),{status:503});
 await assert.rejects(synthesizeNeural(config,{lang:'te',text:'hi'},async()=>new Response('',{status:403})),{status:502});
});
test('natural matching browser voice preferred over conventional voice',()=>{
 const a={lang:'te-IN',name:'Standard Telugu'},b={lang:'te-IN',name:'Microsoft Telugu Natural'};
 assert.equal(createBrowserVoice({speechSynthesis:{getVoices:()=>[a,b]}}).matchingVoice('te-IN'),b);
});
test('keyless endpoints tolerate tracking query and neural requests fail closed',async t=>{
 const server=createServer({key:'',services:{}},fetch,{bin:null,voices:{}},neuralConfig({}));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const base=`http://127.0.0.1:${server.address().port}`;
 assert.equal((await fetch(base+'/api/voice/local-capabilities?utm_source=chatgpt.com')).status,200);
 assert.deepEqual((await (await fetch(base+'/api/voice/neural-capabilities')).json()).languages,[]);
 assert.equal((await fetch(base+'/api/voice/neural-tts',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,503);
});
