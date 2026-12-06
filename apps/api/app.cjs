require('dotenv').config();

const path = require('path');

const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const helmet = require('helmet');
const cors = require('cors');

const logger = require('./utils/loggers/winston');
const errorHandler = require('./middleware/error-handler');
const { corsOptions } = require('./middleware/cors.config');
const { apiLimiter, authLimiter } = require('./middleware/rate-limit');

const adminRoutes = require('./routes/admin');
const authRoutes = require('./routes/auth');
const eventManagementRoutes = require('./routes/event-management');
const hallRoutes = require('./routes/hall');
const hostCategoriesRoutes = require('./routes/hostCategory');
const eventRoutes = require('./routes/event');
const userRoutes = require('./routes/user');
const profileRoutes = require('./routes/profile');
const reportRoutes = require('./routes/report');
const webhookHandler = require('./routes/webhook');

const MONGODB_URI =
  process.env.MONGODB_URI ||
  process.env.MONGO_URL ||
  'mongodb://127.0.0.1:27017'; // same default as before the refactor (keeps existing local data)

const PORT = Number(process.env.PORT) || 8080;
const isProduction = process.env.NODE_ENV === 'production';

// Refuse to boot in production with the insecure fallback JWT secret.
if (isProduction && !process.env.JWT_SECRET) {
  logger.error('JWT_SECRET is not set. Refusing to start in production.');
  process.exit(1);
}

const app = express();

// Behind Render / Vercel / nginx: needed for correct client IPs (rate limiting).
app.set('trust proxy', 1);

// ---------- Security & CORS (before body parsers so headers survive parser errors) ----------
app.use(
  helmet({
    // Event images under /images are loaded cross-origin by the website.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors(corsOptions));

// ---------- Health check (not rate limited; used by Docker / Render) ----------
app.get('/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    db: dbUp ? 'connected' : 'disconnected',
    uptime: process.uptime(),
  });
});

// ---------- Stripe webhook: must receive the RAW body for signature verification ----------
app.post('/webhook', express.raw({ type: 'application/json' }), webhookHandler);

// ---------- Body parsing & uploads ----------
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.json({ limit: '10mb' }));

const imageFilter = (req, file, cb) => {
  cb(null, ['image/png', 'image/jpg', 'image/jpeg', 'image/webp'].includes(file.mimetype));
};
app.use(
  multer({
    storage: multer.memoryStorage(), // uploaded to external image hosting by ImageUploadService
    fileFilter: imageFilter,
    limits: { fileSize: 10 * 1024 * 1024 },
  }).single('image')
);

app.use('/images', express.static(path.join(__dirname, 'images')));

// ---------- API docs (non-production unless explicitly enabled) ----------
if (!isProduction || process.env.API_DOCS_ENABLED === 'true') {
  try {
    const swaggerUi = require('swagger-ui-express');
    const YAML = require('yamljs'); // devDependency: absent in production images
    const swaggerDocument = YAML.load(path.join(__dirname, 'openapi.yaml'));
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
  } catch (err) {
    logger.warn(`API docs disabled: ${err.message}`);
  }
}

// ---------- Rate limiting ----------
app.use(apiLimiter);
app.use('/auth', authLimiter);

// ---------- Routes ----------
app.use('/admin', adminRoutes);
app.use('/host', eventManagementRoutes); // /host/events ... (used by the website)
app.use('/auth', authRoutes);
app.use('/halls', hallRoutes);
app.use('/host-categories', hostCategoriesRoutes);
app.use('/events', eventRoutes);
app.use('/users', userRoutes);
app.use('/profile', profileRoutes);
app.use('/reports', reportRoutes);

// ---------- 404 & errors ----------
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  const isClientError = ['CastError', 'ValidationError'].includes(err.name);
  if (!isClientError && (!err.statusCode || err.statusCode >= 500)) {
    logger.error(`${req.method} ${req.originalUrl} - ${err.stack || err.message}`);
  }
  errorHandler(err, req, res, next);
});

// ---------- Startup ----------
async function start() {
  try {
    await mongoose.connect(MONGODB_URI);
    logger.info('Connected to MongoDB');
  } catch (err) {
    logger.error(`MongoDB connection failed: ${err.message}`);
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
  });

  // Hourly jobs: free halls whose reservations have ended; remind attendees ~24h ahead.
  require('./jobs/freeExpiredHalls');
  require('./jobs/eventReminders').start();

  const shutdown = (signal) => {
    logger.info(`${signal} received, shutting down...`);
    server.close(() => {
      mongoose.connection.close(false).finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

if (require.main === module) {
  start();
}

module.exports = app;
