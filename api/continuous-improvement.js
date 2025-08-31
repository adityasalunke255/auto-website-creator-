// Continuous Improvement System - Real-time Monitoring & Optimization
const { withCors, withLogging, withRateLimit, withAuth, parseBody } = require('./_lib');
const fs = require('fs').promises;
const path = require('path');

const IMPROVEMENT_DIR = path.join(process.cwd(), 'improvement');
const METRICS_FILE = path.join(IMPROVEMENT_DIR, 'metrics.json');
const OPTIMIZATION_LOG = path.join(IMPROVEMENT_DIR, 'optimizations.json');
const PERFORMANCE_TRACKING = path.join(IMPROVEMENT_DIR, 'performance.json');

// Ensure improvement directory exists
async function ensureImprovementDir() {
  try {
    await fs.access(IMPROVEMENT_DIR);
  } catch {
    await fs.mkdir(IMPROVEMENT_DIR, { recursive: true });
  }
}

// Load improvement data
async function loadImprovementData(filePath, defaultData = {}) {
  try {
    const data = await fs.readFile(filePath, 'utf8');
    return JSON.parse(data);
  } catch {
    return defaultData;
  }
}

// Save improvement data
async function saveImprovementData(filePath, data) {
  await ensureImprovementDir();
  await fs.writeFile(filePath, JSON.stringify(data, null, 2));
}

// Real-time performance monitoring
class PerformanceMonitor {
  constructor() {
    this.metrics = {
      generation_times: [],
      success_rates: [],
      user_satisfaction: [],
      error_rates: [],
      optimization_impact: []
    };
  }

  async trackGeneration(startTime, endTime, success, userRating = null) {
    const duration = endTime - startTime;
    this.metrics.generation_times.push({
      duration,
      timestamp: new Date().toISOString(),
      success
    });

    if (userRating) {
      this.metrics.user_satisfaction.push({
        rating: userRating,
        generation_time: duration,
        timestamp: new Date().toISOString()
      });
    }

    // Keep only last 100 entries for performance
    Object.keys(this.metrics).forEach(key => {
      if (this.metrics[key].length > 100) {
        this.metrics[key] = this.metrics[key].slice(-100);
      }
    });

    await this.saveMetrics();
    return this.analyzePerformance();
  }

  async saveMetrics() {
    await saveImprovementData(PERFORMANCE_TRACKING, {
      metrics: this.metrics,
      last_updated: new Date().toISOString(),
      version: 1
    });
  }

  analyzePerformance() {
    const analysis = {
      avg_generation_time: 0,
      success_rate: 0,
      avg_satisfaction: 0,
      trends: {},
      recommendations: []
    };

    // Calculate averages
    if (this.metrics.generation_times.length > 0) {
      analysis.avg_generation_time = this.metrics.generation_times
        .reduce((sum, m) => sum + m.duration, 0) / this.metrics.generation_times.length;
      
      analysis.success_rate = this.metrics.generation_times
        .filter(m => m.success).length / this.metrics.generation_times.length;
    }

    if (this.metrics.user_satisfaction.length > 0) {
      analysis.avg_satisfaction = this.metrics.user_satisfaction
        .reduce((sum, m) => sum + m.rating, 0) / this.metrics.user_satisfaction.length;
    }

    // Generate recommendations
    if (analysis.avg_generation_time > 10000) { // > 10 seconds
      analysis.recommendations.push({
        type: 'performance',
        priority: 'high',
        suggestion: 'Optimize AI agent response times',
        impact: 'Reduce user wait time by ~30%'
      });
    }

    if (analysis.avg_satisfaction < 3.5) {
      analysis.recommendations.push({
        type: 'quality',
        priority: 'high',
        suggestion: 'Improve content generation quality',
        impact: 'Increase user satisfaction'
      });
    }

    if (analysis.success_rate < 0.9) {
      analysis.recommendations.push({
        type: 'reliability',
        priority: 'medium',
        suggestion: 'Enhance error handling and fallbacks',
        impact: 'Improve system reliability'
      });
    }

    return analysis;
  }
}

// Automated optimization system
class AutoOptimizer {
  constructor() {
    this.optimizations = [];
    this.activeExperiments = new Map();
  }

  async suggestOptimizations(performanceData, learningData) {
    const suggestions = [];

    // Performance-based optimizations
    if (performanceData.avg_generation_time > 8000) {
      suggestions.push({
        id: `perf_${Date.now()}`,
        type: 'performance',
        title: 'Reduce AI Response Time',
        description: 'Implement response caching and optimize prompt engineering',
        expected_impact: '40% faster generation',
        implementation: {
          cache_responses: true,
          optimize_prompts: true,
          parallel_processing: true
        },
        priority: 'high'
      });
    }

    // Learning-based optimizations
    if (learningData.insights && learningData.insights.length > 10) {
      const lowRatedProjects = learningData.insights.filter(i => (i.feedback?.rating || 0) < 3);
      
      if (lowRatedProjects.length > 3) {
        suggestions.push({
          id: `quality_${Date.now()}`,
          type: 'quality',
          title: 'Enhance Content Generation',
          description: 'Apply successful patterns from high-rated projects',
          expected_impact: '25% improvement in user satisfaction',
          implementation: {
            pattern_matching: true,
            content_templates: true,
            industry_specialization: true
          },
          priority: 'high'
        });
      }
    }

    // UI/UX optimizations
    suggestions.push({
      id: `ux_${Date.now()}`,
      type: 'user_experience',
      title: 'Progressive Enhancement',
      description: 'Add progressive loading and better feedback during generation',
      expected_impact: 'Improved perceived performance',
      implementation: {
        progressive_loading: true,
        better_feedback: true,
        animation_improvements: true
      },
      priority: 'medium'
    });

    return suggestions;
  }

  async implementOptimization(optimizationId, config) {
    const optimization = {
      id: optimizationId,
      implemented_at: new Date().toISOString(),
      config,
      status: 'active',
      metrics: {
        before: {},
        after: {},
        improvement: null
      }
    };

    this.optimizations.push(optimization);
    await this.saveOptimizations();

    return optimization;
  }

  async saveOptimizations() {
    await saveImprovementData(OPTIMIZATION_LOG, {
      optimizations: this.optimizations,
      last_updated: new Date().toISOString(),
      version: 1
    });
  }
}

// Main continuous improvement handler
async function handler(req, res) {
  if (req.method === 'POST') {
    try {
      const body = req.body || {};
      const { action, data } = body;

      await ensureImprovementDir();

      switch (action) {
        case 'track_performance':
          const monitor = new PerformanceMonitor();
          const analysis = await monitor.trackGeneration(
            data.start_time,
            data.end_time,
            data.success,
            data.user_rating
          );

          res.json({
            success: true,
            analysis,
            recommendations: analysis.recommendations
          });
          break;

        case 'get_optimizations':
          const performanceData = await loadImprovementData(PERFORMANCE_TRACKING, { metrics: {} });
          const learningData = await loadImprovementData(
            path.join(process.cwd(), 'learning', 'insights.json'),
            { insights: [] }
          );

          const optimizer = new AutoOptimizer();
          const suggestions = await optimizer.suggestOptimizations(
            performanceData.metrics || {},
            learningData
          );

          res.json({
            success: true,
            suggestions,
            current_performance: performanceData.metrics
          });
          break;

        case 'implement_optimization':
          const optimizerImpl = new AutoOptimizer();
          const result = await optimizerImpl.implementOptimization(
            data.optimization_id,
            data.config
          );

          res.json({
            success: true,
            optimization: result,
            message: 'Optimization implemented successfully'
          });
          break;

        case 'get_dashboard_data':
          const dashboardData = await generateDashboardData();
          res.json({
            success: true,
            dashboard: dashboardData
          });
          break;

        default:
          res.status(400).json({ error: 'Invalid action' });
      }

    } catch (error) {
      console.error('Continuous Improvement API Error:', error);
      res.status(500).json({
        error: 'Continuous improvement system error',
        message: error.message
      });
    }
  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}

// Generate dashboard data
async function generateDashboardData() {
  const performanceData = await loadImprovementData(PERFORMANCE_TRACKING, { metrics: {} });
  const learningData = await loadImprovementData(
    path.join(process.cwd(), 'learning', 'insights.json'),
    { insights: [] }
  );
  const optimizations = await loadImprovementData(OPTIMIZATION_LOG, { optimizations: [] });

  const dashboard = {
    performance: {
      total_projects: learningData.insights?.length || 0,
      avg_generation_time: 0,
      success_rate: 0,
      avg_satisfaction: 0,
      trend: 'stable'
    },
    learning: {
      total_insights: learningData.insights?.length || 0,
      high_rated_projects: learningData.insights?.filter(i => (i.feedback?.rating || 0) >= 4).length || 0,
      improvement_areas: [],
      top_industries: {}
    },
    optimizations: {
      total_implemented: optimizations.optimizations?.length || 0,
      active_experiments: optimizations.optimizations?.filter(o => o.status === 'active').length || 0,
      pending_suggestions: 0
    },
    trends: {
      satisfaction_trend: calculateSatisfactionTrend(learningData.insights || []),
      performance_trend: calculatePerformanceTrend(performanceData.metrics || {}),
      usage_growth: calculateUsageGrowth(learningData.insights || [])
    }
  };

  // Calculate performance metrics
  if (performanceData.metrics?.generation_times?.length > 0) {
    dashboard.performance.avg_generation_time = performanceData.metrics.generation_times
      .reduce((sum, m) => sum + m.duration, 0) / performanceData.metrics.generation_times.length;
    
    dashboard.performance.success_rate = performanceData.metrics.generation_times
      .filter(m => m.success).length / performanceData.metrics.generation_times.length;
  }

  if (performanceData.metrics?.user_satisfaction?.length > 0) {
    dashboard.performance.avg_satisfaction = performanceData.metrics.user_satisfaction
      .reduce((sum, m) => sum + m.rating, 0) / performanceData.metrics.user_satisfaction.length;
  }

  return dashboard;
}

function calculateSatisfactionTrend(insights) {
  if (insights.length < 2) return 'stable';
  
  const recent = insights.slice(-10);
  const older = insights.slice(-20, -10);
  
  if (recent.length === 0 || older.length === 0) return 'stable';
  
  const recentAvg = recent.reduce((sum, i) => sum + (i.feedback?.rating || 3), 0) / recent.length;
  const olderAvg = older.reduce((sum, i) => sum + (i.feedback?.rating || 3), 0) / older.length;
  
  if (recentAvg > olderAvg + 0.2) return 'improving';
  if (recentAvg < olderAvg - 0.2) return 'declining';
  return 'stable';
}

function calculatePerformanceTrend(metrics) {
  if (!metrics.generation_times || metrics.generation_times.length < 10) return 'stable';
  
  const recent = metrics.generation_times.slice(-5);
  const older = metrics.generation_times.slice(-10, -5);
  
  const recentAvg = recent.reduce((sum, m) => sum + m.duration, 0) / recent.length;
  const olderAvg = older.reduce((sum, m) => sum + m.duration, 0) / older.length;
  
  if (recentAvg < olderAvg * 0.9) return 'improving';
  if (recentAvg > olderAvg * 1.1) return 'declining';
  return 'stable';
}

function calculateUsageGrowth(insights) {
  if (insights.length < 7) return 'stable';
  
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  
  const thisWeek = insights.filter(i => new Date(i.timestamp) > weekAgo).length;
  const lastWeek = insights.filter(i => {
    const date = new Date(i.timestamp);
    return date > twoWeeksAgo && date <= weekAgo;
  }).length;
  
  if (thisWeek > lastWeek * 1.2) return 'growing';
  if (thisWeek < lastWeek * 0.8) return 'declining';
  return 'stable';
}

const { cors, rateLimit, checkAuth, limitBody, log } = require('./_lib');

module.exports = async function(req, res) {
  const allowed = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  if (cors(req, res, allowed)) return;
  if (!limitBody(req, res)) return;
  if (!checkAuth(req, res, {optional: true})) return;
  
  return handler(req, res);
};
