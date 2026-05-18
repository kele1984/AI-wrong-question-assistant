@echo off
chcp 65001 >nul
echo ================================================
echo AI错题归纳助手 - 开发服务器启动器
echo ================================================
echo.
echo [1/4] 检查 Node.js...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未找到 Node.js，正在添加到 PATH...
    set "PATH=%PATH%;C:\Program Files\nodejs"
) else (
    echo [OK] 找到 Node.js
)
echo.
echo [2/4] 进入项目目录...
cd /d "C:\Users\wugen\Documents\trae solo\AI错题归纳助手"
if %errorlevel% neq 0 (
    echo [错误] 无法进入项目目录
    pause
    exit /b 1
)
echo [OK] 当前目录: %CD%
echo.
echo [3/4] 检查 node_modules...
if not exist "node_modules" (
    echo [提示] node_modules 不存在，正在安装依赖...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 依赖安装失败
        pause
        exit /b 1
    )
)
echo [OK] 依赖已就绪
echo.
echo [4/4] 启动开发服务器...
echo ================================================
echo.
echo 浏览器应该会自动打开。如果没有，请手动打开浏览器访问：
echo   http://localhost:5180
echo.
echo 按 Ctrl+C 停止服务器
echo ================================================
echo.
start http://localhost:5180
call npm run dev