import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import db from './config/db.js';
import s3 from './config/s3.js';
import { initializeDatabase } from './db/init.js';

import authRoutes from './routes/auth.js';
import studentRoutes from './routes/students.js';
import courseRoutes from './routes/courses.js';
import eventRoutes from './routes/events.js';
import franchiseRoutes from './routes/franchise.js';
import paymentRoutes from './routes/payments.js';
import schoolRoutes from './routes/schools.js';
import batchRoutes from './routes/batches.js';
import certificateRoutes from './routes/certificates.js';
import marksheetRoutes from './routes/marksheets.js';
import uploadRoutes from './routes/upload.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend development and production
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parser
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Static route to serve uploaded files in fallback mode
const uploadsDir = path.join(__dirname, 'uploads');
app.use('/uploads', express.static(uploadsDir));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'BSEL Academy API Server',
    database: {
      provider: 'Neon PostgreSQL',
      connected: db.isDbConnected()
    },
    storage: {
      provider: s3.isCloudStorageReady() ? 'Amazon S3' : 'Local Storage Fallback',
      ready: s3.isCloudStorageReady()
    },
    timestamp: new Date().toISOString()
  });
});

// Photo cache endpoint for instant cross-device verification
const photoMemoryCache = new Map();
app.get('/api/photo-cache', (req, res) => {
  const { key } = req.query;
  if (key) {
    const k = String(key).trim();
    const photo = photoMemoryCache.get(k) || photoMemoryCache.get(k.toLowerCase()) || photoMemoryCache.get(k.replace(/\D/g, '')) || null;
    return res.json({ success: true, photo });
  }
  return res.json({ success: true });
});
app.post('/api/photo-cache', (req, res) => {
  const { key, reg, name, photo } = req.body || {};
  if (photo) {
    if (key) photoMemoryCache.set(String(key).trim(), photo);
    if (reg) {
      const r = String(reg).trim();
      photoMemoryCache.set(r, photo);
      photoMemoryCache.set(r.toLowerCase(), photo);
      const digits = r.replace(/\D/g, '');
      if (digits) photoMemoryCache.set(digits, photo);
    }
    if (name) photoMemoryCache.set(String(name).toLowerCase().trim(), photo);
  }
  return res.json({ success: true });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/franchise', franchiseRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/schools', schoolRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/marksheets', marksheetRoutes);
app.use('/api/upload', uploadRoutes);

// Serve Frontend built assets (SPA fallback)
const frontendDist = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDist));

app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  const indexPath = path.join(frontendDist, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) next();
  });
});

// Global Error Handler
app.use((err, req, res, _next) => {
  console.error('[Server Error]:', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

// Start Server & Initialize Database
app.listen(PORT, async () => {
  console.log(`\n======================================================`);
  console.log(`🚀 BSEL Backend Server listening on port ${PORT}`);
  console.log(`📡 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`🗄️ Database:     Neon PostgreSQL`);
  console.log(`☁️ Cloud Store:  Amazon S3`);
  console.log(`======================================================\n`);

  // Attempt auto-initialization of DB schema
  await initializeDatabase();
});

export default app;
