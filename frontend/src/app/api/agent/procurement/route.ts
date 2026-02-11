import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

export async function POST(req: Request) {
    const trace: any[] = [];

    const addToTrace = (step: string, detail: any) => {
        console.log(`[Agent Trace] ${step}:`, detail);
        trace.push({ step, detail, timestamp: Date.now() });
    };

    try {
        const { creatorAddress, contentUrl } = await req.json();

        addToTrace('Brain Start', 'Analyzing Stacks ecosystem for profitable campaigns...');

        // 1. Discovery (Mocking Stacks-based campaign fetch)
        const mockCampaigns = [
            { id: 1, title: 'Hiro Wallet Promo', budget: 50, rewardIn: 'STX', requirements: 'Create a thread about Hiro wallet' },
            { id: 2, title: 'sBTC Launchpad', budget: 200, rewardIn: 'sBTC', requirements: 'Explain sBTC peg mechanics' }
        ];
        addToTrace('Discovery', `Found ${mockCampaigns.length} Stacks campaigns.`);

        // 2. Reasoning
        if (!genAI) throw new Error('AI Unavailable');
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        const decisionPrompt = `
            Agent Context: Stacks (Bitcoin L2) Creator Agent
            Creator: ${creatorAddress}
            Proposed Content: ${contentUrl}
            Available Campaigns: ${JSON.stringify(mockCampaigns)}
            
            Evaluate ROI based on STX/sBTC rewards.
            Return JSON: { "targetCampaignId": number, "reasoning": "string" }
        `;

        const decisionResult = await model.generateContent(decisionPrompt);
        const decision = JSON.parse(decisionResult.response.text().replace(/```json\n?|\n?```/g, '').trim());
        addToTrace('Reasoning', decision.reasoning);

        // 3. Tool Chaining: x402 Stacks Payment
        addToTrace('Tool Call', 'Initiating Paid Audit via x402-stacks...');
        // Simulation of the Stacks payment loop
        addToTrace('Payment', 'Transferring 0.1 STX to Audit Service (ST1PQ...GM)');
        addToTrace('Settlement', 'Stacks block confirmed. Payment signature received.');

        // 4. Submission
        addToTrace('Submission', `Enrolling in campaign #${decision.targetCampaignId} on Stacks...`);

        return NextResponse.json({
            status: 'success',
            trace,
            finalOutcome: {
                campaignId: decision.targetCampaignId,
                status: 'Enrolled on Stacks',
                currency: 'STX'
            }
        });

    } catch (error: any) {
        addToTrace('Fatal Error', error.message);
        return NextResponse.json({ error: error.message, trace }, { status: 500 });
    }
}
