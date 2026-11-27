import {spawn,spawnSync} from 'node:child_process';
import path from 'node:path';
import {enabledLanguages} from '../public/locales/registry.mjs';

// Detect installed voices, never assume that a locale exists on this machine.
// No shell is used; text is passed as UTF-8 on stdin, not as a command argument.
export function discoverLocalTTS(env=process.env){
 const candidates=env.LOCAL_TTS_BIN?[env.LOCAL_TTS_BIN]:['espeak-ng','espeak',...(process.platform==='win32'?[path.join(env.ProgramFiles||'C:\\Program Files','eSpeak NG','espeak-ng.exe')]:[])];
 for(const bin of candidates){
  const probe=spawnSync(bin,['--voices'],{encoding:'utf8',timeout:3000,windowsHide:true});
  if(probe.status!==0||!probe.stdout)continue;
  const available=new Set(probe.stdout.split(/\r?\n/).map(line=>line.trim().split(/\s+/)).filter(parts=>/^\d+$/.test(parts[0])).map(parts=>parts[1].toLowerCase()));
  const voices=Object.fromEntries(enabledLanguages().filter(l=>available.has(l.id)).map(l=>[l.id,l.id]));
  if(Object.keys(voices).length)return {bin,voices};
 }
 return {bin:null,voices:{}};
}
export function localCapabilities(engine){return {languages:Object.keys(engine.voices),provider:'local-espeak'};}
function err(status,message){return Object.assign(new Error(message),{status});}
export async function synthesizeLocal(engine,input){
 const {lang,text,rate}=input||{};
 if(typeof lang!=='string'||!Object.hasOwn(engine.voices,lang)||!engine.bin)throw err(503,'Local speech voice unavailable');
 if(typeof text!=='string'||!text.trim()||text.length>2000||text.includes('\0'))throw err(400,'Invalid speech text');
 const speed=Math.round(175*Math.max(.6,Math.min(1.2,Number(rate)||.92)));
 return new Promise((resolve,reject)=>{
  const child=spawn(engine.bin,['-v',engine.voices[lang],'-b','1','-s',String(speed),'--stdout','--stdin'],{windowsHide:true,stdio:['pipe','pipe','ignore']});
  let chunks=[],size=0,settled=false;
  const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);if(error){child.kill();reject(error);}else resolve(value);};
  const timer=setTimeout(()=>finish(err(504,'Local speech timed out')),8000);
  child.on('error',()=>finish(err(503,'Local speech engine unavailable')));
  child.stdin.on('error',()=>{});
  child.stdout.on('data',chunk=>{size+=chunk.length;if(size>8000000)finish(err(413,'Speech output too large'));else chunks.push(chunk);});
  child.on('close',code=>{
   if(settled)return;
   const b=Buffer.concat(chunks);if(code!==0||b.length<46||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,16)!=='WAVEfmt '||b.toString('ascii',36,40)!=='data')return finish(err(502,'Invalid speech output'));
   // eSpeak streams a placeholder RIFF length; repair both lengths for browser playback.
   b.writeUInt32LE(b.length-8,4);b.writeUInt32LE(b.length-44,40);
   finish(null,{audio:b.toString('base64')});
  });
  child.stdin.end(text,'utf8');
 });
}
