/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 数据库连接测试页脚本：调用 POST /api/database/test，成功/失败均给出提示
 * 服务器返回的数据与错误信息同时输出到浏览器控制台
 */
(function () {
  'use strict';

  var Cheney_dbForm = document.getElementById('Cheney_dbForm');
  var Cheney_submitBtn = document.getElementById('Cheney_submitBtn');
  var Cheney_resetBtn = document.getElementById('Cheney_resetBtn');
  var Cheney_resultBox = document.getElementById('Cheney_resultBox');
  var Cheney_resultTitle = document.getElementById('Cheney_resultTitle');
  var Cheney_resultList = document.getElementById('Cheney_resultList');
  var Cheney_jsonOutput = document.getElementById('Cheney_jsonOutput');
  var Cheney_respTime = document.getElementById('Cheney_respTime');
  var Cheney_formTip = document.getElementById('Cheney_formTip');

  var Cheney_defaults = {
    user: 'root',
    password: 'root',
    host: '127.0.0.1',
    port: '3306',
    database: 'cheney_fullstack'
  };

  /**
   * 渲染结果提示
   * @param {boolean} Cheney_isOk 是否成功
   * @param {string} Cheney_title 标题
   * @param {Array<string>} Cheney_lines 明细
   */
  function Cheney_renderResult(Cheney_isOk, Cheney_title, Cheney_lines) {
    Cheney_resultBox.classList.add('Cheney_show');
    Cheney_resultBox.classList.toggle('Cheney_ok', Cheney_isOk);
    Cheney_resultBox.classList.toggle('Cheney_err', !Cheney_isOk);
    Cheney_resultTitle.textContent = (Cheney_isOk ? '✔ ' : '✖ ') + Cheney_title;
    Cheney_resultList.innerHTML = '';
    Cheney_lines.forEach(function (Cheney_line) {
      var Cheney_li = document.createElement('li');
      Cheney_li.textContent = Cheney_line;
      Cheney_resultList.appendChild(Cheney_li);
    });
  }

  /**
   * 输出 JSON
   */
  function Cheney_showJson(Cheney_obj) {
    Cheney_jsonOutput.textContent = JSON.stringify(Cheney_obj, null, 2);
    Cheney_respTime.textContent = '响应时间：' + new Date().toLocaleTimeString('zh-CN');
  }

  /**
   * 提交表单测试连接
   */
  Cheney_dbForm.addEventListener('submit', function (Cheney_event) {
    Cheney_event.preventDefault();

    var Cheney_payload = {
      user: document.getElementById('Cheney_user').value.trim(),
      password: document.getElementById('Cheney_password').value,
      host: document.getElementById('Cheney_host').value.trim(),
      port: Number(document.getElementById('Cheney_port').value),
      database: document.getElementById('Cheney_database').value.trim()
    };

    if (!Cheney_payload.user) {
      Cheney_formTip.textContent = '用户名不能为空';
      return;
    }

    Cheney_submitBtn.disabled = true;
    Cheney_submitBtn.textContent = '连接中…';
    Cheney_formTip.textContent = '';
    Cheney_resultBox.classList.remove('Cheney_show');

    console.log('[数据库测试] 发起请求：', Cheney_payload);

    fetch('/api/database/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Cheney_payload)
    })
      .then(function (Cheney_response) {
        return Cheney_response.json().then(function (Cheney_data) {
          return { status: Cheney_response.status, body: Cheney_data };
        });
      })
      .then(function (Cheney_result) {
        var Cheney_body = Cheney_result.body || {};
        Cheney_showJson(Cheney_body);

        if (Cheney_body.code === 0) {
          console.log('[数据库测试] 连接成功：', Cheney_body.data);
          Cheney_renderResult(true, Cheney_body.msg, [
            'MySQL 版本：' + Cheney_body.data.version,
            '主机：' + Cheney_body.data.host + ':' + Cheney_body.data.port,
            '当前数据库：' + (Cheney_body.data.database || '（未指定）'),
            '库内数据表数量：' + Cheney_body.data.tableCount + ' 张'
          ]);
        } else {
          console.error('[数据库测试] 连接失败：', Cheney_body.msg, Cheney_body.data);
          var Cheney_errLines = [
            '错误信息：' + (Cheney_body.msg || '未知错误'),
            '目标主机：' + (Cheney_body.data && Cheney_body.data.host ? Cheney_body.data.host : Cheney_payload.host) +
              ':' + (Cheney_body.data && Cheney_body.data.port ? Cheney_body.data.port : Cheney_payload.port),
            '错误码：' + (Cheney_body.data && Cheney_body.data.errCode ? Cheney_body.data.errCode : 'UNKNOWN')
          ];
          if (!Cheney_payload.password) {
            Cheney_errLines.push('提示：密码为空，请确认 MySQL 账号是否设置了密码。');
          }
          Cheney_renderResult(false, '数据库连接失败', Cheney_errLines);
        }
      })
      .catch(function (Cheney_error) {
        console.error('[数据库测试] 请求异常：', Cheney_error);
        Cheney_showJson({ code: -1, msg: '请求接口失败：' + Cheney_error.message, data: null });
        Cheney_renderResult(false, '请求失败', [
          '无法访问后端接口 /api/database/test',
          '请确认后端已启动（端口 8419）',
          '错误详情：' + Cheney_error.message
        ]);
      })
      .finally(function () {
        Cheney_submitBtn.disabled = false;
        Cheney_submitBtn.textContent = '连接数据库';
      });
  });

  /**
   * 恢复默认值
   */
  Cheney_resetBtn.addEventListener('click', function () {
    Object.keys(Cheney_defaults).forEach(function (Cheney_key) {
      var Cheney_el = document.getElementById('Cheney_' + Cheney_key);
      if (Cheney_el) {
        Cheney_el.value = Cheney_defaults[Cheney_key];
      }
    });
    Cheney_formTip.textContent = '已恢复默认配置（root / root）';
    Cheney_resultBox.classList.remove('Cheney_show');
    Cheney_jsonOutput.textContent = '// 点击「连接数据库」后，此处显示接口返回的 JSON';
    Cheney_respTime.textContent = '尚未请求';
  });

  console.log('[数据库测试页] 已加载，等待用户测试连接…');
})();
