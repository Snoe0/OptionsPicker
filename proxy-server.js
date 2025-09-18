const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const path = require('path');
const fs = require('fs');

// Load environment variables from .env file
function loadEnvFile() {
    try {
        const envFile = fs.readFileSync('.env', 'utf8');
        const envVars = {};

        envFile.split('\n').forEach(line => {
            const [key, value] = line.split('=');
            if (key && value) {
                envVars[key.trim()] = value.trim();
            }
        });

        return envVars;
    } catch (error) {
        console.warn('Could not load .env file:', error.message);
        return {};
    }
}

const envVars = loadEnvFile();
const app = express();
const PORT = 3001;

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Serve static files from the current directory
app.use(express.static('.'));

// Endpoint to serve environment variables to the client
app.get('/api/config', (req, res) => {
    console.log('🔧 Config endpoint accessed');
    res.json({
        ALPACA_API_KEY: envVars.ALPACA_API_KEY || '',
        ALPACA_API_SECRET: envVars.ALPACA_API_SECRET || '',
        ALPACA_PAPER_TRADING: envVars.ALPACA_PAPER_TRADING || 'true',
        status: 'proxy_server_running'
    });
});

// Test endpoint to verify proxy is working
app.get('/api/test', (req, res) => {
    res.json({
        message: 'Proxy server is running correctly!',
        timestamp: new Date().toISOString(),
        port: PORT
    });
});

// Proxy endpoint for Alpaca API
app.get('/api/alpaca/*', async (req, res) => {
    try {
        const alpacaUrl = req.url.replace('/api/alpaca', 'https://data.alpaca.markets');

        console.log(`Proxying request to: ${alpacaUrl}`);

        if (!envVars.ALPACA_API_KEY || !envVars.ALPACA_API_SECRET) {
            return res.status(401).json({
                error: 'API credentials not configured. Please check your .env file.'
            });
        }

        const response = await fetch(alpacaUrl, {
            headers: {
                'APCA-API-KEY-ID': envVars.ALPACA_API_KEY,
                'APCA-API-SECRET-KEY': envVars.ALPACA_API_SECRET,
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            return res.status(response.status).json({
                error: `Alpaca API error: ${response.status} ${response.statusText}`
            });
        }

        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error('Proxy error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Proxy endpoint for trading API
app.all('/api/trading/*', async (req, res) => {
    try {
        const baseUrl = envVars.ALPACA_PAPER_TRADING === 'true' ? 'https://paper-api.alpaca.markets' : 'https://api.alpaca.markets';
        const alpacaUrl = req.url.replace('/api/trading', baseUrl);

        console.log(`Proxying trading request to: ${alpacaUrl}`);

        if (!envVars.ALPACA_API_KEY || !envVars.ALPACA_API_SECRET) {
            return res.status(401).json({
                error: 'API credentials not configured. Please check your .env file.'
            });
        }

        const response = await fetch(alpacaUrl, {
            method: req.method,
            headers: {
                'APCA-API-KEY-ID': envVars.ALPACA_API_KEY,
                'APCA-API-SECRET-KEY': envVars.ALPACA_API_SECRET,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: req.method !== 'GET' ? JSON.stringify(req.body) : undefined
        });

        if (!response.ok) {
            return res.status(response.status).json({
                error: `Alpaca API error: ${response.status} ${response.statusText}`
            });
        }

        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error('Trading proxy error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Proxy server running at http://localhost:${PORT}`);
    console.log(`📊 Access your app at http://localhost:${PORT}`);
    console.log(`🔧 Proxying Alpaca API requests to avoid CORS issues`);

    // Check if credentials are loaded
    if (envVars.ALPACA_API_KEY && envVars.ALPACA_API_SECRET) {
        console.log(`✅ API credentials loaded from .env file`);
        console.log(`📈 Paper trading: ${envVars.ALPACA_PAPER_TRADING || 'true'}`);
    } else {
        console.log(`⚠️  WARNING: No API credentials found in .env file`);
        console.log(`   Please create a .env file with ALPACA_API_KEY and ALPACA_API_SECRET`);
    }
});