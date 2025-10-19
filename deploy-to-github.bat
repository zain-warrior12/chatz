@echo off
echo ========================================
echo   Chatz - GitHub Deployment Script
echo ========================================
echo.

REM Check if git is installed
git --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Git is not installed!
    echo Please download from: https://git-scm.com/downloads
    pause
    exit /b 1
)

echo Step 1: Initializing Git repository...
git init

echo.
echo Step 2: Adding all files...
git add .

echo.
echo Step 3: Creating commit...
git commit -m "Initial commit - Chatz real-time chat app"

echo.
echo ========================================
echo   IMPORTANT: Enter Your GitHub Info
echo ========================================
echo.
set /p GITHUB_USERNAME="Enter your GitHub username: "
echo.

echo Creating remote connection to GitHub...
git remote remove origin 2>nul
git remote add origin https://github.com/%GITHUB_USERNAME%/chatz.git

echo.
echo Step 4: Pushing to GitHub...
echo (You may need to enter your GitHub password or token)
echo.
git branch -M main
git push -u origin main

if errorlevel 1 (
    echo.
    echo ========================================
    echo   Push Failed - Possible Solutions:
    echo ========================================
    echo 1. Make sure you created the repository on GitHub first
    echo 2. Go to: https://github.com/new
    echo 3. Name it: chatz
    echo 4. Don't initialize with README
    echo 5. Run this script again
    echo.
    echo If authentication failed:
    echo - Use Personal Access Token instead of password
    echo - Generate at: https://github.com/settings/tokens
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================
echo   SUCCESS! Your code is on GitHub!
echo ========================================
echo.
echo Repository URL: https://github.com/%GITHUB_USERNAME%/chatz
echo.
echo Next Steps:
echo 1. Go to https://render.com
echo 2. Click "New +" - "Web Service"
echo 3. Connect your GitHub repository
echo 4. Click "Create Web Service"
echo 5. Your app will be live in 2-3 minutes!
echo.
pause
