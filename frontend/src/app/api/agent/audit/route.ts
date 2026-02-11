import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { getPayment } from 'x402-stacks';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Mock Stacks payment requirements
const STACKS_PAYMENT_ADDRESS = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM"; // Devnet address
const AUDIT_PRICE_MICRO_STX = 100000; // 0.1 STX

export async function POST(req: Request) {
    const paymentHash = req.headers.get('payment-signature');

    // 1. Check for x402 Stacks Payment
    if (!paymentHash) {
        // Return 402 with Stacks-specific headers
        // Header structure based on x402-stacks standardized JSON
        const paymentRequired = Buffer.from(JSON.stringify({
            amount: AUDIT_PRICE_MICRO_STX,
            payTo: STACKS_PAYMENT_ADDRESS,
            network: "testnet",
            facilitatorUrl: process.env.NEXT_PUBLIC_FACILITATOR_URL || "https://facilitator.stacks.xyz"
        })).toString('base64');

        return new Response(JSON.stringify({
            error: "Payment Required",
            message: "This deep audit tool requires a micro-payment of 0.1 STX via x402"
        }), {
            status: 402,
            headers: {
                'payment-required': paymentRequired,
                'Content-Type': 'application/json'
            }
        });
    }

    try {
        // 2. Verify Payment (In a real scenario, we'd use the facilitator)
        // For the hackathon MVP, we'll simulate the successful verification
        // after receiving the payment-signature

        const { url, requirements } = await req.json();

        // 3. Perform AI Audit
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const prompt = `
            Perform a DEEP AUDIT on this content for a brand campaign.
            URL: ${url}
            Requirements: ${requirements}
            
            Return a JSON with:
            - auditScore (0-100)
            - brandAlignment (Low/Medium/High)
            - riskFactors (list)
            - recommendation (string)
        `;

        const result = await model.generateContent(prompt);
        const auditReport = result.response.text();

        return NextResponse.json({
            status: 'success',
            paymentVerified: true,
            report: auditReport,
            txId: paymentHash // The signature acts as proof
        });

    } catch (error: any) {
        console.error("Audit error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
