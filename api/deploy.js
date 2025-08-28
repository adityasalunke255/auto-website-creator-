const fs = require('fs');
const path = require('path');
const { cors, log, checkAuth, limitBody } = require('./_lib');

function loadPreviewManifest(){
  try{
    const p = path.join(process.cwd(),'preview_manifest.json');
    const txt = fs.readFileSync(p,'utf-8');
    return JSON.parse(txt);
  }catch{ return null; }
}

function replacePlaceholders(files, manifest){
  if (!manifest) return files;
  const mappings = {};
  // gather placeholder -> url & alt
  const img = manifest.images||{};
  const pushMap = (ph, alt) => {
    if (!ph) return;
    mappings[ph] = { url: `https://picsum.photos/seed/${encodeURIComponent(ph)}/800/600`, alt };
  };
  if (img.hero_visual){ pushMap(img.hero_visual.placeholder, img.hero_visual.alt); }
  if (Array.isArray(img.template_grid)) img.template_grid.forEach(x=>pushMap(x.placeholder, x.alt));
  if (img.editor_preview){ pushMap(img.editor_preview.placeholder, img.editor_preview.alt); }

  // replace in files
  return files.map(f=>{
    let content = Buffer.from(f.content_base64,'base64').toString('utf-8');
    for (const [ph, data] of Object.entries(mappings)){
      const re = new RegExp(ph,'g');
      content = content.replace(re, data.url);
      // naive alt injection where alt="" or missing after img tags with placeholder src
      content = content.replace(new RegExp(`(<img[^>]*src=\"[^\"]*${ph}[^\"]*\"[^>]*)(>)`,'g'), `$1 alt=\"${data.alt}\"$2`);
    }
    return {...f, content_base64: Buffer.from(content,'utf-8').toString('base64')};
  });
}

async function githubCommitAndPR({repo_name, branch, files, commit_message}){
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN not set');
  const [owner, repo] = repo_name.split('/');
  // For each file, PUT contents
  for (const f of files){
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(f.path)}`;
    const r = await fetch(url, { method:'PUT', headers:{'Authorization':`Bearer ${token}`,'Accept':'application/vnd.github+json','Content-Type':'application/json'}, body: JSON.stringify({ message: commit_message, content: f.content_base64, branch }) });
    if (!r.ok){ const t = await r.text(); throw new Error('GitHub commit failed: '+t); }
  }
  // Create PR
  const prr = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls`,{ method:'POST', headers:{'Authorization':`Bearer ${token}`,'Accept':'application/vnd.github+json','Content-Type':'application/json'}, body: JSON.stringify({ title: commit_message, head: branch, base:'main', body: 'AI generated site deployment' })});
  const prj = await prr.json();
  if (!prr.ok) throw new Error('Create PR failed');
  return { pr_url: prj.html_url, number: prj.number };
}

async function vercelDeploy(project){
  if (process.env.MOCK_EXTERNAL==='1') return { url:`https://${project}.example.dev`, log:'mock build log' };
  const token = process.env.VERCEL_TOKEN; if (!token) throw new Error('VERCEL_TOKEN not set');
  const team = process.env.VERCEL_TEAM_ID ? `?teamId=${process.env.VERCEL_TEAM_ID}` : '';
  const r = await fetch(`https://api.vercel.com/v9/projects/${project}/deployments${team}`, { method:'POST', headers:{'Authorization':`Bearer ${token}`,'Content-Type':'application/json'}, body: JSON.stringify({}) });
  const j = await r.json(); if (!r.ok) throw new Error('Vercel deploy failed');
  const id = j.id;
  // poll
  let url = j.url ? `https://${j.url}` : '';
  let attempts=0; while(attempts++<10){ await new Promise(r=>setTimeout(r, 3000)); const s = await fetch(`https://api.vercel.com/v12/deployments/${id}`,{headers:{Authorization:`Bearer ${token}`}}); const sj = await s.json(); if (sj?.state==='READY'){ url = sj?.url?`https://${sj.url}`:url; break; }}
  return { url, log: 'build completed' };
}

module.exports = async function (req, res) {
  const allowed = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if (cors(req,res,allowed)) return;
  if (!limitBody(req,res)) return;
  if (!checkAuth(req,res)) return;
  if (req.method !== 'POST') return res.status(405).json({ok:false,error:'Method not allowed'});
  try{
    const { repo_name, branch, files, commit_message, vercel_project_name } = req.body||{};
    if (!repo_name || !files?.length) return res.status(400).json({ok:false,error:'Missing repo_name or files'});
    // Enforce allowlists
    const allowedRepos = (process.env.ALLOWED_REPOS||'').split(',').map(s=>s.trim()).filter(Boolean);
    const allowedOrgs = (process.env.ALLOWED_ORGS||'').split(',').map(s=>s.trim()).filter(Boolean);
    const [owner, repoOnly] = String(repo_name).split('/');
    if ((allowedRepos.length && !allowedRepos.includes(repo_name)) || (allowedOrgs.length && !allowedOrgs.includes(owner))){
      return res.status(403).json({ok:false,error:'Repository not allowed'});
    }
    const b = branch || `ai-generated/${new Date().toISOString().replace(/[:.]/g,'-')}`;
    const manifest = loadPreviewManifest();
    const replaced = replacePlaceholders(files, manifest);
    // add candidates file for auditing
    const candidatesPath = 'assets/preview_manifest_candidates.json';
    const candidatesContent = Buffer.from(JSON.stringify(manifest||{},null,2),'utf-8').toString('base64');
    const withCandidates = [...replaced, { path: candidatesPath, content_base64: candidatesContent }];
    const pr = await githubCommitAndPR({repo_name, branch:b, files: withCandidates, commit_message: commit_message||'chore: AI site update'});
    let deploy = { url: '', log: '' };
    if (vercel_project_name){ deploy = await vercelDeploy(vercel_project_name); }
    log(req,{msg:'deploy complete', meta:{repo_name}});
    return res.status(200).json({ ok:true, url: deploy.url, pr_url: pr.pr_url, build_log_excerpt: deploy.log });
  }catch(e){
    log(req,{level:'error',msg:'deploy error'});
    return res.status(500).json({ok:false,error:e.message});
  }
}
