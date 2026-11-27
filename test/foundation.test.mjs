import test from 'node:test';
import assert from 'node:assert/strict';
import {languages,enabledLanguages,getLanguage,getPack} from '../public/locales/registry.mjs';
import {asciiDigits} from '../public/core/numbers.mjs';
import {numberFrom,initial,transition} from '../public/core/flow.mjs';
import {createBrowserVoice} from '../public/voice/browser.mjs';
import {loadSession,saveSession,STORAGE_KEY,isSessionValid} from '../public/core/session.mjs';
import {createServer} from '../server.mjs';
import {readFile} from 'node:fs/promises';
test('23 distinct target locales; only complete packs enabled',()=>{
 assert.equal(languages.length,23);assert.equal(new Set(languages.map(x=>x.id)).size,23);
 assert.deepEqual(enabledLanguages().map(x=>x.id).sort(),['as','bn','doi','en','gu','hi','kn','kok','mai','ml','mr','ne','or','pa','sa','sd','ta','te','ur']);
 assert.equal(getLanguage('ur').direction,'rtl');assert.throws(()=>getPack('sat'),RangeError);
 for(const lang of enabledLanguages())assert.deepEqual(Object.keys(getPack(lang.id)).sort(),Object.keys(getPack('en')).sort());
});
test('normalizes decimal digits across thirteen script ranges',()=>{
 for(const z of [0x0660,0x06f0,0x0966,0x09e6,0x0a66,0x0ae6,0x0b66,0x0be6,0x0c66,0x0ce6,0x0d66,0x1c50,0xabf0]){
  const digits=String.fromCodePoint(z+6,z+5);assert.equal(asciiDigits(digits),'65');assert.equal(numberFrom(digits),65);
 }
});
test('browser provider reports unavailable APIs safely',()=>{
 const voice=createBrowserVoice({});assert.deepEqual(voice.capabilities(),{recognition:false,synthesis:false});
 assert.throws(()=>voice.createRecognition('te-IN'));assert.throws(()=>voice.createUtterance('hello','en-IN',1));voice.cancel();
});
test('provider chooses matching voice and reports missing language',()=>{
 class Recognition{};class Utterance{constructor(text){this.text=text;}}
 const te={lang:'te-IN'},en={lang:'en-IN'};let spoken;
 const provider=createBrowserVoice({SpeechRecognition:Recognition,SpeechSynthesisUtterance:Utterance,speechSynthesis:{getVoices:()=>[en,te],speak:u=>{spoken=u;},cancel(){}}});
 assert.equal(provider.createRecognition('te-IN').lang,'te-IN');
 const {utterance,missingVoice}=provider.createUtterance('నమస్కారం','te-IN',.8);
 assert.equal(missingVoice,false);assert.equal(utterance.voice,te);provider.speak(utterance);assert.equal(spoken,utterance);
 assert.equal(provider.createUtterance('வணக்கம்','ta-IN',1).missingVoice,true);
});
test('session round trip and corrupt data recovery',()=>{
 const map=new Map();const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const state=transition(initial(),'pension').next;
 assert.equal(saveSession(storage,'te',state),true);assert.deepEqual(loadSession(storage),{lang:'te',state});
 map.set(STORAGE_KEY,'{bad');assert.deepEqual(loadSession(storage),{lang:'en',state:initial()});
 assert.equal(isSessionValid({lang:'sat',state}),false);assert.equal(isSessionValid({lang:'en',state:{...state,index:99}}),false);
 assert.equal(saveSession(undefined,'en',state),false);
});
test('keyless HTTP server serves main page and all browser modules',async t=>{
 const server=createServer();await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 t.after(()=>new Promise(r=>server.close(r)));
 const base=`http://127.0.0.1:${server.address().port}`;
 const page=await fetch(base);assert.equal(page.status,200);assert.match(await page.text(),/SevaSathi/);
 const assets=['app.mjs','core/flow.mjs','core/numbers.mjs','core/session.mjs','locales/registry.mjs','locales/packs.mjs','locales/ui.mjs','services/pension.mjs','voice/browser.mjs','style.css'];
 for(const asset of assets){const r=await fetch(`${base}/${asset}`);assert.equal(r.status,200,asset);assert.ok((await r.text()).length);}
 const health=await fetch(base+'/health');assert.equal((await health.json()).apiKeysRequired,false);
 assert.equal((await fetch(base+'/.env.example')).status,404);assert.equal((await fetch(base,{method:'POST'})).status,405);
});
test('Docker contract: port, health check and no env-file dependency',async()=>{
 const compose=await readFile(new URL('../docker-compose.yml',import.meta.url),'utf8');
 assert.match(compose,/3000:3000/);assert.match(compose,/healthcheck:/);assert.doesNotMatch(compose,/env_file:/);
});
