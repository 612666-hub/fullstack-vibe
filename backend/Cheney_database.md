# Cheney_database.md · 数据库变更记录

- 姓名：李浩宇 ｜ 学号：24001010419 ｜ 时间：2026-11-23 ｜ 大模型：Doubao（豆包）
- 数据库：MySQL 8.0.30 ｜ 库名：`cheney_fullstack` ｜ 字符集：`utf8mb4` / `utf8mb4_unicode_ci`
- 说明：本文件按执行顺序记录建库、建表与测试数据 SQL（一律追加，不覆盖），仅凭本文件即可在新机器完整重建数据库。
- 执行方式（在 backend 目录下）：

```bash
mysql -uroot -p --default-character-set=utf8mb4 < Cheney_init.sql
```

## 变更记录

| 序号 | 时间 | 操作 | 说明 |
| --- | --- | --- | --- |
| 1 | 2026-11-23 10:20 | 创建数据库 `cheney_fullstack` | utf8mb4 / utf8mb4_unicode_ci |
| 2 | 2026-11-23 10:20 | 创建表 `Cheney_news` 并插入 8 条测试数据 | 科技新闻：标题、摘要、正文、来源、发布时间、封面图、阅读量 |
| 3 | 2026-11-23 10:20 | 创建表 `Cheney_gallery` 并插入 8 条测试数据 | 图文：标题、简介、图片地址、分类、作者、创建时间 |

## 完整 SQL（按执行顺序）

```sql
-- ============================================================
-- 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao
-- 项目：星云科技 · 全栈信息门户
-- 说明：本文件包含建库、建表与全部测试数据，可在新机器上完整重建数据库
-- 执行方式：mysql -uroot -p --default-character-set=utf8mb4 < Cheney_init.sql
-- ============================================================

-- 0. 创建数据库
CREATE DATABASE IF NOT EXISTS `cheney_fullstack`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `cheney_fullstack`;

-- 1. 科技新闻表
CREATE TABLE IF NOT EXISTS `Cheney_news` (
  `Cheney_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '新闻主键',
  `Cheney_title` VARCHAR(120) NOT NULL COMMENT '新闻标题',
  `Cheney_summary` VARCHAR(255) NOT NULL COMMENT '新闻摘要',
  `Cheney_content` TEXT NULL COMMENT '新闻正文',
  `Cheney_source` VARCHAR(60) NOT NULL COMMENT '来源媒体',
  `Cheney_publish_time` DATETIME NOT NULL COMMENT '发布时间',
  `Cheney_image_url` VARCHAR(255) NOT NULL COMMENT '封面图地址',
  `Cheney_view_count` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '阅读量',
  `Cheney_create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '入库时间',
  PRIMARY KEY (`Cheney_id`),
  KEY `Cheney_idx_publish_time` (`Cheney_publish_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='科技新闻表';

INSERT INTO `Cheney_news`
(`Cheney_title`, `Cheney_summary`, `Cheney_content`, `Cheney_source`, `Cheney_publish_time`, `Cheney_image_url`, `Cheney_view_count`)
VALUES
('国产端侧大模型推理框架发布，手机端 7B 模型延迟降至 90ms',
 '新框架通过权重量化与算子融合，把 70 亿参数模型搬进手机，首字延迟压缩到 90 毫秒。',
 '该框架针对移动端 NPU 重新设计了注意力算子，配合 4bit 量化与动态 KV 缓存，在主流旗舰机型上实现 7B 模型本地推理，平均首字延迟 90 毫秒，连续生成速度约 18 tokens/s。开发者可通过统一的 Dart/JS 接口接入，模型与数据全部留在端侧。',
 '星云科技观察', '2026-11-20 09:30:00', '/images/Cheney_news_01.svg', 1286),
('鸿蒙生态设备接入量突破十亿，开发者工具链全面升级',
 '鸿蒙生态活跃设备规模突破十亿台，新版工具链支持一次开发、多端部署与端云协同调试。',
 '随着手机、平板、车机与穿戴设备全面接入，鸿蒙生态活跃设备突破十亿台。配套开发工具新增分布式调试、跨端预览与性能火焰图能力，ArkTS 编译速度提升约 35%，为校园开发者提供了更低的入门门槛。',
 '智算前沿', '2026-11-19 14:10:00', '/images/Cheney_news_02.svg', 968),
('全国一体化算力调度平台上线，算力可像水电一样按需取用',
 '平台打通八大枢纽节点，跨区域调度时延下降 40%，中小企业可按小时购买推理算力。',
 '平台统一纳管通用算力、智能算力与超算资源，通过算力并网与任务分片调度，把跨区域任务时延降低约 40%。用户按小时计费购买推理实例，支持弹性扩容，适合高校科研与中小团队快速验证模型。',
 '开源中国社区', '2026-11-18 10:05:00', '/images/Cheney_news_03.svg', 1532),
('新一代固态电池中试线贯通，能量密度达到 420Wh/kg',
 '硫化物固态电解质路线取得工程化突破，中试线良率达到 92%，循环寿命超过 1200 次。',
 '中试线采用硫化物固态电解质与高镍正极，单体能量密度达到 420Wh/kg，针刺与热箱测试均通过。团队同步验证了 1200 次循环后容量保持率 88%，计划先在低空飞行器与高端电动车小批量装车。',
 '能源科技周刊', '2026-11-16 08:45:00', '/images/Cheney_news_04.svg', 1104),
('北斗全球服务精度再提升，亚太区域实测优于 1 米',
 '新一代星基增强服务投入运行，亚太区域定位精度优于 1 米，海洋与偏远地区覆盖更稳。',
 '星基增强系统完成第三阶段扩容，新增 4 颗 GEO 卫星播发改正数。实测显示亚太区域水平定位精度优于 1 米，高程精度优于 1.5 米，渔船、地质监测与农机自动驾驶等场景受益明显。',
 '卫星应用报', '2026-11-14 16:20:00', '/images/Cheney_news_05.svg', 842),
('开源分布式数据库发布 6.0 版本，HTAP 混合负载性能翻倍',
 '新版本引入向量化执行引擎与列存副本，TP 与 AP 混合负载吞吐提升 2.1 倍。',
 '6.0 版本重构了存储引擎，支持行存与列存副本自动切换，向量化执行让复杂聚合查询提速明显。社区同时发布 Kubernetes 一键部署包与备份恢复工具，降低中小项目运维成本。',
 '数据技术评论', '2026-11-13 11:00:00', '/images/Cheney_news_06.svg', 776),
('L4 级智能驾驶感知方案通过量产验证，雨雾场景识别率提升 18%',
 '多模态融合感知在雨雾、逆光场景下表现稳定，已通过整车厂量产准入测试。',
 '方案融合激光雷达、4D 毫米波雷达与 800 万像素摄像头，采用时序 BEV 网络。在雨雾与逆光场景下目标识别率提升 18%，误检率下降 26%，整套硬件成本较上一代下降约 30%。',
 '智能出行日报', '2026-11-12 09:15:00', '/images/Cheney_news_07.svg', 1310),
('量子密钥分发骨干网完成扩容，城际链路成码率翻倍',
 '骨干网新增 6 个城际节点，密钥成码率提升至 2kbps，支撑金融与政务专线加密。',
 '扩容后骨干网覆盖 12 个城市，采用新型超低损耗光纤与高效探测器，城际链路密钥成码率提升至 2kbps。网络管理系统同步升级，支持密钥按需申请与自动轮换，为专线加密提供工程化底座。',
 '量子通信观察', '2026-11-11 15:40:00', '/images/Cheney_news_08.svg', 695);

-- 2. 图文表
CREATE TABLE IF NOT EXISTS `Cheney_gallery` (
  `Cheney_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '图文主键',
  `Cheney_title` VARCHAR(100) NOT NULL COMMENT '图文标题',
  `Cheney_intro` VARCHAR(255) NOT NULL COMMENT '图文简介',
  `Cheney_image_url` VARCHAR(255) NOT NULL COMMENT '图片地址',
  `Cheney_category` VARCHAR(40) NOT NULL COMMENT '所属分类',
  `Cheney_author` VARCHAR(40) NOT NULL COMMENT '作者',
  `Cheney_create_time` DATETIME NOT NULL COMMENT '创建时间',
  PRIMARY KEY (`Cheney_id`),
  KEY `Cheney_idx_category` (`Cheney_category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='图文表';

INSERT INTO `Cheney_gallery`
(`Cheney_title`, `Cheney_intro`, `Cheney_image_url`, `Cheney_category`, `Cheney_author`, `Cheney_create_time`)
VALUES
('星海湾的夜色',
 '跨海大桥的灯带沿海面铺开，晚风把城市的喧嚣吹得很远。',
 '/images/Cheney_gallery_01.svg', '城市', '李浩宇', '2026-11-20 21:30:00'),
('校园的清晨',
 '六点半的教学楼还没醒，山脊上先亮起一层薄薄的金色。',
 '/images/Cheney_gallery_02.svg', '校园', '李浩宇', '2026-11-19 06:45:00'),
('第一行代码',
 '屏幕上的 console.log 第一次跑通，机房的灯比窗外更亮。',
 '/images/Cheney_gallery_03.svg', '校园', '李浩宇', '2026-11-18 22:10:00'),
('海边日出',
 '太阳从海平面抬起来的十几秒，堤坝上的人都没有说话。',
 '/images/Cheney_gallery_04.svg', '自然', '李浩宇', '2026-11-17 05:50:00'),
('城市天际线',
 '楼群把天空切成几何形状，玻璃幕墙替城市记住光的方向。',
 '/images/Cheney_gallery_05.svg', '城市', '李浩宇', '2026-11-16 18:20:00'),
('图书馆的午后',
 '阳光移到第三排书架，翻书声成为整个下午的主旋律。',
 '/images/Cheney_gallery_06.svg', '校园', '李浩宇', '2026-11-15 14:05:00'),
('雪山下的星空',
 '零下十度的夜里，银河清晰得像一条可以走上去的路。',
 '/images/Cheney_gallery_07.svg', '自然', '李浩宇', '2026-11-14 23:40:00'),
('夏日的向日葵',
 '整片田都朝着同一个方向，风一过就集体点头。',
 '/images/Cheney_gallery_08.svg', '自然', '李浩宇', '2026-11-13 16:30:00');

```

## 校验结果

```sql
USE cheney_fullstack;
SELECT COUNT(*) AS news_count FROM Cheney_news;      -- 8
SELECT COUNT(*) AS gallery_count FROM Cheney_gallery; -- 8
```

---

## 步骤 8：AI 四大功能数据表（2026-11-29）

> 执行顺序：先执行 3–6 的建表语句，再执行 7 的测试数据。
> 仅凭本文件即可在新机器上重建数据库（连同前面的 Cheney_news、Cheney_gallery）。

### 3. AI 聊天会话表

```sql
USE `cheney_fullstack`;

CREATE TABLE IF NOT EXISTS `Cheney_chat_session` (
  `Cheney_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '会话主键',
  `Cheney_session_id` VARCHAR(64) NOT NULL COMMENT '会话唯一标识（前端生成 UUID）',
  `Cheney_title` VARCHAR(120) NOT NULL DEFAULT '新会话' COMMENT '会话标题（首条用户消息截取）',
  `Cheney_summary` TEXT NULL COMMENT '过长历史压缩后的摘要',
  `Cheney_compressed_count` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '已压缩消息条数',
  `Cheney_message_count` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '消息总条数',
  `Cheney_created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `Cheney_updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最后活跃时间',
  PRIMARY KEY (`Cheney_id`),
  UNIQUE KEY `Cheney_uniq_session` (`Cheney_session_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI 聊天会话表';
```

### 4. AI 聊天消息表

```sql
CREATE TABLE IF NOT EXISTS `Cheney_chat_message` (
  `Cheney_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '消息主键',
  `Cheney_session_id` VARCHAR(64) NOT NULL COMMENT '所属会话标识',
  `Cheney_role` VARCHAR(16) NOT NULL COMMENT '角色：user / assistant',
  `Cheney_content` TEXT NOT NULL COMMENT '消息内容',
  `Cheney_is_compressed` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已被压缩进会话摘要',
  `Cheney_created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
  PRIMARY KEY (`Cheney_id`),
  KEY `Cheney_idx_session` (`Cheney_session_id`),
  KEY `Cheney_idx_compressed` (`Cheney_is_compressed`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI 聊天消息表';
```

### 5. 知识库文档表

```sql
CREATE TABLE IF NOT EXISTS `Cheney_kb_document` (
  `Cheney_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '文档主键',
  `Cheney_name` VARCHAR(200) NOT NULL COMMENT '文件名',
  `Cheney_file_type` VARCHAR(20) NOT NULL COMMENT '文件类型：txt / md / pdf',
  `Cheney_file_size` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '文件字节数',
  `Cheney_char_count` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '解析出的字符数',
  `Cheney_chunk_count` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '切分出的知识块数量',
  `Cheney_status` VARCHAR(20) NOT NULL DEFAULT 'ready' COMMENT '解析状态',
  `Cheney_created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
  PRIMARY KEY (`Cheney_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='知识库文档表';
```

### 6. 知识库分块表

```sql
CREATE TABLE IF NOT EXISTS `Cheney_kb_chunk` (
  `Cheney_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '知识块主键',
  `Cheney_document_id` INT UNSIGNED NOT NULL COMMENT '所属文档',
  `Cheney_chunk_index` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '文档内序号',
  `Cheney_content` TEXT NOT NULL COMMENT '知识块正文',
  `Cheney_keywords` VARCHAR(255) NOT NULL DEFAULT '' COMMENT '关键词（逗号分隔）',
  `Cheney_created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '入库时间',
  PRIMARY KEY (`Cheney_id`),
  KEY `Cheney_idx_document` (`Cheney_document_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='知识库分块表';
```

### 7. 测试数据（会话 4 条、消息 15 条、文档 8 条、知识块 8 条）

```sql
INSERT INTO `Cheney_chat_session`
(`Cheney_session_id`, `Cheney_title`, `Cheney_summary`, `Cheney_compressed_count`, `Cheney_message_count`, `Cheney_created_at`, `Cheney_updated_at`)
VALUES
('demo-session-001', 'RESTful 接口是什么', NULL, 0, 4, '2026-11-26 09:12:00', '2026-11-26 09:18:00'),
('demo-session-002', '帮我写一句项目宣传语', NULL, 0, 4, '2026-11-27 14:05:00', '2026-11-27 14:09:00'),
('demo-session-003', '数据库连接失败的排查思路', '用户先询问数据库连接超时的原因，助手解释了账号密码、端口占用与 MySQL 服务状态三类常见问题，并约定继续演示连接测试页面。', 2, 4, '2026-11-28 10:20:00', '2026-11-28 10:31:00'),
('demo-session-004', '硅基流动模型如何接入', NULL, 0, 3, '2026-11-28 16:40:00', '2026-11-28 16:44:00');

INSERT INTO `Cheney_chat_message`
(`Cheney_session_id`, `Cheney_role`, `Cheney_content`, `Cheney_is_compressed`, `Cheney_created_at`)
VALUES
('demo-session-001', 'user', 'RESTful 接口到底是什么意思？', 0, '2026-11-26 09:12:00'),
('demo-session-001', 'assistant', 'RESTful 是一种以资源为中心的接口风格：用 URL 表示资源，用 HTTP 方法表达操作，GET 查询、POST 新增、PUT 更新、DELETE 删除。', 0, '2026-11-26 09:13:00'),
('demo-session-001', 'user', '那统一响应格式有什么好处？', 0, '2026-11-26 09:16:00'),
('demo-session-001', 'assistant', '统一成 { code, msg, data } 之后，前端可以只写一套错误处理和提示逻辑，排查问题时也能快速定位业务码。', 0, '2026-11-26 09:18:00'),
('demo-session-002', 'user', '帮我给全栈项目写一句宣传语。', 0, '2026-11-27 14:05:00'),
('demo-session-002', 'assistant', '从数据库到浏览器，一个项目走完全栈：星云科技信息门户，原生代码，真实数据。', 0, '2026-11-27 14:06:00'),
('demo-session-002', 'user', '再短一点，适合放在首页。', 0, '2026-11-27 14:08:00'),
('demo-session-002', 'assistant', '原生全栈，一气贯通。', 0, '2026-11-27 14:09:00'),
('demo-session-003', 'user', '数据库连接一直失败，可能是什么原因？', 1, '2026-11-28 10:20:00'),
('demo-session-003', 'assistant', '先看三类原因：账号密码是否与 .env 一致、3306 端口是否被占用、MySQL 服务是否已经启动。', 1, '2026-11-28 10:22:00'),
('demo-session-003', 'user', '那我怎么在页面上直接验证？', 0, '2026-11-28 10:28:00'),
('demo-session-003', 'assistant', '打开数据库测试页，填入用户名与密码，提交后会调用 POST /api/database/test，成功会返回 MySQL 版本与表数量。', 0, '2026-11-28 10:31:00'),
('demo-session-004', 'user', '硅基流动的模型怎么接到项目里？', 0, '2026-11-28 16:40:00'),
('demo-session-004', 'assistant', '把 API Key 写进后端 .env，前端只请求本站 /api/chat，由 Express 代理到硅基流动的 chat/completions 接口，Key 不会出现在浏览器里。', 0, '2026-11-28 16:42:00'),
('demo-session-004', 'user', '收到，谢谢。', 0, '2026-11-28 16:44:00');

INSERT INTO `Cheney_kb_document`
(`Cheney_id`, `Cheney_name`, `Cheney_file_type`, `Cheney_file_size`, `Cheney_char_count`, `Cheney_chunk_count`, `Cheney_status`, `Cheney_created_at`)
VALUES
(1, '星云科技_产品服务总览.txt', 'txt', 1024, 268, 1, 'ready', '2026-11-25 09:00:00'),
(2, '星云科技_售后服务与退款政策.txt', 'txt', 968, 236, 1, 'ready', '2026-11-25 09:05:00'),
(3, '星云科技_发票与对公付款流程.txt', 'txt', 842, 208, 1, 'ready', '2026-11-25 09:10:00'),
(4, '星云科技_开发者API接入指南.txt', 'txt', 1180, 312, 1, 'ready', '2026-11-25 09:15:00'),
(5, '星云科技_数据安全与隐私保护说明.txt', 'txt', 1090, 286, 1, 'ready', '2026-11-25 09:20:00'),
(6, '星云科技_企业版定价与套餐说明.txt', 'txt', 1056, 274, 1, 'ready', '2026-11-25 09:25:00'),
(7, '星云科技_项目交付周期与验收标准.txt', 'txt', 928, 244, 1, 'ready', '2026-11-25 09:30:00'),
(8, '星云科技_联系方式与办公地址.txt', 'txt', 786, 196, 1, 'ready', '2026-11-25 09:35:00');

INSERT INTO `Cheney_kb_chunk`
(`Cheney_document_id`, `Cheney_chunk_index`, `Cheney_content`, `Cheney_keywords`, `Cheney_created_at`)
VALUES
(1, 0, '星云科技面向高校、中小企业与开发者团队提供三类产品：星云智算平台提供 GPU 与 NPU 算力按小时租用，支持弹性扩容；星云知识库支持企业文档上传、解析与智能问答；星云数据洞察提供业务看板与报表分析。企业版支持私有化部署，可将服务部署在客户自有服务器或专有云环境中。', '产品,智算平台,知识库,私有化部署', '2026-11-25 09:00:00'),
(2, 0, '星云科技售后政策：未产生算力消耗的订单支持 7 天无理由退款；已消耗算力的订单按实际使用时长结算。工单提交后 2 小时内响应，紧急故障提供 30 分钟响应通道。服务时间为每天 9:00 至 21:00，节假日安排值班工程师处理线上故障。', '售后,退款,工单,服务时间', '2026-11-25 09:05:00'),
(3, 0, '发票与对公付款：星云科技支持开具增值税普通发票与增值税专用发票，付款完成后 3 个工作日内开具并发送至预留邮箱。对公转账需联系客户经理获取专属收款账户，转账备注中请填写合同编号。发票抬头与税号可在控制台的企业资料中修改。', '发票,增值税,对公转账,合同', '2026-11-25 09:10:00'),
(4, 0, '开发者接入指南：所有接口统一以 https://api.xingyun.example.com/v1 为前缀，使用 Bearer Token 鉴权，Token 在控制台创建后仅显示一次。默认限流为每分钟 60 次请求，超出后返回 429。平台提供沙箱环境 sandbox.xingyun.example.com，沙箱数据每天凌晨自动清空，适合联调与课堂演示。', '开发者,API,Token,限流,沙箱', '2026-11-25 09:15:00'),
(5, 0, '数据安全与隐私：平台传输层使用 TLS 1.3 加密，静态数据采用 AES-256 加密存储。客户上传的文档与对话内容仅用于本次问答检索，不会用于模型训练。客户可随时在控制台申请删除知识库数据，删除后 24 小时内完成物理清除。平台已通过网络安全等级保护三级测评。', '数据安全,隐私,TLS,加密,等保三级', '2026-11-25 09:20:00'),
(6, 0, '企业版定价：基础版 299 元每月，包含 10 万 tokens 对话额度与 1GB 知识库空间；专业版 1299 元每月，包含 80 万 tokens、10GB 知识库空间与 RAG 检索增强能力；企业版按需报价，支持私有化部署、专属模型微调与 SLA 保障。教育用户可申请五折优惠。', '定价,基础版,专业版,企业版,优惠', '2026-11-25 09:25:00'),
(7, 0, '项目交付周期：标准 SaaS 账号开通约 1 个工作日；RAG 知识库搭建与调试约 3 至 5 个工作日；私有化部署约 15 至 20 个工作日。项目验收分为三轮：功能验收、性能验收与安全验收，每轮验收后客户需在 3 个工作日内反馈意见，逾期视为通过。', '交付周期,验收,SaaS,私有化', '2026-11-25 09:30:00'),
(8, 0, '联系方式：星云科技总部位于杭州市滨江区星云大厦 12 层，客服电话 0571-8888-6666，商务邮箱 service@xingyun.example.com，技术支持邮箱 support@xingyun.example.com。工作日 9:00 至 18:00 提供在线客服，官网 https://www.xingyun.example.com 可提交工单。', '联系方式,地址,电话,邮箱,工单', '2026-11-25 09:35:00');
```

### 8. 校验结果

```sql
USE `cheney_fullstack`;
SELECT COUNT(*) AS session_count FROM `Cheney_chat_session`;  -- 4
SELECT COUNT(*) AS message_count FROM `Cheney_chat_message`;  -- 15
SELECT COUNT(*) AS document_count FROM `Cheney_kb_document`;  -- 8
SELECT COUNT(*) AS chunk_count FROM `Cheney_kb_chunk`;        -- 8
```

- **修改时间**：2026-11-29 15:20
