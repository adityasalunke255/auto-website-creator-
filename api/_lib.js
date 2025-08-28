'use strict';

const crypto = require('crypto');

function nowTs(){ return new Date().toISOString(); }

function reqId(){ return crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex'); }

function getIP(req){
  const h = req.headers || {};
  const fwd = h['x-forwarded-for'] || h['x-real-ip'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  return req.connection?.remoteAddress || req.socket?.remoteAddress || '0.0.0.0';
}

function cors(req,res, allowedOrigins){
  const origin = req.headers.origin || '';
  const isAllowed = !allowedOrigins?.length || allowedOrigins.includes(origin);
  if (origin) res.setHeader('Vary','Origin');
  if (isAllowed && origin){
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization');
    res.setHeader('Access-Control-Max-Age','86400');
  }
  if (req.method === 'OPTIONS'){
    res.statusCode = 204; res.end(); return true;
  }
  if (allowedOrigins?.length && origin && !isAllowed){
    res.status(403).json({ok:false,error:'CORS origin not allowed'}); return true;
  }
  return false;
}

function log(req, payload){
  const o = {
    ts: nowTs(),
    req_id: req._req_id || (req._req_id = reqId()),
    path: req.url,
    ip: getIP(req),
    user_id: payload?.user_id || null,
    level: payload?.level || 'info',
    msg: payload?.msg || '',
    meta: payload?.meta || {}
  };
  // Avoid logging secrets
  if (o.meta && o.meta.body){ delete o.meta.body; }
  console.log(JSON.stringify(o));
}

// Simple in-memory rate limiter: key -> { tokens, resetTs }
const bucket = new Map();
function rateLimit({key, limit, windowMs}){
  const now = Date.now();
  const rec = bucket.get(key) || { count:0, reset: now + windowMs };
  if (now > rec.reset){ rec.count = 0; rec.reset = now + windowMs; }
  rec.count += 1; bucket.set(key, rec);
  return { ok: rec.count <= limit, remaining: Math.max(0, limit - rec.count), reset: rec.reset };
}

function safeJson(body){ try{ return JSON.parse(body); }catch{ return null; } }

function extractToken(req){
  const hdr = req.headers||{};
  const t1 = hdr['x-access-token'];
  const auth = hdr['authorization']||'';
  const t2 = auth.startsWith('Bearer ')? auth.slice(7): '';
  return t1 || t2 || '';
}

function checkAuth(req,res,{optional=false}={}){
  const expected = process.env.SHARED_ACCESS_TOKEN || '';
  if (!expected){ return true; } // no token configured -> open access
  const provided = extractToken(req);
  if (!provided && optional){ return true; }
  if (provided !== expected){ res.status(401).json({ok:false,error:'Unauthorized'}); return false; }
  return true;
}

function limitBody(req,res){
  try{
    const max = parseInt(process.env.MAX_JSON_SIZE||'100000',10); // ~100KB default
    const size = JSON.stringify(req.body||{}).length;
    if (size > max){ res.status(413).json({ok:false,error:'Payload too large'}); return false; }
    return true;
  }catch{ return true; }
}

module.exports = {
  nowTs, reqId, getIP, cors, log, rateLimit, safeJson, checkAuth, limitBody
};
