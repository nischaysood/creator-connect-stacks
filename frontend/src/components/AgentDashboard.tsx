"use client";

import React, { useState } from "react";
import {
    Brain,
    Zap,
    Shield,
    Wallet,
    Search,
    CreditCard,
    CheckCircle2,
    ArrowRight,
    Loader2,
    Activity,
    Terminal
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function AgentDashboard() {
    const [isAgentRunning, setIsAgentRunning] = useState(false);
    const [activeTrace, setActiveTrace] = useState<any[]>([]);
    const [walletInfo, setWalletInfo] = useState<any>(null);

    const runAgent = async () => {
        setIsAgentRunning(true);
        setActiveTrace([]);

        try {
            // 1. Get Wallet
            const walletRes = await fetch('/api/agent/wallet');
            const wallet = await walletRes.json();
            setWalletInfo(wallet);

            // 2. Run Procurement
            const res = await fetch('/api/agent/procurement', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    creatorAddress: wallet.address,
                    contentUrl: 'https://youtube.com/shorts/demo123'
                })
            });
            const data = await res.json();

            // Animate trace steps
            for (const step of data.trace) {
                setActiveTrace(prev => [...prev, step]);
                await new Promise(r => setTimeout(r, 1500));
            }

        } catch (error) {
            console.error("Agent error:", error);
        } finally {
            setIsAgentRunning(false);
        }
    };

    return (
        <div className="flex flex-col gap-8 max-w-6xl mx-auto">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-bold font-outfit text-white flex items-center gap-3">
                        <Brain className="w-10 h-10 text-purple-500" />
                        Autonomous Creator Agent
                    </h1>
                    <p className="text-gray-400 mt-2 text-lg">Powered by CDP Wallets & Gemini AI</p>
                </div>
                <button
                    onClick={runAgent}
                    disabled={isAgentRunning}
                    className="group relative px-8 py-4 bg-white text-black rounded-2xl font-bold overflow-hidden transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-cyan-500 opacity-0 group-hover:opacity-10 transition-opacity" />
                    <span className="flex items-center gap-2">
                        {isAgentRunning ? <Loader2 className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
                        {isAgentRunning ? "Agent Thinking..." : "Launch Autonomous Agent"}
                    </span>
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* STATUS COLUMN */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="glass p-6 rounded-3xl border border-white/10">
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                            <Shield className="w-4 h-4" /> Agent Identity
                        </h3>
                        {walletInfo ? (
                            <div className="space-y-4">
                                <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                                    <p className="text-xs text-gray-500 mb-1">CDP WALLET ADDRESS</p>
                                    <p className="text-sm font-mono text-purple-400 break-all">{walletInfo.address}</p>
                                </div>
                                <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
                                    <div>
                                        <p className="text-xs text-gray-500 mb-1">NETWORK</p>
                                        <p className="text-sm font-bold text-white uppercase">{walletInfo.network}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-gray-500 mb-1">STATUS</p>
                                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> ACTIVE
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="p-8 text-center text-gray-500 border border-dashed border-white/10 rounded-2xl">
                                Wallet not initialized
                            </div>
                        )}
                    </div>

                    <div className="glass p-6 rounded-3xl border border-white/10">
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                            <Activity className="w-4 h-4" /> Economic Reasoning
                        </h3>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-400">Total Tool Spend</span>
                                <span className="text-white font-bold">0.10 USDC</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-400">Audit Efficiency</span>
                                <span className="text-white font-bold">98.2%</span>
                            </div>
                            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                                <motion.div
                                    className="h-full bg-purple-500"
                                    initial={{ width: 0 }}
                                    animate={{ width: "98%" }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* TRACE COLUMN */}
                <div className="lg:col-span-2">
                    <div className="glass rounded-3xl border border-white/10 overflow-hidden h-[600px] flex flex-col">
                        <div className="p-6 border-b border-white/10 bg-white/[0.02] flex items-center justify-between">
                            <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                <Terminal className="w-4 h-4 text-purple-500" />
                                Real-time Thinking Trace
                            </h3>
                            <div className="flex items-center gap-1.5 px-3 py-1 bg-black/40 rounded-lg border border-white/5">
                                <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
                                <span className="text-[10px] font-mono text-gray-400">GEMINI-1.5-FLASH</span>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            <AnimatePresence>
                                {activeTrace.length === 0 && !isAgentRunning && (
                                    <div className="h-full flex flex-col items-center justify-center text-gray-500 opacity-50">
                                        <Search className="w-12 h-12 mb-4" />
                                        <p>No active session. Click launch to start.</p>
                                    </div>
                                )}
                                {activeTrace.map((entry, i) => (
                                    <motion.div
                                        key={i}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="flex gap-4"
                                    >
                                        <div className="flex flex-col items-center gap-2">
                                            <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-purple-400">
                                                {entry.step === 'Brain Start' && <Brain className="w-4 h-4" />}
                                                {entry.step === 'Discovery' && <Search className="w-4 h-4" />}
                                                {entry.step === 'Reasoning' && <Zap className="w-4 h-4" />}
                                                {entry.step === 'Tool Call' && <CreditCard className="w-4 h-4" />}
                                                {entry.step === 'Payment' && <Wallet className="w-4 h-4" />}
                                                {entry.step === 'Submission' && <CheckCircle2 className="w-4 h-4" />}
                                            </div>
                                            {i !== activeTrace.length - 1 && <div className="w-px flex-1 bg-white/10" />}
                                        </div>
                                        <div className="flex-1 pb-6">
                                            <div className="flex items-center justify-between mb-1">
                                                <h4 className="text-sm font-bold text-white uppercase tracking-wider">{entry.step}</h4>
                                                <span className="text-[10px] font-mono text-gray-500">
                                                    {new Date(entry.timestamp).toLocaleTimeString()}
                                                </span>
                                            </div>
                                            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 text-gray-300 text-sm leading-relaxed font-outfit">
                                                {typeof entry.detail === 'string' ? entry.detail : JSON.stringify(entry.detail, null, 2)}
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
