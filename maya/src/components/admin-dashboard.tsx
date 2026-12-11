"use client";

import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { getTelemetryLogs, TelemetryLog } from '@/lib/telemetry';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from "recharts";
import { Loader2, X } from "lucide-react";
import MayaManager from "./maya-manager";
import DigitalAdminDrawer from "./digital-admin-drawer";
import { Button } from "./ui/button";

export default function AdminDashboard({ onClose }: { onClose?: () => void }) {
  const [logs, setLogs] = useState<TelemetryLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const data = await getTelemetryLogs();
        setLogs(data);
      } catch (err) {
        console.error("Failed to fetch telemetry logs", err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  // Aggregate data for charts
  const tokensByModel = logs.reduce((acc, log) => {
    const model = log.data?.modelId || "unknown";
    if (!acc[model]) acc[model] = 0;
    acc[model] += log.data?.promptTokens + log.data?.completionTokens;
    return acc;
  }, {} as Record<string, number>);

  const barData = Object.keys(tokensByModel).map((key) => ({
    name: key,
    tokens: tokensByModel[key]
  }));

  const latencyOverTime = logs.slice(0, 30).reverse().map((log, idx) => ({
    name: idx,
    latency: log.data?.latencyMs
  }));

  return (
    <div className="relative p-6 bg-background rounded-lg border shadow-lg w-full h-full overflow-auto">
      {onClose && (
        <Button variant="ghost" size="icon" onClick={onClose} className="absolute top-4 right-4 z-10">
          <X className="w-5 h-5" />
        </Button>
      )}
      <DigitalAdminDrawer embedded userTier="admin" />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Token Usage by Model</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="tokens" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Latency (ms)</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={latencyOverTime}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="latency" stroke="#82ca9d" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
      <div>
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Internal Tools & Sandbox</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              <div className="p-4 border rounded-lg bg-muted/50">
                <h3 className="font-semibold mb-2">Open-LLM-VTuber Sandbox</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Test prompt personas, Live2D expressions, and ASR pipelines using local models (Ollama/LM Studio). 
                  Requires the sidecar server to be running (port 8000).
                </p>
                <Button asChild>
                  <a href="http://localhost:8000" target="_blank" rel="noopener noreferrer">
                    Open VTuber Sandbox
                  </a>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        <MayaManager />
      </div>
      </div>
    </div>
  );
}
