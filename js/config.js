class Config {
    constructor() {
        this.apiKey = '';
        this.apiSecret = '';
        this.paperTrading = true;
        this.loaded = false;
    }

    async loadEnvironmentVariables() {
        try {
            // Load credentials from the proxy server
            const response = await fetch('/api/config');
            if (response.ok) {
                const config = await response.json();
                this.setConfigValue('ALPACA_API_KEY', config.ALPACA_API_KEY || '');
                this.setConfigValue('ALPACA_API_SECRET', config.ALPACA_API_SECRET || '');
                this.setConfigValue('ALPACA_PAPER_TRADING', config.ALPACA_PAPER_TRADING || 'true');

                if (this.apiKey) {
                    console.log('✅ Loaded credentials from proxy server');
                } else {
                    console.warn('⚠️ No API credentials found. Please check your .env file on the server.');
                }
                this.loaded = true;
                return;
            } else {
                console.error('❌ Failed to load config from proxy server:', response.status);
            }
        } catch (error) {
            console.error('❌ Could not connect to proxy server:', error);
            console.log('Make sure you\'re running the server with: npm start');
        }
    }

    parseEnvFile(envText) {
        const lines = envText.split('\n');
        lines.forEach(line => {
            line = line.trim();
            if (line && !line.startsWith('#')) {
                const [key, value] = line.split('=');
                if (key && value) {
                    this.setConfigValue(key.trim(), value.trim());
                }
            }
        });
    }

    setConfigValue(key, value) {
        switch(key) {
            case 'ALPACA_API_KEY':
                this.apiKey = value;
                break;
            case 'ALPACA_API_SECRET':
                this.apiSecret = value;
                break;
            case 'ALPACA_PAPER_TRADING':
                this.paperTrading = value === 'true';
                break;
        }
    }

    getApiCredentials() {
        return {
            apiKey: this.apiKey,
            apiSecret: this.apiSecret,
            isPaper: this.paperTrading !== false
        };
    }

    // Alternative method: Load from a local JSON file
    async loadFromConfigFile() {
        try {
            const response = await fetch('./config/secrets.json');
            if (response.ok) {
                const config = await response.json();
                this.setConfigValue('ALPACA_API_KEY', config.alpaca_api_key);
                this.setConfigValue('ALPACA_API_SECRET', config.alpaca_api_secret);
                this.setConfigValue('ALPACA_PAPER_TRADING', config.paper_trading);
            }
        } catch (error) {
            console.log('No config file found');
        }
    }
}