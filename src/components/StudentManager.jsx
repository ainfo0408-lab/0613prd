import React, { useState } from 'react';
import { getStudentPosition } from './SlotMachine';

export default function StudentManager({ students, onAddStudent, onRemoveStudent, onResetStudents }) {
  const [newStudent, setNewStudent] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newStudent.trim()) return;
    onAddStudent(newStudent.trim());
    setNewStudent('');
  };

  return (
    <div className="glass-panel" style={{ padding: '24px', height: '100%', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }}>
      <h3 style={{ margin: '0 0 16px 0', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span>👥</span> 학생 명단 관리
      </h3>
      
      <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          총원: <strong style={{ color: 'var(--text-light)' }}>{students.length}</strong> 명
        </span>
        <button 
          onClick={onResetStudents} 
          className="btn-outline" 
          style={{ padding: '6px 12px', fontSize: '0.85rem', borderRadius: '8px' }}
        >
          기본 28명 리셋
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        <input
          type="text"
          value={newStudent}
          onChange={(e) => setNewStudent(e.target.value)}
          placeholder="이름 또는 번호 입력"
          style={{
            flex: 1,
            background: 'white',
            border: '2px solid #cbd5e1',
            borderRadius: '12px',
            padding: '10px 12px',
            color: '#1e293b',
            outline: 'none',
            fontSize: '0.95rem',
            transition: 'all 0.2s',
            fontWeight: '600'
          }}
          onFocus={(e) => e.target.style.borderColor = '#93c5fd'}
          onBlur={(e) => e.target.style.borderColor = '#cbd5e1'}
        />
        <button 
          type="submit" 
          className="btn-primary" 
          style={{ padding: '10px 20px', borderRadius: '12px', fontSize: '0.95rem', boxShadow: 'none' }}
        >
          추가
        </button>
      </form>

      <div style={{ 
        flex: 1, 
        overflowY: 'auto', 
        background: 'rgba(255, 255, 255, 0.4)', 
        borderRadius: '16px', 
        padding: '12px',
        border: '2px dashed #bae6fd'
      }}>
        {students.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0', fontSize: '0.95rem' }}>
            대상이 없습니다.<br />학생을 추가해 주세요.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(68px, 1fr))', gap: '8px' }}>
            {students.map((student) => {
              const isNumber = /^\d+$/.test(student);
              const ballData = getStudentPosition(student);
              return (
                <div 
                  key={student} 
                  style={{
                    position: 'relative',
                    borderRadius: '12px',
                    padding: '8px 4px',
                    textAlign: 'center',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s',
                  }}
                  className="student-tag"
                >
                  <span style={{ 
                    display: 'inline-block',
                    width: isNumber ? '24px' : 'auto',
                    height: isNumber ? '24px' : 'auto',
                    lineHeight: isNumber ? '24px' : 'normal',
                    borderRadius: isNumber ? '50%' : '6px',
                    background: `${ballData.color}18`,
                    padding: isNumber ? '0' : '2px 6px',
                    color: ballData.color,
                    fontSize: '0.8rem',
                    marginBottom: '4px',
                    fontWeight: '800'
                  }}>
                    {isNumber ? student : '이름'}
                  </span>
                  <span style={{ 
                    maxWidth: '100%', 
                    overflow: 'hidden', 
                    textOverflow: 'ellipsis', 
                    whiteSpace: 'nowrap',
                    fontSize: '0.85rem' 
                  }}>
                    {isNumber ? `${student}번` : student}
                  </span>
                  <button
                    onClick={() => onRemoveStudent(student)}
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-4px',
                      background: 'var(--accent-warn)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '50%',
                      width: '16px',
                      height: '16px',
                      fontSize: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                      opacity: 0.8,
                      transition: 'opacity 0.2s'
                    }}
                    onMouseEnter={(e) => e.target.style.opacity = 1}
                    onMouseLeave={(e) => e.target.style.opacity = 0.8}
                    title="제거"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
