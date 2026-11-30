/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * AI 服务层（MVC - Service 层）
 * 统一封装硅基流动（SiliconFlow）Chat Completions 调用：
 * - 所有 AI 功能（聊天、历史压缩、知识库问答、结构化抽取、新闻摘要）都复用本文件
 * - 每次调用都在后端控制台完整打印「发送给大模型的数据」与「从大模型接收到的数据」
 * - 提供容错 JSON 解析，供结构化任务做校验
 */
const Cheney_API_URL = process.env.SILICONFLOW_BASE_URL || 'https://api.siliconflow.cn/v1/chat/completions';
const Cheney_API_KEY = process.env.SILICONFLOW_API_KEY || '';
const Cheney_MODEL = process.env.SILICONFLOW_MODEL || 'deepseek-ai/DeepSeek-V4-Flash';
const Cheney_TIMEOUT = Number(process.env.SILICONFLOW_TIMEOUT) || 60000;

/**
 * 是否已配置 API Key
 * @returns {boolean}
 */
function Cheney_hasKey() {
  return Boolean(Cheney_API_KEY);
}

/**
 * 默认模型名称
 * @returns {string}
 */
function Cheney_modelName() {
  return Cheney_MODEL;
}

/**
 * 清理模型输出：去掉推理标签与首尾空白
 * @param {string} Cheney_text
 * @returns {string}
 */
function Cheney_cleanContent(Cheney_text) {
  let Cheney_result = String(Cheney_text || '');
  const Cheney_tag = '</' + 'think>';
  if (Cheney_result.includes(Cheney_tag)) {
    Cheney_result = Cheney_result.slice(Cheney_result.lastIndexOf(Cheney_tag) + Cheney_tag.length);
  }
  return Cheney_result.trim();
}

/**
 * 宽容解析 JSON：支持 ```json 代码块、前后夹杂说明文字
 * @param {string} Cheney_text
 * @returns {Object|null}
 */
function Cheney_parseLooseJson(Cheney_text) {
  if (typeof Cheney_text !== 'string' || !Cheney_text.trim()) {
    return null;
  }
  let Cheney_raw = Cheney_text.trim();
  // 去掉 markdown 代码块围栏
  Cheney_raw = Cheney_raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  try {
    return JSON.parse(Cheney_raw);
  } catch (Cheney_ignore) {
    // 继续尝试截取第一个 { 到最后一个 }
  }
  const Cheney_start = Cheney_raw.indexOf('{');
  const Cheney_end = Cheney_raw.lastIndexOf('}');
  if (Cheney_start >= 0 && Cheney_end > Cheney_start) {
    try {
      return JSON.parse(Cheney_raw.slice(Cheney_start, Cheney_end + 1));
    } catch (Cheney_ignore2) {
      return null;
    }
  }
  return null;
}

/**
 * 调用硅基流动大模型
 * @param {Object} Cheney_options
 * @param {Array<{role:string,content:string}>} Cheney_options.messages 消息数组
 * @param {number} [Cheney_options.temperature] 温度
 * @param {number} [Cheney_options.maxTokens] 最大输出 token
 * @param {string} [Cheney_options.label] 控制台标签，用于区分功能
 * @param {string} [Cheney_options.model] 模型名称
 * @returns {Promise<{ok:boolean,status:number,content:string,reasoning:string,json:Object|null,request:Object,response:Object|null,elapsed:number,error:string|null}>}
 */
async function Cheney_callModel(Cheney_options) {
  const Cheney_messages = Array.isArray(Cheney_options.messages) ? Cheney_options.messages : [];
  const Cheney_payload = {
    model: Cheney_options.model || Cheney_MODEL,
    messages: Cheney_messages,
    stream: false,
    temperature: typeof Cheney_options.temperature === 'number' ? Cheney_options.temperature : 0.7,
    max_tokens: Number(Cheney_options.maxTokens) || 1024
  };
  const Cheney_label = Cheney_options.label || 'AI';
  const Cheney_startedAt = Date.now();

  // ---- 控制台输出：发送给大模型的数据 ----
  console.log('====================================================');
  console.log(`[${Cheney_label}] 发送给大模型的数据 ${new Date().toLocaleTimeString('zh-CN')} -> ${Cheney_API_URL}`);
  console.log(JSON.stringify(Cheney_payload, null, 2));

  if (!Cheney_API_KEY) {
    console.error(`[${Cheney_label}] 未配置 SILICONFLOW_API_KEY，已跳过调用`);
    return {
      ok: false,
      status: 0,
      content: '',
      reasoning: '',
      json: null,
      request: Cheney_payload,
      response: null,
      elapsed: 0,
      error: '后端未配置 SILICONFLOW_API_KEY，请检查 backend/.env'
    };
  }

  const Cheney_controller = new AbortController();
  const Cheney_timer = setTimeout(() => Cheney_controller.abort(), Cheney_TIMEOUT);

  try {
    const Cheney_resp = await fetch(Cheney_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${Cheney_API_KEY}`
      },
      body: JSON.stringify(Cheney_payload),
      signal: Cheney_controller.signal
    });
    clearTimeout(Cheney_timer);

    const Cheney_text = await Cheney_resp.text();
    let Cheney_json = null;
    try {
      Cheney_json = JSON.parse(Cheney_text);
    } catch (Cheney_parseErr) {
      Cheney_json = { raw: Cheney_text };
    }

    // ---- 控制台输出：从大模型接收到的数据 ----
    console.log(`[${Cheney_label}] 从大模型接收到的数据（HTTP ${Cheney_resp.status}）`);
    console.log(JSON.stringify(Cheney_json, null, 2));
    console.log('====================================================');

    if (!Cheney_resp.ok) {
      const Cheney_reason = (Cheney_json && Cheney_json.message)
        || (Cheney_json && Cheney_json.error && Cheney_json.error.message)
        || Cheney_text.slice(0, 300);
      return {
        ok: false,
        status: Cheney_resp.status,
        content: '',
        reasoning: '',
        json: null,
        request: Cheney_payload,
        response: Cheney_json,
        elapsed: Date.now() - Cheney_startedAt,
        error: `大模型接口返回错误（HTTP ${Cheney_resp.status}）：${Cheney_reason}`
      };
    }

    const Cheney_choice = (Cheney_json && Cheney_json.choices && Cheney_json.choices[0]) || {};
    const Cheney_message = Cheney_choice.message || {};
    return {
      ok: true,
      status: Cheney_resp.status,
      content: Cheney_cleanContent(Cheney_message.content),
      reasoning: Cheney_cleanContent(Cheney_message.reasoning_content),
      json: Cheney_json,
      request: Cheney_payload,
      response: Cheney_json,
      elapsed: Date.now() - Cheney_startedAt,
      error: null
    };
  } catch (Cheney_err) {
    clearTimeout(Cheney_timer);
    const Cheney_tip = Cheney_err.name === 'AbortError'
      ? `请求大模型超时（${Math.round(Cheney_TIMEOUT / 1000)} 秒），请稍后重试`
      : '调用大模型失败：' + Cheney_err.message;
    console.error(`[${Cheney_label}] 调用失败：`, Cheney_err.name, Cheney_err.message);
    console.log('====================================================');
    return {
      ok: false,
      status: 0,
      content: '',
      reasoning: '',
      json: null,
      request: Cheney_payload,
      response: null,
      elapsed: Date.now() - Cheney_startedAt,
      error: Cheney_tip
    };
  }
}

module.exports = {
  Cheney_callModel,
  Cheney_parseLooseJson,
  Cheney_cleanContent,
  Cheney_hasKey,
  Cheney_modelName
};
