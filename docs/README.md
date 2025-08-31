# 🤖 AI-Powered Website Generator

A sophisticated AI-driven platform that generates complete, production-ready websites using advanced multi-agent AI collaboration and enterprise-grade security.

## 🌟 Features

- **🧠 AI Council System**: 4 specialized AI agents collaborate for 2 minutes to design your website
- **🏗️ Complete Website Generation**: 20+ files including HTML, CSS, JavaScript, assets, and documentation
- **🔒 Enterprise Security**: Rate limiting, input validation, DDoS protection, and security headers
- **⚡ Zero Dependencies**: Runs on pure Node.js without external packages for core functionality
- **🎨 Modern Design**: Responsive, accessible websites with animations and interactive components
- **📊 Analytics Ready**: Built-in tracking and performance monitoring setup
- **🚀 Production Ready**: CI/CD pipeline with automated testing and security scanning

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Git (for deployment features)

### Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd website_creator
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**
```bash
cp .env.example .env
# Edit .env with your API keys (see Configuration section)
```

4. **Start the development server**
```bash
npm run dev
# or
npm start
```

5. **Open your browser**
Navigate to `http://localhost:3000`

## 🔧 Configuration

### Required API Keys

Create a `.env` file with your API keys:

```env
# AI Services (at least one required)
OPENAI_API_KEY=your_openai_api_key
GOOGLE_API_KEY=your_google_api_key
GROQ_API_KEY=your_groq_api_key

# Media Services (optional)
UNSPLASH_ACCESS_KEY=your_unsplash_key
PEXELS_API_KEY=your_pexels_key

# Deployment (optional)
GITHUB_TOKEN=your_github_token
VERCEL_API_TOKEN=your_vercel_token

# Security
SHARED_ACCESS_TOKEN=your_secure_random_token
ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com
```

### Security Configuration

- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Request Size**: Maximum 10MB payload
- **Authentication**: Token-based access control
- **CORS**: Configurable allowed origins

## 🎯 Usage

### 1. Basic Website Generation

**Via Web Interface:**
1. Open `http://localhost:3000`
2. Fill in business details
3. Select website type
4. Click "Generate Website"
5. Wait for AI Council debate (2 minutes)
6. Download your complete website

**Via API:**
```bash
curl -X POST http://localhost:3000/api/generate-website \
  -H "Content-Type: application/json" \
  -H "x-access-token: your_token" \
  -d '{
    "businessName": "My Business",
    "websiteType": "business",
    "description": "Professional services company"
  }'
```

### 2. AI Council Collaboration

The system uses 4 specialized AI agents:
- **🏗️ Architect**: System structure and technical decisions
- **🎨 Designer**: UI/UX design and visual appeal
- **⚡ Developer**: Code quality and functionality
- **🎯 Strategist**: Business strategy and user experience

### 3. Generated Website Structure

Each generated website includes:
```
your-website/
├── index.html              # Main homepage
├── about/index.html         # About page
├── services/index.html      # Services page
├── contact/index.html       # Contact page
├── assets/
│   ├── css/
│   │   ├── main.css        # Main styles
│   │   ├── components.css  # Component styles
│   │   └── animations.css  # Animation styles
│   ├── js/
│   │   ├── main.js         # Core functionality
│   │   ├── navigation.js   # Navigation logic
│   │   └── animations.js   # Animation controls
│   └── images/
│       └── favicon.ico     # Generated favicon
├── components/
│   ├── header.html         # Reusable header
│   ├── footer.html         # Reusable footer
│   └── contact-form.html   # Contact form
├── data/
│   ├── config.json         # Site configuration
│   ├── content.json        # Content data
│   └── navigation.json     # Navigation structure
├── docs/
│   ├── setup.md           # Setup instructions
│   └── customization.md   # Customization guide
├── README.md              # Project documentation
├── robots.txt             # SEO configuration
└── sitemap.xml           # Site structure
```

## 🔌 API Endpoints

### Core Generation
- `POST /api/generate-website` - Generate complete website
- `POST /api/agents` - AI Council collaboration
- `POST /api/agents_new` - Enhanced AI strategy generation

### Content & Media
- `POST /api/generate-copy` - Generate content only
- `GET /api/images` - Search stock images
- `POST /api/contact` - Handle contact forms

### Deployment & Storage
- `POST /api/deploy` - Deploy to GitHub
- `POST /api/pinecone/upsert` - Store website data
- `POST /api/pinecone/query` - Query stored websites

### Utilities
- `POST /api/proxy` - Secure API proxy
- `GET /api/analytics-dashboard` - Performance analytics
- `POST /api/continuous-improvement` - System optimization

## 🧪 Testing

### Run All Tests
```bash
npm test
```

### Security Tests
```bash
npm run security-test
```

### Code Quality
```bash
npm run lint
npm run audit
```

### Individual Test Suites
```bash
node tests/smoke.test.js          # API endpoint tests
node tests/test_agents.smoke.js   # AI system tests
node tests/security.test.js       # Security validation
```

## 🚀 Deployment

### Local Development
```bash
npm run dev    # Express server with hot reload
npm start      # Zero-dependency Node.js server
```

### Production Deployment

**Vercel (Recommended):**
1. Connect your GitHub repository to Vercel
2. Configure environment variables in Vercel dashboard
3. Deploy automatically on push

**Manual Deployment:**
1. Set `NODE_ENV=production`
2. Configure production API keys
3. Run `npm start`
4. Set up reverse proxy (nginx/Apache)

## 🔒 Security Features

### Built-in Protection
- **Rate Limiting**: Prevents API abuse and DDoS attacks
- **Input Validation**: XSS and injection attack prevention
- **Path Traversal Protection**: Secure file system access
- **Security Headers**: CSP, X-Frame-Options, HSTS
- **Request Size Limiting**: Prevents memory exhaustion
- **Authentication**: Token-based access control

### Security Headers Applied
```
Content-Security-Policy: default-src 'self'
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), microphone=(), camera=()
```

## 🛠️ Development

### Project Structure
```
website_creator/
├── api/                    # API endpoints and business logic
├── assets/                 # Static assets (CSS, JS, images)
├── tests/                  # Test suites
├── docs/                   # Documentation
├── .github/workflows/      # CI/CD pipeline
├── server.js              # Zero-dependency server
├── dev-server.js          # Express development server
└── package.json           # Dependencies and scripts
```

### Adding New Features
1. Create API endpoint in `api/` directory
2. Add tests in `tests/` directory
3. Update documentation
4. Run security and quality checks

### Environment Modes
- **Development**: `MOCK_EXTERNAL=1` - Uses mock responses
- **Production**: `NODE_ENV=production` - Full API integration

## 📚 Advanced Usage

### Custom AI Agents
Extend the AI system by modifying `api/agents_new.js`:
```javascript
const customAgent = {
  name: 'SEO Specialist',
  role: 'seo_optimization',
  expertise: ['keyword_research', 'meta_tags', 'schema_markup'],
  personality: 'data-driven and analytical'
};
```

### Website Templates
Add new website types in `website-structures.json`:
```json
{
  "custom_type": {
    "name": "Custom Website",
    "folders": ["custom", "assets"],
    "files": {
      "index.html": {"type": "html", "priority": "high"}
    }
  }
}
```

## 🐛 Troubleshooting

### Common Issues

**API Key Errors:**
- Ensure all required API keys are set in `.env`
- Check API key validity and permissions
- Use `MOCK_EXTERNAL=1` for development without API keys

**Generation Failures:**
- Check server logs for detailed error messages
- Verify input validation requirements
- Ensure sufficient disk space for generated files

**Security Test Failures:**
- Start the server before running security tests
- Check rate limiting configuration
- Verify security middleware is properly loaded

### Debug Mode
Enable detailed logging:
```bash
NODE_ENV=development npm start
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `npm test && npm run security-test`
5. Submit a pull request

### Code Standards
- Follow ESLint configuration
- Add tests for new features
- Update documentation
- Ensure security compliance

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Documentation**: Check `/docs` directory
- **Issues**: Create GitHub issues for bugs
- **Security**: Report security issues privately
- **Community**: Join our discussions

---

**⚠️ Security Notice**: Always protect your API keys and never commit them to version control. Use environment variables and secure deployment practices.
