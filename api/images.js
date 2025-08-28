const { cors, rateLimit, checkAuth } = require('./_lib');

module.exports = async function (req, res) {
  const allowed = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if (cors(req,res,allowed)) return;
  if (req.method !== 'GET') return res.status(405).json({error:'Method not allowed'});
  if (!checkAuth(req,res,{optional:true})) return;
  const q = ((req.query?.q)||'startup').toString().slice(0,64);
  const n = parseInt((req.query?.count)||'9',10);
  const count = Number.isFinite(n) ? Math.min(Math.max(n,1), 12) : 9;
  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '0.0.0.0';
  const rl = rateLimit({key:`images:${ip}`, limit: 30, windowMs: 60_000});
  if (!rl.ok) return res.status(429).json({error:'Rate limit exceeded'});
  const UNSPLASH = process.env.UNSPLASH_ACCESS_KEY;
  const PEXELS = process.env.PEXELS_API_KEY;
  try{
    let items=[];
    if (UNSPLASH){
      const r = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=${count}`,{headers:{Authorization:`Client-ID ${UNSPLASH}`}});
      const j = await r.json();
      items = (j.results||[]).map(p=>({src:p.urls.small, alt:p.alt_description||'Stock photo', credit:{name:p.user?.name||'Unsplash', url:p.user?.links?.html||'https://unsplash.com'}}));
    } else if (PEXELS){
      const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=${count}`,{headers:{Authorization:PEXELS}});
      const j = await r.json();
      items = (j.photos||[]).map(p=>({src:p.src.medium, alt:p.alt||'Stock photo', credit:{name:p.photographer||'Pexels', url:p.url||'https://pexels.com'}}));
    } else {
      items = Array.from({length:count}).map((_,i)=>({src:`https://picsum.photos/seed/${encodeURIComponent(q)}-${i}/600/400`, alt:`Placeholder ${q} ${i+1}`, credit:{name:'Placeholder', url:'#'}}));
    }
    res.status(200).json(items);
  }catch(e){ console.error(e); res.status(500).json({error:'Failed to fetch images'}); }
}
