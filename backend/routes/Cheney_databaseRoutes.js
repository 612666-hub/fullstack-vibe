/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 数据库测试路由（MVC - Route 层）：/api/database
 */
const express = require('express');
const { Cheney_testDatabase } = require('../controllers/Cheney_databaseController');

const Cheney_databaseRouter = express.Router();

Cheney_databaseRouter.post('/test', Cheney_testDatabase);

module.exports = Cheney_databaseRouter;
