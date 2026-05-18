@echo off
set "PATH=%PATH%;C:\Program Files\nodejs"
cd /d "C:\Users\wugen\Documents\trae solo\AI错题归纳助手"
call npm run build
cd dist
pause