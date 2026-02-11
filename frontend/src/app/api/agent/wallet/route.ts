import { NextResponse } from 'next/server';
import { Coinbase, Wallet } from '@coinbase/coinbase-sdk';

// Initialize CDP SDK
const apiKeyName = process.env.CDP_API_KEY_NAME || '';
const apiKeyPrivateKey = process.env.CDP_API_KEY_PRIVATE_KEY?.replace(/\\n/g, '\n') || '';

if (apiKeyName && apiKeyPrivateKey) {
    Coinbase.configure({ apiKeyName, privateKey: apiKeyPrivateKey });
}

export async function GET() {
    try {
        if (!apiKeyName || !apiKeyPrivateKey) {
            return NextResponse.json({
                error: 'CDP API keys not configured. Please set CDP_API_KEY_NAME and CDP_API_KEY_PRIVATE_KEY.'
            }, { status: 500 });
        }

        // Create or load the agent's wallet
        // In a real production app, you'd persist the wallet ID and seed
        const wallet = await Wallet.create({ networkId: Coinbase.networks.EthereumMainnet }); // Adjust as needed

        const address = await wallet.getDefaultAddress();

        return NextResponse.json({
            status: 'success',
            walletId: wallet.getId(),
            address: address.id,
            network: wallet.getNetworkId(),
        });

    } catch (error: any) {
        console.error('[CDP Wallet] Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
