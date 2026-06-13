import React, { useState } from 'react';

export default function SecretRigPanel({ students, secretQueue, onAddToQueue, onRemoveFromQueue, onClearQueue, onClose }) {
  const [passcode, setPasscode] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(true); // Default to true since trigger is already secret, but can verify passcode if they want

  const handleAuth = (e) => {
    e.preventDefault();
    if (passcode === '1234') {
      setIsAuthenticated(true);
    } else {
      alert('비밀번호가 맞지 않습니다. (기본 비밀번호: 1234)');
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: 'rgba(5, 5, 8, 0.85)',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      boxSizing: 'border-box',
      padding: '20px'
    }}>
      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: '600px',
        padding: '30px',
        border: '1px solid rgba(168, 85, 247, 0.3)',
        boxShadow: '0 0 40px rgba(168, 85, 247, 0.25)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        position: 'relative'
      }}>
        {/* Decorative elements */}
        <div style={{
          position: 'absolute',
          top: '-2px',
          left: '20%',
          right: '20%',
          height: '4px',
          background: 'linear-gradient(90deg, transparent, var(--secondary), transparent)',
          borderRadius: '2px'
        }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span>🔒</span> 교사용 비밀 사전 설정 (Secret Rig Panel)
          </h2>
          <button 
            onClick={onClose} 
            className="btn-outline" 
            style={{ 
              padding: '6px 12px', 
              fontSize: '0.85rem', 
              borderColor: 'rgba(255, 255, 255, 0.1)',
              color: 'var(--text-muted)' 
            }}
          >
            닫기 [ESC]
          </button>
        </div>

        {!isAuthenticated ? (
          <form onSubmit={handleAuth} style={{ textAlign: 'center', padding: '40px 0' }}>
            <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>교사 인증이 필요합니다.</p>
            <input
              type="password"
              placeholder="비밀번호 입력 (기본: 1234)"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              style={{
                background: 'rgba(0, 0, 0, 0.4)',
                border: '1px solid var(--bg-card-border)',
                borderRadius: '8px',
                padding: '12px 16px',
                color: 'white',
                textAlign: 'center',
                fontSize: '1rem',
                outline: 'none',
                width: '200px',
                marginBottom: '16px'
              }}
            />
            <br />
            <button type="submit" className="btn-primary" style={{ width: '150px' }}>확인</button>
          </form>
        ) : (
          <>
            <blockquote style={{
              margin: 0,
              padding: '12px 16px',
              background: 'rgba(168, 85, 247, 0.1)',
              borderLeft: '4px solid var(--secondary)',
              borderRadius: '0 8px 8px 0',
              fontSize: '0.9rem',
              color: 'var(--text-light)',
              lineHeight: '1.4'
            }}>
              <strong>💡 설명:</strong> 아래 목록에서 학생을 클릭하여 다음 룰렛 스핀 시 <strong>무조건 선택될 학생 순서</strong>를 정할 수 있습니다. 룰렛 애니메이션은 정상적으로 작동하며, 지정된 대기열 순서대로 몰래 당첨됩니다!
            </blockquote>

            {/* Current Queue Status */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-light)' }}>
                  비밀 추출 대기열 ({secretQueue.length}명 대기 중)
                </span>
                {secretQueue.length > 0 && (
                  <button 
                    onClick={onClearQueue} 
                    style={{ 
                      background: 'none', 
                      border: 'none', 
                      color: 'var(--accent-warn)', 
                      cursor: 'pointer',
                      fontSize: '0.85rem'
                    }}
                  >
                    대기열 초기화
                  </button>
                )}
              </div>
              <div style={{
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid var(--bg-card-border)',
                borderRadius: '10px',
                minHeight: '60px',
                padding: '12px',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
                alignItems: 'center'
              }}>
                {secretQueue.length === 0 ? (
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>비어 있음. (추출 시 100% 랜덤 추출됨)</span>
                ) : (
                  secretQueue.map((student, idx) => (
                    <div 
                      key={`${student}-${idx}`} 
                      style={{
                        background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.2) 0%, rgba(99, 102, 241, 0.2) 100%)',
                        border: '1px solid rgba(168, 85, 247, 0.4)',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: 'white'
                      }}
                    >
                      <span style={{ color: 'var(--secondary)', fontWeight: 'bold' }}>{idx + 1}순위</span>
                      <span>{student}</span>
                      <button 
                        onClick={() => onRemoveFromQueue(idx)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          fontSize: '12px',
                          padding: '0 2px'
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Pool Selector */}
            <div>
              <span style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-light)', display: 'block', marginBottom: '8px' }}>
                대기열에 추가할 학생 선택 (남은 학생 풀)
              </span>
              <div style={{
                background: 'rgba(0, 0, 0, 0.2)',
                borderRadius: '10px',
                maxHeight: '200px',
                overflowY: 'auto',
                padding: '12px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(70px, 1fr))',
                gap: '8px'
              }}>
                {students.map((student) => (
                  <button
                    key={student}
                    onClick={() => onAddToQueue(student)}
                    style={{
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      color: 'var(--text-light)',
                      padding: '8px 4px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: '600',
                      transition: 'all 0.2s',
                      textAlign: 'center'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = 'rgba(168, 85, 247, 0.15)';
                      e.target.style.borderColor = 'var(--secondary)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'rgba(255, 255, 255, 0.05)';
                      e.target.style.borderColor = 'rgba(255, 255, 255, 0.05)';
                    }}
                  >
                    {/^\d+$/.test(student) ? `${student}번` : student}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
