/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * 科技新闻智能摘要路由（MVC - Router 层）：/api/news-ai
 * POST /api/news-ai/summarize  按新闻 ID 或标题正文生成结构化摘要
 */
const Cheney_express = require('express');
const Cheney_router = Cheney_express.Router();
const { Cheney_summarizeNews } = require('../controllers/Cheney_newsAiController');

Cheney_router.post('/summarize', Cheney_summarizeNews);

module.exports = Cheney_router;
