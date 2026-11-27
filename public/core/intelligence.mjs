// Transcript-level intelligence only: no claim of acoustic or LLM reasoning.
import {FIELDS, transition, parseField} from './flow.mjs';
import {normalize,hasInvalidGrouping,asciiDigits} from './numbers.mjs';
import {L} from '../locales/packs.mjs';
import {localizedInput,examples} from '../locales/input.mjs';

const editWords={te:['మార్చు','మార్చండి','సరిచేయండి','marchu','marchandi'],hi:['बदलें','बदलो','बदलना','बदल','सुधारें','badlo'],ta:['மாற்று','மாற்றுங்கள்'],kn:['ಬದಲಿಸಿ','ತಿದ್ದಿ'],ml:['മാറ്റുക','തിരുത്തുക'],mr:['बदला','दुरुस्त करा'],bn:['বদলান','পরিবর্তন করুন'],gu:['બદલો','સુધારો'],pa:['ਬਦਲੋ','ਸੋਧੋ'],or:['ବଦଳାନ୍ତୁ','ସଂଶୋଧନ କରନ୍ତୁ'],as:['সলনি কৰক'],ur:['بدلیں','تبدیل کریں'],ne:['बदल्नुहोस्','सच्याउनुहोस्'],doi:['बदलो'],mai:['बदलू'],kok:['बदलात'],sa:['परिवर्तयतु'],sd:['بدلايو']};
const extraLabels={te:[['వయసు','vayasu'],['రాష్ట్రం'],['జిల్లా'],['ఆదాయం','aadayam'],['పింఛను','పింఛన్']],hi:[['उम्र','umar'],['राज्य'],['जिला','ज़िला'],['आय','आमदनी','aay'],['पेंशन']],ta:[['வயது'],[],[],['வருமானம்'],['ஓய்வூதியம்']],kn:[[],[],[],['ಆದಾಯ'],['ಪಿಂಚಣಿ']],ml:[[],[],[],['വരുമാനം'],['പെൻഷൻ']],mr:[[],[],[],['उत्पन्न'],['पेन्शन']],bn:[[],[],[],['আয়'],['পেনশন']],gu:[[],[],[],['આવક'],['પેન્શન']],pa:[[],[],[],['ਆਮਦਨ'],['ਪੈਨਸ਼ਨ']],or:[[],[],[],['ଆୟ'],['ପେନସନ']],as:[[],[],[],['আয়'],['পেঞ্চন']],ur:[[],[],[],['آمدنی'],['پنشن']],ne:[[],[],[],['आम्दानी'],['पेन्सन']]};
// Match longer field labels before shorter aliases; remove only a single field.
function localizedCorrection(text,lang,stage){
 if(!['question','confirm','review'].includes(stage))return null;
 const p=L[lang];if(!p)return null;
 const edit=(editWords[lang]||[]).sort((a,b)=>b.length-a.length).find(w=>text.includes(w));
 if(!edit)return null;
 const hits=FIELDS.map((f,i)=>({f,alias:[normalize(p.fields[i]),...(f==='bpl'?[]:(extraLabels[lang]?.[i]||[])),f].sort((a,b)=>b.length-a.length).find(w=>text.includes(w))})).filter(x=>x.alias);
 if(hits.length!==1)return '';
 const {f,alias}=hits[0];
 const raw=text.replace(edit,'').replace(alias,'').replace(/^(?:my|to|is|as)\s+/i,'').trim();
 const mapped=localizedInput(raw,lang,'question',f);
 // If a value is present but not recognized, the state machine asks the field again.
 return `change ${f}${raw?' '+mapped:''}`;
}
// Keep unexpected personal identifiers out of the local transcript and draft.
// Speech providers may already have processed the audio; this is not a DLP guarantee.
export function unsafeInput(input){
 if(typeof input!=='string'||input.length>300)return true;
 const s=asciiDigits(input);
 return /(?:\d[\s-]*){10,}/u.test(s)||/\b(?:otp|aadhaar|aadhar|account number|ifsc|password|pin code)\b.{0,40}\d/iu.test(s);
}
export function interpret(state,input,lang){
 if(unsafeInput(input))return {next:structuredClone(state),event:'retry'};
 const text=normalize(input),field=state.stage==='question'?FIELDS[state.index]:null;
 if(hasInvalidGrouping(input))return {next:structuredClone(state),event:'retry'};
 const correction=localizedCorrection(text,lang,state.stage);
 if(correction!==null)return correction?transition(state,correction):{next:structuredClone(state),event:'retry'};
 return transition(state,localizedInput(input,lang,state.stage,field));
}
// Recognition alternatives are useful only when they imply different valid values.
// Unknown confidence is not treated as proof of recognition accuracy.
export function conflictingAlternatives(state,lang,alternatives){
 if(!['question','confirm','review'].includes(state.stage)||alternatives.length<2)return false;
 const field=state.stage==='question'?FIELDS[state.index]:null;
 const values=alternatives.slice(0,3).filter((a,i)=>i===0||a.confidence===0||!Number.isFinite(a.confidence)||a.confidence>=Math.max(.35,(alternatives[0].confidence||0)-.25))
  .map(a=>{
   if(unsafeInput(a.transcript))return null;
   const text=localizedInput(a.transcript,lang,state.stage,field);
   if(state.stage==='question')return parseField(field,text);
   // A conflicting "no" must not be ignored during final review.
   return parseField('pension',text);
  }).filter(v=>v!==null);
 return new Set(values).size>1;
}
export function locationLabel(value,lang){
 const e=examples[lang];return e&&value==='Telangana'?e[0]:e&&value==='Warangal'?e[1]:null;
}
