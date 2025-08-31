# 🛠️ Setup Guide

Complete setup instructions for the AI Website Generator.

## 📋 Prerequisites

- **Node.js**: Version 18.0.0 or higher
- **Git**: For deployment features (optional)
- **Text Editor**: VS Code, Sublime, or similar

## 🚀 Installation Steps

### 1. Download the Project

**Option A: GitHub Clone**
```bash
git clone <repository-url>
cd website_creator
```

**Option B: Download ZIP**
1. Download ZIP from GitHub
2. Extract to your desired directory
3. Open terminal in the extracted folder

### 2. Install Dependencies

```bash
npm install
```

This installs:
- `express` - Web framework for development server
- `helmet` - Security middleware
- `eslint` - Code quality checking
- `jshint` - Additional code validation

### 3. Environment Configuration

**Copy the example environment file:**
```bash
cp .env.example .env
```

**Edit `.env` file with your API keys:**

#### Required for Full Functionality
```env
# At least one AI service is required
OPENAI_API_KEY=sk-your-openai-key-here
# OR
GOOGLE_API_KEY=your-google-api-key-here
# OR  
GROQ_API_KEY=your-groq-api-key-here

# Security (required)
SHARED_ACCESS_TOKEN=your-secure-random-token-here
```

#### Optional Services
```env
# Image Services
UNSPLASH_ACCESS_KEY=your-unsplash-key
PEXELS_API_KEY=your-pexels-key

# Deployment
GITHUB_TOKEN=your-github-token
VERCEL_API_TOKEN=your-vercel-token

# Vector Database
PINECONE_API_KEY=your-pinecone-key
PINECONE_UPSERT_URL=your-pinecone-upsert-url
PINECONE_QUERY_URL=your-pinecone-query-url
```

### 4. Generate Secure Token

**Create a secure access token:**
```bash
# Option 1: Use Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Option 2: Use OpenSSL
openssl rand -hex 32

# Option 3: Online generator
# Visit: https://www.uuidgenerator.net/
```

Add the generated token to your `.env` file:
```env
SHARED_ACCESS_TOKEN=your_generated_secure_token_here
```

## 🔑 API Key Setup

### OpenAI API Key
1. Visit [OpenAI Platform](https://platform.openai.com/)
2. Create account or sign in
3. Go to API Keys section
4. Create new secret key
5. Copy key to `.env` file

### Google API Key
1. Visit [Google Cloud Console](https://console.cloud.google.com/)
2. Create new project or select existing
3. Enable required APIs (Gemini, etc.)
4. Create credentials → API Key
5. Copy key to `.env` file

### Unsplash API Key
1. Visit [Unsplash Developers](https://unsplash.com/developers)
2. Create new application
3. Copy Access Key and Secret Key
4. Add both keys to `.env` file

### GitHub Token
1. Go to GitHub Settings → Developer settings
2. Personal access tokens → Tokens (classic)
3. Generate new token
4. Select scopes: `repo`, `workflow`
5. Copy token to `.env` file

## 🧪 Verify Installation

### 1. Run Tests
```bash
# Run all tests
npm test

# Run specific tests
npm run security-test
node tests/smoke.test.js
```

### 2. Start Development Server
```bash
# Express server with hot reload
npm run dev

# Zero-dependency server
npm start
```

### 3. Test API Access
```bash
# Test with curl
curl -X POST http://localhost:3000/api/generate-website \
  -H "Content-Type: application/json" \
  -H "x-access-token: your_token_here" \
  -d '{
    "businessName": "Test Company",
    "websiteType": "business",
    "description": "Test website generation"
  }'
```

## 🔧 Configuration Options

### Development Mode
```env
NODE_ENV=development
MOCK_EXTERNAL=1  # Use mock responses for external APIs
```

### Production Mode
```env
NODE_ENV=production
MOCK_EXTERNAL=0  # Use real API calls
```

### Security Settings
```env
# Rate limiting (requests per 15 minutes)
RATE_LIMIT_MAX=100

# Request size limit (bytes)
MAX_JSON_SIZE=100000

# Allowed origins for CORS
ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com
```

## 🐛 Troubleshooting

### Common Issues

**1. "Module not found" errors**
```bash
# Clear npm cache and reinstall
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

**2. "Permission denied" errors**
```bash
# Fix permissions (Unix/Mac)
sudo chown -R $(whoami) ~/.npm
sudo chown -R $(whoami) ./node_modules

# Windows: Run terminal as Administrator
```

**3. "API key invalid" errors**
- Verify API keys are correctly copied
- Check for extra spaces or characters
- Ensure API keys have proper permissions
- Test with `MOCK_EXTERNAL=1` first

**4. "Port already in use" errors**
```bash
# Find process using port 3000
lsof -i :3000  # Mac/Linux
netstat -ano | findstr :3000  # Windows

# Kill process or use different port
PORT=3001 npm start
```

**5. "Rate limit exceeded" errors**
- Wait 15 minutes for rate limit reset
- Check if multiple instances are running
- Verify SHARED_ACCESS_TOKEN is unique

### Debug Mode

**Enable detailed logging:**
```bash
DEBUG=* npm start
```

**Check server logs:**
```bash
tail -f server.log  # If logging to file
```

## 🔒 Security Checklist

Before deployment, ensure:

- [ ] All API keys are secure and not committed to Git
- [ ] `.env` file is in `.gitignore`
- [ ] SHARED_ACCESS_TOKEN is cryptographically secure
- [ ] ALLOWED_ORIGINS is properly configured
- [ ] Rate limiting is enabled
- [ ] Security tests pass: `npm run security-test`

## 📁 Directory Structure

After setup, your directory should look like:
```
website_creator/
├── .env                    # Your API keys (DO NOT COMMIT)
├── .env.example           # Template for environment variables
├── .gitignore             # Git ignore rules
├── package.json           # Dependencies and scripts
├── server.js              # Main server file
├── dev-server.js          # Development server
├── api/                   # API endpoints
├── assets/                # Static assets
├── docs/                  # Documentation
├── tests/                 # Test suites
├── generated-websites/    # Generated website output
└── node_modules/          # Dependencies (auto-generated)
```

## 🚀 Next Steps

1. **Test the system**: Generate your first website
2. **Customize settings**: Adjust configuration for your needs
3. **Deploy**: Follow the deployment guide
4. **Monitor**: Set up logging and monitoring
5. **Scale**: Consider production optimizations

## 📞 Getting Help

- **Documentation**: Check `/docs` directory
- **Issues**: Create GitHub issue
- **Community**: Join discussions
- **Security**: Report issues privately

---

**🎉 You're ready to generate AI-powered websites!**
