// Zero-dependency local dev server for static site + API (no npm install required)
// Works with Node 18+ (global fetch available). Do not require external packages.
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const ROOT = __dirname;
const API_DIR = path.join(ROOT, 'api');
const PORT = Number(process.env.PORT || 3000);

function parseQuery(u){
  const q = Object.create(null);
  const qs = u.split('?')[1] || '';
  for (const part of qs.split('&')){
    if (!part) continue;
    const [k,v=''] = part.split('=');
    q[decodeURIComponent(k)] = decodeURIComponent(v);
  }
  return q;
}

const MIME = {
  '.html':'text/html; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.js':'application/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml',
  '.png':'image/png',
  '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg',
  '.gif':'image/gif',
  '.ico':'image/x-icon',
  '.txt':'text/plain; charset=utf-8'
};

function serveStatic(req, res){
  let pathname = url.parse(req.url).pathname || '/';
  // Prevent path traversal
  pathname = path.posix.normalize(pathname).replace(/^\.\.(?=\/|$)/,'');
  let filePath = path.join(ROOT, pathname);

  // If directory, try index.html
  try{
    const stat = fs.existsSync(filePath) && fs.statSync(filePath);
    if (stat && stat.isDirectory()) filePath = path.join(filePath, 'index.html');
  }catch{}

  if (!fs.existsSync(filePath)) return false;
  try{
    const data = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    res.end(data);
    return true;
  }catch(e){
    res.statusCode = 500; res.end('Internal Server Error'); return true;
  }
}

function enhanceRes(res){
  const origSet = res.setHeader.bind(res);
  res.setHeader = (k,v)=>{ origSet(k,v); };
  res.status = (code)=>{ res.statusCode = code; return res; };
  res.json = (obj)=>{ if (!res.getHeader('Content-Type')) res.setHeader('Content-Type','application/json; charset=utf-8'); res.end(JSON.stringify(obj)); };
  return res;
}

function parseBody(req){
  return new Promise((resolve)=>{
    const chunks = [];
    req.on('data',(c)=> chunks.push(c));
    req.on('end',()=>{
      const raw = Buffer.concat(chunks).toString('utf8');
      const ct = (req.headers['content-type']||'').toLowerCase();
      if (ct.includes('application/json')){
        try{ resolve(JSON.parse(raw||'{}')); }catch{ resolve({}); }
      } else if (ct.includes('application/x-www-form-urlencoded')){
        const out = Object.create(null);
        for (const part of raw.split('&')){
          if (!part) continue;
          const [k,v=''] = part.split('=');
          out[decodeURIComponent(k)] = decodeURIComponent(v);
        }
        resolve(out);
      } else {
        resolve(raw);
      }
    });
    req.on('error',()=> resolve({}));
  });
}

async function handleApi(req,res){
  const parsed = url.parse(req.url);
  const rel = (parsed.pathname||'/').replace(/^\/api\//,'');
  const filePath = path.join(API_DIR, rel + '.js');
  if (!filePath.startsWith(API_DIR)) { res.statusCode=400; return res.end(JSON.stringify({ok:false,error:'Bad path'})); }
  if (!fs.existsSync(filePath)) { res.statusCode=404; return res.end(JSON.stringify({ok:false,error:'Not found'})); }

  // hot reload: clear cache
  delete require.cache[require.resolve(filePath)];
  const handler = require(filePath);
  if (typeof handler !== 'function'){ res.statusCode=500; return res.end(JSON.stringify({ok:false,error:'Invalid handler'})); }

  // Minimal Express-like req object
  req.query = parseQuery(req.url);
  if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH'){
    req.body = await parseBody(req);
  } else {
    req.body = {};
  }

  // Call handler
  try{
    await Promise.resolve(handler(req, enhanceRes(res)));
  }catch(e){
    console.error(e);
    if (!res.headersSent) { res.statusCode=500; res.setHeader('Content-Type','application/json'); res.end(JSON.stringify({ok:false,error:'API error'})); }
  }
}

const server = http.createServer(async (req,res)=>{
  // Simple logs
  console.log(new Date().toISOString(), req.method, req.url);

  // API first
  if (req.url.startsWith('/api/')){
    res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGINS || '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Access-Token, x-access-token');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    if (req.method === 'OPTIONS'){ res.statusCode=204; return res.end(); }
    return handleApi(req,res);
  }

  // Static
  if (serveStatic(req,res)) return;
  res.statusCode = 404; res.end('Not Found');
});

server.listen(PORT, ()=>{
  console.log(`Local server running at http://localhost:${PORT}`);
});
