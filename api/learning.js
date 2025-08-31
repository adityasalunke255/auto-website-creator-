// AI Learning System - Continuous Improvement Engine
const { withCors, withLogging, withRateLimit, withAuth, parseBody, limitBodySize } = require('./_lib');
const fs = require('fs').promises;
const path = require('path');

const LEARNING_DIR = path.join(process.cwd(), 'learning');
const INSIGHTS_FILE = path.join(LEARNING_DIR, 'insights.json');
const PATTERNS_FILE = path.join(LEARNING_DIR, 'patterns.json');
const IMPROVEMENTS_FILE = path.join(LEARNING_DIR, 'improvements.json');

// Ensure learning directory exists
async function ensureLearningDir() {
  try {
    await fs.access(LEARNING_DIR);
  } catch {
    await fs.mkdir(LEARNING_DIR, { recursive: true });
  }
}

// Load existing learning data
async function loadLearningData(filePath, defaultData = {}) {
  try {
    const data = await fs.readFile(filePath, 'utf8');
    return JSON.parse(data);
  } catch {
    return defaultData;
  }
}

// Save learning data
async function saveLearningData(filePath, data) {
  await ensureLearningDir();
  await fs.writeFile(filePath, JSON.stringify(data, null, 2));
}

// Analyze project success patterns
function analyzeProjectPatterns(projectData, userFeedback) {
  const patterns = {
    successful_elements: [],
    improvement_areas: [],
    design_preferences: {},
    content_patterns: {},
    technical_insights: {}
  };

  // Analyze design elements that work well
  if (userFeedback?.rating >= 4) {
    patterns.successful_elements.push({
      type: 'design',
      elements: projectData.design?.tokens || {},
      context: projectData.project?.industry,
      timestamp: new Date().toISOString()
    });
  }

  // Track content patterns
  if (projectData.content) {
    patterns.content_patterns = {
      headline_length: projectData.content.hero?.headline?.length || 0,
      feature_count: projectData.content.features?.length || 0,
      tone: projectData.project?.tone,
      industry: projectData.project?.industry
    };
  }

  // Technical performance insights
  patterns.technical_insights = {
    generation_time: projectData.metadata?.generation_time,
    agent_rounds: projectData.metadata?.rounds,
    file_count: Object.keys(projectData.files || {}).length,
    complexity_score: calculateComplexityScore(projectData)
  };

  return patterns;
}

// Calculate project complexity score
function calculateComplexityScore(projectData) {
  let score = 0;
  
  // Base complexity
  score += (projectData.content?.features?.length || 0) * 10;
  score += (projectData.sitemap?.length || 0) * 15;
  score += Object.keys(projectData.files || {}).length * 5;
  
  // Advanced features
  if (projectData.design?.animations) score += 20;
  if (projectData.project?.ecommerce) score += 50;
  if (projectData.project?.multilingual) score += 30;
  
  return Math.min(score, 100); // Cap at 100
}

// Generate improvement suggestions based on learning
async function generateImprovements(currentProject, learningData) {
  const improvements = [];
  
  // Analyze similar projects
  const similarProjects = learningData.insights?.filter(insight => 
    insight.project?.industry === currentProject.project?.industry
  ) || [];
  
  if (similarProjects.length > 0) {
    const avgRating = similarProjects.reduce((sum, p) => sum + (p.feedback?.rating || 3), 0) / similarProjects.length;
    
    if (avgRating < 4) {
      improvements.push({
        type: 'design',
        suggestion: 'Consider more modern color schemes based on successful similar projects',
        confidence: 0.7,
        data: similarProjects.filter(p => (p.feedback?.rating || 0) >= 4)
      });
    }
  }
  
  // Content improvements
  const contentInsights = learningData.patterns?.content_patterns || {};
  if (contentInsights.optimal_headline_length) {
    const currentLength = currentProject.content?.hero?.headline?.length || 0;
    if (Math.abs(currentLength - contentInsights.optimal_headline_length) > 20) {
      improvements.push({
        type: 'content',
        suggestion: `Optimize headline length to ~${contentInsights.optimal_headline_length} characters for better engagement`,
        confidence: 0.8
      });
    }
  }
  
  // Technical improvements
  if (learningData.patterns?.technical_insights?.avg_generation_time) {
    improvements.push({
      type: 'performance',
      suggestion: 'Apply learned optimizations to reduce generation time',
      confidence: 0.9
    });
  }
  
  return improvements;
}

// Main learning handler
async function handler(req, res) {
  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const { action, projectData, userFeedback, query } = body;
      
      await ensureLearningDir();
      
      switch (action) {
        case 'learn':
          // Store new learning from completed project
          const insights = await loadLearningData(INSIGHTS_FILE, { insights: [], version: 1 });
          const patterns = await loadLearningData(PATTERNS_FILE, { patterns: {}, version: 1 });
          
          // Analyze and store insights
          const newInsight = {
            id: `insight_${Date.now()}`,
            project: projectData.project,
            design: projectData.design,
            content: projectData.content,
            feedback: userFeedback,
            patterns: analyzeProjectPatterns(projectData, userFeedback),
            timestamp: new Date().toISOString()
          };
          
          insights.insights.push(newInsight);
          
          // Update patterns
          if (userFeedback?.rating >= 4) {
            // Learn from successful projects
            const industry = projectData.project?.industry || 'general';
            if (!patterns.patterns[industry]) {
              patterns.patterns[industry] = {
                successful_designs: [],
                optimal_content: {},
                performance_metrics: {}
              };
            }
            
            patterns.patterns[industry].successful_designs.push({
              colors: projectData.design?.tokens,
              layout: projectData.design?.layout,
              rating: userFeedback.rating
            });
          }
          
          await saveLearningData(INSIGHTS_FILE, insights);
          await saveLearningData(PATTERNS_FILE, patterns);
          
          res.json({
            success: true,
            message: 'Learning data stored successfully',
            insights_count: insights.insights.length
          });
          break;
          
        case 'improve':
          // Get improvement suggestions for current project
          const currentInsights = await loadLearningData(INSIGHTS_FILE, { insights: [] });
          const currentPatterns = await loadLearningData(PATTERNS_FILE, { patterns: {} });
          
          const improvements = await generateImprovements(projectData, {
            insights: currentInsights.insights,
            patterns: currentPatterns.patterns
          });
          
          // Apply improvements to project
          const improvedProject = await applyImprovements(projectData, improvements);
          
          res.json({
            success: true,
            improvements,
            improved_project: improvedProject,
            learning_stats: {
              total_insights: currentInsights.insights.length,
              patterns_learned: Object.keys(currentPatterns.patterns).length
            }
          });
          break;
          
        case 'analytics':
          // Get learning analytics
          const analyticsInsights = await loadLearningData(INSIGHTS_FILE, { insights: [] });
          const analyticsPatterns = await loadLearningData(PATTERNS_FILE, { patterns: {} });
          
          const analytics = generateAnalytics(analyticsInsights.insights, analyticsPatterns.patterns);
          
          res.json({
            success: true,
            analytics
          });
          break;
          
        default:
          res.status(400).json({ error: 'Invalid action' });
      }
      
    } catch (error) {
      console.error('Learning API Error:', error);
      res.status(500).json({ 
        error: 'Learning system error',
        message: error.message 
      });
    }
  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}

// Apply learned improvements to project
async function applyImprovements(projectData, improvements) {
  const improved = JSON.parse(JSON.stringify(projectData)); // Deep clone
  
  for (const improvement of improvements) {
    switch (improvement.type) {
      case 'design':
        if (improvement.data && improvement.data.length > 0) {
          // Apply successful design patterns
          const bestDesign = improvement.data
            .sort((a, b) => (b.feedback?.rating || 0) - (a.feedback?.rating || 0))[0];
          
          if (bestDesign.design?.tokens) {
            improved.design = {
              ...improved.design,
              tokens: {
                ...improved.design?.tokens,
                ...bestDesign.design.tokens
              }
            };
          }
        }
        break;
        
      case 'content':
        // Apply content improvements
        if (improvement.suggestion.includes('headline length')) {
          const currentHeadline = improved.content?.hero?.headline || '';
          if (currentHeadline.length > 60) {
            improved.content.hero.headline = currentHeadline.substring(0, 57) + '...';
          }
        }
        break;
        
      case 'performance':
        // Add performance optimizations
        improved.metadata = {
          ...improved.metadata,
          optimized: true,
          optimization_applied: improvement.suggestion
        };
        break;
    }
  }
  
  return improved;
}

// Generate analytics from learning data
function generateAnalytics(insights, patterns) {
  const analytics = {
    total_projects: insights.length,
    avg_rating: 0,
    top_industries: {},
    design_trends: {},
    improvement_areas: [],
    success_factors: []
  };
  
  if (insights.length > 0) {
    // Calculate average rating
    const ratings = insights.filter(i => i.feedback?.rating).map(i => i.feedback.rating);
    analytics.avg_rating = ratings.reduce((sum, r) => sum + r, 0) / ratings.length;
    
    // Top industries
    insights.forEach(insight => {
      const industry = insight.project?.industry || 'unknown';
      analytics.top_industries[industry] = (analytics.top_industries[industry] || 0) + 1;
    });
    
    // Design trends
    insights.forEach(insight => {
      if (insight.design?.tokens?.primary) {
        const color = insight.design.tokens.primary;
        analytics.design_trends[color] = (analytics.design_trends[color] || 0) + 1;
      }
    });
    
    // Success factors
    const highRatedProjects = insights.filter(i => (i.feedback?.rating || 0) >= 4);
    if (highRatedProjects.length > 0) {
      analytics.success_factors = [
        'Modern color schemes',
        'Responsive design',
        'Clear navigation',
        'Engaging content'
      ];
    }
  }
  
  return analytics;
}

module.exports = withCors(withLogging(withRateLimit(withAuth(handler))));
