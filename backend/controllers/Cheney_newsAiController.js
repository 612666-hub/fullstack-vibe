/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * 科技新闻智能摘要控制器（MVC - Controller 层）
 * 功能 4：基于 LLM API 的自选题 —— 科技新闻智能摘要
 * 业务场景：编辑在新闻门户中选中一条新闻，由大模型生成摘要、要点、关键词、实体、
 *           阅读时长与目标读者，输出严格结构化 JSON，直接用于门户卡片与推荐位。
 * 功能边界：只做“阅读辅助与结构化”，不做新闻真伪判断，不生成新的新闻事实。
 */
const { Cheney_callModel, Cheney_parseLooseJson } = require('../services/Cheney_aiService');
const { Cheney_findNewsById } = require('../models/Cheney_newsModel');

const Cheney_NEWS_SCHEMA = {
  type: 'object',
  required: ['summary', 'key_points', 'keywords', 'entities', 'category', 'sentiment', 'reading_time_min', 'target_audience'],
  properties: {
    summary: { type: 'string', description: '不超过 80 字的中文摘要' },
    key_points: { type: 'array', items: { type: 'string' }, description: '3-5 条核心要点' },
    keywords: { type: 'array', items: { type: 'string' }, description: '3-6 个关键词' },
    entities: {
      type: 'object',
      properties: {
        companies: { type: 'array', items: { type: 'string' } },
        products: { type: 'array', items: { type: 'string' } },
        technologies: { type: 'array', items: { type: 'string' } },
        locations: { type: 'array', items: { type: 'string' } }
      }
    },
    category: { type: 'string', enum: ['产业', '技术', '产品', '政策', '其他'] },
    sentiment: { type: 'string', enum: ['positive', 'neutral', 'negative'] },
    reading_time_min: { type: 'number', minimum: 1, maximum: 30 },
    target_audience: { type: 'string', description: '一句话说明适合谁阅读' }
  }
};

/**
 * 转字符串数组
 * @param {*} Cheney_value
 * @param {number} Cheney_limit
 * @returns {Array<string>}
 */
function Cheney_toStringArray(Cheney_value, Cheney_limit = 8) {
  if (!Array.isArray(Cheney_value)) {
    return [];
  }
  return Cheney_value
    .map((Cheney_item) => String(Cheney_item == null ? '' : Cheney_item).trim())
    .filter((Cheney_item) => Cheney_item !== '')
    .slice(0, Cheney_limit);
}

/**
 * 校验并修复新闻摘要 JSON
 * @param {*} Cheney_data
 * @returns {{parsed:Object|null, issues:Array}}
 */
function Cheney_validateNews(Cheney_data) {
  const Cheney_issues = [];
  if (!Cheney_data || typeof Cheney_data !== 'object' || Array.isArray(Cheney_data)) {
    return { parsed: null, issues: [{ level: 'error', field: 'root', message: '模型输出不是 JSON 对象' }] };
  }
  const Cheney_categories = Cheney_NEWS_SCHEMA.properties.category.enum;
  const Cheney_parsed = {};
  Cheney_parsed.summary = String(Cheney_data.summary || '').trim().slice(0, 200);
  if (!Cheney_parsed.summary) {
    Cheney_issues.push({ level: 'fixed', field: 'summary', message: 'summary 为空' });
  }

  Cheney_parsed.key_points = Cheney_toStringArray(Cheney_data.key_points, 5);
  if (Cheney_parsed.key_points.length === 0) {
    Cheney_issues.push({ level: 'fixed', field: 'key_points', message: 'key_points 为空' });
  }

  Cheney_parsed.keywords = Cheney_toStringArray(Cheney_data.keywords, 6);

  const Cheney_entities = (Cheney_data.entities && typeof Cheney_data.entities === 'object') ? Cheney_data.entities : {};
  Cheney_parsed.entities = {
    companies: Cheney_toStringArray(Cheney_entities.companies, 6),
    products: Cheney_toStringArray(Cheney_entities.products, 6),
    technologies: Cheney_toStringArray(Cheney_entities.technologies, 6),
    locations: Cheney_toStringArray(Cheney_entities.locations, 6)
  };

  const Cheney_category = String(Cheney_data.category || '').trim();
  Cheney_parsed.category = Cheney_categories.includes(Cheney_category) ? Cheney_category : '其他';
  if (!Cheney_categories.includes(Cheney_category)) {
    Cheney_issues.push({ level: 'fixed', field: 'category', message: `category 取值“${Cheney_category}”不合法，已归为“其他”` });
  }

  const Cheney_sentiment = String(Cheney_data.sentiment || '').trim().toLowerCase();
  Cheney_parsed.sentiment = ['positive', 'neutral', 'negative'].includes(Cheney_sentiment) ? Cheney_sentiment : 'neutral';

  const Cheney_reading = Number(Cheney_data.reading_time_min);
  Cheney_parsed.reading_time_min = Number.isFinite(Cheney_reading) ? Math.max(1, Math.min(30, Math.round(Cheney_reading))) : 2;
  if (!Number.isFinite(Cheney_reading)) {
    Cheney_issues.push({ level: 'fixed', field: 'reading_time_min', message: 'reading_time_min 缺失或不是数字，已补默认值 2' });
  }

  Cheney_parsed.target_audience = String(Cheney_data.target_audience || '').trim().slice(0, 120);
  if (!Cheney_parsed.target_audience) {
    Cheney_parsed.target_audience = '关注科技行业的普通读者';
    Cheney_issues.push({ level: 'fixed', field: 'target_audience', message: 'target_audience 为空，已补默认值' });
  }

  return { parsed: Cheney_parsed, issues: Cheney_issues };
}

/**
 * POST /api/news-ai/summarize
 * 请求体：{ newsId } 或 { title, content }
 */
async function Cheney_summarizeNews(req, res) {
  const Cheney_body = req.body || {};
  let Cheney_news = null;

  try {
    if (Cheney_body.newsId != null && String(Cheney_body.newsId).trim() !== '') {
      const Cheney_id = Number(Cheney_body.newsId);
      if (!Number.isInteger(Cheney_id) || Cheney_id <= 0) {
        return res.status(400).json({ code: 4001, msg: '新闻 ID 必须为正整数', data: null });
      }
      Cheney_news = await Cheney_findNewsById(Cheney_id);
      if (!Cheney_news) {
        return res.status(404).json({ code: 4004, msg: `未找到 ID 为 ${Cheney_id} 的新闻`, data: null });
      }
    } else {
      const Cheney_title = String(Cheney_body.title || '').trim();
      const Cheney_content = String(Cheney_body.content || '').trim();
      if (!Cheney_title || !Cheney_content) {
        return res.status(400).json({ code: 4001, msg: '请传入 newsId，或同时传入 title 与 content', data: null });
      }
      Cheney_news = {
        Cheney_id: null,
        Cheney_title: Cheney_title.slice(0, 200),
        Cheney_content: Cheney_content.slice(0, 4000),
        Cheney_source: String(Cheney_body.source || '手动输入').slice(0, 60),
        Cheney_publish_time: ''
      };
    }

    const Cheney_prompt = `【新闻标题】\n${Cheney_news.Cheney_title}\n\n【新闻正文】\n${Cheney_news.Cheney_content || Cheney_news.Cheney_summary || ''}`;

    const Cheney_ai = await Cheney_callModel({
      label: '新闻智能摘要',
      temperature: 0.3,
      maxTokens: 900,
      messages: [
        {
          role: 'system',
          content: '你是科技新闻编辑助手。只依据给定新闻内容做摘要与结构化，不得补充原文没有的事实。只输出一个合法 JSON 对象，不要 Markdown 代码块或解释。'
        },
        {
          role: 'user',
          content: `【JSON 结构】\n${JSON.stringify(Cheney_NEWS_SCHEMA, null, 2)}\n\n${Cheney_prompt}`
        }
      ]
    });

    if (!Cheney_ai.ok) {
      return res.status(200).json({
        code: 4002,
        msg: Cheney_ai.error || '调用大模型失败',
        data: { schema: Cheney_NEWS_SCHEMA, request: Cheney_ai.request, response: Cheney_ai.response }
      });
    }

    const Cheney_json = Cheney_parseLooseJson(Cheney_ai.content);
    if (!Cheney_json) {
      console.error('[新闻智能摘要] 模型输出无法解析为 JSON');
      return res.status(200).json({
        code: 4003,
        msg: '模型输出无法解析为 JSON，已返回原始文本供检查',
        data: {
          schema: Cheney_NEWS_SCHEMA,
          raw: Cheney_ai.content,
          issues: [{ level: 'error', field: 'root', message: '输出不是合法 JSON' }],
          request: Cheney_ai.request,
          response: Cheney_ai.response
        }
      });
    }

    const Cheney_validation = Cheney_validateNews(Cheney_json);
    console.log(`[新闻智能摘要] 新闻「${Cheney_news.Cheney_title}」分析完成，修正 ${Cheney_validation.issues.length} 处字段`);

    res.json({
      code: 0,
      msg: '新闻智能摘要生成成功',
      data: {
        news: {
          id: Cheney_news.Cheney_id,
          title: Cheney_news.Cheney_title,
          source: Cheney_news.Cheney_source,
          publishTime: Cheney_news.Cheney_publish_time || ''
        },
        parsed: Cheney_validation.parsed,
        issues: Cheney_validation.issues,
        raw: Cheney_ai.content,
        schema: Cheney_NEWS_SCHEMA,
        elapsed: Cheney_ai.elapsed,
        usage: (Cheney_ai.response && Cheney_ai.response.usage) || null,
        request: Cheney_ai.request,
        response: Cheney_ai.response
      }
    });
  } catch (Cheney_err) {
    console.error('[新闻智能摘要] 处理失败：', Cheney_err);
    return res.status(500).json({ code: 5004, msg: '新闻智能摘要失败：' + Cheney_err.message, data: null });
  }
}

module.exports = { Cheney_summarizeNews, Cheney_NEWS_SCHEMA };
