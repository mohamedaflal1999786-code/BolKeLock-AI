import http from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
const dir=process.env.DATA_DIR||'./data'; mkdirSync(dir,{recursive:true});
const file=dir+'/agreements.json'; let db={}; try{db=JSON.parse(readFileSync(file))}catch(e){if(e.code!=='ENOENT')throw e}
const token=()=>randomBytes(24).toString('hex');
const hash=x=>createHash('sha256').update(x).digest('hex');
function save(){writeFileSync(file+'.tmp',JSON.stringify(db),{mode:0o600});renameSync(file+'.tmp',file)}
function fail(message,status=400){throw Object.assign(new Error(message),{status})}
function field(b,k,max=4000){if(typeof b[k]!=='string'||!b[k].trim()||b[k].length>max)fail('Invalid '+k);return b[k].trim()}
async function body(req){let s='';for await(const c of req){s+=c;if(s.length>30000)fail('Request too large',413)}try{return JSON.parse(s||'{}')}catch{fail('Invalid JSON')}}
function view(a){const {customerKey,providerKey,expires,...v}=a;return v}
const server=http.createServer(async(req,res)=>{res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');const send=(v,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(v))};try{
const u=new URL(req.url,'http://localhost');if(u.pathname==='/healthz'&&req.method==='GET')return send({ok:true,storage:'local-json'});if(u.pathname==='/'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(readFileSync(new URL('./public/index.html',import.meta.url)))}
if(u.pathname==='/api/agreements'&&req.method==='POST'){const b=await body(req);const a={id:token().slice(0,24),raw:field(b,'raw'),service:field(b,'service',200),price:field(b,'price',30),date:field(b,'date',10),question:field(b,'question'),reply:'',term:'',version:1,customer:false,provider:false,customerKey:token(),providerKey:token(),expires:Date.now()+86400000};if(!/^\d+(\.\d{1,2})?$/.test(a.price)||!/^\d{4}-\d{2}-\d{2}$/.test(a.date)||!Number.isFinite(Date.parse(a.date)))fail('Invalid price or date');db[a.id]=a;save();return send({...view(a),customerKey:a.customerKey,providerKey:a.providerKey},201)}
const m=u.pathname.match(/^\/api\/agreements\/([a-f0-9]{24})(?:\/(reply|approve))?$/);if(!m)fail('Not found',404);const a=db[m[1]];if(!a)fail('Not found',404);const k=req.headers.authorization?.replace(/^Bearer /,'');const role=k===a.customerKey?'customer':k===a.providerKey?'provider':null;if(!role)fail('Invalid invitation',403);if(Date.now()>a.expires&&!a.lockedAt)fail('Invitation expired',410);if(req.method==='GET'&&!m[2])return send({...view(a),role});if(req.method!=='POST')fail('Not found',404);const b=await body(req);if(a.lockedAt)fail('Agreement locked',409);if(b.version!==a.version)fail('Agreement changed. Refresh and review.',409);
if(m[2]==='reply'){if(role!=='provider')fail('Provider only',403);const reply=field(b,'reply'),term=field(b,'term');Object.assign(a,{reply,term,version:a.version+1,customer:false,provider:false,customerAt:null,providerAt:null})}else if(m[2]==='approve'){if(!a.term)fail('Clarification required');a[role]=true;a[role+'At']=new Date().toISOString();if(a.customer&&a.provider){a.lockedAt=new Date().toISOString();a.hash=hash(JSON.stringify(view(a)))}}else fail('Not found',404);save();send({...view(a),role});
}catch(e){send({error:e.status?e.message:'Server error'},e.status||500)}});server.listen(process.env.PORT||3000,'0.0.0.0');
