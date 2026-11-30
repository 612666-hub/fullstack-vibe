/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * AI 聊天数据模型（MVC - Model 层）
 * 负责会话与消息的持久化，供聊天页历史记录与上下文压缩使用
 */
const { Cheney_query } = require('../config/Cheney_db');

/**
 * 确保会话存在（不存在则创建）
 * @param {string} Cheney_sessionId
 * @param {string} Cheney_title
 */
async function Cheney_ensureSession(Cheney_sessionId, Cheney_title) {
  await Cheney_query(
    `INSERT INTO Cheney_chat_session (Cheney_session_id, Cheney_title)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE Cheney_updated_at = CURRENT_TIMESTAMP`,
    [Cheney_sessionId, Cheney_title || '新会话']
  );
}

/**
 * 查询会话
 * @param {string} Cheney_sessionId
 * @returns {Promise<Object|null>}
 */
async function Cheney_getSession(Cheney_sessionId) {
  const Cheney_rows = await Cheney_query(
    `SELECT Cheney_session_id, Cheney_title, Cheney_summary, Cheney_compressed_count,
            Cheney_message_count, Cheney_created_at, Cheney_updated_at
     FROM Cheney_chat_session
     WHERE Cheney_session_id = ?`,
    [Cheney_sessionId]
  );
  return Cheney_rows.length ? Cheney_rows[0] : null;
}

/**
 * 查询会话列表（按最后活跃时间倒序）
 * @param {number} Cheney_limit
 * @returns {Promise<Array>}
 */
async function Cheney_listSessions(Cheney_limit = 50) {
  const Cheney_limitNum = Math.min(Math.max(Number(Cheney_limit) || 50, 1), 100);
  return Cheney_query(
    `SELECT Cheney_session_id, Cheney_title, Cheney_summary, Cheney_compressed_count,
            Cheney_message_count, Cheney_created_at, Cheney_updated_at
     FROM Cheney_chat_session
     ORDER BY Cheney_updated_at DESC, Cheney_id DESC
     LIMIT ${Cheney_limitNum}`
  );
}

/**
 * 查询某个会话的全部消息（按时间正序）
 * @param {string} Cheney_sessionId
 * @returns {Promise<Array>}
 */
async function Cheney_listMessages(Cheney_sessionId) {
  return Cheney_query(
    `SELECT Cheney_id, Cheney_role, Cheney_content, Cheney_is_compressed, Cheney_created_at
     FROM Cheney_chat_message
     WHERE Cheney_session_id = ?
     ORDER BY Cheney_id ASC`,
    [Cheney_sessionId]
  );
}

/**
 * 写入一条消息，并同步会话的统计信息
 * @param {string} Cheney_sessionId
 * @param {'user'|'assistant'} Cheney_role
 * @param {string} Cheney_content
 */
async function Cheney_addMessage(Cheney_sessionId, Cheney_role, Cheney_content) {
  await Cheney_query(
    `INSERT INTO Cheney_chat_message (Cheney_session_id, Cheney_role, Cheney_content)
     VALUES (?, ?, ?)`,
    [Cheney_sessionId, Cheney_role, Cheney_content]
  );
  await Cheney_query(
    `UPDATE Cheney_chat_session
     SET Cheney_message_count = Cheney_message_count + 1,
         Cheney_updated_at = CURRENT_TIMESTAMP
     WHERE Cheney_session_id = ?`,
    [Cheney_sessionId]
  );
}

/**
 * 更新会话标题（仅当仍是默认标题时）
 * @param {string} Cheney_sessionId
 * @param {string} Cheney_title
 */
async function Cheney_updateTitleIfDefault(Cheney_sessionId, Cheney_title) {
  const Cheney_titleText = String(Cheney_title || '').trim().slice(0, 40) || '新会话';
  await Cheney_query(
    `UPDATE Cheney_chat_session
     SET Cheney_title = ?
     WHERE Cheney_session_id = ? AND (Cheney_title = '新会话' OR Cheney_title = '')`,
    [Cheney_titleText, Cheney_sessionId]
  );
}

/**
 * 保存压缩摘要，并把已压缩消息打上标记
 * @param {string} Cheney_sessionId
 * @param {string} Cheney_summary
 * @param {Array<number>} Cheney_messageIds
 */
async function Cheney_saveSummary(Cheney_sessionId, Cheney_summary, Cheney_messageIds) {
  if (Array.isArray(Cheney_messageIds) && Cheney_messageIds.length > 0) {
    await Cheney_query(
      `UPDATE Cheney_chat_message SET Cheney_is_compressed = 1 WHERE Cheney_id IN (?)`,
      [Cheney_messageIds]
    );
  }
  await Cheney_query(
    `UPDATE Cheney_chat_session
     SET Cheney_summary = ?,
         Cheney_compressed_count = Cheney_compressed_count + ?,
         Cheney_updated_at = CURRENT_TIMESTAMP
     WHERE Cheney_session_id = ?`,
    [Cheney_summary, Array.isArray(Cheney_messageIds) ? Cheney_messageIds.length : 0, Cheney_sessionId]
  );
}

/**
 * 删除会话及其全部消息
 * @param {string} Cheney_sessionId
 * @returns {Promise<{messages:number}>}
 */
async function Cheney_deleteSession(Cheney_sessionId) {
  const Cheney_result = await Cheney_query(
    `DELETE FROM Cheney_chat_message WHERE Cheney_session_id = ?`,
    [Cheney_sessionId]
  );
  await Cheney_query(`DELETE FROM Cheney_chat_session WHERE Cheney_session_id = ?`, [Cheney_sessionId]);
  return { messages: Cheney_result.affectedRows || 0 };
}

module.exports = {
  Cheney_ensureSession,
  Cheney_getSession,
  Cheney_listSessions,
  Cheney_listMessages,
  Cheney_addMessage,
  Cheney_updateTitleIfDefault,
  Cheney_saveSummary,
  Cheney_deleteSession
};
