class OptionsCalculator {
    constructor() {
        this.strategies = {
            'iron-condor': this.ironCondor.bind(this),
            'iron-butterfly': this.ironButterfly.bind(this),
            'long-butterfly': this.longButterfly.bind(this),
            'short-butterfly': this.shortButterfly.bind(this),
            'bull-call-spread': this.bullCallSpread.bind(this),
            'bear-put-spread': this.bearPutSpread.bind(this),
            'long-straddle': this.longStraddle.bind(this),
            'short-straddle': this.shortStraddle.bind(this),
            'long-strangle': this.longStrangle.bind(this),
            'short-strangle': this.shortStrangle.bind(this)
        };
    }

    optimizeStrategy(strategyName, optionsChain, currentPrice) {
        console.log(`Optimizing ${strategyName} strategy for ${optionsChain.length} options`);

        if (!this.strategies[strategyName]) {
            throw new Error(`Strategy ${strategyName} not implemented`);
        }

        if (!optionsChain || optionsChain.length === 0) {
            throw new Error('No options data available');
        }

        const calls = optionsChain.filter(opt => opt.type === 'call').sort((a, b) => a.strike_price - b.strike_price);
        const puts = optionsChain.filter(opt => opt.type === 'put').sort((a, b) => a.strike_price - b.strike_price);

        console.log(`Found ${calls.length} calls and ${puts.length} puts`);

        if (calls.length === 0 && puts.length === 0) {
            throw new Error('No valid options contracts found');
        }

        const result = this.strategies[strategyName](calls, puts, currentPrice);

        if (!result) {
            console.log('Strategy function returned null, trying fallback...');
            return this.createFallbackStrategy(strategyName, calls, puts, currentPrice);
        }

        return result;
    }

    ironCondor(calls, puts, currentPrice) {
        let bestStrategy = null;
        let bestScore = -Infinity;
        let validCombinations = 0;

        if (calls.length < 2 || puts.length < 2) {
            console.log('Not enough options for Iron Condor');
            return null;
        }

        // Filter options to reasonable strikes around current price
        const filteredPuts = puts.filter(p =>
            p.strike_price >= (currentPrice * 0.85) && p.strike_price <= (currentPrice * 1.05)
        );
        const filteredCalls = calls.filter(c =>
            c.strike_price >= (currentPrice * 0.95) && c.strike_price <= (currentPrice * 1.15)
        );

        for (let i = 0; i < filteredPuts.length - 1; i++) {
            for (let j = i + 1; j < filteredPuts.length; j++) {
                for (let k = 0; k < filteredCalls.length - 1; k++) {
                    for (let l = k + 1; l < filteredCalls.length; l++) {
                        // Ensure proper Iron Condor structure: put spread below current price, call spread above
                        if (filteredPuts[j].strike_price < currentPrice &&
                            filteredCalls[k].strike_price > currentPrice &&
                            filteredPuts[j].strike_price < filteredCalls[k].strike_price) {
                            validCombinations++;
                            const strategy = {
                                legs: [
                                    { option: filteredPuts[i], action: 'buy', quantity: 1 },
                                    { option: filteredPuts[j], action: 'sell', quantity: 1 },
                                    { option: filteredCalls[k], action: 'sell', quantity: 1 },
                                    { option: filteredCalls[l], action: 'buy', quantity: 1 }
                                ]
                            };

                            const stats = this.calculateStrategyStats(strategy, currentPrice);
                            const score = this.scoreStrategy(stats, currentPrice);

                            if (score > bestScore) {
                                bestScore = score;
                                bestStrategy = { ...strategy, stats };
                            }
                        }
                    }
                }
            }
        }

        console.log(`Iron Condor: Found ${validCombinations} valid combinations`);
        return bestStrategy;
    }

    ironButterfly(calls, puts, currentPrice) {
        let bestStrategy = null;
        let bestScore = -Infinity;

        const atmIndex = this.findATMIndex(calls, currentPrice);

        for (let wing = 1; wing <= 5; wing++) {
            if (atmIndex - wing >= 0 && atmIndex + wing < calls.length &&
                atmIndex - wing >= 0 && atmIndex + wing < puts.length) {

                const strategy = {
                    legs: [
                        { option: calls[atmIndex - wing], action: 'buy', quantity: 1 },
                        { option: calls[atmIndex], action: 'sell', quantity: 2 },
                        { option: calls[atmIndex + wing], action: 'buy', quantity: 1 }
                    ]
                };

                const stats = this.calculateStrategyStats(strategy, currentPrice);
                const score = this.scoreStrategy(stats, currentPrice);

                if (score > bestScore) {
                    bestScore = score;
                    bestStrategy = { ...strategy, stats };
                }
            }
        }

        return bestStrategy;
    }

    longButterfly(calls, puts, currentPrice) {
        let bestStrategy = null;
        let bestScore = -Infinity;

        // Long butterfly spread: Buy low, Sell 2 middle, Buy high (all same type)
        // Try with calls first
        const callStrategy = this.findBestButterflySpread(calls, currentPrice, 'call', true);
        if (callStrategy) {
            const callStats = this.calculateStrategyStats(callStrategy, currentPrice);
            const callScore = this.scoreStrategy(callStats, currentPrice);
            if (callScore > bestScore) {
                bestScore = callScore;
                bestStrategy = { ...callStrategy, stats: callStats };
            }
        }

        // Try with puts
        const putStrategy = this.findBestButterflySpread(puts, currentPrice, 'put', true);
        if (putStrategy) {
            const putStats = this.calculateStrategyStats(putStrategy, currentPrice);
            const putScore = this.scoreStrategy(putStats, currentPrice);
            if (putScore > bestScore) {
                bestScore = putScore;
                bestStrategy = { ...putStrategy, stats: putStats };
            }
        }

        return bestStrategy;
    }

    shortButterfly(calls, puts, currentPrice) {
        let bestStrategy = null;
        let bestScore = -Infinity;

        // Short butterfly spread: Sell low, Buy 2 middle, Sell high (all same type)
        // Try with calls first
        const callStrategy = this.findBestButterflySpread(calls, currentPrice, 'call', false);
        if (callStrategy) {
            const callStats = this.calculateStrategyStats(callStrategy, currentPrice);
            const callScore = this.scoreStrategy(callStats, currentPrice);
            if (callScore > bestScore) {
                bestScore = callScore;
                bestStrategy = { ...callStrategy, stats: callStats };
            }
        }

        // Try with puts
        const putStrategy = this.findBestButterflySpread(puts, currentPrice, 'put', false);
        if (putStrategy) {
            const putStats = this.calculateStrategyStats(putStrategy, currentPrice);
            const putScore = this.scoreStrategy(putStats, currentPrice);
            if (putScore > bestScore) {
                bestScore = putScore;
                bestStrategy = { ...putStrategy, stats: putStats };
            }
        }

        return bestStrategy;
    }

    findBestButterflySpread(options, currentPrice, optionType, isLong) {
        let bestStrategy = null;
        let bestScore = -Infinity;

        // Filter options to reasonable strikes around current price
        const filteredOptions = options.filter(opt =>
            opt.strike_price >= (currentPrice * 0.85) && opt.strike_price <= (currentPrice * 1.15)
        );

        if (filteredOptions.length < 3) {
            return null;
        }

        // Find ATM or close to ATM for middle strike
        const atmIndex = this.findATMIndex(filteredOptions, currentPrice);

        // Try different wing sizes (distance from ATM strike)
        for (let wingSize = 1; wingSize <= Math.min(5, Math.floor(filteredOptions.length / 2)); wingSize++) {
            const lowIndex = atmIndex - wingSize;
            const highIndex = atmIndex + wingSize;

            if (lowIndex >= 0 && highIndex < filteredOptions.length) {
                const lowStrike = filteredOptions[lowIndex];
                const midStrike = filteredOptions[atmIndex];
                const highStrike = filteredOptions[highIndex];

                // Ensure equal spacing (approximately)
                const lowerSpread = midStrike.strike_price - lowStrike.strike_price;
                const upperSpread = highStrike.strike_price - midStrike.strike_price;

                // Allow some tolerance for spacing differences
                if (Math.abs(lowerSpread - upperSpread) <= Math.max(lowerSpread, upperSpread) * 0.2) {
                    const strategy = {
                        legs: isLong ? [
                            { option: lowStrike, action: 'buy', quantity: 1 },
                            { option: midStrike, action: 'sell', quantity: 2 },
                            { option: highStrike, action: 'buy', quantity: 1 }
                        ] : [
                            { option: lowStrike, action: 'sell', quantity: 1 },
                            { option: midStrike, action: 'buy', quantity: 2 },
                            { option: highStrike, action: 'sell', quantity: 1 }
                        ]
                    };

                    try {
                        const stats = this.calculateStrategyStats(strategy, currentPrice);
                        const score = this.scoreStrategy(stats, currentPrice);

                        if (score > bestScore) {
                            bestScore = score;
                            bestStrategy = strategy;
                        }
                    } catch (error) {
                        // Skip this combination if calculation fails
                        continue;
                    }
                }
            }
        }

        return bestStrategy;
    }

    bullCallSpread(calls, puts, currentPrice) {
        let bestStrategy = null;
        let bestScore = -Infinity;

        // Filter to reasonable strikes for bull call spread
        const filteredCalls = calls.filter(c =>
            c.strike_price >= (currentPrice * 0.95) && c.strike_price <= (currentPrice * 1.10)
        );

        for (let i = 0; i < filteredCalls.length - 1; i++) {
            for (let j = i + 1; j < filteredCalls.length; j++) {
                if (filteredCalls[i].strike_price <= currentPrice && filteredCalls[j].strike_price > filteredCalls[i].strike_price) {
                    const strategy = {
                        legs: [
                            { option: filteredCalls[i], action: 'buy', quantity: 1 },
                            { option: filteredCalls[j], action: 'sell', quantity: 1 }
                        ]
                    };

                    const stats = this.calculateStrategyStats(strategy, currentPrice);
                    const score = this.scoreStrategy(stats, currentPrice);

                    if (score > bestScore) {
                        bestScore = score;
                        bestStrategy = { ...strategy, stats };
                    }
                }
            }
        }

        return bestStrategy;
    }

    bearPutSpread(calls, puts, currentPrice) {
        let bestStrategy = null;
        let bestScore = -Infinity;

        for (let i = 0; i < puts.length - 1; i++) {
            for (let j = i + 1; j < puts.length; j++) {
                if (puts[j].strike_price > currentPrice && puts[j].strike_price > puts[i].strike_price) {
                    const strategy = {
                        legs: [
                            { option: puts[j], action: 'buy', quantity: 1 },
                            { option: puts[i], action: 'sell', quantity: 1 }
                        ]
                    };

                    const stats = this.calculateStrategyStats(strategy, currentPrice);
                    const score = this.scoreStrategy(stats, currentPrice);

                    if (score > bestScore) {
                        bestScore = score;
                        bestStrategy = { ...strategy, stats };
                    }
                }
            }
        }

        return bestStrategy;
    }

    longStraddle(calls, puts, currentPrice) {
        let bestStrategy = null;
        let bestScore = -Infinity;

        const atmCallIndex = this.findATMIndex(calls, currentPrice);
        const atmPutIndex = this.findATMIndex(puts, currentPrice);

        if (atmCallIndex !== -1 && atmPutIndex !== -1) {
            const strategy = {
                legs: [
                    { option: calls[atmCallIndex], action: 'buy', quantity: 1 },
                    { option: puts[atmPutIndex], action: 'buy', quantity: 1 }
                ]
            };

            const stats = this.calculateStrategyStats(strategy, currentPrice);
            bestStrategy = { ...strategy, stats };
        }

        return bestStrategy;
    }

    shortStraddle(calls, puts, currentPrice) {
        let bestStrategy = null;
        let bestScore = -Infinity;

        const atmCallIndex = this.findATMIndex(calls, currentPrice);
        const atmPutIndex = this.findATMIndex(puts, currentPrice);

        if (atmCallIndex !== -1 && atmPutIndex !== -1) {
            const strategy = {
                legs: [
                    { option: calls[atmCallIndex], action: 'sell', quantity: 1 },
                    { option: puts[atmPutIndex], action: 'sell', quantity: 1 }
                ]
            };

            const stats = this.calculateStrategyStats(strategy, currentPrice);
            bestStrategy = { ...strategy, stats };
        }

        return bestStrategy;
    }

    longStrangle(calls, puts, currentPrice) {
        let bestStrategy = null;
        let bestScore = -Infinity;

        for (let i = 0; i < calls.length; i++) {
            for (let j = 0; j < puts.length; j++) {
                if (calls[i].strike_price > currentPrice && puts[j].strike_price < currentPrice) {
                    const strategy = {
                        legs: [
                            { option: calls[i], action: 'buy', quantity: 1 },
                            { option: puts[j], action: 'buy', quantity: 1 }
                        ]
                    };

                    const stats = this.calculateStrategyStats(strategy, currentPrice);
                    const score = this.scoreStrategy(stats, currentPrice);

                    if (score > bestScore) {
                        bestScore = score;
                        bestStrategy = { ...strategy, stats };
                    }
                }
            }
        }

        return bestStrategy;
    }

    shortStrangle(calls, puts, currentPrice) {
        let bestStrategy = null;
        let bestScore = -Infinity;

        for (let i = 0; i < calls.length; i++) {
            for (let j = 0; j < puts.length; j++) {
                if (calls[i].strike_price > currentPrice && puts[j].strike_price < currentPrice) {
                    const strategy = {
                        legs: [
                            { option: calls[i], action: 'sell', quantity: 1 },
                            { option: puts[j], action: 'sell', quantity: 1 }
                        ]
                    };

                    const stats = this.calculateStrategyStats(strategy, currentPrice);
                    const score = this.scoreStrategy(stats, currentPrice);

                    if (score > bestScore) {
                        bestScore = score;
                        bestStrategy = { ...strategy, stats };
                    }
                }
            }
        }

        return bestStrategy;
    }

    findATMIndex(options, currentPrice) {
        let minDiff = Infinity;
        let index = -1;

        for (let i = 0; i < options.length; i++) {
            const diff = Math.abs(options[i].strike_price - currentPrice);
            if (diff < minDiff) {
                minDiff = diff;
                index = i;
            }
        }

        return index;
    }

    calculateStrategyStats(strategy, currentPrice) {
        // Calculate net premium paid/received at strategy entry
        const netPremium = this.calculateNetPremium(strategy, currentPrice);

        const priceRange = this.generatePriceRange(currentPrice);
        const plData = priceRange.map(price => ({
            price,
            pl: this.calculatePLAtPrice(strategy, price, netPremium)
        }));

        const maxProfit = Math.max(...plData.map(d => d.pl));
        const maxLoss = Math.min(...plData.map(d => d.pl));
        const breakevens = this.findBreakevens(plData);
        const netCredit = netPremium;
        const probabilityOfProfit = this.calculateProbabilityOfProfit(plData, currentPrice, strategy);

        return {
            maxProfit: maxProfit === Infinity ? 'Unlimited' : maxProfit.toFixed(2),
            maxLoss: maxLoss === -Infinity ? 'Unlimited' : Math.abs(maxLoss).toFixed(2),
            riskReward: maxLoss !== 0 ? (maxProfit / Math.abs(maxLoss)).toFixed(2) : 'N/A',
            breakevens: breakevens.map(be => be.toFixed(2)),
            netCredit: netCredit.toFixed(2),
            probabilityOfProfit: probabilityOfProfit.toFixed(1),
            plData
        };
    }

    generatePriceRange(currentPrice, range = 0.4) {
        const prices = [];
        const minPrice = currentPrice * (1 - range);
        const maxPrice = currentPrice * (1 + range);
        const step = (maxPrice - minPrice) / 100;

        for (let price = minPrice; price <= maxPrice; price += step) {
            prices.push(price);
        }

        return prices;
    }

    calculatePLAtPrice(strategy, stockPrice, netPremium) {
        let intrinsicValue = 0;

        // Calculate intrinsic value at expiration for all legs
        strategy.legs.forEach(leg => {
            const option = leg.option;
            const optionIntrinsic = option.type === 'call'
                ? Math.max(0, stockPrice - option.strike_price)
                : Math.max(0, option.strike_price - stockPrice);

            if (leg.action === 'buy') {
                intrinsicValue += optionIntrinsic * leg.quantity * 100;
            } else {
                intrinsicValue -= optionIntrinsic * leg.quantity * 100;
            }
        });

        // Total P/L = Intrinsic Value at expiration + Net Premium paid/received at entry
        return intrinsicValue + netPremium;
    }

    calculateNetPremium(strategy, currentPrice) {
        let netPremium = 0;

        strategy.legs.forEach(leg => {
            const option = leg.option;
            let premium;

            // Use real market data if available, prioritizing latestTrade.p
            if (option.premium && option.premium > 0) {
                premium = option.premium;
            } else if (option.bid > 0 && option.ask > 0) {
                premium = (option.bid + option.ask) / 2;
            } else if (option.bid > 0) {
                premium = option.bid;
            } else if (option.ask > 0) {
                premium = option.ask;
            } else {
                throw new Error(`No premium data available for option ${option.symbol}. Cannot calculate strategy without real market data.`);
            }

            // Buy = pay premium (negative), Sell = receive premium (positive)
            const multiplier = leg.action === 'buy' ? -1 : 1;
            netPremium += multiplier * premium * leg.quantity * 100;
        });

        return netPremium;
    }

    findBreakevens(plData) {
        const breakevens = [];

        for (let i = 0; i < plData.length - 1; i++) {
            if ((plData[i].pl <= 0 && plData[i + 1].pl > 0) ||
                (plData[i].pl > 0 && plData[i + 1].pl <= 0)) {

                const interpolatedPrice = plData[i].price +
                    (plData[i + 1].price - plData[i].price) *
                    (-plData[i].pl / (plData[i + 1].pl - plData[i].pl));

                breakevens.push(interpolatedPrice);
            }
        }

        return breakevens;
    }


    calculateProbabilityOfProfit(plData, currentPrice, strategy) {
        // TradingView methodology: Win rate is a relation of the sum of probabilities
        // for all green segments to the same sum for red segments

        const timeToExpiry = this.getTimeToExpiry(strategy) || 0.25; // Default to 3 months
        const impliedVol = this.getAverageImpliedVolatility(strategy) || 0.2; // Default to 20%

        console.log(`Calculating TradingView-style win rate with IV: ${impliedVol}, Time: ${timeToExpiry} years`);

        // Calculate standard deviation of price movements at expiration
        const priceStdDev = currentPrice * impliedVol * Math.sqrt(timeToExpiry);

        let greenSegmentsProbability = 0;
        let redSegmentsProbability = 0;

        // For each price point, calculate probability weight and categorize as green/red
        for (let i = 0; i < plData.length; i++) {
            const price = plData[i].price;
            const pl = plData[i].pl;

            // Calculate probability density for this price using normal distribution
            // Centered at current price with volatility-based standard deviation
            const priceDiff = price - currentPrice;
            const exponent = -0.5 * Math.pow(priceDiff / priceStdDev, 2);
            const probabilityWeight = Math.exp(exponent);

            if (pl > 0) {
                // Green segment (profitable)
                greenSegmentsProbability += probabilityWeight;
            } else {
                // Red segment (loss)
                redSegmentsProbability += probabilityWeight;
            }
        }

        // Calculate win rate as ratio of green probability to total probability
        const totalProbability = greenSegmentsProbability + redSegmentsProbability;
        const winRate = totalProbability > 0 ? (greenSegmentsProbability / totalProbability) * 100 : 0;

        console.log(`Green segments: ${(greenSegmentsProbability / totalProbability * 100).toFixed(1)}%`);
        console.log(`Red segments: ${(redSegmentsProbability / totalProbability * 100).toFixed(1)}%`);
        console.log(`Win rate: ${winRate.toFixed(1)}%`);

        return Math.min(100, Math.max(0, winRate));
    }

    getTimeToExpiry(strategy) {
        // Get time to expiration from the first option leg
        if (!strategy.legs || strategy.legs.length === 0) return 0;

        const expirationDate = new Date(strategy.legs[0].option.expiration_date);
        const now = new Date();
        const timeDiff = expirationDate - now;
        const daysToExpiry = timeDiff / (1000 * 60 * 60 * 24);

        return Math.max(0, daysToExpiry / 365); // Convert to years
    }

    getAverageImpliedVolatility(strategy) {
        // Calculate weighted average implied volatility from all legs
        if (!strategy.legs || strategy.legs.length === 0) return 0.2; // Default 20%

        let totalIV = 0;
        let validLegs = 0;

        strategy.legs.forEach(leg => {
            if (leg.option.implied_volatility && leg.option.implied_volatility > 0) {
                totalIV += leg.option.implied_volatility;
                validLegs++;
            }
        });

        return validLegs > 0 ? totalIV / validLegs : 0.2; // Default 20% if no IV data
    }

    findProfitZones(plData) {
        // Find continuous zones where P/L > 0
        const zones = [];
        let currentZone = null;

        for (let i = 0; i < plData.length; i++) {
            if (plData[i].pl > 0) {
                if (!currentZone) {
                    // Start new profit zone
                    currentZone = { startPrice: plData[i].price, endPrice: plData[i].price };
                } else {
                    // Extend current zone
                    currentZone.endPrice = plData[i].price;
                }
            } else {
                if (currentZone) {
                    // End current zone
                    zones.push(currentZone);
                    currentZone = null;
                }
            }
        }

        // Don't forget the last zone if it ends with profit
        if (currentZone) {
            zones.push(currentZone);
        }

        return zones;
    }

    calculateZoneProbability(startPrice, endPrice, currentPrice, impliedVol, timeToExpiry) {
        // Calculate probability using cumulative normal distribution
        // P(S_T in [startPrice, endPrice]) where S_T follows log-normal distribution

        const riskFreeRate = 0.05; // Assume 5% risk-free rate

        // Calculate d1 and d2 for both bounds
        const d1_start = (Math.log(startPrice / currentPrice) + (riskFreeRate + 0.5 * impliedVol * impliedVol) * timeToExpiry) /
                        (impliedVol * Math.sqrt(timeToExpiry));
        const d1_end = (Math.log(endPrice / currentPrice) + (riskFreeRate + 0.5 * impliedVol * impliedVol) * timeToExpiry) /
                      (impliedVol * Math.sqrt(timeToExpiry));

        // Probability is N(d1_end) - N(d1_start) where N is cumulative normal distribution
        const prob_end = this.normalCDF(d1_end);
        const prob_start = this.normalCDF(d1_start);

        return Math.max(0, prob_end - prob_start);
    }

    calculateSimpleProbability(plData) {
        // Fallback simple calculation
        const profitablePoints = plData.filter(point => point.pl > 0).length;
        const totalPoints = plData.length;

        if (totalPoints === 0) return 0;

        return Math.min(95, Math.max(5, (profitablePoints / totalPoints) * 100));
    }

    scoreStrategy(stats, currentPrice) {
        const maxProfit = parseFloat(stats.maxProfit) || 0;
        const maxLoss = parseFloat(stats.maxLoss) || 1;
        const riskReward = parseFloat(stats.riskReward) || 0;
        const probabilityOfProfit = parseFloat(stats.probabilityOfProfit) || 0;

        // Penalize strategies with extreme risk
        const riskPenalty = maxLoss > (currentPrice * 0.2) ? -50 : 0;

        // Reward balanced risk/reward ratios
        const balanceBonus = (riskReward >= 0.5 && riskReward <= 3.0) ? 20 : 0;

        // Reward higher probability of profit
        const probabilityBonus = probabilityOfProfit * 0.5;

        // Penalize very low probability strategies
        const lowProbabilityPenalty = probabilityOfProfit < 30 ? -30 : 0;

        // Consider profit efficiency (profit relative to risk)
        const profitEfficiency = maxLoss > 0 ? (maxProfit / maxLoss) : 0;
        const efficiencyBonus = Math.min(profitEfficiency * 10, 50);

        // Base score focusing on realistic returns
        const baseScore = (maxProfit * 0.3) + (riskReward * 0.4) + probabilityBonus;

        return baseScore + balanceBonus + efficiencyBonus + riskPenalty + lowProbabilityPenalty;
    }

    createFallbackStrategy(strategyName, calls, puts, currentPrice) {
        console.log(`Creating fallback strategy for ${strategyName}`);

        // Simple fallback: create a basic strategy based on available options
        switch(strategyName) {
            case 'long-straddle':
            case 'short-straddle':
                if (calls.length > 0 && puts.length > 0) {
                    const atmCall = this.findClosestToATM(calls, currentPrice);
                    const atmPut = this.findClosestToATM(puts, currentPrice);
                    const action = strategyName === 'long-straddle' ? 'buy' : 'sell';

                    const strategy = {
                        legs: [
                            { option: atmCall, action: action, quantity: 1 },
                            { option: atmPut, action: action, quantity: 1 }
                        ]
                    };

                    const stats = this.calculateStrategyStats(strategy, currentPrice);
                    return { ...strategy, stats };
                }
                break;

            case 'bull-call-spread':
                if (calls.length >= 2) {
                    const lowStrike = calls[Math.floor(calls.length * 0.3)];
                    const highStrike = calls[Math.floor(calls.length * 0.7)];

                    const strategy = {
                        legs: [
                            { option: lowStrike, action: 'buy', quantity: 1 },
                            { option: highStrike, action: 'sell', quantity: 1 }
                        ]
                    };

                    const stats = this.calculateStrategyStats(strategy, currentPrice);
                    return { ...strategy, stats };
                }
                break;

            case 'bear-put-spread':
                if (puts.length >= 2) {
                    const highStrike = puts[Math.floor(puts.length * 0.7)];
                    const lowStrike = puts[Math.floor(puts.length * 0.3)];

                    const strategy = {
                        legs: [
                            { option: highStrike, action: 'buy', quantity: 1 },
                            { option: lowStrike, action: 'sell', quantity: 1 }
                        ]
                    };

                    const stats = this.calculateStrategyStats(strategy, currentPrice);
                    return { ...strategy, stats };
                }
                break;

            default:
                // For complex strategies like iron condor, try a simpler version
                if (calls.length >= 2 && puts.length >= 2) {
                    const strategy = {
                        legs: [
                            { option: puts[0], action: 'buy', quantity: 1 },
                            { option: puts[Math.floor(puts.length/2)], action: 'sell', quantity: 1 },
                            { option: calls[Math.floor(calls.length/2)], action: 'sell', quantity: 1 },
                            { option: calls[calls.length-1], action: 'buy', quantity: 1 }
                        ]
                    };

                    const stats = this.calculateStrategyStats(strategy, currentPrice);
                    return { ...strategy, stats };
                }
        }

        return null;
    }

    estimateOptionPremium(option, currentStockPrice) {
        // Simple Black-Scholes approximation for educational purposes
        const strike = option.strike_price;
        const currentPrice = currentStockPrice;
        const timeToExpiry = this.calculateTimeToExpiry(option.expiration_date);
        const volatility = 0.25; // Assume 25% implied volatility
        const riskFreeRate = 0.05; // Assume 5% risk-free rate

        let intrinsicValue = 0;
        let timeValue = 0;

        if (option.type === 'call') {
            intrinsicValue = Math.max(0, currentPrice - strike);
            // Simplified time value calculation
            timeValue = Math.max(0.05, (strike * volatility * Math.sqrt(timeToExpiry) * 0.4));
        } else {
            intrinsicValue = Math.max(0, strike - currentPrice);
            // Simplified time value calculation
            timeValue = Math.max(0.05, (strike * volatility * Math.sqrt(timeToExpiry) * 0.4));
        }

        return intrinsicValue + timeValue;
    }

    calculateTimeToExpiry(expirationDate) {
        const expiry = new Date(expirationDate);
        const now = new Date();
        const timeDiff = expiry.getTime() - now.getTime();
        const daysToExpiry = timeDiff / (1000 * 3600 * 24);
        return Math.max(1, daysToExpiry) / 365; // Convert to years
    }

    findClosestToATM(options, currentPrice) {
        return options.reduce((closest, option) => {
            const currentDiff = Math.abs(option.strike_price - currentPrice);
            const closestDiff = Math.abs(closest.strike_price - currentPrice);
            return currentDiff < closestDiff ? option : closest;
        });
    }
}