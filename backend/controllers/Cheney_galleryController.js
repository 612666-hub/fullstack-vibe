/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 图文控制器（MVC - Controller 层）
 * 统一响应格式：{ code, msg, data }
 */
const { Cheney_findAllGallery, Cheney_findGalleryById } = require('../models/Cheney_galleryModel');

/**
 * GET /api/gallery 获取图文列表
 */
async function Cheney_getGalleryList(req, res) {
  try {
    const Cheney_list = await Cheney_findAllGallery();
    console.log(`[图文列表] 查询成功，共 ${Cheney_list.length} 条`);
    res.json({
      code: 0,
      msg: '获取图文列表成功',
      data: {
        total: Cheney_list.length,
        list: Cheney_list
      }
    });
  } catch (Cheney_err) {
    console.error('[图文列表] 查询失败：', Cheney_err.message);
    res.status(500).json({
      code: 5002,
      msg: '获取图文列表失败：' + Cheney_err.message,
      data: null
    });
  }
}

/**
 * GET /api/gallery/:id 获取单条图文
 */
async function Cheney_getGalleryDetail(req, res) {
  const Cheney_id = Number(req.params.id);
  if (!Number.isInteger(Cheney_id) || Cheney_id <= 0) {
    return res.status(400).json({ code: 4001, msg: '图文 ID 必须为正整数', data: null });
  }
  try {
    const Cheney_item = await Cheney_findGalleryById(Cheney_id);
    if (!Cheney_item) {
      return res.status(404).json({ code: 4004, msg: `未找到 ID 为 ${Cheney_id} 的图文`, data: null });
    }
    console.log(`[图文列表] 详情查询成功，ID = ${Cheney_id}`);
    res.json({ code: 0, msg: '获取图文详情成功', data: Cheney_item });
  } catch (Cheney_err) {
    console.error('[图文列表] 详情查询失败：', Cheney_err.message);
    res.status(500).json({ code: 5002, msg: '获取图文详情失败：' + Cheney_err.message, data: null });
  }
}

module.exports = { Cheney_getGalleryList, Cheney_getGalleryDetail };
