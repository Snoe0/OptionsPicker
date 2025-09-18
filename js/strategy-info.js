class StrategyInfo {
    constructor() {
        this.strategies = {
            'iron-condor': {
                name: 'Iron Condor',
                overview: 'A neutral strategy that profits from low volatility by selling an out-of-the-money put spread and an out-of-the-money call spread simultaneously. Best used when you expect the stock to trade within a specific range.',
                whenToUse: [
                    'Stock is trading sideways with low volatility',
                    'High implied volatility (premium rich environment)',
                    'Earnings or events have passed',
                    'Neutral to slightly bullish/bearish outlook'
                ],
                exitStrategies: [
                    'Close at 25-50% of max profit',
                    'Exit at 2-3x premium collected if losing',
                    'Close early if volatility spikes significantly',
                    'Roll untested side if breached with time remaining'
                ],
                riskManagement: [
                    'Size position to risk only 2-5% of account',
                    'Set stop loss at 2-3x premium collected',
                    'Monitor implied volatility changes',
                    'Close if stock breaks out of expected range with momentum'
                ]
            },
            'iron-butterfly': {
                name: 'Iron Butterfly',
                overview: 'A neutral strategy that profits when the stock stays very close to the short strike price. More precise than an iron condor but with higher profit potential if the stock stays at the target price.',
                whenToUse: [
                    'Strong conviction stock will stay at current price',
                    'Very low volatility expected',
                    'High implied volatility environment',
                    'Near expiration with stock at desired price'
                ],
                exitStrategies: [
                    'Close at 25-50% of max profit',
                    'Exit quickly if stock moves away from center strike',
                    'Consider closing one side if directional move occurs',
                    'Close before expiration to avoid pin risk'
                ],
                riskManagement: [
                    'Higher risk than iron condor - size smaller',
                    'Set tight stop loss if stock moves beyond wings',
                    'Monitor pin risk near expiration',
                    'Be prepared to manage assignment risk'
                ]
            },
            'long-butterfly': {
                name: 'Long Butterfly Spread',
                overview: 'A neutral strategy using three strikes of the same option type: buy one low strike, sell two middle strikes, buy one high strike. Profits when stock stays near the middle strike at expiration.',
                whenToUse: [
                    'Strong conviction stock will stay at middle strike',
                    'Low volatility expected',
                    'Cheaper alternative to short straddle',
                    'Limited risk neutral play'
                ],
                exitStrategies: [
                    'Close at 50-75% of max profit',
                    'Exit if stock moves significantly away from center',
                    'Close before time decay accelerates',
                    'Take profits early rather than hold to expiration'
                ],
                riskManagement: [
                    'Maximum loss is limited to net premium paid',
                    'Time decay works against position initially',
                    'Monitor for early assignment on short legs',
                    'Consider rolling if profitable early'
                ]
            },
            'short-butterfly': {
                name: 'Short Butterfly Spread',
                overview: 'A volatility strategy using three strikes: sell one low strike, buy two middle strikes, sell one high strike. Profits when stock moves away from the middle strike.',
                whenToUse: [
                    'Expect significant price movement in either direction',
                    'Stock stuck in narrow range but breakout expected',
                    'Volatility is low but expected to increase',
                    'Alternative to long straddle with defined risk'
                ],
                exitStrategies: [
                    'Close at 25-50% of premium collected',
                    'Exit if volatility decreases significantly',
                    'Close losing side if strong directional move',
                    'Take profits on any significant move away from center'
                ],
                riskManagement: [
                    'Maximum profit is limited to net premium received',
                    'Time decay works in favor initially',
                    'Watch for pin risk at middle strike',
                    'Consider converting to other strategies if needed'
                ]
            },
            'bull-call-spread': {
                name: 'Bull Call Spread',
                overview: 'A moderately bullish strategy that involves buying a call and selling a higher strike call. Provides limited profit potential with reduced cost compared to buying calls outright.',
                whenToUse: [
                    'Moderately bullish outlook on the stock',
                    'High implied volatility (reduce cost)',
                    'Limited capital available for directional plays',
                    'Expect gradual price appreciation'
                ],
                exitStrategies: [
                    'Close at 50-75% of max profit',
                    'Exit if stock breaks below lower strike',
                    'Take profits before expiration theta decay',
                    'Roll up and out if very profitable early'
                ],
                riskManagement: [
                    'Maximum loss is premium paid',
                    'Exit if underlying trend changes',
                    'Monitor time decay acceleration',
                    'Consider rolling before expiration'
                ]
            },
            'bear-put-spread': {
                name: 'Bear Put Spread',
                overview: 'A moderately bearish strategy that involves buying a put and selling a lower strike put. Provides limited profit potential with reduced cost compared to buying puts outright.',
                whenToUse: [
                    'Moderately bearish outlook on the stock',
                    'High implied volatility (reduce cost)',
                    'Limited capital for directional plays',
                    'Expect gradual price decline'
                ],
                exitStrategies: [
                    'Close at 50-75% of max profit',
                    'Exit if stock breaks above higher strike',
                    'Take profits before theta decay acceleration',
                    'Roll down and out if very profitable early'
                ],
                riskManagement: [
                    'Maximum loss is premium paid',
                    'Exit if underlying trend changes to bullish',
                    'Monitor time decay on long put',
                    'Consider closing before expiration'
                ]
            },
            'long-straddle': {
                name: 'Long Straddle',
                overview: 'A volatility strategy that profits from large price movements in either direction. Involves buying both a call and put at the same strike price, typically at-the-money.',
                whenToUse: [
                    'Expecting large price movement but unsure of direction',
                    'Before earnings announcements or FDA approvals',
                    'Low implied volatility (cheap options)',
                    'Binary events with uncertain outcomes'
                ],
                exitStrategies: [
                    'Close when profit target reached (often 100%+)',
                    'Exit one leg if strong directional move occurs',
                    'Close before volatility crush after events',
                    'Roll strikes if profitable but need more time'
                ],
                riskManagement: [
                    'Maximum loss is total premium paid',
                    'Time decay accelerates near expiration',
                    'Monitor implied volatility changes closely',
                    'Exit quickly after binary events resolve'
                ]
            },
            'short-straddle': {
                name: 'Short Straddle',
                overview: 'A volatility strategy that profits when the stock stays near the strike price. Involves selling both a call and put at the same strike, collecting premium from high volatility.',
                whenToUse: [
                    'High implied volatility environment',
                    'Expect stock to stay range-bound',
                    'After major events when volatility will decline',
                    'Strong mean reversion expected'
                ],
                exitStrategies: [
                    'Close at 25-50% of premium collected',
                    'Exit quickly if stock moves beyond strikes',
                    'Buy back cheaper leg if one side worthless',
                    'Close before volatility expansion'
                ],
                riskManagement: [
                    'Unlimited risk - use stop losses',
                    'Monitor closely for breakouts',
                    'Consider converting to iron condor for risk reduction',
                    'Be prepared for assignment at expiration'
                ]
            },
            'long-strangle': {
                name: 'Long Strangle',
                overview: 'A volatility strategy similar to straddle but with different strike prices - typically out-of-the-money call and put. Cheaper than straddle but requires larger moves to profit.',
                whenToUse: [
                    'Expecting large price movement but unsure of direction',
                    'Lower cost alternative to straddle',
                    'Before binary events with uncertain outcomes',
                    'When at-the-money options are too expensive'
                ],
                exitStrategies: [
                    'Close when profit target reached',
                    'Exit profitable leg if strong directional move',
                    'Close before volatility crush',
                    'Roll strikes if needed for more time'
                ],
                riskManagement: [
                    'Maximum loss is total premium paid',
                    'Requires larger moves than straddle to profit',
                    'Time decay hurts position',
                    'Monitor volatility changes carefully'
                ]
            },
            'short-strangle': {
                name: 'Short Strangle',
                overview: 'A volatility strategy that profits when stock stays between the two strike prices. Involves selling an out-of-the-money call and put, collecting premium from high volatility.',
                whenToUse: [
                    'High implied volatility environment',
                    'Expect stock to stay within wide range',
                    'After earnings when volatility will decline',
                    'Strong support and resistance levels exist'
                ],
                exitStrategies: [
                    'Close at 25-50% of premium collected',
                    'Exit if stock approaches either strike',
                    'Buy back threatened side if needed',
                    'Close before volatility expansion events'
                ],
                riskManagement: [
                    'Unlimited risk on both sides',
                    'Use wide stop losses or convert to iron condor',
                    'Monitor technical levels and trend changes',
                    'Size position appropriately for risk tolerance'
                ]
            }
        };
    }

    getStrategyInfo(strategyKey) {
        return this.strategies[strategyKey] || null;
    }

    generateDescription(strategyKey) {
        const info = this.getStrategyInfo(strategyKey);
        if (!info) return '';

        return `
            <h3>${info.name} Strategy</h3>
            <div class="strategy-overview">${info.overview}</div>
            <div class="strategy-details">
                <div class="strategy-detail-box">
                    <h4>When to Use</h4>
                    <ul>
                        ${info.whenToUse.map(item => `<li>${item}</li>`).join('')}
                    </ul>
                </div>
                <div class="strategy-detail-box">
                    <h4>Exit Strategies</h4>
                    <ul>
                        ${info.exitStrategies.map(item => `<li>${item}</li>`).join('')}
                    </ul>
                </div>
                <div class="strategy-detail-box">
                    <h4>Risk Management</h4>
                    <ul>
                        ${info.riskManagement.map(item => `<li>${item}</li>`).join('')}
                    </ul>
                </div>
            </div>
        `;
    }
}