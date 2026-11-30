import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={window:{},setInterval,clearInterval,setTimeout,clearTimeout,Date};
vm.runInNewContext(readFileSync(new URL('./public/language.js',import.meta.url),'utf8'),context);
vm.runInNewContext(readFileSync(new URL('./public/speech-session.js',import.meta.url),'utf8'),context);
const {SpeechSessionController}=context.window.BKL_SPEECH;
class FakeRecognition{constructor(){FakeRecognition.latest=this;this.starts=0;this.stops=0}start(){this.starts++;this.onstart?.()}stop(){this.stops++;this.onend?.()}}
function setup(mode='tx'){const input={value:''},events=[],original={value:''};const controller=new SpeechSessionController({Recognition:FakeRecognition,getLanguage:()=>mode==='en'?'en-IN':'ta-IN',getMode:()=>mode,getTarget:()=>input,onOriginal:(id,text)=>original.value=text,onStatus:s=>events.push(s.status),maxRestarts:2});return{controller,input,events,original}}
function event(text,index=0,final=true,confidence=.9){return{resultIndex:index,results:Object.assign([{0:{transcript:text,confidence},isFinal:final}],{length:1})}}

test('speech controller appends finalized segments and preserves the draft across pause and resume',()=>{
 const {controller,input}=setup();controller.start('raw');controller.result(event('Pike service panna'));assert.equal(input.value,'Bike service panna');controller.pause();assert.equal(input.value,'Bike service panna');controller.resume();controller.result({resultIndex:0,results:Object.assign([{0:{transcript:'Pike service panna'},isFinal:true},{0:{transcript:'2500 rupees'},isFinal:true}],{length:2})});assert.equal(input.value,'Bike service panna 2500 rupees');controller.done();assert.equal(input.value,'Bike service panna 2500 rupees');
});
test('speech controller preserves interim speech, manual edits, and avoids duplicated final segments',()=>{
 const {controller,input}=setup();controller.start('raw');controller.result(event('Phone display',0,false));assert.equal(input.value,'Phone display');controller.result(event('Phone display replacement',0,true));assert.equal(input.value,'Phone display replacement');input.value='Edited phone display replacement';controller.result({resultIndex:1,results:Object.assign([{0:{transcript:'Phone display replacement'},isFinal:true},{0:{transcript:'for 1500'},isFinal:true}],{length:2})});assert.equal(input.value,'Edited phone display replacement for 1500');controller.done();
});
test('unexpected browser end uses bounded restart and keeps finalized text',async()=>{
 const {controller,input,events}=setup();controller.start('raw');controller.result(event('Bike service'));const before=input.value;FakeRecognition.latest.onend();await new Promise(r=>setTimeout(r,300));assert.equal(input.value,before);assert.ok(FakeRecognition.latest.starts>=2);assert.ok(events.includes('reconnecting'));controller.done();
});
test('permission failure disables restart and unsupported browser remains usable with text',()=>{
 const {controller,input,events}=setup();controller.start('raw');controller.error({error:'not-allowed'});assert.equal(controller.intent,false);assert.ok(events.includes('permission-denied'));controller.done();const noMic=new SpeechSessionController({getLanguage:()=>'',getTarget:()=>input,onStatus:s=>events.push(s.status)});assert.equal(noMic.start('raw'),false);assert.ok(events.includes('unsupported'));
});
test('explicit clear only clears after the UI confirms; controller preserves manual text on stop',()=>{
 const {controller,input}=setup();input.value='Existing corrected text';controller.start('raw');controller.done();assert.equal(input.value,'Existing corrected text');controller.clear('raw');assert.equal(input.value,'');
});
test('new draft reset drops prior session state without carrying transcript into a new recording',()=>{
 const {controller,input}=setup();controller.start('raw');controller.result(event('Bike service'));controller.pause();controller.reset();input.value='';controller.start('raw');controller.result(event('Mobile display'));assert.equal(input.value,'Mobile display');controller.done();
});
test('corrected Tanglish stays editable while original recognition text remains separately available',()=>{
 const {controller,input,original}=setup();controller.start('raw');controller.result(event('Pike charvice panna'));assert.equal(input.value,'Bike Service panna');assert.equal(original.value,'Pike charvice panna');controller.done();
});
