@echo off
echo Starting Options Strategy Optimizer...
echo.

REM Check if .env file exists
if not exist .env (
    echo ERROR: .env file not found!
    echo.
    echo Please create a .env file with your Alpaca API credentials:
    echo.
    echo ALPACA_API_KEY=your_api_key_here
    echo ALPACA_API_SECRET=your_api_secret_here
    echo ALPACA_PAPER_TRADING=true
    echo.
    pause
    exit /b 1
)

REM Check if node_modules exists
if not exist node_modules (
    echo Installing dependencies...
    npm install
    if errorlevel 1 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
)

echo Starting proxy server...
echo Open your browser to http://localhost:3001
echo.
npm start