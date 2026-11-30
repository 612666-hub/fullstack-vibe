/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 科技新闻控制器（MVC - Controller 层）
 * 统一响应格式：{ code, msg, data }
 */
const { Cheney_findAllNews, Cheney_findNewsById } = require('../models/Cheney_newsModel');

/**
 * GET /api/news 获取科技新闻列表
 */
async function Cheney_getNewsList(req, res) {
  try {
    const Cheney_list = await Cheney_findAllNews();
    console.log(`[科技新闻] 列表查询成功，共 ${Cheney_list.length} 条`);
    res.json({
      code: 0,
      msg: '获取科技新闻列表成功',
      data: {
        total: Cheney_list.length,
        list: Cheney_list
      }
    });
  } catch (Cheney_err) {
    console.error('[科技新闻] 列表查询失败：', Cheney_err.message);
    res.status(500).json({
      code: 5001,
      msg: '获取科技新闻列表失败：' + Cheney_err.message,
      data: null
    });
  }
}

/**
 * GET /api/news/:id 获取单条科技新闻
 */
async function Cheney_getNewsDetail(req, res) {
  const Cheney_id = Number(req.params.id);
  if (!Number.isInteger(Cheney_id) || Cheney_id <= 0) {
    return res.status(400).json({ code: 4001, msg: '新闻 ID 必须为正整数', data: null });
  }
  try {
    const Cheney_news = await Cheney_findNewsById(Cheney_id);
    if (!Cheney_news) {
      return res.status(404).json({ code: 4004, msg: `未找到 ID 为 ${Cheney_id} 的新闻`, data: null });
    }
    console.log(`[科技新闻] 详情查询成功，ID = ${Cheney_id}`);
    res.json({ code: 0, msg: '获取新闻详情成功', data: Cheney_news });
  } catch (Cheney_err) {
    console.error('[科技新闻] 详情查询失败：', Cheney_err.message);
    res.status(500).json({ code: 5001, msg: '获取新闻详情失败：' + Cheney_err.message, data: null });
  }
}

module.exports = { Cheney_getNewsList, Cheney_getNewsDetail };
