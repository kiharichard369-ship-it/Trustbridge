require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger/swaggerConfig');

const app = express();

// ============ MIDDLEWARE SETUP ============
app.use(helmet());

const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 🔧 FIXED: Add CORS headers for static files before serving them
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', process.env.FRONTEND_URL || 'http://localhost:3000');
  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Cache-Control', 'public, max-age=3600');
  next();
});

app.use('/uploads', express.static('uploads'));

// ============ IMPORT ROUTES ============
const authRoutes = require('./routes/authRoutes');
const merchantRoutes = require('./routes/merchantRoutes');
const productRoutes = require('./routes/productRoutes');
const priceComparisonRoutes = require('./routes/priceComparisonRoutes');
const cartRoutes = require('./routes/cartRoutes');
const adminRoutes = require('./routes/adminRoutes');

// ============ API DOCUMENTATION ============
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/swagger.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// ============ PUBLIC ENDPOINTS ============
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to TrustBridge API',
    version: '1.0.0',
    environment: process.env.NODE_ENV,
    documentation: 'Visit /api-docs for API documentation',
    endpoints: {
      health: '/health',
      auth: '/api/auth',
      merchant: '/api/merchant',
      products: '/api/products',
      prices: '/api/prices',
      cart: '/api/cart',
      admin: '/api/admin'
    }
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// ============ REGISTER API ROUTES ============
// Authentication endpoints
app.use('/api/auth', authRoutes);

// Merchant management endpoints
app.use('/api/merchant', merchantRoutes);

// Product management endpoints
app.use('/api/products', productRoutes);

// Price comparison and alerts endpoints
app.use('/api/prices', priceComparisonRoutes);

// Shopping cart endpoints
app.use('/api/cart', cartRoutes);

// Admin management endpoints
app.use('/api/admin', adminRoutes);

// ============ ERROR HANDLING ============
// 404 - Route not found handler
app.use((req, res) => {
  res.status(404).json({
    error: true,
    message: 'Route not found',
    code: 'ROUTE_NOT_FOUND',
    path: req.originalUrl,
    method: req.method,
    available_endpoints: {
      authentication: 'POST /api/auth/login, POST /api/auth/register',
      merchants: 'POST /api/merchant/register, GET /api/merchant/profile, PUT /api/merchant/profile',
      products: 'GET /api/products, POST /api/products, GET /api/products/:id, PUT /api/products/:id',
      prices: 'GET /api/prices/compare, GET /api/prices/:id/history, POST /api/price-alerts',
      cart: 'GET /api/cart, POST /api/cart/items, PUT /api/cart/items/:id, DELETE /api/cart/items/:id',
      admin: 'GET /api/admin/stats, GET /api/admin/users, GET /api/admin/verification-requests'
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', {
    message: err.message,
    status: err.status || 500,
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  res.status(err.status || 500).json({
    error: true,
    message: err.message || 'Internal server error',
    code: err.code || 'INTERNAL_SERVER_ERROR',
    status: err.status || 500,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// ============ SERVER STARTUP ============
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

const server = app.listen(PORT, () => {
  console.log('\n');
  console.log('┌─────────────────────────────────────────────────────────┐');
  console.log('│                                                         │');
  console.log('│     🚀  TRUSTBRIDGE E-COMMERCE PLATFORM API  🚀         │');
  console.log('│                                                         │');
  console.log('├─────────────────────────────────────────────────────────┤');
  console.log(`│ Server Status:          ✅ Running                       │`);
  console.log(`│ Port:                   ${PORT.toString().padEnd(48, ' ')}│`);
  console.log(`│ Environment:            ${NODE_ENV.padEnd(48, ' ')}│`);
  console.log(`│ Frontend URL:           ${(process.env.FRONTEND_URL || 'http://localhost:3000').padEnd(48, ' ')}│`);
  console.log('│                                                         │');
  console.log('├─────────────────────────────────────────────────────────┤');
  console.log('│ API Documentation:                                      │');
  console.log('│   📚 Swagger UI:        http://localhost:5000/api-docs   │');
  console.log('│   📋 Spec (JSON):       http://localhost:5000/swagger.json│');
  console.log('│   🥗 Health Check:      http://localhost:5000/health    │');
  console.log('│                                                         │');
  console.log('├─────────────────────────────────────────────────────────┤');
  console.log('│ Available Route Groups:                                 │');
  console.log('│   🔐 Auth:              /api/auth                        │');
  console.log('│   🏪 Merchant:          /api/merchant                    │');
  console.log('│   📦 Products:          /api/products                    │');
  console.log('│   💰 Pricing:           /api/prices                      │');
  console.log('│   🛒 Shopping Cart:     /api/cart                        │');
  console.log('│   ⚙️  Admin:             /api/admin                       │');
  console.log('│                                                         │');
  console.log('│ 🖼️  Images:              /uploads/products/              │');
  console.log('│                                                         │');
  console.log('└─────────────────────────────────────────────────────────┘');
  console.log('\n');
});

// ============ GRACEFUL SHUTDOWN ============
process.on('SIGINT', () => {
  console.log('\n\n📛 Graceful shutdown initiated...');
  server.close(() => {
    console.log('✅ Server closed successfully');
    process.exit(0);
  });
  
  // Force shutdown after 10 seconds
  setTimeout(() => {
    console.error('❌ Forced shutdown - connections did not close gracefully');
    process.exit(1);
  }, 10000);
});

process.on('SIGTERM', () => {
  console.log('\n\n📛 SIGTERM received - shutting down...');
  server.close();
  process.exit(0);
});

module.exports = app;