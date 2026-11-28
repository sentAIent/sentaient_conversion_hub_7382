import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface TaxLedgerEntry {
  id: string;
  date: string;
  platform: 'DraftKings' | 'FanDuel' | 'Underdog' | 'PrizePicks' | 'Sportsbook';
  contestOrMarket: string;
  buyIn: number;
  payout: number;
  netProfit: number;
}

const globalForTax = globalThis as unknown as { __fqTaxLedger?: TaxLedgerEntry[] };

if (!globalForTax.__fqTaxLedger) {
  globalForTax.__fqTaxLedger = [
    { id: 'tx-1', date: '2026-11-17', platform: 'DraftKings', contestOrMarket: 'NFL $1M Milly Maker (20-Max)', buyIn: 400, payout: 1480, netProfit: 1080 },
    { id: 'tx-2', date: '2026-11-17', platform: 'FanDuel', contestOrMarket: 'Sunday Million Classic (50-Max)', buyIn: 250, payout: 620, netProfit: 370 },
    { id: 'tx-3', date: '2026-11-18', platform: 'Underdog', contestOrMarket: '3-Pick Correlated Slip (DAL/SEA)', buyIn: 100, payout: 600, netProfit: 500 },
    { id: 'tx-4', date: '2026-11-19', platform: 'PrizePicks', contestOrMarket: '5-Pick Flex Play', buyIn: 100, payout: 40, netProfit: -60 },
    { id: 'tx-5', date: '2026-11-21', platform: 'Sportsbook', contestOrMarket: 'George Pickens Over 72.5 Rec Yds (-110)', buyIn: 220, payout: 420, netProfit: 200 },
  ];
}

function buildSummary(entries: TaxLedgerEntry[]) {
  const totalBuyIn = entries.reduce((s, e) => s + e.buyIn, 0);
  const totalPayout = entries.reduce((s, e) => s + e.payout, 0);
  const netProfit = totalPayout - totalBuyIn;
  const roiPct = totalBuyIn > 0 ? Math.round((netProfit / totalBuyIn) * 1000) / 10 : 0;

  const platforms = ['DraftKings', 'FanDuel', 'Underdog', 'PrizePicks', 'Sportsbook'] as const;
  const byPlatform = platforms.map((plat) => {
    const rows = entries.filter((e) => e.platform === plat);
    const buyIn = rows.reduce((s, r) => s + r.buyIn, 0);
    const payout = rows.reduce((s, r) => s + r.payout, 0);
    const net = payout - buyIn;
    return {
      platform: plat,
      entriesCount: rows.length,
      buyIn,
      payout,
      netProfit: net,
      form1099ThresholdTriggered: net >= 600,
    };
  });

  return {
    taxYear: 2026,
    totalEntries: entries.length,
    totalBuyIn,
    totalPayout,
    netProfit,
    roiPct,
    byPlatform,
    entries,
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get('format');
  const entries = globalForTax.__fqTaxLedger!;

  if (format === 'csv') {
    const header = 'ID,Date,Platform,Contest/Market,BuyIn,Payout,NetProfit';
    const rows = entries.map(
      (e) => `${e.id},${e.date},${e.platform},"${e.contestOrMarket.replace(/"/g, '""')}",${e.buyIn},${e.payout},${e.netProfit}`
    );
    return new NextResponse([header, ...rows].join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="fantasyquant_2026_tax_pnl_ledger.csv"',
      },
    });
  }

  return NextResponse.json(buildSummary(entries));
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const buyIn = Number(body.buyIn || 0);
    const payout = Number(body.payout || 0);
    const entry: TaxLedgerEntry = {
      id: `tx-${Date.now()}`,
      date: body.date || new Date().toISOString().slice(0, 10),
      platform: body.platform || 'DraftKings',
      contestOrMarket: body.contestOrMarket || 'Custom Entry',
      buyIn,
      payout,
      netProfit: payout - buyIn,
    };
    globalForTax.__fqTaxLedger!.unshift(entry);
    return NextResponse.json({ success: true, ...buildSummary(globalForTax.__fqTaxLedger!) });
  } catch {
    return NextResponse.json({ error: 'Invalid ledger entry' }, { status: 400 });
  }
}
