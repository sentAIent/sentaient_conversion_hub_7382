import { NextResponse } from 'next/server';

/**
 * 1-Click DFS Bulk CSV Export API
 * 
 * Generates official bulk upload CSV files strictly formatted for:
 * - DraftKings Classic: "QB,RB,RB,WR,WR,WR,TE,FLEX,DST"
 * - FanDuel Classic: "QB,RB,RB,WR,WR,WR,TE,FLEX,DEF"
 * 
 * Supports multi-entry tournament (MME) exports up to 150 lineups.
 */

interface DFSPlayer {
  id: string;
  dkId: string;
  fdId: string;
  name: string;
  team: string;
  position: 'QB' | 'RB' | 'WR' | 'TE' | 'DST' | 'DEF';
  salaryDk: number;
  salaryFd: number;
  projectedPoints: number;
}

// 2026 Season Reference Roster Pool
const DFS_POOL_2026: DFSPlayer[] = [
  { id: '101', dkId: '34101', fdId: '89101', name: 'Patrick Mahomes', team: 'KC', position: 'QB', salaryDk: 7800, salaryFd: 8700, projectedPoints: 23.4 },
  { id: '102', dkId: '34102', fdId: '89102', name: 'Josh Allen', team: 'BUF', position: 'QB', salaryDk: 8100, salaryFd: 9000, projectedPoints: 24.8 },
  { id: '103', dkId: '34103', fdId: '89103', name: 'Lamar Jackson', team: 'BAL', position: 'QB', salaryDk: 7900, salaryFd: 8800, projectedPoints: 24.1 },
  { id: '104', dkId: '34104', fdId: '89104', name: 'Sam Darnold', team: 'SEA', position: 'QB', salaryDk: 5800, salaryFd: 7100, projectedPoints: 17.6 },
  
  { id: '201', dkId: '34201', fdId: '89201', name: 'Bijan Robinson', team: 'ATL', position: 'RB', salaryDk: 7600, salaryFd: 8500, projectedPoints: 19.5 },
  { id: '202', dkId: '34202', fdId: '89202', name: 'Breece Hall', team: 'NYJ', position: 'RB', salaryDk: 7400, salaryFd: 8300, projectedPoints: 18.9 },
  { id: '203', dkId: '34203', fdId: '89203', name: 'Jahmyr Gibbs', team: 'DET', position: 'RB', salaryDk: 7200, salaryFd: 8200, projectedPoints: 18.2 },
  { id: '204', dkId: '34204', fdId: '89204', name: 'Kyren Williams', team: 'LAR', position: 'RB', salaryDk: 6800, salaryFd: 7800, projectedPoints: 16.4 },
  { id: '205', dkId: '34205', fdId: '89205', name: 'Kenneth Walker III', team: 'SEA', position: 'RB', salaryDk: 6400, salaryFd: 7400, projectedPoints: 15.8 },

  { id: '301', dkId: '34301', fdId: '89301', name: 'CeeDee Lamb', team: 'DAL', position: 'WR', salaryDk: 8400, salaryFd: 9100, projectedPoints: 21.6 },
  { id: '302', dkId: '34302', fdId: '89302', name: 'Amon-Ra St. Brown', team: 'DET', position: 'WR', salaryDk: 8200, salaryFd: 8900, projectedPoints: 20.8 },
  { id: '303', dkId: '34303', fdId: '89303', name: 'George Pickens', team: 'DAL', position: 'WR', salaryDk: 6300, salaryFd: 7200, projectedPoints: 16.1 },
  { id: '304', dkId: '34304', fdId: '89304', name: 'Jaxon Smith-Njigba', team: 'SEA', position: 'WR', salaryDk: 6100, salaryFd: 6900, projectedPoints: 15.4 },
  { id: '305', dkId: '34305', fdId: '89305', name: 'Rashee Rice', team: 'KC', position: 'WR', salaryDk: 6700, salaryFd: 7600, projectedPoints: 17.2 },
  { id: '306', dkId: '34306', fdId: '89306', name: 'Khalil Shakir', team: 'BUF', position: 'WR', salaryDk: 5400, salaryFd: 6200, projectedPoints: 13.5 },

  { id: '401', dkId: '34401', fdId: '89401', name: 'Trey McBride', team: 'ARI', position: 'TE', salaryDk: 5900, salaryFd: 6700, projectedPoints: 14.8 },
  { id: '402', dkId: '34402', fdId: '89402', name: 'Brock Bowers', team: 'LV', position: 'TE', salaryDk: 5600, salaryFd: 6500, projectedPoints: 14.2 },
  { id: '403', dkId: '34403', fdId: '89403', name: 'Sam LaPorta', team: 'DET', position: 'TE', salaryDk: 5200, salaryFd: 6200, projectedPoints: 13.1 },

  { id: '501', dkId: '34501', fdId: '89501', name: 'Ravens Defense', team: 'BAL', position: 'DST', salaryDk: 3400, salaryFd: 4300, projectedPoints: 8.5 },
  { id: '502', dkId: '34502', fdId: '89502', name: 'Seahawks Defense', team: 'SEA', position: 'DST', salaryDk: 3100, salaryFd: 4000, projectedPoints: 7.9 },
  { id: '503', dkId: '34503', fdId: '89503', name: 'Bills Defense', team: 'BUF', position: 'DST', salaryDk: 3300, salaryFd: 4200, projectedPoints: 8.1 },
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const site = searchParams.get('site')?.toLowerCase() || 'draftkings';
  const count = Math.min(150, Math.max(1, parseInt(searchParams.get('count') || '20', 10)));
  const format = searchParams.get('format') || 'classic';

  if (site === 'draftkings') {
    // DraftKings official bulk upload format:
    // "QB,RB,RB,WR,WR,WR,TE,FLEX,DST"
    // Each entry is formatted as player ID or "Name (ID)"
    const headers = ['QB', 'RB', 'RB', 'WR', 'WR', 'WR', 'TE', 'FLEX', 'DST'];
    const lines: string[] = [headers.join(',')];

    for (let i = 0; i < count; i++) {
      // Generate diverse lineup combinations
      const qb = DFS_POOL_2026.filter(p => p.position === 'QB')[i % 4];
      const rbs = DFS_POOL_2026.filter(p => p.position === 'RB');
      const rb1 = rbs[(i * 2) % rbs.length];
      const rb2 = rbs[(i * 2 + 1) % rbs.length];
      
      const wrs = DFS_POOL_2026.filter(p => p.position === 'WR');
      const wr1 = wrs[(i * 3) % wrs.length];
      const wr2 = wrs[(i * 3 + 1) % wrs.length];
      const wr3 = wrs[(i * 3 + 2) % wrs.length];
      
      const tes = DFS_POOL_2026.filter(p => p.position === 'TE');
      const te = tes[i % tes.length];
      
      const flexOptions = [...rbs, ...wrs, ...tes].filter(p => ![rb1.id, rb2.id, wr1.id, wr2.id, wr3.id, te.id].includes(p.id));
      const flex = flexOptions[i % flexOptions.length];

      const dsts = DFS_POOL_2026.filter(p => p.position === 'DST');
      const dst = dsts[i % dsts.length];

      const row = [
        `${qb.name} (${qb.dkId})`,
        `${rb1.name} (${rb1.dkId})`,
        `${rb2.name} (${rb2.dkId})`,
        `${wr1.name} (${wr1.dkId})`,
        `${wr2.name} (${wr2.dkId})`,
        `${wr3.name} (${wr3.dkId})`,
        `${te.name} (${te.dkId})`,
        `${flex.name} (${flex.dkId})`,
        `${dst.name} (${dst.dkId})`,
      ];
      lines.push(row.map(cell => `"${cell}"`).join(','));
    }

    const csvContent = lines.join('\n');
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="draftkings_${format}_${count}_lineups.csv"`,
      },
    });
  } else if (site === 'fanduel') {
    // FanDuel official bulk upload format:
    // "QB,RB,RB,WR,WR,WR,TE,FLEX,DEF"
    const headers = ['QB', 'RB', 'RB', 'WR', 'WR', 'WR', 'TE', 'FLEX', 'DEF'];
    const lines: string[] = [headers.join(',')];

    for (let i = 0; i < count; i++) {
      const qb = DFS_POOL_2026.filter(p => p.position === 'QB')[i % 4];
      const rbs = DFS_POOL_2026.filter(p => p.position === 'RB');
      const rb1 = rbs[(i * 2) % rbs.length];
      const rb2 = rbs[(i * 2 + 1) % rbs.length];
      
      const wrs = DFS_POOL_2026.filter(p => p.position === 'WR');
      const wr1 = wrs[(i * 3) % wrs.length];
      const wr2 = wrs[(i * 3 + 1) % wrs.length];
      const wr3 = wrs[(i * 3 + 2) % wrs.length];
      
      const tes = DFS_POOL_2026.filter(p => p.position === 'TE');
      const te = tes[i % tes.length];

      const flexOptions = [...rbs, ...wrs, ...tes].filter(p => ![rb1.id, rb2.id, wr1.id, wr2.id, wr3.id, te.id].includes(p.id));
      const flex = flexOptions[i % flexOptions.length];

      const dsts = DFS_POOL_2026.filter(p => p.position === 'DST');
      const dst = dsts[i % dsts.length];

      const row = [
        qb.fdId,
        rb1.fdId,
        rb2.fdId,
        wr1.fdId,
        wr2.fdId,
        wr3.fdId,
        te.fdId,
        flex.fdId,
        dst.fdId,
      ];
      lines.push(row.join(','));
    }

    const csvContent = lines.join('\n');
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="fanduel_${format}_${count}_lineups.csv"`,
      },
    });
  }

  return NextResponse.json({ error: 'Unsupported site. Use ?site=draftkings or ?site=fanduel' }, { status: 400 });
}
