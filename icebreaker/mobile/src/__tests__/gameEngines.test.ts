import {
  playRPSRound,
  spinTraditionalRoulette,
  getRouletteColor,
  RELATIONSHIP_ROULETTE_CATEGORIES,
  spinCategoryWheel,
  evaluatePokerHand,
  comparePokerHands,
  evaluateDiceRoll,
  createInitialChessBoard,
  getLegalChessMoves,
  applyChessMove,
  pickAIChessMove,
  createInitialCheckersBoard,
  getLegalCheckersMoves,
  applyCheckersMove,
  PlayingCard,
} from '../utils/gameEngines';

describe('Competitive Arcade Game Engines', () => {
  it('computes Rock Paper Scissors win, loss, and draw accurately', () => {
    expect(playRPSRound('ROCK', 'SCISSORS').outcome).toBe('WIN');
    expect(playRPSRound('ROCK', 'PAPER').outcome).toBe('LOSS');
    expect(playRPSRound('PAPER', 'PAPER').outcome).toBe('DRAW');
  });

  it('computes Traditional Roulette colors and payouts accurately', () => {
    expect(getRouletteColor(0)).toBe('GREEN');
    expect(getRouletteColor(1)).toBe('RED');
    expect(getRouletteColor(2)).toBe('BLACK');

    const redWin = spinTraditionalRoulette('RED', null, 50, 1);
    expect(redWin.won).toBe(true);
    expect(redWin.payout).toBe(100);

    const straightWin = spinTraditionalRoulette('STRAIGHT', 17, 10, 17);
    expect(straightWin.won).toBe(true);
    expect(straightWin.payout).toBe(360);

    const zeroLoss = spinTraditionalRoulette('EVEN', null, 25, 0);
    expect(zeroLoss.won).toBe(false);
    expect(zeroLoss.payout).toBe(0);
  });

  it('supports all 8 relationship category roulettes', () => {
    const ids = RELATIONSHIP_ROULETTE_CATEGORIES.map((c) => c.id);
    expect(ids).toEqual([
      'DATING',
      'FRIENDSHIP',
      'RELATIONSHIP',
      'NETWORKING',
      'COFOUNDER',
      'HIRING',
      'JOB_SEEKER',
      'SELLING',
    ]);
    for (const id of ids) {
      const spin = spinCategoryWheel(id);
      expect(spin.category).toBe(id);
      expect(spin.wedgePrompt.length).toBeGreaterThan(3);
      expect(spin.stake.length).toBeGreaterThan(3);
    }
  });

  it('ranks Poker hands cleanly in showdown comparisons', () => {
    const royalFlush: PlayingCard[] = [
      { rank: 10, label: '10', suit: '♠' },
      { rank: 11, label: 'J', suit: '♠' },
      { rank: 12, label: 'Q', suit: '♠' },
      { rank: 13, label: 'K', suit: '♠' },
      { rank: 14, label: 'A', suit: '♠' },
    ];
    const fullHouse: PlayingCard[] = [
      { rank: 13, label: 'K', suit: '♠' },
      { rank: 13, label: 'K', suit: '♥' },
      { rank: 13, label: 'K', suit: '♦' },
      { rank: 9, label: '9', suit: '♣' },
      { rank: 9, label: '9', suit: '♠' },
    ];
    const twoPair: PlayingCard[] = [
      { rank: 14, label: 'A', suit: '♠' },
      { rank: 14, label: 'A', suit: '♥' },
      { rank: 4, label: '4', suit: '♦' },
      { rank: 4, label: '4', suit: '♣' },
      { rank: 2, label: '2', suit: '♠' },
    ];

    expect(evaluatePokerHand(royalFlush).name).toBe('Royal Flush');
    expect(evaluatePokerHand(fullHouse).name).toBe('Full House');
    expect(evaluatePokerHand(twoPair).name).toBe('Two Pair');
    expect(comparePokerHands(royalFlush, fullHouse).outcome).toBe('WIN');
    expect(comparePokerHands(twoPair, fullHouse).outcome).toBe('LOSS');
  });

  it('handles Street Dice Come-Out and Point phases properly', () => {
    expect(evaluateDiceRoll(3, 4, null).outcome).toBe('WIN'); // Natural 7
    expect(evaluateDiceRoll(1, 1, null).outcome).toBe('LOSS'); // Craps 2

    const setPoint = evaluateDiceRoll(4, 4, null);
    expect(setPoint.outcome).toBe('ROLL_AGAIN');
    expect(setPoint.nextPoint).toBe(8);

    expect(evaluateDiceRoll(5, 3, 8).outcome).toBe('WIN');
    expect(evaluateDiceRoll(4, 3, 8).outcome).toBe('LOSS'); // Seven out
  });

  it('validates Chess legal moves, move execution, and AI move generation', () => {
    const board = createInitialChessBoard();
    const pawnMoves = getLegalChessMoves(board, 6, 4, 'w');
    expect(pawnMoves).toEqual([{ r: 5, c: 4 }, { r: 4, c: 4 }]);

    const { board: next } = applyChessMove(board, { r: 6, c: 4 }, { r: 4, c: 4 });
    expect(next[4][4]?.type).toBe('P');
    expect(next[6][4]).toBeNull();

    const aiMove = pickAIChessMove(next);
    expect(aiMove).not.toBeNull();
  });

  it('validates Checkers diagonal moves, jump captures, and king promotion', () => {
    const board = createInitialCheckersBoard();
    const redMoves = getLegalCheckersMoves(board, 5, 0, 'r');
    expect(redMoves.length).toBe(1);
    expect(redMoves[0].to).toEqual({ r: 4, c: 1 });

    // Custom board for mandatory capture jump & king promotion
    const custom = Array.from({ length: 8 }, () => Array(8).fill(null)) as any;
    custom[2][1] = { color: 'r', king: false };
    custom[1][2] = { color: 'b', king: false };
    const jumpMoves = getLegalCheckersMoves(custom, 2, 1, 'r');
    expect(jumpMoves).toHaveLength(1);
    expect(jumpMoves[0].captured).toEqual({ r: 1, c: 2 });

    const { board: promoted, jumped } = applyCheckersMove(custom, jumpMoves[0]);
    expect(jumped).toBe(true);
    expect(promoted[1][2]).toBeNull();
    expect(promoted[0][3]).toEqual({ color: 'r', king: true });
  });
});
