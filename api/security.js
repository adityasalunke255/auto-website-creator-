// Security middleware and utilities
const crypto = require('crypto');

// Rate limiting store
const rateLimitStore = new Map();

// Input validation schemas
const validationSchemas = {
  websiteGeneration: {
    websiteType: /^(business|portfolio|ecommerce|blog|restaurant|landing)$/,
    businessName: /^[a-zA-Z0-9\s\-_]{1,100}$/,
    description: /^.{1,500}$/,
    colorScheme: /^[a-zA-Z0-9_]{1,50}$/,
    fontStyle: /^[a-zA-Z0-9_]{1,50}$/
  },
  contact: {
    name: /^[a-zA-Z\s]{1,100}$/,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: /^.{1,1000}$/
  }
};

// Security headers
function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Content-Security-Policy', 
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline'; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https:; " +
    "connect-src 'self' https:; " +
    "font-src 'self'; " +
    "object-src 'none'; " +
    "base-uri 'self'; " +
    "form-action 'self'"
  );
}

// Rate limiting
function rateLimit(req, res, options = {}) {
  const {
    windowMs = 15 * 60 * 1000, // 15 minutes
    maxRequests = 100,
    skipSuccessfulRequests = false
  } = options;

  const clientId = getClientId(req);
  const now = Date.now();
  const windowStart = now - windowMs;

  // Clean old entries
  const clientData = rateLimitStore.get(clientId) || [];
  const validRequests = clientData.filter(timestamp => timestamp > windowStart);

  if (validRequests.length >= maxRequests) {
    res.statusCode = 429;
    res.setHeader('Retry-After', Math.ceil(windowMs / 1000));
    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', 0);
    res.setHeader('X-RateLimit-Reset', new Date(now + windowMs).toISOString());
    return res.end(JSON.stringify({
      ok: false,
      error: 'Too many requests',
      retryAfter: Math.ceil(windowMs / 1000)
    }));
  }

  // Add current request
  validRequests.push(now);
  rateLimitStore.set(clientId, validRequests);

  // Set rate limit headers
  res.setHeader('X-RateLimit-Limit', maxRequests);
  res.setHeader('X-RateLimit-Remaining', maxRequests - validRequests.length);
  res.setHeader('X-RateLimit-Reset', new Date(now + windowMs).toISOString());

  return null; // Continue processing
}

// Get client identifier
function getClientId(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded ? forwarded.split(',')[0].trim() : req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'] || '';
  return crypto.createHash('sha256').update(ip + userAgent).digest('hex').substring(0, 16);
}

// Input validation
function validateInput(data, schema) {
  const errors = [];
  
  for (const [field, pattern] of Object.entries(schema)) {
    const value = data[field];
    
    if (value === undefined || value === null) {
      errors.push(`Field '${field}' is required`);
      continue;
    }
    
    if (typeof value !== 'string') {
      errors.push(`Field '${field}' must be a string`);
      continue;
    }
    
    if (!pattern.test(value)) {
      errors.push(`Field '${field}' has invalid format`);
    }
  }
  
  return errors;
}

// Sanitize input
function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim()
    .substring(0, 10000); // Limit length
}

// Sanitize object recursively
function sanitizeObject(obj) {
  if (typeof obj !== 'object' || obj === null) {
    return sanitizeInput(obj);
  }
  
  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }
  
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    const sanitizedKey = sanitizeInput(key);
    sanitized[sanitizedKey] = sanitizeObject(value);
  }
  
  return sanitized;
}

// Authentication middleware
function authenticate(req, res) {
  const token = req.headers.authorization || req.headers['x-access-token'];
  const expectedToken = process.env.SHARED_ACCESS_TOKEN;
  
  if (!expectedToken) {
    // If no token is configured, allow access (development mode)
    return null;
  }
  
  if (!token) {
    res.statusCode = 401;
    return res.end(JSON.stringify({
      ok: false,
      error: 'Authentication required'
    }));
  }
  
  const providedToken = token.replace('Bearer ', '');
  
  if (providedToken !== expectedToken) {
    res.statusCode = 401;
    return res.end(JSON.stringify({
      ok: false,
      error: 'Invalid authentication token'
    }));
  }
  
  return null; // Continue processing
}

// Path traversal protection
function validatePath(requestPath) {
  const normalized = requestPath.replace(/\\/g, '/');
  
  // Check for path traversal attempts
  if (normalized.includes('../') || normalized.includes('..\\')) {
    return false;
  }
  
  // Check for absolute paths
  if (normalized.startsWith('/') && !normalized.startsWith('/api/')) {
    return false;
  }
  
  return true;
}

// Request size limiting
function limitRequestSize(req, res, maxSize = 1024 * 1024) { // 1MB default
  let size = 0;
  
  req.on('data', chunk => {
    size += chunk.length;
    if (size > maxSize) {
      res.statusCode = 413;
      res.end(JSON.stringify({
        ok: false,
        error: 'Request too large'
      }));
      req.destroy();
    }
  });
}

// Security middleware wrapper
function securityMiddleware(options = {}) {
  return (req, res, next) => {
    // Set security headers
    setSecurityHeaders(res);
    
    // Limit request size
    limitRequestSize(req, res, options.maxRequestSize);
    
    // Rate limiting
    const rateLimitResult = rateLimit(req, res, options.rateLimit);
    if (rateLimitResult) return rateLimitResult;
    
    // Authentication (if enabled)
    if (options.requireAuth) {
      const authResult = authenticate(req, res);
      if (authResult) return authResult;
    }
    
    // Path validation
    if (!validatePath(req.url)) {
      res.statusCode = 400;
      return res.end(JSON.stringify({
        ok: false,
        error: 'Invalid request path'
      }));
    }
    
    // Continue to next middleware
    if (next) next();
  };
}

// Secure error handler
function handleError(error, req, res) {
  console.error('Security Error:', {
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url,
    userAgent: req.headers['user-agent'],
    ip: req.headers['x-forwarded-for'] || req.connection.remoteAddress,
    error: error.message
  });
  
  // Don't expose internal errors in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  res.statusCode = 500;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({
    ok: false,
    error: isDevelopment ? error.message : 'Internal server error',
    ...(isDevelopment && { stack: error.stack })
  }));
}

module.exports = {
  setSecurityHeaders,
  rateLimit,
  validateInput,
  sanitizeInput,
  sanitizeObject,
  authenticate,
  validatePath,
  limitRequestSize,
  securityMiddleware,
  handleError,
  validationSchemas
};
