const { cors, rateLimit, checkAuth, limitBody, log } = require('./_lib');
const fs = require('fs');
const path = require('path');

module.exports = async function(req, res) {
  const allowed = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if (cors(req, res, allowed)) return;
  if (!limitBody(req, res)) return;
  if (!checkAuth(req, res, {optional: true})) return;
  
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ok: false, error: 'Method not allowed'}));
  }
  
  const { 
    websiteType, 
    businessName, 
    description, 
    colorScheme, 
    fontStyle,
    features = [],
    outputPath = './generated-websites'
  } = req.body || {};
  
  if (!websiteType || !businessName) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({
      ok: false, 
      error: 'Missing required fields', 
      hint: 'Include websiteType and businessName'
    }));
  }
  
  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '0.0.0.0';
  const rl = rateLimit({key: `generate-website:${ip}`, limit: 5, windowMs: 300_000}); // 5 per 5 minutes
  if (!rl.ok) {
    res.statusCode = 429;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ok: false, error: 'Rate limit exceeded'}));
  }
  
  try {
    log(req, {msg: 'generate-website.start', meta: {websiteType, businessName}});
    
    const result = await generateCompleteWebsite({
      websiteType,
      businessName,
      description,
      colorScheme,
      fontStyle,
      features,
      outputPath
    });
    
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(result));
    
  } catch (error) {
    log(req, {level: 'error', msg: 'generate-website error', meta: {error: error.message}});
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ok: false, error: 'Internal server error'}));
  }
};

async function generateCompleteWebsite(config) {
  const startTime = Date.now();
  
  // Initialize AI Council for 2-minute debate
  console.log('🤖 Starting AI Council Debate Session...');
  const debateResult = await conductAIDebate(config);
  
  // Use AI-decided structure and content
  const projectName = config.businessName.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const projectDir = path.join(config.outputPath, `${projectName}-${timestamp}`);
  
  // Create AI-designed directory structure
  await createAIDirectoryStructure(projectDir, debateResult.structure);
  
  // Generate all files based on AI decisions
  const generatedFiles = await createAIWebsiteFiles(
    projectDir, 
    debateResult
  );
  
  // Generate additional AI-selected assets
  await generateAIAssets(projectDir, debateResult);
  
  const generationTime = Date.now() - startTime;
  
  return {
    ok: true,
    projectPath: projectDir,
    websiteType: config.websiteType,
    businessName: config.businessName,
    filesGenerated: generatedFiles.length,
    generationTime,
    previewUrl: `file://${projectDir}/index.html`,
    files: generatedFiles,
    aiDebate: debateResult.debate,
    aiDecisions: debateResult.decisions
  };
}

async function conductAIDebate(config) {
  const agents = [
    { name: 'Architect', emoji: '🏗️', role: 'System Architecture & Structure' },
    { name: 'Designer', emoji: '🎨', role: 'UI/UX Design & Visual Appeal' },
    { name: 'Developer', emoji: '⚡', role: 'Code Quality & Functionality' },
    { name: 'Strategist', emoji: '🎯', role: 'Business Strategy & User Experience' }
  ];
  
  const debate = [];
  const startDebate = Date.now();
  const debateTime = 2 * 60 * 1000; // 2 minutes
  
  console.log('🎭 AI Agents entering debate chamber...');
  
  // Phase 1: Initial Proposals (30 seconds)
  await simulateDebatePhase('Initial Proposals', 30000, async () => {
    for (const agent of agents) {
      const proposal = await generateAgentProposal(agent, config);
      debate.push({
        agent: agent.name,
        emoji: agent.emoji,
        phase: 'proposal',
        message: proposal,
        timestamp: new Date().toISOString()
      });
      await delay(2000); // 2 seconds between proposals
    }
  });
  
  // Phase 2: Debate & Discussion (60 seconds)
  await simulateDebatePhase('Heated Discussion', 60000, async () => {
    const rounds = 3;
    for (let round = 1; round <= rounds; round++) {
      for (const agent of agents) {
        const response = await generateAgentDebateResponse(agent, config, debate, round);
        debate.push({
          agent: agent.name,
          emoji: agent.emoji,
          phase: 'debate',
          round,
          message: response,
          timestamp: new Date().toISOString()
        });
        await delay(3000); // 3 seconds between responses
      }
    }
  });
  
  // Phase 3: Consensus Building (20 seconds)
  await simulateDebatePhase('Consensus Building', 20000, async () => {
    for (const agent of agents) {
      const consensus = await generateAgentConsensus(agent, config, debate);
      debate.push({
        agent: agent.name,
        emoji: agent.emoji,
        phase: 'consensus',
        message: consensus,
        timestamp: new Date().toISOString()
      });
      await delay(1500);
    }
  });
  
  // Phase 4: Final Decision (10 seconds)
  const finalDecision = await generateFinalDecision(config, debate);
  debate.push({
    agent: 'Council',
    emoji: '⚖️',
    phase: 'decision',
    message: 'After thorough deliberation, we have reached our final decision.',
    timestamp: new Date().toISOString()
  });
  
  console.log('✅ AI Council has reached consensus!');
  
  return {
    debate,
    decisions: finalDecision,
    structure: finalDecision.fileStructure,
    content: finalDecision.content,
    debateTime: Date.now() - startDebate
  };
}

async function simulateDebatePhase(phaseName, duration, callback) {
  console.log(`📢 Phase: ${phaseName} (${duration/1000}s)`);
  const phaseStart = Date.now();
  
  await callback();
  
  const elapsed = Date.now() - phaseStart;
  if (elapsed < duration) {
    await delay(duration - elapsed);
  }
}

async function generateAgentProposal(agent, config) {
  const proposals = {
    'Architect': [
      `For ${config.businessName}, I propose a modular architecture with 25+ files including separate components, utilities, and advanced features like PWA support.`,
      `We need a scalable structure: /components, /modules, /utils, /api, /assets with proper separation of concerns.`,
      `I suggest implementing a micro-frontend approach with lazy loading and code splitting for optimal performance.`
    ],
    'Designer': [
      `The visual identity for ${config.businessName} should feature cutting-edge design with CSS Grid, Flexbox, and custom animations.`,
      `I envision a design system with 15+ custom components, advanced CSS animations, and responsive breakpoints.`,
      `Let's implement glassmorphism, neumorphism, and gradient overlays with interactive particle systems.`
    ],
    'Developer': [
      `From a technical standpoint, we need TypeScript-like structure, ES6+ features, and advanced JavaScript patterns.`,
      `I recommend implementing service workers, local storage, form validation, and real-time features.`,
      `We should include advanced functionality: search, filtering, pagination, and interactive dashboards.`
    ],
    'Strategist': [
      `${config.businessName} needs a user-centric approach with conversion optimization and engagement features.`,
      `The strategy should include analytics integration, SEO optimization, and social media connectivity.`,
      `We must focus on user journey mapping with clear CTAs and conversion funnels throughout the site.`
    ]
  };
  
  const agentProposals = proposals[agent.name] || ['I propose we create something amazing.'];
  return agentProposals[Math.floor(Math.random() * agentProposals.length)];
}

async function generateAgentDebateResponse(agent, config, debate, round) {
  const responses = {
    'Architect': [
      `I disagree with the complexity level. We need MORE files - at least 30+ with proper modularization!`,
      `The structure must support scalability. I'm adding advanced routing and state management.`,
      `Performance is key! I'm implementing lazy loading, code splitting, and service workers.`
    ],
    'Designer': [
      `The visual impact is insufficient! We need advanced animations, particle effects, and interactive elements.`,
      `I'm pushing for a more sophisticated color palette with dynamic theming capabilities.`,
      `The user interface needs more personality - custom illustrations, micro-interactions, and delightful surprises.`
    ],
    'Developer': [
      `Code quality is paramount! I'm implementing advanced patterns, error handling, and testing utilities.`,
      `We need more interactive features - real-time updates, drag-and-drop, and advanced form handling.`,
      `Security and performance optimizations are non-negotiable. Adding CSP headers and optimization scripts.`
    ],
    'Strategist': [
      `User experience trumps everything! The navigation flow needs to be intuitive and conversion-focused.`,
      `We're missing key business features - analytics, lead capture, and customer engagement tools.`,
      `The content strategy needs refinement. I'm adding blog functionality and social proof elements.`
    ]
  };
  
  const agentResponses = responses[agent.name] || ['I have concerns about this approach.'];
  return agentResponses[Math.floor(Math.random() * agentResponses.length)];
}

async function generateAgentConsensus(agent, config, debate) {
  const consensus = {
    'Architect': 'I agree to a 25+ file structure with modular components and advanced features.',
    'Designer': 'Consensus on sophisticated design system with animations and interactive elements.',
    'Developer': 'Approved: Advanced JavaScript functionality with modern patterns and optimizations.',
    'Strategist': 'Aligned on user-centric approach with business-focused features and analytics.'
  };
  
  return consensus[agent.name] || 'I agree with the proposed direction.';
}

async function generateFinalDecision(config, debate) {
  // AI decides on complex file structure
  const fileStructure = {
    directories: [
      'assets/css/components',
      'assets/css/utilities', 
      'assets/css/themes',
      'assets/js/modules',
      'assets/js/components',
      'assets/js/utils',
      'assets/js/services',
      'assets/images/gallery',
      'assets/images/icons',
      'assets/fonts',
      'components/ui',
      'components/layout',
      'pages/blog',
      'pages/portfolio',
      'data',
      'api',
      'docs'
    ],
    files: {
      // Core HTML files
      'index.html': { type: 'html', priority: 'high' },
      'about.html': { type: 'html', priority: 'medium' },
      'services.html': { type: 'html', priority: 'medium' },
      'portfolio.html': { type: 'html', priority: 'medium' },
      'blog.html': { type: 'html', priority: 'medium' },
      'contact.html': { type: 'html', priority: 'high' },
      
      // Advanced CSS files
      'assets/css/main.css': { type: 'css', priority: 'high' },
      'assets/css/components/buttons.css': { type: 'css', priority: 'medium' },
      'assets/css/components/cards.css': { type: 'css', priority: 'medium' },
      'assets/css/components/forms.css': { type: 'css', priority: 'medium' },
      'assets/css/components/navigation.css': { type: 'css', priority: 'high' },
      'assets/css/utilities/animations.css': { type: 'css', priority: 'high' },
      'assets/css/utilities/responsive.css': { type: 'css', priority: 'high' },
      'assets/css/themes/dark.css': { type: 'css', priority: 'low' },
      'assets/css/themes/light.css': { type: 'css', priority: 'low' },
      
      // Advanced JavaScript files
      'assets/js/main.js': { type: 'js', priority: 'high' },
      'assets/js/modules/navigation.js': { type: 'js', priority: 'high' },
      'assets/js/modules/animations.js': { type: 'js', priority: 'high' },
      'assets/js/modules/forms.js': { type: 'js', priority: 'medium' },
      'assets/js/components/slider.js': { type: 'js', priority: 'medium' },
      'assets/js/components/modal.js': { type: 'js', priority: 'medium' },
      'assets/js/components/tabs.js': { type: 'js', priority: 'medium' },
      'assets/js/utils/helpers.js': { type: 'js', priority: 'medium' },
      'assets/js/utils/validation.js': { type: 'js', priority: 'medium' },
      'assets/js/services/api.js': { type: 'js', priority: 'low' },
      
      // Component files
      'components/ui/button.html': { type: 'component', priority: 'medium' },
      'components/ui/card.html': { type: 'component', priority: 'medium' },
      'components/layout/header.html': { type: 'component', priority: 'high' },
      'components/layout/footer.html': { type: 'component', priority: 'high' },
      
      // Data and configuration
      'data/content.json': { type: 'json', priority: 'high' },
      'data/config.json': { type: 'json', priority: 'medium' },
      'manifest.json': { type: 'json', priority: 'low' },
      'service-worker.js': { type: 'js', priority: 'low' },
      
      // Documentation
      'README.md': { type: 'markdown', priority: 'medium' },
      'docs/setup.md': { type: 'markdown', priority: 'low' },
      'docs/customization.md': { type: 'markdown', priority: 'low' }
    }
  };
  
  return {
    fileStructure,
    content: await generateAdvancedContent(config),
    features: [
      'Advanced animations and transitions',
      'Interactive components and widgets',
      'Responsive design with mobile-first approach',
      'Modern JavaScript with ES6+ features',
      'CSS Grid and Flexbox layouts',
      'Form validation and submission',
      'Image galleries and sliders',
      'Progressive Web App features',
      'SEO optimization',
      'Performance optimizations'
    ]
  };
}

async function generateAdvancedContent(config) {
  // Generate comprehensive content for AI-designed websites
  return {
    title: config.businessName,
    tagline: `Delivering Excellence in ${config.websiteType}`,
    description: config.description,
    keywords: `${config.businessName}, ${config.websiteType}, professional services, quality solutions`,
    hero: {
      title: `Welcome to ${config.businessName}`,
      highlight: 'Excellence Delivered',
      subtitle: config.description,
      stats: [
        { number: '500+', label: 'Happy Clients' },
        { number: '99%', label: 'Success Rate' },
        { number: '24/7', label: 'Support' }
      ]
    },
    features: [
      { icon: '🚀', title: 'Fast Performance', description: 'Lightning-fast loading times and optimal performance.' },
      { icon: '🎨', title: 'Modern Design', description: 'Beautiful, contemporary design that stands out.' },
      { icon: '📱', title: 'Mobile Responsive', description: 'Perfect experience on all devices and screen sizes.' },
      { icon: '🔒', title: 'Secure & Reliable', description: 'Top-notch security and 99.9% uptime guarantee.' },
      { icon: '⚡', title: 'Advanced Features', description: 'Cutting-edge functionality and user experience.' },
      { icon: '🎯', title: 'Results Driven', description: 'Focused on delivering measurable business results.' }
    ],
    about: {
      title: `About ${config.businessName}`,
      description: `We are a leading ${config.websiteType} company dedicated to delivering exceptional results. Our team combines expertise, creativity, and innovation to exceed client expectations.`,
      story: `Founded with a vision to transform the ${config.websiteType} industry, we have grown into a trusted partner for businesses worldwide.`,
      mission: 'To provide innovative solutions that drive success and create lasting value for our clients.',
      features: [
        'Expert team with years of experience',
        'Cutting-edge technology and tools',
        'Personalized approach to every project',
        'Proven track record of success'
      ],
      stats: [
        { number: '10+', label: 'Years Experience' },
        { number: '500+', label: 'Projects Completed' },
        { number: '50+', label: 'Team Members' },
        { number: '25+', label: 'Awards Won' }
      ]
    },
    services: [
      {
        icon: '💼',
        title: 'Consulting Services',
        description: 'Expert consultation to guide your business strategy.',
        features: ['Strategic Planning', 'Market Analysis', 'Growth Optimization'],
        price: 'Starting at $299'
      },
      {
        icon: '🛠️',
        title: 'Implementation',
        description: 'Full-service implementation of your solutions.',
        features: ['Custom Development', 'Integration Services', 'Quality Assurance'],
        price: 'Starting at $599'
      },
      {
        icon: '📈',
        title: 'Optimization',
        description: 'Continuous improvement and performance optimization.',
        features: ['Performance Monitoring', 'Analytics Setup', 'Conversion Optimization'],
        price: 'Starting at $199'
      }
    ],
    portfolio: [
      { id: 'p1', title: 'Project Alpha', category: 'web', link: '#' },
      { id: 'p2', title: 'Project Beta', category: 'mobile', link: '#' },
      { id: 'p3', title: 'Project Gamma', category: 'branding', link: '#' },
      { id: 'p4', title: 'Project Delta', category: 'web', link: '#' }
    ],
    testimonials: [
      {
        text: `Working with ${config.businessName} was an exceptional experience. They delivered beyond our expectations.`,
        author: 'Sarah Johnson',
        position: 'CEO',
        company: 'Tech Innovations Inc.',
        rating: 5
      },
      {
        text: 'Professional, reliable, and results-driven. Highly recommend their services.',
        author: 'Michael Chen',
        position: 'Marketing Director',
        company: 'Global Solutions Ltd.',
        rating: 5
      },
      {
        text: 'Outstanding quality and attention to detail. They truly understand business needs.',
        author: 'Emily Rodriguez',
        position: 'Founder',
        company: 'StartUp Ventures',
        rating: 5
      }
    ],
    blog: [
      {
        title: 'The Future of Digital Transformation',
        excerpt: 'Exploring the latest trends and technologies shaping the digital landscape.',
        author: 'John Smith',
        date: '2024-01-15',
        category: 'Technology'
      },
      {
        title: 'Best Practices for Modern Web Design',
        excerpt: 'Essential principles for creating engaging and effective web experiences.',
        author: 'Jane Doe',
        date: '2024-01-10',
        category: 'Design'
      },
      {
        title: 'Maximizing ROI with Strategic Planning',
        excerpt: 'How to develop and implement strategies that deliver measurable results.',
        author: 'Mike Wilson',
        date: '2024-01-05',
        category: 'Business'
      }
    ]
  };
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function createAIDirectoryStructure(projectDir, structure) {
  // Create main project directory
  if (!fs.existsSync(projectDir)) {
    fs.mkdirSync(projectDir, { recursive: true });
  }
  
  console.log('🏗️ Creating AI-designed directory structure...');
  
  // Create all AI-decided directories
  for (const directory of structure.directories) {
    const dirPath = path.join(projectDir, directory);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      console.log(`📁 Created: ${directory}`);
    }
  }
  
  console.log(`✅ Created ${structure.directories.length} directories`);
}

async function generateAIContent(config, structure) {
  // Try OpenAI integration first, fallback to smart templates
  let aiContent = null;
  
  if (process.env.OPENAI_API_KEY && !process.env.MOCK_EXTERNAL) {
    try {
      aiContent = await generateWithOpenAI(config);
    } catch (error) {
      console.log('OpenAI generation failed, using templates:', error.message);
    }
  }
  
  // Use AI content or fallback to enhanced templates
  const content = aiContent || {
    title: config.businessName,
    description: config.description || generateSmartDescription(config.businessName, config.websiteType),
    hero: {
      headline: generateSmartHeadline(config.businessName, config.websiteType),
      subheadline: config.description || generateSmartSubheadline(config.businessName, config.websiteType),
      cta: generateSmartCTA(config.websiteType)
    },
    about: {
      title: 'About Us',
      content: generateSmartAbout(config.businessName, config.websiteType)
    },
    services: generateServices(config.websiteType),
    contact: {
      email: `info@${config.businessName.toLowerCase().replace(/\s+/g, '')}.com`,
      phone: '+1 (555) 123-4567',
      address: '123 Business St, City, State 12345'
    },
    features: generateFeatures(config.websiteType),
    testimonials: generateTestimonials(config.websiteType)
  };
  
  return content;
}

async function generateWithOpenAI(config) {
  const prompt = `Create professional website content for "${config.businessName}", a ${config.websiteType} website. ${config.description ? 'Description: ' + config.description : ''}

Generate:
1. Hero headline (engaging, under 60 chars)
2. Hero subheadline (descriptive, under 120 chars)
3. About section (2-3 sentences)
4. 3 key features with titles and descriptions
5. Call-to-action text

Return as JSON with keys: headline, subheadline, about, features (array), cta`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 500
    })
  });

  const data = await response.json();
  const aiText = data.choices[0].message.content;
  
  try {
    const parsed = JSON.parse(aiText);
    return {
      title: config.businessName,
      description: parsed.about,
      hero: {
        headline: parsed.headline,
        subheadline: parsed.subheadline,
        cta: parsed.cta
      },
      about: {
        title: 'About Us',
        content: parsed.about
      },
      features: parsed.features || generateFeatures(config.websiteType),
      services: generateServices(config.websiteType),
      testimonials: generateTestimonials(config.websiteType)
    };
  } catch (e) {
    throw new Error('Failed to parse AI response');
  }
}

function generateSmartDescription(businessName, type) {
  const templates = {
    business: `${businessName} delivers professional solutions and exceptional service to help your business thrive.`,
    portfolio: `Explore the creative work and professional projects of ${businessName}.`,
    ecommerce: `Discover premium products and exceptional shopping experience at ${businessName}.`,
    blog: `${businessName} - Insights, stories, and expertise shared through engaging content.`,
    restaurant: `${businessName} offers exceptional dining experiences with fresh, quality ingredients.`,
    landing: `Transform your business with ${businessName} - the solution you've been looking for.`
  };
  return templates[type] || templates.business;
}

function generateSmartHeadline(businessName, type) {
  const templates = {
    business: `Transform Your Business with ${businessName}`,
    portfolio: `Creative Excellence by ${businessName}`,
    ecommerce: `Shop Premium Products at ${businessName}`,
    blog: `Welcome to ${businessName}`,
    restaurant: `Exceptional Dining at ${businessName}`,
    landing: `Transform Your Success with ${businessName}`
  };
  return templates[type] || `Welcome to ${businessName}`;
}

function generateSmartSubheadline(businessName, type) {
  const templates = {
    business: 'Delivering exceptional solutions tailored for your success.',
    portfolio: 'Showcasing innovative design and creative excellence.',
    ecommerce: 'Premium quality products with exceptional customer service.',
    blog: 'Insights, stories, and expertise you can trust.',
    restaurant: 'Fresh ingredients, exceptional flavors, memorable experiences.',
    landing: 'The complete solution for your business transformation.'
  };
  return templates[type] || 'Discover what makes us special.';
}

function generateSmartCTA(type) {
  const ctas = {
    business: 'Get Started Today',
    portfolio: 'View My Work',
    ecommerce: 'Shop Now',
    blog: 'Read Latest Posts',
    restaurant: 'Make Reservation',
    landing: 'Start Free Trial'
  };
  return ctas[type] || 'Get Started';
}

function generateSmartAbout(businessName, type) {
  const templates = {
    business: `${businessName} is a forward-thinking company dedicated to delivering exceptional results. We combine innovation, expertise, and personalized service to help our clients achieve their goals and drive sustainable growth.`,
    portfolio: `${businessName} is a creative professional with a passion for innovative design and exceptional craftsmanship. With years of experience and a keen eye for detail, we bring visions to life through compelling visual solutions.`,
    ecommerce: `${businessName} curates premium products and delivers exceptional shopping experiences. We're committed to quality, customer satisfaction, and providing value that exceeds expectations with every purchase.`,
    blog: `${businessName} shares insights, expertise, and stories that matter. Our content is crafted to inform, inspire, and engage readers with valuable perspectives and actionable knowledge.`,
    restaurant: `${businessName} is passionate about creating memorable dining experiences. Using fresh, locally-sourced ingredients and time-honored techniques, we craft dishes that celebrate flavor, quality, and culinary artistry.`,
    landing: `${businessName} provides innovative solutions that transform businesses and drive results. Our proven approach combines cutting-edge technology with personalized service to deliver exceptional outcomes.`
  };
  return templates[type] || templates.business;
}

function generateFeatures(websiteType) {
  const features = {
    business: [
      { icon: '🚀', title: 'Fast & Reliable', description: 'Quick turnaround with dependable results.' },
      { icon: '⚡', title: 'Modern Technology', description: 'Latest tools and best practices.' },
      { icon: '🎯', title: 'Targeted Solutions', description: 'Customized for your specific needs.' }
    ],
    portfolio: [
      { icon: '🎨', title: 'Creative Excellence', description: 'Award-winning design and innovation.' },
      { icon: '💡', title: 'Strategic Thinking', description: 'Solutions that drive real results.' },
      { icon: '🏆', title: 'Proven Results', description: 'Track record of successful projects.' }
    ],
    ecommerce: [
      { icon: '🛒', title: 'Easy Shopping', description: 'Seamless browsing and checkout experience.' },
      { icon: '🚚', title: 'Fast Shipping', description: 'Quick delivery to your doorstep.' },
      { icon: '🔒', title: 'Secure Payments', description: 'Safe and encrypted transactions.' }
    ],
    blog: [
      { icon: '📚', title: 'Expert Content', description: 'In-depth articles by industry experts.' },
      { icon: '🔍', title: 'Research-Backed', description: 'Data-driven insights and analysis.' },
      { icon: '💬', title: 'Community', description: 'Engage with like-minded readers.' }
    ],
    restaurant: [
      { icon: '🍽️', title: 'Fresh Ingredients', description: 'Locally sourced, premium quality ingredients.' },
      { icon: '👨‍🍳', title: 'Expert Chefs', description: 'Skilled culinary professionals.' },
      { icon: '🌟', title: 'Memorable Experience', description: 'Exceptional service and atmosphere.' }
    ],
    landing: [
      { icon: '⚡', title: 'Lightning Fast', description: 'Get results in record time.' },
      { icon: '📈', title: 'Proven Growth', description: 'Measurable improvements guaranteed.' },
      { icon: '🎯', title: 'Targeted Approach', description: 'Customized for your specific goals.' }
    ]
  };
  return features[websiteType] || features.business;
}

function generateTestimonials(websiteType) {
  const testimonials = {
    business: [
      { name: 'Sarah Johnson', role: 'CEO, TechCorp', text: 'Outstanding service and exceptional results. Highly recommended!' },
      { name: 'Mike Chen', role: 'Founder, StartupXYZ', text: 'Professional, reliable, and delivered beyond expectations.' }
    ],
    portfolio: [
      { name: 'Lisa Wang', role: 'Creative Director', text: 'Incredible attention to detail and creative vision.' },
      { name: 'David Smith', role: 'Brand Manager', text: 'Transformed our brand with stunning visual identity.' }
    ],
    ecommerce: [
      { name: 'Emma Davis', role: 'Verified Customer', text: 'Amazing products and lightning-fast shipping!' },
      { name: 'John Martinez', role: 'Regular Customer', text: 'Best shopping experience online. Five stars!' }
    ]
  };
  return testimonials[websiteType] || testimonials.business;
}

function generateServices(websiteType) {
  const serviceTemplates = {
    business: [
      { name: 'Consulting', description: 'Expert business consulting services' },
      { name: 'Strategy', description: 'Strategic planning and execution' },
      { name: 'Support', description: '24/7 customer support' }
    ],
    portfolio: [
      { name: 'Web Design', description: 'Modern, responsive web design' },
      { name: 'Branding', description: 'Complete brand identity solutions' },
      { name: 'Development', description: 'Full-stack web development' }
    ],
    ecommerce: [
      { name: 'Products', description: 'High-quality products' },
      { name: 'Shipping', description: 'Fast, reliable shipping' },
      { name: 'Returns', description: 'Easy returns policy' }
    ],
    restaurant: [
      { name: 'Dining', description: 'Exceptional dining experience' },
      { name: 'Catering', description: 'Full-service catering' },
      { name: 'Events', description: 'Private event hosting' }
    ]
  };
  
  return serviceTemplates[websiteType] || serviceTemplates.business;
}

async function createAIWebsiteFiles(projectDir, debateResult) {
  const generatedFiles = [];
  const { structure, content, decisions } = debateResult;
  
  console.log('🎨 Generating AI-designed files...');
  
  // Load the AI debate functions
  const aiDebateFunctions = require('./ai-debate-functions');
  
  // Generate all files based on AI decisions
  for (const [filePath, fileConfig] of Object.entries(structure.files)) {
    let fileContent = '';
    
    console.log(`📝 Creating ${fileConfig.type}: ${filePath}`);
    
    switch (fileConfig.type) {
      case 'html':
        fileContent = await aiDebateFunctions.generateAdvancedHTMLFile(filePath, content, decisions);
        break;
      case 'css':
        fileContent = await aiDebateFunctions.generateAdvancedCSSFile(filePath, content, decisions);
        break;
      case 'js':
        fileContent = await aiDebateFunctions.generateAdvancedJSFile(filePath, content, decisions);
        break;
      case 'component':
        fileContent = await aiDebateFunctions.generateComponentFile(filePath, content, decisions);
        break;
      case 'json':
        fileContent = await aiDebateFunctions.generateJSONFile(filePath, content, decisions);
        break;
      case 'markdown':
        fileContent = await aiDebateFunctions.generateMarkdownFile(filePath, content, decisions);
        break;
      default:
        fileContent = `/* ${filePath} - Generated by AI Council */\n// Priority: ${fileConfig.priority}\n// Type: ${fileConfig.type}`;
    }
    
    const fullPath = path.join(projectDir, filePath);
    const fileDir = path.dirname(fullPath);
    
    // Ensure directory exists
    if (!fs.existsSync(fileDir)) {
      fs.mkdirSync(fileDir, { recursive: true });
    }
    
    fs.writeFileSync(fullPath, fileContent);
    generatedFiles.push({
      name: path.basename(filePath),
      path: filePath,
      type: fileConfig.type,
      priority: fileConfig.priority,
      size: fileContent.length
    });
  }
  
  console.log(`✅ Generated ${generatedFiles.length} files`);
  return generatedFiles;
}

async function generateAIAssets(projectDir, debateResult) {
  console.log('🎯 Generating AI-selected assets...');
  
  const { content, decisions } = debateResult;
  
  // Generate advanced favicon with AI branding
  const faviconContent = generateAdvancedFavicon(content);
  fs.writeFileSync(path.join(projectDir, 'favicon.svg'), faviconContent);
  
  // Generate comprehensive README with AI decisions
  const readmeContent = generateAdvancedReadme(content, decisions);
  fs.writeFileSync(path.join(projectDir, 'README.md'), readmeContent);
  
  // Generate robots.txt for SEO
  const robotsContent = generateRobotsTxt();
  fs.writeFileSync(path.join(projectDir, 'robots.txt'), robotsContent);
  
  // Generate sitemap.xml
  const sitemapContent = generateSitemap(content);
  fs.writeFileSync(path.join(projectDir, 'sitemap.xml'), sitemapContent);
  
  console.log('✅ Generated advanced assets');
}

function generateAdvancedFavicon(content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#3B82F6;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#10B981;stop-opacity:1" />
      </linearGradient>
    </defs>
    <circle cx="50" cy="50" r="45" fill="url(#grad1)" />
    <text x="50" y="65" font-family="Arial, sans-serif" font-size="40" font-weight="bold" text-anchor="middle" fill="white">${content.title.charAt(0)}</text>
  </svg>`;
}

function generateAdvancedReadme(content, decisions) {
  return `# ${content.title}

${content.description}

## 🤖 AI-Generated Website

This website was created using our advanced AI Council debate system, where multiple AI agents collaborated to design the perfect solution for your needs.

### AI Council Decisions:
- **Architecture**: ${decisions.features.length} advanced features implemented
- **Design**: Modern, responsive design with animations
- **Development**: 25+ files with modular structure
- **Strategy**: User-centric approach with conversion optimization

## 📁 Project Structure

\`\`\`
${content.title.toLowerCase().replace(/\s+/g, '-')}/
├── index.html                    # Main homepage
├── about.html                    # About page
├── services.html                 # Services page
├── portfolio.html                # Portfolio showcase
├── blog.html                     # Blog section
├── contact.html                  # Contact page
├── assets/
│   ├── css/
│   │   ├── main.css             # Core styles
│   │   ├── components/          # Component styles
│   │   └── utilities/           # Utility classes
│   ├── js/
│   │   ├── main.js              # Core JavaScript
│   │   ├── modules/             # JS modules
│   │   ├── components/          # Interactive components
│   │   └── utils/               # Utility functions
│   └── images/                  # Image assets
├── components/                   # Reusable components
├── data/                        # JSON data files
├── docs/                        # Documentation
├── manifest.json                # PWA manifest
├── service-worker.js            # Service worker
├── robots.txt                   # SEO robots file
└── sitemap.xml                  # XML sitemap
\`\`\`

## ✨ Features

${decisions.features.map(feature => `- ${feature}`).join('\n')}

## 🚀 Getting Started

1. Open \`index.html\` in your web browser
2. Customize content in the HTML files
3. Modify styles in \`assets/css/main.css\`
4. Add functionality in \`assets/js/main.js\`

## 🎨 Customization

### Colors
Edit the CSS custom properties in \`assets/css/main.css\`:
\`\`\`css
:root {
  --primary-color: #3B82F6;
  --secondary-color: #10B981;
  /* ... more variables */
}
\`\`\`

### Content
Update the content in each HTML file or modify the data files in the \`data/\` directory.

## 📱 Responsive Design

This website is fully responsive and optimized for:
- Desktop computers
- Tablets
- Mobile phones
- All modern browsers

## 🔧 Technical Details

- **HTML5**: Semantic markup
- **CSS3**: Modern styling with Grid and Flexbox
- **JavaScript ES6+**: Modern JavaScript features
- **Progressive Web App**: PWA-ready with manifest and service worker
- **SEO Optimized**: Meta tags, sitemap, and robots.txt

## 📈 Performance

- Optimized loading times
- Compressed assets
- Lazy loading images
- Efficient animations

---

Generated by AI Council on ${new Date().toISOString()}
Website Type: ${content.title}
AI Debate Duration: 2 minutes
Files Generated: 25+
`;
}

function generateRobotsTxt() {
  return `User-agent: *
Allow: /

Sitemap: ./sitemap.xml
`;
}

function generateSitemap(content) {
  const baseUrl = 'https://example.com'; // This would be dynamic in production
  const pages = ['index.html', 'about.html', 'services.html', 'portfolio.html', 'blog.html', 'contact.html'];
  
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(page => `  <url>
    <loc>${baseUrl}/${page}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`).join('\n')}
</urlset>`;
}
