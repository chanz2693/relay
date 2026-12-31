const http = require('http'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const TOKEN = process.env.TOKEN || 'tok';
const devs = new Map(), views = new Set();
const say = t => { for (const v of views) if (v.readyState === 1) v.send(t); };

const PAGE = `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>P</title><style>
body{margin:0;background:#0b0d10;color:#ddd;font:13px system-ui}
select,button{background:#22303d;color:#ddd;border:0;padding:8px;border-radius:6px;margin:3px}
select{width:96%}
#v{width:100%;display:block;background:#000;min-height:70px}
#st{padding:6px;color:#8f8;font:11px monospace;word-break:break-all}
</style></head><body>
<select id="d"><option value="">- pilih -</option></select>
<div><button id="m">Mirror</button><button id="k">Kamera</button><button id="x">Stop</button>
<button onclick="c('back')">&#9664;</button><button onclick="c('home')">&#9679;</button>
<button onclick="c('recents')">&#9632;</button><button onclick="c('power')">&#9211;</button>
<button onclick="c('wake')">Bangun</button></div>
<img id="v"><div id="st">-</div>
<script>
const T=new URLSearchParams(location.search).get('token')||'';
const U=(location.protocol=='https:'?'wss://':'ws://')+location.host+'/view?token='+T;
let w,dv=document.getElementById('d'),st=document.getElementById('st'),vv=document.getElementById('v'),nb=0;
function cn(){w=new WebSocket(U);w.binaryType='arraybuffer';
w.onopen=()=>st.textContent='terhubung';
w.onclose=()=>{st.textContent='terputus';setTimeout(cn,2000)};
w.onmessage=e=>{
 if(typeof e.data!='string'){
  nb++;st.textContent='BIN '+nb;
  const u=URL.createObjectURL(new Blob([new Uint8Array(e.data).subarray(1)]));
  vv.onload=()=>URL.revokeObjectURL(u);vv.src=u;return;}
 let j={};try{j=JSON.parse(e.data)}catch(_){}
 if(j.t!='meta'){st.textContent=e.data.slice(0,300);return}
 if(j.on)for(const o2 of[...dv.options])if(o2.value&&o2.value!==j.id&&o2.text===j.model)dv.remove(o2.value);
 let o=[...dv.options].find(x=>x.value==j.id);
 if(!o&&j.on){o=new Option(j.model,j.id);dv.add(o)}
 if(o){o.text=j.model+(j.on?'':' (off)');o.disabled=!j.on}
 if(!dv.value&&j.on)dv.value=j.id;
};
w.onerror=()=>{}}
function c(n,x){if(!dv.value||w.readyState!=1)return;w.send(JSON.stringify(Object.assign({t:'cmd',id:dv.value,c:n},x||{})))}
function sw(n){const off=n==='cam_on'?'mirror_off':'cam_off';c(off);setTimeout(()=>c(n),150)}
document.getElementById('m').onclick=()=>sw('mirror_on');
document.getElementById('k').onclick=()=>sw('cam_on');
document.getElementById('x').onclick=()=>{c('mirror_off');c('cam_off');vv.removeAttribute('src');st.textContent='stop'};
const s=vv;let dn=null;
s.onpointerdown=e=>{const r=s.getBoundingClientRect();dn={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};};
s.onpointerup=e=>{if(!dn)return;const r=s.getBoundingClientRect();
 const u={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
 if(Math.hypot(u.x-dn.x,u.y-dn.y)<0.02)c('tap',dn);else c('swipe',{x1:dn.x,y1:dn.y,x2:u.x,y2:u.y});dn=null;};
cn();
</script></body></html>`;

const srv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.searchParams.get('token') !== TOKEN) { res.writeHead(403); return res.end(); }
  const p = u.pathname;

  if (p === '/' || p === '/index.html') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(PAGE);
  }

  if (p === '/reg') {
    const model = u.searchParams.get('model') || 'hp';
    for (const [k, v] of devs) if (v.model === model) devs.delete(k);
    const id = crypto.randomBytes(8).toString('hex');
    devs.set(id, { model, q: [], wait: null });
    say(JSON.stringify({ t: 'meta', id, model, on: true }));
    res.writeHead(200); return res.end(id);
  }

  if (p === '/poll') {
    const d = devs.get(u.searchParams.get('id'));
    if (!d) { res.writeHead(404); return res.end(); }
    if (d.q.length) { res.writeHead(200); return res.end(d.q.shift()); }
    let done = false;
    const to = setTimeout(() => { if (!done) { done = true; d.wait = null; res.writeHead(204); res.end(); } }, 25000);
    d.wait = t => { if (done) return; done = true; d.wait = null; clearTimeout(to); res.writeHead(200); res.end(t); };
    return;
  }

  if (p === '/frame') {
    const ch = [];
    req.on('data', c => ch.push(c));
    req.on('end', () => {
      const b = Buffer.concat(ch);
      if (b.length > 2 && views.size) {
        say('BIN ' + b.length);
        for (const v of views) if (v.readyState === 1) v.send(b, { binary: true });
      }
      res.writeHead(200); res.end('ok');
    });
    return;
  }

  if (p === '/log') {
    const ch = [];
    req.on('data', c => ch.push(c));
    req.on('end', () => {
      say('L ' + Buffer.concat(ch).toString().slice(0, 400));
      res.writeHead(200); res.end('ok');
    });
    return;
  }

  res.writeHead(404); res.end();
});

const wss = new WebSocketServer({ noServer: true });

srv.on('upgrade', (req, sock, head) => {
  const u = new URL(req.url, 'http://x');
  if (u.searchParams.get('token') !== TOKEN) return sock.destroy();
  wss.handleUpgrade(req, sock, head, ws => {
    views.add(ws);
    for (const [id, d] of devs) ws.send(JSON.stringify({ t: 'meta', id, model: d.model, on: true }));
    ws.on('message', d => {
      say('V ' + d.toString().slice(0, 90));
      try {
        const j = JSON.parse(d);
        const dev = devs.get(j.id);
        if (!dev) return;
        if (dev.wait) { const w = dev.wait; dev.wait = null; w(d.toString()); } else dev.q.push(d.toString());
      } catch (e) {}
    });
    ws.on('close', () => views.delete(ws));
  });
});

srv.listen(process.env.PORT || 8080, () => console.log('ok'));
