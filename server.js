const http = require('http'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const TOKEN = process.env.TOKEN || 'tok';
const devs = new Map(), views = new Set();

const PAGE = `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>P</title><style>
body{margin:0;background:#0b0d10;color:#ddd;font:13px system-ui}
select,button{background:#22303d;color:#ddd;border:0;padding:8px;border-radius:6px;margin:3px}
select{width:96%}
#s,#c{width:100%;display:block;background:#000;min-height:60px}
#st{padding:6px;color:#888}
</style></head><body>
<select id="d"><option value="">- pilih -</option></select>
<div><button id="m">Mirror</button><button id="k">Kamera</button><button id="x">Stop</button>
<button onclick="c('back')">&#9664;</button><button onclick="c('home')">&#9679;</button>
<button onclick="c('recents')">&#9632;</button><button onclick="c('power')">&#9211;</button>
<button onclick="c('wake')">Bangun</button></div>
<img id="s"><img id="c"><div id="st">-</div>
<script>
const T=new URLSearchParams(location.search).get('token')||'';
const U=(location.protocol=='https:'?'wss://':'ws://')+location.host+'/view?token='+T;
let w,dv=document.getElementById('d'),st=document.getElementById('st'),nb=0;
function cn(){w=new WebSocket(U);w.binaryType='arraybuffer';
w.onopen=()=>st.textContent='terhubung';
w.onclose=()=>{st.textContent='terputus';setTimeout(cn,2000)};
w.onmessage=e=>{
 if(typeof e.data!='string'){
  nb++;st.textContent='frame '+nb;
  const a=new Uint8Array(e.data);const u=URL.createObjectURL(new Blob([a.subarray(1)]));
  const el=a[0]==1?document.getElementById('s'):document.getElementById('c');
  el.onload=()=>URL.revokeObjectURL(u);el.src=u;return;}
 const j=JSON.parse(e.data);if(j.t!='meta')return;
 let o=[...dv.options].find(x=>x.value==j.id);
 if(!o&&j.on){o=new Option(j.model,j.id);dv.add(o)}
 if(o){o.text=j.model+(j.on?'':' (off)');o.disabled=!j.on}
};
w.onerror=()=>{}}
function c(n,x){if(!dv.value||w.readyState!=1)return;w.send(JSON.stringify(Object.assign({t:'cmd',id:dv.value,c:n},x||{})))}
document.getElementById('m').onclick=()=>c('mirror_on');
document.getElementById('k').onclick=()=>c('cam_on');
document.getElementById('x').onclick=()=>{c('mirror_off');c('cam_off')};
const s=document.getElementById('s');let dn=null;
s.onpointerdown=e=>{const r=s.getBoundingClientRect();dn={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};};
s.onpointerup=e=>{if(!dn)return;const r=s.getBoundingClientRect();
 const u={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
 if(Math.hypot(u.x-dn.x,u.y-dn.y)<0.02)c('tap',dn);else c('swipe',{x1:dn.x,y1:dn.y,x2:u.x,y2:u.y});dn=null;};
cn();
</script></body></html>`;

const srv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.searchParams.get('token') !== TOKEN) { res.writeHead(403); return res.end(); }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(PAGE);
});

const wss = new WebSocketServer({ noServer: true });

srv.on('upgrade', (req, sock, head) => {
  const u = new URL(req.url, 'http://x');
  if (u.searchParams.get('token') !== TOKEN) return sock.destroy();
  wss.handleUpgrade(req, sock, head, ws => {
    const isDev = !u.pathname.startsWith('/view');
    if (isDev) {
      const id = crypto.randomBytes(8).toString('hex');
      const model = u.searchParams.get('model') || id;
      devs.set(id, { ws, model });
      console.log('DEV_ON', id, model, u.pathname);
      ws.send(JSON.stringify({ t: 'hello', id }));
      meta(id, true);
      ws.on('message', (d, bin) => {
        if (bin) { console.log('BIN', d.length, views.size); for (const v of views) if (v.readyState === 1) v.send(d, { binary: true }); }
        else console.log('TXT', d.toString().slice(0, 80));
      });
      ws.on('close', () => { console.log('DEV_OFF', id); devs.delete(id); meta(id, false); });
      ws.on('error', e => console.log('DEV_ERR', e.message));
    } else {
      views.add(ws);
      console.log('VIEW_ON', views.size);
      for (const [id, d] of devs) ws.send(JSON.stringify({ t: 'meta', id, model: d.model, on: true }));
      ws.on('message', d => {
        console.log('CMD', d.toString().slice(0, 80));
        try { const j = JSON.parse(d); const t = devs.get(j.id); if (t) t.ws.send(d.toString()); } catch (e) {}
      });
      ws.on('close', () => { console.log('VIEW_OFF'); views.delete(ws); });
    }
  });
});

function meta(id, on) {
  const d = devs.get(id);
  const m = JSON.stringify({ t: 'meta', id, model: d ? d.model : id, on });
  for (const v of views) if (v.readyState === 1) v.send(m);
}

srv.listen(process.env.PORT || 8080, () => console.log('ok'));
