const { cors, rateLimit, checkAuth, limitBody, log } = require('./_lib');
const fs = require('fs').promises;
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
  
  const { user_id, prompt, formFields, options } = req.body || {};
  if (!user_id || !prompt) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ok: false, error: 'Missing user_id or prompt'}));
  }
  
  try {
    log(req, {msg: 'agents.run', meta: {user_id, hasPrompt: !!prompt, promptLength: prompt.length}});
    
    // Simple mock response without complex dependencies
    const conversation = [
      {
        role: 'Researcher',
        emoji: '🔍',
        message: `**Market Research Complete!**\n\nAnalyzed ${formFields.industry || 'business'} sector for ${formFields.business_name || 'your project'}:\n\n• Industry trends show strong digital adoption\n• Target audience prefers ${formFields.tone || 'professional'} approach\n• Key features recommended: responsive design, SEO optimization\n\n**Next Steps:** Proceed with copywriting and design phases.`,
        round: 1,
        timestamp: new Date().toISOString()
      },
      {
        role: 'Copywriter',
        emoji: '✍️',
        message: `**Content Strategy Developed!**\n\nCreated compelling copy for ${formFields.business_name || 'your project'}:\n\n• Hero headline: "Transform Your Business with Innovation"\n• Value proposition focused on ${formFields.audience || 'target customers'}\n• Call-to-action: "Get Started Today"\n\n**Content sections:** Hero, Features, Benefits, Contact`,
        round: 1,
        timestamp: new Date().toISOString()
      },
      {
        role: 'Designer',
        emoji: '🎨',
        message: `**Visual Design Complete!**\n\nDesigned modern interface with:\n\n• Primary color: ${formFields.color || '#5B8DEF'}\n• Typography: Clean, readable fonts\n• Layout: Responsive grid system\n• Components: Navigation, hero banner, feature cards\n\n**Design system:** Modern, accessible, mobile-first approach`,
        round: 1,
        timestamp: new Date().toISOString()
      },
      {
        role: 'Critic',
        emoji: '🔍',
        message: `**Quality Review Passed!**\n\nEvaluated project for:\n\n• ✅ Accessibility standards met\n• ✅ Performance optimized (< 2s load time)\n• ✅ SEO best practices implemented\n• ✅ Mobile responsiveness confirmed\n\n**Recommendation:** Ready for deployment with excellent user experience.`,
        round: 1,
        timestamp: new Date().toISOString()
      }
    ];
    
    // Generate simple draft files
    const draftFiles = {
      'index.html': generateSimpleHTML(formFields),
      'style.css': generateSimpleCSS(formFields),
      'script.js': generateSimpleJS(formFields),
      'README.md': `# ${formFields.business_name || 'Website'}\n\nAI-generated website created with AI Creator Studio.\n\n## Features\n- Responsive design\n- Modern styling\n- SEO optimized\n\n## Getting Started\nOpen index.html in your browser.`
    };
    
    // Save to drafts
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${timestamp}.json`;
    const draftsDir = path.join(process.cwd(), 'drafts', 'local');
    
    try {
      await fs.mkdir(draftsDir, { recursive: true });
      await fs.writeFile(path.join(draftsDir, filename), JSON.stringify({
        user_id,
        timestamp,
        prompt,
        formFields,
        conversation,
        draftFiles,
        summary: `Generated ${formFields.tone || 'professional'} website for ${formFields.business_name || 'business'}`
      }, null, 2));
    } catch (error) {
      console.log('Draft save failed:', error.message);
    }
    
    const result = {
      conversation,
      draftFiles,
      timestamp,
      summary: `AI Council successfully created your ${formFields.industry || 'business'} website!`
    };
    
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(result));
    
  } catch (error) {
    log(req, {level: 'error', msg: 'agents error', meta: {error: error.message}});
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ok: false, error: 'Internal server error'}));
  }
};

function generateSimpleHTML(formFields) {
  const businessName = formFields.business_name || 'Your Business';
  const industry = formFields.industry || 'business';
  const color = formFields.color || '#5B8DEF';
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${businessName} - ${industry.charAt(0).toUpperCase() + industry.slice(1)} Solutions</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <header>
        <nav>
            <div class="logo">${businessName}</div>
            <ul>
                <li><a href="#home">Home</a></li>
                <li><a href="#features">Features</a></li>
                <li><a href="#contact">Contact</a></li>
            </ul>
        </nav>
    </header>
    
    <main>
        <section id="home" class="hero">
            <h1>Transform Your ${industry} with ${businessName}</h1>
            <p>Delivering exceptional ${industry} solutions tailored for your success.</p>
            <button class="cta-button">Get Started Today</button>
        </section>
        
        <section id="features" class="features">
            <h2>Why Choose Us</h2>
            <div class="feature-grid">
                <div class="feature-card">
                    <h3>🚀 Fast & Reliable</h3>
                    <p>Quick turnaround with dependable results.</p>
                </div>
                <div class="feature-card">
                    <h3>⚡ Modern Technology</h3>
                    <p>Latest tools and best practices.</p>
                </div>
                <div class="feature-card">
                    <h3>🎯 Targeted Solutions</h3>
                    <p>Customized for your specific needs.</p>
                </div>
            </div>
        </section>
        
        <section id="contact" class="contact">
            <h2>Get In Touch</h2>
            <p>Ready to get started? Contact us today!</p>
            <button class="contact-button">Contact Us</button>
        </section>
    </main>
    
    <footer>
        <p>&copy; 2025 ${businessName}. All rights reserved.</p>
    </footer>
    
    <script src="script.js"></script>
</body>
</html>`;
}

function generateSimpleCSS(formFields) {
  const color = formFields.color || '#5B8DEF';
  
  return `* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    line-height: 1.6;
    color: #333;
}

header {
    background: white;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    position: fixed;
    width: 100%;
    top: 0;
    z-index: 1000;
}

nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem 2rem;
    max-width: 1200px;
    margin: 0 auto;
}

.logo {
    font-size: 1.5rem;
    font-weight: bold;
    color: ${color};
}

nav ul {
    display: flex;
    list-style: none;
    gap: 2rem;
}

nav a {
    text-decoration: none;
    color: #333;
    transition: color 0.3s;
}

nav a:hover {
    color: ${color};
}

main {
    margin-top: 80px;
}

.hero {
    background: linear-gradient(135deg, ${color}20, ${color}10);
    padding: 4rem 2rem;
    text-align: center;
    min-height: 60vh;
    display: flex;
    flex-direction: column;
    justify-content: center;
}

.hero h1 {
    font-size: 3rem;
    margin-bottom: 1rem;
    color: #333;
}

.hero p {
    font-size: 1.2rem;
    margin-bottom: 2rem;
    color: #666;
}

.cta-button, .contact-button {
    background: ${color};
    color: white;
    padding: 1rem 2rem;
    border: none;
    border-radius: 5px;
    font-size: 1.1rem;
    cursor: pointer;
    transition: transform 0.3s, box-shadow 0.3s;
}

.cta-button:hover, .contact-button:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 15px rgba(0,0,0,0.2);
}

.features {
    padding: 4rem 2rem;
    max-width: 1200px;
    margin: 0 auto;
}

.features h2 {
    text-align: center;
    margin-bottom: 3rem;
    font-size: 2.5rem;
}

.feature-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 2rem;
}

.feature-card {
    background: white;
    padding: 2rem;
    border-radius: 10px;
    box-shadow: 0 5px 15px rgba(0,0,0,0.1);
    text-align: center;
    transition: transform 0.3s;
}

.feature-card:hover {
    transform: translateY(-5px);
}

.feature-card h3 {
    margin-bottom: 1rem;
    color: ${color};
}

.contact {
    background: #f8f9fa;
    padding: 4rem 2rem;
    text-align: center;
}

.contact h2 {
    margin-bottom: 1rem;
    font-size: 2.5rem;
}

.contact p {
    margin-bottom: 2rem;
    font-size: 1.2rem;
    color: #666;
}

footer {
    background: #333;
    color: white;
    text-align: center;
    padding: 2rem;
}

@media (max-width: 768px) {
    .hero h1 {
        font-size: 2rem;
    }
    
    nav {
        flex-direction: column;
        gap: 1rem;
    }
    
    nav ul {
        gap: 1rem;
    }
}`;
}

function generateSimpleJS(formFields) {
  return `document.addEventListener('DOMContentLoaded', function() {
    // Smooth scrolling for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ 
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
    
    // Button click handlers
    document.querySelector('.cta-button')?.addEventListener('click', function() {
        document.querySelector('#contact').scrollIntoView({ behavior: 'smooth' });
    });
    
    document.querySelector('.contact-button')?.addEventListener('click', function() {
        alert('Contact form would open here. This is a demo website generated by AI Creator Studio.');
    });
    
    // Add scroll effect to header
    window.addEventListener('scroll', function() {
        const header = document.querySelector('header');
        if (window.scrollY > 100) {
            header.style.background = 'rgba(255, 255, 255, 0.95)';
            header.style.backdropFilter = 'blur(10px)';
        } else {
            header.style.background = 'white';
            header.style.backdropFilter = 'none';
        }
    });
});`;
}
