/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * AI 聊天路由（MVC - Router 层）：/api/chat
 * POST   /api/chat                         发送消息（自动保存历史并压缩过长上下文）
 * GET    /api/chat/sessions                会话列表
 * GET    /api/chat/sessions/:sessionId/messages 历史消息
 * DELETE /api/chat/sessions/:sessionId     删除会话
 */
const Cheney_express = require('express');
const Cheney_router = Cheney_express.Router();
const {
  Cheney_chat,
  Cheney_getSessions,
  Cheney_getSessionMessages,
  Cheney_deleteSessionById
} = require('../controllers/Cheney_chatController');

Cheney_router.post('/', Cheney_chat);
Cheney_router.get('/sessions', Cheney_getSessions);
Cheney_router.get('/sessions/:sessionId/messages', Cheney_getSessionMessages);
Cheney_router.delete('/sessions/:sessionId', Cheney_deleteSessionById);

module.exports = Cheney_router;
