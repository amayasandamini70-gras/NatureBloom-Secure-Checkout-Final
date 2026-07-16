@echo off
echo Installing NatureBloom dependencies...
echo.
if not exist backend\.env (
  copy backend\.env.example backend\.env
  echo backend\.env file created.
)
echo.
npm install
pause
