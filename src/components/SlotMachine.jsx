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
    osc.frequency.setValueAtTime(180, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(60, audioCtx.currentTime + 0.04);
    
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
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
      
      gain.gain.setValueAtTime(0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      
      osc.start(start);
      osc.stop(start + duration);
    };
    
    // Retro arcade arpeggio
    playNote(261.63, now, 0.12);     // C4
    playNote(329.63, now + 0.08, 0.12); // E4
    playNote(392.00, now + 0.16, 0.12); // G4
    playNote(523.25, now + 0.24, 0.4);  // C5
  } catch (e) {
    console.error('Audio win error', e);
  }
};

// Single Slot Window component
function SlotWindow({ index, winner, pool, isSpinning, duration, soundEnabled, onFinished }) {
  const [stripItems, setStripItems] = useState([]);
  const [translateY, setTranslateY] = useState(0);
  const [hasFinished, setHasFinished] = useState(false);
  const stripRef = useRef(null);
  const cellHeight = 160; // matching CSS slot-cell height
  const decoyCount = 35; // number of rolling items to create speed effect

  // Initialize strip content when spin starts
  useEffect(() => {
    if (isSpinning) {
      setHasFinished(false);
      initAudio();
      
      // Select random decoys from the pool
      const decoys = [];
      for (let i = 0; i < decoyCount; i++) {
        const randomIndex = Math.floor(Math.random() * pool.length);
        decoys.push(pool[randomIndex]);
      }
      
      // The strip starts with a random item (or current winner if available)
      const startItem = winner || pool[Math.floor(Math.random() * pool.length)] || '?';
      // Build strip: [startItem, ...decoys, winner]
      const newStrip = [startItem, ...decoys, winner];
      
      setStripItems(newStrip);
      setTranslateY(0);
      
      // Animate transition to target
      const timer = setTimeout(() => {
        setTranslateY(-(newStrip.length - 1) * cellHeight);
        
        // Sound tick scheduling
        if (soundEnabled) {
          let tickDelay = 50; // starts fast (50ms interval)
          const startTime = Date.now();
          const stopTime = startTime + duration;
          
          const tick = () => {
            const now = Date.now();
            if (now < stopTime - 150) { // stop ticks slightly before visual snap
              playTickSound();
              // Slow down the ticks exponentially
              const progress = (now - startTime) / duration;
              tickDelay = 45 + Math.pow(progress, 2) * 450; 
              setTimeout(tick, tickDelay);
            }
          };
          
          setTimeout(tick, tickDelay);
        }
      }, 50);

      // Trigger completion callback
      const finishedTimer = setTimeout(() => {
        setHasFinished(true);
        if (soundEnabled) {
          playWinSound();
        }
        onFinished(index);
      }, duration + 100);

      return () => {
        clearTimeout(timer);
        clearTimeout(finishedTimer);
      };
    } else {
      // Static state: just show the winner (or a placeholder '?' if none)
      setStripItems([winner || '?']);
      setTranslateY(0);
      setHasFinished(true);
    }
  }, [isSpinning, winner, pool, duration, index]);

  const currentItem = stripItems[Math.abs(Math.round(translateY / cellHeight))] || winner || '?';
  const isNumber = /^\d+$/.test(currentItem);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
      <div 
        className={`slot-container ${isSpinning ? 'spinning' : ''} ${hasFinished && winner ? 'selected' : ''}`}
      >
        <div className="slot-window-overlay" />
        <div 
          ref={stripRef}
          className="slot-strip"
          style={{
            transform: `translateY(${translateY}px)`,
            transition: isSpinning ? `transform ${duration}ms cubic-bezier(0.1, 0.82, 0.12, 1)` : 'none'
          }}
        >
          {stripItems.map((item, idx) => {
            const itemIsNumber = /^\d+$/.test(item);
            return (
              <div key={idx} className="slot-cell">
                <div className={`slot-ball ${!itemIsNumber ? 'slot-ball-custom' : idx % 2 === 0 ? '' : 'slot-ball-alt'}`}>
                  {item}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ 
        fontSize: '1rem', 
        fontWeight: 'bold', 
        color: hasFinished && winner ? 'var(--accent)' : 'var(--text-muted)',
        minHeight: '24px',
        transition: 'color 0.3s'
      }}>
        {hasFinished && winner ? `${index + 1}순위 발표자` : '대기 중...'}
      </div>
    </div>
  );
}

export default function SlotMachine({ drawCount, spinning, winners, pool, soundEnabled, onSpinComplete }) {
  const [completedSlots, setCompletedSlots] = useState({});
  const prevSpinning = useRef(spinning);

  // Monitor when spinning starts
  useEffect(() => {
    if (spinning && !prevSpinning.current) {
      setCompletedSlots({});
    }
    prevSpinning.current = spinning;
  }, [spinning]);

  const handleSlotFinished = (idx) => {
    setCompletedSlots(prev => ({ ...prev, [idx]: true }));
  };

  // Trigger onSpinComplete when all slots have finished
  useEffect(() => {
    const completedCount = Object.keys(completedSlots).length;
    if (completedCount === drawCount && drawCount > 0 && spinning) {
      onSpinComplete();
    }
  }, [completedSlots, drawCount, spinning, onSpinComplete]);

  // Generate slot duration offsets to create sequence effect
  const slots = [];
  for (let i = 0; i < drawCount; i++) {
    slots.push({
      index: i,
      winner: winners[i] || '',
      // slot 1 finishes in 2.2s, slot 2 in 3.0s, slot 3 in 3.8s, etc.
      duration: 2200 + i * 850 
    });
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '24px',
      margin: '20px 0'
    }}>
      {/* Sound enablement trigger for audio context initialization */}
      {soundEnabled && (
        <div 
          onClick={initAudio} 
          style={{ 
            fontSize: '0.8rem', 
            color: 'rgba(255,255,255,0.2)', 
            cursor: 'pointer',
            marginTop: '-10px'
          }}
          title="사운드 권한 활성화용"
        >
          🔊 효과음 준비 완료 (음소거 해제하려면 볼륨을 켜세요)
        </div>
      )}
      
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '24px',
        padding: '20px',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        {slots.map((slot) => (
          <SlotWindow
            key={slot.index}
            index={slot.index}
            winner={slot.winner}
            pool={pool}
            isSpinning={spinning}
            duration={slot.duration}
            soundEnabled={soundEnabled}
            onFinished={handleSlotFinished}
          />
        ))}
      </div>
    </div>
  );
}
