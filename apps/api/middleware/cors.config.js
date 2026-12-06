/**
 * CORS Configuration Middleware for unijoy API
 * - Configurable origins from environment
 * - Credentials support
 * - Method and header filtering
 * - Development/production parity
 */
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : process.env.FRONTEND_ORIGIN
    ? [process.env.FRONTEND_ORIGIN]
    : ['http://localhost:3000'];

const isDevelopment = process.env.NODE_ENV !== 'production';

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) {
      return callback(null, true);
    }

    // Check if origin is in allowed list
    const isAllowed = allowedOrigins.includes(origin) || allowedOrigins.includes('*');

    if (isAllowed || isDevelopment) {
      // In development with explicit opt-in via CORS_ALLOW_ALL=true
      if (process.env.CORS_ALLOW_ALL === 'true') {
        return callback(null, true);
      }
      // In production, only allow configured origins
      if (process.env.NODE_ENV === 'production' && !allowedOrigins.includes(origin)) {
        return callback(new Error('CORS blocked: origin not allowed'), false);
      }
      return callback(null, true);
    }

    return callback(new Error('CORS blocked: origin not allowed'), false);
  },

  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
    'X-CSRF-Token',
  ],
  maxAge: 86400, // 24 hours
};

// CORS middleware to be applied early in the stack
const corsMiddleware = (req, res, next) => {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', 
    req.get('Origin') || allowedOrigins[0] || '*');
  res.setHeader('Access-Control-Allow-Methods', corsOptions.methods.join(', '));
  res.setHeader(
    'Access-Control-Allow-Headers',
    corsOptions.allowedHeaders.join(', ')
  );
  res.setHeader('Access-Control-Max-Age', corsOptions.maxAge);
  res.setHeader('Access-Control-Allow-Credentials', corsOptions.credentials);

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  next();
};

// Export configured options for use elsewhere
module.exports = {
  corsMiddleware,
  corsOptions,
  allowedOrigins,
  isDevelopment,
};