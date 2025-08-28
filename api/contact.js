const { cors, log, rateLimit, checkAuth, limitBody } = require('./_lib');
module.exports = async function (req, res) {
  const allowed = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if (cors(req,res,allowed)) return;
  if (!limitBody(req,res)) return;
  if (!checkAuth(req,res)) return;
  if (req.method !== 'POST') return res.status(405).json({ok:false,error:'Method not allowed'});
  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '0.0.0.0';
  const rl = rateLimit({key:`contact:${ip}` , limit:5, windowMs:60_000});
  if (!rl.ok) return res.status(429).json({ok:false,error:'Too many requests'});
  const {name,email,subject='',message,project_id,captcha} = req.body||{};
  if (!name || !email || !message) return res.status(400).json({ok:false,error:'Missing fields'});

  // TODO: If captcha present, verify with provider (skipped if MOCK_EXTERNAL=1)
  if (captcha && process.env.MOCK_EXTERNAL!=='1'){
    // Implement reCAPTCHA/hCaptcha verification here if configured
  }

  const provider = (process.env.CONTACT_PROVIDER||'github').toLowerCase();
  const subjectLine = subject || `Contact from ${name}`;
  try{
    let id = '';
    if (provider === 'sendgrid' && process.env.SENDGRID_KEY && process.env.MOCK_EXTERNAL!=='1'){
      const r = await fetch('https://api.sendgrid.com/v3/mail/send',{
        method:'POST', headers:{'Authorization':`Bearer ${process.env.SENDGRID_KEY}`,'Content-Type':'application/json'},
        body: JSON.stringify({
          personalizations:[{to:[{email: process.env.CONTACT_TO || 'owner@example.com'}]}],
          from:{email: email, name},
          subject: subjectLine,
          content:[{type:'text/plain', value: `${message}\n\nFrom: ${name} <${email}>\nProject: ${project_id||'-'}` }]
        })
      });
      id = r.headers.get('x-message-id') || 'sendgrid';
      if (!r.ok) throw new Error('SendGrid failure');
    } else if (provider === 'mailgun' && process.env.MAILGUN_KEY && process.env.MOCK_EXTERNAL!=='1'){
      const domain = process.env.MAILGUN_DOMAIN;
      if (!domain) throw new Error('MAILGUN_DOMAIN not configured');
      const params = new URLSearchParams({
        from: `${name} <${email}>`, to: process.env.CONTACT_TO || 'owner@example.com', subject: subjectLine, text: `${message}\n\nProject: ${project_id||'-'}`
      });
      const r = await fetch(`https://api.mailgun.net/v3/${domain}/messages`,{
        method:'POST', headers:{'Authorization': 'Basic '+Buffer.from('api:'+process.env.MAILGUN_KEY).toString('base64')}, body: params
      });
      const t = await r.text(); id = /id=([^\s>]+)/.exec(t)?.[1] || 'mailgun';
      if (!r.ok) throw new Error('Mailgun failure');
    } else {
      // GitHub Issues fallback
      const repo = process.env.CONTACT_GITHUB_REPO; // owner/repo
      if (!process.env.GITHUB_TOKEN || !repo){
        // As a last resort, simulate success in MOCK_EXTERNAL
        if (process.env.MOCK_EXTERNAL==='1') return res.status(200).json({ok:true,id:'mock-issue'});
        throw new Error('GitHub fallback not configured (set CONTACT_GITHUB_REPO and GITHUB_TOKEN)');
      }
      const [owner,repoName] = repo.split('/');
      const r = await fetch(`https://api.github.com/repos/${owner}/${repoName}/issues`,{
        method:'POST', headers:{'Authorization':`Bearer ${process.env.GITHUB_TOKEN}`,'Accept':'application/vnd.github+json','Content-Type':'application/json'},
        body: JSON.stringify({
          title: `[Contact] ${subjectLine}`,
          body: `From: ${name} <${email}>\nProject: ${project_id||'-'}\n\n${message}`
        })
      });
      const j = await r.json();
      if (!r.ok) throw new Error('GitHub issue creation failed');
      id = j.number? `issue-${j.number}` : 'github';
    }
    log(req,{msg:'contact sent', meta:{provider}});
    return res.status(200).json({ok:true,id});
  }catch(e){
    log(req,{level:'error',msg:'contact error'});
    return res.status(500).json({ok:false,error:e.message});
  }
}
