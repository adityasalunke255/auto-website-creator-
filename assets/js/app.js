// Mobile menu toggle
const btn = document.querySelector('.menu-toggle');
const menu = document.getElementById('mobile-menu');
if (btn && menu) btn.addEventListener('click', () => {
  const expanded = btn.getAttribute('aria-expanded') === 'true';
  btn.setAttribute('aria-expanded', String(!expanded));
  menu.classList.toggle('open');
});

// Year footer
const y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();

// Reduced-motion aware hero effect
(function(){
  const c = document.getElementById('fx'); if (!c) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;
  const ctx = c.getContext('2d');
  const resize = () => { c.width = c.offsetWidth; c.height = 200; };
  addEventListener('resize', resize); resize();
  let t=0; (function loop(){ t+=0.015; ctx.clearRect(0,0,c.width,c.height);
    for (let x=0;x<c.width;x+=6){ const y=100+Math.sin((x+t*50)/40)*20+Math.cos((x+t*25)/30)*10; ctx.fillStyle=`hsl(${(x/3+t*120)%360} 80% 60% / .6)`; ctx.fillRect(x,y,4,4);} requestAnimationFrame(loop);
  })();
})();

// IntersectionObserver section reveals
(function(){
  const io = new IntersectionObserver((es)=>es.forEach(e=> e.isIntersecting && e.target.classList.add('in')), {threshold:.1});
  document.querySelectorAll('.reveal').forEach(el=> io.observe(el));
})();

// AI Council functionality
(async function(){
  const base = (document.body && document.body.dataset && document.body.dataset.base) || './';
  
  // Tab switching
  const agentsTab = document.getElementById('agents-tab');
  const debateTab = document.getElementById('debate-tab');
  const agentsView = document.getElementById('agents-view');
  const debateView = document.getElementById('debate-view');
  
  if (agentsTab && debateTab && agentsView && debateView) {
    agentsTab.addEventListener('click', () => switchTab('agents'));
    debateTab.addEventListener('click', () => switchTab('debate'));
  }
  
  function switchTab(tab) {
    if (tab === 'agents') {
      agentsTab.classList.add('active');
      debateTab.classList.remove('active');
      agentsTab.setAttribute('aria-selected', 'true');
      debateTab.setAttribute('aria-selected', 'false');
      agentsView.classList.add('active');
      debateView.classList.remove('active');
    } else {
      debateTab.classList.add('active');
      agentsTab.classList.remove('active');
      debateTab.setAttribute('aria-selected', 'true');
      agentsTab.setAttribute('aria-selected', 'false');
      debateView.classList.add('active');
      agentsView.classList.remove('active');
    }
  }
  
  // Diagnostics drawer toggle
  const drawerToggle = document.querySelector('.drawer-toggle');
  if (drawerToggle) {
    drawerToggle.addEventListener('click', () => {
      const expanded = drawerToggle.getAttribute('aria-expanded') === 'true';
      drawerToggle.setAttribute('aria-expanded', String(!expanded));
    });
  }
  
  // AI Council form handling
  const councilForm = document.getElementById('council-form');
  const chatMessages = document.getElementById('chat-messages');
  const previewFrame = document.getElementById('preview-frame');
  const manifestDisplay = document.getElementById('manifest-display');
  const startButton = document.getElementById('start-council');
  
  // Toolbar buttons
  const saveBtn = document.getElementById('save-draft');
  const exportBtn = document.getElementById('export-zip');
  const githubBtn = document.getElementById('push-github');
  const deployBtn = document.getElementById('deploy-vercel');
  
  let currentManifest = null;
  let currentDraftFiles = null;
  
  if (councilForm) {
    councilForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await startAICouncil();
    });
  }
  
  // Toolbar button handlers
  if (saveBtn) saveBtn.addEventListener('click', () => saveDraft());
  if (exportBtn) exportBtn.addEventListener('click', () => exportZip());
  if (githubBtn) githubBtn.addEventListener('click', () => pushToGitHub());
  if (deployBtn) deployBtn.addEventListener('click', () => deployToVercel());
  
  // Theme toggle
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
    // Load saved theme
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.body.dataset.theme = savedTheme;
    updateThemeToggle(savedTheme);
  }
  
  function toggleTheme() {
    const currentTheme = document.body.dataset.theme || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.body.dataset.theme = newTheme;
    localStorage.setItem('theme', newTheme);
    updateThemeToggle(newTheme);
  }
  
  function updateThemeToggle(theme) {
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.textContent = theme === 'dark' ? '🌙' : '☀️';
    }
  }
  
  async function startAICouncil() {
    if (!councilForm) return;
    
    const formData = new FormData(councilForm);
    const data = Object.fromEntries(formData.entries());
    
    // Clear previous state and show loading
    clearMessages();
    showOnboarding(false);
    
    // Update primary color
    document.documentElement.style.setProperty('--primary', data.color || '#5B8DEF');
    
    // Show loading state
    if (startButton) {
      startButton.disabled = true;
      startButton.textContent = 'Council in Session...';
    }
    
    try {
      const token = localStorage.getItem('SHARED_ACCESS_TOKEN') || '';
      const headers = {'Content-Type': 'application/json'};
      if (token) headers['X-Access-Token'] = token;
      
      const response = await fetch(`${base}api/agents`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          user_id: 'local',
          prompt: data.prompt || `Create a ${data.tone.toLowerCase()} website for ${data.business_name} in the ${data.industry} industry.`,
          formFields: data,
          options: { rounds: 1 }
        })
      });
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || `API error: ${response.status}`);
      }
      
      const result = await response.json();
      
      if (result.conversation) {
        await displayConversationIncremental(result.conversation, result.draftFiles);
      }
      
      if (result.site_manifest) {
        currentManifest = result.site_manifest;
        updateManifestDisplay(result.site_manifest);
      }
      
      if (result.draftFiles) {
        currentDraftFiles = result.draftFiles;
        updatePreview(result.draftFiles);
        enableToolbarButtons();
      }
      
    } catch (error) {
      console.error('AI Council error:', error);
      addMessage('system', '⚠️', 'Error', 'Failed to start AI Council. Please check your configuration and try again.');
    } finally {
      startButton.disabled = false;
      startButton.textContent = 'Start AI Council';
      resetAgentStatuses();
    }
  }
  
  function clearMessages() {
    const chatContainer = document.getElementById('ai-council');
    if (chatContainer) {
      chatContainer.innerHTML = '';
    }
  }
  
  // Onboarding and sample prompts
  function showOnboarding(show = true) {
    let onboarding = document.getElementById('onboarding-overlay');
    if (show && !onboarding) {
      onboarding = createOnboardingOverlay();
      document.body.appendChild(onboarding);
    } else if (!show && onboarding) {
      onboarding.remove();
    }
  }
  
  function createOnboardingOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'onboarding-overlay';
    overlay.className = 'onboarding-overlay';
    overlay.innerHTML = `
      <div class="onboarding-content">
        <h3>Welcome to AI Council! 🚀</h3>
        <p>Our 4 AI agents will collaborate to build your website. Try these examples:</p>
        <div class="sample-prompts">
          <button class="sample-prompt" data-prompt="Modern SaaS landing page with pricing tiers and customer testimonials">SaaS Landing Page</button>
          <button class="sample-prompt" data-prompt="Creative agency portfolio showcasing our design work and team">Creative Agency</button>
          <button class="sample-prompt" data-prompt="E-commerce store for handmade jewelry with product gallery">E-commerce Store</button>
        </div>
        <button class="onboarding-close">Get Started</button>
      </div>
    `;
    
    // Add event listeners
    overlay.querySelectorAll('.sample-prompt').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const prompt = e.target.dataset.prompt;
        const promptField = document.querySelector('textarea[name="prompt"]');
        if (promptField) promptField.value = prompt;
        overlay.remove();
      });
    });
    
    overlay.querySelector('.onboarding-close').addEventListener('click', () => {
      overlay.remove();
      localStorage.setItem('onboarding-dismissed', 'true');
    });
    
    return overlay;
  }
  
  // Show onboarding on first visit
  if (!localStorage.getItem('onboarding-dismissed')) {
    setTimeout(() => showOnboarding(true), 1000);
  }
  
  async function displayConversationIncremental(conversation, draftFiles) {
    for (let i = 0; i < conversation.length; i++) {
      const msg = conversation[i];
      
      // Show typing indicator
      showTypingIndicator(msg.role);
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Add message
      addMessage(msg.role.toLowerCase(), msg.emoji || getAgentEmoji(msg.role), msg.role, msg.message);
      hideTypingIndicator();
      
      // Update preview incrementally after each agent
      if (draftFiles && (i + 1) % 1 === 0) { // Update after each agent
        updatePreview(draftFiles);
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    }
  }
  
  function showTypingIndicator(role) {
    if (!chatMessages) return;
    
    const indicator = document.createElement('div');
    indicator.className = 'typing-indicator';
    indicator.id = 'typing-indicator';
    indicator.innerHTML = `
      <div class="message-avatar">${getAgentEmoji(role)}</div>
      <div class="message-content">
        <div class="message-role">${role}</div>
        <div class="typing-text">
          <span>Thinking</span>
          <div class="typing-dots">
            <span></span><span></span><span></span>
          </div>
        </div>
      </div>
    `;
    
    chatMessages.appendChild(indicator);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
  
  function hideTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) indicator.remove();
  }
  
  function addMessage(role, emoji, name, content) {
    if (!chatMessages) return;
    
    const messageEl = document.createElement('div');
    messageEl.className = `message ${role}`;
    messageEl.innerHTML = `
      <div class="message-avatar">${emoji}</div>
      <div class="message-content">
        <div class="message-role">${name}</div>
        <div class="message-text">${content}</div>
      </div>
    `;
    
    chatMessages.appendChild(messageEl);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
  
  function getAgentEmoji(role) {
    const emojis = {
      'Copywriter': '✍️',
      'Designer': '🎨',
      'Critic': '🔍',
      'Researcher': '📊'
    };
    return emojis[role] || '🤖';
  }
  
  function updateAgentStatus(agent, status) {
    const agentCard = document.querySelector(`[data-agent="${agent}"]`);
    if (!agentCard) return;
    
    const statusEl = agentCard.querySelector('.agent-status');
    if (statusEl) statusEl.textContent = status;
    
    if (status === 'Thinking...' || status === 'Speaking...') {
      agentCard.classList.add('working');
    } else {
      agentCard.classList.remove('working');
    }
  }
  
  function resetAgentStatuses() {
    document.querySelectorAll('.agent-card').forEach(card => {
      const statusEl = card.querySelector('.agent-status');
      if (statusEl) statusEl.textContent = 'Ready';
      card.classList.remove('working');
    });
  }
  
  function updatePreview(draftFiles) {
    if (!previewFrame || !draftFiles['index.html']) return;
    
    let html = draftFiles['index.html'];
    
    // Inline CSS if available
    if (draftFiles['assets/css/styles.css']) {
      const cssContent = draftFiles['assets/css/styles.css'];
      html = html.replace('</head>', `<style>${cssContent}</style></head>`);
    }
    
    // Inline JS if available
    if (draftFiles['assets/js/main.js']) {
      const jsContent = draftFiles['assets/js/main.js'];
      html = html.replace('</body>', `<script>${jsContent}</script></body>`);
    }
    
    previewFrame.srcdoc = html;
  }
  
  function updateManifestDisplay(manifest) {
    if (!manifestDisplay) return;
    manifestDisplay.textContent = JSON.stringify(manifest, null, 2);
  }
  
  function enableToolbarButtons() {
    [saveBtn, exportBtn, githubBtn, deployBtn].forEach(btn => {
      if (btn) btn.disabled = false;
    });
  }
  
  function saveDraft() {
    if (!currentDraftFiles) return;
    
    // Create a simple download of the main HTML file
    const htmlContent = currentDraftFiles['index.html'] || '';
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'draft-site.html';
    a.click();
    URL.revokeObjectURL(url);
  }
  
  function exportZip() {
    alert('Export ZIP functionality would create a downloadable archive of all generated files.');
  }
  
  async function pushToGitHub() {
    if (!currentDraftFiles || !currentManifest) {
      alert('No draft files to push. Generate a site first.');
      return;
    }
    
    const confirmed = confirm('Push the generated site to GitHub? This will create a new branch and pull request.');
    if (!confirmed) return;
    
    try {
      const token = localStorage.getItem('SHARED_ACCESS_TOKEN') || '';
      const headers = {'Content-Type': 'application/json'};
      if (token) headers['X-Access-Token'] = token;
      
      // Convert draft files to the format expected by api/deploy
      const files = Object.entries(currentDraftFiles).map(([path, content]) => ({
        path,
        content_base64: btoa(content)
      }));
      
      const response = await fetch(`${base}api/deploy`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          repo_name: 'user/generated-site', // This should be configurable
          files,
          commit_message: 'feat: AI Council generated site',
          vercel_project_name: 'generated-site'
        })
      });
      
      const result = await response.json();
      if (result.ok) {
        alert(`Successfully pushed to GitHub! PR: ${result.pr_url}`);
      } else {
        throw new Error(result.error || 'Deploy failed');
      }
    } catch (error) {
      console.error('GitHub push error:', error);
      alert('Failed to push to GitHub. Check console for details.');
    }
  }
  
  async function deployToVercel() {
    // First push to GitHub, then trigger Vercel deploy
    await pushToGitHub();
  }
})();

// Load template thumbnails via images API
(async function(){
  const base = (document.body && document.body.dataset && document.body.dataset.base) || './';
  const grid = document.getElementById('tpl-grid'); if (!grid) return;
  try{
    const res = await fetch(`${base}api/images?q=startup&count=9`);
    const items = await res.json();
    grid.innerHTML = items.map(it => `<li class='reveal'><img loading='lazy' src='${it.src}' alt='${it.alt}'><small class='credit'>Photo: <a href='${it.credit.url}' target='_blank' rel='noopener'>${it.credit.name}</a></small></li>`).join('');
    document.querySelectorAll('.reveal').forEach(el=> el.classList.add('reveal'));
  }catch(e){ grid.innerHTML = '<li class="muted">Add UNSPLASH/PEXELS keys to serverless env.</li>'; }
})();
