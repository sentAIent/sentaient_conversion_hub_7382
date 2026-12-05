import { NextResponse } from 'next/server';
import { extractInsights } from '@/ai/flows/extract-insights';

export async function POST(req: Request) {
  try {
    const { conversationHistory = [], existingInsights = [] } = await req.json();
    const result = await extractInsights({ conversationHistory, existingInsights });
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Error in /api/insights:', err);
    return NextResponse.json({ newInsights: [], insightsToRemove: [] });
  }
}
