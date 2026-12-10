import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import farmRoutes from './routes/farmRoutes.js';
import animalRoutes from './routes/animalRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import vaccinationRoutes from './routes/vaccinationRoutes.js';
import feedRoutes from './routes/feedRoutes.js';
import milkRoutes from './routes/milkRoutes.js';
import breedingRoutes from './routes/breedingRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import salesRoutes from './routes/salesRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import workforceRoutes from './routes/workforceRoutes.js';
import monitoringRoutes from './routes/monitoringRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRateLimiter, apiRateLimiter } from './middleware/rateLimiter.js';

dotenv.config();

const app = express();

// Trust reverse proxy headers (required on Render for secure cookies and rate limiting)
app.set('trust proxy', 1);

// Security Headers with Helmet
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS Configuration (supports comma-separated origins, strips trailing slashes)
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, '');
    if (allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
}));

app.use(cookieParser());
app.use(express.json({ limit: '8mb' }));

// General Rate Limiter for all API routes
app.use('/api', apiRateLimiter);

// Health check endpoint
app.get('/api/health-check', (req, res) => {
  res.json({ success: true, message: 'Dairy Farm Management API is running cleanly' });
});

// Stricter Rate Limiter for Auth Routes
app.use('/api/auth/login', authRateLimiter);
app.use('/api/auth/register', authRateLimiter);
app.use('/api/auth/refresh', authRateLimiter);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/farms', farmRoutes);
app.use('/api/animals', animalRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/vaccinations', vaccinationRoutes);
app.use('/api/feed', feedRoutes);
app.use('/api/milk', milkRoutes);
app.use('/api/breeding', breedingRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/workforce', workforceRoutes);
app.use('/api/monitoring', monitoringRoutes);
app.use('/api/admin', adminRoutes);

// Error Handler
app.use(errorHandler);

export default app;
