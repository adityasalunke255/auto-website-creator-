'use strict';
const { cors, log, rateLimit, checkAuth, limitBody } = require('../_lib');

module.exports = async function(req,res){
  const allowed = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if (cors(req,res,allowed)) return;
  if (!limitBody(req,res)) return;
  if (!checkAuth(req,res)) return;
  if (req.method !== 'POST') return res.status(405).json({ok:false,error:'Method not allowed'});
  const { user_id, query, topK=3 } = req.body||{};
  if (!user_id || !query) return res.status(400).json({ok:false,error:'Missing user_id or query'});
  const rl = rateLimit({key:`pc:q:${user_id}`, limit: 1, windowMs: 5_000});
  if (!rl.ok) return res.status(429).json({ok:false,error:'Query rate limit'});

  try{
    let vector = [];
    const model = process.env.EMBEDDING_MODEL || 'text-embedding-3-small';
    if (process.env.MOCK_EXTERNAL==='1'){
      vector = Array.from({length:16},()=>Math.random()*2-1);
    } else {
      const r = await fetch('https://api.openai.com/v1/embeddings',{
        method:'POST', headers:{'Content-Type':'application/json','Authorization':`Bearer ${process.env.OPENAI_API_KEY}`}, body: JSON.stringify({model, input: query})
      });
      if (!r.ok) throw new Error('Embeddings failed');
      const j = await r.json();
      vector = j.data?.[0]?.embedding || [];
    }

    const queryUrl = process.env.PINECONE_QUERY_URL;
    if (!queryUrl) throw new Error('PINECONE_QUERY_URL not set');

    let matches = [];
    if (process.env.MOCK_EXTERNAL!=='1'){
      const qr = await fetch(queryUrl,{method:'POST', headers:{'Content-Type':'application/json','Api-Key':process.env.PINECONE_API_KEY}, body: JSON.stringify({namespace:`user-${user_id}`, vector, topK})});
      if (!qr.ok) throw new Error('Pinecone query failed');
      const jq = await qr.json();
      matches = jq.matches||[];
    } else {
      matches = [{id:'mock', score:0.99, metadata:{title:'Mock'}}];
    }

    log(req,{msg:'pinecone query', meta:{count:matches.length}});
    return res.status(200).json({ namespace:`user-${user_id}`, item_id: matches?.[0]?.id || null, metadata: matches?.[0]?.metadata||{}, embedding_sample: vector.slice(0,8), matches });
  }catch(e){
    log(req,{level:'error',msg:'pinecone query error'});
    return res.status(500).json({ok:false,error:e.message});
  }
}
