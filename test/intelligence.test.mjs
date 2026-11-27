import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,transition,numberFrom,parseField} from '../public/core/flow.mjs';
import {interpret,conflictingAlternatives,locationLabel} from '../public/core/intelligence.mjs';
import {localizedInput} from '../public/locales/input.mjs';
import {isSessionValid} from '../public/core/session.mjs';
const run=(inputs,lang='en',start=initial())=>inputs.reduce((s,i)=>interpret(s,i,lang).next,start);
const review=()=>run(['pension','65','yes','Telangana','yes','Warangal','yes','yes','yes','no','yes']);
test('English compound numbers, Indian scales and natural answer wrappers',()=>{
 for(const [s,n] of [['I am seventy-two years old',72],['my annual income is one lakh twenty thousand rupees',120000],['one crore five lakh',10500000],['one hundred and five',105],['1.5 lakh',150000]])assert.equal(numberFrom(s),n,s);
});
test('ambiguous or contradictory numbers must not be added together',()=>{
 for(const s of ['sixty or fifty','65 or 55','sixty fifty','65 fifty','65-70','minus 65','-65','65 55','not 65','65,55'])assert.equal(numberFrom(s),null,s);
});
test('annual-income unit and multiple state ambiguity guarded',()=>{
 assert.equal(parseField('income','5000 per month'),null);assert.equal(parseField('state','Telangana or Karnataka'),null);
});
test('direct voice correction preserves prior value until explicitly confirmed',()=>{
 const s=review(),p=interpret(s,'change my age to 66','en').next;
 assert.equal(p.stage,'confirm');assert.equal(p.record.age,65);assert.deepEqual(p.pending,{field:'age',value:66});assert.equal(isSessionValid({lang:'en',state:p}),true);
 const rejected=interpret(p,'no','en').next;assert.equal(rejected.stage,'review');assert.equal(rejected.record.age,65);
 const accepted=interpret(p,'yes','en').next;assert.equal(accepted.record.age,66);assert.equal(accepted.stage,'review');
});
test('correction during another question resumes next missing field',()=>{
 const s=run(['pension','65','yes','Telangana','yes']);assert.equal(s.index,2);
 const p=run(['change age to 67','yes'],'en',s);assert.equal(p.index,2);assert.equal(p.record.age,67);assert.equal(p.stage,'question');
});
test('native corrections in Telugu, Hindi, Tamil, Bengali and Urdu',()=>{
 for(const [lang,input] of [['te','వయస్సు మార్చు 66'],['hi','उम्र बदलें 66'],['ta','வயது மாற்றுங்கள் 66'],['bn','বয়স বদলান 66'],['ur','عمر بدلیں 66']]){
  const p=interpret(review(),input,lang).next;assert.equal(p.stage,'confirm',lang);assert.equal(p.pending.value,66);assert.equal(p.record.age,65);
 }
});
test('language switch retains confirmed and pending values',()=>{
 const s=run(['pension','65']);const p=interpret(s,'ஆம்','ta').next;assert.equal(p.record.age,65);assert.equal(p.index,1);
});
test('native round numbers and selected natural phrases',()=>{
 for(const [lang,input,n] of [['ta','என் வயது எழுபது',70],['bn','আমার বয়স সত্তর',70],['kn','ಎಪ್ಪತ್ತು ಸಾವಿರ',70000],['ur','ستر ہزار',70000],['mai','सत्तर',70],['sd','ستر هزار',70000]])assert.equal(localizedInput(input,lang,'question',n>120?'income':'age'),String(n),lang);
});
test('speech alternatives with conflicting plausible values are rejected',()=>{
 const s=transition(initial(),'pension').next;
 assert.equal(conflictingAlternatives(s,'en',[{transcript:'65',confidence:.9},{transcript:'55',confidence:.75}]),true);
 assert.equal(conflictingAlternatives(s,'en',[{transcript:'65',confidence:.9},{transcript:'sixty-five',confidence:.8}]),false);
 assert.equal(conflictingAlternatives(s,'en',[{transcript:'65',confidence:.9},{transcript:'55',confidence:.1}]),false);
});
test('localized place names available for spoken confirmations',()=>{
 assert.equal(locationLabel('Warangal','ta'),'வாரங்கல்');assert.equal(locationLabel('Telangana','sd'),'تلنگانا');assert.equal(locationLabel('Hyderabad','ta'),null);
});
test('confirmation requires an affirmative answer rather than incidental yes',()=>{
 const s=review();assert.equal(interpret(s,'yes but wait','en').next.stage,'review');assert.equal(interpret(s,'yes, correct','en').next.stage,'done');
});
test('selected Telugu-English and Hindi-English mixed number phrases',()=>{
 assert.equal(numberFrom('Naa income sixty thousand per year'),60000);
 assert.equal(numberFrom('Meri age sixty-five hai'),65);
});
test('malformed number groups never silently become a localized digit value',()=>{
 const s=run(['pension','65','yes','Telangana','yes','Warangal','yes']);
 for(const lang of ['ta','en','sd'])assert.equal(interpret(s,'65,55',lang).event,'retry');
});
