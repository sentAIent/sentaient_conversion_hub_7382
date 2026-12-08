import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Animated,
  Alert,
  Share,
} from 'react-native';
import { CREATE_VIRAL_INVITE_LINK } from './ViralGrowthHubModal';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { gql, useLazyQuery, useMutation, useQuery } from '@apollo/client';
import {
  RELATIONSHIP_ROULETTE_CATEGORIES,
  ROULETTE_WHEEL_NUMBERS,
  RouletteBetType,
  RPSChoice,
  PlayingCard,
  ChessBoard,
  ChessPiece,
  CheckersBoard,
  BoardCoord,
  playRPSRound,
  spinTraditionalRoulette,
  spinCategoryWheel,
  getRouletteColor,
  createDeck,
  comparePokerHands,
  rollTwoDice,
  evaluateDiceRoll,
  createInitialChessBoard,
  getLegalChessMoves,
  applyChessMove,
  pickAIChessMove,
  createInitialCheckersBoard,
  getLegalCheckersMoves,
  applyCheckersMove,
  pickAICheckersMove,
} from '../utils/gameEngines';
import { playSoundEffect, setSoundMuted, isSoundMuted } from '../utils/soundEffects';
import { EmojiTauntBar } from './EmojiTauntBar';

export type ArcadeTabId =
  | 'category_roulette'
  | 'casino_roulette'
  | 'rps'
  | 'poker'
  | 'dice'
  | 'chess'
  | 'checkers';

interface CompetitiveArcadeModalProps {
  visible: boolean;
  onClose: () => void;
  venueId?: string;
  venueName?: string;
  initialTab?: ArcadeTabId;
}

const GET_ARCADE_CONTEXT = gql`
  query GetArcadeContext($venueId: String!) {
    getVenuePerkConfig(venueId: $venueId) {
      gameWinRewardPts
      gameWinPerkText
      rouletteMatchPerkText
      bingoRowPerkText
    }
    getVenueGameLeaderboard(venueId: $venueId) {
      playerName
      wins
      losses
      streak
      pointsEarned
      crownTitle
    }
  }
`;

const SPIN_CATEGORY_ROULETTE = gql`
  query SpinCategoryRoulette($venueId: String!, $category: String!) {
    spinCategoryRoulette(venueId: $venueId, category: $category) {
      category
      colorHex
      matchedName
      sharedHooks
      challengePrompt
      venuePerkText
    }
  }
`;

const RECORD_GAME_MATCH = gql`
  mutation RecordGameMatchResult(
    $venueId: String!
    $gameType: String!
    $category: String!
    $opponentName: String!
    $won: Boolean!
    $wagerPoints: Int!
    $scoreSummary: String!
    $tauntEmoji: String
  ) {
    recordGameMatchResult(
      venueId: $venueId
      gameType: $gameType
      category: $category
      opponentName: $opponentName
      won: $won
      wagerPoints: $wagerPoints
      scoreSummary: $scoreSummary
      tauntEmoji: $tauntEmoji
    ) {
      id
      won
      rewardGranted
    }
  }
`;

const SEND_GAME_TAUNT = gql`
  mutation SendGameTaunt($matchId: String!, $emoji: String!, $message: String!) {
    sendGameTaunt(matchId: $matchId, emoji: $emoji, message: $message)
  }
`;

const SEND_CHEERS = gql`
  mutation SendArcadeCheers($venueId: String!, $receiverId: String!, $sharedHook: String!) {
    sendCheers(venueId: $venueId, receiverId: $receiverId, sharedHook: $sharedHook) {
      id
    }
  }
`;

const ARCADE_TABS: { id: ArcadeTabId; label: string; icon: string }[] = [
  { id: 'category_roulette', label: 'Category Roulette', icon: 'color-filter' },
  { id: 'casino_roulette', label: 'Roulette', icon: 'disc' },
  { id: 'rps', label: 'RPS', icon: 'hand-left' },
  { id: 'poker', label: 'Poker', icon: 'albums' },
  { id: 'dice', label: 'Dice', icon: 'cube' },
  { id: 'chess', label: 'Chess', icon: 'grid' },
  { id: 'checkers', label: 'Checkers', icon: 'apps' },
];

const CHESS_GLYPHS: Record<string, string> = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};

export function CompetitiveArcadeModal({
  visible,
  onClose,
  venueId = 'venue-1',
  venueName = 'Venue Arena',
  initialTab = 'category_roulette',
}: CompetitiveArcadeModalProps) {
  const [activeTab, setActiveTab] = useState<ArcadeTabId>(initialTab);
  const [muted, setMuted] = useState(isSoundMuted());
  const [points, setPoints] = useState(250);
  const [streak, setStreak] = useState(0);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [bannerMsg, setBannerMsg] = useState('Choose a rival duel or Category Roulette!');
  const [lastMatchId, setLastMatchId] = useState<string | null>(null);

  const { data: ctxData, refetch: refetchCtx } = useQuery(GET_ARCADE_CONTEXT, {
    variables: { venueId },
    skip: !visible,
  });
  const [runSpinCategoryQuery] = useLazyQuery(SPIN_CATEGORY_ROULETTE, { fetchPolicy: 'network-only' });
  const [recordMatch] = useMutation(RECORD_GAME_MATCH);
  const [sendTauntMutation] = useMutation(SEND_GAME_TAUNT);
  const [sendCheersMutation] = useMutation(SEND_CHEERS);
  const [createViralLink] = useMutation(CREATE_VIRAL_INVITE_LINK);

  const handleChallengeFriend = async () => {
    let url = `https://sentaient.com/join?type=ARCADE_DUEL&venue=${encodeURIComponent(venueName)}`;
    try {
      const res = await createViralLink({
        variables: {
          linkType: 'ARCADE_DUEL',
          title: `Beat me in ${activeTab.replace('_', ' ').toUpperCase()} for ${perks.gameWinPerkText}!`,
          venueId,
          venueName,
          maxUses: 5,
          metadataJson: JSON.stringify({ gameType: activeTab, streak }),
        },
      });
      if (res?.data?.createViralInviteLink?.shareUrl) url = res.data.createViralInviteLink.shareUrl;
    } catch {
      // offline fallback
    }
    try {
      await Share.share({
        title: 'Icebreaker Arcade Duel',
        message: `I’m on a ${streak}-win streak at ${venueName}. Beat my ${activeTab.replace('_', ' ')} challenge in your browser for ${perks.gameWinPerkText}: ${url}`,
      });
    } catch {
      Alert.alert('Challenge Link Ready', url);
    }
  };

  const perks = ctxData?.getVenuePerkConfig || {
    gameWinRewardPts: 75,
    gameWinPerkText: '$3 Off Next Drink for Any Arcade or Trivia Winner',
    rouletteMatchPerkText: '2-for-1 First Round When Matched on Category Roulette',
  };

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, visible]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const logMatchOutcome = async (
    gameType: string,
    won: boolean,
    wager: number,
    scoreSummary: string,
    category = 'GENERAL',
    opponentName = 'Arena Rival'
  ) => {
    if (won) {
      setStreak((s) => s + 1);
      setPoints((p) => p + perks.gameWinRewardPts);
      playSoundEffect('victory_fanfare');
    } else {
      setStreak(0);
      playSoundEffect('defeat_horn');
    }
    try {
      const res = await recordMatch({
        variables: {
          venueId,
          gameType,
          category,
          opponentName,
          won,
          wagerPoints: wager,
          scoreSummary,
          tauntEmoji: won ? '👑' : '😈',
        },
      });
      if (res?.data?.recordGameMatchResult?.id) {
        setLastMatchId(res.data.recordGameMatchResult.id);
      }
      refetchCtx();
    } catch {
      // Offline / showcase graceful fallback
    }
  };

  // --- 1. CATEGORY ROULETTE STATE ---
  const [selectedCat, setSelectedCat] = useState(RELATIONSHIP_ROULETTE_CATEGORIES[0].id);
  const [catSpinning, setCatSpinning] = useState(false);
  const [catResult, setCatResult] = useState<any | null>(null);
  const wheelSpinAnim = useRef(new Animated.Value(0)).current;

  const handleSpinCategory = async () => {
    if (catSpinning) return;
    setCatSpinning(true);
    setBannerMsg(`Spinning ${selectedCat} Roulette...`);
    playSoundEffect('wheel_tick');
    wheelSpinAnim.setValue(0);
    Animated.timing(wheelSpinAnim, { toValue: 1, duration: 900, useNativeDriver: true }).start();

    const localSpin = spinCategoryWheel(selectedCat);
    let backendMatch: any = null;
    try {
      const res = await runSpinCategoryQuery({ variables: { venueId, category: selectedCat } });
      backendMatch = res?.data?.spinCategoryRoulette;
    } catch {
      // Fallback to local spin
    }

    setTimeout(() => {
      setCatSpinning(false);
      playSoundEffect('roulette_match');
      setCatResult({
        category: localSpin.category,
        label: localSpin.label,
        colorHex: backendMatch?.colorHex || localSpin.colorHex,
        matchedName: backendMatch?.matchedName || 'Maya K. (Nearby)',
        sharedHooks: backendMatch?.sharedHooks || ['Indie Electronic', 'Arcade Rivalry'],
        wedgePrompt: localSpin.wedgePrompt,
        stake: backendMatch?.challengePrompt || localSpin.stake,
        venuePerkText: backendMatch?.venuePerkText || perks.rouletteMatchPerkText,
      });
      setBannerMsg(`${localSpin.label} Match Locked! ${localSpin.wedgePrompt}`);
    }, 920);
  };

  // --- 2. TRADITIONAL CASINO ROULETTE STATE ---
  const [casinoWager, setCasinoWager] = useState(25);
  const [casinoBetType, setCasinoBetType] = useState<RouletteBetType>('RED');
  const [casinoBetNum, setCasinoBetNum] = useState<number>(17);
  const [casinoSpinning, setCasinoSpinning] = useState(false);
  const [casinoLastResult, setCasinoLastResult] = useState<any | null>(null);

  const handleSpinCasino = () => {
    if (casinoSpinning) return;
    setCasinoSpinning(true);
    playSoundEffect('wheel_tick');
    setTimeout(() => {
      const res = spinTraditionalRoulette(casinoBetType, casinoBetType === 'STRAIGHT' ? casinoBetNum : null, casinoWager);
      setCasinoSpinning(false);
      setCasinoLastResult(res);
      setPoints((p) => Math.max(0, p + res.netPoints));
      setBannerMsg(
        res.won
          ? `WHEEL LANDED ${res.winningNumber} (${res.color})! Won +${res.payout} pts!`
          : `Wheel landed ${res.winningNumber} (${res.color}). Run it back!`
      );
      logMatchOutcome('CASINO_ROULETTE', res.won, casinoWager, `${res.winningNumber} ${res.color}`);
    }, 650);
  };

  // --- 3. ROCK PAPER SCISSORS (BEST OF 3) ---
  const [rpsScore, setRpsScore] = useState({ you: 0, rival: 0 });
  const [rpsCountdown, setRpsCountdown] = useState<number | null>(null);
  const [rpsLastRound, setRpsLastRound] = useState<any | null>(null);

  const handlePlayRPS = (choice: RPSChoice) => {
    if (rpsCountdown !== null) return;
    setRpsCountdown(3);
    playSoundEffect('countdown_beep');
    setTimeout(() => {
      setRpsCountdown(2);
      playSoundEffect('countdown_beep');
    }, 220);
    setTimeout(() => {
      setRpsCountdown(1);
      playSoundEffect('countdown_beep');
    }, 440);
    setTimeout(() => {
      setRpsCountdown(null);
      const round = playRPSRound(choice);
      setRpsLastRound(round);
      const nextYou = rpsScore.you + (round.outcome === 'WIN' ? 1 : 0);
      const nextRival = rpsScore.rival + (round.outcome === 'LOSS' ? 1 : 0);
      if (nextYou >= 2 || nextRival >= 2) {
        const matchWon = nextYou > nextRival;
        setBannerMsg(matchWon ? `RPS VICTORY (${nextYou}-${nextRival})!` : `Rival won RPS (${nextYou}-${nextRival})! Rematch?`);
        logMatchOutcome('RPS', matchWon, 25, `${nextYou}-${nextRival}`);
        setRpsScore({ you: 0, rival: 0 });
      } else {
        setRpsScore({ you: nextYou, rival: nextRival });
        setBannerMsg(`RPS Round: ${round.outcome} (${round.playerChoice} vs ${round.opponentChoice})`);
        if (round.outcome === 'WIN') playSoundEffect('wheel_win');
      }
    }, 680);
  };

  // --- 4. POKER SHOWDOWN (5-CARD DRAW) ---
  const [pokerDeck, setPokerDeck] = useState<PlayingCard[]>(() => createDeck());
  const [playerHand, setPlayerHand] = useState<PlayingCard[]>(() => createDeck().slice(0, 5));
  const [rivalHand, setRivalHand] = useState<PlayingCard[] | null>(null);
  const [heldIndices, setHeldIndices] = useState<number[]>([]);
  const [pokerResult, setPokerResult] = useState<string | null>(null);

  const dealNewPoker = () => {
    const fresh = createDeck();
    setPokerDeck(fresh.slice(10));
    setPlayerHand(fresh.slice(0, 5));
    setRivalHand(null);
    setHeldIndices([]);
    setPokerResult(null);
    playSoundEffect('card_deal');
  };

  const toggleHoldCard = (idx: number) => {
    playSoundEffect('card_deal');
    setHeldIndices((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
  };

  const handlePokerShowdown = () => {
    let deckCursor = 0;
    const pool = pokerDeck.length >= 12 ? pokerDeck : createDeck();
    const finalPlayer = playerHand.map((card, idx) =>
      heldIndices.includes(idx) ? card : pool[deckCursor++]
    );
    const finalRival = pool.slice(deckCursor, deckCursor + 5);
    setPlayerHand(finalPlayer);
    setRivalHand(finalRival);
    const cmp = comparePokerHands(finalPlayer, finalRival);
    const msg = `You: ${cmp.playerEval.name} vs Rival: ${cmp.rivalEval.name} -> ${cmp.outcome}`;
    setPokerResult(msg);
    setBannerMsg(msg);
    logMatchOutcome('POKER', cmp.outcome === 'WIN', 50, `${cmp.playerEval.name} vs ${cmp.rivalEval.name}`);
  };

  // --- 5. SHOOTING DICE (STREET DICE / CRAPS) ---
  const [dicePoint, setDicePoint] = useState<number | null>(null);
  const [lastDice, setLastDice] = useState({ d1: 4, d2: 3, sum: 7, banner: 'Come-Out Roll: 7 or 11 Wins!' });

  const handleShootDice = () => {
    playSoundEffect('dice_roll');
    const roll = rollTwoDice();
    const res = evaluateDiceRoll(roll.d1, roll.d2, dicePoint);
    setLastDice({ d1: roll.d1, d2: roll.d2, sum: roll.sum, banner: res.banner });
    setDicePoint(res.nextPoint);
    setBannerMsg(res.banner);
    if (res.outcome === 'WIN') {
      logMatchOutcome('DICE', true, 40, `Rolled ${roll.sum} - ${res.banner}`);
    } else if (res.outcome === 'LOSS') {
      logMatchOutcome('DICE', false, 40, `Rolled ${roll.sum} - ${res.banner}`);
    }
  };

  // --- 6. CHESS (8x8) ---
  const [chessBoard, setChessBoard] = useState<ChessBoard>(() => createInitialChessBoard());
  const [selectedChess, setSelectedChess] = useState<BoardCoord | null>(null);
  const [legalChess, setLegalChess] = useState<BoardCoord[]>([]);
  const [capturedChess, setCapturedChess] = useState<ChessPiece[]>([]);

  const handleChessSquarePress = (r: number, c: number) => {
    const isLegalTarget = legalChess.some((m) => m.r === r && m.c === c);
    if (selectedChess && isLegalTarget) {
      const { board: afterPlayer, captured } = applyChessMove(chessBoard, selectedChess, { r, c });
      playSoundEffect('chess_move');
      if (captured) setCapturedChess((prev) => [...prev, captured]);
      setChessBoard(afterPlayer);
      setSelectedChess(null);
      setLegalChess([]);
      if (captured?.type === 'K') {
        setBannerMsg('CHECKMATE! You captured the Rival King!');
        logMatchOutcome('CHESS', true, 60, 'King Captured');
        return;
      }
      setTimeout(() => {
        const aiMove = pickAIChessMove(afterPlayer);
        if (!aiMove) {
          logMatchOutcome('CHESS', true, 60, 'No AI Moves Left');
          return;
        }
        const { board: afterAI, captured: aiCap } = applyChessMove(afterPlayer, aiMove.from, aiMove.to);
        playSoundEffect('chess_move');
        setChessBoard(afterAI);
        if (aiCap?.type === 'K') {
          setBannerMsg('Rival Checkmate! Run it back!');
          logMatchOutcome('CHESS', false, 60, 'Rival Checkmate');
        }
      }, 360);
      return;
    }

    const piece = chessBoard[r][c];
    if (piece?.color === 'w') {
      setSelectedChess({ r, c });
      setLegalChess(getLegalChessMoves(chessBoard, r, c, 'w'));
    } else {
      setSelectedChess(null);
      setLegalChess([]);
    }
  };

  // --- 7. CHECKERS (8x8) ---
  const [checkersBoard, setCheckersBoard] = useState<CheckersBoard>(() => createInitialCheckersBoard());
  const [selectedChecker, setSelectedChecker] = useState<BoardCoord | null>(null);
  const [legalCheckers, setLegalCheckers] = useState<ReturnType<typeof getLegalCheckersMoves>>([]);

  const handleCheckerPress = (r: number, c: number) => {
    const matchingMove = legalCheckers.find((m) => m.to.r === r && m.to.c === c);
    if (selectedChecker && matchingMove) {
      const { board: afterPlayer } = applyCheckersMove(checkersBoard, matchingMove);
      playSoundEffect('chess_move');
      setCheckersBoard(afterPlayer);
      setSelectedChecker(null);
      setLegalCheckers([]);

      const aiMovesRemain = afterPlayer.some((row) => row.some((p) => p?.color === 'b'));
      if (!aiMovesRemain) {
        setBannerMsg('CHECKERS SWEEP! You cleared the board!');
        logMatchOutcome('CHECKERS', true, 50, 'Cleared Board');
        return;
      }
      setTimeout(() => {
        const aiMove = pickAICheckersMove(afterPlayer);
        if (!aiMove) {
          logMatchOutcome('CHECKERS', true, 50, 'AI Blocked');
          return;
        }
        const { board: afterAI } = applyCheckersMove(afterPlayer, aiMove);
        playSoundEffect('chess_move');
        setCheckersBoard(afterAI);
      }, 360);
      return;
    }

    if (checkersBoard[r][c]?.color === 'r') {
      setSelectedChecker({ r, c });
      setLegalCheckers(getLegalCheckersMoves(checkersBoard, r, c, 'r'));
    } else {
      setSelectedChecker(null);
      setLegalCheckers([]);
    }
  };

  const handleEmojiTaunt = async (emoji: string, caption: string) => {
    setBannerMsg(`${emoji} YOU TAUNTED THE ROOM: "${caption}"`);
    if (lastMatchId) {
      try {
        await sendTauntMutation({ variables: { matchId: lastMatchId, emoji, message: caption } });
      } catch {
        // Ignore network error
      }
    }
  };

  const spinRotate = wheelSpinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '720deg'],
  });

  const activeCatMeta =
    RELATIONSHIP_ROULETTE_CATEGORIES.find((c) => c.id === selectedCat) || RELATIONSHIP_ROULETTE_CATEGORIES[0];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          {/* Top Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>{venueName.toUpperCase()} • COMPETITIVE ARENA</Text>
              <Text style={styles.title}>Arcade &amp; Category Roulettes</Text>
            </View>
            <TouchableOpacity style={styles.iconBtn} onPress={toggleMute} accessibilityLabel="Toggle sound effects">
              <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={18} color={muted ? '#f87171' : '#00ffcc'} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, { marginLeft: 8 }]}
              onPress={() => setShowLeaderboard((v) => !v)}
              accessibilityLabel="Toggle Leaderboard"
            >
              <Ionicons name="trophy" size={18} color="#fbbf24" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.iconBtn, { marginLeft: 8 }]} onPress={onClose} accessibilityLabel="Close Arcade">
              <Ionicons name="close" size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Streak, Points & Live Venue Perk Strip */}
          <View style={styles.perkBanner}>
            <View style={styles.statsRow}>
              <Text style={styles.statChip}>🔥 Streak: {streak}</Text>
              <Text style={[styles.statChip, { color: '#00ffcc' }]}>⚡ {points} pts</Text>
            </View>
            <Text style={styles.perkText} numberOfLines={2}>
              🏆 Venue Reward ({perks.gameWinRewardPts} pts): {perks.gameWinPerkText}
            </Text>
            <TouchableOpacity
              style={{
                marginTop: 7,
                backgroundColor: '#fbbf24',
                borderRadius: 8,
                paddingVertical: 6,
                alignItems: 'center',
              }}
              onPress={handleChallengeFriend}
            >
              <Text style={{ color: '#000', fontSize: 11, fontWeight: '900' }}>
                ⚔️ Challenge a Friend via Text (Browser Play + Drink Reward)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Dramatic Live Banter Ticker */}
          <View style={styles.tickerBox}>
            <Text style={styles.tickerText}>{bannerMsg}</Text>
          </View>

          {/* Optional Room Leaderboard Drawer */}
          {showLeaderboard && (
            <View style={styles.leaderboardBox}>
              <Text style={styles.subTitle}>ROOM RIVALRY LEADERBOARD</Text>
              {(ctxData?.getVenueGameLeaderboard?.length ? ctxData.getVenueGameLeaderboard : [
                { playerName: 'You', wins: streak, losses: 0, pointsEarned: points, crownTitle: streak >= 2 ? 'Hot Streak' : 'Challenger' },
                { playerName: 'Maya K.', wins: 4, losses: 1, pointsEarned: 320, crownTitle: 'Queen of the Bar' },
                { playerName: 'Marcus D.', wins: 3, losses: 2, pointsEarned: 240, crownTitle: 'Hot Streak' },
              ]).slice(0, 4).map((entry: any, idx: number) => (
                <View key={`${entry.playerName}-${idx}`} style={styles.leaderRow}>
                  <Text style={styles.leaderName}>#{idx + 1} {entry.playerName} • {entry.crownTitle}</Text>
                  <Text style={styles.leaderScore}>{entry.wins}W / {entry.pointsEarned} pts</Text>
                </View>
              ))}
            </View>
          )}

          {/* Horizontal Game Selector */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabsRow}>
            {ARCADE_TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.tabPill, active && styles.tabPillActive]}
                  onPress={() => {
                    playSoundEffect('card_deal');
                    setActiveTab(t.id);
                  }}
                >
                  <Ionicons name={t.icon as any} size={14} color={active ? '#000' : '#cbd5e1'} />
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Main Game Area */}
          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
            {/* 1. CATEGORY ROULETTE (All 8 Relationship Categories) */}
            {activeTab === 'category_roulette' && (
              <View style={styles.gameCard}>
                <Text style={styles.cardHeading}>Pick Your Relationship Roulette Wheel</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 14 }}>
                  {RELATIONSHIP_ROULETTE_CATEGORIES.map((cat) => {
                    const active = selectedCat === cat.id;
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        style={[
                          styles.catChip,
                          { borderColor: cat.colorHex },
                          active && { backgroundColor: cat.colorHex },
                        ]}
                        onPress={() => {
                          playSoundEffect('wheel_tick');
                          setSelectedCat(cat.id);
                          setCatResult(null);
                        }}
                      >
                        <Ionicons name={cat.icon as any} size={13} color={active ? '#000' : cat.colorHex} />
                        <Text style={[styles.catChipText, { color: active ? '#000' : '#fff' }]}>{cat.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <View style={styles.wheelCenter}>
                  <Animated.View
                    style={[
                      styles.rouletteOrb,
                      { borderColor: activeCatMeta.colorHex, transform: [{ rotate: spinRotate }] },
                    ]}
                  >
                    <Ionicons name={activeCatMeta.icon as any} size={34} color={activeCatMeta.colorHex} />
                    <Text style={[styles.orbTitle, { color: activeCatMeta.colorHex }]}>{activeCatMeta.label}</Text>
                  </Animated.View>

                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: activeCatMeta.colorHex, marginTop: 14 }]}
                    onPress={handleSpinCategory}
                    disabled={catSpinning}
                  >
                    <Text style={styles.primaryBtnText}>{catSpinning ? 'SPINNING...' : `SPIN ${activeCatMeta.label.toUpperCase()}`}</Text>
                  </TouchableOpacity>
                </View>

                {catResult && (
                  <View style={[styles.resultBox, { borderColor: catResult.colorHex }]}>
                    <Text style={[styles.resultTitle, { color: catResult.colorHex }]}>
                      Matched: {catResult.matchedName}
                    </Text>
                    <Text style={styles.resultLine}>🎯 Wedge: {catResult.wedgePrompt}</Text>
                    <Text style={styles.resultLine}>🔥 Shared Hooks: {catResult.sharedHooks.join(' • ')}</Text>
                    <Text style={styles.resultLine}>⚡ Stakes: {catResult.stake}</Text>
                    <Text style={[styles.resultLine, { color: '#00ffcc' }]}>🥂 Perk: {catResult.venuePerkText}</Text>
                    <TouchableOpacity
                      style={[styles.secondaryActionBtn, { marginTop: 10 }]}
                      onPress={async () => {
                        playSoundEffect('taunt_pop');
                        try {
                          await sendCheersMutation({
                            variables: { venueId, receiverId: 'nearby-roulette-peer', sharedHook: catResult.wedgePrompt },
                          });
                        } catch {
                          // fallback
                        }
                        Alert.alert('Cheers Sent!', `Invited ${catResult.matchedName} to "${catResult.wedgePrompt}".`);
                      }}
                    >
                      <Text style={styles.secondaryActionText}>🥂 Send Double-Opt-In Cheers</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* 2. TRADITIONAL CASINO ROULETTE */}
            {activeTab === 'casino_roulette' && (
              <View style={styles.gameCard}>
                <Text style={styles.cardHeading}>Traditional European Roulette (0–36)</Text>
                <Text style={styles.subDesc}>Pick chip wager &amp; board bet, then spin the wheel.</Text>
                <View style={styles.chipRow}>
                  {[10, 25, 50, 100].map((amt) => (
                    <TouchableOpacity
                      key={amt}
                      style={[styles.wagerChip, casinoWager === amt && styles.wagerChipActive]}
                      onPress={() => setCasinoWager(amt)}
                    >
                      <Text style={[styles.wagerChipText, casinoWager === amt && { color: '#000' }]}>{amt} pts</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.betGrid}>
                  {(['RED', 'BLACK', 'EVEN', 'ODD', 'DOZEN_1', 'DOZEN_2', 'DOZEN_3', 'STRAIGHT'] as RouletteBetType[]).map((bt) => (
                    <TouchableOpacity
                      key={bt}
                      style={[styles.betBtn, casinoBetType === bt && styles.betBtnActive]}
                      onPress={() => setCasinoBetType(bt)}
                    >
                      <Text style={[styles.betBtnText, casinoBetType === bt && { color: '#000' }]}>
                        {bt.replace('_', ' ')} {bt === 'STRAIGHT' ? `#${casinoBetNum} (36x)` : ''}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {casinoBetType === 'STRAIGHT' && (
                  <View style={styles.chipRow}>
                    {[0, 7, 17, 23, 32].map((num) => (
                      <TouchableOpacity
                        key={num}
                        style={[styles.wagerChip, casinoBetNum === num && styles.wagerChipActive]}
                        onPress={() => setCasinoBetNum(num)}
                      >
                        <Text style={[styles.wagerChipText, casinoBetNum === num && { color: '#000' }]}>#{num}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <TouchableOpacity style={styles.primaryBtn} onPress={handleSpinCasino} disabled={casinoSpinning}>
                  <Text style={styles.primaryBtnText}>{casinoSpinning ? 'WHEEL SPINNING...' : `SPIN WHEEL (${casinoWager} PTS)`}</Text>
                </TouchableOpacity>

                {casinoLastResult && (
                  <View style={styles.resultBox}>
                    <Text style={[styles.resultTitle, { color: casinoLastResult.won ? '#00ffcc' : '#f87171' }]}>
                      Number {casinoLastResult.winningNumber} ({casinoLastResult.color}) • {casinoLastResult.won ? `WON +${casinoLastResult.payout} pts` : 'HOUSE WIN'}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* 3. ROCK PAPER SCISSORS (BEST OF 3) */}
            {activeTab === 'rps' && (
              <View style={styles.gameCard}>
                <Text style={styles.cardHeading}>Rock, Paper, Scissors — Best of 3</Text>
                <Text style={styles.scoreHeader}>YOU {rpsScore.you} — {rpsScore.rival} RIVAL</Text>

                {rpsCountdown !== null ? (
                  <View style={styles.countdownBox}>
                    <Text style={styles.countdownNumber}>{rpsCountdown}</Text>
                    <Text style={styles.subDesc}>SHOOT!</Text>
                  </View>
                ) : (
                  <View style={styles.rpsRow}>
                    {(['ROCK', 'PAPER', 'SCISSORS'] as RPSChoice[]).map((choice) => (
                      <TouchableOpacity key={choice} style={styles.rpsBtn} onPress={() => handlePlayRPS(choice)}>
                        <Text style={styles.rpsEmoji}>{choice === 'ROCK' ? '🪨' : choice === 'PAPER' ? '📄' : '✂️'}</Text>
                        <Text style={styles.rpsLabel}>{choice}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {rpsLastRound && (
                  <View style={styles.resultBox}>
                    <Text style={styles.resultTitle}>
                      You played {rpsLastRound.playerChoice} vs {rpsLastRound.opponentChoice} → {rpsLastRound.outcome}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* 4. POKER SHOWDOWN */}
            {activeTab === 'poker' && (
              <View style={styles.gameCard}>
                <Text style={styles.cardHeading}>5-Card Draw Poker Showdown</Text>
                <Text style={styles.subDesc}>Tap cards to HOLD before drawing replacements.</Text>

                <View style={styles.cardsRow}>
                  {playerHand.map((card, idx) => {
                    const held = heldIndices.includes(idx);
                    const isRed = card.suit === '♥' || card.suit === '♦';
                    return (
                      <TouchableOpacity
                        key={`${card.label}${card.suit}-${idx}`}
                        style={[styles.playingCard, held && styles.playingCardHeld]}
                        onPress={() => toggleHoldCard(idx)}
                      >
                        <Text style={[styles.cardRank, { color: isRed ? '#ef4444' : '#0f172a' }]}>{card.label}</Text>
                        <Text style={[styles.cardSuit, { color: isRed ? '#ef4444' : '#0f172a' }]}>{card.suit}</Text>
                        {held && <Text style={styles.holdBadge}>HOLD</Text>}
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={handlePokerShowdown}>
                    <Text style={styles.primaryBtnText}>DRAW &amp; SHOWDOWN</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.secondaryActionBtn, { flex: 0.7 }]} onPress={dealNewPoker}>
                    <Text style={styles.secondaryActionText}>New Deal</Text>
                  </TouchableOpacity>
                </View>

                {rivalHand && pokerResult && (
                  <View style={styles.resultBox}>
                    <Text style={styles.resultTitle}>{pokerResult}</Text>
                    <Text style={styles.subDesc}>
                      Rival Hand: {rivalHand.map((c) => `${c.label}${c.suit}`).join('  ')}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* 5. SHOOTING DICE */}
            {activeTab === 'dice' && (
              <View style={styles.gameCard}>
                <Text style={styles.cardHeading}>Street Dice / Shooting Dice</Text>
                <Text style={styles.subDesc}>
                  {dicePoint ? `Point Phase: Roll ${dicePoint} to win before rolling a 7!` : 'Come-Out Roll: 7 or 11 Wins • 2, 3, 12 Craps'}
                </Text>

                <View style={styles.diceStage}>
                  <View style={styles.dieBox}><Text style={styles.dieValue}>{lastDice.d1}</Text></View>
                  <View style={styles.dieBox}><Text style={styles.dieValue}>{lastDice.d2}</Text></View>
                </View>
                <Text style={styles.diceSummary}>{lastDice.banner}</Text>

                <TouchableOpacity style={styles.primaryBtn} onPress={handleShootDice}>
                  <Text style={styles.primaryBtnText}>🎲 SHOOT DICE (40 PTS POT)</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* 6. CHESS (8x8) */}
            {activeTab === 'chess' && (
              <View style={styles.gameCard}>
                <View style={styles.boardHeaderRow}>
                  <Text style={styles.cardHeading}>Blitz Chess Duel (White vs Rival)</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setChessBoard(createInitialChessBoard());
                      setSelectedChess(null);
                      setLegalChess([]);
                      setCapturedChess([]);
                    }}
                  >
                    <Text style={styles.resetLink}>Reset</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.boardGrid}>
                  {chessBoard.map((row, r) => (
                    <View key={r} style={styles.boardRow}>
                      {row.map((piece, c) => {
                        const isDark = (r + c) % 2 === 1;
                        const isSelected = selectedChess?.r === r && selectedChess?.c === c;
                        const isLegal = legalChess.some((m) => m.r === r && m.c === c);
                        return (
                          <TouchableOpacity
                            key={`${r}-${c}`}
                            style={[
                              styles.boardCell,
                              { backgroundColor: isDark ? '#1e293b' : '#334155' },
                              isSelected && styles.boardCellSelected,
                              isLegal && styles.boardCellLegal,
                            ]}
                            onPress={() => handleChessSquarePress(r, c)}
                          >
                            <Text style={[styles.chessPieceText, { color: piece?.color === 'w' ? '#00ffcc' : '#f472b6' }]}>
                              {piece ? CHESS_GLYPHS[`${piece.color}${piece.type}`] : isLegal ? '•' : ''}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ))}
                </View>
                {capturedChess.length > 0 && (
                  <Text style={styles.subDesc}>
                    Captured: {capturedChess.map((p) => CHESS_GLYPHS[`${p.color}${p.type}`]).join(' ')}
                  </Text>
                )}
              </View>
            )}

            {/* 7. CHECKERS (8x8) */}
            {activeTab === 'checkers' && (
              <View style={styles.gameCard}>
                <View style={styles.boardHeaderRow}>
                  <Text style={styles.cardHeading}>Checkers Rivalry (Cyan vs Rival Pink)</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setCheckersBoard(createInitialCheckersBoard());
                      setSelectedChecker(null);
                      setLegalCheckers([]);
                    }}
                  >
                    <Text style={styles.resetLink}>Reset</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.boardGrid}>
                  {checkersBoard.map((row, r) => (
                    <View key={r} style={styles.boardRow}>
                      {row.map((piece, c) => {
                        const isDark = (r + c) % 2 === 1;
                        const isSelected = selectedChecker?.r === r && selectedChecker?.c === c;
                        const isLegal = legalCheckers.some((m) => m.to.r === r && m.to.c === c);
                        return (
                          <TouchableOpacity
                            key={`${r}-${c}`}
                            style={[
                              styles.boardCell,
                              { backgroundColor: isDark ? '#0f172a' : '#1e293b' },
                              isSelected && styles.boardCellSelected,
                              isLegal && styles.boardCellLegal,
                            ]}
                            onPress={() => handleCheckerPress(r, c)}
                          >
                            {piece ? (
                              <View
                                style={[
                                  styles.checkerDisc,
                                  { backgroundColor: piece.color === 'r' ? '#00ffcc' : '#f43f5e' },
                                ]}
                              >
                                {piece.king && <Text style={styles.kingCrown}>♛</Text>}
                              </View>
                            ) : isLegal ? (
                              <Text style={{ color: '#fbbf24', fontWeight: '900' }}>•</Text>
                            ) : null}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ))}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Persistent Dramatic Emoji Taunt Bar */}
          <EmojiTauntBar onTaunt={handleEmojiTaunt} />
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  container: {
    height: '92%',
    backgroundColor: '#09090f',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 255, 204, 0.25)',
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  eyebrow: { color: '#00ffcc', fontSize: 10, fontWeight: '900', letterSpacing: 1.4 },
  title: { color: '#fff', fontSize: 20, fontWeight: '900' },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  perkBanner: {
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.35)',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  statChip: { color: '#fbbf24', fontWeight: '900', fontSize: 13 },
  perkText: { color: '#fde68a', fontSize: 11, fontWeight: '700' },
  tickerBox: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  tickerText: { color: '#e0f2fe', fontSize: 12, fontWeight: '800', textAlign: 'center' },
  leaderboardBox: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  subTitle: { color: '#fbbf24', fontSize: 10, fontWeight: '900', letterSpacing: 1, marginBottom: 6 },
  leaderRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  leaderName: { color: '#e2e8f0', fontSize: 12, fontWeight: '700' },
  leaderScore: { color: '#00ffcc', fontSize: 12, fontWeight: '800' },
  tabsScroll: { maxHeight: 42, marginBottom: 10 },
  tabsRow: { gap: 8, alignItems: 'center' },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  tabPillActive: { backgroundColor: '#00ffcc' },
  tabLabel: { color: '#cbd5e1', fontSize: 12, fontWeight: '800' },
  tabLabelActive: { color: '#000' },
  gameCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  cardHeading: { color: '#fff', fontSize: 16, fontWeight: '900', marginBottom: 6 },
  subDesc: { color: '#94a3b8', fontSize: 12, marginBottom: 10 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1.2,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  catChipText: { fontSize: 11, fontWeight: '800' },
  wheelCenter: { alignItems: 'center', paddingVertical: 8 },
  rouletteOrb: {
    width: 144,
    height: 144,
    borderRadius: 72,
    borderWidth: 4,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  orbTitle: { fontSize: 12, fontWeight: '900', textAlign: 'center', marginTop: 6 },
  primaryBtn: {
    backgroundColor: '#00ffcc',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#000', fontSize: 13, fontWeight: '900', letterSpacing: 0.5 },
  secondaryActionBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  resultBox: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.35)',
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 12,
    padding: 12,
  },
  resultTitle: { color: '#fff', fontSize: 14, fontWeight: '900', marginBottom: 4 },
  resultLine: { color: '#cbd5e1', fontSize: 12, marginTop: 3 },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  wagerChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
  },
  wagerChipActive: { backgroundColor: '#fbbf24' },
  wagerChipText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  betGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  betBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  betBtnActive: { backgroundColor: '#00ffcc' },
  betBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  scoreHeader: { color: '#fbbf24', fontSize: 18, fontWeight: '900', textAlign: 'center', marginVertical: 8 },
  countdownBox: { alignItems: 'center', paddingVertical: 20 },
  countdownNumber: { color: '#00ffcc', fontSize: 48, fontWeight: '900' },
  rpsRow: { flexDirection: 'row', gap: 10, marginVertical: 10 },
  rpsBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  rpsEmoji: { fontSize: 32, marginBottom: 6 },
  rpsLabel: { color: '#fff', fontSize: 12, fontWeight: '900' },
  cardsRow: { flexDirection: 'row', gap: 6, justifyContent: 'space-between', marginBottom: 14 },
  playingCard: {
    flex: 1,
    height: 82,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#cbd5e1',
  },
  playingCardHeld: { borderColor: '#00ffcc', borderWidth: 3 },
  cardRank: { fontSize: 18, fontWeight: '900' },
  cardSuit: { fontSize: 18 },
  holdBadge: { color: '#0284c7', fontSize: 9, fontWeight: '900', marginTop: 2 },
  diceStage: { flexDirection: 'row', justifyContent: 'center', gap: 18, marginVertical: 14 },
  dieBox: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dieValue: { fontSize: 28, fontWeight: '900', color: '#0f172a' },
  diceSummary: { color: '#fbbf24', fontSize: 14, fontWeight: '800', textAlign: 'center', marginBottom: 12 },
  boardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  resetLink: { color: '#00ffcc', fontSize: 12, fontWeight: '800' },
  boardGrid: { alignSelf: 'center', borderWidth: 2, borderColor: '#334155', marginBottom: 8 },
  boardRow: { flexDirection: 'row' },
  boardCell: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  boardCellSelected: { borderWidth: 2, borderColor: '#fbbf24' },
  boardCellLegal: { borderWidth: 1.5, borderColor: '#00ffcc' },
  chessPieceText: { fontSize: 20, fontWeight: '700' },
  checkerDisc: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  kingCrown: { color: '#000', fontSize: 12, fontWeight: '900' },
});
