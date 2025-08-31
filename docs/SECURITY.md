# 🔒 Security Guide

Comprehensive security documentation for the AI Website Generator.

## 🛡️ Security Architecture

### Multi-Layer Protection
1. **Input Validation** - Sanitize all user inputs
2. **Rate Limiting** - Prevent abuse and DDoS attacks
3. **Authentication** - Token-based access control
4. **Authorization** - Role-based permissions
5. **Encryption** - Secure data transmission
6. **Monitoring** - Real-time threat detection

## 🔐 Authentication & Authorization

### Token-Based Authentication
All API endpoints require authentication via header:
```
x-access-token: your_shared_access_token
```

### Secure Token Generation
```bash
# Generate cryptographically secure token
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Or use OpenSSL
openssl rand -hex 32
```

### Token Security Best Practices
- **Length**: Minimum 32 characters
- **Complexity**: Use random bytes, not predictable patterns
- **Storage**: Environment variables only, never hardcode
- **Rotation**: Change tokens regularly in production
- **Scope**: Limit token permissions to minimum required

## 🚫 Input Validation & Sanitization

### Automatic Protection
All inputs are automatically processed through security middleware:

```javascript
// XSS Protection
function sanitizeHtml(input) {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

// SQL Injection Prevention
function sanitizeString(input) {
  return input.replace(/['"\\;]/g, '');
}
```

### Validation Rules
- **Business Name**: 1-100 characters, alphanumeric + spaces
- **Website Type**: Predefined enum values only
- **Description**: Maximum 1000 characters
- **File Paths**: Restricted to safe characters
- **JSON Payloads**: Maximum 10MB size

## ⚡ Rate Limiting

### Default Limits
- **API Endpoints**: 100 requests per 15 minutes per IP
- **File Generation**: 10 websites per hour per IP
- **Contact Forms**: 5 submissions per hour per IP

### Rate Limit Headers
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

### Bypass for Development
```env
RATE_LIMIT_BYPASS=development_token_here
```

## 🔒 Security Headers

### Implemented Headers
```javascript
// Content Security Policy
'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';"

// XSS Protection
'X-XSS-Protection': '1; mode=block'

// Frame Options
'X-Frame-Options': 'DENY'

// Content Type Options
'X-Content-Type-Options': 'nosniff'

// Referrer Policy
'Referrer-Policy': 'strict-origin-when-cross-origin'

// Permissions Policy
'Permissions-Policy': 'geolocation=(), microphone=(), camera=()'
```

## 🛡️ Path Traversal Protection

### Safe Path Validation
```javascript
function validatePath(inputPath) {
  // Normalize path
  const normalized = path.normalize(inputPath);
  
  // Check for directory traversal
  if (normalized.includes('..')) {
    return false;
  }
  
  // Ensure path is within allowed directories
  const allowedDirs = ['/api', '/assets', '/generated-websites'];
  return allowedDirs.some(dir => normalized.startsWith(dir));
}
```

### File System Security
- **Restricted Access**: Only specific directories accessible
- **Extension Validation**: Only safe file extensions allowed
- **Size Limits**: Maximum file sizes enforced
- **Quarantine**: Suspicious files isolated

## 🔐 API Key Protection

### Environment Variable Security
```env
# ✅ SECURE - Environment variables
OPENAI_API_KEY=sk-your-key-here

# ❌ INSECURE - Never hardcode in source
const apiKey = "sk-your-key-here"; // DON'T DO THIS
```

### API Key Rotation
1. Generate new API key
2. Update environment variables
3. Test functionality
4. Revoke old API key
5. Monitor for issues

### Key Validation
```javascript
function validateApiKey(key) {
  // Check format
  if (!key || typeof key !== 'string') return false;
  
  // Check length (OpenAI keys are typically 51 chars)
  if (key.length < 20) return false;
  
  // Check prefix for known services
  const validPrefixes = ['sk-', 'gsk_', 'AIza'];
  return validPrefixes.some(prefix => key.startsWith(prefix));
}
```

## 🚨 Error Handling Security

### Secure Error Responses
```javascript
// ✅ SECURE - Generic error message
{
  "ok": false,
  "error": "Invalid request parameters"
}

// ❌ INSECURE - Exposes internal details
{
  "ok": false,
  "error": "Database connection failed: Connection refused at 192.168.1.100:5432"
}
```

### Error Logging
```javascript
// Log detailed errors server-side only
console.error('Detailed error:', {
  error: error.message,
  stack: error.stack,
  user: req.user?.id,
  ip: req.ip,
  timestamp: new Date().toISOString()
});

// Return generic error to client
res.status(500).json({
  ok: false,
  error: 'Internal server error'
});
```

## 🔍 Security Monitoring

### Threat Detection
```javascript
// Suspicious activity patterns
const suspiciousPatterns = [
  /\b(union|select|insert|delete|drop)\b/i, // SQL injection
  /<script|javascript:|vbscript:/i,          // XSS attempts
  /\.\.\/|\.\.\\|%2e%2e/i,                  // Path traversal
  /\b(eval|exec|system)\b/i                 // Code injection
];

function detectThreats(input) {
  return suspiciousPatterns.some(pattern => pattern.test(input));
}
```

### Security Logging
```javascript
function logSecurityEvent(event, details) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    event: event,
    ip: details.ip,
    userAgent: details.userAgent,
    severity: details.severity || 'medium',
    details: details
  };
  
  // Log to security monitoring system
  securityLogger.warn('Security event detected', logEntry);
}
```

## 🔒 Data Protection

### Sensitive Data Handling
- **API Keys**: Never log or expose in responses
- **User Data**: Encrypt at rest and in transit
- **Generated Content**: Sanitize before storage
- **Logs**: Exclude sensitive information

### Data Retention
- **Generated Websites**: Auto-delete after 30 days
- **Logs**: Rotate and archive after 90 days
- **User Sessions**: Expire after 24 hours
- **Temporary Files**: Clean up immediately

## 🛡️ HTTPS & SSL

### SSL Configuration
```javascript
const https = require('https');
const fs = require('fs');

const options = {
  key: fs.readFileSync('private-key.pem'),
  cert: fs.readFileSync('certificate.pem'),
  // Additional security options
  secureProtocol: 'TLSv1_2_method',
  ciphers: 'ECDHE-RSA-AES128-GCM-SHA256:!RC4:!MD5:!aNULL:!eNULL:!NULL:!DH:!EDH:!EXP:+HIGH:+MEDIUM',
  honorCipherOrder: true
};

https.createServer(options, app).listen(443);
```

### HSTS Headers
```javascript
app.use((req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  next();
});
```

## 🔐 Secrets Management

### Environment Variables
```bash
# Production secrets management
export OPENAI_API_KEY=$(vault kv get -field=api_key secret/openai)
export SHARED_ACCESS_TOKEN=$(vault kv get -field=token secret/auth)
```

### Docker Secrets
```yaml
version: '3.8'
services:
  app:
    image: website-generator
    secrets:
      - openai_key
      - access_token
    environment:
      OPENAI_API_KEY_FILE: /run/secrets/openai_key
      
secrets:
  openai_key:
    external: true
  access_token:
    external: true
```

## 🚨 Incident Response

### Security Incident Checklist
1. **Identify** - Detect and classify the incident
2. **Contain** - Isolate affected systems
3. **Eradicate** - Remove the threat
4. **Recover** - Restore normal operations
5. **Learn** - Document and improve

### Emergency Procedures
```bash
# Immediately revoke compromised tokens
curl -X POST https://api.openai.com/v1/auth/revoke \
  -H "Authorization: Bearer $COMPROMISED_TOKEN"

# Block suspicious IPs
iptables -A INPUT -s SUSPICIOUS_IP -j DROP

# Enable emergency mode
export EMERGENCY_MODE=true
systemctl restart website-generator
```

## 🔍 Security Testing

### Automated Security Tests
```bash
# Run security test suite
npm run security-test

# Test specific vulnerabilities
node tests/security.test.js --test=rate-limiting
node tests/security.test.js --test=input-validation
node tests/security.test.js --test=path-traversal
```

### Manual Security Testing
```bash
# Test rate limiting
for i in {1..110}; do
  curl -X POST http://localhost:3000/api/test
done

# Test input validation
curl -X POST http://localhost:3000/api/generate-website \
  -d '{"businessName":"<script>alert(1)</script>"}'

# Test path traversal
curl http://localhost:3000/../../../etc/passwd
```

## 📋 Security Checklist

### Pre-Deployment Security Audit
- [ ] All API keys secured in environment variables
- [ ] Rate limiting configured and tested
- [ ] Input validation implemented on all endpoints
- [ ] Security headers configured
- [ ] HTTPS enabled with valid SSL certificate
- [ ] Error handling doesn't expose sensitive information
- [ ] Path traversal protection implemented
- [ ] Authentication required for all sensitive endpoints
- [ ] Security tests passing
- [ ] Monitoring and logging configured

### Regular Security Maintenance
- [ ] API keys rotated quarterly
- [ ] Dependencies updated and audited monthly
- [ ] Security logs reviewed weekly
- [ ] Penetration testing performed annually
- [ ] Security policies updated as needed
- [ ] Team security training completed

## 🚨 Vulnerability Reporting

### Responsible Disclosure
If you discover a security vulnerability:

1. **DO NOT** create a public GitHub issue
2. **DO** email security concerns privately
3. **INCLUDE** detailed reproduction steps
4. **ALLOW** reasonable time for fix before disclosure
5. **FOLLOW UP** if no response within 48 hours

### Bug Bounty Guidelines
- **Scope**: Production systems only
- **Rewards**: Recognition and potential monetary rewards
- **Rules**: No social engineering, DoS attacks, or data destruction
- **Timeline**: 90 days for fix before public disclosure

---

**🔒 Security is everyone's responsibility. Stay vigilant and keep your systems secure!**
