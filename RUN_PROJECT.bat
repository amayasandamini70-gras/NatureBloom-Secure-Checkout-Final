@echo off
echo Starting NatureBloom Plant Nursery Management System...
echo Make sure XAMPP Apache and MySQL are running.
echo.
if not exist backend\.env (
  copy backend\.env.example backend\.env
  echo backend\.env file created.
)
npm run dev
pause
