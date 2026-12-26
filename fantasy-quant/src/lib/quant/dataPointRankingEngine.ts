export type RankingDisplayMode = 'off' | 'absolute' | 'percentile' | 'both';

export type RankScopeSummary = RankingDisplayMode | 'mixed';

export type RankingCategoryId =
  | 'receiving'
  | 'rushing'
  | 'oline'
  | 'qb'
  | 'fantasy_scoring'
  | 'betting_props'
  | 'matchup_dossier';

export interface RankingCategoryMeta {
  id: RankingCategoryId;
  label: string;
  description: string;
}

export interface DataPointRankMeta {
  id: string;
  category: RankingCategoryId;
  label: string;
  shortLabel: string;
  higherIsBetter: boolean;
}

export interface MetricRankResult {
  rank: number;
  total: number;
  percentile: number;
}

export const RANKING_CATEGORIES: RankingCategoryMeta[] = [
  {
    id: 'receiving',
    label: 'Receiving & YAC',
    description: 'Targets, YAC, YACOE, YPRR, TPRR, 1st-Read %, Separation & Drop Rate',
  },
  {
    id: 'rushing',
    label: 'Rushing & Contact',
    description: 'Carries, YBC/Att, YACo/Att, RYOE, Broken Tackles, Stuff Rate & Loaded Box',
  },
  {
    id: 'oline',
    label: 'O-Line Trenches',
    description: 'OL YBC, ALY, RBWR, PBWR, Pressure Allowed, Time to Pressure & OL Grades',
  },
  {
    id: 'qb',
    label: 'QB Accuracy & CPOE',
    description: 'Comp%, CPOE, WR/TE/RB Splits, Clean vs Pressured Comp%, Play Action & Deep',
  },
  {
    id: 'fantasy_scoring',
    label: 'Fantasy Scoring & DFS',
    description: 'PPR, Half-PPR, Std, TEP, 6pt-PassTD, P10 Floor, P90 Ceiling & DK/FD Value',
  },
  {
    id: 'betting_props',
    label: 'Game Lines & Player Props',
    description: 'Sportsbook Lines, Fair Projections, +EV Edge%, Win Prob% & Kelly Sizing',
  },
  {
    id: 'matchup_dossier',
    label: 'Matchup Dossier & Scheme',
    description: 'Exploitability Grade, 6-Axis Radar Scores, DC Rank, Blitz & Disguise Index',
  },
];

export const DATA_POINT_RANK_CATALOG: DataPointRankMeta[] = [
  // Receiving (17)
  { id: 'rec_targets', category: 'receiving', label: 'Targets', shortLabel: 'Tgt', higherIsBetter: true },
  { id: 'rec_receptions', category: 'receiving', label: 'Receptions', shortLabel: 'Rec', higherIsBetter: true },
  { id: 'rec_yards', category: 'receiving', label: 'Receiving Yards', shortLabel: 'RecYds', higherIsBetter: true },
  { id: 'rec_airYards', category: 'receiving', label: 'Air Yards', shortLabel: 'AirYds', higherIsBetter: true },
  { id: 'rec_yac', category: 'receiving', label: 'Yards After Catch (YAC)', shortLabel: 'YAC', higherIsBetter: true },
  { id: 'rec_yacPerRec', category: 'receiving', label: 'YAC / Reception', shortLabel: 'YAC/R', higherIsBetter: true },
  { id: 'rec_yacoe', category: 'receiving', label: 'YAC Over Expected (YACOE)', shortLabel: 'YACOE', higherIsBetter: true },
  { id: 'rec_yprr', category: 'receiving', label: 'Yards Per Route Run (YPRR)', shortLabel: 'YPRR', higherIsBetter: true },
  { id: 'rec_tprr', category: 'receiving', label: 'Targets Per Route Run (TPRR%)', shortLabel: 'TPRR%', higherIsBetter: true },
  { id: 'rec_firstRead', category: 'receiving', label: 'First-Read Target Share %', shortLabel: '1stRead%', higherIsBetter: true },
  { id: 'rec_adot', category: 'receiving', label: 'Average Depth of Target (aDOT)', shortLabel: 'aDOT', higherIsBetter: true },
  { id: 'rec_racr', category: 'receiving', label: 'RACR (Receiver Air Conversion)', shortLabel: 'RACR', higherIsBetter: true },
  { id: 'rec_contested', category: 'receiving', label: 'Contested Catch Rate %', shortLabel: 'Cont%', higherIsBetter: true },
  { id: 'rec_dropRate', category: 'receiving', label: 'Drop Rate % (Lower Better)', shortLabel: 'Drop%', higherIsBetter: false },
  { id: 'rec_separation', category: 'receiving', label: 'Avg Catch Separation (Yds)', shortLabel: 'Sep', higherIsBetter: true },
  { id: 'rec_epaPerTarget', category: 'receiving', label: 'EPA / Target', shortLabel: 'EPA/Tgt', higherIsBetter: true },
  { id: 'rec_grade', category: 'receiving', label: 'Receiving Composite Grade', shortLabel: 'Grade', higherIsBetter: true },

  // Rushing (14)
  { id: 'rush_carries', category: 'rushing', label: 'Carries', shortLabel: 'Att', higherIsBetter: true },
  { id: 'rush_yards', category: 'rushing', label: 'Rushing Yards', shortLabel: 'RushYds', higherIsBetter: true },
  { id: 'rush_ybcPerAtt', category: 'rushing', label: 'Yards Before Contact / Att', shortLabel: 'YBC/A', higherIsBetter: true },
  { id: 'rush_yacoPerAtt', category: 'rushing', label: 'Yards After Contact / Att', shortLabel: 'YACo/A', higherIsBetter: true },
  { id: 'rush_ryoe', category: 'rushing', label: 'Rush Yards Over Expected (RYOE)', shortLabel: 'RYOE', higherIsBetter: true },
  { id: 'rush_ryoePerAtt', category: 'rushing', label: 'RYOE / Attempt', shortLabel: 'RYOE/A', higherIsBetter: true },
  { id: 'rush_brokenTackles', category: 'rushing', label: 'Broken Tackles', shortLabel: 'BrkTkl', higherIsBetter: true },
  { id: 'rush_mtfPerAtt', category: 'rushing', label: 'Missed Tackles Forced / Att', shortLabel: 'MTF/A', higherIsBetter: true },
  { id: 'rush_elusive', category: 'rushing', label: 'Elusive Rating', shortLabel: 'Elusive', higherIsBetter: true },
  { id: 'rush_explosive', category: 'rushing', label: 'Explosive Run Rate %', shortLabel: 'Exp%', higherIsBetter: true },
  { id: 'rush_stuffRate', category: 'rushing', label: 'Stuff Rate % (Lower Better)', shortLabel: 'Stuff%', higherIsBetter: false },
  { id: 'rush_loadedBox', category: 'rushing', label: '8+ Box Rate % (Lower Easier)', shortLabel: '8+Box%', higherIsBetter: false },
  { id: 'rush_epaPerRush', category: 'rushing', label: 'EPA / Rush', shortLabel: 'EPA/R', higherIsBetter: true },
  { id: 'rush_grade', category: 'rushing', label: 'Rushing Composite Grade', shortLabel: 'Grade', higherIsBetter: true },

  // O-Line (12)
  { id: 'ol_ybc', category: 'oline', label: 'Team OL Avg YBC / Att', shortLabel: 'OLYBC', higherIsBetter: true },
  { id: 'ol_aly', category: 'oline', label: 'Adjusted Line Yards (ALY)', shortLabel: 'ALY', higherIsBetter: true },
  { id: 'ol_rbwr', category: 'oline', label: 'Run Block Win Rate % (RBWR)', shortLabel: 'RBWR%', higherIsBetter: true },
  { id: 'ol_pbwr', category: 'oline', label: 'Pass Block Win Rate % (PBWR)', shortLabel: 'PBWR%', higherIsBetter: true },
  { id: 'ol_pressureAllowed', category: 'oline', label: 'Pressure Allowed % (Lower Better)', shortLabel: 'Pres%', higherIsBetter: false },
  { id: 'ol_quickPressure', category: 'oline', label: 'Quick Pressure % (Lower Better)', shortLabel: 'QPres%', higherIsBetter: false },
  { id: 'ol_sackRate', category: 'oline', label: 'Sack Rate Allowed % (Lower Better)', shortLabel: 'Sack%', higherIsBetter: false },
  { id: 'ol_timeToPressure', category: 'oline', label: 'Avg Time to Pressure (sec)', shortLabel: 'TTP', higherIsBetter: true },
  { id: 'ol_stuffedRate', category: 'oline', label: 'OL Stuffed Run % (Lower Better)', shortLabel: 'Stuff%', higherIsBetter: false },
  { id: 'ol_zoneYbc', category: 'oline', label: 'Zone Scheme OL YBC', shortLabel: 'ZoneYBC', higherIsBetter: true },
  { id: 'ol_gapYbc', category: 'oline', label: 'Gap Scheme OL YBC', shortLabel: 'GapYBC', higherIsBetter: true },
  { id: 'ol_grade', category: 'oline', label: 'Overall OL Grade', shortLabel: 'OLGrade', higherIsBetter: true },

  // QB Accuracy (15)
  { id: 'qb_compPct', category: 'qb', label: 'Completion %', shortLabel: 'Comp%', higherIsBetter: true },
  { id: 'qb_cpoe', category: 'qb', label: 'Overall CPOE %', shortLabel: 'CPOE%', higherIsBetter: true },
  { id: 'qb_onTarget', category: 'qb', label: 'On-Target Throw %', shortLabel: 'OnTgt%', higherIsBetter: true },
  { id: 'qb_badThrow', category: 'qb', label: 'Bad Throw % (Lower Better)', shortLabel: 'Bad%', higherIsBetter: false },
  { id: 'qb_adot', category: 'qb', label: 'QB aDOT', shortLabel: 'aDOT', higherIsBetter: true },
  { id: 'qb_ttt', category: 'qb', label: 'Time to Throw (sec)', shortLabel: 'TTT', higherIsBetter: false },
  { id: 'qb_epaPerDb', category: 'qb', label: 'EPA / Dropback', shortLabel: 'EPA/DB', higherIsBetter: true },
  { id: 'qb_cleanPocket', category: 'qb', label: 'Clean Pocket Comp %', shortLabel: 'Clean%', higherIsBetter: true },
  { id: 'qb_underPressure', category: 'qb', label: 'Under Pressure Comp %', shortLabel: 'Pres%', higherIsBetter: true },
  { id: 'qb_pressureDrop', category: 'qb', label: 'Pressure Accuracy Drop % (Lower Better)', shortLabel: 'Drop%', higherIsBetter: false },
  { id: 'qb_playAction', category: 'qb', label: 'Play-Action Comp %', shortLabel: 'PA%', higherIsBetter: true },
  { id: 'qb_deepBall', category: 'qb', label: 'Deep Ball (20+ Air) Comp %', shortLabel: 'Deep%', higherIsBetter: true },
  { id: 'qb_wrCpoe', category: 'qb', label: 'QB-to-WR CPOE %', shortLabel: 'WR CPOE', higherIsBetter: true },
  { id: 'qb_teCpoe', category: 'qb', label: 'QB-to-TE CPOE %', shortLabel: 'TE CPOE', higherIsBetter: true },
  { id: 'qb_rbCpoe', category: 'qb', label: 'QB-to-RB CPOE %', shortLabel: 'RB CPOE', higherIsBetter: true },

  // Fantasy Scoring (11)
  { id: 'fant_ppr', category: 'fantasy_scoring', label: 'Full PPR Projection', shortLabel: 'PPR', higherIsBetter: true },
  { id: 'fant_halfPpr', category: 'fantasy_scoring', label: 'Half-PPR Projection', shortLabel: 'Half', higherIsBetter: true },
  { id: 'fant_std', category: 'fantasy_scoring', label: 'Standard Projection', shortLabel: 'Std', higherIsBetter: true },
  { id: 'fant_tep', category: 'fantasy_scoring', label: 'TE-Premium Projection', shortLabel: 'TEP', higherIsBetter: true },
  { id: 'fant_pass6', category: 'fantasy_scoring', label: '6pt PassTD Projection', shortLabel: '6ptTD', higherIsBetter: true },
  { id: 'fant_floorP10', category: 'fantasy_scoring', label: 'P10 Floor Projection', shortLabel: 'Floor', higherIsBetter: true },
  { id: 'fant_ceilingP90', category: 'fantasy_scoring', label: 'P90 Ceiling Projection', shortLabel: 'Ceil', higherIsBetter: true },
  { id: 'fant_dkSalary', category: 'fantasy_scoring', label: 'DraftKings Salary', shortLabel: 'DK Sal', higherIsBetter: true },
  { id: 'fant_dkValue', category: 'fantasy_scoring', label: 'DraftKings Value (pts/$1k)', shortLabel: 'DK Val', higherIsBetter: true },
  { id: 'fant_fdSalary', category: 'fantasy_scoring', label: 'FanDuel Salary', shortLabel: 'FD Sal', higherIsBetter: true },
  { id: 'fant_fdValue', category: 'fantasy_scoring', label: 'FanDuel Value (pts/$1k)', shortLabel: 'FD Val', higherIsBetter: true },

  // Betting & Props (7)
  { id: 'bet_bookLine', category: 'betting_props', label: 'Sportsbook Prop Line', shortLabel: 'Line', higherIsBetter: true },
  { id: 'bet_modelProj', category: 'betting_props', label: 'Quant Fair Projection', shortLabel: 'Proj', higherIsBetter: true },
  { id: 'bet_edgePct', category: 'betting_props', label: 'Expected Value Edge %', shortLabel: 'Edge%', higherIsBetter: true },
  { id: 'bet_winProb', category: 'betting_props', label: 'Model Win Probability %', shortLabel: 'Win%', higherIsBetter: true },
  { id: 'bet_kellyUnits', category: 'betting_props', label: 'Quarter-Kelly Stake Units', shortLabel: 'Kelly', higherIsBetter: true },
  { id: 'bet_vegasTotal', category: 'betting_props', label: 'Vegas Game Total O/U', shortLabel: 'Total', higherIsBetter: true },
  { id: 'bet_vegasSpread', category: 'betting_props', label: 'Vegas Spread Magnitude', shortLabel: '|Spread|', higherIsBetter: false },

  // Matchup Dossier & Scheme (10)
  { id: 'dos_exploitability', category: 'matchup_dossier', label: 'Overall Exploitability Score', shortLabel: 'Exploit', higherIsBetter: true },
  { id: 'dos_volume', category: 'matchup_dossier', label: 'Volume / Usage Score', shortLabel: 'Volume', higherIsBetter: true },
  { id: 'dos_efficiency', category: 'matchup_dossier', label: 'Efficiency Score', shortLabel: 'Eff', higherIsBetter: true },
  { id: 'dos_trench', category: 'matchup_dossier', label: 'OL Trench Score', shortLabel: 'Trench', higherIsBetter: true },
  { id: 'dos_defMatchup', category: 'matchup_dossier', label: 'Defensive Matchup Advantage', shortLabel: 'DefAdv', higherIsBetter: true },
  { id: 'dos_script', category: 'matchup_dossier', label: 'Game-Script Fit Score', shortLabel: 'Script', higherIsBetter: true },
  { id: 'dos_healthEnv', category: 'matchup_dossier', label: 'Health & Weather Score', shortLabel: 'Env', higherIsBetter: true },
  { id: 'dos_defEpaRank', category: 'matchup_dossier', label: 'Opposing Def Rank (Lower = Stiffer)', shortLabel: 'DefRk', higherIsBetter: true },
  { id: 'dos_blitzRate', category: 'matchup_dossier', label: 'Opposing Blitz Rate %', shortLabel: 'Blitz%', higherIsBetter: false },
  { id: 'dos_disguise', category: 'matchup_dossier', label: 'Opposing Disguise Index', shortLabel: 'Disg', higherIsBetter: false },
];

export const DATA_POINT_META_BY_ID: Record<string, DataPointRankMeta> = Object.fromEntries(
  DATA_POINT_RANK_CATALOG.map((item) => [item.id, item])
);

export function getDataPointMeta(id: string): DataPointRankMeta | undefined {
  return DATA_POINT_META_BY_ID[id];
}

export function getCategoryMetricIds(category: RankingCategoryId): string[] {
  return DATA_POINT_RANK_CATALOG.filter((m) => m.category === category).map(
    (m) => m.id
  );
}

export function computeMetricRankings(
  values: Array<number | null | undefined>,
  higherIsBetter = true
): Array<MetricRankResult | null> {
  const validIndices: Array<{ idx: number; val: number }> = [];
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i];
    if (typeof v === 'number' && Number.isFinite(v)) {
      validIndices.push({ idx: i, val: v });
    }
  }

  const total = validIndices.length;
  const output: Array<MetricRankResult | null> = new Array(values.length).fill(null);
  if (total === 0) return output;

  validIndices.sort((a, b) => (higherIsBetter ? b.val - a.val : a.val - b.val));

  let currentRank = 1;
  for (let pos = 0; pos < validIndices.length; pos += 1) {
    if (pos > 0 && validIndices[pos].val !== validIndices[pos - 1].val) {
      currentRank = pos + 1;
    }
    const percentile =
      total === 1 ? 100 : Math.round(((total - currentRank) / (total - 1)) * 100);
    output[validIndices[pos].idx] = {
      rank: currentRank,
      total,
      percentile,
    };
  }

  return output;
}

export function computeDatasetRankingLookup<T>(
  rows: T[],
  specs: Array<{
    metricId: string;
    accessor: (row: T) => number | null | undefined;
    higherIsBetter?: boolean;
  }>
): Record<string, Array<MetricRankResult | null>> {
  const result: Record<string, Array<MetricRankResult | null>> = {};
  for (const spec of specs) {
    const meta = getDataPointMeta(spec.metricId);
    const higher =
      spec.higherIsBetter !== undefined
        ? spec.higherIsBetter
        : meta
          ? meta.higherIsBetter
          : true;
    const rawValues = rows.map((row) => spec.accessor(row));
    result[spec.metricId] = computeMetricRankings(rawValues, higher);
  }
  return result;
}

export function getOrdinalPercentile(pct: number): string {
  const rounded = Math.max(0, Math.min(100, Math.round(pct)));
  const mod100 = rounded % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${rounded}th%`;
  const mod10 = rounded % 10;
  if (mod10 === 1) return `${rounded}st%`;
  if (mod10 === 2) return `${rounded}nd%`;
  if (mod10 === 3) return `${rounded}rd%`;
  return `${rounded}th%`;
}

export function formatRankLabel(
  info: MetricRankResult | null | undefined,
  mode: RankingDisplayMode
): string {
  if (!info || mode === 'off') return '';
  const absStr = `#${info.rank}/${info.total}`;
  const pctStr = getOrdinalPercentile(info.percentile);
  if (mode === 'absolute') return absStr;
  if (mode === 'percentile') return pctStr;
  return `${absStr} · ${pctStr}`;
}

export function getRankBadgeTone(
  percentile: number
): 'emerald' | 'cyan' | 'amber' | 'rose' {
  if (percentile >= 75) return 'emerald';
  if (percentile >= 50) return 'cyan';
  if (percentile >= 25) return 'amber';
  return 'rose';
}

export function createDefaultRankingState(): Record<string, RankingDisplayMode> {
  const state: Record<string, RankingDisplayMode> = {};
  for (const item of DATA_POINT_RANK_CATALOG) {
    state[item.id] = 'off';
  }
  return state;
}

export function applyScopeMode(
  current: Record<string, RankingDisplayMode>,
  metricIds: string[],
  mode: RankingDisplayMode
): Record<string, RankingDisplayMode> {
  const next: Record<string, RankingDisplayMode> = { ...current };
  for (const id of metricIds) {
    next[id] = mode;
  }
  return next;
}

export function applyCategoryMode(
  current: Record<string, RankingDisplayMode>,
  category: RankingCategoryId,
  mode: RankingDisplayMode
): Record<string, RankingDisplayMode> {
  return applyScopeMode(current, getCategoryMetricIds(category), mode);
}

export function applyAllMode(
  current: Record<string, RankingDisplayMode>,
  mode: RankingDisplayMode
): Record<string, RankingDisplayMode> {
  return applyScopeMode(
    current,
    DATA_POINT_RANK_CATALOG.map((m) => m.id),
    mode
  );
}

export function summarizeMetricModes(
  current: Record<string, RankingDisplayMode>,
  metricIds: string[]
): RankScopeSummary {
  if (metricIds.length === 0) return 'off';
  const first = current[metricIds[0]] || 'off';
  for (let i = 1; i < metricIds.length; i += 1) {
    if ((current[metricIds[i]] || 'off') !== first) {
      return 'mixed';
    }
  }
  return first;
}

export function getNextCycledMode(current: RankingDisplayMode): RankingDisplayMode {
  switch (current) {
    case 'off':
      return 'both';
    case 'both':
      return 'percentile';
    case 'percentile':
      return 'absolute';
    case 'absolute':
    default:
      return 'off';
  }
}
