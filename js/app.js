class OptionsApp {
    constructor() {
        this.alpacaAPI = null;
        this.calculator = new OptionsCalculator();
        this.strategyInfo = new StrategyInfo();
        this.chart = null;
        this.config = new Config();
        this.currentStrategy = null; // Store current strategy for refresh

        this.initializeEventListeners();
        this.loadConfiguration();
    }

    async loadConfiguration() {
        await this.config.loadEnvironmentVariables();
    }

    initializeEventListeners() {
        const optimizeBtn = document.getElementById('optimize-btn');
        optimizeBtn.addEventListener('click', this.handleOptimizeClick.bind(this));

        const refreshBtn = document.getElementById('refresh-quotes-btn');
        refreshBtn.addEventListener('click', this.handleRefreshQuotes.bind(this));

        const tickerInput = document.getElementById('ticker');
        tickerInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleOptimizeClick();
            }
        });
    }

    async handleOptimizeClick() {
        const ticker = document.getElementById('ticker').value.trim().toUpperCase();
        const strategy = document.getElementById('strategy').value;
        const expiration = document.getElementById('expiration').value;

        if (!ticker || !strategy) {
            this.showError('Please enter a ticker symbol and select a strategy');
            return;
        }

        const credentials = this.config.getApiCredentials();
        if (!credentials.apiKey || !credentials.apiSecret) {
            this.showError('API credentials not found. Please ensure your .env file contains ALPACA_API_KEY and ALPACA_API_SECRET.');
            return;
        }

        this.showLoading(true);

        try {
            console.log(`Starting optimization for ${ticker} with ${strategy} strategy`);
            this.alpacaAPI = new AlpacaAPI(credentials.apiKey, credentials.apiSecret, credentials.isPaper);

            console.log('Fetching current price...');
            const currentPrice = await this.getCurrentPrice(ticker);
            console.log(`Current price: $${currentPrice}`);

            console.log('Fetching options data...');
            const optionsChain = await this.getOptionsData(ticker, expiration);

            if (!optionsChain || optionsChain.length === 0) {
                throw new Error('No options data available for this ticker. Please try a different symbol or check your API connection.');
            }

            console.log(`Retrieved ${optionsChain.length} options contracts`);

            const optimizedStrategy = this.calculator.optimizeStrategy(strategy, optionsChain, currentPrice);

            if (!optimizedStrategy) {
                throw new Error(`Unable to find optimal ${strategy} configuration. This could be due to insufficient options data or market conditions. Try a different strategy or expiration date.`);
            }

            console.log('Strategy optimization successful!');
            this.currentStrategy = { strategy: optimizedStrategy, ticker, currentPrice, strategyName: strategy };
            this.displayResults(optimizedStrategy, ticker, currentPrice, strategy);

        } catch (error) {
            console.error('Optimization error:', error);
            this.showError(`Error: ${error.message}`);
        } finally {
            this.showLoading(false);
        }
    }

    async handleRefreshQuotes() {
        if (!this.currentStrategy || !this.alpacaAPI) {
            this.showError('No strategy to refresh. Please run optimization first.');
            return;
        }

        const refreshBtn = document.getElementById('refresh-quotes-btn');
        refreshBtn.disabled = true;
        refreshBtn.textContent = '🔄 Refreshing...';

        try {
            console.log('Refreshing quotes for current strategy...');

            // Extract unique option symbols from current strategy
            const optionSymbols = this.currentStrategy.strategy.legs.map(leg => leg.option.symbol);
            console.log(`Refreshing quotes for: ${optionSymbols.join(', ')}`);

            // Create contracts array for API call
            const contractsToRefresh = this.currentStrategy.strategy.legs.map(leg => ({
                symbol: leg.option.symbol,
                underlying_symbol: leg.option.underlying_symbol,
                type: leg.option.type,
                strike_price: leg.option.strike_price,
                expiration_date: leg.option.expiration_date
            }));

            // Get fresh quotes
            const refreshedContracts = await this.alpacaAPI.addQuotesToContracts(contractsToRefresh);

            // Update current strategy with fresh data
            this.currentStrategy.strategy.legs.forEach((leg, index) => {
                if (refreshedContracts[index]) {
                    leg.option = { ...leg.option, ...refreshedContracts[index] };
                }
            });

            // Recalculate stats with fresh premiums
            const freshStats = this.calculator.calculateStrategyStats(this.currentStrategy.strategy, this.currentStrategy.currentPrice);
            this.currentStrategy.strategy.stats = freshStats;

            // Update display
            this.displayContracts(this.currentStrategy.strategy.legs);
            console.log('Quotes refreshed successfully!');

        } catch (error) {
            console.error('Error refreshing quotes:', error);
            this.showError(`Failed to refresh quotes: ${error.message}`);
        } finally {
            refreshBtn.disabled = false;
            refreshBtn.textContent = '🔄 Refresh Quotes';
        }
    }

    async getCurrentPrice(ticker) {
        try {
            return await this.alpacaAPI.getStockPrice(ticker);
        } catch (error) {
            throw new Error(`Unable to fetch current price for ${ticker}: ${error.message}`);
        }
    }

    async getOptionsData(ticker, daysToExpiration) {
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + parseInt(daysToExpiration));
        const expirationDate = targetDate.toISOString().split('T')[0];

        return await this.alpacaAPI.getOptionsChain(ticker, expirationDate);
    }

    displayResults(strategy, ticker, currentPrice, strategyName) {
        const resultsSection = document.getElementById('results');
        resultsSection.style.display = 'block';

        // Display strategy description with actual expiration info
        const strategyDescription = document.getElementById('strategy-description');
        let descriptionHTML = this.strategyInfo.generateDescription(strategyName);

        // Add expiration info if available
        if (strategy.legs && strategy.legs.length > 0) {
            const actualExpiration = strategy.legs[0].option.expiration_date;
            const requestedDays = document.getElementById('expiration').value;
            const requestedDate = new Date();
            requestedDate.setDate(requestedDate.getDate() + parseInt(requestedDays));
            const requestedDateStr = requestedDate.toISOString().split('T')[0];

            if (actualExpiration !== requestedDateStr) {
                descriptionHTML += `<div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 12px; margin-top: 15px;">
                    <strong>📅 Expiration Date Notice:</strong><br>
                    Requested: ${requestedDateStr} (${requestedDays} days)<br>
                    Using: ${actualExpiration} (closest available)
                </div>`;
            }
        }

        strategyDescription.innerHTML = descriptionHTML;

        document.getElementById('max-profit').textContent = `$${strategy.stats.maxProfit}`;
        document.getElementById('max-loss').textContent = `$${strategy.stats.maxLoss}`;
        document.getElementById('risk-reward').textContent = strategy.stats.riskReward;
        document.getElementById('breakeven').textContent = strategy.stats.breakevens.join(', ');
        document.getElementById('current-price').textContent = `$${currentPrice.toFixed(2)}`;
        document.getElementById('win-probability').textContent = `${strategy.stats.probabilityOfProfit}%`;

        this.displayContracts(strategy.legs);
        this.createProfitLossChart(strategy.stats.plData, ticker, strategyName);

        // Show refresh button
        document.getElementById('refresh-quotes-btn').style.display = 'block';

        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    displayContracts(legs) {
        const contractsList = document.getElementById('contracts-list');
        contractsList.innerHTML = '';

        legs.forEach((leg, index) => {
            const contractDiv = document.createElement('div');
            contractDiv.className = 'contract-item';

            const actionClass = leg.action === 'buy' ? 'buy-action' : 'sell-action';

            // Display premium with latest trade price prioritized
            let premiumDisplay;
            const timestamp = leg.option.last_updated ? new Date(leg.option.last_updated) : new Date();
            const timeStr = timestamp.toLocaleTimeString();

            if (leg.option.premium && leg.option.premium > 0) {
                // Show latest trade price as primary
                let additionalInfo = '';
                if (leg.option.bid > 0 && leg.option.ask > 0) {
                    additionalInfo = ` | Bid: $${leg.option.bid.toFixed(2)} | Ask: $${leg.option.ask.toFixed(2)}`;
                }
                premiumDisplay = `Last Trade: $${leg.option.premium.toFixed(2)}${additionalInfo}<br><small style="color: #64748b;">Updated: ${timeStr}</small>`;
            } else if (leg.option.bid > 0 && leg.option.ask > 0) {
                // Fallback to bid/ask
                const midPrice = ((leg.option.bid + leg.option.ask) / 2).toFixed(2);
                premiumDisplay = `Bid: $${leg.option.bid.toFixed(2)} | Ask: $${leg.option.ask.toFixed(2)} | Mid: $${midPrice}<br><small style="color: #64748b;">Updated: ${timeStr}</small>`;
            } else if (leg.option.bid > 0) {
                premiumDisplay = `Bid: $${leg.option.bid.toFixed(2)}<br><small style="color: #64748b;">Updated: ${timeStr}</small>`;
            } else if (leg.option.ask > 0) {
                premiumDisplay = `Ask: $${leg.option.ask.toFixed(2)}<br><small style="color: #64748b;">Updated: ${timeStr}</small>`;
            } else {
                premiumDisplay = `<span style="color: #ef4444;">No premium data available</span><br><small style="color: #64748b;">Unable to fetch real market data</small>`;
            }

            contractDiv.innerHTML = `
                <div class="contract-header">
                    <span class="contract-action ${actionClass}">${leg.action.toUpperCase()}</span>
                    <span class="contract-type">${leg.option.type.toUpperCase()}</span>
                    <span class="contract-quantity">×${leg.quantity}</span>
                </div>
                <div class="contract-details">
                    <div class="contract-strike">Strike: $${leg.option.strike_price}</div>
                    <div class="contract-premium">${premiumDisplay}</div>
                    <div class="contract-expiration">Exp: ${leg.option.expiration_date}</div>
                </div>
            `;

            contractsList.appendChild(contractDiv);
        });
    }

    createProfitLossChart(plData, ticker, strategyName) {
        const ctx = document.getElementById('pl-chart').getContext('2d');

        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }

        // Convert to proper X,Y coordinate format where X = stock price, Y = profit/loss
        const chartData = plData.map(point => ({
            x: point.price,
            y: point.pl
        }));

        // Find breakeven points (where Y crosses 0)
        const breakevenPoints = this.findBreakevenValues(plData);

        // Calculate Y-axis range to center breakeven line
        const maxPL = Math.max(...chartData.map(d => d.y));
        const minPL = Math.min(...chartData.map(d => d.y));
        const maxAbsPL = Math.max(Math.abs(maxPL), Math.abs(minPL));
        const yAxisMin = -maxAbsPL;
        const yAxisMax = maxAbsPL;

        this.chart = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [
                    {
                        label: 'Profit/Loss',
                        data: chartData,
                        borderColor: '#2563eb',
                        backgroundColor: function(context) {
                            const chart = context.chart;
                            const {ctx, chartArea} = chart;

                            if (!chartArea) {
                                return 'transparent';
                            }

                            // Create gradient from center (breakeven) outward
                            const centerY = chartArea.top + (chartArea.bottom - chartArea.top) / 2;
                            const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);

                            gradient.addColorStop(0, 'rgba(34, 197, 94, 0.3)');   // Green at top (profit)
                            gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)'); // Transparent at center (breakeven)
                            gradient.addColorStop(1, 'rgba(239, 68, 68, 0.3)');   // Red at bottom (loss)

                            return gradient;
                        },
                        borderWidth: 3,
                        showLine: true,
                        fill: 'origin',
                        tension: 0,
                        pointRadius: 2,
                        pointHoverRadius: 6,
                        pointBackgroundColor: '#2563eb',
                        pointBorderColor: '#ffffff',
                        pointBorderWidth: 1
                    },
                    // Breakeven markers
                    {
                        label: 'Breakeven Points',
                        data: breakevenPoints.map(price => ({x: price, y: 0})),
                        backgroundColor: '#ff0000',
                        borderColor: '#ffffff',
                        borderWidth: 2,
                        pointRadius: 6,
                        showLine: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                plugins: {
                    title: {
                        display: true,
                        text: strategyName.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()),
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    },
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        type: 'linear',
                        title: {
                            display: true,
                            text: 'Stock Price ($)'
                        },
                        grid: {
                            display: true,
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            callback: function(value) {
                                return '$' + value.toFixed(0);
                            }
                        }
                    },
                    y: {
                        type: 'linear',
                        min: yAxisMin,
                        max: yAxisMax,
                        title: {
                            display: true,
                            text: 'Profit/Loss ($)'
                        },
                        grid: {
                            display: true,
                            color: function(context) {
                                return context.tick.value === 0 ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.1)';
                            },
                            lineWidth: function(context) {
                                return context.tick.value === 0 ? 2 : 1;
                            }
                        },
                        ticks: {
                            callback: function(value) {
                                if (value === 0) {
                                    return 'BREAKEVEN';
                                }
                                return '$' + value.toFixed(0);
                            }
                        }
                    }
                },
                elements: {
                    point: {
                        hoverRadius: 6
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                }
            }
        });
    }

    findBreakevenValues(plData) {
        const breakevenPrices = [];

        for (let i = 0; i < plData.length - 1; i++) {
            if ((plData[i].pl <= 0 && plData[i + 1].pl > 0) ||
                (plData[i].pl > 0 && plData[i + 1].pl <= 0)) {

                // Linear interpolation to find exact breakeven price
                const x1 = plData[i].price;
                const y1 = plData[i].pl;
                const x2 = plData[i + 1].price;
                const y2 = plData[i + 1].pl;

                // Calculate where the line crosses Y = 0
                const breakevenPrice = x1 - (y1 * (x2 - x1)) / (y2 - y1);
                breakevenPrices.push(breakevenPrice);
            }
        }

        return breakevenPrices;
    }

    showLoading(show) {
        const loading = document.getElementById('loading');
        const results = document.getElementById('results');

        if (show) {
            loading.style.display = 'flex';
            results.style.display = 'none';
            this.hideError();
        } else {
            loading.style.display = 'none';
        }
    }

    showError(message) {
        this.hideError();

        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.innerHTML = `
            <strong>⚠️ Error:</strong> ${message}
            <button onclick="this.parentElement.remove()" style="float: right; background: none; border: none; color: #991b1b; cursor: pointer; font-size: 18px;">&times;</button>
        `;

        const main = document.querySelector('main');
        const inputSection = document.querySelector('.input-section');
        main.insertBefore(errorDiv, inputSection.nextSibling);

        errorDiv.scrollIntoView({ behavior: 'smooth' });
    }

    hideError() {
        const existingError = document.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new OptionsApp();
});