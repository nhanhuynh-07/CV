// Script tự động tạo database và bảng
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function initDatabase() {
  // Kết nối postgres để tạo database trước
  const adminClient = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    database: 'postgres', // Kết nối db mặc định
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
  });

  try {
    await adminClient.connect();
    console.log('🔗 Đã kết nối PostgreSQL...');

    // Tạo database nếu chưa có
    const dbName = process.env.DB_NAME || 'job_portal';
    const checkDb = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]
    );

    if (checkDb.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE ${dbName}`);
      console.log(`✅ Đã tạo database: ${dbName}`);
    } else {
      console.log(`ℹ️  Database '${dbName}' đã tồn tại`);
    }

    await adminClient.end();

    // Kết nối vào database mới để chạy schema
    const dbClient = new Client({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 5432,
      database: dbName,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
    });

    await dbClient.connect();

    // Đọc và chạy file schema.sql
    const schemaSQL = fs.readFileSync(
      path.join(__dirname, 'schema.sql'), 'utf8'
    );
    await dbClient.query(schemaSQL);
    console.log('✅ Đã tạo tất cả bảng và dữ liệu mẫu!');

    await dbClient.end();
    console.log('\n🎉 Database đã sẵn sàng!');
    console.log('📌 Chạy server: npm run dev');

  } catch (err) {
    console.error('❌ Lỗi khởi tạo database:', err.message);
    console.error('\n👉 Kiểm tra lại:');
    console.error('   - PostgreSQL đã chạy chưa?');
    console.error('   - DB_USER và DB_PASSWORD trong file .env có đúng không?');
    process.exit(1);
  }
}

initDatabase();
