import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,transition} from '../public/core/flow.mjs';
import {interpret,conflictingAlternatives,unsafeInput} from '../public/core/intelligence.mjs';
import {enabledLanguages,getPack} from '../public/locales/registry.mjs';
import {examples} from '../public/locales/input.mjs';
import {isSessionValid} from '../public/core/session.mjs';
import {hasAudibleSignal,wavFromSamples} from '../public/voice/cloud.mjs';
import {createBrowserVoice} from '../public/voice/browser.mjs';
import {validWav} from '../server/bhashini.mjs';
import {createServer} from '../server.mjs';
const run=(inputs,lang='en',state=initial())=>inputs.reduce((s,i)=>interpret(s,i,lang).next,state);
const review=()=>run(['pension','65','yes','Telangana','yes','Warangal','yes','yes','yes','no','yes']);
const alternatives=[{transcript:'yes',confidence:.9},{transcript:'no',confidence:.8}];
test('conflicting speech confirmations never silently choose yes',()=>{
 assert.equal(conflictingAlternatives(run(['pension','65']),'en',alternatives),true);
 assert.equal(conflictingAlternatives(review(),'en',alternatives),true);
 assert.equal(conflictingAlternatives(review(),'ta',[{transcript:getPack('ta').yes,confidence:0},{transcript:getPack('ta').no,confidence:0}]),true);
 assert.equal(conflictingAlternatives(review(),'en',[alternatives[0],{...alternatives[1],confidence:.01}]),false);
});
test('negated requests do not trigger the service in core and beta languages',()=>{
 for(const lang of enabledLanguages().map(x=>x.id))assert.equal(interpret(initial(),"I don't want a pension",lang).event,'retry',lang);
 assert.equal(interpret(initial(),'no pension','en').event,'retry');
 assert.equal(interpret(initial(),'எனக்கு ஓய்வூதியம் வேண்டாம்','ta').event,'retry');
 assert.equal(interpret(initial(),'मुझे पेंशन नहीं चाहिए','hi').event,'retry');
});
test('unexpected identifiers and overlong inputs are rejected without storing',()=>{
 for(const text of ['1234 5678 9012','౧౨౩౪ ౫౬౭౮ ౯౦౧౨','OTP 123456','Aadhaar 1234','x'.repeat(301)]){
  assert.equal(unsafeInput(text),true);const s=run(['pension']);assert.deepEqual(interpret(s,text,'en'),{next:s,event:'retry'});
 }
 for(const text of ['65','Warangal','not sure','yes','₹60,000'])assert.equal(unsafeInput(text),false);
});
test('session rejects injected locations and impossible stage/reference combinations',()=>{
 const done=run(['yes'],'en',review());assert.ok(isSessionValid({lang:'en',state:done}));
 assert.equal(isSessionValid({lang:'en',state:{...done,record:{...done.record,district:'Unknown arbitrary data'}}}),false);
 assert.equal(isSessionValid({lang:'en',state:{...initial(),record:{age:65}}}),false);
 assert.equal(isSessionValid({lang:'en',state:{...review(),reference:'SS-FAKE'}}),false);
});
test('empty voice catalog is not presented as a matching language voice',()=>{
 const platform={SpeechSynthesisUtterance:class{},speechSynthesis:{getVoices:()=>[]}};
 assert.equal(createBrowserVoice(platform).createUtterance('test','te-IN',1).missingVoice,true);
});
test('silent cloud recording and malformed audio are rejected',()=>{
 assert.equal(hasAudibleSignal(new Float32Array(160)),false);
 assert.equal(hasAudibleSignal(new Float32Array(160).fill(.1)),true);
 const good=Buffer.from(wavFromSamples(new Float32Array(160),16000));assert.ok(validWav(good.toString('base64')));
 const malformed=Buffer.from(good);malformed.writeUInt32LE(44100,24);assert.equal(validWav(malformed.toString('base64')),false);
 assert.equal(validWav(Buffer.from('RIFFgarbage').toString('base64')),false);
});
test('all enabled packs have nonempty prompt and outcome text, and support all five field confirmations',()=>{
 for(const {id} of enabledLanguages()){
  const p=getPack(id),e=examples[id]||['Telangana','Warangal','pension','65'];
  for(const text of [p.intent,...p.questions,p.eligible,p.ineligible,p.verify,p.docs,p.review,p.done('SS-TEST')])assert.ok(text.trim(),id);
  const s=run([e[2],e[3],p.yes,e[0],p.yes,e[1],p.yes,p.unknown,p.yes,p.no,p.yes,p.yes],id);
  assert.equal(s.stage,'done',id);assert.equal(s.record.bpl,'unknown',id);
 }
});
test('HTTP privacy headers, cloud gateway content checks and origin rejection',async t=>{
 const server=createServer({key:'mock-secret',services:{te:{tts:'test'}}},async()=>{throw Error('should not call upstream');});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const base=`http://127.0.0.1:${server.address().port}`;
 const page=await fetch(base);assert.equal(page.status,200);assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);assert.equal(page.headers.get('cache-control'),'no-store');
 const url=base+'/api/voice/tts';
 assert.equal((await fetch(url,{method:'POST',headers:{origin:'https://untrusted.example','content-type':'application/json'},body:'{}'})).status,403);
 assert.equal((await fetch(url,{method:'POST',body:'{}'})).status,415);
 assert.equal((await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:'{bad'})).status,400);
 assert.equal((await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:'x'.repeat(1000001)})).status,413);
 const caps=await (await fetch(base+'/api/voice/capabilities')).text();assert.doesNotMatch(caps,/mock-secret|"test"/);
});
