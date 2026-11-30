/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * Harness Engineering 控制器（MVC - Controller 层）
 * 功能 3：把商业评论的自然语言转成结构化 JSON
 * - 先设计返回的 JSON 数据结构（Cheney_REVIEW_SCHEMA / Cheney_REVIEW_EXAMPLE）
 * - 再用提示词约束模型输出，最后做解析与字段校验（含自动修复与一次重试）
 */
const { Cheney_callModel, Cheney_parseLooseJson } = require('../services/Cheney_aiService');

const Cheney_SENTIMENTS = ['positive', 'neutral', 'negative'];

/**
 * 设计好的返回结构（字段名、类型、取值范围、是否必填）
 */
const Cheney_REVIEW_SCHEMA = {
  type: 'object',
  required: [
    'sentiment', 'sentiment_score', 'confidence', 'summary',
    'aspects', 'entities', 'keywords', 'risk_flags', 'needs_human_review'
  ],
  properties: {
    sentiment: { type: 'string', enum: Cheney_SENTIMENTS, description: '整体情感倾向' },
    sentiment_score: { type: 'number', minimum: -1, maximum: 1, description: '情感得分，-1 最负面，0 中性，1 最正面' },
    confidence: { type: 'number', minimum: 0, maximum: 1, description: '模型对判断的置信度' },
    summary: { type: 'string', description: '不超过 60 字的中文摘要' },
    aspects: {
      type: 'array',
      description: '评论涉及的具体维度及其情感',
      items: {
        type: 'object',
        properties: {
          aspect: { type: 'string', description: '维度，如 物流、续航、客服' },
          sentiment: { type: 'string', enum: Cheney_SENTIMENTS },
          evidence: { type: 'string', description: '原文证据片段' }
        }
      }
    },
    entities: {
      type: 'object',
      description: '实体抽取结果，每个字段都是字符串数组',
      properties: {
        brands: { type: 'array', items: { type: 'string' } },
        products: { type: 'array', items: { type: 'string' } },
        features: { type: 'array', items: { type: 'string' } },
        persons: { type: 'array', items: { type: 'string' } },
        locations: { type: 'array', items: { type: 'string' } }
      }
    },
    keywords: { type: 'array', items: { type: 'string' }, description: '3-8 个关键词' },
    risk_flags: {
      type: 'array',
      items: { type: 'string', enum: ['广告嫌疑', '人身攻击', '隐私信息', '竞品对比', '夸大宣传'] },
      description: '需要人工关注的风险标签'
    },
    needs_human_review: { type: 'boolean', description: '是否需要人工复核' }
  }
};

/**
 * 结构示例，同时用于提示词中的 few-shot
 */
const Cheney_REVIEW_EXAMPLE = {
  sentiment: 'positive',
  sentiment_score: 0.72,
  confidence: 0.88,
  summary: '用户认可降噪与续航，但认为充电盒偏大。',
  aspects: [
    { aspect: '降噪', sentiment: 'positive', evidence: '地铁里几乎听不到报站声' },
    { aspect: '续航', sentiment: 'positive', evidence: '通勤一周只充了一次电' },
    { aspect: '外观', sentiment: 'negative', evidence: '充电盒放裤兜有点硌' }
  ],
  entities: {
    brands: ['星云'],
    products: ['星云 Air Pro 耳机'],
    features: ['主动降噪', '续航', '充电盒'],
    persons: [],
    locations: ['地铁']
  },
  keywords: ['降噪', '续航', '充电盒', '通勤'],
  risk_flags: [],
  needs_human_review: false
};

/**
 * 中文情感词归一化
 * @param {*} Cheney_value
 * @returns {string}
 */
function Cheney_normalizeSentiment(Cheney_value) {
  const Cheney_text = String(Cheney_value || '').trim().toLowerCase();
  if (Cheney_SENTIMENTS.includes(Cheney_text)) {
    return Cheney_text;
  }
  if (/positive|正面|积极|好评|满意/.test(Cheney_text)) {
    return 'positive';
  }
  if (/negative|负面|消极|差评|不满/.test(Cheney_text)) {
    return 'negative';
  }
  return 'neutral';
}

/**
 * 转成字符串数组
 * @param {*} Cheney_value
 * @param {number} Cheney_limit
 * @returns {Array<string>}
 */
function Cheney_toStringArray(Cheney_value, Cheney_limit = 10) {
  if (!Array.isArray(Cheney_value)) {
    return [];
  }
  return Cheney_value
    .map((Cheney_item) => String(Cheney_item == null ? '' : Cheney_item).trim())
    .filter((Cheney_item) => Cheney_item !== '')
    .slice(0, Cheney_limit);
}

/**
 * 校验并修复模型返回的 JSON 结构
 * @param {*} Cheney_data
 * @returns {{ok:boolean, parsed:Object|null, issues:Array<{level:string,field:string,message:string}>}}
 */
function Cheney_validateReview(Cheney_data) {
  const Cheney_issues = [];
  if (!Cheney_data || typeof Cheney_data !== 'object' || Array.isArray(Cheney_data)) {
    return { ok: false, parsed: null, issues: [{ level: 'error', field: 'root', message: '模型输出不是 JSON 对象' }] };
  }

  const Cheney_parsed = {};

  // sentiment
  const Cheney_rawSentiment = String(Cheney_data.sentiment || '');
  Cheney_parsed.sentiment = Cheney_normalizeSentiment(Cheney_rawSentiment);
  if (!Cheney_SENTIMENTS.includes(Cheney_rawSentiment)) {
    Cheney_issues.push({ level: 'fixed', field: 'sentiment', message: `sentiment 取值“${Cheney_rawSentiment}”不合法，已归一化为 ${Cheney_parsed.sentiment}` });
  }

  // sentiment_score
  const Cheney_score = Number(Cheney_data.sentiment_score);
  if (Number.isFinite(Cheney_score)) {
    Cheney_parsed.sentiment_score = Math.max(-1, Math.min(1, Number(Cheney_score.toFixed(2))));
  } else {
    Cheney_parsed.sentiment_score = Cheney_parsed.sentiment === 'positive' ? 0.6 : (Cheney_parsed.sentiment === 'negative' ? -0.6 : 0);
    Cheney_issues.push({ level: 'fixed', field: 'sentiment_score', message: 'sentiment_score 缺失或不是数字，已按情感倾向补默认值' });
  }

  // confidence
  const Cheney_confidence = Number(Cheney_data.confidence);
  if (Number.isFinite(Cheney_confidence)) {
    Cheney_parsed.confidence = Math.max(0, Math.min(1, Number(Cheney_confidence.toFixed(2))));
  } else {
    Cheney_parsed.confidence = 0.6;
    Cheney_issues.push({ level: 'fixed', field: 'confidence', message: 'confidence 缺失或不是数字，已补默认值 0.6' });
  }

  Cheney_parsed.summary = String(Cheney_data.summary || '').trim().slice(0, 200);
  if (!Cheney_parsed.summary) {
    Cheney_issues.push({ level: 'fixed', field: 'summary', message: 'summary 为空' });
  }

  // aspects
  Cheney_parsed.aspects = Array.isArray(Cheney_data.aspects)
    ? Cheney_data.aspects
      .filter((Cheney_item) => Cheney_item && typeof Cheney_item === 'object')
      .map((Cheney_item) => ({
        aspect: String(Cheney_item.aspect || '').trim(),
        sentiment: Cheney_normalizeSentiment(Cheney_item.sentiment),
        evidence: String(Cheney_item.evidence || '').trim().slice(0, 120)
      }))
      .filter((Cheney_item) => Cheney_item.aspect !== '')
      .slice(0, 8)
    : [];
  if (!Array.isArray(Cheney_data.aspects)) {
    Cheney_issues.push({ level: 'fixed', field: 'aspects', message: 'aspects 不是数组，已置为空数组' });
  }

  // entities
  const Cheney_entities = (Cheney_data.entities && typeof Cheney_data.entities === 'object') ? Cheney_data.entities : {};
  Cheney_parsed.entities = {
    brands: Cheney_toStringArray(Cheney_entities.brands, 10),
    products: Cheney_toStringArray(Cheney_entities.products, 10),
    features: Cheney_toStringArray(Cheney_entities.features, 12),
    persons: Cheney_toStringArray(Cheney_entities.persons, 10),
    locations: Cheney_toStringArray(Cheney_entities.locations, 10)
  };
  if (!Cheney_data.entities || typeof Cheney_data.entities !== 'object') {
    Cheney_issues.push({ level: 'fixed', field: 'entities', message: 'entities 缺失，已补空结构' });
  }

  Cheney_parsed.keywords = Cheney_toStringArray(Cheney_data.keywords, 8);
  Cheney_parsed.risk_flags = Cheney_toStringArray(Cheney_data.risk_flags, 6);
  Cheney_parsed.needs_human_review = Boolean(Cheney_data.needs_human_review);
  if (!Cheney_parsed.needs_human_review && (Cheney_parsed.confidence < 0.6 || Cheney_parsed.risk_flags.length > 0)) {
    Cheney_parsed.needs_human_review = true;
    Cheney_issues.push({ level: 'fixed', field: 'needs_human_review', message: '置信度偏低或存在风险标签，已自动标记为需要人工复核' });
  }

  return {
    ok: Cheney_issues.filter((Cheney_item) => Cheney_item.level === 'error').length === 0,
    parsed: Cheney_parsed,
    issues: Cheney_issues
  };
}

/**
 * 构造抽取提示词
 * @param {string} Cheney_review
 * @returns {Array<{role:string,content:string}>}
 */
function Cheney_buildMessages(Cheney_review) {
  return [
    {
      role: 'system',
      content: '你是商业评论结构化抽取引擎。必须只输出一个 JSON 对象，字段严格遵循给定结构；不要输出 Markdown、代码块或任何解释。无法判断时使用中性取值，不要编造实体。'
    },
    {
      role: 'user',
      content: `【JSON 结构】\n${JSON.stringify(Cheney_REVIEW_SCHEMA, null, 2)}\n\n【示例】\n${JSON.stringify(Cheney_REVIEW_EXAMPLE)}\n\n【待分析评论】\n${Cheney_review}`
    }
  ];
}

/**
 * POST /api/harness/analyze
 * 请求体：{ text }
 */
async function Cheney_analyze(req, res) {
  const Cheney_text = String((req.body && req.body.text) || '').trim();
  if (!Cheney_text) {
    return res.status(400).json({ code: 4001, msg: '评论内容不能为空', data: null });
  }
  if (Cheney_text.length > 4000) {
    return res.status(400).json({ code: 4002, msg: '评论文本过长，请控制在 4000 字以内', data: null });
  }

  let Cheney_ai = await Cheney_callModel({
    label: '结构化抽取',
    temperature: 0.2,
    maxTokens: 1000,
    messages: Cheney_buildMessages(Cheney_text)
  });

  if (!Cheney_ai.ok) {
    return res.status(200).json({
      code: 4002,
      msg: Cheney_ai.error || '调用大模型失败',
      data: { schema: Cheney_REVIEW_SCHEMA, request: Cheney_ai.request, response: Cheney_ai.response }
    });
  }

  let Cheney_parsed = Cheney_parseLooseJson(Cheney_ai.content);
  let Cheney_retried = false;

  // 解析失败时，用更严格的提示词重试一次
  if (!Cheney_parsed) {
    console.warn('[结构化抽取] 首次输出无法解析为 JSON，使用严格提示词重试一次');
    Cheney_retried = true;
    Cheney_ai = await Cheney_callModel({
      label: '结构化抽取重试',
      temperature: 0.1,
      maxTokens: 1000,
      messages: [
        {
          role: 'system',
          content: '你是一个 JSON 序列化程序。只输出一个合法 JSON 对象，第一个字符必须是 {，最后一个字符必须是 }，不得包含代码块、注释或解释文字。'
        },
        {
          role: 'user',
          content: `请严格按结构输出分析结果：\n${JSON.stringify(Cheney_REVIEW_SCHEMA)}\n\n评论：${Cheney_text}`
        }
      ]
    });
    Cheney_parsed = Cheney_ai.ok ? Cheney_parseLooseJson(Cheney_ai.content) : null;
  }

  if (!Cheney_parsed) {
    console.error('[结构化抽取] 两次输出均无法解析为 JSON');
    return res.status(200).json({
      code: 4003,
      msg: '模型输出无法解析为 JSON，已返回原始文本供检查',
      data: {
        schema: Cheney_REVIEW_SCHEMA,
        parsed: null,
        raw: Cheney_ai.content,
        issues: [{ level: 'error', field: 'root', message: '两次调用均未得到合法 JSON' }],
        retried: Cheney_retried,
        request: Cheney_ai.request,
        response: Cheney_ai.response
      }
    });
  }

  const Cheney_validation = Cheney_validateReview(Cheney_parsed);
  const Cheney_usage = (Cheney_ai.response && Cheney_ai.response.usage) || null;
  console.log(`[结构化抽取] 解析与校验完成：${Cheney_validation.issues.length} 条修正 / 提示`);

  res.json({
    code: 0,
    msg: '结构化抽取成功',
    data: {
      schema: Cheney_REVIEW_SCHEMA,
      parsed: Cheney_validation.parsed,
      issues: Cheney_validation.issues,
      validation: {
        ok: Cheney_validation.ok,
        errorCount: Cheney_validation.issues.filter((Cheney_item) => Cheney_item.level === 'error').length,
        fixedCount: Cheney_validation.issues.filter((Cheney_item) => Cheney_item.level === 'fixed').length
      },
      raw: Cheney_ai.content,
      retried: Cheney_retried,
      elapsed: Cheney_ai.elapsed,
      usage: Cheney_usage,
      request: Cheney_ai.request,
      response: Cheney_ai.response
    }
  });
}

/**
 * GET /api/harness/schema 返回预先设计好的 JSON 结构与示例
 */
function Cheney_getSchema(req, res) {
  res.json({
    code: 0,
    msg: '获取结构化抽取 JSON 结构成功',
    data: {
      schema: Cheney_REVIEW_SCHEMA,
      example: Cheney_REVIEW_EXAMPLE,
      rules: [
        'sentiment 只能是 positive / neutral / negative',
        'sentiment_score 取值 -1 到 1，0 表示中性',
        'confidence 取值 0 到 1',
        'aspects 每项包含 aspect / sentiment / evidence',
        'entities 包含 brands / products / features / persons / locations 五个字符串数组',
        'risk_flags 只能是 广告嫌疑 / 人身攻击 / 隐私信息 / 竞品对比 / 夸大宣传'
      ]
    }
  });
}

module.exports = { Cheney_analyze, Cheney_getSchema, Cheney_REVIEW_SCHEMA, Cheney_validateReview };
