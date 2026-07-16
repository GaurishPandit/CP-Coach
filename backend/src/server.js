import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './shared/db.js';
import authRoutes from './auth/authRoutes.js';
import cfRoutes from './codeforces/cfRoutes.js';
import analyticsRoutes from './analytics/analyticsRoutes.js';
import contestRoutes from './contest/contestRoutes.js';
import mistakeRoutes from './mistakes/mistakeRoutes.js';
import aiRoutes from './ai/aiRoutes.js';
import revisionRoutes from './revision/revisionRoutes.js';
import { errorHandler, notFound } from './shared/errorHandler.js';

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Middlewares
app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  credentials: true,
}));
app.use(express.json());

// API Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'CP Coach API is running smoothly' });
});

// Bind Feature Routes
app.use('/api/auth', authRoutes);
app.use('/api/codeforces', cfRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/contest', contestRoutes);
app.use('/api/mistakes', mistakeRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/revision', revisionRoutes);

// Unhandled Routes
app.use(notFound);

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`[Server] Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
