/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * 科技新闻智能摘要页脚本：原生 JavaScript，无任何第三方库
 * 流程：加载 Cheney_news 新闻 -> 选中一条 -> POST /api/news-ai/summarize -> 展示结构化结果与收发数据
 */
(function () {
  'use strict';

  var Cheney_newsUrl = '/api/news';
  var Cheney_summarizeUrl = '/api/news-ai/summarize';
  var Cheney_busy = false;
  var Cheney_selectedId = null;
  var Cheney_newsCache = [];

  var Cheney_dom = {
    list: document.getElementById('Cheney_newsList'),
    refresh: document.getElementById('Cheney_refreshNews'),
    summarize: document.getElementById('Cheney_summarizeBtn'),
    status: document.getElementById('Cheney_newsAiStatus'),
    badge: document.getElementById('Cheney_newsAiBadge'),
    flag: document.getElementById('Cheney_newsAiFlag'),
    empty: document.getElementById('Cheney_newsAiEmpty'),
    result: document.getElementById('Cheney_newsAiResult'),
    category: document.getElementById('Cheney_newsCategory'),
    sentiment: document.getElementById('Cheney_newsSentiment'),
    reading: document.getElementById('Cheney_newsReading'),
    cost: document.getElementById('Cheney_newsCost'),
    summary: document.getElementById('Cheney_newsSummary'),
    points: document.getElementById('Cheney_newsPoints'),
    keywords: document.getElementById('Cheney_newsKeywords'),
    entities: document.getElementById('Cheney_newsEntities'),
    audience: document.getElementById('Cheney_newsAudience'),
    issues: document.getElementById('Cheney_newsIssues'),
    reqJson: document.getElementById('Cheney_newsReqJson'),
    respJson: document.getElementById('Cheney_newsRespJson')
  };

  var Cheney_sentimentLabel = { positive: '正面', neutral: '中性', negative: '负面' };
  var Cheney_entityLabel = {
    companies: '公司',
    products: '产品',
    technologies: '技术',
    locations: '地点'
  };

  /**
   * 渲染新闻选择列表
   */
  function Cheney_renderNewsList() {
    Cheney_dom.list.innerHTML = '';
    if (!Cheney_newsCache.length) {
      Cheney_dom.list.innerHTML = '<div class="Cheney_metaText">暂无新闻数据</div>';
      return;
    }
    Cheney_newsCache.forEach(function (Cheney_news) {
      var Cheney_item = document.createElement('button');
      Cheney_item.type = 'button';
      Cheney_item.className = 'Cheney_pickItem' + (Cheney_news.Cheney_id === Cheney_selectedId ? ' Cheney_active' : '');
      var Cheney_title = document.createElement('div');
      Cheney_title.className = 'Cheney_pickTitle';
      Cheney_title.textContent = Cheney_news.Cheney_title;
      var Cheney_meta = document.createElement('div');
      Cheney_meta.className = 'Cheney_pickMeta';
      Cheney_meta.textContent = Cheney_news.Cheney_source + ' · ' + Cheney_news.Cheney_publish_time + ' · 阅读 ' + Cheney_news.Cheney_view_count;
      Cheney_item.appendChild(Cheney_title);
      Cheney_item.appendChild(Cheney_meta);
      Cheney_item.addEventListener('click', function () {
        Cheney_selectedId = Cheney_news.Cheney_id;
        Cheney_renderNewsList();
        Cheney_dom.badge.textContent = '已选择：' + Cheney_news.Cheney_title.slice(0, 16) + '…';
      });
      Cheney_dom.list.appendChild(Cheney_item);
    });
  }

  /**
   * 加载新闻列表
   */
  async function Cheney_loadNews() {
    try {
      var Cheney_resp = await fetch(Cheney_newsUrl);
      var Cheney_json = await Cheney_resp.json();
      console.log('[AI新闻摘要] 新闻列表接口返回：', Cheney_json);
      if (Cheney_json.code !== 0) {
        Cheney_dom.list.innerHTML = '<div class="Cheney_metaText">新闻加载失败</div>';
        return;
      }
      Cheney_newsCache = Cheney_json.data.list || [];
      if (!Cheney_selectedId && Cheney_newsCache.length) {
        Cheney_selectedId = Cheney_newsCache[0].Cheney_id;
        Cheney_dom.badge.textContent = '已选择：' + Cheney_newsCache[0].Cheney_title.slice(0, 16) + '…';
      }
      Cheney_renderNewsList();
    } catch (Cheney_err) {
      console.error('[AI新闻摘要] 新闻列表请求失败：', Cheney_err);
      Cheney_dom.list.innerHTML = '<div class="Cheney_metaText">无法连接后端，请确认 8419 端口已启动</div>';
    }
  }

  /**
   * 渲染标签
   */
  function Cheney_renderTags(Cheney_container, Cheney_values) {
    Cheney_container.innerHTML = '';
    if (!Cheney_values || !Cheney_values.length) {
      var Cheney_none = document.createElement('span');
      Cheney_none.className = 'Cheney_metaText';
      Cheney_none.textContent = '无';
      Cheney_container.appendChild(Cheney_none);
      return;
    }
    Cheney_values.forEach(function (Cheney_value) {
      var Cheney_tag = document.createElement('span');
      Cheney_tag.className = 'Cheney_tag';
      Cheney_tag.textContent = Cheney_value;
      Cheney_container.appendChild(Cheney_tag);
    });
  }

  /**
   * 渲染摘要结果
   */
  function Cheney_renderResult(Cheney_data) {
    var Cheney_parsed = Cheney_data.parsed;
    Cheney_dom.empty.style.display = 'none';
    Cheney_dom.result.style.display = 'block';

    Cheney_dom.category.textContent = Cheney_parsed.category || '其他';
    Cheney_dom.sentiment.textContent = Cheney_sentimentLabel[Cheney_parsed.sentiment] || Cheney_parsed.sentiment;
    Cheney_dom.reading.textContent = (Cheney_parsed.reading_time_min || 1) + ' 分钟';
    Cheney_dom.cost.textContent = (Cheney_data.elapsed || 0) + ' ms';
    Cheney_dom.summary.textContent = Cheney_parsed.summary || '（无摘要）';
    Cheney_dom.audience.textContent = Cheney_parsed.target_audience || '—';

    Cheney_dom.points.innerHTML = '';
    (Cheney_parsed.key_points || []).forEach(function (Cheney_point) {
      var Cheney_item = document.createElement('li');
      Cheney_item.textContent = Cheney_point;
      Cheney_dom.points.appendChild(Cheney_item);
    });
    if (!Cheney_dom.points.children.length) {
      Cheney_dom.points.innerHTML = '<li>（模型未给出要点）</li>';
    }

    Cheney_renderTags(Cheney_dom.keywords, Cheney_parsed.keywords);

    Cheney_dom.entities.innerHTML = '';
    Object.keys(Cheney_entityLabel).forEach(function (Cheney_key) {
      var Cheney_values = (Cheney_parsed.entities && Cheney_parsed.entities[Cheney_key]) || [];
      if (!Cheney_values.length) {
        return;
      }
      var Cheney_group = document.createElement('div');
      Cheney_group.className = 'Cheney_entityGroup';
      var Cheney_title = document.createElement('div');
      Cheney_title.className = 'Cheney_entityKey';
      Cheney_title.textContent = Cheney_entityLabel[Cheney_key];
      var Cheney_tags = document.createElement('div');
      Cheney_tags.className = 'Cheney_tagList';
      Cheney_values.forEach(function (Cheney_value) {
        var Cheney_tag = document.createElement('span');
        Cheney_tag.className = 'Cheney_tag';
        Cheney_tag.textContent = Cheney_value;
        Cheney_tags.appendChild(Cheney_tag);
      });
      Cheney_group.appendChild(Cheney_title);
      Cheney_group.appendChild(Cheney_tags);
      Cheney_dom.entities.appendChild(Cheney_group);
    });
    if (!Cheney_dom.entities.children.length) {
      Cheney_dom.entities.innerHTML = '<div class="Cheney_metaText">未识别到实体</div>';
    }

    Cheney_dom.issues.innerHTML = '';
    if (!Cheney_data.issues || Cheney_data.issues.length === 0) {
      Cheney_dom.issues.innerHTML = '<li>结构校验通过，字段完整合法。</li>';
    } else {
      Cheney_data.issues.forEach(function (Cheney_issue) {
        var Cheney_item = document.createElement('li');
        Cheney_item.textContent = '[' + Cheney_issue.field + '] ' + Cheney_issue.message;
        Cheney_dom.issues.appendChild(Cheney_item);
      });
    }

    Cheney_dom.flag.className = 'Cheney_pill Cheney_pillOk';
    Cheney_dom.flag.textContent = '已生成结构化摘要';
    Cheney_dom.badge.textContent = '摘要生成完成 · ' + (Cheney_data.elapsed || 0) + ' ms';

    Cheney_dom.reqJson.textContent = JSON.stringify(Cheney_data.request, null, 2);
    Cheney_dom.respJson.textContent = JSON.stringify(Cheney_data.response, null, 2);
  }

  /**
   * 生成摘要
   */
  async function Cheney_summarize() {
    if (Cheney_busy) {
      return;
    }
    if (!Cheney_selectedId) {
      Cheney_dom.status.textContent = '请先选择一条新闻';
      return;
    }

    Cheney_busy = true;
    Cheney_dom.summarize.disabled = true;
    Cheney_dom.summarize.textContent = '生成中…';
    Cheney_dom.status.textContent = '请求中';
    Cheney_dom.badge.textContent = '正在调用大模型…';

    try {
      var Cheney_resp = await fetch(Cheney_summarizeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newsId: Cheney_selectedId })
      });
      var Cheney_json = await Cheney_resp.json();
      console.log('[AI新闻摘要] 摘要接口返回：', Cheney_json);

      if (Cheney_json.code !== 0) {
        Cheney_dom.status.textContent = '生成失败';
        Cheney_dom.badge.textContent = '生成失败';
        Cheney_dom.empty.style.display = 'block';
        Cheney_dom.empty.textContent = Cheney_json.msg || '摘要生成失败';
        if (Cheney_json.data && Cheney_json.data.request) {
          Cheney_dom.reqJson.textContent = JSON.stringify(Cheney_json.data.request, null, 2);
        }
        if (Cheney_json.data && Cheney_json.data.response) {
          Cheney_dom.respJson.textContent = JSON.stringify(Cheney_json.data.response, null, 2);
        }
        return;
      }

      Cheney_renderResult(Cheney_json.data);
      Cheney_dom.status.textContent = '就绪';
    } catch (Cheney_err) {
      console.error('[AI新闻摘要] 请求失败：', Cheney_err);
      Cheney_dom.status.textContent = '请求失败';
      Cheney_dom.badge.textContent = '请求失败';
      Cheney_dom.empty.style.display = 'block';
      Cheney_dom.empty.textContent = '请求失败：' + Cheney_err.message + '（请确认后端已在 8419 端口启动）';
    } finally {
      Cheney_busy = false;
      Cheney_dom.summarize.disabled = false;
      Cheney_dom.summarize.textContent = '生成智能摘要';
    }
  }

  Cheney_dom.refresh.addEventListener('click', Cheney_loadNews);
  Cheney_dom.summarize.addEventListener('click', Cheney_summarize);

  Cheney_loadNews();
  console.log('[AI新闻摘要] 页面已就绪，接口：' + Cheney_summarizeUrl);
})();
