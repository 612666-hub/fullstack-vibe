# 星云科技 · 全栈信息门户

- **学号**：24001010419
- **姓名**：李浩宇

## 项目简介

本项目是「基于 Vibe Coding 的全栈项目开发步骤」的完整落地实现，项目类别为**自选**。
前端使用原生 HTML / CSS / JavaScript（零第三方库、零框架、零 CDN），后端使用 Node.js + Express
（RESTful + MVC 风格），数据库使用 MySQL，前后端通过统一 JSON 格式接口通信。

## 技术栈

| 层次 | 技术 |
| --- | --- |
| 前端 | 原生 HTML5 / CSS3 / JavaScript（ES6+），Canvas 粒子背景动画 |
| 后端 | Node.js + Express 4，RESTful + MVC，端口固定 8419 |
| 数据库 | MySQL 8.0（utf8mb4） |
| 接口 | 统一前缀 `/api/`，统一响应 `{ code, msg, data }` |
| 版本控制 | Git |

## 目录结构

```
fullstack-vibe/
├── AGENTS.md                  # 项目开发规则（项目"宪法"）
├── readme.md                  # 项目说明
├── Cheney_prompt.md           # 提示词与开发记录（追加写入）
├── .gitignore                 # 排除 node_modules、.env
├── start.bat                  # 一键启动后端并打开首页
├── backend/                   # 后端（Node + Express，MVC）
│   ├── app.js                 # 应用入口
│   ├── .env                   # 数据库凭据（不入库）
│   ├── package.json
│   ├── Cheney_interface.md    # 接口记录（追加写入）
│   ├── Cheney_database.md     # 数据库 SQL 记录（追加写入）
│   ├── config/Cheney_db.js    # 数据库连接池
│   ├── models/                # 数据模型
│   ├── controllers/           # 控制器
│   └── routes/                # 路由
└── frontend/                  # 前端（原生）
    ├── index.html             # 首页（导航 + Canvas 动画）
    ├── database.html          # 数据库连接测试页
    ├── news-list.html         # 科技新闻列表页
    ├── gallery.html           # 图文列表页
    ├── css/Cheney_style.css   # 统一样式
    ├── js/                    # 页面脚本
    └── images/                # 自建 SVG 配图
```

## 运行方式

1. 确认本机 MySQL 服务已启动，且 `backend/.env` 中的账号密码正确。
2. 安装后端依赖（在 `backend/` 目录下执行）：

   ```bash
   npm install
   ```

3. 初始化数据库（可选，仓库中已建好；换机器时执行）：

   ```bash
   mysql -uroot -p < backend/Cheney_database.md 中的 SQL
   ```

4. 双击根目录的 `start.bat`（推荐），或手动执行：

   ```bash
   cd backend
   node app.js
   ```

   `start.bat` 会自动定位 Node：先查系统 `PATH` 中的 `node`，再查项目内 `tools\nodejs\node.exe`（本机指向 `D:\高级网页设计` 的目录软链接，仅本机有效、已加入 .gitignore），最后查常见安装目录，找到后打印版本并 3 秒后自动打开首页。

5. 浏览器访问 <http://localhost:8419>。

## 常见问题

| 现象 | 原因与处理 |
| --- | --- |
| 双击 `start.bat` 窗口一闪而过 | 未找到 Node.js。脚本会提示安装地址；安装 Node 18+ 后重新双击即可 |
| 页面提示“喔唷，崩溃啦 / STATUS_BREAKPOINT” | 个别第三方 Chromium 浏览器（如华为浏览器）渲染进程崩溃。项目已移除 `backdrop-filter` 毛玻璃特效以提升兼容性；若仍崩溃，请改用 **Edge 或 Chrome** 打开 <http://localhost:8419> |
| 启动提示端口被占用 | 8419 已被占用，先关闭上一个服务窗口再双击 `start.bat` |

## 页面与接口

| 页面 | 地址 | 说明 |
| --- | --- | --- |
| 首页 | `/index.html` | 姓名、学号、项目信息、页面导航、Canvas 动画 |
| 数据库测试 | `/database.html` | 输入账号密码测试 MySQL 连接 |
| 科技新闻列表 | `/news-list.html` | 调用 `/api/news` 渲染新闻 |
| 图文列表 | `/gallery.html` | 调用 `/api/gallery` 渲染图文 |
| AI 聊天 | `/chat.html` | 调用 `/api/chat`，与硅基流动大模型多轮对话 |

| 接口 | 方法 | 说明 |
| --- | --- | --- |
| `/api/health` | GET | 服务健康检查 |
| `/api/database/test` | POST | 使用传入账号密码测试数据库连接 |
| `/api/news` | GET | 科技新闻列表 |
| `/api/news/:id` | GET | 单条科技新闻 |
| `/api/gallery` | GET | 图文列表 |
| `/api/gallery/:id` | GET | 单条图文 |
| `/api/chat` | POST | 代理硅基流动大模型（deepseek-ai/DeepSeek-V4-Flash），控制台打印收发数据 |

## 数据库

- 数据库名：`cheney_fullstack`
- 数据表：`Cheney_news`（科技新闻，8 条测试数据）、`Cheney_gallery`（图文，8 条测试数据）
- 完整建库建表与测试数据 SQL 见 `backend/Cheney_database.md`，可仅凭该文件在新机器重建数据库。

## AI 聊天（步骤 7 · 硅基流动 SiliconFlow）

- 页面：`/chat.html`，前端只请求本站 `POST /api/chat`，**API Key 不下发到浏览器**，由后端代理调用
  `https://api.siliconflow.cn/v1/chat/completions`，默认模型 `deepseek-ai/DeepSeek-V4-Flash`。
- 配置全部在 `backend/.env`（已加入 `.gitignore`，不会提交仓库）：

  | 变量 | 说明 |
  | --- | --- |
  | `SILICONFLOW_API_KEY` | 硅基流动 API Key |
  | `SILICONFLOW_BASE_URL` | 接口地址，默认官方 Chat Completions |
  | `SILICONFLOW_MODEL` | 默认模型 `deepseek-ai/DeepSeek-V4-Flash` |
  | `SILICONFLOW_SYSTEM_PROMPT` | 默认系统提示词“你是一个有用的助手” |
  | `SILICONFLOW_TIMEOUT` | 请求超时（毫秒，默认 60000） |

- 页面能力：多轮对话（自动携带上下文）、系统提示词与温度（0–1.5）可调、Token 用量与耗时统计、
  右侧同步展示「发送给大模型的数据」与「从大模型接收到的数据」完整 JSON。
- 控制台输出：每次调用后端都会打印
  `[AI聊天] 发送给大模型的数据` 与 `[AI聊天] 从大模型接收到的数据（HTTP 200）`，内容为完整 JSON；
  浏览器控制台同时打印同一份发送/接收数据。

## 说明

- 本项目所有文件头部均带姓名、学号、时间与大模型注释；
- CSS 类名、JS 变量/函数名、数据库表名及字段均以 `Cheney_` 开头；
- 接口返回数据与错误信息会同时输出到浏览器控制台，便于排查。
