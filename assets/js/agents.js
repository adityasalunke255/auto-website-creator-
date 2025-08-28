// AI Council chat UI functionality
(function() {
  'use strict';
  
  const base = (document.body && document.body.dataset && document.body.dataset.base) || './';
  
  // Elements
  const agentForm = document.getElementById('agent-form');
  const agentInput = document.getElementById('agent-input');
  const agentSend = document.getElementById('agent-send');
  const aiCouncil = document.getElementById('ai-council');
  const previewFrame = document.getElementById('preview-frame');
  
  // Toolbar buttons
  const btnSave = document.getElementById('btn-save');
  const btnPush = document.getElementById('btn-push');
  const btnDeploy = document.getElementById('btn-deploy');
  
  // State
  let currentResponse = null;
  let isGenerating = false;
  
  if (!agentForm || !aiCouncil || !previewFrame) return;
  
  // Form submission
  agentForm.addEventListener('submit', handleAgentSubmit);
  
  // Toolbar handlers
  if (btnSave) btnSave.addEventListener('click', handleSaveDraft);
  if (btnPush) btnPush.addEventListener('click', handlePushToGitHub);
  if (btnDeploy) btnDeploy.addEventListener('click', handleDeploy);
  
  // Load saved draft on page load
  loadSavedDraft();
  
  async function handleAgentSubmit(e) {
    e.preventDefault();
    
    if (isGenerating) return;
    
    const formData = new FormData(agentForm);
    const formFields = Object.fromEntries(formData.entries());
    const prompt = formFields.prompt || agentInput.value;
    
    if (!prompt.trim()) {
      showToast('Please describe the site you want to build', 'error');
      return;
    }
    
    // Update primary color
    if (formFields.color) {
      document.documentElement.style.setProperty('--primary', formFields.color);
    }
    
    isGenerating = true;
    agentSend.disabled = true;
    agentSend.textContent = 'Generating...';
    
    // Clear previous conversation
    aiCouncil.innerHTML = '';
    
    // Add user message
    addMessage('user', '👤', 'You', prompt);
    
    try {
      const token = localStorage.getItem('SHARED_ACCESS_TOKEN') || '';
      const headers = {'Content-Type': 'application/json'};
      if (token) headers['X-Access-Token'] = token;
      
      const response = await fetch(`${base}api/agents`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          user_id: 'local-dev',
          prompt,
          formFields
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || `HTTP ${response.status}`);
      }
      
      const result = await response.json();
      currentResponse = result;
      
      if (result.conversation) {
        await displayConversation(result.conversation);
      }
      
      if (result.draftFiles) {
        updatePreview(result.draftFiles);
        enableToolbarButtons();
      }
      
      showToast(result.decision_summary || 'AI Council completed successfully', 'success');
      
    } catch (error) {
      console.error('AI Council error:', error);
      showToast(`Error: ${error.message}`, 'error');
      addMessage('system', '⚠️', 'System', `Error: ${error.message}`);
    } finally {
      isGenerating = false;
      agentSend.disabled = false;
      agentSend.textContent = 'Generate';
    }
  }
  
  async function displayConversation(conversation) {
    for (let i = 0; i < conversation.length; i++) {
      const msg = conversation[i];
      
      // Add typing indicator
      const typingId = addTypingIndicator(msg.role);
      
      // Simulate thinking time
      await sleep(800 + Math.random() * 400);
      
      // Remove typing indicator and add actual message
      removeTypingIndicator(typingId);
      addMessage(msg.role.toLowerCase(), getAgentEmoji(msg.role), msg.role, msg.message);
      
      await sleep(300);
    }
  }
  
  function addMessage(role, emoji, name, content) {
    const messageEl = document.createElement('li');
    messageEl.className = `message ${role}`;
    messageEl.innerHTML = `
      <div class="message-avatar">${emoji}</div>
      <div class="message-content">
        <div class="message-role">${name}</div>
        <div class="message-text">${content}</div>
      </div>
    `;
    
    aiCouncil.appendChild(messageEl);
    aiCouncil.scrollTop = aiCouncil.scrollHeight;
    
    return messageEl;
  }
  
  function addTypingIndicator(role) {
    const typingId = `typing-${Date.now()}`;
    const typingEl = document.createElement('li');
    typingEl.className = 'message typing';
    typingEl.id = typingId;
    typingEl.innerHTML = `
      <div class="message-avatar">${getAgentEmoji(role)}</div>
      <div class="message-content">
        <div class="message-role">${role}</div>
        <div class="typing-indicator">
          <span class="typing-dots">
            <span></span><span></span><span></span>
          </span>
          thinking...
        </div>
      </div>
    `;
    
    aiCouncil.appendChild(typingEl);
    aiCouncil.scrollTop = aiCouncil.scrollHeight;
    
    return typingId;
  }
  
  function removeTypingIndicator(typingId) {
    const typingEl = document.getElementById(typingId);
    if (typingEl) typingEl.remove();
  }
  
  function getAgentEmoji(role) {
    const emojis = {
      'Researcher': '📊',
      'Copywriter': '✍️',
      'Designer': '🎨',
      'Critic': '🔍'
    };
    return emojis[role] || '🤖';
  }
  
  function updatePreview(draftFiles) {
    if (!draftFiles['index.html']) return;
    
    let html = draftFiles['index.html'];
    
    // Inline CSS if available
    if (draftFiles['assets/css/styles.css']) {
      const cssContent = draftFiles['assets/css/styles.css'];
      // Replace the CSS link with inline styles
      html = html.replace(
        '<link rel="stylesheet" href="assets/css/styles.css">',
        `<style>${cssContent}</style>`
      );
    }
    
    previewFrame.srcdoc = html;
  }
  
  function enableToolbarButtons() {
    if (btnSave) btnSave.disabled = false;
    if (btnPush) btnPush.disabled = false;
    if (btnDeploy) btnDeploy.disabled = false;
  }
  
  function handleSaveDraft() {
    if (!currentResponse) {
      showToast('No draft to save', 'error');
      return;
    }
    
    // Save to localStorage
    localStorage.setItem('aiCouncilDraft', JSON.stringify(currentResponse));
    
    // Also download HTML file
    if (currentResponse.draftFiles && currentResponse.draftFiles['index.html']) {
      const blob = new Blob([currentResponse.draftFiles['index.html']], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ai-council-draft.html';
      a.click();
      URL.revokeObjectURL(url);
    }
    
    showToast('Draft saved successfully', 'success');
  }
  
  async function handlePushToGitHub() {
    if (!currentResponse || !currentResponse.draftFiles) {
      showToast('No draft files to push', 'error');
      return;
    }
    
    const confirmed = confirm('Push the generated site to GitHub? This will create a new branch and pull request.');
    if (!confirmed) return;
    
    try {
      const token = localStorage.getItem('SHARED_ACCESS_TOKEN') || '';
      const headers = {'Content-Type': 'application/json'};
      if (token) headers['X-Access-Token'] = token;
      
      // Convert draft files to base64
      const files = Object.entries(currentResponse.draftFiles).map(([path, content]) => ({
        path,
        content_base64: btoa(content)
      }));
      
      const response = await fetch(`${base}api/deploy`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          repo_name: 'user/ai-council-site',
          branch: 'ai-council-generated',
          files,
          commit_message: 'feat: AI Council generated site',
          vercel_project_name: 'ai-council-site',
          site_manifest: currentResponse.site_manifest
        })
      });
      
      const result = await response.json();
      if (result.ok) {
        showToast('Successfully pushed to GitHub!', 'success');
      } else {
        throw new Error(result.error || 'Deploy failed');
      }
    } catch (error) {
      console.error('GitHub push error:', error);
      showToast(`Failed to push: ${error.message}`, 'error');
    }
  }
  
  async function handleDeploy() {
    showToast('Deploy to Vercel: coming soon', 'info');
  }
  
  function loadSavedDraft() {
    const saved = localStorage.getItem('aiCouncilDraft');
    if (!saved) return;
    
    try {
      const draft = JSON.parse(saved);
      currentResponse = draft;
      
      if (draft.draftFiles) {
        updatePreview(draft.draftFiles);
        enableToolbarButtons();
      }
      
      if (draft.conversation) {
        aiCouncil.innerHTML = '';
        draft.conversation.forEach(msg => {
          addMessage(msg.role.toLowerCase(), getAgentEmoji(msg.role), msg.role, msg.message);
        });
      }
      
      showToast('Loaded saved draft', 'info');
    } catch (error) {
      console.error('Failed to load saved draft:', error);
      localStorage.removeItem('aiCouncilDraft');
    }
  }
  
  function showToast(message, type = 'info') {
    // Create toast if it doesn't exist
    let toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    
    toast.textContent = message;
    toast.className = `toast toast-${type} toast-show`;
    
    setTimeout(() => {
      toast.classList.remove('toast-show');
    }, 3000);
  }
  
  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
})();
