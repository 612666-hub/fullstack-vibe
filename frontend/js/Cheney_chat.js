/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * AI 聊天页脚本：原生 JavaScript，无任何第三方库
 * 功能 1：多轮对话 + MySQL 历史会话 + 过长历史压缩
 * 流程：加载会话列表 -> 选择/新建会话 -> POST /api/chat -> 渲染回复并展示收发数据与压缩摘要
 */
(function () {
  'use strict';

  var Cheney_apiUrl = '/api/chat';
  var Cheney_sessionsUrl = '/api/chat/sessions';
  var Cheney_state = { sessionId: null, sending: false, sessions: [], booted: false };

  var Cheney_dom = {
    messages: document.getElementById('Cheney_messages'),
    input: document.getElementById('Cheney_userInput'),
    send: document.getElementById('Cheney_sendBtn'),
    clear: document.getElementById('Cheney_clearBtn'),
    system: document.getElementById('Cheney_systemInput'),
    temp: document.getElementById('Cheney_tempRange'),
    tempValue: document.getElementById('Cheney_tempValue'),
    status: document.getElementById('Cheney_chatStatus'),
    turn: document.getElementById('Cheney_turnText'),
    token: document.getElementById('Cheney_tokenText'),
    cost: document.getElementById('Cheney_costText'),
    model: document.getElementById('Cheney_modelText'),
    usageBadge: document.getElementById('Cheney_usageBadge'),
    reqJson: document.getElementById('Cheney_reqJson'),
    respJson: document.getElementById('Cheney_respJson'),
    sessionList: document.getElementById('Cheney_sessionList'),
    newSession: document.getElementById('Cheney_newSessionBtn'),
    sessionText: document.getElementById('Cheney_sessionText'),
    compressBox: document.getElementById('Cheney_compressBox'),
    compressCount: document.getElementById('Cheney_compressCountText'),
    summaryText: document.getElementById('Cheney_summaryText')
  };

  /**
   * 转义 HTML
   */
  function Cheney_escape(Cheney_text) {
    return String(Cheney_text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /**
   * 生成会话标识（与后端 uuid 兼容）
   */
  function Cheney_newSessionId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'sess-' + Date.now() + '-' + Math.random().toString(16).slice(2, 10);
  }

  /**
   * 追加消息气泡
   * @param {'user'|'ai'|'error'} Cheney_role
   * @param {string} Cheney_text
   * @param {boolean} Cheney_dim 是否为已压缩的历史消息
   */
  function Cheney_addMessage(Cheney_role, Cheney_text, Cheney_dim) {
    var Cheney_row = document.createElement('div');
    Cheney_row.className = 'Cheney_msg ' + (Cheney_role === 'user' ? 'Cheney_msgUser' : (Cheney_role === 'error' ? 'Cheney_msgError' : 'Cheney_msgAi'));
    if (Cheney_dim) {
      Cheney_row.className += ' Cheney_msgDim';
    }

    var Cheney_avatar = document.createElement('span');
    Cheney_avatar.className = 'Cheney_msgAvatar';
    Cheney_avatar.textContent = Cheney_role === 'user' ? '我' : 'AI';

    var Cheney_body = document.createElement('div');
    Cheney_body.className = 'Cheney_msgBody';
    var Cheney_textBox = document.createElement('div');
    Cheney_textBox.className = 'Cheney_msgText';
    Cheney_textBox.innerHTML = Cheney_escape(Cheney_text);
    Cheney_body.appendChild(Cheney_textBox);

    if (Cheney_role === 'user') {
      Cheney_row.appendChild(Cheney_body);
      Cheney_row.appendChild(Cheney_avatar);
    } else {
      Cheney_row.appendChild(Cheney_avatar);
      Cheney_row.appendChild(Cheney_body);
    }
    Cheney_dom.messages.appendChild(Cheney_row);
    Cheney_dom.messages.scrollTop = Cheney_dom.messages.scrollHeight;
    return Cheney_body;
  }

  /**
   * 打字中提示，返回移除函数
   */
  function Cheney_showTyping() {
    var Cheney_row = document.createElement('div');
    Cheney_row.className = 'Cheney_msg Cheney_msgAi';
    Cheney_row.innerHTML = '<span class="Cheney_msgAvatar">AI</span><div class="Cheney_msgBody"><div class="Cheney_msgText"><span class="Cheney_dot"></span><span class="Cheney_dot"></span><span class="Cheney_dot"></span> 正在思考…</div></div>';
    Cheney_dom.messages.appendChild(Cheney_row);
    Cheney_dom.messages.scrollTop = Cheney_dom.messages.scrollHeight;
    return function () {
      if (Cheney_row.parentNode) {
        Cheney_row.parentNode.removeChild(Cheney_row);
      }
    };
  }

  function Cheney_setBusy(Cheney_busy) {
    Cheney_state.sending = Cheney_busy;
    Cheney_dom.send.disabled = Cheney_busy;
    Cheney_dom.send.textContent = Cheney_busy ? '发送中…' : '发送';
    Cheney_dom.status.textContent = Cheney_busy ? '请求中' : '就绪';
  }

  /**
   * 渲染压缩摘要提示
   */
  function Cheney_renderCompression(Cheney_summary, Cheney_count) {
    var Cheney_total = Number(Cheney_count) || 0;
    Cheney_dom.compressCount.textContent = String(Cheney_total);
    if (!Cheney_summary && Cheney_total === 0) {
      Cheney_dom.compressBox.style.display = 'none';
      Cheney_dom.summaryText.textContent = '尚未触发压缩，历史原文会完整参与多轮对话。';
      return;
    }
    Cheney_dom.compressBox.style.display = 'block';
    Cheney_dom.compressBox.innerHTML = '<strong>上下文已压缩：</strong>更早的 ' + Cheney_total + ' 条消息已合并为摘要，后续对话只保留最近 8 条原文。';
    Cheney_dom.summaryText.textContent = Cheney_summary || '（压缩失败，已改为直接截断历史）';
  }

  /**
   * 渲染会话列表
   */
  function Cheney_renderSessions() {
    Cheney_dom.sessionList.innerHTML = '';
    if (!Cheney_state.sessions.length) {
      var Cheney_empty = document.createElement('div');
      Cheney_empty.className = 'Cheney_metaText';
      Cheney_empty.textContent = '暂无历史会话';
      Cheney_dom.sessionList.appendChild(Cheney_empty);
      return;
    }
    Cheney_state.sessions.forEach(function (Cheney_item) {
      var Cheney_row = document.createElement('div');
      Cheney_row.className = 'Cheney_sessionItem' + (Cheney_item.sessionId === Cheney_state.sessionId ? ' Cheney_active' : '');
      Cheney_row.dataset.sessionId = Cheney_item.sessionId;

      var Cheney_title = document.createElement('div');
      Cheney_title.className = 'Cheney_sessionTitle';
      Cheney_title.textContent = Cheney_item.title || '新会话';

      var Cheney_meta = document.createElement('div');
      Cheney_meta.className = 'Cheney_sessionMeta';
      Cheney_meta.textContent = Cheney_item.messageCount + ' 条' + (Cheney_item.compressedCount > 0 ? ' · 压缩 ' + Cheney_item.compressedCount : '');

      var Cheney_del = document.createElement('button');
      Cheney_del.className = 'Cheney_sessionDel';
      Cheney_del.type = 'button';
      Cheney_del.title = '删除该会话';
      Cheney_del.textContent = '×';
      Cheney_del.addEventListener('click', function (Cheney_event) {
        Cheney_event.stopPropagation();
        Cheney_deleteSession(Cheney_item.sessionId);
      });

      Cheney_row.appendChild(Cheney_title);
      Cheney_row.appendChild(Cheney_meta);
      Cheney_row.appendChild(Cheney_del);
      Cheney_row.addEventListener('click', function () {
        Cheney_loadSession(Cheney_item.sessionId);
      });
      Cheney_dom.sessionList.appendChild(Cheney_row);
    });
  }

  /**
   * 拉取会话列表
   */
  async function Cheney_fetchSessions() {
    try {
      var Cheney_resp = await fetch(Cheney_sessionsUrl);
      var Cheney_json = await Cheney_resp.json();
      console.log('[AI聊天] 会话列表接口返回：', Cheney_json);
      if (Cheney_json.code !== 0) {
        Cheney_dom.sessionList.innerHTML = '<div class="Cheney_metaText">会话列表加载失败</div>';
        return [];
      }
      Cheney_state.sessions = Cheney_json.data.list || [];
      Cheney_renderSessions();
      return Cheney_state.sessions;
    } catch (Cheney_err) {
      console.error('[AI聊天] 会话列表请求失败：', Cheney_err);
      Cheney_dom.sessionList.innerHTML = '<div class="Cheney_metaText">无法连接后端，请确认 8419 端口已启动</div>';
      return [];
    }
  }

  /**
   * 加载指定会话的历史消息
   */
  async function Cheney_loadSession(Cheney_sessionId) {
    if (Cheney_state.sending) {
      return;
    }
    try {
      var Cheney_resp = await fetch(Cheney_sessionsUrl + '/' + encodeURIComponent(Cheney_sessionId) + '/messages');
      var Cheney_json = await Cheney_resp.json();
      console.log('[AI聊天] 历史消息接口返回：', Cheney_json);
      if (Cheney_json.code !== 0) {
        Cheney_addMessage('error', Cheney_json.msg || '历史消息加载失败');
        return;
      }
      var Cheney_data = Cheney_json.data;
      Cheney_state.sessionId = Cheney_sessionId;
      Cheney_state.booted = true;
      Cheney_dom.messages.innerHTML = '';
      Cheney_renderCompression(Cheney_data.session.summary, Cheney_data.session.compressedCount);
      Cheney_dom.sessionText.textContent = Cheney_sessionId.slice(0, 8);
      Cheney_dom.model.textContent = 'deepseek-ai/DeepSeek-V4-Flash';
      Cheney_dom.reqJson.textContent = '// 历史会话已载入，发送新消息后显示最新一轮请求体';
      Cheney_dom.respJson.textContent = '// 历史会话已载入，发送新消息后显示最新一轮模型返回';
      Cheney_dom.token.textContent = '--';
      Cheney_dom.cost.textContent = '--';
      Cheney_dom.usageBadge.textContent = '已载入 ' + Cheney_data.total + ' 条历史消息';

      var Cheney_userCount = 0;
      Cheney_data.list.forEach(function (Cheney_item) {
        Cheney_addMessage(Cheney_item.role === 'user' ? 'user' : 'ai', Cheney_item.content, Cheney_item.compressed);
        if (Cheney_item.role === 'user') {
          Cheney_userCount += 1;
        }
      });
      Cheney_dom.turn.textContent = String(Cheney_userCount);
      Cheney_renderSessions();
      console.log('[AI聊天] 已载入会话 ' + Cheney_sessionId + '，共 ' + Cheney_data.total + ' 条消息');
    } catch (Cheney_err) {
      console.error('[AI聊天] 历史消息请求失败：', Cheney_err);
      Cheney_addMessage('error', '历史消息加载失败：' + Cheney_err.message);
    }
  }

  /**
   * 开启一个新会话（本地生成标识，首条消息发送时由后端入库）
   */
  function Cheney_startNewSession() {
    Cheney_state.sessionId = Cheney_newSessionId();
    Cheney_state.booted = true;
    Cheney_dom.messages.innerHTML = '';
    Cheney_addMessage('ai', '已开启新会话。对话会自动保存到 MySQL，左侧历史会话中随时可以找回。');
    Cheney_dom.reqJson.textContent = '// 发送后显示实际请求体（model / messages / temperature）';
    Cheney_dom.respJson.textContent = '// 回复后显示模型返回的完整 JSON（choices / usage）';
    Cheney_dom.turn.textContent = '0';
    Cheney_dom.token.textContent = '--';
    Cheney_dom.cost.textContent = '--';
    Cheney_dom.sessionText.textContent = Cheney_state.sessionId.slice(0, 8);
    Cheney_dom.usageBadge.textContent = '新会话';
    Cheney_renderCompression('', 0);
    Cheney_renderSessions();
    console.log('[AI聊天] 新会话标识：' + Cheney_state.sessionId);
  }

  /**
   * 删除会话
   */
  async function Cheney_deleteSession(Cheney_sessionId) {
    if (!window.confirm('确定删除该会话及其全部消息吗？')) {
      return;
    }
    try {
      var Cheney_resp = await fetch(Cheney_sessionsUrl + '/' + encodeURIComponent(Cheney_sessionId), { method: 'DELETE' });
      var Cheney_json = await Cheney_resp.json();
      console.log('[AI聊天] 删除会话接口返回：', Cheney_json);
      if (Cheney_json.code !== 0) {
        Cheney_addMessage('error', Cheney_json.msg || '删除失败');
        return;
      }
      if (Cheney_state.sessionId === Cheney_sessionId) {
        Cheney_startNewSession();
      }
      var Cheney_list = await Cheney_fetchSessions();
      if (!Cheney_state.booted && Cheney_list.length) {
        Cheney_loadSession(Cheney_list[0].sessionId);
      }
    } catch (Cheney_err) {
      console.error('[AI聊天] 删除会话失败：', Cheney_err);
    }
  }

  /**
   * 发送一条消息
   */
  async function Cheney_send() {
    if (Cheney_state.sending) {
      return;
    }
    var Cheney_text = Cheney_dom.input.value.trim();
    if (!Cheney_text) {
      Cheney_dom.input.focus();
      return;
    }
    if (!Cheney_state.sessionId) {
      Cheney_state.sessionId = Cheney_newSessionId();
    }

    var Cheney_system = (Cheney_dom.system.value || '').trim() || '你是一个有用的助手';
    var Cheney_temperature = Number(Cheney_dom.temp.value);

    Cheney_addMessage('user', Cheney_text);
    Cheney_dom.input.value = '';
    Cheney_dom.input.style.height = 'auto';

    var Cheney_payload = {
      sessionId: Cheney_state.sessionId,
      message: Cheney_text,
      systemPrompt: Cheney_system,
      temperature: Cheney_temperature
    };

    Cheney_setBusy(true);
    var Cheney_removeTyping = Cheney_showTyping();

    console.log('[AI聊天] 发送给大模型的数据（前端请求体）：', Cheney_payload);

    try {
      var Cheney_resp = await fetch(Cheney_apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Cheney_payload)
      });
      var Cheney_json = await Cheney_resp.json();
      Cheney_removeTyping();
      console.log('[AI聊天] 后端接口返回：', Cheney_json);

      if (Cheney_json.code !== 0) {
        Cheney_addMessage('error', Cheney_json.msg || '调用失败');
        Cheney_dom.status.textContent = '请求失败';
        if (Cheney_json.data && Cheney_json.data.request) {
          Cheney_dom.reqJson.textContent = JSON.stringify(Cheney_json.data.request, null, 2);
        }
        if (Cheney_json.data && Cheney_json.data.response) {
          Cheney_dom.respJson.textContent = JSON.stringify(Cheney_json.data.response, null, 2);
        }
        Cheney_setBusy(false);
        return;
      }

      var Cheney_data = Cheney_json.data;
      Cheney_state.sessionId = Cheney_data.sessionId;
      Cheney_dom.sessionText.textContent = Cheney_data.sessionId.slice(0, 8);

      Cheney_addMessage('ai', Cheney_data.content || '（模型没有返回内容）');

      Cheney_dom.reqJson.textContent = JSON.stringify(Cheney_data.request, null, 2);
      Cheney_dom.respJson.textContent = JSON.stringify(Cheney_data.response, null, 2);
      Cheney_dom.model.textContent = Cheney_data.model || 'deepseek-ai/DeepSeek-V4-Flash';
      Cheney_dom.turn.textContent = String(Cheney_dom.messages.querySelectorAll('.Cheney_msgUser').length);
      Cheney_dom.cost.textContent = (Cheney_data.elapsed || 0) + ' ms';

      var Cheney_usage = Cheney_data.usage || {};
      if (Cheney_usage.total_tokens) {
        Cheney_dom.token.textContent = Cheney_usage.prompt_tokens + ' + ' + Cheney_usage.completion_tokens + ' = ' + Cheney_usage.total_tokens;
        Cheney_dom.usageBadge.textContent = '输入 ' + Cheney_usage.prompt_tokens + ' · 输出 ' + Cheney_usage.completion_tokens + ' · 合计 ' + Cheney_usage.total_tokens + ' tokens';
      } else {
        Cheney_dom.token.textContent = '--';
        Cheney_dom.usageBadge.textContent = '对话完成';
      }

      var Cheney_compression = Cheney_data.compression || {};
      if (Cheney_compression.triggered) {
        Cheney_dom.usageBadge.textContent = Cheney_compression.error
          ? '压缩失败，本次已截断历史'
          : '本轮已压缩 ' + Cheney_compression.compressedCount + ' 条历史消息';
        console.log('[AI聊天] 历史压缩：', Cheney_compression);
      }
      Cheney_renderCompression(
        (Cheney_data.session && Cheney_data.session.summary) || Cheney_compression.summary || '',
        (Cheney_data.session && Cheney_data.session.compressedCount) || Cheney_compression.compressedCount || 0
      );

      Cheney_setBusy(false);
      Cheney_dom.status.textContent = '就绪';
      await Cheney_fetchSessions();
    } catch (Cheney_err) {
      Cheney_removeTyping();
      Cheney_addMessage('error', '请求失败：' + Cheney_err.message + '（请确认后端已在 8419 端口启动）');
      Cheney_dom.status.textContent = '请求失败';
      Cheney_setBusy(false);
    }
  }

  // 事件绑定
  Cheney_dom.send.addEventListener('click', Cheney_send);
  Cheney_dom.clear.addEventListener('click', Cheney_startNewSession);
  Cheney_dom.newSession.addEventListener('click', Cheney_startNewSession);
  Cheney_dom.temp.addEventListener('input', function () {
    Cheney_dom.tempValue.textContent = Number(Cheney_dom.temp.value).toFixed(1);
  });
  Cheney_dom.input.addEventListener('keydown', function (Cheney_event) {
    if (Cheney_event.key === 'Enter' && !Cheney_event.shiftKey) {
      Cheney_event.preventDefault();
      Cheney_send();
    }
  });
  Cheney_dom.input.addEventListener('input', function () {
    Cheney_dom.input.style.height = 'auto';
    Cheney_dom.input.style.height = Math.min(Cheney_dom.input.scrollHeight, 140) + 'px';
  });
  document.querySelectorAll('.Cheney_chip').forEach(function (Cheney_chip) {
    Cheney_chip.addEventListener('click', function () {
      Cheney_dom.input.value = Cheney_chip.textContent.trim();
      Cheney_dom.input.focus();
    });
  });

  // 初始化：先渲染会话列表，再自动载入最近一个会话
  (async function Cheney_init() {
    var Cheney_list = await Cheney_fetchSessions();
    if (Cheney_list.length > 0) {
      await Cheney_loadSession(Cheney_list[0].sessionId);
    } else {
      Cheney_startNewSession();
    }
    console.log('[AI 聊天] 页面已就绪，后端接口：' + Cheney_apiUrl);
  })();
})();
