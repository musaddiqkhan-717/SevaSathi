import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,officialSources,preparationNotes,FIELDS,SCHEME} from '../public/services/pension.mjs';
import {initial,parseField} from '../public/core/flow.mjs';
import {interpret,conflictingAlternatives} from '../public/core/intelligence.mjs';
import {enabledLanguages,getPack} from '../public/locales/registry.mjs';
import {isSessionValid} from '../public/core/session.mjs';
const record={age:65,state:'Telangana',district:'Warangal',bpl:true,pension:false};
const start=()=>['pension','65','yes','Telangana','yes','Warangal','yes'].reduce((s,i)=>interpret(s,i,'en').next,initial());
test('source-backed basic national criteria: age boundary and explicit BPL',()=>{
 assert.equal(SCHEME.minAge,60);assert.equal(evaluate({...record,age:60}),'eligible');assert.equal(evaluate({...record,age:59}),'ineligible');assert.equal(evaluate({...record,bpl:false}),'ineligible');assert.equal(evaluate({...record,bpl:'unknown'}),'verify');assert.equal(evaluate({...record,pension:true}),'verify');assert.equal(evaluate({...record,bpl:null}),'incomplete');
});
test('income no longer collected or used to infer BPL',()=>{
 assert.deepEqual(FIELDS,['age','state','district','bpl','pension']);assert.equal(evaluate({...record,income:10000000}),'eligible');assert.equal(evaluate({...record,bpl:false,income:0}),'ineligible');assert.equal(parseField('bpl','60000'),null);assert.equal(parseField('bpl','yes but not sure'),null);
});
test('all 19 packs accept localized BPL unknown and confirmation',()=>{
 for(const {id} of enabledLanguages()){
  const p=getPack(id);let s=start();s=interpret(s,p.unknown,id).next;assert.equal(s.stage,'confirm',id);assert.equal(s.pending.value,'unknown',id);s=interpret(s,p.yes,id).next;assert.equal(s.record.bpl,'unknown',id);assert.ok(isSessionValid({lang:id,state:s}),id);s=interpret(s,p.no,id).next;s=interpret(s,p.yes,id).next;assert.equal(s.stage,'review',id);assert.equal(evaluate(s.record),'verify',id);assert.ok(p.verify.includes('BPL'),id);assert.ok(p.questions[3].includes('BPL'),id);
 }
});
test('BPL corrections require confirmation and update screening',()=>{
 let s=['yes','yes','no','yes'].reduce((s,i)=>interpret(s,i,'en').next,start());assert.equal(evaluate(s.record),'eligible');const proposed=interpret(s,'change BPL to no','en').next;assert.equal(proposed.pending.value,false);assert.equal(proposed.record.bpl,true);assert.equal(evaluate(interpret(proposed,'no','en').next.record),'eligible');assert.equal(evaluate(interpret(proposed,'yes','en').next.record),'ineligible');
});
test('ambiguous alternative BPL transcripts are rejected',()=>{
 assert.equal(conflictingAlternatives(start(),'en',[{transcript:'yes',confidence:.9},{transcript:'not sure',confidence:.8}]),true);
});
test('official references and non-Telangana handoff',()=>{
 assert.equal(officialSources(record).length,4);assert.equal(officialSources({...record,state:'Other'}).length,1);assert.match(preparationNotes(record).join(' '),/no Aasara eligibility decision/);assert.match(preparationNotes({...record,state:'Other'}).join(' '),/local pension office/);assert.match(preparationNotes({...record,age:57}).join(' '),/Other schemes may still apply/);
});
test('legacy record cannot be reused as a confirmed BPL answer',()=>{
 const s={stage:'review',record:{age:65,state:'Telangana',district:'Warangal',income:60000,pension:false},pending:null,index:-1,reference:null};assert.equal(isSessionValid({lang:'en',state:s}),false);
});
