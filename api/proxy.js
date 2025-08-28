'use strict';
const { cors, log, rateLimit, checkAuth, limitBody } = require('./_lib');

module.exports = async function(req,res){
  const allowed = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if (cors(req,res,allowed)) return;
  if (!limitBody(req,res)) return;
  if (!checkAuth(req,res)) return;
  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '0.0.0.0';
  const path = (req.url||'').toLowerCase();
  // Accept provider selection via subpath (best-effort), query, or body
  const q = req.query || {};
  const b = req.body || {};
  const provider = String(q.provider || q.target || b.provider || b.target || '').toLowerCase();
  const wantsOpenAI = provider === 'openai' || path.includes('/openai');
  const key = `proxy:${ip}`;
  const rl = rateLimit({key, limit: 30, windowMs: 60_000});
  if (!rl.ok) return res.status(429).json({ok:false,error:'Rate limit exceeded'});

  try{
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return res.status(405).json({ok:false,error:'Method not allowed'});

    if (wantsOpenAI){
      const body = req.body || {};
      log(req,{msg:'proxy openai',meta:{}});
      // In mock mode, return stub without requiring OPENAI_API_KEY
      if (process.env.MOCK_EXTERNAL==='1'){
        return res.status(200).json({mock:true, id:'mock-proxy', choices:[{message:{content:'{"headline":"Mock","subheadline":"Mock","bullets":["a","b","c"]}'}}]});
      }
      const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
      if (!OPENAI_API_KEY) return res.status(500).json({ok:false,error:'OPENAI_API_KEY not configured'});
      const r = await fetch('https://api.openai.com/v1/chat/completions',{
        method:'POST', headers:{'Content-Type':'application/json','Authorization':`Bearer ${OPENAI_API_KEY}`}, body: JSON.stringify(body)
      });
      const txt = await r.text();
      res.status(r.status).setHeader('Content-Type','application/json').end(txt);
      return;
    }

    return res.status(404).json({ok:false,error:'Unknown proxy target'});
  }catch(e){
    log(req,{level:'error',msg:'proxy error',meta:{}});
    res.status(500).json({ok:false,error:'Proxy failed'});
  }
}
