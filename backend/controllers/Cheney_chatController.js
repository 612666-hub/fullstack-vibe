/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * AI 聊天控制器（MVC - Controller 层）
 * 功能 1：基础 AI 聊天
 * - 多轮对话：system + 历史 user/assistant 消息
 * - 历史记录：会话与消息落库（Cheney_chat_session / Cheney_chat_message），可回看、可删除
 * - 历史压缩：消息超过 12 条或超过 4000 字时，把较早对话压缩成摘要，只保留最近 8 条原文
 * - 每次调用都在控制台完整打印「发送给大模型的数据」与「从大模型接收到的数据」
 */
const crypto = require('crypto');
const { Cheney_callModel, Cheney_hasKey } = require('../services/Cheney_aiService');
const {
  Cheney_ensureSession,
  Cheney_getSession,
  Cheney_listSessions,
  Cheney_listMessages,
  Cheney_addMessage,
  Cheney_updateTitleIfDefault,
  Cheney_saveSummary,
  Cheney_deleteSession
} = require('../models/Cheney_chatModel');

const Cheney_DEFAULT_SYSTEM = process.env.SILICONFLOW_SYSTEM_PROMPT || '你是一个有用的助手';
// 触发压缩：未压缩消息超过 12 条，或累计字符超过 4000
const Cheney_COMPRESS_TRIGGER_COUNT = 12;
const Cheney_COMPRESS_TRIGGER_CHARS = 4000;
// 压缩后保留的最近消息条数
const Cheney_KEEP_RECENT = 8;

/**
 * 生成会话标识
 * @returns {string}
 */
function Cheney_newSessionId() {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'sess-' + Date.now() + '-' + Math.random().toString(16).slice(2, 10);
}

/**
 * 把早期对话压缩成摘要（失败时不影响本轮对话）
 * @param {string} Cheney_sessionId
 * @param {Object} Cheney_session
 * @param {Array} Cheney_messages
 * @returns {Promise<{triggered:boolean, summary:string, compressedCount:number, error:string|null, transcriptChars:number}>}
 */
async function Cheney_compressIfNeeded(Cheney_sessionId, Cheney_session, Cheney_messages) {
  const Cheney_active = Cheney_messages.filter((Cheney_item) => Number(Cheney_item.Cheney_is_compressed) === 0);
  const Cheney_chars = Cheney_active.reduce((Cheney_sum, Cheney_item) => Cheney_sum + String(Cheney_item.Cheney_content).length, 0);
  const Cheney_existingSummary = (Cheney_session && Cheney_session.Cheney_summary) || '';

  if (Cheney_active.length <= Cheney_COMPRESS_TRIGGER_COUNT && Cheney_chars <= Cheney_COMPRESS_TRIGGER_CHARS) {
    return { triggered: false, summary: Cheney_existingSummary, compressedCount: 0, error: null, transcriptChars: Cheney_chars };
  }

  // 保留最近 8 条原文，其余压缩
  const Cheney_older = Cheney_active.slice(0, Math.max(Cheney_active.length - Cheney_KEEP_RECENT, 1));
  const Cheney_transcript = Cheney_older
    .map((Cheney_item) => `${Cheney_item.Cheney_role === 'user' ? '用户' : '助手'}：${Cheney_item.Cheney_content}`)
    .join('\n')
    .slice(-6000);

  const Cheney_prompt = `${Cheney_existingSummary ? `已有摘要：\n${Cheney_existingSummary}\n\n` : ''}需要合并进摘要的对话：\n${Cheney_transcript}`;

  const Cheney_ai = await Cheney_callModel({
    label: '历史压缩',
    temperature: 0.3,
    maxTokens: 320,
    messages: [
      {
        role: 'system',
        content: '你是对话上下文压缩助手。把对话压缩成不超过 200 字的中文摘要，保留用户目标、关键结论、已确认事实与未完成事项，不要编造，直接输出摘要正文。'
      },
      { role: 'user', content: Cheney_prompt }
    ]
  });

  if (!Cheney_ai.ok || !Cheney_ai.content) {
    console.error('[历史压缩] 压缩失败，本轮改为截断历史：', Cheney_ai.error || '模型无输出');
    return { triggered: true, summary: Cheney_existingSummary, compressedCount: 0, error: Cheney_ai.error || '模型无输出', transcriptChars: Cheney_chars };
  }

  const Cheney_summary = Cheney_ai.content.slice(0, 800);
  await Cheney_saveSummary(Cheney_sessionId, Cheney_summary, Cheney_older.map((Cheney_item) => Cheney_item.Cheney_id));
  console.log(`[历史压缩] 已把 ${Cheney_older.length} 条早期消息压缩为摘要：${Cheney_summary}`);
  return { triggered: true, summary: Cheney_summary, compressedCount: Cheney_older.length, error: null, transcriptChars: Cheney_chars };
}

/**
 * POST /api/chat
 * 请求体：{ message, sessionId?, systemPrompt?, temperature?, maxTokens? }
 * 兼容：{ messages: [{role, content}...] } 时取最后一条 user 作为本轮输入
 */
async function Cheney_chat(req, res) {
  const Cheney_body = req.body || {};
  let Cheney_userText = '';

  if (typeof Cheney_body.message === 'string') {
    Cheney_userText = Cheney_body.message.trim();
  } else if (Array.isArray(Cheney_body.messages)) {
    const Cheney_lastUser = [...Cheney_body.messages].reverse().find((Cheney_item) => Cheney_item && Cheney_item.role === 'user');
    Cheney_userText = Cheney_lastUser ? String(Cheney_lastUser.content || '').trim() : '';
  }

  if (!Cheney_userText) {
    return res.status(400).json({ code: 4001, msg: '消息内容不能为空', data: null });
  }
  if (!Cheney_hasKey()) {
    return res.status(500).json({ code: 5001, msg: '后端未配置 SILICONFLOW_API_KEY，请检查 backend/.env', data: null });
  }

  const Cheney_system = String(Cheney_body.systemPrompt || Cheney_DEFAULT_SYSTEM).trim() || Cheney_DEFAULT_SYSTEM;
  const Cheney_sessionId = String(Cheney_body.sessionId || '').trim().slice(0, 64) || Cheney_newSessionId();
  const Cheney_temperature = typeof Cheney_body.temperature === 'number' ? Cheney_body.temperature : 0.7;
  const Cheney_maxTokens = Number(Cheney_body.maxTokens) || 1024;

  try {
    await Cheney_ensureSession(Cheney_sessionId, '新会话');
    await Cheney_updateTitleIfDefault(Cheney_sessionId, Cheney_userText);
    await Cheney_addMessage(Cheney_sessionId, 'user', Cheney_userText.slice(0, 8000));

    const Cheney_session = await Cheney_getSession(Cheney_sessionId);
    const Cheney_allMessages = await Cheney_listMessages(Cheney_sessionId);
    const Cheney_compression = await Cheney_compressIfNeeded(Cheney_sessionId, Cheney_session, Cheney_allMessages);

    // 压缩后重新读取，未被压缩的消息作为上下文原文
    const Cheney_freshMessages = await Cheney_listMessages(Cheney_sessionId);
    let Cheney_activeMessages = Cheney_freshMessages.filter((Cheney_item) => Number(Cheney_item.Cheney_is_compressed) === 0);
    if (Cheney_activeMessages.length > 16) {
      Cheney_activeMessages = Cheney_activeMessages.slice(-16);
    }

    const Cheney_systemContent = Cheney_compression.summary
      ? `${Cheney_system}\n\n【历史对话压缩摘要】\n${Cheney_compression.summary}`
      : Cheney_system;

    const Cheney_ai = await Cheney_callModel({
      label: 'AI聊天',
      temperature: Cheney_temperature,
      maxTokens: Cheney_maxTokens,
      messages: [{ role: 'system', content: Cheney_systemContent }].concat(
        Cheney_activeMessages.map((Cheney_item) => ({ role: Cheney_item.Cheney_role, content: Cheney_item.Cheney_content }))
      )
    });

    if (!Cheney_ai.ok) {
      return res.status(200).json({
        code: 4002,
        msg: Cheney_ai.error || '调用大模型失败',
        data: {
          sessionId: Cheney_sessionId,
          request: Cheney_ai.request,
          response: Cheney_ai.response,
          compression: Cheney_compression
        }
      });
    }

    await Cheney_addMessage(Cheney_sessionId, 'assistant', Cheney_ai.content.slice(0, 8000));
    const Cheney_latestSession = await Cheney_getSession(Cheney_sessionId);
    const Cheney_usage = (Cheney_ai.response && Cheney_ai.response.usage) || null;
    console.log(`[AI聊天] 会话 ${Cheney_sessionId} 回复成功，用时 ${Cheney_ai.elapsed} ms`);
    return res.json({
      code: 0,
      msg: 'AI 回复成功',
      data: {
        sessionId: Cheney_sessionId,
        content: Cheney_ai.content,
        model: (Cheney_ai.response && Cheney_ai.response.model) || Cheney_ai.request.model,
        usage: Cheney_usage,
        elapsed: Cheney_ai.elapsed,
        request: Cheney_ai.request,
        response: Cheney_ai.response,
        compression: Cheney_compression,
        session: Cheney_latestSession ? {
          sessionId: Cheney_latestSession.Cheney_session_id,
          title: Cheney_latestSession.Cheney_title,
          summary: Cheney_latestSession.Cheney_summary || '',
          compressedCount: Number(Cheney_latestSession.Cheney_compressed_count) || 0,
          messageCount: Number(Cheney_latestSession.Cheney_message_count) || 0
        } : null
      }
    });
  } catch (Cheney_err) {
    console.error('[AI聊天] 处理失败：', Cheney_err);
    return res.status(500).json({ code: 5002, msg: 'AI 聊天处理失败：' + Cheney_err.message, data: null });
  }
}

/**
 * GET /api/chat/sessions 会话列表（含压缩状态）
 */
async function Cheney_getSessions(req, res) {
  try {
    const Cheney_rows = await Cheney_listSessions(50);
    const Cheney_list = Cheney_rows.map((Cheney_item) => ({
      sessionId: Cheney_item.Cheney_session_id,
      title: Cheney_item.Cheney_title,
      summary: Cheney_item.Cheney_summary || '',
      compressedCount: Number(Cheney_item.Cheney_compressed_count) || 0,
      messageCount: Number(Cheney_item.Cheney_message_count) || 0,
      createdAt: Cheney_item.Cheney_created_at,
      updatedAt: Cheney_item.Cheney_updated_at
    }));
    console.log(`[AI聊天] 会话列表查询成功，共 ${Cheney_list.length} 个会话`);
    res.json({ code: 0, msg: '获取会话列表成功', data: { total: Cheney_list.length, list: Cheney_list } });
  } catch (Cheney_err) {
    console.error('[AI聊天] 会话列表查询失败：', Cheney_err.message);
    res.status(500).json({ code: 5002, msg: '获取会话列表失败：' + Cheney_err.message, data: null });
  }
}

/**
 * GET /api/chat/sessions/:sessionId/messages 某个会话的历史消息
 */
async function Cheney_getSessionMessages(req, res) {
  const Cheney_sessionId = String(req.params.sessionId || '').trim();
  if (!Cheney_sessionId) {
    return res.status(400).json({ code: 4003, msg: '会话标识不能为空', data: null });
  }
  try {
    const Cheney_session = await Cheney_getSession(Cheney_sessionId);
    if (!Cheney_session) {
      return res.status(404).json({ code: 4004, msg: `未找到会话 ${Cheney_sessionId}`, data: null });
    }
    const Cheney_rows = await Cheney_listMessages(Cheney_sessionId);
    const Cheney_messages = Cheney_rows.map((Cheney_item) => ({
      id: Cheney_item.Cheney_id,
      role: Cheney_item.Cheney_role,
      content: Cheney_item.Cheney_content,
      compressed: Number(Cheney_item.Cheney_is_compressed) === 1,
      createdAt: Cheney_item.Cheney_created_at
    }));
    console.log(`[AI聊天] 会话 ${Cheney_sessionId} 历史消息查询成功，共 ${Cheney_messages.length} 条`);
    res.json({
      code: 0,
      msg: '获取历史消息成功',
      data: {
        session: {
          sessionId: Cheney_session.Cheney_session_id,
          title: Cheney_session.Cheney_title,
          summary: Cheney_session.Cheney_summary || '',
          compressedCount: Number(Cheney_session.Cheney_compressed_count) || 0,
          messageCount: Number(Cheney_session.Cheney_message_count) || 0
        },
        total: Cheney_messages.length,
        list: Cheney_messages
      }
    });
  } catch (Cheney_err) {
    console.error('[AI聊天] 历史消息查询失败：', Cheney_err.message);
    res.status(500).json({ code: 5002, msg: '获取历史消息失败：' + Cheney_err.message, data: null });
  }
}

/**
 * DELETE /api/chat/sessions/:sessionId 删除会话及其消息
 */
async function Cheney_deleteSessionById(req, res) {
  const Cheney_sessionId = String(req.params.sessionId || '').trim();
  if (!Cheney_sessionId) {
    return res.status(400).json({ code: 4003, msg: '会话标识不能为空', data: null });
  }
  try {
    const Cheney_session = await Cheney_getSession(Cheney_sessionId);
    if (!Cheney_session) {
      return res.status(404).json({ code: 4004, msg: `未找到会话 ${Cheney_sessionId}`, data: null });
    }
    const Cheney_deleted = await Cheney_deleteSession(Cheney_sessionId);
    console.log(`[AI聊天] 会话 ${Cheney_sessionId} 已删除，共删除 ${Cheney_deleted.messages} 条消息`);
    res.json({ code: 0, msg: '删除会话成功', data: { sessionId: Cheney_sessionId, deletedMessages: Cheney_deleted.messages } });
  } catch (Cheney_err) {
    console.error('[AI聊天] 删除会话失败：', Cheney_err.message);
    res.status(500).json({ code: 5002, msg: '删除会话失败：' + Cheney_err.message, data: null });
  }
}

module.exports = {
  Cheney_chat,
  Cheney_getSessions,
  Cheney_getSessionMessages,
  Cheney_deleteSessionById
};
