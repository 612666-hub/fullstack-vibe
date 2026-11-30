/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 图文数据模型（MVC - Model 层）
 */
const { Cheney_query } = require('../config/Cheney_db');

/**
 * 查询全部图文（按创建时间倒序）
 * @returns {Promise<Array>}
 */
async function Cheney_findAllGallery() {
  const Cheney_sql = `
    SELECT
      Cheney_id,
      Cheney_title,
      Cheney_intro,
      Cheney_image_url,
      Cheney_category,
      Cheney_author,
      Cheney_create_time
    FROM Cheney_gallery
    ORDER BY Cheney_create_time DESC, Cheney_id DESC
  `;
  return Cheney_query(Cheney_sql);
}

/**
 * 按主键查询单条图文
 * @param {number} Cheney_id
 * @returns {Promise<Object|null>}
 */
async function Cheney_findGalleryById(Cheney_id) {
  const Cheney_sql = `
    SELECT
      Cheney_id,
      Cheney_title,
      Cheney_intro,
      Cheney_image_url,
      Cheney_category,
      Cheney_author,
      Cheney_create_time
    FROM Cheney_gallery
    WHERE Cheney_id = ?
  `;
  const Cheney_rows = await Cheney_query(Cheney_sql, [Cheney_id]);
  return Cheney_rows.length ? Cheney_rows[0] : null;
}

module.exports = { Cheney_findAllGallery, Cheney_findGalleryById };
