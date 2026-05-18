@echo off
chcp 65001 >nul
echo ========================================
echo AI错题智能归纳助手 - 打包脚本
echo ========================================
echo.

echo [1/5] 检查 Node.js...
node --version
if errorlevel 1 (
    echo ❌ 错误: 未找到 Node.js
    echo 请先安装: https://nodejs.org/
    pause
    exit /b 1
)
echo ✅ Node.js 已就绪
echo.

echo [2/5] 检查 Rust...
cargo --version
if errorlevel 1 (
    echo ❌ 错误: 未找到 Rust
    echo 请先安装: https://www.rust-lang.org/tools/install
    pause
    exit /b 1
)
echo ✅ Rust 已就绪
echo.

echo [3/5] 检查 npm 依赖...
if not exist "node_modules\" (
    echo 正在安装依赖...
    call npm install
    if errorlevel 1 (
        echo ❌ 依赖安装失败
        pause
        exit /b 1
    )
)
echo ✅ 依赖已就绪
echo.

echo [4/5] 开始打包...
echo 这可能需要 5-10 分钟，请耐心等待...
call npm run tauri build
if errorlevel 1 (
    echo ❌ 打包失败
    pause
    exit /b 1
)
echo.

echo [5/5] 打包完成！
echo ========================================
echo ✅ 打包成功！
echo ========================================
echo.
echo 📦 安装包位置：
echo    - MSI: src-tauri\target\release\bundle\msi\
echo    - EXE: src-tauri\target\release\
echo.
echo 您现在可以分享这些文件给其他人使用了！
echo.
pause
