@echo off
echo ========================================
echo    Go-Umrah Hostinger Deployment
echo ========================================
echo.

echo Step 1: Building project...
call npm run build
if %errorlevel% neq 0 (
    echo Error: Build failed!
    pause
    exit /b 1
)

echo.
echo Step 2: Build completed successfully!
echo.
echo Next steps:
echo 1. Open Hostinger cPanel
echo 2. Go to File Manager
echo 3. Navigate to public_html folder
echo 4. Upload ALL contents from the 'dist' folder
echo 5. Upload the '.htaccess' file to the root
echo.
echo Your website will be available at your domain!
echo.
echo Press any key to open the dist folder...
pause >nul
start explorer dist