// Analytics Dashboard API - Real-time Insights & Metrics
const { withCors, withLogging, withRateLimit, withAuth, parseBody } = require('./_lib');
const fs = require('fs').promises;
const path = require('path');

async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      // Load all data sources
      const learningData = await loadData('learning/insights.json', { insights: [] });
      const performanceData = await loadData('improvement/performance.json', { metrics: {} });
      const optimizationData = await loadData('improvement/optimizations.json', { optimizations: [] });
      
      const analytics = {
        overview: generateOverview(learningData, performanceData),
        performance_metrics: generatePerformanceMetrics(performanceData),
        learning_insights: generateLearningInsights(learningData),
        optimization_status: generateOptimizationStatus(optimizationData),
        trends: generateTrends(learningData, performanceData),
        recommendations: generateRecommendations(learningData, performanceData, optimizationData)
      };
      
      res.json({
        success: true,
        analytics,
        last_updated: new Date().toISOString()
      });
      
    } catch (error) {
      console.error('Analytics Dashboard Error:', error);
      res.status(500).json({
        error: 'Failed to generate analytics',
        message: error.message
      });
    }
  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}

async function loadData(relativePath, defaultData) {
  try {
    const fullPath = path.join(process.cwd(), relativePath);
    const data = await fs.readFile(fullPath, 'utf8');
    return JSON.parse(data);
  } catch {
    return defaultData;
  }
}

function generateOverview(learningData, performanceData) {
  const insights = learningData.insights || [];
  const metrics = performanceData.metrics || {};
  
  return {
    total_projects: insights.length,
    avg_rating: insights.length > 0 
      ? insights.reduce((sum, i) => sum + (i.feedback?.rating || 3), 0) / insights.length 
      : 0,
    success_rate: metrics.generation_times?.length > 0
      ? metrics.generation_times.filter(m => m.success).length / metrics.generation_times.length
      : 0,
    avg_generation_time: metrics.generation_times?.length > 0
      ? metrics.generation_times.reduce((sum, m) => sum + m.duration, 0) / metrics.generation_times.length
      : 0,
    active_learning: insights.filter(i => 
      new Date(i.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    ).length
  };
}

function generatePerformanceMetrics(performanceData) {
  const metrics = performanceData.metrics || {};
  
  return {
    generation_times: {
      current_avg: metrics.generation_times?.length > 0
        ? metrics.generation_times.slice(-10).reduce((sum, m) => sum + m.duration, 0) / Math.min(10, metrics.generation_times.length)
        : 0,
      trend: calculateTimeTrend(metrics.generation_times || []),
      distribution: calculateTimeDistribution(metrics.generation_times || [])
    },
    success_rates: {
      current: metrics.generation_times?.length > 0
        ? metrics.generation_times.slice(-20).filter(m => m.success).length / Math.min(20, metrics.generation_times.length)
        : 0,
      trend: calculateSuccessTrend(metrics.generation_times || [])
    },
    user_satisfaction: {
      current_avg: metrics.user_satisfaction?.length > 0
        ? metrics.user_satisfaction.slice(-10).reduce((sum, m) => sum + m.rating, 0) / Math.min(10, metrics.user_satisfaction.length)
        : 0,
      distribution: calculateSatisfactionDistribution(metrics.user_satisfaction || [])
    }
  };
}

function generateLearningInsights(learningData) {
  const insights = learningData.insights || [];
  
  const industryStats = {};
  const toneStats = {};
  const improvementAreas = {};
  
  insights.forEach(insight => {
    // Industry analysis
    const industry = insight.project?.industry || 'unknown';
    if (!industryStats[industry]) {
      industryStats[industry] = { count: 0, avg_rating: 0, total_rating: 0 };
    }
    industryStats[industry].count++;
    industryStats[industry].total_rating += insight.feedback?.rating || 3;
    industryStats[industry].avg_rating = industryStats[industry].total_rating / industryStats[industry].count;
    
    // Tone analysis
    const tone = insight.project?.tone || 'unknown';
    if (!toneStats[tone]) {
      toneStats[tone] = { count: 0, avg_rating: 0, total_rating: 0 };
    }
    toneStats[tone].count++;
    toneStats[tone].total_rating += insight.feedback?.rating || 3;
    toneStats[tone].avg_rating = toneStats[tone].total_rating / toneStats[tone].count;
    
    // Improvement areas
    if (insight.feedback?.improvements) {
      insight.feedback.improvements.forEach(area => {
        improvementAreas[area] = (improvementAreas[area] || 0) + 1;
      });
    }
  });
  
  return {
    total_insights: insights.length,
    industry_performance: Object.entries(industryStats)
      .sort(([,a], [,b]) => b.avg_rating - a.avg_rating)
      .slice(0, 10),
    tone_performance: Object.entries(toneStats)
      .sort(([,a], [,b]) => b.avg_rating - a.avg_rating),
    top_improvement_areas: Object.entries(improvementAreas)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5),
    learning_velocity: calculateLearningVelocity(insights)
  };
}

function generateOptimizationStatus(optimizationData) {
  const optimizations = optimizationData.optimizations || [];
  
  return {
    total_optimizations: optimizations.length,
    active_optimizations: optimizations.filter(o => o.status === 'active').length,
    completed_optimizations: optimizations.filter(o => o.status === 'completed').length,
    optimization_types: optimizations.reduce((acc, opt) => {
      acc[opt.type] = (acc[opt.type] || 0) + 1;
      return acc;
    }, {}),
    recent_optimizations: optimizations
      .sort((a, b) => new Date(b.implemented_at) - new Date(a.implemented_at))
      .slice(0, 5)
  };
}

function generateTrends(learningData, performanceData) {
  const insights = learningData.insights || [];
  const metrics = performanceData.metrics || {};
  
  return {
    satisfaction_trend: calculateDetailedSatisfactionTrend(insights),
    performance_trend: calculateDetailedPerformanceTrend(metrics),
    usage_trend: calculateDetailedUsageTrend(insights),
    learning_trend: calculateLearningEffectivenessTrend(insights)
  };
}

function generateRecommendations(learningData, performanceData, optimizationData) {
  const recommendations = [];
  const insights = learningData.insights || [];
  const metrics = performanceData.metrics || {};
  
  // Performance recommendations
  const avgTime = metrics.generation_times?.length > 0
    ? metrics.generation_times.reduce((sum, m) => sum + m.duration, 0) / metrics.generation_times.length
    : 0;
    
  if (avgTime > 10000) {
    recommendations.push({
      type: 'performance',
      priority: 'high',
      title: 'Optimize Generation Speed',
      description: 'Average generation time is above 10 seconds',
      impact: 'Improve user experience and reduce abandonment',
      actions: ['Implement response caching', 'Optimize AI prompts', 'Add parallel processing']
    });
  }
  
  // Quality recommendations
  const avgRating = insights.length > 0
    ? insights.reduce((sum, i) => sum + (i.feedback?.rating || 3), 0) / insights.length
    : 0;
    
  if (avgRating < 3.5) {
    recommendations.push({
      type: 'quality',
      priority: 'high',
      title: 'Improve Content Quality',
      description: 'Average user rating is below 3.5 stars',
      impact: 'Increase user satisfaction and retention',
      actions: ['Enhance AI prompts', 'Apply successful patterns', 'Add quality checks']
    });
  }
  
  // Learning recommendations
  if (insights.length > 20) {
    const recentFeedback = insights.slice(-10);
    const improvementAreas = {};
    
    recentFeedback.forEach(insight => {
      if (insight.feedback?.improvements) {
        insight.feedback.improvements.forEach(area => {
          improvementAreas[area] = (improvementAreas[area] || 0) + 1;
        });
      }
    });
    
    const topArea = Object.entries(improvementAreas)
      .sort(([,a], [,b]) => b - a)[0];
      
    if (topArea && topArea[1] > 3) {
      recommendations.push({
        type: 'learning',
        priority: 'medium',
        title: `Focus on ${topArea[0]} Improvements`,
        description: `${topArea[1]} recent users requested ${topArea[0]} improvements`,
        impact: 'Address most common user concerns',
        actions: [`Enhance ${topArea[0]} generation`, 'Create specialized templates', 'Add quality metrics']
      });
    }
  }
  
  return recommendations.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });
}

// Helper functions for trend calculations
function calculateTimeTrend(times) {
  if (times.length < 10) return 'stable';
  
  const recent = times.slice(-5);
  const older = times.slice(-10, -5);
  
  const recentAvg = recent.reduce((sum, m) => sum + m.duration, 0) / recent.length;
  const olderAvg = older.reduce((sum, m) => sum + m.duration, 0) / older.length;
  
  if (recentAvg < olderAvg * 0.9) return 'improving';
  if (recentAvg > olderAvg * 1.1) return 'declining';
  return 'stable';
}

function calculateTimeDistribution(times) {
  if (times.length === 0) return {};
  
  const ranges = {
    'fast': 0,      // < 5s
    'normal': 0,    // 5-10s
    'slow': 0,      // 10-20s
    'very_slow': 0  // > 20s
  };
  
  times.forEach(time => {
    if (time.duration < 5000) ranges.fast++;
    else if (time.duration < 10000) ranges.normal++;
    else if (time.duration < 20000) ranges.slow++;
    else ranges.very_slow++;
  });
  
  return ranges;
}

function calculateSuccessTrend(times) {
  if (times.length < 10) return 'stable';
  
  const recent = times.slice(-10);
  const older = times.slice(-20, -10);
  
  const recentSuccess = recent.filter(m => m.success).length / recent.length;
  const olderSuccess = older.filter(m => m.success).length / older.length;
  
  if (recentSuccess > olderSuccess + 0.1) return 'improving';
  if (recentSuccess < olderSuccess - 0.1) return 'declining';
  return 'stable';
}

function calculateSatisfactionDistribution(satisfaction) {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  
  satisfaction.forEach(s => {
    distribution[s.rating] = (distribution[s.rating] || 0) + 1;
  });
  
  return distribution;
}

function calculateLearningVelocity(insights) {
  if (insights.length < 7) return 'stable';
  
  const now = new Date();
  const periods = [1, 7, 30].map(days => {
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return insights.filter(i => new Date(i.timestamp) > cutoff).length;
  });
  
  return {
    daily: periods[0],
    weekly: periods[1],
    monthly: periods[2],
    trend: periods[1] > periods[2] / 4 ? 'accelerating' : 'stable'
  };
}

function calculateDetailedSatisfactionTrend(insights) {
  const last30Days = insights.filter(i => 
    new Date(i.timestamp) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  );
  
  const weeklyAverages = [];
  for (let week = 0; week < 4; week++) {
    const weekStart = new Date(Date.now() - (week + 1) * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(Date.now() - week * 7 * 24 * 60 * 60 * 1000);
    
    const weekData = last30Days.filter(i => {
      const date = new Date(i.timestamp);
      return date >= weekStart && date < weekEnd;
    });
    
    if (weekData.length > 0) {
      weeklyAverages.unshift(
        weekData.reduce((sum, i) => sum + (i.feedback?.rating || 3), 0) / weekData.length
      );
    }
  }
  
  return weeklyAverages;
}

function calculateDetailedPerformanceTrend(metrics) {
  const times = metrics.generation_times || [];
  const last30 = times.filter(t => 
    new Date(t.timestamp) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  );
  
  const weeklyAverages = [];
  for (let week = 0; week < 4; week++) {
    const weekStart = new Date(Date.now() - (week + 1) * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(Date.now() - week * 7 * 24 * 60 * 60 * 1000);
    
    const weekData = last30.filter(t => {
      const date = new Date(t.timestamp);
      return date >= weekStart && date < weekEnd;
    });
    
    if (weekData.length > 0) {
      weeklyAverages.unshift(
        weekData.reduce((sum, t) => sum + t.duration, 0) / weekData.length
      );
    }
  }
  
  return weeklyAverages;
}

function calculateDetailedUsageTrend(insights) {
  const dailyCounts = {};
  const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  
  insights.filter(i => new Date(i.timestamp) > last30Days)
    .forEach(insight => {
      const date = new Date(insight.timestamp).toISOString().split('T')[0];
      dailyCounts[date] = (dailyCounts[date] || 0) + 1;
    });
  
  return Object.entries(dailyCounts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));
}

function calculateLearningEffectivenessTrend(insights) {
  if (insights.length < 20) return [];
  
  const batches = [];
  const batchSize = Math.max(5, Math.floor(insights.length / 10));
  
  for (let i = 0; i < insights.length; i += batchSize) {
    const batch = insights.slice(i, i + batchSize);
    const avgRating = batch.reduce((sum, insight) => sum + (insight.feedback?.rating || 3), 0) / batch.length;
    
    batches.push({
      batch: Math.floor(i / batchSize) + 1,
      avg_rating: avgRating,
      count: batch.length
    });
  }
  
  return batches;
}

module.exports = withCors(withLogging(withRateLimit(withAuth(handler))));
