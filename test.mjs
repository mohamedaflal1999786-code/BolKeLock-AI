import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readdirSync,readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import zxing from '@zxing/library';
const {RGBLuminanceSource,BinaryBitmap,HybridBinarizer,QRCodeReader}=zxing;
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';

const dir=mkdtempSync(tmpdir()+'/bkl-');
const port=3187,base=`http://127.0.0.1:${port}`;
const p=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),DATA_DIR:dir},stdio:'inherit'});
let pool;
try{
 let ready=false;for(let i=0;i<60;i++){try{await fetch(base+'/healthz');ready=true;break}catch{await delay(250)}}assert.ok(ready,'server starts and health endpoint responds');
 const health=await (await fetch(base+'/healthz')).json();assert.equal(health.ok,true);assert.equal(health.storage,process.env.DATABASE_URL?'postgres':'local-json');
 async function call(path='',key='',data){const r=await fetch(base+'/api/agreements'+path,{method:data?'POST':'GET',headers:{Authorization:key?`Bearer ${key}`:'Bearer invalid','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});const ct=r.headers.get('content-type')||'';return [r,ct.includes('application/json')?await r.json():await r.arrayBuffer()]}
const payload={raw:'Bike service 2500 rupees, naalaikku delivery',rawOriginal:'Bike service 2500 rupees, naalaikku delivery',service:'Bike Servicing',price:'2500',date:'2026-11-30',question:'Ask before extra parts charges?',language:'en',categoryId:'automobile',category:'Vehicle Repair',extraction:{service:'Bike Servicing',categoryId:'automobile',price:'2500',quotedCost:[2500],priceKind:'quoted',advance:'',remaining:'',remainingKind:'',date:'2026-11-30',duration:'',materials:'',additionalCharges:'',missing:['Spare parts approval'],uncertain:false,negations:[],keywords:['Bike servicing','₹2,500'],language:'en'}};
 assert.equal((await call('', '',{...payload,price:'-1'}))[0].status,400,'invalid input rejected');
 let [r,a]=await call('','',payload);assert.equal(r.status,201);assert.equal(a.customerKey.length,64);assert.equal(a.providerKey.length,64);
 const optional=await call('','',{raw:'Website creation; review deliverables',rawOriginal:'Website creation; deliverables review',service:'Website development',price:'',date:'',question:'Can we confirm scope?',categoryId:'digital',category:'Digital & Freelance Services',language:'tx',details:{scope:'Landing page',extra:'None agreed'}});assert.equal(optional[0].status,201,'price and completion date remain optional');assert.equal(optional[1].language,'tx');assert.equal(optional[1].details.scope,'Landing page');
 const path='/'+a.id,c=a.customerKey,k=a.providerKey;
 assert.equal((await call(path,'wrong'))[0].status,403,'wrong token rejected');
 assert.equal((await call(path+'/reply',c,{version:1,reply:'Yes',term:'Ask first'}))[0].status,403,'customer cannot act as mechanic');
 const invite=`${base}/#${a.id}.${k}`;
 let [qrRes,qr]=await call(path+'/qr',c,{invitation:invite});assert.equal(qrRes.status,200);assert.match(qr.dataUrl,/^data:image\/png;base64,/,'real QR image generated');
 assert.equal((await call(path+'/reply',k,{version:1,reply:'Yes, I will ask first',term:'No parts without prior approval'}))[0].status,200);
 assert.equal((await call(path+'/approve',c,{version:1}))[0].status,409,'stale version blocked');
 let [,v]=await call(path+'/approve',c,{version:2});assert.equal(v.customer,true);assert.equal(v.provider,false);
 [,v]=await call(path+'/reply',k,{version:2,reply:'Confirmed',term:'No parts without prior approval; ask customer first'});assert.equal(v.customer,false);assert.equal(v.provider,false,'term edit invalidates approvals');
 [,v]=await call(path+'/approve',c,{version:3});assert.equal(v.customer,true);
 let [,locked]=await call(path+'/approve',k,{version:3});assert.ok(locked.lockedAt);assert.match(locked.hash,/^[a-f0-9]{64}$/);assert.equal(locked.extraction.service,'Bike Servicing');
 const [verifyQrRes,verifyQr]=await call(path+'/verify-qr',c);assert.equal(verifyQrRes.status,200);assert.match(verifyQr.url,/\/api\/verify\/[a-f0-9]{24}$/);assert.doesNotMatch(verifyQr.url,new RegExp(k));assert.match(verifyQr.dataUrl,/^data:image\/png;base64,/,'final receipt uses a real verification QR');
 const verify=await fetch(`${base}/api/verify/${a.id}?hash=${locked.hash}`);assert.equal(verify.status,200);const verifyHtml=await verify.text();assert.match(verifyHtml,/Receipt verified/);assert.doesNotMatch(verifyHtml,/2500|Motorcycle repair|No parts/,'public verifier does not disclose agreement terms');
 const badVerify=await fetch(`${base}/api/verify/${a.id}?hash=${'0'.repeat(64)}`);assert.equal(badVerify.status,404);
 let [pdfRes,pdf]=await call(path+'/receipt',c);assert.equal(pdfRes.status,200);assert.equal(new TextDecoder().decode(pdf.slice(0,5)),'%PDF-','bilingual PDF created');
 const pdfPath=`${dir}/receipt-qr.pdf`,imagePrefix=`${dir}/receipt-qr-image`;writeFileSync(pdfPath,Buffer.from(pdf));execFileSync('pdfimages',['-png',pdfPath,imagePrefix]);let decodedQr='';for(const name of readdirSync(dir).filter(n=>n.startsWith('receipt-qr-image')&&n.endsWith('.png'))){try{const image=PNG.sync.read(readFileSync(`${dir}/${name}`)),gray=new Uint8ClampedArray(image.width*image.height);for(let i=0;i<gray.length;i++){const j=i*4;gray[i]=(image.data[j]*299+image.data[j+1]*587+image.data[j+2]*114)/1000}decodedQr=new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(gray,image.width,image.height)))).getText();if(decodedQr)break}catch{}}assert.equal(decodedQr,verifyQr.url,'QR decoded from the generated PDF opens the read-only verification route');
 if(process.env.BKL_ARTIFACTS_DIR){mkdirSync(process.env.BKL_ARTIFACTS_DIR,{recursive:true});writeFileSync(`${process.env.BKL_ARTIFACTS_DIR}/trust-receipt-en.pdf`,Buffer.from(pdf))}
 assert.equal((await call(path+'/reply',k,{version:3,reply:'Changed',term:'Changed'}))[0].status,409,'locked agreement immutable');
 // Concurrent writes use PostgreSQL revision compare-and-swap when DATABASE_URL is set.
 const [,b]=await call('','',payload);const bpath='/'+b.id;
 const races=await Promise.all([1,2].map(n=>call(bpath+'/reply',b.providerKey,{version:1,reply:`reply ${n}`,term:`condition ${n}`})));
 assert.deepEqual(races.map(x=>x[0].status).sort(),[200,409]);
 for(const sample of [
  {language:'ta',raw:'மொபைல் திரை மாற்றம் 1500 ரூபாய்',rawOriginal:'மொபைல் திரை மாற்றம் 1500 ரூபாய்',service:'திரை மாற்றுதல்',categoryId:'electronics',category:'Mobile & Electronics',price:'1500'},
  {language:'tx',raw:'Mobile display change 1500 roobai',rawOriginal:'மொபைல் display change 1500 ரூபாய்',service:'Display Replacement',categoryId:'electronics',category:'Mobile & Electronics',price:'1500'}
 ]){let [,x]=await call('','',{...sample,date:'',question:'Replacement parts and warranty details?',details:{scope:'Display replacement'},extraction:{service:sample.service,categoryId:sample.categoryId,price:sample.price,quotedCost:[1500],priceKind:'quoted',advance:'',remaining:'',remainingKind:'',date:'',duration:'',materials:'',additionalCharges:'',missing:['Replacement part type','Repair warranty'],uncertain:false,negations:[],keywords:['Display replacement','₹1,500'],language:sample.language}});const sp='/'+x.id,customerKey=x.customerKey,providerKey=x.providerKey;[,x]=await call(sp+'/reply',providerKey,{version:1,reply:sample.language==='ta'?'உதிரி பாகங்கள் அசல்':'Original display part',term:sample.language==='ta'?'அசல் திரை மாற்றம் ₹1500':'Original display replacement ₹1500',language:sample.language});[,x]=await call(sp+'/approve',customerKey,{version:2});[,x]=await call(sp+'/approve',providerKey,{version:2});assert.ok(x.lockedAt);const [rr,pdfBytes]=await call(sp+'/receipt',customerKey);assert.equal(rr.status,200);assert.equal(new TextDecoder().decode(pdfBytes.slice(0,5)),'%PDF-');const samplePath=`${dir}/receipt-${sample.language}.pdf`;writeFileSync(samplePath,Buffer.from(pdfBytes));const textFile=execFileSync('pdftotext',[samplePath,'-']).toString();if(sample.language==='tx')assert.doesNotMatch(textFile,/[\u0B80-\u0BFF]/,'Tanglish PDF remains Latin script');if(sample.language==='ta')assert.match(textFile,/[\u0B80-\u0BFF]/,'Tamil PDF contains selectable Tamil text');if(process.env.BKL_ARTIFACTS_DIR)writeFileSync(`${process.env.BKL_ARTIFACTS_DIR}/trust-receipt-${sample.language}.pdf`,Buffer.from(pdfBytes))}
 let [,long]=await call('','',{raw:'Website project requirements',service:'Website Development',categoryId:'digital',category:'Digital & Freelance',price:'10000',question:'Confirm project scope?',language:'en'});const longPath='/'+long.id,ck=long.customerKey,pk=long.providerKey;[,long]=await call(longPath+'/reply',pk,{version:1,reply:'The project scope is documented.',term:'Long project scope: '+('responsive implementation, reviewed milestones and written change approval. '.repeat(36))});[,long]=await call(longPath+'/approve',ck,{version:2});[,long]=await call(longPath+'/approve',pk,{version:2});const [longRes,longPdf]=await call(longPath+'/receipt',ck);assert.equal(longRes.status,200);const longFile=`${dir}/long-receipt.pdf`;writeFileSync(longFile,Buffer.from(longPdf));const pages=Number(execFileSync('pdfinfo',[longFile]).toString().match(/Pages:\s+(\d+)/)?.[1]);assert.ok(pages>1,'long receipts paginate across readable pages');
 if(process.env.DATABASE_URL){const {Pool}=await import('pg');pool=new Pool({connectionString:process.env.DATABASE_URL});const row=await pool.query('SELECT revision, document FROM agreements WHERE id=$1',[a.id]);assert.equal(row.rowCount,1);assert.ok(Number(row.rows[0].revision)>=5);assert.equal(row.rows[0].document.lockedAt,locked.lockedAt);const other=await pool.query('SELECT count(*)::int AS n FROM agreements WHERE id=$1',[b.id]);assert.equal(other.rows[0].n,1);}
 console.log(`PASS: ${health.storage} persistence, validation, role isolation, invitation QR, PDF-embedded verification QR decode, version conflicts, approval reset, mutual lock, immutable agreement, privacy-preserving hash verification, PDF receipt${process.env.DATABASE_URL?', PostgreSQL row persistence and concurrent update':''}`);
}catch(e){console.error(e);process.exitCode=1}finally{p.kill('SIGTERM');await pool?.end();rmSync(dir,{recursive:true,force:true})}
