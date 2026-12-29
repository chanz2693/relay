const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const T=process.env.TOKEN||'rahasia123',A=new Map(),V=new Set();
const send=(w,d,o)=>{if(w.readyState!==1)return false;try{w.send(d,o);return true}catch{return false}};
const bc=o=>{const s=JSON.stringify(o);for(const v of V)send(v,s)};
const srv=http.createServer((q,r)=>{const p=(q.url||'/').split('?')[0];if(p==='/'){const qs=q.url.split('?')[1]||'';r.writeHead(302,{Location:'/index.html'+(qs?'?'+qs:'')});return r.end()}
let f;try{f=path.join(__dirname,'public',decodeURIComponent(p))}catch{r.writeHead(400);return r.end()}
fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});r.end(d)})});
const w=new WebSocketServer({noServer:true,maxPayload:8*1024*1024});
srv.on('upgrade',(q,k,h)=>{let u;try{u=new URL(q.url,'http://x')}catch{return k.destroy()}
if(u.searchParams.get('token')!==T){k.end('HTTP/1.1 401 Unauthorized\r\n\r\n');return}
w.handleUpgrade(q,k,h,x=>{x.u=u;x.a=/^\/agent/.test(u.pathname);w.emit('connection',x)})});
w.on('connection',x=>{const u=x.u;x.on('error',()=>{});
if(x.a){const i=(u.searchParams.get('id')||'').slice(0,64);if(!i)return x.close(4001);
const p=A.get(i);A.set(i,x);if(p&&p!==x)p.close(4000);bc({t:'meta',id:i,on:true});
x.on('message',(m,b)=>{if(b){for(const v of V)if(v.sel===i)send(v,m,{binary:true});send(x,'{"t":"ack","n":1}');return}
try{const j=JSON.parse(m.toString());if(j.t==='hello'){bc({t:'meta',id:i,on:true,model:j.model});return}}catch{}
for(const v of V)if(v.sel===i)send(v,m.toString());send(x,'{"t":"ack","n":1}')});
x.on('close',()=>{if(A.get(i)===x){A.delete(i);bc({t:'meta',id:i,on:false})}})}
else{V.add(x);for(const[a,b]of A)if(b.readyState===1)send(x,JSON.stringify({t:'meta',id:a,on:true}));
x.on('message',m=>{try{const j=JSON.parse(m.toString());if(j.id)x.sel=j.id;const a=A.get(j.id);if(a)send(a,m.toString())}catch{}});
x.on('close',()=>V.delete(x))}});
srv.listen(process.env.PORT||8080,()=>console.log('relay up'));
