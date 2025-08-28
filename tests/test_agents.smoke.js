/*
 AI Council smoke tests - calls api/agents.js directly with MOCK_EXTERNAL=1
 Run: node tests/test_agents.smoke.js
*/
process.env.MOCK_EXTERNAL = process.env.MOCK_EXTERNAL || '1';
process.env.ALLOWED_ORIGINS = '*';
const TOKEN = process.env.SHARED_ACCESS_TOKEN || 'test-token';

const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

function mockReq({method='POST', url='/', headers={}, body={}}={}){
  const h = {...headers};
  if (TOKEN) h['x-access-token'] = TOKEN;
  return { method, url, headers:h, body, socket:{remoteAddress:'127.0.0.1'} };
}

function mockRes(){
  return {
    statusCode: 200,
    _headers: {},
    _json: null,
    setHeader(k,v){ this._headers[k]=v; },
    getHeader(k){ return this._headers[k]; },
    status(c){ this.statusCode=c; return this; },
    json(j){ this._json=j; console.log('RES', this.statusCode, j); return this; },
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
      user_id: 'test-user',
      prompt: 'Create a professional SaaS website for TechCorp',
      formFields: {
        business_name: 'TechCorp',
        industry: 'SaaS',
        tone: 'Professional',
        color: '#5B8DEF'
      }
    }
  });
  let res = mockRes();
  
  await agents(req, res);
  assert(res.statusCode === 200, 'agents endpoint should return 200');
  assert(res._json?.ok, 'agents response should have ok:true');
  assert(Array.isArray(res._json?.conversation), 'response should contain conversation array');
  assert(res._json?.conversation.length > 0, 'conversation should have messages');
  assert(res._json?.site_manifest, 'response should contain site_manifest');
  assert(res._json?.draftFiles, 'response should contain draftFiles');
  assert(res._json?.draftFiles['index.html'], 'draftFiles should contain index.html');
  
  // Validate conversation structure
  const conversation = res._json.conversation;
  const firstMessage = conversation[0];
  assert(firstMessage.role, 'conversation messages should have role');
  assert(firstMessage.message, 'conversation messages should have message content');
  
  // Validate site manifest structure
  const manifest = res._json.site_manifest;
  assert(manifest.title, 'site_manifest should have title');
  assert(manifest.primaryColor, 'site_manifest should have primaryColor');
  assert(Array.isArray(manifest.sections), 'site_manifest should have sections array');
  
  // Validate draft files
  const draftFiles = res._json.draftFiles;
  const indexHtml = draftFiles['index.html'];
  assert(indexHtml.includes('<!DOCTYPE html>'), 'index.html should be valid HTML');
  assert(indexHtml.includes('TechCorp'), 'index.html should contain business name');
  
  // Test CSS file if present
  if (draftFiles['assets/css/styles.css']) {
    const css = draftFiles['assets/css/styles.css'];
    assert(css.includes('#5B8DEF') || css.includes('var(--primary)'), 'CSS should contain color references');
  }
  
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
  
  // Test rate limiting (simulate multiple calls)
  for (let i = 0; i < 3; i++) {
    req = mockReq({
      url: '/api/agents',
      body: {
        user_id: `test-user-${i}`,
        prompt: 'Test prompt',
        formFields: { business_name: 'Test' }
      }
    });
    res = mockRes();
    await agents(req, res);
    // Should succeed for first few calls in mock mode
    assert(res.statusCode === 200 || res.statusCode === 429, 'should handle rate limiting');
  }
  
  console.log('✅ AI Council smoke tests completed successfully');
})().catch(e => { 
  console.error('❌ AI Council smoke test failed:', e.message); 
  process.exit(1); 
});
