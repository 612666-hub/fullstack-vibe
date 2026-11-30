/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 图文列表页脚本：调用 GET /api/gallery，渲染图片网格并展示接口返回数据
 * 所有返回数据与异常均输出到浏览器控制台
 */
(function () {
  'use strict';

  var Cheney_galleryGrid = document.getElementById('Cheney_galleryGrid');
  var Cheney_loading = document.getElementById('Cheney_loading');
  var Cheney_jsonOutput = document.getElementById('Cheney_jsonOutput');
  var Cheney_respMeta = document.getElementById('Cheney_respMeta');
  var Cheney_totalBadge = document.getElementById('Cheney_totalBadge');
  var Cheney_reloadBtn = document.getElementById('Cheney_reloadBtn');

  function Cheney_formatTime(Cheney_value) {
    if (!Cheney_value) {
      return '—';
    }
    return String(Cheney_value).replace('T', ' ').slice(0, 16);
  }

  /**
   * 创建一张图文卡片
   */
  function Cheney_createGalleryCard(Cheney_itemData, Cheney_index) {
    var Cheney_card = document.createElement('article');
    Cheney_card.className = 'Cheney_galleryCard';
    Cheney_card.style.animationDelay = (Cheney_index * 0.05).toFixed(2) + 's';

    // 图片区
    var Cheney_pic = document.createElement('div');
    Cheney_pic.className = 'Cheney_galleryPic';

    var Cheney_img = document.createElement('img');
    Cheney_img.src = Cheney_itemData.Cheney_image_url;
    Cheney_img.alt = Cheney_itemData.Cheney_title;
    Cheney_img.loading = 'lazy';
    Cheney_img.addEventListener('error', function () {
      console.error('[图文列表] 图片加载失败：', Cheney_itemData.Cheney_image_url);
    });

    var Cheney_badge = document.createElement('span');
    Cheney_badge.className = 'Cheney_galleryBadge';
    Cheney_badge.textContent = Cheney_itemData.Cheney_category;

    Cheney_pic.appendChild(Cheney_img);
    Cheney_pic.appendChild(Cheney_badge);

    // 文字区
    var Cheney_body = document.createElement('div');
    Cheney_body.className = 'Cheney_galleryBody';

    var Cheney_title = document.createElement('h3');
    Cheney_title.className = 'Cheney_galleryTitle';
    Cheney_title.textContent = Cheney_itemData.Cheney_title;

    var Cheney_intro = document.createElement('p');
    Cheney_intro.className = 'Cheney_galleryIntro';
    Cheney_intro.textContent = Cheney_itemData.Cheney_intro;

    var Cheney_foot = document.createElement('div');
    Cheney_foot.className = 'Cheney_galleryFoot';

    var Cheney_author = document.createElement('span');
    Cheney_author.textContent = '摄影：' + (Cheney_itemData.Cheney_author || '匿名');

    var Cheney_time = document.createElement('span');
    Cheney_time.textContent = Cheney_formatTime(Cheney_itemData.Cheney_create_time);

    Cheney_foot.appendChild(Cheney_author);
    Cheney_foot.appendChild(Cheney_time);

    Cheney_body.appendChild(Cheney_title);
    Cheney_body.appendChild(Cheney_intro);
    Cheney_body.appendChild(Cheney_foot);

    Cheney_card.appendChild(Cheney_pic);
    Cheney_card.appendChild(Cheney_body);
    return Cheney_card;
  }

  function Cheney_renderState(Cheney_text, Cheney_isError) {
    Cheney_galleryGrid.innerHTML = '';
    var Cheney_box = document.createElement('div');
    Cheney_box.className = 'Cheney_state';
    Cheney_box.style.gridColumn = '1 / -1';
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
    Cheney_galleryGrid.appendChild(Cheney_box);
  }

  function Cheney_loadGallery() {
    Cheney_loading.style.display = 'flex';
    Cheney_galleryGrid.innerHTML = '';
    Cheney_reloadBtn.disabled = true;

    fetch('/api/gallery')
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
        console.log('[图文列表] 接口返回数据：', Cheney_body);
        console.log('[图文列表] 共 ' + Cheney_list.length + ' 条：', Cheney_list);

        Cheney_totalBadge.textContent = '共 ' + Cheney_list.length + ' 条';
        Cheney_list.forEach(function (Cheney_itemData, Cheney_index) {
          Cheney_galleryGrid.appendChild(Cheney_createGalleryCard(Cheney_itemData, Cheney_index));
        });

        if (!Cheney_list.length) {
          Cheney_renderState('暂无图文数据，请先执行 backend/Cheney_database.md 中的 SQL', false);
        }
      })
      .catch(function (Cheney_error) {
        console.error('[图文列表] 加载失败：', Cheney_error);
        Cheney_respMeta.textContent = '加载失败 · ' + new Date().toLocaleTimeString('zh-CN');
        Cheney_totalBadge.textContent = '共 0 条';
        Cheney_renderState('加载失败：' + Cheney_error.message + '（请确认后端已启动，端口 8419）', true);
      })
      .finally(function () {
        Cheney_loading.style.display = 'none';
        Cheney_reloadBtn.disabled = false;
      });
  }

  Cheney_reloadBtn.addEventListener('click', Cheney_loadGallery);
  Cheney_loadGallery();
})();
