import React, { useEffect, useState, useRef } from 'react';

// Web Audio API context helper
let audioCtx = null;
const initAudio = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
};

const playTickSound = () => {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, audioCtx.currentTime + 0.04);
    
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.04);
    
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.05);
  } catch (e) {
    console.error('Audio tick error', e);
  }
};

const playWinSound = () => {
  if (!audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const playNote = (freq, start, duration) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      
      gain.gain.setValueAtTime(0.07, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      
      osc.start(start);
      osc.stop(start + duration);
    };
    
    // Play a happy retro jingle
    playNote(261.63, now, 0.1);     // C4
    playNote(329.63, now + 0.08, 0.1); // E4
    playNote(392.00, now + 0.16, 0.1); // G4
    playNote(523.25, now + 0.24, 0.35); // C5
  } catch (e) {
    console.error('Audio win error', e);
  }
};

// Deterministic helper to position ball inside the bottom half of the globe
export function getStudentPosition(studentName) {
  let hash = 0;
  for (let i = 0; i < studentName.length; i++) {
    hash = studentName.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  // y position between 125px and 240px (Globe height is 286, minus borders/padding)
  const yMin = 125;
  const yMax = 240;
  const yRange = yMax - yMin;
  const y = yMin + (Math.abs(hash % 100) / 100) * yRange;
  
  // Bounding calculations (center cx=143, cy=143, radius r=120)
  const r = 120;
  const cx = 143;
  const cy = 143;
  const dy = y - cy;
  const halfWidth = Math.sqrt(Math.max(0, r * r - dy * dy));
  
  const ballSize = 34;
  const padding = 6;
  const xMin = cx - halfWidth + padding;
  const xMax = cx + halfWidth - padding - ballSize;
  
  let x = xMin;
  const xPercent = (Math.abs(hash * 33) % 100) / 100;
  if (xMax > xMin) {
    x = xMin + xPercent * (xMax - xMin);
  } else {
    x = cx - ballSize / 2;
  }
  
  // Playful kid-friendly colors
  const colors = [
    '#ff5a5f', // Coral red
    '#3f88c5', // Sky blue
    '#e9c46a', // Sunny yellow
    '#2a9d8f', // Forest green
    '#e76f51', // Soft orange
    '#9b5de5', // Lavender purple
    '#f15bb5', // Hot pink
    '#00bbf9', // Bright teal
    '#00f5d4'  // Mint green
  ];
  const color = colors[Math.abs(hash) % colors.length];
  
  return { x, y, color };
}

export default function SlotMachine({ drawCount, spinning, winners, pool, soundEnabled, onSpinComplete }) {
  const [revealedWinners, setRevealedWinners] = useState([]);
  const [fallingBall, setFallingBall] = useState(null);
  const [knobSpinning, setKnobSpinning] = useState(false);
  const [machineShaking, setMachineShaking] = useState(false);
  
  const prevSpinning = useRef(spinning);

  useEffect(() => {
    if (spinning && !prevSpinning.current) {
      // Start spin sequence
      setRevealedWinners([]);
      setFallingBall(null);
      setKnobSpinning(true);
      setMachineShaking(true);

      if (soundEnabled) {
        initAudio();
        // Play fast clicky noises for mixing
        let tickCount = 0;
        const tickTimer = setInterval(() => {
          if (tickCount < 18) {
            playTickSound();
            tickCount++;
          } else {
            clearInterval(tickTimer);
          }
        }, 80);
      }

      // Stop knob rotation spin after 1s
      const knobTimer = setTimeout(() => {
        setKnobSpinning(false);
      }, 1000);

      // Stop shaking and start dropping winners
      const shakingTimer = setTimeout(() => {
        setMachineShaking(false);

        // Schedule sequential drop of each winner
        winners.forEach((winner, index) => {
          const dropDelay = index * 1400; // 1.4 seconds between consecutive balls
          
          setTimeout(() => {
            const ballData = getStudentPosition(winner);
            
            // Set the active falling ball
            setFallingBall({
              name: winner,
              color: ballData.color,
              id: Date.now() + '-' + index
            });

            // Land sound & reveal badge when the animation hits bottom (around 550ms)
            setTimeout(() => {
              if (soundEnabled) {
                playWinSound();
              }
              setRevealedWinners(prev => [...prev, winner]);
            }, 550);

          }, dropDelay);
        });

        // Trigger spin complete after all winners are dropped and shown
        const totalDropDuration = winners.length * 1400 + 400;
        setTimeout(() => {
          setFallingBall(null);
          onSpinComplete();
        }, totalDropDuration);

      }, 1600); // Shakes for 1.6s

      return () => {
        clearTimeout(knobTimer);
        clearTimeout(shakingTimer);
      };
    } else if (!spinning && prevSpinning.current) {
      // Spin finished
      setFallingBall(null);
    } else if (!spinning) {
      // Static state: show current winners if any are present (e.g. from state)
      setRevealedWinners(winners);
      setFallingBall(null);
      setMachineShaking(false);
      setKnobSpinning(false);
    }
    prevSpinning.current = spinning;
  }, [spinning, winners, soundEnabled, onSpinComplete]);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '12px',
      width: '100%'
    }}>
      {soundEnabled && (
        <div 
          onClick={initAudio} 
          style={{ 
            fontSize: '0.85rem', 
            color: '#475569', 
            cursor: 'pointer',
            fontWeight: '600',
            marginBottom: '4px'
          }}
        >
          🔊 효과음 켜짐 (소리를 조절해 주세요)
        </div>
      )}

      {/* Side-by-side layout container */}
      <div className="gumball-layout-row" style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '40px',
        width: '100%',
        flexWrap: 'wrap'
      }}>
        {/* Left: Gumball Machine */}
        <div className="gumball-machine" style={{ margin: '0' }}>
          <div className="gumball-cap">
            <div className="gumball-cap-tip" />
          </div>
          
          <div className={`gumball-globe ${machineShaking ? 'shaking' : ''}`}>
            <div className="gumball-reflection" />
            <div className="gumball-reflection-right" />
            
            {/* Render pool students as gumballs inside the machine */}
            {pool.map((student) => {
              const { x, y, color } = getStudentPosition(student);
              const isNumber = /^\d+$/.test(student);
              return (
                <div
                  key={student}
                  className="gumball"
                  style={{
                    left: `${x}px`,
                    top: `${y}px`,
                    backgroundColor: color
                  }}
                >
                  {isNumber ? student : student.charAt(0)}
                </div>
              );
            })}
          </div>

          <div className="gumball-base">
            <div className="gumball-base-content">
              {/* Metal Dial/Knob */}
              <div 
                className={`gumball-knob-container ${knobSpinning ? 'spinning' : ''}`}
                onClick={initAudio}
              >
                <div className="gumball-knob-handle" />
                <div className="gumball-knob-handle horizontal" />
              </div>

              {/* Chute Outlet */}
              <div className={`gumball-chute ${fallingBall ? 'open' : ''}`}>
                <div className="gumball-chute-flap" />
              </div>
            </div>
          </div>

          {/* Falling Ball animation */}
          {fallingBall && (
            <div 
              key={fallingBall.id}
              className="falling-gumball"
              style={{
                backgroundColor: fallingBall.color,
                left: 'calc(50% - 20px)' /* Centered with machine width (40px diameter) */
              }}
            >
              {/^\d+$/.test(fallingBall.name) ? fallingBall.name : fallingBall.name.charAt(0)}
            </div>
          )}
        </div>

        {/* Right: Results Tray */}
        <div style={{
          flex: '1',
          minWidth: '260px',
          maxWidth: '360px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px',
          padding: '20px 24px',
          background: 'rgba(255, 255, 255, 0.55)',
          borderRadius: '24px',
          border: '2px dashed #bae6fd',
          boxSizing: 'border-box',
          minHeight: '230px',
          justifyContent: 'center',
          boxShadow: '0 4px 10px rgba(0,0,0,0.02)'
        }}>
          <div style={{
            fontSize: '1.2rem',
            fontWeight: '800',
            color: revealedWinners.length > 0 ? '#ff4d6d' : '#64748b',
            transition: 'color 0.3s',
            textAlign: 'center'
          }}>
            {spinning ? '뽑기 진행 중...' : revealedWinners.length > 0 ? '🎉 오늘의 발표자 🎉' : '대기 중...'}
          </div>

          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            justifyContent: 'center',
            width: '100%'
          }}>
            {revealedWinners.length === 0 && (
              <div style={{ color: '#64748b', fontSize: '0.95rem', textAlign: 'center', lineHeight: '1.5' }}>
                SPIN 버튼을 누르면<br />여기에 발표자가 표시됩니다!
              </div>
            )}
            {revealedWinners.map((winner, idx) => {
              const ballData = getStudentPosition(winner);
              const isNumber = /^\d+$/.test(winner);
              return (
                <div
                  key={`${winner}-${idx}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    animation: 'scale-up-badge 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
                    transform: 'scale(0)'
                  }}
                >
                  <div style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '50%',
                    backgroundColor: ballData.color,
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '800',
                    fontSize: '1.15rem',
                    boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
                    border: '3px solid white',
                    textShadow: '0 1px 2px rgba(0,0,0,0.3)'
                  }}>
                    {isNumber ? winner : winner.charAt(0)}
                  </div>
                  <div style={{
                    fontSize: '0.85rem',
                    fontWeight: '700',
                    color: '#1e293b',
                    marginTop: '4px'
                  }}>
                    {isNumber ? `${winner}번` : winner}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scale-up-badge {
          to { transform: scale(1); }
        }
      `}} />
    </div>
  );
}
