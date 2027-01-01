import { computeEffectiveWeekDefense } from './effectiveMatchupEngine';
import { getGameWeatherForecast } from './stadiumWeatherEngine';

export type DefenseSeverityTier = 'CRITICAL' | 'SEVERE' | 'MODERATE' | 'LOW';

export type InjuryWindowTag =
  | 'EARLY_SEASON_IR'
  | 'MID_SEASON_IR'
  | 'LATE_SEASON_IR'
  | 'PUP'
  | 'WEEK17_OUT'
  | 'WEEK17_DNP'
  | 'WEEK17_Q';

export interface FullSeasonStarterInjury {
  playerName: string;
  position: string;
  side: 'DEFENSE' | 'OFFENSE';
  status: 'IR' | 'PUP' | 'OUT' | 'DNP' | 'Q' | 'LP';
  injuryWindow: InjuryWindowTag;
  isStar: boolean;
  injuryDetail: string;
  impactNote: string;
}

export interface OpposingDefenseAuditCard {
  team: string;
  teamName: string;
  opponentWeek17: string;
  isHome: boolean;
  severityTier: DefenseSeverityTier;
  severityScore: number;
  seasonRunRank: number;
  effectiveRunRank: number;
  seasonPassRank: number;
  effectivePassRank: number;
  starStartersOutCount: number;
  totalDefStartersInjured: number;
  starDefInjuries: FullSeasonStarterInjury[];
  otherDefInjuries: FullSeasonStarterInjury[];
  offenseCascades: FullSeasonStarterInjury[];
  weatherSummary: string;
  analyticalSummary: string;
  exploitationAngles: string[];
  featuredOpposingPlayers: string[];
}

export interface FullSeasonDefenseInjuryAuditResult {
  generatedAtIso: string;
  verifiedAsOf: string;
  week: number;
  summary: {
    totalDefenses: number;
    criticalCount: number;
    severeCount: number;
    moderateCount: number;
    lowCount: number;
    totalStarDefOut: number;
    totalDefInjuries: number;
    totalOffenseCascades: number;
  };
  defenses: OpposingDefenseAuditCard[];
}

const VERIFIED_AS_OF = 'Dec 31, 2026';

const TEAM_NAMES: Record<string, string> = {
  ARI: 'Arizona Cardinals',
  ATL: 'Atlanta Falcons',
  BAL: 'Baltimore Ravens',
  BUF: 'Buffalo Bills',
  CAR: 'Carolina Panthers',
  CHI: 'Chicago Bears',
  CIN: 'Cincinnati Bengals',
  CLE: 'Cleveland Browns',
  DAL: 'Dallas Cowboys',
  DEN: 'Denver Broncos',
  DET: 'Detroit Lions',
  GB: 'Green Bay Packers',
  HOU: 'Houston Texans',
  IND: 'Indianapolis Colts',
  JAX: 'Jacksonville Jaguars',
  KC: 'Kansas City Chiefs',
  LAC: 'Los Angeles Chargers',
  LAR: 'Los Angeles Rams',
  LV: 'Las Vegas Raiders',
  MIA: 'Miami Dolphins',
  MIN: 'Minnesota Vikings',
  NE: 'New England Patriots',
  NO: 'New Orleans Saints',
  NYG: 'New York Giants',
  NYJ: 'New York Jets',
  PHI: 'Philadelphia Eagles',
  PIT: 'Pittsburgh Steelers',
  SEA: 'Seattle Seahawks',
  SF: 'San Francisco 49ers',
  TB: 'Tampa Bay Buccaneers',
  TEN: 'Tennessee Titans',
  WAS: 'Washington Commanders',
};

const WEEK17_OPPONENT_MAP: Record<string, { opp: string; homeTeam: string }> = {
  BAL: { opp: 'CIN', homeTeam: 'CIN' },
  CIN: { opp: 'BAL', homeTeam: 'CIN' },
  WAS: { opp: 'JAX', homeTeam: 'JAX' },
  JAX: { opp: 'WAS', homeTeam: 'JAX' },
  KC: { opp: 'LAC', homeTeam: 'LAC' },
  LAC: { opp: 'KC', homeTeam: 'LAC' },
  NO: { opp: 'ATL', homeTeam: 'ATL' },
  ATL: { opp: 'NO', homeTeam: 'ATL' },
  SEA: { opp: 'CAR', homeTeam: 'CAR' },
  CAR: { opp: 'SEA', homeTeam: 'CAR' },
  IND: { opp: 'CLE', homeTeam: 'CLE' },
  CLE: { opp: 'IND', homeTeam: 'CLE' },
  NYG: { opp: 'DAL', homeTeam: 'DAL' },
  DAL: { opp: 'NYG', homeTeam: 'DAL' },
  BUF: { opp: 'MIA', homeTeam: 'MIA' },
  MIA: { opp: 'BUF', homeTeam: 'MIA' },
  MIN: { opp: 'NYJ', homeTeam: 'NYJ' },
  NYJ: { opp: 'MIN', homeTeam: 'NYJ' },
  LAR: { opp: 'TB', homeTeam: 'TB' },
  TB: { opp: 'LAR', homeTeam: 'TB' },
  PIT: { opp: 'TEN', homeTeam: 'TEN' },
  TEN: { opp: 'PIT', homeTeam: 'TEN' },
  LV: { opp: 'ARI', homeTeam: 'ARI' },
  ARI: { opp: 'LV', homeTeam: 'ARI' },
  DET: { opp: 'CHI', homeTeam: 'CHI' },
  CHI: { opp: 'DET', homeTeam: 'CHI' },
  PHI: { opp: 'SF', homeTeam: 'SF' },
  SF: { opp: 'PHI', homeTeam: 'SF' },
  DEN: { opp: 'NE', homeTeam: 'NE' },
  NE: { opp: 'DEN', homeTeam: 'NE' },
  HOU: { opp: 'GB', homeTeam: 'GB' },
  GB: { opp: 'HOU', homeTeam: 'GB' },
};

interface CuratedDefenseEntry {
  team: string;
  severityTier: DefenseSeverityTier;
  severityScore: number;
  seasonRunRankOverride?: number;
  effectiveRunRankOverride?: number;
  seasonPassRankOverride?: number;
  effectivePassRankOverride?: number;
  injuries: FullSeasonStarterInjury[];
  analyticalSummary: string;
  exploitationAngles: string[];
  featuredOpposingPlayers: string[];
}

export const FULL_SEASON_WEEK17_DEFENSE_AUDITS: readonly CuratedDefenseEntry[] = [
  {
    team: 'BAL',
    severityTier: 'CRITICAL',
    severityScore: 95,
    injuries: [
      { playerName: 'Kyle Hamilton', position: 'S', side: 'DEFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: true, injuryDetail: 'Groin', impactNote: 'Removes premier slot/box eraser' },
      { playerName: 'Marlon Humphrey', position: 'CB', side: 'DEFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: true, injuryDetail: 'Stinger', impactNote: 'Removes CB1 boundary lockdown' },
      { playerName: 'Mike Green', position: 'OLB', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Foot (season)', impactNote: 'Team sack leader lost to IR' },
      { playerName: 'Chidobe Awuzie', position: 'CB', side: 'DEFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: false, injuryDetail: 'Neck', impactNote: 'CB2 out — backup corners on Ja’Marr Chase & Tee Higgins' },
      { playerName: 'Jaylinn Hawkins', position: 'S', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Back (season)', impactNote: 'Depth safety lost for year' },
      { playerName: 'Tavius Robinson', position: 'EDGE', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: false, injuryDetail: 'Season-ending IR', impactNote: 'Reduces edge rotation' },
      { playerName: 'John Jenkins', position: 'DL', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Season-ending IR', impactNote: 'Interior DL depth thinned' },
      { playerName: 'Lamar Jackson', position: 'QB', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Thumb (season)', impactNote: 'Keeps BAL defense on the field longer' },
      { playerName: 'Ronnie Stanley', position: 'LT', side: 'OFFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: true, injuryDetail: 'Ankle', impactNote: 'Offensive drive sustainability drops' },
    ],
    analyticalSummary: 'Baltimore has lost its entire starting secondary core (Hamilton, Humphrey, Awuzie, Hawkins) plus breakout sack leader Mike Green. Slot/seam containment collapses against Joe Burrow, Ja’Marr Chase, and Mike Gesicki, while run defense degrades less sharply.',
    exploitationAngles: ['Joe Burrow OVER 268.5 pass yds (FQ Fair 293)', 'Ja’Marr Chase / Mike Gesicki seam & YAC explosion', 'Roquan Smith IDP1 massive tackle funnel'],
    featuredOpposingPlayers: ['Joe Burrow', "Ja'Marr Chase", 'Chase Brown', 'Mike Gesicki'],
  },
  {
    team: 'TB',
    severityTier: 'CRITICAL',
    severityScore: 94,
    injuries: [
      { playerName: 'Vita Vea', position: 'NT', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Knee (season)', impactNote: 'All-Pro A-gap anchor lost; double teams climb cleanly' },
      { playerName: 'Antoine Winfield Jr.', position: 'S', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Ankle (season)', impactNote: 'All-Pro alley run support & deep coverage out' },
      { playerName: 'Josiah Trotter', position: 'ILB', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Torn ACL W16 (125 tkls)', impactNote: 'Green-dot leading tackler lost for year' },
      { playerName: 'Al-Quadin Muhammad', position: 'OLB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Illness', impactNote: 'Thinning edge depth' },
      { playerName: 'Jacob Parrish', position: 'CB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Concussion', impactNote: 'Secondary depth strained' },
      { playerName: 'Tristan Wirfs', position: 'LT', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Knee (season)', impactNote: 'Stalls TB drives, boosting LAR positive run script' },
      { playerName: 'Bucky Irving', position: 'RB', side: 'OFFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Ankle / personal', impactNote: 'Limits TB time of possession' },
    ],
    analyticalSummary: 'Tampa Bay lost the entire vertical spine of its defense inside 10 days: NT Vita Vea, leading tackler Josiah Trotter, and All-Pro safety Antoine Winfield Jr. Season #5 run defense is completely obsolete — effective rank drops straight to #23.',
    exploitationAngles: ['Blake Corum OVER 74.5 rush yds (FQ Fair 91)', 'LAR positive rushing game script with Wirfs IR', 'Tykee Smith IDP DB1 box-tackle surge'],
    featuredOpposingPlayers: ['Blake Corum'],
  },
  {
    team: 'PHI',
    severityTier: 'CRITICAL',
    severityScore: 92,
    seasonRunRankOverride: 11,
    effectiveRunRankOverride: 27,
    seasonPassRankOverride: 12,
    effectivePassRankOverride: 24,
    injuries: [
      { playerName: 'Jonathan Greenard', position: 'EDGE', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Season-ending IR', impactNote: 'Primary edge rusher removed' },
      { playerName: 'Zack Baun', position: 'LB', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: true, injuryDetail: 'Lumbar back W9 (season)', impactNote: 'All-Pro off-ball coverage & blitz LB out' },
      { playerName: 'Jalen Carter', position: 'DT', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_Q', isStar: true, injuryDetail: 'Hand / neck (monitor)', impactNote: 'Dominant interior disrupter questionable' },
      { playerName: 'Jeremiah Trotter Jr.', position: 'MLB', side: 'DEFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: false, injuryDetail: 'Major W16 knee injury', impactNote: 'Defensive signal-caller carted off' },
      { playerName: 'Jalyx Hunt', position: 'EDGE', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Multi-week IR (season)', impactNote: 'EDGE2 depth erased' },
      { playerName: 'Byron Young', position: 'DT', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Pectoral (season)', impactNote: 'Interior DL rotation depleted' },
      { playerName: 'Marcus Epps', position: 'S', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Shoulder (season)', impactNote: 'Starting safety lost' },
      { playerName: 'Nolan Smith', position: 'OLB', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Elbow', impactNote: 'Operating limited on edge' },
      { playerName: 'Saquon Barkley', position: 'RB', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Neck (season)', impactNote: 'Shortens PHI drives; keeps exhausted front 7 on field' },
      { playerName: 'Joe Milton III', position: 'QB', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Ankle (season)', impactNote: 'Reduces offensive ceiling' },
    ],
    analyticalSummary: 'Philly is down both starting off-ball LBs (Baun + signal-caller Trotter Jr.), two edges (Greenard + Hunt), DT Byron Young, safety Marcus Epps, and potentially Jalen Carter. Even in a Levi’s rainstorm (75% rain, 16 mph SSE), SF can lean heavily on CMC rushing & checkdowns.',
    exploitationAngles: ['Christian McCaffrey heavy volume & checkdown floor (19.8 PPR)', 'Smael Mondon IDP sleeper (expanded LB snaps)', 'PHI @ SF UNDER 44.5 (+8.47% EV) weather script'],
    featuredOpposingPlayers: ['Christian McCaffrey', 'Brock Purdy'],
  },
  {
    team: 'DET',
    severityTier: 'CRITICAL',
    severityScore: 89,
    injuries: [
      { playerName: 'Aidan Hutchinson', position: 'DE', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: true, injuryDetail: 'Torn ACL W10 (season)', impactNote: 'Franchise pass-rush engine gone' },
      { playerName: 'Brian Branch', position: 'S', side: 'DEFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: true, injuryDetail: 'Concussion protocol', impactNote: 'Opens middle seam & RB checkdowns' },
      { playerName: 'Jack Campbell', position: 'MLB', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: true, injuryDetail: 'Neck (late return window)', impactNote: 'Core run-fit MIKE linebacker out' },
      { playerName: 'Malcolm Rodriguez', position: 'LB', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: false, injuryDetail: 'Ankle (return window)', impactNote: 'Box linebacker depth thinned' },
      { playerName: 'Joe Bachie', position: 'LB', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: false, injuryDetail: 'Knee (season)', impactNote: 'LB rotation stripped' },
      { playerName: 'Kerby Joseph', position: 'S', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Personal (monitor)', impactNote: 'Potential secondary absence' },
      { playerName: 'Thomas Harper', position: 'S', side: 'DEFENSE', status: 'Q', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Ankle', impactNote: 'Safety depth banged up' },
      { playerName: 'Penei Sewell', position: 'LT', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Knee / MCL (season)', impactNote: 'Major offensive trench blow' },
      { playerName: 'Blake Miller', position: 'RT', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Season-ending IR', impactNote: 'Both starting tackles compromised' },
      { playerName: 'Chris Hubbard', position: 'OT', side: 'OFFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: false, injuryDetail: 'Knee (season)', impactNote: 'OT depth depleted' },
    ],
    analyticalSummary: 'Losing Aidan Hutchinson permanently erased Detroit’s edge rush, and stacking Brian Branch + Jack Campbell + Malcolm Rodriguez strips away middle-field tackling and checkdown coverage. Huge lift for D’Andre Swift and Cole Kmet in 29°F Soldier Field crosswinds.',
    exploitationAngles: ["D'Andre Swift smash ground/checkdown workload (19.0 PPR)", 'Cole Kmet short-zone target floor in crosswind', 'DET @ CHI UNDER 51.5 (+2.24% EV)'],
    featuredOpposingPlayers: ["D'Andre Swift", 'Cole Kmet', 'Caleb Williams'],
  },
  {
    team: 'IND',
    severityTier: 'CRITICAL',
    severityScore: 86,
    seasonRunRankOverride: 15,
    effectiveRunRankOverride: 25,
    seasonPassRankOverride: 10,
    effectivePassRankOverride: 27,
    injuries: [
      { playerName: 'Sauce Gardner', position: 'CB', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Fractured neck vertebra W14', impactNote: 'Lockdown CB1 out for season' },
      { playerName: 'Grover Stewart', position: 'DT', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Calf W15 (season)', impactNote: 'Premier interior run stopper out' },
      { playerName: 'CJ Allen', position: 'LB', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Hamstring W15 (season)', impactNote: 'Starting LB lost' },
      { playerName: 'Jaylon Carlies', position: 'LB', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Neck (season)', impactNote: 'Second starting LB on IR' },
      { playerName: 'Caden Curry', position: 'DE', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: false, injuryDetail: 'Wrist (season)', impactNote: 'Edge depth weakened' },
      { playerName: 'Bernhard Raimann', position: 'LT', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Hip labral tear (season)', impactNote: 'IND offense stalled — short fields for CLE' },
    ],
    analyticalSummary: 'Indianapolis lost its All-Pro CB1 (Sauce Gardner), anchor NT (Grover Stewart), and both starting linebackers (CJ Allen, Jaylon Carlies) to IR in December. Season-long #10 pass / #15 run ranks are severely inflated — big upgrade for Shedeur Sanders.',
    exploitationAngles: ['Shedeur Sanders climbs to #2 QB among user options (15.0 pts, low INT risk)', 'Soft interior rush lanes & cleaner perimeter windows'],
    featuredOpposingPlayers: ['Shedeur Sanders'],
  },
  {
    team: 'MIA',
    severityTier: 'SEVERE',
    severityScore: 81,
    seasonRunRankOverride: 24,
    effectiveRunRankOverride: 30,
    seasonPassRankOverride: 21,
    effectivePassRankOverride: 28,
    injuries: [
      { playerName: 'Zach Sieler', position: 'DT', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: true, injuryDetail: 'Ruptured biceps W9 (season)', impactNote: 'Veteran interior defensive anchor lost' },
      { playerName: 'Minkah Fitzpatrick', position: 'S', side: 'DEFENSE', status: 'Q', injuryWindow: 'WEEK17_Q', isStar: true, injuryDetail: 'Calf (week-to-week)', impactNote: 'Deep safety quartermaster sidelined/limited' },
      { playerName: 'Jordan Phillips', position: 'DT', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: false, injuryDetail: 'Upper body (season)', impactNote: 'Run-stuffing DT2 lost' },
      { playerName: 'Zeek Biggers', position: 'DT', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: false, injuryDetail: 'Knee (season)', impactNote: 'Third DT on IR — interior gutted' },
      { playerName: 'Tyrel Dodson', position: 'LB', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Chest (monitor)', impactNote: 'Middle LB battling injury' },
      { playerName: 'Isaiah Johnson', position: 'CB', side: 'DEFENSE', status: 'IR', injuryWindow: 'EARLY_SEASON_IR', isStar: false, injuryDetail: 'Torn ACL (season)', impactNote: 'CB depth depleted' },
    ],
    analyticalSummary: 'Three interior defensive tackles — led by anchor Zach Sieler — are on season-ending IR, paired with Minkah Fitzpatrick missing time on the back end. Buffalo (-14.5) dominates A/B gaps and soft intermediate zones.',
    exploitationAngles: ['Josh Allen QB1 (24.1 pts, 41 rush yds)', 'James Cook RB smash script (19.6 PPR)', 'Khalil Shakir & Dalton Kincaid middle-zone volume'],
    featuredOpposingPlayers: ['Josh Allen', 'James Cook', 'Khalil Shakir', 'Dalton Kincaid'],
  },
  {
    team: 'DAL',
    severityTier: 'SEVERE',
    severityScore: 80,
    injuries: [
      { playerName: 'DaRon Bland', position: 'CB', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: true, injuryDetail: 'High ankle W10 (return slot closed)', impactNote: 'Ballhawk CB1 shut down for year' },
      { playerName: 'Quinnen Williams', position: 'DT', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: true, injuryDetail: 'Ribs (monitor)', impactNote: 'Top interior defender managing ribs' },
      { playerName: 'Shavon Revel Jr.', position: 'CB', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Ankle (season-ending surgery)', impactNote: 'Second starting boundary CB lost' },
      { playerName: 'James Houston', position: 'OLB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Illness', impactNote: 'Pass-rush rotation down' },
      { playerName: 'Marist Liufau', position: 'OLB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Illness', impactNote: 'LB/EDGE depth thinned' },
      { playerName: 'Malik Hooker', position: 'S', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Back', impactNote: 'Safety room nicked up' },
      { playerName: 'Otito Ogbonnia', position: 'DT', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Ankle', impactNote: 'Interior DL depth thinned' },
      { playerName: 'CeeDee Lamb', position: 'WR', side: 'OFFENSE', status: 'DNP', injuryWindow: 'WEEK17_Q', isStar: true, injuryDetail: 'Concussion protocol (DNP Wed)', impactNote: 'Key offensive monitor for shootout pace' },
      { playerName: 'Jake Ferguson', position: 'TE', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Season-ending IR', impactNote: 'Promotes Brevyn Spann-Ford to 90% TE snaps' },
      { playerName: 'Luke Schoonmaker', position: 'TE', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Ankle (season)', impactNote: 'TE2 out — zero competition behind Spann-Ford' },
    ],
    analyticalSummary: 'Already owning the NFL’s #32 run defense and #31 pass defense, Dallas lost both starting boundary corners (DaRon Bland + Shavon Revel Jr.) to IR. Prime indoor AT&T Dome shootout environment (O/U 53.5, v3 55.0).',
    exploitationAngles: ['Jameis Winston clear #1 start among user QBs (18.1 4pt / 21.9 6pt)', 'Malik Nabers & Isaiah Likely dome ceiling', 'NYG @ DAL OVER 53.5 (+1.95% EV)'],
    featuredOpposingPlayers: ['Jameis Winston', 'Malik Nabers', 'Isaiah Likely', 'Tyrone Tracy Jr.'],
  },
  {
    team: 'NE',
    severityTier: 'SEVERE',
    severityScore: 76,
    injuries: [
      { playerName: 'Harold Landry III', position: 'EDGE', side: 'DEFENSE', status: 'PUP', injuryWindow: 'PUP', isStar: true, injuryDetail: 'Knee (Reserve/PUP)', impactNote: 'Top veteran edge rusher sidelined' },
      { playerName: 'Christian Elliss', position: 'LB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Concussion', impactNote: 'Starting LB out of early practice' },
      { playerName: 'Darius Muasau', position: 'LB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Shoulder', impactNote: 'Second LB DNP' },
      { playerName: 'Namdi Obiazor', position: 'LB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Ankle', impactNote: 'Third LB DNP — heavy PS elevations' },
      { playerName: 'Drake Maye', position: 'QB', side: 'OFFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: true, injuryDetail: 'Fractured fibula', impactNote: 'Tommy DeVito starts — short fields for DEN' },
      { playerName: 'A.J. Brown', position: 'WR', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Hamstring (IR)', impactNote: 'Removes NE’s WR1 explosiveness' },
      { playerName: 'Mike Onwenu', position: 'OG', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Season-ending IR', impactNote: 'Weakens NE interior OL' },
      { playerName: 'Caleb Lomu', position: 'OT', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Season-ending IR', impactNote: 'Weakens tackle depth' },
    ],
    analyticalSummary: 'With Harold Landry III on PUP and three off-ball LBs all DNP entering SNF, New England’s middle-zone coverage and interior run fits collapse (#10→#17 run D, #24→#28 pass D), fueling Pat Bryant’s WR1 projection.',
    exploitationAngles: ['Pat Bryant OVER 68.5 rec yds (FQ Fair 84, 8.8 proj tgts)', 'Jonah Coleman boosted floor (though still splitting w/ RJ Harvey)'],
    featuredOpposingPlayers: ['Pat Bryant', 'Jonah Coleman'],
  },
  {
    team: 'WAS',
    severityTier: 'SEVERE',
    severityScore: 74,
    injuries: [
      { playerName: 'Daron Payne', position: 'DT', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: true, injuryDetail: 'Jones fracture pre-W8 (season)', impactNote: 'Anchor DT lost for half the year' },
      { playerName: 'Javon Kinlaw', position: 'DT', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: false, injuryDetail: 'Extended interior DL IR', impactNote: 'Removes second interior starter' },
      { playerName: 'Deatrich Wise Jr.', position: 'DE', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Shoulder / foot (season)', impactNote: 'Starting DE out' },
      { playerName: 'Ale Kaho', position: 'LB', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: false, injuryDetail: 'Hamstring', impactNote: 'LB depth lost' },
      { playerName: 'Charles Omenihu', position: 'DE', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Calf', impactNote: 'Pass-rush depth strained' },
      { playerName: 'Quan Martin', position: 'DB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Groin', impactNote: 'Starting slot/safety out of practice' },
      { playerName: 'Percy Butler', position: 'S', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Hamstring', impactNote: 'Second starting safety DNP' },
      { playerName: "K'Lavon Chaisson", position: 'EDGE', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Knee', impactNote: 'Limited edge rusher' },
    ],
    analyticalSummary: 'Missing Daron Payne, Javon Kinlaw, Deatrich Wise Jr., and both starting safeties (Quan Martin, Percy Butler DNP) pushes Washington’s already-porous #29 pass defense straight to #32 effective — dream spot for Trevor Lawrence, Parker Washington, and Brenton Strange.',
    exploitationAngles: ['Parker Washington locked WR2 (17.6 PPR)', 'Trevor Lawrence top-5 QB floor (19.0 pts)', 'Brenton Strange TE2 upside (11.4 PPR)'],
    featuredOpposingPlayers: ['Parker Washington', 'Trevor Lawrence', 'Brenton Strange'],
  },
  {
    team: 'NYG',
    severityTier: 'SEVERE',
    severityScore: 72,
    seasonRunRankOverride: 21,
    effectiveRunRankOverride: 27,
    seasonPassRankOverride: 26,
    effectivePassRankOverride: 30,
    injuries: [
      { playerName: 'Tremaine Edmunds', position: 'MLB', side: 'DEFENSE', status: 'IR', injuryWindow: 'EARLY_SEASON_IR', isStar: true, injuryDetail: 'Torn pectoral W6 (season)', impactNote: 'Middle seam & TE coverage general gone' },
      { playerName: 'Chauncey Golston', position: 'DE', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Neck (season)', impactNote: 'Edge depth thinned' },
      { playerName: 'Thaddeus Dixon', position: 'CB', side: 'DEFENSE', status: 'IR', injuryWindow: 'EARLY_SEASON_IR', isStar: false, injuryDetail: 'Torn Achilles (season)', impactNote: 'CB depth lost early' },
      { playerName: 'Greg Newsome II', position: 'CB', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Ankle (return window)', impactNote: 'Ramping back off IR' },
      { playerName: 'Paulson Adebo', position: 'CB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Shoulder', impactNote: 'Starting boundary CB questionable' },
      { playerName: 'Deonte Banks', position: 'CB', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Concussion', impactNote: 'Working through protocol' },
      { playerName: 'J.J. McCarthy', position: 'QB', side: 'OFFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: true, injuryDetail: 'Fractured thumb W16', impactNote: 'Jameis Winston starts — higher-variance shootout pace' },
      { playerName: 'Francis Mauigoa', position: 'OL', side: 'OFFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Knee', impactNote: 'Pass protection concern' },
    ],
    analyticalSummary: 'Without Tremaine Edmunds anchoring the middle seam and with Adebo, Banks, and Newsome all injured or just returning off IR, NYG cannot contain Dallas’ indoor passing attack inside AT&T Dome (53.5 O/U, v3 55.0).',
    exploitationAngles: ['Dak Prescott OVER 264.5 pass yds (FQ Fair 284)', 'Brevyn Spann-Ford OVER 42.5 rec yds (90% snaps)', 'Javonte Williams RB1-borderline (19.8 PPR)'],
    featuredOpposingPlayers: ['Dak Prescott', 'Javonte Williams', 'Brevyn Spann-Ford', 'CeeDee Lamb'],
  },
  {
    team: 'LAC',
    severityTier: 'MODERATE',
    severityScore: 63,
    injuries: [
      { playerName: 'Daiyan Henley', position: 'LB', side: 'DEFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: true, injuryDetail: 'Knee', impactNote: 'Premier coverage LB ruled out — huge RB/slot opening' },
      { playerName: 'Teair Tart', position: 'DT', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Hamstring (season)', impactNote: 'Starting run-stuffing DT lost' },
      { playerName: 'Deane Leonard', position: 'CB', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Groin (return window)', impactNote: 'CB depth questionable' },
      { playerName: 'Isaiah World', position: 'OT', side: 'OFFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: false, injuryDetail: 'Knee', impactNote: 'Hurts Herbert protection vs Spagnuolo' },
    ],
    analyticalSummary: 'Removing coverage/tackling leader Daiyan Henley and starting DT Teair Tart turns LAC’s already-#30 run defense into the NFL’s #32 effective unit inside SoFi Dome — massive slot/checkdown lane for Rashee Rice (with Xavier Worthy OUT) and Kenneth Walker III.',
    exploitationAngles: ['Rashee Rice #1 FLEX (15.4 baseline → 17.2 upside w/ Worthy OUT)', 'Kenneth Walker III indoor RB smash (19.6 PPR)', 'Patrick Mahomes top-5 QB (19.0 pts)'],
    featuredOpposingPlayers: ['Patrick Mahomes', 'Rashee Rice', 'Kenneth Walker III', 'Emmett Johnson'],
  },
  {
    team: 'JAX',
    severityTier: 'MODERATE',
    severityScore: 60,
    seasonRunRankOverride: 18,
    effectiveRunRankOverride: 24,
    seasonPassRankOverride: 28,
    effectivePassRankOverride: 30,
    injuries: [
      { playerName: 'DaVon Hamilton', position: 'NT', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: true, injuryDetail: 'Torn quad W8 (season)', impactNote: 'Anchor nose tackle lost mid-season' },
      { playerName: 'Eric Murray', position: 'S', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: false, injuryDetail: 'Elbow W8 (season)', impactNote: 'Starting safety lost' },
      { playerName: 'Dennis Gardeck', position: 'LB', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Reserve/IR', impactNote: 'Edge/LB depth hit' },
      { playerName: 'Matt Dickerson', position: 'DT', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Neck (season)', impactNote: 'Interior DL depth thinned' },
      { playerName: 'Ventrell Miller', position: 'LB', side: 'DEFENSE', status: 'Q', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Knee', impactNote: 'Questionable LB spy option' },
    ],
    analyticalSummary: 'Missing anchor nose tackle DaVon Hamilton since Week 8 plus LB depth (Gardeck, Miller) opens prime interior rush and scramble lanes for Jayden Daniels (46 proj rush yds) against DC Anthony Campanile’s #30 defense.',
    exploitationAngles: ['Jayden Daniels QB2 overall (21.4 pts, 46 rush yds)'],
    featuredOpposingPlayers: ['Jayden Daniels'],
  },
  {
    team: 'ARI',
    severityTier: 'MODERATE',
    severityScore: 59,
    seasonRunRankOverride: 26,
    effectiveRunRankOverride: 30,
    seasonPassRankOverride: 29,
    effectivePassRankOverride: 32,
    injuries: [
      { playerName: 'Josh Sweat', position: 'OLB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: true, injuryDetail: 'Shoulder / foot', impactNote: 'Top edge rusher unlikely/limited' },
      { playerName: 'Denzel Burke', position: 'CB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Concussion', impactNote: 'Starting corner in protocol' },
      { playerName: 'Jared Harrison-Hunte', position: 'DL', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Hamstring (season)', impactNote: 'Rotational DL lost' },
      { playerName: 'Cody Simon', position: 'LB', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Shoulder / ankle', impactNote: 'LB rotation limited' },
      { playerName: 'Karson Sharar', position: 'LB', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Concussion', impactNote: 'Depth LB limited' },
    ],
    analyticalSummary: 'Already ranked #32 defensively, Arizona losing top edge rusher Josh Sweat and CB Denzel Burke indoors hands huge ceiling upside to Ashton Jeanty and Tre Tucker inside State Farm Dome.',
    exploitationAngles: ['Ashton Jeanty top-6 RB (19.1 PPR)', 'Tre Tucker top-5 active WR (16.0 PPR)'],
    featuredOpposingPlayers: ['Ashton Jeanty', 'Tre Tucker'],
  },
  {
    team: 'KC',
    severityTier: 'MODERATE',
    severityScore: 55,
    injuries: [
      { playerName: "L'Jarius Sneed", position: 'CB', side: 'DEFENSE', status: 'Q', injuryWindow: 'WEEK17_Q', isStar: true, injuryDetail: 'Knee (IR return)', impactNote: 'Shadow CB1 questionable after IR stint' },
      { playerName: 'Felix Anudike-Uzomah', position: 'DE', side: 'DEFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: false, injuryDetail: 'Elbow', impactNote: 'Edge rotation down' },
      { playerName: 'Omarr Norman-Lott', position: 'DT', side: 'DEFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: false, injuryDetail: 'Knee', impactNote: 'Interior DL depth thinned' },
      { playerName: 'Ethan Downs', position: 'DE', side: 'DEFENSE', status: 'IR', injuryWindow: 'EARLY_SEASON_IR', isStar: false, injuryDetail: 'Torn ACL (preseason)', impactNote: 'Full-year edge depth hit' },
      { playerName: 'Jadon Canady', position: 'DB', side: 'DEFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: false, injuryDetail: 'Shoulder / chest', impactNote: 'DB depth ruled out' },
      { playerName: 'R. Mason Thomas', position: 'DL', side: 'DEFENSE', status: 'Q', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Questionable', impactNote: 'Line rotation monitor' },
      { playerName: 'Xavier Worthy', position: 'WR', side: 'OFFENSE', status: 'OUT', injuryWindow: 'WEEK17_OUT', isStar: true, injuryDetail: 'Shoulder', impactNote: 'Major target consolidation boost to Rashee Rice' },
    ],
    analyticalSummary: 'Defensive line depth is thin and L’Jarius Sneed is questionable, but Steve Spagnuolo’s #2 defensive system still masks rotation losses effectively — keeping Justin Herbert capped behind an injured OT.',
    exploitationAngles: ['Sit Justin Herbert vs #2 Spagnuolo scheme w/ OT Isaiah World OUT', 'Target KC offense consolidation toward Rashee Rice'],
    featuredOpposingPlayers: ['Justin Herbert'],
  },
  {
    team: 'LV',
    severityTier: 'MODERATE',
    severityScore: 52,
    injuries: [
      { playerName: 'Maxx Crosby', position: 'DE', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: true, injuryDetail: 'Shoulder (missed W16)', impactNote: 'Massive pass-rush swing status' },
      { playerName: 'Taron Johnson', position: 'CB', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Concussion', impactNote: 'Slot CB in protocol' },
      { playerName: 'Folorunso Fatukasi', position: 'DT', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Knee', impactNote: 'Run-stuffing DT out of practice' },
      { playerName: 'Jeremy Chinn', position: 'S', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Back', impactNote: 'Hybrid safety limited' },
      { playerName: 'Tyler Linderbaum', position: 'C', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Biceps surgery (season)', impactNote: 'Major OL loss for LV offense' },
      { playerName: 'Michael Mayer', position: 'TE', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Season-ending IR', impactNote: 'Removes red-zone TE' },
    ],
    analyticalSummary: 'LV’s matchup hinges entirely on Maxx Crosby (missed W16, LP shoulder) and slot CB Taron Johnson. Even with softer pressure, Carson Beck’s INT-prone efficiency (54.2% comp / 6 INT) caps Arizona’s ceiling.',
    exploitationAngles: ['Monitor Crosby T-90m status before adjusting ARI WR floors', 'Still sit Carson Beck (1.55 proj INTs)'],
    featuredOpposingPlayers: ['Reggie Virgil', 'Carson Beck'],
  },
  {
    team: 'PIT',
    severityTier: 'MODERATE',
    severityScore: 48,
    injuries: [
      { playerName: 'Keeanu Benton', position: 'DT', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Lower leg (season)', impactNote: 'Starting interior DT out' },
      { playerName: 'Sean Murphy-Bunting', position: 'CB', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Quad (season)', impactNote: 'Boundary CB depth lost' },
      { playerName: 'Derrick Harmon', position: 'DT', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: false, injuryDetail: 'Foot (season)', impactNote: 'Interior DT depth hit' },
      { playerName: 'Donte Kent', position: 'CB', side: 'DEFENSE', status: 'PUP', injuryWindow: 'PUP', isStar: false, injuryDetail: 'ACL (Reserve/PUP)', impactNote: 'Out for year' },
      { playerName: 'Nick Herbig', position: 'EDGE', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Ribs', impactNote: 'Edge depth limited' },
    ],
    analyticalSummary: 'Interior DT depth (Benton, Harmon) is dented, but elite stars T.J. Watt and Cam Heyward are fully active under #4 DC Patrick Graham — keeping Pittsburgh a brutal pass-rush spot for young Titans QB Cam Ward.',
    exploitationAngles: ['Fade Cam Ward passing ceiling (13.9 pts, 192 proj pass yds)'],
    featuredOpposingPlayers: ['Cam Ward', 'Drew Allar'],
  },
  {
    team: 'ATL',
    severityTier: 'LOW',
    severityScore: 34,
    injuries: [
      { playerName: 'Billy Bowman Jr.', position: 'CB', side: 'DEFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Hamstring (season)', impactNote: 'Nickel starter out for year' },
      { playerName: 'Gervon Dexter Sr.', position: 'DT', side: 'DEFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Knee / quad', impactNote: 'Run D softens slightly if out' },
      { playerName: "Za'Darius Smith", position: 'DE', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Knee / rest', impactNote: 'Veteran edge monitor' },
      { playerName: 'Zach Harrison', position: 'DE', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Knee', impactNote: 'Edge depth limited' },
      { playerName: 'Kendal Daniels', position: 'LB', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Achilles', impactNote: 'LB limited' },
      { playerName: 'Michael Penix Jr.', position: 'QB', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: true, injuryDetail: 'Season-ending IR', impactNote: 'Offensive ceiling cap' },
      { playerName: 'Corey Levin', position: 'C', side: 'OFFENSE', status: 'DNP', injuryWindow: 'WEEK17_DNP', isStar: false, injuryDetail: 'Ankle', impactNote: 'Interior OL monitor for Bijan' },
    ],
    analyticalSummary: 'Losing nickel CB Billy Bowman Jr. and potentially Gervon Dexter Sr. causes only minor erosion. With Saints QB Tyler Shough on IR (Spencer Rattler starting), ATL remains a controlled low-floor matchup for WR2 Jordyn Tyson.',
    exploitationAngles: ['Sit Jordyn Tyson (8.9 PPR) behind Olave with Rattler at QB'],
    featuredOpposingPlayers: ['Jordyn Tyson'],
  },
  {
    team: 'NO',
    severityTier: 'LOW',
    severityScore: 26,
    injuries: [
      { playerName: 'Martin Emerson Jr.', position: 'CB', side: 'DEFENSE', status: 'IR', injuryWindow: 'MID_SEASON_IR', isStar: false, injuryDetail: 'Season-ending IR', impactNote: 'Boundary CB out' },
      { playerName: 'Anfernee Jennings', position: 'EDGE', side: 'DEFENSE', status: 'LP', injuryWindow: 'WEEK17_Q', isStar: false, injuryDetail: 'Hamstring (FP Thu)', impactNote: 'Trending to play' },
      { playerName: 'Tyler Shough', position: 'QB', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Shoulder (season)', impactNote: 'Spencer Rattler starts — more ATL possessions' },
      { playerName: 'CJ Donaldson', position: 'RB', side: 'OFFENSE', status: 'IR', injuryWindow: 'LATE_SEASON_IR', isStar: false, injuryDetail: 'Season-ending IR', impactNote: 'RB depth thinned' },
    ],
    analyticalSummary: 'Low defensive injury attrition relative to Tier 1/2 teams, yet New Orleans’ healthy baseline is already #31 against the run (136.1 yds/gm) and #26 vs the pass — locking in Bijan Robinson as Week 17’s overall RB1 indoors.',
    exploitationAngles: ['Bijan Robinson OVER 82.5 rush yds (FQ Fair 95, RB1 20.9 PPR)'],
    featuredOpposingPlayers: ['Bijan Robinson', 'Brian Robinson Jr.'],
  },
];

function buildFallbackEntry(teamCode: string): CuratedDefenseEntry {
  const eff = computeEffectiveWeekDefense(teamCode);
  const starCount = eff.keyDefensiveAbsences.length;
  const score = Math.min(78, Math.max(18, 22 + starCount * 10 + (eff.effectiveRunDefRank - eff.seasonRunDefRank) * 2));
  const tier: DefenseSeverityTier =
    score >= 82 ? 'CRITICAL' : score >= 68 ? 'SEVERE' : score >= 45 ? 'MODERATE' : 'LOW';
  return {
    team: teamCode,
    severityTier: tier,
    severityScore: score,
    injuries: eff.keyDefensiveAbsences.map((label) => ({
      playerName: label.split(' (')[0] || label,
      position: 'DEF',
      side: 'DEFENSE' as const,
      status: label.includes('IR') ? 'IR' : label.includes('OUT') ? 'OUT' : label.includes('DNP') ? 'DNP' : 'LP',
      injuryWindow: label.includes('IR') ? 'LATE_SEASON_IR' : label.includes('OUT') ? 'WEEK17_OUT' : 'WEEK17_DNP',
      isStar: false,
      injuryDetail: label,
      impactNote: 'Active Week 17 effective rank adjustment',
    })),
    analyticalSummary: `Season-to-effective defense shift: Run D #${eff.seasonRunDefRank} → #${eff.effectiveRunDefRank}, Pass D #${eff.seasonPassDefRank} → #${eff.effectivePassDefRank}.`,
    exploitationAngles: [`Run factor ${eff.effectiveRushFactor}x · Pass factor ${eff.effectiveWrPassFactor}x`],
    featuredOpposingPlayers: [],
  };
}

function hydrateCard(entry: CuratedDefenseEntry, starsOnly: boolean): OpposingDefenseAuditCard {
  const match = WEEK17_OPPONENT_MAP[entry.team] || { opp: 'OPP', homeTeam: entry.team };
  const eff = computeEffectiveWeekDefense(entry.team);
  const weather = getGameWeatherForecast(match.homeTeam);

  const defInjuries = entry.injuries.filter((i) => i.side === 'DEFENSE');
  const starDefInjuries = defInjuries.filter((i) => i.isStar);
  const otherDefInjuries = starsOnly ? [] : defInjuries.filter((i) => !i.isStar);
  const offenseCascades = starsOnly
    ? entry.injuries.filter((i) => i.side === 'OFFENSE' && i.isStar)
    : entry.injuries.filter((i) => i.side === 'OFFENSE');

  return {
    team: entry.team,
    teamName: TEAM_NAMES[entry.team] || entry.team,
    opponentWeek17: match.opp,
    isHome: match.homeTeam === entry.team,
    severityTier: entry.severityTier,
    severityScore: entry.severityScore,
    seasonRunRank: entry.seasonRunRankOverride ?? eff.seasonRunDefRank,
    effectiveRunRank: entry.effectiveRunRankOverride ?? eff.effectiveRunDefRank,
    seasonPassRank: entry.seasonPassRankOverride ?? eff.seasonPassDefRank,
    effectivePassRank: entry.effectivePassRankOverride ?? eff.effectivePassDefRank,
    starStartersOutCount: starDefInjuries.length,
    totalDefStartersInjured: defInjuries.length,
    starDefInjuries,
    otherDefInjuries,
    offenseCascades,
    weatherSummary: weather.isDome
      ? '72°F Dome (0 mph)'
      : `${weather.tempF}°F · ${weather.windSpeedMph} mph ${weather.windDirectionCompass}${
          weather.precipChancePct >= 40 ? ` · ${weather.precipType} ${weather.precipChancePct}%` : ''
        }`,
    analyticalSummary: entry.analyticalSummary,
    exploitationAngles: entry.exploitationAngles,
    featuredOpposingPlayers: entry.featuredOpposingPlayers,
  };
}

export function resolveOpposingTeamsForPlayers(playerNames: string[]): string[] {
  const needles = playerNames.map((n) => n.trim().toLowerCase()).filter(Boolean);
  if (needles.length === 0) return [];
  const matched = new Set<string>();
  for (const entry of FULL_SEASON_WEEK17_DEFENSE_AUDITS) {
    for (const oppPlayer of entry.featuredOpposingPlayers) {
      const low = oppPlayer.toLowerCase();
      if (needles.some((q) => low.includes(q) || q.includes(low))) {
        matched.add(entry.team);
      }
    }
  }
  return Array.from(matched);
}

export function buildFullSeasonDefenseInjuryAudit(options?: {
  teams?: string[];
  players?: string[];
  severity?: DefenseSeverityTier | 'ALL';
  starsOnly?: boolean;
  query?: string;
}): FullSeasonDefenseInjuryAuditResult {
  const starsOnly = Boolean(options?.starsOnly);
  const requestedTeams = new Set<string>();
  for (const t of options?.teams || []) {
    const clean = t.trim().toUpperCase();
    if (clean) requestedTeams.add(clean);
  }
  for (const t of resolveOpposingTeamsForPlayers(options?.players || [])) {
    requestedTeams.add(t);
  }

  const baseEntries: CuratedDefenseEntry[] =
    requestedTeams.size > 0
      ? Array.from(requestedTeams).map(
          (code) =>
            FULL_SEASON_WEEK17_DEFENSE_AUDITS.find((e) => e.team === code) ||
            buildFallbackEntry(code)
        )
      : [...FULL_SEASON_WEEK17_DEFENSE_AUDITS];

  let cards = baseEntries
    .map((entry) => hydrateCard(entry, starsOnly))
    .sort((a, b) => b.severityScore - a.severityScore);

  if (options?.severity && options.severity !== 'ALL') {
    cards = cards.filter((c) => c.severityTier === options.severity);
  }

  if (options?.query && options.query.trim()) {
    const q = options.query.trim().toLowerCase();
    cards = cards.filter((c) => {
      if (c.team.toLowerCase().includes(q) || c.teamName.toLowerCase().includes(q)) return true;
      if (c.featuredOpposingPlayers.some((p) => p.toLowerCase().includes(q))) return true;
      if (c.starDefInjuries.some((i) => i.playerName.toLowerCase().includes(q))) return true;
      if (c.otherDefInjuries.some((i) => i.playerName.toLowerCase().includes(q))) return true;
      if (c.offenseCascades.some((i) => i.playerName.toLowerCase().includes(q))) return true;
      return false;
    });
  }

  const totalStarDefOut = cards.reduce((s, c) => s + c.starStartersOutCount, 0);
  const totalDefInjuries = cards.reduce((s, c) => s + c.totalDefStartersInjured, 0);
  const totalOffenseCascades = cards.reduce((s, c) => s + c.offenseCascades.length, 0);

  return {
    generatedAtIso: new Date().toISOString(),
    verifiedAsOf: VERIFIED_AS_OF,
    week: 17,
    summary: {
      totalDefenses: cards.length,
      criticalCount: cards.filter((c) => c.severityTier === 'CRITICAL').length,
      severeCount: cards.filter((c) => c.severityTier === 'SEVERE').length,
      moderateCount: cards.filter((c) => c.severityTier === 'MODERATE').length,
      lowCount: cards.filter((c) => c.severityTier === 'LOW').length,
      totalStarDefOut,
      totalDefInjuries,
      totalOffenseCascades,
    },
    defenses: cards,
  };
}
