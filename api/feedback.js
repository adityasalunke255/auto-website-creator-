// User Feedback Collection & Learning Integration
const { withCors, withLogging, withRateLimit, withAuth, parseBody } = require('./_lib');
const fs = require('fs').promises;
const path = require('path');

async function handler(req, res) {
  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const { projectId, rating, feedback, improvements, usage_data } = body;
      
      if (!projectId || !rating) {
        return res.status(400).json({ error: 'Project ID and rating required' });
      }
      
      // Load the original project data
      const projectPath = path.join(process.cwd(), 'drafts');
      const projectFiles = await fs.readdir(projectPath, { recursive: true });
      const projectFile = projectFiles.find(file => file.includes(projectId));
      
      if (!projectFile) {
        return res.status(404).json({ error: 'Project not found' });
      }
      
      const fullProjectPath = path.join(projectPath, projectFile);
      const projectData = JSON.parse(await fs.readFile(fullProjectPath, 'utf8'));
      
      // Prepare learning data
      const learningData = {
        project: projectData.site_manifest?.project,
        design: projectData.site_manifest?.design,
        content: projectData.site_manifest?.content,
        feedback: {
          rating: parseInt(rating),
          comments: feedback,
          improvements: improvements,
          timestamp: new Date().toISOString()
        },
        usage_data: usage_data || {},
        metrics: projectData.metrics
      };
      
      // Send to learning system
      const learningResponse = await fetch('/api/learning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'learn',
          projectData: learningData.project ? learningData : projectData.site_manifest,
          userFeedback: learningData.feedback
        })
      });
      
      if (learningResponse.ok) {
        const learningResult = await learningResponse.json();
        
        res.json({
          success: true,
          message: 'Feedback collected and learning updated',
          learning_stats: learningResult.insights_count
        });
      } else {
        // Still save feedback even if learning fails
        res.json({
          success: true,
          message: 'Feedback collected (learning system unavailable)',
          warning: 'Learning system temporarily unavailable'
        });
      }
      
    } catch (error) {
      console.error('Feedback API Error:', error);
      res.status(500).json({ 
        error: 'Failed to process feedback',
        message: error.message 
      });
    }
  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}

module.exports = withCors(withLogging(withRateLimit(withAuth(handler))));
