// Pure game engines for Competitive Arcade: RPS, Traditional Roulette, Category Roulette, Poker, Dice, Chess & Checkers

export type RPSChoice = 'ROCK' | 'PAPER' | 'SCISSORS';
export type RPSOutcome = 'WIN' | 'LOSS' | 'DRAW';

export function playRPSRound(playerChoice: RPSChoice, forcedOpponentChoice?: RPSChoice): {
  playerChoice: RPSChoice;
  opponentChoice: RPSChoice;
  outcome: RPSOutcome;
} {
  const choices: RPSChoice[] = ['ROCK', 'PAPER', 'SCISSORS'];
  const opponentChoice = forcedOpponentChoice || choices[Math.floor(Math.random() * choices.length)];
  if (playerChoice === opponentChoice) {
    return { playerChoice, opponentChoice, outcome: 'DRAW' };
  }
  const wins =
    (playerChoice === 'ROCK' && opponentChoice === 'SCISSORS') ||
    (playerChoice === 'PAPER' && opponentChoice === 'ROCK') ||
    (playerChoice === 'SCISSORS' && opponentChoice === 'PAPER');
  return { playerChoice, opponentChoice, outcome: wins ? 'WIN' : 'LOSS' };
}

// Traditional European Roulette (0-36)
export const ROULETTE_WHEEL_NUMBERS = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export type RouletteBetType = 'RED' | 'BLACK' | 'EVEN' | 'ODD' | 'DOZEN_1' | 'DOZEN_2' | 'DOZEN_3' | 'STRAIGHT';

export function getRouletteColor(num: number): 'GREEN' | 'RED' | 'BLACK' {
  if (num === 0) return 'GREEN';
  return RED_NUMBERS.has(num) ? 'RED' : 'BLACK';
}

export function spinTraditionalRoulette(
  betType: RouletteBetType,
  betValue: number | null,
  wager: number,
  forcedNumber?: number
): {
  winningNumber: number;
  color: 'GREEN' | 'RED' | 'BLACK';
  won: boolean;
  payout: number;
  netPoints: number;
} {
  const winningNumber =
    typeof forcedNumber === 'number' && forcedNumber >= 0 && forcedNumber <= 36
      ? forcedNumber
      : ROULETTE_WHEEL_NUMBERS[Math.floor(Math.random() * ROULETTE_WHEEL_NUMBERS.length)];
  const color = getRouletteColor(winningNumber);

  let won = false;
  let multiplier = 0;

  if (betType === 'RED' && color === 'RED') {
    won = true;
    multiplier = 2;
  } else if (betType === 'BLACK' && color === 'BLACK') {
    won = true;
    multiplier = 2;
  } else if (betType === 'EVEN' && winningNumber > 0 && winningNumber % 2 === 0) {
    won = true;
    multiplier = 2;
  } else if (betType === 'ODD' && winningNumber % 2 === 1) {
    won = true;
    multiplier = 2;
  } else if (betType === 'DOZEN_1' && winningNumber >= 1 && winningNumber <= 12) {
    won = true;
    multiplier = 3;
  } else if (betType === 'DOZEN_2' && winningNumber >= 13 && winningNumber <= 24) {
    won = true;
    multiplier = 3;
  } else if (betType === 'DOZEN_3' && winningNumber >= 25 && winningNumber <= 36) {
    won = true;
    multiplier = 3;
  } else if (betType === 'STRAIGHT' && winningNumber === betValue) {
    won = true;
    multiplier = 36;
  }

  const payout = won ? wager * multiplier : 0;
  return { winningNumber, color, won, payout, netPoints: payout - wager };
}

// Relationship Category Roulettes (matching app COLORS + Relationship)
export interface CategoryRouletteConfig {
  id: string;
  label: string;
  colorHex: string;
  icon: string;
  wedges: string[];
  stakes: string[];
}

export const RELATIONSHIP_ROULETTE_CATEGORIES: CategoryRouletteConfig[] = [
  {
    id: 'DATING',
    label: 'Date Roulette',
    colorHex: '#00D2FF',
    icon: 'heart',
    wedges: ['Shared Comfort Movie', 'First-Date Hot Take', 'Signature Cocktail Swap', 'Best Concert Story', 'Rapid-Fire Top 3', 'Buy Next Drink Dare'],
    stakes: ['Winner picks next round', 'Loser tells worst first-date story', 'Instant Cheers + Bar Meet'],
  },
  {
    id: 'FRIENDSHIP',
    label: 'Friendship Roulette',
    colorHex: '#FFD600',
    icon: 'cafe',
    wedges: ['Playlist Swap', 'Weekend Hobby Crew', 'Late-Night Tacos Run', 'Co-Op Venue Bingo', 'Trivia Teammates', 'Comedy Club Pact'],
    stakes: ['Form instant 2-person Trivia Squad', 'Unlock 10-Friend Swarm Progress', 'Swap Spotify / Letterboxd'],
  },
  {
    id: 'RELATIONSHIP',
    label: 'Relationship Roulette',
    colorHex: '#FF4D8D',
    icon: 'sparkles',
    wedges: ['Sunday Morning Rituals', 'Bucket-List Travel Destination', 'Core Value Alignment', 'Two Truths & a Vibe', 'Favorite Memory This Year', 'Dream Dinner Guest'],
    stakes: ['2-for-1 Cocktail Match Perk', 'Deep Conversation Micro-Table', 'Sunset Espresso Meetup'],
  },
  {
    id: 'NETWORKING',
    label: 'Networking Roulette',
    colorHex: '#00E676',
    icon: 'briefcase',
    wedges: ['30-Sec Pitch Battle', 'Industry Hot Take', 'Who You Should Meet Swap', 'Boldest Career Risk', 'Book / Podcast Pick', 'Warm Intro Pact'],
    stakes: ['Loser owes warm LinkedIn intro', 'Priority Lounge Seating', 'Unlock Founder Coffee'],
  },
  {
    id: 'COFOUNDER',
    label: 'Co-Founder Roulette',
    colorHex: '#FF9100',
    icon: 'people',
    wedges: ['10-Move Blitz Chess', 'Market Contrarian Take', 'Build vs Buy Debate', '48-Hr Hackathon Concept', 'Superpower Match', 'Seed Pitch Critique'],
    stakes: ['Winner claims Technical Lead', 'Booking Whiteboarding Table', 'Daylight Strategy Session'],
  },
  {
    id: 'HIRING',
    label: 'Hiring Roulette',
    colorHex: '#D500F9',
    icon: 'megaphone',
    wedges: ['Fastest Career Win', 'Dream Role Spec', 'Zero-BS Skill Demo', 'Culture Fit Vibe Check', 'Team Dinner Invite', 'Referral Bounty Drop'],
    stakes: ['Skip-the-Inbox Coffee Chat', 'Fast-Track Intro', 'VIP Booth Table Invite'],
  },
  {
    id: 'JOB_SEEKER',
    label: 'Career Seeker Roulette',
    colorHex: '#F50057',
    icon: 'search',
    wedges: ['Unfair Advantage Pitch', 'Shipping Velocity Story', 'Dream Startup Radar', 'Shoot Dice for Intro', 'Mentor Question', 'Side-Project Showcase'],
    stakes: ['Instant Referrer Match', 'VIP Drink on Winner', 'Daylight Coffee Walk'],
  },
  {
    id: 'SELLING',
    label: 'Deal / Selling Roulette',
    colorHex: '#2962FF',
    icon: 'pricetag',
    wedges: ['60-Sec Value Hook', 'ROI Multiplier Duel', 'Checkers Rematch', 'Objection Buster', 'Partner Bundle Drop', 'Handshake Close'],
    stakes: ['Double-or-Nothing Demo Slot', 'Covered First Drink', 'VIP Lounge Intro'],
  },
];

export function spinCategoryWheel(categoryId: string): {
  category: string;
  label: string;
  colorHex: string;
  wedgePrompt: string;
  stake: string;
} {
  const cfg = RELATIONSHIP_ROULETTE_CATEGORIES.find((c) => c.id === categoryId) || RELATIONSHIP_ROULETTE_CATEGORIES[0];
  const wedgePrompt = cfg.wedges[Math.floor(Math.random() * cfg.wedges.length)];
  const stake = cfg.stakes[Math.floor(Math.random() * cfg.stakes.length)];
  return {
    category: cfg.id,
    label: cfg.label,
    colorHex: cfg.colorHex,
    wedgePrompt,
    stake,
  };
}

// Poker (5-Card Draw)
export type CardSuit = '♠' | '♥' | '♦' | '♣';
export interface PlayingCard {
  rank: number; // 2..14 (14 = Ace)
  label: string;
  suit: CardSuit;
}

const SUITS: CardSuit[] = ['♠', '♥', '♦', '♣'];
const RANK_LABELS: Record<number, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
  11: 'J', 12: 'Q', 13: 'K', 14: 'A',
};

export function createDeck(): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push({ rank, label: RANK_LABELS[rank], suit });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export interface PokerEvaluation {
  tier: number;
  name: string;
  score: number;
}

export function evaluatePokerHand(cards: PlayingCard[]): PokerEvaluation {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const ranks = sorted.map((c) => c.rank);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);

  const uniqueRanks = Array.from(new Set(ranks));
  let isStraight = uniqueRanks.length === 5 && uniqueRanks[0] - uniqueRanks[4] === 4;
  // Wheel straight A-2-3-4-5
  const isWheel = uniqueRanks.join(',') === '14,5,4,3,2';
  if (isWheel) isStraight = true;

  const countsMap = new Map<number, number>();
  for (const r of ranks) countsMap.set(r, (countsMap.get(r) || 0) + 1);
  const groups = Array.from(countsMap.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  const tieBreak = groups.reduce((acc, [r], idx) => acc + r * Math.pow(15, 4 - idx), 0);

  if (isFlush && isStraight && ranks[0] === 14 && !isWheel) {
    return { tier: 9, name: 'Royal Flush', score: 9_000_000 + tieBreak };
  }
  if (isFlush && isStraight) {
    return { tier: 8, name: 'Straight Flush', score: 8_000_000 + (isWheel ? 5 : tieBreak) };
  }
  if (groups[0][1] === 4) {
    return { tier: 7, name: 'Four of a Kind', score: 7_000_000 + tieBreak };
  }
  if (groups[0][1] === 3 && groups[1]?.[1] === 2) {
    return { tier: 6, name: 'Full House', score: 6_000_000 + tieBreak };
  }
  if (isFlush) {
    return { tier: 5, name: 'Flush', score: 5_000_000 + tieBreak };
  }
  if (isStraight) {
    return { tier: 4, name: 'Straight', score: 4_000_000 + (isWheel ? 5 : tieBreak) };
  }
  if (groups[0][1] === 3) {
    return { tier: 3, name: 'Three of a Kind', score: 3_000_000 + tieBreak };
  }
  if (groups[0][1] === 2 && groups[1]?.[1] === 2) {
    return { tier: 2, name: 'Two Pair', score: 2_000_000 + tieBreak };
  }
  if (groups[0][1] === 2) {
    return { tier: 1, name: 'One Pair', score: 1_000_000 + tieBreak };
  }
  return { tier: 0, name: 'High Card', score: tieBreak };
}

export function comparePokerHands(playerCards: PlayingCard[], rivalCards: PlayingCard[]): {
  playerEval: PokerEvaluation;
  rivalEval: PokerEvaluation;
  outcome: 'WIN' | 'LOSS' | 'DRAW';
} {
  const playerEval = evaluatePokerHand(playerCards);
  const rivalEval = evaluatePokerHand(rivalCards);
  const outcome = playerEval.score > rivalEval.score ? 'WIN' : playerEval.score < rivalEval.score ? 'LOSS' : 'DRAW';
  return { playerEval, rivalEval, outcome };
}

// Shooting Dice (Craps / Street Dice)
export function rollTwoDice(): { d1: number; d2: number; sum: number } {
  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  return { d1, d2, sum: d1 + d2 };
}

export function evaluateDiceRoll(
  d1: number,
  d2: number,
  currentPoint: number | null
): {
  sum: number;
  outcome: 'WIN' | 'LOSS' | 'ROLL_AGAIN';
  nextPoint: number | null;
  banner: string;
} {
  const sum = d1 + d2;
  if (currentPoint === null) {
    if (sum === 7 || sum === 11) {
      return { sum, outcome: 'WIN', nextPoint: null, banner: `NATURAL ${sum}! Instant Winner!` };
    }
    if (sum === 2 || sum === 3 || sum === 12) {
      return { sum, outcome: 'LOSS', nextPoint: null, banner: `CRAPS (${sum})! House Takes Pot.` };
    }
    return { sum, outcome: 'ROLL_AGAIN', nextPoint: sum, banner: `POINT SET AT ${sum}! Roll ${sum} before 7!` };
  }
  if (sum === currentPoint) {
    return { sum, outcome: 'WIN', nextPoint: null, banner: `HIT POINT ${sum}! Front-Row Victory!` };
  }
  if (sum === 7) {
    return { sum, outcome: 'LOSS', nextPoint: null, banner: 'SEVEN OUT! Rival Wins the Pot.' };
  }
  return { sum, outcome: 'ROLL_AGAIN', nextPoint: currentPoint, banner: `Rolled ${sum} — Point stays ${currentPoint}.` };
}

// Chess Engine (8x8)
export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P';
export interface ChessPiece {
  color: ChessColor;
  type: ChessPieceType;
}
export type ChessBoard = (ChessPiece | null)[][];
export interface BoardCoord {
  r: number;
  c: number;
}

export function createInitialChessBoard(): ChessBoard {
  const backRank: ChessPieceType[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  const board: ChessBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let c = 0; c < 8; c++) {
    board[0][c] = { color: 'b', type: backRank[c] };
    board[1][c] = { color: 'b', type: 'P' };
    board[6][c] = { color: 'w', type: 'P' };
    board[7][c] = { color: 'w', type: backRank[c] };
  }
  return board;
}

export function getLegalChessMoves(board: ChessBoard, r: number, c: number, turn: ChessColor): BoardCoord[] {
  const piece = board[r]?.[c];
  if (!piece || piece.color !== turn) return [];
  const moves: BoardCoord[] = [];
  const inBounds = (nr: number, nc: number) => nr >= 0 && nr < 8 && nc >= 0 && nc < 8;

  const slide = (dirs: number[][]) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push({ r: nr, c: nc });
        } else {
          if (target.color !== piece.color) moves.push({ r: nr, c: nc });
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };

  if (piece.type === 'P') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRow = piece.color === 'w' ? 6 : 1;
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push({ r: r + dir, c });
      if (r === startRow && !board[r + dir * 2][c]) {
        moves.push({ r: r + dir * 2, c });
      }
    }
    for (const dc of [-1, 1]) {
      if (inBounds(r + dir, c + dc) && board[r + dir][c + dc]?.color && board[r + dir][c + dc]!.color !== piece.color) {
        moves.push({ r: r + dir, c: c + dc });
      }
    }
  } else if (piece.type === 'N') {
    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc]?.color !== piece.color) moves.push({ r: nr, c: nc });
    }
  } else if (piece.type === 'B') {
    slide([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
  } else if (piece.type === 'R') {
    slide([[1, 0], [-1, 0], [0, 1], [0, -1]]);
  } else if (piece.type === 'Q') {
    slide([[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]);
  } else if (piece.type === 'K') {
    for (const dr of [-1, 0, 1]) {
      for (const dc of [-1, 0, 1]) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && board[nr][nc]?.color !== piece.color) moves.push({ r: nr, c: nc });
      }
    }
  }
  return moves;
}

export function applyChessMove(
  board: ChessBoard,
  from: BoardCoord,
  to: BoardCoord
): { board: ChessBoard; captured: ChessPiece | null } {
  const next = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
  const moving = next[from.r][from.c];
  const captured = next[to.r][to.c];
  if (moving && moving.type === 'P' && (to.r === 0 || to.r === 7)) {
    moving.type = 'Q';
  }
  next[to.r][to.c] = moving;
  next[from.r][from.c] = null;
  return { board: next, captured };
}

export function pickAIChessMove(board: ChessBoard): { from: BoardCoord; to: BoardCoord } | null {
  const candidates: { from: BoardCoord; to: BoardCoord; score: number }[] = [];
  const values: Record<ChessPieceType, number> = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 100 };

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === 'b') {
        const legals = getLegalChessMoves(board, r, c, 'b');
        for (const to of legals) {
          const cap = board[to.r][to.c];
          const centerBonus = 3 - (Math.abs(3.5 - to.r) + Math.abs(3.5 - to.c)) * 0.2;
          candidates.push({
            from: { r, c },
            to,
            score: (cap ? values[cap.type] * 10 : 0) + centerBonus + Math.random() * 0.5,
          });
        }
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0] ? { from: candidates[0].from, to: candidates[0].to } : null;
}

// Checkers Engine (8x8)
export interface CheckersPiece {
  color: 'r' | 'b';
  king: boolean;
}
export type CheckersBoard = (CheckersPiece | null)[][];
export interface CheckersMove {
  from: BoardCoord;
  to: BoardCoord;
  captured?: BoardCoord;
}

export function createInitialCheckersBoard(): CheckersBoard {
  const board: CheckersBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) board[r][c] = { color: 'b', king: false };
        else if (r > 4) board[r][c] = { color: 'r', king: false };
      }
    }
  }
  return board;
}

export function getLegalCheckersMoves(board: CheckersBoard, r: number, c: number, turn: 'r' | 'b'): CheckersMove[] {
  const piece = board[r]?.[c];
  if (!piece || piece.color !== turn) return [];
  const inBounds = (nr: number, nc: number) => nr >= 0 && nr < 8 && nc >= 0 && nc < 8;
  const rowDirs = piece.king ? [-1, 1] : piece.color === 'r' ? [-1] : [1];
  const jumps: CheckersMove[] = [];
  const steps: CheckersMove[] = [];

  for (const dr of rowDirs) {
    for (const dc of [-1, 1]) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      if (!board[nr][nc]) {
        steps.push({ from: { r, c }, to: { r: nr, c: nc } });
      } else if (board[nr][nc]!.color !== piece.color) {
        const jr = nr + dr;
        const jc = nc + dc;
        if (inBounds(jr, jc) && !board[jr][jc]) {
          jumps.push({ from: { r, c }, to: { r: jr, c: jc }, captured: { r: nr, c: nc } });
        }
      }
    }
  }
  return jumps.length > 0 ? jumps : steps;
}

export function applyCheckersMove(
  board: CheckersBoard,
  move: CheckersMove
): { board: CheckersBoard; jumped: boolean } {
  const next = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
  const moving = next[move.from.r][move.from.c];
  if (moving && ((moving.color === 'r' && move.to.r === 0) || (moving.color === 'b' && move.to.r === 7))) {
    moving.king = true;
  }
  next[move.to.r][move.to.c] = moving;
  next[move.from.r][move.from.c] = null;
  if (move.captured) {
    next[move.captured.r][move.captured.c] = null;
  }
  return { board: next, jumped: Boolean(move.captured) };
}

export function pickAICheckersMove(board: CheckersBoard): CheckersMove | null {
  const jumps: CheckersMove[] = [];
  const steps: CheckersMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === 'b') {
        const moves = getLegalCheckersMoves(board, r, c, 'b');
        for (const m of moves) {
          if (m.captured) jumps.push(m);
          else steps.push(m);
        }
      }
    }
  }
  if (jumps.length > 0) return jumps[Math.floor(Math.random() * jumps.length)];
  if (steps.length > 0) return steps[Math.floor(Math.random() * steps.length)];
  return null;
}
