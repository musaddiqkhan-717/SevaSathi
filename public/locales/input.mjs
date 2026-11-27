import {normalize,hasInvalidGrouping} from '../core/numbers.mjs';
import {L} from './packs.mjs';
// Localized fixtures: Telangana, Warangal, pension request, 65, 60000, scale words.
// Use exact confirmations to avoid confusing similar affirmative and negative words.
export const examples={
 ta:['தெலங்கானா','வாரங்கல்','ஓய்வூதியம்','அறுபத்தைந்து','அறுபது ஆயிரம்','ஆயிரம்','லட்சம்','மாதம்'],
 kn:['ತೆಲಂಗಾಣ','ವಾರಂಗಲ್','ಪಿಂಚಣಿ','ಅರವತ್ತೈದು','ಅರವತ್ತು ಸಾವಿರ','ಸಾವಿರ','ಲಕ್ಷ','ತಿಂಗಳು'],
 ml:['തെലങ്കാന','വാറങ്കൽ','പെൻഷൻ','അറുപത്തിയഞ്ച്','അറുപതിനായിരം','ആയിരം','ലക്ഷം','മാസം'],
 mr:['तेलंगणा','वारंगल','पेन्शन','पासष्ट','साठ हजार','हजार','लाख','महिना'],
 bn:['তেলেঙ্গানা','ওয়ারাঙ্গল','ভাতা','পঁয়ষট্টি','ষাট হাজার','হাজার','লক্ষ','মাস'],
 gu:['તેલંગાણા','વારંગલ','પેન્શન','પાંસઠ','સાઠ હજાર','હજાર','લાખ','મહિનો'],
 pa:['ਤੇਲੰਗਾਨਾ','ਵਾਰੰਗਲ','ਪੈਨਸ਼ਨ','ਪੈਂਹਠ','ਸੱਠ ਹਜ਼ਾਰ','ਹਜ਼ਾਰ','ਲੱਖ','ਮਹੀਨਾ'],
 or:['ତେଲେଙ୍ଗାନା','ୱାରଙ୍ଗଲ','ଭତ୍ତା','ପଞ୍ଚଷଠି','ଷାଠି ହଜାର','ହଜାର','ଲକ୍ଷ','ମାସ'],
 as:['তেলেংগানা','ৱাৰাংগল','পেঞ্চন','পঁয়ষষ্ঠি','ষাঠি হাজাৰ','হাজাৰ','লাখ','মাহ'],
 ur:['تلنگانہ','وارنگل','پنشن','پینسٹھ','ساٹھ ہزار','ہزار','لاکھ','ماہ'],
 ne:['तेलंगाना','वारंगल','पेन्सन','पैँसट्ठी','साठी हजार','हजार','लाख','महिना'],
 doi:['तेलंगाना','वारंगल','पेंशन','पैंसठ','सट्ठ हजार','हजार','लक्ख','महीना'],
 mai:['तेलंगाना','वारंगल','पेन्शन','पैंसठ','साठ हजार','हजार','लाख','महीना'],
 kok:['तेलंगाणा','वारंगल','पेन्शन','पासष्ट','साठ हजार','हजार','लाख','म्हयनो'],
 sa:['तेलङ्गाणा','वरङ्गल','निवृत्तिवेतन','पञ्चषष्टिः','षष्टिसहस्रम्','सहस्र','लक्ष','मास'],
 sd:['تلنگانا','وارنگل','پينشن','پنجهٺ','سٺ هزار','هزار','لک','مهينو']
};
// Bounded spoken-number vocabulary; unsupported forms require clarification.
const roundWords={
 ta:['அறுபது','எழுபது','எண்பது','ஐம்பது'],kn:['ಅರವತ್ತು','ಎಪ್ಪತ್ತು','ಎಂಬತ್ತು','ಐವತ್ತು'],ml:['അറുപത്','എഴുപത്','എൺപത്','അമ്പത്'],mr:['साठ','सत्तर','ऐंशी','पन्नास'],bn:['ষাট','সত্তর','আশি','পঞ্চাশ'],gu:['સાઠ','સિત્તેર','એંસી','પચાસ'],pa:['ਸੱਠ','ਸੱਤਰ','ਅੱਸੀ','ਪੰਜਾਹ'],or:['ଷାଠି','ସତୁରି','ଅଶୀ','ପଚାଶ'],as:['ষাঠি','সত্তৰ','আশী','পঞ্চাশ'],ur:['ساٹھ','ستر','اسی','پچاس'],ne:['साठी','सत्तरी','असी','पचास'],doi:['सट्ठ','सत्तर','अस्सी','पंजाह'],mai:['साठ','सत्तर','अस्सी','पचास'],kok:['साठ','सत्तर','ऐंशी','पन्नास'],sa:['षष्टिः','सप्ततिः','अशीतिः','पञ्चाशत्'],sd:['سٺ','ستر','اسي','پنجاهه']
};
const naturalPrefixes={ta:['எனக்கு வயது','என் வயது','என் வருமானம்'],kn:['ನನ್ನ ವಯಸ್ಸು','ನನ್ನ ಆದಾಯ'],ml:['എന്റെ പ്രായം','എന്റെ വരുമാനം'],mr:['माझे वय','माझे उत्पन्न'],bn:['আমার বয়স','আমার আয়'],gu:['મારી ઉંમર','મારી આવક'],pa:['ਮੇਰੀ ਉਮਰ','ਮੇਰੀ ਆਮਦਨ'],or:['ମୋ ବୟସ','ମୋ ଆୟ'],as:['মোৰ বয়স','মোৰ আয়'],ur:['میری عمر','میری آمدنی'],ne:['मेरो उमेर','मेरो आम्दानी']};
const clean=s=>normalize(s).replace(/[.!?।؟،]+$/u,'').trim();
export function localYesNo(input,lang){
 const p=L[lang];if(!p)return null;const s=clean(input);
 if(s===clean(p.yes))return true;if(s===clean(p.no))return false;return null;
}
export function localizedInput(input,lang,stage,field){
 const s=clean(input),e=examples[lang],p=L[lang];if(!p)return input;
 if(field==='bpl'&&[clean(p.unknown),'unknown','not sure','i don’t know',"i don't know"].includes(s))return 'unknown';
 if(field==='bpl'){const yn=localYesNo(s,lang);if(yn!==null)return yn?'yes':'no';}
 if(!e)return input;
 const [state,district,intent,age,income,thousand,lakh,month]=e;
 if(stage==='intent'){
  // Do not collapse a negated or unrelated sentence into a positive request.
  // The localized welcome prompt explicitly supplies a phrase users can repeat.
  if([clean(intent),clean(p.fields[4])].includes(s))return 'pension';
  const quoted=clean(p.intent);if(s.length>=4&&quoted.includes(s)&&s.includes(intent))return 'pension';
  return input;
 }
 if(stage==='confirm'||stage==='review'||field==='pension'){
  const yn=localYesNo(s,lang);if(yn!==null)return yn?'yes':'no';
 }
 if(field==='state'&&s===state)return 'Telangana';
 if(field==='district'&&s===district)return 'Warangal';
 if(['state','district'].includes(field)&&s===clean(p.other))return 'Other';
 if(field==='age'||field==='income'){
  if(hasInvalidGrouping(input))return 'ambiguous';
  if(field==='income'&&s.includes(month))return 'monthly';
  let value=s;
  for(const prefix of naturalPrefixes[lang]||[])if(value.startsWith(prefix+' ')){value=value.slice(prefix.length).trim();break;}
  if(value===age)return '65';if(value===income)return '60000';
  const vocabulary=roundWords[lang]||[];
  for(const [i,word] of vocabulary.entries()){
   const n=[60,70,80,50][i];
   if(value===word)return String(n);
   if(value===word+' '+thousand)return String(n*1000);
   if(value===word+' '+lakh)return String(n*100000);
  }
  // Digits plus a localized unit; other spoken number words remain unconfirmed.
  if(/^\d+\s*\S*$/u.test(value))return value.replace(thousand,' thousand').replace(lakh,' lakh');
 }
 return input;
}
export function localCommand(input,lang){
 const p=L[lang];if(!p)return null;const s=clean(input);
 for(const k of ['repeat','slow','stop','download'])if(s===clean(p[k]))return k;
 return null;
}
