// Zero-dependency local dev server for static site + API (no npm install required)
// Works with Node 18+ (global fetch available). Do not require external packages.
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const security = require('./api/security');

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
  
  // Enhanced path traversal prevention
  if (!security.validatePath(pathname)) {
    res.statusCode = 400;
    res.end(JSON.stringify({ok: false, error: 'Invalid path'}));
    return true;
  }
  
  pathname = path.posix.normalize(pathname).replace(/^\.\.(?=\/|$)/,'');
  let filePath = path.join(ROOT, pathname);
  
  // Ensure file is within ROOT directory
  const resolvedPath = path.resolve(filePath);
  const resolvedRoot = path.resolve(ROOT);
  if (!resolvedPath.startsWith(resolvedRoot)) {
    res.statusCode = 403;
    res.end(JSON.stringify({ok: false, error: 'Access denied'}));
    return true;
  }

  // If directory, try index.html
  try{
    const stat = fs.existsSync(filePath) && fs.statSync(filePath);
    if (stat && stat.isDirectory()) filePath = path.join(filePath, 'index.html');
  }catch{}

  if (!fs.existsSync(filePath)) return false;
  
  try{
    const data = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    
    // Set security headers for static files
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=3600'); // 1 hour cache
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // Additional security for HTML files
    if (ext === '.html') {
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    }
    
    res.end(data);
    return true;
  }catch(e){
    console.error('Static file serve error:', e);
    res.statusCode = 500; 
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ok: false, error: 'File serve error'})); 
    return true;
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
  
  // Validate API endpoint path
  if (!security.validatePath('/api/' + rel)) {
    res.statusCode = 400;
    return res.end(JSON.stringify({ok:false,error:'Invalid API path'}));
  }
  
  // Special handling for agents endpoint
  if (rel === 'agents') {
    const handler = require('./api/agents_simple');
    req.query = parseQuery(req.url);
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH'){
      req.body = await parseBody(req);
      // Sanitize input data
      req.body = security.sanitizeObject(req.body);
    } else {
      req.body = {};
    }
    return handler(req, enhanceRes(res));
  }
  
  const filePath = path.join(API_DIR, rel + '.js');
  
  // Enhanced path validation
  if (!filePath.startsWith(API_DIR)) { 
    res.statusCode=400; 
    return res.end(JSON.stringify({ok:false,error:'Invalid path'})); 
  }
  
  if (!fs.existsSync(filePath)) { 
    res.statusCode=404; 
    return res.end(JSON.stringify({ok:false,error:'Endpoint not found'})); 
  }

  // hot reload: clear cache
  delete require.cache[require.resolve(filePath)];
  
  let handler;
  try {
    handler = require(filePath);
  } catch (requireError) {
    console.error('Handler require error:', requireError);
    res.statusCode=500; 
    return res.end(JSON.stringify({ok:false,error:'Handler load error'}));
  }
  
  if (typeof handler !== 'function'){ 
    res.statusCode=500; 
    return res.end(JSON.stringify({ok:false,error:'Invalid handler'})); 
  }

  // Enhanced req object with security
  req.query = parseQuery(req.url);
  req.query = security.sanitizeObject(req.query);
  
  if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH'){
    req.body = await parseBody(req);
    req.body = security.sanitizeObject(req.body);
    
    // Validate input for specific endpoints
    if (rel === 'generate-website' && req.body) {
      const errors = security.validateInput(req.body, security.validationSchemas.websiteGeneration);
      if (errors.length > 0) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ok:false, error: 'Validation failed', details: errors}));
      }
    }
  } else {
    req.body = {};
  }

  // Call handler with enhanced error handling
  try{
    await Promise.resolve(handler(req, enhanceRes(res)));
  }catch(e){
    security.handleError(e, req, res);
  }
}

const server = http.createServer(async (req,res)=>{
  try {
    // Apply security middleware
    const securityResult = security.securityMiddleware({
      rateLimit: { windowMs: 15 * 60 * 1000, maxRequests: 100 },
      maxRequestSize: 10 * 1024 * 1024, // 10MB
      requireAuth: false // Set to true for production
    })(req, res);
    
    if (securityResult) return securityResult;
    
    // Enhanced logging with security info
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.url,
      userAgent: req.headers['user-agent'],
      ip: req.headers['x-forwarded-for'] || req.connection.remoteAddress,
      contentLength: req.headers['content-length']
    }));

    // API first
    if (req.url.startsWith('/api/')){
      // Enhanced CORS with security
      const allowedOrigins = process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : ['http://localhost:3000'];
      const origin = req.headers.origin;
      
      if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin || '*');
      }
      
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Access-Token');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours
      
      if (req.method === 'OPTIONS'){ 
        res.statusCode=204; 
        return res.end(); 
      }
      
      return handleApi(req,res);
    }

    // Static file serving with security
    if (serveStatic(req,res)) return;
    
    res.statusCode = 404; 
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ok: false, error: 'Not Found'}));
    
  } catch (error) {
    security.handleError(error, req, res);
  }
});

server.listen(PORT, ()=>{
  console.log(`Local server running at http://localhost:${PORT}`);
});
