'use strict';

/**
 * Application Bootstrap
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const http = require('http');

// ─── Core ─────────────────────────────────────────────────────────────────────

const { connectDB } = require('./core/db/connection');
const { responseSenderMiddleware } = require('./core/response/sender');
const { sanitizeMiddleware } = require('./core/security/sanitize');
const { globalErrorHandler, notFoundHandler } = require('./core/errors/handler');
const { configureAuthLoader } = require('./core/middleware/auth.middleware');
const { rateLimitPresets } = require('./core/middleware/rateLimit.middleware');

// ─── Models (Required Early) ──────────────────────────────────────────────────

require('./modules/auth/models/JtiDenylist');
require('./modules/auth/models/AuthCredential');
require('./modules/auth/models/RefreshSession');
const User = require('./modules/users/models/User');

// ─── Auth user loader ─────────────────────────────────────────────────────────

configureAuthLoader(async ({ sub }) => {
  const user = await User.findById(sub);
  if (!user || !user.is_enabled || user.status === 'blocked' || user.isDeleted) return null;
  return user;
});

// ─── App setup ────────────────────────────────────────────────────────────────

const app = express();

// 1. Security headers
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// 2. CORS
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

// 3. Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 4. Cookie parser
app.use(cookieParser());

// 4.5. i18n
const { i18nMiddleware } = require('./core/middleware/i18n.middleware');
app.use(i18nMiddleware());

// 5. Input sanitization
app.use(sanitizeMiddleware());

// 6. Response helpers
app.use(responseSenderMiddleware());

// 7. General API rate limit
app.use('/api', rateLimitPresets.api);

// ─── Health check ─────────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
  res.sendSuccess({
    status: 'ok',
    version: process.env.npm_package_version || '1.0.0',
    uptime: Math.floor(process.uptime()),
  });
});

// ─── Mount routes ─────────────────────────────────────────────────────────────

app.use('/api/auth', require('./modules/auth/routes/auth.routes'));
app.use('/api/users', require('./modules/users/routes/user.routes'));
app.use('/api/projects', require('./modules/projects/routes/project.routes'));
app.use('/api/categories', require('./modules/categories/routes/category.routes'));
app.use('/api/finance', require('./modules/finance/routes/finance.routes'));
app.use('/api/dashboard', require('./modules/dashboard/routes/dashboard.routes'));
app.use('/api/notifications', require('./modules/notifications/routes/notification.routes'));
app.use('/api/logs', require('./modules/logs/routes/log.routes'));
app.use('/api/files', require('./modules/files/routes/file.routes'));
app.use('/api/integrations/google-sheets', require('./modules/integrations/routes/googleSheets.routes'));
app.use('/api/beneficiaries', require('./modules/beneficiaries/routes/beneficiary.routes'));
app.use('/api/bank-accounts', require('./modules/bankAccounts/routes/bankAccount.routes'));
app.use('/api/user/language', require('./modules/language/routes/language.routes'));
app.use('/api/assistant', require('./modules/assistant/routes/assistant.routes'));

// ─── Error handling ───────────────────────────────────────────────────────────

app.use(notFoundHandler);
app.use(globalErrorHandler);

// ─── DB connect + start (if not imported) ─────────────────────────────────────

connectDB().catch((err) => {
  console.error('[STARTUP] Database connection failed:', err.message);
  process.exit(1);
});

// For backward compatibility during migration tests
module.exports = app;
