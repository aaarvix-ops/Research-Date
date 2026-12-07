const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  console.error('Set ADMIN_PASSWORD to a unique value of at least 12 characters.');
  process.exit(1);
}
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'responses.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, '[]', { mode: 0o600 });
const sessions = new Map();
const attempts = new Map();
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml' };

function send(res, status, body, type='application/json; charset=utf-8', headers={}) {
  res.writeHead(status, { 'Content-Type':type, 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'strict-origin-when-cross-origin', 'X-Frame-Options':'DENY', 'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'self'; frame-ancestors 'none'", ...headers }); res.end(body);
}
function readBody(req) { return new Promise((resolve,reject)=>{let s='';req.on('data',d=>{s+=d;if(s.length>100000) req.destroy();});req.on('end',()=>{try{resolve(JSON.parse(s||'{}'));}catch(e){reject(e);}});req.on('error',reject);}); }
function load(){try{return JSON.parse(fs.readFileSync(DB_FILE,'utf8'));}catch{return []}}
function save(rows){const tmp=DB_FILE+'.tmp';fs.writeFileSync(tmp,JSON.stringify(rows,null,2),{mode:0o600});fs.renameSync(tmp,DB_FILE);}
function authed(req){const c=req.headers.cookie||'';const m=c.match(/(?:^|; )chaya_admin=([^;]+)/);const expiry=sessions.get(m?.[1]);if(!expiry||expiry<Date.now()){if(m) sessions.delete(m[1]);return false;}return true;}
function text(v,max=1500){return typeof v==='string'?v.trim().slice(0,max):'';}
function csv(rows){const keys=['submittedAt','age','gender','district','language','usage','apps','looking','startReason','experience','frustrations','meaningfulRate','meetingRate','stoppedReason','barriers','ideal','compatibility','meaning','storyUseful','aiComfort','dailyProfiles','datePlanning','culture','adoption','concerns','waitlist','email'];const esc=v=>'"'+String(Array.isArray(v)?v.join('; '):(v??'')).replace(/"/g,'""')+'"';return [keys.join(','),...rows.map(r=>keys.map(k=>esc(r[k])).join(','))].join('\r\n');}

const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://localhost');
  if(req.method==='GET'&&u.pathname==='/api/health')return send(res,200,JSON.stringify({ok:true}));
  if(req.method==='POST'&&u.pathname==='/api/submit'){
    const ip=req.socket.remoteAddress||'unknown';const now=Date.now();const recent=(attempts.get(ip)||[]).filter(t=>now-t<3600000);if(recent.length>=12)return send(res,429,JSON.stringify({error:'Please try again later.'}));recent.push(now);attempts.set(ip,recent);
    try{const b=await readBody(req);if(b.website)return send(res,200,JSON.stringify({ok:true}));if(!b.consent||b.ageGate!==true)return send(res,400,JSON.stringify({error:'Consent and adult confirmation are required.'}));
      const row={id:crypto.randomUUID(),submittedAt:new Date().toISOString(),age:text(b.age,40),gender:text(b.gender,80),district:text(b.district,80),language:text(b.language,30),usage:text(b.usage,80),apps:text(b.apps,300),looking:text(b.looking,80),startReason:text(b.startReason),experience:text(b.experience),frustrations:Array.isArray(b.frustrations)?b.frustrations.map(x=>text(x,80)).slice(0,12):[],meaningfulRate:text(b.meaningfulRate,40),meetingRate:text(b.meetingRate,40),stoppedReason:text(b.stoppedReason),barriers:text(b.barriers),ideal:text(b.ideal),compatibility:text(b.compatibility),meaning:text(b.meaning),storyUseful:text(b.storyUseful,40),aiComfort:text(b.aiComfort,40),dailyProfiles:text(b.dailyProfiles,40),datePlanning:text(b.datePlanning,40),culture:text(b.culture,40),adoption:text(b.adoption,40),concerns:text(b.concerns),waitlist:!!b.waitlist,email:b.waitlist?text(b.email,254):''};
      if(row.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email))return send(res,400,JSON.stringify({error:'Enter a valid email or leave it blank.'}));const rows=load();rows.push(row);save(rows);return send(res,201,JSON.stringify({ok:true}));
    }catch{return send(res,400,JSON.stringify({error:'We could not save that response. Please try again.'}));}
  }
  if(req.method==='POST'&&u.pathname==='/api/admin/login'){
    const ip=req.socket.remoteAddress||'unknown';const now=Date.now();const a=(attempts.get('login:'+ip)||[]).filter(t=>now-t<900000);if(a.length>=8)return send(res,429,JSON.stringify({error:'Too many attempts. Try again in 15 minutes.'}));
    try{const b=await readBody(req);const supplied=crypto.createHash('sha256').update(String(b.password||'')).digest();const expected=crypto.createHash('sha256').update(ADMIN_PASSWORD).digest();if(!crypto.timingSafeEqual(supplied,expected)) {a.push(now);attempts.set('login:'+ip,a);return send(res,401,JSON.stringify({error:'That password did not match.'}));}const token=crypto.randomBytes(32).toString('hex');sessions.set(token,now+8*60*60*1000);return send(res,200,JSON.stringify({ok:true}),undefined,{'Set-Cookie':`chaya_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${process.env.NODE_ENV==='production'?'; Secure':''}`});}catch{return send(res,400,JSON.stringify({error:'Please try again.'}));}
  }
  if(req.method==='POST'&&u.pathname==='/api/admin/logout'){const m=(req.headers.cookie||'').match(/(?:^|; )chaya_admin=([^;]+)/);if(m)sessions.delete(m[1]);return send(res,200,JSON.stringify({ok:true}),undefined,{'Set-Cookie':'chaya_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'});}
  if(u.pathname.startsWith('/api/admin/')){if(!authed(req))return send(res,401,JSON.stringify({error:'Admin sign-in required.'}));if(req.method==='GET'&&u.pathname==='/api/admin/responses')return send(res,200,JSON.stringify(load()));if(req.method==='GET'&&u.pathname==='/api/admin/export'){return send(res,200,csv(load()),'text/csv; charset=utf-8',{'Content-Disposition':'attachment; filename="chaya-conversations-responses.csv"'});}if(req.method==='DELETE'&&u.pathname.startsWith('/api/admin/responses/')){const id=u.pathname.split('/').pop();const rows=load().filter(x=>x.id!==id);save(rows);return send(res,200,JSON.stringify({ok:true}));}return send(res,404,JSON.stringify({error:'Not found.'}));}
  const rel=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1));const file=path.resolve(ROOT,rel);if(!file.startsWith(ROOT+path.sep))return send(res,404,'Not found','text/plain');fs.readFile(file,(err,data)=>{if(err)return send(res,404,'Not found','text/plain');send(res,200,data,mime[path.extname(file)]||'application/octet-stream');});
});
server.listen(PORT,()=>console.log(`Chaya Conversations running on http://localhost:${PORT}`));
