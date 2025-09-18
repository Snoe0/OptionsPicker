# Options Strategy Optimizer - Installation Guide

This application requires a proxy server to avoid CORS issues when connecting to the Alpaca API.

## Prerequisites

- Node.js (version 14 or higher)
- npm (comes with Node.js)
- Alpaca Markets API account

## Installation Steps

### 1. Install Dependencies

```bash
npm install
```

This will install:
- Express (web server)
- CORS (cross-origin resource sharing)
- Node-fetch (HTTP client)

### 2. Set Up Environment Variables

Create a `.env` file in the project root:

```bash
ALPACA_API_KEY=your_api_key_here
ALPACA_API_SECRET=your_api_secret_here
ALPACA_PAPER_TRADING=true
```

### 3. Start the Application

```bash
npm run dev
```

Or alternatively:

```bash
npm start
```

This will:
- Start the proxy server on port 3001
- Serve the web application at `http://localhost:3001`
- Handle CORS issues automatically

### 4. Access the Application

Open your browser and navigate to:
```
http://localhost:3001
```

## How the Proxy Works

The proxy server solves CORS issues by:

1. **Frontend**: Makes requests to `/api/alpaca/*` and `/api/trading/*`
2. **Proxy**: Intercepts these requests and forwards them to Alpaca's API
3. **Alpaca API**: Receives properly authenticated requests
4. **Proxy**: Returns data back to the frontend

## Troubleshooting

### Port Already in Use
If port 3001 is busy, you can modify the PORT in `proxy-server.js`:

```javascript
const PORT = 3002; // Change to any available port
```

### API Authentication Issues
- Verify your API keys in the `.env` file
- Ensure you're using paper trading keys for testing
- Check that your Alpaca account has options data access

### Development Mode
For development without the proxy (will have CORS issues):

```bash
npm run python-dev
```

This starts a simple Python HTTP server on port 8000.

## Production Deployment

For production deployment:

1. Set `ALPACA_PAPER_TRADING=false` in production environment
2. Use production API keys
3. Consider using a reverse proxy (nginx) for additional security
4. Enable HTTPS for secure API communication

## Security Notes

- Never commit API keys to version control
- Use environment variables for all sensitive data
- Consider implementing rate limiting for production use
- Monitor API usage to stay within Alpaca's limits