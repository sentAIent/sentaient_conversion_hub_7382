import React, { useState, useEffect, useRef } from 'react';
import { SoundEngine } from './SoundEngine';
import { setActiveBoardId } from './BoardQuiver';

export const LEGENDS = [
  {
    id: 'shaun_white',
    name: 'Shaun White',
    nickname: 'The Flying Tomato',
    boardId: 'shaun_white_pipe',
    avatar: '🍅',
    accent: '#ef4444',
    tricks: ['DOUBLE MCTWIST 1260', 'FRONTSIDE 1080', 'CAB 900', 'SUPERPIPE METHOD'],
    quote: "Let us see if you have the amplitude to match my 25-foot McTwist!"
  },
  {
    id: 'travis_rice',
    name: 'Travis Rice',
    nickname: 'Backcountry Apex',
    boardId: 'travis_rice_orca',
    avatar: '🐋',
    accent: '#0284c7',
    tricks: ['BACKCOUNTRY RODEO 720', 'PILLOW LINE STOMP', 'SWITCH BACKSIDE 900', 'CLIFF CORNER CORK'],
    quote: "Natural Selection rules here. Drop the cliff spine and stomp clean!"
  },
  {
    id: 'chloe_kim',
    name: 'Chloe Kim',
    nickname: 'Halfpipe Queen',
    avatar: '👑',
    boardId: 'chloe_kim_gold',
    accent: '#eab308',
    tricks: ['CAB 1080', 'BACKSIDE 720 STEEZ', 'AIR-TO-FAKIE TAIL GRAB', 'FRONT 900 NOSE'],
    quote: "Style, pop, and clean landings. Let us trade tricks!"
  },
  {
    id: 'torstein_horgmo',
    name: 'Torstein Horgmo',
    nickname: 'Shred-Bot Tech',
    boardId: 'torstein_asym',
    avatar: '🤖',
    accent: '#8b5cf6',
    tricks: ['TRIPLE CORK 1440', 'HARDWAY 270 RAIL', 'BUTTER TAIL PRESS 360', 'BLUNT TO 450 OFF'],
    quote: "Game on, homie! Lock in the tech or take a letter."
  }
];

const SNOW_LETTERS = ['S', 'N', 'O', 'W'];

export function TrickBattleManager() {
  const [isOpen, setIsOpen] = useState(false);
  const [battleActive, setBattleActive] = useState(false);
  const [selectedLegend, setSelectedLegend] = useState(LEGENDS[0]);
  const [playerLetters, setPlayerLetters] = useState([]);
  const [aiLetters, setAiLetters] = useState([]);
  const [turn, setTurn] = useState('AI_SET'); // 'AI_SET' | 'PLAYER_MATCH' | 'PLAYER_SET' | 'AI_MATCH'
  const [currentTrick, setCurrentTrick] = useState(null);
  const [targetPts, setTargetPts] = useState(1500);
  const [timeLeft, setTimeLeft] = useState(20);
  const [trashTalk, setTrashTalk] = useState('');
  const [winner, setWinner] = useState(null);

  // Keyboard shortcut listener for 'B'
  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'b' || e.key === 'B') {
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Hook for player landing a trick
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.onTrickLanded = (trickName, pts) => {
        if (!battleActive || winner) return;

        if (turn === 'PLAYER_MATCH') {
          if (pts >= targetPts * 0.8) {
            // Successfully matched AI's trick!
            SoundEngine.playCrowdCheer(2.0);
            SoundEngine.triggerHaptic('heavy', 180);
            setTrashTalk(`${selectedLegend.name}: "Clean match! Alright, your turn to set."`);
            setTurn('PLAYER_SET');
            setCurrentTrick(null);
            setTimeLeft(20);
          }
        } else if (turn === 'PLAYER_SET') {
          // Player sets the trick!
          setCurrentTrick(trickName || 'FREESTYLE COMBO');
          setTargetPts(Math.max(pts, 1200));
          SoundEngine.playCrowdCheer(1.5);
          setTurn('AI_MATCH');
          setTrashTalk(`${selectedLegend.name} is dropping in to match your ${trickName}...`);

          // Simulate AI Match attempt after 2.5s
          setTimeout(() => {
            const aiSuccess = Math.random() < 0.65; // 65% AI success
            if (aiSuccess) {
              SoundEngine.playCrowdCheer(1.5);
              setTrashTalk(`${selectedLegend.name}: "Stomped it! Now match this one."`);
              aiSetNextTrick();
            } else {
              // AI Fails! Gets a letter
              SoundEngine.playEdgeCatch();
              SoundEngine.triggerHaptic('medium', 150);
              setAiLetters((prev) => {
                const next = [...prev, SNOW_LETTERS[prev.length]];
                if (next.length >= 4) {
                  // Player wins!
                  handleVictory();
                } else {
                  setTrashTalk(`${selectedLegend.name} bailed! ${selectedLegend.name} takes letter '${next[next.length - 1]}'. You set again!`);
                  setTurn('PLAYER_SET');
                  setCurrentTrick(null);
                  setTimeLeft(20);
                }
                return next;
              });
            }
          }, 2500);
        }
      };
    }
  }, [battleActive, turn, targetPts, selectedLegend, winner]);

  // AI Sets a trick
  const aiSetNextTrick = () => {
    const trick = selectedLegend.tricks[Math.floor(Math.random() * selectedLegend.tricks.length)];
    setCurrentTrick(trick);
    const pts = 1400 + Math.floor(Math.random() * 1200);
    setTargetPts(pts);
    setTurn('PLAYER_MATCH');
    setTimeLeft(20);
    setTrashTalk(`${selectedLegend.name} called: "${trick}" (Target: ${pts} pts). You have 20s to land it!`);
  };

  // Match Timer Countdown
  useEffect(() => {
    if (!battleActive || winner) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Time expired for player
          if (turn === 'PLAYER_MATCH') {
            SoundEngine.playEdgeCatch();
            SoundEngine.triggerHaptic('heavy', 200);
            setPlayerLetters((l) => {
              const next = [...l, SNOW_LETTERS[l.length]];
              if (next.length >= 4) {
                setWinner('AI');
                setTrashTalk(`${selectedLegend.name}: "That is S-N-O-W! Better luck next run."`);
              } else {
                setTrashTalk(`Time out! You got letter '${next[next.length - 1]}'. ${selectedLegend.name} is setting.`);
                aiSetNextTrick();
              }
              return next;
            });
          }
          return 20;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [battleActive, turn, selectedLegend, winner]);

  const startBattle = (legend) => {
    setSelectedLegend(legend);
    setBattleActive(true);
    setPlayerLetters([]);
    setAiLetters([]);
    setWinner(null);
    setIsOpen(false);
    aiSetNextTrick();
    SoundEngine.playCrowdCheer(2.5);
  };

  const handleVictory = () => {
    setWinner('PLAYER');
    SoundEngine.playCrowdCheer(4.0);
    SoundEngine.triggerHaptic('heavy', 350);
    setActiveBoardId(selectedLegend.boardId);
    setTrashTalk(`🏆 VICTORY! You defeated ${selectedLegend.name}! Unlocked signature deck: ${selectedLegend.boardId}!`);
  };

  const quitBattle = () => {
    setBattleActive(false);
    setWinner(null);
  };

  return (
    <>
      {/* 1. Modal Dialog for selecting AI Legend */}
      {isOpen && (
        <div style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 99999,
          background: 'rgba(15, 23, 42, 0.96)',
          border: '2px solid #38bdf8',
          borderRadius: '20px',
          padding: '24px',
          width: '540px',
          maxWidth: '92vw',
          color: '#ffffff',
          boxShadow: '0 0 40px rgba(56, 189, 248, 0.5)',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#38bdf8' }}>
              🏂 PRO TRICK BATTLE (S-N-O-W / HORSE)
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
          <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '18px' }}>
            Challenge 4 Freeride Legends to turn-based called-out trick battles. Match their tricks or set impossible lines. First to spell S-N-O-W loses!
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {LEGENDS.map((leg) => (
              <div
                key={leg.id}
                style={{
                  background: 'rgba(30, 41, 59, 0.8)',
                  border: `1.5px solid ${leg.accent}`,
                  borderRadius: '14px',
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '32px' }}>{leg.avatar}</span>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 900, color: '#ffffff' }}>
                      {leg.name} <span style={{ fontSize: '11px', color: leg.accent }}>({leg.nickname})</span>
                    </div>
                    <div style={{ fontSize: '11px', color: '#cbd5e1', fontStyle: 'italic' }}>
                      "{leg.quote}"
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => startBattle(leg)}
                  style={{
                    background: leg.accent,
                    border: 'none',
                    color: '#ffffff',
                    padding: '8px 18px',
                    borderRadius: '10px',
                    fontWeight: 900,
                    fontSize: '12px',
                    cursor: 'pointer'
                  }}
                >
                  BATTLE
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Top-Center Battle Scoreboard HUD */}
      {battleActive && (
        <div style={{
          position: 'fixed',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 99997,
          background: 'rgba(15, 23, 42, 0.94)',
          border: `2px solid ${selectedLegend.accent}`,
          borderRadius: '16px',
          padding: '12px 24px',
          minWidth: '380px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '6px',
          boxShadow: `0 0 30px ${selectedLegend.accent}66`,
          color: '#ffffff',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }}>
          {/* Header & Matchup */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '100%', justifyContent: 'space-between' }}>
            {/* Player Letters */}
            <div>
              <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 800 }}>YOU</div>
              <div style={{ fontSize: '20px', fontWeight: 900, letterSpacing: '4px', color: '#ef4444' }}>
                {SNOW_LETTERS.map((char, i) => (
                  <span key={i} style={{ opacity: playerLetters.includes(char) ? 1.0 : 0.2 }}>
                    {char}
                  </span>
                ))}
              </div>
            </div>

            {/* Target Trick Call */}
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 800 }}>
                {turn === 'PLAYER_MATCH' ? 'MATCH TARGET' : turn === 'PLAYER_SET' ? 'YOUR TURN TO SET' : 'AI DROPPING IN'}
              </div>
              <div style={{ fontSize: '14px', fontWeight: 900, color: '#f8fafc' }}>
                {currentTrick || 'LAND ANY HUGE TRICK'}
              </div>
              {turn === 'PLAYER_MATCH' && (
                <div style={{ fontSize: '11px', color: '#fbbf24', fontWeight: 800 }}>
                  ⏱️ {timeLeft}s | Target: {targetPts} pts
                </div>
              )}
            </div>

            {/* AI Legend Letters */}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 800 }}>
                {selectedLegend.avatar} {selectedLegend.name.toUpperCase()}
              </div>
              <div style={{ fontSize: '20px', fontWeight: 900, letterSpacing: '4px', color: selectedLegend.accent }}>
                {SNOW_LETTERS.map((char, i) => (
                  <span key={i} style={{ opacity: aiLetters.includes(char) ? 1.0 : 0.2 }}>
                    {char}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Live Trash Talk / Announcer Banner */}
          <div style={{ fontSize: '11px', color: '#cbd5e1', textAlign: 'center', marginTop: '4px' }}>
            {trashTalk}
          </div>

          {winner && (
            <div style={{ marginTop: '8px', display: 'flex', gap: '10px' }}>
              <button
                onClick={() => startBattle(selectedLegend)}
                style={{
                  background: '#22c55e',
                  border: 'none',
                  color: '#fff',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontWeight: 800,
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                REMATCH
              </button>
              <button
                onClick={quitBattle}
                style={{
                  background: '#ef4444',
                  border: 'none',
                  color: '#fff',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontWeight: 800,
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                EXIT BATTLE
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating Battle Launcher Button */}
      {!battleActive && (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            position: 'fixed',
            bottom: '76px',
            right: '24px',
            zIndex: 99996,
            background: 'linear-gradient(135deg, #8b5cf6, #6366f1)',
            border: '2px solid #c084fc',
            color: '#fff',
            padding: '8px 18px',
            borderRadius: '12px',
            fontWeight: 900,
            fontSize: '12px',
            cursor: 'pointer',
            boxShadow: '0 0 20px rgba(139, 92, 246, 0.5)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <span>🏂</span>
          <span>[B] PRO TRICK BATTLE</span>
        </button>
      )}
    </>
  );
}
