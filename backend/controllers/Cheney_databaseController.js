/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 数据库测试控制器（MVC - Controller 层）
 * 接收前端传入的账号密码，实际连接 MySQL 并返回结果，成功与失败都有明确提示
 */
const { Cheney_testConnection, Cheney_dbConfig } = require('../config/Cheney_db');

/**
 * POST /api/database/test
 * 请求体：{ user, password, host, port, database }
 * 默认值：root / root / 127.0.0.1 / 3306 / cheney_fullstack
 */
async function Cheney_testDatabase(req, res) {
  const Cheney_body = req.body || {};
  const Cheney_user = String(Cheney_body.user || 'root').trim();
  const Cheney_password = String(Cheney_body.password !== undefined ? Cheney_body.password : 'root');
  const Cheney_host = String(Cheney_body.host || Cheney_dbConfig.host).trim();
  const Cheney_port = Number(Cheney_body.port) || Cheney_dbConfig.port;
  const Cheney_database = String(Cheney_body.database || Cheney_dbConfig.database).trim();

  if (!Cheney_user) {
    return res.status(400).json({ code: 4001, msg: '用户名不能为空', data: null });
  }

  console.log(`[数据库测试] 尝试连接 ${Cheney_host}:${Cheney_port}，用户 ${Cheney_user}，库 ${Cheney_database}`);

  try {
    const Cheney_result = await Cheney_testConnection({
      user: Cheney_user,
      password: Cheney_password,
      host: Cheney_host,
      port: Cheney_port,
      database: Cheney_database
    });

    console.log('[数据库测试] 连接成功：', Cheney_result);
    return res.json({
      code: 0,
      msg: `数据库连接成功（MySQL ${Cheney_result.version}）`,
      data: Cheney_result
    });
  } catch (Cheney_err) {
    let Cheney_tip = '数据库连接失败：' + Cheney_err.message;
    if (Cheney_err.code === 'ER_ACCESS_DENIED_ERROR') {
      Cheney_tip = '数据库连接失败：用户名或密码错误（' + Cheney_err.message + '）';
    } else if (Cheney_err.code === 'ER_BAD_DB_ERROR') {
      Cheney_tip = '数据库连接失败：数据库不存在（' + Cheney_err.message + '）';
    } else if (Cheney_err.code === 'ECONNREFUSED') {
      Cheney_tip = '数据库连接失败：无法连接到服务，请确认 MySQL 已启动';
    } else if (Cheney_err.code === 'ETIMEDOUT') {
      Cheney_tip = '数据库连接失败：连接超时，请检查主机与端口';
    }

    console.error('[数据库测试] 连接失败：', Cheney_err.code, Cheney_err.message);
    return res.status(200).json({
      code: 4002,
      msg: Cheney_tip,
      data: {
        errCode: Cheney_err.code || 'UNKNOWN',
        errno: Cheney_err.errno || null,
        host: Cheney_host,
        port: Cheney_port,
        user: Cheney_user,
        database: Cheney_database
      }
    });
  }
}

module.exports = { Cheney_testDatabase };
