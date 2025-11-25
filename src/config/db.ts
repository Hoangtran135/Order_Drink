import mysql from 'mysql2/promise';
import { dbConfig } from './db.config';

export const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    await connection.query('SELECT 1');
    console.log('✅ Kết nối MySQL thành công!');
    console.log(`   📊 Database: ${dbConfig.database}`);
    console.log(`   🖥️  Host: ${dbConfig.host}`);
    console.log(`   👤 User: ${dbConfig.user}`);
    connection.release();
    return true;
  } catch (error: any) {
    console.error('❌ Lỗi kết nối MySQL:');
    if (error.code === 'ECONNREFUSED') {
      console.error('   → MySQL server không chạy hoặc không thể kết nối');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('   → Sai username hoặc password');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.error(`   → Database "${dbConfig.database}" không tồn tại`);
      console.error('   → Vui lòng tạo database hoặc import file orderdrink3.sql');
    } else {
      console.error(`   → ${error.message || error}`);
    }
    return false;
  }
}

export async function query(sql: string, params?: any[]) {
  try {
    const [results] = await pool.execute(sql, params);
    return results;
  } catch (error: any) {
    console.error('SQL Error:', error.sqlMessage || error.message);
    throw error;
  }
}

