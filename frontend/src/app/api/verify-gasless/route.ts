import { NextResponse } from 'next/server';
import { createWalletClient, createPublicClient, http, verifyTypedData } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { ESCROW_ADDRESS, ESCROW_ABI } from '@/constants';

// Env variables
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const cronosTestnet = {
    id: 338,
    name: 'Cronos Testnet',
    nativeCurrency: { name: 'tCRO', symbol: 'tCRO', decimals: 18 },
    rpcUrls: {
        default: { http: ['https://evm-t3.cronos.org/'] },
    },
};

export async function POST(req: Request) {
    const {
        brandAddress,
        signature,
        campaignId,
        creatorAddress,
        isVerified,
        payoutPercent,
        deadline,
        nonce
    } = await req.json();

    try {
        if (!PRIVATE_KEY) throw new Error("Server config error: Missing PRIVATE_KEY");

        // 1. Verify the Brand's Signature off-chain
        // This ensures THEY authorized this verification action
        const domain = {
            name: 'CreatorConnect',
            version: '1',
            chainId: 338,
            verifyingContract: ESCROW_ADDRESS as `0x${string}`,
        };

        const types = {
            VerifySubmission: [
                { name: 'campaignId', type: 'uint256' },
                { name: 'creator', type: 'address' },
                { name: 'isVerified', type: 'bool' },
                { name: 'payoutPercent', type: 'uint256' },
                { name: 'nonce', type: 'uint256' },
                { name: 'deadline', type: 'uint256' },
            ],
        };

        const message = {
            campaignId: BigInt(campaignId),
            creator: creatorAddress as `0x${string}`,
            isVerified: isVerified,
            payoutPercent: BigInt(payoutPercent),
            nonce: BigInt(nonce),
            deadline: BigInt(deadline),
        };

        const isValid = await verifyTypedData({
            address: brandAddress as `0x${string}`,
            domain,
            types,
            primaryType: 'VerifySubmission',
            message,
            signature,
        });

        if (!isValid) {
            return NextResponse.json({ success: false, error: "Invalid Signature" }, { status: 401 });
        }

        if (BigInt(deadline) < BigInt(Math.floor(Date.now() / 1000))) {
            return NextResponse.json({ success: false, error: "Signature Expired" }, { status: 400 });
        }

        // 2. Execute Transaction on-chain (Server pays gas)
        console.log(`[x402] 🛡️ Relaying Verification for Camp #${campaignId} -> Creator ${creatorAddress}`);

        const account = privateKeyToAccount(PRIVATE_KEY as `0x${string}`);
        const walletClient = createWalletClient({
            account,
            chain: cronosTestnet,
            transport: http('https://evm-t3.cronos.org/'),
        });
        const publicClient = createPublicClient({
            chain: cronosTestnet,
            transport: http('https://evm-t3.cronos.org/'),
        });

        const tx = await walletClient.writeContract({
            address: ESCROW_ADDRESS as `0x${string}`,
            abi: ESCROW_ABI,
            functionName: 'verifyAndRelease',
            args: [
                BigInt(campaignId),
                creatorAddress as `0x${string}`,
                isVerified,
                BigInt(payoutPercent)
            ],
            gas: BigInt(300000), // Explicit Gas
        });

        await publicClient.waitForTransactionReceipt({ hash: tx });
        console.log('[x402] ✅ Verification Confirmed:', tx);

        return NextResponse.json({
            success: true,
            txHash: tx,
            message: "Verification relayed successfully!"
        });

    } catch (err: any) {
        console.error('[x402] Verification Relay Error:', err);
        return NextResponse.json({ success: false, error: err.message || "Unknown error" }, { status: 500 });
    }
}
