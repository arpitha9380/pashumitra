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
import { errorHandler } from './middleware/errorHandler.js';
import { authRateLimiter, apiRateLimiter } from './middleware/rateLimiter.js';

dotenv.config();

const app = express();

// Security Headers with Helmet
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS Configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));

app.use(cookieParser());
app.use(express.json());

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

// Error Handler
app.use(errorHandler);

export default app;
