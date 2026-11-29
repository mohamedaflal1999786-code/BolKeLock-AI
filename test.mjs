import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';

const dir=mkdtempSync(tmpdir()+'/bkl-');
const port=3187,base=`http://127.0.0.1:${port}`;
const p=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),DATA_DIR:dir},stdio:'ignore'});
let pool;
try{
 let ready=false;for(let i=0;i<60;i++){try{await fetch(base+'/healthz');ready=true;break}catch{await delay(250)}}assert.ok(ready,'server starts and health endpoint responds');
 const health=await (await fetch(base+'/healthz')).json();assert.equal(health.ok,true);assert.equal(health.storage,process.env.DATABASE_URL?'postgres':'local-json');
 async function call(path='',key='',data){const r=await fetch(base+'/api/agreements'+path,{method:data?'POST':'GET',headers:{Authorization:key?`Bearer ${key}`:'Bearer invalid','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});const ct=r.headers.get('content-type')||'';return [r,ct.includes('application/json')?await r.json():await r.arrayBuffer()]}
 const payload={raw:'Bike service 2500 rupees, naalaikku delivery',service:'Motorcycle repair',price:'2500',date:'2026-11-30',question:'Ask before extra parts charges?'};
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
 let [,locked]=await call(path+'/approve',k,{version:3});assert.ok(locked.lockedAt);assert.match(locked.hash,/^[a-f0-9]{64}$/);
 const verify=await fetch(`${base}/api/verify/${a.id}?hash=${locked.hash}`);assert.equal(verify.status,200);const verifyHtml=await verify.text();assert.match(verifyHtml,/Receipt verified/);assert.doesNotMatch(verifyHtml,/2500|Motorcycle repair|No parts/,'public verifier does not disclose agreement terms');
 const badVerify=await fetch(`${base}/api/verify/${a.id}?hash=${'0'.repeat(64)}`);assert.equal(badVerify.status,404);
 let [pdfRes,pdf]=await call(path+'/receipt',c);assert.equal(pdfRes.status,200);assert.equal(new TextDecoder().decode(pdf.slice(0,5)),'%PDF-','bilingual PDF created');
 assert.equal((await call(path+'/reply',k,{version:3,reply:'Changed',term:'Changed'}))[0].status,409,'locked agreement immutable');
 // Concurrent writes use PostgreSQL revision compare-and-swap when DATABASE_URL is set.
 const [,b]=await call('','',payload);const bpath='/'+b.id;
 const races=await Promise.all([1,2].map(n=>call(bpath+'/reply',b.providerKey,{version:1,reply:`reply ${n}`,term:`condition ${n}`})));
 assert.deepEqual(races.map(x=>x[0].status).sort(),[200,409]);
 if(process.env.DATABASE_URL){const {Pool}=await import('pg');pool=new Pool({connectionString:process.env.DATABASE_URL});const row=await pool.query('SELECT revision, document FROM agreements WHERE id=$1',[a.id]);assert.equal(row.rowCount,1);assert.ok(Number(row.rows[0].revision)>=5);assert.equal(row.rows[0].document.lockedAt,locked.lockedAt);const other=await pool.query('SELECT count(*)::int AS n FROM agreements WHERE id=$1',[b.id]);assert.equal(other.rows[0].n,1);}
 console.log(`PASS: ${health.storage} persistence, validation, role isolation, QR PNG, version conflicts, approval reset, mutual lock, immutable agreement, privacy-preserving hash verification, PDF receipt${process.env.DATABASE_URL?', PostgreSQL row persistence and concurrent update':''}`);
}catch(e){console.error(e);process.exitCode=1}finally{p.kill('SIGTERM');await pool?.end();rmSync(dir,{recursive:true,force:true})}
