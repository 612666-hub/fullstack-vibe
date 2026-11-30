/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * 知识库路由（MVC - Router 层）：/api/kb
 * POST   /api/kb/upload          上传并解析知识库文件（multipart，字段名 file）
 * GET    /api/kb/documents       文档列表
 * DELETE /api/kb/documents/:id   删除文档
 * POST   /api/kb/ask             知识库问答（RAG）
 */
const Cheney_express = require('express');
const Cheney_router = Cheney_express.Router();
const {
  Cheney_uploadMiddleware,
  Cheney_uploadDocument,
  Cheney_getDocuments,
  Cheney_removeDocument,
  Cheney_ask
} = require('../controllers/Cheney_kbController');

Cheney_router.post('/upload', Cheney_uploadMiddleware, Cheney_uploadDocument);
Cheney_router.get('/documents', Cheney_getDocuments);
Cheney_router.delete('/documents/:id', Cheney_removeDocument);
Cheney_router.post('/ask', Cheney_ask);

module.exports = Cheney_router;
