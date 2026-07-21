const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');

dotenv.config();

const connectDB = require('./config/db');
const i18n = require('./config/i18n');
const i18nMiddleware = require('./middlewares/i18nMiddleware');
const authRoutes = require('./routes/authRoutes');
const languageRoutes = require('./routes/languageRoutes');
const projectRoutes = require('./routes/projectRoutes');
const reportPeriodRoutes = require('./routes/reportPeriodRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const cookieParser = require('cookie-parser');
const notificationRoutes = require('./routes/notificationRoutes');
const fileRoutes = require('./routes/fileRoutes');
const financeRoutes = require('./routes/financeRoutes');
const googleSheetsRoutes = require('./routes/googleSheetsRoutes');
const ServiceError = require('./utils/ServiceError');

connectDB();

const app = express();

app.use(cors());
app.use(express.json());
app.use(cookieParser());

// i18n configuration
app.use(i18n.init);
app.use(i18nMiddleware);

// تحميل المودلز لتأسيس Collections
require('./models/User');
require('./models/Project');
require('./models/ReportPeriod');
require('./models/Category');
require('./models/Message');
require('./models/Notification');
require('./models/BudgetLine');
require('./models/JournalOperation');

// اختبار بسيط
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: req.__('common.server_running') });
});

app.use('/api/auth', authRoutes);
app.use('/api/user/language', languageRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/report-periods', reportPeriodRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/integrations/google-sheets', googleSheetsRoutes);
app.use('/files', fileRoutes);

app.use((err, req, res, next) => {
  const msg = (err && typeof err.message === 'string') ? err.message : '';
  const isI18nKey = msg.includes('.') && !msg.includes(' ');

  let status = 500;

  if (err instanceof ServiceError || (err && err.name === 'ServiceError' && typeof err.status === 'number')) {
    status = err.status;
  } else if (typeof err.status === 'number') {
    status = err.status;
  } else if (msg === 'property.not_found' || msg === 'user.not_found' || msg === 'notifications.not_found') {
    status = 404;
  } else if (msg.startsWith('favorites.errors.') || msg === 'property.invalid_filter' || msg === 'language.invalid_code') {
    status = 400;
  } else if (msg.startsWith('auth.')) {
    status = 400;
  }

  if (err && typeof err.rawMessage === 'string' && err.rawMessage.length > 0) {
    return res.status(status).json({ success: false, message: err.rawMessage });
  }

  const message = isI18nKey ? req.__(msg) : req.__('common.server_error');
  return res.status(status).json({ success: false, message });
});

module.exports = app;