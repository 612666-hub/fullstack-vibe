/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 科技新闻数据模型（MVC - Model 层）
 */
const { Cheney_query } = require('../config/Cheney_db');

/**
 * 查询全部科技新闻（按发布时间倒序）
 * @returns {Promise<Array>}
 */
async function Cheney_findAllNews() {
  const Cheney_sql = `
    SELECT
      Cheney_id,
      Cheney_title,
      Cheney_summary,
      Cheney_content,
      Cheney_source,
      Cheney_publish_time,
      Cheney_image_url,
      Cheney_view_count
    FROM Cheney_news
    ORDER BY Cheney_publish_time DESC, Cheney_id DESC
  `;
  return Cheney_query(Cheney_sql);
}

/**
 * 按主键查询单条科技新闻
 * @param {number} Cheney_id
 * @returns {Promise<Object|null>}
 */
async function Cheney_findNewsById(Cheney_id) {
  const Cheney_sql = `
    SELECT
      Cheney_id,
      Cheney_title,
      Cheney_summary,
      Cheney_content,
      Cheney_source,
      Cheney_publish_time,
      Cheney_image_url,
      Cheney_view_count
    FROM Cheney_news
    WHERE Cheney_id = ?
  `;
  const Cheney_rows = await Cheney_query(Cheney_sql, [Cheney_id]);
  return Cheney_rows.length ? Cheney_rows[0] : null;
}

module.exports = { Cheney_findAllNews, Cheney_findNewsById };
