#!/bin/bash

echo "Starting Options Strategy Optimizer..."
echo

# Check if .env file exists
if [ ! -f .env ]; then
    echo "ERROR: .env file not found!"
    echo
    echo "Please create a .env file with your Alpaca API credentials:"
    echo
    echo "ALPACA_API_KEY=your_api_key_here"
    echo "ALPACA_API_SECRET=your_api_secret_here"
    echo "ALPACA_PAPER_TRADING=true"
    echo
    exit 1
fi

# Check if node_modules exists
if [ ! -d node_modules ]; then
    echo "Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "ERROR: Failed to install dependencies"
        exit 1
    fi
fi

echo "Starting proxy server..."
echo "Open your browser to http://localhost:3001"
echo

npm start