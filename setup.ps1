# AI错题归纳助手 - Windows 安装脚本
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  AI错题智能归纳助手 - 安装向导" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 检查 Chocolatey 是否已安装
Write-Host "[1/4] 检查包管理器..." -ForegroundColor Yellow
try {
    Get-Command choco -ErrorAction Stop | Out-Null
    Write-Host "√ Chocolatey 已安装" -ForegroundColor Green
} catch {
    Write-Host "安装 Chocolatey 包管理器..." -ForegroundColor Yellow
    Set-ExecutionPolicy Bypass -Scope Process -Force
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
    Invoke-Expression ((New-Object System.Net.WebClient).DownloadString('https://chocolatey.org/install.ps1'))
    Write-Host "√ Chocolatey 安装完成！" -ForegroundColor Green
    Write-Host "请重启终端后再次运行此脚本" -ForegroundColor Yellow
    exit
}

# 安装 Node.js
Write-Host ""
Write-Host "[2/4] 安装 Node.js..." -ForegroundColor Yellow
try {
    Get-Command node -ErrorAction Stop | Out-Null
    $version = node --version
    Write-Host "√ Node.js 已安装 (版本: $version)" -ForegroundColor Green
} catch {
    Write-Host "安装 Node.js..." -ForegroundColor Yellow
    choco install nodejs-lts -y
    Write-Host "√ Node.js 安装完成！" -ForegroundColor Green
    Write-Host "请重启终端后再次运行此脚本" -ForegroundColor Yellow
    exit
}

# 安装 Rust
Write-Host ""
Write-Host "[3/4] 安装 Rust 工具链..." -ForegroundColor Yellow
try {
    Get-Command rustc -ErrorAction Stop | Out-Null
    $version = rustc --version
    Write-Host "√ Rust 已安装 (版本: $version)" -ForegroundColor Green
} catch {
    Write-Host "安装 Rust..." -ForegroundColor Yellow
    Invoke-WebRequest -Uri "https://win.rustup.rs/x86_64" -OutFile "$env:TEMP\rustup-init.exe"
    Start-Process -FilePath "$env:TEMP\rustup-init.exe" -ArgumentList "-y" -Wait
    Write-Host "√ Rust 安装完成！" -ForegroundColor Green
    $env:Path += ";$env:USERPROFILE\.cargo\bin"
}

# 安装项目依赖
Write-Host ""
Write-Host "[4/4] 安装项目依赖..." -ForegroundColor Yellow
Write-Host "当前目录: $PWD"
npm install
Write-Host "√ 项目依赖安装完成！" -ForegroundColor Green

# 完成提示
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  安装成功！" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "下一步：" -ForegroundColor Cyan
Write-Host "1. 初始化 Tauri 项目：npm run tauri init" -ForegroundColor White
Write-Host "2. 启动开发服务器：npm run tauri dev" -ForegroundColor White
Write-Host "3. 在界面中配置您的 DeepSeek API Key" -ForegroundColor White
Write-Host ""
Write-Host "如有问题，请查看 README.md" -ForegroundColor Gray
