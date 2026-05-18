@echo off
chcp 65001 > nul
title AI错题归纳助手 - 启动器

echo ========================================
echo   AI错题智能归纳助手
echo ========================================
echo.
echo [检查环境...]

REM 检查 Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js！
    echo.
    echo 请先安装 Node.js：
    echo   1. 访问 https://nodejs.org/
    echo   2. 下载并安装 LTS 版本
    echo   3. 重启电脑后再运行此脚本
    echo.
    pause
    exit /b 1
)
echo [OK] Node.js 已安装
node --version

REM 检查 Rust
where rustc >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Rust！
    echo.
    echo 请先安装 Rust：
    echo   1. 访问 https://www.rust-lang.org/tools/install
    echo   2. 下载并运行 rustup-init.exe
    echo   3. 重启终端后再运行此脚本
    echo.
    pause
    exit /b 1
)
echo [OK] Rust 已安装
rustc --version

echo.
echo ========================================
echo   环境检查通过！
echo ========================================
echo.

REM 检查 node_modules 是否存在
if not exist "node_modules" (
    echo [提示] 首次运行，正在安装依赖...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 依赖安装失败！
        pause
        exit /b 1
    )
)

REM 检查 tauri 配置
if not exist "src-tauri\tauri.conf.json" (
    echo [提示] 正在初始化 Tauri 项目...
    echo.
    echo 请按提示操作（一路按回车即可）：
    echo.
    call npx tauri init
    if %errorlevel% neq 0 (
        echo [错误] Tauri 初始化失败！
        pause
        exit /b 1
    )
)

echo.
echo [启动开发服务器...]
echo.
echo 🚀 应用即将启动，请稍等...
echo.
call npm run tauri dev

pause
