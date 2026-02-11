import { NextResponse } from 'next/server';
import { createWalletClient, createPublicClient, http, parseSignature } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { ESCROW_ADDRESS, ESCROW_ABI, USDC_ADDRESS, USDC_ABI } from '@/constants';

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

const EIP2612_ABI = [{
    inputs: [
        { name: "owner", type: "address" },
        { name: "spender", type: "address" },
        { name: "value", type: "uint256" },
        { name: "deadline", type: "uint256" },
        { name: "v", type: "uint8" },
        { name: "r", type: "bytes32" },
        { name: "s", type: "bytes32" }
    ],
    name: "permit",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
}] as const;

export async function POST(req: Request) {
    const {
        brandAddress,
        permitSignature,
        permitDeadline,
        permitValue,
        campaignDetails,
        rewardPerCreator,
        maxCreators,
        durationDays,
    } = await req.json();

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
        async start(controller) {
            const sendUpdate = (step: string, data?: any) => {
                controller.enqueue(encoder.encode(JSON.stringify({ step, ...data }) + '\n'));
            };

            try {
                // Create wallet client for our server (acting as the facilitator)
                const facilitatorAccount = privateKeyToAccount(PRIVATE_KEY as `0x${string}`);

                const walletClient = createWalletClient({
                    account: facilitatorAccount,
                    chain: cronosTestnet,
                    transport: http('https://evm-t3.cronos.org/'),
                });

                const publicClient = createPublicClient({
                    chain: cronosTestnet,
                    transport: http('https://evm-t3.cronos.org/'),
                });

                // 1. Submit the Permit (User signed off-chain, we submit on-chain)
                sendUpdate('PERMIT_SUBMITTING');

                // Parse signature
                const signature = permitSignature.startsWith('0x') ? permitSignature.slice(2) : permitSignature;
                const r = `0x${signature.slice(0, 64)}` as `0x${string}`;
                const s = `0x${signature.slice(64, 128)}` as `0x${string}`;
                const v = parseInt(signature.slice(128, 130), 16);

                console.log('[x402] 1️⃣ Submitting Permit...');
                const permitTx = await walletClient.writeContract({
                    address: USDC_ADDRESS as `0x${string}`,
                    abi: EIP2612_ABI, // Using local ABI with permit
                    functionName: 'permit',
                    args: [
                        brandAddress as `0x${string}`,
                        ESCROW_ADDRESS as `0x${string}`,
                        BigInt(permitValue),
                        BigInt(permitDeadline),
                        v,
                        r,
                        s
                    ],
                    gas: BigInt(500000), // Explicit gas limit to avoid estimation errors on testnet
                });

                sendUpdate('PERMIT_SUBMITTED', { hash: permitTx });

                console.log('[x402] ⏳ Waiting for Permit Confirmation...');
                await publicClient.waitForTransactionReceipt({ hash: permitTx });
                console.log('[x402] ✅ Permit Confirmed:', permitTx);

                sendUpdate('PERMIT_CONFIRMED');

                // 2. Create Campaign (We execute this, but using the funds we just permitted)
                sendUpdate('CAMPAIGN_SUBMITTING');

                console.log('[x402] 2️⃣ Creating Campaign...');
                const createTx = await walletClient.writeContract({
                    address: ESCROW_ADDRESS as `0x${string}`,
                    abi: ESCROW_ABI,
                    functionName: 'createCampaign',
                    args: [
                        JSON.stringify({ ...campaignDetails, brandAddress }), // Inject brandAddress for frontend ownership tracking
                        BigInt(rewardPerCreator),
                        BigInt(maxCreators),
                        BigInt(durationDays),
                    ],
                    gas: BigInt(500000), // Explicit gas limit
                });

                sendUpdate('CAMPAIGN_SUBMITTED', { hash: createTx });

                await publicClient.waitForTransactionReceipt({ hash: createTx });
                console.log('[x402] ✅ Campaign Created:', createTx);

                sendUpdate('CAMPAIGN_CONFIRMED');
                sendUpdate('SUCCESS', {
                    txHash: createTx,
                    permitTxHash: permitTx,
                    message: "Gasless creation successful! (Relayed by server)"
                });

                controller.close();

            } catch (err: any) {
                console.error('[x402] Gasless creation error:', err);
                sendUpdate('ERROR', { error: err.message || "Unknown error" });
                controller.close();
            }
        }
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
        },
    });
}
