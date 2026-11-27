import {FIELDS,DISTRICTS,evaluate} from '../services/pension.mjs';
import {normalize} from './numbers.mjs';
export {FIELDS,DISTRICTS,evaluate,normalize};
const aliases = {
  Warangal:/warangal|వరంగల్|వారంగల్|वारंगल|वरंगल/i,
  Hanamkonda:/hanamkonda|hanumakonda|హనుమకొండ|हनमकोंडा|हनुमाकोंडा/i,
  Hyderabad:/hyderabad|హైదరాబాద్|हैदराबाद/i,
  Karimnagar:/karimnagar|కరీంనగర్|करीमनगर/i,
  Khammam:/khammam|ఖమ్మం|खम्मम/i,
  Nizamabad:/nizamabad|నిజామాబాద్|निजामाबाद/i,
  Nalgonda:/nalgonda|నల్గొండ|नलगोंडा/i,
  Other:/\bother\b|ఇతర|अन्य/i
};
const words = {zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
const regional = {'అరవై ఐదు':65,'అరవై':60,'డెబ్బై':70,'యాభై':50,'అరవై వేలు':60000,'యాభై వేలు':50000,'పది వేలు':10000,'లక్ష':100000,'पैंसठ':65,'पैसठ':65,'साठ':60,'सत्तर':70,'पचास':50,'साठ हजार':60000,'पचास हजार':50000,'एक लाख':100000};
// Accept one number expression only; alternatives, ranges, negative values and
// unknown number fragments must be clarified, never silently merged.
export function numberFrom(input) {
  const raw=String(input).normalize('NFC');
  // A comma between digits must be a valid Indian or international grouping.
  for(const m of raw.matchAll(/[\p{Nd}]+(?:,[\p{Nd}]+)+/gu)){
    const groups=m[0].split(',');if(groups.at(-1).length!==3||groups[0].length>3||groups.slice(1,-1).some(g=>g.length!==2&&g.length!==3))return null;
  }
  const s=normalize(input).replace(/[.!?]$/u,'').trim();
  if(/(?:\bor\b|\bto\b|\bminus\b|\bnegative\b|\bnot\b|\d\s*[-–/]\s*\d|^[-−]|[-−]\s*\d|లేదా|या)/u.test(s))return null;
  const matches=[...s.matchAll(/\d+(?:\.\d+)?/g)];
  if(matches.length>1)return null;
  if(matches.length===1){
    const n=Number(matches[0][0]);
    // Reject a second, spelled-out number alongside digits.
    if(s.split(/[^a-z]+/).some(w=>Object.hasOwn(words,w)))return null;
    return n * (/\blakhs?\b|లక్ష|लाख/.test(s)?100000:/\bthousands?\b|వేలు|हजार|हज़ार/.test(s)?1000:1);
  }
  const regionalText=s.replace(/^(?:నా వయస్సు|నా వయసు|मेरी उम्र|मेरा सालाना आय|मेरी सालाना आय)\s*/u,'').replace(/\s*(?:సంవత్సరాలు|ఏళ్లు|रुपये|साल|रुपए)$/u,'').trim();
  if(Object.hasOwn(regional,regionalText))return regional[regionalText];
  const tokens=s.replace(/-/g,' ').replace(/^(?:i am|i'm|my age is|my (?:annual |household )?income is|our (?:annual |household )?income is|naa (?:annual )?income|naaku age|naa age|meri age|meri umar|mera income|meri income|mera saalana income)\s+/,'').replace(/\s+(?:years? old|years?|rupees?|per year|annually|saal hai|saal|hai)$/,'').replace(/\s+rupees?$/,'').split(/\s+/);
  let total=0,group=0,last='start',lastScale=Infinity,found=false;
  for(const w of tokens){
    if(w==='and'&&['hundred','scale'].includes(last)){last='and';continue;}
    if(Object.hasOwn(words,w)){
      const n=words[w];
      if(!['start','hundred','scale','and'].includes(last)&&!(last==='tens'&&n>0&&n<10))return null;
      group+=n;found=true;last=n>=20&&n%10===0?'tens':n>0&&n<10?'unit':'number';
    }else if(w==='hundred'&&last==='unit'&&group<10){group*=100;last='hundred';}
    else if(['thousand','lakh','lakhs','crore','crores'].includes(w)&&group>0&&last!=='and'){
      const scale=w==='thousand'?1000:w.startsWith('lakh')?100000:10000000;
      if(scale>=lastScale)return null;total+=group*scale;group=0;last='scale';lastScale=scale;
    }else return null;
  }
  return found&&last!=='and'?total+group:null;
}
export function yesNo(input){
  const s=normalize(input);
  const no=/\b(no|not|nope|nahi|nahin|ledu|kaadu)\b|లేదు|కాదు|नहीं|नही/.test(s);
  const yes=/\b(yes|yeah|correct|confirm|okay|ok|haan|ha|avunu|undi|sahi)\b|అవును|ఉంది|సరే|हाँ|हां|सही/.test(s);
  return yes===no?null:yes;
}
export function parseField(field,input){
  const s=normalize(input);
  if(field==='age'||field==='income'){
    // Income is annual, not monthly: reject ambiguous units.
    if(field==='income'&&/monthly|per month|నెలకు|महीने|मासिक/.test(s)) return null;
    const n=numberFrom(input);
    return Number.isInteger(n)&&n>=(field==='age'?1:0)&&n<=(field==='age'?120:100000000)?n:null;
  }
  if(field==='state') {
    const tel=/telangana|తెలంగాణ|तेलंगाना|तेलंगणा/.test(s),other=/andhra|arunachal|assam|bihar|chhattisgarh|goa|gujarat|haryana|himachal|jharkhand|karnataka|kerala|madhya pradesh|maharashtra|manipur|meghalaya|mizoram|nagaland|odisha|orissa|punjab|rajasthan|sikkim|tamil|tripura|uttar pradesh|uttarakhand|west bengal|delhi|jammu|kashmir|ladakh|chandigarh|puducherry|andaman|lakshadweep|dadra|daman|other|ఆంధ్ర|ఇతర|अन्य|आंध्र|महाराष्ट्र|कर्नाटक/.test(s);
    if(tel===other||/\bnot\b|\bor\b|లేదా|या/.test(s))return null;return tel?'Telangana':'Other';
  }
  if(field==='district'){
    const hits=Object.keys(aliases).filter(k=>aliases[k].test(s));
    return hits.length===1?hits[0]:null;
  }
  if(field==='bpl'){
    const text=s.replace(/[.!?।؟]+$/u,'').trim();
    if(/^(unknown|not sure|i don.t know|don.t know|తెలియదు|पता नहीं)$/u.test(text))return 'unknown';
    return confirmYesNo(text);
  }
  if(field==='pension') return confirmYesNo(s) ?? (/^(ఉంది|లేదు|मिलती है|नहीं मिलती)$/u.test(s)?yesNo(s):null);
  return null;
}
function confirmYesNo(s){
 // Do not save an application merely because a longer sentence contains 'yes'.
 const text=normalize(s).replace(/[.!?।؟]+$/u,'').trim();
 if(/^(yes(?: correct| please)?|yeah|correct|confirm|okay|ok|haan|ha|avunu|sahi|అవును|సరే|हाँ|हां|सही)$/u.test(text))return true;
 if(/^(no(?: thanks)?|not correct|nope|nahi|nahin|ledu|kaadu|లేదు|కాదు|नहीं|नही)$/u.test(text))return false;
 return null;
}
export function initial(){return {stage:'intent',index:0,record:{},pending:null,reference:null};}
const fieldPatterns={age:/\bage\b|వయసు|వయస్సు|उम्र/,state:/\bstate\b|రాష్ట్ర|राज्य/,district:/\bdistrict\b|జిల్లా|जिला/,bpl:/\bbpl\b|దారిద్య్ర రేఖ|దారిద్ర్య రేఖ|गरीबी रेखा/,pension:/\bpension\b|పెన్షన్|పింఛన్|पेंशन/};
const editPattern=/\b(change|edit|update|correct|actually|make)\b|మార్చ|సరిచేయ|बदल|सुधार/;
function nextQuestion(next){
 next.pending=null;next.index=FIELDS.findIndex(k=>next.record[k]===undefined);
 next.stage=next.index===-1?'review':'question';return {next,event:next.stage};
}
export function transition(state,input){
  const next=structuredClone(state), s=normalize(input);
  if(next.stage==='intent'){
    if(!/\b(?:no|not|don't|dont|never)\b|వద్దు|नहीं/.test(s)&&/pension|pensionu|పెన్షన్|పింఛన్|పించన్|పింఛను|पेंशन|वृद्धावस्था/.test(s)){next.stage='question';return {next,event:'question'};}
    return {next,event:'retry'};
  }
  // Corrections are transactional: keep the old confirmed value until a new
  // value is confirmed. Rejection of a correction restores the previous flow.
  if(['question','confirm','review'].includes(next.stage)&&editPattern.test(s)){
    const hits=FIELDS.filter(k=>fieldPatterns[k].test(s));
    if(hits.length!==1&& !/^(?:(?:yes|not)\s+)?correct$/.test(s))return {next,event:'retry'};
    if(hits.length===1){
    const field=hits[0], index=FIELDS.indexOf(field);
    if(next.stage!=='review'&&!Object.hasOwn(next.record,field)&&index!==next.index)return {next,event:'retry'};
    const raw=String(input).normalize('NFC').toLowerCase().replace(editPattern,'').replace(fieldPatterns[field],'').replace(/^(?:\s*(?:my|the|to|is|as|please|कि)\b)+/,'').trim();
    const value=raw?parseField(field,raw):null;
    next.index=index;next.pending=null;next.stage='question';
    if(value!==null){next.pending={field,value};next.stage='confirm';return {next,event:'confirm'};}
    return {next,event:'question'};
    }
  }
  if(next.stage==='question'){
    const field=FIELDS[next.index], value=parseField(field,input);
    if(value===null)return {next,event:'retry'};
    next.pending={field,value};next.stage='confirm';return {next,event:'confirm'};
  }
  if(next.stage==='confirm'){
    const yn=confirmYesNo(s);
    if(yn===null)return {next,event:'retry'};
    if(yn)next.record[next.pending.field]=next.pending.value;
    return nextQuestion(next);
  }
  if(next.stage==='review'){
    if(confirmYesNo(s)===true){next.stage='done';next.reference='SS-'+Date.now().toString(36).toUpperCase();return {next,event:'done'};}
    return {next,event:'retry'};
  }
  return {next,event:'done'};
}
