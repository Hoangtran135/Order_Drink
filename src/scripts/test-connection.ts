import 'dotenv/config';
import { testConnection } from '../config/db';

// Script để kiểm tra kết nối MySQL
async function main() {
  console.log('Đang kiểm tra kết nối MySQL...');
  const connected = await testConnection();
  
  if (connected) {
    console.log('✅ Kết nối thành công!');
    process.exit(0);
  } else {
    console.log('❌ Kết nối thất bại!');
    process.exit(1);
  }
}

main();

