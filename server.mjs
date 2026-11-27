import {neuralConfig,neuralCapabilities,synthesizeNeural} from './server/neural-tts.mjs';
import {discoverLocalTTS,localCapabilities,synthesizeLocal} from './server/local-tts.mjs';
import {configFrom,publicCapabilities,infer,readJSON} from './server/bhashini.mjs';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(fileURLToPath(new URL('./public/', import.meta.url)));
const types = { '.html':'text/html', '.css':'text/css', '.mjs':'text/javascript', '.svg':'image/svg+xml', '.json':'application/json' };
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'microphone=(self)','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
export function createServer(config=configFrom(),fetcher=fetch,localEngine=discoverLocalTTS(),neural=neuralConfig()){
 let localActive=0, neuralActive=0, neuralCount=0, neuralWindow=Date.now();
 let windowStart=Date.now(),requests=0,active=0;
 const server=http.createServer({requestTimeout:25000,headersTimeout:10000,maxHeaderSize:8192},async (req,res) => {
  const send=(status,body,type='text/plain')=>{
   res.writeHead(status,{...headers,'Content-Type':type+'; charset=utf-8'});
   res.end(req.method==='HEAD'?undefined:body);
  };
  let route;try{route=new URL(req.url,'http://localhost').pathname;}catch{return send(400,'Invalid URL');}
  if(route==='/api/voice/neural-capabilities'&&req.method==='GET')return send(200,JSON.stringify(neuralCapabilities(neural)),'application/json');
  if(route==='/api/voice/neural-tts'&&req.method==='POST'){
   const json=(status,data)=>send(status,JSON.stringify(data),'application/json');
   if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`&&req.headers.origin!==`https://${req.headers.host}`)return json(403,{error:'Origin not allowed'});
   if(!neural.key)return json(503,{error:'Neural provider not configured'});
   if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return json(415,{error:'JSON required'});
   if(Number(req.headers['content-length'])>16000)return json(413,{error:'Payload too large'});
   if(Date.now()-neuralWindow>60000){neuralWindow=Date.now();neuralCount=0;}
   if(neuralActive>=2||++neuralCount>20)return json(429,{error:'Neural speech busy'});
   neuralActive++;try{return json(200,await synthesizeNeural(neural,await readJSON(req,16000),fetcher));}catch(e){if(!res.destroyed)return json(e.status||502,{error:'Neural speech unavailable'});}finally{neuralActive--;}
  }
  if(route==='/api/voice/local-capabilities' &&req.method==='GET')return send(200,JSON.stringify(localCapabilities(localEngine)),'application/json');
  if(route==='/api/voice/local-tts'&&req.method==='POST'){
   const json=(status,data)=>send(status,JSON.stringify(data),'application/json');
   if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`&&req.headers.origin!==`https://${req.headers.host}`)return json(403,{error:'Origin not allowed'});
   if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return json(415,{error:'JSON required'});
   if(Number(req.headers['content-length'])>16000)return json(413,{error:'Payload too large'});
   if(localActive>=2)return json(429,{error:'Local speech busy'});
   localActive++;try{return json(200,await synthesizeLocal(localEngine,await readJSON(req,16000)));}catch(e){if(!res.destroyed)return json(e.status||502,{error:'Local speech unavailable'});}finally{localActive--;}
  }
  if(req.url==='/api/voice/capabilities'&&req.method==='GET')return send(200,JSON.stringify(publicCapabilities(config)),'application/json');
  if(req.method==='POST'&&['/api/voice/asr','/api/voice/tts'].includes(req.url)){
   const json=(status,data)=>send(status,JSON.stringify(data),'application/json');
   // Same-origin browser calls only; no cross-origin credentials. Global demo quota guard.
   if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`&&req.headers.origin!==`https://${req.headers.host}`)return json(403,{error:'Origin not allowed'});
   if(!config.key)return json(503,{error:'Voice provider not configured'});
   if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return json(415,{error:'JSON required'});
   if(Number(req.headers['content-length'])>1000000)return json(413,{error:'Payload too large'});
   if(active>=2)return json(429,{error:'Voice service busy'});
   if(Date.now()-windowStart>60000){windowStart=Date.now();requests=0;}
   if(++requests>40)return json(429,{error:'Voice request limit reached'});
   active++;try{return json(200,await infer(config,req.url.split('/').pop(),await readJSON(req),fetcher));}catch(e){if(!res.destroyed)return json(e.status||502,{error:'Voice request failed; retry or use browser voice'});}finally{active--;}
  }
  if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return send(405,'Method not allowed');}
  try {
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   if(pathname==='/health')return send(200,JSON.stringify({status:'ok',app:'sevasathi',voiceProvider:'browser',apiKeysRequired:false}),'application/json');
   const file=path.resolve(root,pathname==='/'?'index.html':pathname.slice(1));
   if(!file.startsWith(root+path.sep)||!Object.hasOwn(types,path.extname(file)))return send(404,'Not found');
   return send(200,await readFile(file),types[path.extname(file)]);
  }catch{return send(404,'Not found');}
 });
 server.maxRequestsPerSocket=100;return server;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||3000);
 createServer().listen(port,'0.0.0.0',()=>console.log('SevaSathi ready on port '+port));
}
