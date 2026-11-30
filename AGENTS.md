<!-- 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包） -->

# AGENTS.md · 全栈项目开发规则

## 项目结构与技术栈
- 前端：frontend/ 目录
  - 原生 HTML、CSS、JavaScript，禁止使用任何第三方库、框架、CDN 链接
  - 目录结构：frontend/ 下建 css/、js/、fonts/、images/ 子目录；
    fonts/ 存放 iconfont 图标文件（如果有）
- 后端：backend/ 目录，Node.js + Express，RESTful+MVC 风格，
  所有接口以 /api/ 为前缀，端口固定为 8419，
  并以 express.static 托管 frontend/ 目录
  后端支持所有跨域访问。
- 后端依赖安装：优先 cnpm i 包名；失败或超时则使用 npm i 包名
- 数据库：MySQL：
  - 数据库凭据写入 backend/.env（变量名：DB_USER、DB_PASSWORD、DB_HOST、DB_PORT、DB_NAME），
    不得出现在代码或 AGENTS.md 中；.env 同时加入 .gitignore
- 根据后端的要求自行建立和修改数据库表，每张表建立后，插入至少 8 条有真实业务意义的测试数据

## 命名与注释
- CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）
  一律以 Cheney_ 开头
- 每个文件头部包含注释块：
  姓名：李浩宇 | 学号：24001010419 | 时间：yyyy-mm-dd | 大模型：Doubao

## 记录文件（一律追加写入，禁止覆盖已有内容）
- Cheney_prompt.md（项目根目录）：每次向 AI 发出开发指令后，
  追加记录：时间 | 提示词全文 | 大模型名称
- backend/Cheney_interface.md：每次创建或修改接口后，追加：
  接口路径 | HTTP 方法 | 请求参数（含示例）|
  响应格式（含 JSON 示例）| 修改时间
- backend/Cheney_database.md：每次建表、改表或插入数据后，
  按执行顺序追加对应 SQL 语句（含测试数据的 INSERT），
  要求仅凭此文件即可在新机器上完整重建数据库
- 统一 JSON 响应格式：{ "code": 0, "msg": "提示信息", "data": {...} }，
  code=0 表示成功，非 0 表示失败

## 前端约定
- 服务器返回的数据和错误信息输出到浏览器控制台（console.log / console.error）；
- 新建 HTML 页面后，在 frontend/index.html 中追加超链接入口；
  文件名包含 detail 的页面除外

## AI 聊天（步骤 7 · 硅基流动 SiliconFlow）
- 大模型接入统一走后端代理：前端只请求本站 `POST /api/chat`，API Key 不得出现在前端代码中
- 凭据写入 backend/.env（变量名：SILICONFLOW_API_KEY、SILICONFLOW_BASE_URL、SILICONFLOW_MODEL、
  SILICONFLOW_SYSTEM_PROMPT、SILICONFLOW_TIMEOUT），且不得写入代码或本文件
- 接口地址：https://api.siliconflow.cn/v1/chat/completions，默认模型 deepseek-ai/DeepSeek-V4-Flash
- 每次调用必须输出「发送给大模型的数据」与「从大模型接收到的数据」：后端控制台完整打印 JSON，
  页面右侧面板与浏览器控制台同步展示同一份数据