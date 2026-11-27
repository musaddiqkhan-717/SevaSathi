import { initial } from './flow.mjs';
import { getLanguage } from '../locales/registry.mjs';
import { FIELDS,DISTRICTS } from '../services/pension.mjs';
export const STORAGE_KEY='sevasathi-demo-v2';
const stages=['intent','question','confirm','review','done'];
function validField(k,v){
 if(k==='age')return Number.isInteger(v)&&v>=1&&v<=120;
 if(k==='bpl')return [true,false,'unknown'].includes(v);
 if(k==='pension')return typeof v==='boolean';
 if(k==='state')return ['Telangana','Other'].includes(v);
 if(k==='district')return DISTRICTS.includes(v);
 return false;
}
export function isSessionValid(saved){
 const s=saved?.state;
 if(!getLanguage(saved?.lang)?.packReady||!s||!stages.includes(s.stage)||!s.record||Array.isArray(s.record)||typeof s.record!=='object')return false;
 if(Object.keys(s.record).length>FIELDS.length)return false;
 if(s.stage==='intent'&&(Object.keys(s.record).length!==0||s.index!==0))return false;
 if(s.stage!=='done'&&s.reference!==null)return false;
 if(!Object.entries(s.record).every(([k,v])=>FIELDS.includes(k)&&validField(k,v)))return false;
 if(['question','confirm'].includes(s.stage)&&(!Number.isInteger(s.index)||s.index<0||s.index>=FIELDS.length))return false;
 if(s.stage==='confirm'&&(!s.pending||s.pending.field!==FIELDS[s.index]||!validField(s.pending.field,s.pending.value)))return false;
 if(s.stage!=='confirm'&&s.pending!==null)return false;
 if(['review','done'].includes(s.stage)&&!FIELDS.every(k=>Object.hasOwn(s.record,k)))return false;
 if(s.stage==='done'&&(typeof s.reference!=='string'||!/^SS-[A-Z0-9]+$/.test(s.reference)))return false;
 return true;
}
export function loadSession(storage){
 try{storage.removeItem?.('sevasathi-demo-v1');const saved=JSON.parse(storage.getItem(STORAGE_KEY)||'null');if(isSessionValid(saved))return saved;}catch{}
 return {lang:'en',state:initial()};
}
export function saveSession(storage,lang,state){
 try{storage.setItem(STORAGE_KEY,JSON.stringify({lang,state}));return true;}catch{return false;}
}
