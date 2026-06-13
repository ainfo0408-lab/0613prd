import React, { useState, useEffect, useRef } from 'react';
import StudentManager from './components/StudentManager';
import SlotMachine from './components/SlotMachine';
import SecretRigPanel from './components/SecretRigPanel';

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
  
  // Secret Rigging state
  const [secretQueue, setSecretQueue] = useState([]);
  const [showSecretPanel, setShowSecretPanel] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Buffer to capture typing for "admin" secret keyword
  const keyBuffer = useRef('');
  // Click counter for title
  const clickCount = useRef(0);
  const lastClickTime = useRef(0);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem('class_students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('class_history', JSON.stringify(history));
  }, [history]);

  // Keydown event listener for "admin" keyword trigger
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Close panel on ESC
      if (e.key === 'Escape') {
        setShowSecretPanel(false);
        return;
      }

      // Collect typed characters (alphabetic only)
      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
        keyBuffer.current += e.key.toLowerCase();
        
        // Keep buffer length short
        if (keyBuffer.current.length > 10) {
          keyBuffer.current = keyBuffer.current.slice(-10);
        }

        // Check secret keywords
        if (keyBuffer.current.endsWith('admin') || keyBuffer.current.endsWith('teacher')) {
          setShowSecretPanel((prev) => !prev);
          keyBuffer.current = '';
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Title click handler for 5x click secret trigger
  const handleTitleClick = () => {
    const now = Date.now();
    if (now - lastClickTime.current < 600) {
      clickCount.current += 1;
    } else {
      clickCount.current = 1;
    }
    lastClickTime.current = now;

    if (clickCount.current >= 5) {
      setShowSecretPanel((prev) => !prev);
      clickCount.current = 0;
    }
  };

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
    // Also remove from secret queue if present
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

  // Secret rigging actions
  const handleAddToQueue = (name) => {
    if (secretQueue.includes(name)) {
      alert('이미 비밀 대기열에 들어있습니다.');
      return;
    }
    setSecretQueue([...secretQueue, name]);
  };

  const handleRemoveFromQueue = (idx) => {
    setSecretQueue(secretQueue.filter((_, i) => i !== idx));
  };

  const handleClearQueue = () => {
    setSecretQueue([]);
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
        // Check if the secret student exists in active students pool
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

    // Update students pool (remove selected students)
    setStudents(pool);
    // Update secret queue to remove those that were drawn
    const updatedSecretQueue = secretQueue.filter(s => !selectedWinners.includes(s));
    setSecretQueue(updatedSecretQueue);
    
    // Set winners for slot machine display
    setWinners(selectedWinners);
  };

  const handleSpinComplete = () => {
    setSpinning(false);
    // Add to history
    setHistory((prev) => [
      {
        id: Date.now(),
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
      {/* Secret indicator dot for teacher review */}
      <div 
        className={`secret-indicator ${secretQueue.length > 0 ? 'active' : ''}`}
        title="조작 모드 대기 상태"
      />

      {/* Header section */}
      <header className="glass-panel" style={{
        padding: '16px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div 
          onClick={handleTitleClick}
          style={{ 
            cursor: 'pointer', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '12px',
            userSelect: 'none'
          }}
        >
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
                      {round.members.map((m) => (
                        <span 
                          key={m} 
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

      {/* Secret Rigging Panel overlay */}
      {showSecretPanel && (
        <SecretRigPanel
          students={students}
          secretQueue={secretQueue}
          onAddToQueue={handleAddToQueue}
          onRemoveFromQueue={handleRemoveFromQueue}
          onClearQueue={handleClearQueue}
          onClose={() => setShowSecretPanel(false)}
        />
      )}
    </div>
  );
}
