import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import path from 'path';
import fs from 'fs';
import { SessionData } from './types';
import { testConnection } from './config/db';
import { authRoutes } from './routes/auth';
import { productRoutes } from './routes/products';
import { cartRoutes } from './routes/cart';
import { orderRoutes } from './routes/orders';
import { paymentRoutes } from './routes/payment';
import { reviewRoutes } from './routes/reviews';
import { promotionRoutes } from './routes/promotions';
import { favoriteRoutes } from './routes/favorites';
import { notificationRoutes } from './routes/notifications';
import { adminRoutes } from './routes/admin';
import { recommendationRoutes } from './routes/recommendations';
import { deliveryRoutes } from './routes/delivery';
import { analyticsRoutes } from './routes/analytics';
import profileRoutes from './routes/profile';

declare module 'express-session' {
  interface Session {
    userId?: number;
    username?: string;
    cart?: any[];
  }
}

const app = express();
const PORT = process.env.PORT || 3000;

// Logging middleware - chỉ log API calls, bỏ qua static files
app.use((req, res, next) => {
  const isStaticFile = req.path.match(/\.(css|js|jpg|jpeg|png|gif|ico|svg|woff|woff2|ttf|eot)$/i);
  const isApiCall = req.path.startsWith('/api/');
  
  if (isStaticFile && !isApiCall) {
    return next();
  }
  
  const start = Date.now();
  const originalSend = res.send;
  
  res.send = function(body) {
    const duration = Date.now() - start;
    const method = req.method.padEnd(7);
    const status = res.statusCode;
    const fullPath = req.path + (req.query && Object.keys(req.query).length > 0 ? '?' + new URLSearchParams(req.query as any).toString() : '');
    const userId = (req.session as any)?.userId;
    const username = (req.session as any)?.username;
    
    let statusIcon = '✓';
    let statusColor = '\x1b[32m';
    
    if (status >= 400 && status < 500) {
      statusIcon = '⚠';
      statusColor = '\x1b[33m';
    } else if (status >= 500) {
      statusIcon = '✗';
      statusColor = '\x1b[31m';
    }
    
    const userInfo = userId ? ` [${username || `ID:${userId}`}]` : '';
    const timeInfo = duration < 100 ? `${duration}ms` : `${(duration / 1000).toFixed(2)}s`;
    
    console.log(
      `${statusIcon} ${method} ${fullPath} ${statusColor}${status}\x1b[0m ${timeInfo}${userInfo}`
    );
    
    return originalSend.call(this, body);
  };
  
  next();
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Serve images từ thư mục images
// Thư mục images nằm trong src/images
// Từ src: ./images hoặc path.join(__dirname, 'images')
// Từ dist: ../src/images (vì dist nằm trong Order_Drink-main/dist)
const possiblePaths = [
  path.join(__dirname, 'images'),                 // Từ src: ./images (dev mode)
  path.resolve(__dirname, '../src/images'),       // Từ dist: ../src/images (production)
  path.resolve(__dirname, '../images'),           // Fallback: ../images
];

let imagesPath: string | null = null;

for (const testPath of possiblePaths) {
  if (fs.existsSync(testPath)) {
    imagesPath = testPath;
    console.log('✅ Images path found:', imagesPath);
    break;
  }
}

if (imagesPath) {
  app.use('/images', express.static(imagesPath));
} else {
  console.error('❌ Images path NOT found. Tried:', possiblePaths);
}

// Session configuration
app.use(session({
  secret: 'your-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/auth', profileRoutes);

// Test route để kiểm tra images
app.get('/test-images', (req, res) => {
  const possiblePaths = [
    path.join(__dirname, 'images'),
    path.resolve(__dirname, '../src/images'),
    path.resolve(__dirname, '../images'),
  ];
  
  let files: string[] = [];
  let actualPath = '';
  
  for (const testPath of possiblePaths) {
    if (fs.existsSync(testPath)) {
      actualPath = testPath;
      files = fs.readdirSync(testPath);
      break;
    }
  }
  
  res.json({
    __dirname,
    processCwd: process.cwd(),
    possiblePaths,
    actualPath,
    exists: actualPath !== '',
    files: files.slice(0, 10), // Hiển thị 10 file đầu tiên
    totalFiles: files.length
  });
});

// Serve static files
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Khởi động server và kiểm tra kết nối database
async function startServer() {
  console.log(' Đang kiểm tra kết nối database...');
  const isConnected = await testConnection();
  
  if (!isConnected) {
    console.error(' Không thể kết nối database! Vui lòng kiểm tra:');
  }
  
  console.log(' Kết nối database thành công!');
  console.log(` Server đang chạy tại http://localhost:${PORT}`);
  console.log(` API endpoints: http://localhost:${PORT}/api/*`);
}

app.listen(PORT, startServer);
