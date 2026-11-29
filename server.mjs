import http from 'node:http';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {Pool} from 'pg';
import QRCode from 'qrcode';
import PDFDocument from 'pdfkit';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=path.dirname(fileURLToPath(import.meta.url));
const pool=process.env.DATABASE_URL?new Pool({connectionString:process.env.DATABASE_URL,max:Number(process.env.PG_POOL_MAX||5),connectionTimeoutMillis:8000,idleTimeoutMillis:30000}):null;
if(process.env.VERCEL&&!pool)throw new Error('DATABASE_URL is required in Vercel');
const dir=process.env.DATA_DIR||path.join(root,'data');
const file=path.join(dir,'agreements.json');
let local={};
if(!pool){mkdirSync(dir,{recursive:true});try{local=JSON.parse(readFileSync(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}}
const token=()=>randomBytes(32).toString('hex');
const digest=x=>createHash('sha256').update(x).digest('hex');
const safeEqual=(a,b)=>{try{return timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'))}catch{return false}};
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
function field(b,k,max=4000){if(typeof b[k]!=='string'||!b[k].trim()||b[k].length>max)fail('Invalid '+k);return b[k].trim()}
async function body(req){let s='';for await(const c of req){s+=c;if(s.length>30000)fail('Request too large',413)}try{return JSON.parse(s||'{}')}catch{fail('Invalid JSON')}}
function publicView(a){const {customerTokenHash,providerTokenHash,expires,_revision,...v}=a;return v}
function diskSave(){writeFileSync(file+'.tmp',JSON.stringify(local),{mode:0o600});renameSync(file+'.tmp',file)}
function documentOf(a){const {_revision,...doc}=a;return doc}
async function readAgreement(id){if(pool){const r=await pool.query('SELECT document, revision FROM agreements WHERE id=$1',[id]);if(!r.rowCount)return null;return {...r.rows[0].document,_revision:Number(r.rows[0].revision)}}const v=local[id];return v?structuredClone(v):null}
async function insertAgreement(a){if(pool){await pool.query('INSERT INTO agreements(id,document,revision) VALUES($1,$2::jsonb,1)',[a.id,JSON.stringify(documentOf(a))]);a._revision=1}else{a._revision=1;local[a.id]=structuredClone(a);diskSave()}}
async function updateAgreement(a,expected){if(pool){const r=await pool.query('UPDATE agreements SET document=$2::jsonb, revision=revision+1, updated_at=now() WHERE id=$1 AND revision=$3 RETURNING revision',[a.id,JSON.stringify(documentOf(a)),expected]);if(!r.rowCount)fail('Agreement changed. Refresh and review.',409);a._revision=Number(r.rows[0].revision)}else{if(!local[a.id]||local[a.id]._revision!==expected)fail('Agreement changed. Refresh and review.',409);a._revision=expected+1;local[a.id]=structuredClone(a);diskSave()}}
function receiptPayload(a){return {id:a.id,version:a.version,raw:a.raw,service:a.service,price:a.price,date:a.date,question:a.question,reply:a.reply,term:a.term,customerAt:a.customerAt,providerAt:a.providerAt,lockedAt:a.lockedAt,rawOriginal:a.rawOriginal,categoryId:a.categoryId,category:a.category,language:a.language,details:a.details}}
function roleFor(a,req){const k=(req.headers.authorization||'').replace(/^Bearer /,'');if(!/^[a-f0-9]{64}$/.test(k))return null;const h=digest(k);if(safeEqual(h,a.customerTokenHash))return 'customer';if(safeEqual(h,a.providerTokenHash))return 'provider';return null}
function send(res,v,status=200){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'});res.end(JSON.stringify(v))}
function renderPdf(a,res){const doc=new PDFDocument({size:'A4',margin:48,info:{Title:'BolKeLock AI Trust Receipt',Author:'BolKeLock AI'}});res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="BolKeLock-${a.id}.pdf"`,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'});doc.pipe(res);doc.registerFont('Tamil',path.join(root,'assets/NotoSansTamil-Regular.ttf'));doc.registerFont('TamilBold',path.join(root,'assets/NotoSansTamil-Bold.ttf'));doc.font('Helvetica-Bold').fontSize(22).fillColor('#20211f').text('BolKeLock AI — Trust Receipt');doc.font('TamilBold').fontSize(14).text('ஒப்புதல் ரசீது', {continued:false});doc.moveDown(.5);doc.font('Helvetica').fontSize(10).fillColor('#666').text(`Reference ${a.id}  ·  Version ${a.version}`);doc.moveDown();
 const row=(en,ta,val)=>{doc.font('Helvetica-Bold').fontSize(10).fillColor('#555').text(`${en} / `,{continued:true});doc.font('TamilBold').text(ta,{continued:false});doc.moveDown(.2);doc.font('Helvetica').fontSize(12).fillColor('#20211f').text(String(val||'—'),{width:490});doc.moveDown(.65)};
 row('Service','சேவை',a.service);row('Original request','வாடிக்கையாளர் கோரிக்கை',a.raw);row('Agreed service cost (INR)','ஒப்புக்கொண்ட தொகை (ரூபாய்)',a.price?`₹${a.price}`:'Unresolved');row('Completion date','நிறைவு தேதி',a.date||'Unresolved');row('Clarification','தெளிவுபடுத்தல்',a.reply);row('Final condition','இறுதி நிபந்தனை',a.term);if(a.category)row('Category','வகை',a.category);for(const [k,v] of Object.entries(a.details||{}))row(k,'கூடுதல் விவரம்',v);row('Confirmed by both participants','இருவரும் உறுதிப்படுத்திய நேரம்',new Date(a.lockedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}));doc.font('Helvetica-Bold').fontSize(9).text('SHA-256 content hash');doc.font('Courier').fontSize(8).text(a.hash,{width:490});doc.moveDown();doc.font('Helvetica').fontSize(8).fillColor('#666').text('This receipt records agreement terms and confirmation through private links. It does not independently verify identity, legal enforceability, or dispute outcomes.');doc.end()}

export async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');
 try{
  const u=new URL(req.url,'http://localhost');
  if((u.pathname==='/healthz'||u.pathname==='/api/healthz')&&req.method==='GET'){if(pool)await pool.query('SELECT 1');return send(res,{ok:true,storage:pool?'postgres':'local-json'})}
  if(u.pathname==='/'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(readFileSync(path.join(root,'public/index.html')))}
  if(['/services.js','/language.js'].includes(u.pathname)&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'public, max-age=300'});return res.end(readFileSync(path.join(root,'public',u.pathname.slice(1))))}
  if(u.pathname==='/api/agreements'&&req.method==='POST'){
   const b=await body(req),customerKey=token(),providerKey=token();
   const price=typeof b.price==='string'?b.price.trim():'';const date=typeof b.date==='string'?b.date.trim():'';const language=['ta','tx','en'].includes(b.language)?b.language:'en';
   const details={};if(b.details!==undefined){if(!b.details||typeof b.details!=='object'||Array.isArray(b.details)||Object.keys(b.details).length>16)fail('Invalid agreement details');for(const [k,v] of Object.entries(b.details)){if(!/^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/.test(k)||typeof v!=='string'||v.length>2000)fail('Invalid agreement details');if(v.trim())details[k]=v.trim()}}
   const a={id:randomBytes(12).toString('hex'),raw:field(b,'raw'),rawOriginal:typeof b.rawOriginal==='string'?b.rawOriginal.slice(0,4000):undefined,service:field(b,'service',200),price,date,question:field(b,'question'),categoryId:typeof b.categoryId==='string'?b.categoryId.slice(0,80):undefined,category:typeof b.category==='string'?b.category.slice(0,120):undefined,language,details,reply:'',term:'',version:1,customer:false,provider:false,customerAt:null,providerAt:null,customerTokenHash:digest(customerKey),providerTokenHash:digest(providerKey),expires:Date.now()+86400000,createdAt:new Date().toISOString()};
   if(a.price&&!/^\d+(\.\d{1,2})?$/.test(a.price))fail('Invalid price');if(a.date&&(!/^\d{4}-\d{2}-\d{2}$/.test(a.date)||!Number.isFinite(Date.parse(a.date))))fail('Invalid date');
   await insertAgreement(a);return send(res,{...publicView(a),customerKey,providerKey},201)
  }
  const verify=u.pathname.match(/^\/api\/verify\/([a-f0-9]{24})$/);
  if(verify&&req.method==='GET'){
   const a=await readAgreement(verify[1]),given=u.searchParams.get('hash')||'';
   const valid=!!(a&&a.lockedAt&&a.hash&&/^[a-f0-9]{64}$/.test(given)&&safeEqual(a.hash,given)&&safeEqual(digest(JSON.stringify(receiptPayload(a))),a.hash));
   const details=a?.lockedAt?{reference:a.id,version:a.version,confirmedAt:a.lockedAt,hash:valid?a.hash:undefined}:{};
   const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll("'",'&#39;');
   res.writeHead(valid?200:404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   return res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt verification · BolKeLock</title><body style="font:16px system-ui;background:#f7f7f4;color:#20211f;max-width:680px;margin:10vh auto;padding:24px"><main style="background:white;border:1px solid #ddd;border-radius:20px;padding:28px"><h1>${valid?'Receipt verified':'Receipt not verified'}</h1><p>${valid?'This content hash matches the stored, mutually confirmed receipt.':'The receipt could not be verified. Check the link and hash.'}</p>${valid?`<p>Reference: ${esc(details.reference)} · Version ${esc(details.version)}</p><p>Confirmed: ${esc(details.confirmedAt)}</p><code style="overflow-wrap:anywhere">${esc(details.hash)}</code>`:''}<p style="color:#666">This verifies content integrity only. It does not verify participant identity or legal status.</p></main></body></html>`)
  }
  const m=u.pathname.match(/^\/api\/agreements\/([a-f0-9]{24})(?:\/(reply|approve|qr|receipt))?$/);
  if(!m)fail('Not found',404);
  const a=await readAgreement(m[1]);if(!a)fail('Not found',404);
  const role=roleFor(a,req);if(!role)fail('Invalid invitation',403);
  if(Date.now()>a.expires&&!a.lockedAt)fail('Invitation expired',410);
  if(req.method==='GET'&&!m[2])return send(res,{...publicView(a),role});
  if(m[2]==='qr'&&req.method==='POST'){
   if(role!=='customer')fail('Customer only',403);const b=await body(req),link=field(b,'invitation',1200);const target=new URL(link);const own=new URL(req.url,`${req.headers['x-forwarded-proto']||'http'}://${req.headers.host||'localhost'}`);
   if(target.origin!==own.origin||target.hash!==`#${a.id}.${target.hash.slice(1).split('.').at(-1)}`||!new RegExp(`^#${a.id}\\.[a-f0-9]{64}$`).test(target.hash))fail('Invalid invitation URL');
   return send(res,{dataUrl:await QRCode.toDataURL(link,{errorCorrectionLevel:'M',margin:2,width:320,color:{dark:'#20211f',light:'#ffffff'}})})
  }
  if(m[2]==='receipt'&&req.method==='GET'){if(!a.lockedAt)fail('Agreement is not locked',409);return renderPdf(a,res)}
  if(req.method!=='POST')fail('Not found',404);
  const b=await body(req);if(a.lockedAt)fail('Agreement locked',409);if(b.version!==a.version)fail('Agreement changed. Refresh and review.',409);
  const expected=a._revision;
  if(m[2]==='reply'){
   if(role!=='provider')fail('Provider only',403);const reply=field(b,'reply'),term=field(b,'term');Object.assign(a,{reply,term,language:['ta','tx','en'].includes(b.language)?b.language:a.language,version:a.version+1,customer:false,provider:false,customerAt:null,providerAt:null,lockedAt:null,hash:null})
  }else if(m[2]==='approve'){
   if(!a.term)fail('Clarification required');a[role]=true;a[role+'At']=new Date().toISOString();
   if(a.customer&&a.provider){a.lockedAt=new Date().toISOString();a.hash=digest(JSON.stringify(receiptPayload(a)))}
  }else fail('Not found',404);
  await updateAgreement(a,expected);return send(res,{...publicView(a),role})
 }catch(e){if(res.headersSent){res.destroy();return}return send(res,{error:e.status?e.message:'Server error'},e.status||500)}
}
export default handler;
const server=http.createServer(handler);
if(!process.env.VERCEL)server.listen(process.env.PORT||3000,'0.0.0.0');
