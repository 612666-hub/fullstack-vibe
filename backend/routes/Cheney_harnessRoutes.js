/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * Harness Engineering 路由（MVC - Router 层）：/api/harness
 * POST /api/harness/analyze  商业评论情感分类 + 实体抽取（输出结构化 JSON）
 * GET  /api/harness/schema   预先设计的 JSON 结构说明
 */
const Cheney_express = require('express');
const Cheney_router = Cheney_express.Router();
const { Cheney_analyze, Cheney_getSchema } = require('../controllers/Cheney_harnessController');

Cheney_router.post('/analyze', Cheney_analyze);
Cheney_router.get('/schema', Cheney_getSchema);

module.exports = Cheney_router;
