import React, { useState, useEffect, useRef } from 'react';
import StudentManager from './components/StudentManager';
import SlotMachine from './components/SlotMachine';

// Default pool: 1 to 28
const DEFAULT_STUDENTS = Array.from({ length: 28 }, (_, i) => String(i + 1));

export default function App() {
  const [students, setStudents] = useState(() => {
    const saved = localStorage.getItem('class_students');
    return saved ? JSON.parse(saved) : DEFAULT_STUDENTS;
  });
  
  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem('class_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [drawCount, setDrawCount] = useState(1);
  const [spinning, setSpinning] = useState(false);
  const [winners, setWinners] = useState([]);
  
  // Stealth Rigging state
  const [secretQueue, setSecretQueue] = useState([]);
  const [rigInputMode, setRigInputMode] = useState(false);
  const [rigInputBuffer, setRigInputBuffer] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Buffer to capture typing for "admin" secret keyword to activate rig mode
  const keyBuffer = useRef('');

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem('class_students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('class_history', JSON.stringify(history));
  }, [history]);

  // Keydown event listener for "admin" keyword and stealth input capturing
  useEffect(() => {
    const handleKeyDown = (e) => {
      // 1. If we are currently typing the secret rig sequence
      if (rigInputMode) {
        // Prevent default actions for keys we use so they don't scroll or trigger actions
        if (e.key === ' ' || (e.key >= '0' && e.key <= '9') || e.key === 'Enter' || e.key === 'Escape' || e.key === 'Backspace') {
          e.preventDefault();
        }

        if (e.key === 'Enter') {
          // Parse the space-separated numbers
          const tokens = rigInputBuffer.trim().split(/\s+/).filter(x => x);
          
          // Filter to only include students currently in the active pool
          const validTokens = tokens.filter(token => students.includes(token));
          
          if (validTokens.length > 0) {
            setSecretQueue(validTokens);
          }
          
          setRigInputMode(false);
          setRigInputBuffer('');
        } else if (e.key === 'Escape') {
          setRigInputMode(false);
          setRigInputBuffer('');
        } else if (e.key === 'Backspace') {
          setRigInputBuffer(prev => prev.slice(0, -1));
        } else if (e.key >= '0' && e.key <= '9') {
          setRigInputBuffer(prev => prev + e.key);
        } else if (e.key === ' ') {
          // Only append space if the last char isn't already a space to avoid double spacing
          setRigInputBuffer(prev => prev.endsWith(' ') ? prev : prev + ' ');
        }
        return;
      }

      // 2. Normal keydown monitoring to detect "admin" sequence
      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
        keyBuffer.current += e.key.toLowerCase();
        
        if (keyBuffer.current.length > 10) {
          keyBuffer.current = keyBuffer.current.slice(-10);
        }

        if (keyBuffer.current.endsWith('admin')) {
          setRigInputMode(true);
          setRigInputBuffer('');
          keyBuffer.current = '';
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [rigInputMode, rigInputBuffer, students]);

  // Student pool actions
  const handleAddStudent = (name) => {
    if (students.includes(name)) {
      alert('이미 등록된 번호 또는 이름입니다.');
      return;
    }
    setStudents([...students, name]);
  };

  const handleRemoveStudent = (name) => {
    setStudents(students.filter((s) => s !== name));
    setSecretQueue(secretQueue.filter((s) => s !== name));
  };

  const handleResetStudents = () => {
    if (window.confirm('학생 명단을 기본 1~28번으로 초기화하시겠습니까?')) {
      setStudents(DEFAULT_STUDENTS);
      setSecretQueue([]);
      setWinners([]);
      setHistory([]);
    }
  };

  // Main Draw logic
  const handleSpin = () => {
    if (students.length === 0) {
      alert('학생 명단이 비어 있습니다. 학생을 추가해 주세요.');
      return;
    }
    if (drawCount > students.length) {
      alert(`남은 학생 수(${students.length}명)보다 발표 인원 설정이 큽니다.`);
      return;
    }

    setSpinning(true);
    setWinners([]);

    // Determine the winners
    const selectedWinners = [];
    const remainingQueue = [...secretQueue];
    const pool = [...students];

    for (let i = 0; i < drawCount; i++) {
      // 1. Pick from secret queue if available
      if (remainingQueue.length > 0) {
        const nextSecret = remainingQueue.shift();
        const idxInPool = pool.indexOf(nextSecret);
        if (idxInPool !== -1) {
          selectedWinners.push(nextSecret);
          pool.splice(idxInPool, 1);
          continue;
        }
      }

      // 2. Pick randomly from remaining pool
      const randomIdx = Math.floor(Math.random() * pool.length);
      const chosen = pool[randomIdx];
      selectedWinners.push(chosen);
      pool.splice(randomIdx, 1);
    }

    // Update states
    setStudents(pool);
    const updatedSecretQueue = secretQueue.filter(s => !selectedWinners.includes(s));
    setSecretQueue(updatedSecretQueue);
    setWinners(selectedWinners);
  };

  const handleSpinComplete = () => {
    setSpinning(false);
    // Add to history
    setHistory((prev) => [
      {
        id: Date.now() + '-' + Math.random(), // Unique ID preventing duplicate key warnings
        timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        members: winners,
      },
      ...prev,
    ]);
  };

  const handleClearHistory = () => {
    if (window.confirm('발표자 추적 기록을 초기화하시겠습니까?')) {
      setHistory([]);
    }
  };

  // Determine feedback indicator state (invisible to students, subtle color cue for teacher)
  // - If typing rig: subtle purple glow (opacity 0.5)
  // - If rig queue is active: subtle green glow (opacity 0.8)
  // - Otherwise: completely hidden
  let indicatorStyle = {
    position: 'fixed',
    bottom: '4px',
    right: '4px',
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    zIndex: 9999,
    pointerEvents: 'none',
    transition: 'all 0.2s',
    opacity: 0
  };

  if (rigInputMode) {
    indicatorStyle = {
      ...indicatorStyle,
      backgroundColor: '#a855f7', // Purple during input mode
      boxShadow: '0 0 6px #a855f7',
      opacity: 0.6
    };
  } else if (secretQueue.length > 0) {
    indicatorStyle = {
      ...indicatorStyle,
      backgroundColor: '#10b981', // Green when rig queue is ready
      boxShadow: '0 0 6px #10b981',
      opacity: 0.8
    };
  }

  return (
    <div style={{
      maxWidth: '1280px',
      margin: '0 auto',
      padding: '24px 16px',
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      gap: '24px',
      boxSizing: 'border-box'
    }}>
      {/* Secret stealth indicator dot */}
      <div style={indicatorStyle} />

      {/* Header section */}
      <header className="glass-panel" style={{
        padding: '16px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', userSelect: 'none' }}>
          <span style={{ fontSize: '2rem' }}>🎯</span>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, letterSpacing: '-0.5px', background: 'linear-gradient(135deg, #a855f7, #6366f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              클래스 발표자 룰렛
            </h1>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>고등학교 1학년 랜덤 발표자 추첨 시스템</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button 
            onClick={() => setSoundEnabled(!soundEnabled)} 
            className="btn-outline"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              padding: '8px 14px', 
              fontSize: '0.9rem',
              borderColor: soundEnabled ? 'rgba(99, 102, 241, 0.4)' : 'rgba(255,255,255,0.08)',
              background: soundEnabled ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
              color: soundEnabled ? '#a5b4fc' : 'var(--text-muted)'
            }}
          >
            {soundEnabled ? '🔊 사운드 On' : '🔇 사운드 Off'}
          </button>
          
          <button 
            onClick={handleResetStudents} 
            className="btn-outline"
            style={{ padding: '8px 14px', fontSize: '0.9rem', color: 'var(--accent-warn)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
          >
            전체 초기화
          </button>
        </div>
      </header>

      {/* Main dashboard grid */}
      <main className="dashboard-grid">
        {/* Left Side: Slot Machine & Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Controls Panel */}
          <section className="glass-panel" style={{ padding: '24px', textAlign: 'center' }}>
            <h2 style={{ margin: '0 0 20px 0', fontSize: '1.2rem', color: 'var(--text-light)' }}>
              뽑을 발표 인원을 선택하고 버튼을 누르세요!
            </h2>
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              marginBottom: '24px',
              flexWrap: 'wrap'
            }}>
              <label style={{ fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                발표 인원수:
              </label>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    disabled={spinning || students.length < n}
                    onClick={() => setDrawCount(n)}
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '8px',
                      border: '1px solid',
                      borderColor: drawCount === n ? 'var(--primary)' : 'var(--bg-card-border)',
                      background: drawCount === n ? 'var(--primary)' : 'rgba(0, 0, 0, 0.3)',
                      color: drawCount === n ? 'white' : 'var(--text-muted)',
                      fontWeight: '700',
                      cursor: 'pointer',
                      transition: 'all 0.15s'
                    }}
                  >
                    {n}
                  </button>
                ))}
                
                {/* Advanced Select Box for larger counts */}
                <select
                  disabled={spinning}
                  value={drawCount > 5 ? drawCount : ''}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (val) setDrawCount(val);
                  }}
                  style={{
                    height: '40px',
                    padding: '0 10px',
                    borderRadius: '8px',
                    background: 'rgba(0, 0, 0, 0.3)',
                    border: '1px solid var(--bg-card-border)',
                    color: drawCount > 5 ? 'white' : 'var(--text-muted)',
                    outline: 'none',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  <option value="" disabled>기타...</option>
                  {Array.from({ length: 15 }, (_, i) => i + 6).map((n) => (
                    <option key={n} value={n} disabled={students.length < n}>{n}명</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={handleSpin}
              disabled={spinning || students.length === 0}
              className="btn-primary"
              style={{
                fontSize: '1.25rem',
                padding: '16px 48px',
                borderRadius: '16px',
                width: '100%',
                maxWidth: '320px'
              }}
            >
              {spinning ? '추첨 진행 중...' : students.length === 0 ? '남은 학생 없음' : '🎰 룰렛 돌리기 (SPIN)'}
            </button>
          </section>

          {/* Slot Machine Visualization Area */}
          <section className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <SlotMachine
              drawCount={drawCount}
              spinning={spinning}
              winners={winners}
              pool={students}
              soundEnabled={soundEnabled}
              onSpinComplete={handleSpinComplete}
            />
          </section>

          {/* Winners History section */}
          <section className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>📜</span> 이전 발표자 추적 기록
              </h3>
              {history.length > 0 && (
                <button 
                  onClick={handleClearHistory} 
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.85rem' }}
                  onMouseEnter={(e) => e.target.style.color = 'var(--accent-warn)'}
                  onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
                >
                  기록 비우기
                </button>
              )}
            </div>

            <div style={{
              maxHeight: '220px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}>
              {history.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px 0', fontSize: '0.9rem' }}>
                  이전 당첨 기록이 없습니다.
                </div>
              ) : (
                history.map((round, index) => (
                  <div 
                    key={round.id} 
                    style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <span style={{ fontWeight: 'bold', color: 'var(--primary)', marginRight: '10px' }}>
                        Round {history.length - index}
                      </span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>({round.timestamp})</span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {round.members.map((m, mIdx) => (
                        <span 
                          key={`${m}-${mIdx}`} 
                          style={{
                            background: 'rgba(16, 185, 129, 0.1)',
                            border: '1px solid rgba(16, 185, 129, 0.3)',
                            color: '#34d399',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '0.85rem',
                            fontWeight: '600'
                          }}
                        >
                          {/^\d+$/.test(m) ? `${m}번` : m}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Side: Student Pool Manager */}
        <aside style={{ height: '100%' }}>
          <StudentManager
            students={students}
            onAddStudent={handleAddStudent}
            onRemoveStudent={handleRemoveStudent}
            onResetStudents={handleResetStudents}
          />
        </aside>
      </main>
    </div>
  );
}
