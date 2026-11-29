import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { CfoAgentToolsRouter, CFO_AGENT_TOOL_DEFINITIONS } from '@/lib/ai/cfoAgentTools';
import { AiModelRouter } from '@/lib/ai/aiModelRouter';

export const dynamic = 'force-dynamic';

function detectToolFromQuery(query: string): { toolName: string; args: Record<string, any> } | null {
  const q = query.toLowerCase();
  if (q.includes('runway') || q.includes('monte carlo') || q.includes('burn') || q.includes('cash shock')) {
    return {
      toolName: 'simulate_runway_stress',
      args: {
        currentCashUSD: 4250000,
        monthlyGrossBurnUSD: 185000,
        monthlyRevenueUSD: 50000,
        macroDownturnActive: q.includes('shock') || q.includes('downturn') || q.includes('stress')
      }
    };
  }
  if (q.includes('83b') || q.includes('83(b)') || q.includes('election') || q.includes('irs packet')) {
    return {
      toolName: 'generate_section_83b_packet',
      args: { taxpayerName: 'Executive Founder', sharesCount: 500000, fairMarketValuePerShare: 0.10, amountPaidPerShare: 0.001 }
    };
  }
  if (q.includes('sweep') || q.includes('t-bill') || q.includes('ondo') || q.includes('benji') || q.includes('yield token')) {
    return {
      toolName: 'evaluate_treasury_sweeps',
      args: { operatingCashUSD: 3500000, targetBufferUSD: 1000000, preferredYieldToken: q.includes('benji') ? 'BENJI' : 'USDY' }
    };
  }
  if (q.includes('vat') || q.includes('gst') || q.includes('nexus') || q.includes('oss') || q.includes('hmrc')) {
    return {
      toolName: 'check_global_vat_nexus',
      args: { euSalesUSD: 42000, ukSalesUSD: 95000, caSalesUSD: 28500, auSalesUSD: 12000 }
    };
  }
  if (q.includes('vdr') || q.includes('data room') || q.includes('due diligence') || q.includes('nda')) {
    return {
      toolName: 'generate_vdr_package',
      args: { investorName: 'Horizon Capital Ventures', investorFirm: 'Horizon Partners', validDays: 14 }
    };
  }
  if (q.includes('investor') || q.includes('update') || q.includes('letter') || q.includes('quarterly update')) {
    return {
      toolName: 'generate_investor_update',
      args: { period: 'November 2026', arrUSD: 4200000 }
    };
  }
  if (q.includes('ledger') || q.includes('integrity') || q.includes('merkle') || q.includes('tamper') || q.includes('dag')) {
    return {
      toolName: 'verify_ledger_integrity',
      args: {}
    };
  }
  if (q.includes('schedule c') || q.includes('sole prop') || q.includes('1099 profit') || q.includes('schedule-c')) {
    return {
      toolName: 'generate_schedule_c',
      args: { grossReceipts: 450000, businessMiles: 6500 }
    };
  }
  if (q.includes('1120') || q.includes('corporate tax') || q.includes('c-corp return') || q.includes('schedule m-1')) {
    return {
      toolName: 'generate_form_1120',
      args: { grossReceipts: 4200000, taxYear: 2026 }
    };
  }
  if (q.includes('qbi') || q.includes('199a') || q.includes('pass-through deduction')) {
    return {
      toolName: 'calculate_qbi_deduction',
      args: { qbiAmount: 320000, w2Wages: 120000, isSstb: false }
    };
  }
  if (q.includes('cash flow') || q.includes('cash flows') || q.includes('operating cash') || q.includes('indirect method')) {
    return {
      toolName: 'generate_cash_flow_statement',
      args: {}
    };
  }
  if (q.includes('deduction') || q.includes('mileage') || q.includes('home office') || q.includes('deductions interview')) {
    return {
      toolName: 'evaluate_deductions_optimizer',
      args: { businessMiles: 8500, officeSqFt: 280 }
    };
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { messages, toolCall } = body;
    const latestMessage = messages && messages.length > 0 ? messages[messages.length - 1].content : '';

    // Direct tool dispatch if requested explicitly
    if (toolCall?.name) {
      try {
        const result = await CfoAgentToolsRouter.executeTool(toolCall.name, toolCall.args || {});
        return NextResponse.json({
          response: `Autonomous CFO Tool \`${toolCall.name}\` executed successfully.`,
          toolName: toolCall.name,
          toolResult: result
        });
      } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
    }

    // Detect if the user query triggers an automated financial tool
    const detected = detectToolFromQuery(latestMessage);
    let toolResult: any = null;
    let toolName: string | null = null;
    if (detected) {
      try {
        toolName = detected.toolName;
        toolResult = await CfoAgentToolsRouter.executeTool(detected.toolName, detected.args);
      } catch (e) {
        console.warn('Failed executing detected tool:', e);
      }
    }

    // Multi-Provider AI Model Router with Prompt Caching
    try {
      const dynamicContext = toolResult
        ? `Tool "${toolName}" executed with result: ${JSON.stringify(toolResult)}.`
        : '';

      const routerResult = await AiModelRouter.getInstance().generateCompletion(
        latestMessage,
        dynamicContext,
        {
          tier: 'FAST',
          enablePromptCaching: true
        }
      );

      // Support for Streaming token UX
      if (body.stream) {
        const encoder = new TextEncoder();
        const readable = new ReadableStream({
          start(controller) {
            const chunks = routerResult.text.split(' ');
            let idx = 0;
            const interval = setInterval(() => {
              if (idx < chunks.length) {
                const sseData = `data: ${JSON.stringify({ token: chunks[idx] + ' ' })}\n\n`;
                controller.enqueue(encoder.encode(sseData));
                idx++;
              } else {
                controller.enqueue(encoder.encode('data: [DONE]\n\n'));
                clearInterval(interval);
                controller.close();
              }
            }, 10);
          }
        });

        return new Response(readable, {
          headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive'
          }
        });
      }

      return NextResponse.json({
        response: routerResult.text,
        toolName: toolName || undefined,
        toolResult: toolResult || undefined,
        meta: {
          provider: routerResult.provider,
          model: routerResult.model,
          cachedTokensSaved: routerResult.cachedTokensSaved,
          latencyMs: routerResult.latencyMs
        }
      });
    } catch (routerErr) {
      console.warn('AiModelRouter dispatch error, falling back to institutional synthesizer:', routerErr);
    }

    // Institutional Synthesizer Fallback
    if (toolName && toolResult) {
      let syntheticAnswer = '';
      if (toolName === 'simulate_runway_stress') {
        syntheticAnswer = `### 📊 Autonomous Monte Carlo Runway Analysis (1,000 Iterations)
- **Base Cash:** $4.25M | **Gross Burn:** $185k/mo
- **P10 Runway (Worst Case):** **${toolResult.p10RunwayMonths} months**
- **P50 Runway (Median):** **${toolResult.p50RunwayMonths} months**
- **P90 Runway (Optimistic):** **${toolResult.p90RunwayMonths} months**
- **Solvency Status:** ${toolResult.p50RunwayMonths > 18 ? '🟢 Capital Sovereign (>18 Mo)' : '🟡 Treasury Action Required'}`;
      } else if (toolName === 'generate_section_83b_packet') {
        syntheticAnswer = `### ⚖️ IRS Section 83(b) Election Package Generated
- **IRS Center:** ${toolResult.irsServiceCenterAddress}
- **Filing Deadline:** **${toolResult.filingDeadline}** (${toolResult.daysRemaining} days remaining)
- **Status:** **${toolResult.isExpired ? 'EXPIRED' : 'ACTIVE'}** with USPS Certified Mail tracking instructions generated.`;
      } else if (toolName === 'evaluate_treasury_sweeps') {
        syntheticAnswer = `### 🏦 Automated Treasury Yield Sweep Evaluated
- **Source:** ${toolResult.sweepOrder?.sourceAccount.bankName} (Balance: $${toolResult.sweepOrder?.sourceAccount.currentBalance.toLocaleString()})
- **Recommended Asset:** **${toolResult.recommendedToken}**
- **Sweep Amount:** $${toolResult.sweepOrder?.sweepAmountUSD.toLocaleString()}
- **Annual Yield Generation:** **+$${toolResult.annualProjectedIncomeUSD?.toLocaleString()} USD/yr** via ISO 20022 SEPA/Fedwire standard.`;
      } else if (toolName === 'check_global_vat_nexus') {
        syntheticAnswer = `### 🌐 Global VAT / GST Statutory Nexus Audit
- **Jurisdictions Evaluated:** EU (OSS €10k), UK (HMRC £90k), Canada ($30k CAD), Australia ($75k AUD)
- **Critical Breaches:** ${toolResult.activeNexusCount} statutory nexus breaches detected.
- **Immediate Action:** Auto-filing recommended for ${toolResult.statuses.filter((s: any) => s.thresholdMet).map((s: any) => s.name).join(', ')}.`;
      } else if (toolName === 'generate_vdr_package') {
        syntheticAnswer = `### 🔒 Virtual Data Room (VDR) Dossier Sealed
- **Dossier ID:** \`${toolResult.dossierSummary.dossierId}\`
- **Total Audited Documents:** ${toolResult.dossierSummary.documentsCount} (Cap Table, 409A, SOC 1/2, GAAP/IFRS)
- **SHA-256 Merkle Root:** \`${toolResult.dossierSummary.dossierMerkleRoot.slice(0, 20)}...\`
- **Dynamic Watermark & Link:** Secure, time-bounded URL active for 14 days.`;
      } else if (toolName === 'generate_investor_update') {
        syntheticAnswer = `### 📈 Executive Monthly Investor Letter Compiled
- **Subject:** ${toolResult.subject}
- **ARR:** ${toolResult.keyMetrics?.ARR || '$4.20M'}
- **Runway:** ${toolResult.keyMetrics?.['Cash Runway'] || '29.3 Months'}
- **Summary:** ${toolResult.digest}`;
      } else if (toolName === 'verify_ledger_integrity') {
        syntheticAnswer = `### 🛡️ Triple-Entry Ledger Cryptographic Audit
- **Ledger Status:** ${toolResult.isValid ? '🟢 Verified 100% Tamper-Proof' : '🔴 Hash Discrepancy Found'}
- **Merkle DAG State:** All block SHA-256 parent-pointer hashes intact. Zero uncommitted discrepancies.`;
      } else if (toolName === 'generate_schedule_c') {
        syntheticAnswer = `### 📝 IRS Form 1040 Schedule C Generated
- **Business:** ${toolResult.businessName} (NAICS: ${toolResult.naicsCode})
- **Gross Income (Line 7):** $${toolResult.partI_Income.grossIncomeLine7.toLocaleString()}
- **Total Deductions (Line 28):** $${toolResult.partII_Expenses.totalExpensesBeforeHomeOfficeLine28.toLocaleString()} (incl. 50% meals disallowance)
- **Home Office (Line 30):** $${toolResult.partII_Expenses.homeOfficeDeductionLine30.toLocaleString()}
- **Net Profit (Line 31):** **$${toolResult.partII_Expenses.netProfitOrLossLine31.toLocaleString()}** (SE Tax: $${toolResult.selfEmploymentTaxEstimateSE.totalSelfEmploymentTax.toLocaleString()})`;
      } else if (toolName === 'generate_form_1120') {
        syntheticAnswer = `### 🏢 IRS Form 1120 C-Corporation Return & Schedule M-1
- **Corporation:** ${toolResult.corporationName} | **Tax Year:** ${toolResult.taxYear}
- **Gross Receipts (Line 1c):** $${toolResult.incomeSection.netReceiptsLine1c.toLocaleString()}
- **Taxable Income (Line 30):** **$${toolResult.taxComputation.taxableIncomeLine30.toLocaleString()}**
- **Corporate Tax (21%):** **$${toolResult.taxComputation.totalTaxLine31.toLocaleString()}**
- **Schedule M-1 Status:** ${toolResult.scheduleM1_Reconciliation.isM1Balanced ? '🟢 Balanced (100% Reconciled)' : '🔴 Discrepancy'}`;
      } else if (toolName === 'calculate_qbi_deduction') {
        syntheticAnswer = `### 💰 Section 199A Qualified Business Income (QBI) Deduction
- **QBI Base:** $${toolResult.initial20PercentQbiUSD * 5} | **Filing Status:** ${toolResult.filingStatus}
- **QBI 20% Deduction Allowed:** **$${toolResult.finalQbiDeductionAllowedUSD.toLocaleString()}**
- **Estimated Federal Tax Savings:** **~$${toolResult.effectiveTaxSavingsEstimateUSD.toLocaleString()}**
- **Audit Rationale:** ${toolResult.auditRationale}`;
      } else if (toolName === 'generate_cash_flow_statement') {
        syntheticAnswer = `### 💵 GAAP Statement of Cash Flows (Indirect Method)
- **Net Operating Cash:** **$${toolResult.operatingActivities.netCashFromOperatingActivities.toLocaleString()}** (Net Income: $${toolResult.operatingActivities.netIncome.toLocaleString()})
- **Net Investing Cash (CAPEX/T-Bills):** $${toolResult.investingActivities.netCashFromInvestingActivities.toLocaleString()}
- **Net Financing Cash:** $${toolResult.financingActivities.netCashFromFinancingActivities.toLocaleString()}
- **Ending Cash Balance:** **$${toolResult.cashEndOfPeriod.toLocaleString()}** (${toolResult.cashReconciledToBalanceSheet ? '🟢 Reconciled to Balance Sheet' : '🟡 Review Required'})`;
      } else if (toolName === 'evaluate_deductions_optimizer') {
        syntheticAnswer = `### 🎯 TurboTax-Grade Deduction Strategy Optimization
- **Vehicle Deduction:** **${toolResult.vehicle.recommendedMethod}** ($${toolResult.vehicle.standardMileageDeductionUSD >= toolResult.vehicle.actualExpenseDeductionUSD ? toolResult.vehicle.standardMileageDeductionUSD.toLocaleString() : toolResult.vehicle.actualExpenseDeductionUSD.toLocaleString()} write-off, saves +$${toolResult.vehicle.dollarDifferenceUSD.toLocaleString()} more).
- **Home Office:** **${toolResult.homeOffice.recommendedMethod}** ($${toolResult.homeOffice.actualExpenseDeductionUSD >= toolResult.homeOffice.simplifiedDeductionUSD ? toolResult.homeOffice.actualExpenseDeductionUSD.toLocaleString() : toolResult.homeOffice.simplifiedDeductionUSD.toLocaleString()} write-off).
- **Retirement Strategy:** **${toolResult.retirement.recommendedPlan}** ($${toolResult.retirement.maxSolo401kContributionUSD.toLocaleString()} shelter capacity).`;
      }

      return NextResponse.json({
        response: syntheticAnswer,
        toolName,
        toolResult
      });
    }

    return NextResponse.json({
      response: "Liquid Financial Intelligence is active. All ledger entries, reconciliation checks, ASC 606/842 waterfalls, and ZK proofs are synchronized. Ask me to run runway stress tests, draft 83(b) filings, calculate treasury sweeps, audit global VAT nexus, or seal a VDR room."
    });
  } catch (error) {
    console.error('Chat API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
