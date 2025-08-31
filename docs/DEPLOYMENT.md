# 🚀 Deployment Guide

Complete guide for deploying the AI Website Generator to production.

## 🌐 Deployment Options

### 1. Vercel (Recommended)
**Best for**: Serverless deployment, automatic scaling, zero configuration

### 2. Netlify
**Best for**: Static site hosting with serverless functions

### 3. Railway/Render
**Best for**: Full-stack applications with persistent storage

### 4. Self-Hosted
**Best for**: Complete control, custom infrastructure

---

## 🔥 Vercel Deployment

### Prerequisites
- GitHub account
- Vercel account
- Project pushed to GitHub

### Step-by-Step Setup

**1. Prepare Repository**
```bash
# Ensure .env is not committed
git status
git add .
git commit -m "Prepare for deployment"
git push origin main
```

**2. Connect to Vercel**
1. Visit [vercel.com](https://vercel.com)
2. Sign in with GitHub
3. Click "New Project"
4. Import your repository
5. Configure project settings

**3. Environment Variables**
In Vercel dashboard, add these environment variables:
```
OPENAI_API_KEY=your_openai_key
GOOGLE_API_KEY=your_google_key
SHARED_ACCESS_TOKEN=your_secure_token
ALLOWED_ORIGINS=https://your-domain.vercel.app
NODE_ENV=production
```

**4. Deploy**
```bash
# Automatic deployment on push
git push origin main

# Manual deployment
npx vercel --prod
```

### Vercel Configuration
Create `vercel.json`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "server.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "/api/$1"
    },
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ],
  "env": {
    "NODE_ENV": "production"
  }
}
```

---

## 🌊 Netlify Deployment

### Step-by-Step Setup

**1. Build Configuration**
Create `netlify.toml`:
```toml
[build]
  command = "npm run build"
  functions = "api"
  publish = "."

[build.environment]
  NODE_ENV = "production"

[[redirects]]
  from = "/api/*"
  to = "/.netlify/functions/:splat"
  status = 200

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

**2. Deploy**
1. Connect GitHub repository to Netlify
2. Configure build settings
3. Add environment variables
4. Deploy

---

## 🚂 Railway Deployment

### Step-by-Step Setup

**1. Install Railway CLI**
```bash
npm install -g @railway/cli
railway login
```

**2. Initialize Project**
```bash
railway init
railway link
```

**3. Configure Environment**
```bash
railway variables set OPENAI_API_KEY=your_key
railway variables set SHARED_ACCESS_TOKEN=your_token
railway variables set NODE_ENV=production
```

**4. Deploy**
```bash
railway up
```

---

## 🖥️ Self-Hosted Deployment

### Using PM2 (Process Manager)

**1. Install PM2**
```bash
npm install -g pm2
```

**2. Create Ecosystem File**
Create `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [{
    name: 'website-generator',
    script: 'server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development',
      PORT: 3000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 80
    }
  }]
};
```

**3. Deploy**
```bash
# Start application
pm2 start ecosystem.config.js --env production

# Monitor
pm2 monit

# Auto-restart on server reboot
pm2 startup
pm2 save
```

### Using Docker

**1. Create Dockerfile**
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

USER node

CMD ["npm", "start"]
```

**2. Build and Run**
```bash
# Build image
docker build -t website-generator .

# Run container
docker run -d \
  --name website-gen \
  -p 3000:3000 \
  --env-file .env \
  website-generator
```

**3. Docker Compose**
Create `docker-compose.yml`:
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - .env
    restart: unless-stopped
    volumes:
      - ./generated-websites:/app/generated-websites
```

---

## 🔒 Production Security

### SSL/HTTPS Setup

**Nginx Reverse Proxy:**
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Environment Security
```env
# Production environment variables
NODE_ENV=production
SHARED_ACCESS_TOKEN=cryptographically_secure_token
ALLOWED_ORIGINS=https://yourdomain.com
RATE_LIMIT_MAX=50
MAX_JSON_SIZE=50000
```

---

## 📊 Monitoring & Logging

### Application Monitoring

**1. Health Check Endpoint**
Add to your server:
```javascript
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});
```

**2. Error Tracking**
```javascript
// Add error tracking service
const Sentry = require('@sentry/node');
Sentry.init({ dsn: 'your-sentry-dsn' });
```

### Log Management

**1. Structured Logging**
```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});
```

**2. Log Rotation**
```bash
# Install logrotate
sudo apt-get install logrotate

# Configure rotation
sudo nano /etc/logrotate.d/website-generator
```

---

## ⚡ Performance Optimization

### Caching Strategy

**1. Static Asset Caching**
```javascript
app.use(express.static('assets', {
  maxAge: '1y',
  etag: true
}));
```

**2. API Response Caching**
```javascript
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 }); // 10 minutes

app.get('/api/cached-endpoint', (req, res) => {
  const key = req.originalUrl;
  const cached = cache.get(key);
  
  if (cached) {
    return res.json(cached);
  }
  
  // Generate response and cache
  const data = generateResponse();
  cache.set(key, data);
  res.json(data);
});
```

### Database Optimization

**1. Connection Pooling**
```javascript
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000
});
```

---

## 🔄 CI/CD Pipeline

### GitHub Actions Deployment

Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to Production

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run tests
      run: npm test
    
    - name: Security audit
      run: npm audit --audit-level=high
    
    - name: Deploy to Vercel
      uses: amondnet/vercel-action@v20
      with:
        vercel-token: ${{ secrets.VERCEL_TOKEN }}
        vercel-org-id: ${{ secrets.ORG_ID }}
        vercel-project-id: ${{ secrets.PROJECT_ID }}
        vercel-args: '--prod'
```

---

## 🚨 Troubleshooting

### Common Deployment Issues

**1. Environment Variables Not Loading**
```bash
# Verify environment variables
printenv | grep API_KEY

# Check file permissions
ls -la .env
```

**2. Port Binding Issues**
```javascript
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
```

**3. Memory Issues**
```bash
# Monitor memory usage
free -h
top -p $(pgrep node)

# Increase Node.js memory limit
node --max-old-space-size=4096 server.js
```

**4. SSL Certificate Issues**
```bash
# Test SSL certificate
openssl s_client -connect yourdomain.com:443

# Verify certificate chain
curl -I https://yourdomain.com
```

### Performance Issues

**1. Slow Response Times**
- Enable compression
- Implement caching
- Optimize database queries
- Use CDN for static assets

**2. High Memory Usage**
- Monitor for memory leaks
- Implement garbage collection
- Optimize AI model usage
- Use streaming for large responses

---

## 📈 Scaling Considerations

### Horizontal Scaling
- Load balancer configuration
- Session management
- Database connection pooling
- Stateless application design

### Vertical Scaling
- CPU optimization
- Memory management
- Disk I/O optimization
- Network optimization

---

## 🎯 Post-Deployment Checklist

- [ ] SSL certificate installed and working
- [ ] Environment variables configured
- [ ] Health checks responding
- [ ] Monitoring and logging active
- [ ] Backup strategy implemented
- [ ] Security headers configured
- [ ] Rate limiting functional
- [ ] API endpoints tested
- [ ] Performance benchmarks met
- [ ] Error tracking configured

---

**🎉 Your AI Website Generator is now live in production!**
