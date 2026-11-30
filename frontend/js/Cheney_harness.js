/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * Harness Engineering 页脚本：原生 JavaScript，无任何第三方库
 * 先展示后端设计的 JSON 结构，再调用大模型做情感分类与实体抽取，并展示解析校验结果
 */
(function () {
  'use strict';

  var Cheney_schemaUrl = '/api/harness/schema';
  var Cheney_analyzeUrl = '/api/harness/analyze';
  var Cheney_busy = false;

  var Cheney_samples = {
    positive: '耳机买了两个月，降噪真的顶，地铁里几乎听不到报站声，通勤一周只充了一次电。星云的客服也很耐心，凌晨提交工单半小时就回复了。唯一的问题是充电盒放裤兜有点硌。',
    negative: '星云 Air Pro 的续航和宣传差得有点多，充满电只用了一个下午就提示低电量。客服电话打了三次都在排队，最后是在公众号留言才有人理。降噪效果一般，风噪特别明显，不推荐购买。',
    mixed: '物流很快，第二天就到了杭州。平板屏幕素质不错，看文档很舒服，但星云笔记的同步偶尔会失败，客服让我清缓存才好。整体价格偏贵，学生党要犹豫一下。'
  };

  var Cheney_dom = {
    input: document.getElementById('Cheney_reviewInput'),
    analyze: document.getElementById('Cheney_analyzeBtn'),
    status: document.getElementById('Cheney_harnessStatus'),
    badge: document.getElementById('Cheney_harnessBadge'),
    reviewFlag: document.getElementById('Cheney_reviewFlag'),
    schemaJson: document.getElementById('Cheney_schemaJson'),
    empty: document.getElementById('Cheney_resultEmpty'),
    resultBox: document.getElementById('Cheney_resultBox'),
    sentimentValue: document.getElementById('Cheney_sentimentValue'),
    scoreText: document.getElementById('Cheney_scoreText'),
    scoreFill: document.getElementById('Cheney_scoreFill'),
    confidenceText: document.getElementById('Cheney_confidenceText'),
    confidenceFill: document.getElementById('Cheney_confidenceFill'),
    summaryBox: document.getElementById('Cheney_summaryBox'),
    aspectList: document.getElementById('Cheney_aspectList'),
    entityBox: document.getElementById('Cheney_entityBox'),
    keywordList: document.getElementById('Cheney_keywordList'),
    riskList: document.getElementById('Cheney_riskList'),
    issueList: document.getElementById('Cheney_issueList'),
    reqJson: document.getElementById('Cheney_harnessReqJson'),
    respJson: document.getElementById('Cheney_harnessRespJson'),
    parsedJson: document.getElementById('Cheney_parsedJson')
  };

  var Cheney_sentimentLabel = { positive: '正面', neutral: '中性', negative: '负面' };
  var Cheney_sentimentClass = { positive: 'Cheney_pos', neutral: 'Cheney_neu', negative: 'Cheney_neg' };
  var Cheney_entityLabel = {
    brands: '品牌 brands',
    products: '产品 products',
    features: '特性 features',
    persons: '人物 persons',
    locations: '地点 locations'
  };

  /**
   * 加载预先设计的 JSON 结构
   */
  async function Cheney_loadSchema() {
    try {
      var Cheney_resp = await fetch(Cheney_schemaUrl);
      var Cheney_json = await Cheney_resp.json();
      console.log('[结构化抽取] 结构接口返回：', Cheney_json);
      if (Cheney_json.code === 0) {
        Cheney_dom.schemaJson.textContent = JSON.stringify({
          schema: Cheney_json.data.schema,
          example: Cheney_json.data.example
        }, null, 2);
      }
    } catch (Cheney_err) {
      console.error('[结构化抽取] 结构加载失败：', Cheney_err);
      Cheney_dom.schemaJson.textContent = '// 结构加载失败，请确认后端已启动';
    }
  }

  /**
   * 渲染标签列表
   */
  function Cheney_renderTags(Cheney_container, Cheney_values, Cheney_className) {
    Cheney_container.innerHTML = '';
    if (!Cheney_values || Cheney_values.length === 0) {
      var Cheney_none = document.createElement('span');
      Cheney_none.className = 'Cheney_metaText';
      Cheney_none.textContent = '无';
      Cheney_container.appendChild(Cheney_none);
      return;
    }
    Cheney_values.forEach(function (Cheney_value) {
      var Cheney_tag = document.createElement('span');
      Cheney_tag.className = 'Cheney_tag ' + (Cheney_className || '');
      Cheney_tag.textContent = Cheney_value;
      Cheney_container.appendChild(Cheney_tag);
    });
  }

  /**
   * 渲染抽取结果
   */
  function Cheney_renderResult(Cheney_data) {
    var Cheney_parsed = Cheney_data.parsed;
    Cheney_dom.empty.style.display = 'none';
    Cheney_dom.resultBox.style.display = 'block';

    var Cheney_sentiment = Cheney_parsed.sentiment || 'neutral';
    Cheney_dom.sentimentValue.textContent = Cheney_sentimentLabel[Cheney_sentiment] || Cheney_sentiment;
    Cheney_dom.sentimentValue.className = 'Cheney_sentimentValue ' + (Cheney_sentimentClass[Cheney_sentiment] || '');
    Cheney_dom.scoreText.textContent = String(Cheney_parsed.sentiment_score);
    Cheney_dom.scoreFill.style.width = Math.round(((Cheney_parsed.sentiment_score + 1) / 2) * 100) + '%';
    Cheney_dom.confidenceText.textContent = String(Cheney_parsed.confidence);
    Cheney_dom.confidenceFill.style.width = Math.round(Cheney_parsed.confidence * 100) + '%';
    Cheney_dom.summaryBox.textContent = Cheney_parsed.summary || '（无摘要）';

    // aspects
    Cheney_dom.aspectList.innerHTML = '';
    if (!Cheney_parsed.aspects.length) {
      Cheney_dom.aspectList.innerHTML = '<div class="Cheney_metaText">未识别到具体维度</div>';
    }
    Cheney_parsed.aspects.forEach(function (Cheney_aspect) {
      var Cheney_row = document.createElement('div');
      Cheney_row.className = 'Cheney_aspectRow';
      var Cheney_name = document.createElement('span');
      Cheney_name.textContent = Cheney_aspect.aspect;
      var Cheney_flag = document.createElement('span');
      Cheney_flag.className = 'Cheney_pill ' + (Cheney_aspect.sentiment === 'positive' ? 'Cheney_pillOk' : (Cheney_aspect.sentiment === 'negative' ? 'Cheney_pillBad' : 'Cheney_pillWarn'));
      Cheney_flag.textContent = Cheney_sentimentLabel[Cheney_aspect.sentiment] || Cheney_aspect.sentiment;
      var Cheney_evidence = document.createElement('span');
      Cheney_evidence.textContent = Cheney_aspect.evidence || '—';
      Cheney_row.appendChild(Cheney_name);
      Cheney_row.appendChild(Cheney_flag);
      Cheney_row.appendChild(Cheney_evidence);
      Cheney_dom.aspectList.appendChild(Cheney_row);
    });

    // entities
    Cheney_dom.entityBox.innerHTML = '';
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
      Cheney_dom.entityBox.appendChild(Cheney_group);
    });
    if (!Cheney_dom.entityBox.children.length) {
      Cheney_dom.entityBox.innerHTML = '<div class="Cheney_metaText">未识别到实体</div>';
    }

    Cheney_renderTags(Cheney_dom.keywordList, Cheney_parsed.keywords, '');
    Cheney_renderTags(Cheney_dom.riskList, Cheney_parsed.risk_flags, 'Cheney_pillBad');

    // 校验提示
    Cheney_dom.issueList.innerHTML = '';
    if (!Cheney_data.issues || Cheney_data.issues.length === 0) {
      var Cheney_ok = document.createElement('li');
      Cheney_ok.textContent = '结构校验通过，所有必填字段均合法。';
      Cheney_dom.issueList.appendChild(Cheney_ok);
    } else {
      Cheney_data.issues.forEach(function (Cheney_issue) {
        var Cheney_item = document.createElement('li');
        Cheney_item.textContent = '[' + Cheney_issue.field + '] ' + Cheney_issue.message;
        Cheney_dom.issueList.appendChild(Cheney_item);
      });
    }

    Cheney_dom.reviewFlag.className = 'Cheney_pill ' + (Cheney_parsed.needs_human_review ? 'Cheney_pillWarn' : 'Cheney_pillOk');
    Cheney_dom.reviewFlag.textContent = Cheney_parsed.needs_human_review ? '建议人工复核' : '可直接入库';
    Cheney_dom.badge.textContent = '分析完成 · ' + (Cheney_data.elapsed || 0) + ' ms';
    if (Cheney_data.retried) {
      Cheney_dom.badge.textContent += ' · 已重试一次';
    }

    Cheney_dom.reqJson.textContent = JSON.stringify(Cheney_data.request, null, 2);
    Cheney_dom.respJson.textContent = JSON.stringify(Cheney_data.response, null, 2);
    Cheney_dom.parsedJson.textContent = JSON.stringify(Cheney_parsed, null, 2);
  }

  /**
   * 调用抽取接口
   */
  async function Cheney_analyze() {
    if (Cheney_busy) {
      return;
    }
    var Cheney_text = Cheney_dom.input.value.trim();
    if (!Cheney_text) {
      Cheney_dom.input.focus();
      return;
    }

    Cheney_busy = true;
    Cheney_dom.analyze.disabled = true;
    Cheney_dom.analyze.textContent = '抽取中…';
    Cheney_dom.status.textContent = '请求中';
    Cheney_dom.badge.textContent = '正在调用大模型…';

    console.log('[结构化抽取] 发送给后端的评论：', Cheney_text);

    try {
      var Cheney_resp = await fetch(Cheney_analyzeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: Cheney_text })
      });
      var Cheney_json = await Cheney_resp.json();
      console.log('[结构化抽取] 接口返回：', Cheney_json);

      if (Cheney_json.code !== 0) {
        Cheney_dom.status.textContent = '抽取失败';
        Cheney_dom.badge.textContent = '抽取失败';
        if (Cheney_json.data && Cheney_json.data.request) {
          Cheney_dom.reqJson.textContent = JSON.stringify(Cheney_json.data.request, null, 2);
        }
        if (Cheney_json.data && Cheney_json.data.response) {
          Cheney_dom.respJson.textContent = JSON.stringify(Cheney_json.data.response, null, 2);
        }
        if (Cheney_json.data && Cheney_json.data.raw) {
          Cheney_dom.parsedJson.textContent = Cheney_json.data.raw;
        }
        Cheney_dom.empty.style.display = 'block';
        Cheney_dom.empty.textContent = Cheney_json.msg || '抽取失败';
        return;
      }

      Cheney_renderResult(Cheney_json.data);
      Cheney_dom.status.textContent = '就绪';
    } catch (Cheney_err) {
      console.error('[结构化抽取] 请求失败：', Cheney_err);
      Cheney_dom.status.textContent = '请求失败';
      Cheney_dom.badge.textContent = '请求失败';
      Cheney_dom.empty.style.display = 'block';
      Cheney_dom.empty.textContent = '请求失败：' + Cheney_err.message + '（请确认后端已在 8419 端口启动）';
    } finally {
      Cheney_busy = false;
      Cheney_dom.analyze.disabled = false;
      Cheney_dom.analyze.textContent = '开始抽取';
    }
  }

  Cheney_dom.analyze.addEventListener('click', Cheney_analyze);
  document.querySelectorAll('.Cheney_chip[data-sample]').forEach(function (Cheney_chip) {
    Cheney_chip.addEventListener('click', function () {
      Cheney_dom.input.value = Cheney_samples[Cheney_chip.dataset.sample] || '';
      Cheney_dom.input.focus();
    });
  });

  Cheney_loadSchema();
  console.log('[结构化抽取] 页面已就绪，接口：' + Cheney_analyzeUrl);
})();
