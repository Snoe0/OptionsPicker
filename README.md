# Options Strategy Optimizer

A web application that helps you find optimal contract selections for multi-leg options strategies using the Alpaca API.

## Features

- **8 Options Strategies**: Iron Condor, Iron Butterfly, Bull/Bear Spreads, Straddles, and Strangles
- **Real-time Data**: Integrates with Alpaca API for live options chain data
- **Strategy Optimization**: Finds the best contract combinations based on risk/reward metrics
- **Interactive Charts**: Visualizes profit/loss scenarios across different stock prices
- **Risk Analysis**: Calculates max profit, max loss, risk/reward ratio, and breakeven points

## Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd OptionsPicker
```

### 2. Configure API Keys (Choose One Method)

#### Method 1: Environment File (.env) - Recommended
1. Copy the `.env` file and add your credentials:
```bash
# Copy the example and edit
cp .env .env
```

2. Edit `.env` with your actual API credentials:
```
ALPACA_API_KEY=your_actual_api_key_here
ALPACA_API_SECRET=your_actual_api_secret_here
ALPACA_PAPER_TRADING=true
```

#### Method 2: JSON Config File
1. Copy the example config file:
```bash
cp config/secrets.json.example config/secrets.json
```

2. Edit `config/secrets.json` with your credentials:
```json
{
  "alpaca_api_key": "your_actual_api_key_here",
  "alpaca_api_secret": "your_actual_api_secret_here",
  "paper_trading": true
}
```

#### Method 3: Manual Input
If you don't set up files, you can manually enter your API keys in the web interface each time.

### 3. Get Alpaca API Keys
1. Sign up at [Alpaca Markets](https://alpaca.markets/)
2. Go to your dashboard and generate API keys
3. Use paper trading keys for testing (recommended)

### 4. Run the Application
```bash
# Start local server
python -m http.server 8000

# Or use npm if you prefer
npm run dev
```

5. Open your browser to `http://localhost:8000`

## Security Notes

⚠️ **IMPORTANT**: Never commit your actual API keys to version control!

- The `.env` and `config/secrets.json` files are in `.gitignore`
- Always use paper trading keys for development
- Keep your production keys secure and never share them

## Usage

1. Enter a stock ticker (e.g., AAPL, TSLA, SPY)
2. Select an options strategy from the dropdown
3. Choose expiration timeframe
4. Enter your Alpaca API credentials (if not configured in files)
5. Click "Optimize Strategy"
6. View the results including:
   - Optimal contract selections
   - Risk/reward metrics
   - Interactive profit/loss chart

## File Structure

```
OptionsPicker/
├── index.html              # Main application interface
├── css/
│   └── style.css           # Styling and responsive design
├── js/
│   ├── app.js             # Main application logic
│   ├── alpaca-api.js      # Alpaca API integration
│   ├── options-calculator.js # Strategy optimization algorithms
│   └── config.js          # Configuration management
├── config/
│   └── secrets.json.example # Example config file
├── .env                    # Environment variables (add your keys here)
├── .gitignore             # Prevents API keys from being committed
└── README.md              # This file
```

## Supported Strategies

- **Iron Condor**: Neutral strategy with limited risk/reward
- **Iron Butterfly**: Neutral strategy expecting minimal price movement
- **Bull Call Spread**: Bullish strategy with limited upside
- **Bear Put Spread**: Bearish strategy with limited downside
- **Long Straddle**: High volatility strategy (buy call + put)
- **Short Straddle**: Low volatility strategy (sell call + put)
- **Long Strangle**: High volatility with different strikes
- **Short Strangle**: Low volatility with different strikes

## Development

The application includes mock data generation, so it will work even without API access for testing the interface and calculations.

## License

MIT License - see LICENSE file for details.
