import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,transition,parseField,evaluate,numberFrom} from '../public/core/flow.mjs';
const run=(s,inputs)=>inputs.reduce((state,input)=>transition(state,input).next,s);
const valid=['I want a pension','65','yes','Telangana','yes','Warangal','yes','yes','yes','no','yes'];
test('complete demo with mixed-language request and final confirmation',()=>{
 const state=run(initial(),['Naaku old-age pension kavali',...valid.slice(1),'yes']);
 assert.equal(state.stage,'done');assert.match(state.reference,/^SS-/);assert.equal(evaluate(state.record),'eligible');
});
test('confirmation rejects a misheard age without storing it',()=>{
 const s=run(initial(),['pension','55','no']);assert.equal(s.stage,'question');assert.equal(s.record.age,undefined);
 assert.equal(run(s,['65','yes']).record.age,65);
});
test('correction recalculates result',()=>{
 const s=run(initial(),valid);assert.equal(s.stage,'review');assert.equal(evaluate(s.record),'eligible');
 const corrected=run(s,['change age','45','yes']);assert.equal(corrected.stage,'review');assert.equal(evaluate(corrected.record),'ineligible');
});
test('regional and numeric variations',()=>{
 assert.equal(numberFrom('౬౫'),65);assert.equal(numberFrom('६००००'),60000);assert.equal(numberFrom('అరవై వేలు'),60000);
 assert.equal(numberFrom('sixty-five'),65);assert.equal(numberFrom('1 lakh'),100000);assert.equal(parseField('district','వరంగల్'),'Warangal');
 assert.equal(parseField('pension','नहीं'),false);assert.equal(parseField('pension','అవును'),true);
});
test('invalid and ambiguous answers do not advance',()=>{
 assert.equal(parseField('age','65 or 55'),null);assert.equal(parseField('age','200'),null);assert.equal(parseField('income','5000 per month'),null);assert.equal(parseField('pension','yes no'),null);
 assert.equal(run(initial(),['pension','unknown']).stage,'question');
});
test('national screening is independent of state; state-specific rules not applied',()=>{
 assert.equal(evaluate({age:65,state:'Other',district:'Other',bpl:true,pension:false}),'eligible');
});
test('Telugu and Hindi intent and confirmation',()=>{
 assert.equal(run(initial(),['నాకు వృద్ధాప్య పింఛను కావాలి','అరవై ఐదు','అవును']).record.age,65);
 assert.equal(run(initial(),['मुझे पेंशन चाहिए','पैंसठ','हाँ']).record.age,65);
});
