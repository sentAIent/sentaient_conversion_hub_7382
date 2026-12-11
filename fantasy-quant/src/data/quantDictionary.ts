export interface TerminologyEntry {
  id: string;
  term: string;
  acronym: string;
  category: 'Kinematics' | 'Volume & Opportunity' | 'Efficiency & Metric' | 'Predictive Modeling' | 'Betting & Markets' | 'Trenches & Scheme';
  beginnerExplanation: string;
  advancedFormula: string;
  fantasyUsefulness: string;
  bettingUsefulness: string;
}

export const QUANT_DICTIONARY: Record<string, TerminologyEntry> = {
  adot: {
    id: 'adot',
    term: 'Average Depth of Target',
    acronym: 'aDOT',
    category: 'Volume & Opportunity',
    beginnerExplanation: 'How far down the field a receiver is when the quarterback throws them the ball on average.',
    advancedFormula: '\\text{aDOT} = \\frac{\\sum \\text{Air Yards on All Targets}}{\\text{Total Targets}}',
    fantasyUsefulness: 'Distinguishes high-ceiling deep field-stretchers (high aDOT > 12.0) from dependable, high-floor slot receivers and safety valves (low aDOT < 7.0).',
    bettingUsefulness: 'Crucial for passing and receiving yard props: high-aDOT receivers can hit their Over in just 2-3 catches, whereas low-aDOT targets require sustained passing volume.'
  },
  wopr: {
    id: 'wopr',
    term: 'Weighted Opportunity Rating',
    acronym: 'WOPR',
    category: 'Volume & Opportunity',
    beginnerExplanation: 'The single best metric combining how many passes go to a player and how far downfield those passes are thrown.',
    advancedFormula: '\\text{WOPR} = 1.5 \\times (\\text{Target Share}) + 0.7 \\times (\\text{Air Yards Share})',
    fantasyUsefulness: 'The stickiest week-to-week predictor of future fantasy production. Any receiver with WOPR > 0.65 is an elite alpha vacuum primed for breakouts.',
    bettingUsefulness: 'Identifies massive buy-low receiving yard props when a receiver commands elite WOPR but suffered low boxscore yardage due to inaccurate quarterback throws.'
  },
  racr: {
    id: 'racr',
    term: 'Receiver Air Conversion Ratio',
    acronym: 'RACR',
    category: 'Efficiency & Metric',
    beginnerExplanation: 'How efficiently a player converts downfield throwing distance into real receiving yards.',
    advancedFormula: '\\text{RACR} = \\frac{\\text{Receiving Yards}}{\\text{Air Yards}}',
    fantasyUsefulness: 'Identifies regression candidates. League average is ~0.75-0.85. A player with RACR > 1.20 is due for negative regression; RACR < 0.50 with steady targets is a smash buy-low.',
    bettingUsefulness: 'Fading overs on receivers with unsustainably high RACR and betting overs on elite separators suffering from low RACR variance.'
  },
  tracr: {
    id: 'tracr',
    term: 'Target-Weighted Air Conversion Ratio',
    acronym: 'tRACR',
    category: 'Efficiency & Metric',
    beginnerExplanation: 'Adjusts RACR for target volume to filter out fluky single-play long touchdowns.',
    advancedFormula: '\\text{tRACR} = \\text{RACR} \\times (\\text{Target Share})^{0.5}',
    fantasyUsefulness: 'Prevents managers from getting tricked by backup receivers who caught one 70-yard busted-coverage touchdown on 1 target.',
    bettingUsefulness: 'Locks in high-conviction Under picks on backup wideouts whose props are inflated after an anomalous week.'
  },
  epa: {
    id: 'epa',
    term: 'Expected Points Added',
    acronym: 'EPA',
    category: 'Predictive Modeling',
    beginnerExplanation: 'A measure of how much a single play improved the team’s likelihood of scoring on that drive based on down, distance, and field position.',
    advancedFormula: '\\text{EPA} = \\text{EP}_{t} - \\text{EP}_{t-1}',
    fantasyUsefulness: 'Teams with high offensive EPA/play sustain longer drives, run 12-18 more snaps per game, and produce significantly more red zone touches.',
    bettingUsefulness: 'The foundation of modern NFL point spread pricing. Defenses with negative EPA/pass allow massive explosive passing games.'
  },
  brier_score: {
    id: 'brier_score',
    term: 'Brier Score Calibration',
    acronym: 'Brier Score',
    category: 'Predictive Modeling',
    beginnerExplanation: 'A mathematical grade of how accurate probability predictions are. Lower is better, where 0.0 is perfect foresight and 0.25 is random guessing.',
    advancedFormula: '\\text{BS} = \\frac{1}{N} \\sum_{t=1}^{N} (f_t - o_t)^2 \\quad \\text{where } f_t \\in [0,1], o_t \\in \\{0,1\\}',
    fantasyUsefulness: 'Ensures the platform’s touchdown and win probabilities are genuine mathematical probabilities rather than subjective hype.',
    bettingUsefulness: 'A model with Brier Score < 0.15 on player prop markets consistently beats sportsbook closing lines and generates positive long-term expected value (+EV).'
  },
  kelly_criterion: {
    id: 'kelly_criterion',
    term: 'Kelly Criterion Bankroll Fraction',
    acronym: 'Kelly',
    category: 'Betting & Markets',
    beginnerExplanation: 'A formula that tells you the mathematically optimal percentage of your bankroll to wager on an advantageous bet to maximize growth while preventing bankruptcy.',
    advancedFormula: 'f^* = \\frac{b \\cdot p - q}{b} \\quad \\text{where } b = \\text{decimal odds} - 1, \\, p = \\text{win prob}, \\, q = 1 - p',
    fantasyUsefulness: 'Applies directly to FAAB bidding: balances bidding aggressively on high-upside league-winners without running out of budget before the fantasy playoffs.',
    bettingUsefulness: 'Prevents over-betting on high-variance props. FantasyQuant uses Quarter-Kelly (c = 0.25) to protect against unexpected sportsbook push/variance.'
  },
  copula: {
    id: 'copula',
    term: 'Copula Joint Tail Probability',
    acronym: 'Copula',
    category: 'Predictive Modeling',
    beginnerExplanation: 'An advanced statistical technique that accurately links two or more events together, especially when extreme blowout or high-scoring scenarios occur simultaneously.',
    advancedFormula: 'C(u_1, u_2, \\dots, u_d) = P(U_1 \\le u_1, \\dots, U_d \\le u_d)',
    fantasyUsefulness: 'Used to simulate 100k DFS contest fields to model simultaneous multi-touchdown explosions between a QB and two pass catchers.',
    bettingUsefulness: 'Unlocks massive edges on Same Game Parlays (SGPs). Sportsbooks use naive multiplication which misprices non-linear correlated tail events.'
  },
  pbwr_prwr: {
    id: 'pbwr_prwr',
    term: 'Pass Block / Pass Rush Win Rate',
    acronym: 'PBWR / PRWR',
    category: 'Trenches & Scheme',
    beginnerExplanation: 'How often an offensive lineman holds their block for at least 2.5 seconds (PBWR), and how often a pass rusher beats their blocker in under 2.5 seconds (PRWR).',
    advancedFormula: '\\text{Mismatch Index} = \\text{PRWR}_{\\text{DL}} - \\text{PBWR}_{\\text{OL}}',
    fantasyUsefulness: 'When PBWR is low (< 52%), expect the QB to take 3+ sacks, target the primary tight end on checkdowns, and abandon deep boundary routes.',
    bettingUsefulness: 'The #1 driver of QB Sack Over props and QB Passing Yards Under props.'
  },
  vorp: {
    id: 'vorp',
    term: 'Value Over Replacement Player',
    acronym: 'VORP',
    category: 'Volume & Opportunity',
    beginnerExplanation: 'How many more fantasy points a player scores compared to a freely available waiver wire replacement at the exact same position.',
    advancedFormula: '\\text{VORP}_i = \\text{PPG}_i - \\text{PPG}_{\\text{Baseline Positional Replacement}}',
    fantasyUsefulness: 'The mathematical bedrock of draft cheat sheets and trade evaluation. Explains why an elite tight end is more valuable than a good wide receiver.',
    bettingUsefulness: 'Used in in-game live betting to price the drop-off when a starting quarterback or left tackle is injured mid-game.'
  },
  first_read: {
    id: 'first_read',
    term: 'First-Read Target Share',
    acronym: 'First-Read %',
    category: 'Volume & Opportunity',
    beginnerExplanation: 'The percentage of plays where the quarterback’s initial designed look off the snap goes directly to that specific receiver.',
    advancedFormula: '\\text{First-Read \\%} = \\frac{\\text{First-Read Targets}}{\\text{Total Dropbacks with Designed Read}}',
    fantasyUsefulness: 'Isolates true offensive play-calling intent from emergency dump-offs. Players with > 28% first-read share have bulletproof fantasy floors.',
    bettingUsefulness: 'Predicts First Touchdown Scorer props and 1st Quarter receiving yardage props.'
  },
  separation_catch: {
    id: 'separation_catch',
    term: 'Separation at Catch Point',
    acronym: 'Separation',
    category: 'Kinematics',
    beginnerExplanation: 'The exact physical distance (in yards) between the receiver and the nearest defender at the instant the ball arrives.',
    advancedFormula: '\\Delta d = \\sqrt{(x_{\\text{WR}} - x_{\\text{DB}})^2 + (y_{\\text{WR}} - y_{\\text{DB}})^2}',
    fantasyUsefulness: 'Receivers with > 3.5 yards of separation convert 85%+ of targets into receptions. Low separation (< 2.2 yards) flags regression-vulnerable contested catch frauds.',
    bettingUsefulness: 'High-separation receivers against soft zone defenses are the safest Over picks for Receptions props.'
  },
  ngs_telemetry: {
    id: 'ngs_telemetry',
    term: 'NextGen 10Hz RFID Telemetry',
    acronym: '10Hz Telemetry',
    category: 'Kinematics',
    beginnerExplanation: 'Shoulder pad and ball chip sensors capturing exact location, sprint velocity, and acceleration 10 times every second (every 100 milliseconds).',
    advancedFormula: '\\vec{v}(t) = \\frac{\\vec{r}(t + \\Delta t) - \\vec{r}(t)}{\\Delta t}, \\quad \\Delta t = 0.1\\text{s}',
    fantasyUsefulness: 'Reveals athletic burst (top speeds > 21 mph) and route deviation cut sharpness before box scores show breakout yardage.',
    bettingUsefulness: 'Models open-field breakaway touchdown probability on longest reception and longest rush prop markets.'
  },
  devigged_odds: {
    id: 'devigged_odds',
    term: 'Devigged Fair Odds / Fair Value',
    acronym: 'Devig',
    category: 'Betting & Markets',
    beginnerExplanation: 'The true mathematical probability of a sports wager after removing the sportsbook’s fee/commission (the vig or juice).',
    advancedFormula: 'P_{\\text{fair}} = \\frac{P_{\\text{implied}}}{\\sum P_{\\text{implied}}} = \\frac{1/O_{\\text{dec}}}{1/O_{\\text{dec1}} + 1/O_{\\text{dec2}}}',
    fantasyUsefulness: 'Converts betting market totals into unbiased team and player point projections without sportsbook markup.',
    bettingUsefulness: 'The foundation of +EV betting: if a sportsbook offers +110 on an outcome whose devigged fair price is -105, you have a mathematically profitable wager.'
  },
  steam_velocity: {
    id: 'steam_velocity',
    term: 'Steam Velocity Score',
    acronym: 'Steam Score',
    category: 'Betting & Markets',
    beginnerExplanation: 'A score from 0 to 100 measuring how fast and aggressively major sports betting syndicates and sharps are pounding a line across multiple sportsbooks within 60 seconds.',
    advancedFormula: '\\text{Steam} = \\min\\left(100, \\, \\sum_{k=1}^K |\\Delta L_k| \\times \\frac{1}{\\Delta t_k} \\times W_{\\text{sharp}}\\right)',
    fantasyUsefulness: 'Early warning signal that game conditions, player roles, or weather have drastically shifted before fantasy news is announced.',
    bettingUsefulness: 'Allows retail bettors to tail institutional sharp money before retail books (DraftKings, FanDuel) move their numbers.'
  },
  rlm: {
    id: 'rlm',
    term: 'Reverse Line Movement',
    acronym: 'RLM',
    category: 'Betting & Markets',
    beginnerExplanation: 'When the majority of public bets (tickets) are on one side, but the betting line moves in the complete opposite direction because big institutional money bet the other way.',
    advancedFormula: '\\text{RLM Condition}: \\, (\\text{Ticket \\%} > 70\\%) \\land (\\Delta \\text{Line moves toward underdog})',
    fantasyUsefulness: 'Flags high-profile fantasy traps where public consensus expects a blowout, but sharps know the game will be a low-scoring defensive slugfest.',
    bettingUsefulness: 'One of the highest win-rate betting signals in NFL history: always side with the sharp money against the public ticket heavy side.'
  },
  cvi: {
    id: 'cvi',
    term: 'Contingent Value Index',
    acronym: 'CVI',
    category: 'Volume & Opportunity',
    beginnerExplanation: 'A score measuring how many fantasy points a backup player would immediately inherit if the starter ahead of them gets hurt.',
    advancedFormula: '\\text{CVI} = (\\text{Starter Touch Share}) \\times (\\text{Backup Efficiency Multiplier}) \\times \\text{Injury Risk Factor}',
    fantasyUsefulness: 'Tells you which bench stashes (handcuffs) have league-winning 18+ PPG upside vs backups who will merely enter an ugly 3-way committee.',
    bettingUsefulness: 'Essential for live betting: allows you to instantly hammer backup props the second a starter walks into the medical tent.'
  },
  mme_uniqueness: {
    id: 'mme_uniqueness',
    term: 'MME Portfolio Uniqueness Score',
    acronym: 'Uniqueness',
    category: 'Predictive Modeling',
    beginnerExplanation: 'A 0 to 100 score measuring how different a DFS lineup is from the crowd to prevent sharing the 1st-place prize with hundreds of other lineups.',
    advancedFormula: '\\text{Uniqueness} = 100 - \\left(\\prod_{i=1}^9 \\text{Own}_i\\right)^{1/9} \\times 100',
    fantasyUsefulness: 'In DraftKings Milly Maker contests with 100k+ entries, high-scoring lineups that are duplicated chop the $1M prize into tiny fractions. 95+ uniqueness guarantees solo winner equity.',
    bettingUsefulness: 'Directly applicable to multi-leg parlays: ensures your slip contains contrarian correlated angles rather than generic public parlays.'
  },
  psi: {
    id: 'psi',
    term: 'Population Stability Index (Data Drift)',
    acronym: 'PSI',
    category: 'Predictive Modeling',
    beginnerExplanation: 'A statistical test that checks whether real-world NFL playing conditions have shifted so much that an AI model needs to be retrained.',
    advancedFormula: '\\text{PSI} = \\sum_{i=1}^k (A_i - E_i) \\times \\ln\\left(\\frac{A_i}{E_i}\\right)',
    fantasyUsefulness: 'Protects fantasy managers from relying on early-season models when mid-season injuries and coaching changes alter team offensive DNA.',
    bettingUsefulness: 'Flags when sportsbooks are using outdated pre-season priors on teams that have undergone tactical scheme revolutions.'
  },
  xdpi: {
    id: 'xdpi',
    term: 'Expected Defensive Pass Interference',
    acronym: 'xDPI',
    category: 'Trenches & Scheme',
    beginnerExplanation: 'The hidden fantasy value gained when a receiver draws a pass interference penalty. Even though no yards show on the boxscore, the offense moves to the 1-yard line.',
    advancedFormula: '\\text{xDPI} = \\sum_{\\text{penalties}} (\\text{Air Yards at Penalty Point}) \\times P(\\text{Flag | Contact})',
    fantasyUsefulness: 'Downfield boundary wideouts (Pickens, Metcalf) draw 35+ yards of penalties that set up 1-yard touchdown sneaks. Predicts imminent touchdown regression.',
    bettingUsefulness: 'Reveals why boundary receivers against aggressive press-man cornerbacks underperform their betting lines while maintaining elite underlying metrics.'
  },
  sharpe_ratio: {
    id: 'sharpe_ratio',
    term: 'Sharpe Ratio',
    acronym: 'Sharpe',
    category: 'Betting & Markets',
    beginnerExplanation: 'Measures how much profit your betting or DFS portfolio generates relative to the day-to-day risk (volatility) you took to get it.',
    advancedFormula: 'S = \\frac{E[R_p - R_f]}{\\sigma_p}',
    fantasyUsefulness: 'Evaluates DFS tournament lineup portfolios: high Sharpe (> 1.5) means steady ROI without gut-wrenching bankroll swings.',
    bettingUsefulness: 'Institutional benchmark for sports syndicates. A Sharpe Ratio above 2.0 indicates true persistent edge over variance.'
  },
  sortino_ratio: {
    id: 'sortino_ratio',
    term: 'Sortino Ratio',
    acronym: 'Sortino',
    category: 'Betting & Markets',
    beginnerExplanation: 'Like Sharpe Ratio, but only penalizes losing weeks/downside volatility instead of penalizing big tournament wins.',
    advancedFormula: '\\text{Sortino} = \\frac{R_p - R_f}{\\sigma_{\\text{downside}}}',
    fantasyUsefulness: 'Ideal for GPP DFS players whose upside spikes skew standard deviation upward.',
    bettingUsefulness: 'Separates high-upside +EV parlay/pick\'em strategies from reckless high-variance gambling.'
  },
  max_drawdown: {
    id: 'max_drawdown',
    term: 'Maximum Drawdown',
    acronym: 'Max DD',
    category: 'Betting & Markets',
    beginnerExplanation: 'The largest peak-to-trough percentage drop your bankroll has experienced over a losing streak.',
    advancedFormula: '\\text{MDD} = \\max_{t} \\left(\\frac{\\text{Peak}_t - \\text{Trough}_t}{\\text{Peak}_t}\\right)',
    fantasyUsefulness: 'Helps size weekly DFS contest entry fees so a 3-week cold streak never wipes out your season bankroll.',
    bettingUsefulness: 'Enforces Quarter-Kelly sizing discipline: keeps Max Drawdown under 15% even across 500-bet samples.'
  },
  snap_share: {
    id: 'snap_share',
    term: 'Offensive Snap Share',
    acronym: 'Snap %',
    category: 'Volume & Opportunity',
    beginnerExplanation: 'The percentage of a team\'s offensive plays a player was actually on the field.',
    advancedFormula: '\\text{Snap \\%} = \\frac{\\text{Player Offensive Snaps}}{\\text{Team Total Offensive Plays}}',
    fantasyUsefulness: 'You cannot score fantasy points from the sideline. Every-down backs with > 70% snap share have massive weekly floors.',
    bettingUsefulness: 'Detects quiet role promotions before the market adjusts rushing/receiving prop lines.'
  },
  target_share: {
    id: 'target_share',
    term: 'Team Target Share',
    acronym: 'Target %',
    category: 'Volume & Opportunity',
    beginnerExplanation: 'The percentage of all team pass attempts thrown to a specific receiver or tight end.',
    advancedFormula: '\\text{Target \\%} = \\frac{\\text{Player Targets}}{\\text{Team Pass Attempts}}',
    fantasyUsefulness: 'Target share > 25% is the primary threshold for fantasy WR1 production.',
    bettingUsefulness: 'Drives Receptions and Receiving Yards Over projections.'
  },
  redzone_share: {
    id: 'redzone_share',
    term: 'Red Zone Opportunity Share',
    acronym: 'RZ Share',
    category: 'Volume & Opportunity',
    beginnerExplanation: 'The share of a team\'s carries and targets inside the opponent\'s 20-yard line.',
    advancedFormula: '\\text{RZ Share} = \\frac{\\text{RZ Carries} + \\text{RZ Targets}}{\\text{Team Total RZ Plays}}',
    fantasyUsefulness: 'Touchdowns are worth 6 points; high RZ share separates league-winning RBs from yardage-only grinders.',
    bettingUsefulness: 'Core input for Anytime Touchdown Scorer (ATTS) probability calibration.'
  },
  air_yards: {
    id: 'air_yards',
    term: 'Total Air Yards',
    acronym: 'Air Yards',
    category: 'Volume & Opportunity',
    beginnerExplanation: 'The total distance the ball travels in the air from the line of scrimmage to the receiver on all targets, whether caught or incomplete.',
    advancedFormula: '\\text{Air Yards} = \\sum_{i=1}^{T} (\\text{Target Yardline}_i - \\text{LOS}_i)',
    fantasyUsefulness: 'Captures unrealized big-play opportunity when deep passes narrowly miss.',
    bettingUsefulness: 'High Air Yards with low boxscore yards signals prime buy-low Over spots on Receiving Yards.'
  },
  yac_oe: {
    id: 'yac_oe',
    term: 'Yards After Catch Over Expected',
    acronym: 'YACOE',
    category: 'Kinematics',
    beginnerExplanation: 'How many extra yards a receiver gains after catching the ball compared to what an average player would gain given defender spacing.',
    advancedFormula: '\\text{YACOE} = \\text{Actual YAC} - \\mathbb{E}[\\text{YAC} \\mid \\text{10Hz Spacing}]',
    fantasyUsefulness: 'Identifies elite open-field creators (screen and slant YAC monsters) vs scheme-dependent receivers.',
    bettingUsefulness: 'Crucial for Longest Reception props and alternate receiving yardage ladders.'
  },
  clv: {
    id: 'clv',
    term: 'Closing Line Value',
    acronym: 'CLV',
    category: 'Betting & Markets',
    beginnerExplanation: 'Whether the odds you locked in were better than the final odds right before kickoff when the market is sharpest.',
    advancedFormula: '\\text{CLV} = P_{\\text{closing, fair}} - P_{\\text{bet, implied}}',
    fantasyUsefulness: 'Analogous to drafting a player in Round 5 whose ADP climbs to Round 2 by Week 1.',
    bettingUsefulness: 'The single strongest long-term proof that your betting process has real mathematical edge.'
  },
  ev: {
    id: 'ev',
    term: 'Expected Value',
    acronym: '+EV',
    category: 'Betting & Markets',
    beginnerExplanation: 'The average profit or loss you expect to make per bet if you placed the exact same wager thousands of times.',
    advancedFormula: '\\text{EV} = (P_{\\text{win}} \\times \\text{Profit}) - ((1 - P_{\\text{win}}) \\times \\text{Stake})',
    fantasyUsefulness: 'Guides tournament vs cash game roster construction.',
    bettingUsefulness: 'Never place a bet unless EV > 0 after devigging the sharp consensus line.'
  },
  implied_prob: {
    id: 'implied_prob',
    term: 'Implied Probability',
    acronym: 'Implied %',
    category: 'Betting & Markets',
    beginnerExplanation: 'The win percentage a sportsbook\'s odds represent (e.g., -110 odds require 52.38% to break even).',
    advancedFormula: 'P_{\\text{imp}} = \\begin{cases} \\frac{|O|}{|O| + 100} & O < 0 \\\\ \\frac{100}{O + 100} & O > 0 \\end{cases}',
    fantasyUsefulness: 'Translates Vegas game totals and spreads into implied team point totals.',
    bettingUsefulness: 'Your model probability must exceed the devigged implied probability to yield +EV.'
  },
  cpoe: {
    id: 'cpoe',
    term: 'Completion Percentage Over Expected',
    acronym: 'CPOE',
    category: 'Efficiency & Metric',
    beginnerExplanation: 'How accurately a quarterback completes passes relative to the difficulty of each throw (depth, separation, pressure).',
    advancedFormula: '\\text{CPOE} = \\text{Actual Comp \\%} - \\mathbb{E}[\\text{Comp \\%} \\mid \\text{Throw Geometry}]',
    fantasyUsefulness: 'Separates genuinely accurate quarterbacks from QBs padded by easy screen passes.',
    bettingUsefulness: 'Strong predictor of QB Passing Yards Over and Passing Touchdowns props.'
  },
  yaco_att: {
    id: 'yaco_att',
    term: 'Yards After Contact Per Attempt',
    acronym: 'YACo/Att',
    category: 'Kinematics',
    beginnerExplanation: 'The average rushing yards a running back gains after the first defender initiates physical contact.',
    advancedFormula: '\\text{YACo/Att} = \\frac{\\sum \\text{Yards Gained After First Contact}}{\\text{Total Rushing Attempts}}',
    fantasyUsefulness: 'Isolates individual running back tackle-breaking talent independent of offensive line blocking quality.',
    bettingUsefulness: 'Identifies backs who beat rushing yardage Over lines even in neutral or tough trench matchups.'
  },
  ybc_att: {
    id: 'ybc_att',
    term: 'Yards Before Contact Per Attempt',
    acronym: 'YBC/Att',
    category: 'Trenches & Scheme',
    beginnerExplanation: 'The average rushing space the offensive line and scheme create before a defender ever touches the ball carrier.',
    advancedFormula: '\\text{YBC/Att} = \\frac{\\sum \\text{Yards Gained Prior to First Contact}}{\\text{Total Rushing Attempts}}',
    fantasyUsefulness: 'Directly measures how clean rushing lanes are; backs behind top YBC/Att lines enjoy massive rushing floors.',
    bettingUsefulness: 'Strongest team-level leading indicator for team rushing props and anytime RB touchdowns.'
  },
  ryoe: {
    id: 'ryoe',
    term: 'Rushing Yards Over Expected',
    acronym: 'RYOE',
    category: 'Efficiency & Metric',
    beginnerExplanation: 'How many more rushing yards a back gained compared to what an average runner would gain given the exact box count and blocking alignment.',
    advancedFormula: '\\text{RYOE} = \\text{Actual Rush Yards} - \\mathbb{E}[\\text{Rush Yards} \\mid \\text{Defender & Blocker Geometry}]',
    fantasyUsefulness: 'Separates explosive, scheme-transcending runners from volume compilers plodding through open holes.',
    bettingUsefulness: 'Guides long-term buy-low/sell-high targets on rushing yardage Over/Under markets.'
  },
  pbwr: {
    id: 'pbwr',
    term: 'Pass Block Win Rate',
    acronym: 'PBWR',
    category: 'Trenches & Scheme',
    beginnerExplanation: 'Percentage of pass snaps where an offensive line sustains its blocks for 2.5 seconds or longer.',
    advancedFormula: '\\text{PBWR} = \\frac{\\text{Pass Blocks Held} \\ge 2.5\\text{s}}{\\text{Total Pass Blocking Snaps}} \\times 100',
    fantasyUsefulness: 'Protects downfield passing trees; deep WR1s struggle when their OL falls below 58% PBWR.',
    bettingUsefulness: 'Critical filter for QB passing attempts, sack Over/Unders, and deep receiver props.'
  },
  rbwr: {
    id: 'rbwr',
    term: 'Run Block Win Rate',
    acronym: 'RBWR',
    category: 'Trenches & Scheme',
    beginnerExplanation: 'Percentage of designed run plays where blockers win their initial leverage assignment at the point of attack.',
    advancedFormula: '\\text{RBWR} = \\frac{\\text{Won Run Assignment Snaps}}{\\text{Total Run Blocking Snaps}} \\times 100',
    fantasyUsefulness: 'Foresees short-yardage TD conversion efficiency and positive game scripts for starting RBs.',
    bettingUsefulness: 'Combined with PBWR, identifies asymmetric trench mismatches for spread and RB Overs.'
  },
  aly: {
    id: 'aly',
    term: 'Adjusted Line Yards',
    acronym: 'ALY',
    category: 'Trenches & Scheme',
    beginnerExplanation: 'A weighted per-carry measure attributing run yardage directly to the offensive line while capping breakaway open-field runs.',
    advancedFormula: '\\text{ALY} = \\frac{1.2\\cdot L_{<0} + 1.0\\cdot Y_{1-4} + 0.5\\cdot Y_{5-10}}{\\text{Rushing Attempts}}',
    fantasyUsefulness: 'Reveals true offensive line displacement power without distortion from a few 70-yard RB sprints.',
    bettingUsefulness: 'Reliable gauge for fourth-and-short conversion probabilities and team rushing stability.'
  },
  yprr: {
    id: 'yprr',
    term: 'Yards Per Route Run',
    acronym: 'YPRR',
    category: 'Efficiency & Metric',
    beginnerExplanation: 'Total receiving yards divided by the number of pass routes a receiver or tight end actually ran.',
    advancedFormula: '\\text{YPRR} = \\frac{\\text{Receiving Yards}}{\\text{Routes Run}}',
    fantasyUsefulness: 'The gold-standard efficiency metric for WRs and TEs (> 2.30 signals alpha per-snap dominance).',
    bettingUsefulness: 'Pinpoints high-efficiency route runners poised to spike whenever route participation climbs.'
  },
  on_target_pct: {
    id: 'on_target_pct',
    term: 'On-Target Throw Percentage',
    acronym: 'On-Tgt %',
    category: 'Efficiency & Metric',
    beginnerExplanation: 'Share of non-spiked, non-throwaway passes delivered into the receiver catch radius where a catch can reasonably be made in stride.',
    advancedFormula: '\\text{On-Tgt \\%} = \\frac{\\text{On-Target Throws}}{\\text{Catchable Aimed Attempts}} \\times 100',
    fantasyUsefulness: 'Measures pure quarterback ball-placement precision uncorrupted by receiver drops.',
    bettingUsefulness: 'Separates true QB accuracy slumps from bad-luck drop variance.'
  },
  target_group_cpoe: {
    id: 'target_group_cpoe',
    term: 'Relative Target-Group Accuracy (WR / TE / RB)',
    acronym: 'WR/TE/RB Δ',
    category: 'Predictive Modeling',
    beginnerExplanation: 'Measures how a quarterback completes passes and outperforms expectation specifically when targeting WRs versus TEs versus RBs relative to his overall accuracy.',
    advancedFormula: '\\Delta \\text{Acc}_g = \\text{Comp \\%}_g - \\text{Comp \\%}_{\\text{overall}}, \\quad \\Delta \\text{CPOE}_g = \\text{CPOE}_g - \\text{CPOE}_{\\text{overall}}',
    fantasyUsefulness: 'Reveals whether a QB peppering RBs inflates headline Comp% while struggling on WR perimeter throws.',
    bettingUsefulness: 'Pinpoints hidden prop edges on positional receiving yards (e.g., QB +3.8% CPOE edge to TEs vs league).'
  },
  man_zone_yprr: {
    id: 'man_zone_yprr',
    term: 'Man vs. Zone Coverage YPRR Split',
    acronym: 'Man/Zone YPRR',
    category: 'Efficiency & Metric',
    beginnerExplanation: 'Compares how many receiving yards per route run a player averages against man-to-man coverage versus zone shells.',
    advancedFormula: '\\Delta \\text{YPRR}_{M/Z} = \\text{YPRR}_{\\text{man}} - \\text{YPRR}_{\\text{zone}}',
    fantasyUsefulness: 'Identifies receivers who consistently isolate press corners vs zone-reliant scheme beneficiaries.',
    bettingUsefulness: 'Exploits weekly defensive scheme shifts when heavy-man opponents face elite man-beaters.'
  },
  rush_success_rate: {
    id: 'rush_success_rate',
    term: 'Rushing Success Rate',
    acronym: 'Rush Succ %',
    category: 'Efficiency & Metric',
    beginnerExplanation: 'Percentage of rushing attempts that gain at least 40% of required yards on 1st down, 60% on 2nd down, or 100% on 3rd/4th down.',
    advancedFormula: '\\text{Rush Succ \\%} = \\frac{\\text{EPA}_{>0} \\text{ or Yardage Threshold Carries}}{\\text{Total Rushing Attempts}} \\times 100',
    fantasyUsefulness: 'Reveals down-to-down drive sustainers whose coaches keep feeding them in close games.',
    bettingUsefulness: 'Strong predictor of team rushing attempt volume and clock-control spreads.'
  },
  true_pass_set_pbwr: {
    id: 'true_pass_set_pbwr',
    term: 'True Pass Set Win Rate',
    acronym: 'TPS PBWR',
    category: 'Trenches & Scheme',
    beginnerExplanation: 'Pass Block Win Rate stripped of screens, quick throws (<2.0s), rollouts, and play-action so true tackle/guard 1-on-1 pass protection stands alone.',
    advancedFormula: '\\text{TPS PBWR} = \\frac{\\text{Blocks Held} \\ge 2.5\\text{s on Straight Dropbacks}}{\\text{True Pass Set Snaps}} \\times 100',
    fantasyUsefulness: 'Exposes offensive lines masked by quick-game scripts before facing elite edge rushers on 3rd-and-long.',
    bettingUsefulness: 'Direct signal for opposing edge-rusher sack props and QB under-pressure interception props.'
  },
  btt_twp_ratio: {
    id: 'btt_twp_ratio',
    term: 'Big-Time Throw vs. Turnover-Worthy Play %',
    acronym: 'BTT / TWP%',
    category: 'Predictive Modeling',
    beginnerExplanation: 'Measures tight-window, high-degree-of-difficulty completions (Big-Time Throws) against interceptable or fumble-risk plays (Turnover-Worthy Plays).',
    advancedFormula: '\\text{Net Aggression} = \\text{BTT \\%} - \\text{TWP \\%}',
    fantasyUsefulness: 'Predicts sustainable high-ceiling passing production and looming interception luck regressions.',
    bettingUsefulness: 'Helps identify QBs due for positive or negative interception prop correction.'
  },
  rolling_4w_slope: {
    id: 'rolling_4w_slope',
    term: '4-Week Rolling Trend Slope',
    acronym: '4W Slope',
    category: 'Predictive Modeling',
    beginnerExplanation: 'The directional rate of change across a 4-week rolling average, filtering single-game noise to expose genuine role or efficiency breakouts.',
    advancedFormula: '\\hat{\\beta}_1 = \\frac{\\sum (t - \\bar{t})(y_t - \\bar{y})}{\\sum (t - \\bar{t})^2}',
    fantasyUsefulness: 'Flags waiver breakouts and declining veterans before cumulative season averages move noticeably.',
    bettingUsefulness: 'Sharp prop bettors anchor lines to trailing 4-week rolling efficiency rather than stale Week 1–4 weights.'
  },
  yoy_stickiness_r2: {
    id: 'yoy_stickiness_r2',
    term: 'Year-over-Year Stability (R²)',
    acronym: 'YoY R²',
    category: 'Predictive Modeling',
    beginnerExplanation: 'Measures how strongly a stat in one season predicts the same metric for that player or unit in the following season.',
    advancedFormula: 'R^2 = \\text{Corr}(X_{t}, X_{t+1})^2',
    fantasyUsefulness: 'Directs dynasty and draft research toward sticky skill signals (YPRR, MTF/Att) instead of noisy TD spikes.',
    bettingUsefulness: 'Ranks which historical splits carry predictive weight entering a new NFL campaign.'
  },
  clv_pct: {
    id: 'clv_pct',
    term: 'Closing Line Value Percentage',
    acronym: 'CLV %',
    category: 'Betting & Markets',
    beginnerExplanation: 'Percentage probability edge gained over the market consensus closing line at kickoff—proven predictor of sustainable betting profit.',
    advancedFormula: '\\text{CLV \\%} = (P_{\\text{closing, devigged}} - P_{\\text{bet, implied}}) \\times 100',
    fantasyUsefulness: 'Equivalent to drafting players whose ADP climbs sharply before Week 1.',
    bettingUsefulness: 'Sustaining +2.0% to +4.0% CLV proves positive model alpha even through short-term win/loss variance.'
  },
  model_cooldown_gate: {
    id: 'model_cooldown_gate',
    term: 'Anti-Churn Model Cooldown Gate',
    acronym: '21-Day Lock',
    category: 'Predictive Modeling',
    beginnerExplanation: 'Mandatory 21-day minimum waiting period and sample-power floor between production model weight updates to avoid overfitting weekly NFL noise.',
    advancedFormula: '\\Delta t_{\\text{promo}} \\ge 21\\text{d} \\;\\land\\; N_{\\text{bets}} \\ge 150 \\;\\land\\; p_{\\text{paired}} < 0.05',
    fantasyUsefulness: 'Keeps weekly fantasy rankings anchored to stable multi-game signals rather than overreacting to one outlier game.',
    bettingUsefulness: 'Eliminates whip-saw tuning risk by demanding statistical confidence before changing live betting priors.'
  },
  challenger_shadow_test: {
    id: 'challenger_shadow_test',
    term: 'Champion / Shadow Challenger Testing',
    acronym: 'Shadow Test',
    category: 'Predictive Modeling',
    beginnerExplanation: 'Running a candidate updated weighting vector silently on live games alongside the production Champion before ever risking real stakes on it.',
    advancedFormula: '\\Delta \\text{Brier} = \\text{Brier}_{\\text{champion}} - \\text{Brier}_{\\text{challenger}} > 0',
    fantasyUsefulness: 'Lets quant engineers verify whether a proposed feature weight truly reduces fantasy MAE in live NFL games.',
    bettingUsefulness: 'Prevents degrading live ROI by auditing shadow Brier and CLV out-of-sample before promotion.'
  },
  feature_residual_attribution: {
    id: 'feature_residual_attribution',
    term: 'Post-Game Feature Residual Attribution',
    acronym: 'Residuals',
    category: 'Predictive Modeling',
    beginnerExplanation: 'Post-game diagnosis measuring which underlying stats (OL YBC, RB YACo, QB CPOE, Wind) explained misses vs hits against final box scores.',
    advancedFormula: 'r_{i,f} = (y_i - \\hat{y}_i) \\cdot \\frac{\\partial \\hat{y}_i}{\\partial x_{i,f}}',
    fantasyUsefulness: 'Guides rational empirical Bayes updates only when systematic multi-week residuals persist.',
    bettingUsefulness: 'Separates true structural feature drift from bad-beat touchdown luck.'
  },
  te_premium_scoring: {
    id: 'te_premium_scoring',
    term: 'Tight End Premium (TEP) Scoring',
    acronym: 'TEP (1.5 PPR)',
    category: 'Volume & Opportunity',
    beginnerExplanation: 'Fantasy scoring format awarding 1.5 points per reception (or +0.5 bonus above PPR) specifically to tight ends.',
    advancedFormula: '\\text{FP}_{\\text{TEP}} = \\text{FP}_{\\text{PPR}} + 0.5 \\cdot \\text{Receptions}_{\\text{TE}}',
    fantasyUsefulness: 'Elevates high-target seam TEs like Brock Bowers, Trey McBride, and George Kittle into WR1-equivalent value.',
    bettingUsefulness: 'Highlights TE reception-over-receiving-yard props where target volume drives safe fantasy and betting floors.'
  },
  quintuple_check_gate: {
    id: 'quintuple_check_gate',
    term: '5-Pass Pre-Game Quintuple-Check Gate',
    acronym: '5-Pass Audit',
    category: 'Predictive Modeling',
    beginnerExplanation: 'Mandatory 5-stage pre-kickoff verification auditing confirmed lineups, offensive injuries, defensive injuries, sportsbook/weather alignment, and mathematical conservation before any pick publishes.',
    advancedFormula: '\\text{Gate} = \\bigwedge_{k=1}^{5} \\text{Pass}_k(\\text{Lineups}, \\text{OffInj}, \\text{DefInj}, \\text{Odds}, \\text{Math})',
    fantasyUsefulness: 'Prevents stale Out/IR players from appearing in rankings while automatically pricing late-breaking volume shifts.',
    bettingUsefulness: 'Blocks any formulation from publishing with unreconciled injury shocks or mispriced implied lines.'
  },
  teammate_injury_cascade: {
    id: 'teammate_injury_cascade',
    term: 'Offensive Teammate & OL Injury Cascade',
    acronym: 'Off Cascade',
    category: 'Volume & Opportunity',
    beginnerExplanation: 'When an offensive lineman or WR/TE/RB teammate misses time, target shares, OL yards before contact (YBC), and pass protection shift across the entire offense.',
    advancedFormula: '\\Delta \\mu_i = \\sum_{j \\in \\text{OffInj}} (1 - P_{\\text{play}, j}) \\cdot \\beta_{j \\to i} \\cdot \\Delta \\text{Share}',
    fantasyUsefulness: 'Identifies WR2/TE target surges when WR1 sits and penalizes RB rushing floors when a starting tackle/guard is ruled out.',
    bettingUsefulness: 'Prices backup-lineman pressure risk into QB passing yards unders and WR/TE alternate receiving overs.'
  },
  defensive_injury_exploitation: {
    id: 'defensive_injury_exploitation',
    term: 'Defensive Injury Matchup Exploitation',
    acronym: 'Def Exploitation',
    category: 'Trenches & Scheme',
    beginnerExplanation: 'Quantifies how missing opposing defensive starters (CB1, EDGE, DT, MLB, Safety) open clean pockets, inside run lanes, or perimeter coverage mismatches.',
    advancedFormula: '\\Delta \\text{Off}_{opp} = f(\\text{CB1}_{out} \\to \\Delta \\text{YPRR}, \\; \\text{DT}_{out} \\to \\Delta \\text{OL YBC})',
    fantasyUsefulness: 'Elevates opposing WRs against depleted secondaries and opposing RBs when run-stuffing interior DTs sit out.',
    bettingUsefulness: 'Uncovers high-conviction Over props and spread edges fueled by hidden defensive personnel absences.'
  },
  blind_walkforward_replay: {
    id: 'blind_walkforward_replay',
    term: 'Zero-Lookahead Blind Walk-Forward Replay',
    acronym: 'Walk-Forward',
    category: 'Predictive Modeling',
    beginnerExplanation: 'Chronological backtesting method that hides all game outcomes, formulates predictions strictly from prior-week data, locks a SHA-256 hash, and only then compares against actual scores.',
    advancedFormula: '\\text{Hash}_w = \\text{SHA256}(\\mathcal{F}(\\mathcal{I}_{<w}; \\theta)), \\quad \\mathcal{I}_{\\ge w} \\perp \\text{Hash}_w',
    fantasyUsefulness: 'Proves historical fantasy PPR projections generalize out-of-sample without hindsight leakage.',
    bettingUsefulness: 'Separates genuine closing-line edge from overfitting past NFL game results.'
  },
  feature_residual_calibration: {
    id: 'feature_residual_calibration',
    term: 'Feature Residual Calibration Adjustment',
    acronym: 'Residual Tuning',
    category: 'Predictive Modeling',
    beginnerExplanation: 'Empirical Bayes weight refinement that boosts under-weighted real signals (like OL YBC and crosswind drag) and trims noisy features based on blind replay errors, capped at 15% per step.',
    advancedFormula: '\\Delta w_k = \\text{clip}\\!\\left(\\eta \\cdot \\mathbb{E}[r_i \\cdot z_{i,k}],\\; -0.15 w_k,\\; +0.15 w_k\\right)',
    fantasyUsefulness: 'Systematically reduces weekly fantasy projection MAE across WR, RB, QB, and TE slates.',
    bettingUsefulness: 'Improves out-of-sample Brier score and ROI while passing 6-gate anti-churn statistical significance checks.'
  }
};
