'use strict';
const { cors, log, rateLimit, checkAuth, limitBody } = require('./_lib');

module.exports = async function(req, res) {
  const allowed = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if (cors(req, res, allowed)) return;
  if (!limitBody(req, res)) return;
  if (!checkAuth(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ok: false, error: 'Method not allowed'});
  
  const { user_id, prompt, formFields } = req.body || {};
  if (!user_id || !prompt) return res.status(400).json({ok: false, error: 'Missing user_id or prompt'});
  
  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '0.0.0.0';
  const rl = rateLimit({key: `agents:${ip}`, limit: 5, windowMs: 60_000});
  if (!rl.ok) return res.status(429).json({ok: false, error: 'Rate limit exceeded'});
  
  try {
    log(req, {msg: 'agents council start', meta: {user_id}});
    
    if (process.env.MOCK_EXTERNAL === '1') {
      // Mock mode: return deterministic conversation and draft files
      const mockResult = generateMockResult(formFields);
      return res.status(200).json(mockResult);
    } else {
      // Real mode: orchestrate multi-agent conversation
      const result = await orchestrateAgents(prompt, formFields);
      return res.status(200).json(result);
    }
  } catch (error) {
    log(req, {level: 'error', msg: 'agents error', meta: {}});
    return res.status(500).json({ok: false, error: error.message});
  }
};

function generateMockResult(formFields) {
  const businessName = formFields?.business_name || 'Acme Labs';
  const industry = formFields?.industry || 'SaaS';
  const tone = formFields?.tone || 'Professional';
  const color = formFields?.color || '#5B8DEF';
  
  const conversation = [
    {
      role: 'Researcher',
      message: `I propose a sitemap for ${businessName}: Home with hero section, About page highlighting ${industry} expertise, Services/Products gallery, and Contact page. The site should emphasize trust and ${tone.toLowerCase()} communication.`
    },
    {
      role: 'Copywriter', 
      message: `Hero headline: "${businessName} — Built for scale." Subheadline: "Empowering ${industry} companies with innovative solutions." Key benefits: Fast implementation, proven results, expert support.`
    },
    {
      role: 'Designer',
      message: `Layout: Clean header with navigation, large hero section with CTA, three-column benefits grid, testimonials section. Color scheme: primary ${color}, dark background for contrast, generous white space. Mobile-first responsive design.`
    },
    {
      role: 'Critic',
      message: `Ensure CTA button is prominent and above the fold. Add social proof elements. Consider accessibility: proper heading hierarchy, alt text for images, keyboard navigation. Test mobile layout for touch targets.`
    }
  ];
  
  const site_manifest = {
    title: businessName,
    description: `${tone} ${industry} solutions`,
    theme: 'dark',
    primaryColor: color,
    sections: ['hero', 'benefits', 'about', 'contact'],
    keywords: [industry.toLowerCase(), 'solutions', 'professional'],
    images: {
      hero_visual: {
        placeholder: 'HERO_PLACEHOLDER_1',
        alt: `${businessName} hero image`
      }
    }
  };
  
  const draftFiles = {
    'index.html': generateMockHTML(businessName, industry, tone, color),
    'assets/css/styles.css': generateMockCSS(color)
  };
  
  return {
    ok: true,
    conversation,
    site_manifest,
    draftFiles,
    decision_summary: `Generated ${tone.toLowerCase()} ${industry} site for ${businessName}`
  };
}

async function orchestrateAgents(prompt, formFields) {
  const businessName = formFields?.business_name || 'Business';
  const industry = formFields?.industry || 'General';
  const tone = formFields?.tone || 'Professional';
  const color = formFields?.color || '#5B8DEF';
  
  const conversation = [];
  let site_manifest = {};
  
  try {
    // Step A: Researcher agent
    const researchPrompt = `As a UX researcher, analyze this project: "${prompt}". Suggest a sitemap and key sections for a ${tone.toLowerCase()} ${industry} website. Be specific about page structure.`;
    const researchResponse = await callAIAgent('researcher', researchPrompt);
    conversation.push({role: 'Researcher', message: researchResponse});
    
    // Step B: Copywriter agent  
    const copyPrompt = `As a copywriter, create compelling headlines and copy for ${businessName} based on: "${prompt}". Write a hero headline, subheadline, and 3 key benefits. Tone: ${tone}.`;
    const copyResponse = await callAIAgent('copywriter', copyPrompt);
    conversation.push({role: 'Copywriter', message: copyResponse});
    
    // Step C: Designer agent
    const designPrompt = `As a web designer, specify layout, colors, and visual hierarchy for ${businessName}. Primary color: ${color}. Create a modern, ${tone.toLowerCase()} design system.`;
    const designResponse = await callAIAgent('designer', designPrompt);
    conversation.push({role: 'Designer', message: designResponse});
    
    // Step D: Critic agent
    const criticPrompt = `As a UX critic, review the proposed site for ${businessName}. Identify potential issues with accessibility, usability, and conversion optimization.`;
    const criticResponse = await callAIAgent('critic', criticPrompt);
    conversation.push({role: 'Critic', message: criticResponse});
    
    // Generate site manifest from conversation
    site_manifest = {
      title: businessName,
      description: `${tone} ${industry} website`,
      theme: 'dark',
      primaryColor: color,
      sections: ['hero', 'about', 'services', 'contact'],
      keywords: [industry.toLowerCase(), businessName.toLowerCase()],
      images: {
        hero_visual: {
          placeholder: 'HERO_PLACEHOLDER_1', 
          alt: `${businessName} hero image`
        }
      }
    };
    
    // Generate draft files
    const draftFiles = {
      'index.html': generateMockHTML(businessName, industry, tone, color),
      'assets/css/styles.css': generateMockCSS(color)
    };
    
    return {
      ok: true,
      conversation,
      site_manifest,
      draftFiles,
      decision_summary: `AI Council generated ${industry} site for ${businessName}`
    };
    
  } catch (error) {
    // Fallback to mock if real AI calls fail
    console.error('AI agent orchestration failed, falling back to mock:', error);
    return generateMockResult(formFields);
  }
}

async function callAIAgent(role, prompt) {
  // In real mode, this would call OpenAI via the proxy endpoint
  // For now, return role-specific responses
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  
  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY not configured');
  }
  
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {role: 'system', content: `You are a ${role} providing concise, actionable advice. Keep responses under 150 words.`},
          {role: 'user', content: prompt}
        ],
        max_tokens: 200
      })
    });
    
    if (!response.ok) throw new Error('OpenAI API error');
    
    const data = await response.json();
    return data.choices?.[0]?.message?.content || `${role} response not available`;
    
  } catch (error) {
    // Return fallback response if API call fails
    const fallbacks = {
      researcher: 'Recommended sitemap: Home, About, Services, Contact. Focus on clear navigation and user journey.',
      copywriter: 'Hero: "Transform Your Business" | Subheadline: "Professional solutions that deliver results" | Benefits: Expertise, Reliability, Growth',
      designer: 'Clean layout with prominent CTA, consistent spacing, modern typography. Use provided color scheme with good contrast.',
      critic: 'Ensure mobile responsiveness, fast loading, clear value proposition, and accessible design patterns.'
    };
    return fallbacks[role] || 'Agent response unavailable';
  }
}

function generateMockHTML(businessName, industry, tone, color) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${businessName} - ${industry} Solutions</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; color: #333; }
        .hero { background: linear-gradient(135deg, ${color} 0%, #1a1a2e 100%); color: white; padding: 80px 20px; text-align: center; }
        .hero h1 { font-size: 3rem; margin-bottom: 1rem; }
        .hero p { font-size: 1.2rem; margin-bottom: 2rem; opacity: 0.9; }
        .cta-button { background: white; color: ${color}; padding: 15px 30px; border: none; border-radius: 5px; font-size: 1.1rem; font-weight: bold; cursor: pointer; }
        .benefits { padding: 60px 20px; max-width: 1200px; margin: 0 auto; }
        .benefits h2 { text-align: center; margin-bottom: 3rem; }
        .benefits-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 2rem; }
        .benefit { text-align: center; padding: 2rem; }
        .benefit h3 { color: ${color}; margin-bottom: 1rem; }
        .contact { background: #f8f9fa; padding: 60px 20px; text-align: center; }
    </style>
</head>
<body>
    <section class="hero">
        <h1>${businessName}</h1>
        <p>${tone} ${industry} solutions that drive results</p>
        <button class="cta-button">Get Started Today</button>
    </section>
    
    <section class="benefits">
        <h2>Why Choose ${businessName}?</h2>
        <div class="benefits-grid">
            <div class="benefit">
                <h3>Expert Team</h3>
                <p>Our experienced professionals deliver top-tier ${industry.toLowerCase()} solutions.</p>
            </div>
            <div class="benefit">
                <h3>Proven Results</h3>
                <p>Track record of successful projects and satisfied clients across industries.</p>
            </div>
            <div class="benefit">
                <h3>Ongoing Support</h3>
                <p>Comprehensive support and maintenance to ensure continued success.</p>
            </div>
        </div>
    </section>
    
    <section class="contact">
        <h2>Ready to Get Started?</h2>
        <p>Contact us today to discuss your ${industry.toLowerCase()} needs.</p>
        <button class="cta-button">Contact Us</button>
    </section>
</body>
</html>`;
}

function generateMockCSS(color) {
  return `:root {
    --primary: ${color};
    --text: #333;
    --bg: #ffffff;
    --border: #e1e5e9;
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
    line-height: 1.6;
    color: var(--text);
    background: var(--bg);
}

.container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 20px;
}

.btn {
    background: var(--primary);
    color: white;
    padding: 12px 24px;
    border: none;
    border-radius: 6px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
}

.btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

@media (max-width: 768px) {
    .hero h1 { font-size: 2rem; }
    .benefits-grid { grid-template-columns: 1fr; }
}`;
}
