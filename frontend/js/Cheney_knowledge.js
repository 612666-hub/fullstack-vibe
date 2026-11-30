/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-29 | 大模型：Doubao（豆包）
 * 知识库管理页脚本：原生 JavaScript，无任何第三方库
 * 功能 2：文件上传解析 + 知识块检索 + RAG 问答
 */
(function () {
  'use strict';

  var Cheney_documentsUrl = '/api/kb/documents';
  var Cheney_uploadUrl = '/api/kb/upload';
  var Cheney_askUrl = '/api/kb/ask';
  var Cheney_busy = false;

  var Cheney_dom = {
    dropZone: document.getElementById('Cheney_dropZone'),
    fileInput: document.getElementById('Cheney_fileInput'),
    uploadStatus: document.getElementById('Cheney_uploadStatus'),
    docList: document.getElementById('Cheney_docList'),
    docCount: document.getElementById('Cheney_docCountText'),
    refresh: document.getElementById('Cheney_refreshDocs'),
    badge: document.getElementById('Cheney_kbBadge'),
    question: document.getElementById('Cheney_kbQuestion'),
    ask: document.getElementById('Cheney_askBtn'),
    askStatus: document.getElementById('Cheney_askStatus'),
    answer: document.getElementById('Cheney_answerBox'),
    refs: document.getElementById('Cheney_refList'),
    retrievalJson: document.getElementById('Cheney_retrievalJson'),
    reqJson: document.getElementById('Cheney_kbReqJson'),
    respJson: document.getElementById('Cheney_kbRespJson'),
    kpiDocs: document.getElementById('Cheney_kpiDocs'),
    kpiChunks: document.getElementById('Cheney_kpiChunks'),
    kpiScore: document.getElementById('Cheney_kpiScore'),
    kpiCost: document.getElementById('Cheney_kpiCost')
  };

  /**
   * 文件大小格式化
   */
  function Cheney_formatSize(Cheney_bytes) {
    if (!Cheney_bytes) {
      return '0 B';
    }
    if (Cheney_bytes < 1024) {
      return Cheney_bytes + ' B';
    }
    if (Cheney_bytes < 1024 * 1024) {
      return (Cheney_bytes / 1024).toFixed(1) + ' KB';
    }
    return (Cheney_bytes / 1024 / 1024).toFixed(1) + ' MB';
  }

  /**
   * 渲染文档列表
   */
  function Cheney_renderDocuments(Cheney_list) {
    Cheney_dom.docList.innerHTML = '';
    var Cheney_chunkTotal = 0;
    Cheney_list.forEach(function (Cheney_doc) {
      Cheney_chunkTotal += Number(Cheney_doc.chunkCount) || 0;

      var Cheney_row = document.createElement('div');
      Cheney_row.className = 'Cheney_docItem';

      var Cheney_icon = document.createElement('div');
      Cheney_icon.className = 'Cheney_docIcon';
      Cheney_icon.textContent = Cheney_doc.fileType || 'txt';

      var Cheney_info = document.createElement('div');
      Cheney_info.className = 'Cheney_docInfo';
      var Cheney_name = document.createElement('div');
      Cheney_name.className = 'Cheney_docName';
      Cheney_name.textContent = Cheney_doc.name;
      var Cheney_meta = document.createElement('div');
      Cheney_meta.className = 'Cheney_docMeta';
      Cheney_meta.textContent = Cheney_formatSize(Cheney_doc.fileSize) + ' · ' + Cheney_doc.charCount + ' 字 · ' + Cheney_doc.chunkCount + ' 块 · ' + Cheney_doc.createdAt;
      Cheney_info.appendChild(Cheney_name);
      Cheney_info.appendChild(Cheney_meta);

      var Cheney_del = document.createElement('button');
      Cheney_del.className = 'Cheney_docDel';
      Cheney_del.type = 'button';
      Cheney_del.textContent = '删除';
      Cheney_del.addEventListener('click', function () {
        Cheney_deleteDocument(Cheney_doc);
      });

      Cheney_row.appendChild(Cheney_icon);
      Cheney_row.appendChild(Cheney_info);
      Cheney_row.appendChild(Cheney_del);
      Cheney_dom.docList.appendChild(Cheney_row);
    });

    if (!Cheney_list.length) {
      var Cheney_empty = document.createElement('div');
      Cheney_empty.className = 'Cheney_metaText';
      Cheney_empty.textContent = '暂无知识库文件，先上传一个 TXT / MD / PDF 试试';
      Cheney_dom.docList.appendChild(Cheney_empty);
    }

    Cheney_dom.docCount.textContent = '文档 ' + Cheney_list.length + ' 个 · 知识块 ' + Cheney_chunkTotal + ' 个';
    Cheney_dom.kpiDocs.textContent = String(Cheney_list.length);
    Cheney_dom.kpiChunks.textContent = String(Cheney_chunkTotal);
    Cheney_dom.badge.textContent = '知识库：' + Cheney_list.length + ' 个文件 / ' + Cheney_chunkTotal + ' 个知识块';
  }

  /**
   * 加载文档列表
   */
  async function Cheney_loadDocuments() {
    try {
      var Cheney_resp = await fetch(Cheney_documentsUrl);
      var Cheney_json = await Cheney_resp.json();
      console.log('[知识库] 文档列表接口返回：', Cheney_json);
      if (Cheney_json.code !== 0) {
        Cheney_dom.uploadStatus.textContent = Cheney_json.msg || '文档列表加载失败';
        return;
      }
      Cheney_renderDocuments(Cheney_json.data.list || []);
    } catch (Cheney_err) {
      console.error('[知识库] 文档列表请求失败：', Cheney_err);
      Cheney_dom.uploadStatus.textContent = '无法连接后端，请确认 8419 端口已启动';
    }
  }

  /**
   * 上传文件
   */
  async function Cheney_uploadFile(Cheney_file) {
    if (!Cheney_file) {
      return;
    }
    var Cheney_ext = (Cheney_file.name.split('.').pop() || '').toLowerCase();
    if (['txt', 'md', 'pdf'].indexOf(Cheney_ext) < 0) {
      Cheney_dom.uploadStatus.textContent = '仅支持 .txt / .md / .pdf 文件';
      return;
    }
    if (Cheney_file.size > 10 * 1024 * 1024) {
      Cheney_dom.uploadStatus.textContent = '文件超过 10MB，请压缩后再上传';
      return;
    }

    var Cheney_form = new FormData();
    Cheney_form.append('file', Cheney_file);
    Cheney_dom.uploadStatus.textContent = '正在上传并解析：' + Cheney_file.name + ' …';
    Cheney_dom.dropZone.classList.remove('Cheney_drag');

    try {
      var Cheney_resp = await fetch(Cheney_uploadUrl, { method: 'POST', body: Cheney_form });
      var Cheney_json = await Cheney_resp.json();
      console.log('[知识库] 上传接口返回：', Cheney_json);
      if (Cheney_json.code !== 0) {
        Cheney_dom.uploadStatus.textContent = '上传失败：' + (Cheney_json.msg || '未知错误');
        return;
      }
      var Cheney_data = Cheney_json.data;
      Cheney_dom.uploadStatus.textContent = '解析成功：' + Cheney_data.name + '，' + Cheney_data.charCount + ' 字，切分 ' + Cheney_data.chunkCount + ' 个知识块';
      Cheney_dom.fileInput.value = '';
      await Cheney_loadDocuments();
    } catch (Cheney_err) {
      console.error('[知识库] 上传失败：', Cheney_err);
      Cheney_dom.uploadStatus.textContent = '上传失败：' + Cheney_err.message;
    }
  }

  /**
   * 删除文档
   */
  async function Cheney_deleteDocument(Cheney_doc) {
    if (!window.confirm('确定删除「' + Cheney_doc.name + '」及其全部知识块吗？')) {
      return;
    }
    try {
      var Cheney_resp = await fetch(Cheney_documentsUrl + '/' + Cheney_doc.documentId, { method: 'DELETE' });
      var Cheney_json = await Cheney_resp.json();
      console.log('[知识库] 删除接口返回：', Cheney_json);
      if (Cheney_json.code !== 0) {
        Cheney_dom.uploadStatus.textContent = '删除失败：' + (Cheney_json.msg || '未知错误');
        return;
      }
      Cheney_dom.uploadStatus.textContent = '已删除「' + Cheney_doc.name + '」，同时删除 ' + Cheney_json.data.deletedChunks + ' 个知识块';
      await Cheney_loadDocuments();
    } catch (Cheney_err) {
      console.error('[知识库] 删除失败：', Cheney_err);
    }
  }

  /**
   * 知识库问答
   */
  async function Cheney_askQuestion() {
    if (Cheney_busy) {
      return;
    }
    var Cheney_question = Cheney_dom.question.value.trim();
    if (!Cheney_question) {
      Cheney_dom.question.focus();
      return;
    }

    Cheney_busy = true;
    Cheney_dom.ask.disabled = true;
    Cheney_dom.ask.textContent = '检索中…';
    Cheney_dom.askStatus.textContent = '请求中';
    Cheney_dom.answer.style.display = 'none';
    Cheney_dom.refs.innerHTML = '';

    var Cheney_payload = { question: Cheney_question, topK: 3 };
    console.log('[知识库] 发送给后端的问题：', Cheney_payload);

    try {
      var Cheney_resp = await fetch(Cheney_askUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Cheney_payload)
      });
      var Cheney_json = await Cheney_resp.json();
      console.log('[知识库] 问答接口返回：', Cheney_json);

      if (Cheney_json.code !== 0) {
        Cheney_dom.askStatus.textContent = '问答失败';
        Cheney_dom.answer.style.display = 'block';
        Cheney_dom.answer.textContent = Cheney_json.msg || '知识库问答失败';
        if (Cheney_json.data && Cheney_json.data.request) {
          Cheney_dom.reqJson.textContent = JSON.stringify(Cheney_json.data.request, null, 2);
        }
        if (Cheney_json.data && Cheney_json.data.response) {
          Cheney_dom.respJson.textContent = JSON.stringify(Cheney_json.data.response, null, 2);
        }
        return;
      }

      var Cheney_data = Cheney_json.data;
      Cheney_dom.answer.style.display = 'block';
      Cheney_dom.answer.textContent = Cheney_data.answer || '（模型没有返回内容）';

      Cheney_dom.refs.innerHTML = '';
      var Cheney_refTitle = document.createElement('div');
      Cheney_refTitle.className = 'Cheney_label';
      Cheney_refTitle.textContent = '引用资料（' + Cheney_data.references.length + ' 条）';
      Cheney_dom.refs.appendChild(Cheney_refTitle);

      Cheney_data.references.forEach(function (Cheney_ref) {
        var Cheney_item = document.createElement('div');
        Cheney_item.className = 'Cheney_refItem';
        var Cheney_head = document.createElement('div');
        Cheney_head.className = 'Cheney_refHead';
        var Cheney_name = document.createElement('span');
        Cheney_name.textContent = '[' + Cheney_ref.index + '] ' + Cheney_ref.documentName + ' #' + Cheney_ref.chunkIndex;
        var Cheney_score = document.createElement('span');
        Cheney_score.className = 'Cheney_pill Cheney_pillOk';
        Cheney_score.textContent = '匹配度 ' + Cheney_ref.score;
        Cheney_head.appendChild(Cheney_name);
        Cheney_head.appendChild(Cheney_score);
        var Cheney_text = document.createElement('div');
        Cheney_text.className = 'Cheney_refText';
        Cheney_text.textContent = Cheney_ref.excerpt + '…';
        Cheney_item.appendChild(Cheney_head);
        Cheney_item.appendChild(Cheney_text);
        Cheney_dom.refs.appendChild(Cheney_item);
      });

      Cheney_dom.retrievalJson.textContent = JSON.stringify({
        question: Cheney_data.question,
        knowledgeBase: Cheney_data.knowledgeBase,
        references: Cheney_data.references.map(function (Cheney_ref) {
          return {
            index: Cheney_ref.index,
            documentName: Cheney_ref.documentName,
            chunkIndex: Cheney_ref.chunkIndex,
            score: Cheney_ref.score
          };
        })
      }, null, 2);
      Cheney_dom.reqJson.textContent = JSON.stringify(Cheney_data.request, null, 2);
      Cheney_dom.respJson.textContent = JSON.stringify(Cheney_data.response, null, 2);
      Cheney_dom.kpiScore.textContent = Cheney_data.references.length ? String(Cheney_data.references[0].score) : '--';
      Cheney_dom.kpiCost.textContent = (Cheney_data.elapsed || 0) + ' ms';
      Cheney_dom.askStatus.textContent = '就绪';
    } catch (Cheney_err) {
      console.error('[知识库] 问答请求失败：', Cheney_err);
      Cheney_dom.answer.style.display = 'block';
      Cheney_dom.answer.textContent = '请求失败：' + Cheney_err.message + '（请确认后端已在 8419 端口启动）';
      Cheney_dom.askStatus.textContent = '请求失败';
    } finally {
      Cheney_busy = false;
      Cheney_dom.ask.disabled = false;
      Cheney_dom.ask.textContent = '检索并回答';
    }
  }

  // 上传交互
  Cheney_dom.dropZone.addEventListener('click', function () {
    Cheney_dom.fileInput.click();
  });
  Cheney_dom.fileInput.addEventListener('change', function () {
    Cheney_uploadFile(Cheney_dom.fileInput.files[0]);
  });
  Cheney_dom.dropZone.addEventListener('dragover', function (Cheney_event) {
    Cheney_event.preventDefault();
    Cheney_dom.dropZone.classList.add('Cheney_drag');
  });
  Cheney_dom.dropZone.addEventListener('dragleave', function () {
    Cheney_dom.dropZone.classList.remove('Cheney_drag');
  });
  Cheney_dom.dropZone.addEventListener('drop', function (Cheney_event) {
    Cheney_event.preventDefault();
    Cheney_dom.dropZone.classList.remove('Cheney_drag');
    if (Cheney_event.dataTransfer && Cheney_event.dataTransfer.files.length) {
      Cheney_uploadFile(Cheney_event.dataTransfer.files[0]);
    }
  });

  Cheney_dom.refresh.addEventListener('click', Cheney_loadDocuments);
  Cheney_dom.ask.addEventListener('click', Cheney_askQuestion);
  Cheney_dom.question.addEventListener('keydown', function (Cheney_event) {
    if (Cheney_event.key === 'Enter' && (Cheney_event.ctrlKey || Cheney_event.metaKey)) {
      Cheney_event.preventDefault();
      Cheney_askQuestion();
    }
  });
  document.querySelectorAll('.Cheney_chip').forEach(function (Cheney_chip) {
    Cheney_chip.addEventListener('click', function () {
      Cheney_dom.question.value = Cheney_chip.textContent.trim();
      Cheney_dom.question.focus();
    });
  });

  Cheney_loadDocuments();
  console.log('[知识库] 页面已就绪，接口：' + Cheney_documentsUrl + ' / ' + Cheney_uploadUrl + ' / ' + Cheney_askUrl);
})();
