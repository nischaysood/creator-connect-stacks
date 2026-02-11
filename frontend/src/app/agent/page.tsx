"use client";

import React from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { AgentDashboard } from "@/components/AgentDashboard";

export default function AgentPage() {
    return (
        <DashboardLayout>
            <AgentDashboard />
        </DashboardLayout>
    );
}
