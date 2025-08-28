const { cors, rateLimit, checkAuth, limitBody } = require('./_lib');

module.exports = async function (req, res) {
  const allowed = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if (cors(req,res,allowed)) return;
  if (!limitBody(req,res)) return;
  if (!checkAuth(req,res,{optional:true})) return;
  if (req.method !== 'POST') return res.status(405).json({error:'Method not allowed'});
  const { prompt = '', tone = 'Professional', industry = 'General' } = req.body || {};
  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '0.0.0.0';
  const rl = rateLimit({key:`copy:${ip}`, limit: 10, windowMs: 60_000});
  if (!rl.ok) return res.status(429).json({error:'Rate limit exceeded'});
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  if (!OPENAI_API_KEY && process.env.MOCK_EXTERNAL!=='1') return res.status(500).json({error:'OPENAI_API_KEY not configured'});
  try{
    const body = {
      model: 'gpt-4o-mini',
      messages: [
        {role:'system', content:`You write concise landing page copy. Tone: ${tone}. Industry: ${industry}. Return JSON with keys: headline, subheadline, bullets (3).`},
        {role:'user', content: prompt}
      ],
      response_format: { type: 'json_object' }
    };
    let data = {};
    if (process.env.MOCK_EXTERNAL==='1'){
      data = { headline:'Compelling headline', subheadline:'Benefit-focused subheadline', bullets:['Feature one','Feature two','Feature three'] };
    } else {
      const r = await fetch('https://api.openai.com/v1/chat/completions',{
        method:'POST', headers:{'Content-Type':'application/json', 'Authorization':`Bearer ${OPENAI_API_KEY}`}, body: JSON.stringify(body)
      });
      if (!r.ok) throw new Error('OpenAI error');
      const j = await r.json();
      const txt = j.choices?.[0]?.message?.content || '{}';
      data = JSON.parse(txt);
    }
    return res.status(200).json({headline:data.headline||'Compelling headline', subheadline:data.subheadline||'Benefit-focused subheadline', bullets:data.bullets||['Feature one','Feature two','Feature three']});
  }catch(e){
    console.error(e);
    return res.status(500).json({error:'Failed to generate'});
  }
}
