 
@echo off
echo.
echo ================================
echo  LeBonPlan - Escrow Sales Service
echo ================================
echo.

echo 📊 Checking environment...
if not exist .env (
    echo ❌ .env file not found!
    echo Please create .env file first
    pause
    exit /b 1
)

echo ✅ Environment file found

echo.
echo 🗄️  Setting up database...
call pnpm run prisma:generate
if errorlevel 1 (
    echo ❌ Prisma generate failed!
    pause
    exit /b 1
)

call pnpm run prisma:migrate
if errorlevel 1 (
    echo ❌ Database migration failed!
    pause
    exit /b 1
)

echo ✅ Database ready

echo.
echo 🚀 Starting development server...
echo.
echo Available at:
echo   • API: http://localhost:3002
echo   • Docs: http://localhost:3002/api/docs
echo.
echo Press Ctrl+C to stop
echo.

call pnpm run start:dev