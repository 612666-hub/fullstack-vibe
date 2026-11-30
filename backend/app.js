/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 后端应用入口：Node.js + Express，RESTful + MVC
 * - 统一接口前缀 /api/
 * - 端口固定 8419
 * - express.static 托管 frontend 目录
 * - 支持所有跨域访问
 */
const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const Cheney_newsRoutes = require('./routes/Cheney_newsRoutes');
const Cheney_galleryRoutes = require('./routes/Cheney_galleryRoutes');
const Cheney_databaseRoutes = require('./routes/Cheney_databaseRoutes');
const Cheney_chatRoutes = require('./routes/Cheney_chatRoutes');
const Cheney_kbRoutes = require('./routes/Cheney_kbRoutes');
const Cheney_harnessRoutes = require('./routes/Cheney_harnessRoutes');
const Cheney_newsAiRoutes = require('./routes/Cheney_newsAiRoutes');
const { Cheney_pool, Cheney_dbConfig } = require('./config/Cheney_db');

const Cheney_app = express();
const Cheney_PORT = Number(process.env.PORT) || 8419;
const Cheney_FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

// 支持所有跨域访问
Cheney_app.use(cors());
// 解析 JSON 与表单请求体
Cheney_app.use(express.json());
Cheney_app.use(express.urlencoded({ extended: true }));

// 简单访问日志
Cheney_app.use((Cheney_req, Cheney_res, Cheney_next) => {
  console.log(`[请求] ${new Date().toLocaleTimeString('zh-CN')} ${Cheney_req.method} ${Cheney_req.originalUrl}`);
  Cheney_next();
});

// 静态资源托管 frontend 目录（首页可直接访问 / 或 /index.html）
Cheney_app.use(express.static(Cheney_FRONTEND_DIR));

// 健康检查接口
Cheney_app.get('/api/health', (Cheney_req, Cheney_res) => {
  Cheney_res.json({
    code: 0,
    msg: '服务运行正常',
    data: {
      service: 'Cheney Fullstack Vibe Backend',
      author: '李浩宇',
      studentId: '24001010419',
      port: Cheney_PORT,
      time: new Date().toLocaleString('zh-CN')
    }
  });
});

// 业务路由
Cheney_app.use('/api/news', Cheney_newsRoutes);
Cheney_app.use('/api/gallery', Cheney_galleryRoutes);
Cheney_app.use('/api/database', Cheney_databaseRoutes);
Cheney_app.use('/api/chat', Cheney_chatRoutes);
Cheney_app.use('/api/kb', Cheney_kbRoutes);
Cheney_app.use('/api/harness', Cheney_harnessRoutes);
Cheney_app.use('/api/news-ai', Cheney_newsAiRoutes);

// 接口 404 统一处理
Cheney_app.use('/api', (Cheney_req, Cheney_res) => {
  Cheney_res.status(404).json({ code: 404, msg: `接口不存在：${Cheney_req.method} ${Cheney_req.originalUrl}`, data: null });
});

// 全局异常处理
Cheney_app.use((Cheney_err, Cheney_req, Cheney_res, Cheney_next) => {
  console.error('[全局异常]', Cheney_err);
  Cheney_res.status(500).json({ code: 500, msg: '服务器内部错误：' + Cheney_err.message, data: null });
});

// 启动服务，并检测数据库连接（数据库异常不影响前端页面访问）
Cheney_app.listen(Cheney_PORT, async () => {
  console.log('====================================================');
  console.log('  星云科技 · 全栈信息门户');
  console.log('  姓名：李浩宇 | 学号：24001010419');
  console.log(`  服务地址：http://localhost:${Cheney_PORT}`);
  console.log(`  接口前缀：http://localhost:${Cheney_PORT}/api`);
  console.log('====================================================');
  try {
    const Cheney_conn = await Cheney_pool.getConnection();
    Cheney_conn.release();
    console.log(`[数据库] 连接成功：${Cheney_dbConfig.host}:${Cheney_dbConfig.port}/${Cheney_dbConfig.database}`);
  } catch (Cheney_dbErr) {
    console.error('[数据库] 连接失败：' + Cheney_dbErr.message);
    console.error('[数据库] 请检查 backend/.env 配置与 MySQL 服务状态，数据库测试页可手动测试连接。');
  }
});

process.on('unhandledRejection', (Cheney_reason) => {
  console.error('[未处理的 Promise 异常]', Cheney_reason);
});
