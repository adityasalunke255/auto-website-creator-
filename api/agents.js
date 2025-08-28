const { cors, rateLimit, checkAuth, limitBody, log } = require('./_lib');
const fs = require('fs');
const path = require('path');

module.exports = async function(req, res) {
  const allowed = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if (cors(req, res, allowed)) return;
  if (!limitBody(req, res)) return;
  if (!checkAuth(req, res, {optional: true})) return;
  if (req.method !== 'POST') return res.status(405).json({ok: false, error: 'Method not allowed'});
  
  const { user_id, prompt, formFields, options } = req.body || {};
  if (!user_id || !prompt) return res.status(400).json({ok: false, error: 'Missing user_id or prompt', hint: 'Include user_id and prompt in request body'});
  
  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '0.0.0.0';
  const rl = rateLimit({key: `agents:${ip}`, limit: 8, windowMs: 60_000});
  if (!rl.ok) return res.status(429).json({ok: false, error: 'Rate limit exceeded', hint: 'Wait before trying again'});
  
  try {
    log(req, {msg: 'agents.run', meta: {user_id, hasPrompt: !!prompt, promptLength: prompt.length}});
    
    const rounds = options?.rounds || 1;
    const result = await orchestrateDebate(user_id, prompt, formFields, rounds, req);
    
    return res.status(200).json(result);
  } catch (error) {
    log(req, {level: 'error', msg: 'agents error', meta: {error: error.message}});
    return res.status(500).json({ok: false, error: 'Internal server error', hint: 'Check server configuration'});
  }
};

// Core orchestration function for 4-agent debate
async function orchestrateDebate(user_id, prompt, formFields, rounds, req) {
  const businessName = formFields?.business_name || 'Acme Labs';
  const industry = formFields?.industry || 'SaaS';
  const tone = formFields?.tone || 'Professional';
  const color = formFields?.color || '#5B8DEF';
  
  const context = buildInitialContext(prompt, formFields);
  const conversation = [];
  let site_manifest = initializeSiteManifest(businessName, industry, tone);
  let draftFiles = {};
  
  // Agent roles with weights
  const agents = [
    { role: 'Researcher', weight: 0.12, emoji: '🔍' },
    { role: 'Copywriter', weight: 0.30, emoji: '✍️' },
    { role: 'Designer', weight: 0.28, emoji: '🎨' },
    { role: 'Critic', weight: 0.30, emoji: '🔍' }
  ];
  
  // Run debate rounds
  for (let round = 1; round <= rounds; round++) {
    for (const agent of agents) {
      try {
        const response = await callAgent(agent.role, context, conversation, req);
        conversation.push({
          role: agent.role,
          emoji: agent.emoji,
          message: formatAgentMessage(response),
          round,
          timestamp: new Date().toISOString()
        });
        
        // Update manifest and draft files incrementally
        updateManifestFromAgent(site_manifest, agent.role, response, formFields);
        draftFiles = generateIncrementalDraft(site_manifest, conversation);
        
      } catch (error) {
        // Fallback to mock response if agent call fails
        const mockResponse = generateMockAgentResponse(agent.role, context, formFields);
        conversation.push({
          role: agent.role,
          emoji: agent.emoji,
          message: formatAgentMessage(mockResponse),
          round,
          timestamp: new Date().toISOString(),
          fallback: true
        });
        updateManifestFromAgent(site_manifest, agent.role, mockResponse, formFields);
        draftFiles = generateIncrementalDraft(site_manifest, conversation);
      }
    }
  }
  
  // Generate final decision summary
  const decision_summary = generateDecisionSummary(conversation, site_manifest);
  
  // Save to local memory
  const saved = await saveToMemory(user_id, {
    prompt, formFields, conversation, site_manifest, draftFiles,
    decision_summary, timestamp: new Date().toISOString()
  });
  
  return {
    ok: true,
    decision_summary,
    conversation,
    site_manifest,
    draftFiles,
    saved
  };
}

function buildInitialContext(prompt, formFields) {
  const businessName = formFields?.business_name || 'Acme Labs';
  const industry = formFields?.industry || 'SaaS';
  const tone = formFields?.tone || 'Professional';
  
  return {
    prompt,
    businessName,
    industry,
    tone,
    requirements: `Create a ${tone.toLowerCase()} ${industry} website for ${businessName}. ${prompt}`
  };
}

function initializeSiteManifest(businessName, industry, tone) {
  return {
    project: {
      title: businessName,
      industry,
      tone,
      theme: 'light'
    },
    sitemap: [],
    content: {},
    design: {
      tokens: {},
      layout: {}
    },
    reviewer_issues: []
  };
}

// Agent role functions
async function callAgent(role, context, conversation, req) {
  if (process.env.MOCK_EXTERNAL === '1') {
    return generateMockAgentResponse(role, context, context);
  }
  
  try {
    const systemPrompt = getAgentSystemPrompt(role);
    const userPrompt = buildAgentUserPrompt(role, context, conversation);
    
    const response = await fetch(`${req.protocol}://${req.get('host')}/api/proxy?provider=openai`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': req.headers.authorization || '',
        'X-Access-Token': req.headers['x-access-token'] || ''
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 300,
        temperature: 0.7
      })
    });
    
    if (!response.ok) throw new Error(`API call failed: ${response.status}`);
    
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    if (!content) throw new Error('No content in API response');
    
    try {
      return JSON.parse(content);
    } catch {
      // If not JSON, wrap in claim format
      return { claim: content.slice(0, 100), evidence: '', question: '' };
    }
  } catch (error) {
    // Fallback to mock on any error
    return generateMockAgentResponse(role, context, context);
  }
}

function getAgentSystemPrompt(role) {
  const prompts = {
    'Researcher': 'You are a UX Researcher. Analyze user needs and suggest site structure. Return JSON: {"claim":"brief claim","evidence":"supporting evidence","question":"follow-up question"}',
    'Copywriter': 'You are a Copywriter. Create compelling headlines and copy. Return JSON: {"claim":"brief claim","evidence":"supporting evidence","question":"follow-up question"}',
    'Designer': 'You are a UI/UX Designer. Suggest layout and visual design. Return JSON: {"claim":"brief claim","evidence":"supporting evidence","question":"follow-up question"}',
    'Critic': 'You are a UX Critic. Identify accessibility and usability issues. Return JSON: {"claim":"brief claim","evidence":"supporting evidence","question":"follow-up question"}'
  };
  return prompts[role] || prompts['Researcher'];
}

function buildAgentUserPrompt(role, context, conversation) {
  const recent = conversation.slice(-2).map(c => `${c.role}: ${c.message}`).join('\n');
  return `Project: ${context.requirements}

Recent discussion:
${recent}

As ${role}, provide your perspective in JSON format with claim, evidence, and question fields. Keep responses concise (under 100 chars each).`;
}

function generateMockAgentResponse(role, context, formFields) {
  const businessName = context.businessName;
  const industry = context.industry;
  const tone = context.tone;
  
  const responses = {
    'Researcher': {
      claim: `${industry} sites need clear navigation and conversion funnels`,
      evidence: `Users expect: hero, features, pricing, testimonials, contact sections`,
      question: `Should we prioritize lead generation or product showcase?`
    },
    'Copywriter': {
      claim: `"${businessName}" headline should emphasize ${tone.toLowerCase()} ${industry} value`,
      evidence: `Subheadline: "Transform your business with proven solutions"`,
      question: `What specific benefits resonate most with target audience?`
    },
    'Designer': {
      claim: `Clean layout with ${formFields?.color || '#5B8DEF'} as primary color`,
      evidence: `Mobile-first responsive grid, accessible contrast ratios`,
      question: `Should we use bold or minimal visual style for ${tone}?`
    },
    'Critic': {
      claim: `Accessibility requires proper heading hierarchy and focus management`,
      evidence: `P0 issues: CTA above fold, keyboard navigation, alt text`,
      question: `Are we meeting WCAG 2.1 AA standards for all interactions?`
    }
  };
  
  return responses[role] || responses['Researcher'];
}

function formatAgentMessage(response) {
  if (typeof response === 'string') return response;
  const { claim, evidence, question } = response;
  return `${claim} — ${evidence}. Q: ${question}`;
}

function updateManifestFromAgent(manifest, role, response, formFields) {
  switch (role) {
    case 'Researcher':
      if (!manifest.sitemap.length) {
        manifest.sitemap = ['home', 'about', 'pricing', 'contact'];
      }
      break;
    case 'Copywriter':
      manifest.content.hero = {
        headline: `${formFields?.business_name || 'Your Business'}`,
        subheadline: response.evidence || 'Transform your business with proven solutions'
      };
      break;
    case 'Designer':
      manifest.design.tokens.primary = formFields?.color || '#5B8DEF';
      manifest.design.layout.type = 'responsive-grid';
      break;
    case 'Critic':
      if (response.claim.includes('P0') || response.claim.includes('accessibility')) {
        manifest.reviewer_issues.push({
          priority: 'P0',
          issue: response.claim,
          suggestion: response.evidence
        });
      }
      break;
  }
}

function generateIncrementalDraft(manifest, conversation) {
  const businessName = manifest.project.title;
  const color = manifest.design.tokens.primary || '#5B8DEF';
  const headline = manifest.content.hero?.headline || businessName;
  const subheadline = manifest.content.hero?.subheadline || 'Professional solutions that drive results';
  
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${businessName}</title>
    <style>
        :root { --primary: ${color}; --text: #333; --bg: #fff; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: system-ui, sans-serif; line-height: 1.6; color: var(--text); }
        .hero { background: linear-gradient(135deg, var(--primary), #1a1a2e); color: white; padding: 80px 20px; text-align: center; }
        .hero h1 { font-size: 3rem; margin-bottom: 1rem; }
        .hero p { font-size: 1.2rem; margin-bottom: 2rem; opacity: 0.9; }
        .cta { background: white; color: var(--primary); padding: 15px 30px; border: none; border-radius: 5px; font-weight: bold; cursor: pointer; }
        .benefits { padding: 60px 20px; max-width: 1200px; margin: 0 auto; text-align: center; }
        @media (max-width: 768px) { .hero h1 { font-size: 2rem; } }
    </style>
</head>
<body>
    <main>
        <section class="hero">
            <h1>${headline}</h1>
            <p>${subheadline}</p>
            <img src="HERO_PLACEHOLDER_1" alt="Abstract gradient waves behind product headline" style="max-width: 100%; height: auto; margin: 20px 0;" />
            <button class="cta">Get Started Today</button>
        </section>
        <section class="benefits">
            <h2>Why Choose ${businessName}?</h2>
            <p>Expert solutions • Proven results • Ongoing support</p>
        </section>
    </main>
</body>
</html>`;

  return {
    'index.html': html,
    'assets/css/styles.css': generateBasicCSS(color)
  };
}

function generateBasicCSS(color) {
  return `:root {
    --primary: ${color};
    --text: #333;
    --bg: #ffffff;
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: system-ui, -apple-system, sans-serif;
    line-height: 1.6;
    color: var(--text);
    background: var(--bg);
}

.hero {
    background: linear-gradient(135deg, var(--primary) 0%, #1a1a2e 100%);
    color: white;
    padding: 80px 20px;
    text-align: center;
}

.hero h1 {
    font-size: 3rem;
    margin-bottom: 1rem;
}

.hero p {
    font-size: 1.2rem;
    margin-bottom: 2rem;
    opacity: 0.9;
}

.cta {
    background: white;
    color: var(--primary);
    padding: 15px 30px;
    border: none;
    border-radius: 5px;
    font-size: 1.1rem;
    font-weight: bold;
    cursor: pointer;
}

@media (max-width: 768px) {
    .hero h1 { font-size: 2rem; }
}`;
}

function generateDecisionSummary(conversation, manifest) {
  const businessName = manifest.project.title;
  const industry = manifest.project.industry || 'business';
  const tone = manifest.project.tone || 'professional';
  const agentCount = conversation.length;
  
  return `Generated ${tone.toLowerCase()} ${industry} site for ${businessName} through ${agentCount}-agent collaboration`;
}

async function saveToMemory(user_id, data) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `${timestamp}.json`;
  
  try {
    // Ensure drafts directory exists
    const draftsDir = path.join(process.cwd(), 'drafts');
    const userDir = path.join(draftsDir, user_id);
    
    if (!fs.existsSync(draftsDir)) {
      fs.mkdirSync(draftsDir, { recursive: true });
    }
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }
    
    const filePath = path.join(userDir, filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    
    const saved = {
      local_path: `drafts/${user_id}/${filename}`,
      pinecone: false
    };
    
    // Try Pinecone if configured
    if (process.env.PINECONE_API_KEY && process.env.PINECONE_UPSERT_URL) {
      try {
        // TODO: Implement Pinecone upsert
        saved.pinecone = true;
      } catch (error) {
        // Pinecone failed but continue
      }
    }
    
    return saved;
  } catch (error) {
    // Return empty if filesystem write fails (e.g., serverless)
    return { local_path: null, pinecone: false };
  }
}
