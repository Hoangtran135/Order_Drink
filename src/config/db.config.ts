// Cấu hình kết nối MySQL
export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '12345678',
  database: process.env.DB_NAME || 'orderdrink',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

