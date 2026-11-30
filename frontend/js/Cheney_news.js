/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 科技新闻列表页脚本：调用 GET /api/news，渲染列表并展示接口返回数据
 * 所有返回数据与异常均输出到浏览器控制台
 */
(function () {
  'use strict';

  var Cheney_newsList = document.getElementById('Cheney_newsList');
  var Cheney_loading = document.getElementById('Cheney_loading');
  var Cheney_jsonOutput = document.getElementById('Cheney_jsonOutput');
  var Cheney_respMeta = document.getElementById('Cheney_respMeta');
  var Cheney_totalBadge = document.getElementById('Cheney_totalBadge');
  var Cheney_reloadBtn = document.getElementById('Cheney_reloadBtn');

  /**
   * 时间格式化：2026-11-20 09:30:00
   */
  function Cheney_formatTime(Cheney_value) {
    if (!Cheney_value) {
      return '—';
    }
    return String(Cheney_value).replace('T', ' ').slice(0, 16);
  }

  /**
   * 创建一条新闻卡片
   */
  function Cheney_createNewsItem(Cheney_news, Cheney_index) {
    var Cheney_item = document.createElement('article');
    Cheney_item.className = 'Cheney_newsItem';
    Cheney_item.style.animationDelay = (Cheney_index * 0.05).toFixed(2) + 's';

    // 缩略图
    var Cheney_thumb = document.createElement('div');
    Cheney_thumb.className = 'Cheney_newsThumb';
    var Cheney_img = document.createElement('img');
    Cheney_img.src = Cheney_news.Cheney_image_url;
    Cheney_img.alt = Cheney_news.Cheney_title;
    Cheney_img.loading = 'lazy';
    Cheney_img.addEventListener('error', function () {
      console.error('[科技新闻] 图片加载失败：', Cheney_news.Cheney_image_url);
      Cheney_thumb.textContent = '图片加载失败';
    });
    Cheney_thumb.appendChild(Cheney_img);

    // 正文
    var Cheney_body = document.createElement('div');
    Cheney_body.className = 'Cheney_newsBody';

    var Cheney_metaRow = document.createElement('div');
    Cheney_metaRow.className = 'Cheney_newsMetaRow';

    var Cheney_tag = document.createElement('span');
    Cheney_tag.className = 'Cheney_tag';
    Cheney_tag.textContent = Cheney_news.Cheney_source;

    var Cheney_time = document.createElement('span');
    Cheney_time.className = 'Cheney_metaText';
    Cheney_time.textContent = Cheney_formatTime(Cheney_news.Cheney_publish_time);

    var Cheney_view = document.createElement('span');
    Cheney_view.className = 'Cheney_metaText';
    Cheney_view.textContent = '阅读 ' + (Cheney_news.Cheney_view_count || 0);

    Cheney_metaRow.appendChild(Cheney_tag);
    Cheney_metaRow.appendChild(Cheney_time);
    Cheney_metaRow.appendChild(Cheney_view);

    var Cheney_title = document.createElement('h3');
    Cheney_title.className = 'Cheney_newsTitle';
    Cheney_title.textContent = Cheney_news.Cheney_title;

    var Cheney_summary = document.createElement('p');
    Cheney_summary.className = 'Cheney_newsSummary';
    Cheney_summary.textContent = Cheney_news.Cheney_summary;

    var Cheney_foot = document.createElement('div');
    Cheney_foot.className = 'Cheney_newsFoot';

    var Cheney_idText = document.createElement('span');
    Cheney_idText.className = 'Cheney_newsId';
    Cheney_idText.textContent = 'Cheney_id = ' + Cheney_news.Cheney_id;

    var Cheney_detailLink = document.createElement('a');
    Cheney_detailLink.className = 'Cheney_apiLink';
    Cheney_detailLink.href = '/api/news/' + Cheney_news.Cheney_id;
    Cheney_detailLink.target = '_blank';
    Cheney_detailLink.rel = 'noopener';
    Cheney_detailLink.textContent = 'GET /api/news/' + Cheney_news.Cheney_id;

    Cheney_foot.appendChild(Cheney_idText);
    Cheney_foot.appendChild(Cheney_detailLink);

    Cheney_body.appendChild(Cheney_metaRow);
    Cheney_body.appendChild(Cheney_title);
    Cheney_body.appendChild(Cheney_summary);
    Cheney_body.appendChild(Cheney_foot);

    Cheney_item.appendChild(Cheney_thumb);
    Cheney_item.appendChild(Cheney_body);
    return Cheney_item;
  }

  /**
   * 渲染空态 / 错误态
   */
  function Cheney_renderState(Cheney_text, Cheney_isError) {
    Cheney_newsList.innerHTML = '';
    var Cheney_box = document.createElement('div');
    Cheney_box.className = 'Cheney_state';
    if (Cheney_isError) {
      var Cheney_dot = document.createElement('div');
      Cheney_dot.className = 'Cheney_brandDot';
      Cheney_dot.style.background = '#ff6b81';
      Cheney_dot.style.boxShadow = '0 0 18px rgba(255,107,129,.8)';
      Cheney_box.appendChild(Cheney_dot);
    }
    var Cheney_span = document.createElement('span');
    Cheney_span.textContent = Cheney_text;
    Cheney_box.appendChild(Cheney_span);
    Cheney_newsList.appendChild(Cheney_box);
  }

  /**
   * 请求并渲染
   */
  function Cheney_loadNews() {
    Cheney_loading.style.display = 'flex';
    Cheney_newsList.innerHTML = '';
    Cheney_reloadBtn.disabled = true;

    fetch('/api/news')
      .then(function (Cheney_response) {
        return Cheney_response.json().then(function (Cheney_body) {
          return { status: Cheney_response.status, body: Cheney_body };
        });
      })
      .then(function (Cheney_result) {
        var Cheney_body = Cheney_result.body || {};
        Cheney_jsonOutput.textContent = JSON.stringify(Cheney_body, null, 2);
        Cheney_respMeta.textContent = 'HTTP ' + Cheney_result.status + ' · ' + new Date().toLocaleTimeString('zh-CN');

        if (Cheney_body.code !== 0) {
          throw new Error(Cheney_body.msg || '接口返回异常');
        }

        var Cheney_list = (Cheney_body.data && Cheney_body.data.list) || [];
        console.log('[科技新闻] 接口返回数据：', Cheney_body);
        console.log('[科技新闻] 共 ' + Cheney_list.length + ' 条：', Cheney_list);

        Cheney_totalBadge.textContent = '共 ' + Cheney_list.length + ' 条';
        Cheney_list.forEach(function (Cheney_news, Cheney_index) {
          Cheney_newsList.appendChild(Cheney_createNewsItem(Cheney_news, Cheney_index));
        });

        if (!Cheney_list.length) {
          Cheney_renderState('暂无科技新闻数据，请先执行 backend/Cheney_database.md 中的 SQL', false);
        }
      })
      .catch(function (Cheney_error) {
        console.error('[科技新闻] 加载失败：', Cheney_error);
        Cheney_respMeta.textContent = '加载失败 · ' + new Date().toLocaleTimeString('zh-CN');
        Cheney_totalBadge.textContent = '共 0 条';
        Cheney_renderState('加载失败：' + Cheney_error.message + '（请确认后端已启动，端口 8419）', true);
      })
      .finally(function () {
        Cheney_loading.style.display = 'none';
        Cheney_reloadBtn.disabled = false;
      });
  }

  Cheney_reloadBtn.addEventListener('click', Cheney_loadNews);
  Cheney_loadNews();
})();
