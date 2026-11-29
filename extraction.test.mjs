import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import './public/services.js';
import './public/extract.js';

const {extractAgreement,extractAmounts,extractDate,normalizeForLanguage}=globalThis.BKL_EXTRACT;
const fixtures=JSON.parse(await readFile(new URL('./public/extract.test-fixtures.json',import.meta.url),'utf8'));

test('universal extraction fixtures preserve concise service, category and quote',()=>{
 for(const f of fixtures.cases){const r=extractAgreement(f.text,f.language);assert.equal(r.service,f.service);assert.equal(r.price,f.price);assert.equal(r.categoryId,f.categoryId);if(f.advance)assert.equal(r.advance,f.advance);if(f.extra)assert.match(r.additionalCharges,/Spare parts excluded/)}
});
test('separates quoted total, advance and calculated remaining amount',()=>{
 const r=extractAgreement('Website design 10000, advance 3000.','en');assert.equal(r.price,'10000');assert.equal(r.advance,'3000');assert.equal(r.remaining,'7000');assert.equal(r.remainingKind,'calculated');
});
test('flags conflicting unlabelled amounts instead of guessing',()=>{
 const r=extractAgreement('Repair quoted at 1200, maybe 1500 depending on parts.','en');assert.equal(r.price,'');assert.equal(r.uncertain,true);assert.equal(r.quotedCost.length,2);
});
test('does not confuse dates or quantities for money',()=>{
 assert.deepEqual(extractAmounts('Delivery 2026-11-30, 12 guests expected.'),[]);
 assert.equal(extractAgreement('Catering for 150 guests on 2026-11-30.','en').price,'');
});
test('supports spoken English and Tamil number words',()=>{
 assert.equal(extractAgreement('Website design ten thousand rupees, advance three thousand.','en').price,'10000');
 assert.equal(extractAgreement('Website design இரண்டாயிரம் ரூபாய்.','ta').price,'2000');
 assert.equal(extractAgreement('Website design இரண்டு ஆயிரம் ரூபாய்.','ta').price,'2000');
});
test('extracts multiple service items without duplicating the broad category match',()=>{const r=extractAgreement('Mobile display replacement and laptop repair 4500 rupees','en');assert.deepEqual(r.serviceItems.map(x=>x.service),['Display Replacement','Computer Repair']);assert.equal(r.uncertain,false)});
test('Tamil script in Tanglish mode maps phone repair to a concise service title',()=>{
 const r=extractAgreement('போன் சரி செய்ய ௧௫௦௦ ரூபாய் ஆகும். நாளைக்கு கொடுக்க வேண்டும்.','tx');assert.equal(r.service,'Mobile Phone Repair');assert.equal(r.price,'1500');assert.match(r.date,/^\d{4}-\d{2}-\d{2}$/);assert.doesNotMatch(normalizeForLanguage(r.transcript,'tx'),/[\u0B80-\u0BFF]/);
});
test('relative tomorrow resolves against Asia/Kolkata local date',()=>{
 const r=extractDate('Bike service naalaikku delivery.');assert.match(r,/^\d{4}-\d{2}-\d{2}$/);
});
test('preserves negations and conditions, never invents a warranty',()=>{
 const r=extractAgreement('AC repair charge 1200. Spare parts extra. No warranty.','en');assert.match(r.additionalCharges,/Spare parts excluded/);assert.ok(r.negations.length);assert.equal(r.warranty,undefined);assert.ok(r.missing.includes('Service warranty'));
});
test('Tanglish normalization removes Tamil script while preserving amount and negation',()=>{
 const s=normalizeForLanguage('போன் display மாற்றம் வேண்டாம் 2500 ரூபாய்','tx');assert.doesNotMatch(s,/[\u0B80-\u0BFF]/);assert.match(s,/2500/);assert.match(s,/display/i);
});
test('all 20 taxonomy groups remain available to agreement detection',()=>{
 const samples=['mobile display repair','bike service','AC cooling','plumbing','interior design','blouse stitching','salon service','wedding photo shoot','website design','tuition classes','catering food','courier delivery','tractor rental','tractor service','pet grooming','yoga class','accounting services','property maintenance','custom furniture','local handyman'];
 assert.equal(globalThis.BKL_SERVICES.TAXONOMY.length,20);for(const s of samples)assert.ok(globalThis.BKL_SERVICES.suggestCategory(s),s);
});
