/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * 知识库管理 + RAG 问答控制器（MVC - Controller 层）
 * 功能 2：知识库管理（RAG）
 * - 上传本地 TXT / MD / PDF 文件，后端解析正文并切分为知识块入库
 * - 提问时先做本地检索（中文二元组 + 英文词匹配），把命中的知识块作为参考资料交给大模型
 * - 返回答案、引用资料与检索明细；每次调用都打印收发数据
 */
const path = require('path');
const multer = require('multer');
const { Cheney_callModel } = require('../services/Cheney_aiService');
const {
  Cheney_listDocuments,
  Cheney_addDocument,
  Cheney_addChunks,
  Cheney_deleteDocument,
  Cheney_listAllChunks
} = require('../models/Cheney_kbModel');

const Cheney_upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

const Cheney_ALLOWED_EXT = ['.txt', '.md', '.pdf'];

/**
 * 修正上传文件名的中文编码（multer 默认按 latin1 解析）
 * @param {string} Cheney_name
 * @returns {string}
 */
function Cheney_decodeFilename(Cheney_name) {
  const Cheney_raw = String(Cheney_name || '未命名文件');
  try {
    const Cheney_decoded = Buffer.from(Cheney_raw, 'latin1').toString('utf8');
    if (Cheney_decoded.includes('\uFFFD')) {
      return Cheney_raw;
    }
    return Cheney_decoded;
  } catch (Cheney_err) {
    return Cheney_raw;
  }
}

/**
 * 统一清洗文本
 * @param {string} Cheney_text
 * @returns {string}
 */
function Cheney_normalizeText(Cheney_text) {
  return String(Cheney_text || '')
    .replace(/^\uFEFF/, '')
    .replace(/^--\s*\d+\s*of\s*\d+\s*--$/gm, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * 解析文件正文：PDF 走 pdf-parse，其余按 UTF-8 文本读取
 * @param {Buffer} Cheney_buffer
 * @param {string} Cheney_ext
 * @returns {Promise<string>}
 */
async function Cheney_extractText(Cheney_buffer, Cheney_ext) {
  if (Cheney_ext === '.pdf') {
    // pdf-parse v2：new PDFParse({ data }).getText()
    const { PDFParse } = require('pdf-parse');
    const Cheney_parser = new PDFParse({ data: new Uint8Array(Cheney_buffer) });
    try {
      const Cheney_result = await Cheney_parser.getText();
      return Cheney_result.text || '';
    } finally {
      if (typeof Cheney_parser.destroy === 'function') {
        await Cheney_parser.destroy();
      }
    }
  }
  return Cheney_buffer.toString('utf8');
}

/**
 * 按长度切分知识块，尽量在句号 / 换行处断开
 * @param {string} Cheney_text
 * @param {number} Cheney_size
 * @param {number} Cheney_overlap
 * @returns {Array<string>}
 */
function Cheney_splitChunks(Cheney_text, Cheney_size = 480, Cheney_overlap = 60) {
  const Cheney_clean = Cheney_normalizeText(Cheney_text);
  if (!Cheney_clean) {
    return [];
  }
  const Cheney_chunks = [];
  let Cheney_index = 0;
  while (Cheney_index < Cheney_clean.length && Cheney_chunks.length < 300) {
    let Cheney_end = Math.min(Cheney_index + Cheney_size, Cheney_clean.length);
    if (Cheney_end < Cheney_clean.length) {
      const Cheney_slice = Cheney_clean.slice(Cheney_index, Cheney_end);
      const Cheney_cut = Math.max(
        Cheney_slice.lastIndexOf('。'),
        Cheney_slice.lastIndexOf('\n'),
        Cheney_slice.lastIndexOf('！'),
        Cheney_slice.lastIndexOf('？'),
        Cheney_slice.lastIndexOf('；')
      );
      if (Cheney_cut > Cheney_size * 0.5) {
        Cheney_end = Cheney_index + Cheney_cut + 1;
      }
    }
    const Cheney_chunk = Cheney_clean.slice(Cheney_index, Cheney_end).trim();
    if (Cheney_chunk.length >= 10) {
      Cheney_chunks.push(Cheney_chunk);
    }
    if (Cheney_end >= Cheney_clean.length) {
      break;
    }
    Cheney_index = Math.max(Cheney_end - Cheney_overlap, Cheney_index + 1);
  }
  return Cheney_chunks;
}

/**
 * 提取关键词（中文二元组 + 英文单词，按出现次数排序）
 * @param {string} Cheney_text
 * @param {number} Cheney_limit
 * @returns {Array<string>}
 */
function Cheney_extractKeywords(Cheney_text, Cheney_limit = 6) {
  const Cheney_stop = new Set(['我们', '你们', '他们', '可以', '提供', '支持', '通过', '以及', '进行', '需要', '使用', '一个', '这个', '如果', '但是', '或者', '没有', '就是', '不是', '的是', '了的', '和是']);
  const Cheney_counts = new Map();
  const Cheney_runs = String(Cheney_text).match(/[\u4e00-\u9fa5]{2,}/g) || [];
  Cheney_runs.forEach((Cheney_run) => {
    for (let Cheney_i = 0; Cheney_i < Cheney_run.length - 1; Cheney_i += 1) {
      const Cheney_word = Cheney_run.slice(Cheney_i, Cheney_i + 2);
      if (Cheney_stop.has(Cheney_word)) {
        continue;
      }
      Cheney_counts.set(Cheney_word, (Cheney_counts.get(Cheney_word) || 0) + 1);
    }
  });
  const Cheney_enWords = String(Cheney_text).toLowerCase().match(/[a-z][a-z0-9_-]{2,}/g) || [];
  Cheney_enWords.forEach((Cheney_word) => {
    if (Cheney_stop.has(Cheney_word)) {
      return;
    }
    Cheney_counts.set(Cheney_word, (Cheney_counts.get(Cheney_word) || 0) + 1);
  });
  return [...Cheney_counts.entries()]
    .filter((Cheney_entry) => Cheney_entry[1] > 1 || Cheney_entry[0].length > 2)
    .sort((Cheney_a, Cheney_b) => Cheney_b[1] - Cheney_a[1])
    .slice(0, Cheney_limit)
    .map((Cheney_entry) => Cheney_entry[0]);
}

/**
 * 问题分词：中文二元组 + 英文 / 数字词
 * @param {string} Cheney_text
 * @returns {Array<string>}
 */
function Cheney_tokenize(Cheney_text) {
  const Cheney_tokens = new Set();
  const Cheney_lower = String(Cheney_text || '').toLowerCase();
  (Cheney_lower.match(/[a-z][a-z0-9_-]{1,}/g) || []).forEach((Cheney_word) => Cheney_tokens.add(Cheney_word));
  (String(Cheney_text || '').match(/[\u4e00-\u9fa5]+/g) || []).forEach((Cheney_run) => {
    for (let Cheney_i = 0; Cheney_i < Cheney_run.length - 1; Cheney_i += 1) {
      Cheney_tokens.add(Cheney_run.slice(Cheney_i, Cheney_i + 2));
    }
  });
  return [...Cheney_tokens];
}

/**
 * 计算知识块与问题的匹配得分
 * @param {Object} Cheney_chunk
 * @param {Array<string>} Cheney_tokens
 * @returns {number}
 */
function Cheney_scoreChunk(Cheney_chunk, Cheney_tokens) {
  const Cheney_hay = (Cheney_chunk.Cheney_name + ' ' + Cheney_chunk.Cheney_content).toLowerCase();
  let Cheney_score = 0;
  Cheney_tokens.forEach((Cheney_token) => {
    if (Cheney_hay.indexOf(Cheney_token) >= 0) {
      const Cheney_occurrences = Cheney_hay.split(Cheney_token).length - 1;
      Cheney_score += 1 + Math.min(Cheney_occurrences, 3) * 0.25;
    }
  });
  return Cheney_score;
}

/**
 * 上传中间件：统一处理大小与类型错误
 */
function Cheney_uploadMiddleware(req, res, next) {
  Cheney_upload.single('file')(req, res, (Cheney_err) => {
    if (!Cheney_err) {
      return next();
    }
    const Cheney_msg = Cheney_err.code === 'LIMIT_FILE_SIZE'
      ? '文件超过 10MB 限制，请压缩后再上传'
      : '文件上传失败：' + Cheney_err.message;
    return res.status(400).json({ code: 4005, msg: Cheney_msg, data: null });
  });
}

/**
 * POST /api/kb/upload 上传并解析知识库文件
 */
async function Cheney_uploadDocument(req, res) {
  if (!req.file) {
    return res.status(400).json({ code: 4005, msg: '未检测到上传文件，请选择 TXT / MD / PDF 文件', data: null });
  }
  const Cheney_name = Cheney_decodeFilename(req.file.originalname);
  const Cheney_ext = path.extname(Cheney_name).toLowerCase();
  if (!Cheney_ALLOWED_EXT.includes(Cheney_ext)) {
    return res.status(400).json({ code: 4005, msg: '仅支持 TXT / MD / PDF 文件', data: null });
  }

  try {
    const Cheney_text = await Cheney_extractText(req.file.buffer, Cheney_ext);
    const Cheney_clean = Cheney_normalizeText(Cheney_text);
    if (Cheney_clean.length < 5) {
      return res.status(400).json({ code: 4006, msg: '文件解析后内容为空，请检查文件是否可复制文本', data: null });
    }

    const Cheney_chunks = Cheney_splitChunks(Cheney_clean);
    const Cheney_documentId = await Cheney_addDocument({
      name: Cheney_name,
      fileType: Cheney_ext.replace('.', ''),
      fileSize: req.file.size,
      charCount: Cheney_clean.length,
      chunkCount: Cheney_chunks.length,
      status: 'ready'
    });
    await Cheney_addChunks(Cheney_documentId, Cheney_chunks.map((Cheney_chunk) => ({
      content: Cheney_chunk,
      keywords: Cheney_extractKeywords(Cheney_chunk).join(',')
    })));

    console.log(`[知识库] 文件上传成功：${Cheney_name}，解析 ${Cheney_clean.length} 字，切分 ${Cheney_chunks.length} 块`);
    return res.json({
      code: 0,
      msg: '知识库文件上传并解析成功',
      data: {
        documentId: Cheney_documentId,
        name: Cheney_name,
        fileType: Cheney_ext.replace('.', ''),
        fileSize: req.file.size,
        charCount: Cheney_clean.length,
        chunkCount: Cheney_chunks.length,
        preview: Cheney_chunks[0] ? Cheney_chunks[0].slice(0, 120) : ''
      }
    });
  } catch (Cheney_err) {
    console.error('[知识库] 文件解析失败：', Cheney_err);
    return res.status(500).json({
      code: 5003,
      msg: '文件解析失败：' + Cheney_err.message + (Cheney_ext === '.pdf' ? '（加密或扫描版 PDF 无法提取文字）' : ''),
      data: null
    });
  }
}

/**
 * GET /api/kb/documents 文档列表
 */
async function Cheney_getDocuments(req, res) {
  try {
    const Cheney_rows = await Cheney_listDocuments();
    const Cheney_list = Cheney_rows.map((Cheney_item) => ({
      documentId: Cheney_item.Cheney_id,
      name: Cheney_item.Cheney_name,
      fileType: Cheney_item.Cheney_file_type,
      fileSize: Number(Cheney_item.Cheney_file_size) || 0,
      charCount: Number(Cheney_item.Cheney_char_count) || 0,
      chunkCount: Number(Cheney_item.Cheney_chunk_count) || 0,
      status: Cheney_item.Cheney_status,
      createdAt: Cheney_item.Cheney_created_at
    }));
    console.log(`[知识库] 文档列表查询成功，共 ${Cheney_list.length} 个文件`);
    res.json({ code: 0, msg: '获取知识库文档列表成功', data: { total: Cheney_list.length, list: Cheney_list } });
  } catch (Cheney_err) {
    console.error('[知识库] 文档列表查询失败：', Cheney_err.message);
    res.status(500).json({ code: 5003, msg: '获取知识库文档失败：' + Cheney_err.message, data: null });
  }
}

/**
 * DELETE /api/kb/documents/:id 删除文档（含分块）
 */
async function Cheney_removeDocument(req, res) {
  const Cheney_id = Number(req.params.id);
  if (!Number.isInteger(Cheney_id) || Cheney_id <= 0) {
    return res.status(400).json({ code: 4001, msg: '文档 ID 必须为正整数', data: null });
  }
  try {
    const Cheney_result = await Cheney_deleteDocument(Cheney_id);
    if (Cheney_result.documents === 0) {
      return res.status(404).json({ code: 4004, msg: `未找到 ID 为 ${Cheney_id} 的文档`, data: null });
    }
    console.log(`[知识库] 文档 ${Cheney_id} 已删除，同时删除 ${Cheney_result.chunks} 个知识块`);
    res.json({ code: 0, msg: '删除知识库文档成功', data: { documentId: Cheney_id, deletedChunks: Cheney_result.chunks } });
  } catch (Cheney_err) {
    console.error('[知识库] 删除文档失败：', Cheney_err.message);
    res.status(500).json({ code: 5003, msg: '删除知识库文档失败：' + Cheney_err.message, data: null });
  }
}

/**
 * POST /api/kb/ask 知识库问答（RAG）
 * 请求体：{ question, topK? }
 */
async function Cheney_ask(req, res) {
  const Cheney_question = String((req.body && req.body.question) || '').trim();
  const Cheney_topK = Math.min(Math.max(Number(req.body && req.body.topK) || 3, 1), 6);
  if (!Cheney_question) {
    return res.status(400).json({ code: 4001, msg: '问题不能为空', data: null });
  }

  try {
    const Cheney_documents = await Cheney_listDocuments();
    const Cheney_chunks = await Cheney_listAllChunks();
    if (Cheney_chunks.length === 0) {
      return res.status(200).json({ code: 4003, msg: '知识库暂无内容，请先上传 TXT / MD / PDF 文件', data: null });
    }

    const Cheney_tokens = Cheney_tokenize(Cheney_question);
    const Cheney_scored = Cheney_chunks
      .map((Cheney_chunk) => ({ ...Cheney_chunk, Cheney_score: Cheney_scoreChunk(Cheney_chunk, Cheney_tokens) }))
      .sort((Cheney_a, Cheney_b) => Cheney_b.Cheney_score - Cheney_a.Cheney_score);
    const Cheney_top = (Cheney_scored[0] && Cheney_scored[0].Cheney_score > 0
      ? Cheney_scored.filter((Cheney_chunk) => Cheney_chunk.Cheney_score > 0)
      : Cheney_scored).slice(0, Cheney_topK);

    const Cheney_maxScore = Cheney_top.length ? (Cheney_top[0].Cheney_score || 1) : 1;
    const Cheney_references = Cheney_top.map((Cheney_chunk, Cheney_index) => ({
      index: Cheney_index + 1,
      documentId: Cheney_chunk.Cheney_document_id,
      documentName: Cheney_chunk.Cheney_name,
      chunkIndex: Cheney_chunk.Cheney_chunk_index,
      score: Math.round((Cheney_chunk.Cheney_score / Cheney_maxScore) * 100) / 100,
      excerpt: String(Cheney_chunk.Cheney_content).slice(0, 180),
      content: Cheney_chunk.Cheney_content
    }));

    const Cheney_context = Cheney_references
      .map((Cheney_ref) => `[${Cheney_ref.index}] 文件：${Cheney_ref.documentName}\n${String(Cheney_ref.content).slice(0, 700)}`)
      .join('\n\n');

    const Cheney_ai = await Cheney_callModel({
      label: '知识库问答',
      temperature: 0.2,
      maxTokens: 800,
      messages: [
        {
          role: 'system',
          content: '你是「星云科技」知识库专属客服。只能依据【参考资料】回答；资料不足或与问题无关时，请明确说明“知识库中暂无相关信息”，不要编造。回答使用中文，条理清晰，并在引用处标注 [编号]。'
        },
        {
          role: 'user',
          content: `【参考资料】\n${Cheney_context}\n\n【用户问题】\n${Cheney_question}`
        }
      ]
    });

    console.log('[知识库] 检索命中：' + Cheney_references.map((Cheney_ref) => `${Cheney_ref.documentName}#${Cheney_ref.chunkIndex}(匹配度 ${Cheney_ref.score})`).join(' ｜ '));

    if (!Cheney_ai.ok) {
      return res.status(200).json({
        code: 4002,
        msg: Cheney_ai.error || '调用大模型失败',
        data: {
          question: Cheney_question,
          references: Cheney_references,
          request: Cheney_ai.request,
          response: Cheney_ai.response
        }
      });
    }

    res.json({
      code: 0,
      msg: '知识库问答成功',
      data: {
        question: Cheney_question,
        answer: Cheney_ai.content,
        model: (Cheney_ai.response && Cheney_ai.response.model) || Cheney_ai.request.model,
        usage: (Cheney_ai.response && Cheney_ai.response.usage) || null,
        elapsed: Cheney_ai.elapsed,
        references: Cheney_references,
        knowledgeBase: { documents: Cheney_documents.length, chunks: Cheney_chunks.length },
        request: Cheney_ai.request,
        response: Cheney_ai.response
      }
    });
  } catch (Cheney_err) {
    console.error('[知识库] 问答失败：', Cheney_err);
    return res.status(500).json({ code: 5003, msg: '知识库问答失败：' + Cheney_err.message, data: null });
  }
}

module.exports = {
  Cheney_uploadMiddleware,
  Cheney_uploadDocument,
  Cheney_getDocuments,
  Cheney_removeDocument,
  Cheney_ask
};
