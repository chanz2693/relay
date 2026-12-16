const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const T=process.env.TOKEN||'rahasia123',A=new Map(),V=new Set();
const s=http.createServer((q,r)=>{if(q.url==='/'){r.writeHead(302,{Location:'/index.html'});return r.end()}
const f=path.join(__dirname,'public',decodeURIComponent(q.url.split('?')[0]));
fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html':'application/octet-stream'});r.end(d)})});
const w=new WebSocketServer({noServer:true});
s.on('upgrade',(q,k,h)=>{const u=new URL(q.url,'http://x');if(u.searchParams.get('token')!==T)return k.destroy();
w.handleUpgrade(q,k,h,x=>{x.r=q.url.includes('/agent')?'a':'v';w.emit('connection',x,u)})});
w.on('connection',(x,u)=>{if(x.r==='a'){const i=u.searchParams.get('id');A.set(i,x);V.forEach(v=>v.send(JSON.stringify({t:'meta',id:i,on:true})));
x.on('message',m=>{try{const j=JSON.parse(m);if(j.t==='hello'){V.forEach(v=>v.send(JSON.stringify({t:'meta',id:i,on:true,model:j.model})));return}}catch(e){}V.forEach(v=>v.send(m.toString()))});
x.on('close',()=>{A.delete(i);V.forEach(v=>v.send(JSON.stringify({t:'meta',id:i,on:false})))})}
else{V.add(x);x.on('message',m=>{try{const j=JSON.parse(m);const a=A.get(j.id);if(a&&a.readyState===1)a.send(m.toString())}catch(e){}});x.on('close',()=>V.delete(x))}});
s.listen(process.env.PORT||8080);
