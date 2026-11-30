/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 科技新闻路由（MVC - Route 层）：/api/news
 */
const express = require('express');
const { Cheney_getNewsList, Cheney_getNewsDetail } = require('../controllers/Cheney_newsController');

const Cheney_newsRouter = express.Router();

Cheney_newsRouter.get('/', Cheney_getNewsList);
Cheney_newsRouter.get('/:id', Cheney_getNewsDetail);

module.exports = Cheney_newsRouter;
