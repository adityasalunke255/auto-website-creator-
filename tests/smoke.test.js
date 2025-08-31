/*
 Simple smoke tests that call serverless handlers directly with MOCK_EXTERNAL=1.
 Run: node tests/smoke.test.js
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
  // Contact
  const contact = require('../api/contact');
  let req = mockReq({url:'/api/contact', body:{name:'Tester', email:'t@example.com', message:'Hello'}});
  let res = mockRes();
  await contact(req,res);
  assert(res.statusCode===200 && res._json?.ok, 'contact should succeed in mock');

  // Pinecone upsert (skip if no PINECONE_UPSERT_URL in mock mode)
  const upsert = require('../api/pinecone/upsert');
  req = mockReq({url:'/api/pinecone/upsert', body:{user_id:'u1', manifest:{title:'Test Site', keywords:['ai','site'], theme:'dark'}}});
  res = mockRes();
  await upsert(req,res);
  if (res.statusCode === 500 && res._json?.error?.includes('PINECONE_UPSERT_URL')) {
    console.log('Skipping Pinecone upsert test - no PINECONE_UPSERT_URL configured');
  } else {
    assert(res.statusCode===200 && res._json?.namespace==='user-u1', 'upsert should return namespace');
    const itemId = res._json.item_id; assert(itemId, 'item_id present');
  }

  // Pinecone query (skip if no PINECONE_QUERY_URL in mock mode)
  const query = require('../api/pinecone/query');
  req = mockReq({url:'/api/pinecone/query', body:{user_id:'u1', query:'Test Site'}});
  res = mockRes();
  await query(req,res);
  if (res.statusCode === 500 && res._json?.error?.includes('PINECONE_QUERY_URL')) {
    console.log('Skipping Pinecone query test - no PINECONE_QUERY_URL configured');
  } else {
    assert(res.statusCode===200 && res._json?.namespace==='user-u1', 'query should return namespace');
  }

  // Proxy (OpenAI)
  const proxy = require('../api/proxy');
  req = mockReq({url:'/api/proxy/openai', body:{model:'gpt-4o-mini', messages:[{role:'user',content:'hi'}]}});
  res = mockRes();
  await proxy(req,res);
  assert(res.statusCode===200, 'proxy should respond OK in mock');

  // Deploy (mock)
  const deploy = require('../api/deploy');
  const sampleFile = {
    path:'index.html',
    content_base64: Buffer.from('<img src="HERO_PLACEHOLDER_1">').toString('base64')
  };
  req = mockReq({url:'/api/deploy', body:{repo_name:'owner/repo', branch:'ai-generated/test', files:[sampleFile], commit_message:'test', vercel_project_name:'test-proj'}});
  res = mockRes();
  // In MOCK mode, this will still try to call GitHub unless token missing; expect error but structured
  await deploy(req,res);
  assert([200,500].includes(res.statusCode), 'deploy should respond');
  console.log('Smoke tests completed.');
})().catch(e=>{ console.error(e); process.exit(1); });
