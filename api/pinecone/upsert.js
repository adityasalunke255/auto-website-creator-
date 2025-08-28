'use strict';
const { cors, log, rateLimit, checkAuth, limitBody } = require('../_lib');
const crypto = require('crypto');

function summarizeManifest(manifest){
  const s = JSON.stringify(manifest||{});
  return s.slice(0, 4000); // simple truncation for embedding safety
}

module.exports = async function(req,res){
  const allowed = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if (cors(req,res,allowed)) return;
  if (!limitBody(req,res)) return;
  if (!checkAuth(req,res)) return;
  if (req.method !== 'POST') return res.status(405).json({ok:false,error:'Method not allowed'});
  const { user_id, manifest } = req.body||{};
  if (!user_id || !manifest) return res.status(400).json({ok:false,error:'Missing user_id or manifest'});
  const rl = rateLimit({key:`pc:up:${user_id}`, limit: 1, windowMs: 10_000});
  if (!rl.ok) return res.status(429).json({ok:false,error:'Upsert rate limit'});

  const namespace = `user-${user_id}`;
  const item_id = crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex');
  const model = process.env.EMBEDDING_MODEL || 'text-embedding-3-small';
  const provider = (process.env.EMBEDDING_PROVIDER||'openai').toLowerCase();

  try{
    let vector = [];
    const input = summarizeManifest(manifest);
    if (process.env.MOCK_EXTERNAL==='1'){
      vector = Array.from({length:16},()=>Math.random()*2-1);
    } else if (provider === 'openai'){
      const r = await fetch('https://api.openai.com/v1/embeddings',{
        method:'POST', headers:{'Content-Type':'application/json','Authorization':`Bearer ${process.env.OPENAI_API_KEY}`}, body: JSON.stringify({model, input})
      });
      if (!r.ok) throw new Error('Embeddings failed');
      const j = await r.json();
      vector = j.data?.[0]?.embedding || [];
    } else {
      throw new Error('Unsupported embedding provider');
    }

    // Upsert to Pinecone via provided URLs
    const upsertUrl = process.env.PINECONE_UPSERT_URL;
    if (!upsertUrl) throw new Error('PINECONE_UPSERT_URL not set');
    const payload = {namespace, vectors:[{id:item_id, values: vector, metadata: { user_id, title: manifest.title||'', keywords: manifest.keywords||[], theme: manifest.theme||'dark'}}]};

    if (process.env.MOCK_EXTERNAL!=='1'){
      const pr = await fetch(upsertUrl,{method:'POST', headers:{'Content-Type':'application/json','Api-Key':process.env.PINECONE_API_KEY}, body: JSON.stringify(payload)});
      if (!pr.ok) throw new Error('Pinecone upsert failed');
    }

    log(req,{msg:'pinecone upsert', meta:{namespace}});
    return res.status(200).json({ namespace, item_id, metadata: payload.vectors[0].metadata, embedding_sample: vector.slice(0,8) });
  }catch(e){
    log(req,{level:'error',msg:'pinecone upsert error', meta:{}});
    return res.status(500).json({ok:false,error:e.message});
  }
}
