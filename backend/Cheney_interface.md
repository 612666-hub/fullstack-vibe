# Cheney_interface.md · 接口变更记录

- 姓名：李浩宇 ｜ 学号：24001010419 ｜ 时间：2026-11-23 ｜ 大模型：Doubao（豆包）
- 服务地址：`http://localhost:8419` ｜ 统一前缀：`/api/` ｜ 统一响应：`{ "code": 0, "msg": "提示信息", "data": {...} }`
- 后端支持所有跨域访问（CORS 全放行）；接口返回数据与错误同时打印到后端控制台与浏览器控制台。

---

## 1. 健康检查

- **接口路径**：`/api/health`
- **HTTP 方法**：`GET`
- **请求参数**：无
- **响应格式**：

```json
{
  "code": 0,
  "msg": "服务运行正常",
  "data": {
    "service": "Cheney Fullstack Vibe Backend",
    "author": "李浩宇",
    "studentId": "24001010419",
    "port": 8419,
    "time": "2026/11/23 10:32:18"
  }
}
```

- **修改时间**：2026-11-23 10:25

---

## 2. 数据库连接测试

- **接口路径**：`/api/database/test`
- **HTTP 方法**：`POST`
- **请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| user | string | 否 | root | MySQL 用户名 |
| password | string | 否 | root | MySQL 密码 |
| host | string | 否 | 127.0.0.1 | 数据库主机 |
| port | number | 否 | 3306 | 数据库端口 |
| database | string | 否 | cheney_fullstack | 数据库名，留空则只测服务连接 |

- **请求示例**：

```json
{
  "user": "root",
  "password": "root",
  "host": "127.0.0.1",
  "port": 3306,
  "database": "cheney_fullstack"
}
```

- **响应格式（成功）**：

```json
{
  "code": 0,
  "msg": "数据库连接成功（MySQL 8.0.30）",
  "data": {
    "version": "8.0.30",
    "database": "cheney_fullstack",
    "host": "127.0.0.1",
    "port": 3306,
    "tableCount": 2
  }
}
```

- **响应格式（失败）**（HTTP 200，业务 code 非 0）：

```json
{
  "code": 4002,
  "msg": "数据库连接失败：用户名或密码错误（Access denied for user 'root'@'localhost' (using password: YES)）",
  "data": {
    "errCode": "ER_ACCESS_DENIED_ERROR",
    "errno": 1045,
    "host": "127.0.0.1",
    "port": 3306,
    "user": "root",
    "database": "cheney_fullstack"
  }
}
```

- **修改时间**：2026-11-23 10:28

---

## 3. 科技新闻列表

- **接口路径**：`/api/news`
- **HTTP 方法**：`GET`
- **请求参数**：无（按 `Cheney_publish_time` 倒序返回全部）
- **响应格式**：

```json
{
  "code": 0,
  "msg": "获取科技新闻列表成功",
  "data": {
    "total": 8,
    "list": [
      {
        "Cheney_id": 1,
        "Cheney_title": "国产端侧大模型推理框架发布，手机端 7B 模型延迟降至 90ms",
        "Cheney_summary": "新框架通过权重量化与算子融合，把 70 亿参数模型搬进手机，首字延迟压缩到 90 毫秒。",
        "Cheney_content": "该框架针对移动端 NPU 重新设计了注意力算子……",
        "Cheney_source": "星云科技观察",
        "Cheney_publish_time": "2026-11-20 09:30:00",
        "Cheney_image_url": "/images/Cheney_news_01.svg",
        "Cheney_view_count": 1286
      }
    ]
  }
}
```

- **修改时间**：2026-11-23 10:30

---

## 4. 科技新闻详情

- **接口路径**：`/api/news/:id`
- **HTTP 方法**：`GET`
- **请求参数**（路径参数）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
| --- | --- | --- | --- | --- |
| id | number | 是 | 1 | 新闻主键 Cheney_id，必须为正整数 |

- **请求示例**：`GET http://localhost:8419/api/news/1`
- **响应格式**：

```json
{
  "code": 0,
  "msg": "获取新闻详情成功",
  "data": {
    "Cheney_id": 1,
    "Cheney_title": "国产端侧大模型推理框架发布，手机端 7B 模型延迟降至 90ms",
    "Cheney_summary": "新框架通过权重量化与算子融合，把 70 亿参数模型搬进手机，首字延迟压缩到 90 毫秒。",
    "Cheney_content": "该框架针对移动端 NPU 重新设计了注意力算子……",
    "Cheney_source": "星云科技观察",
    "Cheney_publish_time": "2026-11-20 09:30:00",
    "Cheney_image_url": "/images/Cheney_news_01.svg",
    "Cheney_view_count": 1286
  }
}
```

- **异常响应**：ID 非正整数返回 `4001`；记录不存在返回 `4004`。
- **修改时间**：2026-11-23 10:30

---

## 5. 图文列表

- **接口路径**：`/api/gallery`
- **HTTP 方法**：`GET`
- **请求参数**：无（按 `Cheney_create_time` 倒序返回全部）
- **响应格式**：

```json
{
  "code": 0,
  "msg": "获取图文列表成功",
  "data": {
    "total": 8,
    "list": [
      {
        "Cheney_id": 1,
        "Cheney_title": "星海湾的夜色",
        "Cheney_intro": "跨海大桥的灯带沿海面铺开，晚风把城市的喧嚣吹得很远。",
        "Cheney_image_url": "/images/Cheney_gallery_01.svg",
        "Cheney_category": "城市",
        "Cheney_author": "李浩宇",
        "Cheney_create_time": "2026-11-20 21:30:00"
      }
    ]
  }
}
```

- **修改时间**：2026-11-23 10:32

---

## 6. 图文详情

- **接口路径**：`/api/gallery/:id`
- **HTTP 方法**：`GET`
- **请求参数**（路径参数）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
| --- | --- | --- | --- | --- |
| id | number | 是 | 1 | 图文主键 Cheney_id，必须为正整数 |

- **请求示例**：`GET http://localhost:8419/api/gallery/1`
- **响应格式**：

```json
{
  "code": 0,
  "msg": "获取图文详情成功",
  "data": {
    "Cheney_id": 1,
    "Cheney_title": "星海湾的夜色",
    "Cheney_intro": "跨海大桥的灯带沿海面铺开，晚风把城市的喧嚣吹得很远。",
    "Cheney_image_url": "/images/Cheney_gallery_01.svg",
    "Cheney_category": "城市",
    "Cheney_author": "李浩宇",
    "Cheney_create_time": "2026-11-20 21:30:00"
  }
}
```

- **异常响应**：ID 非正整数返回 `4001`；记录不存在返回 `4004`。
- **修改时间**：2026-11-23 10:32

---

## 7. 接口错误码约定

| code | 含义 |
| --- | --- |
| 0 | 成功 |
| 4001 | 参数校验失败 |
| 4002 | 数据库连接失败 |
| 4004 | 记录不存在 |
| 404 | 接口不存在 |
| 5001 | 科技新闻查询异常 |
| 5002 | 图文查询异常 |
| 500 | 服务器内部错误 |

---

## 7. AI 聊天

- **接口路径**：`/api/chat`
- **HTTP 方法**：`POST`
- **请求参数**（请求体 JSON）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
| --- | --- | --- | --- | --- |
| messages | array | 是 | 见下方请求示例 | 消息数组，元素为 `{role, content}`；role 取 system / user / assistant |
| message | string | 否 | `你好，请介绍一下你自己` | 兼容写法：只传一条用户消息时，自动补上默认 system 提示词 |
| systemPrompt | string | 否 | `你是一个有用的助手` | 与 message 搭配使用时的系统提示词 |
| model | string | 否 | `deepseek-ai/DeepSeek-V4-Flash` | 默认取 .env 的 SILICONFLOW_MODEL |
| temperature | number | 否 | `0.7` | 取值 0–1.5，默认 0.7 |
| maxTokens | number | 否 | `1024` | 最大输出 token，默认 1024 |

- **请求示例**：

```json
{
  "messages": [
    { "role": "system", "content": "你是一个有用的助手" },
    { "role": "user", "content": "你好，请介绍一下你自己" }
  ],
  "temperature": 0.7
}
```

- **响应格式**：

```json
{
  "code": 0,
  "msg": "AI 回复成功",
  "data": {
    "content": "你好！我是……",
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "usage": { "prompt_tokens": 13, "completion_tokens": 210, "total_tokens": 223 },
    "request": { "model": "deepseek-ai/DeepSeek-V4-Flash", "messages": ["..."], "stream": false, "temperature": 0.7, "max_tokens": 1024 },
    "response": { "id": "chatcmpl-xxx", "object": "chat.completion", "choices": ["..."], "usage": { "...": "..." } }
  }
}
```

- **说明**：`data.request` 为实际发送给大模型的请求体，`data.response` 为大模型返回的完整 JSON，
  两者同时在后端控制台打印，页面右侧面板与浏览器控制台同步展示。
- **错误码**：4001 消息为空 ｜ 4002 大模型接口返回错误（含 HTTP 状态与原因）｜ 4003 网络异常或超时 ｜ 5001 后端未配置 API Key
- **修改时间**：2026-11-23 14:50

---

## 8. AI 聊天（多轮 + 历史落库 + 上下文压缩）· 2026-11-29 修改

- **接口路径**：`/api/chat`
- **HTTP 方法**：`POST`
- **请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
| --- | --- | --- | --- | --- |
| sessionId | string | 否 | `demo-session-001` | 会话标识；不传则后端生成 UUID 并返回 |
| message | string | 是 | `企业版和专业版有什么区别？` | 本轮用户消息 |
| systemPrompt | string | 否 | `你是一个有用的助手` | 系统提示词，默认取 .env |
| temperature | number | 否 | `0.7` | 温度 0–1.5 |
| maxTokens | number | 否 | `1024` | 最大输出 token |
| messages | array | 否 | `[{role,content}]` | 兼容旧调用，只取最后一条 user 作为本轮输入 |

- **请求示例**：

```json
{ "sessionId": "demo-session-001", "message": "帮我总结一下刚才的内容", "temperature": 0.7 }
```

- **响应格式**：

```json
{
  "code": 0,
  "msg": "AI 回复成功",
  "data": {
    "sessionId": "demo-session-001",
    "content": "我们刚才讨论了……",
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "usage": { "prompt_tokens": 293, "completion_tokens": 245, "total_tokens": 538 },
    "elapsed": 7010,
    "request": { "model": "...", "messages": ["..."], "temperature": 0.7, "max_tokens": 1024 },
    "response": { "id": "chatcmpl-xxx", "choices": ["..."], "usage": { "...": "..." } },
    "compression": { "triggered": true, "summary": "早期对话摘要……", "compressedCount": 7, "error": null },
    "session": { "sessionId": "demo-session-001", "title": "…", "summary": "…", "compressedCount": 7, "messageCount": 16 }
  }
}
```

- **说明**：用户与助手消息自动写入 `Cheney_chat_message`；当未压缩消息超过 12 条或累计超过 4000 字时，先把较早对话压缩成摘要写入 `Cheney_chat_session.Cheney_summary`，本轮只带最近 8 条原文。
- **错误码**：4001 消息为空 ｜ 4002 调用大模型失败 ｜ 5001 未配置 API Key ｜ 5002 服务端异常
- **修改时间**：2026-11-29 15:20

---

## 9. 聊天会话列表 · 2026-11-29

- **接口路径**：`/api/chat/sessions`
- **HTTP 方法**：`GET`
- **请求参数**：无
- **响应格式**：

```json
{
  "code": 0,
  "msg": "获取会话列表成功",
  "data": {
    "total": 4,
    "list": [
      { "sessionId": "demo-session-003", "title": "数据库连接失败的排查思路", "summary": "…", "compressedCount": 2, "messageCount": 4, "createdAt": "2026-11-28 10:20:00", "updatedAt": "2026-11-28 10:31:00" }
    ]
  }
}
```

- **修改时间**：2026-11-29 15:20

---

## 10. 会话历史消息 · 2026-11-29

- **接口路径**：`/api/chat/sessions/:sessionId/messages`
- **HTTP 方法**：`GET`
- **请求参数**：路径参数 `sessionId`，示例 `/api/chat/sessions/demo-session-003/messages`
- **响应格式**：

```json
{
  "code": 0,
  "msg": "获取历史消息成功",
  "data": {
    "session": { "sessionId": "demo-session-003", "title": "…", "summary": "…", "compressedCount": 2, "messageCount": 4 },
    "total": 4,
    "list": [
      { "id": 9, "role": "user", "content": "数据库连接一直失败，可能是什么原因？", "compressed": true, "createdAt": "2026-11-28 10:20:00" }
    ]
  }
}
```

- **错误码**：4003 会话标识为空 ｜ 4004 会话不存在 ｜ 5002 服务端异常
- **修改时间**：2026-11-29 15:20

---

## 11. 删除会话 · 2026-11-29

- **接口路径**：`/api/chat/sessions/:sessionId`
- **HTTP 方法**：`DELETE`
- **请求参数**：路径参数 `sessionId`
- **响应格式**：

```json
{ "code": 0, "msg": "删除会话成功", "data": { "sessionId": "demo-session-001", "deletedMessages": 2 } }
```

- **修改时间**：2026-11-29 15:20

---

## 12. 知识库文件上传（RAG）· 2026-11-29

- **接口路径**：`/api/kb/upload`
- **HTTP 方法**：`POST`
- **请求参数**：`multipart/form-data`，字段名 `file`，支持 `.txt` / `.md` / `.pdf`，单文件 ≤ 10MB

```bash
curl -X POST http://localhost:8419/api/kb/upload -F "file=@星云科技_产品服务总览.txt"
```

- **响应格式**：

```json
{
  "code": 0,
  "msg": "知识库文件上传并解析成功",
  "data": {
    "documentId": 9,
    "name": "星云科技_产品服务总览.txt",
    "fileType": "txt",
    "fileSize": 1024,
    "charCount": 268,
    "chunkCount": 1,
    "preview": "星云科技面向高校、中小企业……"
  }
}
```

- **说明**：TXT/MD 按 UTF-8 解析，PDF 使用 pdf-parse 提取文字层；正文清洗后按约 480 字切块，每块自动提取关键词。
- **错误码**：4005 文件类型/大小不合法 ｜ 4006 解析后内容为空 ｜ 5003 解析失败
- **修改时间**：2026-11-29 15:20

---

## 13. 知识库文档列表 · 2026-11-29

- **接口路径**：`/api/kb/documents`
- **HTTP 方法**：`GET`
- **响应格式**：

```json
{
  "code": 0,
  "msg": "获取知识库文档列表成功",
  "data": {
    "total": 8,
    "list": [
      { "documentId": 1, "name": "星云科技_产品服务总览.txt", "fileType": "txt", "fileSize": 1024, "charCount": 268, "chunkCount": 1, "status": "ready", "createdAt": "2026-11-25 09:00:00" }
    ]
  }
}
```

- **修改时间**：2026-11-29 15:20

---

## 14. 删除知识库文档 · 2026-11-29

- **接口路径**：`/api/kb/documents/:id`
- **HTTP 方法**：`DELETE`
- **请求参数**：路径参数 `id`（文档主键）
- **响应格式**：

```json
{ "code": 0, "msg": "删除知识库文档成功", "data": { "documentId": 9, "deletedChunks": 1 } }
```

- **错误码**：4001 ID 非法 ｜ 4004 文档不存在 ｜ 5003 服务端异常
- **修改时间**：2026-11-29 15:20

---

## 15. 知识库问答（RAG）· 2026-11-29

- **接口路径**：`/api/kb/ask`
- **HTTP 方法**：`POST`
- **请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
| --- | --- | --- | --- | --- |
| question | string | 是 | `售后退款政策是什么？` | 用户问题 |
| topK | number | 否 | `3` | 召回知识块数量，1–6 |

- **请求示例**：

```json
{ "question": "企业版和专业版有什么区别？售后退款怎么算？", "topK": 3 }
```

- **响应格式**：

```json
{
  "code": 0,
  "msg": "知识库问答成功",
  "data": {
    "question": "企业版和专业版有什么区别？售后退款怎么算？",
    "answer": "根据【参考资料】…… [1][2][3]",
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "usage": { "prompt_tokens": 374, "completion_tokens": 541, "total_tokens": 915 },
    "elapsed": 8893,
    "references": [
      { "index": 1, "documentId": 6, "documentName": "星云科技_企业版定价与套餐说明.txt", "chunkIndex": 0, "score": 1, "excerpt": "企业版定价：…", "content": "…" }
    ],
    "knowledgeBase": { "documents": 8, "chunks": 8 },
    "request": { "model": "...", "messages": ["..."] },
    "response": { "id": "chatcmpl-xxx", "choices": ["..."] }
  }
}
```

- **说明**：本地检索采用中文二元组 + 英文词匹配打分，命中知识块作为【参考资料】交给大模型，并要求模型只依据资料回答。
- **错误码**：4001 问题为空 ｜ 4002 调用大模型失败 ｜ 4003 知识库为空 ｜ 5003 服务端异常
- **修改时间**：2026-11-29 15:20

---

## 16. 结构化抽取 JSON 结构（Harness Engineering）· 2026-11-29

- **接口路径**：`/api/harness/schema`
- **HTTP 方法**：`GET`
- **请求参数**：无
- **响应格式**：

```json
{
  "code": 0,
  "msg": "获取结构化抽取 JSON 结构成功",
  "data": {
    "schema": { "type": "object", "required": ["sentiment", "sentiment_score", "confidence", "summary", "aspects", "entities", "keywords", "risk_flags", "needs_human_review"], "properties": { "...": "..." } },
    "example": { "sentiment": "positive", "sentiment_score": 0.72, "confidence": 0.88, "summary": "…", "aspects": [], "entities": {}, "keywords": [], "risk_flags": [], "needs_human_review": false },
    "rules": ["sentiment 只能是 positive / neutral / negative", "…"]
  }
}
```

- **修改时间**：2026-11-29 15:20

---

## 17. 商业评论结构化抽取 · 2026-11-29

- **接口路径**：`/api/harness/analyze`
- **HTTP 方法**：`POST`
- **请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
| --- | --- | --- | --- | --- |
| text | string | 是 | `耳机降噪很好，但充电盒偏大` | 商业评论文本，≤ 4000 字 |

- **响应格式**：

```json
{
  "code": 0,
  "msg": "结构化抽取成功",
  "data": {
    "schema": { "...": "..." },
    "parsed": {
      "sentiment": "positive",
      "sentiment_score": 0.6,
      "confidence": 0.85,
      "summary": "耳机降噪与续航获好评，但充电盒携带不便且客服响应慢。",
      "aspects": [{ "aspect": "降噪", "sentiment": "positive", "evidence": "地铁里几乎听不到报站声" }],
      "entities": { "brands": [], "products": [], "features": ["降噪"], "persons": [], "locations": ["地铁"] },
      "keywords": ["降噪", "续航"],
      "risk_flags": [],
      "needs_human_review": false
    },
    "issues": [],
    "validation": { "ok": true, "errorCount": 0, "fixedCount": 0 },
    "raw": "{\"sentiment\":\"positive\",...}",
    "retried": false,
    "elapsed": 6840,
    "usage": { "total_tokens": 1168 },
    "request": { "model": "...", "messages": ["..."] },
    "response": { "id": "chatcmpl-xxx", "choices": ["..."] }
  }
}
```

- **说明**：先由后端常量设计 JSON 结构，再写入提示词；解析时兼容代码块与说明文字，字段非法会自动归一化并记录到 `issues`；首次无法解析时用严格提示词重试一次（`retried=true`）。
- **错误码**：4001 评论为空 ｜ 4002 文本过长或调用失败 ｜ 4003 两次均无法解析 JSON
- **修改时间**：2026-11-29 15:20

---

## 18. 科技新闻智能摘要（自选题）· 2026-11-29

- **接口路径**：`/api/news-ai/summarize`
- **HTTP 方法**：`POST`
- **请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
| --- | --- | --- | --- | --- |
| newsId | number | 否 | `1` | 读取 Cheney_news 中的新闻 |
| title | string | 否 | `国产端侧大模型…` | 不传 newsId 时与 content 搭配使用 |
| content | string | 否 | `该框架针对移动端 NPU…` | 新闻正文 |
| source | string | 否 | `手动输入` | 来源 |

- **请求示例**：

```json
{ "newsId": 1 }
```

- **响应格式**：

```json
{
  "code": 0,
  "msg": "新闻智能摘要生成成功",
  "data": {
    "news": { "id": 1, "title": "国产端侧大模型推理框架发布，手机端 7B 模型延迟降至 90ms", "source": "星云科技观察", "publishTime": "2026-11-20 09:30:00" },
    "parsed": {
      "summary": "国产端侧大模型推理框架发布，实现 7B 模型本地推理，首字延迟 90ms。",
      "key_points": ["针对移动端 NPU 重新设计注意力算子", "采用 4bit 量化与动态 KV 缓存"],
      "keywords": ["端侧大模型", "NPU", "4bit 量化"],
      "entities": { "companies": [], "products": [], "technologies": ["NPU"], "locations": [] },
      "category": "技术",
      "sentiment": "positive",
      "reading_time_min": 1,
      "target_audience": "移动端开发者与 AI 框架工程师"
    },
    "issues": [],
    "raw": "{\"summary\":\"...\"}",
    "schema": { "...": "..." },
    "elapsed": 15320,
    "usage": { "total_tokens": 851 },
    "request": { "model": "...", "messages": ["..."] },
    "response": { "id": "chatcmpl-xxx", "choices": ["..."] }
  }
}
```

- **说明**：自选题业务场景=编辑生成新闻卡片摘要；功能边界=只做阅读辅助与结构化，不判断真伪、不补充原文外事实；交互流程=选择新闻 → 生成 → 校验 → 展示。
- **错误码**：4001 参数缺失 ｜ 4002 调用失败 ｜ 4003 无法解析 JSON ｜ 4004 新闻不存在 ｜ 5004 服务端异常
- **修改时间**：2026-11-29 15:20