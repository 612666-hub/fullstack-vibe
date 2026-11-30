/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 数据库连接模块（MVC - 配置层）
 * 读取 .env 中的凭据，提供全局连接池、通用查询与临时连接测试能力
 */
const path = require('path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const Cheney_dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'cheney_fullstack',
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // 返回时间字符串，避免前端渲染时区偏差
  dateStrings: true
};

// 全局连接池
const Cheney_pool = mysql.createPool(Cheney_dbConfig);

/**
 * 通用查询方法
 * @param {string} Cheney_sql SQL 语句
 * @param {Array} Cheney_params 参数数组
 * @returns {Promise<Array>} 查询结果
 */
async function Cheney_query(Cheney_sql, Cheney_params = []) {
  const [Cheney_rows] = await Cheney_pool.query(Cheney_sql, Cheney_params);
  return Cheney_rows;
}

/**
 * 使用指定账号密码测试数据库连接（不污染全局连接池）
 * @param {{user:string,password:string,host:string,port:number,database:string}} Cheney_options
 * @returns {Promise<{version:string,database:string,host:string,port:number,tableCount:number}>}
 */
async function Cheney_testConnection(Cheney_options) {
  const Cheney_connConfig = {
    host: Cheney_options.host,
    port: Number(Cheney_options.port) || 3306,
    user: Cheney_options.user,
    password: Cheney_options.password,
    charset: 'utf8mb4',
    connectTimeout: 6000
  };
  if (Cheney_options.database) {
    Cheney_connConfig.database = Cheney_options.database;
  }

  const Cheney_conn = await mysql.createConnection(Cheney_connConfig);
  try {
    const [Cheney_versionRows] = await Cheney_conn.query('SELECT VERSION() AS Cheney_version');
    const [Cheney_dbRows] = await Cheney_conn.query('SELECT DATABASE() AS Cheney_database');
    let Cheney_tableCount = 0;
    if (Cheney_options.database) {
      const [Cheney_tableRows] = await Cheney_conn.query(
        'SELECT COUNT(*) AS Cheney_tableCount FROM information_schema.tables WHERE table_schema = ?',
        [Cheney_options.database]
      );
      Cheney_tableCount = Number(Cheney_tableRows[0].Cheney_tableCount) || 0;
    }
    return {
      version: Cheney_versionRows[0].Cheney_version,
      database: Cheney_dbRows[0].Cheney_database || Cheney_options.database || '',
      host: Cheney_options.host,
      port: Number(Cheney_options.port) || 3306,
      tableCount: Cheney_tableCount
    };
  } finally {
    await Cheney_conn.end();
  }
}

module.exports = {
  Cheney_pool,
  Cheney_query,
  Cheney_testConnection,
  Cheney_dbConfig
};
