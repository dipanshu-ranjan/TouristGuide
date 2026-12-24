@echo off
title Tourist Guide India - Local Server (http://localhost:3000)
cd /d "e:\Minor Project"
set PATH=C:\Program Files\nodejs;%PATH%
if not exist ".next\BUILD_ID" (
  echo Building Tourist Guide India production bundle...
  call npm run build
)
echo Starting Tourist Guide India on http://localhost:3000 ...
start "" "http://localhost:3000"
npm run start
pause
