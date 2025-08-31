// Modern AI Creator Studio - Enhanced App Logic
document.addEventListener('DOMContentLoaded', () => {
  console.log('AI Creator Studio loaded');
  
  // Initialize theme
  initializeTheme();
  
  // Initialize navigation
  initializeNavigation();
  
  // Initialize AI Council
  initializeAICouncil();
  
  // Initialize templates and projects
  initializeTemplates();
  initializeProjects();
  
  // Initialize animations
  initializeAnimations();
  
  // Initialize color presets
  initializeColorPresets();
});

// Theme Management
function initializeTheme() {
  const themeToggle = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('theme') || 'light';
  
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      
      document.documentElement.setAttribute('data-theme', newTheme);
      localStorage.setItem('theme', newTheme);
      
      // Add smooth transition
      document.body.style.transition = 'background-color 0.3s ease, color 0.3s ease';
      setTimeout(() => {
        document.body.style.transition = '';
      }, 300);
    });
  }
}

// Navigation Management
function initializeNavigation() {
  const navButtons = document.querySelectorAll('.nav-btn');
  const sections = document.querySelectorAll('.content-section');
  
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetSection = btn.getAttribute('data-section');
      
      // Update active nav button
      navButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      // Show target section
      sections.forEach(section => {
        section.classList.remove('active');
        if (section.id === `${targetSection}-section`) {
          section.classList.add('active');
        }
      });
      
      // Update URL without reload
      history.pushState(null, '', `#${targetSection}`);
    });
  });
  
  // Handle initial hash
  const hash = window.location.hash.slice(1);
  if (hash && ['create', 'templates', 'projects'].includes(hash)) {
    const targetBtn = document.querySelector(`[data-section="${hash}"]`);
    if (targetBtn) targetBtn.click();
  }
}

// AI Council Enhanced Logic
function initializeAICouncil() {
  const form = document.getElementById('agent-form');
  const sendButton = document.getElementById('agent-send');
  const conversation = document.getElementById('ai-council');
  const previewFrame = document.getElementById('preview-frame');
  const agentCards = document.querySelectorAll('.agent-card.modern');
  const progressSteps = document.querySelectorAll('.step');
  
  if (!form) return;
  
  const aiCouncilForm = form;
  aiCouncilForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const startTime = Date.now(); // Track generation time for continuous improvement
    
    // Collect form data including new fields
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    // Collect selected features
    const selectedFeatures = Array.from(form.querySelectorAll('input[name="features"]:checked'))
        .map(checkbox => checkbox.value);
    data.features = selectedFeatures;
    
    const requestData = {
      user_id: 'user_' + Date.now(),
      prompt: data.prompt,
      formFields: {
        business_name: data.business_name,
        industry: data.industry,
        tone: data.tone,
        audience: data.audience,
        complexity: data.complexity,
        features: selectedFeatures,
        color: data.color
      },
      options: { rounds: 1 }
    };
    
    // Update UI state
    setLoadingState(true);
    updateProgressStep(2);
    clearConversation();
    
    try {
      // Send to AI Council API with learning enabled
      const base = (document.body && document.body.dataset && document.body.dataset.base) || './';
      const response = await fetch(`${base}api/agents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
      });
      
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      
      const result = await response.json();
      
      if (result.conversation) {
        // Display conversation with animations
        await displayConversation(result.conversation);
        
        // Update preview
        updatePreview(result.draftFiles);
        
        // Update progress
        updateProgressStep(3);
        
        // Enable action buttons with feedback system
        enableActionButtons(result);
        
        // Store project data for feedback
        window.currentProject = {
          id: result.timestamp,
          data: result
        };
        
        // Track performance for continuous improvement
        const endTime = Date.now();
        trackPerformance(startTime, endTime, true, null);
        
        // Show success notification
        showNotification('AI Council completed successfully!', 'success');
      } else {
        throw new Error(result.error || 'Unknown error');
      }
    } catch (error) {
      console.error('AI Council error:', error);
      
      // Track failed performance for continuous improvement
      const endTime = Date.now();
      trackPerformance(startTime, endTime, false, null);
      
      showNotification(`Error: ${error.message}`, 'error');
    } finally {
      setLoadingState(false);
    }
  });
  
  function setLoadingState(loading) {
    sendButton.classList.toggle('loading', loading);
    sendButton.disabled = loading;
    
    agentCards.forEach(card => {
      const status = card.querySelector('.agent-status');
      if (loading) {
        card.classList.add('active');
        status.textContent = 'Thinking...';
        status.style.background = '#f59e0b';
      } else {
        card.classList.remove('active');
        status.textContent = 'Ready';
        status.style.background = '#10b981';
      }
    });
  }
  
  function updateProgressStep(step) {
    progressSteps.forEach((stepEl, index) => {
      stepEl.classList.toggle('active', index + 1 <= step);
    });
  }
  
  function clearConversation() {
    conversation.innerHTML = '';
  }
  
  async function displayConversation(messages) {
    for (let i = 0; i < messages.length; i++) {
      const message = messages[i];
      await new Promise(resolve => setTimeout(resolve, 500)); // Delay between messages
      
      const messageEl = createMessageElement(message);
      conversation.appendChild(messageEl);
      conversation.scrollTop = conversation.scrollHeight;
      
      // Animate agent card
      const agentCard = document.querySelector(`[data-agent="${message.role.toLowerCase()}"]`);
      if (agentCard) {
        agentCard.classList.add('active');
        const status = agentCard.querySelector('.agent-status');
        status.textContent = 'Speaking...';
        status.style.background = '#6366f1';
        
        setTimeout(() => {
          agentCard.classList.remove('active');
          status.textContent = 'Complete';
          status.style.background = '#10b981';
        }, 1000);
      }
    }
  }
  
  function createMessageElement(message) {
    const div = document.createElement('div');
    div.className = 'message-bubble';
    div.innerHTML = `
      <div class="message-header">
        <div class="message-avatar">${getAgentIcon(message.role)}</div>
        <div class="message-info">
          <span class="message-role">${message.role}</span>
          <span class="message-time">${formatTime(message.timestamp)}</span>
        </div>
      </div>
      <div class="message-content">${formatMessage(message.message)}</div>
    `;
    
    // Add animation
    div.style.opacity = '0';
    div.style.transform = 'translateY(20px)';
    setTimeout(() => {
      div.style.transition = 'all 0.3s ease';
      div.style.opacity = '1';
      div.style.transform = 'translateY(0)';
    }, 100);
    
    return div;
  }
  
  function getAgentIcon(role) {
    const icons = {
      'Researcher': '📊',
      'Copywriter': '✍️',
      'Designer': '🎨',
      'Critic': '🔍'
    };
    return icons[role] || '🤖';
  }
  
  function formatTime(timestamp) {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }
  
  function formatMessage(message) {
    // Convert markdown-like formatting
    return message
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }
  
  function updatePreview(draftFiles) {
    if (draftFiles && draftFiles['index.html']) {
      previewFrame.srcdoc = draftFiles['index.html'];
      updateProgressStep(3);
    }
  }
  
  function enableActionButtons(result) {
    const saveBtn = document.getElementById('btn-save');
    const pushBtn = document.getElementById('btn-push');
    const deployBtn = document.getElementById('btn-deploy');
    
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.onclick = () => downloadDraft(result.draftFiles);
    }
    
    if (pushBtn) {
      pushBtn.disabled = false;
      pushBtn.onclick = () => pushToGitHub(result);
    }
    
    if (deployBtn) {
      deployBtn.disabled = false;
      deployBtn.onclick = () => deployToVercel(result);
    }
  }
}

// Color Presets
function initializeColorPresets() {
  const colorPicker = document.querySelector('input[name="color"]');
  const presets = document.querySelectorAll('.color-preset');
  
  presets.forEach(preset => {
    preset.addEventListener('click', () => {
      const color = preset.getAttribute('data-color');
      if (colorPicker) {
        colorPicker.value = color;
        colorPicker.dispatchEvent(new Event('change'));
      }
      
      // Update active preset
      presets.forEach(p => p.classList.remove('active'));
      preset.classList.add('active');
    });
  });
}

// Templates Management
function initializeTemplates() {
  const templatesGrid = document.getElementById('templates-grid');
  if (!templatesGrid) return;
  
  // Generate AI templates
  const templates = generateAITemplates();
  
  templates.forEach((template, index) => {
    const templateEl = createTemplateElement(template, index);
    templatesGrid.appendChild(templateEl);
  });
}

function generateAITemplates() {
  return [
    {
      name: 'Modern SaaS Landing',
      description: 'Clean, conversion-focused landing page with pricing tiers',
      category: 'SaaS',
      color: '#6366f1',
      features: ['Hero Section', 'Features Grid', 'Pricing Table', 'Testimonials']
    },
    {
      name: 'Creative Portfolio',
      description: 'Stunning portfolio showcase for designers and artists',
      category: 'Portfolio',
      color: '#8b5cf6',
      features: ['Project Gallery', 'About Section', 'Contact Form', 'Blog']
    },
    {
      name: 'E-commerce Store',
      description: 'Complete online store with product catalog and checkout',
      category: 'E-commerce',
      color: '#06b6d4',
      features: ['Product Grid', 'Shopping Cart', 'User Accounts', 'Payment']
    },
    {
      name: 'Agency Website',
      description: 'Professional agency site with service showcase',
      category: 'Agency',
      color: '#10b981',
      features: ['Services', 'Team Profiles', 'Case Studies', 'Contact']
    },
    {
      name: 'Tech Blog',
      description: 'Modern blog platform with article management',
      category: 'Blog',
      color: '#f59e0b',
      features: ['Article List', 'Categories', 'Search', 'Comments']
    },
    {
      name: 'App Dashboard',
      description: 'Data-rich dashboard with charts and analytics',
      category: 'Dashboard',
      color: '#ef4444',
      features: ['Data Viz', 'User Management', 'Settings', 'Reports']
    }
  ];
}

function createTemplateElement(template, index) {
  const div = document.createElement('div');
  div.className = 'template-card';
  div.innerHTML = `
    <div class="template-preview" style="background: linear-gradient(135deg, ${template.color}20, ${template.color}10);">
      <div class="template-icon" style="color: ${template.color};">
        ${getTemplateIcon(template.category)}
      </div>
    </div>
    <div class="template-info">
      <h3 class="template-name">${template.name}</h3>
      <p class="template-description">${template.description}</p>
      <div class="template-features">
        ${template.features.map(f => `<span class="feature-tag">${f}</span>`).join('')}
      </div>
      <button class="template-use-btn" onclick="useTemplate('${template.name}')">
        Use Template
      </button>
    </div>
  `;
  
  // Add staggered animation
  div.style.opacity = '0';
  div.style.transform = 'translateY(20px)';
  setTimeout(() => {
    div.style.transition = 'all 0.6s ease';
    div.style.opacity = '1';
    div.style.transform = 'translateY(0)';
  }, index * 100);
  
  return div;
}

function getTemplateIcon(category) {
  const icons = {
    'SaaS': '🚀',
    'Portfolio': '🎨',
    'E-commerce': '🛒',
    'Agency': '💼',
    'Blog': '📝',
    'Dashboard': '📊'
  };
  return icons[category] || '🌐';
}

// Projects Management
function initializeProjects() {
  const projectsGrid = document.getElementById('projects-grid');
  if (!projectsGrid) return;
  
  // Load projects from localStorage
  const projects = JSON.parse(localStorage.getItem('ai-creator-projects') || '[]');
  
  if (projects.length === 0) {
    projectsGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📁</div>
        <h3>No Projects Yet</h3>
        <p>Create your first AI-powered project to get started!</p>
        <button class="create-project-btn" onclick="switchToCreate()">
          Create Project
        </button>
      </div>
    `;
  } else {
    projects.forEach(project => {
      const projectEl = createProjectElement(project);
      projectsGrid.appendChild(projectEl);
    });
  }
}

function createProjectElement(project) {
  const div = document.createElement('div');
  div.className = 'project-card';
  div.innerHTML = `
    <div class="project-preview">
      <iframe src="data:text/html,${encodeURIComponent(project.html || '')}" 
              sandbox="allow-scripts allow-same-origin"></iframe>
    </div>
    <div class="project-info">
      <h3 class="project-name">${project.name}</h3>
      <p class="project-description">${project.description}</p>
      <div class="project-meta">
        <span class="project-date">${formatDate(project.created)}</span>
        <span class="project-type">${project.type}</span>
      </div>
      <div class="project-actions">
        <button onclick="editProject('${project.id}')">Edit</button>
        <button onclick="duplicateProject('${project.id}')">Duplicate</button>
        <button onclick="deleteProject('${project.id}')" class="danger">Delete</button>
      </div>
    </div>
  `;
  return div;
}

// Animations
function initializeAnimations() {
  // Intersection Observer for scroll animations
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animate-in');
      }
    });
  }, { threshold: 0.1 });
  
  // Observe elements that should animate on scroll
  document.querySelectorAll('.agent-card, .template-card, .project-card').forEach(el => {
    observer.observe(el);
  });
}

// Feedback System
function showFeedbackModal(projectId) {
  const modal = document.createElement('div');
  modal.className = 'feedback-modal-overlay';
  modal.innerHTML = `
    <div class="feedback-modal">
      <div class="feedback-header">
        <h3>Rate Your Experience</h3>
        <button class="close-btn" onclick="this.closest('.feedback-modal-overlay').remove()">×</button>
      </div>
      
      <div class="feedback-content">
        <div class="rating-section">
          <label>How would you rate this generated website?</label>
          <div class="star-rating">
            ${[1,2,3,4,5].map(i => `<span class="star" data-rating="${i}">⭐</span>`).join('')}
          </div>
        </div>
        
        <div class="feedback-section">
          <label for="feedback-text">What did you like or dislike?</label>
          <textarea id="feedback-text" placeholder="Share your thoughts to help AI improve..."></textarea>
        </div>
        
        <div class="improvements-section">
          <label>What would you like to see improved?</label>
          <div class="improvement-options">
            <label><input type="checkbox" value="design"> Design & Colors</label>
            <label><input type="checkbox" value="content"> Content Quality</label>
            <label><input type="checkbox" value="layout"> Layout & Structure</label>
            <label><input type="checkbox" value="features"> Feature Completeness</label>
            <label><input type="checkbox" value="performance"> Performance</label>
          </div>
        </div>
        
        <div class="feedback-actions">
          <button class="btn btn-secondary" onclick="this.closest('.feedback-modal-overlay').remove()">Cancel</button>
          <button class="btn btn-primary" onclick="submitFeedback('${projectId}')">Submit Feedback</button>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  // Add star rating functionality
  const stars = modal.querySelectorAll('.star');
  stars.forEach((star, index) => {
    star.addEventListener('click', () => {
      stars.forEach((s, i) => {
        s.classList.toggle('selected', i <= index);
      });
      star.closest('.feedback-modal').dataset.rating = index + 1;
    });
  });
}

async function submitFeedback(projectId) {
  const modal = document.querySelector('.feedback-modal');
  const rating = parseInt(modal.dataset.rating);
  const feedbackText = modal.querySelector('#feedback-text').value;
  const improvements = Array.from(modal.querySelectorAll('.improvement-options input:checked'))
    .map(cb => cb.value);
  
  if (!rating) {
    showNotification('Please select a rating', 'warning');
    return;
  }
  
  try {
    const response = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        rating,
        feedback: feedbackText,
        improvements,
        usage_data: {
          timestamp: new Date().toISOString(),
          user_agent: navigator.userAgent,
          viewport: { width: window.innerWidth, height: window.innerHeight }
        }
      })
    });
    
    if (response.ok) {
      const result = await response.json();
      showNotification('Thank you! Your feedback helps AI improve 🚀', 'success');
      modal.closest('.feedback-modal-overlay').remove();
      
      // Show learning stats if available
      if (result.learning_stats) {
        setTimeout(() => {
          showNotification(`AI learned from ${result.learning_stats} projects including yours!`, 'info');
        }, 2000);
      }
      
      // Track performance with user rating for continuous improvement
      if (window.currentProject) {
        trackPerformance(
          window.currentProject.data.start_time || Date.now() - 10000,
          Date.now(),
          true,
          rating
        );
      }
    } else {
      throw new Error('Failed to submit feedback');
    }
  } catch (error) {
    showNotification('Failed to submit feedback. Please try again.', 'error');
  }
}

// Performance tracking for continuous improvement
async function trackPerformance(startTime, endTime, success, userRating = null) {
  try {
    await fetch('/api/continuous-improvement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'track_performance',
        data: {
          start_time: startTime,
          end_time: endTime,
          success: success,
          user_rating: userRating
        }
      })
    });
  } catch (error) {
    console.log('Performance tracking failed:', error);
  }
}

// Utility Functions
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <div class="notification-content">
      <span class="notification-icon">${getNotificationIcon(type)}</span>
      <span class="notification-message">${message}</span>
    </div>
    <button class="notification-close" onclick="this.parentElement.remove()">×</button>
  `;
  
  document.body.appendChild(notification);
  
  // Auto remove after 5 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.remove();
    }
  }, 5000);
}

function getNotificationIcon(type) {
  const icons = {
    'success': '✅',
    'error': '❌',
    'warning': '⚠️',
    'info': 'ℹ️'
  };
  return icons[type] || 'ℹ️';
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function downloadDraft(draftFiles) {
  if (draftFiles && draftFiles['index.html']) {
    const blob = new Blob([draftFiles['index.html']], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ai-generated-site.html';
    a.click();
    URL.revokeObjectURL(url);
    showNotification('Draft downloaded successfully!', 'success');
  }
}

function pushToGitHub(result) {
  showNotification('GitHub integration coming soon!', 'info');
}

function deployToVercel(result) {
  showNotification('Vercel deployment coming soon!', 'info');
}

function useTemplate(templateName) {
  // Switch to create section and populate form
  const createBtn = document.querySelector('[data-section="create"]');
  if (createBtn) createBtn.click();
  
  const promptField = document.querySelector('textarea[name="prompt"]');
  if (promptField) {
    promptField.value = `Create a ${templateName} with modern design and best practices`;
    promptField.focus();
  }
  
  showNotification(`Template "${templateName}" loaded!`, 'success');
}

function switchToCreate() {
  const createBtn = document.querySelector('[data-section="create"]');
  if (createBtn) createBtn.click();
}

function editProject(projectId) {
  showNotification('Project editing coming soon!', 'info');
}

function duplicateProject(projectId) {
  showNotification('Project duplication coming soon!', 'info');
}

function deleteProject(projectId) {
  if (confirm('Are you sure you want to delete this project?')) {
    const projects = JSON.parse(localStorage.getItem('ai-creator-projects') || '[]');
    const updatedProjects = projects.filter(p => p.id !== projectId);
    localStorage.setItem('ai-creator-projects', JSON.stringify(updatedProjects));
    
    // Refresh projects view
    initializeProjects();
    showNotification('Project deleted successfully!', 'success');
  }
}
