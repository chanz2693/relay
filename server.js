const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const T=process.env.TOKEN||'rahasia123',A=new Map(),V=new Set();
const bc=o=>{const s=JSON.stringify(o);V.forEach(v=>{if(v.readyState===1)v.send(s)})};
const s=http.createServer((q,r)=>{const p=q.url.split('?')[0];if(p==='/'){r.writeHead(302,{Location:'/index.html'+(q.url.includes('?')?'?'+q.url.split('?')[1]:'')});return r.end()}
const f=path.join(__dirname,'public',decodeURIComponent(p));
fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html':'application/octet-stream'});r.end(d)})});
const w=new WebSocketServer({noServer:true});
s.on('upgrade',(q,k,h)=>{const u=new URL(q.url,'http://x');if(u.searchParams.get('token')!==T)return k.destroy();
w.handleUpgrade(q,k,h,x=>{x.u=u;x.a=q.url.includes('/agent');w.emit('connection',x)})});
w.on('connection',x=>{const u=x.u;
if(x.a){const i=u.searchParams.get('id');A.set(i,x);console.log('agent online',i);
bc({t:'meta',id:i,on:true});
x.on('message',(m,bin)=>{if(bin){V.forEach(v=>{if(v.readyState===1&&v.sel===i)v.send(m,{binary:true})});if(x.readyState===1)x.send('{"t":"ack"}');return}
try{const j=JSON.parse(m);if(j.t==='hello'){bc({t:'meta',id:i,on:true,model:j.model});return}}catch(e){}V.forEach(v=>{if(v.readyState===1&&v.sel===i)v.send(m.toString())});if(x.readyState===1)x.send('{"t":"ack"}')});
x.on('close',(c,rd)=>{if(A.get(i)===x)A.delete(i);console.log('agent off',i,c,rd?rd.toString():'');bc({t:'meta',id:i,on:false})})}
else{V.add(x);A.forEach((a,id)=>{if(x.readyState===1)x.send(JSON.stringify({t:'meta',id,on:true}))});
x.on('message',m=>{try{const j=JSON.parse(m);if(j.id)x.sel=j.id;const a=A.get(j.id);if(a&&a.readyState===1)a.send(m.toString())}catch(e){}});
x.on('close',()=>V.delete(x))}});
s.listen(process.env.PORT||8080,()=>console.log('relay up'));
