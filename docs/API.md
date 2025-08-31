# 🔌 API Documentation

Complete reference for the AI Website Generator API endpoints.

## 🔐 Authentication

All API endpoints require authentication via header:
```
x-access-token: your_shared_access_token
```

## 📋 Base URL
- **Development**: `http://localhost:3000`
- **Production**: `https://your-domain.com`

---

## 🤖 AI Generation Endpoints

### POST /api/generate-website
Generate a complete website with AI Council collaboration.

**Request Body:**
```json
{
  "businessName": "string (required)",
  "websiteType": "business|ecommerce|portfolio|blog|restaurant|landing",
  "description": "string (optional)",
  "features": ["array", "of", "features"] // optional
}
```

**Response:**
```json
{
  "ok": true,
  "projectPath": "/path/to/generated/website",
  "websiteType": "business",
  "businessName": "Example Corp",
  "filesGenerated": 25,
  "generationTime": 120000,
  "previewUrl": "file:///path/to/website/index.html",
  "files": [
    {
      "name": "index.html",
      "path": "index.html",
      "type": "html",
      "size": 15420
    }
  ],
  "aiDebate": [
    {
      "agent": "Architect",
      "phase": "initial_proposal",
      "message": "I propose a modern business website..."
    }
  ],
  "aiDecisions": {
    "structure": "Multi-page with advanced components",
    "design": "Modern professional with blue accent",
    "features": ["Contact forms", "Image galleries"]
  }
}
```

### POST /api/agents
AI Council debate system for collaborative website planning.

**Request Body:**
```json
{
  "user_id": "string (required)",
  "prompt": "string (required)",
  "rounds": 3, // optional, default: 3
  "business_name": "string (required)",
  "website_type": "string (required)"
}
```

**Response:**
```json
{
  "ok": true,
  "site_manifest": {
    "title": "Generated Website",
    "description": "AI-generated description",
    "theme": "modern",
    "layout": "multi-page",
    "sitemap": ["home", "about", "services", "contact"],
    "content": { /* generated content */ },
    "design": { /* design decisions */ },
    "reviewer_issues": []
  },
  "draftFiles": {
    "index.html": "<!DOCTYPE html>...",
    "assets/css/styles.css": "/* CSS content */..."
  },
  "decision_summary": "AI Council decided on...",
  "rounds_completed": 3,
  "total_time_ms": 120000
}
```

### POST /api/agents_new
Enhanced AI strategy generation with specialized roles.

**Request Body:**
```json
{
  "prompt": "string (required)",
  "websiteType": "string (required)", 
  "businessName": "string (required)",
  "features": ["array", "optional"]
}
```

**Response:**
```json
{
  "ok": true,
  "strategy": {
    "content_strategy": {
      "brand_voice": { /* voice guidelines */ },
      "key_messages": ["message1", "message2"],
      "seo_strategy": { /* SEO recommendations */ }
    },
    "user_experience": {
      "user_personas": [{ /* persona data */ }],
      "navigation_structure": ["Home", "About", "Services"]
    },
    "frontend_development": {
      "technology_stack": { /* tech recommendations */ },
      "performance_targets": { /* performance goals */ }
    },
    "business_strategy": {
      "conversion_goals": ["goal1", "goal2"],
      "analytics_setup": { /* analytics config */ }
    }
  },
  "agents": [
    {
      "name": "Content Strategist",
      "role": "content_strategy",
      "expertise": ["copywriting", "SEO"]
    }
  ]
}
```

---

## 📝 Content Endpoints

### POST /api/generate-copy
Generate website copy without full website generation.

**Request Body:**
```json
{
  "business_name": "string (required)",
  "website_type": "string (required)",
  "description": "string (optional)"
}
```

**Response:**
```json
{
  "ok": true,
  "content": {
    "headline": "Generated headline",
    "subheadline": "Generated subheadline", 
    "about": "About section content",
    "features": [
      {
        "title": "Feature 1",
        "description": "Feature description"
      }
    ]
  }
}
```

### GET /api/images
Search for stock images from Unsplash and Pexels.

**Query Parameters:**
- `query`: Search term (required)
- `count`: Number of images (default: 10, max: 30)

**Response:**
```json
{
  "ok": true,
  "images": [
    {
      "url": "https://images.unsplash.com/...",
      "thumbnail": "https://images.unsplash.com/...",
      "alt": "Image description",
      "source": "unsplash",
      "photographer": "Photographer Name"
    }
  ]
}
```

---

## 🚀 Deployment Endpoints

### POST /api/deploy
Deploy generated website to GitHub repository.

**Request Body:**
```json
{
  "repo_name": "username/repository",
  "branch": "main",
  "files": [
    {
      "path": "index.html",
      "content_base64": "base64_encoded_content"
    }
  ],
  "commit_message": "Deploy AI-generated website",
  "vercel_project_name": "my-project" // optional
}
```

**Response:**
```json
{
  "ok": true,
  "github_url": "https://github.com/username/repository",
  "vercel_url": "https://my-project.vercel.app", // if configured
  "commit_sha": "abc123...",
  "files_deployed": 25
}
```

---

## 💾 Storage Endpoints

### POST /api/pinecone/upsert
Store website data in vector database.

**Request Body:**
```json
{
  "user_id": "string (required)",
  "manifest": {
    "title": "Website Title",
    "keywords": ["keyword1", "keyword2"],
    "theme": "modern",
    "description": "Website description"
  }
}
```

**Response:**
```json
{
  "ok": true,
  "namespace": "user-{user_id}",
  "item_id": "generated_item_id",
  "vectors_stored": 1
}
```

### POST /api/pinecone/query
Query stored website data.

**Request Body:**
```json
{
  "user_id": "string (required)",
  "query": "search query",
  "top_k": 5 // optional
}
```

**Response:**
```json
{
  "ok": true,
  "namespace": "user-{user_id}",
  "matches": [
    {
      "id": "item_id",
      "score": 0.95,
      "metadata": {
        "title": "Website Title",
        "theme": "modern"
      }
    }
  ]
}
```

---

## 🔧 Utility Endpoints

### POST /api/contact
Handle contact form submissions.

**Request Body:**
```json
{
  "name": "string (required)",
  "email": "string (required)",
  "message": "string (required)",
  "phone": "string (optional)",
  "company": "string (optional)"
}
```

**Response:**
```json
{
  "ok": true,
  "id": "contact_submission_id",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### POST /api/proxy
Secure proxy for external API calls.

**Request Body:**
```json
{
  "service": "openai|google|github",
  "endpoint": "specific_endpoint",
  "method": "GET|POST",
  "data": { /* request data */ }
}
```

**Response:**
```json
{
  "ok": true,
  "data": { /* proxied response */ },
  "cached": false
}
```

---

## 📊 Analytics Endpoints

### GET /api/analytics-dashboard
Get system performance and usage analytics.

**Response:**
```json
{
  "ok": true,
  "metrics": {
    "total_websites_generated": 150,
    "avg_generation_time": 45000,
    "success_rate": 0.98,
    "popular_website_types": {
      "business": 45,
      "ecommerce": 32,
      "portfolio": 28
    }
  },
  "performance": {
    "avg_response_time": 250,
    "error_rate": 0.02,
    "uptime": 0.999
  }
}
```

---

## ⚠️ Error Responses

All endpoints return consistent error format:

```json
{
  "ok": false,
  "error": "Error description",
  "code": "ERROR_CODE", // optional
  "details": { /* additional error context */ } // optional
}
```

### Common Error Codes
- `400` - Bad Request (missing/invalid parameters)
- `401` - Unauthorized (invalid/missing token)
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error
- `503` - Service Unavailable (external API failure)

---

## 🔒 Security Considerations

### Rate Limiting
- **Default**: 100 requests per 15 minutes per IP
- **Headers**: `X-RateLimit-Limit`, `X-RateLimit-Remaining`
- **Override**: Configure via environment variables

### Input Validation
All inputs are automatically:
- **Sanitized**: HTML tags stripped, special characters escaped
- **Validated**: Type checking and format validation
- **Size Limited**: Maximum request size enforced

### Authentication
- **Token Required**: All endpoints require valid access token
- **IP Tracking**: Request origin logging for security
- **Session Management**: Stateless token-based authentication

---

## 🚀 Performance Tips

### Optimization
- Use `MOCK_EXTERNAL=1` for development
- Enable caching headers for static assets
- Implement request batching for multiple operations
- Monitor generation times and optimize bottlenecks

### Scaling
- Deploy on serverless platforms (Vercel, Netlify)
- Use CDN for static assets
- Implement database caching for frequently accessed data
- Consider horizontal scaling for high traffic

---

## 📞 Support

For technical support and questions:
- **Documentation**: `/docs` directory
- **Issues**: GitHub Issues
- **Security**: Report privately to maintainers
- **Community**: GitHub Discussions
