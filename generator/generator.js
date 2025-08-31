// AI Website Generator Frontend
(function() {
    'use strict';
    
    const form = document.getElementById('generator-form');
    const generateBtn = document.getElementById('generate-btn');
    const progressContainer = document.getElementById('progress-container');
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');
    const resultsContainer = document.getElementById('results-container');
    const websiteInfo = document.getElementById('website-info');
    const fileList = document.getElementById('file-list');
    const previewBtn = document.getElementById('preview-btn');
    const downloadBtn = document.getElementById('download-btn');
    const deployBtn = document.getElementById('deploy-btn');
    
    let currentWebsite = null;
    
    // Form submission
    form.addEventListener('submit', handleGenerate);
    
    // Action button handlers
    previewBtn.addEventListener('click', handlePreview);
    downloadBtn.addEventListener('click', handleDownload);
    deployBtn.addEventListener('click', handleDeploy);
    
    async function handleGenerate(e) {
        e.preventDefault();
        
        const formData = new FormData(form);
        const config = {
            websiteType: formData.get('websiteType'),
            businessName: formData.get('businessName'),
            description: formData.get('description'),
            colorScheme: formData.get('colorScheme'),
            fontStyle: formData.get('fontStyle')
        };
        
        if (!config.businessName.trim()) {
            showToast('Please enter a business name', 'error');
            return;
        }
        
        // Show progress
        showProgress();
        generateBtn.disabled = true;
        
        try {
            // Simulate progress steps
            updateProgress(10, 'Creating project structure...');
            await delay(800);
            
            updateProgress(30, 'Generating AI content...');
            await delay(1200);
            
            updateProgress(60, 'Building HTML files...');
            await delay(1000);
            
            updateProgress(80, 'Creating stylesheets...');
            await delay(800);
            
            updateProgress(95, 'Adding JavaScript functionality...');
            await delay(600);
            
            // Make API call
            const response = await fetch('../api/generate-website', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(config)
            });
            
            const result = await response.json();
            
            if (result.ok) {
                updateProgress(100, 'Website generated successfully!');
                await delay(500);
                showResults(result);
                currentWebsite = result;
            } else {
                throw new Error(result.error || 'Generation failed');
            }
            
        } catch (error) {
            console.error('Generation error:', error);
            showToast('Failed to generate website: ' + error.message, 'error');
            hideProgress();
        } finally {
            generateBtn.disabled = false;
        }
    }
    
    function showProgress() {
        progressContainer.style.display = 'block';
        resultsContainer.style.display = 'none';
        progressFill.style.width = '0%';
    }
    
    function updateProgress(percent, message) {
        progressFill.style.width = percent + '%';
        progressText.textContent = message;
    }
    
    function hideProgress() {
        progressContainer.style.display = 'none';
    }
    
    function showResults(result) {
        hideProgress();
        resultsContainer.style.display = 'block';
        
        // Populate website info
        websiteInfo.innerHTML = `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
                <div style="background: #f3f4f6; padding: 1rem; border-radius: 8px;">
                    <strong>Website Type:</strong><br>
                    <span style="text-transform: capitalize;">${result.websiteType}</span>
                </div>
                <div style="background: #f3f4f6; padding: 1rem; border-radius: 8px;">
                    <strong>Business Name:</strong><br>
                    ${result.businessName}
                </div>
                <div style="background: #f3f4f6; padding: 1rem; border-radius: 8px;">
                    <strong>Files Generated:</strong><br>
                    ${result.filesGenerated} files
                </div>
                <div style="background: #f3f4f6; padding: 1rem; border-radius: 8px;">
                    <strong>Generation Time:</strong><br>
                    ${(result.generationTime / 1000).toFixed(1)}s
                </div>
            </div>
        `;
        
        // Populate file list
        if (result.files && result.files.length > 0) {
            fileList.innerHTML = `
                <h4>📁 Generated Files:</h4>
                ${result.files.map(file => `
                    <div class="file-item">
                        <span>
                            <strong>${getFileIcon(file.type)} ${file.path}</strong>
                            <small style="color: #6b7280; margin-left: 0.5rem;">${file.type}</small>
                        </span>
                        <span style="color: #6b7280; font-size: 0.875rem;">
                            ${formatFileSize(file.size)}
                        </span>
                    </div>
                `).join('')}
            `;
        }
        
        // Scroll to results
        resultsContainer.scrollIntoView({ behavior: 'smooth' });
    }
    
    function handlePreview() {
        if (!currentWebsite) return;
        
        // For local development, we'll create a simple preview
        showToast('Opening website preview...', 'info');
        
        // In a real implementation, this would open the generated website
        // For now, we'll show a modal or new window with the preview
        const previewWindow = window.open('', '_blank', 'width=1200,height=800');
        previewWindow.document.write(`
            <html>
                <head>
                    <title>Preview: ${currentWebsite.businessName}</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 2rem; text-align: center; }
                        .preview-info { background: #f0f9ff; padding: 2rem; border-radius: 12px; margin: 2rem 0; }
                    </style>
                </head>
                <body>
                    <h1>🎉 Website Preview</h1>
                    <div class="preview-info">
                        <h2>${currentWebsite.businessName}</h2>
                        <p><strong>Type:</strong> ${currentWebsite.websiteType}</p>
                        <p><strong>Files:</strong> ${currentWebsite.filesGenerated} generated</p>
                        <p><strong>Location:</strong> ${currentWebsite.projectPath}</p>
                    </div>
                    <p>Your website has been generated successfully!</p>
                    <p><em>In a production environment, this would show the actual website preview.</em></p>
                </body>
            </html>
        `);
    }
    
    function handleDownload() {
        if (!currentWebsite) return;
        
        showToast('Preparing download...', 'info');
        
        // In a real implementation, this would create a ZIP file of the generated website
        // For now, we'll show the project path
        const downloadInfo = `
            <div style="background: #f0f9ff; padding: 1.5rem; border-radius: 8px; margin: 1rem 0;">
                <h4>📥 Download Information</h4>
                <p><strong>Project Location:</strong></p>
                <code style="background: #e5e7eb; padding: 0.5rem; border-radius: 4px; display: block; margin: 0.5rem 0;">
                    ${currentWebsite.projectPath}
                </code>
                <p><small>Copy the files from this location to your desired directory.</small></p>
            </div>
        `;
        
        const modal = createModal('Download Website', downloadInfo);
        document.body.appendChild(modal);
    }
    
    function handleDeploy() {
        if (!currentWebsite) return;
        
        showToast('Preparing deployment...', 'info');
        
        const deployInfo = `
            <div style="background: #f0fdf4; padding: 1.5rem; border-radius: 8px; margin: 1rem 0;">
                <h4>🚀 Deployment Options</h4>
                <p>Your website is ready to deploy! Choose a platform:</p>
                <div style="display: grid; gap: 1rem; margin: 1rem 0;">
                    <button onclick="deployTo('vercel')" style="padding: 1rem; border: none; background: #000; color: white; border-radius: 8px; cursor: pointer;">
                        Deploy to Vercel
                    </button>
                    <button onclick="deployTo('netlify')" style="padding: 1rem; border: none; background: #00ad9f; color: white; border-radius: 8px; cursor: pointer;">
                        Deploy to Netlify
                    </button>
                    <button onclick="deployTo('github')" style="padding: 1rem; border: none; background: #24292e; color: white; border-radius: 8px; cursor: pointer;">
                        Push to GitHub Pages
                    </button>
                </div>
                <p><small>Deployment will be handled by the existing deployment system.</small></p>
            </div>
        `;
        
        const modal = createModal('Deploy Website', deployInfo);
        document.body.appendChild(modal);
        
        // Add deploy functions to window for modal buttons
        window.deployTo = function(platform) {
            showToast(`Deploying to ${platform}...`, 'info');
            // This would integrate with the existing deployment API
            modal.remove();
        };
    }
    
    function getFileIcon(type) {
        const icons = {
            'html': '📄',
            'css': '🎨',
            'javascript': '⚡',
            'json': '📋',
            'md': '📝'
        };
        return icons[type] || '📄';
    }
    
    function formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }
    
    function createModal(title, content) {
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
        `;
        
        modal.innerHTML = `
            <div style="background: white; padding: 2rem; border-radius: 12px; max-width: 500px; width: 90%; max-height: 80vh; overflow-y: auto;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <h3>${title}</h3>
                    <button onclick="this.closest('[style*=\"position: fixed\"]').remove()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer;">×</button>
                </div>
                ${content}
            </div>
        `;
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
        
        return modal;
    }
    
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        const colors = {
            info: '#3b82f6',
            success: '#10b981',
            error: '#ef4444',
            warning: '#f59e0b'
        };
        
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${colors[type]};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
    
    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    // Add CSS animations
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
    
})();
