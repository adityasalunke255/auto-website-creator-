/*
 AI Council smoke tests - calls api/agents.js directly with MOCK_EXTERNAL=1
 Run: node tests/test_agents.smoke.js
*/
process.env.MOCK_EXTERNAL = process.env.MOCK_EXTERNAL || '1';
process.env.ALLOWED_ORIGINS = '*';

const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

function mockReq({method='POST', url='/', headers={}, body={}}={}){
  return { method, url, headers, body, socket:{remoteAddress:'127.0.0.1'} };
}

function mockRes(){
  return {
    statusCode: 200,
    _headers: {},
    _json: null,
    setHeader(k,v){ this._headers[k]=v; },
    getHeader(k){ return this._headers[k]; },
    status(c){ this.statusCode=c; return this; },
    json(j){ this._json=j; return this; },
    end(){ return this; }
  };
}

(async () => {
  console.log('Running AI Council smoke tests...');
  
  // Test AI Council endpoint
  const agents = require('../api/agents');
  
  // Test with basic prompt
  let req = mockReq({
    url: '/api/agents', 
    body: {
      user_id: 'local',
      prompt: 'Modern SaaS landing page with pricing tiers',
      formFields: {
        business_name: 'TimeTracker Pro',
        industry: 'SaaS',
        tone: 'Professional',
        color: '#5B8DEF'
      },
      options: { rounds: 1 }
    }
  });
  let res = mockRes();
  
  await agents(req, res);
  assert(res.statusCode === 200, 'agents endpoint should return 200');
  assert(res._json?.ok === true, 'agents response should have ok:true');
  assert(Array.isArray(res._json?.conversation), 'response should contain conversation array');
  assert(res._json?.conversation.length >= 4, 'conversation should have 4+ messages (one per agent)');
  assert(res._json?.site_manifest, 'response should contain site_manifest');
  assert(res._json?.draftFiles, 'response should contain draftFiles');
  assert(typeof res._json?.draftFiles['index.html'] === 'string', 'draftFiles should contain index.html string');
  assert(res._json?.decision_summary, 'response should contain decision_summary');
  assert(res._json?.saved, 'response should contain saved info');
  
  // Validate conversation structure (4-agent debate)
  const conversation = res._json.conversation;
  const roles = conversation.map(msg => msg.role);
  assert(roles.includes('Researcher'), 'conversation should include Researcher');
  assert(roles.includes('Copywriter'), 'conversation should include Copywriter');
  assert(roles.includes('Designer'), 'conversation should include Designer');
  assert(roles.includes('Critic'), 'conversation should include Critic');
  
  const firstMessage = conversation[0];
  assert(firstMessage.role, 'conversation messages should have role');
  assert(firstMessage.message, 'conversation messages should have message content');
  assert(firstMessage.emoji, 'conversation messages should have emoji');
  assert(firstMessage.timestamp, 'conversation messages should have timestamp');
  
  // Validate site manifest structure
  const manifest = res._json.site_manifest;
  assert(manifest.project?.title, 'site_manifest should have project.title');
  assert(manifest.project?.industry, 'site_manifest should have project.industry');
  assert(manifest.project?.tone, 'site_manifest should have project.tone');
  assert(Array.isArray(manifest.sitemap), 'site_manifest should have sitemap array');
  assert(manifest.content, 'site_manifest should have content object');
  assert(manifest.design, 'site_manifest should have design object');
  assert(Array.isArray(manifest.reviewer_issues), 'site_manifest should have reviewer_issues array');
  
  // Validate draft files contain required elements
  const draftFiles = res._json.draftFiles;
  const indexHtml = draftFiles['index.html'];
  assert(indexHtml.includes('<!DOCTYPE html>'), 'index.html should be valid HTML');
  assert(indexHtml.includes('<main>'), 'index.html should contain main element');
  assert(indexHtml.includes('HERO_PLACEHOLDER_1'), 'index.html should contain placeholder reference');
  assert(indexHtml.includes('TimeTracker Pro'), 'index.html should contain business name');
  
  // Test CSS file
  const css = draftFiles['assets/css/styles.css'];
  assert(css, 'should include CSS file');
  assert(css.includes('#5B8DEF') || css.includes('var(--primary)'), 'CSS should contain color references');
  assert(css.includes('font-family'), 'CSS should contain basic styling');
  
  // Validate decision summary
  const summary = res._json.decision_summary;
  assert(summary.includes('TimeTracker Pro'), 'decision summary should mention business name');
  assert(summary.includes('Professional'), 'decision summary should mention tone');
  assert(summary.includes('SaaS'), 'decision summary should mention industry');
  
  // Test error handling - missing required fields
  req = mockReq({
    url: '/api/agents',
    body: {
      user_id: 'test-user'
      // missing prompt
    }
  });
  res = mockRes();
  
  await agents(req, res);
  assert(res.statusCode === 400, 'should return 400 for missing prompt');
  assert(res._json?.error, 'should return error message');
  
  // Test error handling - missing user_id
  req = mockReq({
    url: '/api/agents',
    body: {
      prompt: 'test prompt'
      // missing user_id
    }
  });
  res = mockRes();
  
  await agents(req, res);
  assert(res.statusCode === 400, 'should return 400 for missing user_id');
  assert(res._json?.error, 'should return error message');
  
  console.log('✅ AI Council smoke tests completed successfully');
  console.log(`   - Tested 4-agent debate system (${conversation.length} messages)`);
  console.log(`   - Validated site manifest structure`);
  console.log(`   - Confirmed draft files generation`);
  console.log(`   - Verified error handling`);
})().catch(e => { 
  console.error('❌ AI Council smoke test failed:', e.message); 
  process.exit(1); 
});
