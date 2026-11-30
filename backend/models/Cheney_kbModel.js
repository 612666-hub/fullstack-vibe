/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * 知识库数据模型（MVC - Model 层）
 * 负责知识库文档与分块的增删查，供 RAG 问答使用
 */
const { Cheney_query } = require('../config/Cheney_db');

/**
 * 文档列表（含分块数量）
 * @returns {Promise<Array>}
 */
async function Cheney_listDocuments() {
  return Cheney_query(
    `SELECT Cheney_id, Cheney_name, Cheney_file_type, Cheney_file_size,
            Cheney_char_count, Cheney_chunk_count, Cheney_status, Cheney_created_at
     FROM Cheney_kb_document
     ORDER BY Cheney_id DESC`
  );
}

/**
 * 新增文档
 * @returns {Promise<number>} 新增文档主键
 */
async function Cheney_addDocument(Cheney_doc) {
  const Cheney_result = await Cheney_query(
    `INSERT INTO Cheney_kb_document
     (Cheney_name, Cheney_file_type, Cheney_file_size, Cheney_char_count, Cheney_chunk_count, Cheney_status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [Cheney_doc.name, Cheney_doc.fileType, Cheney_doc.fileSize, Cheney_doc.charCount, Cheney_doc.chunkCount, Cheney_doc.status || 'ready']
  );
  return Cheney_result.insertId;
}

/**
 * 批量写入分块
 * @param {number} Cheney_documentId
 * @param {Array<{content:string, keywords:string}>} Cheney_chunks
 */
async function Cheney_addChunks(Cheney_documentId, Cheney_chunks) {
  if (!Array.isArray(Cheney_chunks) || Cheney_chunks.length === 0) {
    return 0;
  }
  const Cheney_values = Cheney_chunks.map((Cheney_chunk, Cheney_index) => [
    Cheney_documentId,
    Cheney_index,
    Cheney_chunk.content,
    Cheney_chunk.keywords || ''
  ]);
  await Cheney_query(
    `INSERT INTO Cheney_kb_chunk (Cheney_document_id, Cheney_chunk_index, Cheney_content, Cheney_keywords) VALUES ?`,
    [Cheney_values]
  );
  return Cheney_values.length;
}

/**
 * 删除文档及其分块
 * @param {number} Cheney_documentId
 * @returns {Promise<{documents:number, chunks:number}>}
 */
async function Cheney_deleteDocument(Cheney_documentId) {
  const Cheney_chunkResult = await Cheney_query(
    `DELETE FROM Cheney_kb_chunk WHERE Cheney_document_id = ?`,
    [Cheney_documentId]
  );
  const Cheney_docResult = await Cheney_query(
    `DELETE FROM Cheney_kb_document WHERE Cheney_id = ?`,
    [Cheney_documentId]
  );
  return { documents: Cheney_docResult.affectedRows || 0, chunks: Cheney_chunkResult.affectedRows || 0 };
}

/**
 * 查询全部知识块（联表带文档名）
 * @returns {Promise<Array>}
 */
async function Cheney_listAllChunks() {
  return Cheney_query(
    `SELECT c.Cheney_id, c.Cheney_document_id, c.Cheney_chunk_index, c.Cheney_content, c.Cheney_keywords,
            d.Cheney_name, d.Cheney_file_type
     FROM Cheney_kb_chunk c
     INNER JOIN Cheney_kb_document d ON d.Cheney_id = c.Cheney_document_id
     ORDER BY c.Cheney_document_id ASC, c.Cheney_chunk_index ASC`
  );
}

module.exports = {
  Cheney_listDocuments,
  Cheney_addDocument,
  Cheney_addChunks,
  Cheney_deleteDocument,
  Cheney_listAllChunks
};
