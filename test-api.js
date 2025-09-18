const fetch = require('node-fetch');
require('dotenv').config();

async function testOptionsChain() {
    const symbol = 'AAPL';
    const daysToExpiration = 30;

    // Calculate target date (30 days from now)
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + daysToExpiration);
    const expirationDate = targetDate.toISOString().split('T')[0];

    console.log(`Testing options chain for ${symbol} with target expiration: ${expirationDate}`);

    try {
        // Test the /v2/options/contracts endpoint
        const endpoint = '/v2/options/contracts';
        const params = new URLSearchParams({
            underlying_symbols: symbol,
            status: 'active'
        });

        // Add expiration date filtering
        const startDate = new Date(expirationDate);
        const endDate = new Date(expirationDate);
        endDate.setDate(endDate.getDate() + 90);

        const startDateStr = startDate.toISOString().split('T')[0];
        const endDateStr = endDate.toISOString().split('T')[0];

        params.append('expiration_date_gte', startDateStr);
        params.append('expiration_date_lte', endDateStr);

        console.log(`Date range: ${startDateStr} to ${endDateStr}`);

        const url = `https://paper-api.alpaca.markets${endpoint}?${params}`;
        console.log(`Making request to: ${url}`);

        const response = await fetch(url, {
            headers: {
                'APCA-API-KEY-ID': process.env.ALPACA_API_KEY,
                'APCA-API-SECRET-KEY': process.env.ALPACA_API_SECRET
            }
        });

        console.log(`Response status: ${response.status}`);

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`API Error: ${response.status} - ${errorText}`);
            return;
        }

        const data = await response.json();
        console.log(`Received ${data.option_contracts?.length || 0} option contracts`);

        if (data.option_contracts && data.option_contracts.length > 0) {
            // Group by expiration date
            const expirationGroups = {};
            data.option_contracts.forEach(contract => {
                const expDate = contract.expiration_date;
                if (!expirationGroups[expDate]) {
                    expirationGroups[expDate] = 0;
                }
                expirationGroups[expDate]++;
            });

            console.log('\nExpiration dates found:');
            Object.keys(expirationGroups).sort().forEach(expDate => {
                const daysDiff = Math.ceil((new Date(expDate) - new Date()) / (1000 * 60 * 60 * 24));
                console.log(`  ${expDate}: ${expirationGroups[expDate]} contracts (${daysDiff} days from now)`);
            });

            // Show the closest future expiration
            const futureExpirations = Object.keys(expirationGroups).filter(expDate => new Date(expDate) >= new Date(expirationDate));
            if (futureExpirations.length > 0) {
                const closest = futureExpirations.sort((a, b) => new Date(a) - new Date(b))[0];
                console.log(`\nClosest future expiration to target (${expirationDate}): ${closest}`);
            } else {
                console.log(`\nNo future expirations found at or after target date: ${expirationDate}`);
            }
        }

    } catch (error) {
        console.error('Error testing options chain:', error);
    }
}

testOptionsChain();