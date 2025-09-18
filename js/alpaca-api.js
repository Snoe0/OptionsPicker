class AlpacaAPI {
    constructor(apiKey, apiSecret, isPaper = true) {
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
        // Use proxy server to avoid CORS issues
        this.baseUrl = '/api/trading';
        this.dataUrl = '/api/alpaca';
        this.originalBaseUrl = isPaper ? 'https://paper-api.alpaca.markets' : 'https://api.alpaca.markets';
        this.originalDataUrl = 'https://data.alpaca.markets';
    }

    async makeRequest(endpoint, method = 'GET', data = null) {
        const headers = {
            'Content-Type': 'application/json'
        };

        const config = {
            method,
            headers,
            mode: 'cors'
        };

        if (data && method !== 'GET') {
            config.body = JSON.stringify(data);
        }

        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`, config);
            if (!response.ok) {
                throw new Error(`API request failed: ${response.status} ${response.statusText}`);
            }
            return await response.json();
        } catch (error) {
            console.error('Alpaca API Error:', error);
            throw error;
        }
    }

    async getStockPrice(symbol) {
        try {
            const endpoint = `/v2/stocks/${symbol}/quotes/latest`;
            const response = await fetch(`${this.dataUrl}${endpoint}`);

            if (!response.ok) {
                throw new Error(`Failed to fetch stock price: ${response.status}`);
            }

            const data = await response.json();
            return data.quote.bp; // bid price
        } catch (error) {
            console.error('Error fetching stock price:', error);
            throw error;
        }
    }

    async getOptionsChain(symbol, expiration = null) {
        console.log(`Attempting to fetch options chain for ${symbol} from Alpaca...`);

        try {
            // Use the snapshots endpoint which includes quote data
            const endpoint = `/v1beta1/options/snapshots/${symbol}`;

            console.log(`Making request to: ${this.dataUrl}${endpoint}`);

            const response = await fetch(`${this.dataUrl}${endpoint}`);

            console.log(`Response status: ${response.status}`);

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`API Error: ${response.status} - ${errorText}`);
                throw new Error(`Failed to fetch options snapshots from Alpaca API: ${response.status} - ${errorText}`);
            }

            const data = await response.json();
            console.log(`Received snapshots data for ${symbol}`);

            if (!data.snapshots || Object.keys(data.snapshots).length === 0) {
                throw new Error(`No options snapshots found for ${symbol}. This symbol may not have options available or may not be supported by Alpaca.`);
            }

            // Convert snapshots to contracts format
            const contracts = this.parseSnapshotsToContracts(data.snapshots, symbol);

            // If we specified an expiration, filter to find the closest expiration date
            let filteredContracts = contracts;
            if (expiration) {
                filteredContracts = this.findClosestExpirationContracts(contracts, expiration);
            }

            console.log(`Using ${filteredContracts.length} contracts with closest expiration dates`);

            return filteredContracts;
        } catch (error) {
            console.error('Error fetching options chain:', error.message);
            throw error;
        }
    }

    findClosestExpirationContracts(contracts, targetExpiration) {
        const targetDate = new Date(targetExpiration);

        // Group contracts by expiration date
        const contractsByExpiration = {};
        contracts.forEach(contract => {
            const expDate = contract.expiration_date;
            if (!contractsByExpiration[expDate]) {
                contractsByExpiration[expDate] = [];
            }
            contractsByExpiration[expDate].push(contract);
        });

        const expirationDates = Object.keys(contractsByExpiration);
        if (expirationDates.length === 0) {
            return contracts;
        }

        // First, try to find expirations on or after the target date
        const futureExpirations = expirationDates.filter(expDate => {
            return new Date(expDate) >= targetDate;
        });

        let selectedExpiration;

        if (futureExpirations.length > 0) {
            // Find the closest expiration that's on or after the target date
            selectedExpiration = futureExpirations[0];
            let closestDiff = new Date(selectedExpiration) - targetDate;

            futureExpirations.forEach(expDate => {
                const diff = new Date(expDate) - targetDate;
                if (diff < closestDiff) {
                    closestDiff = diff;
                    selectedExpiration = expDate;
                }
            });

            console.log(`Target expiration: ${targetExpiration}, Selected (on/after target): ${selectedExpiration}`);
        } else {
            // Fallback: if no future expirations, find the closest past expiration
            selectedExpiration = expirationDates[0];
            let closestDiff = Math.abs(new Date(selectedExpiration) - targetDate);

            expirationDates.forEach(expDate => {
                const diff = Math.abs(new Date(expDate) - targetDate);
                if (diff < closestDiff) {
                    closestDiff = diff;
                    selectedExpiration = expDate;
                }
            });

            console.log(`Target expiration: ${targetExpiration}, Selected (closest past): ${selectedExpiration}`);
        }

        // Return all contracts for the selected expiration date
        return contractsByExpiration[selectedExpiration];
    }

    parseSnapshotsToContracts(snapshots, underlyingSymbol) {
        const contracts = [];

        for (const [optionSymbol, snapshotData] of Object.entries(snapshots)) {
            try {
                // Parse the option symbol to get strike, type, and expiration
                const parsedSymbol = this.parseOptionSymbol(optionSymbol);
                if (!parsedSymbol) {
                    console.warn(`Skipping unparseable symbol: ${optionSymbol}`);
                    continue;
                }

                // Extract premium from latestTrade.p
                let premium = null;
                let bid = null;
                let ask = null;

                if (snapshotData.latestTrade && snapshotData.latestTrade.p) {
                    premium = snapshotData.latestTrade.p;
                }

                if (snapshotData.latestQuote) {
                    bid = snapshotData.latestQuote.bp || null;
                    ask = snapshotData.latestQuote.ap || null;
                }

                // Skip contracts without any pricing data
                if (!premium && !bid && !ask) {
                    console.warn(`Skipping ${optionSymbol} - no pricing data available`);
                    continue;
                }

                const contract = {
                    symbol: optionSymbol,
                    underlying_symbol: underlyingSymbol,
                    type: parsedSymbol.type,
                    strike_price: parsedSymbol.strike,
                    expiration_date: parsedSymbol.expiration,
                    premium: premium,
                    bid: bid,
                    ask: ask,
                    last_updated: snapshotData.latestTrade?.t || null,
                    // Add Greeks if available
                    delta: snapshotData.greeks?.delta || null,
                    gamma: snapshotData.greeks?.gamma || null,
                    theta: snapshotData.greeks?.theta || null,
                    vega: snapshotData.greeks?.vega || null,
                    implied_volatility: snapshotData.impliedVolatility || null
                };

                contracts.push(contract);
            } catch (error) {
                console.warn(`Error parsing snapshot for ${optionSymbol}:`, error);
                continue;
            }
        }

        console.log(`Parsed ${contracts.length} contracts from snapshots`);
        return contracts;
    }

    parseOptionSymbol(symbol) {
        // Options symbols can follow different formats:
        // Format 1: SYMBOL_YYMMDD_C/P_STRIKE (e.g., AAPL_231215_C_175000)
        // Format 2: SYMBOLYYMMDDCPSTRIKE (OCC format, e.g., AAPL231215C00175000)
        try {
            console.log(`Parsing option symbol: ${symbol}`);

            // Try underscore-separated format first
            if (symbol.includes('_')) {
                const parts = symbol.split('_');
                if (parts.length === 4) {
                    const [underlying, dateStr, typeStr, strikeStr] = parts;

                    // Parse expiration date (YYMMDD format)
                    const year = parseInt('20' + dateStr.substring(0, 2));
                    const month = parseInt(dateStr.substring(2, 4));
                    const day = parseInt(dateStr.substring(4, 6));
                    const expiration = new Date(year, month - 1, day).toISOString().split('T')[0];

                    // Parse option type
                    const type = typeStr.toLowerCase() === 'c' ? 'call' : 'put';

                    // Parse strike price (usually in cents, so divide by 1000)
                    const strike = parseInt(strikeStr) / 1000;

                    return { underlying, expiration, type, strike };
                }
            }

            // Try OCC format (e.g., AAPL231215C00175000)
            const occMatch = symbol.match(/^([A-Z]+)(\d{6})([CP])(\d{8})$/);
            if (occMatch) {
                const [, underlying, dateStr, typeStr, strikeStr] = occMatch;

                // Parse expiration date (YYMMDD format)
                const year = parseInt('20' + dateStr.substring(0, 2));
                const month = parseInt(dateStr.substring(2, 4));
                const day = parseInt(dateStr.substring(4, 6));
                const expiration = new Date(year, month - 1, day).toISOString().split('T')[0];

                // Parse option type
                const type = typeStr.toLowerCase() === 'c' ? 'call' : 'put';

                // Parse strike price (8 digits with implied 3 decimal places)
                const strike = parseInt(strikeStr) / 1000;

                return { underlying, expiration, type, strike };
            }

            console.warn(`Could not parse option symbol format: ${symbol}`);
            return null;

        } catch (error) {
            console.error(`Error parsing option symbol ${symbol}:`, error);
            return null;
        }
    }

    async addQuotesToContracts(contracts) {
        // This method is now used for refreshing quotes on existing contracts
        console.log(`Refreshing quotes for ${contracts.length} contracts...`);

        const refreshedContracts = [];

        for (const contract of contracts) {
            try {
                // Extract underlying symbol from contract
                const underlyingSymbol = contract.underlying_symbol;

                // Fetch fresh snapshot for this underlying
                const endpoint = `/v1beta1/options/snapshots/${underlyingSymbol}`;
                const response = await fetch(`${this.dataUrl}${endpoint}`);

                if (!response.ok) {
                    console.warn(`Failed to refresh quotes for ${contract.symbol}`);
                    refreshedContracts.push(contract);
                    continue;
                }

                const data = await response.json();

                // Find the specific contract in the snapshots
                if (data.snapshots && data.snapshots[contract.symbol]) {
                    const snapshotData = data.snapshots[contract.symbol];

                    // Update premium and quotes
                    const updatedContract = { ...contract };

                    if (snapshotData.latestTrade && snapshotData.latestTrade.p) {
                        updatedContract.premium = snapshotData.latestTrade.p;
                        updatedContract.last_updated = snapshotData.latestTrade.t;
                    }

                    if (snapshotData.latestQuote) {
                        updatedContract.bid = snapshotData.latestQuote.bp || null;
                        updatedContract.ask = snapshotData.latestQuote.ap || null;
                    }

                    refreshedContracts.push(updatedContract);
                } else {
                    // Contract not found in fresh data, keep original
                    refreshedContracts.push(contract);
                }
            } catch (error) {
                console.warn(`Error refreshing quotes for ${contract.symbol}:`, error);
                refreshedContracts.push(contract);
            }
        }

        console.log(`Refreshed quotes for ${refreshedContracts.length} contracts`);
        return refreshedContracts;
    }


    generateMockOptionsData(symbol) {
        console.log(`Generating mock options data for ${symbol}`);

        // Use a more realistic current price based on the symbol
        const currentPrice = this.getRealisticPrice(symbol);
        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + 30);

        const strikes = [];
        // Generate more strikes for better strategy options
        for (let i = currentPrice - 30; i <= currentPrice + 30; i += 2.5) {
            strikes.push(i);
        }

        const options = [];
        strikes.forEach(strike => {
            const callDelta = this.calculateDelta(currentPrice, strike, 30/365, 0.2, true);
            const putDelta = this.calculateDelta(currentPrice, strike, 30/365, 0.2, false);

            // More realistic call pricing
            const callIntrinsic = Math.max(0, currentPrice - strike);
            const callTimeValue = Math.max(0.5, 5 - Math.abs(currentPrice - strike) * 0.1);
            const callMidPrice = callIntrinsic + callTimeValue;

            options.push({
                symbol: `${symbol}_${expirationDate.toISOString().split('T')[0]}_C_${strike}`,
                underlying_symbol: symbol,
                type: 'call',
                strike_price: strike,
                expiration_date: expirationDate.toISOString().split('T')[0],
                bid: Math.max(0.05, callMidPrice * 0.95),
                ask: Math.max(0.10, callMidPrice * 1.05),
                delta: callDelta,
                gamma: 0.02,
                theta: -0.05,
                vega: 0.15,
                implied_volatility: 0.2
            });

            // More realistic put pricing
            const putIntrinsic = Math.max(0, strike - currentPrice);
            const putTimeValue = Math.max(0.5, 5 - Math.abs(currentPrice - strike) * 0.1);
            const putMidPrice = putIntrinsic + putTimeValue;

            options.push({
                symbol: `${symbol}_${expirationDate.toISOString().split('T')[0]}_P_${strike}`,
                underlying_symbol: symbol,
                type: 'put',
                strike_price: strike,
                expiration_date: expirationDate.toISOString().split('T')[0],
                bid: Math.max(0.05, putMidPrice * 0.95),
                ask: Math.max(0.10, putMidPrice * 1.05),
                delta: putDelta,
                gamma: 0.02,
                theta: -0.05,
                vega: 0.15,
                implied_volatility: 0.2
            });
        });

        console.log(`Generated ${options.length} mock options contracts`);
        return options;
    }

    calculateDelta(S, K, T, sigma, isCall) {
        const d1 = (Math.log(S / K) + (0.05 + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
        if (isCall) {
            return this.normalCDF(d1);
        } else {
            return this.normalCDF(d1) - 1;
        }
    }

    normalCDF(x) {
        return 0.5 * (1 + this.erf(x / Math.sqrt(2)));
    }

    erf(x) {
        const a1 =  0.254829592;
        const a2 = -0.284496736;
        const a3 =  1.421413741;
        const a4 = -1.453152027;
        const a5 =  1.061405429;
        const p  =  0.3275911;

        const sign = x >= 0 ? 1 : -1;
        x = Math.abs(x);

        const t = 1.0 / (1.0 + p * x);
        const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

        return sign * y;
    }

    async getExpirationDates(symbol) {
        try {
            const options = await this.getOptionsChain(symbol);
            const dates = [...new Set(options.map(option => option.expiration_date))];
            return dates.sort();
        } catch (error) {
            console.error('Error fetching expiration dates:', error);
            const mockDates = [];
            const today = new Date();
            for (let i = 7; i <= 90; i += 7) {
                const date = new Date(today);
                date.setDate(date.getDate() + i);
                mockDates.push(date.toISOString().split('T')[0]);
            }
            return mockDates;
        }
    }

    getRealisticPrice(symbol) {
        // Common stock prices for popular symbols
        const prices = {
            'AAPL': 175,
            'TSLA': 245,
            'MSFT': 325,
            'GOOGL': 125,
            'AMZN': 145,
            'NVDA': 420,
            'META': 295,
            'SPY': 445,
            'QQQ': 375,
            'IWM': 195
        };

        return prices[symbol.toUpperCase()] || 150;
    }
}