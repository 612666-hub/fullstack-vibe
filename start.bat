@echo off
title 星云科技 · 全栈信息门户 - 后端服务 (8419)
color 0B
cd /d "%~dp0backend"

echo ==================================================
echo   星云科技 · 全栈信息门户
echo   姓名: 李浩宇    学号: 24001010419
echo   服务地址: http://localhost:8419
echo   接口前缀: http://localhost:8419/api
echo   关闭本窗口即可停止服务
echo ==================================================
echo.

rem ===== 定位 Node.js: 先查 PATH, 再用项目内 tools\nodejs, 最后查常见安装目录 =====
set "CHENEY_NODE="
where node >nul 2>nul && set "CHENEY_NODE=node"
if not defined CHENEY_NODE if exist "%~dp0tools\nodejs\node.exe" set "CHENEY_NODE=%~dp0tools\nodejs\node.exe"
if not defined CHENEY_NODE if exist "%ProgramFiles%\nodejs\node.exe" set "CHENEY_NODE=%ProgramFiles%\nodejs\node.exe"
if not defined CHENEY_NODE if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "CHENEY_NODE=%ProgramFiles(x86)%\nodejs\node.exe"
if not defined CHENEY_NODE if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "CHENEY_NODE=%LOCALAPPDATA%\Programs\nodejs\node.exe"

if not defined CHENEY_NODE goto NO_NODE

echo [Node] %CHENEY_NODE%
"%CHENEY_NODE%" -v
echo.

start "" cmd /c "timeout /t 3 >nul & start http://localhost:8419"

"%CHENEY_NODE%" app.js

echo.
echo [服务已停止] 若提示端口被占用, 请先关闭占用 8419 的窗口再重试.
pause >nul
exit /b 0

:NO_NODE
echo [错误] 未找到 Node.js, 无法启动后端服务.
echo 请安装 Node.js 18 及以上版本: https://nodejs.org/zh-cn
echo 安装后重新双击本文件即可.
echo.
pause
exit /b 1